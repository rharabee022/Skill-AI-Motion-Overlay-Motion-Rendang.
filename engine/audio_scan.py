# audio_scan.py — python3 audio_scan.py <song|vo|video> <out_prefix> [--words] [--model small|medium] [--prompt "Nama Brand, produk"]
# -> <out>.json (tempo, beats, onsets, energy, drops, key, words w/ pitch+loudness, pauses) + <out>.png
import sys, json, subprocess, numpy as np, librosa
src, out = sys.argv[1], sys.argv[2]
WORDS = '--words' in sys.argv
MODEL = sys.argv[sys.argv.index('--model')+1] if '--model' in sys.argv else 'small'
PROMPT = sys.argv[sys.argv.index('--prompt')+1] if '--prompt' in sys.argv else None  # brand/product words
wav = out + '_16k.wav'
subprocess.run(['ffmpeg','-v','error','-y','-i',src,'-vn','-ac','1','-ar','16000',wav], check=True)
y, sr = librosa.load(wav, sr=16000)
dur = len(y)/sr; R = {'duration': round(dur,2)}

# beat / tempo / hits
tempo, beats = librosa.beat.beat_track(y=y, sr=sr, units='time', hop_length=128)  # 8 ms grid
R['tempo'] = round(60/float(np.median(np.diff(beats))),1) if len(beats) > 3 else round(float(np.atleast_1d(tempo)[0]),1)
R['beats'] = [round(float(b),3) for b in beats]
R['onsets'] = [round(float(o),3) for o in librosa.onset.onset_detect(y=y, sr=sr, units='time', backtrack=True, hop_length=128)]

# energy per 0.5 s (0..1) + biggest rises = drop / chorus candidates
hop = sr//2; rms = np.array([np.sqrt(np.mean(y[i:i+hop]**2)) for i in range(0, len(y), hop)])
e = rms/(rms.max()+1e-9); R['energy'] = [round(float(v),3) for v in e]
rise = np.convolve(np.diff(e, prepend=e[0]), np.ones(4), 'same')
D = []
for i in np.argsort(rise)[::-1]:  # strongest rises, at least 4 s apart
    if rise[i] > 0.15 and all(abs(i-j) >= 8 for j in D): D.append(i)
    if len(D) == 3: break
R['drops'] = sorted(round(float(i*0.5),1) for i in D)

# key (Krumhansl)
ch = librosa.feature.chroma_cqt(y=y, sr=sr).mean(1)
maj = np.array([6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88]); mnr = np.array([6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17])
N = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
sc = [(np.corrcoef(ch, np.roll(p,k))[0,1], N[k]+m) for k in range(12) for p,m in ((maj,' major'),(mnr,' minor'))]
R['key'] = max(sc)[1]

# intonation: pitch (Hz) + loudness every 10 ms
f0, vf, _ = librosa.pyin(y, fmin=70, fmax=500, sr=sr, hop_length=160)
loud = librosa.feature.rms(y=y, hop_length=160)[0]; ft = librosa.times_like(f0, sr=sr, hop_length=160)

if WORDS:
    from faster_whisper import WhisperModel
    m = WhisperModel(MODEL, device='cpu', compute_type='int8')
    segs, _ = m.transcribe(y.astype(np.float32), language='id', word_timestamps=True, vad_filter=True, initial_prompt=PROMPT)  # array, not path (PyAV clash)
    W = [{'w': w.word.strip(), 's': round(w.start,2), 'e': round(w.end,2)} for s in segs for w in s.words]
    for w in W:
        k = (ft >= w['s']) & (ft <= w['e']); p = f0[k]; p = p[~np.isnan(p)]
        w['pitch'] = round(float(np.median(p)),1) if len(p) else None
        w['loud'] = round(float(loud[k].mean()),4) if k.any() else 0
    P = np.array([w['pitch'] for w in W if w['pitch']]); L = np.array([w['loud'] for w in W])
    for w in W:  # emphasis = clearly higher or louder than her average -> punch word candidate
        zp = (w['pitch']-P.mean())/(P.std()+1e-9) if w['pitch'] and len(P) > 2 else 0
        zl = (w['loud']-L.mean())/(L.std()+1e-9) if len(L) > 2 else 0
        w['emph'] = bool(zp > 1 or zl > 1)
    R['words'] = W
    R['pauses'] = [[W[i]['e'], W[i+1]['s']] for i in range(len(W)-1) if W[i+1]['s']-W[i]['e'] >= 0.3]

json.dump(R, open(out+'.json','w'), ensure_ascii=False, indent=1)

import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
fig, ax = plt.subplots(2, 1, figsize=(14,5), sharex=True)
ax[0].plot(np.arange(len(y))/sr, y, lw=.3, c='#888'); [ax[0].axvline(b, c='#e4572e', lw=.6) for b in R['beats']]
[ax[0].axvline(d, c='#2e86ab', lw=2) for d in R['drops']]; ax[0].set_title(f"{R['tempo']} BPM · {R['key']} · merah = beat, biru = drop")
ax[1].plot(ft, f0, c='#c2185b', lw=1.2); ax[1].set_ylabel('nada (Hz)')
for w in R.get('words', []):
    if w['pitch']: ax[1].text(w['s'], w['pitch'], w['w'], fontsize=7, color='#000' if w['emph'] else '#999', weight='bold' if w['emph'] else 'normal')
plt.tight_layout(); plt.savefig(out+'.png', dpi=110)
print(json.dumps({k: R[k] for k in ('duration','tempo','key','drops')}), len(R['beats']), 'beats', len(R.get('words',[])), 'words')

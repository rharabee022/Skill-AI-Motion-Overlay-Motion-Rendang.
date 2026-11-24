#!/usr/bin/env python3
"""Synthesized, copyright-free SFX for motionrendang.

Usage:
  python engine/sfx.py events.json out.wav
  python engine/sfx.py events.json out.wav --mux video.mp4   # also writes video_SFX.mp4

events.json = {"duration": 17, "events": [[0.15, "popS"], [1.2, "pop"], ...]}
Sounds: pop popS swipe swipeOut tick ding twinkle thump nope bubble
"""
import json, subprocess, sys, wave
import numpy as np
SR = 48000
rng = np.random.default_rng(7)

def env(n, a=0.004, d=0.1):
    t = np.arange(n) / SR
    e = np.minimum(1, t / a) * np.exp(-t / d)
    return e

def sine_sweep(f0, f1, dur, decay):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f0 * (f1 / f0) ** (t / dur)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * env(n, 0.002, decay)

def noise_band(dur, lo, hi, attack=0.06, decay=0.12):
    n = int(dur * SR); x = rng.standard_normal(n)
    X = np.fft.rfft(x); fr = np.fft.rfftfreq(n, 1 / SR)
    X[(fr < lo) | (fr > hi)] = 0
    y = np.fft.irfft(X, n)
    t = np.arange(n) / SR
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2  # swell in/out
    return y / (np.abs(y).max() + 1e-9) * e

def bell(freqs, dur=0.9, decay=0.28):
    n = int(dur * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for i, f in enumerate(freqs):
        y += np.sin(2 * np.pi * f * t) * np.exp(-t / (decay / (1 + i * 0.6))) / (1 + i)
    return y * np.minimum(1, t / 0.003)

def add(*parts):
    n=max(len(x) for x in parts); y=np.zeros(n)
    for x in parts: y[:len(x)]+=x
    return y
S = {
    'pop':   lambda: add(0.55 * sine_sweep(900, 260, 0.09, 0.03), 0.08 * noise_band(0.02, 2000, 6000)),
    'popS':  lambda: 0.35 * sine_sweep(1300, 500, 0.07, 0.02),
    'swipe': lambda: 0.22 * noise_band(0.28, 800, 5000),
    'swipeOut': lambda: 0.16 * noise_band(0.3, 400, 3000)[::-1],
    'tick':  lambda: 0.30 * sine_sweep(2400, 1800, 0.025, 0.006),
    'ding':  lambda: 0.32 * bell([1318.5, 1975.5, 2637]),
    'twinkle': lambda: twinkle(),
    'thump': lambda: 0.7 * sine_sweep(140, 55, 0.25, 0.08),
    'nope':  lambda: nope(),
    'bubble': lambda: 0.4 * (np.concatenate([sine_sweep(600, 900, 0.06, 0.03), sine_sweep(900, 1300, 0.07, 0.03)])),
}
def twinkle():
    out = np.zeros(int(0.7 * SR))
    for i, f in enumerate([2093, 2637, 3136]):
        b = 0.12 * bell([f, f * 2], 0.4, 0.12); s = int(i * 0.07 * SR); out[s:s + len(b)] += b[:len(out) - s]
    return out
def nope():
    a = 0.22 * sine_sweep(330, 300, 0.12, 0.08); b = 0.22 * sine_sweep(250, 220, 0.18, 0.1)
    y = np.concatenate([a, np.zeros(int(0.03 * SR)), b])
    return np.tanh(y * 2) * 0.5

def build(events, duration, out):
    mix = np.zeros(int(duration * SR) + SR)
    for t, k in events:
        s = S[k](); i = int(t * SR); mix[i:i + len(s)] += s[:max(0, len(mix) - i)]
    mix = mix[:int(duration * SR)]
    mix = mix / max(1e-9, np.abs(mix).max()) * 0.5  # peak about -6 dBFS
    st = np.stack([mix, mix], 1)
    with wave.open(out, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype('<i2').tobytes())


if __name__ == '__main__':
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    cfg = json.load(open(sys.argv[1]))
    build(cfg['events'], cfg['duration'], sys.argv[2])
    if '--mux' in sys.argv:
        for v in sys.argv[sys.argv.index('--mux') + 1:]:
            o = v.rsplit('.', 1)[0] + '_SFX.mp4'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', v, '-i', sys.argv[2], '-map', '0:v', '-map', '1:a',
                            '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', o], check=True)
            print('wrote', o)

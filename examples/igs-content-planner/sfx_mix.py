"""Mix real CC0 recordings (sfx/, see sfx/CREDITS.txt) onto the IGS timeline.
Whooshes are aligned so their loudest point lands ON the cut (align_peak=True).
  python sfx_mix.py out_SFX.wav
"""
import numpy as np, wave, glob, os, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
from scipy.io import wavfile
SR=48000; DUR=28.0
def load(n):
    sr,x=wavfile.read(f'sfx/{n}.wav'); x=x.astype(np.float32)/32768.0
    m=np.abs(x).max(1); thr=m.max()*0.03; i=np.argmax(m>thr); x=x[max(0,i-int(.003*SR)):]
    return x/np.abs(x).max()
def trim(x,d,fade=.06):
    x=x[:int(d*SR)].copy(); n=min(len(x),int(fade*SR)); x[-n:]*=np.linspace(1,0,n)[:,None]; return x
def peak_t(x): e=np.convolve(np.abs(x).max(1),np.ones(480)/480,'same'); return np.argmax(e)/SR
def loudest(x,d):
    e=np.convolve(np.abs(x).max(1),np.ones(int(d*SR)),'valid'); i=np.argmax(e); y=x[i:i+int(d*SR)].copy()
    n=int(.03*SR); y[:n]*=np.linspace(0,1,n)[:,None]; y[-n:]*=np.linspace(1,0,n)[:,None]; return y
S={n:load(n) for n in [os.path.basename(f)[:-4] for f in glob.glob('sfx/*.wav')]}
S['thud_bass']=trim(S['thud_bass'],.6); S['thud_light']=trim(S['thud_light'],.6); S['thud_med']=trim(S['thud_med'],.6)
S['marker']=loudest(S['marker'],.45); S['typing']=loudest(S['typing'],1.0); S['pling']=trim(S['pling'],1.2,.4)
out=np.zeros((int(SR*DUR),2))
def add(t,name,g,pan=0.0,align_peak=False):
    x=S[name]; t0=t-(peak_t(x) if align_peak else 0)
    l=np.sqrt((1-pan)/2)*np.sqrt(2); r=np.sqrt((1+pan)/2)*np.sqrt(2)
    i=int(max(0,t0)*SR); j=min(len(out),i+len(x)); y=x[:j-i]*10**(g/20)
    out[i:j,0]+=y[:,0]*l; out[i:j,1]+=y[:,1]*r
# event map (timings from render(t)); whooshes peak on the cut
add(0.30,'pop2',-15)
add(0.75,'wh_swipe',-22,-.5,True); add(1.25,'wh_swipe',-22,.5,True)
add(1.50,'popS',-17); add(2.45,'thud_bass',-11)
add(4.45,'wh_back',-14,0,True)          # push-through: suck-in into the flood
add(4.95,'popS',-17)
add(5.20,'thud_light',-15)
add(5.85,'pop5',-16,.15); add(6.72,'pop2',-16,-.1)
add(9.05,'wh_big',-15,0,True)            # circle morphs into laptop
add(9.95,'pop7',-14); add(10.75,'popS',-18)
for tt in [12.37,14.57,16.77]: add(tt,'wh_air',-19,.3,True)
add(12.65,'pop5',-17); add(13.80,'click',-12); add(14.80,'pop2',-17); add(17.30,'pop5',-17)
add(18.55,'wh_windy',-12,-.4,True)       # whip pan
add(19.05,'pop7',-16)
add(19.62,'marker',-16)
add(20.50,'popS',-15)
for k in range(9): add(20.3+0.85*(1-np.exp(-3*(k+1)/9))/(1-np.exp(-3)),'tick',-24)
add(21.05,'thud_med',-14); add(21.08,'ding',-21)
add(22.62,'wh_swing',-15,0,True)          # iris
add(23.05,'thud_light',-15)
add(24.45,'pop2',-14)
add(25.40,'pop7',-17)
add(25.45,'typing',-20)
add(26.55,'pling',-18)
pk=np.abs(out).max(); out=out/pk*10**(-6/20)
wavfile.write(sys.argv[1] if len(sys.argv)>1 else 'out_SFX.wav',SR,(out*32767).astype(np.int16))
print('peak before norm',pk)

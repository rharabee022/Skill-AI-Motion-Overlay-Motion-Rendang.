import numpy as np, glob, os, subprocess
os.chdir(os.path.dirname(os.path.abspath(__file__)))
if not os.path.exists('sfx/music.wav'): subprocess.run(['ffmpeg','-v','error','-y','-i','sfx/music.mp3','-ar','48000','-ac','2','sfx/music.wav'],check=True)
from scipy.io import wavfile
SR=48000; DUR=21.0; B=0.778
def load(p):
    sr,x=wavfile.read(p); x=x.astype(np.float32)/32768.0
    if x.ndim==1: x=np.stack([x,x],1)
    return x
def norm(x):
    m=np.abs(x).max(1); i=np.argmax(m>m.max()*0.03); x=x[max(0,i-150):]; return x/np.abs(x).max()
def trim(x,d,f=.06):
    x=x[:int(d*SR)].copy(); n=min(len(x),int(f*SR)); x[-n:]*=np.linspace(1,0,n)[:,None]; return x
def peak_t(x): e=np.convolve(np.abs(x).max(1),np.ones(480)/480,'same'); return np.argmax(e)/SR
def loudest(x,d):
    e=np.convolve(np.abs(x).max(1),np.ones(int(d*SR)),'valid'); i=np.argmax(e); y=x[i:i+int(d*SR)].copy()
    n=int(.03*SR); y[:n]*=np.linspace(0,1,n)[:,None]; y[-n:]*=np.linspace(1,0,n)[:,None]; return y
S={os.path.basename(f)[:-4]:norm(load(f)) for f in glob.glob('../igs-content-planner/sfx/*.wav')}
S['thud_light']=trim(S['thud_light'],.5); S['typing']=loudest(S['typing'],.55); S['pling']=trim(S['pling'],1.4,.5)
out=np.zeros((int(SR*DUR),2))
def add(t,name,g,pan=0.0,peak=False):
    x=S[name]; t0=t-(peak_t(x) if peak else 0); l=np.sqrt(1-pan); r=np.sqrt(1+pan)
    i=int(max(0,t0)*SR); j=min(len(out),i+len(x)); y=x[:j-i]*10**(g/20); out[i:j,0]+=y[:,0]*l; out[i:j,1]+=y[:,1]*r
# --- music bed with a real silence before the lockup ---
m=norm(load('sfx/music.wav'))[:len(out)]; env=np.ones(len(m))
def ramp(a,b,v0,v1):
    i,j=int(a*SR),int(b*SR); env[i:j]=np.linspace(v0,v1,j-i)
ramp(13.25,13.45,1,0); env[int(13.45*SR):int(14.25*SR)]=0; ramp(14.25,14.6,0.3,1); ramp(20.0,21.0,1,0)
env[:int(.4*SR)]*=np.linspace(0,1,int(.4*SR))
out[:len(m)]+=m*env[:,None]*10**(-17/20)
# --- foley on visible actions only ---
add(4*B,'wh_swipe',-14,-.5,True); add(4*B+.12,'thud_light',-13)
add(6*B,'wh_back',-15,0,True);    add(6*B+.12,'thud_light',-13)
add(8*B,'wh_big',-15,.3,True);    add(8*B+.12,'thud_light',-13)
add(10*B,'wh_air',-17,0,True)
add(9.6,'wh_windy',-17,0,True)
for tt,n in [(10.55,'pop2'),(11.0,'pop5'),(11.45,'pop7'),(12.0,'popS')]: add(tt,n,-15,(hash(n)%3-1)*.3)
add(10.95,'typing',-21)
add(13.45,'wh_swipe',-16,.5,True)
add(14.25,'pling',-13)
add(14.62,'pop2',-17)
add(17.45,'wh_big',-15,0,True)
add(18.72,'pop5',-15)
pk=np.abs(out).max(); out=out/pk*10**(-3/20)
wavfile.write('sample_mix.wav',SR,(out*32767).astype(np.int16)); print('ok',pk)

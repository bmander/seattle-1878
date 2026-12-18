"""Build the mono sound bank. Run python soundscape.py /path/to/sample-cache
with numpy, scipy, curl and ffmpeg. See public/sound/credits.txt for rights.
The walk needs only the finished bank and its index, never a remote service.
"""
from pathlib import Path
import sys, subprocess, json
import numpy as np
from scipy import signal, ndimage

out = Path("public/sound")
out.mkdir(parents=True, exist_ok=True)
cache = Path(sys.argv[1])
cache.mkdir(parents=True, exist_ok=True)
sr = 32000
rng = np.random.default_rng(18780501)
U = rng.uniform
tau = 2*np.pi

def sample(name, url):
    f = cache / (name + ".mp3")
    if not f.exists():
        subprocess.run(["curl", "-fsSL", url, "-o", f], check=True)
    return np.frombuffer(subprocess.check_output([
        "ffmpeg","-loglevel","error","-i",f,"-ac","1","-ar",str(sr),"-f","f32le","-"
    ]), dtype="<f4")

def time(seconds):
    return np.arange(round(sr*seconds))/sr

def filt(x, band, kind="bandpass", order=3):
    return signal.sosfilt(signal.butter(order,band,kind,fs=sr,output='sos'),x)

def norm(x):
    return x / max(1e-8, np.mean(x*x)**.5)

def noise(t, low, high):
    return norm(filt(rng.normal(size=t.size),[low,high]))

def fade(t, attack=.015, release=.08):
    return np.sin(1.5708*np.clip(np.minimum(t/attack,(t[-1]-t)/release),0,1))**2

def add(x, at, y):
    k = round(at*sr)
    if k < len(x):
        x[k:k+len(y)] += y[:len(x)-k]

clips, bank = {}, []
def put(name,x,loop=False):
    if loop:
        n = sr//2
        a = np.sin(np.linspace(0, np.pi/2,n))**2
        x[-n:] = x[-n:]*(1-a)+x[:n]*a
        x = x[n:]
    else:
        x = x*fade(np.arange(len(x))/sr)
    clips[name] = dict(start=(sum(map(len,bank))+sr//8)/sr,length=len(x)/sr)
    bank.extend([np.zeros(sr//8), x*(.89/max(abs(x))), np.zeros(sr//8)])

# Keep the notes, trills and spaces in individual Puget Sound phrases.
# Reduce steady modern traffic and recorder hiss before moving a call.
for file, name, low, high, cuts in [
    ("414923.m4a?1651373861","robin",1410,5950,[(.06,2.25),(2.13,4.98)]),
    ("1387942.m4a?1745286567","robin",1440,4860,[(3.46,6.6),(11.18,14.26)]),
    ("407360.wav?1651130977","song",1570,9500,[(.55,3.56),(11,14.2)]),
    ("407361.wav?1651131161","song",1580,9250,[(.71,3.94)]),
    ("662137.wav?1682725199","song",1650,9400,[(.35,3.32)]),
    ("419061.wav?1651461912","crown",1800,8240,[(.5,3.12)]),
    ("672254.wav?1682915313","crown",1750,8750,[(11.94,14.36)]),
    ("439285.m4a?1652623055","towhee",1210,5500,[(5.41,6.6),(10.61,12)]),
    ("255373.mp3?1623905962","wren",2710,10500,[(1.52,8.67)]),
]:
    x=sample(file.split('.')[0],"https://static.inaturalist.org/sounds/"+file)
    x=filt(x,[low,high],"bandpass",5)
    _,_,s=signal.stft(x,sr,nperseg=1024,noverlap=896)
    strength=abs(s)/(np.median(abs(s),axis=1,keepdims=True)+1e-10)
    mask=ndimage.gaussian_filter(np.clip((strength-1.9)/3,0,1),(.92,1.35))
    _,x=signal.istft(s*(.07+.93*mask),sr,nperseg=1024,noverlap=896)
    for a,b in cuts:
        put(name+str(sum(k.startswith(name) for k in clips)),x[round(a*sr):round(b*sr)])
x=sample("KILLDEER1","https://www.nps.gov/nps-audiovideo/legacy/mp3/nri/avElement/nri-KILLDEER1.mp3")
put("killdeer0",filt(x,1240,"highpass",5))

# Impulsive excitation of damped timber, crockery and iron modes.
def hit(freqs, decay, size=1, brightness=1):
    t=time(decay*5)
    x=noise(t,280,8000)*np.exp(-t/.003)*brightness
    for i,f in enumerate(freqs):
        x+=np.sin(tau*t*f*size+U(-.1,.1))*np.exp(-t/(decay*U(.6,1.1)))/(1+i*.48)
    return x*fade(t,.00045,.015)

for i in range(4):
    put("blow"+str(i),hit([158,304,495,983,2460,4200],.058,U(.93,1.06),1.75) +
        .43*hit([830,3165,5330],.058,U(.97,1.02),.2))
x=hit([76,132,211,336,527],.125,1,.32)
add(x,.079,.65*hit([284,417,875,2102],.043))
put("door",x)
for i in range(3):
    x=time(2.7)*0
    for k in (0,.085,.46,.49,1.32,1.9):
        add(x,k+U(.0,.055),U(.35,1)*hit([574,1392,2327,4440],U(.039,.15),U(.71,1.55),.6))
    add(x,.8,.08*noise(time(.28),530,5400)*fade(time(.28),.16,.11))
    put("cup"+str(i),x)

# A single slow shaft. Steam, rods, flywheel and saw each radiate from
# their own part of the mill. No generic industrial or wind noise track.
t=time(16.5)
phase=t*1.3125+.026*np.sin(tau*t/4)+.035*np.sin(tau*t/8)
p=phase*2 % 1
burst=(1-np.exp(-p*34))*np.exp(-4.7*p)*(1+.17*np.sin(tau*phase))
x=(.13+burst)*(noise(t,43,152)+.65*noise(t,166,385)+.22*noise(t,470,1700))
x+=burst*(.68*np.sin(tau*phase*65)+.3*np.sin(tau*phase*132))
for i in np.flatnonzero(np.diff(p)<0):
    add(x,i/sr,.66*hit([82,168,344,692],.06,1,.4))
put("engine",filt(x,39,"highpass"),True)
mesh=phase*59
x=.22*noise(t,72,430)+.06*noise(t,450,2000)
for k in range(1,9):
    x+=U(.09,.24)*np.sin(tau*mesh*k+.4*np.sin(tau*phase*4+k))/k**.62
x*=.7+.29*np.sin(tau*phase*2.0)+.12*np.sin(tau*phase*5)
for i in np.flatnonzero(np.diff(phase%1)<0):
    add(x,i/sr,U(.22,.48)*hit([108,238,587,1080],.041,1,.55))
    add(x,i/sr+.277,.24*hit([320,714,1294],.031))
put("drive",x,True)
for i,duration in enumerate([5.45,8.12,3.86]):
    t=time(duration)
    load=fade(t,.43,.69)*(.78+.09*noise(t,.85,5.3)+.105*np.sin(tau*t*.61))
    # Blade slows in the kerf. A tooth passing tone under the tearing fibres.
    rev=tau*np.cumsum(7.03-.55*load+.043*noise(t,.5,2))/sr
    teeth=rev*(42 if i!=2 else 40)
    chatter=(1+.19*np.sin(rev)+.19*np.sin(teeth)+.08*np.sin(teeth*2))
    wood=noise(t,110,501)+.74*noise(t,470,1290)+.48*noise(t,1380,4910)+.19*noise(t,5150,9900)
    x=chatter*wood*load
    for j in range(1,8):
        x+=(.08+.43*load)*np.sin(j*teeth+.27*np.sin(3*rev))/j**.64
    x+=.13*noise(t,201,1470)
    add(x,.16,1.2*hit([116,214,430,657],.12))
    add(x,duration-.46,1.36*hit([97,230,486],.10))
    put("cut"+str(i),x*fade(t,.16,.31))

# Slow feed stones and a lighter planer. Uneven loading and belt seams.
for name,hz in [("grist",69),("plane",184)]:
    t=time(12.5)
    ph=tau*(t*hz+.23*np.sin(t*3.14)+.6*np.sin(t*1.57))
    x=noise(t,76,780)+.18*noise(t,870,4180)
    x+=sum(.46*np.sin(ph*j)/j**.74 for j in range(1,7))
    x*=.76+.18*np.sin(tau*t*1.75)+.06*noise(t,.25,1.5)
    if name=="plane":
        x+=noise(t,400,3260)*np.clip(np.sin(tau*t*.25),0,1)*(1+.46*np.cos(ph*3))
    else:
        x=filt(x,470,"lowpass")
    put(name,x,True)

# A few cars taking up slack, iron on iron and a brief release of steam.
for i in range(2):
    t=time(6.7)
    x=.042*noise(t,53,225)*fade(t,1.7,2.9)
    for k in [.12,.47,1.2,1.55,2.37,2.72]:
        add(x,k,.14*hit([95,234,411,779],.105,1,.7))
    for k,v in [(2.83,1),(2.89,.56),(3.25,.65),(3.81,.34),(3.94,.21)]:
        add(x,k+U(-.02,.02),v*hit([78,144,294,479,884,1702],.18,U(.92,1.02),1.1))
        add(x,k,.24*v*hit([528,1230,2200,3621],.49,1,.24))
    add(x,4.2,.081*noise(time(1.95),430,6310)*fade(time(1.95),.18,1.75))
    put("cars"+str(i),x)
t=time(3.6)
put("steam",(.31*noise(t,99,440)+noise(t,640,5400))*fade(t,.34,3.15))
# An original, imperfectly repeated parlour exercise, played with the
# Salamander samples. Time and touch differ even on the second attempt.
samples={}
for n,key in enumerate("A2 C3 Ds3 Fs3 A3 C4 Ds4 Fs4 A4 C5".split()):
    wave=sample(key,"https://tonejs.github.io/audio/salamander/"+key+".mp3")
    wave=wave[np.argmax(abs(wave)>.003):]
    samples[45+3*n]=wave/np.std(wave[:sr//2])

def note(midi,dur):
    key=min(samples,key=lambda i:abs(i-midi))
    w=samples[key]
    t=time(dur+.16)
    return np.interp(sr*t*2**((midi-key)/12+U(-.001,.001)),np.arange(len(w)),w)*fade(t,.002,.19)

measures=[(48,52,55,[64,67,72]), (47,53,55,[71,69,67]), (45,52,57,[64,69,72]),
          (43,50,55,[71,0,67]), (41,48,57,[69,72,76]), (40,48,55,[74,72,67]),
          (43,50,53,[65,62,71]), (48,52,55,[72,0,0])]
for take in range(2):
    x=np.zeros(sr*19)
    at=.12
    for bar,(bass,third,fifth,melody) in enumerate(measures):
        if take and bar==5:
            add(x,at,.57*note(73,.31))
            at+=1.23
        for beat,pitch in enumerate(melody):
            dt=U(.485,.556)+(bar==7)*.13
            if beat==0:
                add(x,at,.46*note(bass,1.03))
            else:
                for j,n in enumerate([third,fifth]):
                    add(x,at+j*.017,U(.13,.24)*note(n,.36))
            if pitch:
                add(x,at+U(-.019,.035),U(.55,.78)*note(pitch,1.62 if bar==7 else dt*1.13))
            at+=dt
    t=time(.65)
    ir=rng.normal(size=len(t))*np.exp(-t*10)*fade(t,.03,.1)
    x+=signal.fftconvolve(x,ir/np.linalg.norm(ir))[:len(x)]*.38
    put("piano"+str(take),filt(x[:round(sr*(at+1))],1150,"lowpass",2))

# Measure the encoded file itself. Use A-weighted energy in octave bands
# around the loudest 1 s (125 ms for impacts). Each level is RMS dBFS.
file=out/"evening.mp3"
subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar",str(sr),"-ac","1",
                "-i","-","-b:a","96k",file],input=np.concatenate(bank).astype("<f4").tobytes(),check=True)
data=np.frombuffer(subprocess.check_output([
    "ffmpeg","-v","error","-i",file,"-f","f32le","-"]),dtype="<f4")
# Keep the separately licensed bark as an independent file.
dog=sample("dog","https://upload.wikimedia.org/wikipedia/commons/a/a2/Barking_of_a_dog.ogg")
dog=filt(dog,[110,4520])*fade(np.arange(len(dog))/sr)
file=out/"bark.mp3"
subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar",str(sr),"-ac","1",
                "-i","-","-b:a","96k",file],input=(dog*.87/max(abs(dog))).astype("<f4").tobytes(),check=True)
bark=np.frombuffer(subprocess.check_output(["ffmpeg","-v","error","-i",file,"-f","f32le","-"]),dtype="<f4")
clips["bark"]=dict(start=0,length=len(bark)/sr)
for name,clip in clips.items():
    k=round(clip["start"]*sr)
    x=data[k:k+round(clip["length"]*sr)]
    if name=="bark": x=bark
    window=min(len(x),sr//8 if name.startswith(("blow","cars","cup","bark","door")) else sr)
    f=np.fft.rfftfreq(window,1/sr)
    ff=f*f
    a=1.2589*12194**2*ff**2/((ff+20.6**2)*np.sqrt((ff+107.7**2)*(ff+737.9**2))*(ff+12194**2))
    frames=np.lib.stride_tricks.sliding_window_view(x,window)[::window//2]
    power=2*abs(np.fft.rfft(frames)*a/window)**2
    best=power[np.argmax(power.sum(axis=1))]
    band=np.histogram(f,[0,*[125*2**j/np.sqrt(2) for j in range(7)],sr/2],weights=best)[0]
    clip["db"]=round(10*np.log10(best.sum()),2)
    clip["bands"]=np.round(band/best.sum(),6).tolist()
    print(name,clip['db'],clip['bands']) if name in ('engine','drive','cut0','blow0','robin0','piano0','cars0') else None
(out/"bank.json").write_text(json.dumps(clips,indent=1)+"\n")

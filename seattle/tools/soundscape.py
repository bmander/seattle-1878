"""Build the mono sound bank. Run python3 -m seattle.tools.soundscape /path/to/sample-cache
with numpy, scipy, curl and ffmpeg. See public/sound/credits.txt for rights.
The walk needs only the finished bank and its index, never a remote service.
"""
from pathlib import Path
import sys, subprocess, json
import numpy as np
from scipy import signal, ndimage
from seattle.paths import PUBLIC
from seattle.tools.soundsplit import split

out = PUBLIC/"sound"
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

# Keep successive blows from each performance together. In particular
# preserve the setting taps, changing resonance and the final decay.
for file,low,phrases in [
    ("207/207782_2046066",125,[(.10,1.97),(2.03,4.464)]),
    ("337/337816_4451798",168,[(0,4.277)]),
    ("342/342542_6148875",135,[(0,1.4)]),
    ("496/496268_10773661",108,[(2.13,3.99),(7.30,8.72)]),
]:
    name=file.split("/")[1].split("_")[0]
    recording=sample(name,"https://cdn.freesound.org/previews/"+file+"-hq.mp3")
    recording=filt(recording,[low,10300],"bandpass",3)
    for a,b in phrases:
        i=sum(k.startswith("blow") for k in clips)
        put("blow"+str(i),recording[round(a*sr):round(b*sr)])

x=hit([76,132,211,336,527],.125,1,.32)
add(x,.079,.65*hit([284,417,875,2102],.043))
put("door",x)
for i in range(3):
    x=time(2.7)*0
    for k in (0,.085,.46,.49,1.32,1.9):
        add(x,k+U(.0,.055),U(.35,1)*hit([574,1392,2327,4440],U(.039,.15),U(.71,1.55),.6))
    add(x,.8,.08*noise(time(.28),530,5400)*fade(time(.28),.16,.11))
    put("cup"+str(i),x)

# Reconstructed machinery, after Colman's 1875 refit. See the sources and
# limits in credits.txt. Whole turns over 16 s keep both valve cycles seamless.
def mill_beds():
    t=time(16.5)
    cycle=tau*t/16

    def crank(turns,offset):
        # Small governor corrections and twice-per-turn flywheel speed ripple.
        angle=turns*cycle+offset+.066*np.sin(2*cycle+offset)+.033*np.sin(3*cycle-offset)
        return angle+.008*np.sin(2*angle)

    def exhaust(angle):
        # One port opens on each half-turn. Initial blowdown through an
        # opening valve, then the piston sweeps the last steam out more slowly.
        # Use crank angle so the whole release stretches under load.
        stroke=(angle/np.pi)%1
        opening=1-np.exp(-(stroke/.048)**2)
        closing=np.clip((1-stroke)/.18,0,1)**2
        pressure=1+.12*np.cos(angle)+.09*np.sin(3*cycle+.7)+.06*np.cos(5*cycle)
        jet=pressure*opening*closing*np.exp(-stroke/.148)
        sweep=np.sin(np.pi*stroke)**2*pressure
        return jet,sweep

    def roll(low,high):
        # Equal-power overlap of uncorrelated noise at the loop seam.
        x=noise(t,low,high)
        n=sr//2
        a=np.linspace(0,np.pi/2,n)
        x[:n]=x[-n:]=x[:n]*np.sin(a)+x[-n:]*np.cos(a)
        return x

    # Encode whole turns, then trim the main shaft from 56.25 to 55 rpm
    # in Web Audio. Keep the low resonances while shortening the release.
    main_turns,aux_turns=15,23
    shaft=crank(main_turns,.55)
    jet,sweep=exhaust(shaft)
    body=.48*roll(76,164)+.62*roll(138,343)+.26*roll(313,684)
    pipe=.54*roll(104,127)+.41*roll(177,229)+.22*roll(346,411)
    steam=.36*roll(560,1470)+.105*roll(1500,3400)
    x=body*(.68+1.14*jet+.08*sweep)+pipe*(.31+1.55*jet)
    x+=steam*(.25+1.12*jet+.21*sweep)
    put("engine",x,True)
    clips["engine"]["turns"]=main_turns

    # The smaller engine and finishing drive share a location. Its own
    # exhaust has a higher, narrower throat and never follows the big saw.
    aux=crank(aux_turns,2.32)
    jet,sweep=exhaust(aux)
    mesh=aux*54
    drive=.42*roll(116,365)+.44*roll(338,795)+.15*roll(741,1670)
    x=drive*(.93+.05*sweep)
    for k,level in enumerate([.062,.128,.161,.115,.083,.052,.038],1):
        x+=level*np.sin(mesh*k+U(0,tau)+.14*np.sin(aux+k))
    bearings=.21*roll(224,242)+.12*roll(452,475)+.09*roll(613,648)
    x+=bearings
    x*=1+.025*np.sin(aux)+.06*np.sin(2*cycle)
    # Independent noise keeps the jet distinct from the belts and leaves
    # the seed for the rest of town unchanged.
    small=np.random.default_rng(18780502)
    def vent(low,high):
        return norm(filt(small.normal(size=t.size),[low,high]))
    throat=.52*vent(204,296)+.54*vent(410,768)+.24*vent(830,1780)
    hiss=.21*vent(1200,3250)
    x+=throat*(2.48*jet+.09*sweep)+hiss*(1.64*jet+.18*sweep)
    put("drive",x,True)
    clips["drive"]["turns"]=aux_turns

mill_beds()
for i,duration in enumerate([5.45,8.12,3.86]):
    t=time(duration)
    # Feed the log gradually into the blade. Its pitch sags under load,
    # then recovers as the cut clears. No percussive entry or end stop.
    load=fade(t,.84,1.04)*(.82+.038*noise(t,.55,3.8)+.058*np.sin(tau*t*.61))
    rev=tau*np.cumsum(7.03-.46*load+.023*noise(t,.5,2))/sr
    teeth=rev*(42 if i!=2 else 40)
    wood=.6*noise(t,145,470)+.73*noise(t,380,1060)+.33*noise(t,940,2950)+.08*noise(t,3190,6800)
    x=wood*load*(1+.054*np.sin(rev)+.117*np.sin(teeth))
    for j in range(1,7):
        x+=(.055+.22*load)*np.sin(j*teeth+.24*np.sin(3*rev))/j**.74
    x+=.13*noise(t,215,1230)
    put("cut"+str(i),x*fade(t,.51,.76))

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
bed=file=cache/"evening.mp3"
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
    if "turns" in clip:
        # Test the measured modulation of the encoded steam, including the
        # loop boundary. A double-acting cylinder releases twice per turn.
        steam=filt(x,[300,2300],order=2)
        energy=np.mean(steam.reshape(-1,sr//100)**2,axis=1)
        envelope=ndimage.gaussian_filter1d(energy,2,mode="wrap")
        spectrum=abs(np.fft.rfft(envelope))
        beats=2*clip["turns"]
        if np.argmax(spectrum[4:])+4!=beats or spectrum[beats]<.05*spectrum[0]:
            raise ValueError(f"Missing exhaust rhythm in {name}")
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
# The page fetches the birds in every year and the rest only for 1878.
split(bed,out,clips)
(out/"bank.json").write_text(json.dumps(clips,indent=1)+"\n")

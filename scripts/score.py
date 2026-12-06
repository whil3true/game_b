"""Render the two original stereo loops and the pulse layer. Requires NumPy and FFmpeg."""
from pathlib import Path
import math
import subprocess
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public' / 'sound'
OUT.mkdir(exist_ok=True)
SR = 24000
rng = np.random.default_rng(7633)
def pitch(n): return 440 * 2 ** ((n-69)/12)
def note(midi, length, voice):
    t = np.arange(int(SR*length))/SR
    f = pitch(midi); phi = 2*np.pi*f*t
    if voice == 'bow':
        phi = phi + .19*np.sin(2*np.pi*4.4*t)
        signal = sum(np.sin(phi*i+.08*i)*g for i,g in [(1,.75),(2,.28),(3,.16),(4,.08),(5,.04)])
        env = np.minimum(1,t/.42)*np.minimum(1,(length-t)/.55)*(.84+.12*np.sin(t*2.7))
    elif voice == 'bell':
        signal = sum(np.sin(phi*ratio)*g*np.exp(-t*decay) for ratio,g,decay in [(1,.85,1.3),(2.01,.31,2.1),(2.70,.20,3.8),(4.13,.14,4.2),(5.4,.08,6.1)])
        env = np.minimum(1,t/.012)*np.minimum(1,(length-t)/.2)
    elif voice == 'pluck':
        signal = sum(np.sin(phi*i+.05*i)*np.exp(-t*(2.5+i*.82))/(i**1.1) for i in range(1,8))
        env = np.minimum(1,t/.008)*np.minimum(1,(length-t)/.12)
    elif voice == 'skin':
        signal = np.sin(2*np.pi*(f*t+3.1*(1-np.exp(-21*t))))*np.exp(-t*9)+rng.normal(0,.15,len(t))*np.exp(-t*51)
        env = np.minimum(1,t/.004)*np.minimum(1,(length-t)/.06)
    else:
        signal = rng.normal(0,.32,len(t))*np.exp(-t*31)
        env = np.minimum(1,t/.009)*np.minimum(1,(length-t)/.035)
    return signal*env
def render(name,bpm,drums=False):
    beat=60/bpm; duration=beat*4*12; size=round(SR*duration)
    mix=np.zeros((size,2),dtype=np.float64)
    def add(start,n,length,voice,volume,pan=0):
        mono=note(n,length,voice)*volume
        stereo=mono[:,None]*np.array([math.cos((pan+1)*math.pi/4), math.sin((pan+1)*math.pi/4)])[None,:]
        idx=round(start*SR)%size; first=min(len(stereo),size-idx)
        mix[idx:idx+first]+=stereo[:first]
        if first<len(stereo):mix[:len(stereo)-first]+=stereo[first:]
    # A twelve-bar answer to a descending four-note subject.
    roots=[50,50,46,48,53,48,43,45,46,48,45,50]
    modes=[3,3,4,4,4,4,3,3,4,4,4,3]
    lead=[[12,7,5],[3,5,7],[12,9,7],[7,4,2],[9,7,4],[12,7,4],[7,5,3],[7,4,2],[12,9,7],[4,7,9],[7,4,1],[7,5,0]]
    for bar,(root,third) in enumerate(zip(roots,modes)):
        st=bar*4*beat
        if drums:
            for at,n,v in [(0,36,.50),(1.5,44,.20),(2.75,38,.31)]:
                add(st+at*beat,n,.48,'skin',v,-.16+at*.11)
            for i in [1,3,4,6,7]:
                add(st+(i*.5+.018)*beat,66,.16,'brush',.25 if i%2 else .13,.47)
            continue
        for offset,pan,level in [(0,-.44,.15),(7,.34,.10),(12+third,.22,.077)]:
            add(st,root+offset-12,4.37*beat,'bow',level,pan)
        arp=[0,7,12,third+12,7,12,third,7]
        for i,k in enumerate(arp):
            add(st+(i*.5+.014*(i%2))*beat,root+k,1.60,'pluck',(.22 if i%3==0 else .13)*(1 if name=='soundings' else .74),-.45+i*.11)
        for i,k in enumerate(lead[bar]):
            add(st+[.03,1.62,3.03][i]*beat,root+k+12,2.42,'bell',.12 if i==0 else .078,.38-i*.31)
    if not drums:
        for i,delay in enumerate([.19,.33,.47,.71]):
            mix+=np.roll(mix[:,::-1],round(SR*delay),axis=0)*(.11/(1+i))
        t=np.arange(size)/SR
        for ch in range(2):
            grains=rng.normal(0,1,size);wind=np.convolve(grains,np.ones(100)/100,'same')
            mix[:,ch]+=wind*(.07+.06*np.sin(t/duration*math.tau*5+ch*.8))
    # Circular mixing gives note tails and the ambience continuous loop boundaries.
    audio=np.int16(np.clip(mix*(.85 if drums else .88),-1,1)*32766)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','pipe:0','-c:a','libvorbis','-q:a','4',str(OUT/(name+'.ogg'))],input=audio.tobytes(),check=True)
render('chartroom',72)
render('soundings',92)
render('undertow',92,True)

"""Rebuild original seamless surface textures and engraved instrument plates."""
from pathlib import Path
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[1] / 'public' / 'art'
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(411)
n = 256
y, x = np.mgrid[:n, :n] / n
noise = np.zeros((n,n))
for waves, amp in [(3,.44),(7,.22),(17,.13),(41,.07)]:
    for _ in range(5):
        a,b=rng.integers(-waves,waves+1,2)
        noise += amp / 3 * np.sin(2*math.pi*(a*x+b*y)+rng.random()*6.28)
fine = rng.normal(0, .055, (n,n))
grain = np.clip(231 + 24*noise + 70*fine, 194, 251).astype('uint8')
im=Image.fromarray(grain)
dr=ImageDraw.Draw(im)
for _ in range(1850):
    a,b=rng.integers(0,n,2)
    dr.line((a,b,a+rng.integers(1,5),b+1),fill=int(rng.integers(199,246)))
im.save(OUT/'salt.png',optimize=True)
ripple=np.clip(127+noise*91+fine*36,0,255).astype('uint8')
Image.fromarray(ripple).save(OUT/'current.png',optimize=True)

S=384
gold=(227,197,135,255); muted=(156,142,102,220); pale=(247,230,181,255); blue=(113,174,164,255)
def plate(name):
    im=Image.new('RGBA',(S,S));d=ImageDraw.Draw(im)
    def xy(x,y):return (S*(.5+x*.43),S*(.5+y*.43))
    def path(points,col=gold,w=2):d.line([xy(x,y) for x,y in points],fill=col,width=w,joint='curve')
    def ring(x,y,r,ry=None,col=gold,w=2):
        ry=r if ry is None else ry
        d.ellipse([xy(x-r,y-ry),xy(x+r,y+ry)],outline=col,width=w)
    def oval(r,tilt,phase=0,col=gold,w=3):
        pts=[]
        for a in np.linspace(0,math.tau,260):
            xx=r*math.cos(a); yy=r*math.sin(a)*tilt
            pts.append((xx*math.cos(phase)-yy*math.sin(phase),yy*math.cos(phase)+xx*math.sin(phase)))
        path(pts,col,w)
    if name in ['seal','pulse','echo']:
        ring(0,0,.70,col=gold,w=3);oval(.66,.38,-.55,blue,3);oval(.68,.37,1.10,gold,3)
        if name=='seal':
            ring(0,0,.88,col=muted); ring(0,0,.96,col=gold)
            for i in range(72):
                a=math.tau*i/72;l=.78 if i%6==0 else .86
                path([(math.cos(a)*l,math.sin(a)*l),(math.cos(a)*.95,math.sin(a)*.95)],gold,3 if i%6==0 else 1)
        path([(-.54,.70),(.57,-.72),(.13,-.04),(-.54,.70)],pale,4);ring(0,0,.11,col=pale,w=3)
    if name in ['cast','range','fork']:
        for a in ([0] if name!='fork' else [-.39,.35]):
            pts=[(-.65,.71),(-.27,.13),(.65,-.70),(.25,-.06),(-.4,.51)]
            def turn(v):return (v[0]*math.cos(a)-v[1]*math.sin(a),v[0]*math.sin(a)+v[1]*math.cos(a))
            path([turn(v) for v in pts],pale,5)
            path([turn(v) for v in [(-.53,.39),(-.13,.53),(.02,.37)]],blue,4)
        for i in range(4):path([(-.70+i*.09,.36-i*.17),(-.44+i*.09,.13-i*.17)],muted,2)
    if name in ['recall','snare','mend']:
        for k in range(3 if name!='mend' else 6):
            pts=[]
            for a in np.linspace(0,math.tau,150):
                xx=(.58-k*.06)*math.sin(a+.16*k);yy=.52*math.sin(a*2+.18*k)
                pts.append((xx*.91+yy*.29,yy*.91-xx*.29))
            path(pts,gold if k%2==0 else blue,3)
        ring(0,0,.12,col=pale,w=3)
    if name in ['dash','wake','well']:
        for i in range(6):
            pts=[]
            for k in range(80):
                xx=-.76+k/52;yy=.25*math.sin(xx*3+i*.16)+i*.12-.32-xx*.35
                pts.append((xx,yy))
            path(pts,pale if i in (0,5) else blue,4 if i in (0,5) else 2)
    im.resize((192,192),Image.Resampling.LANCZOS).save(OUT/(name+'.png'),optimize=True)
for name in ['seal','cast','recall','dash','pulse','fork','wake','snare','mend','range','echo','well']:plate(name)

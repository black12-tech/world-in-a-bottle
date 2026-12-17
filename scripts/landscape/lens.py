"""Turn original radiance masks into wrapped, optically prefiltered atlas strips."""
from pathlib import Path
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

raw = Path(sys.argv[1])
out = Path(__file__).resolve().parents[2]/'src/valley'
out.mkdir(exist_ok=True)
w,h = 8192,1024
rng=np.random.default_rng(1978)
def load(name,top,height):
    im=Image.open(raw/(name+'.png'))
    assert im.size==(8192,2048)
    return np.asarray(im.crop((0,top,w,top+height)))
def wrap(a,s):
    return gaussian_filter(a.astype('f'),(s,s,0),mode=['nearest','wrap','nearest'],truncate=3.)
def save(pixels,name,quality=96):
    im=Image.fromarray(np.clip(pixels+.5,0,255).astype('uint8'))
    im.save(out/(name+'.webp'),quality=quality,lossless=name=='aperture',method=4)
    if name in ('trees','roofs'):
        im.resize((im.width//2,im.height//2),Image.Resampling.LANCZOS).save(out/(name+'-small.webp'),quality=97,method=4)

# Optical point-spread functions with a faint rim and a much wider halation.
lens=np.zeros((h,w,3),np.float32)
def source(x,y,r,level,channel):
    # Keep lamps behind the opening composition quieter than shop windows.
    if channel!=1: level*=1.-.70*np.exp(-((x-3890.)/147.)**2)
    r*=.5
    x,y=x*.5,y*.5
    k=int(r*3+1)
    ix=np.arange(int(x)-k,int(x)+k+1)
    iy=np.arange(max(0,int(y)-k),min(h//2,int(y)+k+1))
    d=np.sqrt((ix-x)**2+(iy[:,None]-y)**2)/r
    power=np.clip((1.08-d)*5.,0,1)*(.72+.22*np.exp(-((d-.88)/.14)**2))
    power+=.24*np.exp(-d*d*.5)
    lens[iy[:,None],ix%4096,channel]+=power*level

# Red and blue correspond to incandescent and cooler street lamps. Green is
# small pinholes and glints in the tree canopy, sampled at a different depth.
houses=load('village',704,768)
save(wrap(houses,2.0),'roofs')
Y,X=np.where(houses[:,:,2]>146)
for n in rng.choice(len(X),270,replace=False):
    power=rng.uniform(20,168)
    source(X[n],Y[n]+320,rng.uniform(6,18),power,0 if rng.random()<.83 else 2)
del houses
trees=load('forest',384,1024)
save(wrap(trees,1.95),'trees')
Y,X=np.where((trees[:,:,2]>55)&(trees[:,:,0]<251))
for n in rng.choice(len(X),1000,replace=False):
    source(X[n],Y[n],rng.uniform(3,13),rng.uniform(12,94),1)
for j in range(42):
    sx=rng.uniform(0,w)
    for k in range(rng.integers(3,14)):
        source(sx+rng.normal()*44,rng.uniform(641,798),rng.uniform(7,22),rng.uniform(9,104),0 if rng.random()<.85 else 2)
save(wrap(lens[:512,:4096],.7),'aperture',98)

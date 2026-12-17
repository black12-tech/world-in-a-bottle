"""Precompute periodic cloud density, overlapping wooded ridges and their illumination."""
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from PIL import Image

out = Path(__file__).resolve().parents[2]/'src/valley'
out.mkdir(exist_ok=True)
rng = np.random.default_rng(1982)
W,H = 4096,768
y,x = np.indices((H,W), dtype=np.float32)

def irregular(u,v,n,m):
    grid = rng.standard_normal((m,n),dtype=np.float32)
    return map_coordinates(grid,[v*m/H,u*n/W],order=1,mode='grid-wrap')
def octaves(u,v,k,n,m):
    return sum(irregular(u,v,n<<i,m<<i)*.58**i for i in range(k))
def saturate(a):
    return np.clip(a,0.,1.)

stretch = octaves(x,y,5,11,8)
warp = y+stretch*13
cloud = octaves(x+stretch*29,warp,6,14,11)
cloud = saturate(.76*cloud+.22)*saturate(.8+stretch*.35)
cloud = .69*cloud + .29*saturate(octaves(x,warp,4,12,24)*.6+.2)
depth = np.zeros_like(y)
shade = np.zeros_like(y)
for i in range(5):
    ridge = octaves(x[0],y[0],8,8+i*3,1)
    horizon = 392+31*i+ridge*(26-3*i)+rng.standard_normal(W)*1.5
    folds = octaves(x+stretch*12+y*.3,y,5,100,8)
    elevation = y-horizon
    # Delicate forest at the crest, long broken facets below.
    mass = saturate(.5+elevation*.52)
    sun = saturate(.5+.16*folds+.035*stretch-.004*elevation)
    depth = depth*(1-mass)+mass*(.2+.175*i)
    shade = shade*(1-mass)+sun*mass
val = np.stack([cloud*.87,depth,shade],axis=2)
val = gaussian_filter(val,[2.15,2.15,0],mode=['nearest','wrap','nearest'])
Image.fromarray((val*255+.5).astype(np.uint8)).save(out/'hills.webp',quality=98,method=4)

"""The pen that draws the mesh of the town, and what it leaves for walking.

A builder gets one as `t`. It says where to draw with chunk() and rotate(), and
draws with box(), pole() and face(). Points are survey metres.

    t.chunk()            into the mesh of the town, which is always there
    t.chunk(x, y, 1)     into the tile of 64 m at that place, 1 or 2 for finer work
    t.rotate(x, y, a)    turn all that follows around that place. rotate() ends it
    t.mask = 64          added to every material: which years the piece belongs to, see eras.py
    t.block(x, y, w, d)  something that one cannot walk through

A material is a number of shaders.js. This module knows nothing of Seattle. What
else the builders find on t is in Town, town.py.
"""
import gzip, json, math
from collections import defaultdict
from math import cos, pi, sin
import numpy as np
from seattle.paths import PUBLIC

root=PUBLIC/"coast"
S=64

class Pen:
 def __init__(self):
  self.angle=0;self.cx=self.cy=0
  # Vertices, triangles and signs of each tile.
  self.bins=defaultdict(lambda:[[],[],[]])
  # home is where chunk() goes back to: 'outer' for what is far outside the town.
  self.tile=self.home='base'
  self.mask=0
  self.obstacles=[];self.footprints=[];self.docks=[]
  # Filled at the end of the bake by owners.py.
  self.vertex_owners={};self.sign_owners={}
 def transform(self,x,y):
  angle,cx,cy=self.angle,self.cx,self.cy
  return cx+cos(angle)*(x-cx)-sin(angle)*(y-cy),cy+sin(angle)*(x-cx)+cos(angle)*(y-cy)
 def rotate(self,x=0,y=0,a=0):
  self.cx,self.cy,self.angle=x,y,a
 def chunk(self,x=0,y=0,l=0):
  x,y=self.transform(x,y)
  self.tile=self.home if not l else f'{math.floor(x/S)}_{math.floor(y/S)}_{l}'
 def face(self,m,*pts,ao=26,uv=False,leaf=(0,0)):
  a,b,_=self.bins[self.tile];i=len(a)
  for j,p in enumerate(pts):
   u,v=([(0,0),(255,0),(255,255),(0,255)][j] if uv else leaf)
   a.append((*self.transform(p[0],p[1]),p[2],m+self.mask,*(p[3:] if len(p)>3 else (u,v,ao))))
  b.extend([i,i+1,i+2])
  if len(pts)==4:b.extend([i,i+2,i+3])
 def box(self,m,x,y,z,w,d,h,ao=25):
  face=self.face
  u=x-w/2;v=y-d/2
  P=[(u,v,z),(u+w,v,z),(u+w,v+d,z),(u,v+d,z)];Q=[(a,b,z+h) for a,b,_ in P]
  for i in range(4):face(m,P[i-1],P[i],Q[i],Q[i-1],ao=ao)
  face(m,*Q,ao=ao);face(m,*P[::-1],ao=ao)
 def pole(self,m,a,b,r,R=None,N=7):
  face=self.face
  if R is None:R=r
  v=np.subtract(b,a,dtype=float);v/=np.linalg.norm(v)
  axis=np.cross(v,[1,0,0] if abs(v[0])<.8 else [0,1,0]);axis/=np.linalg.norm(axis);y=np.cross(v,axis)
  p=[];q=[]
  for i in range(N):
   w=axis*cos(i*2*pi/N)+y*sin(i*2*pi/N)
   p.append(a+r*w);q.append(b+R*w)
  for i in range(N):
   face(m,p[i-1],p[i],q[i],q[i-1])
   face(m,p[i],p[i-1],a);face(m,q[i-1],q[i],b)
 def block(self,x,y,w,d):
  angle,transform,obstacles=self.angle,self.transform,self.obstacles
  if angle and abs(sin(2*angle))<1e-6:
   x,y=transform(x,y)
   if abs(sin(angle))>.5:w,d=d,w
  elif angle:
   n,m=math.ceil(w),math.ceil(d)
   for i in range(n):
    for j in range(m):
     u,v=transform(x+w*((i+.5)/n-.5),y+d*((j+.5)/m-.5));obstacles.append([round(u-.49,2),round(v-.49,2),round(u+.49,2),round(v+.49,2)])
   return
  obstacles.append([round(x-w*.5,2),round(y-d*.5,2),round(x+w*.5,2),round(y+d*.5,2)])
 def retired(self,draw,*a,**k):
  """Draw something into nothing, because every later building depends on the random numbers it takes."""
  kept=self.bins,self.tile,len(self.obstacles),len(self.footprints)
  self.bins=defaultdict(lambda:[[],[],[]])
  draw(*a,**k)
  self.bins,self.tile=kept[:2];del self.obstacles[kept[2]:],self.footprints[kept[3]:]
 def write(self,name,*tiles,fileobj=None):
  vertex_owners,sign_owners=self.vertex_owners,self.sign_owners
  parts=[];packed=[];hung=[]
  for (a,b,signs),part in zip(tiles,[name,'outer']):
   v=np.array(a);pos=v[:,:3];lo=pos.min(0);step=np.maximum(pos.max(0)-lo,.001)/65535
   indices=np.array(b,'<i4')
   parts.append(dict(name=part,origin=lo.tolist(),step=step.tolist(),count=len(v),indices=len(b)))
   hung+=sign_owners.get(part,[])
   packed+=[np.rint((pos-lo)/step).astype('<u2').view('u1').T.tobytes(),v[:,3:].astype('u1').T.tobytes(),
            np.diff(indices,prepend=np.int32(0)).view('u1').reshape(-1,4).T.tobytes()]
   if part in vertex_owners:
    # Whose each vertex is, as its difference to the one before.
    parts[-1]['owners']=True
    packed.append(np.diff(vertex_owners[part],prepend=np.uint16(0)).view('u1').reshape(-1,2).T.tobytes())
  with gzip.GzipFile(str(root/(name+'.bin')),'wb',compresslevel=5,mtime=0,fileobj=fileobj) as f:
   meta=dict(parts=parts,signs=[s for t in tiles for s in t[2]])|(dict(signOwners=hung) if hung else {})
   f.write((json.dumps(meta)+'\n').encode())
   for block in packed:f.write(block)

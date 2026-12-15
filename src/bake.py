"""Bake visibility, compact mesh attributes and write the viewer's static resource."""
import numpy as np, json,gzip,sys
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
inp=np.load('scene.npz')
meta=json.loads(str(inp['meta']))
meshes=['house','college','land']
scene=EmbreeScene()
shape=TriangleMesh(scene,np.concatenate([inp[k][:,:,:3] for k in meshes]).copy(order='C'))
buf=bytearray();meta['parts']=[]
def bake(A):
 pts=A[:,:,:3].copy()
 normal=np.cross(pts[:,1]-pts[:,0],pts[:,2]-pts[:,0])
 normal/=np.maximum(np.linalg.norm(normal,axis=1)[:,None],1e-10)
 # move samples inward from corner discontinuities
 orig=pts*.958+pts.mean(axis=1)[:,None,:]*.042+normal[:,None,:]*.0045
 visibility=np.zeros(pts.shape[:2],'f')
 total=visibility.copy()
 for i in range(27):
  z=(i+.5)/27;r=np.sqrt(1-z*z)
  d=np.array([r*np.cos(i*2.4),r*np.sin(i*2.4),z],'f')
  w=np.maximum((normal*d).sum(axis=1),0)
  mask=w>0
  start=orig[mask].reshape(-1,3)
  directions=np.broadcast_to(d,start.shape).copy()
  dist=np.full(len(start),8.0,'f')
  hits=scene.run(start,directions,dists=dist,query='INTERSECT')
  visibility[mask]+=w[mask,None]*(hits.reshape(-1,3)<0)
  total[mask]+=w[mask,None]
 return (visibility+.35)/(total+1.6)
def write(name,A):
 p=A[:,:,:3]
 lo=p.min(axis=(0,1));scale=np.maximum(p.max(axis=(0,1))-lo,1e-6)/65535
 xyz=np.round((p-lo)/scale).astype('<u2')
 ao=np.full(p.shape[:2],.8) if name=='land' else bake(A)
 data=np.concatenate([xyz.view('u1'),A[:,:,3:4].astype('u1'),np.rint(A[:,:,4:6]*255).astype('u1'),np.rint(ao[:,:,None]*31).astype('u1')],axis=2)
 sig=data.reshape(-1,10).view('V10').ravel()
 v,ind,rev=np.unique(sig,return_index=True,return_inverse=True)
 # Remap by first occurrence to preserve vertex locality and allow small index deltas.
 order=ind.argsort()
 inv=order.argsort()
 vertex=v[order].view('u1').reshape(-1,10)
 ix=inv[rev.ravel()]
 meta['parts'].append(dict(name=name,origin=lo.tolist(),step=scale.tolist(),count=len(v),indices=len(ix)))
 buf.extend(vertex.T.copy().tobytes())
 delta=np.diff(ix,prepend=0).astype('<i4')
 buf.extend(delta.view('u1').reshape(-1,4).T.copy().tobytes())
 print(name,len(v),len(ix)//3,np.mean(ao),flush=True)
for k in meshes:write(k,inp[k])
header=json.dumps(meta,separators=(',',':')).encode()+b'\n'
with gzip.open('public/grounds.bin','wb',compresslevel=8) as f:f.write(header);f.write(buf)

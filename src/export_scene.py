"""Run in Blender 4.3 with Horton-Gloaming.blend open. Output scene.npz for bake.py."""
import bpy, math, json, sys, numpy as np
from mathutils import Matrix
from collections import defaultdict
s=bpy.context.scene
grid=Matrix.Rotation(math.radians(-32.5),4,'Z')
# Shaders use stable surface IDs even if Blender reorders the objects.
mats={name:i for i,name in enumerate(['Stone', 'Clapboard', 'Pearl', 'Paint', 'Ivory', 'Shadow', 'Glazing', 'Reflection', 'Lamp | tea', 'Lamp | honey', 'Lamp | straw', 'Lamp | candle', 'Walnut', 'Panel', 'Bronze', 'Shingles', 'Seam', 'Brick', 'Oxide', 'Zinc', 'Cedar', 'Slate', 'Barnwood', 'Fir boards', 'Tan', 'Meadow', 'Soil', 'Summer pasture', 'Dark sash', 'Lace', 'Wet flag 2', 'Wet flag 1', 'Wet flag 4', 'Wet flag 0', 'Wet flag 3', 'Lantern glass', 'Branch', 'Leaf4', 'Leaf2', 'Bark', 'Leaf0'])}

data=defaultdict(list)
trees=[]
def attrs(seq,k,n,t):
 v=np.empty(len(seq)*n,dtype=t);seq.foreach_get(k,v);return v.reshape(-1,n)
def mid(name):
 if name not in mats:raise ValueError("Assign a palette entry to "+name)
 return mats[name]
def mesh(o,mat):
 m=o.data
 p=attrs(m.vertices,'co',3,'f')@mat[:3,:3].T+mat[:3,3]
 if o.name.startswith('Hill '):
  h=p.reshape(503,401,3)[::2,::2,:].copy()
  h[-1]=p.reshape(503,401,3)[-1,::2,:]
  v=np.arange(h.shape[0]*h.shape[1]).reshape(h.shape[:2])[:-1,:-1].ravel()
  t=v[:,None]+[0,1,202,0,202,201]
  path=attrs(m.attributes['Path distance'].data,'value',1,'f').reshape(503,401)[::2,::2]
  vtx=h.reshape(-1,3)[t.reshape(-1,3)]
  info=np.zeros_like(vtx)
  info[:,:,0]=mid('Meadow')
  info[:,:,1]=np.clip(.5+path.ravel()[t.reshape(-1,3)]*.25,0,1)
  return np.concatenate([vtx,info],axis=2)
 if o.name=='Leafless branches':
  # The original branches are capped cylinders. Keep the original endpoints & radii.
  pieces=[];start=0
  for j in range(9):
   for count,n in [(1,12),(16*127,6)]:
    Q=p[start:start+count*2*n].reshape(-1,2*n,3);start+=count*2*n
    for k in [0,n//4]:
     u=k+n//2
     pieces.append(Q[:,[k,u,u+n,k,u+n,k+n],:].reshape(-1,3,3))
  a=np.concatenate(pieces)
  info=np.zeros_like(a);info[:,:,0]=mid('Branch')
  return np.concatenate([a,info],axis=2)
 tris=attrs(m.loop_triangles,'vertices',3,'i')
 ix=attrs(m.loop_triangles,'material_index',1,'i')
 ids=np.array([mid(ma.name) for ma in m.materials])[ix]
 info=np.zeros((len(tris),3,3),'f')
 info[:,:,0]=ids
 if m.uv_layers.get('Lamplight'):
  info[:,:,1:]=attrs(m.uv_layers['Lamplight'].data,'uv',2,'f')[attrs(m.loop_triangles,'loops',3,'i')]
 return np.concatenate([p[tris],info],axis=2)
for o in s.objects:
 if o.type!='MESH' or o.hide_render or any(c.hide_render for c in o.users_collection):continue
 mat=np.array(grid@o.matrix_world,dtype='f')
 name=o.name.split('.')[0]
 if name in ['Fir','Fir skyline','Evergreen','Alder','Brush']:
  trees.append([name,*mat[:3,3].tolist(),float(o.scale.z),float(o.rotation_euler.z)])
  continue
 if name.startswith(('Dry grasses','Topographic cut','Clearing','Two bare')): continue
 if name.startswith(('Hill ','Grass at','Street intersection','Leafless','Picket fence','Pasture')):batch='land'
 elif mat[0,3]<-74:batch='house'
 else:batch='college'
 data[batch].append(mesh(o,mat))
palette=[]
for name in mats:
 ma=bpy.data.materials.get(name)
 c=ma.diffuse_color[:3] if ma else [.06,.05,.04]
 if ma and ma.node_tree and ma.node_tree.nodes.get('Color Ramp') and not name.startswith('Lamp'):
  ramp=ma.node_tree.nodes['Color Ramp'].color_ramp
  c=ramp.evaluate(.48)[:3]
 palette.append([name,*c])
cams=[]
for i,look in enumerate([[-90,-18.6,-10.8],[-87.7,-19,-10.8]],1):
 s.frame_set(i);cam=s.camera
 cams.append([list((grid@cam.matrix_world).translation),look,cam.data.lens])
out={k:np.concatenate(v).astype('f') for k,v in data.items()}
for k,v in out.items():print(k,v.shape)
np.savez('scene.npz',**out,meta=json.dumps(dict(palette=palette,trees=trees,cams=cams)))

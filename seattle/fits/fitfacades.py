"""Photo-space roof fits in metres, preserving station poses and ridge marks."""
import numpy as np,json
from scipy.optimize import least_squares
from seattle.paths import PUBLIC
root=PUBLIC/'survey'
photos={q['j']:q for q in json.loads((root/'controls.json').read_text())['photos']}
CP={m['i']:np.array(m['xyz']) for q in photos.values() for m in q['marks']}
def project(j,p):
 q=photos[j]
 u,v,d=np.array(q['axes'])@(p-q['cam'])
 return np.array([.5,.5/q['aspect']])*840+420*np.array([u,-v])/np.tan(np.deg2rad(q['fov'])/2)/d
# The western eave and base are independently located in 3D. Keep that corner
# and fit the other end of the eave line against both 840px reference frames.
def rms(v):
 return float(np.linalg.norm(v)/np.sqrt(len(v)/2))
fits={}
W,E=CP[329],CP[330]
SW=CP[254]
def corners(a):
 north,dx,rise=a
 return [E+[dx,-(W[1]-SW[1]),-rise],E+[dx,north,-rise],W+[SW[0]-W[0],north,SW[2]-W[2]],SW]
def dock(a):
 se,ne,nw,sw=corners(a)
 return np.r_[project(9,se)-[406,201],project(9,ne)-[451,210],project(9,nw)-[640,217],project(16,nw)-[225,251],project(16,sw)-[271,250]]
a=least_squares(dock,[4,0,3.8],bounds=([3,-.45,3.3],[6,.45,4.25]))
fits['dock']={'eaves':[v.tolist() for v in corners(a.x)],'width':a.x[0]+W[1]-SW[1],'rms840':rms(a.fun)}
print('Dock',fits['dock'])
# West gable eaves, north then south. The two viewpoints see opposite
# sides of the row. Hidden edges rely on the panorama alone.
for i,eaves in [(328,[(16,1,506,255),(16,-1,531,255),(12,1,359,334)]),
 (327,[(16,1,606,256),(16,-1,650,256),(12,1,416,333)]),
 (326,[(16,1,688,255),(16,-1,723,255),(12,1,468,342)]),
 (325,[(16,1,733,254),(16,-1,762,254),(12,1,451,345)])]:
 def cost(a):
  return np.concatenate([project(j,CP[i]+[0,side*a[0],-a[1]])-[u,v] for j,side,u,v in eaves])
 result=least_squares(cost,[4,3],bounds=([2,1.7],[6,5.6]),loss='soft_l1',f_scale=2.5)
 fits[str(i)]=dict(halfWidth=result.x[0],drop=result.x[1],picks=eaves,rms840=rms(result.fun))
 print(i,result.x,result.fun.round(1))
(root/'facades.json').write_text(json.dumps(fits,indent=2))

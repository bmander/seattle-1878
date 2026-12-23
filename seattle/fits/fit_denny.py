"""Hand-picked wall/eave intersections in the 900 px comparison frames.
Solve width and vertical drop to fascia, holding Viewfinder peaks fixed.
For single ends assume a north-facing gable. The Pike ridge gives its own
bearing. Returned widths exclude the projecting trim."""
import numpy as np
from scipy.optimize import least_squares
from seattle.viewfinder import photos, project
points={m['i']:np.array(m['xyz']) for q in photos.values() for m in q['marks']}
def solve():
 fits={}
 for name,picks in [
  ('pike',[('V',310,[(309,301),(338,297)]),('V',305,[(235,296),None]),
           ('X',310,[(614,346),(640,342)]),('X',305,[(550,344),None])]),
  ('white',[('W',311,[(349,324),(478,324)])]),
  ('west',[('Y',160,[(252,432),(322,434)])]),
  ('east',[('Y',161,[(106,426),(183,427)])])]:
  v=points[305]-points[310]
  off=np.array([-v[1],v[0],0])/np.linalg.norm(v[:2]) if name=='pike' else np.array([1.,0,0])
  def residual(params):
   w,h=params
   return np.concatenate([project(label,points[i]+side*w*off/2-[0,0,h],900)-target
    for label,i,pair in picks for side,target in zip([1,-1],pair) if target])
  res=least_squares(residual,[6,3])
  fits[name]=res.x
  if __name__=='__main__':print(name,'width and drop',res.x.round(2),'m. Eave RMS',round(np.sqrt(np.mean(res.fun**2)*2),2),'px')
 return fits
if __name__=='__main__':solve()

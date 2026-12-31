"""Fit roof edges above the schoolhouse against two fixed Viewfinder cameras.
Run before town.py. All picks are on the distributed JPGs, in pixels.
The picks are hypotheses. No weights or points enter the shared adjustment.
The labels are written for the cameras as cameras.json has them, so AR counts from the
window of the Moore house. The roofs do not move with it.
"""
import numpy as np
from scipy.optimize import least_squares
import json
from math import tan,radians
from seattle.paths import PUBLIC
from seattle.builders.pioneer_place import world
from seattle.viewfinder import photos as images
from seattle.cameras import Camera

root=PUBLIC/'survey'
sizes={'AB':(2200,1508),'AR':(2996,1648),'W':(2543,1438)}
# North peak, east/west corners at the rake. Then east and west ends
# of the second ridge and its north drip line, less distinct on both.
picks={'AB':[[624,421],[608,431],[639,431],[652,429],[718,429],[651,440],[719,440]],
       'AR':[[1041,563],[1025,573],[1054,573],[1077,571],[1126,573],[1070,579],[1121,580]]}
def project(k,points,corrected=False):
 w,h=sizes[k]
 q=images[k]; c=Camera(k,None if corrected else np.zeros(7))
 f=np.exp(c.correction[6])
 a,b,c=c.axes@(np.array([[*world(u,v),z] for u,v,z in points])-c.position).T
 return np.array([w/2,h/2])+np.stack([a,-b*q["aspect"]*h/w],axis=1)*(f*w/(2*tan(radians(q['fov'])/2)*c))[:,None]

def corners(d):
 u,v,h,r,e,x,y,z,L,t,D=d
 return [[u,v,h],[u+r,v,e],[u-r,v,e],[x+L,y,z],[x-L,y,z],[x+L,y+D,t],[x-L,y+D,t]]
def fit(p):
 def error(d):
  a,b,c,r,e,x,y,z,L,t,D=d
  # The sloping planes of the lower roof are only a few pixels deep.
  # Use a weak half-span and pitch prior. No sill or terrain constraint.
  return np.r_[np.concatenate([((project(k,corners(d))-P)/np.array([3,5,5,6,6,7,7])[:,None]).ravel() for k,P in p.items()]),
               (D-3.9)/1.1,(z-t-2.1)/.65]
 return least_squares(error,[69,-159,-42,3.5,-44,56,-163,-43,7,-45,4]).x

def solve():
 d=fit(picks);P=corners(d);print('Local roof points',np.round(P,2))
 out={'corners':np.round(P,4).tolist(),'views':{}}
 for k,xy in picks.items():
  a=project(k,P,corrected=True)
  print(k,'residuals',np.round(a-xy,2),'rms',np.mean(np.sum((a-xy)**2,axis=1))**.5)
  out['views'][k]=dict(size=sizes[k],picks=xy,fit=np.round(a,3).tolist())
 print('W prediction only',project('W',P).round(1))
 (root/'main-roofs.json').write_text(json.dumps(out,indent=1)+'\n')
if __name__=='__main__':solve()

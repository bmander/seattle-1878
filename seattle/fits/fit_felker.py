"""Fit Peiser SPL 22965 in the local Jackson/Commercial frame.
Image picks on a 1515 px working copy. The positive horizontal axis
runs east. Use CP53 as the west ridge endpoint. 1888 Sanborn dimensions
are soft priors, with eave and floor drops estimated from the coal wharf.
The result is local and has not been added to the Viewfinder bundle.
"""
import json
import numpy as np
from math import sin,cos,tan
from scipy.optimize import least_squares
from seattle.paths import PUBLIC
from seattle.builders import pioneer_place
def project(c,P,W,H):
 az,t,r=c[3:6]
 a=np.array([cos(az),sin(az),0]);d=np.array([-sin(az)*cos(t),cos(az)*cos(t),sin(t)])
 b=np.cross(a,d)
 x,y,z=np.array([a*cos(r)+b*sin(r),b*cos(r)-a*sin(r),d])@(np.array(P)-c[:3]).T
 return np.stack((x,-y),axis=-1)/np.expand_dims(z,-1)*W/(2*tan(c[6]/2))+[W/2,H/2]
with open(PUBLIC/"survey/controls.json") as f:
 xyz=next(m["xyz"] for q in json.load(f)["photos"] for m in q["marks"] if m["i"]==53)
peak=np.r_[pioneer_place.local(*xyz[:2]),xyz[2]]
def measurements(d):
 W,D,E,H,G,B,Y,wing,over=d
 L=D/2
 # façade coordinates, positive east, positive north
 coords=[(W+over,0,0),(0,0,0),(W+over,L+over,-E),(0,L+over,-E),(W+over,-L-over,-E),(W,L,-E-.23),(0,L,-E-.23),(0,L,-H),(W,L,-H),(W,L,-G),(0,L,-G),(W,L+B,-G+.12),(-B,L+B,-G+.12),(W,L+B,-H),(-B,L+B,-H),(W,L-Y,-E-.23),(W,L-Y,-H+.31)]
 picks=[[536,287],[1039,312],[636,407],[1161,415],[445,425],[643,422],[1146,429],[1148,738],[644,761],[643,573],[1149,567],[698,563],[1279,565],[696,784],[1278,761],[293,442],[293,705]]
 # tops and sills in the eastern gable and Jackson wall
 for j in range(5):
  for h,row in [(E+.63,442+j*.91),(G-.82,532+j*1.1)]:
   coords.append((W*(.9-.2*j),L,-h));picks.append(([700,804,906,1002,1093][j],row))
 for j in range(3):
  coords.append((W,L*(.56*j-.56),-E-.76));picks.append(([497,547,598][j],464))
 return peak+np.array(coords),np.array(picks)
prior=np.array([10.42,7.32,2.31,8.45,5.07,2.14,16.46,6.02,.18])
def err(v):
 P,pix=measurements(v[7:])
 return np.r_[((project(v[:7],P,1515,1021)-pix)/6).ravel(),(v[7:]-prior)/[.28,.25,.15,.21,.13,.2,.8,.3,.1],v[5]/.04]
def fit():
 ini=np.r_[peak+[23,30,-6],2.64,.055,0,.72,prior]
 opt=least_squares(err,ini,loss='soft_l1',x_scale='jac',bounds=([-np.inf]*6+[.13]+[0]*9,[np.inf]*6+[1.75]+[30]*9))
 return opt.x[:7],opt.x[7:]
if __name__=='__main__':
 c,d=fit()
 P,pix=measurements(d)
 print('camera',c,'dimensions',d)
 print(len(pix),'picks. RMS at 1515 px',np.sqrt(np.mean(np.sum((project(c,P,1515,1021)-pix)**2,axis=1))))

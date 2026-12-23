"""Repeat hand measurements on the Viewfinder comparison frames.
Pixels use a 900 px wide photograph and a top-left origin. The second
horizontal coordinate is north. Street station s = -v increases south.
Wall or transverse planes are assumptions, so keep single-ray results
separate from solved controls. Run from the directory containing town.py.
"""
from seattle.viewfinder import photos,project
from seattle.builders.commercial import road,step_z,bank_walk,ao_walk
from seattle.builders import pioneer_place as p
import numpy as np
from math import radians,tan

def ray(letter,x,y):
 q=photos[letter]
 f=450/tan(radians(q['fov']/2))
 d=np.array(q['axes']).T@[(x-450)/f,(450/q['aspect']-y)/f,1]
 return np.r_[p.local(*q['cam'][:2]),q['cam'][2]],np.r_[p.C*d[0]+p.S*d[1],p.C*d[1]-p.S*d[0],d[2]]

def plane(letter,x,y,u,index=0):
 o,r=ray(letter,x,y)
 return o+r*((u-o[index])/r[index])

def pixel(letter,u,v,z):
 return project(letter,np.r_[p.world(u,v),z],900)

if __name__=='__main__':
 # Keep picks and grades local to the frame. No shared road is fitted.
 for l,feature,x,y,axis,value in [
  ('M','outer board',250,574,1,-82),('M','ramp foot',250,625,1,-82),
  ('M','east plank',721,579,1,-78),('M','east toe',721,606,1,-78),
  ('AO','boards below stair',417,449,0,-10),
  ('N','west sill',245,416,0,-11.5),('N','east sill',770,429,0,9),
  ('N','east sill',680,420,0,9)]:
  u,v,z=plane(l,x,y,value,axis)
  print(l,feature,'pick',x,y,'local XYZ',np.round([u,v,z],2),'relative to bank step',round(z-step_z,2))
  if feature in ('outer board','boards below stair'):
   # Pixel-pick sensitivity conditional on the plane and camera pose.
   target=bank_walk if l=='M' else ao_walk
   dz=abs(plane(l,x,y+3,value,axis)[2]-z)
   print('  drawn level',round(target-step_z,2),'three-pixel sensitivity',round(dz,2),'m')
   assert abs(z-target)<dz
 print('Camera clearances over the illustrative mesh only, never fitting targets')
 for l in ('M','N','O','AI','AJ'):
  u,v,z=ray(l,450,450/photos[l]['aspect'])[0]
  print(l,'station',round(-v,2),'clearance',round(z-road(u,-v),2))
 # AL. At the known Commercial wall, project the opposite parapet end,
 # then use the resulting south plane for the rear eave and sash centres.
 south=plane('AL',598,246,9.473)[1]
 print('AL south end',round(south,3),'Commercial frontage',round(-south-196.055,2))
 for y,columns in [(249,[815]),(273,[642,663,686,701,717,742,768,776,800]),
                   (301,[624,648,670,694,709,725,753,783,801])]:
  print('AL row',y,'metres east from corner',np.round([plane('AL',x,y,south,1)[0]-9.473 for x in columns],2))

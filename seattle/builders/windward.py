"""The hulk of the Windward, and the rafts of logs beside it."""
import math
from math import cos, sin
import numpy as np
from seattle.builders import foreshore

def build(t):
 chunk,face,box,pole,rotate=t.chunk,t.face,t.box,t.pole,t.rotate
 CP,owners=t.CP,t.owners
 owners.start('ship:Windward')
 # Windward, based on the named bow and stern of the same vessel.
 b,s=CP[117],CP[106];x,y=(b[:2]+s[:2])/2;d=np.linalg.norm(b[:2]-s[:2])/2
 rotate(x,y,math.atan2(b[1]-s[1],b[0]-s[0]))
 chunk()
 for side in [-1,1]:
  edge=[(-d,0,s[2]),(-d+4,3.8,-51.9),(d-7,4.4,-51.72),(d,0,b[2])]
  for (u,r,h),(v,q,k) in zip(edge,edge[1:]):
   face(13,(x+u,y+r*side,h),(x+v,y+q*side,k),(x+v,y+q*.7*side,-54.9),(x+u,y+r*.7*side,-54.9))
   face(22,(x+u,y+r*side,h),(x+v,y+q*side,k),(x+v,y,k),(x+u,y,h))
   pole(16,(x+u,y+r*side,h),(x+v,y+q*side,k),.11)
 for i in range(-22,21,3):
  for side in [-1,1]:
   box(16,x+i,y+side*(3.8+.6*(i+22)/42),-52.68,.16,.17,.92)
   box(5,x+i+.6,y+side*(3.8+.6*(i+22)/42),-52.27,.35,.21,.21)
 box(22,x-11,y,-52.25,7,4,.7)
 # Low rail, open deck and cross-braces on Windward.
 for side in [-1,1]:
  for i in range(-21,20,2):
   yy=y+side*(3.8+.6*(i+22)/42)
   pole(16,(x+i,yy,-51.98),(x+i,yy,-51.22),.079)
   pole(16,(x+i,yy,-51.23),(x+i+2,yy+side*.03,-51.23),.095)
  for i in [-17,-5,7]:
   yy=y+side*(3.8+.6*(i+22)/42)
   pole(22,(x+i,yy,-54.42),(x+i+1.39,yy+side*.36,-51.63),.15)
 pole(16,(x+d,y,-50.57),(x+d,y,-49.74),.15)
 rotate()
 foreshore.deckhouse(t,x,y,math.atan2(b[1]-s[1],b[0]-s[0]))
 x,y,z=CP[115];box(16,x,y,z-.6,.55,.33,.6)
 rotate()
 owners.stop()

def rafts(t):
 chunk,pole,rotate=t.chunk,t.pole,t.rotate
 owners=t.owners
 owners.start('raft:yesler')
 # Raft outlines derived by intersecting rays through the log ends with
 # the modeled water level. Stems within each raft are illustrative.
 def raft(u,v,w,d,a):
  rotate(u,v,a);chunk()
  for i in range(int(w/.49)):
   x=u-w/2+i*.49
   pole([39,16,22,23][i%4],(x,v-d/2+.8*sin(i*2),-54.56),(x+.21*sin(i),v+d/2+.6*cos(i*3),-54.53),.234,.193,6)
  for y in [v-d/2-.48,v+d/2+.5]:pole(39,(u-w/2,y,-54.46),(u+w/2,y,-54.46),.23)
  for x in [u-w/2-.25,u+w/2+.25]:pole(16,(x,v-d/2,-54.42),(x,v+d/2,-54.42),.24)
  rotate()
 for r in [(-381,-426,24,16,.27),(-453,-380,21,23,.19),(-429,-384,18,23,.19),(-459,-405,20,15,-.25),(-474,-420,17,17,.42),(-448,-362,19,10,.03)]:raft(*r)
 owners.stop()

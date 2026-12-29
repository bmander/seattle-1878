"""Plank walks, telegraph poles, the rail and the oil lamps of Front."""
import math
from math import cos, hypot, pi, sin
from seattle.builders import front_wall

COLUMBIA = -403 # the north side of the crossing

def walks(t):
 chunk,face=t.chunk,t.face
 land,owners,choice=t.land,t.owners,t.choice
 def walkstrip(x,y,X,Y,w):
  # North of Columbia the street was filled out to the shops years before the fire.
  owners.start('walk:front')
  n=math.ceil(hypot(x-X,y-Y)/.285)
  a=0 if X==x else w/2;b=w/2 if X==x else 0
  for j in range(n):
   if y+(Y-y)*(j-1)/n<COLUMBIA<=y+(Y-y)*j/n:owners.stop();owners.start('walk:front:north')
   u=x+(X-x)*j/n;v=y+(Y-y)*j/n;du=.97*(X-x)/n;dv=.97*(Y-y)/n
   chunk(u,v,2)
   def P(t,s):
    xx=u+t*du+s*b;yy=v+t*dv+s*a;return xx,yy,land(xx,yy)+.065
   # No west boardwalk over the open water in A. Keep the random
   # sequence stable for all other walks, gardens and trees.
   m,ao=choice([16,16,22,19]),choice([16,20,21,24])
   if x==-309.5 and v< -512.8:continue  # Covered walk in block28
   if x==-309.5 and v>-401.4:continue  # Raised walk in front_street.py
   if x==-323.62 and v<front_wall.NORTH and v+dv>front_wall.SOUTH:continue
   face(m,P(0,-1),P(1,-1),P(1,1),P(0,1),ao=ao)
  owners.stop()
 walkstrip(-326.08,-555.98,-326.08,-450,2.65)
 walkstrip(-323.62,-450,-323.62,-232,2.65)
 walkstrip(-309.5,-554,-309.5,-232,2.65)

def poles(t):
 chunk,box,pole,block=t.chunk,t.box,t.pole,t.block
 land,blend,owners,street=t.land,t.blend,t.owners,t.street
 # The cupola view shows the north gable and both sash pairs unobstructed.
 # Stop the inferred line on Third before the schoolhouse span.
 # End the inferred Front line at the corner, outside the Columbia crossing.
 # A and G give the feet of the three poles on Front.
 front_poles={-413.9:-307.5,-332.5:-309,-271:-307.3}
 for x,y,Y in [(-309,-413.9,-271),(-211,-303,-240),(-112,-211,-164)]:
  owners.start('poles',each=True)
  prev=None
  for v in (front_poles if y==-413.9 else range(y,Y,24)):
   x=street.edge("Second" if x<-160 else "Third",1,v,9.68 if x<-160 else 7.19)[0] if x>-300 else front_poles[v]
   h=land(x,v);chunk(x,v,1)
   pole(39,(x,v,h-.38),(x,v,h+7.9),.16,.086)
   box(39,x,v,h+7.25,1.83,.12,.11)
   if prev:
    for s in [-.68,.68]:
     px,py,pz=prev
     for j in range(5):
      def wire(a):return (blend(px,x,a)+s,py+(v-py)*a,blend(pz,h,a)+7.38-2.75*a*(1-a))
      pole(5,wire(j/5),wire((j+1)/5),.016,.016,4)
   prev=x,v,h;block(x,v,.28,.28)
  owners.stop()

def rail(t):
 chunk,box,pole=t.chunk,t.box,t.pole
 land,owners=t.land,t.owners
 # Stop at the opening for the stair. The inset wall has its own rail.
 owners.start('walk:front:north')
 for v in range(-402,-321,3):
  chunk(-325,v,1);h=land(-325,v)
  box(22,-325,v,h,.14,.14,1.12)
  pole(22,(-325,v,h+1.02),(-325,v+3,land(-325,v+3)+1.02),.072,.072,4)
 owners.stop()

def lamps(t):
 chunk,pole,block=t.chunk,t.pole,t.block
 land,CP,owners=t.land,t.CP,t.owners
 for x,y in [tuple(CP[102][:2]),tuple(CP[101][:2])]:
  owners.start('lamp',each=True)
  h=CP[101][2] if x==CP[101][0] else CP[102][2] if x==CP[102][0] else land(x,y);chunk(x,y,1);block(x,y,.28,.28)
  # Tops picked at rows 246 and 219 in the 643 x 570 mill photograph.
  tip=h+(2.984 if x==CP[101][0] else 2.98 if x==CP[102][0] else 4.24)
  if x==CP[102][0]:
   # D and AM show this lamp on a square white pillar with a cap.
   t.rotate(x,y,math.radians(-32.5))
   for z,w,tall in [(h,.46,.14),(h+.14,.37,1.72),(h+1.86,.43,.24),(h+2.1,.54,.12)]:t.box(4,x,y,z,w,w,tall)
   t.rotate()
  else:
   pole(5,(x,y,h),(x,y,tip-.72),.113,.047)
   pole(5,(x,y,h),(x,y,h+.5),.24,.145)
  pole(35,(x,y,tip-.76),(x,y,tip-.22),.153,.26,4)
  pole(5,(x,y,tip-.22),(x,y,tip),.31,.033,4)
  pole(5,(x,y,tip-.86),(x,y,tip-.76),.17,.21,4)
  for j in range(4):pole(5,(x+.155*cos(j*pi/2),y+.155*sin(j*pi/2),tip-.76),(x+.266*cos(j*pi/2),y+.266*sin(j*pi/2),tip-.22),.018)
  owners.stop()

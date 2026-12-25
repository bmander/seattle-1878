"""Signs, lamp posts and the clock of Front, and the draws of its older shops."""
import math
from math import cos, pi, sin
import numpy as np

def former_shops(t):
 rotate,retired=t.rotate,t.retired
 CP,house=t.CP,t.house
 # The shops of Front Street are in front_street.py. Draw their older versions into
 # nothing, because every later building depends on the random numbers they take.
 def shop(side,x,y,w,top,title,n=2,dep=9):
  s=1 if side=='E' else -1
  house(x-s*(dep/2+.84),y,w,dep,side,n,'shop',title,parapet=top)
 t.mask=128
 for i,y,w,sign in [(196,-460.6,10.5,'HATS'),(195,-475.12,12.08,'BOOTS & SHOES'),(194,-496.26,8.67,'TEAS'),(87,-524.1,14.1,'GROCERIES'),(163,-541,18.18,'MERCHANTS')]:
  x,_,h=CP[i] if i in CP else {87:(-329.1,0,-38.57),163:(-328.81,0,-39.21)}[i]
  retired(shop,'E',x,y,w,h,sign,dep=7.8 if y<-450 else 10)
 A,B=CP[195],CP[174];x,y=(A[:2]+B[:2])/2
 rotate(x,y,math.atan2(A[1]-B[1],A[0]-B[0])-pi/2)
 retired(shop,'E',x,y,np.linalg.norm(A[:2]-B[:2]),A[2],'PROVISIONS');rotate()
 t.mask=0
 # The Elephant Store, S082, is in measured.py. Keep the draws of its former paint and glass.
 t.spend(7,4,5,6,6,5,6,6,5,6,6,5,6,6,3)
 retired(shop,'W',-306.76,-481,17.68,-40.9,'HARDWARE')

def build(t):
 chunk,box,pole,block=t.chunk,t.box,t.pole,t.block
 CP=t.CP
 chunk()
 for x,y,z,txt,w in [(-308.0,-478.467,-40.931,'HARDWARE',3.36),(-326.76,-513.36,-43.14,'GROCERIES',4.47)]:
  box(1,x,y,z-.59,w,.1,1.18)
  t.bins[t.tile][2].append([txt,x,y+.066,z,'N',w-.07,1.11,0])
  t.bins[t.tile][2].append([txt,x,y-.066,z,'S',w-.07,1.11,0])
  pole(5,(x,y,z+.6),(x,y,z+3.6),.039)
 # Lamps, projecting storefront signs and clock
 chunk()
 x,y,h=CP[88]
 pole(22,(x,y,-51.75),(x,y,h),.13,.075)
 box(22,x,y,h-.26,.55,.15,.14)
 block(x,y,.28,.28)
 x,y,h=CP[164]
 t.mask=128
 box(17,x,y,h-4.5,.65,.66,4.5)
 box(17,x,y,h-.22,.74,.74,.22)
 t.mask=0
 x,y,z=CP[316]
 pole(5,(x,y,z+.55),(x,y,z+2.5),.053)
 pole(5,(x,y,z+2.39),(-306.45,y,z+2.39),.052)
 pole(5,(x,y-.14,z),(x,y+.14,z),.71,.71,24)
 for sign in [-1,1]:
  Y=y+sign*.155
  pole(2,(x,y,z),(x,Y,z),.605,.605,24)
  for i in range(12):
   a=i*pi/6
   pole(5,(x+.49*cos(a),Y,z+.49*sin(a)),(x+.57*cos(a),Y,z+.57*sin(a)),.025)
  for a,r in [(.42,.34),(2.22,.495)]:
   pole(5,(x,Y,z),(x+r*cos(a),Y,z+r*sin(a)),.035)
 x,y,z=CP[322]
 t.bins[t.tile][2].append(['ELEPHANT STORE',x-.91,y-2.35,z-.31,'W',4.71,.79,0])
 box(1,x,y-.11,z-.1,.21,.22,.11)
 # Tall, narrow staff above the west parapet in the reverse street photographs
 x,y,z=CP[174];t.mask=128;pole(22,(x,y,z),(x,y,z+4.76),.079,.056);t.mask=0

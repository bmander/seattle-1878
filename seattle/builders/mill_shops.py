"""The bakery and the Pioneer Drug Store on Mill Street."""
import math

def build(t):
 chunk,box,rotate,transform=t.chunk,t.box,t.rotate,t.transform
 CP,choice,house=t.CP,t.choice,t.house
 # Mill St follows the second street grid. Shop posts are on the line of the Stoves post.
 X,Y,Z=CP[170]
 rotate(X,Y,math.radians(-32.5))
 for u,w,sign in [(9.3,9,'SEATTLE BAKERY'),(0,9.45,'PIONEER DRUG STORE')]:
  house(X+u,Y+1.72+5.5,w,11,'S',1,'shop',sign,choice([2,1,24,20]),parapet=-46.76)
  if u==0:
   # Stoves lettering lies above the drugstore awning.
   chunk()
   box(2,X-.8,Y+1.06,-46.84,3.86,.16,.81)
   t.bins[t.tile][2].append(['S T O V E S',*transform(X-.8,Y+.96),-46.43,'S',3.76,.72,t.angle])
   for j in [-1,1]:box(22,X-.8+j*1.84,Y+1.15,-47.42,.103,.12,1.52)
  if u==9.3:
   for j in range(3):
    box(24,X+u+1.36+2.69*(j-1),Y+.13,-50.17,2.73,.05,2.1)
    for k in range(13):box(1,X+u+1.36+2.69*(j-1),Y+.102,-50.17+.16*k,2.73,.021,.017)
    box(16,X+u+1.36+2.69*(j-1),Y+.13,-50.18,2.74,.08,.06)
 chunk();box(2,X,Y,-51.65,.162,.162,Z+51.65)
 rotate()

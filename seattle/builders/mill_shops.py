"""The row on the north side of Mill Street: the bakery, the drug store and the shops west of them.

Their shapes are in data/buildings, measured in D, AM, AI, AD and M (docs/research/mill-street-shops.md).
"""
import math

from seattle.building import described

WALK, OUT = -51.32, 2.5  # height of the planks, and how far they come out from the walls

def former(t):
 """The two stores drawn here before. The town after them depends on their random numbers."""
 X,Y,_=t.CP[170]
 t.rotate(X,Y,math.radians(-32.5))
 for u,w,sign in [(9.3,9,''),(0,9.45,'')]:
  t.house(X+u,Y+1.72+5.5,w,11,'S',1,'shop',sign,t.choice([2,1,24,20]),parapet=-46.76)
 t.rotate()

def walk(t,x,y,angle,w,d):
 """Planks before a wall that starts at x, y, under the cover and a step beyond it."""
 from seattle.builders.residences import Front
 f=Front(t,*Front(t,x,y,angle).xy(0,-d),angle)
 t.owners.note('planks');t.planks.append([*(round(q,3) for q in f.xy(w/2,d/2)),round(w,3),round(d,3),angle,WALK])
 f.b(22,w/2,d/2,WALK-.25,w,d-.02,.21)
 f.b(16,w/2,.04,WALK-.32,w,.082,.28)
 f.start(1)
 n=round(w/.23)
 for j in range(n):f.b(22,(j+.5)*w/n,d/2,WALK-.04,w/n-.009,d,.04,19+(j*13)%8)
 t.rotate();t.chunk()

def build(t):
 t.retired(former,t)
 row=described('Mill Street')
 for b in row:
  def register(x,y,w,d,name):
   t.footprints.append([x,y,w,d,t.angle])
   t.named.append([name,*t.footprints[-1]])
   t.block(x,y,w,d)
  b.place(t,register,lambda x,y,w,d:t.post(x,y,w,t.angle,b.key))
 of={b.key:b for b in row}
 west,bakery=of['S1073'],of['S091']
 with t.owners.of('walk:mill-shops'):
  walk(t,*west.frame(),bakery.sizes['west']-west.sizes['east']+west.sizes['wide'],OUT)
  walk(t,*bakery.frame(),bakery.sizes['wide']+.1,OUT-.35)

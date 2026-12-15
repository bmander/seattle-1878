"""South Second, looking north from the Lava Beds. See fit_lava.py.
The Pioneer Place frame is in metres. Schedules use front ridge ends,
not building centers. The earlier Mill frontage shares one tile between walking and comparisons.
"""
from math import cos,sin,pi
from random import Random
from pioneer_place import angle,world

def sites(cp):
 # id, label, u, v, width, depth, spin, ridge, eave, floor, paint
 # P's two near street walls span 20.32 m. A solution from the
 # Washington setback and 66 ft street, independent of the disputed
 # P/AU point. The mesh is built on the walk datum. In P the earlier
 # road and the structures standing on it drop together (see fit_lava).
 yield 150,'White house on South Second',113.18,-120.4,7.50,14.55,0,-41.72,-44.30,-51.28,2
 yield 425,'Twin-sash plank building',81.08,-121.2,5.59,6.30,0,-45.39,-47.36,-50.79,16
 yield 426,'Yard gable and lean-to',86.62,-117,4.46,8.95,0,-45.77,-47.73,-51.13,16
 yield 427,'Wagon and blacksmith shop',85.85,-78.8,8.0,15.65,pi/2,-45.21,-47.78,-51.2,16
 yield 428,'Dark cross-gable beside white house',109.34,-123.15,5.06,8.85,-pi/2,-44.23,-46.53,-51.30,16
 for sid,name,i,w,d,rise,h,paint in [
  (429,'White gable behind the Yesler house',99,6.72,9.6,2.05,5.04,2),
  (430,'Small gable east of Three Posts',98,6.48,8.6,1.74,4.82,1),
  (431,'D. R. Lord home',216,8.76,11.2,2.66,6.18,2)]:
  u,v,z=cp(i)
  yield sid,name,u,v,w,d,-pi/2-angle,z,z-rise,z-h,paint

def parts(row):
 sid,name,u,v,w,d,r,*_=row
 yield [*world(u-d*sin(r)/2,v+d*cos(r)/2),w,d,angle+r]
 if sid==426:yield [*world(u,v-2.175),5.00,4.35,angle]

def grade(x,y,h):
 # Three measured ridge ends sit at or very close to the old interpolated
 # terrain. Ease into small level house pads without moving the controls.
 for a,b,w,d,z in [(-133.7,-455.17,9.6,6.72,-31.91),(-140.59,-483.67,8.6,6.48,-34.37),
                   (5.65,-343.62,11.2,8.76,-11.19)]:
  dist=max(0,abs(x-a)-w/2-2.5,abs(y-b)-d/2-2.5)
  radius=14 if a<0 else 23
  if dist<radius and h>z:
   t=dist/radius
   h=z+(h-z)*t*t*(3-2*t)
 return h

def build(t,frame,register,barrier,cp,glass,entry,lettering):
 B,L,F=t.box,t.pole,t.face
 rng=Random(18028)
 walks=[]
 def shell(x,y,w,d,top,e,z,wall,trim=4,posts=False):
  # Projecting rake, two roof planes, open space between the piles.
  B(wall,x,y+d/2,z if posts else z-2.8,w,d,e-z+(0 if posts else 2.8))
  for b in (0,d):
   F(wall,(x-w/2,y+b,e),(x,y+b,top),(x+w/2,y+b,e))
  for side in (-1,1):
   a=x+side*(w/2+.23)
   F(15,(x,y-.18,top),(x,y+d+.18,top),(a,y+d+.18,e-.13),(a,y-.18,e-.13))
   B(trim,a,y+d*.5,e-.23,.115,d+.42,.16)
   for b in [-.19,d+.19]:L(trim,(x,y+b,top),(a,y+b,e-.15),.094,None,4)
  B(trim,x,y+d/2,top-.058,.147,d+.44,.103)
  if posts:
   B(39,x,y+d/2,z-.21,w+.03,d+.03,.21)
   for a in [-w/2+.15,0,w/2-.15]:
    for b in [.2,d*.33,d*.66,d-.2]:L(39,(x+a,y+b,z-1.52),(x+a,y+b,z-.18),.132,None,6)
 def door(x,y,z,w,h):
  B(16,x,y-.084,z,w+.23,.157,h+.15)
  B(12,x,y-.18,z,w,.059,h)
  for b in [.19,h-.25]:B(13,x,y-.223,z+b,w,.061,.148)
  L(13,(x-w*.46,y-.212,z+.25),(x+w*.46,y-.212,z+h-.21),.078,None,4)
  B(5,x+w*.36,y-.267,z+.91,.065,.069,.21)
 def planks(x,y,w,z,e,rise=0):
  n=round(w/.238)
  for j in range(n):
   a=(j+.5)/n
   ht=e-z+rise*(1-abs(2*a-1))
   X=x+w*(a-.5)
   B(rng.choice([16,16,16,16,21]),X,y-.02,z,w/n-.012,.05,ht,rng.randint(21,29))
   if j%2:B(39,X+w/n*.5,y-.056,z,.026,.043,ht-.025)
 def sash(x,y,z,w,h,cols,rows,lit=6):
  B(4,x,y-.105,z-.075,w+.16,.13,h+.15)
  Y=y-.18
  F(lit,(x-w/2,Y,z),(x+w/2,Y,z),(x+w/2,Y,z+h),(x-w/2,Y,z+h),uv=True)
  for k in range(1,cols):B(4,x+w*(k/cols-.5),Y-.017,z,.033,.045,h)
  for k in range(1,rows):B(4,x,Y-.017,z+k*h/rows,w,.047,.034)
  B(4,x,Y,z-.09,w+.33,.225,.089)
 def walk(a,b,c,d,z):
  walks.append([a,b,c,d,z])
  x,y=frame((a+b)/2,(c+d)/2)
  B(63,x,y,z-.147,b-a,d-c,.145,0)
  for u in [a+.16,b-.16]:
   B(39,x+u-(a+b)/2,y,z-.28,.15,d-c,.164)
   for j in range(int((d-c)/2.3)+1):
    Y=y+c-(c+d)/2+.16+2.3*j
    L(39,(x+u-(a+b)/2,Y,z-.96),(x+u-(a+b)/2,Y,z-.21),.093,None,6)
 for row in sites(cp):
  sid,name,u,v,w,d,r,top,e,z,wall=row
  x,y=frame(u,v,r)
  register(x,y+d/2,w,d,name)
  if sid>=429:t.block(x,y+d/2,w,d)
  rough=sid in [425,426,427,428]
  shell(x,y,w,d,top,e,z,wall,16 if rough else 4,rough)
  t.chunk(x,y,1)
  if sid==150:
   # P shows a blank south end, four narrow upper sashes and an
   # off-centre entrance on the west return. The rear openings are inferred.
   B(4,x,y-.047,e-.18,w,.14,.18)
   x,y=frame(u-w/2,v+d,-pi/2,1)
   for j,f in enumerate([.239,.478,.699,.907]):
    glass(x+d*f,y-.064,z+4.62,.96,1.62,8 if j==1 else 6)
    f=[.185,.399,.64,.854][j]
    if j==2:entry(x+d*f,y-.072,z,2.28)
    else:glass(x+d*f,y-.064,z+.99,.99,1.76,6)
   for a in [.09,d-.09]:B(4,x+a,y-.076,z,.19,.146,e-z)
   B(4,x+d/2,y-.09,z+.07,d,.195,.16)
   B(22,x+d*.64,y-.46,z-.128,1.91,.87,.138)
   x,y=frame(u+w/2,v,pi/2,1)
   for i in range(4):glass(x+d*(i+.5)/4,y-.064,z+4.62,.95,1.62,6)
  elif sid==425:
   for a in [-.72,.86]:sash(x+a,y,z+3.43,.91,.79,3,2)
   door(x+.65,y,z,1.33,2.37)
   B(22,x+.65,y-.48,z-.16,2.22,.92,.16)
   for j in range(3):B(16,x+.65,y-1.07-j*.32,z-.19*(j+1),1.98,.35,.19)
   t.chunk(x,y,2)
   planks(x,y,w,z,e,top-e)
   x,y=frame(u+w/2,v,pi/2,2)
   planks(x+d*.5,y,d,z,e)
  elif sid==426:
   reach=4.35
   lean=5.00
   t.chunk(x,y,0)
   register(x,y-reach/2,lean,reach,name+' · shed roof')
   shelltop=-47.85;low=-49.27
   B(13,x,y-reach/2,z,lean,reach,low-z)
   for k in [-1,1]:
    a=x+k*lean/2
    F(16,(a,y,shelltop),(a,y-reach,low),(a,y,low))
    for b in [.17,reach/2,reach-.17]:L(39,(a-.1*k,y-b,z-1),(a-.1*k,y-b,z),.11)
   edge=lean/2+.21
   F(15,(x-edge,y,shelltop),(x+edge+.28,y,shelltop),(x+edge+.28,y-reach-.2,low-.04),(x-edge,y-reach-.2,low-.04))
   B(17,x-1.95,y-1.20,shelltop-.63,.55,.58,2.78)
   B(17,x-1.95,y-1.20,shelltop+2.04,.68,.71,.14)
   t.chunk(x,y,1)
   sash(x-.11,y-reach,z+.90,.82,.57,2,2)
   t.chunk(x,y,2)
   planks(x,y,w,z,e,top-e);planks(x,y-reach,lean,z,low)
   x,y=frame(u+w/2,v,pi/2,1)
   door(x+1.34,y,z,.96,2.05)
   for a in [3.25,5.38,7.62]:sash(x+a,y,z+.98,.79,.95,2,2,8 if a==5.38 else 6)
   t.chunk(x,y,2)
   planks(x+d/2,y,d,z,e)
   x,y=frame(u+lean/2,v-reach,pi/2,2)
   planks(x+reach/2,y,reach,z,low)
  elif sid==427:
   # The lettering runs east-west along the high sign above the south roof.
   for a in (-1,1):
    door(x+1.2*a,y,z,2.34,3.32)
    sash(x+a*3.21,y,z+1.4,.98,1.12,3,2,8 if a==1 else 6)
   B(17,x+1.76,y+3.1,e,.5,.54,top-e+.38)
   B(17,x+1.76,y+3.1,top+.25,.62,.66,.14)
   t.chunk(x,y,2);planks(x,y,w,z,e,top-e)
   x,y=frame(78.02,v,0,1)
   for j in [-3.31,-1.44,1.44,3.31]:B(16,x+j,y-.28,top-.54,.095,.125,1.17)
   B(4,x,y-.31,top+.18,7.20,.16,.47)
   lettering('WAGON & BLACKSMITH SHOP',x,y-.413,top+.415,7.05,.45)
   for j in [-6,-1,5]:sash(x+j,y-w/2,z+1.22,1.67,1.32,3,2)
   t.chunk(x,y,2);planks(x,y-w/2,d,z,e)
  elif sid==428:
   sash(x+.41,y,e-.81,.80,1.38,2,3)
   for a in [-1.58,-.10]:sash(x+a,y,z+.69,.94,1.48,2,3)
   door(x+1.48,y,z,1.05,2.21)
   B(22,x+1.48,y-.32,z-.13,1.67,.63,.13)
   t.chunk(x,y,2);planks(x,y,w,z,e,top-e)
   x,y=frame(u+d*.5,v-w/2,0,2);planks(x,y,d,z,e)
  else:
   # Three separate cross-street roofs. AD and AG show plank sides
   # and plain ends below Three Posts, a gallery at the upper house.
   if sid==431:
    entry(x,y-.04,z,2.52)
    for a in [-2.56,2.56]:glass(x+a,y-.05,z+.61,1.05,1.69,6)
    B(22,x,y-.89,z-.21,w,1.78,.21)
    B(15,x,y-.97,z+2.81,w+.42,2.13,.14)
    for j in range(5):B(4,x+(j-2)*(w-.26)/4,y-1.7,z,.128,.14,2.81)
    t.block(x,y-.89,w,1.78)
    B(17,x+1.5,y+6.2,top-1.41,.49,.56,2)
   else:
    door(x,y,z,1.05,2.11)
    if sid==430:
     for k in [-1.94,1.94]:glass(x+k,y-.08,z+.71,.76,1.21,6)
   x,y=frame(u+w*cos(r)/2,v+w*sin(r)/2,r+pi/2,1)
   for j in range(3):glass(x+d*(j+.5)/3,y-.06,z+.7,.89,1.42,6)
 # Interrupted plank runs along each group of doors and a narrow crossing.
 walk(107.48,109.34,-126.12,-120.4,-51.35)
 walk(107.48,109.43,-120.4,-105.85,-51.35)
 walk(89.12,90.83,-121.38,-117,-51.30)
 walk(88.85,90.83,-117,-108.05,-51.30)
 walk(85.85,87.81,-82.8,-74.80,-51.29)
 walk(90.83,107.48,-108.32,-107.49,-51.44)
 yard(t,frame,barrier)
 # The active Mill frontage supplies its own footprints and collisions.
 # Keep the later register intact for the 1878 phase.
 def part(u,v,w,d):return [*world(u,v),w,d,angle]
 def site(id,name,parts,notes):
  return dict(id=id,name=name,district='Lava Beds',stage='estimate',parts=parts,
              controls=[],views=['P','AV'],matches={},walk='millgable',notes=notes)
 west=[part(85.23,-22.22+11.2/2,6.93,11.2)]
 x,y=frame(85.23,-22.22)
 t.tile='-5_-10_3'
 # Roof and cap are fixed by P and AV. P shows a stepped south
 # lean-to with a deeper right bay. Its sill is a local estimate.
 shell(x,y,6.93,11.2,-46.74,-48.9,-54.12,13)
 sash(x,y,-48.81,1.01,1.35,2,3)
 base=-54.12
 # Two roof runs follow one pitch, with a notch at the west bay.
 for left,right,reach in [(-3.54,-1.00,4.8),(-1.00,3.56,6.78)]:
  high=-49.65
  low=high-.316*reach
  Y=y-reach+.21
  l=left+.15 if left< -2 else left
  r=right-.15 if right>0 else right
  west.append(part(85.23+(l+r)/2,-22.22-(y-Y)/2,r-l,y-Y))
  B(13,x+(l+r)/2,(y+Y)/2,base,r-l,y-Y,low-base)
  for a in (l,r):
   F(13,(x+a,y,high),(x+a,Y,low),(x+a,y,low))
  F(15,(x+left,y,high),(x+right,y,high),(x+right,y-reach,low),(x+left,y-reach,low))
  B(16,x+(left+right)/2,y-reach,low-.112,right-left,.11,.125)
  B(39,x+(l+r)/2,Y+.05,base-.2,r-l,.24,.22)
  for a in [l+.13,r-.13]:
   B(39,x+a,Y+.09,base-1.2,.18,.18,1.2)
  planks(x+(l+r)/2,Y,r-l,base,low)
  if right>0:
   door(x+.22,Y,base,1.13,2.11)
   sash(x+2.02,Y,base+.89,.79,.80,2,2)
   B(22,x+.22,Y-.38,base-.18,1.57,.79,.16)
  else:
   door(x-2.16,Y,base,1.77,2.34)
 a,b,h=cp(269);X=x+a-85.23;Y=y+b+22.22
 B(12,X,Y,-47.22,1.14,1.16,1.58)
 for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]:
  F(15,(X+.82*i,Y+.82*j,h-.47),(X-.82*j,Y+.82*i,h-.47),(X,Y,h))
 x,y=frame(107.42,8.84)
 t.tile='-5_-10_3'
 shell(x,y,6.72,8.7,-47.06,-48.51,-51.15,16,13)
 planks(x,y,6.72,-51.15,-48.51,1.45)
 door(x-.35,y,-51.15,1.85,2.29)
 t.chunk()
 return walks,[
  site('P01','Capped gable and stepped shed',west,
       'P and AV constrain the roof. The two shed bays and low yard follow P. The use of the building is uncertain.'),
  site('P02','Plank shed across Mill',[part(107.42,8.84+8.7/2,6.72,8.7)],
       'The peak and east eave appear in P and AV. The doors and depth are estimates.')]

def yard(t,frame,barrier):
 B,L=t.box,t.pole
 # Loose shafts, wheel and cart boxes in the wheelwright's yard in P.
 for u,v,yaw,bed in [(92.22,-132.2,-.65,True),(92.04,-114.92,.42,False),(100.63,-72.5,-.2,True),(94.85,-55.6,.06,True)]:
  x,y=frame(u,v,yaw,1)
  z=-51.52
  barrier(x,y,1.89,2.56)
  B(39,x,y,z+.55,2.05,.14,.14)
  for side in (-1,1):
   X=x+.89*side
   def rim(i,r):return (X,y+r*cos(i*pi/10),z+.63+r*sin(i*pi/10))
   for i in range(20):
    L(5,rim(i,.61),rim(i+1,.61),.049,None,5)
   L(16,(X-.142,y,z+.63),(X+.142,y,z+.63),.118,None,8)
   L(16,(x+.55*side,y+1.1,z+.69),(x+.65*side,y-3.5,z+.072),.052,None,5)
   t.chunk(x,y,2)
   for i in range(10):L(16,rim(0,0),rim(i*2,.59),.026,None,4)
   t.chunk(x,y,1)
   if bed:
    for j in range(3):B(16,x+.702*side,y,z+.8+.19*j,.049,2.4,.18)
    for j in [-1,1]:B(39,x+.75*side,y+j,z+.67,.058,.081,.73)
  if bed:
   B(16,x,y,z+.69,1.47,2.44,.126)
   B(13,x,y+1.16,z+.8,1.44,.065,.55)
 x,y=frame(104.92,-83.15,-1.335,1)
 barrier(x,y,2.35,6.57)
 rng=Random(73)
 for i in range(6):
  for j in range(7):
   B(rng.choice([13,16,22]),x+.31*(j-3),y+rng.uniform(-.24,.24),-51.52+.117*i,.29,rng.uniform(5.6,6.5),.111)

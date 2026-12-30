"""Pioneer Place district, about 1878. Local u runs east on Mill, v north
along Commercial. All heights use the same datum as town.py. Station poses
and control positions are immutable. See docs/research for source qualifications."""
import json
from math import sin,cos,pi,hypot,atan2,radians,ceil
from random import Random
from seattle import houses, trees
origin=(-361.81,-586.67)
angle=radians(-32.5)
C,S=cos(angle),sin(angle)
def local(x,y):
 x-=origin[0];y-=origin[1]
 return C*x+S*y,C*y-S*x
def world(u,v):
 return origin[0]+C*u-S*v,origin[1]+S*u+C*v
from seattle.builders import commercial
from seattle.grades import FLAT, grades
from seattle.paths import DATA
from seattle.builders.commercial import grade,cols as section_u,sections
gallery=json.loads((DATA/'gallery.json').read_text())
# East and west end of the front of S144.
CORNER=((gallery['east23'],-10.3),(gallery['west22']+8.95,-10.3))

def footing(cp):
 """The ground that build_place will draw, as far as one walks on it. cp gives a
 control point of the survey in the frame of the district."""
 from seattle.builders import peninsula
 south=peninsula.levels_of()
 return dict(lowerTown=dict(level=FLAT),grade=grade,sectionU=section_u,sections=sections,
             peninsula=south|dict(paths=peninsula.paths(cp)))

def build_place(t):
 rng=Random(2301878)
 OX,OY=origin
 B,L,F=t.box,t.pole,t.face
 boxes=[];buildings=[]
 t.fittings.boxes=boxes
 def cp(i):
  x,y,z=t.CP[i]
  return *local(x,y),z
 def base(u,v):
  if -40<u<42 and v<-11:return t.interp(v,grade)
  return t.land(*world(u,v))
 # A facade frame has its origin at the left corner when viewed from outside.
 # Its positive depth axis points into the building.
 def frame(u,v,a=0,lod=0):
  x,y=world(u,v)
  r=angle+a
  # town.rotate uses a pivot. Set its translation explicitly through a
  # world-space origin and use coordinates relative to that same pivot.
  t.rotate(x,y,r);t.chunk(x,y,lod)
  return x,y
 def register(x,y,w,d,label):
  u,v=t.transform(x,y)
  item=[u,v,w,d,t.angle]
  t.footprints.append(item)
  boxes.append(item)
  buildings.append([label,*item])
 def barrier(x,y,w,d):
  boxes.append([*t.transform(x,y),w,d,t.angle])
 def lettering(text,x,y,z,width,height,side='S'):
  t.bins[t.tile][2].append([text,*t.transform(x,y),z,side,width,height,t.angle])
 def glass(x,y,z,w,h,lit,trim=4,large=False,arch=False):
  B(trim,x,y,z-.085,w+.24,.13,h+.18)
  B(5,x,y-.073,z-.03,w+.09,.06,h+.06)
  y-=.122
  F(lit,(x-w/2,y,z),(x+w/2,y,z),(x+w/2,y,z+h),(x-w/2,y,z+h),uv=True)
  for p in ([.25,.5,.75] if large else [.5]):
   B(28,x+w*(p-.5),y-.02,z,.048,.055,h)
  for p in ([.76] if large else [.33,.66]):B(28,x,y-.022,z+p*h,w,.055,.045)
  for a in [-.13,h+.08]:B(trim,x,y+.035,z+a,w+.37,.22,.086)
  if arch:
   for j in range(9):
    def arc(k):return x+.61*w*cos(k*pi/9),y-.032,z+h+.1+.27*w*sin(k*pi/9)
    L(trim,arc(j),arc(j+1),.061,None,4)
    F(trim,(x,y,z+h+.07),arc(j),arc(j+1))
   B(1,x,y-.06,z+h+.22*w,.14,.16,.26)
 def entry(x,y,z,h=2.8):
  B(4,x,y,z,1.53,.16,h)
  B(12,x,y-.097,z,1.29,.09,h-.11)
  for a in [-1,1]:
   B(13,x+.302*a,y-.16,z+.17,.47,.04,.72)
   B(6,x+.302*a,y-.16,z+1.04,.48,.04,1.09)
   B(14,x+.085*a,y-.2,z+.95,.053,.061,.155)
  B(9,x,y-.16,z+h-.49,1.21,.05,.325)
 def cornice(x,y,w,z,trim,rich):
  for dz,dep,ht in [(-.72,.28,.1),(-.29,.48,.115),(-.13,.68,.13)]:
   B(trim,x,y-.09,z+dz,w+.093,dep,ht)
  if rich:
   for j in range(int(w/.8)):
    b=x+w*((j+.5)/int(w/.8)-.5)
    B(trim,b,y-.22,z-.64,.146,.28,.43)
    L(trim,(b,y-.09,z-.67),(b,y-.35,z-.24),.071,None,4)
 def mill_corner(x,y,w,z,top,trim):
  # K. The projecting tip at (478,492) on the east end plane gives a
  # 3.79 m projection and a height of 4.81 m above the existing floor.
  t.chunk(x,y,0)  # The deck, step and canopy stay resident.
  reach=3.79
  low=z+4.81
  high=low+.42
  F(15,(x,y-reach,low),(x+w,y-reach,low),(x+w,y,high),(x,y,high))
  B(trim,x+w/2,y-reach,low-.136,w,.148,.151)
  B(22,x+w/2,y-1.32,z-.38,w,2.64,.38)
  B(22,x+w/2,y-2.81,z-.47,w,.35,.278)
  # K shows five irregularly spaced arched openings. The outline
  # centres intersect the face near 26.6, 24.3, 21.5, 16.9, 12.5 m.
  t.chunk(x,y,1)
  for j,offset in enumerate([1.36,3.65,6.43,11.02,15.48]):
   X=x+offset
   glass(X,y-.082,z+5.71,1.13,3.04,[6,8,6,6,9][j],trim,False,True)
   for sign in (-1,1):
    Q=X+sign*.758
    B(trim,Q,y-.144,z+5.55,.103,.18,3.17)
    B(trim,Q,y-.184,z+8.67,.214,.229,.172)
    L(trim,(Q,y-.207,z+8.844),(X,y-.207,z+9.426),.059,None,4)
   B(trim,X,y-.172,z+9.317,.175,.207,.231)
  for height,depth in [(-1.54,.26),(-1.39,.38),(-.51,.64),(-.23,.94)]:
   B(trim,x+w/2,y-.126,top+height,w+.22,depth,.096)
  for j in range(30):
   X=x+w*(j+.5)/30
   B(trim,X,y-.231,top-1.27,.134,.31,.208)
   if j%2:
    B(trim,X,y-.306,top-.998,.188,.366,.57)
    L(trim,(X,y-.169,top-1.13),(X,y-.514,top-.478),.091,None,5)
  for j in range(9):
   X=x+.109+(w-.218)*j/8
   L(16,(X,y-reach,low-.069),(X,y,high-.069),.079,None,4)
   # Triangular ironwork below the cover, visible against the sky.
   L(5,(X,y-3.55,low-.107),(X,y-.121,low-1.126),.025)
   L(5,(X,y-1.82,low+.13),(X,y-1.82,low-.623),.018)
   L(5,(X,y-1.82,low-.623),(X,y-.69,low+.261),.018)
  for j in range(1,17):
   B(16,x+w/2,y-j*.227,high-.105-j*.227*.42/reach,w,.055,.051)
  B(4,x+w/2,y-reach-.062,low-.021,w,.076,.065)
  for j in range(86):
   B(16,x+(j+.5)*w/86,y-1.323,z-.002,.011,2.64,.008)
 def shop(label,a,b,d,top,n=1,color=2,trim=4,porch=2.05,rich=False,adjacent=False,floor=None,bays=None,roof=True,corner=False):
  # a,b are actual wall endpoints in district coordinates.
  u,v=a;du,dv=b[0]-u,b[1]-v;w=hypot(du,dv);r=atan2(dv,du)
  x,y=frame(u,v,r)
  z=floor if floor is not None else base((u+b[0])/2,(v+b[1])/2)+.4
  if not adjacent:
   register(x+w/2,y+d/2,w,d,label)
   B(22,x+w/2,y+d/2,z-4,w,d,4)
   B(color,x+w/2,y+d/2,z,w,d,top-z-.74)
   if roof:B(15,x+w/2,y+d/2,top-.74,w,d,.16)
  else:
   B(color,x+w/2,y+.56,z-3,w,1.14,top-z+2.28)
  B(color,x+w/2,y-.067,top-1.3,w,.16,1.16)
  if porch:
   B(22,x+w/2,y-porch/2,z-.27,w,porch,.27)
   B(15,x+w/2,y-porch/2,z+3.07,w+.02,porch+.26,.152)
   barrier(x+w/2,y-porch/2,w-.1,porch)
  x,y=frame(u,v,r,1)
  cornice(x+w/2,y-.12,w,top,trim,rich)
  for X in [x+.14,x+w-.14]:
   B(trim,X,y-.099,z,.25,.24,top-z-.3)
   B(trim,X,y-.13,z+.04,.34,.38,.34)
  count=bays or max(3,round(w/2.65))
  unit=w/count
  H=(top-z-1.4)/n
  for j in range(count):
   X=x+(j+.5)*unit
   if j==count//2 or (count>=7 and j==1):entry(X,y-.09,z,3.78 if corner else 2.8)
   else:glass(X,y-.085,z+.45,min(3,unit-.43),3.36 if corner else 2.28,rng.choice([6,6,8,9,10,11]),trim,True)
   for level in range(1,n):
    zz=z+H*level+.5
    lit=rng.choice([6,6,6,8,9,11])
    if not corner:glass(X,y-.082,zz,min(unit-.75,1.23),min(2.31,H-.99),lit,trim,False,rich)
  if corner:mill_corner(x,y,w,z,top,trim)
  if n>1:
   B(trim,x+w/2,y-.15,z+H-.16,w,.32,.18)
  if porch:
   posts=max(2,round(w/3.25))
   for j in range(posts+1):
    X=x+.14+(w-.28)*j/posts
    B(trim,X,y-porch+.14,z-.86,.148,.148,3.96)
    B(trim,X,y-porch+.14,z+2.7,.246,.23,.37)
    for sign in [-1,1]:
     if (j==0 and sign<0) or (j==posts and sign>0):continue
     L(trim,(X,y-porch+.14,z+2.48),(X+sign*.54,y-porch+.14,z+3.04),.049,None,4)
   B(trim,x+w/2,y-porch,z+2.97,w,.13,.24)
   for k in range(2):
    B(16,x+(count//2+.5)*unit,y-porch-.145-.29*k,z-.22-.16*k,1.94,.3,.112)
   for k in range(1,ceil(porch/.28)):
    B(16,x+w/2,y-k*.28,z-.004,w,.016,.016)
  if label:
   width=min(w-.34,max(3.7,len(label)*.51))
   Z=top-1.26 if n==1 else z+3.65
   Y=y-porch-.09 if porch else y-.29
   if porch and Z-.39>z+3.21:
    for side in [-1,1]:
     X=x+w/2+side*width*.39
     B(22,X,Y+.1,z+3.2,.085,.095,Z-z-3.01)
     L(22,(X,Y+.14,Z+.1),(X,y-.12,z+3.2),.039,None,4)
   B(13,x+w/2,Y,Z-.39,width+.12,.095,.8)
   lettering(label,x+w/2,Y-.064,Z,width,.75)
  return z
 # Ground across the southern approach. A shallow crown and low street edges
 # keep individual plank walks separate from the wagon road.
 x,y=frame(0,0)
 for i,((a,h),(b,k)) in enumerate(zip(grade,grade[1:])):
  A,Brow=sections[i:i+2]
  for j,(l,r) in enumerate(zip(section_u,section_u[1:])):
   F(46,(x+l,y+a,A[j]),(x+r,y+a,A[j+1]),(x+r,y+b,Brow[j+1]),(x+l,y+b,Brow[j]))
  for j in (0,-1):
   u=section_u[j]
   F(22,(x+u,y+a,A[j]),(x+u,y+b,Brow[j]),(x+u,y+b,-55),(x+u,y+a,-55))
  for j in range(ceil((b-a)/4)):
   v=a+4*j
   for u in (-40.8,39.8):L(39,(x+u,y+v,-55),(x+u,y+v,base(u,v)),.18,None,6)
 # The two photographed crowns on the commercial corners, and two finials
 # on the Mill side of the eastern building.
 A=cp(143);D=cp(183);E=cp(167);W=cp(169)
 # Their windows, crowns and covers reach over the lots next door.
 t.owners.start('S104')
 z=shop('',D[:2],A[:2],21.48,A[2]-.68,2,24,4,0,True,floor=-51.24,bays=7,corner=True)
 corner_walk=[*D[:2],*A[:2],z]
 shop('DRY GOODS',A[:2],E[:2],18.4,E[2]-.61,2,24,4,0,True,True,z,7)
 t.owners.stop();t.owners.start('S105')
 shop('GENERAL MERCHANDISE',W[:2],(-11.12,-11.5),20,W[2]-.63,2,18,2,0,True,floor=-51.24,bays=7)
 shop('PROVISIONS',(-11.12,-11.5),(-31.12,-11.5),21.8,W[2]-.63,2,18,2,2.32,True,True,bays=6)
 t.owners.stop()
 # Rear upper windows above the neighboring one-storey shops.
 for key,u,v,w,h,r in [('S104',A[0]+21.48*(A[1]-D[1])/18.375,A[1]-21.48,18.375,A[2]-.68,atan2(D[1]-A[1],D[0]-A[0])),('S105',W[0]-20,W[1],20,W[2]-.63,0)]:
  t.owners.start(key)
  x,y=frame(u,v,r,1)
  B(4,x+w*.5,y-.13,h-1.07,w,.26,.23)
  for j in range(6):glass(x+w*(j+.5)/6,y-.055,h-4.26,1.14,2.14,8 if j in (0,4) else 6,4,False,True)
  t.owners.stop()
 x,y=frame(0,0)
 t.owners.start('S104')
 for j in range(5):
  u,v,h=[a+(d-a)*j/4 for a,d in zip(A,D)]
  L(4,(x+u,y+v,h-.85),(x+u,y+v,h-.37),.156,.114,8)
  L(4,(x+u,y+v,h-.45),(x+u,y+v,h-.18),.103,.227,8)
  L(4,(x+u,y+v,h-.18),(x+u,y+v,h),.227,.029,8)
 t.owners.stop()
 for u,v,h in (E,W):
  t.owners.start('S104' if u>0 else 'S105')
  for sign in ([1] if u>0 else [-1]):
   for j in range(7):
    def swoop(k):return (x+u+sign*k*.36,y+v,h-.57*(1-cos(pi*k/7))/2)
    L(4,swoop(j),swoop(j+1),.115,None,5)
    F(2,swoop(j),swoop(j+1),(x+u+sign*(j+1)*.36,y+v,h-1.62),(x+u+sign*j*.36,y+v,h-1.62))
  t.owners.stop()
 # North side of the crossing. Small gable between the mill and Front shops.
 u,v,h=cp(208)
 t.rotate(*world(u,v),angle)
 xx,yy=world(u,v)
 t.house(xx,yy+5.35,8.2,10,'S',1,color=18,custom=(-51.18,h,2.19))
 # Rear wall of the long store whose Front Street end is control 163.
 u,v,h=cp(165);x,y=world(u,v);t.rotate()
 x1,y1,_=t.CP[163]
 B(18,x+3.18,y+6.4,-51.8,6.45,12.8,h+51.63)
 B(4,x+3.18,y+.1,h-.16,6.5,.2,.16)
 register(x+3.18,y+6.4,6.45,12.8,'Rear of Front Street store')
 # Two stores here gave way to those of H in front_street.py. The lamps and
 # glass of the later shops still depend on their random numbers.
 for south,north,h in [(-580.7,-571.65,-44.79),(-571.56,-560.3,-41.04)]:
  t.retired(shop,'',local(-327,south),local(-327,north),10.8,h,2 if north>-570 else 1,1,4,1.56,floor=-50.97)
 commercial_walks=commercial.build(t,frame,register,barrier,lettering,glass,entry,cornice,cp)
 def gable(u,v,w,d,ridge,eave,z,spin,label,paint=2):
  x,y=frame(u,v,spin)
  register(x,y+d/2,w,d,label)
  B(paint,x,y+d/2,z-3,w,d,eave-z+3)
  for k in (0,d):F(paint,(x-w/2,y+k,eave),(x+w/2,y+k,eave),(x,y+k,ridge))
  for k in (-1,1):
   X=x+k*(w*.5+.27)
   F(15,(x,y,ridge),(x,y+d+.23,ridge),(X,y+d+.23,eave-.14),(X,y-.14,eave-.14))
   L(4,(x,y,ridge),(X,y-.14,eave-.14),.116)
   B(4,X,y+d/2,eave-.22,.14,d+.36,.17)
  return x,y
 from seattle.builders import occidental
 occidental.build(t,frame,register,barrier,lettering,entry,cp)
 from seattle.builders import hotel_stable
 hotel_stable.build(t,frame,register,barrier,cp(276))
 # Opposite frontage on Mill. The two ends of the upper furniture cornice
 # determine the bearing, with a separate lower sidewalk post pick.
 later_start=len(boxes)
 t.mask=192 # Later Mill frontage
 # S144, lot 23 of 1884. I shows its front. mill_row.py adds the cover over the walk.
 shop('',CORNER[0],CORNER[1],12,gallery['top23'],1,24,2,0,floor=-51.04)
 x,y=frame(86.4,-10.3,pi,1)
 glass(x,y-.082,-47.55,.8,1.77,6)
 # A shop that stood in South Second until fit_gallery.py put the camera of I in its
 # place. Its window is on the west wall of the furniture store. The later shops still
 # depend on its random numbers.
 kept=len(boxes),len(buildings)
 t.retired(shop,'',(110.33,-11.16),(103.86,-11.16),12,-41.69,2,1,4,1.94,floor=-50.87)
 del boxes[kept[0]:],buildings[kept[1]:]
 a,b,h=cp(197);l,m,_=cp(198)
 shop('FURNITURE',(a,b),(l,m),15,h,2,1,4,3.1,True,floor=-50.29,bays=3)
 # Its west wall across South Second in I, two sashes 3 to 6 m behind the front.
 # Under them, not drawn here, the letters FU of FURNITURE are painted as high as a man.
 r=atan2(m-b,l-a)
 for s in (3.4,5.6):
  x,y=frame(l-s*sin(r),m+s*cos(r),r+pi/2,1)
  glass(x,y-.05,-45.32,.6,1.37,6)
 a,b,h=cp(184);x,y=frame(a,b)
 L(4,(x,y,cp(95)[2]),(x,y,h),.089,None,6)
 B(2,x-4.9,y,h-.18,9.9,.16,.18)
 for j in range(3):B(2,x-3.21*(j+1),y,cp(95)[2]-.18,.137,.16,4.86)
 a,b,h=cp(185)
 shop('WISCONSIN HOUSE',(a,b),(121.35,b),14,h,2,24,2,1.95,floor=-49.42,bays=5)
 from seattle.builders import harness
 harness_walk=harness.build(t,frame,register,barrier,glass,entry,lettering)
 # Keep the previous 5- and 4-bay sash draws out of the hillside tree sequence.
 for count in (5,4):
  for j in range(count):
   if j!=count//2:rng.choice(range(6))
   rng.choice(range(6))
 # Rear doors and windows on the row facing Mill. South Second
 # approaches these ends of the buildings in view P.
 for a,b,d in [(*CORNER,12),(cp(197)[:2],cp(198)[:2],15)]:
  dx,dy=b[0]-a[0],b[1]-a[1];w=hypot(dx,dy)
  x,y=frame(b[0]-dy*d/w,b[1]+dx*d/w,atan2(-dy,-dx),1)
  entry(x+w*.33,y-.09,-50.91)
  if a[0]<100:
   for k in (1,2):B(16,x+w*.33,y-.1-.16*(3-k),-51.7,1.7,.32*(3-k),.79-.21*k)
  glass(x+w*.72,y-.085,-50.01,1.12,1.73,6)
  if a[0]>100:
   for j in [-1,0,1]:glass(x+w*(.5+j*.3),y-.09,-46.78,1.07,1.87,8 if j==0 else 6)
 later_boxes=[later_start,len(boxes)]
 t.mask=0
 # Southern approach to the hotel along South Second. The western
 # footprint of the street follows Washington's intersection on the map.
 x,y=frame(0,0)
 # Extra cross-sections let the low earlier road in P meet the later
 # surfaces around this block without bending any individual structure.
 # Resolve the short rise from the capped gable's yard to Mill.
 us=[40,52,68,76,78,80,82,85,89,91,94,97,100,103,129,139]
 vs=[-205,-181,-155,-145,-129,-112,-74,-51,-46,-42,-38,-34,-30,-29,-27,-25,-23,-21,-19,-17,-15,-13,-11]
 for a,b in zip(vs,vs[1:]):
  for l,r in zip(us,us[1:]):
   F(46,(x+l,y+a,FLAT),(x+r,y+a,FLAT),(x+r,y+b,FLAT),(x+l,y+b,FLAT))
 from seattle.builders import lava
 lava_walks,early_sites=lava.build(t,frame,register,barrier,cp,glass,entry,lettering)
 from seattle.builders import main_roofs
 main_roofs.build(t,frame,register,barrier,glass,entry,lava_walks)
 from seattle.builders import soap_works
 soap_works.build(t,frame,register,barrier,glass,lava_walks)
 from seattle.builders import stable
 stable.build(t,frame,register,barrier,glass,lava_walks)
 mill_phases=dict(us=us,vs=vs,harnessWalk=harness_walk,early=early_sites,laterBoxes=later_boxes,
                  laterObstacles=t.store_obstacles,laterIds=['S098','S144','S146','S147','S148','S149'])
 # The corner opposite the grocery and the block above James. Keep the
 # triangular open ground between Front and the hotel clear.
 a,b,h=cp(285)
 # S163. AV and T together put its ridge north and south on the lot of 1884,
 # with one long veranda to the west. The gable faces south.
 z=-37
 x,y=gable(*local(-184.2,-629),6,11.8,-29.2,-32.5,z,-angle,'Pioneer porch house',2)
 for u in (-1.5,1.5):glass(x+u,y-.071,z+.76,1.04,1.58,rng.choice([6,6,8]))
 glass(x,y-.045,-32.4,.78,1.2,6)
 B(17,x+.4,y+7,-31.5,.6,.6,3.2)
 B(2,x+.2,y-2.6,z-1.5,5.6,5.2,5);register(x+.2,y-2.6,5.6,5.2,'Pioneer porch house');B(15,x+.2,y-2.6,z+3.5,6,5.5,.16)
 x,y=frame(*local(-187.2,-617.2),-pi/2-angle)
 F(15,(x-.6,y-2.7,-33.95),(x+17.3,y-2.7,-33.95),(x+17.3,y+.02,-33.1),(x-.6,y+.02,-33.1))
 B(4,x+8.35,y-2.66,-34.12,17.9,.1,.18)
 B(22,x+8.35,y-1.3,z-.16,17.9,2.7,.16);barrier(x+8.35,y-1.3,17.9,2.7)
 for j in range(8):L(1,(x-.4+j*2.5,y-2.6,z-2.2),(x-.4+j*2.5,y-2.6,-34),.082)
 for u in (1.6,4.6,10.2):glass(x+u,y-.07,z+.76,1.04,1.7,6)
 for u in (7.4,14):entry(x+u,y-.068,z,2.6)
 x,y=frame(0,0)
 t.rotate()
 # S164 and S165 stand in data/houses/hill.json now. Keep the draws of their glass.
 for i in range(4):rng.choice([6,6,8])
 # Mixed hedges, orchard trees and receding houses above the hotel.
 from seattle.maps import glover
 from seattle.builders.foliage import inside
 def tree(u,v,h,broad=False):
  a,b=world(u,v)
  z=t.land(a,b) if a<=155 else houses.distant(a,b)
  if a>155:h=max(2,t.peterson.backdrop(a,b,z+h)-z)
  x,y=frame(u,v)
  # Preserve the other seeded trees when clearing the James cartway
  # and the new shop porches and alley at block 28.
  # J, S and T show no green trees on the logged slopes of First Hill,
  # nor do the plates of 1882 above Denny Hill's foot.
  plant=not (-275<a<-231 and -601<b<-584) and not any(inside(a,b,ring) for ring in glover.logged()+glover.ground('open'))
  # Nor before the church in J and T, where only bushes stand among the houses.
  if hypot(a+161.3,b+677.7)<1:plant=False
  if -190<a<-170 and -656<b<-646:h*=.4
  if plant:h=trees.fit(a,b,h,h*.19,z)
  if plant and broad:h=trees.clear(a,b,h,h*.25)
  plant=plant and h>0
  if plant:L(39,(x,y,z-.71),(x,y,z+h),.021*h,.037,5)
  for k in range(9):
   f=k/9
   r=h*(.12*(1-f)+.014 if not broad else .19*sin(.5+f*2.5))
   top=z+h*(.22+.72*f if not broad else .38+.58*f)
   for j in range(7):
    u0=j*.898+k*2.47
    def leaf(a):
     return (x+r*rng.uniform(.74,1.29)*cos(a),y+r*rng.uniform(.74,1.27)*sin(a),top+r*rng.uniform(-.32,.36))
    branch=rng.choice([37,38,40]),(x,y,top+.146*h),leaf(u0),leaf(u0+.86)
    if not plant:continue
    F(*branch,leaf=trees.leaf('maple',a,b,j*.618+k*.37) if broad else (0,0))
    # A bough to every spray, for the winter.
    if broad:
     for tip in branch[2:]:
      F(39,(x-.05,y,top-.1*h),(x+.05,y,top-.1*h),tip,leaf=trees.leaf('twig',a,b,0))
 for j in range(120):
  X=rng.uniform(166,358);Y=rng.uniform(-856,-536)
  tree(*local(X,Y),rng.uniform(5,21),j%6==0)
 for a,b in [(111,34),(135,45),(154,54),(183,38),(193,48),(218,31),(112,63),(202,16),(224,14),(146,17),(92,45),(78,49),(87,49),(82,53),(109,55),(182,-14),(191,-18),(210,-19),(231,22)]:
  tree(a,b,rng.uniform(6,13),True)
 # Picket fence along the uphill side of the wedge, stepped to the grade.
 for j in range(26):
  a=93+j*1.72;b=36+j*.96
  # It ends at the walk of Second. Its line would go on across the roadway.
  if any(trees.travelled(*world(a+k*1.72,b+k*.96),4) for k in (0,1)):continue
  x,y=frame(a,b,.51)
  z=base(a,b)
  B(2,x,y,z-.24,.135,.135,1.55)
  for k in range(8):B(1,x+k*.243,y,z-.16+.02*k,.123,.073,1.25)
  B(2,x+.94,y,z+.95,2.05,.142,.078)

 # A thin, irregular margin of second growth behind the clearings.
 for j in range(184):
  X=rng.uniform(169,352);Y=rng.uniform(-534,60)
  tree(*local(X,Y),rng.uniform(4,20),j%5==0)
 # Small lamps tucked between the shops, leaving the carriageway clear.
 for u,v in [(6.45,-36),(76,-7.69)]:
  x,y=frame(u,v,0,1);z=base(u,v)
  L(5,(x,y,z),(x,y,z+3.09),.112,.052)
  L(35,(x,y,z+3.09),(x,y,z+3.6),.143,.224,4)
  L(5,(x,y,z+3.6),(x,y,z+3.82),.31,.035,4)
  barrier(x,y,.25,.25)
 t.rotate();t.chunk()
 from seattle.builders import felker
 peninsula=felker.build(t,frame,register,barrier,cp)
 t.rotate();t.chunk()
 lower=grades["lower_town"]
 lower_town=dict(level=FLAT,main=[lower["main_street"]["from"],lower["main_street"]["per_metre"]],earlyDrop=lower["early_drop"])
 return dict(lowerTown=lower_town,millPhases=mill_phases,lavaWalks=lava_walks,peninsula=peninsula,bankStep=cp(82),bankWalkAO=commercial.ao_walk,commercialWalks=commercial_walks,cornerWalk=corner_walk,origin=origin,angle=angle,grade=grade,sectionU=section_u,sections=sections,boxes=boxes,buildings=buildings)

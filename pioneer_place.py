"""Pioneer Place district, about 1878. Local u runs east on Mill, v north
along Commercial. All heights use the same datum as town.py. Station poses
and control positions are immutable. See README for source qualifications."""
from math import sin,cos,pi,hypot,atan2,radians,ceil
from random import Random
origin=(-361.81,-586.67)
angle=radians(-32.5)
C,S=cos(angle),sin(angle)
def local(x,y):
 x-=origin[0];y-=origin[1]
 return C*x+S*y,C*y-S*x
def world(u,v):
 return origin[0]+C*u-S*v,origin[1]+S*u+C*v
import commercial
from commercial import grade,cols as section_u,sections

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
 z=shop('',D[:2],A[:2],21.48,A[2]-.68,2,24,4,0,True,floor=-51.24,bays=7,corner=True)
 corner_walk=[*D[:2],*A[:2],z]
 shop('DRY GOODS',A[:2],E[:2],18.4,E[2]-.61,2,24,4,0,True,True,z,7)
 shop('GENERAL MERCHANDISE',W[:2],(-11.12,-11.5),20,W[2]-.63,2,18,2,0,True,floor=-51.24,bays=7)
 shop('PROVISIONS',(-11.12,-11.5),(-31.12,-11.5),21.8,W[2]-.63,2,18,2,2.32,True,True,bays=6)
 # Rear upper windows above the neighboring one-storey shops.
 for u,v,w,h,r in [(A[0]+21.48*(A[1]-D[1])/18.375,A[1]-21.48,18.375,A[2]-.68,atan2(D[1]-A[1],D[0]-A[0])),(W[0]-20,W[1],20,W[2]-.63,0)]:
  x,y=frame(u,v,r,1)
  B(4,x+w*.5,y-.13,h-1.07,w,.26,.23)
  for j in range(6):glass(x+w*(j+.5)/6,y-.055,h-4.26,1.14,2.14,8 if j in (0,4) else 6,4,False,True)
 x,y=frame(0,0)
 for j in range(5):
  u,v,h=[a+(d-a)*j/4 for a,d in zip(A,D)]
  L(4,(x+u,y+v,h-.85),(x+u,y+v,h-.37),.156,.114,8)
  L(4,(x+u,y+v,h-.45),(x+u,y+v,h-.18),.103,.227,8)
  L(4,(x+u,y+v,h-.18),(x+u,y+v,h),.227,.029,8)
 for u,v,h in (E,W):
  for sign in ([1] if u>0 else [-1]):
   for j in range(7):
    def swoop(k):return (x+u+sign*k*.36,y+v,h-.57*(1-cos(pi*k/7))/2)
    L(4,swoop(j),swoop(j+1),.115,None,5)
    F(2,swoop(j),swoop(j+1),(x+u+sign*(j+1)*.36,y+v,h-1.62),(x+u+sign*j*.36,y+v,h-1.62))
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
 # Two stores on the west side of Front in H, set back from the
 # sightline toward the grocery in I. Their depths are estimates.
 for south,north,h in [(-580.7,-571.65,-44.79),(-571.56,-560.3,-41.04)]:
  shop('',local(-327,south),local(-327,north),10.8,h,2 if north>-570 else 1,1,4,1.56,floor=-50.97)
 commercial_walks=commercial.build(t,frame,register,barrier,lettering,glass,entry,cornice,cp)
 # Occidental Hotel. Solved flag peak, south peak and porch handrail.
 u,v,z=cp(263);a,b,h=cp(284);p,q,rail=cp(283)
 x,y=frame(0,0)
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
 # One continuous elevation runs from the flag gable to the corner
 # of the smaller gable. Its bearing is solved independently of the
 # two street grids. Fit outputs are in metres, relative to the flag.
 from fit_occidental import fit
 fitdata=fit(t.survey['photos'])
 rot=radians(fitdata['rotation'])
 half,eave,end,ridge,post,offset=[fitdata[k] for k in ('half','eave','end','ridge','post','offset')]
 length=20.8
 floor=-49.74
 deck=rail-1.01
 def hotel_frame(i=0,j=0,r=0,lod=0):
  return frame(u+i*cos(rot)-j*sin(rot),v+i*sin(rot)+j*cos(rot),rot+r,lod)
 t.fittings.begin("S141")
 x,y=gable(u,v,2*half,length,z,eave,floor,rot,'Occidental Hotel')
 # South return. Carry both roof slopes into the taller roof, ending
 # each valley where the two planes meet. Keep the visible gable peak
 # at the surveyed point even when the bearing is re-fitted.
 width=end-half
 B(2,x+half+width/2,y+ridge,floor-3,width,2*ridge,eave-floor+3)
 register(x+half+width/2,y+ridge,width,2*ridge,'Occidental south wing')
 apex=(x+end,y+ridge,h)
 F(2,(x+end,y,eave),(x+end,y+2*ridge,eave),apex)
 valley=(x+half*(z-h)/(z-eave),y+ridge,h)
 for sign in [-1,1]:
  Y=y+ridge+sign*(ridge+.2)
  tip=(x+end+.19,Y,eave-.16)
  F(15,valley,(x+end+.19,y+ridge,h),tip,(x+half,Y,eave-.16))
  L(4,apex,tip,.114)
  B(4,x+half+width/2,Y,eave-.22,width+.41,.16,.17)
 L(4,(x+end,y+ridge,h),(x+end+.19,y+ridge,h),.085)
 L(2,(x,y,z-.25),(x,y,z+7.1),.079,.043)
 # Keep the frames, trim, muntins and panes together in a window fit.
 hotel_sashes=[]
 def hotel_glass(row,*args):
  if row is None:return glass(*args)
  assert t.tile=="base"
  start=len(t.bins[t.tile][0])
  glass(*args)
  hotel_sashes.append([start,len(t.bins[t.tile][0]),row])
 for xx in [-.95,.95]:hotel_glass(9,x+xx,y-.048,eave+1.31,.74,1.35,6)
 B(13,x,y-.146,eave+.075,4.92,.16,.47)
 lettering('OCCIDENTAL',x,y-.245,eave+.31,4.82,.46)
 # Chimneys and small rooflights on the James Street side.
 for yy in [3.32,14.13]:
  B(17,x-2.72,y+yy,eave+.9,.53,.65,3.57)
  B(17,x-2.72,y+yy,eave+4.31,.73,.82,.24)
 for yy in [6.19,11.26,17.46]:
  def pane(r,d):
   return x-r,y+yy+d,z-(z-eave+.14)*r/(half+.27)+.04
  for left,right,mat in [(2.04,2.99,4),(2.13,2.9,6)]:
   pts=[pane(i,j) for i,j in [(left,-.55),(left,.55),(right,.55),(right,-.55)]]
   if mat==6:pts=[(i,j,k+.02) for i,j,k in pts]
   F(mat,*pts)
 # Front porch spans both wings. Control 283 is the top corner of
 # the railing. The deck is one rail height lower.
 left=-half-1.27
 for zz in [floor,deck]:
  B(22,x+(left+post)/2,y+offset/2,zz-.22,post-left,-offset,.22)
  B(4,x+(left+post)/2,y+offset,zz-.24,post-left,.17,.21)
  B(22,x-half-.635,y+4.02,zz-.22,1.27,8.04,.22)
  B(4,x+left,y+4.02,zz-.24,.17,8.04,.21)
 barrier(x+(left+post)/2,y+offset/2,post-left,-offset)
 barrier(x-half-.635,y+4.02,1.27,8.04)
 def balustrade(x,y,w,bays):
  for j in range(bays+1):
   X=x+w*j/bays
   B(2,X,y,floor-2,.144,.144,rail-floor+2.14)
   B(4,X,y,deck-.55,.23,.23,.43)
   if j==bays:continue
   for k in range(1,10):B(1,X+k*w/(10*bays),y,deck,.046,.056,rail-deck)
  for zz in [rail,deck+.13]:B(4,x+w/2,y,zz-.052,w+.11,.16,.104)
 balustrade(x+left,y+offset,post-left,8)
 for f,zz in enumerate([floor,deck]):
  for i,dx in enumerate([-2.39,0,2.39,6.05,8.99,11.96]):
   if i==1 or (not f and i==4):entry(x+dx,y-.062,zz,2.55)
   else:hotel_glass(8 if f else None,x+dx,y-.055,zz+.58,.94,1.66,8 if (i+f)%3 else 6)
 # Broad approach steps meet the estimated slope at the entrance.
 for j in range(4):
  B(22,x,y+offset-.16-.33*j,floor-.15*(j+1),4.88,.34,.162)
 barrier(x,y+offset-.62,4.88,1.24)
 x,y=hotel_frame(left,8.04,-pi/2)
 balustrade(x,y,8.04-offset,4)
 x,y=hotel_frame(post,offset,pi/2)
 balustrade(x,y,-offset,1)
 x,y=hotel_frame(end,ridge,pi/2)
 glass(x,y-.06,eave+.39,.91,1.5,6)
 for f,zz in enumerate([floor,deck]):
  for i in (-1,0,1):
   hotel_glass(8 if f else None,x+1.86*i,y-.05,zz+.58,.91,1.66,8 if i==1-f else 6)
 # Upper windows above the rising ground on James, and the back of
 # the return facing the hillside. The rear elevation is inferred.
 for i,j,r,w,bays in [(-half,length,-pi/2,length,9),(half,2*ridge,pi/2,length-2*ridge,6),
                      (end,2*ridge,pi,width,4),(half,length,pi,2*half,3)]:
  x,y=hotel_frame(i,j,r)
  for k in range(bays):
   X=x+(k+.5)*w/bays
   glass(X,y-.06,deck+.58,.92,1.69,8 if k%4==2 else 6)
   if i==end or (i==-half and k>=5):glass(X,y-.07,floor+.62,.92,1.64,6)
 t.fittings.end()
 t.fittings.runs["S141"]["windows"]=hotel_sashes
 t.fittings.hotel=(u,v,z,h,rail,fitdata,length,floor,deck)
 # The uphill cabin behind the hotel is a separate control in J and K.
 a,b,h=cp(276)
 x,y=gable(a,b,9.2,13,h,-41.48,-47.28,-pi/2,'Cabin above Mill',18)
 for j in [-2.36,2.36]:glass(x+j,y-.07,-45,1.18,1.82,6)
 # Opposite frontage on Mill. The two ends of the upper furniture cornice
 # determine the bearing, with a separate lower sidewalk post pick.
 later_start=len(boxes)
 t.mask=192 # Later Mill frontage
 a,b,h=cp(282)
 shop('',(a,b),(86.75,b),12,h,1,24,2,1.96,floor=-51.04)
 a,b,h=cp(177)
 shop('',(110.33,b),(103.86,b),12,-41.69,2,1,4,1.94,floor=-50.87)
 x,y=frame(a,b)
 glass(x,y-.09,h-.74,.95,1.46,6)
 B(4,x,y-.133,h-.05,1.09,.09,.1)
 B(4,x,y-.19,h-.075,.09,.065,.15)
 a,b,h=cp(197);l,m,_=cp(198)
 shop('FURNITURE',(a,b),(l,m),15,h,2,1,4,3.1,True,floor=-50.29,bays=3)
 a,b,h=cp(184);x,y=frame(a,b)
 L(4,(x,y,cp(95)[2]),(x,y,h),.089,None,6)
 B(2,x-4.9,y,h-.18,9.9,.16,.18)
 for j in range(3):B(2,x-3.21*(j+1),y,cp(95)[2]-.18,.137,.16,4.86)
 a,b,h=cp(185)
 shop('WISCONSIN HOUSE',(a,b),(121.35,b),14,h,2,24,2,1.95,floor=-49.42,bays=5)
 shop('J. S. MAGGS · DENTIST',(150,-10.14),(137.65,-10.14),11,-40.56,2,18,2,2,floor=-47.91)
 shop('HARNESS',(161.05,-9.56),(150.18,-9.56),12,-38.71,2,1,4,2.32,floor=-46.28)
 x,y=frame(*cp(182)[:2])
 L(1,(x,y,-46.7),(x,y,cp(182)[2]),.086,None,6)
 B(4,x-5.25,y,cp(182)[2]-.14,10.59,.13,.14)
 # Rear doors and windows on the row facing Mill. South Second
 # approaches these ends of the buildings in view P.
 for a,b,d in [(cp(282)[:2],(86.75,cp(282)[1]),12),((110.33,cp(177)[1]),(103.86,cp(177)[1]),12),(cp(197)[:2],cp(198)[:2],15)]:
  dx,dy=b[0]-a[0],b[1]-a[1];w=hypot(dx,dy)
  x,y=frame(b[0]-dy*d/w,b[1]+dx*d/w,atan2(-dy,-dx),1)
  entry(x+w*.33,y-.09,-50.91)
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
   F(46,(x+l,y+a,-51.55),(x+r,y+a,-51.55),(x+r,y+b,-51.55),(x+l,y+b,-51.55))
 import lava
 lava_walks,early_sites=lava.build(t,frame,register,barrier,cp,glass,entry,lettering)
 import main_roofs
 main_roofs.build(t,frame,register,barrier,glass,entry,lava_walks)
 import soap_works
 soap_works.build(t,frame,register,barrier,glass,lava_walks)
 import stable
 stable.build(t,frame,register,barrier,glass,lava_walks)
 mill_phases=dict(us=us,vs=vs,early=early_sites,laterBoxes=later_boxes,
                  laterObstacles=t.store_obstacles,laterIds=['S098','S144','S145','S146','S147','S148','S149'])
 def cottage(u,v,width,depth,ridge,bottom,spin,paint=1,title='House'):
  e=ridge-width*.32
  x,y=gable(u,v,width,depth,ridge,e,bottom,spin,title,paint)
  for j in [-1,1]:
   glass(x+j*width*.31,y-.071,bottom+.76,1.04,1.58,rng.choice([6,6,8]))
   if e-bottom>5.3:glass(x+j*width*.31,y-.071,bottom+3.54,1.04,1.47,6)
  entry(x,y-.068,bottom)
  B(17,x+width*.217,y+depth*.53,e,.48,.62,ridge-e+.58)
  if e-bottom>3.2:glass(x,y-.045,e+.04,.78,1.01,6)
  return x,y
 # The corner opposite the grocery and the block above James. Keep the
 # triangular open ground between Front and the hotel clear.
 a,b,h=cp(285)
 x,y=cottage(a+2,b+4.5,9.8,15,h+5.21,h-3.44,-pi/2,2,'Pioneer porch house')
 x,y=frame(a,b)
 for j in range(5):
  L(1,(x,y+j*2.3,h-4.85),(x,y+j*2.3,h),.082)
 B(2,x+1.06,y+4.6,h-.16,2.41,9.67,.16)
 # Distant hillside extends beyond the walking mesh. Two independent
 # Jefferson roof points locate the distant skyline seen above the hotel.
 def ridge(x,y):
  height=t.interp(x,[(110,4),(190,7),(232,11.4),(300,31.5),(375,19)])+1.48*sin(y*.046+x*.018)
  # Carry the distant skyline north through the new panorama frames.
  return height+t.blend(0,4*sin(y*.036+x*.01)-6,(y+555)/105)
 x,y=frame(0,0)
 t.rotate()
 for i in range(22):
  for j in range(100):
   l=155+10*i;b=-872+10*j
   def pt(u,v):
    return u,v,t.land(155,v) if u==155 else ridge(u,v)
   F(41,pt(l,b),pt(l+10,b),pt(l+10,b+10),pt(l,b+10))
 for i in [1,18]:
  a,b,h=cp(i)
  cottage(a,b,10,14,h,h-9.67,-pi/2,2,'Jefferson house')
 # Mixed hedges, orchard trees and receding houses above the hotel.
 def tree(u,v,h,broad=False):
  a,b=world(u,v)
  z=t.land(a,b) if a<=155 else ridge(a,b)
  x,y=frame(u,v)
  L(39,(x,y,z-.71),(x,y,z+h),.021*h,.037,5)
  for k in range(9):
   f=k/9
   r=h*(.12*(1-f)+.014 if not broad else .19*sin(.5+f*2.5))
   top=z+h*(.22+.72*f if not broad else .38+.58*f)
   for j in range(7):
    u0=j*.898+k*2.47
    def leaf(a):
     return (x+r*rng.uniform(.74,1.29)*cos(a),y+r*rng.uniform(.74,1.27)*sin(a),top+r*rng.uniform(-.32,.36))
    F(rng.choice([37,38,40]),(x,y,top+.146*h),leaf(u0),leaf(u0+.86))
 for j in range(120):
  X=rng.uniform(166,358);Y=rng.uniform(-856,-536)
  tree(*local(X,Y),rng.uniform(5,21),j%6==0)
 for a,b in [(111,34),(135,45),(154,54),(183,38),(193,48),(218,31),(112,63),(202,16),(224,14),(146,17),(92,45),(78,49),(87,49),(82,53),(109,55),(182,-14),(191,-18),(210,-19),(231,22)]:
  tree(a,b,rng.uniform(6,13),True)
 # Picket fence along the uphill side of the wedge, stepped to the grade.
 for j in range(26):
  a=93+j*1.72;b=36+j*.96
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
 import felker
 peninsula=felker.build(t,frame,register,barrier,cp)
 t.rotate();t.chunk()
 t.fittings.save()
 return dict(millPhases=mill_phases,lavaWalks=lava_walks,peninsula=peninsula,bankStep=cp(82),bankWalkAO=commercial.ao_walk,commercialWalks=commercial_walks,cornerWalk=corner_walk,origin=origin,angle=angle,grade=grade,sectionU=section_u,sections=sections,boxes=boxes,buildings=buildings)

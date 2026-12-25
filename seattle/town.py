from seattle.paths import BUILD
from seattle.builders import block28
from seattle import trees
from seattle.builders import methodist
from seattle.builders import columbia, peterson, twin_gables, marion
from seattle.builders import good_help, gulch
from seattle.builders import gasworks
from seattle.builders import cove
from seattle.builders import mill_hill
from seattle.builders import house5, madison, front_wall, foreshore
from seattle.grades import TIDE, grades
from seattle.builders import plymouth_church, brown_church, schoolhouse, pioneer_place, cherry, denny_hill
import sys
# Survey grid used by the original walk. X east along cross streets, Y up Front Street.
import math,json,random,numpy as np
from math import cos,sin,pi,hypot
from seattle.controls import CP, fits, streets, survey
from seattle import ground
from seattle.ground import apron, blend, frontGrade, interp, land, rd, roads, xs, ys
from seattle.streetscape import Streets
from seattle.owners import Owners
from seattle.architecture import Fittings
from seattle.pen import Pen, root

class Town(Pen):
 """What every builder gets as t: the pen, and what the whole town shares.

 This much is there from the start. Some builders leave more for those after
 them, so the order of building matters for these: store_obstacles, place, garden_shade,
 slope, north, refitted, arthur_entry, strand and stewart.
 """
 def __init__(self):
  super().__init__()
  # One stream of random numbers for the oldest parts of the town, in the order
  # in which they are built. Each later building depends on every earlier draw,
  # also on those that nothing uses. Newer builders have a stream of their own.
  self.rand=random.Random(1878)
  self.U=self.rand.uniform;self.choice=self.rand.choice
  # The survey, controls.py.
  self.CP,self.fits,self.streets,self.survey=CP,fits,streets,survey
  # The ground, ground.py. mill_hill.py extends ys and grid to the south.
  self.land,self.surface,self.yard,self.rd=ground.land,ground.surface,ground.yard,ground.rd
  self.xs,self.ys,self.grid,self.axis=ground.xs,ground.ys,ground.heights(),ground.axis
  self.blend,self.interp=ground.blend,ground.interp
  self.apron,self.roads,self.occidental_fit=ground.apron,ground.roads,ground.occidental_fit
  self.peterson=peterson
  # Walks and fences by street, whose each piece is, and the runs for the photo editor.
  self.street=Streets(self)
  self.owners=Owners(self)
  self.fittings=Fittings(self,[])
 def house(self,*a,**k):house(*a,**k)

t=Town()
root.mkdir(exist_ok=True)
rand,U,choice=t.rand,t.U,t.choice
street,owners,fittings=t.street,t.owners,t.fittings
chunk,face,box,pole,block,rotate,transform,retired=t.chunk,t.face,t.box,t.pole,t.block,t.rotate,t.transform,t.retired
obstacles,footprints,docks=t.obstacles,t.footprints,t.docks
grid=t.grid
# Houses are drawn before the beach and the ground south of Washington, and stand on them.
from seattle import houses
from seattle.builders import union_shore
south_rows,south_land=mill_hill.southern(t)
houses.stand_on(dict(xs=xs,ys=south_rows+ys,grid=south_land+grid,place=pioneer_place.footing(lambda i:(*pioneer_place.local(*CP[i][:2]),CP[i][2])),
                     strand=union_shore.shape(t)[0],peterson=peterson.horizon()))
owners.start('ground')
# Terrain with shared vertices, cut around the original two Blender patches
a,b,_=t.bins[t.tile]
creek_indices=[]
gulch_indices=[]
for j,y in enumerate(ys):
 for i,x in enumerate(xs):
  a.append((x,y,grid[j][i],41,0,0,26))
  if i*j==0:continue
  if x<=front_wall.FACE and front_wall.SOUTH<y<=front_wall.NORTH:continue
  if x>-71 and x<=109 and y>-111 and y<=115 or x>-147 and x<=-71 and y>-92 and y<=58:continue
  if -725<y< -540 and -20<x<155 and gulch.near((x+xs[i-1])/2,(y+ys[j-1])/2):
   gulch_indices.append((i-1,j-1))
   continue
  if -875<y< -745 and -282<x< -60 and good_help.near_channel(xs[i-1],ys[j-1]):
   creek_indices.append((i-1,j-1))
   continue
  k=len(a)-1;l=k-len(xs);b.extend([l-1,l,k,l-1,k,k-1])
# Connect cut edges and cap exposed fill along the bluff.
for x in [-147,-71,109,-325]:
 for j,y in enumerate(ys[:-1]):
  if x==-325 and front_wall.SOUTH<=y<front_wall.NORTH:continue
  if (x==-325 and y< -220) or x==-147 and -92<=y<58 or x==-71 and (-111<=y<-92 or 58<=y<115) or x==109 and -111<=y<115:
   v=ys[j+1];h=land(x,y);k=land(x,v)
   face(22,(x,y,h),(x,v,k),(x,v,k-12),(x,y,h-12))
for y,l,r in [(-111,-71,109),(115,-71,109),(-92,-147,-71),(58,-147,-71)]:
 for x,u in zip(xs,xs[1:]):
  if l<=x<r:face(22,(x,y,land(x,y)),(u,y,land(u,y)),(u,y,land(u,y)-9),(x,y,land(x,y)-9))
owners.stop()
owners.start('walk:front')
# Match the walkable platform to the same grid edges used by the renderer.
l,bottom,r,upper=apron
for y,v in zip(ys,ys[1:]):
 if y<bottom or v>upper:continue
 h,k=land(r,y),land(r,v)
 face(43,(l,y,h),(r,y,h),(r,v,k),(l,v,k))
 face(22,(l,y,-51.7),(l,v,-51.7),(l,v,k),(l,y,h))
 box(16,l-.08,y,-51.74,.2,.2,h+51.82)
# Paired flights lead from the ends of the raised sidewalk to the lower
# planking. Store the actual tread heights for free walking.
flights=[]
for y,sign in ((bottom,-1),(upper,1)):
 h=land(r,y)
 face(22,(l,y,-51.7),(r,y,-51.7),(r,y,h),(l,y,h))
 count=math.ceil((h+51.65)/.17)
 steps=[]
 for j in range(count):
  v=y+sign*(j+.5)*.32
  z=blend(h,-51.65,(j+1)/count)
  box(22,(l+r)/2,v,z-.19,r-l,.32,.19)
  box(16,(l+r)/2,v+sign*.15,z-.048,r-l,.045,.048)
  for x in (l+.1,r-.1):
   pole(16,(x,v,-51.74),(x,v,z-.16),.087)
   if j%4==0:box(16,x,v,z,.105,.105,1.06)
  steps.append(round(z,4))
 for x in (l+.1,r-.1):
  pole(16,(x,y,h+1),(x,y+sign*count*.32,-50.65),.067)
  box(16,x,y+sign*count*.32,-51.68,.105,.105,1.05)
 flights.append(dict(y=y,sign=sign,depth=.32,steps=steps))
# S shows a steep stair from the street at Columbia down to the planking, with
# a landing at its head. Its foot is hidden behind S1060. Rise, tread and
# width are estimates.
def columbia_stair():
 l,r,lo,hi=-326.25,-325,-407.4,-406.3
 top=land(r,lo)
 chunk()
 box(22,(l+r)/2,(lo+hi)/2,top-.12,r-l,hi-lo,.12)
 for y in (lo+.1,hi-.1):box(16,l+.1,y,-51.7,.14,.14,top+51.7-.12)
 count=math.ceil((top+51.65)/.2);tread=.21;steps=[]
 for j in range(count):
  z=blend(top,-51.65,(j+1)/count);v=hi+(j+.5)*tread
  if j<count-1:box(22,(l+r)/2,v,z-.05,r-l-.1,tread+.03,.05)
  steps.append(round(z,4))
 end=hi+(count-1)*tread
 for x in (l+.04,r-.04):pole(16,(x,hi,top-.16),(x,end,-51.6),.075,N=4)
 pole(16,(l+.04,hi,top+.92),(l+.04,end,-50.72),.045,N=4)
 pole(16,(l+.04,lo+.05,top+.92),(l+.04,hi,top+.92),.045,N=4)
 pole(16,(l+.04,lo+.05,top+.92),(r,lo+.05,top+.92),.045,N=4)
 for x,y,z in ((l+.04,lo+.05,top),(l+.04,hi,top),(l+.04,(hi+end)/2,(top-51.65)/2),(l+.04,end,-51.65)):
  box(16,x,y,z-.05,.09,.09,1.)
 chunk()
 return dict(x=[l,r],landing=[lo,hi],top=round(top,4),depth=tread,steps=steps)
wharf_stair=columbia_stair()
owners.stop()
face(45,(-1100,-1400,TIDE),(500,-1400,TIDE),(500,700,TIDE),(-1100,700,TIDE))
# The old Mill wharf was a union of rectangles extending inland.
# Trim it at the surveyed Commercial road patch or the wharf floats
# above the lower grade, masking the cartway and blocking the view in M.
def dock_top(x,y,w,d,h):
 poly=[(x+dx*w/2,y+dy*d/2) for dx,dy in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 def clip(poly,axis,sign,k):
  out=[]
  for n,b in enumerate(poly):
   a=poly[n-1]
   l,r=[sign*(pioneer_place.local(*p)[axis]-k) for p in (a,b)]
   if (l>=0)!=(r>=0):out.append(tuple(p+(q-p)*l/(l-r) for p,q in zip(a,b)))
   if r>=0:out.append(b)
  return out
 def slab(poly):
  for i,b in enumerate(poly):
   a=poly[i-1]
   face(43,(*a,h-.46),(*b,h-.46),(*b,h),(*a,h),ao=25)
  for i in range(2,len(poly)):
   face(43,(*poly[0],h),(*poly[i-1],h),(*poly[i],h),ao=25)
 slab(clip(poly,1,1,-11))
 south=clip(poly,1,-1,-11)
 slab(clip(south,0,-1,-41))
 slab(clip(south,0,1,40))
def dock_pile(x,y,r,top):
 u,v=pioneer_place.local(x,y)
 if -41<u<40 and v<-11:return
 chunk(x,y,1);pole(39,(x,y,-55.3),(x,y,top),r,.17)
# The planks of Mill Street and Pioneer Place are a street, and came back after the fire.
def pier(x,y):return owners.of('street:mill' if x>-400 and y<-535 else 'wharf:yesler')
def wharf(x,y,w,d):
 with pier(x,y):
  owners.note('docks');docks.append([x-w/2,y-d/2,x+w/2,y+d/2]);chunk()
  dock_top(x,y,w,d,-51.65)
  for i in range(math.ceil(w/4)):
   for j in range(math.ceil(d/5)):
    X=x-w/2+.55+i*4;Y=y-d/2+.65+j*5
    dock_pile(X,Y,.22,-52.)
owners.start('wharf:yesler')
# F shows open beach below the log wall from Marion to Columbia, no deck.
wharf(-329,(foreshore.DECK_END-604)/2,8,604+foreshore.DECK_END)
for q in [(-338,-438,26,22),(-339,-499,19,112),(-345,-560,36,48),(-344,-600,39,35),(-343,-638,36,41),(-387,-624,58,17),(-373,-560,34,51)]:wharf(*q)
# Skewed Mill Street wharf deck, striped into parallel strips for navigation
for i in range(42):
 x=-326-i*2-1
 y=interp(x,streets['roads'][13]['points'])
 lo=y-14;hi=y+(44 if x< -385 else 36)
 with pier(x,(lo+hi)/2):
  owners.note('docks');docks.append([x-1,lo,x+1,hi]);chunk();dock_top(x,(hi+lo)/2,2.01,hi-lo,-51.649)
  if i%2==0:
   for j in [lo+.7,hi-.7]:
    dock_pile(x,j,.21,-51.95)
owners.stop()
# Local facade coordinates: u across the face, v into the building.
def house(x,y,w,d,orient='S',stories=1,kind='',title='',color=None,peak=None,custom=None,parapet=None):
 shop=kind=='shop';mill=kind=='mill';school=kind=='school';barn=kind in ['mill','barn']
 inferred=not kind and not custom and peak is None and parapet is None
 color=color or choice([1,1,24,20,2,18,22] if not barn else [22,23,18])
 trim=choice([2,4,24,1]) if not barn else 16
 dx,dy={'S':(1,0),'N':(-1,0),'E':(0,1),'W':(0,-1)}[orient]
 W,D=(w,d) if dx else (d,w)
 h=stories*3.25+.32
 # Modest raised floors and slimmer bays on the unsurveyed house lots.
 if inferred:
  h=3.48*stories+.41
  w=min(w,7.36+.47*stories)
  W,D=(w,d) if dx else (d,w)
 if mill:h=5.7
 rise=w*(.18 if shop or mill else .33)
 ground=land(x+dy*d*.5,y-dx*d*.5)
 z=ground+(.654 if inferred else .43)
 if peak and abs(peak-(z+h+rise))<2.5:h=peak-z-rise
 if custom:
  z,ridge,rise=custom;h=ridge-z-rise-.1
 if parapet:
  if shop and orient in ('E','W'):
   # Keep the photographed parapet at its solved height. A shallow roof
   # behind it allows proper upper window clearance at the new entrance.
   rise=min(rise,max(.43,parapet-z-.48-5.88))
   if parapet-z-rise-.48<5.55:stories=1
  h=parapet-z-rise-.48
 top=z+h
 def P(u,v,t):return (x+dx*u-dy*(v-d/2),y+dy*u+dx*(v-d/2),t)
 def B(m,u,v,t,a,b,c,ao=25):
  X,Y,_=P(u,v,t);box(m,X,Y,t,*((a,b) if dx else (b,a)),c,ao)
 def F(m,*q,**kw):face(m,*[P(*p) for p in q],**kw)
 def L(m,p,q,r,R=None):pole(m,P(*p),P(*q),r,R)
 block(x,y,W,D);footprints.append([*transform(x,y),W,D,t.angle])
 chunk()
 B(5,0,d/2,z-4,w,d,4,16)
 B(color,0,d/2,z,w,d,h)
 a=w*.5
 for s in [-1,1]:
  F(color,(-a,0 if s<0 else d,top),(a,0 if s<0 else d,top),(0,0 if s<0 else d,top+rise))
  F(15,(0,-.35,top+rise+.1),(0,d+.35,top+rise+.1),(s*(a+.38),d+.35,top-.06),(s*(a+.38),-.35,top-.06))
 if not barn and not custom:
  B(17,w*.175,d*.7,top+.15, .62,.83,rise+.57)
 if shop:B(color,0,-.45,top-.4,w+.14,.26,rise+.76)
 if school:
  z0=CP[338][2]-3.98 if -180<y<-160 else top+rise*.98;b=1.45
  B(1,0,.72,z0-2,b,b,3.4)
  z1=z0+(1.4)
  L(15,(0,.72,z1),(0,.72,z1+(2.22)),b*.86,.04)
  B(3,0,.72,z1-.14,b+.45,b+.45,.23)
  for j in range(3):B(5,(j-1)*b*.23,.71-b/2,z1-b*.46,b*.135,.07,b*.33)
  L(14,(0,.72,z1),(0,.72,z1+(2.58)),.048)
 if barn:
  B(5,0,-.03,z,4.2,.08,3.78)
  for u in [-2.2,2.2]:B(23,u,-.13,z,.21,.21,4.08)
  B(20,0,-.13,z+3.86,4.58,.16,.24)
 chunk(x,y,1)
 for s in [-1,1]:
  B(trim,s*(a-.086),d*.5,z,.21,d+.1,h)
  B(5,s*(a+.05),d*.5,top-.15,.34,d+.64,.18)
  B(trim,s*(a+.36),d*.5,top-.2,.1,d+.72,.2)
  for v0 in [-.35,d+.35]:
   F(trim,(0,v0,top+rise+.11),(s*(a+.42),v0,top-.05),(s*(a+.42),v0,top-.27),(0,v0,top+rise-.11))
 B(trim,0,-.05,z-.1,w,.14,.2)
 if shop:
  for off,tall in [(.36,.22),(.07,.11),(-.76,.15)]:
   B(trim,0,-.59,top+rise+off-.1,w+.52,.5,tall)
  if title:
   B(13,0,-.611,top+rise-1.04,w-.12,.12,1.1)
   t.bins[t.tile][2].append([title,*transform(*P(0,-.695,0)[:2]),top+rise-.48,orient,w-.42,1.02,t.angle])
 def window(u,v,bottom,width,height,side,lit):
  def pt(q,z,ofs):
   return (u+q,v-ofs,z) if side==0 else (u+side*ofs,v+q,z)
  def part(m,q,z,a,h,t=.06):
   X,Y,_=pt(q,z,.116)
   B(m,X,Y,z,*((a,t) if side==0 else (t,a)),h)
  chunk(x,y,0 if -278<y<60 and -308<x<0 else 1)
  A=width/2
  part(5,0,bottom-.1,width+.26,height+.23,.16)
  F(lit,pt(-A,bottom,.208),pt(A,bottom,.208),pt(A,bottom+height,.208),pt(-A,bottom+height,.208),uv=True)
  chunk(x,y,2)
  for j in [-1,1]:part(trim,j*(A+.055),bottom-.1,.11,height+.18,.23)
  for off in [-.1,height]:part(trim,0,bottom+off,width+.35,.105,.29)
  for j in range(1,4 if shop else 2):
   part(28,-A+width*j/(4 if shop else 2),bottom,.049,height,.24)
  for r in ([.28,.68] if not shop else [.74]):part(5,0,bottom+height*r,width,.05,.24)
 if inferred:
  # Slender attic sash, returned eaves, a built-up chimney cap.
  window(0,0,top+.07,.612,1.167,0,6)
  B(17,w*.175,d*.7,top+rise+.424,.827,.983,.159)
  for j in [-1,1]:
   B(trim,j*(a-.24),-.12,top-.26,.971,.32,.146)
   B(trim,j*a,d/2,z,w*.017,d+.29,.141)
 for floor in range(stories):
  H=z+h*floor/stories
  for j in [-1,1]:
   if not barn or w>9:window(j*w*.31,0,H+(.46 if shop else .8),(w*.296 if shop else .878 if inferred else w*.128),2.12 if shop else 1.963 if inferred else 1.64,0,choice([6,8,9,10,11]) if not barn else 6)
   for k in range(0 if mill or custom else max(2,int(d/3.45))):
    window(j*a,d*(k+.5)/max(2,int(d/3.45)),H+(2.58 if mill else .83),1.5 if barn else .839 if inferred else 1.04,1.89 if inferred else 1.54,j,choice([8,9,6,6,6,11]))
  if floor:window(0,0,H+.76,1.14,1.68,0,choice([6,8,9]))
 if not shop and not barn and not school and not custom and rise>2:window(0,0,top+.25,.82,1.04,0,choice([6,8]))
 chunk(x,y,0 if -233<y<60 and -308<x<0 else 1)
 if not barn:
  B(5,0,-.08,z,1.62,.19,2.68)
  B(12,0,-.16,z,1.24,.12,2.41)
  for j in [-1,1]:B(trim,j*.75,-.18,z,.115,.16,2.65)
  B(trim,0,-.18,z+2.59,1.76,.18,.19)
  F(9,(-.59,-.23,z+2.12),(.59,-.23,z+2.12),(.59,-.23,z+2.42),(-.59,-.23,z+2.42),uv=True)
  veranda=shop or not custom and rand.random()<.56
  V=w if veranda else 2.44;dep=1.85 if veranda else .8
  B(22,0,-dep/2,z-.23,V,dep,.23)
  for i in range(3):B(16,0,-dep-.15-.27*i,z-.36-.15*i,2.12,.31,.16)
  xx,yy,_=P(0,-dep/2,z);block(xx,yy,*((V,dep) if dx else (dep,V)))
  if veranda:
   B(15,0,-1,z+2.8,w+.25,2.31,.16)
   B(trim,0,-2.08,z+2.63,w+.25,.16,.22)
   for j in [-.475,-.16,.16,.475]:
    B(trim,j*w,-1.72,z,.118,.118,2.84)
    B(trim,j*w,-1.72,z+2.34,.22,.22,.35)
    B(16,j*w,-1.72,z-2,.2,.2,2)
   chunk(x,y,2)
   for j in [-1,1]:
    B(trim,j*w*.318,-1.73,z+.84,w*.315,.12,.095)
    if not shop:
     for k in range(9):B(trim,j*w*(.18+k*.034),-1.73,z,.04,.04,.85)
  chunk(x,y,2)
  for j in [-1,1]:
   for k in [.21,1.03]:B(13,j*.282,-.236,z+k,.43,.046,.69)
  B(14,.47,-.29,z+.91,.09,.09,.1)
 if barn:
  for j in np.arange(-a+.12,a,.38):
   if abs(j)>2.16:B(16,j,-.024,z,.06,.07,h)
  for j in np.arange(.08,d,.42):
   for s in [-1,1]:B(16,s*a,j,z,.055,.058,h)
 chunk(x,y,2)
 for k in range(1,int(h/.24)):
  if not barn:
   for j in [-1,1]:B(16,j*a,d/2,z+.24*k,.018,d,.015,13)
   B(16,0,-.015,z+.24*k,w,.024,.014,13)
# Anchored landmarks
with fittings.record("S000"):
 school=schoolhouse.build(t)
# Keep the decoration stream stable on adjoining blocks.
choice([2,4,24,1])
for _ in range(4):choice([6,8,9,10,11])
choice([6,8,9])
with fittings.record("S001"):
 church=brown_church.build(t)
# Preserve the former trim and sash draws for every subsequent lot.
choice([2,4,24,1])
for _ in range(2):choice([6,8,9,10,11])
with fittings.record("S002"):
 plymouth=plymouth_church.build(t)
choice([2,4,24,1])
for _ in range(2):choice([6,8,9,10,11])
# Point 249 is on the chimney, not a ridge endpoint.
with fittings.record("S005"):
 fifth=house5.build(t)
marion_indices={}
# Peterson panorama. Interpret the visible peak as the near end of each ridge.
# The photo constrains a point, not the hidden depth or the number of rooms.
for i,w,d,side,floors,rise in [
 (245,9.6,12,'W',2,3.24),(90,7.6,11,'W',1,2.9),
 (89,8.6,12,'S',1,4.35),(247,9.4,11,'W',2,3.63),(255,10.1,12,'W',2,3.22),
 (246,9.5,12,'W',2,3.28),(248,9,10,'W',2,3.6),(334,14,16,'W',2,5.29),
 (186,13,14,'W',2,3.56),(258,11,15,'W',2,3.32)]:
 if i==89:
  # Preserve the trim and five glass choices of the former House 5.
  rand.randrange(4)
  for _ in range(4):rand.randrange(5)
  rand.randrange(3)
 x,y,z=CP[i]
 xx=x+(d/2+.35)*(side=='W');yy=y+(d/2+.35)*(side=='S')
 if i in (90,89,247,248):
  # Preserve the seeded sampling area and decoration stream, then
  # install the surveyed lots after planting below.
  key={90:4,89:6,247:7,248:11}[i]
  marion_indices[key]=len(footprints)
  footprints.append([xx,yy,d if side=='W' else w,w if side=='W' else d,0])
  if i!=90:
   rand.randrange(4)
   for _ in range(2*floors):rand.randrange(5)
   if floors==2:rand.randrange(3)
  continue
 if i==246:
  # Keep the old exclusion rectangles during seeded planting only.
  twin_index=len(footprints)
  for offset in (0,-w):
   footprints.append([xx,yy+offset,d,w,0])
   rand.randrange(4)
   for _ in range(4):rand.randrange(5)
   rand.randrange(3)
  continue
 if i in (186,245,255,258,334):
  # Built in measured.py, or in data/houses/campus.json for 258. Keep the draws of its former trim and glass.
  rand.randrange(4)
  for _ in range(4):rand.randrange(5)
  rand.randrange(3)
  continue
 floor=land(x,y)+.32
 house(xx,yy,w,d,side,floors,'barn' if i==90 else '',color=2 if i!=90 else 18,custom=(floor,z,rise))

 # Keep a few dark sashes visible at panorama distance.
 chunk()
 if side=='W' and i!=90:
  for f in range(floors):
   for j in [-1,1]:
    box(5,x+.286,y+j*w*.31,floor+f*(z-rise-.1-floor)/floors+.8,.14,w*.13,1.67)
# Keep the trim and four pane draws of the replaced Denny building
# in sequence so the existing collection of downtown lots stays fixed.
rand.randrange(4)
for _ in range(4):rand.randrange(5)
# Fitted roof endpoints from Viewfinder. Small overhang included in length.
def roof(i,j,fit,base,n,kind='',paint=2):
 A,B=CP[i],CP[j];x,y=(A[:2]+B[:2])/2
 rotate(x,y,math.atan2(A[1]-B[1],A[0]-B[0]))
 house(x,y,fit['width'],fit['ridgeLength']-.7,'E',n,kind,color=paint,custom=(base,A[2],fit['rise']))
 rotate()
# S063. Keep both stairs and the tidal platform fixed to Front.
from seattle.builders import brotherhood
with fittings.record("S063"):
 brotherhood.build(t)
with owners.of('S063'):hall_deck=brotherhood.access(t)
# Log seawall, seen in the panorama looking east.
for y,length in [(-358.05,66.9),(-414,41)]:
 chunk(-325,y,1)
 for j in range(16):
  def course(v):return (-325.1,v,blend(-54.52,land(-325,v)-.14,j/15))
  pole(39,course(y-length/2),course(y+length/2),.204,.213)
 for j in range(0,math.ceil(length),5):
  pole(22,(-325.37,y-length/2+j,-54.8),(-325.37,y-length/2+j,land(-325,y-length/2+j)+.12),.147)
# S064. Keep the access stair independent of the adjustable warehouse.
from seattle.builders import baxter
with fittings.record("S064"):
 baxter.build(t)
with owners.of('S064'):baxter_deck=baxter.landing(t)
# Preserve trim and window draws from the former three-storey house.
rand.randrange(4)
for _ in range(3):
 rand.randrange(5);rand.randrange(5)
 if _:rand.randrange(3)

roof(120,119,survey['photos'][1]['fit'],-53.41,1)
chunk(-360,-436,1)
x,y,h=CP[118];box(17,x,y,h-1.02,.38,.46,1.02)
owners.start('wharf:yesler',loose=True)
# Low wharf at the shed, just above the water.
chunk()
box(43,-358,-436,-53.79,14.7,9.9,.38)
for i in range(6):
 for j in (-440.6,-436,-431.4):
  pole(39,(-364.9+i*2.7,j,-55),(-364.9+i*2.7,j,-53.5),.145)
owners.stop()
x,y,h=CP[114]
house(x+2.5,y,5.6,4.8,'W',1,'barn',color=18,custom=(-51.55,h,.93))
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
owners.start('wharf:yesler')
# Cross section of the exposed shore beside the shake shed
for j in range(8):
 chunk()
 pole(39,(-365+.9*j,-441,-53.43),(-365+.9*j,-449,-53.43),.19)
for y in [-441,-444,-447,-449]:
 for x in [-365,-359]:pole(22,(x,y,-55),(x,y,-53.35),.158)
for j in range(3):
 pole(16,(-365,-448+j*2.5,-53.34),(-359,-448+j*2.5,-53.34),.23)
owners.stop()
# Timber rear addition, low enough to see the shed beyond
house(-338.86,-468,4.65,8.1,'S',1,color=2,custom=(-51.71,-43.91,1.54))
chunk()
box(18,-338.86,-473.2,-49.87,4.8,2.3,2.76)
box(15,-338.86,-473.2,-47.11,5.02,2.56,.19)
for x in [-341.12,-339.36,-336.7]:
 box(16,x,-474.21,-51.78,.16,.16,4.67)
for j in range(8):box(24,-338.86,-474.39,-49.82+j*.31,4.87,.04,.24)
pole(22,(-341,-474.3,-51.6),(-336.72,-474.3,-49.84),.1)
box(17,-339.65,-469.6,-45.24,.79,.62,1.89)
# Matched west-facing gables. The house generator adds 0.38 m to each
# side of the roof and drops the roof edge 0.16 m below the wall datum.
for i,d in [(328,9),(327,13),(326,10),(325,10)]:
 x,y,z=CP[i];fit=fits[str(i)]
 if i in (325,326,328):
  marion_indices[{328:68,326:70,325:71}[i]]=len(footprints)
  footprints.append([x+.35+d/2,y,d,fit['halfWidth']*2-.76,0])
  rand.randrange(4)
  for _ in range(2):rand.randrange(5)
  continue
 # The wall stands behind a deep porch, front_street.py. S gives the floor.
 house(x+2.32+(d-2)/2,y,fit['halfWidth']*2-.76,d-2,'W',1,color=1,custom=(-47.4,z,fit['drop']-.16))
# Preserve the old trim and glass draws for all subsequent buildings.
choice([2,4,24,1])
for _ in range(2):choice([6,8,9,10,11])
from seattle.builders import denny_home
with fittings.record("S072"):
 dennyhome=denny_home.build(t)
# The house at point 242 is in measured.py. Keep its trim and glass draws.
choice([2,4,24,1])
for _ in range(2):choice([6,8,9,10,11])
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
rand.randrange(7);rand.randrange(4)
for floor in range(2):
 for n in (5,6,6,5,6,6,3)[:6+floor]:rand.randrange(n)
retired(shop,'W',-306.76,-481,17.68,-40.9,'HARDWARE')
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
# The Occidental Grocery. The camera of H falls behind it.
t.mask=64
from seattle.builders import mill_row
with owners.of('S095'):mill_row.grocery(t)
t.mask=0
t.mask=192
store_start=len(obstacles)
mill_row.tall_store(t)
t.store_obstacles=[store_start,len(obstacles)]
# Preserve trim and pane draws from the previous S098 treatment.
choice([2,4,24,1])
for _ in range(4):choice([6,8,9,10,11])
choice([6,8,9])
t.mask=0

from seattle.builders import mill
with owners.of('wharf:yesler',loose=True):waterfront=mill.build(t)
# Preserve draw positions in the old city-wide generator after separating mill details.
for _ in range(1261):rand.getrandbits(32)
from seattle.builders import wharves
with owners.of('wharf:commercial',loose=True):wharves.build(t)
# Plank walks, roadside poles, oil lamps, rails
owners.start('walk:front')
def walkstrip(x,y,X,Y,w):
 n=math.ceil(hypot(x-X,y-Y)/.285)
 a=0 if X==x else w/2;b=w/2 if X==x else 0
 for j in range(n):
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
walkstrip(-326.08,-555.98,-326.08,-450,2.65)
walkstrip(-323.62,-450,-323.62,-232,2.65)
walkstrip(-309.5,-554,-309.5,-232,2.65)
owners.stop()
street.central()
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
# Stop at the opening for the stair. The inset wall has its own rail.
owners.start('walk:front')
for v in range(-402,-321,3):
 chunk(-325,v,1);h=land(-325,v)
 box(22,-325,v,h,.14,.14,1.12)
 pole(22,(-325,v,h+1.02),(-325,v+3,land(-325,v+3)+1.02),.072,.072,4)
owners.stop()
for x,y in [tuple(CP[102][:2]),tuple(CP[101][:2])]:
 owners.start('lamp',each=True)
 h=CP[101][2] if x==CP[101][0] else CP[102][2] if x==CP[102][0] else land(x,y);chunk(x,y,1);block(x,y,.28,.28)
 # Tops picked at rows 246 and 219 in the 643 x 570 mill photograph.
 tip=h+(2.984 if x==CP[101][0] else 3.351 if x==CP[102][0] else 4.24)
 pole(5,(x,y,h),(x,y,tip-.72),.113,.047)
 pole(5,(x,y,h),(x,y,h+.5),.24,.145)
 pole(35,(x,y,tip-.76),(x,y,tip-.22),.153,.26,4)
 pole(5,(x,y,tip-.22),(x,y,tip),.31,.033,4)
 pole(5,(x,y,tip-.86),(x,y,tip-.76),.17,.21,4)
 for j in range(4):pole(5,(x+.155*cos(j*pi/2),y+.155*sin(j*pi/2),tip-.76),(x+.266*cos(j*pi/2),y+.266*sin(j*pi/2),tip-.22),.018)
 owners.stop()
# Evergreen stands, orchard trees, split-rail fences
def fir(x,y,s):
 h=land(x,y)
 # Keep the old scatter sequence outside the area planted by hand.
 garden=(-305<x< -147 and -216<y<90) or peterson.replaced(x,y) or (-308<x<-125 and -414<y<-397) or (-210<x<-130 and -467<y<-414)
 if not garden:s=trees.fit(x,y,s,s*.172,h)
 garden=garden or not s
 if not garden:
  owners.start('tree',each=True);chunk(x,y,1);pole(39,(x,y,h-.6),(x,y,h+s),s*.016,.02,5)
 for i in range(12):
  t=i/12;r=s*.172*(1-t)**.85;z=h+s*(.18+.81*t)
  for j in range(7):
   a=j*.898+i*2.3
   def p(b,k):return x+r*k*cos(a+b),y+r*k*sin(a+b),z+r*U(-.23,.12)
   args=choice([38,40,40]),(x,y,z+s*.137),p(-.3,.62),p(0,U(.87,1.3)),p(.3,.65)
   if not garden:face(*args)
 if not garden and s>5:block(x,y,.22,.22)
 if not garden:owners.stop()
# Lots as they stood when the scatter was sown. Houses that have moved since keep
# their old place here, or every later draw would change.
sown=[lot for lot in footprints if tuple(lot[:2]) not in {(-233.89223,-203.37366),(-243.14223,-202.72366)}]+[
 (-234.08223,-204.25366,16,11,0),(-249.86729,-331.10878,12,10.1,0),(-94.08766,-247.19307,16,14,0),
 (-301.42,-481,9,17.68,0),(150.7295,-245.21071,14,13,0),(-294.35122,-241.24609,12,8.1,0),
 (-281.11142,-99.23022,15,11,0)]
def outside(x,y):
 return (x< -148 or y< -114 or y>116 or x>110) and not (-311<x<-288 and -595<y<-570) and not (-191<x<-165 and -593<y<-568) and not cherry.replaced(x,y) and rd(x,y)>2.7 and not any(abs(x-a)<w/2+3 and abs(y-b)<d/2+3 for a,b,w,d,_ in sown)
for i in range(1090):
 x=U(-299,85);y=U(-570,90)
 if not (y> -15 and -284<x< -186) and outside(x,y) and (y> -65 or rand.random()<.18):fir(x,y,U(5,14))
owners.start('ground')
for i in range(10200):
 x=U(-316,-72);y=U(-510,-92)
 if rd(x,y)<.28:continue
 chunk(x,y,2);h=land(x,y)
 for j in range(3):
  u=x+U(-.26,.26);v=y+U(-.19,.19)
  tint=choice([38,39,37,22])
  top=(u+U(-.18,.18),v+.06,h+U(.11,.46))
  # No verge tufts through the Columbia planks. Preserve the seeded draws.
  if -308<u<-131 and abs(v-street.edge('Columbia',1,u,8.33)[1])<1.15:continue
  if -456<v<-345 and abs(abs(u-street.edge("Second",1,v,0)[0])-8.36)<1.21:continue
  if -252<u<-146 and abs(v-street.edge("Columbia",-1,u,8.33)[1])<1.15:continue
  face(tint,(u-.072,v-.04,h-.11),(u+.042,v+.04,h-.076),top)
owners.stop()
# Bits of street furniture and maritime freight
for x,y in [(-326,-455),(-310,-467),(-326,-497),(-306.1,-575.37),(-353,-584),(-367,-574),(-382,-564)]:
 z=land(x,y);chunk(x,y,2);block(x,y,1.45,1.07)
 for i in range(2):
  X=x-.36+i*.74;Y=y+U(-.17,.17);r=U(.25,.35);h=U(.82,1.16)
  for m,lo,hi,ra,rb in [(22,0,.46,.83,1),(23,.46,1,1,.83),(5,.08,.14,.89,.91),(5,.42,.47,1.03,1.03),(5,.86,.92,.92,.89)]:
   pole(m,(X,Y,z+lo*h),(X,Y,z+hi*h),r*ra,r*rb,12)
  for j in range(12):
   a=j*pi/6
   pole(13,(X+r*.85*cos(a),Y+r*.85*sin(a),z),(X+r*cos(a),Y+r*sin(a),z+.46*h),.007,.007,4)
   pole(13,(X+r*cos(a),Y+r*sin(a),z+.46*h),(X+r*.85*cos(a),Y+r*.85*sin(a),z+h),.007,.007,4)
for _ in range(24):rand.getrandbits(32)
for x,y in [(-325,-441),(-305.5,-573.39),(-390,-558),(-347,-584)]:
 z=land(x,y);chunk(x,y,2);block(x,y,1.6,2.45)
 for j in range(2):
  X=x+j*.64
  box(23,X,y,z,.91,1.12,1.17-j*.36)
  for i in [-1,1]:
   box(20,X,y+i*.565,z+.047,1,.07,.1)
   box(20,X,y+i*.565,z+1-j*.36,1,.07,.12)
   pole(22,(X-.47,y+i*.61,z+.07),(X+.47,y+i*.61,z+1-j*.36),.09,.09,4)
for x,y in [(-323,-426),(-311,-493),(-386,-561),(-430,-553)]:
 z=land(x,y);chunk(x,y,2);block(x,y,2.45,4.8)
 box(22,x,y,z+.62,1.86,2.95,.18)
 for a in [-1,1]:
  for i in range(4):box(23,x+.88*a,y,z+.83+i*.16,.1,2.91,.133)
  for end in [-1,1]:
   X=x+1.06*a;Y=y+end*1.12
   pole(5,(x-1.22,Y,z+.61),(x+1.22,Y,z+.61),.105)
   for j in range(18):
    def pt(i):return (X,Y+.59*cos(i*pi/9),z+.61+.59*sin(i*pi/9))
    pole(5,pt(j),pt(j+1),.053,.053,5)
    if j%2==0:pole(22,(X,Y,z+.61),pt(j),.032,.032,5)
   box(13,x+.936*a,Y,z+.8,.09,.11,.77)
  pole(22,(x+.74*a,y+1.2,z+.71),(x+.56*a,y+3.73,z+.45),.053)
# Kellog's pole stays on the outer edge of the walk. The tree beside
# the exterior stair now uses the same foliage as the rest of block 28.
chunk(-311.7,-529.6,1)
pole(22,(-311.7,-529.6,-51.73),(-311.7,-529.6,-34.9),.091,.066)
block(-311.7,-529.6,.19,.19)
# Hanging grocery board under the transom, visible looking south.
t.mask=128
box(1,-327.89,-527,-45.23,3.64,.12,.8)
t.bins[t.tile][2].append(['GROCERIES',-327.89,-526.926,-44.83,'N',3.6,.78,0])
for j in [-326.51,-329.44]:pole(5,(j,-527,-44.49),(j,-527,-43.23),.037)
pole(22,(-329.96,-527,-43.23),(-326.14,-527,-43.23),.087)
t.mask=0
t.place=place=pioneer_place.build_place(t)
methodist_walk=cherry.build(t)
denny_hill.build(t)
mill_row.build(t)
# The return lies in the hand-planted yard. Register it after fir scatter
# so adding to this house does not reseed vegetation across the town.
footprints.append(fifth.pop("wingLot"))
house5.yard(t)
with fittings.record("S441"):
 bayhouse=madison.build(t)
madison.yard(t)
# Install the Denny frontage after the seeded garden fences.
street.walk('Front',1,126,174,1.54)
with owners.of('wharf:seneca',loose=True):t.strand=union_shore.build(t)
with owners.of('beach',loose=True):foreshore.build(t)
mill_hill.build(t)
good_help.build(t,creek_indices)
gasworks.build(t)
cove.build(t)
gulch.build(t,[(i,ys.index(-870)+j) for i,j in gulch_indices])
peterson_sky=peterson.build(t)
twins=twin_gables.build(t,twin_index)
marion_walk=marion.build(t,marion_indices)
columbia_walk=columbia.build(t,marion_indices)
methodist.grounds(t,methodist_walk)
block28.build(t)
from seattle.builders import front_street
front_walk=front_street.build(t)
houses.build(t)
from seattle.builders import coal_wharf
with owners.of('wharf:pike',loose=True):coal_wharf.build(t)
from seattle.builders import bay
shipping=bay.build(t,place)
from seattle.builders import fences
fences.build(t)
from seattle.builders import yards
yards.walks(t)
with owners.of('stumps'):yards.debris(t)
from seattle.builders import foliage
plants=foliage.build(t)
plants+=yards.plants(t,plants)
print(len(plants),'plants beyond the photographs')
fittings.save()
(BUILD).mkdir(exist_ok=True)
(BUILD/'planted.json').write_text(json.dumps(trees.planted))
# Houses beyond the old edges are a mesh of their own in the first file. In the
# mesh of the town they would coarsen the steps of its coordinates.
from seattle import inventory
sites=inventory.compile_sites(footprints)
from seattle import owners as book_of_owners
if '--keep' in sys.argv:
 # Enough to work on owners.py without another bake.
 import pickle
 (BUILD/'owners.pickle').write_bytes(pickle.dumps((dict(t.bins),obstacles,owners.marks,dict(owners.lists),sites,place['millPhases']['early'])))
t.vertex_owners,t.sign_owners,ownership=book_of_owners.assign(t,sites,place['millPhases']['early'])
outside_town=t.bins.pop('outer')
for k,data in t.bins.items():t.write(k,data,*([outside_town] if k=='base' else []))
# Tiles of an earlier bake that nothing stands on now.
for old in root.glob('*_*_*.bin'):
 if old.stem not in t.bins:old.unlink()
from seattle.maps import glover
info=dict(wharfStair=wharf_stair,bay=shipping,pike=coal_wharf.walks(),pier=bay.pier(),wharves=dict(decks=wharves.DECKS,street=wharves.STREET,high=wharves.HIGH,low=wharves.LOW),campusCuts=[[x,y,trees.cuts()[key]] for x,y,*_ in trees.campus() if (key:=(round(x,1),round(y,1))) in trees.cuts()],outskirts=glover.outskirts()|yards.outlines(),lakes=grades['outskirts']['lakes']['waters'],foliage=plants,methodist=methodist_walk,columbia=columbia_walk,front=front_walk,marion=marion_walk,twins=twins,peterson=peterson_sky,strand=t.strand,arthur=t.arthur_entry,dennyhome=dennyhome,frontCut=front_wall.cut,hallDeck=hall_deck,baxterDeck=baxter_deck,madison=bayhouse,house5=fifth,stewart=t.stewart,north=t.north,slope=t.slope,school=school,church=church,plymouth=plymouth,waterfront=waterfront,boardwalk=street.route,walks=street.walks,fences=street.fences,place=place,apron=apron,flights=flights,frontGrade=frontGrade,xs=xs,ys=ys,grid=grid,obstacles=obstacles,buildings=footprints,docks=docks,roads=roads,**ownership,tiles=[k for k in t.bins if k!='base'])
inventory.export(info, root, sites)
print(len(t.bins),sum(len(v[1]) for v in t.bins.values())//3,len(t.bins['base'][1])//3)

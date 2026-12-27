"""Local replacement for the regraded west slope of Beacon Hill.
Run after farfield.py. All measurements in Pioneer Place east/north metres.
Only the camera centres and optical controls are surveyed. See docs/research/beacon-hill.md.
"""
import gzip, json
from math import sin, cos, hypot, ceil, pi
from random import Random
import numpy as np
from scipy.interpolate import RBFInterpolator, RegularGridInterpolator, LinearNDInterpolator, CubicSpline
from scipy.spatial import Delaunay
from seattle.paths import DATA, PUBLIC
from seattle.builders.pioneer_place import world, local
from seattle.grades import TIDE, grades
from seattle.trees import clear

hill=grades["beacon_hill"]

out=PUBLIC/'distance'
points=json.load(open(DATA/'source-index.json'))['points']
def cp(i):
 p=points[i]
 return np.array([(p['lng']+122.33430300313955)*75191-10.070102,
                  (p['lat']-47.60791294304874)*111182+689.192831,p['alt']-55])
data=(PUBLIC/'survey/mill-study.html').read_text().split('type="application/json">')[1].split('</script>')[0]
views={q['id']:q for q in json.loads(data) if q['id'] in (22,77,80,95)}
# The panorama CG and CH and the view BX stand where fit_beacon_panorama.py puts them.
taken={q['letter']:q['cam'] for q in json.load(open(DATA/'later/photographs.json'))['photos']}
for i,letter in {77:'CH',80:'CG',95:'BX'}.items():
 x,y,z=taken[letter]
 views[i]['origin']=[*map(float,local(x,y)),z]
eye=1.67
stations=np.unique([q['origin'] for q in views.values()],axis=0)
au=next(q for q in json.load(open(PUBLIC/'survey/controls.json'))['photos'] if q['letter']=='AU')
assert np.allclose([*world(*views[22]['origin'][:2]),views[22]['origin'][2]],au['cam'])
drops={int(i):dz for i,dz in hill["roof_heights"].items() if i!="note"}
feet={i:cp(i)-[0,0,dz] for i,dz in drops.items()}
strand=hill["shoreline"]["points"]
edge=lambda v:np.interp(v,*zip(*strand))
guides=[(u,v,z-eye) for u,v,z in stations]+list(feet.values())
guides.extend([(u,v,TIDE) for v,u in strand])
guides.extend(hill["contours"]["points"])
guides.extend((*map(float,local(x,y)),-55+feet*.3048) for x,y,feet in hill["street_grades"]["points"])
guides.extend((*map(float,local(x,y)),z) for x,y,z in hill["house_feet"]["points"])
controls=np.array(guides)
surface=RBFInterpolator(controls[:,:2],controls[:,2],kernel='thin_plate_spline')
with gzip.open(out/'shore.gz') as f:
 m=json.loads(f.readline())
 a,b=map(np.array,[m['x'],m['y']])
 h=np.frombuffer(f.read(),dtype=np.uint8).reshape(2,len(b),len(a)).transpose(1,2,0).copy().view('<i2').reshape(len(b),len(a))*m['step']
dem=RegularGridInterpolator((b,a),np.maximum(h,-8))
L,R,B,T=-640,624,-2352,-944
assert L in a and R in a and B in b and T in b
def fade(t):
 t=np.clip(t,0,1)
 return t*t*(3-2*t)
def surface_at(x,y):
 u,v=local(x.copy(),y.copy())
 old=dem(np.c_[y,x])+TIDE-(x*x+y*y)/14700000
 weight=fade(np.minimum.reduce([(x-L)/105,(R-x)/145,(y-B)/140,(T-y)/175,(v+1260)/146,(-v-182)/150,(1490-u)/205]))
 z=surface(np.c_[u,v])
 # Preserve the optical constraints through small-scale irregularities.
 residual=.39*np.sin(.098*u+.037*v)*np.sin(.063*v)+.21*np.sin(.17*u-.24*v)+.09*np.cos(.65*u+.26*v)
 dist=np.minimum.reduce([np.hypot(u-i,v-j) for i,j,k in controls])
 z+=residual*fade(dist/19)
 d=u-edge(v)+2*np.sin(v*.128)+.9*np.sin(v*.37)
 z=np.where(d<0,TIDE+np.maximum(-6,d*.095),np.maximum(TIDE+np.minimum(1.1,d*.064),z))
 z=np.where(d<10,np.minimum(z,TIDE+np.maximum(0,d*.24)),z)
 return old+(z-old)*weight
# Original edge vertices alone on the boundary so the TIN meets the coarse mesh.
nodes=[(x,y) for x in a if L<=x<=R for y in (B,T)]+[(x,y) for y in b if B<y<T for x in (L,R)]
rng=Random(187809);U=rng.uniform
for step,ext in [(9,(L,R,B,T)),(4,(-210,350,-2200,-1310)),(1.35,(46,285,-1890,-1680)),(2,(-80,83,-1590,-1430))]:
 l,r,b,t=ext
 for x in np.arange(l+step*.7,r-step*.35,step):
  for y in np.arange(b+step*.7,t-step*.35,step):
   nodes.append((x+U(-.28,.28)*step,y+U(-.28,.28)*step))
nodes.extend(world(u,v) for u,v,z in controls if L+3<world(u,v)[0]<R-3 and B+3<world(u,v)[1]<T-3)
baked=json.load(gzip.open(PUBLIC/'coast/index.gz'))
# Share the rim of the new near-field beach. A ring of two-metre
# edges keeps all the irregular relief triangles outside the walk.
from seattle.builders import gasworks as gas
def inside(x,y):
 return (x>gas.L)&(x<gas.R)&(y>gas.B)&(y<gas.T)
nodes=[(x,y) for x,y in nodes if not inside(x,y)]
nodes.extend((x,y) for x in range(gas.L,gas.R+1,2) for y in (gas.B,gas.T))
nodes.extend((x,T) for x in baked['xs'] if x>gas.R)
nodes.extend((x,y) for y in range(gas.B+2,gas.T,2) for x in (gas.L,gas.R))
nodes=np.array(list(dict.fromkeys(nodes)))
tri=Delaunay(nodes)
x,y=nodes.T
z=surface_at(x,y)
town=RegularGridInterpolator((baked['ys'],baked['xs']),baked['grid'])
yard=RegularGridInterpolator((baked['place']['gasworks']['ys'],baked['place']['gasworks']['xs']),baked['place']['gasworks']['grid'])
for i in np.flatnonzero((x>=gas.L)&(x<=gas.R)&(y>=gas.B)&(y<=gas.T)):
 z[i]=yard((y[i],x[i]))
# Ease the relief into the school hill and the cove instead of
# dropping from the new rim to the modern regraded DEM in one triangle.
gap=np.hypot(np.maximum(0,np.maximum(gas.L-x,x-gas.R)),np.maximum(0,gas.B-y))
for i in np.flatnonzero((gap>0)&(gap<92)):
 z[i]+=float(fade(1-gap[i]/92))*(gas.grade(x[i],y[i])-z[i])
# People walk south across this line from Mill and Main, so it keeps the
# height of the town and gives way to the slope within 40 metres.
EAST=155
along=(x>gas.R)&(x<EAST+5)&(y<=T)&(y>T-40)
line=np.c_[np.minimum(x[along],EAST),np.full(along.sum(),float(T))]
lift=town(line[:,::-1])-LinearNDInterpolator(tri,z)(line)
z[along]+=lift*fade(1-(T-y[along])/40)*fade(1-(x[along]-EAST)/5)
height=LinearNDInterpolator(tri,z)
def land(u,v):return float(height(*world(u,v)))
for j,q in views.items():
 u,v,H=q['origin']
 print(j,'eye above grade',round(H-land(u,v),3))
 assert abs(H-land(u,v)-eye)<.01
for i,(u,v,H) in feet.items():
 print(i,'ground delta',round(land(u,v)-H,2))
# Sight lines to the observed hillside landmarks, excluding controls
# outside each scan. Check the actual triangulated surface.
sights={22:[28,29,30,31,289,288,287,38,41,42,43,44,45],77:[32,38,41,42,44,45],
        80:[28,29,32,33,38,41,42,43,44,45,287,288],95:[32,41,42,43,44,45]}
for j,ids in sights.items():
 c=np.array(views[j]['origin'])
 for i in ids:
  ray=c+np.linspace(0,1,512)[:,None]*(cp(i)-c)
  gap=ray[:,2]-height(*world(*ray[:,:2].T))
  assert np.min(gap)>0,(j,i,np.min(gap))
print(sum(map(len,sights.values())), 'rays clear of the triangulated ground')
# Keep material and positions in one depth pass, including tree roots.
u,v=local(x.copy(),y.copy())
def opening(u,v):
 return fade(np.minimum.reduce([(-v-347+21*np.sin(u*.035))/108,(v+1230)/126,(1325-u)/150,(u-edge(v)+32)/40]))
verts=np.c_[x,z,-y,-opening(u,v)].tolist()
centres=nodes[tri.simplices].mean(axis=1)
faces=tri.simplices[(np.max(z[tri.simplices],axis=1)>=-54.66)&~inside(*centres.T)].tolist()
# Three states share the ground. 1878 has the first trestle and the standing
# forest. The line on the shore came by 1880, the logged slope of AU later.
marks=dict(ground=len(faces))
trees=[]
def fir(u,v,H):
 x,y=world(u,v)
 H=clear(x,y,H,.33*H)
 if H:trees.append([x,land(u,v)-.6,-y,H+.6])
def face(k,*ps):
 n=len(verts)
 for u,v,z in ps:
  x,y=world(u,v)
  verts.append([x,z,-y,k])
 for i in range(2,len(ps)):faces.append([n,n+i-1,n+i])
def box(k,u,v,z,w,d,h):
 a,b=u-w/2,u+w/2
 c,e=v-d/2,v+d/2
 P=[(a,c),(b,c),(b,e),(a,e)]
 for (x,y),(X,Y) in zip(P,P[1:]+P[:1]):face(k,(x,y,z),(X,Y,z),(X,Y,z+h),(x,y,z+h))
 face(k,*[(x,y,z+h) for x,y in P])
def beam(k,A,D,w,h):
 u,v,z=A;a,b,c=D
 l=hypot(a-u,b-v)
 x,y=(v-b)*w/(2*l),(a-u)*w/(2*l)
 P=[(u-x,v-y,z),(a-x,b-y,c),(a+x,b+y,c),(u+x,v+y,z)]
 face(k,*P)
 for (i,j,m),(r,s,t) in zip(P,P[1:]+P[:1]):face(k,(i,j,m),(r,s,t),(r,s,t-h),(i,j,m-h))
# Material 1 white boards, 2 weathered wood, 3 shingle, 4 trim, 5 shadow,
# 6 window, 7 warm glass, 8 brick, 9 earth, 10 lumber, 11 dark wall.
# The first trestle left the yard by its outer corner and crossed the flats
# in a long arc. W shows it standing. AU has only its piles, on the same course.
z=-51.16
first=np.array(hill["first_trestle"]["points"])
arc=np.r_[0,np.cumsum(np.linalg.norm(np.diff(first,axis=0),axis=1))]
course=CubicSpline(arc,first)
bents=round(arc[-1]/5)
for i,t in enumerate(np.linspace(0,arc[-1],bents+1)):
 u,v=course(t);du,dv=course(t,1)
 if i:
  beam(2,prev,(u,v,z),3.62,.51)
  for side in (-1,1):
   beam(5,(prev[0]-side*dv*.53,prev[1]+side*du*.53,z+.11),(u-side*dv*.53,v+side*du*.53,z+.11),.11,.16)
 for k in (-1,1):box(11,u-k*dv*1.43,v+k*du*1.43,-55.13,.37,.37,3.84)
 prev=u,v,z
marks['first']=len(faces)
buildings=[]
def steps(u,v,z,du,dv,wide=1.12):
 # From a door sill at (u,v), out along (du,dv). A landing where the drop is high.
 out=1.02 if z-land(u+.9*du,v+.9*dv)>.8 else .34
 def slab(a,b,top,foot):
  m=(a+b)/2
  box(10,u+m*du,v+m*dv,foot,abs(du)*(b-a)+abs(dv)*wide,abs(dv)*(b-a)+abs(du)*wide,top-foot)
 z-=.12
 ground=lambda t:min(land(u+t*du+s*dv*wide/2,v+t*dv+s*du*wide/2) for s in (-1,1))
 slab(.03,out,z,z-.09 if out>1 else ground(out)-.12)
 if out>1:
  for s in (-1,1):
   i,j=u+(out-.07)*du+s*dv*(wide/2-.06),v+(out-.07)*dv+s*du*(wide/2-.06)
   g=land(i,j)-.3
   box(2,i,j,g,.11,.11,z-g)
 a=out
 while z-land(u+(a+.15)*du,v+(a+.15)*dv)>.24 and a<9:
  z-=.19
  slab(a,a+.3,z,min(ground(a+.3),z)-.1)
  a+=.28
def house(label,x,y,w,d,e,r,wall=1,kind='ew',front=(),south=(),north=(),west=(),chimneys=(),ids=(),base=None,attic=(),lit=(),aisle=None,porch=None):
 # x,y = the southeast corner of the walls, e the eave and r the ridge. The
 # ridge runs east-west (ew) or north-south (ns), hip is the roof of B1, lean
 # falls to the east and leanw to the west, both with the eave on the low side.
 # Openings are w window, s small window, d door, b wide
 # barn opening, in metres from the south or west corner of a wall.
 floor=e-3.18 if base is None else base
 buildings.append(dict(name=label,points=list(ids),east=x,north=y,width=w,depth=d,sill=floor,eave=e,ridge=r))
 a=x-w;b=y+d;m=y+d/2;c=x-w/2
 spots=[land(i,j) for i in (a,c,x) for j in (y,m,b)]
 bottom=min(floor-.3,min(spots)-.35)
 # Below the floor: boards like the wall where the slope leaves a tall face,
 # else a plain skirting set back under a water table.
 deep=floor-min(spots)>1.3
 box(wall if deep else 11,c,m,bottom,w-(0 if deep else .08),d-(0 if deep else .08),floor-bottom)
 box(wall,c,m,floor,w,d,e-floor)
 box(4,c,m,floor-.14,w+.07,d+.07,.17)
 for i in (a,x):
  for j in (y,b):box(4,i,j,floor,.17,.17,e-floor-.02)
 G,O=.2,.26
 def slope(p,q,P,Q,fascia=True):
  # A roof plane from the ridge p,q down to the eave P,Q, with its thickness.
  face(3,p,q,Q,P)
  low=lambda t:(t[0],t[1],t[2]-.09)
  face(2,low(p),low(q),low(Q),low(P))
  beam(4,P,Q,.05,.17)
  for s,t in ((p,P),(q,Q)):beam(4,s,t,.05,.17)
 if kind=='hip':
  # B1 has a short N-S ridge and a broad slope above the entrance.
  A,X,Y,D=a-.18,x+.18,y-.22,b+.22
  box(4,c,m,e-.17,w+.26,d+.26,.18)
  left=(c,y+w*.36,r);right=(c,b-w*.36,r)
  for i in [A,X]:face(3,(i,Y,e),(i,D,e),right,left)
  for j,H in [(Y,left),(D,right)]:face(3,(A,j,e),(X,j,e),H)
  beam(10,left,right,.17,.09)
 elif kind=='ew':
  k=(r-e)/(d/2)
  for i in (a,x):face(wall,(i,y,e),(i,b,e),(i,m,r))
  slope((a-G,m,r),(x+G,m,r),(a-G,y-O,e-O*k),(x+G,y-O,e-O*k))
  slope((a-G,m,r),(x+G,m,r),(a-G,b+O,e-O*k),(x+G,b+O,e-O*k))
 elif kind=='ns':
  k=(r-e)/(w/2)
  for j in (y,b):face(wall,(a,j,e),(x,j,e),(c,j,r))
  slope((c,y-G,r),(c,b+G,r),(x+O,y-G,e-O*k),(x+O,b+G,e-O*k))
  slope((c,y-G,r),(c,b+G,r),(a-O,y-G,e-O*k),(a-O,b+G,e-O*k))
 else:
  # A single slope, out over both walls.
  high,low,o=(a,x,O) if kind=='lean' else (x,a,-O)
  k=(r-e)/w*O
  for j in (y,b):face(wall,(low,j,e),(high,j,e),(high,j,r))
  face(wall,(high,y,e),(high,b,e),(high,b,r),(high,y,r))
  slope((high-o,y-G,r+k),(high-o,b+G,r+k),(low+o,y-G,e-k),(low+o,b+G,e-k))
 if aisle:
  # The low part under one long roof with the house: side, its width, eave.
  side,wide,low=aisle
  k=(e-low)/wide
  if side=='n':
   corners=[(a,b),(x,b),(x,b+wide),(a,b+wide)];mid=(c,b+wide/2);size=(w-.02,wide)
   roof=[(a-G,b,e),(x+G,b,e),(a-G,b+wide+O,low-O*k),(x+G,b+wide+O,low-O*k)]
   ends=[[(i,b,low),(i,b+wide,low),(i,b,e)] for i in (a,x)]
  else:
   corners=[(a,y),(a,b),(a-wide,b),(a-wide,y)];mid=(a-wide/2,m);size=(wide,d-.02)
   roof=[(a,y-G,e),(a,b+G,e),(a-wide-O,y-G,low-O*k),(a-wide-O,b+G,low-O*k)]
   ends=[[(a,j,low),(a-wide,j,low),(a,j,e)] for j in (y,b)]
  foot=min(floor-.3,*[land(*q)-.35 for q in corners])
  box(wall,*mid,foot,*size,low-foot)
  for q in ends:face(wall,*q)
  slope(*roof)
 h=r-e
 for dx,dy in chimneys:
  i,j=a+dx,y+dy
  box(8,i,j,e,.49,.43,h+1.12)
  box(2,i,j,r+1.04,.61,.55,.17)
 # Openings. The glass lies just in front of the boards, the frame and the
 # sash bars stand out from it.
 walls=dict(e=(x,y,0,1,1,0),s=(a,y,1,0,0,-1),n=(a,b,1,0,0,1),w=(a,y,0,1,-1,0))
 def panel(side,mat,s,z,wide,high,out,thick=.03):
  i,j,p,q,du,dv=walls[side]
  box(mat,i+s*p+(out-thick/2)*du,j+s*q+(out-thick/2)*dv,z,p*wide+abs(du)*thick,q*wide+abs(dv)*thick,high)
 def opening(side,s,z,k,glow=False):
  wide,high=dict(w=(.86,1.5),s=(.72,.9),d=(.9,2.08),b=(2.5,2.15))[k]
  if k=='b':
   panel(side,5,s,z,wide,high,.02)
   for t in (-1,1):panel(side,4 if wall==1 else 2,s+t*(wide/2+.06),z,.13,high+.1,.06,.06)
   panel(side,4 if wall==1 else 2,s,z+high,wide+.25,.14,.06,.06)
   return
  for t in (-1,1):panel(side,4,s+t*(wide/2+.055),z-.02,.11,high+.04,.05,.05)
  panel(side,4,s,z+high,wide+.3,.14,.065,.065)
  if k=='d':
   panel(side,2,s,z,wide,high,.02)
   for t in (-1,1):
    for low,tall in ((.18,.68),(1.0,.9)):panel(side,11,s+t*.2,z+low,.27,tall,.03)
   panel(side,10,s,z-.05,wide+.24,.05,.1,.1)
   i,j,p,q,du,dv=walls[side]
   if not (porch and side=='e'):steps(i+s*p,j+s*q,z,du,dv)
   return
  panel(side,4,s,z-.07,wide+.3,.07,.1,.1)
  panel(side,7 if glow else 6,s,z,wide,high,.015)
  panel(side,4,s,z+high*.49,wide,.05,.04)
  panel(side,4,s,z,.03,high,.035)
  for f in (.24,.75):panel(side,4,s,z+high*f,wide,.025,.032)
 n=0
 for side,row in zip('eswn',(front,south,west,north)):
  for s,k in row:
   n+=1
   opening(side,s,floor+(.03 if k in 'db' else .84 if k=='w' else 1.25),k,n in lit)
 for side,s,z,k in attic:
  n+=1
  opening(side,s,z,k,n in lit)
 if porch:
  # A veranda along the east wall: depth, eave, number of posts.
  deep,low,count=porch
  top=floor-.1
  box(10,x+deep/2,m,top-.1,deep,d,.1)
  box(4,x+deep-.02,m,top-.24,.05,d,.18)
  for i in range(count):
   v=y+.08+(d-.16)*i/(count-1)
   g=land(x+deep-.12,v)-.3
   box(2,x+deep-.12,v,g,.14,.14,top-g-.1)
   box(4,x+deep-.12,v,top,.12,.12,low-top)
  box(4,x+deep-.12,m,low-.16,.13,d,.17)
  slope((x,y-.1,low+.55),(x,b+.1,low+.55),(x+deep+.12,y-.1,low),(x+deep+.12,b+.1,low))
  for s,k in front:
   if k=='d':steps(x+deep,y+s,top+.12,1,0,1.5)
# The eight houses of the print of 1878. AU gives the shapes: every house stands
# square to the grid, with a pale south wall and a dark east wall. See docs/research/beacon-hill.md.
house('b5',777.14,-578.05,6.08,8.22,-32.53,-30.24,1,'ns',[(1.6,'d'),(4.1,'w'),(6.5,'w')],[(1.6,'w'),(4.5,'w')],[(3,'w')],[(2.1,'w'),(5.6,'w')],[(2.8,5.2)],[44],-36.21,[('s',3.04,-32.5,'s')],{3},porch=(1.8,-33.55,4))
house('b6',778.01,-589.68,6.31,7.52,-33.19,-31.23,1,'ns',[(1.5,'w'),(3.7,'w'),(5.8,'d')],[(1.6,'w'),(4.7,'w')],[(3.1,'w')],[(2.2,'w'),(5.4,'w')],[(2.9,3)],[42],-36.75,porch=(1.8,-34.15,4))
house('b7',770.9,-600.54,4.5,6.58,-35.2,-33.17,1,'ns',[(1.2,'d'),(3.1,'w'),(5.1,'w')],[(2.2,'w')],[],[(1.8,'w'),(4.6,'w')],[(2,4.1)],[41],-38.25,lit={2},porch=(1.6,-36.1,3))
house('b4',805.27,-602.56,7.69,5.31,-32.27,-30.59,1,'ew',[(1.2,'d')],[(2.1,'w'),(5.4,'w')],[(2.1,'w'),(5.4,'w')],[(1.5,'w'),(3.8,'w')],[(3.8,2.4)],[45],-37.75,[('e',2.65,-34.4,'w'),('s',2.1,-34.65,'w'),('s',5.4,-34.65,'w'),('n',2.1,-34.65,'w'),('n',5.4,-34.65,'w')],{2,8})
house('b4 wing',807.93,-600.06,2.66,3.6,-34.2,-33.8,1,'lean',[(1.05,'w'),(2.55,'w')],base=-37.75)
house('Shore gable by the track',644.23,-599.65,8.93,5.57,-47.6,-45.48,11,'ew',[(1.2,'w'),(3.7,'b')],[(2.3,'w'),(6.4,'w')],[],[(1.6,'w'),(4,'w')],[(4.9,2.5)],base=-52.75,attic=[('e',2.78,-49.2,'s'),('s',2.3,-49.7,'s'),('s',6.4,-49.7,'s')],lit={3},aisle=('n',3.3,-50.1))
house('Shore shed at b7',722.19,-598.97,4.03,8.29,-43.72,-42.19,2,'lean',[(1.45,'b'),(4.15,'b'),(6.85,'b')],base=-46.3)
house('Lower bend, north cottage',867.55,-614.36,5,7.25,-29.6,-28.26,1,'ns',[(1.35,'w'),(3.8,'d'),(6.1,'w')],[(2.5,'w')],[(2.5,'w')],[(2,'w'),(5.5,'w')],[(1.9,2.6)],base=-33.15,attic=[('s',2.5,-34.6,'s'),('w',2,-34.6,'s')],lit={1})
house('b3',1019.12,-738.27,11.09,5.84,-11.48,-8.36,1,'ew',[(5,'d')],[(1.7,'w'),(6,'w'),(9,'w')],[(3,'w'),(8,'w')],[(1.6,'w'),(4.2,'w')],[(5.6,2.6)],[287],-14.6,[('w',2.92,-10.9,'s')],{3})
marks['early']=len(faces)
early=buildings[:]
# Corners are slightly skew to the grid. Preserve the surveyed B1 polygon
# to within 0.42 m with the near corner as the reference.
u,v,H=cp(31)
house('b1',u,v,11.62,13.58,H,H+1.9,1,'hip',[(1.3,'w'),(2.94,'s'),(4.58,'d'),(7.2,'d'),(9.7,'w')],[(2.62,'w'),(6.92,'w')],[(3,'w'),(8.5,'w')],[(2.5,'w'),(6.8,'w'),(11,'w')],[(3.8,2.52),(6.08,5.68),(6.06,10.75)],[289,30,31])
house('b0',cp(29)[0],-769.9,9.14,4.8,6.5,8.2,11,'ew',[],[(2.4,'w'),(4.7,'d'),(7,'w')],[],[(2.4,'w')],[(4,2.2)],[28,29],3.15,[('e',2.4,5.75,'s'),('w',2.4,5.75,'s')],aisle=('n',3.4,4.6))
u,v,H=cp(288)
house('b2',u,v,10.9,6.9,H,H+2.49,1,'ew',[],[(2,'w'),(6.5,'w')],[(2.4,'w'),(7.6,'d')],[(2,'w'),(4.9,'w')],[(5,3.15)],[288],H-4.1)
house('b2 wing',u+2.05,v+3.1,2.05,5.45,H-1.36,H-.4,1,'lean',[(1.1,'w'),(2.9,'d'),(4.6,'w')],base=H-4.1)
u,v,H=cp(38)
house('b8 shore',u+3,v,6,13,H-1.11,H,2,'ns',[(5.6,'b'),(10,'s')],[(3,'s')],ids=[38],base=-53.2)
# AU foreground outbuildings. Depth and obscured walls are inferred.
house('b1 east shed',1130.29,-738.05,3.6,6.5,4.8,5.9,2,'lean',[(2.1,'d')],base=2.5)
house('b0 lean-to',1120.93,-765.81,2.93,3.57,5.15,5.9,2,'lean',[(2.5,'d')],base=2.75)
# fit_beacon_panorama.py has the place of b4 and of the north cottage from CG, CH and BX.
house('Lower bend, east gable',850.84,-619.62,6.84,4.49,-32.56,-30.27,1,'ew',[],[(1.2,'w'),(3.4,'d'),(5.4,'w')],[],[],[(3.4,2)],base=-35.93)
house('Lower bend, west gable',843.95,-621.55,6.71,4.12,-32.95,-30.75,1,'ew',[],[(1.5,'w'),(3.9,'w')],[(2.2,'d'),(4.6,'w')],[(2,'w')],[(3.3,1.8)],base=-36.75)
house('Lower bend, north shed',850.6,-615.1,4.2,4.8,-33.6,-32.9,11,'lean',[(3.4,'d')],base=-35.9)
house('Board shed by the switchback',1005.6,-703.2,5.15,7.3,-13.75,-13.1,2,'leanw',[(1.8,'b'),(4.9,'b')],base=-16.7)
# The jogged path through the logged ground, boards and paling fences.
def line(path,width,mat,level=.11,depth=.12,post=False):
 for (a,b),(x,y) in zip(path,path[1:]):
  steps=ceil(hypot(x-a,y-b)/2)
  prev=None
  for j in range(steps+1):
   u,v=a+(x-a)*j/steps,b+(y-b)*j/steps
   z=land(u,v)
   if post:box(2,u,v,z-.33,.15,.15,level+.39)
   pt=(u,v,z+level)
   if prev:beam(mat,prev,pt,width,depth)
   prev=pt
line([(1151,-751),(1093,-751),(1093,-725),(1146,-725)],.13,10,1.01,1.27,True)
line([(1093,-751),(1093,-764),(1111,-764)],.14,2,.98,.18,True)
line([(1093,-751),(1093,-764),(1111,-764)],.14,2,.46,.14)
line([(1117,-736.5),(1125,-736.5),(1125,-739.5)],1.31,10,.23,.4)
line([(1050,-743),(1068,-743),(1088,-737)],1.76,10,.24,.3)
line([(1109,-715),(1082,-709),(1057,-697),(1026,-700),(1011,-694),(995,-695),(976,-682),(947,-674),(922,-662),(899,-646),(883,-625),(869,-592),(852,-559),(829,-513)],3.86,9,.29,.52)
line([(943,-673),(921,-672),(898,-671),(854,-659),(823,-645),(773,-637),(721,-634)],1.66,10,.22,.55)
line([(714,-719),(721,-654),(739,-613),(740,-547),(734,-497)],3.56,9,.16,.3)
# Trestle bends off the existing yard track. Picks on AU intersected with
# z=-51.16. The final stretch follows the visible shoreline.
# West of u=410 the run is straight, as far as the yard.
knots=np.array([(158,-375.1),(240,-375.1),(320,-375.2),(365,-376.7),(410,-382.975),(452,-397),(488,-417),(545,-449),(574,-475),(596,-511),(625,-587),(649,-633),(678,-694),(700,-744),(729,-796)])
arc=np.r_[0,np.cumsum(np.linalg.norm(np.diff(knots,axis=0),axis=1))]
track=CubicSpline(arc,knots)
shore=len(faces)
for i,t in enumerate(np.linspace(0,arc[-1],round(arc[-1]/4)+1)):
 u,v=track(t);du,dv=track(t,1)
 z=-51.16
 for f in buildings:
  assert not (f['east']-f['width']-2<u<f['east']+2 and f['north']-2<v<f['north']+f['depth']+2), f['name']
 if i:
  beam(2,prev,(u,v,z),3.62,.51)
  for side in (-1,1):
   beam(5,(prev[0]-side*dv*.53,prev[1]+side*du*.53,z+.11),(u-side*dv*.53,v+side*du*.53,z+.11),.11,.16)
 for k in (-1,1):box(11,u-k*dv*1.43,v+k*du*1.43,-55.13,.37,.37,3.84)
 prev=u,v,z
faces[marks['early']:]=faces[shore:]+faces[marks['early']:shore]
marks['shore']=marks['early']+len(faces)-shore
# The piles of the first line in AU, without a deck.
for t in np.arange(0,1,.009):
 u,v=course(t*760)
 box(2,u,v,-55,.41,.42,2.53+U(-.24,.24))
# One solved trestle tree, and small remnant groves visible in AU.
u,v,z=feet[43];fir(u,v,drops[43])
for u,v,r,s,n,H in [(947,-711,38,12,79,14),(905,-716,42,18,49,15),(756,-694,13,12,13,9),(810,-472,86,59,172,20),(966,-533,96,99,185,22)]:
 for _ in range(n):
  a=U(0,2*pi);f=U(0,1)**.5
  fir(u+r*cos(a)*f,v+s*sin(a)*f,U(.45,1.1)*H)
# Do not plant procedural firs across measured lines of sight. Preserve
# the individually placed trees above and consume the same random draws.
camera=np.array(views[22]['origin'])
targets=np.array([q['xyz'] for q in au['marks']])
targets=np.array([(*local(a,b),h) for a,b,h in targets])
rays=targets-camera
lengths=np.sum(rays[:,:2]**2,axis=1)
def obscures_mark(u,v,H):
 offset=np.array([u,v])-camera[:2]
 t=(rays[:,:2]@offset)/lengths
 gap=np.linalg.norm(rays[:,:2]*t[:,None]-offset,axis=1)
 if np.any((t>0)&(t<1)&(gap<.21*H)&(camera[2]+t*rays[:,2]<land(u,v)+H)):
  return True
 # The flanks of the church are also visible below the spire in AU.
 a,b,c=cp(306)-camera
 f=(a*offset[0]+b*offset[1])/(a*a+b*b)
 return 0<f<1 and hypot(a*f-offset[0],b*f-offset[1])<9*f+.2*H and camera[2]+f*(c-20)<land(u,v)+H
# V, W and AS agree on tree tops 40 to 45 m above the hill.
logged,trees=trees,[]
standing=[]
def rooted(u,v):
 x,y=world(u,v)
 return not inside(x,y)
def yard(u,v):
 # The ground kept open round the houses that stood in the forest of 1878.
 return any(hypot(max(0,abs(u-q['east']+q['width']/2)-q['width']/2),max(0,abs(v-q['north']-q['depth']/2)-q['depth']/2))<9 for q in early)
for i in range(2250):
 x=U(L,R);y=U(B,T)
 u,v=local(x,y)
 if U(0,1)<opening(np.array(u),np.array(v)) or land(u,v)<-51.5:continue
 H=U(11,31)
 if obscures_mark(u,v,H):continue
 if rooted(u,v):standing.append((u,v,H))
# The same hill in 1878: closed forest where AU has the cut and its houses.
# A second random stream leaves the later scene as it was.
wood=Random(1878)
for u,v,H in standing:
 if not yard(u,v):fir(u,v,min(46,H*1.5+4))
for i in range(5200):
 x=wood.uniform(L,R);y=wood.uniform(B,T)
 u,v=local(x,y);H=wood.uniform(25,46)
 if wood.random()>.25+.75*float(opening(np.array(u),np.array(v))) or land(u,v)<-51.5:continue
 # Smaller growth along the shore, where AS shows brush below the firs.
 H*=min(1,.3+max(0,u-edge(v))/190)
 if rooted(u,v) and not yard(u,v):fir(u,v,H)
forest,trees=trees,logged
for u,v,H in standing:fir(u,v,H)
# Brush clumps, windfall and snag belts along the edges of the cut.
for i in range(390):
 u,v=U(830,1140),U(-718,-577)
 if v<-670 and u>1000:continue
 if v<-655 and u<990 and v>-689:continue
 if v>-643 and u<890:continue
 fir(u,v,U(1.1,5.1))
for i in range(2250):
 u,v=U(835,1174),U(-945,-534)
 if any(abs(u-q['east']+q['width']/2)<q['width']/2+3 and abs(v-q['north']-q['depth']/2)<q['depth']/2+3 for q in buildings):continue
 if 1090<u<1140 and -769<v<-721:continue
 if 1000<u<1110 and -762<v<-735 and i%5:continue
 z=land(u,v)
 if i%3:
  H=U(.24,1.12) if i%9 or v<-683 or u>1070 else U(4,15)
  w=U(.24,.84)
  box(2,u,v,z-.38,w,w*.88,H+.38)
  if H>4:
   for _ in range(4):
    h=z+U(.35,.91)*H
    beam(2,(u,v,h),(u+U(-2,2),v+U(-1.3,1.3),h+.85),.12,.12)
 else:
  a,b=u+U(-8,8),v+U(-4,4)
  beam(rng.choice([2,10,11]),(u,v,z+.18),(a,b,land(a,b)+.18),U(.16,.47),.39)
# Small volunteer hardwoods in and around the yard.
for cx,cy,width,depth,n in [(1139,-729,11,7,85),(1122,-741,3.8,2,39),(1080,-723,13,4,39),(1099,-752,5,4,36),(1132,-764,9,6,53),(1000,-718,12,9,38)]:
 for _ in range(n):
  u,v=U(cx-width,cx+width),U(cy-depth,cy+depth)
  if 1125<u<1133 and -740<v<-731:continue
  fir(u,v,U(.48,2.05))
for i in range(225):
 u,v=U(1035,1152),U(-784,-693)
 if any(abs(u-q['east']+q['width']/2)<q['width']/2+1.2 and abs(v-q['north']-q['depth']/2)<q['depth']/2+1.2 for q in buildings):continue
 if u>1091 and -751<v<-725:continue
 a,b=u+U(-6,6),v+U(-4,4)
 beam(rng.choice([2,10,11]),(u,v,land(u,v)+.17),(a,b,land(a,b)+.17),U(.11,.28),.24)
# Quantise at two centimetres in a local frame. Split little-endian
# byte planes for gzip. Vertex data are in Three XYZ, W encodes material.
# Vertex contact falloff near the sill, applied only on ground in clearings.
V=np.asarray(verts)
east,north=local(nodes[:,0].copy(),nodes[:,1].copy())
for q in buildings:
 dx=np.maximum(0,np.abs(east-q['east']+.5*q['width'])-.5*q['width'])
 dy=np.maximum(0,np.abs(north-q['north']-.28*q['depth'])-.62*q['depth'])
 V[:len(nodes),3]-=.94*fade(1-np.hypot(dx,dy)/4.5)
I=np.asarray(faces);G=np.asarray(forest+[p for p in trees if not inside(p[0],-p[2])])
origin=[0,0,1600,0];scale=[.025,.02,.025,1/1024]
def pack(v,dtype):
 return np.ascontiguousarray(v,dtype=dtype).view('u1').reshape(len(v),-1).T.tobytes()
raw=np.rint((V-origin)/scale)
assert abs(raw).max()<32767 and I.max()<len(V) and np.isfinite(G).all()
meta=dict(bounds=[L,R,B,T],origin=origin,scale=scale,verts=len(V),faces=len(I),trees=len(G),forest=len(forest),marks=marks,buildings=buildings)
block=json.dumps(meta,separators=(',',':')).encode()+b'\n'+pack(raw,'<i2')+pack(I,'<u4')+G.astype('<f4').tobytes()
dest=out/'beacon.gz'
dest.write_bytes(gzip.compress(block,compresslevel=7,mtime=0))
print(len(V),len(I),len(G),dest.stat().st_size)

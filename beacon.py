"""Local replacement for the regraded west slope of Beacon Hill.
Run after farfield.py. All measurements in Pioneer Place east/north metres.
Only the camera centres and optical controls are surveyed. See README.
"""
from pathlib import Path
import gzip, json
from math import sin, cos, hypot, ceil, pi
from random import Random
import numpy as np
from scipy.interpolate import RBFInterpolator, RegularGridInterpolator, LinearNDInterpolator, CubicSpline
from scipy.spatial import Delaunay
from pioneer_place import world, local
from grades import TIDE, grades
from trees import clear

hill=grades["beacon_hill"]

out=Path('public/distance')
points=json.load(open('source-index.json'))['points']
def cp(i):
 p=points[i]
 return np.array([(p['lng']+122.33430300313955)*75191-10.070102,
                  (p['lat']-47.60791294304874)*111182+689.192831,p['alt']-55])
data=Path('public/survey/mill-study.html').read_text().split('type="application/json">')[1].split('</script>')[0]
views={q['id']:q for q in json.loads(data) if q['id'] in (22,77,80,95)}
eye=1.67
stations=np.array([q['origin'] for q in views.values()])
au=next(q for q in json.load(open('public/survey/controls.json'))['photos'] if q['letter']=='AU')
assert np.allclose([*world(*views[22]['origin'][:2]),views[22]['origin'][2]],au['cam'])
drops={int(i):dz for i,dz in hill["roof_heights"].items() if i!="note"}
feet={i:cp(i)-[0,0,dz] for i,dz in drops.items()}
strand=hill["shoreline"]["points"]
edge=lambda v:np.interp(v,*zip(*strand))
guides=[(u,v,z-eye) for u,v,z in stations]+list(feet.values())
guides.extend([(u,v,TIDE) for v,u in strand])
guides.extend(hill["contours"]["points"])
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
baked=json.load(gzip.open('public/coast/index.gz'))
# Share the rim of the new near-field beach. A ring of two-metre
# edges keeps all the irregular relief triangles outside the walk.
import gasworks as gas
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
def house(label,x,y,w,d,e,r,wall=1,hip=False,front='',south=(),chimneys=(),ids=(),base=None):
 # x,y = southeast eave. Gables run E-W. Windows specified in metres
 # from south corner on east wall, west corner on south wall.
 floor=e-3.18 if base is None else base
 buildings.append(dict(name=label,points=list(ids),east=x,north=y,width=w,depth=d,sill=floor,eave=e,ridge=r))
 a=x-w;b=y+d;m=y+d/2
 bottom=min(floor-1.15,*[land(i,j)-.35 for i in [a,x] for j in [y,b]])
 box(11,x-w/2,m,bottom,w-.06,d-.06,floor-bottom)
 box(wall,x-w/2,m,floor,w,d,e-floor)
 box(4,x-w/2,m,e-.17,w+.26,d+.26,.18)
 for i in [a,x]:
  for j in [y,b]:box(4,i,j,floor,.16,.16,e-floor)
 A=a-.18;X=x+.18;Y=y-.22;D=b+.22
 if hip:
  # B1 has a short N-S ridge and a broad slope above the entrance.
  left=(x-w*.5,y+w*.36,r);right=(x-w*.5,b-w*.36,r)
  for i in [A,X]:face(3,(i,Y,e),(i,D,e),right,left)
  for j,H in [(Y,left),(D,right)]:face(3,(A,j,e),(X,j,e),H)
  beam(10,left,right,.17,.09)
 else:
  for i in [a,x]:face(wall,(i,y,e),(i,b,e),(i,m,r))
  for j in [Y,D]:face(3,(A,j,e),(X,j,e),(X,m,r),(A,m,r))
  for i in [A,X]:
   for j in [Y,D]:beam(4,(i,j,e),(i,m,r),.14,.12)
 for dx,dy in chimneys:
  i,j=a+dx,y+dy
  box(8,i,j,e,.49,.43,r-e+1.12)
  box(2,i,j,r+1.04,.61,.55,.17)
 def opening(east,s,z,k,width=.89,H=1.44):
  def panel(mat,offset,t,l,W,h):
   if east:box(mat,x+offset,y+s+t,z+l,.055,W,h)
   else:box(mat,a+s+t,y-offset,z+l,W,.055,h)
  panel(4,.032,0,-.105,width+.21,H+.21)
  panel(5,.07,0,0,width,H)
  if k!='d':
   panel(7 if k=='l' else 6,.11,0,.05,width-.09,H-.1)
   panel(2,.15,0,H*.47,width,.065)
   panel(2,.15,0,.01,.04,H-.02)
  panel(4,.17,0,-.12,width+.26,.085)
 for s,k in front:opening(True,s,floor+(.02 if k=='d' else .82),k,1.05 if k=='d' else .88,2.45 if k=='d' else 1.45)
 for s in south:opening(False,s,floor+.82,'w')
 if r-e>1.85 and not hip and wall!=2:opening(True,d/2,e+.21,'w',.77,1.02)
# Corners are slightly skew to the grid. Preserve the surveyed B1 polygon
# to within 0.42 m with the near corner as the reference.
u,v,H=cp(31)
house('b1',u,v,11.62,13.58,H,H+1.9,1,True,[(1.12,'w'),(2.94,'w'),(4.58,'d'),(7.37,'d'),(9.42,'w')],[2.62,6.92],[(3.8,2.52),(6.08,5.68),(6.06,10.75)],[289,30,31])
u,v,H=cp(29)
house('b0',u,v-3.65,u-cp(28)[0],7.3,H-2.32,H,11,False,[],[3,6.2],[(3.8,3.6)],[28,29])
u,v,H=cp(288)
house('b2',u,v,10.9,6.9,H,H+2.49,1,False,[],[2,6.5],[(5,3.15)],[288],H-4.1)
house('b2 wing',u+2,v+3.1,2.8,5.45,H-1.36,H-.12,1,False,[(1.1,'w'),(3.28,'d')],base=H-4.1)
u,v,H=cp(287)
house('b3',u,v,11.2,7.45,H,H+2.7,1,False,[(5.7,'d')],[2.8,6.3],[(3.1,3.7)],[287],H-4.86)
for i,d,w,rise in [(41,7.86,11.5,2.42),(42,8.13,11,2.64),(44,8.17,12.1,2.87),(45,7.65,10.9,3.09)]:
 u,v,H=cp(i)
 house(points[i]['name'],u,v-d/2,w,d,H-rise,H,1,False,[(1.6,'w'),(4.9,'d')],[2.8,6.7],[(5,d/2)],[i],feet[i][2]+.34)
u,v,H=cp(38)
house('b8 shore',u,v-3.1,8.3,6.2,H-1.11,H,2,False,[(3.1,'d')],ids=[38],base=-53.39)
# AU foreground outbuildings. Depth and obscured walls are inferred.
house('b1 east shed',1131.1,-738.6,5.1,6.25,5.06,6.51,2,front=[(2.13,'d')],base=2.62)
house('b0 lean-to',1119.25,-764.05,6.1,4.02,4.93,5.69,2,base=2.87)
# Smaller landmarks picked at the visible bases in AU (1063 x 685).
# The pair on the bend can also be checked in the tighter fourth view.
house('Lower bend, south gable',836,-620.2,11.5,6.6,-33.71,-31.34,1,front=[(1.4,'w'),(4.6,'d')],south=[2.8,7.3],chimneys=[(3.2,3.6)],base=-37.29)
house('Lower bend, north cottage',866,-616,7.3,9.6,-31.03,-28.41,1,front=[(1.58,'d'),(4.44,'w'),(7.18,'w')],south=[3.4],chimneys=[(3.4,4.1)],base=-34.43)
house('Shore gable by the track',655,-600,9.8,7.7,-49.85,-47.76,11,front=[(2.2,'d')],base=-52.48)
house('Shore shed at b7',726,-602,8.14,6.5,-43.42,-42.1,2,front=[(3.1,'d')],base=-46.15)
house('Board shed by the switchback',1005,-703.8,5.15,7.3,-13.59,-12.87,2,base=-16.47)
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
knots=np.array([(158,-375.1),(240,-375.1),(320,-375.2),(365,-376.7),(410,-382.975),(452,-397),(488,-417),(545,-449),(574,-475),(596,-511),(633,-587),(656,-633),(680,-694),(700,-744),(729,-796)])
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
faces[marks['first']:]=faces[shore:]+faces[marks['first']:shore]
marks['shore']=marks['first']+len(faces)-shore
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
for u,v,H in standing:fir(u,v,min(46,H*1.5+4))
for i in range(5200):
 x=wood.uniform(L,R);y=wood.uniform(B,T)
 u,v=local(x,y);H=wood.uniform(25,46)
 if wood.random()>.25+.75*float(opening(np.array(u),np.array(v))) or land(u,v)<-51.5:continue
 # Smaller growth along the shore, where AS shows brush below the firs.
 H*=min(1,.3+max(0,u-edge(v))/190)
 if rooted(u,v):fir(u,v,H)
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

"""The ground of the town of 1878: its height at any place, and the grid that is walked on.

profile() puts the first estimate together from grades.json. surface() adds what
the maps and photographs give since, and is the height that the bake rounds into
the grid. land() reads that grid, as the walk does. Nothing here draws a random
number or adds to the mesh, so it can be tried alone:

    python3 -c "from seattle import ground; print(ground.surface(-200, -300))"
"""
from functools import cache
import gzip, json, math
from math import hypot, sin
import numpy as np
from scipy.interpolate import RBFInterpolator
from seattle.paths import PUBLIC
from seattle.controls import CP, streets, survey
from seattle.grades import ZERO, bench, grades, plane
from seattle.builders import (arthur, brown_church, campus, cherry, columbia, cove, denny_hill, front_wall, gasworks,
                              good_help, gulch, harness, hilltop, house5, lava, madison, marion, methodist, mill_hill,
                              occidental, peninsula, pioneer_place, plymouth_church, schoolhouse)
from seattle.builders import stewart as stewart_hill
from seattle.fits import fit_occidental
with gzip.open(PUBLIC/'grounds.bin') as f:
 meta=json.loads(f.readline())
 for part in meta['parts']:
  n=part['count'];v=np.frombuffer(f.read(10*n),'u1').reshape(10,n).astype(float)
  xyz=(v[:6:2]+v[1:6:2]*256).T*part['step']+part['origin'];f.read(4*part['indices'])
  if part['name']=='land':
   a=xyz[v[6]==25]; hill=a[np.lexsort((a[:,0],a[:,1]))].reshape(252,201,3)[:,:,2]
def blend(a,b,t):return a+(b-a)*min(1,max(t,0))
def interp(x,L):
 for (u,v),(a,b) in zip(L,L[1:]):
  if x<=a:return blend(v,b,(x-u)/(a-u))
 return L[-1][1]
frontGrade=grades["front_street"]["profile"]
# West shops stand on a raised timber apron above the working wharves.
apron=[-330.5,-556,-325,-450]
frontAxis=list(reversed(next(r["points"] for r in streets["roads"] if r["name"]=="Front")))
frontAxis=[(y,x) for x,y in frontAxis]
occidental_fit=fit_occidental.fit(survey["photos"])
horton=grades["horton_lot"]
def profile(x,y):
 hillside=grades["hillside"]
 r=interp(y,hillside["along_y"])
 h=interp(x,[(a,z+share*r) for a,z,share in hillside["stations"]])
 h+=.32*sin(y*.044+x*.021)*min(1,max(0,(x+310)/55))

 if -147<=x<=-71 and y<=-92:
  h=blend(plane(horton["south"],x,y),h,(-92-y)/28)
 if -71<=x<109 and y<=-111:
  h=blend(float(np.interp(x,np.linspace(-71,109,201),hill[0])),h,(-111-y)/34)
 if x< -115 and y>=-120:
  h=blend(h,plane(horton["west"],x,y),(y+120)/28)
 if -147<=x<=-71 and y>=58:
  h=blend(interp(x,horton["north"]),h,(y-58)/28)
 if -71<=x<109 and y>=115:
  h=blend(float(np.interp(x,np.linspace(-71,109,201),hill[-1])),h,(y-115)/30)
 # East of the campus the ground starts from the edge of the campus mesh too.
 if x>=109:
  gap=hypot((x-109)/44,(y-115)/30 if y>115 else (-111-y)/34 if y<-111 else 0)
  h=blend(float(np.interp(y,np.linspace(-111,115,252),hill[:,-1])),h,gap)
 h=denny_hill.surface(x,y,h,interp,blend)
 if x<=-275 and -613<y<-92:
  # Keep a shallow crown across Front, then meet the existing east hillside.
  # The western lip is a retaining wall, independent of the dock deck.
  center=interp(y,frontGrade)
  centerX=interp(y,frontAxis)
  level=center-.011*min(9,abs(x-centerX))+.052*max(0,x+307)
  strength=min(1,(-92-y)/29,(y+613)/16)
  level=max(level,h) if y<-540 else level
  h=blend(h,level,strength*min(1,(-275-x)/18))
 # Mill climbs east of the hotel.
 if y < -550 and x > -326:
  u,v=pioneer_place.local(x,y)
  h=bench("mill_yards",u,v,h)
 if y < -552 and x > -326:
  u,v=pioneer_place.local(x,y)
  if u>=44 and u<230 and -61<v<52:
   mill=interp(u,grades["mill_street"]["profile"])
   h=blend(h,mill+max(0,v-6)*.077,min(1,(u-44)/18,(230-u)/35,(52-v)/28,(v+61)/33))
 if -710<y<-645 and -270<x<-200:
  u,v=pioneer_place.local(x,y)
  h=bench("harness",u,v,h,harness.walk_z(u,harness.corner(CP[182])[0]))
 # Tie the cross section of the fill into Madison and ease out before the Denny frontage.
 if -281<y<-174 and x<-275:
  w=min(1,(y+281)/26,(-174-y)/45)
  target=interp(x,grades["front_street"]["fill_at_madison"]["section"])
  h=blend(h,max(h,target),w*w*(3-2*w))
 h=front_wall.grade(x,y,h,interp,blend)
 # Tie the grade under the two Cherry street views into the outer
 # blocks. Preserve Front Street and the separate slope above Mill.
 h=schoolhouse.grade(x,y,cherry.surface(x,y,h,interp,blend))
 if -175<x<38 and -510<y<-310:h=lava.grade(x,y,h)
 if y<-610 and -326<x<-257:
  u,v=pioneer_place.local(x,y)
  h=bench("south_second",u,v,h)
 h=arthur.grade(x,y,h)
 h=stewart_hill.grade(x,y,h,CP)
 h=madison.grade(x,y,h)
 h=house5.grade(x,y,h,CP[249])
 h=plymouth_church.grade(x,y,h,CP[315])
 h=mill_hill.grade(x,y,brown_church.grade(x,y,h,CP[336]))
 h=cove.adjust(x,y,good_help.grade(x,y,h))
 if -944<=y< -912 and gasworks.L<=x<=gasworks.R:
  w=mill_hill.smooth((-912-y)/32)*mill_hill.smooth((x+270)/12)
  h+=w*(gasworks.grade(x,y)-h)
 if -293<x<-235 and -642<y<-599:
  h=occidental.yard(x,y,h,CP[263],occidental_fit["axes"])
 h=bench("block28",x,y,h)
 h=bench("trinity",x,y,h)
 # The bank below Jackson, which the first estimate let fall away too soon.
 if x<-238 and y<-845:h=max(h,peninsula.bank(x,y))
 return methodist.grade(x,y,columbia.grade(x,y,marion.grade(x,y,h)))
cols=[-325,-319,-316,-307,-293,-275,-147,-71,109,155];rows=[-870,-744,-700,-111,-92,58,115,176,304,328,359,401,440,484,512,535,568,635,700,apron[1],apron[3]]+[y for y,z in frontGrade]
roads=[(a,b,r['halfWidth']) for r in streets['roads'] for a,b in zip(r['axis'],r['axis'][1:])]
# Keep existing terrain tessellation and the seeded scenery outside street work.
samples=[(a,b,r['clearance']) for r in streets['roads'] for a,b in zip(r['points'],r['points'][1:])]
for a,b,w in samples:
 if abs(a[0]-b[0])<10 and a[1]>-100:
  cols.extend([a[0]-w,a[0]+w])
 elif abs(a[1]-b[1])<10 and a[0]<-300:
  rows.extend([a[1]-w,a[1]+w])
def axis(xs,lo,hi):
 a=sorted({x for x in xs if lo<=x<=hi});return [round(x+i*(y-x)/n,3) for x,y in zip(a,a[1:]) for n in [math.ceil((y-x)/4)] for i in range(n)]+[hi]
xs=axis(cols,-325,155);ys=axis(rows,-870,700)
# East of Fifth, where no photograph shows the ground, it takes the heights
# printed at the crossings. The campus and the house S431 keep theirs.
# The change fades out toward Fourth, where the older ground is trusted, except
# from Marion to Madison. There the photographs agree with the printed heights.
def marion_to_madison(y):
 w=max(0,min(1,(y+345)/30,(-195-y)/25));return w*w*(3-2*w)
outer=grades["outskirts"]["levels"]
levels=[(x,y,feet*.3048+ZERO-profile(x,y)) for x,y,feet,_ in outer["points"]+outer["photographs"]
        if (50<x<200 or -30<x<50 and marion_to_madison(y)) and -870<y<420]
levels+=[(18,y,0) for y in range(-850,430,40) if not marion_to_madison(y)]
settle=RBFInterpolator([p[:2] for p in levels],[p[2] for p in levels],smoothing=2)
def settled(x,y):
 kept=max(hypot(max(0,-71-x,x-112),max(0,-115-y,y-118)),0),hypot(x-6,y+344)-9
 w=min([(x-18+36*marion_to_madison(y))/30,(y+868)/40,(440-y)/60]+[d/38 for d in kept])
 if w<=0:return 0
 w=min(1,w)
 return w*w*(3-2*w)*float(settle([[x,y]])[0])
# Front from Madison to Pine, by the view of 1878 and the printed heights.
front_rise=grades["front_street"]["north_of_madison"]["points"]
lift=RBFInterpolator([p[:2] for p in front_rise],[p[2] for p in front_rise],kernel='linear',smoothing=1)
def lifted(x,y):
 w=min(1,(-245-x)/14,(y+205)/20,(440-y)/30)
 return 0 if w<=0 else w*w*(3-2*w)*max(0,float(lift([[x,y]])[0]))
# The block below Union, by V, X and the heights printed at Second and Third.
hollow=grades["denny_hill"]["below_union"]["points"]
drop=RBFInterpolator([p[:2] for p in hollow],[p[2] for p in hollow],kernel='linear',smoothing=.5)
def lowered(x,y):
 w=min(1,(x+245)/14,(-86-x)/12,(y-112)/14,(292-y)/14)
 return 0 if w<=0 else w*w*(3-2*w)*min(0,float(drop([[x,y]])[0]))
# Two slopes west of Third, by the feet of the houses in F.
terraces=[(q["x"],q["y"],q["kept"],RBFInterpolator([p[:2] for p in q["points"]],[p[2] for p in q["points"]],kernel='linear',smoothing=.3))
          for q in grades["third_avenue"]["slopes"].values()]
def raised(x,y):
 rise=0
 for (a,b),(c,d),kept,fill in terraces:
  w=min(1,(x-a)/10,(b-x)/10,(y-c)/10,(d-y)/10)
  w=min([w]+[hypot(max(p-x,x-q,0),max(r-y,y-s,0))/9 for p,q,r,s in kept])
  if w>0:rise+=w*w*(3-2*w)*max(0,float(fill([[x,y]])[0]))
 return rise
# The steep blocks from James to Mill, by the printed heights and T, and Mill
# above Fifth, by the printed heights.
steep=[(q,RBFInterpolator([p[:2] for p in q["levels"]],[p[2] for p in q["levels"]],kernel='linear',smoothing=0))
       for q in (grades["jefferson"],grades["mill_at_fifth"])]
def first(x,y):return profile(x,y)+settled(x,y)+lifted(x,y)+lowered(x,y)+raised(x,y)
# Where the maps and the photographs give the height itself. Each record starts
# from the ground that the ones before it leave.
known=[]
def given(x,y):
 h=first(x,y)+float(hilltop.lift(x,y))
 for (a,b),(c,d),kept,fill in known:
  w=min([1,(x-a)/14,(b-x)/14,(y-c)/14,(d-y)/14]+[hypot(max(p-x,x-q,0),max(r-y,y-s,0))/9 for p,q,r,s in kept])
  if w>0:h+=w*w*(3-2*w)*float(fill([[x,y]])[0])
 return h
for q in [*grades["second_avenue"]["slopes"].values(),grades["third_avenue"]["Spring to Union"],grades["east_of_fourth"]["Pike valley"]]:
 known.append((q["x"],q["y"],q["kept"],RBFInterpolator([p[:2] for p in q["levels"]],[0 if z is None else z-given(x,y) for x,y,z in q["levels"]],kernel='linear',smoothing=q.get("smoothing",.5))))
yard=campus.load()
def surface(x,y):
 # The baked campus has its own ground. The slopes around it meet its edge.
 u,v=min(campus.EAST,max(campus.WEST,x)),min(campus.NORTH,max(campus.SOUTH,y))
 gap=hypot(x-u,y-v)
 if not gap:return float(yard(x,y))
 h=given(x,y)
 if gap<16:
  w=1-gap/16
  h+=w*w*(3-2*w)*(float(yard(u,v))-given(u,v))
 for q,slope in steep:
  w=min([1]+[side for at,lohi,ease in ((x,q["x"],q["ease_x"]),(y,q["y"],q["ease_y"]))
             for side in ((at-lohi[0])/ease[0],(lohi[1]-at)/ease[1])])
  # Mill below Fifth and the creek beyond it keep the levels of good_help.py.
  if q is steep[0][0]:w=min(w,(pioneer_place.local(x,y)[1]-1)/14)
  if w>0:h+=w*w*(3-2*w)*(float(slope([[x,y]])[0])-h)
 h=cross_street(x,y,level_road(x,y,h))
 return float(gulch.grade(x,y,h)) if x>-40 and -740<y<-480 else h
# Streets that would lie in a trough or on a side slope that no source has.
# axis is one x, or [[x, y], ...] from south to north for a street that bends.
# sides, [y, road's edge and foot of the bank west, the same east] in metres from
# the axis, stands for half and ease where the banks change along the street.
def level_road(x,y,h):
 for q in grades["street_ends"]["roads"].values():
  ys,zs,cross=zip(*q["profile"])
  if not ys[0]<y<ys[-1]:continue
  axis=q["axis"]
  if isinstance(axis,list):axis=float(np.interp(y,*zip(*((b,a) for a,b in axis))))
  d=x-axis
  if "sides" in q:
   at,*sides=zip(*q["sides"])
   edge,foot=(float(np.interp(y,at,v)) for v in sides[2*int(d>0):][:2]);ease=foot-edge
  else:edge,ease=q["half"],q["ease"][int(d>0)]
  w=min(1,(edge+ease-abs(d))/ease,(y-ys[0])/q["ends"],(ys[-1]-y)/q["ends"])
  if w>0:h+=w*w*(3-2*w)*(float(np.interp(y,ys,zs))+d*float(np.interp(y,ys,cross))-h)
 return h
# Columbia and Cherry, graded evenly from the bay to Fifth.
graded=[(q,*np.array(q.get("axis") or next(r["points"] for r in streets["roads"] if r["name"]==name)).T,*np.array(q["profile"]).T)
        for name,q in grades["cross_streets"]["roads"].items()]
def cross_street(x,y,h):
 for q,east,north,at,zs,cross in graded:
  if not (at[0]<x<at[-1] and min(north)-20<y<max(north)+20):continue
  d=y-np.interp(x,east,north);ease=q["ease"][int(d>0)]
  w=min(1,(q["half"]+ease-abs(d))/ease,(x-at[0])/q["ends"],(at[-1]-x)/q["ends"])
  if w>0:h+=w*w*(3-2*w)*(float(np.interp(x,at,zs))+d*float(np.interp(x,at,cross))-h)
 return h
# Working out the grid takes most of the time, so it waits until it is asked for.
# mill_hill.py puts more rows into ys and this list when it extends the town south.
@cache
def heights():
 return [[round(surface(x,y),3) for x in xs] for y in ys]
def land(x,y):
 grid=heights()
 if x< -325:
  if not (apron[0]<=x and apron[1]<=y<=apron[3]):return -51.65
  x=-325
 i=max(0,min(len(xs)-2,np.searchsorted(xs,x)-1));j=max(0,min(len(ys)-2,np.searchsorted(ys,y)-1))
 a=(x-xs[i])/(xs[i+1]-xs[i]);b=(y-ys[j])/(ys[j+1]-ys[j])
 return grid[j][i]*(1-max(a,b))+grid[j+1][i+1]*min(a,b)+grid[j][i+1]*max(0,a-b)+grid[j+1][i]*max(0,b-a)
# How far a place lies outside the land reserved for the streets.
def rd(x,y):
 d=99
 for (a,b),(u,v),w in samples:
  if min(a,u)-w<=x<=max(a,u)+w and min(b,v)-w<=y<=max(b,v)+w:
   t=max(0,min(1,((x-a)*(u-a)+(y-b)*(v-b))/((u-a)**2+(v-b)**2)))
   d=min(d,hypot(x-a-t*(u-a),y-b-t*(v-b))-w)
 return d

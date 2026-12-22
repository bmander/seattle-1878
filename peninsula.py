"""South Seattle in the late 1870s. Coordinates follow the Commercial / Mill frame.
The register and visual geometry share one schedule. All ground levels are
hypotheses for this edition, independently of the optical roof controls.
"""
from math import sin,cos,pi,atan2,hypot,ceil
from random import Random
from bisect import bisect_right
from commercial import cols,sections
from grades import FLAT, grades
from pathlib import Path
import json

# Openings read in a photograph, by gable (1, -1) or side (2, -2): distance
# along the wall, sill above the floor, width, height, door.
OPENINGS={
 407:[(1,0,3.55,.63,.97),(2,-3.7,.85,.88,1.6),(2,-.2,.05,1.05,2.2,True),(2,3.4,.85,.88,1.6),
      (-2,-3.4,.85,.88,1.6),(-2,0,.85,.88,1.6),(-2,3.4,.85,.88,1.6),(1,-1.6,.85,.88,1.6),(1,1.6,.85,.88,1.6)],
 408:[(1,0,.02,.95,1.4,True)],
 409:[(-1,0,1.35,.62,.5),(-2,-.6,.02,.95,1.9,True),(1,0,.02,1.5,2.0,True)],
 410:[(-1,0,.02,1.0,2.1,True),(-1,-2.9,1.2,.95,1.75),(-1,2.9,1.2,.95,1.75),(1,-2.4,.02,2.4,2.8,True),(1,2.4,.02,2.4,2.8,True),
      (2,-3.6,1.2,.95,1.7),(2,3.6,1.2,.95,1.7),(-2,-3.6,1.2,.95,1.7),(-2,3.6,1.2,.95,1.7)],
 413:[(-1,-1.9,.02,2.0,2.2,True),(2,-2.3,.55,.9,1.95),(2,.95,.55,.9,1.95)],
 414:[(-1,0,.02,1.2,1.75,True)],
 418:[(-1,-1.55,4.4,.9,1.7),(-1,1.35,4.4,.9,1.7),(-1,-2.2,.8,.9,1.75),(-1,0,.05,1.1,2.4,True),(-1,2.2,.8,.9,1.75),
      *[(k,j,z,.85,1.6) for k in (-2,2) for z in (.85,3.9) for j in (-5.6,-1.9,1.9,5.6)],(1,-1.6,4.2,.85,1.6),(1,1.6,4.2,.85,1.6),(1,0,.05,1,2.3,True)],
}
OPENINGS[420]=[(k,-16.5+q,.9,.75,1.3) for k in (2,-2) for q in (8,11.5,13.2,15,16.7,18.5,20.1,21.9,23.6,27.1,28.9,30.5,32)]
OPENINGS[420]+=[(-1,j,.02,3.2,3.2,True) for j in (-3.1,3.1)]
for one,door in ((415,-2.3),(416,-2.5)):
 OPENINGS[one]=[(-1,0,4.35,.5,1.2),(1,0,4.35,.6,1.1),(-1,door,.05,1.0,2.3,True),(-1,0,.8,.9,1.75),(-1,2.4,.8,.9,1.75),
  *[(k,j,.8,.85,1.6) for k in (-2,2) for j in (-3.3,1.5,3.9)],(1,-2,.8,.9,1.7),(1,2,.8,.9,1.7)]

levels=grades["south_end"]
fences=json.loads((Path(__file__).resolve().parent/'fences_south.json').read_text())
# Rows of the schedule changed after a photograph, and the draws of the
# random stream their windows used before. The rest of the town keeps its own.
REDRAWN={407:26,408:0,409:16,410:0,413:64,415:30,416:30,418:74}

def interp(x,p):
 i=min(len(p)-2,max(0,bisect_right([q[0] for q in p],x)-1))
 (a,b),(c,d)=p[i:i+2]
 return b+(d-b)*max(0,min(1,(x-a)/(c-a)))

# Plan traces in metres south of Mill. Change of slope visible at the top
# of the beach in SPL 5110 / 5200. Edges between exposures are interpolated.
def shore(x,y):
 # Metres inside the bank between Commercial and Third, negative on the flats.
 line=levels["jackson_bank"]["line"];inside=False;near=1e9
 for (a,b),(c,d) in zip(line,line[1:]+line[:1]):
  t=max(0,min(1,((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2)))
  near=min(near,hypot(x-a-t*(c-a),y-b-t*(d-b)))
  if (b>y)!=(d>y) and x<(c-a)*(y-b)/(d-b)+a:inside=not inside
 return near if inside else -near

def bank(x,y):
 return interp(shore(x,y),levels["jackson_bank"]["profile"])

def terrain(u,v):
 h=spit(u,v)
 if u<56 or v>-184:return h
 from pioneer_place import world
 x,y=world(u,v)
 # East of -325 the regional ground takes over, with the same bank.
 return max(h,bank(x,y)-.3*max(0,x+325))

def spit(u,v):
 s=-v
 if s<=242 and -41<=u<=40:return interp(u,list(zip(cols,sections[0])))
 west=interp(s,[(184,-41),(193,-66),(219,-61),(241,-54),(268,-52),(278,-54),(290,-56),(304,-56),(312,-56.5),(322,-56.5),(331,-56),(340,-54),(347,-40),(354,-12),(361,0)])
 east=interp(s,[(205,139),(235,145),(269,143),(277,136),(288,106),(301,91),(320,75),(337,56),(346,31),(356,15),(361,2)])
 lateral=min(u-west,east-u)
 wiggle=.65*sin(u*.54+v*.43)+.39*sin(v*1.2-u*.37)+.31*sin(v*.92+u*1.67)
 dist=min(lateral,359-s)
 d=dist+wiggle*max(0,min(1,(6-dist)/5))
 # Approach Jackson gradually, crest just west of the carriageway.
 center=interp(s,levels["crest"])
 shoulder=interp(s,levels["west_shoulder"]["profile"])
 land=center+shoulder*max(0,min(1,(-u-5)/22))
 land-=max(0,min(1,(u-10)/47))*max(0,min(1,(s-242)/35))*.77
 land-=max(0,min(1,(-u-50)/7))*.36
 land+=min(1,abs(s-242)/12,max(0,(abs(u)-9)/10))*wiggle*.09
 # AL and AQ show the foot of the lean-to and the low shed behind the Felker
 # House about a metre below the street side of the yard.
 land-=max(0,min(1,(-u-42)/5,(s-313)/6))*(1-.3*max(0,min(1,(s-322)/16)))
 # The mapped Jackson lot and its shed occupy the east lip of the spit.
 # Taper the level yard back into the beach beyond the south fence.
 q=max(0,min(1,(u-97)/9,(v+276)/6,(-v-230)/11,(142-u)/4))
 land=land*(1-q)+levels["jackson_yard"]*q
 if d<0:
  foot=levels["beach_foot"]+.15*wiggle
  slope=max(0,min(1,-d/(5.6+sin(v*.56))))
  land=land*(1-slope)+foot*slope-max(0,-d-6)*.067
 if u>40 and s<=242:land=min(land,FLAT)
 if u<-41 and s<=242:land=min(land,levels["west_flat_limit"])
 return max(levels["sea_floor"],land)

def landform(t,frame):
 x,y=frame(0,0)
 def grid(us,vs,extension=False):
  heights=[[round(terrain(u,v),4) for u in us] for v in vs]
  def pt(i,j):return (x+us[i],y+vs[j],heights[j][i])
  for i,u in enumerate(us[:-1]):
   for j,v in enumerate(vs[:-1]):
    if extension and (-41<=u<40 or (u>=40 and v>=-205)):continue
    corners=pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1)
    if max(q[2] for q in corners)<-54.8:continue
    road=(-9.03<=u<10 or (-288<=v<-270 and -55<=u<186) or (88<=u<108 and v>=-300))
    t.face(62 if min(q[2] for q in corners)<-52.12 else 46 if road else 49,*corners)
  return dict(us=us,vs=vs,grid=heights)
 us=sorted(set(cols+list(range(-90,-40))+list(range(-40,41,2))+list(range(40,144,2))+list(range(146,234,3))+[-61.3,-60.69,139]))
 vs=sorted(set(list(range(-383,-241,2))+list(range(-379,-240,2))+[-316.42,-242]))
 g=grid(us,vs)
 g['north']=grid(us,[-242,-239,-235,-231,-227,-223,-219,-215,-211,-208,-205,-201,-197,-193,-190,-187,-184],True)
 return g

# (id, description, center, dimensions, orientation of gable face, floor,
# peak, eave, cladding, facade pattern, sources and uncertainty)
def schedule(cp):
 m,n,z=cp(35)
 i,j,k=cp(56);r,s,q=cp(55)
 return [
 (407,'Commercial · house with a gallery',-19.3,-326.1,6.24,11.46,-pi/2,-50.3,-43.79,-46.26,1,'cottage','AL AQ',[],'AL and AQ agree on the west gable to about 5 pixels. A clapboard addition stands against it, and a gallery runs along the south side. The depth toward the street is estimated from the 1888 dwelling. Its presence in 1878 is uncertain.'),
 (408,'Felker yard · low board shed',-46.15,-334.8,5.1,7.7,0,-51.6,-48.55,-50.05,22,'lean','AL AQ',[],'Low gabled board shed at the foot of AL. Both side eaves are visible there, and the west side in AQ. Floor estimated.'),
 (409,'King approach · gabled board shed',-30.5,-325.4,5.2,4.9,-pi/2,-50.45,-46.72,-47.86,23,'lean','AQ AL',[],'Small gabled shed west of the white house in AL, with a lower annex on its west end. The gable also shows in AQ.'),
 (410,'South end · shore store',-18,-350.1,9.35,14,-pi/2,-51.4,-44.6,-47.8,22,'stores','AQ',[],'Dark board building with its west gable toward the wharf in AQ. A small door and two windows are visible. AL does not reach it. The length toward Commercial Street is estimated. Glover draws two long stores here; AQ shows one.'),
 (413,'East bank · board barn by the pier',17.7,-354,7.3,9.3,-pi/2,-51.16,-46.06,-48.4,22,'barn','AS',[],'Dark gabled board barn at the left of AS, with a flue in the south slope. Glover draws a wide door toward Commercial. The stored camera of AS does not fit the near ground, so the place is good to about 5 metres.'),
 (414,'East bank · board shed',25.4,-354.2,3.2,4.5,0,-51.16,-48.0,-49.1,22,'lean','AS',[],'Small shed with a south gable behind the barn in AS. Place approximate, like the barn.'),
 (415,'Commercial · north twin gable',21.95,-244.42,7.75,10.3,-pi/2,-50.3,-42.31,-45.9,2,'cottage','AL',[],'North one of two white gables right of the Arlington in AL. An arched porch faces Commercial Street. The front stands at the street line of the 1884 sheet, and the picture then gives its width and heights.'),
 (416,'Commercial · south twin gable',21.95,-253.98,8,10.3,-pi/2,-50.3,-42.26,-45.92,2,'cottage','AL',[],'South one of the two white gables in AL, with the same arched porch. Occupant and construction date unresolved.'),
 (417,'North of Jackson · yard building',-25.6,-260.76,6.3,8.7,0,-50.73,-46.48,-47.9,22,'work','AL',[],'Low dark south face across Jackson in AL. Position estimated to the west of the Peiser sightline.'),
 (418,'Commercial · boarding house with a veranda',21.05,-316.7,7,15,-pi/2,-50.47,-41.6,-44.6,2,'boarding','AQ',[],'White west gable with two upper windows over a veranda, in AQ. The picture gives the width and height at the street line of the 1884 sheet, where a boarding house stands. The length follows that sheet.'),
 (419,'King Street · freight depot',(i+r)/2,(j+s)/2,8.9,hypot(r-i,s-j),atan2(s-j,r-i)-pi/2,-51.16,(k+q)/2,-43.98,2,'depot','AS AQ AU',[55,56],'Both ends of the long ridge are measured. West end follows the two upper windows and entrance visible in AS. Borrowed from the 1880 print.'),
 (420,'Railway · engine house',142,-397.5,12.4,33,pi,-51.16,-45.8,-47.6,22,'engine','AQ AT AU',[54],'Long board shed with a row of windows. AQ gives both ends of its ridge and AT its south end, and they agree. Point 54, the north ridge tip, was measured in AS and AU at a weak angle and falls 6 metres too far south. AQ and AT also show a second, higher shed at the south end. It is left out, because no view before 1880 has it.'),
 (421,'King Street · trackside cabin',68,-389.2,5.32,9.8,pi/2,-51.16,-46.95,-48.16,23,'work','AS',[],'Small dark gable right of the tracks in AS. Position along the track is provisional.'),
 (422,'Railway · white office',78.4,-390.15,5.4,7,pi/2,-51.16,-46.77,-48.19,1,'cottage','AS',[],'Second small gable next to the trackside cabin in AS. Use inferred.'),
 (423,'Sash and door works',m+9,n+15.7,18,31.4,0,-51.16,-42.42,z,22,'factory','AT AQ AU',[35,39,40,52],'Sign ends, eave and smokestack are anchored. Earlier works interpreted from the 1880 print. The later outer sawmill and tower are omitted.'),
 ]

def build(t,frame,register,barrier,cp,g):
 rng=Random(1879)
 F,B,L=t.face,t.box,t.pole
 x,y=frame(0,0)
 def p(u,v,z):return x+u,y+v,z
 def box(m,u,v,z,w,d,h):B(m,*p(u,v,z),w,d,h)
 def pole(m,a,b,r,r2=None,n=6):L(m,p(*a),p(*b),r,r2,n)
 def lod(u=0,v=0,n=0):t.chunk(x+u,y+v,n)
 def stop(u,v,w,d):barrier(x+u,y+v,w,d)
 # Each strip is also a navigation surface including sloped and skew decks.
 paths=g['paths']=[]
 def deck(u,v,a,b,w,z,h=None,piers=False,rail=False):
  if h==None:h=z
  span=hypot(a-u,b-v); dx=(a-u)/span;dy=(b-v)/span
  paths.append([u,v,dx,dy,span,w/2,z,(h-z)/span])
  def at(s,l=0,d=0):return (u+dx*s-dy*l,v+dy*s+dx*l,z+(h-z)*s/span+d)
  def V(s,l,d=0):return p(*at(s,l,d))
  lod()
  r=w/2
  bearing=round((atan2(dy,dx)%pi)*255/pi)
  F(63,(*V(0,-r),0,0,bearing),(*V(span,-r),255,0,bearing),(*V(span,r),255,255,bearing),(*V(0,r),0,255,bearing))
  for l in [-r,r]:F(22,V(0,l),V(span,l),V(span,l,-.21),V(0,l,-.21))
  for j in [0,span]:F(22,V(j,-r),V(j,r),V(j,r,-.21),V(j,-r,-.21))
  for side in [-1,1]:
   pole(22,at(0,side*(r-.16),-.24),at(span,side*(r-.16),-.24),.115,None,4)
   if rail:
    for dh in [.51,.97]:pole(23,at(0,side*(r-.08),dh),at(span,side*(r-.08),dh),.063,None,4)
  count=ceil(span/(4.1 if piers else 3.4))
  for k in range(count+1):
   s=span*k/count;U,V0,_=at(s)
   lod(U,V0,1)
   for l in [-r+.18,r-.18]:
    A,D,H=at(s,l)
    low=-55.4 if piers else min(H-.32,terrain(A,D)-.24)
    pole(39,(A,D,low),(A,D,H-.09),.169 if piers else .083,None,6)
    if rail:box(22,A,D,H,.119,.119,1.03)
    if piers and k<count and k%2==0:
     pole(16,at(s,l,-.29),at(s+span/count,l,-2.36),.086,None,4)
   if piers:
    pole(22,at(s,-r,-.34),at(s,r,-.34),.194,None,4)
    for j in range(1,ceil(w/4)):
     A,D,H=at(s,-r+w*j/ceil(w/4));pole(39,(A,D,-55.4),(A,D,H-.19),.155)
  lod()
 # Raised walks on the approaches, stopping at 66 ft crossings.
 for u in (-8.81,8.68):
  for a,b in [(243,258),(258,268.5),(289,306),(306,320),(320,337),(337,342.2)]:
   deck(u,-a,u,-b,1.86,terrain(u,-a)+.17,terrain(u,-b)+.17)
 deck(-12,-287,-30,-287,1.81,-50.13,-49.81)
 deck(-30,-287,-42.4,-287,1.81,-49.81,-49.81)
 deck(-51.3,-297,-51.3,-311.3,1.48,-49.47,-50.1)
 # AL looks along this plank walk from the railway. A low timber edges it.
 for a,b in ((319.5,326),(326,333),(333,340.4)):
  deck(-51.15,-a,-51.15,-b,2.55,terrain(-51,-a)+.27,terrain(-51,-b)+.27)
  pole(22,(-52.55,-a,terrain(-52.5,-a)+.3),(-52.55,-b,terrain(-52.5,-b)+.3),.15,None,4)
 deck(-52.2,-341.2,-34,-347.6,1.5,terrain(-51,-340.4)+.27,-51.2,True)
 deck(-34,-347.6,-25,-347.6,1.5,-51.2,None,True)
 # One modest pile landing aligned with Jackson, as seen from the south.
 deck(-47,-278.35,-69,-278.35,4.6,-50.01,-51.4,True)
 deck(-69,-278.35,-119,-278.35,4.6,-51.4,None,True)
 # Narrow approach walks. Two gates at the Plummer home.
 deck(34,-269.99,86,-269.99,1.66,terrain(34,-269.99)+.14,terrain(86,-269.99)+.14)
 deck(106.68,-267.97,106.68,-224,1.68,-51.22,-51.46)
 deck(106.68,-224,106.68,-205,1.68,-51.46,-51.34)
 deck(108.4,-270.11,136.5,-270.11,1.6,-51.225,-51.23)
 deck(87.68,-244.8,87.68,-223.4,1.47,-51.29,-51.36)
 # King Street pile work and its eastward continuation across the flats.
 z=-51.16
 deck(0,-347.5,0,-364,12,-50.96,z,True)
 deck(-32,-360.55,7,-360.55,19.5,z,None,True)
 deck(7,-365.8,45,-365.8,9,z,None,True)
 deck(45,-365.2,129,-365.2,10.25,z,None,True)
 # The open bays visible left of the depot in AS have no walking surface.
 for i in range(11):
  U=7.2+3.68*i
  if 12<U<28:continue  # under the barn and its shed
  for V in [-352,-356.2,-360.3]:
   pole(39,(U,V,-55.45),(U,V,z-.19),.146)
  box(22,U,-356.72,z-.38,.26,9.53,.265)
 for j in range(5):box(23,36.5,-352-j*1.89,z-.145,17,.145,.132)
 for j in range(6):box(16,20+j*.37,-357,z-.021,.33,8.4,.086)
 deck(-33,-376,161,-376,12.4,z,None,True)
 deck(61,-389,161,-389,14,z,None,True)
 deck(123,-407,161,-407,23,z,None,True)
 deck(-43,-403,3,-403,42,z,None,True)
 deck(-40,-376,3,-376,15,z,None,True)
 deck(-1,-403,27,-403,9.5,z,None,True)
 # Low outer landing with rough-sawn boards and a line of mooring posts.
 deck(-36,-416,-80,-416,9.3,z,None,True)
 # Coal trestle. Two straight landward sections, a curve and a higher
 # seaward section. Only the bottom of the ramp has a measured height.
 a,b,h=cp(37)
 way=[(158,-375.1,z),(37,-375.1,z),(a,b,h),(-65,-370.1,-47.08),(-102,-365,-45.65),(-128,-355,-45.52),(-160,-337,-45.52),(-188,-325.1,-45.52),(-213,-319.8,-45.52),(-239,-313.9,-45.52),(-271,-305,-45.52)]
 # Smooth the tangent at successive bends, retaining the surveyed knots.
 knots=way
 way=[]
 for i,(a0,b0) in enumerate(zip(knots,knots[1:])):
  l=knots[max(0,i-1)];r=knots[min(i+2,len(knots)-1)]
  steps=1 if i==0 else max(2,round(hypot(a0[0]-b0[0],a0[1]-b0[1])/6.4))
  for j in range(steps):
   f=j/steps
   way.append(tuple(a+(b-a)*f+.5*f*(1-f)*((1-f)*(a*2-left-b)+f*(2*b-a-right)) for left,a,b,right in zip(l,a0,b0,r)))
 way.append(knots[-1])
 g['rail']=way
 for i,((u,v,H),(A,D,K)) in enumerate(zip(way,way[1:])):
  length=hypot(A-u,D-v);dx=(A-u)/length;dy=(D-v)/length
  def track(s,l,d):return u+dx*s-dy*l,v+dy*s+dx*l,H+(K-H)*s/length+d
  if u<=-16:
   deck(*track(-.16,0,0)[:2],*track(length+.16,0,0)[:2],7.65,H,K,True)
   # Timber bents carry the ramp above the lower wharf deck.
   for l in [-3.52,3.52]:
    pole(22,track(0,l,-.56),track(length,l,-4.57),.115,None,4)
    pole(22,track(0,l,-4.57),track(length,l,-.56),.115,None,4)
    pole(23,track(0,l,.089),track(length,l,.089),.116,None,4)
  for l in [-2.52,-1.6,.83,1.75]:
   pole(5,track(-.12,l,.152),track(length+.12,l,.152),.067,None,4)
   pole(14,track(-.12,l,.216),track(length+.12,l,.216),.037,None,4)
  for j in range(ceil(length/.68)):
   s=(j+.5)*length/ceil(length/.68);U,V,H0=track(s,0,0);lod(U,V,1)
   for off in [-2.06,1.29]:pole(16,track(s,off-1.02,.053),track(s,off+1.02,.053),.092,None,4)
  lod()
 # Pedestrian link alongside the ramp with a low edge timber. No new lamps.
 deck(-14,-364,-66,-365.2,2.23,z,-47.08,True,True)
 deck(-65.8,-365.2,-65.8,-369,2.26,-47.08,None,True)
 deck(-271,-305,-284,-299,12,-45.52,None,True)
 deck(-65,-370,-65,-381,5.1,-47.08,None,True)
 # A deck at the foot of the shore store and piled service yards.
 deck(-28,-350,-10,-350,10.4,-51.14,None,True)
 deck(9.8,-347.95,41,-347.95,7.65,z,None,True)
 # The railway leaves the yard over the flats, beyond the walk, in beacon.py.
 # The covered car is visible in Peiser. Place it on the north track.
 # Body details borrow common narrow-gauge joinery.
 X,Y=18,-373.04
 box(16,X,Y,z+.92,8.98,2.24,.28)
 box(23,X,Y,z+1.19,8.17,2.19,2.34)
 stop(X,Y,9.13,2.34)
 for k in (-1,1):
  F(15,p(X-4.33,Y,z+3.85),p(X+4.33,Y,z+3.85),p(X+4.33,Y+k*1.24,z+3.52),p(X-4.33,Y+k*1.24,z+3.52))
  F(23,p(X+4.09*k,Y,z+3.84),p(X+4.09*k,Y-1.1,z+3.51),p(X+4.09*k,Y+1.1,z+3.51))
  box(5,X+4.65*k,Y,z+.98,.46,.29,.155)
  box(22,X,Y+k*1.147,z+1.23,2.27,.073,2.21)
  for j in [-1,1]:
   box(5,X,Y+k*1.201,z+2.33+1.039*j,3.4,.037,.067)
   pole(16,(X-1.07*j,Y+k*1.21,z+1.33),(X+1.07*j,Y+k*1.21,z+3.31),.051,None,4)
  for j in range(-4,5):box(16,X+j,Y+k*1.122,z+1.19,.058,.061,2.32)
  for a in [-3.37,-2.24,2.24,3.37]:
   u=X+a;v=Y+k*.46
   pole(5,(u,v-.082,z+.594),(u,v+.082,z+.594),.37,None,14)
   pole(16,(u,v-.147,z+.594),(u,v+.147,z+.594),.123,None,8)
   box(5,u,Y+k*.69,z+.546,.22,.15,.41)
  box(16,X+2.8*k,Y,z+.84,2.35,1.54,.18)
 # Evidence-specific elevations, measured roofs and different openings
 # for the houses, sheds and industrial structures.
 for sid,title,U,V,w,d,spin,fl,ridge,eave,wall,kind,frames,controls,note in schedule(cp):
  x,y=frame(U,V,spin)
  draw=rng
  if sid in REDRAWN:
   for j in range(REDRAWN[sid]):rng.choice([6]*6)
   draw=Random(sid)
  register(x,y,w,d,title)
  r=w/2;s=d/2
  trim=4 if wall in [1,2,24] else 2 if wall==20 else 23
  box(wall,0,0,fl,w,d,eave-fl)
  box(22,0,0,fl-.28,w+.065,d+.07,.28)
  for side in [-1,1]:
   for j in range(ceil(d/2.9)+1):
    box(39,side*(r-.19),-s+j*d/ceil(d/2.9),fl-5.27,.22,.22,5.03)
   F(wall,p(-r,s*side,eave),p(0,s*side,ridge),p(r,s*side,eave))
   for q in [-1,1]:
    box(trim,side*(r-.03),q*(s-.03),fl,.144,.147,eave-fl)
    pole(trim,(0,q*(s+.19),ridge),(side*(r+.26),q*(s+.19),eave-.12),.09,None,4)
   a=side*(r+.28)
   F(15,p(0,-s-.21,ridge),p(a,-s-.21,eave-.12),p(a,s+.21,eave-.12),p(0,s+.21,ridge))
   box(trim,a,0,eave-.27,.107,d+.46,.176)
  box(19,0,0,ridge-.025,.149,d+.46,.059)
  if kind not in ['engine','lean','factory','barn'] and sid not in (407,410,415,416):
   ht=.88
   box(17,-.47,-s*.42,ridge-1.1,.46,.43,ht+1.1)
   box(17,-.47,-s*.42,ridge+ht-.08,.58,.53,.124)
  lod(0,0,1)
  def aperture(face,u,Z,width=.87,ht=1.61,door=False):
   side=abs(face)==2;sign=1 if face>0 else -1
   def P(q,v,h):
    return (sign*(r+v),u+q,Z+h) if side else (u+q,sign*(s+v),Z+h)
   def rect(m,q,v,h,W,D,H):box(m,*P(q,v,h),D if side else W,W if side else D,H)
   rect(5,0,.026,-.02,width+.13,.065,ht+.12)
   for k in [-1,1]:rect(trim,k*(width+.076)*.5,.095,0,.091,.102,ht+.13)
   rect(trim,0,.11,ht,width+.29,.185,.136)
   rect(trim,0,.112,-.083,width+.26,.2,.092)
   if door:
    rect(12 if width<1.6 else 22,0,.084,0,width,.073,ht)
    for j in range(1,ceil(width/.17)):rect(16,-width/2+j*width/ceil(width/.17),.124,.01,.013,.018,ht-.02)
    for k in [.25,ht-.25]:rect(23,0,.142,k,width,.067,.107)
    if width>1.8:rect(16,0,.152,0,.077,.089,ht)
    else:rect(14,-.32,.16,.9,.079,.086,.131)
   else:
    lit=draw.choice([6,6,6,6,8,9]) if kind not in ['lean','stores','engine'] else 6
    F(lit,*(p(*P(a,.086,b)) for a,b in [(-width/2,0),(width/2,0),(width/2,ht),(-width/2,ht)]),uv=True)
    for j in [-1,1]:rect(trim,j*width/6,.113,0,.031,.044,ht)
    for j in [.25,.5,.75]:rect(trim,0,.121,ht*j,width,.051,.059 if j==.5 else .029)
    if sid==419 and face<0:
     for j in [-1,1]:rect(16,j*(width*.71+.15),.084,-.035,width*.39,.073,ht+.05)
  for face,off,sill,wide,high,*door in OPENINGS.get(sid,[]):aperture(face,off,fl+sill,wide,high,bool(door))
  for face in [-1,1]:
   if sid in OPENINGS:break
   if kind in ['factory','engine','stores','lean','work']:
    nr=2 if w>8 else 1
    for j in range(nr):aperture(face,(j+.5-nr*.5)*w/nr,fl+.02,min(3.7,w/nr*.57),min(3.7,eave-fl-.3),True)
    if ridge-eave>1.5:aperture(face,0,eave+.19,.74,.82)
   else:
    count=4 if kind=='boarding' else 2 if sid==419 else 3
    for j in range(count):
     u=(j-(count-1)*.5)*w/(count+.48)
     door=(face==-1 and j==(0 if sid==419 else count//2))
     aperture(face,u,fl+(.06 if door else .84),1.09 if door else .88,2.42 if door else 1.57,door)
     if eave-fl>5.5:aperture(face,u,fl+3.78,.9,1.68)
    if ridge-eave>1.65:aperture(face,0,eave+.13,.63,.97)
  for face in [-2,2]:
   nr=max(1,int(d/(4.1 if kind in ['engine','stores'] else 3.06)))
   for j in range(0 if sid in OPENINGS else nr):
    T=d*((j+.5)/nr-.5)
    if kind in ['factory','depot'] and j in (1,nr-2):aperture(face,T,fl,2.32,2.69,True)
    else:aperture(face,T,fl+.93,.88,min(1.6,eave-fl-1.21))
    if eave-fl>5.5:aperture(face,T,fl+3.91,.85,1.54)
   if kind in ('stores','factory','work','engine','lean','barn'):
    for j in range(ceil(d/.27)):box(16,face*(r+.01)/2,-s+.27*j,fl,.047,.026,eave-fl)
  lod()
 x,y=frame(0,0)
 # Parts of these buildings that AL shows beside the main roofs.
 def room(wall,l,r,s,e,foot,low,high,fall,cover=15):
  # A lean-to. 'fall' is the side of its low eave.
  register(x+(l+r)/2,y+(s+e)/2,r-l,e-s,'')
  box(wall,(l+r)/2,(s+e)/2,foot-1.2,r-l,e-s,low-foot+1.2)
  zs=dict(W=(low,high,high,low),S=(low,low,high,high))[fall]
  c=[(l,s),(r,s),(r,e),(l,e)]
  for (a,b),(q,h) in ((0,1),(1,2)),((2,3),(3,0)):
   for i,j in ((a,b),(q,h)):F(wall,p(*c[i],low),p(*c[j],low),p(*c[j],zs[j]),p(*c[i],zs[i]))
  k=(high-low)/((r-l) if fall=='W' else (e-s));g=.17
  edge=[(l-g,s-g),(r+(0 if fall=='W' else g),s-g),(r+(0 if fall=='W' else g),e+(0 if fall=='S' else g)),(l-g,e+(0 if fall=='S' else g))]
  F(cover,*(p(a,b,low+.05+k*((a-l) if fall=='W' else (b-s))) for a,b in edge))
  if wall==22 or wall==23:
   for j in range(1,ceil((r-l)/.27)):box(16,l+.27*j,s-.012,foot,.026,.03,low-foot)
   for j in range(1,ceil((e-s)/.27)):box(16,l-.012,s+.27*j,foot,.03,.026,low-foot)
 # The clapboard addition west of the white house, and its stovepipe.
 room(1,-27.75,-25.03,-329.15,-325.4,-49.7,-47.2,-46.25,'S')
 box(5,-26.95,-329.19,-48.75,.9,.06,1.3);box(6,-26.95,-329.23,-48.7,.78,.03,1.2)
 for q in (-.42,.42):box(4,-26.95+q,-329.25,-48.79,.08,.06,1.38)
 box(4,-26.95,-329.25,-48.12,.8,.06,.05)
 pole(5,(-26.5,-327.2,-46.75),(-26.5,-327.2,-45.45),.1,None,8);pole(5,(-26.5,-327.2,-45.45),(-26.5,-327.2,-45.3),.19,.02,8)
 # Its gallery on the south side.
 box(22,-21.25,-330.15,-49.93,7.4,1.85,.2)
 stop(-21.25,-330.15,7.4,1.85)
 for j in range(3):
  U=-24.8+j*3.45
  box(4,U,-330.95,-50.7,.13,.13,3.32)
 box(4,-21.25,-330.95,-47.5,7.4,.12,.17)
 F(15,p(-25.1,-331.2,-47.3),p(-17.45,-331.2,-47.3),p(-17.45,-329.2,-46.6),p(-25.1,-329.2,-46.6))
 # A lower annex at the west end of the board shed.
 room(23,-34.5,-32.95,-327.6,-324.9,-50.4,-48.35,-47.75,'W',22)
 # The flue in the south slope of the barn by the pier.
 pole(5,(19.4,-355.9,-47.6),(19.4,-355.9,-45.4),.12,None,8)
 # The veranda under the gable of the boarding house.
 box(22,12.6,-316.7,-50.67,1.9,7,.2);stop(12.6,-316.7,1.9,7)
 for j in range(4):box(4,11.8,-313.35-6.7*j/3,-51.2,.14,.14,4.2)
 box(4,11.8,-316.7,-47.2,.14,7,.24)
 F(15,p(11.45,-320.4,-46.98),p(13.55,-320.4,-46.4),p(13.55,-313,-46.4),p(11.45,-313,-46.98))
 # Porches of the twin gables. Three round-headed bays on the street, one on
 # each side, under a roof that falls toward the walk.
 for V0,V1 in ((-248.25,-240.6),(-257.95,-250.0)):
  l,r,foot,cap,spring=14.55,16.8,-50.02,-46.72,-47.75
  box(22,(l+r)/2,(V0+V1)/2,foot-.9,r-l,V1-V0,.9)
  stop((l+r)/2,(V0+V1)/2,r-l,V1-V0)
  bays=[((l,V0+(V1-V0)*j/3),(l,V0+(V1-V0)*(j+1)/3)) for j in range(3)]+[((l,V0),(r,V0)),((l,V1),(r,V1))]
  for (a,b),(c,d) in bays:
   for A,D in ((a,b),(c,d)):
    box(4,A,D,foot,.2,.2,cap-foot);box(4,A,D,foot,.3,.3,.3);box(4,A,D,spring-.12,.28,.28,.12)
   span=hypot(c-a,d-b);n=12;rad=span/2-.1
   for thick in (-.05,.05):
    dx,dy=((0,thick) if b==d else (thick,0))
    for j in range(n):
     q0,q1=pi*j/n,pi*(j+1)/n
     f0,f1=.5-cos(q0)*rad/span,.5-cos(q1)*rad/span
     h0,h1=spring+sin(q0)*(cap-spring-.12),spring+sin(q1)*(cap-spring-.12)
     F(2,p(a+(c-a)*f0+dx,b+(d-b)*f0+dy,h0),p(a+(c-a)*f1+dx,b+(d-b)*f1+dy,h1),p(a+(c-a)*f1+dx,b+(d-b)*f1+dy,cap),p(a+(c-a)*f0+dx,b+(d-b)*f0+dy,cap))
   box(4,(a+c)/2,(b+d)/2,cap-.04,abs(c-a)+.22,abs(d-b)+.22,.14)
  F(15,p(l-.3,V0-.3,cap+.08),p(r,V0-.3,cap+.75),p(r,V1+.3,cap+.75),p(l-.3,V1+.3,cap+.08))
  for D in (V0,V1):F(2,p(l,D,cap+.1),p(r,D,cap+.1),p(r,D,cap+.72))
 # Small pitched west-facing sign, transcribed from the 1880 photograph.
 a,b,h=cp(40);c,d,k=cp(39)
 pole(4,(a,b,h),(c,d,k),.063,None,4)
 for U,V,H in [(a,b,h),(c,d,k)]:
  box(22,U,V,H-2.55,.118,.118,2.55)
  pole(22,(U,V,H-.25),(U+1.64,V,H-2.65),.068,None,4)
 box(2,(a+c)/2,(b+d)/2,(h+k)/2-1.46,.35,b-d,1.46)
 t.bins[t.tile][2].append(['SASH & DOOR FACTORY',*t.transform(x+(a+c)/2-.188,y+(b+d)/2),(h+k)/2-.73,'W',b-d,1.47,t.angle])
 a,b,h=cp(52)
 box(17,a,b,-51.28,1.43,1.46,4.73)
 pole(5,(a,b,-46.55),(a,b,h),.52,.34,11)
 for level in [.05,.25,2.1,4.2,6.3]:
  pole(16,(a,b,h-level-.11),(a,b,h-level),.416+.021*level,None,11)
 stop(a,b,1.52,1.52)
 # Split picket enclosures. Keep gates on the actual circulation paths.
 def fence(u,v,A,D,white=False,picket=True,draw=rng):
  n=ceil(hypot(A-u,D-v)/2.03);lo=None
  if draw is rng:stop((u+A)/2,(v+D)/2,abs(A-u)+.095,abs(v-D)+.095)
  for j in range(n+1):
   U=u+(A-u)*j/n;V=v+(D-v)*j/n
   Z=terrain(U,V)
   lod(U,V,1)
   box(2 if white else 23,U,V,Z-.17,.126,.126,1.57)
   if lo:
    a,b,c=lo
    for q in [.32,1.02]:pole(4 if white else 22,(a,b,c+q),(U,V,Z+q),.058,None,4)
    if picket:
     for m in range(1,11):
      P=a+(U-a)*m/11;Q=b+(V-b)*m/11;H=c+(Z-c)*m/11
      w=draw.uniform(1.12,1.23)
      box(2 if white else 22,P,Q,H-.04,.083,.083,w)
      pole(2 if white else 22,(P,Q,H+w-.04),(P,Q,H+w+.089),.057,.004,4)
   lo=U,V,Z
 def boards(u,v,A,D,high,paint,draw):
  # Upright boards edge to edge on two rails.
  length=hypot(A-u,D-v);n=max(1,ceil(length/2.2));m=ceil(length/.21)
  dx,dy=(A-u)/length,(D-v)/length
  def edge(f,h):
   U,V=u+(A-u)*f,v+(D-v)*f
   return U,V,terrain(U,V)+h
  for j in range(n+1):
   U,V,Z=edge(j/n,0);lod(U,V,1)
   box(22,U+.07*dy,V-.07*dx,Z-.3,.12,.12,high+.3)
  for j in range(m):
   a,b,c=edge(j/m,-.12);U,V,Z=edge((j+.94)/m,-.12);top=high+.12+draw.uniform(-.03,.03)
   if j%10==0:lod(a,b)
   F(paint,p(a,b,c),p(U,V,Z),p(U,V,Z+top),p(a,b,c+top))
   F(paint,p(a+.03*dy,b-.03*dx,c),p(U+.03*dy,V-.03*dx,Z),p(U+.03*dy,V-.03*dx,Z+top),p(a+.03*dy,b-.03*dx,c+top))
  lod()
 # A number is a run of pickets that photographs contradict. The random
 # stream still passes over it.
 for ends in [
  (-31.3,-290,-11,-290,True),(-11,-290,-11,-302,True),(-11,-304,-11,-316.5,True),130,
  310,
  (10.5,-290,33,-290,True),(10.5,-290,10.5,-307,True),(10.5,-309,10.5,-317,True),
  (10.5,-319,10.5,-330,True),(10.5,-330,29,-330,True),(29,-330,29,-316,False,False),
  (10.5,-331,10.5,-335),(10.5,-338,10.5,-341),(17,-346,32,-346),
  (33,-345,33,-336,False,False),(21.7,-341,21.7,-333),
  (10.5,-268,34,-268,True),140,
  (34,-268,34,-262,False,False),(-41,-268,-26,-268),(-41,-250,-41,-268,False,False),70]:
  if isinstance(ends,int):
   for j in range(ends):rng.random()
  else:fence(*ends)
 # Fences measured in the photographs, in world metres.
 import pioneer_place
 for row in fences['fences']:
  line=[pioneer_place.local(*q) for q in row['line']]
  draw=Random(str(row['line']))
  for (a,b),(c,d) in zip(line,line[1:]):
   n=max(1,ceil(hypot(c-a,d-b)/2))
   for j in range(n):
    q=[a+(c-a)*j/n,b+(d-b)*j/n,a+(c-a)*(j+1)/n,b+(d-b)*(j+1)/n]
    stop((q[0]+q[2])/2,(q[1]+q[3])/2,abs(q[2]-q[0])+.095,abs(q[3]-q[1])+.095)
   if row['kind'] in ('boards','low'):boards(a,b,c,d,row['height'],row['paint'],draw)
   else:fence(a,b,c,d,row['paint'] in (1,2),row['kind']=='picket',draw)
 # Fence positions are estimates. Gates face the two galleries.
 for lo,hi in [(-269.15,-257.62),(-256.16,-233)]:
  fence(107.94,lo,107.94,hi,True)
 for lo,hi in [(107.94,124.98),(126.34,137.6)]:
  fence(lo,-269.15,hi,-269.15,True)
 for ends in [(137.6,-269.15,137.6,-233),(107.94,-233,137.6,-233),
              (86.7,-267.8,86.7,-245),(86.7,-245,86.7,-238.3),(86.7,-235.25,86.7,-223.5),(54,-268,86.7,-268),(54,-268,54,-236)]:
  fence(*ends,False,False)
 lod()
 for A,D in [(107.94,-269.15),(107.94,-257.62),(107.94,-256.16),(124.98,-269.15),(126.34,-269.15)]:
  box(4,A,D,-51.43,.24,.24,1.66)
  box(4,A,D,-49.87,.36,.36,.09)
  pole(4,(A,D,-49.78),(A,D,-49.54),.17,.013,4)
 # Whitewashed plinths and the two solid bottom rails at the south corner.
 box(2,107.94,-263.4,-51.45,.14,11.45,.33)
 for A,D in [(107.98,124.98),(126.34,137.53)]:
  for h in (-51.29,-50.21):box(4,(A+D)/2,-269.15,h,D-A,.16,.178)
 # Deciduous crowns in the AQ / AL silhouettes. Small bank scrub breaks
 # the exposed face into irregular patches. Keep a path around the trees.
 trees=[*[None]*18,(-45,-249,7.6),
        None,None,(25,-343,6.3),(30,-337,5.6),
        (13,-295,8.5),(25,-292,8.4),(35,-307,9.3),(40,-312,10.4),
        None,(30,-265,7.14),(49,-256,8.3),(52,-264,7.1)]
 # Point 294 is the foot of a tree seen from the north in W, AB and AR, which
 # leave its distance open. AQ puts its crown over the first tree of 'yard'.
 trees.append(None)
 # Two photographed street trees and the clustered crowns behind the
 # roof in AB. Their counts and spacing beyond the fence are inferred.
 trees.extend([(105.23,-271.25,12.15),(106.05,-260.12,11.91),
   (110.2,-265.12,3.26),(118.4,-266.16,3.27),(115.3,-265.2,2.08),
   (113.2,-253.43,5.43),(111.3,-248.4,10.1),(115.6,-243.1,10.72),
   (121.4,-248.1,10.4),(129.6,-247.1,9.9),(135.5,-241.1,9.83),
   (107.7,-233.54,9.31),(124.65,-236.06,10.19),(133.12,-255.28,6.53),
   (108.5,-227.34,8.12),(85.12,-259,10.44),(84.2,-249.7,10.14),
   (83.4,-240.2,8.65),(79.3,-262,6.9),(68.6,-258.4,7.18),
   (59.61,-263.1,8.1),(64.85,-245.8,8.65),(52.8,-238.4,10.2),
   (61.22,-230.21,7.4),(39.41,-252.03,9.72),(42.17,-263.07,8.56)])
 # A tall band of deciduous crowns south of Main. In AB and AR
 # the canopy continues across the lower ridge. Trunks are conjectural.
 trees.extend([(49.1,-198.9,11.86),(52.6,-205.4,8.4),(57.3,-201.5,10.7),
               (62.2,-205.7,12.01),(65.3,-198.95,13.2),(70.2,-202.8,11.8),
               (75.95,-199.3,12.33),(79.7,-209.4,11.7),(82.5,-201.95,9.55),
               (87.1,-206.75,7.4),(71.4,-227.2,8.2),(78.4,-226.5,7.03),
               (64.6,-217.9,6.3),(83.9,-231.2,3.9),(65.2,-240.2,4.8)])
 # Glover shows trees and shrubs spilling north to the lean-to.
 # Preserve the original plant scatter everywhere else.
 old_count=len(trees)
 trees.extend([(108.85,-218.84,4.7),(110.34,-221.55,6.91),
               (114.07,-224.17,8.11),(122.7,-222.28,6.25),
               (127.3,-216.74,5.19),(130.19,-218.32,8.82),
               (133.74,-215.43,10.46),(135.85,-225.05,6.96)])
 # AL counts the trees round the Felker House: three round crowns west of
 # the wing, two on Jackson Street east of it, a sapling at the
 # board fence. AQ adds one behind the boarding house.
 # None above stands for a tree that AL shows was not there.
 yard=[(-53.2,-302.6,10.4),(-46.3,-304.4,10.3),(-49.4,-308.2,9.4),(-24.66,-288.35,8.1),(-16.84,-288.35,8.2),
       (30.6,-325.2,9.2),(12.5,-246.8,4.2),(-35.6,-310.6,2.6)]
 # Young trees in rows on the point south of Jackson. Glover draws about
 # thirty in 1878, and AS shows bushes there. Places and sizes are estimates.
 orchard=Random(1884)
 for i in range(7):
  for j in range(4):
   U=98+i*12+orchard.uniform(-2,2);V=-297-j*9.5+orchard.uniform(-1.6,1.6);S=orchard.uniform(2.6,4.3)
   x,y=pioneer_place.world(U,V)
   if shore(x,y)>7 and hypot(x+377,y+923.5)>9:yard.append((U,V,S))
 g['trees']=[q for q in trees if q]+yard
 stream=rng
 for index,tree in enumerate(trees+yard):
  if not tree:
   for j in range(255):rng.random()
   continue
  if index==len(trees):rng=Random(1881)
  U,V,S=tree
  if index==old_count:
   garden_state=rng.getstate()
   rng.seed(437)
  Z=terrain(U,V)
  lod()
  stop(U,V,.41,.41)
  street_tree=U in (105.23,106.05)
  if street_tree:
   # Flag the two street trees separately for the unobstructed AX view.
   t.mask=64
   pole(2,(U,V,Z-.1),(U+.045,V+.03,Z+1.95),.279,.222,9)
  pole(39,(U,V,Z-1),(U,V,Z),.253,.244)
  pole(39,(U,V,Z),(U+.18,V+.11,Z+S*.73),.244,.073,8)
  for j in range(17):
   ang=j*2.398+U
   R=S*.217*(1-(j/17)**2)*rng.uniform(.72,1.2)
   if street_tree:R*=.66
   X=U+cos(ang)*R;Y=V+sin(ang)*R;H=Z+S*((.65+.34*j/17) if street_tree else (.49+.46*j/17))
   pole(39,(U+.09,V+.06,Z+S*((.34+.33*j/17) if street_tree else (.22+.39*j/17))),(X,Y,H),.086,.017,5)
   for i in range(7):
    q=ang+i*.84;w=rng.uniform(.097,.167)*S
    P=X+cos(q)*.57;Q=Y+sin(q)*.57;K=H+rng.uniform(-.87,.59)
    if street_tree:w*=.73
    dx=cos(q)*w;dy=sin(q)*w;tint=(i+j)%8
    F(53,(*p(P-dx,Q-dy,K-w),0,0,tint),(*p(P+dx,Q+dy,K-w),255,0,tint),(*p(P+dx,Q+dy,K+w),255,255,tint),(*p(P-dx,Q-dy,K+w),0,255,tint))
  t.mask=0
 rng=stream
 rng.setstate(garden_state)
 import plummer
 plummer.build(t,frame,register,barrier,cp)
 # Driftwood on exposed strand and grasses on the lip of the bank.
 for j in range(6550):
  U=rng.uniform(-82,103) if j<3500 else rng.uniform(-80,-37);V=rng.uniform(-366,-248) if j<3500 else rng.uniform(-341,-271);Z=spit(U,V)
  # The bank south of Jackson came later, so its place in the stream stays.
  Q=terrain(U,V);dry=Q>Z+.05
  if Z < -54.6 or abs(V+278)<3 or abs(U)<10:continue
  angle=rng.uniform(0,pi)
  lod(U,V,1)
  if Z<-53.48:
   if j%4==0:
    length=rng.uniform(.47,4.1)
    P,Q=U+cos(angle)*length,V+sin(angle)*length
    wood=rng.choice([16,22,23,39]);r=rng.uniform(.06,.18)
    if not dry:pole(wood,(U,V,Z+.074),(P,Q,terrain(P,Q)+.048),r,.048)
   else:
    r=rng.uniform(.058,.26)
    if not dry:pole(19,(U,V,Z-.13),(U+.067,V,Z+r*.41),r,.64*r,5)
  elif 88<U<108 and V>=-298:continue
  elif Z<-52.1 or (U>36 and abs(V+279)>11) or (U< -52 and V<-283):
   if dry:Z=terrain(U,V)
   for a0 in range(3):
    dx=cos(angle+a0)*.36;dy=sin(angle+a0)*.36
    F(53,(*p(U-dx,V-dy,Z-.32),0,0,j%8),(*p(U+dx,V+dy,Z-.32),255,0,j%8),(*p(U+dx,V+dy,Z+.43),255,255,j%8),(*p(U-dx,V-dy,Z+.43),0,255,j%8))
 # Partially submerged pile remnants, rough timber rafts, ramps and cargo.
 for i in range(55):
  U=rng.uniform(-90,-69);V=rng.choice([-294,-330,-350])+rng.uniform(-4,4)
  lod(U,V,1)
  pole(39,(U,V,-55.53),(U+.3,V+rng.uniform(-.29,.29),rng.uniform(-54.09,-52.8)),.19,.127)
 for u,v in [(-71,-339),(-93,-348),(-97,-408),(-84,-427),(-69,-430),(47,-424)]:
  lod()
  for i in range(12):
   V=v+i*.355
   pole(rng.choice([16,22,39]),(u+rng.random(),V,-54.58),(u+rng.uniform(11,14),V+.22,-54.59),.168,.139,7)
  for U in [u+2,u+10]:pole(23,(U,v-.18,-54.45),(U,v+4.14,-54.45),.109)
 for U,V in [(-25,-359),(-30,-353),(28,-366.9),(57,-360),(87,-363),(110,-371.6),(-12,-414),(-33,-395),(-63,-416)]:
  lod(U,V,1)
  stop(U,V,5.5,2.18)
  for k in range(8):
   for l in range(5):
    box(23 if k%3 else 22,U+rng.uniform(-.13,.13),V+(l-2)*.41,z+.149*k,5.02,.39,.135)
  for i in range(2):
   P=U+1.76*i-2;Q=V+2.1
   pole(23,(P,Q,z),(P,Q,z+.81),.286,None,10)
   for H in [.09,.68]:pole(5,(P,Q,z+H),(P,Q,z+H+.046),.298,None,10)
   stop(P,Q,.59,.59)
 lod()

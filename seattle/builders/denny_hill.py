"""North of campus. Control numbers are local indices in survey/controls.json.
Distances in metres. Z is the height relative to the college datum.
Camera and roof heights constrain the section, not every patch of ground."""
from math import pi,cos,sin,atan2,hypot,ceil
from random import Random
from seattle.fits.fit_denny import solve
from seattle.grades import grades
from seattle import houses
from seattle.builders import residences, middle_distance, north_union
from seattle import pike_valley, trees, underpinning

levels=grades["denny_hill"]
xs,sections=levels["x"],levels["sections"]
def surface(x,y,h,interp,blend):
 if y< -46:return h
 start=115 if x>=-71 else 58 if x>=-147 else -46
 if y<=start:return h
 for (a,u),(b,v) in zip(sections,sections[1:]):
  if y<=b:break
 z=blend(interp(x,list(zip(xs,u))),interp(x,list(zip(xs,v))),(y-a)/(b-a))
 # Preserve the campus joins. The high camera at Z sits west of Judkins.
 knoll=levels["camera_knoll"]
 z+=knoll["height"]*max(0,1-hypot(x-knoll["at"][0],y-knoll["at"][1])/knoll["radius"])
 z+=.11*sin(x*.17+y*.24)+.09*sin(y*.37-x*.11)
 # Shallow cuts into the uphill side of the three steepest house lots.
 # Keep the downhill grade and feather the cut beyond each porch.
 if 465<y<535 and -205<x<-110:
  for u,v,w,d,level in levels["house_lots"]["pads"]:
   gap=hypot(max(0,abs(x-u)-w),max(0,abs(y-v)-d))
   if gap<6:
    t=gap/6
    z=blend(min(z,level),z,t*t*(3-2*t))
 return blend(h,z,(y-start)/(34 if start>0 else 66))

def build(t):
 B,F,L=t.box,t.face,t.pole
 land=t.land
 fits=solve()
 rnd=Random(2874)
 U=rnd.uniform
 def cp(i):return t.CP[i]
 def reset():t.rotate();t.chunk()
 def cap(x,y,top,w=.54):
  B(17,x,y,top-3.26,w,.84*w,3.24)
  B(17,x,y,top-.24,w+.14,w+.08,.15)
  B(5,x,y,top-.09,w*.85,w*.68,.09)
 def chimney(i):
  reset();cap(*cp(i))
 def glass(x,y,z,w,h,light,paint):
  # A dark reveal and pane survive at long range. Sills stream in later.
  open=underpinning.daylight(*t.transform(x,y-.45),z,z+h)
  if not open:return
  z,h=open[0],open[1]-open[0]
  t.chunk()
  B(5,x,y-.044,z-.08,w+.16,.102,h+.16)
  v=y-.156
  F(light,(x-w/2,v,z),(x+w/2,v,z),(x+w/2,v,z+h),(x-w/2,v,z+h),uv=True)
  if -225<y<210:
   F(28,(x-w/2,v-.02,z+h*.5),(x+w/2,v-.02,z+h*.5),(x+w/2,v-.02,z+h*.5+.055),(x-w/2,v-.02,z+h*.5+.055))
  t.chunk(x,y,1)
  for u in [-1,1]:B(paint,x+u*(w+.075)/2,y-.141,z-.08,.097,.123,h+.16)
  for a in [-.1,h+.015]:B(paint,x,y-.146,z+a,w+.33,.206,.093)
  B(28,x,v-.02,z+h*.51,w,.045,.057)
  t.chunk(x,y,2)
  B(28,x,v-.02,z,.037,.045,h)
  for a in [.27,.755]:B(28,x,v-.017,z+h*a,w,.042,.03)
 def facade(x,y,a,w,z,e,n,bays,entry=0,trim=4,porch=0):
  t.rotate(x,y,a)
  H=(e-z)/n
  for j in range(n):
   for k in range(bays):
  
    u=x+w*((k+.5)/bays-.5)
    if not j and k+1==entry:
     t.chunk()
     at=t.transform(u,y-.45)
     q,high=underpinning.doorway(*at,z,2.56,e-.02)
     tall=high/2.56
     B(5,u,y-.041,q,1.4,.12,2.5*tall)
     t.chunk(u,y,1)
     B(12,u,y-.109,q,1.12,.063,2.17*tall)
     B(9,u,y-.111,q+2.2*tall,1.11,.04,.226*tall)
     for s in [-1,1]:
      B(trim,u+s*.67,y-.14,q,.105,.15,2.54*tall)
      for d in [.21,1.07]:B(13,u+s*.24,y-.15,q+d*tall,.392,.05,.74*tall)
     B(trim,u,y-.132,q+2.46*tall,1.58,.15,.102)
     B(14,u+.43,y-.21,q+.95*tall,.078,.096,.11)
     # The steps go on down to the ground. AY shows the wall of S271 end well
     # above the slope.
     count=4
     if not porch:
      for _ in range(4):
       g=underpinning.bank(*t.transform(u,y-.24-count*.28))
       if g is not None:count=max(4,ceil((q-g)/.18)-1)
     for i in range(count):B(22,u,y-.24-i*.28,q-.18*(i+1),1.77,.31,.18)
     if count>4:
      for s in (-1,1):L(22,(u+s*.8,y-.1,q-.3),(u+s*.8,y-.24-count*.28,q-.18*count-.25),.07,None,4)
    else:
     light=rnd.choice([6,6,6,6,8,9,11])
     glass(u,y,z+H*j+H*.19,min(.862,w/bays*.358,H*.271),min(1.967,H*.642),light,trim)
  t.chunk(x,y,1)
  for u in [-1,1]:B(trim,x+u*(w/2-.062),y-.051,z,.134,.105,e-z)
  t.chunk(x,y,2)

 def veranda(x,y,z,w,d,h,n=3,balcony=False,trim=4):
  t.chunk()
  t.block(x,y-d/2,w,d)
  for v in (z,z+h):
   B(15 if v>z else 16,x,y-d/2,v-.19,w,d,.18)
   B(trim,x,y-d,v-.2,w+.17,.17,.21)
  for j in range(n+1):
   u=x+w*(j/n-.5)
   B(16,u,y-d+.1,z-2.4,.15,.17,2.4)
   B(trim,u,y-d+.1,z,.137,.161,h)
   t.chunk(x,y,1)
   B(trim,u,y-d+.1,z+h-.59,.23,.22,.33)
   for s in (-1,1):
    if 0<=j+s<=n:L(trim,(u,y-d+.1,z+h-.81),(u+.65*s,y-d+.1,z+h-.19),.062,None,4)
   t.chunk()
  if balcony:
   for v in (.09,.87):B(trim,x,y-d,z+h+v,w,.1,.095)
   t.chunk(x,y,1)
   for j in range(int(w/.145)+1):B(trim,x+w*(j/int(w/.145)-.5),y-d,z+h,.049,.06,.9)
   for s in [-1,1]:
    B(trim,x+s*w/2,y-d/2,z+h+.87,.11,d,.105)
    for j in range(14):B(trim,x+s*w/2,y-d*j/14,z+h,.05,.05,.87)
 # Reference point is the front peak. Positive depth is into the house.
 def house(x,y,p,w,d,z,rise,a=0,n=1,color=2,porch=0,hip=False,trim=4,simple=False,flue=True):
  e=p-rise
  assert e-z>1.55,(x,y,z,e)
  t.rotate(x,y,a);t.chunk()
  t.block(x,y+d/2,w,d)
  t.footprints.append([*t.transform(x,y+d/2),w,d,a])
  B(22,x,y+d/2,z-4.1,w,d,4.1)
  B(color,x,y+d/2,z,w,d,e-z)
  if hip:
   top=(x,y+d/2,p)
   for s in [-1,1]:
    u=x+s*(w/2+.3);v=y+d/2+s*(d/2+.3)
    F(15,(x-w/2-.3,v,e),(x+w/2+.3,v,e),top)
    F(15,(u,y-.3,e),(u,y+d+.3,e),top)
    B(trim,x,v,e-.18,w+.72,.13,.18)
  else:
   for v in [y,y+d]:F(color,(x-w/2,v,e),(x+w/2,v,e),(x,v,p))
   for s in (-1,1):
    u=x+s*(w/2+.31)
    F(15,(x,y,p),(x,y+d,p),(u,y+d+.26,e-.1),(u,y-.26,e-.1))
    for v in [y-.12,y+d+.12]:
     F(trim,(x,v,p),(u,v,e-.09),(u,v,e-.24),(x,v,p-.15))
   if rise>2.36 and not simple :glass(x,y,e+.055,.75,min(1.28,rise*.51),6,trim)
  t.chunk()
  for s in [-1,1]:B(trim,x+s*(w/2+.29),y+d/2,e-.19,.12,d+.61,.17)
  if not simple and not hip and y<315 and rise>2.55:
   # Loft opening on the previously blind back gable.
   t.chunk()
   B(5,x,y+d+.038,e+.036,.78,.105,1.18)
   B(trim,x,y+d+.09,e-.008,.97,.136,.08)
  if flue and not simple and 65<y<315 and w>=6.8:
   # Flush stock and cap just upslope of the ridge line.
   cap(x-.107*w,y+d*.61,p+.83)
  if simple:
   B(5,x,y-.07,z,w*.45,.16,min(e-z-.15,2.7))
   t.chunk(x,y,1)
   for k in range(int(w/.31)):B(16,x-w/2+k*.31,y-.019,z,.04,.05,e-z)
   reset();return
  if porch:veranda(x,y,z,w-.12,porch,(e-z)/n,3,False,trim)
  pts=[t.transform(x+u,y+v) for u,v in [(w/2,d/2),(0,d),(-w/2,d/2)]]
  facade(x,y,a,w,z,e,n,3,2 if porch else 1,trim,porch)
  for k,(u,v) in enumerate(pts):
   l=w if k==1 else d
   facade(u,v,a+(k+1)*pi/2,l,z,e,n,max(2,round(l/3.56)),0,trim)
  reset()
 S,N,E,W=0,pi,pi/2,-pi/2
 def peak(i,*args,**kwargs):house(*cp(i),*args,**kwargs)
 def ridge(i,j,w,z,rise,n,porch):
  x,y,p=cp(i);u,v,h=cp(j)
  house(x,y,p,w,hypot(u-x,v-y),z,rise,atan2(x-u,v-y),n,porch=porch)
 def moore(x,y,p):
  # Peterson's view of 1878 and G both show a narrow gable, 6 m wide, with an
  # open lean-to under a lower roof on the west. Its depth follows the ridge.
  first=len(t.footprints)
  w,d,z,rise=5.9,8,-5.2,2.9
  house(x,y,p,w,d,z,rise,S,1)
  # Pane draws of the larger house that stood here before.
  for _ in range(19):rnd.randrange(7)
  a,b=x-w/2-4.6,x-w/2
  u,v=y+1.6,y+7.2
  high,low=p-rise-.15,p-rise-1.95
  t.rotate();t.chunk()
  t.block((a+b)/2,(u+v)/2,b-a,v-u)
  t.footprints.append([(a+b)/2,(u+v)/2,b-a,v-u,0])
  B(22,(a+b)/2,(u+v)/2,z-4.1,b-a,v-u,4.1)
  B(16,(a+b)/2,(u+v)/2,z-.12,b-a,v-u,.16)
  B(22,(a+b)/2,v-.06,z,b-a,.12,low-z)
  F(22,(a,v,low),(b,v,low),(b,v,high))
  B(22,a+.06,(u+v)/2,z,.12,v-u,low-z)
  F(15,(a-.25,u-.25,low),(b,u-.25,high),(b,v+.25,high),(a-.25,v+.25,low))
  for q in (a+.08,(a+b)/2,b-.08):B(16,q,u+.08,z,.15,.15,low-z+(high-low)*(q-a)/(b-a))
  t.refitted=t.refitted+t.footprints[first:]
  reset()
 # V, W, X, Z. Two-end ridges retain their measured bearings.
 t.refitted=[]
 residences.build(t,fits)
 # Preserve the old pane draws for every subsequent house.
 for _ in range(23):rnd.randrange(7)
 from seattle.builders import arthur
 with t.fittings.record("S260"):
  t.arthur_entry=arthur.build(t)
 reset()
 # Five houses once drawn here by rule now follow the photographs in measured.py.
 for _ in range(10+33+21+10+17):rnd.randrange(7)
 from seattle.builders import measured
 measured.north(t)
 # Preserve pane samples for the rest of the valley when retiring the two cottages.
 for _ in range(20):rnd.randrange(7)
 # The measured eastern eave does not sit on the ridge.
 x,y,e=cp(159)
 house(x,y-4.25,e+2.66,8.5,10.61,-15.71,2.66,W,1,porch=1.76)
 peak(304,5.45,8.95,-16.74,1.76,N,color=24)
 # The twin gables above Pike. AA has the south gable from the front, with one window
 # under its peak, and CI the west side: the eave, the narrow steep west gable and the
 # porch between the two. AA has the west wall a metre farther out than CI. This is the mean.
 peak(237,5.9,10.83,-12.3,2.15,S)
 x,y,p=cp(237)
 glass(x,y,p-2.65,.78,1.36,6,4)
 peak(191,4.6,10.35,-12.27,2.67,W)
 t.rotate(-189.6,388.5,W)
 veranda(-189.6,388.5,-12.3,4.8,1.8,3.45)
 reset()
 moore(*cp(72))
 peak(73,2.85,3.36,-9.32,1.73,E,color=22,simple=True)
 # Keep the window-light sequence for the unaffected houses.
 for _ in range(27+27):rnd.randrange(7)
 from seattle.builders import stewart
 first=len(t.footprints)
 stewart.build(t)
 last=len(t.footprints)
 # A hipped house on Second above Pine, measured in Z and AA, came after 1878.
 # Its pane draws keep the windows of the houses that follow.
 for _ in range(17+8):rnd.randrange(7)
 # Ancillary roofs read off the photos at an assumed lot depth.
 # Window locations and depths here are interpretations, not controls.
 for x,y,p,w,d,z,rise,a,n,porch in [
  (-291,338,-8.88,8.3,11,-18.51,3.01,N,2,0),(-285,350,-12,7.1,9,-21.3,3.18,N,1,0),
  (-279,286,-14.6,9.6,11,-23.8,3.46,N,2,1.4),(-260,238,-15.3,8.1,10,-22.57,3.24,N,1,0),
  (-228,255,-14.2,7.3,10,-21.4,3.12,E,1,1.36),(-232,200,-14,7.36,12,-22.29,2.38,E,2,1.5),
  (-128.9,217,-10,8.7,11,-17.9,3.32,N,1,1.7),(-142,222,-11,7.9,10,-18.36,3.95,N,1,0),
  (-144,238,-11.88,8.35,10,-18.2,3,N,1,1.72),(-99,212,-9.53,8.4,10,-15.68,2.81,W,1,0),
  (-79,224,-10.48,6.06,9,-15.81,2.28,N,1,0),(-37,246,-11.75,7,10,-16.6,2.12,N,1,0),
  (-42,278,-11.5,8.25,11,-16.8,2.38,N,1,1.1),(-68,272,-11.87,7.41,12,-16.44,2.16,N,1,0),
  (-63,298,-12.46,6.17,10,-17.45,2.03,N,1,0),(-93,300,-11.12,6.36,11,-16.75,2.43,N,1,0),(-92,337,-10.9,7.33,11.2,-16.02,2.47,W,1,0),
  (-251,499,4.3,7,12,-2.3,2.8,S,1,0)]:
  if (x,y) in [(-279,286),(-260,238),(-228,255),(-232,200),(-128.9,217),(-142,222),(-144,238),(-93,300),(-291,338),(-285,350),(-99,212)]:
   # Open ground in V, W, X and Y, or rebuilt from them in data/houses/campus.json.
   # The draws keep the paint and the lit windows of the others.
   rnd.randrange(4)
   for _ in range(n*(3+2*max(2,round(d/3.56))+max(2,round(w/3.56)))-1):rnd.randrange(7)
   continue
  if (x,y) in [(-79,224),(-251,499)]:
   rnd.randrange(4)
   for _ in range(10):rnd.randrange(7)
   continue
  house(x,y,p,w,d,z,rise,a,n,color=rnd.choice([1,2,24,18]),porch=porch)
 reset()
 # Barn by the boardwalk in V. The orchard and its pickets stand before it,
 # and its east side follows the fence on Second. That puts it near y=340.
 # Peak at (1483,985), far end of the ridge at (1592,935), eaves at
 # (1382,1100) and (1602,1125).
 house(-223.95,340,-12.58,4.7,7.1,-18.4,2.17,N+.03,color=22,simple=True)
 pike_valley.barn(t)
 # North wing of the house facing Third as seen from the clearing in X.
 for _ in range(8):rnd.randrange(7)
 # Broad side of the board cabin at the foot of Third in Y.
 house(-95.1,347.6,-12.24,5.2,9.58,-15.96,1.54,W,1,color=22,simple=True)
 t.rotate(-90.3,350.2,N)
 glass(-91.6,350.2,-15.04,.73,1.25,6,2)
 t.chunk()
 B(16,-87.21,350.12,-15.98,1.14,.24,2.14)
 for i in range(31):B(23,-94.91+i*.308,350.16,-15.89,.056,.122,2.07)
 reset()
 t.north=north_union.build(t)
 state=rnd.getstate()
 middle_distance.build(t,house,cap)
 measured.build(t)
 rnd.setstate(state)
 t.street.hill()
 t.street.verges()
 north_union.gardens(t)
 # Broken board runs on the uphill side of Stewart with gate openings.
 t.street.walk('Stewart',1,-297,-218,1.28)
 for a,b in [(-294,-287),(-282,-272),(-260,-251),(-241,-234)]:
  t.street.rail('Stewart',1,a,b,22,'rail',.88)
 reset()
 # Trunks stay visible at panorama distances. Irregular silhouettes
 # frame the clearing and soften the remote terrain seams.
 from seattle.maps import glover
 from seattle.builders import yards
 from seattle.builders.foliage import gap,inside
 ways=[(p,q) for r in glover.outskirts()['roads'] for p,q in zip(r['points'],r['points'][1:])]
 def evergreen(x,y,z,h,seen=False,bare=0):
  # The plates of 1882 (fit_hill.py) show no living fir on the cleared slope.
  if any(inside(x,y,ring) for ring in glover.ground('open')):h=0
  elif not seen:
   h=trees.fit(x,y,h,h*.21,z)
   # No trunk stands in a street or on the railway.
   if h and any(gap(x,y,p,q)<3.2 for p,q in ways):h=0
   if h:h=max(2,yards.under(x,y,z+h)-z)
  t.chunk()
  if h:L(39,(x,y,z-.28),(x,y,z+h),h*.014,.028,5)
  # Three crossed crowns stay fixed as the eye moves through the clearing.
  # Reuse the old variation samples so the solved ridge keeps its plantings.
  for k in range(54):
   r=U(.63,1.23)
   rnd.choice([38,40,40])
   if k%18 or not h:continue
   v=x*.93+y*.31+k*pi/54
   w=h*(.136+.059*r)
   def branch(j,z):return (x+j*w*cos(v),y+j*w*sin(v),z)
   low=z+h*bare
   F(52,branch(-1,low),branch(1,low),branch(1,z+h),branch(-1,z+h),uv=True,ao=int(100*r)%8)
 x,y,z=cp(212);evergreen(x,y,land(x,y),z-land(x,y),seen=True,bare=.52)
 for i in range(124):
  x=U(-314,95);y=U(591,689)
  if y<612 and -244<x< -88:continue
  evergreen(x,y,land(x,y),U(13,42))
 for i in range(119):
  x=U(58,154);y=U(121,566)
  if t.rd(x,y)>1:evergreen(x,y,land(x,y),U(9,34))
 # Firs along the eastern edge of the panorama.
 for j in range(157):
  y=-870+10*j
  x=U(168,252)
  z=float(houses.distant(x,y))
  h=U(12,35)
  evergreen(x,y,z,max(2,t.peterson.backdrop(x,y,z+h)-z))
 # Orchard silhouettes share the same cutout foliage as the lower gardens.
 # Preserve the original random stream across the rest of the valley.
 # These three retired envelopes affect sampling only, never collisions.
 a,b,_=cp(270)
 u,v,_=cp(324)
 samples=measured.planting(t,t.footprints[:first]+t.footprints[last:])+[
   (a,b+7,11.24,14,0),(u,v+6.5,9.61,13,0),(-251,505,7,12,0)]
 samples=arthur.planting_lots(samples)
 def occupied(x,y,pad):
  if pike_valley.bare(x,y) or -299<x<-272 and 134<y<161 or measured.covered(t,x,y,pad*.3):return True
  for a,b,w,d,r in t.footprints[first:last]:
   u=(x-a)*cos(r)+(y-b)*sin(r)
   v=(y-b)*cos(r)-(x-a)*sin(r)
   if -w/2-5-pad<u<w/2+pad and abs(v)<d/2+pad:return True
  return False
 def orchard(x,y,h):
  middle_distance.tree(t,x,y,h,int(abs(x*17+y*31))%8,.566)
 for X,Y,n,h in [(-178,214,20,5.1),(-156,251,9,4.6),(-153,137,18,4.4),(-270,206,13,5),(-246,362,6,4),(-263,294,8,6),(-67,157,9,5),(-84,321,7,4),(-47,362,12,6),(-261,483,7,7),(-155,463,5,5),(-281,539,7,7),(-157,331,6,4)]:
  for j in range(n):
   x=X+U(-13,13);y=Y+U(-14,14)
   if t.rd(x,y)>5 and all(abs(x-a)>w*.5+2 or abs(y-b)>d*.5+2 for a,b,w,d,_ in samples):
    size=h*U(.73,1.23)
    # AY shows only brush below the houses on Stewart.
    if y>465:size=min(size,1.8)
    if not occupied(x,y,3.5):orchard(x,y,size)
 # Logging remnants in the Pike clearing and at the summit.
 for i in range(220):
  x=U(-303,29);y=U(147,607)
  if t.rd(x,y)<5.4 or any(abs(x-a)<w*.5+2 and abs(y-b)<d*.5+2 for a,b,w,d,_ in samples):continue
  z=land(x,y);r=U(.19,.76);h=r*U(.63,2.87)
  if occupied(x,y,2):continue
  t.chunk(x,y,1)
  L(39,(x,y,z-.33),(x+.04,y,z+h),1.04*r,.69*r,7)
  L(23,(x+.04,y,z+h-.05),(x+.04,y,z+h+.01),.62*r,None,7)
  t.chunk(x,y,2)
  for j in range(4):
   a=j*1.57+i;u=x+2*r*cos(a);v=y+2*r*sin(a)
   L(39,(x,y,z+h*.58),(u,v,land(u,v)-.12),.55*r,.2*r,4)
 for i in range(14600):
  x=U(-304,-42);y=U(62,606)
  if t.rd(x,y)<3.85:continue
  z=land(x,y)
  t.chunk(x,y,2)
  for k in range(3):
   u=x+U(-.32,.32);v=y+U(-.32,.32)
   m=rnd.choice([37,38,39,23]);lean=U(-.17,.17);h=U(.16,.49)
   # Short tufts at the sidewalk margins, taller grass in open lots.
   if -221<u<-198 and v<360 or -125<u<-103 and v<302:
    h*=.35
    if abs(u+205.4)<.8 or abs(u+218.64)<.8 or abs(v-273.48)<.88:continue
   # The browns of old were spikes from near by. They are grass too, in the ink that keeps their owners.
   # Their feet stand away from the lean, so that each covers the place it had and owners.py groups them as before.
   trees.blade(t,39 if m==23 else m,u-(.045 if lean>0 else -.045),v+.024,z-.06,(u+lean,v+.094,z+h))
 reset()

 # Bake soft contact darkening onto the terrain vertices using the
 # actual oriented footprints. Attribute Z is unused on terrain.
 vertices=t.bins['base'][0]
 for j,y in enumerate(t.ys):
  if y< -232:continue
  row=[(a,b,w/2,d/2,cos(r),sin(r)) for a,b,w,d,r in t.footprints if abs(y-b)<max(w,d)*.75+7]
  crowns=[(a,b,r+2.6) for a,b,r in t.garden_shade if abs(y-b)<r+2.6]
  for i,x in enumerate(t.xs):
   shade=max([0]+[.91*(1-hypot(x-a,y-b)/r) for a,b,r in crowns if abs(x-a)<r])
   for a,b,w,d,c,s in row:
    u=(x-a)*c+(y-b)*s;v=(y-b)*c-(x-a)*s
    dist=hypot(max(0,abs(u)-w),max(0,abs(v)-d))
    shade=max(shade,1-dist/5)
   k=j*len(t.xs)+i
   vertices[k]=(*vertices[k][:5],int(shade*255),26)

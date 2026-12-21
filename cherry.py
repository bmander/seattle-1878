"""Cherry from Front to Fourth. Coordinates in the common university frame.
Q and R are the paired uphill views. S and T are used across the slope.
Dimensions between the surveyed controls are interpretations."""
from math import pi,cos,sin,hypot,atan2,ceil
from random import Random

def replaced(x,y):
 return (-295<x<30 and -552<y<-437) or (x==-86 and y==-558)

# A shallow first block, a nearly level crossing at Second and two steeper
# runs above. Selected levels from sightlines through the wagon road in R.
profile=[(-305,-48.86),(-290,-47.5),(-272,-46.11),(-261,-45.6),(-237,-43.53),
 (-225,-43.11),(-216,-42.92),(-204,-42.08),(-190,-41.13),(-155,-34.67),
 (-135,-30.34),(-124,-29.28),(-114,-29.09),(-91,-27.33),(-62,-22.14),
 (-41,-17.74),(-25,-16.2),(-15,-16.12),(3,-14.45),(19,-10.1),(51,-4.48),(89,1.58),(121,3.97)]
def surface(x,y,h,interp,blend):
 if x<=-305 or x>=155 or y<=-588 or y>=-348:return h
 grade=interp(x,profile)
 # The rise to Columbia is modest beside the wharf. Farther inland
 # the gables in S and T set the upper limit on the crest.
 grade+=interp(y,[(-588,-1.72),(-537,0),(-503,0),(-470,.85),(-438,2.34),(-390,3.18),(-348,4)])*min(1,(x+305)/100)
 if x> -80:
  grade-=max(0,1-abs(x+45)/36)*max(0,1-abs(y+444)/39)*.98
  grade-=max(0,1-abs(x)/42)*max(0,1-abs(y+388)/48)*1.6
 strength=min((x+305)/17,(155-x)/50,(y+588)/52,(-348-y)/44,1)
 # Preserve the earlier waterfront grade on the far side of Columbia.
 if x< -100 and y>-452:strength*=max(0,(-y-407)/45)
 return blend(h,grade,strength)

def build(t):
 B,F,L=t.box,t.face,t.pole
 land=t.land
 rng=Random(18800110)
 def cp(i):return t.CP[i]
 def frame(x,y,r=0,l=0):
  t.rotate(x,y,r);t.chunk(x,y,l)
 def solid(x,y,w,d):
  t.block(x,y,w,d);t.footprints.append([*t.transform(x,y),w,d,t.angle])
 def sign(x,y,z,w,h,text):
  B(13,x,y,z-h/2-.055,w+.12,.13,h+.11)
  t.bins[t.tile][2].append([text,*t.transform(x,y-.077),z,'S',w,h,t.angle])
 def chimney(x,y,top,size=.63):
  B(17,x,y,top-4.6,size,size*.87,4.55)
  B(17,x,y,top-.29,size+.15,size*.87+.15,.28)
  B(5,x,y,top-.01,size*.72,size*.55,.01)
 def sash(x,y,z,w=1.02,h=1.73,lit=6,trim=4,wide=False):
  B(trim,x,y-.058,z-.09,w+.24,.15,h+.2)
  B(5,x,y-.146,z-.04,w+.09,.052,h+.09)
  v=y-.179
  F(lit,(x-w/2,v,z),(x+w/2,v,z),(x+w/2,v,z+h),(x-w/2,v,z+h),uv=True)
  for i in ([-.25,0,.25] if wide else [0]):B(28,x+w*i,v-.009,z,.045,.049,h)
  for i in ([.72] if wide else [.32,.65]):B(28,x,v-.012,z+h*i,w,.053,.043)
  B(trim,x,v+.04,z-.1,w+.39,.26,.095)
  B(trim,x,v+.06,z+h+.095,w+.35,.23,.082)
 def door(x,y,z,trim=4):
  B(trim,x,y-.05,z,1.53,.21,2.74)
  B(12,x,y-.16,z,1.22,.115,2.58)
  for i in [-.281,.281]:
   B(13,x+i,y-.23,z+.14,.462,.07,.75)
   B(6,x+i,y-.23,z+1.05,.46,.055,1.04)
  B(14,x+.451,y-.26,z+.92,.085,.105,.123)
  B(9,x,y-.223,z+2.24,1.12,.031,.28)
 def porch(x,y,z,w,d,h,n,trim=4,balcony=False,rails=True):
  t.block(x,y-d*.5,w,d)
  for floor in [z,z+h]:
   B(22 if floor==z else 15,x,y-d/2,floor-.18,w,d,.18)
   B(trim,x,y-d,floor-.22,w+.12,.135,.23)
  for j in range(n+1):
   X=x+w*(j/n-.5)
   B(16,X,y-d+.12,z-2.4,.166,.19,2.4)
   B(trim,X,y-d+.12,z,.137,.145,h+.05)
   B(trim,X,y-d+.12,z+h-.61,.216,.217,.31)
   for s in (1,-1):
    if 0<=j+s<=n:L(trim,(X,y-d+.12,z+h-.79),(X+.62*s,y-d+.12,z+h-.18),.06,None,4)
   if j==n:continue
   for H in ([z+h] if balcony else [])+([z] if rails and abs(j+.5-n/2)>.6 else []):
    B(trim,X+w/n/2,y-d+.1,H+.86,w/n,.13,.096)
    B(trim,X+w/n/2,y-d+.1,H+.15,w/n,.105,.077)
    for k in range(10):B(trim,X+k*w/n/10,y-d+.11,H,.047,.05,.86)
  for i in range(4):B(16,x,y-d-.13-.287*i,z-.18*(i+1),2.32,.3,.19)
 # Centered street elevations. Positive depth points into the building.
 def shell(x,y,w,d,z,e,peak,r=-pi/2,color=2,hip=False):
  frame(x,y,r);a=w*.5
  solid(x,y+d*.5,w,d)
  B(22,x,y+d/2,z-4.6,w,d,4.6)
  B(color,x,y+d/2,z,w,d,e-z)
  for s in [-1,1]:
   B(4,x+s*(a-.086),y-.04,z,.17,.15,e-z)
   B(4,x+s*(a+.22),y+d/2,e-.16,.17,d+.58,.19)
  if hip:
   # Shallow hipped roof with a short ridge and wide projecting eaves.
   run=max(0,(w-d)*.5)
   for s in [-1,1]:
    Y=y+d/2+s*(d/2+.37)
    F(15,(x-a-.39,Y,e),(x+a+.39,Y,e),(x+run,y+d/2,peak),(x-run,y+d/2,peak))
    X=x+s*(a+.39)
    F(15,(X,y-.37,e),(X,y+d+.37,e),(x+s*run,y+d/2,peak))
    B(4,x,Y,e-.18,w+.8,.18,.19)
  else:
   for Y in (y,y+d):
    F(color,(x-a,Y,e),(x+a,Y,e),(x,Y,peak))
   for s in [-1,1]:
    X=x+s*(a+.32)
    F(15,(x,y,peak),(x,y+d+.31,peak),(X,y+d+.31,e-.1),(X,y-.21,e-.1))
    L(4,(x,y,peak),(X,y-.21,e-.1),.121,None,4)
  t.chunk(x,y,1)
  for k in range(1,int((e-z)/.25)):B(16,x,y-.016,z+k*.25,w,.032,.02)
 def side(x,y,r,d,z,n,count,trim=4):
  frame(x,y,r,1)
  for f in range(n):
   for i in range(count):
    sash(x+d*(i+.5)/count,y,z+.68+3.29*f,.97,1.68,rng.choice([8,6,6,6,9]),trim)
 def home(x,y,w,d,z,e,peak,n=2,paint=2,hip=False,posts=3):
  shell(x,y,w,d,z,e,peak,color=paint,hip=hip)
  H=(e-z)/n
  for f in range(n):
   for j in [-1,0,1]:
    if not f and j==0:door(x,y,z)
    else:sash(x+j*w*.302,y,z+f*H+.72,1.04,1.67,rng.choice([6,8,9,6,6]))
  if not hip and peak-e>2.1:sash(x,y,e+.21,.85,1.23,6)
  if posts:porch(x,y,z,w-.19,1.96,H,posts)
  side(x,y-w/2,0,d,z,n,round(d/3.44))
  side(x+d,y+w/2,pi,d,z,n,round(d/3.44))
  side(x+d,y-w/2,pi/2,w,z,n,3)
  frame(x,y)
 # First block. The back corner and eave height in Q/R set the far
 # end of Yesler Hall. The long boarded elevation faces Cherry.
 x,y,e=cp(211)
 shell(x,y-6.13,12.26,23.72,-45.89,e,e+3.2,pi/2,18)
 for dx in [-3.31,0,3.31]:sash(x+dx,y-6.13,-45.14,1.09,2.51,6,2)
 frame(x,y,pi,1)
 for j in range(9):
  X=x+1.32+j*2.61
  if j in (1,7):door(X,y,-45.92)
  else:sash(X,y,-45.27,1.06,2.44,6 if j%3 else 8,2)
 for j in range(65):B(22,x+j*.365,y-.017,-45.89,.041,.043,4.06)
 # Measured parapet on the north row with stepped balconies.
 a,b,top=cp(224)
 def shop(x,y,w,d,z,h,paint,n,balcony=False,gable=False):
  if gable:shell(x+w/2,y,w,d,z,h-3.41,h,0,paint)
  else:
   frame(x,y)
   solid(x+w/2,y+d/2,w,d)
   B(22,x+w/2,y+d/2,z-4,w,d,4)
   B(paint,x+w/2,y+d/2,z,w,d,h-z-1.23)
   B(15,x+w/2,y+d/2,h-1.24,w,d,.18)
   B(paint,x+w/2,y+.06,h-1.38,w,.14,1.38)
   for dz,depth in [(-.16,.39),(-.43,.25),(-1.1,.19)]:B(4,x+w/2,y-.12,h+dz,w+.13,depth,.15)
  t.chunk(x,y,1)
  for k in [-1,1]:sash(x+w*(.5+.316*k),y,z+.41,w*.267,2.15,rng.choice([8,10,9,6]),4,True)
  door(x+w/2,y,z)
  if n==2:
   for i in range(3):sash(x+w*(i+.5)/3,y,z+4.21,1.11,1.93,6 if i!=1 else 9)
  porch(x+w/2,y,z,w,2.47,3.25,3,4,balcony,False)
  if balcony:
   for i in range(3):
    for s in [-1,1]:L(4,(x+w*i/3,y-2.4,z+3.29+.77*(s>0)),(x+w*(i+1)/3,y-2.4,z+3.29+.77*(s<0)),.072,None,4)
  side(x,y+d,-pi/2,d,z,n,3)
 shop(a,b,6.5,11.2,-45.48,top,1,2)
 shop(-249.63,-495,6.8,11.8,-44.1,-38.75,18,1)
 shop(-242.65,-495.08,8.59,12.4,-43.53,-36.26,2,1,True,True)
 shop(-276.62,-493.81,10.74,10.2,-46.03,-40.96,2,1)
 # Project the hanging boards over the sidewalk at the west corner.
 # Q and R place the top sign in front of the end of the awning.
 frame(-277.06,-495.74,-pi/2,1)
 for x,z,w,h,label in [(-277.06,-42.32,3.95,.78,'SPRING-BEDS.'),(-276.74,-43.19,3.21,.51,'UNDERTAKERS')]:
  sign(x,-495.74,z,w,h,label)
  B(22,x,-495.69,z+h*.5+.097,w+.24,.138,.1)
 frame(-277,-494)
 B(22,-277,-493.78,-42.63,.163,.15,1.28)
 B(22,-277,-495.6,-41.86,.17,4.77,.143)
 L(5,(-277,-497.81,-41.74),(-277,-493.69,-40.31),.035)
 B(22,-276.74,-493.68,-43.37,.16,.25,2.99)
 B(22,-276.74,-495.73,-42.88,.115,3.74,.116)
 B(22,-276.74,-497.4,-43.28,.089,.093,1.45)
 # The measured Second Street flue sits near the eastern edge of the roof.
 x,y,z=cp(244)
 home(x-8.26,y,9.61,8.96,-42.62,-35.74,-32.64,2,1,False,0)
 chimney(x,y,z)
 # The chimney above the hipped house fixes the southeast corner in Q and R.
 x,y,top=cp(175)
 home(x-6.72,y-2.63,13.33,10.9,-41.34,-33.97,-31.43,2,1,True,4)
 chimney(x,y,top,.74)
 # Bay window and two-storey gallery, upper Cherry.
 x,y,h=cp(266)
 w=16.04;z=h-8.04
 shell(x,y+w/2,w,10.6,z,h-.37,h+1.74,color=2,hip=True)
 for f in (0,1):
  for j in [-6.33,-4.12,3.2,6.1]:
   if j==6.1 and not f:door(x+j,y+w/2,z)
   else:sash(x+j,y+w/2,z+f*3.81+.62,1.16,2.24,8 if f==0 else 6)
 side(x,y,0,10.6,z,2,3)
 side(x+10.6,y+w,pi,10.6,z,2,3)
 side(x+10.6,y,pi/2,w,z,2,4)
 frame(x,y,-pi/2)
 B(4,x-w/2,y,h-.27,w,.26,.27)
 porch(x-3.01,y,z,6.19,2.34,3.74,3,4,True)
 B(4,x-3.01,y-1.1,h-.45,6.25,2.5,.21)
 # Three glazed facets of the projecting bay.
 for dx,dy,r,width in [(-8.28,-1.45,0,2.05),(-10.01,-.725,-pi/4,2.04),(-6.55,-.725,pi/4,2.04)]:
  X,Y=x+dy,y-dx
  frame(X,Y,-pi/2+r,1)
  B(2,X,Y+.082,z,width+.05,.2,7.75)
  for f in range(2):sash(X,Y,z+.62+f*3.83,width-.53,2.34,9 if not f else 6)
  for dz in [0,3.69,7.6]:B(4,X,Y-.086,z+dz,width+.27,.49,.19)
 frame(x,y)
 B(15,x-.8,y+8.28,h-.29,1.64,3.66,.22)
 t.block(x-.86,y+8.28,1.74,4.66)
 chimney(x+4,y+13,h+.95)
 # Cross-gabled house with a south porch and scalloped verge boards.
 x,y,h=cp(243)
 home(x,y,8.93,10.35,h-10.51,h-3.57,h,2,1,False,0)
 frame(x,y,-pi/2,1)
 for k in [-1,1]:
  for j in range(1,12):
   B(4,x+k*j*.39,y-.084,h-.308*j-.47,.131,.145,.32)
 frame(x,y)
 chimney(x+4.4,y+.67,h+1.23)
 shell(x+5.7,y-10.5,8.56,6.11,h-10.51,h-3.66,h-.48,0,2)
 for f in range(2):
  for i in [-1,0,1]:sash(x+5.7+i*2.71,y-10.5,h-9.91+f*3.41,1.07,1.82,8 if i*f else 6)
 porch(x+5.7,y-10.5,h-10.51,8.7,2.03,3.47,4,4,True)
 side(x+1.42,y-4.39,-pi/2,6.11,h-10.51,2,2)
 side(x+9.98,y-10.5,pi/2,6.11,h-10.51,2,2)
 # Gables in the wider panoramas. Only the specified ends of their
 # ridges are controlled. The hidden dimensions are approximate.
 for i,w,d,n,rise,H,paint in [(97,9,11,2,3.21,8.52,24),(12,10.2,11.5,1,3.6,7.46,2),
                             (214,9.4,11.6,1,3.29,6.29,1),(215,9.82,13,2,3.46,11.2,18)]:
  x,y,h=cp(i)
  home(x,y,w,d,h-H,h-rise,h,n,paint,False,3)
  chimney(x+d*.71,y+1.93,h+.43)
 # C. C. Terry. Its western cornice and shallow hip are particularly
 # legible across the bay. Use the control as the center of the crown.
 x,y,h=cp(301)
 home(x-5.71,y,14.6,11.42,h-11.53,h-2.38,h,2,2,True,5)
 # The downhill entrance needs a longer stair on this sloping lot.
 for i in range(4,14):
  B(16,x-7.8-.287*i,y,h-11.53-.18*(i+1),2.32,.3,.19)
 t.block(x-10.73,y,3.77,2.35)
 for s in [-1,1]:B(4,x+.845*s,y,h-.15,1.69,.41,.16)
 chimney(x+2.1,y+4.21,h-.36)
 # First church at Second, with the steep central needle seen in S.
 def church(i,w,d,z,e,ridge,spireBase):
  x,y,top=cp(i)
  front=x-1.72
  shell(front,y,w,d,z,e,ridge,color=2)
  frame(front,y,-pi/2)
  door(front,y,z)
  for k in (-1,1):
   sash(front+k*w*.334,y,z+1.14,1.36,3.97,8,1)
  for n in range(6):B(16,front,y-.25-.33*n,z-.163*(n+1),3.59,.35,.17)
  t.block(front,y-1.21,3.51,2.18)
  # Stepped archivolt around a recessed attic vent.
  for j in range(16):
   def arch(k,r):
    return front+r*cos(k*pi/16),y-.16,e+.41+r*sin(k*pi/16)
   L(4,arch(j,1.04),arch(j+1,1.04),.091,None,5)
   F(6,(front,y-.147,e+.41),arch(j,1),arch(j+1,1))
  for j in range(5):B(2,front,y-.197,e+.49+.147*j,1.88-.19*j,.082,.061)
  for k in [-1,1]:
   frame(x if k==-1 else front+d-1.72,y+k*w/2,0 if k==-1 else pi,1)
   X=x if k==-1 else front+d-1.72
   for j in range(5):
    u=X+j*(d-3.44)/4
    sash(u,y+k*w/2,z+1.71,1.31,3.49,8 if j%2 else 6)
    for a in (-1,1):L(4,(u+a*.8,y+k*w/2-.17,z+5.28),(u,y+k*w/2-.17,z+6.07),.081)
  frame(x,y)
  # Open bell chamber on a square plinth.
  b=1.56 if i==332 else 1.28
  B(2,x,y,ridge-2,2*b,2*b,spireBase-ridge+2)
  for level in (spireBase,spireBase+2.41):B(4,x,y,level-.19,b*2+.56,b*2+.56,.22)
  B(5,x,y,spireBase,b*1.88,b*1.88,2.29)
  for a in (-1,1):
   for v in [-1,0,1]:
    B(2,x+a*b,y+v*b,spireBase,.19,.2,2.32)
    B(2,x+v*b,y+a*b,spireBase,.19,.2,2.32)
  L(15,(x,y,spireBase+2.41),(x,y,top-.43),b*1.53,.096,8)
  L(14,(x,y,top-.57),(x,y,top),.064,.026)
  return x,y
 church(332,10.12,16.7,-38.94,-31.59,-27.46,-27.01)
 x,y,z=cp(262)
 L(4,(x,y,z-6.4),(x,y,z),.157,.021)
 B(2,x,y,z-5.72,.62,.54,2.36)
 church(333,14.31,20.3,-14.77,-6.34,.13,.85)
 # A second hipped roof just down the slope from the Baptist cupola.
 home(-108.31,-535.92,11.17,10.72,-27.54,-20.22,-18.08,2,24,True,3)
 t.rotate();t.chunk()
 # The narrower gables midway up the rise in R are seen end-on.
 for x,y,w,rise in [(-82,-518.11,7.4,3.84),(-57,-528.7,8.3,3.74),(-107,-476,8,3.21)]:
  z=land(x,y)+.64
  home(x,y,w,9,z,z+3.88,z+3.88+rise,1,1,False,0)
  chimney(x+6.15,y,z+4.18+rise)
 # Paling fences, hedges and gates. Follow the traced line of Cherry
 # independently of the local slope rather than using a flat strip.
 centerline=next(r['points'] for r in t.streets['roads'] if r['name']=='Cherry')
 def cy(x):return t.interp(x,centerline)
 for side,start,end,pale in [
  (1,-294,-274,0),(-1,-266,-235,1),(-1,-209.4,-187,1),
  (1,-211,-186,0),(1,-182,-163,1),(1,-159,-133,1),(-1,-180,-133,0),
  (1,-111,-92,1),(1,-87,-71,1),(-1,-111,-83,0),(-1,-72,-67,0),(1,-63,-38,0),
  (-1,-58,-38,1),(-1,-14,24,0),(1,-9,32,0)]:
  t.street.rail("Cherry",side,start,end,1 if pale else 22,"picket" if pale else "rail")
 # Dark winter fruit trees. Each crown grows from the ground at that lot.
 # Trunk, branch forks and fine twigs are independent of the view direction.
 def orchard(x,y,height,dense):
  h=land(x,y);frame(x,y,0,1)
  t.block(x,y,.29,.29)
  root=(x,y,h-.38)
  center=(x+rng.uniform(-.3,.3),y+.17,h+height*.39)
  L(39,root,center,.026*height,.108,6)
  for i in range(9):
   theta=i*2.4
   dist=rng.uniform(.11,.33)*height
   def grow(p,a,d,rise):return p[0]+d*cos(a),p[1]+d*sin(a),p[2]+rise
   b=grow(center,theta,dist*.54,height*rng.uniform(.11,.28))
   L(39,center,b,.09,.052,5)
   for sign in (-1,1):
    a=theta+sign*.66
    end=grow(b,a,dist*.62,height*rng.uniform(.11,.285))
    L(39,b,end,.056,.026,4)
    for k in range(4):
     u=grow(end,a+k*1.77,dist*rng.uniform(.25,.49),height*rng.uniform(.07,.17))
     L(39,end,u,.029,.007,3)
     if dense:
      # Sparse sprays and twig tips break up the silhouette. Use
      # a separate seed so small foliage edits do not move the branches.
      leaf=Random(1000*i+69*k+sign+int(x*100))
      for step in range(3):
       angle=a+k*1.77+step*2.09
       tip=grow(u,angle,leaf.uniform(.21,.57),leaf.uniform(.16,.56))
       F(39,grow(u,angle+.97,.031,0),grow(u,angle-.97,.031,0),tip)
       for n in range(8):
        phi=angle+n*2.397
        q=grow(tip,phi,leaf.uniform(.06,.39),leaf.uniform(-.27,.32))
        rad=leaf.uniform(.094,.243)
        F(leaf.choice([37,38,40]),grow(q,phi,rad,-rad*.46),
          grow(q,phi+2.09,rad,-rad*.48),grow(q,phi+4.19,rad,rad))
 for x,y,h in [(-232,-495,5.45),(-204,-515.5,5.26),(-190,-516,6.85),(-155,-491,6.9),
               (-168,-490,7.3),(-132,-521,5.5),(-112,-493,6.1),(-100,-487,4.5),
               (-69,-486,8.1),(-54,-492,7.4),(-53,-521,6.9),(-17,-494,7.65),
               (-90,-570,7.4),(-205,-456.6,5.3),(-167,-468,8.5),(-281,-473,6),(-211,-536,6.3)]:
  orchard(x,y,h,True)
 for x in range(-208,-133,11):
  orchard(x,cy(x)+11.71,rng.uniform(3.8,5.71),False)
 # Sloping boardwalks inside the line of the pickets.
 for a,b in [(-305,-233),(-211,-133),(-111,-36)]:
  for side in [-1,1]:
   # Keep the two projecting shopfronts clear.
   offset=6.41 if (a==-305 and side==1) or (a==-111 and side==-1) else 8.33
   t.street.walk('Cherry',side,a,b,1.33,offset)
 # Stacked boards along the southern margin, and the light farm wagon
 # suggested by the cart in Q. Parked off the line of the guide.
 x,y=-180.4,-511.95
 frame(x,y,0,1);t.block(x,y,4.9,1.41)
 for i in range(9):
  for j in range(4):
   B(16 if (i+j)%3 else 22,x+rng.uniform(-.27,.31),y+.329*(j-1.5),land(x,y)+i*.092+.23,4.7,.307,.084)
 def wagon(x,y):
  frame(x,y,0,1);t.block(x-.65,y,5.29,1.91)
  h=land(x,y);grade=(land(x+1,y)-land(x-1,y))/2
  for u,r in [(-.96,.54),(.95,.67)]:
   z=land(x+u,y)+r
   L(5,(x+u,y-1.01,z),(x+u,y+1.01,z),.077,None,5)
   for s in [-1,1]:
    Y=y+s*.91
    L(22,(x+u,Y-.14,z),(x+u,Y+.14,z),.13,None,8)
    def rim(k):return x+u+r*cos(k*pi/12),Y,z+r*sin(k*pi/12)
    for k in range(24):
     L(5,rim(k),rim(k+1),.052,None,4)
     if not k%2:L(16,(x+u,Y,z),rim(k),.038,None,4)
  B(22,x,y,h+.74,2.96,1.52,.19)
  for s in (-1,1):
   for i in range(3):
    B(18,x,y+s*.71,h+.96+i*.163,3.01,.071,.141)
    B(16,x+s*1.47,y,h+.96+i*.163,.065,1.43,.141)
   for i in [-1.16,0,1.16]:B(22,x+i,y+s*.763,h+.83,.096,.073,.7)
   L(22,(x-1.44,y+s*.54,h+.73),(x-3.4,y+s*.57,h-3.4*grade+.11),.059,None,4)
  B(16,x-.96,y,h+1.47,.47,1.66,.109)
 wagon(-248.4,-508.79)
 # Gates in the low paling line in front of the hipped house.
 for x in (-211.4,-209.4):
  y=t.street.edge("Cherry",-1,x)[1];z=land(x,y)
  frame(x,y,0,1)
  B(1,x,y,z-.18,.25,.25,1.62)
  L(4,(x,y,z+1.39),(x,y,z+1.65),.22,.029,4)
 t.rotate();t.chunk()

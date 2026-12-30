"""Cherry from Front to Fourth. Coordinates in the common university frame.
Q and R are the paired uphill views. T, AL and AV are used across the slope.
Dimensions between the surveyed controls are interpretations."""
from math import pi,cos,sin
from random import Random
from seattle.builders import methodist
from seattle import trees
from seattle import underpinning
from seattle.grades import grades

def replaced(x,y):
 return (-295<x<30 and -552<y<-437) or (x==-86 and y==-558)

levels=grades["cherry_street"]
profile=levels["profile"]
def surface(x,y,h,interp,blend):
 if x<=-305 or x>=155 or y<=-588 or y>=-348:return h
 grade=interp(x,profile)
 grade+=interp(y,levels["rise_north"]["profile"])*min(1,(x+305)/100)
 if x> -80:
  for a,b,w,d,depth in levels["hollows"]["rows"]:
   grade-=max(0,1-abs(x-a)/w)*max(0,1-abs(y-b)/d)*depth
 strength=min((x+305)/17,(155-x)/50,(y+588)/52,(-348-y)/44,1)
 # Preserve the earlier waterfront grade on the far side of Columbia.
 if x< -100 and y>-452:strength*=max(0,(-y-407)/45)
 return blend(h,grade,strength)

def build(t):
 B,F,L=t.box,t.face,t.pole
 land=t.land
 rng=Random(18800110)
 # The trees, boards and planks below follow the glass in one stream. A
 # rebuilt house draws its own panes and spends those of the one before it.
 panes=Random(1880)
 def spend(*rows):
  for n,k in rows:
   for _ in range(n):rng.choice(range(k))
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
  open=underpinning.daylight(*t.transform(x,y-.45),z,z+h)
  if not open:return
  z,h=open[0],open[1]-open[0]
  B(trim,x,y-.058,z-.09,w+.24,.15,h+.2)
  B(5,x,y-.146,z-.04,w+.09,.052,h+.09)
  v=y-.179
  F(lit,(x-w/2,v,z),(x+w/2,v,z),(x+w/2,v,z+h),(x-w/2,v,z+h),uv=True)
  for i in ([-.25,0,.25] if wide else [0]):B(28,x+w*i,v-.009,z,.045,.049,h)
  for i in ([.72] if wide else [.32,.65]):B(28,x,v-.012,z+h*i,w,.053,.043)
  B(trim,x,v+.04,z-.1,w+.39,.26,.095)
  B(trim,x,v+.06,z+h+.095,w+.35,.23,.082)
 def door(x,y,z,trim=4):
  z=underpinning.doorway(*t.transform(x,y-.45),z,2.74,99)[0]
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
 def side(x,y,r,d,z,n,count,trim=4,draw=rng):
  frame(x,y,r,1)
  for f in range(n):
   for i in range(count):
    sash(x+d*(i+.5)/count,y,z+.68+3.29*f,.97,1.68,draw.choice([8,6,6,6,9]),trim)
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
 def glaze():return panes.choice([8,6,6,6,9])
 def arched(x,y,z,w=.8,h=1.7,trim=4):
  # A sash with a round head.
  sash(x,y,z,w,h,glaze(),trim)
  B(trim,x,y-.04,z+h+.02,w+.24,.13,w*.3)
  def rim(k):return x+w/2*cos(k*pi/6),y-.19,z+h+w*.5*sin(k*pi/6)
  for k in range(6):F(6,(x,y-.19,z+h),rim(k),rim(k+1));L(trim,rim(k),rim(k+1),.05,None,4)
 def spot(x,y,r,u,v):return x+u*cos(r)-v*sin(r),y+u*sin(r)+v*cos(r)
 def flanks(x,y,r,w,d,rows,left=2,right=2,back=2,trim=4,wide=.95):
  # Sashes on the other three walls. Rows are [sill, height].
  for n,u,v,turn,length in [(right,w/2,0,pi/2,d),(left,-w/2,d,-pi/2,d),(back,w/2,d,pi,w)]:
   X,Y=spot(x,y,r,u,v);frame(X,Y,r+turn,1)
   for sill,high in rows:
    for i in range(n):sash(X+length*(i+.5)/n,Y,sill,wide,high,glaze(),trim)
 def crossed(x,y,z,w,n,high=.8,trim=4):
  # A balcony rail of saltires.
  for i in range(n+1):B(trim,x+w*(i/n-.5),y,z,.12,.12,high+.12)
  for h in (.05,high):B(trim,x,y,z+h,w,.08,.09)
  for i in range(n):
   for s in (-1,1):L(trim,(x+w*(i/n-.5),y,z+high/2-s*high*.42),(x+w*((i+1)/n-.5),y,z+high/2+s*high*.42),.065,None,4)
 # First block. The back corner and eave height in Q/R set the far
 # end of Yesler Hall. The long boarded elevation faces Cherry.
 x,y,e=cp(211)
 # R and Q show clapboards under a roof 8.7 m wide, as on the map of 1884,
 # and T its ridge.
 shell(x,y-4.35,8.7,23.72,-45.89,e,-38,pi/2,18)
 for dx in (-2.3,2.3):sash(x+dx,y-4.35,-44.6,1.09,2.2,6,2)
 frame(x,y,pi,1)
 for k in range(1,17):B(16,x+11.86,y-.016,-45.89+k*.25,23.7,.032,.02)
 for wx in (-277.8,-283,-288,-293.2):sash(2*x-wx,y,-44.55,.92,2.2,glaze(),2)
 door(2*x+273.6,y,-45.75)
 for k in (1,2):B(16,2*x+273.6,y-.1-.16*(3-k),-46.6,1.5,.32*(3-k),.85-.17*k)
 # A lean-to fills the lot behind.
 frame(x-11.86,y-8.7);solid(x-11.86,y-10.45,23.72,3.5)
 B(22,x-11.86,y-10.45,-49,23.72,3.5,3.11);B(18,x-11.86,y-10.45,-45.89,23.72,3.5,2.5)
 F(15,(x+.2,y-8.6,-42.3),(x-23.92,y-8.6,-42.3),(x-23.92,y-12.5,-43.45),(x+.2,y-12.5,-43.45))
 for wx in (x,x-23.72):F(18,(wx,y-8.7,-43.4),(wx,y-12.2,-43.4),(wx,y-8.7,-42.35))
 # Measured parapet on the north row with stepped balconies.
 a,b,top=cp(224)
 def shop(x,y,w,d,z,h,paint,n,balcony=False,gable=False,rng=panes):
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
  porch(x+w/2,y,z,w,2.47,3.25,3,4,False,False)
  if balcony:crossed(x+w/2,y-2.4,z+3.25,w,4)
  side(x,y+d,-pi/2,d,z,n,3,draw=rng)
 # One building of 20 m with one roof. R and Q show the west shoulder of its
 # stepped front, the taller part and a balcony along both. Point 224 is the
 # corner of the shoulder. The map of 1884 divides it into four shops.
 z,right=-45.3,-245.5
 mid=(a+right)/2;w=right-a
 shell(mid,b+.45,w,8.9,z,-40,-36,0,2)
 for l,m,h in [(a,-260.8,top),(-260.8,right,-36.15)]:
  c,n=(l+m)/2,m-l
  B(2,c,b+.06,-40.4,n,.14,h+40.4)
  B(2,c,b+.24,z,n,.5,-40.3-z)
  if l>a:B(2,l+.04,b+.7,-38.5,.08,1.3,h+38.5)
  for dz,depth in [(-.14,.5),(-.32,.3)]:B(4,c,b-.12,h+dz,n+.2,depth,.14)
  for k in range(int((h+40.4)/.25)):B(16,c,b-.016,-40.4+k*.25,n,.032,.02)
  for u in (l+.09,m-.09):B(4,u,b-.03,z,.17,.12,h-z-.3)
 B(4,-253.1,b-.03,-41.7,.12,.1,5.2)
 t.chunk(mid,b,1)
 for u in (-264.1,-262.3):sash(u,b,-41,.95,1.65,glaze())
 for u in (-257.8,-255.8,-254.2,-250.9,-248.2,-246.5):sash(u,b,-40.95,.98,2.4,glaze())
 for l,m in [(a,-261.5),(-261.5,-255.5),(-255.5,-250),(-250,right)]:
  c,n=(l+m)/2,m-l
  door(c,b,z)
  for k in (-1,1):sash(c+k*(n/4+.4),b,z+.5,n/2-1.15,2.1,panes.choice([8,10,9,6]),4,True)
 porch(mid,b,z,w,2.6,3.6,8,4,False,False)
 crossed(mid,b-2.5,z+3.6,w,8)
 for u in (a,right):
  for h in (.05,.8):B(4,u,b-1.3,z+3.6+h,.08,2.5,.09)
 flanks(mid,b+.45,0,w,8.9,[(-44.6,1.7)],3,0,5)
 frame(-260,b+5.3);chimney(-260,b+5.3,-35.75,.8)
 # A low shop, then a gabled one. Both have a railed balcony over the walk.
 shop(-245.45,-494.6,4.1,10,-44.4,-38.6,18,1,True)
 shop(-241.3,-494.7,7.4,12,-43.75,-35.45,2,2,True,True)
 # Coulter and Shillestad, one low storey behind a square front.
 x,y,z=-275.95,-494.3,-46.05
 shell(x,y+.4,6.9,7.9,z,-44.3,-41.1,0,22)
 B(2,x,y+.2,z,6.9,.46,-40.8-z)
 for k in range(1,21):B(16,x,y-.04,z+k*.25,6.9,.032,.02)
 for dz,depth in [(-.14,.5),(-.32,.3)]:B(4,x,y-.12,-40.65+dz,7.1,depth,.14)
 for k in (-1,1):B(4,x+k*3.36,y-.05,z,.17,.12,5.2)
 door(x+.3,y,z)
 for u in (-1.9,2.3):sash(x+u,y,z+.55,.8,1.9,glaze())
 porch(x,y,z,6.9,2.9,3.35,2,22,False,False)
 # Its boards hang over the sidewalk at the west corner. In R the lower
 # one also names Coulter & Shillestad, in Q only Shillestad.
 frame(-279.25,-495.85,-pi/2,1)
 for u,v,h,width,high,label in [(-279.35,-496.03,-42.2,3.05,.43,'SPRING-BEDS.'),(-279.35,-495.68,-43.23,2.15,.47,'UNDERTAKERS.')]:
  sign(-279.35+(-495.85-v),-495.95,h,width,high,label)
 # The house at the corner of Second. Its gable, higher than the shop, has a
 # long board across the roofs, and a balcony that turns the corner.
 x,y,z=-230.35,-494.5,-43.3
 shell(x,y,6.7,9,z,-36,-33.5,0,2)
 for u in (-1.8,1.8):sash(x+u,y,z+3.9,.95,1.9,glaze());sash(x+u,y,z+.55,1.3,2,glaze(),4,True)
 door(x,y,z);sash(x,y,-35.75,.7,1,6)
 porch(x+1.05,y,z,8.8,2.4,3.2,4,4,False,False)
 crossed(x+1.05,y-2.3,z+3.2,8.8,5)
 X,Y=spot(x,y,0,3.35,4);frame(X,Y,pi/2)
 porch(X,Y,z,8,2.25,3.2,3,4,False,False)
 crossed(X,Y-2.15,z+3.2,8,4)
 flanks(x,y,0,6.7,9,[(z+.7,1.7),(z+4,1.6)],2,3)
 frame(x,-490.2);chimney(x,-490.2,-32.1,.75)
 frame(-233.95,-492.2,-pi/2,1)
 sign(-233.95,-492.2,-34.6,6.3,.62,'PAPERS, GLASS, ETC.')
 for k in (-2.6,2.6):B(22,-233.95+k,-492.1,-36.4,.1,.1,2.1)
 spend((2,4),(6,5),(2,4),(3,5),(2,4),(6,5),(2,4),(6,5),(23,5))
 # The chimney above the hipped house fixes the southeast corner in Q and R.
 x,y,top=cp(175)
 home(x-6.72,y-2.63,13.33,10.9,-41.34,-34.05,-31.7,2,1,True,4)
 # R shows brackets under the eaves, a rail on the roof of the veranda and a
 # low wing toward Third.
 X,Y=x-6.72,y-2.63
 frame(X,Y,-pi/2,1)
 for k in range(5):
  for s in (-.13,.13):B(4,X+(k-2)*3.2+s,Y-.17,-34.75,.12,.3,.55)
 for h in (.08,.7):B(4,X,Y-1.86,-37.7+h,13.1,.09,.09)
 for k in range(44):B(4,X+(k-21.5)*.3,Y-1.86,-37.65,.06,.06,.66)
 for k in range(6):B(4,X+(k-2.5)*2.6,Y-1.86,-37.7,.15,.15,.95)
 shell(x+15.1,-519.6,4.8,11.4,-40.9,-37.3,-36.2,pi/2,1)
 for u in (-1.2,1.2):sash(x+15.1+u,-519.6,-40.1,.95,1.7,glaze())
 frame(x,y)
 chimney(x,y,top,.74)
 # Bay window and two-storey gallery, upper Cherry.
 x,y,h=cp(266)
 # R and Q agree on this front within half a metre. Round-headed sashes, a
 # bay of two storeys, an arcade below on the right and a narrow second bay
 # at the south corner. A veranda runs along the south side at the upper floor.
 w=15.3;z=-26.1;c=y+w/2
 shell(x,c,w,10.6,z,h-.37,h+1.74,color=2,hip=True)
 for f in (0,1):arched(x-4.9,c,z+f*3.85+.8,.9,1.75)
 for u in (2.6,6.6):sash(x+u,c,z+.55,1,2.2,glaze())
 door(x+4.7,c,z);arched(x+6.4,c,z+4.7,.9,1.7)
 side(x,y,0,10.6,z,2,3)
 side(x+10.6,y+w,pi,10.6,z,2,3)
 side(x+10.6,y,pi/2,w,z,2,4)
 frame(x,y,-pi/2)
 B(4,x-w/2,y,h-.27,w,.26,.27)
 for k in range(9):
  for s in (-.12,.12):B(4,x-w/2+(k-4)*1.8+s,y-.2,h-.85,.1,.36,.5)
 # Cresting along the eaves.
 for k in range(38):L(4,(x-w+.2+k*.4,y-.3,h-.05),(x-w+.2+k*.4,y-.3,h+.24),.05,.02,4)
 u=x-3.05
 porch(u,y,z,5.9,1.9,3.95,3,4,False,True)
 for i in range(3):
  def bow(k):return u+5.9*((i+.5)/3-.5)+.92*cos(k*pi/8),y-1.78,z+3.05+.62*sin(k*pi/8)
  for k in range(8):L(4,bow(k),bow(k+1),.08,None,4)
 # Three glazed facets of the bay, and the narrow one at the corner.
 for dx,dy,r,width in [(-8.9,-.95,0,1.5),(-10.1,-.475,-pi/4,1.34),(-7.7,-.475,pi/4,1.34)]:
  X,Y=x+dy,y-dx
  frame(X,Y,-pi/2+r,1)
  B(2,X,Y+.082,z,width+.05,.2,7.25)
  for f in range(2):
   for k in (-1,1) if not r else (0,):arched(X+k*.36,Y,z+.62+f*3.83,.54 if not r else .62,1.95)
  for dz in [0,3.69,7.1]:B(4,X,Y-.086,z+dz,width+.27,.4,.19)
 frame(x,y)
 B(15,x-.5,y+8.9,h-.45,1.1,3.3,.2)
 t.block(x-.5,y+8.9,1.1,3.3)
 B(2,x+1,y-.8,z,1.9,1.5,7.25);t.block(x+1,y-.8,1.9,1.5)
 for dz in (3.7,7.1):B(4,x+1,y-.8,z+dz,2.1,1.7,.18)
 B(15,x+1,y-.8,h-.5,2.3,1.9,.2)
 frame(x+.05,y-.8,-pi/2,1)
 for f in range(2):arched(x+.05,y-.8,z+.7+f*3.85,.62,2)
 frame(x+6,y)
 porch(x+6.1,y,z+4.4,7.9,2.5,3,3,4,False,True)
 frame(x,y)
 chimney(x+4,y+4.2,h+2.3);chimney(x+4,y+11.4,h+2.3)
 spend((31,5))
 # Cross-gabled house with a south porch and scalloped verge boards. Point
 # 243, solved 9 m farther east, would put it in Fourth. R, Q, T and AL
 # together place its west gable on the lot of 1884.
 x,y,z,h=-46.8,-484.2,-17.9,-6.9
 shell(x,y,8,8.8,z,-11.1,h)
 for f in (0,1):
  for u in (-2,1.4):sash(x+u,y,z+.75+3.4*f,1,1.8,glaze())
 sash(x,y,-9.9,.8,1.1,6)
 frame(x,y,-pi/2,1)
 for k in [-1,1]:
  for j in range(1,11):
   B(4,x+k*j*.39,y-.084,h-.4*j-.47,.131,.145,.32)
 X,Y=-42.4,-493
 shell(X,Y,8.8,9.2,z,-11.15,-7.25,0,2)
 for f in (0,1):
  for u in (-2.7,0,2.7):
   if f or u:sash(X+u,Y,z+.75+3.4*f,1,1.8,glaze())
 door(X,Y,z);sash(X,Y,-10.6,.85,1.3,6)
 porch(X,Y,z,8.8,2.6,3.35,3,4,True)
 # West and east walls beside the gable.
 for r,start,count in [(-pi/2,-488.4,1),(pi/2,-493,3)]:
  u=x if r<0 else X+4.4
  frame(u,start,r,1)
  for f in (0,1):
   for i in range(count):sash(u+(2.2 if count==1 else 1.4+3*i),start,z+.75+3.4*f,1,1.8,glaze())
 frame(-41.2,-483.9);chimney(-41.2,-483.9,-5.2)
 chimney(-41.6,-488.6,-5.7,.5)
 # S213 to S216 are in measured.py. Keep the glass draws of the four
 # houses that stood here before, for the one after them.
 for d,n in [(11,2),(11.5,1),(11.6,1),(13,2)]:
  for _ in range(3*n-1+2*n*round(d/3.44)+3*n):rng.choice(range(5))
 # C. C. Terry. Its western cornice and shallow hip are particularly
 # legible across the bay. Use the control as the center of the crown.
 # AV, of the 1860s, shows a Gothic cottage of one storey and an attic, white,
 # with finials and a veranda along the west side. T, AL and the print of 1878
 # show the same west gable, and the map of 1884 its outline. Point 301 is the
 # tip of that gable, solved 2.6 m too far south-west.
 z=-24.3
 x,y=-91,-577.9
 def finial(x,y,h):
  B(4,x,y,h-.5,.13,.13,.7);L(4,(x,y,h+.2),(x,y,h+1.15),.09,.02,4)
 shell(x,y,5.2,12,z,-19.6,-15.3)
 finial(x-.1,y,-15.3)
 arched(x,y,-19,.75,1.5)
 for u in (-1.35,1.35):sash(x+u,y,z+.5,.95,2.1,glaze())
 X,Y=-82.1,-566.6
 frame(X,Y)
 shell(X,Y,8,8.9,z,-19.6,-15,pi)
 finial(X,Y+.1,-15);arched(X,Y,-19,.75,1.5)
 for u in (-2.2,2.2):sash(X+u,Y,z+.5,.95,2.1,glaze())
 # The west wall under the veranda, and a small gable in the roof over it.
 frame(-86.1,-566.6,-pi/2,1)
 for u in (1.6,6.6):sash(-86.1+u,-566.6,z+.5,1,2.1,glaze())
 door(-86.1+4.2,-566.6,z)
 frame(-86.1,-573,-pi/2)
 F(2,(-87.5,-573,-19.7),(-84.7,-573,-19.7),(-86.1,-573,-16.4))
 for k in (-1,1):
  F(15,(-86.1,-573.25,-16.3),(-86.1,-569.4,-16.3),(-86.1+k*1.65,-572.6,-19.8),(-86.1+k*1.65,-573.25,-19.8))
  L(4,(-86.1,-573.2,-16.35),(-86.1+k*1.62,-573.2,-19.7),.1,None,4)
 finial(-86.1,-573.1,-16.3)
 sash(-86.1,-573,-18.9,.6,1.2,6)
 frame(-86.1,-570.9,-pi/2)
 porch(-86.1,-570.9,z,8.4,2,3.4,3,4,False,True)
 shell(-66.9,-575.3,4.7,12.2,z+.4,-20.9,-18.7,pi/2)
 for u in (-1.1,1.1):sash(-66.9+u,-575.3,z+1.1,.9,1.7,glaze())
 for r,u,v,length,n in [(0,-91,-580.5,12,3),(pi/2,-78.1,-572.9,6.3,2)]:
  frame(u,v,r,1)
  for i in range(n):sash(u+length*(i+.5)/n,v,z+.6,.95,1.9,glaze())
 frame(-81.5,-578);chimney(-81.5,-578,-13.7,.7);chimney(-82.1,-571.5,-13.5,.7)
 spend((23,5))
 # Baptist church above Cherry.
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
  # A half-round vent high in the gable, as in R.
  for j in range(16):
   def arch(k,r):
    return front+r*cos(k*pi/16),y-.16,e+1.25+r*sin(k*pi/16)
   L(4,arch(j,.86),arch(j+1,.86),.091,None,5)
   F(6,(front,y-.147,e+1.25),arch(j,.82),arch(j+1,.82))
  for j in range(4):B(2,front,y-.197,e+1.32+.15*j,1.5-.21*j,.082,.061)
  for k in [-1,1]:
   frame(x if k==-1 else front+d-1.72,y+k*w/2,0 if k==-1 else pi,1)
   X=x if k==-1 else front+d-1.72
   for j in range(5):
    u=X+j*(d-3.44)/4
    sash(u,y+k*w/2,z+1.71,1.31,3.49,8 if j%2 else 6)
    for a in (-1,1):L(4,(u+a*.8,y+k*w/2-.17,z+5.28),(u,y+k*w/2-.17,z+6.07),.081)
  frame(x,y)
  # R shows an open octagon of posts on a square plinth, under a wide low cap
  # with a rod. Point 333 is the top of the cap.
  b=1.5
  B(2,x,y,ridge-2,2*b,2*b,spireBase-ridge+2)
  B(4,x,y,spireBase-.12,b*2+.5,b*2+.5,.2)
  cap=spireBase+3.2
  L(5,(x,y,spireBase),(x,y,cap),.9,.9,8)
  for k in range(8):
   a=(k+.5)*pi/4
   L(2,(x+1.22*cos(a),y+1.22*sin(a),spireBase),(x+1.22*cos(a),y+1.22*sin(a),cap),.11,None,5)
  L(4,(x,y,cap-.2),(x,y,cap+.08),1.4,1.95,8)
  L(15,(x,y,cap+.08),(x,y,cap+.6),1.95,1.4,8)
  L(15,(x,y,cap+.6),(x,y,top),1.4,.12,8)
  L(14,(x,y,top-.05),(x,y,top+2),.05,.02)
  return x,y
 methodist_walk=methodist.build(t)
 church(333,10.8,24.2,-14.6,-5.5,.2,.5)
 frame(8,-544.2);chimney(8,-544.2,.3,.7)
 # The hipped house on the bank above Third, on its lot of 1884. R shows its
 # west front of two storeys with three windows above and the door on the right.
 x,y,z=-91,-536.5,-25.3
 shell(x,y,11.7,10,z,-17.7,-15.6,color=2,hip=True)
 for u in (-3.5,.1,3.7):sash(x+u,y,z+4.7,.95,1.85,glaze())
 for u in (-4.4,-2.4):sash(x+u,y,z+.9,.95,2.1,glaze())
 door(x-.4,y,z+.1)
 B(15,x-.4,y-.6,z+2.95,2.2,1.4,.14)
 for i in range(5):B(16,x-.4,y-.2-.3*i,z-.18*(i+.5),1.9,.32,.17)
 t.block(x-.4,y-.8,1.9,1.5)
 for h in (.95,.1):B(4,x+4,y-2.6,z+h,6.4,.09,.09)
 for k in range(22):B(4,x+.9+k*.3,y-2.6,z+.1,.06,.06,.86)
 B(22,x+4,y-1.3,z-1.6,6.4,2.7,1.58);t.block(x+4,y-1.3,6.4,2.7)
 flanks(x,y,-pi/2,11.7,10,[(z+.9,1.9),(z+4.7,1.8)],3,3,3)
 spend((23,5))
 t.rotate();t.chunk()
 # Paling fences, hedges and gates. Follow the traced line of Cherry
 # independently of the local slope rather than using a flat strip.
 centerline=next(r['points'] for r in t.streets['roads'] if r['name']=='Cherry')
 def cy(x):return t.interp(x,centerline)
 for side,start,end,pale in [
  (-1,-266,-235,1),(-1,-209.4,-187,1),
  (1,-211,-186,0),(1,-182,-163,1),(1,-159,-133,1),(-1,-180,-133,0),
  (1,-111,-92,1),(1,-87,-71,1),(-1,-104.5,-83,0),(-1,-72,-67,0),(1,-63,-38,0),
  (-1,-58,-38,1),(-1,-14,24,0),(1,-9,32,0)]:
  t.street.rail("Cherry",side,start,end,1 if pale else 22,"picket" if pale else "rail")
 # Dark winter fruit trees. Each crown grows from the ground at that lot.
 # Trunk, branch forks and fine twigs are independent of the view direction.
 def orchard(x,y,height,dense):
  height=trees.clear(x,y,height,.42*height+.5)
  # A tree without room shrinks to a twig, so that the draws stay in step.
  if not height:height=.1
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
          grow(q,phi+2.09,rad,-rad*.48),grow(q,phi+4.19,rad,rad),
          leaf=trees.leaf("fruit",x,y,phi*.37+step*.29+k*.13))
 for x,y,h in [(-203,-493.5,5.45),(-204,-515.5,5.26),(-190,-516,6.85),(-155,-491,6.9),
               (-168,-490,7.3),(-132,-521,5.5),(-101.5,-494,6.1),(-100,-487,4.5),
               (-69,-486,8.1),(-54,-492,7.4),(-53,-521,6.9),(-17,-494,7.65),
               (-97,-569,7.4),(-205,-456.6,5.3),(-167,-468,8.5),(-281,-473,6),(-211,-536,6.3)]:
  orchard(x,y,h,True)
 for x in range(-208,-133,11):
  orchard(x,cy(x)+11.71,rng.uniform(3.8,5.71),False)
 # Sloping boardwalks inside the line of the pickets.
 for a,b in [(-305,-233),(-211,-133),(-111,-36)]:
  for side in [-1,1]:
   # Keep the two projecting shopfronts clear.
   offset=5.5 if a==-305 and side==1 else 6.41 if a==-111 and side==-1 else 8.33
   t.street.walk('Cherry',side,a,b,1.33,offset)
 # Stacked boards along the southern margin, and the light farm wagon
 # suggested by the cart in Q. Parked between the roadway and the south walk.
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
 wagon(-248.4,-511.4)
 # Gates in the low paling line in front of the hipped house.
 for x in (-211.4,-209.4):
  y=t.street.edge("Cherry",-1,x)[1];z=land(x,y)
  frame(x,y,0,1)
  B(1,x,y,z-.18,.25,.25,1.62)
  L(4,(x,y,z+1.39),(x,y,z+1.65),.22,.029,4)
 t.rotate();t.chunk()
 return methodist_walk

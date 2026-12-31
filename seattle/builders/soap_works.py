"""S437, southeast Main & South Second. The corner assignment is provisional.
Dimensions in the local Pioneer Place frame. Glover supplies the silhouette
and opening pattern, not a survey. No change to the Viewfinder solution.
"""
from math import pi, sin, cos
import json
from seattle.paths import PUBLIC
from seattle.builders.pioneer_place import world,angle
from seattle.inventory import save_sites

west,north,length,width=111.8,-198.65,19.8,9.15
south=north-width
floor=-51.04
eave,ridge=floor+6.86,floor+8.05
stack=(west+1.28,south-1.24)
cap=-39.33
# Shed starts beyond the chimney and runs partway along the yard side.
parts=[(west+length/2,north-width/2,length,width),
       (west+7.54,south-1.68,9.92,3.36),(*stack,2.44,2.44)]
name="Main Street · probable Seattle Soap Factory"
def label_chimney():
 # Project the estimated cap through the cameras as cameras.json has them. No image picks.
 from math import tan,radians,exp
 from seattle.cameras import Camera,photos
 views={}
 tip=(*world(*stack),cap)
 for letter in ('AB','AR'):
  q,camera=photos[letter],Camera(letter)
  x,y,d=[float(v) for v in camera.axes@(camera.position*-1+tip)]
  k=2*d*tan(radians(q['fov'])/2)/exp(camera.correction[6])
  views[letter]=[.5+x/k,.5-y*q['aspect']/k]
 (PUBLIC/'survey/chimney.json').write_text(json.dumps(dict(tip=tip,views=views),indent=1)+'\n')
def register_site():
 label_chimney()
 save_sites([dict(id='S437',name=name,district='Main and South Second',
  stage='estimate',mesh='town',controls=[],views=['AB','AR'],walk='soap',
  parts=[[round(i,5) for i in (*world(u,v),w,d,angle)] for u,v,w,d in parts],
  source='https://www.loc.gov/item/75696660/',evidence='survey/Seattle-Soap-Factory.pdf',
  notes="Glover shows a tall chimney, two storeys and a low wing north of the Plummer home. Enoch & Heckson advertised at this intersection on April 1, 1878. By July 6 they had opened on Commercial Street. The southeast corner is inferred. AB and AR show the area through trees. Neither establishes the tenant or dimensions.")])
if __name__=='__main__':register_site()

def build(t,frame,register,barrier,glass,walks):
 B,F,L=t.box,t.face,t.pole
 z=floor
 t.fittings.begin("S437")
 for part,label in zip(parts,[name,'South wing','Masonry stack']):
  u,v,w,d=part
  register(*frame(u,v),w,d,label)
 x,y=frame(west,north)
 # Relative to NW corner, with the positive x axis along Main.
 def p(a,b,h):return (x+a,y+b,h)
 def box(m,a,b,h,w,d,c):B(m,*p(a,b,h),w,d,c)
 def rod(m,a,b,r):L(m,p(*a),p(*b),r,None,4)
 def detail(a,b):t.chunk(x+a,y+b,1)
 def shell(a,b,w,d,h,m):
  box(39,a,b,z-.29,w,d,.29)
  box(m,a,b,z,w,d,h-z)
  box(16,a,b,z-.12,w+.16,d+.16,.2)
  for k in [-1,1]:
   for i in range(8):
    box(39,a+(w-.39)*(i/7-.5),b+k*(d/2-.19),z-1.17,.245,.25,1.)
   for j in [-1,1]:box(4,a+k*w/2,b+j*d/2,z,.155,.155,h-z)
   for i in [-.25,0,.25]:box(39,a+k*(w/2-.16),b+i*d,z-1.17,.26,.26,1.)
 shell(length/2,-width/2,length,width,eave,2)
 shell(7.54,-width-1.68,9.92,3.36,z+3.12,24)
 # A shallow gable set behind the square western parapet.
 for a in (0,length):F(2,p(a,0,eave),p(a,-width,eave),p(a,-width/2,ridge))
 for s in [-1,1]:
  b=-width/2+s*(width/2+.29)
  F(15,p(0,-width/2,ridge),p(length+.31,-width/2,ridge),p(length+.31,b,eave-.075),p(0,b,eave-.075))
  box(4,length/2+.12,b,eave-.26,length+.38,.14,.205)
  box(16,length/2,b-s*.16,eave-.33,length,.245,.15)
  rod(4,(length+.28,-width/2,ridge),(length+.28,b,eave-.09),.112)
 box(16,length/2+.15,-width/2,ridge-.058,length+.36,.18,.128)
 box(2,.04,-width/2,eave-.11,.22,width+.18,ridge-eave+.34)
 for step,deep,high,m in [(-.32,.29,.085,16),(-.235,.34,.19,4),(-.045,.48,.12,4),(.075,.52,.054,19)]:
  box(m,.05-deep*.17,-width/2,ridge+.23+step,deep,width+.32+deep*.32,high)
 for s in [-1,1]:
  box(4,-.09,-width/2+s*(width/2-.04),z,.1,.22,7.03)
 # South lean-to, including the sloping end boards and flashing.
 for a in [2.58,12.5]:
  F(24,p(a,-width,z+3.12),p(a,-width,z+4.08),p(a,-width-3.36,z+3.12))
  rod(4,(a,-width,z+4.08),(a,-width-3.64,z+3.04),.09)
 F(15,p(2.54,-width,z+4.08),p(12.7,-width,z+4.08),p(12.7,-width-3.64,z+3.04),p(2.54,-width-3.64,z+3.04))
 box(16,7.62,-width-.05,z+4.03,10.18,.14,.16)
 box(4,7.62,-width-3.62,z+2.91,10.22,.115,.15)

 # Square battered flue. Corbelled lip surrounds a genuinely recessed mouth.
 x,y=frame(*stack)
 B(0,x,y,z-1.23,2.44,2.44,1.03)
 B(17,x,y,z-.2,2.34,2.34,1.39)
 B(17,x,y,z+1.19,2.42,2.42,.17)
 def ring(r,h):return [(x+i*r,y+j*r,h) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 def sleeve(a,b,m):
  for i in range(4):F(m,a[i-1],a[i],b[i],b[i-1])
 sleeve(ring(1.15,z+1.36),ring(.555,cap-2.35),17)
 B(17,x,y,cap-2.35,1.11,1.11,1.6)
 for dh,size,h in [(-2.47,1.25,.21),(-.8,1.2,.105),(-.695,1.32,.105)]:
  B(17,x,y,cap+dh,size,size,h)
 sleeve(ring(.708,cap-.59),ring(.708,cap),17)
 sleeve(ring(.708,cap),ring(.37,cap),16)
 sleeve(ring(.37,cap),ring(.37,cap-.59),5)
 F(5,*ring(.37,cap-.58))
 detail(0,0)
 for dh,w in [(-2.28,1.27),(-.59,1.44),(-.135,1.47)]:
  sleeve(ring(w/2,cap+dh),ring(w/2,cap+dh+.08),16 if dh==-.135 else 17)
 for side in (0,1):
  a=-pi/2 if side==0 else 0
  x,y=frame(stack[0]+1.17*sin(a),stack[1]-1.17*cos(a),a,1)
  B(16,x,y-.024,z+.035,.7,.094,.85)
  B(5,x,y-.083,z+.092,.56,.06,.707)
  for j in [.21,.67]:B(21,x,y-.124,z+j,.55,.053,.062)
  B(14,x+.13,y-.14,z+.42,.065,.065,.137)

 # Glazing and rough paired loading doors. Window count on the Main side
 # and the entire east elevation are conjectural. Keep the west face asymmetric.
 def sash(q,h,lit=False,w=.89,d=1.61):
  glass(x+q,y-.021,z+h,w,d,8 if lit else 6,4)
 def doors(q,w,h):
  B(5,x+q,y-.049,z,w+.2,.119,h+.08)
  B(4,x+q,y-.106,z+h,w+.44,.22,.16)
  B(16,x+q,y-.114,z+h+.16,w+.54,.26,.07)
  for s in [-1,1]:
   B(4,x+q+s*(w/2+.084),y-.092,z,.16,.18,h)
   B(12,x+q+s*w*.251,y-.127,z,w*.493,.07,h)
  detail(q,0)
  for i in range(1,16):
   B(16,x+q+w*(i/16-.5),y-.165,z,.014,.013,h)
  for s in [-1,1]:
   for level in (.22,h*.5,h-.23):
    B(13,x+q+s*w*.25,y-.185,z+level-.087,w*.479,.062,.174)
    B(5,x+q+s*w*.373,y-.225,z+level-.039,w*.27,.035,.078)
    B(5,x+q+s*w*.5,y-.226,z+level-.105,.05,.055,.21)
   for lo,hi in [(.3,h*.5-.084),(h*.5+.083,h-.31)]:
    rod(13,(q+s*w*.464,-.183,z+lo),(q+s*w*.044,-.183,z+hi),.086)
   B(14,x+q+s*.092,y-.241,z+1.08,.044,.057,.215)
  t.chunk()
 x,y=frame(west,north-width/2,-pi/2)
 for q in [-2.93,0,2.93]:sash(q,4.37,q==0,1,1.68)
 sash(-2.93,.99,False,.98,1.67)
 doors(.94,2.64,2.93)
 # A cart-height landing with two steps, clear of the boardwalk.
 barrier(x+.94,y-1.04,3.91,2.08)
 B(39,x+.94,y-.72,z-.25,3.8,1.44,.177)
 for i in range(7):B(23,x+.94,y-.12-i*.21,z-.087,3.9,.201,.094)
 for s in [-1,1]:B(39,x+.94+1.61*s,y-1.23,z-1,.21,.22,.79)
 for i in range(2):B(22,x+.94,y-1.62-.302*i,z-.308-.159*i,3.7,.31,.14)
 x,y=frame(west+length/2,north,pi)
 for i in range(7):
  q=(i-3)*2.77
  sash(q,4.35,i==1)
  sash(q,.97,i==5,.94,1.8)
 x,y=frame(west+length/2,south)
 for i in range(7):
  q=(i-3)*2.63
  sash(q,4.56,i==4,.79,1.54)
  if i>=5:sash(q,.94)
 x,y=frame(west+7.54,south-3.36)
 for i,q in enumerate([-3.66,1.23,3.55]):sash(q,.88,i==1,.8,1.34)
 doors(-1.48,1.6,2.35)
 barrier(x-1.48,y-.44,2.2,.88)
 for j in range(3):B(22,x-1.48,y-.15-j*.29,z-.17-.157*j,2.2,.29,.162)
 x,y=frame(west+length,south+width/2,pi/2)
 for q in [-2.64,0,2.64]:sash(q,4.37)
 for q in [-2.64,2.64]:sash(q,.9)
 doors(0,2.16,2.69)
 for i in range(2):B(22,x,y-.15-i*.29,z-.17-.17*i,2.6,.29,.17)
 for s in (-1,1):B(39,x+s*1.1,y-.24,z-.8,.18,.4,.63)
 barrier(x,y-.3,2.6,.6)
 t.fittings.end()
 # Short plank paths on the lot frontage meet the Jackson approach at -224.
 # At -205 the terrain changes grids. The southern piece is in peninsula.py.
 x,y=frame(0,0)
 for u0,u1,v0,v1,turn in [(105.84,107.52,-205,-197.55,127),(105.84,132,-197.55,-195.92,0)]:
  w,d=u1-u0,v1-v0
  h=-51.34
  walks.append([u0,u1,v0,v1,h])
  F(63,(*p(u0,v0,h),0,0,turn),(*p(u1,v0,h),255,0,turn),
       (*p(u1,v1,h),255,255,turn),(*p(u0,v1,h),0,255,turn))
  for s in [-1,1]:
   box(22,(u0+u1)/2+s*(w-.1)/2,(v0+v1)/2,h-.215,.1,d,.21)
   box(22,(u0+u1)/2,(v0+v1)/2+s*(d-.1)/2,h-.215,w,.1,.21)
 t.chunk()
 # A short stack of split wood, outside the working doors by the south wall.
 # This and the loose cooperage are interpretive yard details.
 from random import Random
 rng=Random(437)
 x,y=frame(125.12,-208.59,0,1)
 barrier(x+1.76,y,4.18,1.22)
 for a in [-.25,.25]:box(22,1.75,a,-51.7,4.3,.21,.39)
 for a in [-.29,3.79]:
  for b in [-.36,.36]:box(22,a,b,-51.7,.11,.13,1.63)
 for j in range(7):
  for i in range(17-j//3):
   a=.212*i+.056*(j%2)+.131*(j//3)
   h=-51.22+j*.172+rng.uniform(-.024,.024)
   r=rng.uniform(.089,.125)
   end=rng.uniform(-.61,-.42)
   L(39,p(a,end,h),p(a+.05,.49,h),r,r*.91,6)
   L(rng.choice([20,23,24]),p(a,end-.012,h),p(a,end+.014,h),r*.87,None,6)
 x,y=frame(west+1.13,south-3.49,0,1)
 barrier(x+.03,y-.19,1.66,1.27)
 for a,b,h,r in [(-.33,.06,.87,.34),(.41,-.01,.81,.32),(.07,-.55,.58,.226)]:
  Z=-51.65
  for lo,hi,rl,rh in [(0,.16,.83,.92),(.16,.5,.92,1),(.5,.84,1,.92),(.84,1,.92,.83)]:
   L(20,p(a,b,Z+h*lo),p(a,b,Z+h*hi),r*rl,r*rh,14)
  for j,k in [(.072,.91),(.251,.978),(.723,.985),(.903,.923)]:
   L(16,p(a,b,Z+j*h),p(a,b,Z+j*h+.039),k*r,None,14)
  L(23,p(a,b,Z+h),p(a,b,Z+h+.012),.764*r,None,14)
 t.chunk()

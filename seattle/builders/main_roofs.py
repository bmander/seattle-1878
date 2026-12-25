"""Two roof studies north of Main and a mapped dwelling west of South Second.
Roof corners follow fit_main_roofs.py. Wall faces and openings are interpretations.
"""
import json
from math import pi,sin,cos
from seattle.paths import PUBLIC
from seattle.builders.pioneer_place import world, angle
from seattle.inventory import save_sites
from seattle.grades import FLAT
from seattle import trees

N,E,W,A,B,C,D=json.loads((PUBLIC/'survey/main-roofs.json').read_text())['corners']
# Centre, width across the gable, ridge length, angle, peak and drip line.
# The north gable is the only measured end of the first structure.
sites=[
 ('S434','Main Street · pale north gable',N[0],N[1]-7.05,E[0]-W[0]-.48,13.62,0,N[2],E[2],1,
 'The pale triangle above the school roof in AB is a candidate for the gable under the trees in AR. Two upper openings are suggested in AB. The south end, windows and use are uncertain.'),
 ('S435','Main Street · long roof',(A[0]+B[0])/2,A[1],2*(C[1]-A[1])-.48,A[0]-B[0]-.48,pi/2,A[2],C[2],24,
 'The light ridge west of the pale gable in AB has a possible counterpart in AR. One continuous roof is assumed. The prints cannot resolve the number of occupancies or buildings below it.'),
 ('S436','South Second · old dwelling',78.14,-236.8,6.12,14.5,pi/2,-46.09,-48.06,2,
 'The west side of South Second has a dwelling here in 1884, marked D. (Old) in 1888. Glover depicts small buildings along this side in 1878. Its presence that year is tentative. AB and AR give context only.')]
def register_sites():
 rows=[]
 for sid,label,u,v,w,d,a,peak,e,wall,note in sites:
  part=[round(t,5) for t in [*world(u,v),w,d,angle+a]]
  rows.append(dict(id=sid,name=label,district='Main and South Second',stage='estimate',mesh='town',
    parts=[part],controls=[],views=['AB','AR'],walk='oldhouse' if sid=='S436' else 'mainroofs',
    source='https://www.loc.gov/item/75696660/',notes=note))
 save_sites(rows)
if __name__=='__main__':register_sites()

def build(t,frame,register,barrier,glass,entry,walks):
 box,face,rod=t.box,t.face,t.pole
 for sid,label,u,v,w,d,spin,h,e,wall,note in sites:
  tall=sid=='S434';long=sid=='S435'
  Z=-51.51 if sid=='S436' else -51.55
  z=Z+(.51 if tall else .37)
  x,y=frame(u,v,spin)
  register(x,y,w,d,label)
  # Pile foundation, dark floor beams, drop siding and vertical corner boards.
  box(39,x,y,z-.25,w+.06,d+.08,.26)
  box(wall,x,y,z,w,d,e-z)
  box(4 if not long else 16,x,y,z-.1,w+.12,d+.11,.18)
  for a in [-1,1]:
   X=x+a*(w/2+.24)
   face(15,(x,y-d/2-.24,h),(X,y-d/2-.24,e),(X,y+d/2+.24,e),(x,y+d/2+.24,h))
   box(4 if not long else 13,X,y,e-.135,.124,d+.51,.154)
   box(4,x+a*w/2,y,e-.24,.155,d,.19)
   Y=y+a*d/2
   face(wall,(x-w/2,Y,e),(x+w/2,Y,e),(x,Y,h))
   for j in (-1,1):
    box(4,x+j*w/2,Y,z,.15,.16,e-z)
    rod(4,(x,Y+.24*a,h),(x+j*(w/2+.24),Y+.24*a,e),.107,None,4)
    for i in range(6):
     box(39,x+j*(w/2-.15),y+(.5-i/5)*(d-.35),Z-.8,.245,.25,z-Z+.68)
   for i in (-.27,0,.27):box(39,x+i*w,Y-.15*a,Z-.8,.21,.24,z-Z+.68)
  box(16,x,y,h-.05,.151,d+.55,.115)
  # Short stacks behind the visible north slope, inferred.
  X=x+(.84 if tall else -.57);Y=y-d*.21
  box(17,X,Y,h-1.4,.48,.53,2.07)
  box(17,X,Y,h+.63,.58,.64,.14)
  box(5,X,Y,h+.772,.33,.38,.02)
  for side in range(4):
   # Front faces Main on the high gable and South Second on the old dwelling.
   a=spin+side*pi/2
   width,depth=(w,d) if side%2==0 else (d,w)
   x,y=frame(u+sin(a)*depth/2,v-cos(a)*depth/2,a)
   front=(side==3 if long else side==0)
   def window(q,H,W=.88,G=1.48,lit=False):
    glass(x+q,y-.025,H,W,G,8 if lit else 6,4)
   if tall:
    # North face is seen end-on in AB.
    positions=[-1.7,1.7] if side%2==0 else [-5.01,-2.42,.52,4.9]
    for i,q in enumerate(positions):
     window(q,z+.91,lit=side==0 and i==1)
     window(q,z+4.48,.92,1.64,side==1 and i==1)
    if side%2==0:
     box(4,x,y-.04,e+.2,.7,.12,.84)
     box(5,x,y-.112,e+.25,.56,.06,.72)
     for j in range(6):box(4,x,y-.153,e+.29+j*.12,.58,.055,.042)
   elif long:
    for q in ([-4.91,-2.41,2.47,4.93] if side%2 else [-1.64,1.64]):
     window(q,z+.79,.87,1.32,q==-4.91 and front)
     window(q,z+3.72,.82,1.23,q==1.64 and side==0)
   else:
    for q in ([-1.53,1.53] if side%2==0 else [-4.51,-.78,4.9]):
     window(q,z+.77,.81,1.34,front and q<0)
    if side%2==0:window(0,e-.41,.65,.94)
   if front:
    offset=0 if not long else .08
    entry(x+offset,y-.051,z,2.68 if tall else 2.49)
    barrier(x,y-.62,2.14,1.25)
    box(22,x,y-.42,z-.17,2.36,.92,.17)
    for j in range(2):
     box(16,x,y-1.03-j*.28,z-.32-.13*j,2.01,.29,.132)
    for sign in (-1,1):
     box(39,x+sign*.9,y-.74,Z-.48,.15,.16,z-Z+.36)
    # Hood on the main entrance. Fine returns stream at street range.
    if tall or long:
     t.chunk(x,y,1)
     H=z+(2.95 if tall else 2.76)
     face(15,(x-1.21,y,H+.44),(x+1.21,y,H+.44),(x+1.21,y-1.09,H),(x-1.21,y-1.09,H))
     box(4,x,y-1.08,H-.095,2.54,.124,.116)
     for s in [-1,1]:
      X=x+s*1.03
      rod(4,(X,y-.06,H-.8),(X,y-1.03,H),.083,None,4)
      rod(4,(X,y,H+.4),(X,y-1.1,H),.085,None,4)
 # Narrow board sidewalk on the north side of Main, after the 66 ft reserve.
 x,y=frame(0,0)
 walks.append([47,76,-177.25,-175.62,-51.36])
 face(63,(x+47,y-177.25,-51.36,0,0,0),(x+76,y-177.25,-51.36,255,0,0),
      (x+76,y-175.62,-51.36,255,255,0),(x+47,y-175.62,-51.36,0,255,0))
 for v in [-177.19,-175.68]:box(22,x+61.5,y+v,-51.64,29,.13,.27)
 for u in [47.05,75.95]:box(22,x+u,y-176.44,-51.61,.1,1.62,.25)
 # Short, discontinuous access paths. Leave the alley and street clear.
 for u,v,length in [(69.17,-173.81,.97),(56.48,-169.72,5.9)]:
  for i in range(round(length/.26)):
   box(23,x+u,y+v-.26*i,-51.57,1.51,.248,.096)
 # Rough screen along the back lots glimpsed below the pale returns.
 # Individual plants and fence lines are illustrative. Keep the lane open.
 from random import Random
 rng=Random(434)
 for U,V,H in [(74.94,-161.6,12.8),(47.44,-163.8,11.65),(64.41,-157.42,5.15),
               (51.1,-156.4,3.8),(56.74,-156.95,3.34),(59.67,-157.3,4.28),
               (61.91,-157.9,3.44),(67.11,-155.8,3.53),(70.36,-155.9,3.82),
               (73.24,-157.6,5.1),(49.61,-168.55,2.36),(62.54,-168.1,2.26),
               (65.73,-173,2.61),(73.67,-171.8,3.07)]:
  t.chunk()
  z=FLAT
  H=trees.clear(*t.transform(x+U,y+V),H,.4*H)
  if H>5:
   barrier(x+U,y+V,.35,.35)
   rod(39,(x+U,y+V,z-.53),(x+U+.16,y+V,z+H*.74),.019*H,.0045*H,7)
  for j in range(17):
   ang=j*2.399+V
   R=H*(.23 if H>5 else .31)*(1-j*j/385)*rng.uniform(.8,1.13)
   X,Y=x+U+cos(ang)*R,y+V+sin(ang)*R
   K=z+H*((.49+.028*j) if H>5 else (.14+.045*j))
   if H>5:
    rod(39,(x+U+.09,y+V,z+H*(.25+.018*j)),(X,Y,K),.078,.011,5)
   for i in range(6):
    a=i*1.04+ang
    w=H*rng.uniform(.12,.19)
    u=X+cos(a)*w*.44;v=Y+sin(a)*w*.44;k=K+rng.uniform(-.45,.45)*w
    dx=cos(a)*w;dy=sin(a)*w
    look=trees.look(j,trees.sort(x+U,y+V,H),x+U,y+V,True)
    if H:face(53,(u-dx,v-dy,k-w,0,0,look),(u+dx,v+dy,k-w,255,0,look),
            (u+dx,v+dy,k+w,255,255,look),(u-dx,v-dy,k+w,0,255,look))
 for a,b,v in [(49,55.42,-174.96),(57.67,63.8,-174.96),(48.92,63.7,-155.4),(65.7,74.9,-155.4)]:
  t.chunk(x+a,y+v,1)
  barrier(x+(a+b)/2,y+v,b-a,.105)
  n=round((b-a)/1.94)
  for j in range(n+1):
   box(39,x+a+(b-a)*j/n,y+v,-51.89,.133,.132,rng.uniform(1.33,1.48))
  for k in [.31,.84]:box(22,x+(a+b)/2,y+v-.053,FLAT+k,b-a,.084,.124)
 t.chunk()

"""Felker House and the south end of the Commercial walk.

Plan axes are east along Jackson and north along Commercial. Roof and
gallery dimensions come from fit_felker.py, rounded to centimetres.
The wing and the plank lean-to behind it follow AL and AQ, which agree on
their corners, with AP and the outline of the 1888 insurance sheet.
Only the west ridge tip and the outbuilding chimney are survey anchors.
"""
from math import pi,cos,sin,ceil
from random import Random
W,D,E,H,G,B,Y,A,O=11.10,7.55,2.24,8.41,5.15,1.77,18.50,6.25,.25
LEAN=4.21,7.83

def parts(peak,stack):
 u,v,z=peak
 a,b,h=stack
 return [(u+W/2,v,W,D),(u+W-A/2,v-Y/2,A,Y-D),(a-.23,b+3.68,*LEAN)]

def build(t,frame,register,barrier,cp):
 box,F,L=t.box,t.face,t.pole
 rng=Random(1853)
 peak,stack=cp(53),cp(51)
 u,v,ridge=peak
 z=ridge-H;g=ridge-G;top=ridge-E
 prof=parts(peak,stack)
 from seattle.builders import peninsula,king_street_1880 as king
 site=peninsula.landform(t,frame)
 x,y=frame(0,0)
 t.fittings.begin("S406")
 for (a,b,w,d),label in zip(prof,['Felker House','Felker House · rear wing','Felker House · plank lean-to']):
  register(x+a,y+b,w,d,label)
 # All positions below are relative to the west peak. The north wall
 # faces Jackson. The narrower wing shares the east clapboard wall.
 x,y=frame(u,v)
 def b(m,X,Y,Z,w,d,h,ao=25):box(m,x+X,y+Y,Z,w,d,h,ao)
 def point(X,Y,Z):return x+X,y+Y,Z
 def beam(m,p,q,r=.045):L(m,point(*p),point(*q),r,None,4)
 def wall(m,*points):F(m,*(point(*p) for p in points))
 def block(X,Y,w,d):barrier(x+X,y+Y,w,d)
 def lod(n):t.chunk(x,y,n)
 def stack_at(X,Y,Z,h,w):
  b(17,X,Y,Z,w,.85*w,h-Z-.075)
  for off,ext,ht in [(-.21,.042,.055),(-.145,.09,.082),(-.063,.12,.063)]:
   b(17,X,Y,h+off,w+ext,.85*w+ext,ht)
  b(5,X,Y,h+.002,w-.17,w*.85-.14,.012)
 # Gable with actual rakes, extended drip edges, boxed fascia, and returns.
 def roof(cx,cy,length,span,h,k,along_y=False,shed=False):
  def coord(i,j,z):return (cx+j,cy-i,z) if along_y else (cx+i,cy+j,z)
  def board(m,i,j,z,l,w,t):
   X,Y,_=coord(i,j,z);b(m,X,Y,z,w if along_y else l,l if along_y else w,t)
  a=length/2;d=span/2;trim=22 if shed else 4
  for end in [-a,a]:
   wall(22 if shed else 1,coord(end,-d,h-.16),coord(end,d,h-.16),coord(end,0,k))
  for sign in (-1,1):
   r=sign*(d+.18);lo=h-.10
   wall(15,coord(-a-O,r,lo),coord(a+O,r,lo),coord(a+O,0,k),coord(-a-O,0,k))
   board(trim,0,r,lo-.16,length+2*O,.12,.17)
   board(trim,0,r-sign*.115,lo-.212,length+2*O,.27,.075)
   for end in [-a-O,a+O]:
    wall(trim,coord(end,r,lo),coord(end,0,k),coord(end,0,k-.19),coord(end,r,lo-.19))
    beam(trim,coord(end,r,lo),coord(end,0,k),.052)
    board(trim,end*.955,r-sign*.25,lo-.21,.55,.57,.1)
   lod(1)
   board(trim,0,r+sign*.04,lo-.052,length+2*O,.11,.062)
   if not shed:
    for j in range(1,ceil(length/.47)):
     board(4,-a+j*.47,r-sign*.08,lo-.24,.073,.21,.091)
   lod(0)
  board(19,0,0,k-.023,length+2*O,.17,.059)
 for a,c,w,d in prof[:2]:
  X=a-u;T=c-v
  b(22,X,T,z-.63,w,d,.64)
  b(1,X,T,z,w,d,top-z)
  for sign in [-1,1]:
   b(2,X,T+sign*d/2,z+.04,w,.09,.16)
   for side in [-1,1]:b(4,X+side*(w/2-.04),T+sign*(d/2-.04),z,.155,.155,top-z)
 roof(W/2,0,W,D,top,ridge)
 # Extend the ell ridge into the south slope of the main roof.
 roof(W-A/2,(D/2-Y-.72)/2,Y-D/2-.72,A,top-.015,top+1.80,True)
 for X in [.52,W-.54]:stack_at(X,0,top+.54,ridge+1.01,.49)
 stack_at(W-1.28,-6.7,top-.21,top+1.85,.47)
 # Window coordinates are measured at the face. Three lights across each
 # sash, with offset lower rails, recessed dark reveals and a drip sill.
 def opening(face,off,line,base,width=.81,height=1.62,kind='sash',lit=6):
  side=face in 'EW'
  sign=1 if face in 'EN' else -1
  def P(q,r,h):
   return (line+sign*r,off+q,base+h) if side else (off+q,line+sign*r,base+h)
  def R(m,q,r,h,w,d,t):
   X,Y,Z=P(q,r,h);b(m,X,Y,Z,d if side else w,w if side else d,t)
  a=width/2
  R(5,0,.038,-.044,width+.13,.107,height+.088)
  if kind=='door':
   R(12,0,.094,0,width,.065,height)
   for i in (-1,1):
    for h,ht in [(.16,.48),(.79,.97)]:
     R(13,i*width*.233,.133,h,width*.373,.031,ht)
     R(12,i*width*.233,.155,h+.055,width*.373-.078,.025,ht-.11)
   R(14,-a+.105,.17,.85,.052,.08,.15)
   R(lit,0,.144,height-.29,width-.06,.044,.22)
   R(4,0,.167,height-.37,width,.071,.069)
   for p in (-.16,.16):R(4,p,.173,height-.3,.028,.042,.25)
  else:
   F(lit,*(point(*P(i,.098,h)) for i,h in [(-a,0),(a,0),(a,height),(-a,height)]),uv=True)
  lod(1)
  for i in [-1,1]:
   R(4,i*(a+.055),.105,-.09,.102,.145,height+.2)
   R(2,i*(a+.012),.146,0,.037,.088,height)
  R(2,0,.14,height,width+.26,.196,.112)
  R(4,0,.157,height+.112,width+.33,.217,.039)
  R(4,0,.165,-.078,width+.29,.277,.085)
  R(2,0,.111,-.159,width+.14,.133,.083)
  if kind!='door':
   for i in (-1,1):R(2,i*width/6,.133,0,.026,.039,height)
   for i in (.25,.5,.75):R(2,0,.14,height*i-.014,width,.05,.063 if i==.5 else .026)
  lod(0)
 # Four windows and a door above. Below there is a second, wider
 # dark opening at the bay beside the returning veranda.
 n=D/2
 for j in range(5):
  X=W*(.1+.2*j)
  if j==2:opening('N',X,n,z+.04,.99,2.58,'door',9)
  elif j==0:opening('N',X,n,z+.13,1.19,2.43,'door')
  else:opening('N',X,n,z+.94,.83,1.77,lit=[6,9,6,6,8][j])
  if j==2:opening('N',X,n,g+.03,.94,2.36,'door')
  else:opening('N',X,n,g+.49,.81,1.82,lit=[6,8,6,9,6][j])
 for face,line,centres in [('E',W,[-11.6,-7.2,-2.06,0,2.06]),('W',0,[-2.08,0,2.08]),('W',W-A,[-11.9,-7.4])]:
  for j,T in enumerate(centres):
   for level,base in enumerate([z+.94,g+.53]):
    if face=='E' and j==2 and level==0:
     opening(face,T,line,base,.69,.83)
     b(2,W+.095,T,base+.84,.094,.77,.82)
     continue
    opening(face,T,line,base,.77,1.65,lit=rng.choice([6,6,6,8,9]))
 opening('W',0,0,top+.26,.64,1.03)
 # AL shows the rear gable. Three of its four windows are shuttered.
 for X in (W-A+1.86,W-1.86):
  for Z in [z+.94,g+.53]:
   opening('S',X,n-Y,Z,.95,1.62,lit=rng.choice([6,8,6]))
   shut=Z>g or X>W-A/2
   for k in [-1,1]:b(16,X+k*(.245 if shut else .79),n-Y-(.2 if shut else .08),Z-.03,.47 if shut else .396,.06 if shut else .095,1.69)
 opening('S',W-A/2,n-Y,top+.12,.72,1.0)
 for k in [-1,1]:b(16,W-A/2+k*.62,n-Y-.08,top+.09,.35,.095,1.06)
 for X in (1.21,3.06):
  for Z in (z+.92,g+.54):opening('S',X,-n,Z,.75,1.61)
 # Two galleries on the north and west. Leave the boards open around
 # the corner. Only individual supports collide with the walker.
 decks=[]
 def deck(l,r,s,h,Z):
  decks.append([u+l,u+r,v+s,v+h,Z])
  b(22,(l+r)/2,(s+h)/2,Z-.18,r-l,h-s,.18)
 def gallery(l,r,s,h,turn):
  deck(l,r,s,h,z)
  b(4,(l+r)/2,(s+h)/2,g-.25,r-l,h-s,.25)
  for i in range(ceil((r-l if turn else h-s)/.17)):
   X=l+i*.17 if turn else (l+r)/2;T=(s+h)/2 if turn else s+i*.17
   b(16,X,T,z+.002,.013 if turn else r-l,h-s if turn else .013,.007)
  for j in range(1,26):
   X=l+j*(r-l)/26 if not turn else (l+r)/2
   T=s+j*(h-s)/26 if turn else (s+h)/2
   b(2,X,T,g-.334,r-l if turn else .071,.071 if turn else h-s,.104)
 gallery(-B,W,n,n+B,False)
 gallery(-B,0,-n,n,True)
 def post(X,T):
  b(4,X,T,z-1.22,.167,.167,g-z+1.03);block(X,T,.17,.17)
  for Z,d,h in [(z,.256,.54),(g-.53,.23,.22),(g-.38,.306,.09),(g-.318,.394,.068)]:
   b(2,X,T,Z,d,d,h)
 def rail(X,T,U,V,count):
  for Z,r in [(g+.135,.043),(g+.51,.025),(g+.903,.059)]:
   beam(4,(X,T,Z),(U,V,Z),r)
  for j in range(count+1):
   a=X+(U-X)*j/count;c=T+(V-T)*j/count
   b(4,a,c,g,.106,.106,.97)
   if j%2==0:
    b(2,a,c,g,.17,.17,1.04)
    b(4,a,c,g+1.035,.238,.238,.067)
    L(2,point(a,c,g+1.1),point(a,c,g+1.193),.16,.038,4)
   if j==count:break
   for bottom,high in [(.16,.89),(.89,.16)]:
    beam(4,(a,c,g+bottom),(a+(U-X)/count,c+(V-T)/count,g+high),.035)
 front=n+B-.089
 west=-B+.09
 for X in [west,W*.31,W*.65,W-.088]:post(X,front)
 for T in [n*.54,-.81,-n+.09]:post(west,T)
 rail(west,front,W,front,6);rail(west,-n,west,front,4)
 rail(W,front,W,n,1);rail(west,-n,0,-n,1)
 for X in (2.43,6.72,8.67):
  b(22,X,front,z-.93,.19,.19,.86)
 # Steps offset to pass the centre column in the photograph.
 for j in range(3):
  deck(3.91,5.49,n+B+.315*j,n+B+.315*(j+1),z-(j+1)*.206)
 t.fittings.end(exclude=(2,))  # Shed has a separate surveyed chimney.
 t.fittings.peak=peak
 # The lean-to behind the wing. Its roof falls to the west in two slopes.
 # The shingled part is high on the east. A lower strip has a board roof.
 a,c,w,d=prof[2];X=a-u;T=c-v
 foot=stack[2]-5.0
 west,east,south,north=X-w/2,X+w/2,T-d/2,T+d/2
 low,high=stack[2]-1.39,stack[2]-.17
 def lean(l,r,s,e,lo,hi,cover,reach):
  # A plank room with a single slope, low on the west.
  b(22,(l+r)/2,(s+e)/2,foot-2,r-l,e-s,lo-foot+2)
  for y0 in (s,e):wall(22,(l,y0,lo),(r,y0,lo),(r,y0,hi))
  wall(22,(r,s,lo),(r,e,lo),(r,e,hi),(r,s,hi))
  k=(hi-lo)/(r-l);L0,L1=l-reach,r+.06
  top0,top1=lo-k*reach+.05,hi+.06*k+.05
  wall(cover,(L0,s-.14,top0),(L1,s-.14,top1),(L1,e+.14,top1),(L0,e+.14,top0))
  for y0 in (s-.14,e+.14):wall(22,(L0,y0,top0-.1),(L1,y0,top1-.1),(L1,y0,top1),(L0,y0,top0))
  wall(22,(L0,s-.14,top0-.1),(L0,e+.14,top0-.1),(L0,e+.14,top0),(L0,s-.14,top0))
  lod(1)
  # Rough upright boards of uneven tone, and rows of shingles above, from AL.
  for n,(p0,p1,h0,h1) in enumerate((((l,s-.02),(r,s-.02),lo,hi),((r,e+.02),(l,e+.02),hi,lo),((l-.02,e),(l-.02,s),lo,lo),((r+.02,s),(r+.02,e),hi,hi))):
   P0,P1=point(*p0,h0),point(*p1,h1)
   king.boards(t,P0[:2],P1[:2],foot,h0,h1,[7,12],n)
  if cover==15:king.shingles(t,point(L0,e+.14,top0+.02),point(L0,s-.14,top0+.02),point(L1,s-.14,top1+.02),point(L1,e+.14,top1+.02),[12,24],.22)
  if cover==22:
   # Its long boards run down the slope.
   for j,ink in enumerate((21,17,24,19,15,22,18,25,20)):
    q0,q1=[s-.14+(e-s+.28)*q/9 for q in (j,j+1)]
    F(48,*((*point(X0,Y0,Z0+.02),u0,v0,ink) for X0,Y0,Z0,u0,v0 in ((L0,q0,top0,0,0),(L1,q0,top1,0,200),(L1,q1,top1,255,200),(L0,q1,top0,255,0))))
   for j in range(1,ceil((e-s)/.3)):wall(16,(L0,s+.3*j,top0+.012),(L1,s+.3*j,top1+.012),(L1,s+.3*j+.03,top1+.012),(L0,s+.3*j+.03,top0+.012))
  lod(0)
 lean(west,east,south,north,low,high,15,.05)
 lean(west-3.3,west,south+.3,south+4.75,low-1.36,low-.16,22,.2)
 block(west-1.65,south+2.52,3.3,4.45)
 stack_at(stack[0]-u,stack[1]-v,low+.3,stack[2],.387)
 for Q in [-1.9,1.9]:opening('E',T+Q,X+w/2,high-2.2,.64,1.04,lit=6)
 # AQ has a dark upright here that ends at -50.7.
 opening('W',north-1.5,X-w/2,foot+.62,.91,2.01,'door')
 lod(1)
 # Pickets, hinged gate and loose wood pile visible to camera left.
 def fence(a,c,l,r,h):
  length=abs(l-a)+abs(r-c)
  N=ceil(length/.139)
  for j in range(N+1):
   X=a+(l-a)*j/N;T=c+(r-c)*j/N
   big=j%14==0 or j==N
   w=.113 if big else .076
   high=h+(.14 if big else rng.uniform(-.032,.035))
   b(22,X,T,high-1.81,w,w,1.81)
   L(22,point(X,T,high),point(X,T,high+.136),.72*w,.007,4)
  for d in [.27,.93]:beam(22,(a,c,h-d),(l,r,h-d),.052)
  block((l+a)/2,(r+c)/2,abs(l-a)+.09,abs(r-c)+.09)
 frontFence=6.97
 fence(W+.19,n,W+.19,frontFence,z+.78)
 fence(W+.19,frontFence,W+6.51,frontFence,z+.71)
 fence(W+6.51,frontFence,W+6.51,-5.16,z+.69)
 fence(W+6.51,-6.47,W+6.51,-12.87,z+.69)
 fence(W+6.51,-12.87,W+.21,-12.87,z+.69)
 for Z in [z-.24,z+.14,z+.52]:
  b(22,W+6.5,-5.82,Z,.114,1.27,.084)
 for j in range(6):
  b(22,W+6.5,-5.3-.205*j,z-.52,.056,.07,1.29)
 block(W+6.5,-5.82,.12,1.27)
 # Slatted tree guard just in front of the pickets in Peiser.
 X,T=15.32,8.72
 for i in [-1,1]:
  for j in [-1,1]:b(4,X+.31*i,T+.21*j,z-1.17,.042,.042,1.62)
  for k in range(3):
   b(4,X,T+.235*i,z-.57+.325*k,.71,.049,.072)
   b(4,X+.33*i,T,z-.57+.325*k,.052,.45,.072)
 block(X,T,.68,.46)
 beam(39,(X,T,z-1.07),(X-.09,T+.03,z+3.35),.047)
 for j in range(6):
  beam(39,(X-.07,T,z+1.32+.32*j),(X+sin(j)*.56,T+cos(j)*.59,z+2.18+.24*j),.018)
 for k in range(10):
  for j in range(21-k):
   X=W+2.34;T=-8.25+(j+k*.5)*.167
   L(rng.choice([22,23,39]),point(X,T,z-.46+k*.139),point(X+rng.uniform(.73,1.14),T+.03,z-.46+k*.139),.087,.082,7)
 block(W+2.91,-6.56,1.13,3.55)
 # Laundry hung inside the back fence. Short, folded lengths along a sagging line.
 for X in (10.96,16.74):
  b(22,X,-11.8,z-.85,.079,.079,2.87)
  block(X,-11.8,.08,.08)
 def line(X):return -11.8,z+1.91-.19*sin(pi*(X-10.96)/5.78)
 for j in range(12):
  X=10.96+j*5.78/12
  beam(39,(X,*line(X)),(X+5.78/12,*line(X+5.78/12)),.013)
 for i in range(7):
  X=11.23+i*.77
  h=rng.uniform(.48,.89)
  def cloth(j,k):
   q=X+j*.087;T,Z=line(q)
   return q+.11*k,T+.039*sin(1.86*j+i)+.11*k,Z-k*(h+.05*sin(j*.89))
  for j in range(6):wall(4 if i%3 else 2,cloth(j,0),cloth(j+1,0),cloth(j+1,1),cloth(j,1))
 site.update(decks=decks,peak=peak,stack=stack)
 peninsula.build(t,frame,register,barrier,cp,site)
 return site

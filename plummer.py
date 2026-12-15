"""Jackson and Occidental. The 1884 footprint, Curtis 1250 and SPL 2211.
Run fit_plummer.py to regenerate dimensions and local plate metadata."""
from pathlib import Path
from math import ceil,sin,cos,pi
import json
fit=json.loads(Path('public/survey/plummer-fit.json').read_text())
Z=fit['level']
x,y,w,L,b,s,e,h,k,r,t1,t2,z,y1,y2,z2=fit['d']
a=x+L;c=a+b/2;n=y+w/2;m=y-w/2
north=-252.86
def parts():
 return [(x+L/2,y,L,w),(c,(s+north)/2,b,north-s),(133.62,-266.22,7.41,5.05)]

def build(t,frame,register,barrier,cp):
 X,Y=frame(0,0)
 def p(u,v,H):return X+u,Y+v,Z+H
 def box(M,u,v,H,W,D,d,ao=25):t.box(M,*p(u,v,H),W,D,d,ao)
 def face(M,*P):t.face(M,*[p(*A) for A in P])
 def rod(M,A,B,rad,end=None,N=5):t.pole(M,p(*A),p(*B),rad,end,N)
 def far():t.chunk(X,Y,0)
 def near():t.chunk(X+x,Y+y,1)
 def stop(u,v,W,D):barrier(X+u,Y+v,W,D)
 t.fittings.begin("S432")
 for (u,v,W,D),name in zip(parts(),['Plummer home','Plummer south wing','Plummer service building']):
  register(X+u,Y+v,W,D,name)
 far()
 for u,v,W,D in parts()[:2]:
  box(22,u,v,-.63,W-.05,D-.05,1.12)
  box(1,u,v,.48,W,D,e-.48)
  box(4,u,v,.37,W+.11,D+.11,.16)
  box(4,u,v,e-.22,W+.145,D+.145,.235)
  for i in (u-W/2,u+W/2):
   for j in (v-D/2,v+D/2):box(4,i,j,.41,.16,.16,e-.38)
 # Gables meet at a pair of valleys in the roof. Trim is separate from
 # the rakes and the pierced rail above each flat porch.
 for f in [s,north]:
  face(1,(a,f,e),(a+b,f,e),(c,f,h))
  f+=-.25 if f==s else .25
  for u in [a-.23,a+b+.23]:
   rod(4,(u,f,e),(c,f,h),.129,None,4)
  rod(17,(c,f,h),(c,f,h+.57),.046,.014)
 face(1,(x,m,e),(x,n,e),(x,y,h))
 for u in [a-.23,a+b+.23]:
  face(15,(u,s-.25,e),(u,north+.25,e),(c,north+.25,h),(c,s-.25,h))
 for v in [m-.24,n+.24]:
  face(15,(x-.23,v,e),(a,v,e),(c,y,h),(x-.23,y,h))
  rod(4,(x-.24,v,e),(x-.24,y,h),.143,None,4)
  box(4,(x+a)/2,v,e-.16,L+.43,.103,.18)
 rod(17,(x-.25,y,h),(x-.25,y,h+.52),.048,.009)
 for u,v,H in [(t1,y1,z),(t2,y2,z2)]:
  box(17,u,v,e,.68,.66,H-e-.23)
  for top,sz in [(H-.33,.76),(H-.18,.82),(H-.07,.89)]:
   box(17,u,v,top,sz,sz,.105)
  box(5,u,v,H+.034,.62,.6,.019)
 # West walls face -u. South walls face -v. All glazing has a dark reveal.
 def opening(U,V,base,width,height,side='w',shutter=False,door=False,lit=False):
  far()
  def panel(mat,depth,q,H,W,D,G):
   du,dv={'w':(-depth,q),'s':(q,-depth),'n':(q,depth),'e':(depth,q)}[side]
   box(mat,U+du,V+dv,base+H,*((D,W) if side in 'we' else (W,D)),G)
  panel(4,.041,0,-.105,width+.22,.086,height+.23)
  panel(5,.095,0,-.02,width+.061,.038,height+.075)
  if door:panel(13,.132,0,0,width,.05,height)
  else:
   def pt(i,j):
    du,dv={'w':(-.128,i),'s':(i,-.128),'n':(i,.128),'e':(.128,i)}[side]
    return p(U+du,V+dv,base+j)
   t.face(8 if lit else 6,pt(-width/2,0),pt(width/2,0),pt(width/2,height),pt(-width/2,height),uv=True)
  if shutter:
   for sideway in [-1,1]:
    q=sideway*(width*.75+.063)
    panel(28,.111,q,-.04,.49*width,.082,height+.09)
    near()
    for j in range(12):
     panel(28,.162,q,(j+.32)*height/12,.39*width,.04,.035)
  near()
  panel(4,.098,0,height+.083,width+.39,.19,.075)
  panel(4,.118,0,-.111,width+.34,.22,.085)
  if door:
   panel(6,.165,0,1.2,.77,.04,.79)
   for i in [-.22,.22]:panel(12,.168,i,.18,.32,.042,.83)
   panel(14,.202,.38,1.02,.095,.068,.083)
  else:
   panel(4,.151,0,0,.036,.047,height)
   for j in [.246,.5,.752]:panel(4,.151,0,j*height,width,.048,.065 if j==.5 else .028)
 for i in [-1,1]:
  opening(x,y+1.39*i,k+.97,.91,1.08,shutter=True)
  opening(c+i*1.45,s,k+.92,.93,1.1,'s',True)
 for i in [-2.28,.08,2.57]:opening(x,y+i,.55 if i>1 else 1.22,1.04,2.47 if i>1 else 1.75,door=i>1,lit=i<0)
 for u in [x+1.23,x+3.75]:
  opening(u,m,1.21,.95,1.77,'s',True,lit=u>x+2)
 for i in [-2.23,0,2.27]:opening(c+i,s,.58 if not i else 1.23,1.06,2.4 if not i else 1.71,'s',door=not i,lit=i>0)
 for u in (x+2.4,x+6.4):opening(u,n,1.2,1,1.73,'n')
 for v in (s+2.4,s+6.8,s+11.24):opening(a+b,v,1.19,.97,1.76,'e')
 # Projecting gallery with four chamfered posts and a balustrade.
 def gallery(U,V,W,D,west):
  far()
  stop(U,V,W,D)
  box(22,U,V,-.22,W,D,.69)
  box(4,U,V,.4,W+.09,D+.09,.13)
  box(1,U,V,k-.34,W+.12,D+.14,.34)
  box(4,U,V,k-.075,W+.24,D+.24,.116)
  box(4,U,V,k-.37,W+.215,D+.22,.087)
  box(15,U,V,k+.04,W+.045,D+.045,.038)
  def place(q,d=0):return (U-W/2+d,V+q) if west else (U+q,V-D/2+d)
  span=(D if west else W)-.22
  for j in range(4):
   u,v=place(span*(j/3-.5),.113)
   box(4,u,v,.49,.171,.171,k-.76)
   for H,radius,G in [(.54,.294,.31),(.85,.25,.069),(k-.58,.26,.16),(k-.44,.32,.085),(k,.155,.71)]:
    box(4,u,v,H,radius,radius,G)
  near()
  for H,R in [(k+.69,.052),(k+.18,.042),(1.47,.026),(1.95,.026),(2.41,.026),(2.89,.026)]:
   lo= -span/2 if H>k or not west else -span/2
   hi=span/2 if H>k or not west else span/6
   rod(4,(*place(lo),H),(*place(hi),H),R,None,4)
  # Repeating diagonal lattice panels and end rails.
  for j in range(3):
   for l in range(9):
    q=span*((j+l/9)/3-.5)
    rod(4,(*place(q,.036),k+.165),(*place(q+span/27,.036),k+.68),.029,None,4)
    rod(4,(*place(q,.036),k+.68),(*place(q+span/27,.036),k+.165),.029,None,4)
  for sign in [-1,1]:
   for H in [k+.18,k+.69]:
    rod(4,(*place(sign*span/2),H),(*place(sign*span/2,W if west else D),H),.044,None,4)
   for l in range(1,9):
    u,v=place(sign*span/2,l*(W if west else D)/9)
    box(4,u,v,k+.18,.045,.045,.51)
 gallery(x-r/2,y,r,w+.08,True)
 gallery(c-r/2,s-r/2,b+r,r,False)
 gallery(a-r/2,(m+s)/2,r,m-s,True)
 near()
 for i in range(3):
  box(23,x-r-.16-.285*i,y+2.57,.01,.32,1.57,.51-i*.154)
  box(23,c,s-r-.17-.24*i,.014,1.56,.25,.47-i*.15)
 t.fittings.end((2,))
 # Yard building on the Jackson edge of the lot.
 far()
 U,V,W,D=parts()[2]
 box(2,U,V,-.25,W,D,3.88)
 box(4,U,V,3.48,W+.22,D+.24,.16)
 for sign in (-1,1):
  face(15,(U-W/2-.18,V+D*.54*sign,3.64),(U+W/2+.18,V+D*.54*sign,3.64),(U+W/2+.18,V,4.94),(U-W/2-.18,V,4.94))
  A=U+W*.5*sign
  face(2,(A,V-D/2,3.6),(A,V+D/2,3.6),(A,V,4.94))
 opening(U-1.79,V-D/2,.32,1.03,2.23,'s',door=True)
 opening(U+1.17,V-D/2,1.07,.74,1.38,'s')
 far()

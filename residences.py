"""Street elevations for the Denny Hill walk. Coordinates in local metres.
Each Front has its origin on the wall, with x to the viewer's right and
positive depth toward the interior. Control indices match the photo viewer.
Only the documented corners/peaks and chimney caps are survey constraints.
"""
from math import sin,cos,atan2,pi,hypot,ceil

S,E,N,W=0,pi/2,pi,-pi/2

class Front:
 def __init__(self,t,x,y,a=0):
  self.t,self.x,self.y,self.a=t,x,y,a
  self.start()
 def start(self,l=0):
  self.t.rotate(self.x,self.y,self.a)
  self.t.chunk(self.x,self.y,l)
  return self
 def point(self,x,y,z,*uv):
  return self.x+x,self.y+y,z,*uv
 def xy(self,x,y):
  return self.x+x*cos(self.a)-y*sin(self.a),self.y+x*sin(self.a)+y*cos(self.a)
 def offset(self,x,y,a=0):
  return Front(self.t,*self.xy(x,y),self.a+a)
 def b(self,m,x,y,z,w,d,h,ao=25): self.t.box(m,*self.point(x,y,z),w,d,h,ao)
 def face(self,m,*pts,ao=26):self.t.face(m,*(self.point(*p) for p in pts),ao=ao)
 def line(self,m,p,q,r,r2=None,n=5):
  self.t.pole(m,self.point(*p),self.point(*q),r,r2,n)
 def block(self,x,y,w,d,record=False):
  self.t.block(self.x+x,self.y+y,w,d)
  if record:self.t.footprints.append([*self.xy(x,y),w,d,self.a])
 def arc(self,m,center,radius,section,n=15):
  x,y,z=center
  def p(j):return x+radius*cos(j*pi/n),y,z+radius*sin(j*pi/n)
  for j in range(n):self.line(m,p(j),p(j+1),section,None,5)
 def wall(self,w,z,e,paint,trim):
  # Sky occlusion below the soffit and a darker skirt just over the sill.
  self.start()
  h=e-z
  rows=[(z,16),(z+.39,24),(e-.69,28),(e-.22,15),(e,6)]
  for (p,s),(q,t) in zip(rows,rows[1:]):
   self.face(paint,(-w/2,0,p,0,0,s),(w/2,0,p,0,0,s),(w/2,0,q,0,0,t),(-w/2,0,q,0,0,t))
  self.b(22,0,.035,z-4,w,.085,4,13)
  self.start(1)
  self.b(trim,0,-.046,z-.105,w+.13,.117,.173)
  self.b(trim,0,-.074,z+.044,w+.16,.156,.048)
  for s in (-1,1):self.b(trim,s*(w/2-.06),-.034,z,.163,.103,h,21)
 def window(self,x,z,w=.81,h=1.84,lit=0,trim=4,sash=16,cols=2,rows=4,
            hood=True,arch='',shutters=False):
  # A permanent recessed pane plus streamed jambs, sash, sill and muntins.
  self.start()
  self.b(5,x,-.039,z-.076,w+.14,.12,h+.152,13)
  a=x-w/2;b=x+w/2
  seed=int(abs(self.x*57+self.y*193+x*362+z*131))%251
  m=47 if lit else 46
  def pane(u,v):return a+w*u,-.146,z+h*v,round(255*u),round(255*v),seed
  self.face(m,pane(0,0),pane(1,0),pane(1,1),pane(0,1))
  self.start(1)
  for s in (-1,1):
   u=x+s*(w+.127)*.5
   self.b(trim,u,-.119,z-.055,.124,.141,h+.122)
   self.b(sash,x+s*(w-.023)*.5,-.161,z,.049,.058,h)
  self.b(trim,x,-.14,z-.082,w+.41,.293,.089)
  self.b(trim,x,-.083,z-.19,w+.19,.121,.116,18)
  self.b(sash,x,-.161,z,w,.073,.049)
  self.b(sash,x,-.162,z+h/2-.033,w,.076,.073)
  if arch:
   # Separate glazing and mouldings above the rectangular sash.
   if arch=='round':
    def pt(j,r):return x+r*cos(pi*j/18),-.126,z+h+r*sin(pi*j/18)
    for j in range(18):self.face(46,(x,-.126,z+h),pt(j,w/2),pt(j+1,w/2))
    self.arc(trim,(x,-.121,z+h),w/2+.067,.074)
    self.arc(sash,(x,-.174,z+h),w/2,.037)
    self.line(sash,(x,-.164,z+h),(x,-.164,z+h+w*.5),.027)
    self.arc(trim,(x,-.159,z+h),w/2+.162,.042)
   else:
    tip=(x,-.139,z+h+w*.85)
    self.face(46,(a,-.139,z+h),(b,-.139,z+h),tip)
    for s in (-1,1):
     self.line(trim,(x+s*(w/2+.061),-.149,z+h),(x,-.149,tip[2]+.095),.075)
     self.line(sash,(x+s*w/2,-.176,z+h),tip,.033)
    self.line(sash,(x,-.174,z+h),tip,.021)
   self.b(sash,x,-.176,z+h-.027,w,.06,.054)
  else:
   self.b(trim,x,-.118,z+h,w+.27,.174,.131)
   if hood:
    self.b(trim,x,-.128,z+h+.124,w+.418,.283,.063)
    self.b(sash,x,-.179,z+h+.095,w+.334,.122,.026)
    for u in [a-.072,b+.072]:self.b(trim,u,-.176,z+h-.045,.108,.118,.159)
  self.start(2)
  for j in range(1,cols):self.b(sash,a+j*w/cols,-.168,z,.024,.041,h)
  for j in range(1,rows):
   if j*2!=rows:self.b(sash,x,-.168,z+j*h/rows,w,.041,.022)
  if shutters:
   for s in (-1,1):
    u=x+s*(w*.74+.16)
    self.b(28,u,-.074,z,w*.455,.098,h)
    for r in range(17):self.b(16,u,-.13,z+.06+r*(h-.14)/16,w*.371,.048,.041)
    for j in [0,.48,.96]:self.b(16,u,-.137,z+h*j,w*.45,.047,.086)
 def door(self,x,z,trim=4,glass=False):
  self.start()
  self.b(5,x,-.048,z,1.21,.128,2.53)
  self.start(1)
  self.b(12,x,-.137,z,1.025,.076,2.145)
  for s in [-1,1]:
   self.b(trim,x+.595*s,-.129,z,.147,.167,2.556)
   for a,h in [(.176,.61),(.912,1.067)]:
    self.b(13,x+.232*s,-.184,z+a,.391,.057,h)
    self.b(46 if a>.8 and glass else 12,x+.232*s,-.217,z+a+.044,.317,.024,h-.088)
  self.b(9,x,-.141,z+2.184,1.015,.031,.24)
  self.b(trim,x,-.147,z+2.444,1.46,.226,.141)
  self.b(trim,x,-.157,z+2.574,1.61,.29,.063)
  self.b(trim,x,-.144,z+2.129,1.13,.155,.062)
  self.b(14,x+.42,-.235,z+.91,.076,.028,.19)
  self.line(14,(x+.413,-.23,z+1.025),(x+.413,-.321,z+1.025),.041)
  self.b(20,x,-.181,z,1.36,.407,.053)
 def steps(self,x,y,z,w):
  self.start(1)
  h=z-self.t.land(*self.xy(x,y-.96))
  n=max(1,min(12,ceil(h/.189)))
  for j in range(n):
   base=z-(j+1)*h/n
   self.b(22,x,y-.152-.295*j,base-.196,w,.308,.196)
   self.b(20,x,y-.16-.295*j,base-.044,w+.07,.327,.047)
  self.block(x,y-n*.147,w,.295*n)
 def gallery(self,x,z,w,d,h,posts,trim=4,balcony=False,stairs=0,walkable=False):
  self.start()
  if not walkable:self.block(x,-d/2,w,d)
  self.b(22,x,-d/2,z-.218,w,d,.213)
  self.b(trim,x,-d,z-.191,w+.045,.139,.19)
  for j in range(posts+1):
   u=x+w*(j/posts-.5)
   if walkable:self.t.place['boxes'].append([*self.xy(u,-d+.12),.235,.235,self.a])
   self.b(16,u,-d+.122,z-3.75,.151,.172,3.76,14)
   self.b(trim,u,-d+.12,z,.126,.14,h)
  # Roof pitches away from the wall, except on the balcony.
  v=z+h
  back=v+(0 if balcony else .37)
  self.face(15,(x-w/2-.178,-d-.218,v),(x+w/2+.178,-d-.218,v),
            (x+w/2+.178,0,back),(x-w/2-.178,0,back))
  self.b(trim,x,-d-.148,v-.209,w+.34,.176,.213)
  for s in [-1,1]:
   X=x+s*(w/2+.144)
   self.face(trim,(X,-d-.21,v-.2),(X,-d-.21,v),(X,0,back),(X,0,back-.2))
  self.start(1)
  # Set the raised gallery on a ventilated board skirt.
  if not balcony:
   self.b(5,x,-d+.138,z-2.82,w,.097,2.603,13)
   for j in range(ceil(w/.17)):
    self.b(16,x-w/2+(j+.5)*w/ceil(w/.17),-d+.069,z-2.813,.121,.068,2.599,21)
  self.b(trim,x,-d-.239,v-.064,w+.46,.133,.065)
  self.b(16,x,-d-.176,v-.219,w+.41,.07,.056)
  for j in range(posts+1):
   u=x+w*(j/posts-.5)
   for H,D,l in [(0,.235,.23),(.21,.198,.43),(.64,.241,.079),(h-.53,.175,.25),(h-.33,.255,.13)]:
    self.b(trim,u,-d+.12,z+H,D,D,l)
   for s in (-1,1):
    if 0<=j+s<=posts:
     def pt(k):
      a=k*pi/16
      return u+s*(.66-.58*cos(a)),-d+.117,v-.81+.58*sin(a)
     for k in range(8):self.line(trim,pt(k),pt(k+1),.053,None,4)
     self.line(trim,(u+.071*s,-d+.117,v-.81),(u+.67*s,-d+.117,v-.217),.037)
  if balcony:
   for k in range(posts*2+1):self.b(trim,x+w*(k/posts/2-.5),-d+.092,v,.105,.113,1.06)
   for H,r in [(.097,.074),(.874,.101)]:
    self.b(trim,x,-d+.084,v+H,w+.083,.122,r)
    for s in (-1,1):self.b(trim,x+s*w/2,-d/2,v+H,.11,d,r)
   self.start(2)
   for k in range(1,posts*15):self.b(trim,x+w*(k/(posts*15)-.5),-d+.095,v+.11,.041,.057,.78)
   for s in (-1,1):
    for k in range(1,14):self.b(trim,x+s*w/2,-d*k/14,v+.11,.042,.044,.78)
  if not walkable:self.steps(stairs,-d,z,1.62 if not balcony else 2.06)
 def gable(self,w,e,r,trim,paint):
  self.start()
  self.face(paint,(-w/2,0,e),(w/2,0,e),(0,0,e+r))
  for s in (-1,1):
   x=s*(w/2+.318)
   self.face(trim,(0,-.265,e+r),(x,-.265,e-.131),(x,-.265,e-.307),(0,-.265,e+r-.172))
   self.start(1)
   self.line(trim,(0,-.29,e+r-.025),(x,-.29,e-.168),.041,None,4)
   self.b(trim,s*(w/2-.156),-.115,e-.192,.82,.37,.151)
   self.start()
 def bay(self,x,z,w,h,d,trim=16):
  # Three projecting glazed sides, sloped cheeks and a separate hood.
  self.start()
  self.block(x,-d/2,w,d)
  poly=[(x-w/2,0),(x-w*.26,-d),(x+w*.26,-d),(x+w/2,0)]
  for i,((a,b),(u,v)) in enumerate(zip(poly,poly[1:])):
   l=hypot(u-a,v-b);panel=self.offset((a+u)/2,(b+v)/2,atan2(v-b,u-a))
   panel.b(22,0,.026,z-3.46,l+.054,.08,3.01,15)
   panel.b(trim,0,.01,z-.49,l+.085,.14,h+.45)
   panel.b(5,0,-.06,z-.125,l,.12,.19)
   panel.b(1,0,-.082,z+.07,l-.235,.05,.275)
   panel.b(trim,0,-.089,z+h-.285,l+.104,.195,.227)
   panel.b(trim,0,-.151,z+h-.118,l+.263,.23,.102)
   panel.window(0,z+.614,l-.344,h-1.06,1 if i==1 else 0,trim,16,1,2,False)
   self.start()
   self.face(15,(a,b,z+h),(u,v,z+h),(x,0,z+h+.54))
 def flue(self,x,y,z):
  self.start()
  self.b(17,x,y,z-3.62,.512,.652,3.58)
  for k,w,h in [(-.49,.556,.068),(-.32,.598,.079),(-.23,.691,.15),(-.08,.565,.077)]:
   self.b(17,x,y,z+k,w,w+.14,h)
  self.b(5,x,y,z-.051,.339,.443,.051)

def shell(f,w,d,z,e,p,paint=2,trim=4,hip=False,brackets=False,falsefront=False):
 """Edges run around the perimeter. Return four independent elevations."""
 f.start()
 f.block(0,d/2,w,d,True)
 walls=[f,f.offset(w/2,d/2,E),f.offset(0,d,N),f.offset(-w/2,d/2,W)]
 for j,q in enumerate(walls):
  L=d if j%2 else w
  q.wall(L,z,e,paint,trim)
  if falsefront and j==0:continue
  if j%2 or hip:
   q.start()
   for m,off,deep,tall in [(trim,-.213,.46,.156),(16,-.073,.244,.087),(trim,-.089,.24,.068)]:
    q.b(m,0,off,e-tall-(.145 if m==16 else 0),L+.77,deep,tall)
   q.start(1)
   q.b(trim,0,-.433,e-.057,L+.935,.16,.083)
   q.b(trim,0,-.085,e-.388 if brackets else e-.291,L+.24,.188,.089)
   if brackets:
    n=max(4,round(L/1.9))
    for k in range(n+1):
     for x in [-.103,.103]:
      a=(L-.39)*(k/n-.5)+x
      q.b(trim,a,-.115,e-.459,.088,.198,.303)
      q.line(trim,(a,-.153,e-.425),(a,-.356,e-.167),.059,None,4)
  else:q.gable(w,e,p-e,trim,paint)
 f.start()
 for s in [-1,1]:
  X=s*(w/2+.342)
  if hip:
   y=d/2+s*(d/2+.34)
   run=max(0.,(d-w)*.5)
   f.face(15,(-abs(X),y,e),(abs(X),y,e),(0,d/2+s*run,p))
   f.face(15,(X,-.34,e),(X,d+.34,e),(0,d/2+run,p),(0,d/2-run,p))
  else:
   start=.04 if falsefront else -.265
   f.face(15,(0,start,p),(0,d+.265,p),(X,d+.265,e-.122),(X,start,e-.122))
   # Soffits close the reveal below each rake and the long overhang.
   f.face(16,(X,start,e-.14),(X,d+.26,e-.14),(s*w/2,d+.26,e-.14),(s*w/2,start,e-.14),ao=15)
   for Y,edge in ([(d,d+.264)] if falsefront else [(0,-.264),(d,d+.264)]):
    f.face(16,(0,Y,p-.133),(0,edge,p-.133),(X,edge,e-.258),(X,Y,e-.258),ao=14)
 if not hip:
  f.line(21,(0,.06 if falsefront else -.291,p),(0,d+.291,p),.061,None,5)
 return walls

def savery(t):
 # AA faces the south elevation. Corner controls are the outer eave,
 # about 35 cm proud of the siding. Recessing the wall matters at this scale.
 sw,se,ne=[t.CP[k] for k in (234,236,235)]
 nw=sw+ne-se
 mid=(sw+se)/2
 a=atan2(se[1]-sw[1],se[0]-sw[0]); e=mid[2]
 z=t.CP[189][2]
 w=hypot(*(se-sw)[:2])-.71
 d=hypot(*(ne-se)[:2])-.69
 t.mask=192
 f=Front(t,*mid[:2],a).offset(0,.36)
 # The eave control quadrangle has a slight shear. Keep the measured
 # corners and connect the four hip planes to a rectangular roof walk.
 f.block(0,d/2,w,d,True)
 walls=[f,f.offset(w/2,d/2,E),f.offset(0,d,N),f.offset(-w/2,d/2,W)]
 corners=[sw,se,ne,nw,sw]
 deck=[(*f.xy(x,d/2+y),e+1.43) for x,y in [(-1.82,-1.56),(1.82,-1.56),(1.82,1.56),(-1.82,1.56)]]
 for k,q in enumerate(walls):
  L=d if k%2 else w
  q.wall(L,z,e,3,16)
  t.rotate();t.chunk()
  p,r=corners[k:k+2]
  t.face(15,p,r,deck[(k+1)%4],deck[k])
  q.start()
  # Deep bracket cornice with a break around the central pediment.
  for lo,hi in ([(-L/2-.29,-.91),(.91,L/2+.29)] if k==0 else [(-L/2-.29,L/2+.29)]):
   for dz,tall,deep,m in [(-.64,.118,.19,16),(-.53,.36,.119,21),(-.21,.087,.325,16),(-.13,.137,.445,16),(-.043,.059,.51,4)]:
    q.b(m,(lo+hi)/2,-deep/2,e+dz,hi-lo,deep,tall)
   q.start(1)
   n=round((hi-lo-.25)/1.23)
   for j in range(n+1):
    for side in [-.079,.079]:
     u=lo+.14+side+(hi-lo-.28)*j/n
     q.b(16,u,-.148,e-.56,.08,.16,.35)
     q.line(16,(u,-.175,e-.503),(u,-.386,e-.14),.055,None,4)
   q.start()
  q.start(1)
  for j in range(round(L/.174)):q.b(16,-L/2+.092+j*.174,-.041,z-2.24,.079,.096,2.2,18)
 f.start()
 f.b(21,0,d/2,e+1.37,3.77,3.28,.094)
 for s in [-1,1]:
  for q,l in [(f.offset(0,d/2+s*1.6),3.77),(f.offset(s*1.85,d/2,E),3.21)]:
   q.start()
   q.b(16,0,0,e+2.038,l,.061,.078)
   q.start(1)
   for i in range(19):q.b(16,l*(i/18-.5),0,e+1.453,.038,.04,.603)
 f.flue(-1.72,d/2+.19,e+2.43)
 f.start()
 f.b(3,0,-.113,e-.696,1.864,.31,.761)
 for k in range(24):
  def p(i):return .938*cos(i*pi/24),-.283,e+.938*sin(i*pi/24)
  f.face(3,(0,-.283,e),p(k),p(k+1))
  f.face(16,p(k),p(k+1),(p(k+1)[0],.53,p(k+1)[2]),(p(k)[0],.53,p(k)[2]))
 f.arc(16,(0,-.31,e),.925,.112,22)
 f.arc(16,(0,-.371,e),.741,.04,22)
 f.line(16,(0,-.286,e+.125),(0,-.335,e+.125),.232,None,16)
 f.line(5,(0,-.344,e+.125),(0,-.365,e+.125),.145,None,16)
 f.door(-2.62,z,16,True)
 for k in [0,1]:
  f.window(2.66*k,z+.561,1.04,2.125,1-k,16,28,1,2)
  f.window((2*k-1)*2.66,z+4.167,1.039,1.635,k,16,28,1,2)
 f.offset(0,-.227).window(0,z+3.47,1.218,1.938,0,16,28,2,2,False,'round')
 f.gallery(0,z,w-.19,1.83,3.505,3,16,True,-2.62)
 # Lattice porch base and the side oriel projecting toward Second.
 f.start(1)
 for j in range(48):
  u=-3.87+j*.165
  f.b(16,u,-1.83,z-2.45,.11,.084,2.27,14)
 f.b(16,-1.24,-.276,z+1.27,.389,.349,.346)
 f.line(16,(-1.24,-.314,z+1.513),(-1.24,-.314,z+2.615),.018)
 side=walls[1]
 side.bay(1.63,z,3.235,3.47,1.075)
 for h in [0,1]:
  side.window(-2.77,z+.64+h*3.55,.99,1.938-.242*h,0,16,28,1,2)
  if h:side.window(1.63,z+4.15,.99,1.7,0,16,28,1,2)
 for q in walls[2:]:
  for j in [-1,0,1]:
   for k in range(2):q.window(j*2.81,z+.69+3.41*k,.902,1.796,abs(j+k)==2,16,28,1,2)
 # Keep the survey point on the plinth return.
 x,y,h=t.CP[189]
 t.rotate();t.chunk()
 t.box(16,x-4.012,y+.213,h-.225,8.024,.426,.225)
 rear=Front(t,-222.31,342.17,E)
 left,right,back,west=shell(rear,6.35,8.13,-17.28,-14.01,-12.58,1,16,True)
 left.gallery(0,-17.28,6.31,1.532,2.963,3,16)
 left.door(1.71,-17.28,16)
 left.window(-1.21,-16.57,.91,1.86,1,16)
 right.window(0,-16.57,.93,1.83,0,16)
 t.mask=0
 t.chunk()

def pike(t,width,rise):
 p,q=t.CP[310],t.CP[305]
 v=q-p;d=hypot(*v[:2]);z=-19.676
 f=Front(t,*p[:2],atan2(-v[0],v[1]))
 front,south,back,north=shell(f,width,d,z,p[2]-rise,p[2],3,4)
 # Narrow west gable and deep three-bay gallery as seen in V.
 f.gallery(0,z,width-.09,1.51,2.902,3,4,False,.05)
 f.door(0,z,4,True)
 for x in [-1.613,1.613]:f.window(x,z+.587,.677,1.764,x<0,4,16,2,6,False)
 f.window(0,z+3.859,.536,1.099,0,4,16,2,4,False,'point')
 north.window(-1.93,z+.812,.78,1.508,0,4,16,3,4,False)
 north.window(.896,z+.812,.78,1.508,1,4,16,3,4,False)
 for x in [-1.75,1.75]:south.window(x,z+.82,.795,1.63,x<0,4,16,3,4)
 f.flue(.31,4.12,p[2]+.67)
 # V shows a lower lean-to and a side entrance east of the ridge.
 annex=f.offset(0,d+.013)
 annex.block(0,1.86,width-.36,3.72,True)
 for sign in (-1,1):
  u=sign*(width/2-.18)
  side=annex.offset(u,1.86,sign*E)
  side.wall(3.72,z,z+2.538,1,4)
  side.face(1,(-1.86,0,z+2.536),(1.86,0,z+2.536),(-1.86*sign,0,z+3.361))
  side.window(0,z+.56,.714,1.469,0,4,16,3,4,False)
 annex.offset(0,3.72,N).wall(width-.36,z,z+2.537,1,4)
 annex.start()
 annex.face(15,(-width/2,0,z+3.4),(width/2,0,z+3.4),(width/2,4,z+2.51),(-width/2,4,z+2.51))

def gothic(t):
 # X shows a sharply pitched north gable on the right-angle wing.
 # The west lancet sits directly below 213. The three elevations use
 # one floor, and a low service wing projects beyond the back.
 x,y,p=t.CP[213];z=-17.878
 f=Front(t,x,y,W)
 w=6.03;d=10.434;e=p-3.723
 west,south,east,north=shell(f,w,d,z,e,p,1,4)
 for q in [west,east]:
  q.window(0,z+.782,.743,2.06,q is west,4,16,2,6,False)
  q.window(0,e+.015,.702,1.696,0,4,16,2,4,False,'point')
 west.door(1.784,z,4,True)
 west.steps(1.784,0,z,1.33)
 west.flue(-1.202,2.21,p+.498)
 south.window(-2.113,z+.69,.76,1.966,0,4,16,2,6)
 east.window(-1.634,z+.763,.746,1.967,0,4,16,2,6,False)
 north.window(-4.126,z+.75,.712,1.908,0,4,16,2,6,False)
 north.window(2.514,z+.737,.765,1.964,1,4,16,2,6,False)
 # Intersecting gable, no second front door on the north wall.
 wing=Front(t,x+6.018,y+5.184,N)
 face,side,_,other=shell(wing,5.221,5.02,z,e,p-.021,1,4)
 face.window(0,z+.781,.746,2.031,1,4,16,2,6,False)
 face.window(0,e+.013,.708,1.658,0,4,16,2,4,False,'point')
 for q in [face,west,east]:
  q.start(1)
  q.line(4,(0,-.297,p-.557),(0,-.297,p+.362),.043,None,5)
  q.line(4,(0,-.297,p-.622),(0,-.297,p-.941),.068,.019,6)
 # Lower woodshed.
 rear=Front(t,x+6.787,y-7.237,S)
 a,b,c,d=shell(rear,4.67,4.34,z-.277,z+2.46,z+3.993,1,4)
 a.door(0,z-.277)
 b.window(-.641,z+.318,.833,1.484,0,4,16,3,4,False)

def second(t):
 # Shallow hips and two full stories appear on the north faces in the
 # 1884 view down Second. Hold each measured chimney top in world space.
 for i,w,d,z,wall,rise,paint,trim in [
  (74,7.456,10.7,-20.137,6.522,1.438,2,4),
  (75,6.886,9.281,-20.968,6.409,1.069,1,16)]:
  x,y,p=t.CP[i]
  f=Front(t,x-d*.524,y,W)
  a,b,c,n=shell(f,w,d,z,z+wall,z+wall+rise,paint,trim,True,True)
  a.door(-2.143,z,trim,True)
  if i==74:
   a.gallery(0,z,w-.127,1.889,3.17,3,trim,False,-2.143)
  else:
   a.gallery(-2.143,z,2.657,1.67,2.94,1,trim,False,-2.143)
  for k in [0,1]:
   h=1.934-.146*k
   H=z+.661+3.27*k
   for j in [-1,0,1]:
    if k or j!=-1:a.window(2.143*j,H,.903,h,(k+j)%3==1,trim,16,1,2)
   for j in [-1,1]:
    n.window(j*d*.24,H,.887,h,j==1 and k==0,trim,16,2,4)
    b.window(j*d*.265,H,.889,h,j==-1 and k==1,trim,16,2,4)
    c.window(j*1.778,H,.835,h,0,trim)
  Front(t,x,y).flue(0,0,p)

def third(t):
 # The 303 peak is at the west end of the long ridge in X.
 x,y,p=t.CP[303]
 z=-16.574
 f=Front(t,x,y,W)
 w=7.244;d=13.01;e=-11.964
 west,south,east,north=shell(f,w,d,z,e,p,2,4)
 west.window(0,e+.032,.719,1.578,0,4,16,2,4,False)
 west.window(-1.645,z+.83,.831,1.871,0,4,16,2,6,shutters=True)
 west.door(1.039,z,4,True)
 west.steps(1.039,0,z,1.632)
 east.window(0,e+.067,.801,1.512,0,4,16)
 for j in [-1,1]:
  east.window(1.68*j,z+.786,.869,1.953,0,4,16)
 # A continuous shaded return and an independently roofed street wing.
 north.gallery(1.155,z,9.831,1.971,3.19,4,4,False,.935)
 north.door(.935,z,4,True)
 for j in [-2.471,3.941]:north.window(j,z+.729,.869,1.971,j<0,4,16)
 west.flue(.761,d*.57,p+.867)
 wing=Front(t,x-4.03,y-8.144,W)
 front,side,back,inner=shell(wing,6.518,12.842,z,e-.196,p-.467,2,4)
 front.window(0,e-.23,.84,1.6,0,4,16,2,4,False)
 front.bay(0,z,3.844,3.377,1.062,4)
 for k in [-4.19,-1.237,2.872]:side.window(k,z+.814,.842,1.937,k<0,4,16)
 inner.window(4.63,z+.817,.85,1.911,1,4,16)
 back.window(0,z+.88,.84,1.74,0,4,16)
 wing.flue(-.77,3.79,p+.157)
 # Enclose the gap between the street wing and the long house under a
 # lower roof. Only its recessed front is visible from across Third.
 link=Front(t,x+.045,y-4.2535,W)
 link.block(0,3.827,1.285,7.654,True)
 link.b(22,0,3.827,z-3.8,1.286,7.654,3.8,12)
 link.b(2,0,3.827,z,1.286,7.654,3.724,18)
 link.b(15,0,3.827,z+3.724,1.286,7.97,.12)
 link.b(4,0,-.09,z+3.576,1.286,.196,.15)
 link.window(0,z+.977,.671,1.546,0,4,16,2,4,False)

def upper_hill(t):
 # In Z the closest outbuilding presents a side slope to the lens.
 # The southern view in 12 shows the low attached wing. Fit a collar
 # chimney to 123 and leave the photographed roof ladder in place.
 x,y,p=t.CP[123]
 f=Front(t,x-4.26,y,W)
 z=5.785
 west,south,east,north=shell(f,6.125,8.52,z,9.744,p-.503,1,4)
 f.flue(0,4.26,p)
 f.start(1)
 for s in [-1,1]:
  u=4.979+s*.313
  f.line(22,(-3.52,u,9.682),(0,u,p-.403),.036)
 for j in range(13):
  a=(j+.2)/13
  f.line(20,(-3.52*(1-a),4.629,9.682+(p-10.085)*a),(-3.52*(1-a),5.329,9.682+(p-10.085)*a),.03)
 west.window(0,9.976,.803,1.321,0,4,16,2,4,False)
 west.door(-1.58,z,4,True)
 west.steps(-1.58,0,z,1.695)
 west.window(1.473,z+.739,.792,1.962,0,4,16)
 for j in [-1,1]:south.window(2.027*j,z+.771,.78,1.956,1,4,16,2,6)
 east.window(0,9.965,.789,1.401,0,4,16)
 a,b,c,d=shell(Front(t,x+4.01,y,N),3.92,3.217,5.77,8.643,10.261,24)
 b.window(0,6.52,.695,1.603,0,4,16)
 # Near chimney in the hilltop view U. In 12 this is a pale two-storey
 # hip with a nearly blank south wall, not a gable facing the observer.
 x,y,p=t.CP[190]
 z=.174
 f=Front(t,x,y-5.446,S)
 south,east,north,west=shell(f,8.763,10.56,z,6.862,8.837,2,4,True,True)
 f.flue(0,5.446,p)
 west.gallery(0,z,9.766,1.913,3.168,3,4,False,-2.884)
 west.door(-2.884,z)
 for j in [0,1]:
  south.window((j-.5)*4.15,z+.728,.89,1.932,0,4)
  for k in [-1,0,1]:
   if j or k!=-1:west.window(k*2.884,z+.688+j*3.27,.863,1.928,k==1,4,16,2,4)
   if k!=0:
    north.window(k*1.596,z+.604+j*3.306,.855,1.906,k==1-j,4,16,2,4)
    east.window(k*2.294,z+.641+j*3.306,.868,1.92,0,4,16,2,4)
 north.door(.018,z,4,True)
 north.steps(.018,0,z,1.36)

def white(t,w,rise):
 x,y,p=t.CP[311];z=-16.315
 q=Front(t,x,y,N)
 a,b,c,d=shell(q,w,10.56,z,p-rise,p,3,4)
 # The pair of sash openings in W sits left of center on both floors.
 for k in range(2):
  for i in [-1.269,.486]:a.window(i,z+.727+2.763*k,.756,1.629,k==0 and i<0,4,16,3,4,False)
  for i in [-2.51,1.311]:b.window(i,z+.641+2.70*k,.713,1.55,0,4,16,3,4,False)
  c.window(-1.525,z+.663+2.72*k,.79,1.633,k==1,4,16)
 a.door(1.978,z,4);a.steps(1.978,0,z,1.325)
 c.door(1.361,z,4);c.steps(1.361,0,z,1.466)
 a.flue(.037,4.762,p+.714)

def build(t,fits):
 savery(t)
 pike(t,*fits['pike'])
 gothic(t)
 second(t)
 third(t)
 upper_hill(t)
 white(t,*fits['white'])
 t.rotate();t.chunk()

def upper_front(t,corners,z,e):
 ne,nw,sw,se=corners
 def wall(A,B):
  return Front(t,*((A+B)*.5)[:2],atan2(B[1]-A[1],B[0]-A[0]))
 for j,(a,b) in enumerate([(ne,nw),(nw,sw),(sw,se),(se,ne)]):
  q=wall(a,b);l=hypot(*(b-a)[:2])
  q.b(4,0,-.237,e-.13,l+.65,.416,.118)
  q.b(1,0,-.106,e-.519,l+.27,.187,.113)
  for s in [-1,1]:
   q.b(4,s*(l/2-.1),-.051,z,.191,.127,e-z-.22)
  if j==1:
   q.gallery(0,z,l-.23,1.755,3.114,3,4,False,-2.753)
   q.door(-2.753,z,4,True)
   q.bay(1.967,z,3.325,3.014,.79,4)
  for k in (0,1):
   for n,x in enumerate(([-1.712,.346] if j==0 else [-2.753,-.376,2.371] if j==1 else [-2.41,2.41])):
    if j==1 and not k:continue
    q.window(x,z+.7+k*3.176,.84,1.736,k==n,4,16,1,2,True)
 q=wall(ne,nw)
 q.start(1)
 for dx in [-.275,.275]:
  q.line(22,(dx,-.156,e+.048),(dx,3.99,e+2.16),.04,None,5)
 for j in range(12):
  q.line(20,(-.296,-.11+j*.36,e+.088+j*.183),(.296,-.11+j*.36,e+.088+j*.183),.032,None,4)
 t.rotate();t.chunk()

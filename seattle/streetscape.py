"""Street reservations and roadside carpentry, in survey metres.

The Sanborn picks stay in 'points'. The estimated 1878 axes are stored
separately so the historic tile registration and the guide remain intact.
"""
from math import hypot,ceil,cos,sin
from random import Random
from seattle.builders.fences import book
from seattle.owners import drawn
from seattle import trees
from seattle.pike_valley import NO_FENCE

HALF=33*.3048
WALK=HALF-1.47
THIRD_WALK=[(196,216,WALK-1.3,WALK-1.3),(216,222,WALK-1.3,WALK),(222,302,WALK,WALK)]

def reserve(roads):
 for r in roads:
  name=r['name']
  r['halfWidth']=HALF
  line=[list(p) for p in r['points']]
  # The later sheet wanders across the porch lines at the sheet join.
  # Straighten these few blocks within the clear space between solved houses.
  # The west edge is cropped at Union. Project the 1884 east lot line
  # (about five metres west of 313) out by 33 ft to recover the centre.
  if name=='Front':line[2][0]=-308.79
  if name=='Union':line[0][0]=-308.79
  if name=='Second':
   for i,x in [(1,-208.8),(2,-210.10),(3,-210.8)]:line[i][0]=x
  if name=='Third':
   line[3][0]=-114.6
   line.insert(4,[-111.51,112.])
  if name=='Pike':
   line[1][1]=313.4
  r['axis']=line
  r['edges']=[offset(line,side*HALF) for side in (-1,1)]

def offset(line,d):
 normals=[]
 for (x,y),(u,v) in zip(line,line[1:]):
  L=hypot(u-x,v-y); normals.append(((y-v)/L,(u-x)/L))
 result=[]
 for i,(x,y) in enumerate(line):
  a,b=normals[max(0,i-1)];c,e=normals[min(i,len(normals)-1)]
  m=d/(1+a*c+b*e)
  result.append([x+(a+c)*m,y+(b+e)*m])
 return result

class Streets:
 def __init__(self,t):
  self.t=t
  self.roads={r['name']:r for r in t.streets['roads']}
  self.walks=[];self.fences=[];self.paths={}
  self.rng=Random(187866)
 def edge(self,name,side,station,d=HALF):
  # The five avenues are traced southward. Positive offsets are east
  # of an avenue or north of a cross street.
  vertical=name in ('Front','Second','Third','Fourth','Fifth')
  key=name,side,d
  if key not in self.paths:
   r=self.roads[name]
   pts=offset(r['axis'],side*d)
   self.paths[key]=sorted([[y,x] if vertical else [x,y] for x,y in pts])
  q=self.t.interp(station,self.paths[key])
  return (q,station) if vertical else (station,q)
 def rail(self,name,side,start,end,paint=2,style='picket',height=1.16):
  # Split at survey bends. Track each section independently for collisions.
  self.edge(name,side,start)
  stations=[start]+[u for u,v in self.paths[name,side,HALF] if start<u<end]+[end]
  # A photograph contradicts these. Spend their random numbers and move on.
  gone=any((name,side,start,end)==(q['street'],q['side'],q['from'],q['to']) for q in book()['instead'])
  for a,b in zip(stations,stations[1:]):
   p=self.edge(name,side,a);q=self.edge(name,side,b)
   if gone:
    l=hypot(q[0]-p[0],q[1]-p[1]);n=max(1,ceil(l/2.14))
    if style=='picket':
     for k in range(n*(max(1,round(l/n/.209))-1)):self.rng.random()
    continue
   for r,s in self.free(*p,*q):self.fences.append([name,side,*r,*s])
   self.panel(*p,*q,paint,style,height)
 def taken(self,x,y,u,v):
  # The panels of a fence, 2 m each, that would stand in a house.
  n=max(1,ceil(hypot(u-x,v-y)/2.14))
  return n,{j for j in range(n) for f in (.2,.8) if trees.room(x+(u-x)*(j+f)/n,y+(v-y)*(j+f)/n)==0}
 def free(self,x,y,u,v):
  # The stretches of a fence outside the houses.
  n,taken=self.taken(x,y,u,v);runs=[]
  for j in range(n):
   if j in taken:continue
   if runs and runs[-1][1]==j:runs[-1][1]=j+1
   else:runs.append([j,j+1])
  return [[(x+(u-x)*j/n,y+(v-y)*j/n) for j in run] for run in runs]
 @drawn('fence')
 def panel(self,x,y,u,v,paint=2,style='picket',height=1.16,land=None,far=False):
  # Styles are picket, rail, boards (tight, upright) and low (planks that hold a bank).
  t=self.t;t.rotate();land=land or t.land;tight=style in ('boards','low')
  l=hypot(u-x,v-y);n=max(1,ceil(l/2.14));dx=(u-x)/n;dy=(v-y)/n
  _,taken=(0,()) if far else self.taken(x,y,u,v)
  for j in range(n+1):
   a=x+dx*j;b=y+dy*j;z=land(a,b)
   after=j<n and j not in taken
   if j in taken:
    # Spend the random numbers of what is not drawn.
    if tight:
     for k in range(max(1,round((height if style=='low' else l/n)/.21))):self.rng.randint(15,29);self.rng.uniform(-.02,.03)
    elif style=='picket':
     for k in range(1,max(1,round(l/n/.209))):self.rng.random()
   if not after and (j==0 or j-1 in taken):continue
   # Preserve the outline of the pale fences seen across the valley.
   # Individual pickets, rails and posts take over at walking distance.
   if after and (far or (436>b>-222 and a>-307) or (-405<b<-370 and -307<a<-130)):
    t.chunk()
    c,e=a+dx,b+dy;g=land(c,e)
    if tight:
     # Solid at every distance. The seams and posts come with the near tiles.
     t.face(paint,(a,b,z-.12),(c,e,g-.12),(c,e,g+height),(a,b,z+height),ao=23)
    elif style=='picket':
     t.face(54,(a,b,z+.09),(c,e,g+.09),(c,e,g+height),(a,b,z+height),ao=paint)
    else:
     for k in [.22,height-.23]:
      t.face(54,(a,b,z+k),(c,e,g+k),(c,e,g+k+.14),(a,b,z+k+.14),ao=paint)
   t.chunk(a,b,1)
   t.box(paint,a,b,z-.18,.134,.134,height+.29)
   if style=='picket':t.pole(paint,(a,b,z+height+.105),(a,b,z+height+.22),.092,.016,4)
   if j==n:break
   if not after:continue
   h=land(a+dx,b+dy)
   for level in () if style=='low' else (.26,height-.18):
    t.pole(paint,(a,b,z+level),(a+dx,b+dy,h+level),.055,None,4)
   t.block(a+dx/2,b+dy/2,abs(dx)+.095,abs(dy)+.095)
   if style=='rail':continue
   t.chunk(a,b,2)
   if tight:
    # Boards on both faces of the sheet, of slightly different heights and shades.
    count=max(1,round((height if style=='low' else l/n)/.21))
    ex,ey=-dy/(l/n)*.018,dx/(l/n)*.018
    for k in range(count):
     f,q=k/count+.04/count,(k+.96)/count;shade=self.rng.randint(15,29);top=self.rng.uniform(-.02,.03)
     for s in (-1,1):
      def P(m,r):return a+dx*m+s*ex,b+dy*m+s*ey,z+(h-z)*m+r
      p=[P(0,f*height),P(1,f*height),P(1,q*height),P(0,q*height)] if style=='low' else [P(f,.03),P(q,.03),P(q,height+top),P(f,height+top)]
      t.face(paint,*p,ao=shade)
    continue
   count=max(1,round(l/n/.209))
   for k in range(1,count):
    f=k/count;X=a+dx*f;Y=b+dy*f;g=land(X,Y)
    w,d=(.107,.052) if abs(dx)>abs(dy) else (.052,.107)
    H=g+height+self.rng.uniform(-.021,.021)
    t.box(paint,X,Y,g+.032,w,d,H-g-.032)
    if w>d:t.face(paint,(X-w/2,Y,H),(X+w/2,Y,H),(X,Y,H+.106))
    else:t.face(paint,(X,Y-d/2,H),(X,Y+d/2,H),(X,Y,H+.106))
  t.chunk()
 def walk(self,name,side,start,end,width=1.38,off=WALK):
  self.edge(name,side,start,off)
  pts=[start]+[u for u,v in self.paths[name,side,off] if start<u<end]+[end]
  for a,b in zip(pts,pts[1:]):
   self.boards(*self.edge(name,side,a,off),*self.edge(name,side,b,off),width)
 @drawn('walk')
 def boards(self,x,y,u,v,width):
  t=self.t;t.rotate()
  length=hypot(u-x,v-y);n=max(1,ceil(length/.285))
  dx=(u-x)/n;dy=(v-y)/n
  wx=width*.5*(v-y)/length;wy=width*.5*(x-u)/length
  if (-210<y<446 and x>-307) or (-406<y<-400 and -310<x<-130):
   t.chunk()
   count=ceil(length/2.44)
   def edge(j,s):
    a=x+(u-x)*j/count+wx*s;b=y+(v-y)*j/count+wy*s
    z=float(t.yard(a,b)) if -147<a<-104 and -92<b<58 else t.land(a,b)
    return (a,b,z+.083)
   for j in range(count):t.face(55,edge(j,-1),edge(j+1,-1),edge(j+1,1),edge(j,1))
  t.owners.note('walks');self.walks.append([x,y,u,v,width])
  for j in range(n):
   X=x+dx*j;Y=y+dy*j
   # Timber edges below the tread keep the planks legible on a slope.
   t.chunk(X,Y,1)
   top=self.rng.uniform(.105,.118)
   def P(k,s,h=top):
    a=X+dx*k+wx*s;b=Y+dy*k+wy*s
    grade=float(t.yard(a,b)) if -147<a<-104 and -92<b<58 else t.land(a,b)
    return a,b,grade+h
   tint=self.rng.choice((19,21,23,25,26,27))
   t.face(48,P(0,-1),P(.963,-1),P(.963,1),P(0,1),ao=tint,uv=True)
   for side in (-1,1):
    t.face(16,P(0,side),P(.963,side),P(.963,side,-.028),P(0,side,-.028),ao=16)
  t.chunk()
 def central(self):
  # Existing wharf, Front and the commercial corner decks are independent.
  for name,a,b in [('Third',-216,-145),('Third',-123,-94),('Second',-308,-238)]:
   for side in (-1,1):
    stop=-245 if name=='Second' and side<0 else b
    off=6.48 if name=='Third' and side<0 else WALK
    self.walk(name,side,a,stop,1.38,off)
  # Third by the original Blender yard has its own linear grade.
  for side in (-1,1):
   for a,b in [(-91.8,-50.7),(-29,42)]:self.walk('Third',side,a,b,1.34,7.06 if side==1 else WALK)
  # The walks of Marion stop short of the higher plank walk of Front.
  for name,a,b in [('Madison',-205,-130),('Marion',-303,-230)]:
   for side in (-1,1):
    self.walk(name,side,a,b,1.42,6.28 if name=='Marion' and side<0 else 7.41)
    if name=='Marion':
     for _ in range(7):self.rng.uniform(0,1);self.rng.choice((0,)*6)   # the boards left out
  for name,side,a,b in [('Third',-1,-168,-146),('Third',-1,-200,-184),('Second',1,-210,-190),('Second',1,-268,-248),('Second',-1,-197,-184),('Second',-1,-288,-268),('Third',1,-284,-264),('Third',1,-162,-145),('Front',1,-280,-260),('Marion',-1,-279,-257)]:
   self.rail(name,side,a,b,22,'rail')
 def hill(self):
  t=self.t
  # Short, unpaved approaches and interruptions where cross streets enter.
  for name,a,b in [('Second',67,173),('Second',195,303),('Second',324,430),('Second',451,512),
                   ('Third',64,174),('Third',196,302),('Third',323,428),
                   ('Pike',-298,-221),('Pike',-200,-126),('Pike',-105,-54),
                   ('Union',-200,-125),('Pine',-198,-120)]:
   for side in (-1,1):
    if name=='Second' and side==1 and a==195:
     # The low porch at 75 breaks the otherwise straight east walk.
     for lo,hi,left,right in [(195,214,WALK,WALK),(214,223,WALK,6.87),(223,233,6.87,6.87),(233,244,6.87,WALK),(244,303,WALK,WALK)]:
      self.boards(*self.edge(name,side,lo,left),*self.edge(name,side,hi,right),1.38)
    elif name=='Third' and side==-1 and a==196:
     # The tall house at Union stands on the street line.
     for lo,hi,left,right in THIRD_WALK:self.boards(*self.edge(name,side,lo,left),*self.edge(name,side,hi,right),1.38)
    else:self.walk(name,side,a,b)
  # Diagonal boards link the four corners around Second and Pike.
  for east in [-1,1]:
   for north in [-1,1]:
    A=self.edge('Second',east,324 if north>0 else 303,WALK)
    B=self.edge('Pike',north,-200 if east>0 else -221,WALK)
    self.boards(*A,*B,1.38)
  # Carry the pedestrian route around the Gothic house toward campus.
  a=self.edge('Pike',-1,-126,WALK)
  b=self.edge('Third',-1,302,WALK)
  self.boards(*a,*b,1.38)
  self.route=[self.edge('Pike',-1,-199.1,WALK),a,b,*(self.edge('Third',-1,lo,left) for lo,_,left,_ in reversed(THIRD_WALK))]
  # Gate openings on the two original corner properties.
  t.mask=192
  corner=self.edge('Second',-1,324)[0]
  self.rail('Pike',1,-245,-229.37)
  self.rail('Pike',1,-227.41,corner)
  self.rail('Second',-1,self.edge('Pike',1,corner)[1],344)
  self.panel(-245,self.edge('Pike',1,-245)[1],-245,351)
  t.mask=0
  for name,side,pairs in [
   ('Second',-1,[(349,356),(361,370),(262,288),(454,463),(488,513)]),
   ('Second',1,[(201,227.3),(229.45,245),(248,272.45),(274.47,286),(288,298.06),(300.25,303),(495,514)]),
   ('Pike',-1,[(-200,-172),(-156,-136.3),(-128.41,-126.7),(-105,-64)]),
   ('Pine',1,[(-250,-219)]),
   ('Third',-1,[(64,81),(91,126),(133,174),(196,204),(219,226),(228,247),(255,274),(280,302)]),
   ('Third',1,[(69,101),(114,147),(158,160.33),(162.54,174),(196,211),(215,248),(257,285),(290,302),(324,344),(352,383),(388,415)])]:
   for a,b in pairs:
    raw=a>=450 or a==280
    self.rail(name,side,a,b,22 if raw else 2,'rail' if raw else 'picket')
  # Return fences at the back and sides of the gardens.
  for name,side,y,x in [('Second',1,247,-156),('Second',1,284,-181),('Second',1,202,-173),
      ('Third',1,325,-81),('Third',1,363,-66),('Third',1,248,-82),
      ('Second',1,495,-173),('Second',1,520,-173),('Second',-1,386,-239)]:
   self.panel(*self.edge(name,side,y),x,y,22,'rail')
  for x,y,u,v in [(-237,350,-226,350),(-172,303,-172,285),(-240,395,-240,365),(-251,405,-245,405),(-241,405,-232,405),(-256,326,-256,361),(-269,325,-269,354),(-270,354,-300,354),(-274,168,-296,168)]:
   if (x,y,u,v) in NO_FENCE:t.retired(self.panel.__wrapped__,self,x,y,u,v)
   else:self.panel(x,y,u,v)
  for name,side,q,x,y in [('Second',1,299.16,-195.69,299.16),('Second',1,273.48,-198.04,273.48),('Third',1,161.42,-98.55,161.42),('Pike',1,-228.39,-228.39,324.9),('Second',-1,390,-231,390),('Second',1,512,-198,512)]:
   self.boards(*self.edge(name,side,q,WALK+.69),x,y,1.26)
 def verges(self):
  # Weed clumps, flattened grass and small pieces of crushed stone.
  # Planks, entrances, drive openings and cross streets stay clear.
  t=self.t;t.rotate();r=Random(187814)
  t.owners.start('ground')
  for name,a,b in [('Second',66,525),('Third',65,430),('Pike',-300,-48),('Pine',-294,-90),('Union',-280,-68),('Cherry',-206,-36),('Second',-305,-238),('Third',-212,-98)]:
   for j in range(ceil((b-a)*1.44)):
    station=r.uniform(a,b);side=r.choice([-1,1])
    distance=r.uniform(3.43,6.7)
    x,y=self.edge(name,side,station,distance)
    if t.rd(x,y)<distance-7.32:continue
    if any(abs(x-u)<4 and abs(y-v)<3 for u,v in [(-199,299),(-201,273),(-201,228),(-228,323),(-103,161)]):continue
    if any(hypot(x-u,y-v)<11 for road in self.roads.values() for u,v in road['axis']):continue
    t.chunk(x,y,2)
    for k in range(5):
     X=x+r.uniform(-.52,.52);Y=y+r.uniform(-.49,.49)
     z=t.land(X,Y)
     h=r.uniform(.064,.21)
     for m in range(3):
      angle=r.uniform(0,6.28)
      dx,dy=.024*cos(angle),.024*sin(angle)
      t.face(49,(X-dx,Y-dy,z-.024),(X+dx,Y+dy,z-.022),(X-dy*2,Y+dx*2,z+h))
    X,Y=self.edge(name,side,station,r.uniform(.48,3.51))
    t.chunk(X,Y,2)
    z=t.land(X,Y);g=r.uniform(.035,.143)
    p=[(X+cos(i*1.57)*g,Y+sin(i*1.57)*g*.7,z-.019) for i in range(4)]
    for i in range(4):t.face(0,p[i-1],p[i],(X+.13*g,Y,z+g*.41),ao=20)
  t.owners.stop()
  t.chunk()

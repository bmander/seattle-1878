"""Commercial Street, 1878 interpretation. All dimensions in metres, heights
relative to Viewfinder altitude 55. Stationing increases south from Mill.
Wall faces and the navigable walk use the same local coordinate system.
"""
from math import pi,sin,cos,atan2,hypot,ceil
from random import Random
import json
from seattle.paths import DATA
from seattle.grades import FLAT, grades

# The bank top step is the sole fixed vertical datum in this street study.
# Its locked Viewfinder height is in metres. Project zero is 55 m.
# The M and AO surfaces are separate local readings. They do not date
# either image to a construction phase, nor measure a change in road grade.
step_z=3.23088-55
bank_walk=step_z-.18
ao_walk=step_z-1.08
# A ground profile and a building vertical offset are distinct unknowns.
profile=grades["commercial_street"]["profile"]
grade=[(-s,z) for s,z in profile[::-1]]
hotel_shoulder=grades["commercial_street"]["hotel_shoulder"]
cols=[-41,-30,-14,-10.6,-9.03,-7.6,-5.2,-3.5,-2.55,-1.25,0,1.25,2.55,3.5,5.2,6.3,7.6,10,14,30,40]
def section(v,z):
 s=-v
 crown=max(0,min(1,(s-11)/18,(199-s)/22))
 bench=max(0,min(1,(s-hotel_shoulder['from'])/hotel_shoulder['over'],(242-s)/25))
 def h(u):
  if u==40:return FLAT
  outside=min(1,max(0,(abs(u)-10)/25))
  drop=.032*min(abs(u),8)+(.042 if abs(u) in [1.25,2.55] else 0)
  # Near Washington the toe picks in M put the exposed gutters below
  # the ordinary crown. The west pick could be the bottom of a ramp,
  # so only use part of the observed 0.5 m difference on that side.
  trench=max(0,min(1,(s-48)/26,(103-s)/17))
  drop+=trench*(.29 if u<0 else .16)*min(1,max(0,(abs(u)-4.1)/2.1))
  if u<0 and s>=184:
   return z+(hotel_shoulder['level']-z)*bench*min(1,max(0,(-u-7.6)/1.43),max(0,(41+u)/11))
  return (z-drop*crown)*(1-outside)+FLAT*outside
 return [h(u) for u in cols]
sections=[section(v,z) for v,z in grade]
# The west walk ends where New England House, fitted to photographs, does.
hotel=json.loads((DATA/'buildings/S398.json').read_text())['sizes']
hotel_south=round(-hotel['south'],2)
# Walk panels: west/east, southward limits, two plank edges, start/end Z.
# M shows a near continuous elevated walk. N places the two Main Street
# shoulders at different heights. No deck bridges either cross street.
walks=[
 ('W',11.5,33.5,-11.18,-8.64,-51.24,-51.48),
 ('W',33.5,56.4,-11.35,-8.4,-51.48,-51.72),
 ('W',56.4,77.65,-11.4,-8.4,-51.72,bank_walk),
 ('W',77.65,87.3,-11.55,-8.35,bank_walk,bank_walk),
 ('E',11.45,33.1,6.24,9.7,-51.24,-51.84),
 ('E',33.1,55,6.27,10.59,-51.84,-51.97),
 ('E',55,81.95,6.27,10.55,-51.97,-52.20),
 ('E',81.95,90.58,6.27,10.45,-52.20,-52.16),
 ('W',102.5,130.7,-12.3,-8.73,-51.97,-51.62),
 ('W',130.7,148.7,-12.3,-8.73,-51.62,-51.37),
 ('W',148.7,157.2,-12.3,-8.73,-51.37,-51.2),
 ('W',157.2,hotel_south,-12.3,-8.73,-51.2,-51.05),
 ('E',102.5,120.5,6.4,9.1,-52.16,-52.04),
 ('E',120.5,130.4,6.4,9.1,-52.04,-51.95),
 ('E',130.4,159,6.4,9.45,-51.95,-51.42),
 ('E',159,176.15,6.4,9.45,-51.42,-51.32),
 ('E',196.05,214.38,6.67,9.64,-51.20,-51.20)]
def walk_z(side,s):
 for a,l,r,_,__,z,k in walks:
  if a==side and l-.01<=s<=r+.01:return z+(k-z)*(s-l)/(r-l)
 raise ValueError((side,s))
# Siting schedule. Width is an interval along the street, except at the
# measured bank wall, where the endpoints govern.
# Buildings measured from photographs have a file in data/buildings/ instead.
# ID, side, wall u, start, end, depth, top, floors, bays, material, name,
# source frame(s), controls, evidence and limitations.
lots=[
 ('S391','W',-11.23,33.57,44.65,16,-45.95,1,4,20,'West walk · two shop bays','M AI',[],'M shows an awning continuing south of the curved parapet. The shop division and rear depth are inferred.'),
 ('S392','W',-11.13,44.72,56.25,13,-46.27,1,4,2,'West walk · recessed store','M AM',[],'The low fascia and shaded opening follow the west row in M. One mass spans the uncertain partition.'),
 ('S130','W',-10.77,56.34,67.78,14,-44.94,1,4,24,'Commercial Street · stepped parapet','M N',[168],'Control 168 fixes the parapet at the south end. The sign band and bay spacing are inferred.'),
 ('S393','W',-11.18,67.87,77.55,17,-46.09,1,3,1,'Horton bank · north neighbor','AO M',[],'Low cornice and storefront beside the stone bank visible in AO and M. Rear depth estimated.'),
 ('S138','W',-11.25,77.63,87.27,16,-45.867,1,3,24,'Dexter Horton & Co.','AO M N',[85,86,82],'Stone front with three arched openings in AO. Control 82 fixes the top step. M and AO show different walk levels. Roof and return inferred.'),
 ('S399','E',10.36,33.18,46.83,15,-46.42,1,5,2,'East arcade · northern shops','M AM AK',[],'M shows several bays under a continuous awning. One volume represents the unresolved division behind the posts.'),
 ('S400','E',10.52,46.92,54.97,14,-46.895,1,3,1,'East arcade · covered walk','AM AK M',[199,200],'Two ends of the earlier parapet in AM and AK. M supports a continuous colonnade here. Exact 1878 tenancy unknown.'),
 ('S401','E',10.31,55.04,66.4,18,-46.20,1,4,20,'East arcade · middle storefronts','M AK',[],'A lower parapet and a narrow run of posts continue toward Washington. Width approximates the visible roof break.'),
 ('S402','E',10.27,66.47,81.89,15,-45.87,1,6,24,'East arcade · south storefronts','M AJ AK',[],'M shows a continuous covered sidewalk. Earlier shop divisions in AK may have changed. Depth is provisional.'),
 ('S121','E',10.18,81.96,90.58,14,-44.82,1,3,2,'Clothing shop','M N O',[166],'South-facing clothing fascia in M and N. The earlier Dispatch frontage in AK is evidence for the site, not the 1878 sign.'),
 ('R267','E',9.473,196.055,214.38,30.50,-35.424,3,6,24,'Arlington House','AL W',[267],'Corner fixed by 267. AL looks north at the long south wall. Projected cornice ends give about 18.3 m on Commercial and 30.5 m in depth. W and AL support the building by 1881. Its presence in 1878 remains uncertain.')]

def front(row,cp):
 key,side,u,s,e=row[:5]
 if key=='S138':
  u,v,_=cp(86);a,b,_=cp(85)
  return u,v,atan2(b-v,a-u),hypot(a-u,b-v)
 return (u,-s,-pi/2,e-s) if side=='E' else (u,-e,pi/2,e-s)

def road(u,s):
 """Surface at a step toe, same triangle interpolation as the client."""
 i=next(i for i,(v,z) in enumerate(grade) if i and v>=-s)
 j=next(j for j,c in enumerate(cols) if c>u)-1
 a=(u-cols[j])/(cols[j+1]-cols[j])
 b=(-s-grade[i-1][0])/(grade[i][0]-grade[i-1][0])
 l,h=sections[i-1:i+1]
 return l[j]*(1-max(a,b))+h[j+1]*min(a,b)+l[j+1]*max(0,a-b)+h[j]*max(0,b-a)

def build(t,frame,register,barrier,lettering,glass,entry,cornice,cp):
 B,F,L=t.box,t.face,t.pole
 panels=[]
 for side,s,e,l,r,z,k in walks:
  # 56–58 tag only the M-style bank panel, its facing and seams.
  # The AO comparison substitutes a lower panel without changing collision.
  at_bank=side=='W' and s==77.65
  plank,wood,joint=(56,57,58) if at_bank else (16,22,5)
  panels.append([l,r,s,e,z,k])
  x,y=frame(0,0)
  edge,sign=(l,-1) if side=='E' else (r,1)
  def height(a):return z+(k-z)*(a-s)/(e-s)
  def point(u,a,h=0):return x+u,y-a,height(a)+h
  F(plank,point(l,e),point(r,e),point(r,s),point(l,s))
  for a,b in ((l,l+.12),(r-.12,r)):
   F(wood,point(a,s),point(a,e),point(a,e,-.26),point(a,s,-.26))
   F(wood,point(b,e),point(b,s),point(b,s,-.26),point(b,e,-.26))
  for a in (s,e):
   F(wood,point(l,a),point(r,a),point(r,a,-.22),point(l,a,-.22))
  t.chunk(x+edge,y-(s+e)/2,1)
  n=ceil((e-s)/.237)
  for j in range(n):
   a=s+j*(e-s)/n
   F(joint,point(l,a+.014,.004),point(r,a+.014,.004),point(r,a,.004),point(l,a,.004))
  for j in range(ceil((e-s)/1.48)):
   a=s+.16+1.48*j
   if a>e:break
   for u in [edge-sign*.15,edge-sign*1.98]:
    B(wood,x+u,y-a,height(a)-2,.18,.18,1.92)
   B(wood,x+(l+r)/2,y-a,height(a)-.26,r-l,.14,.17)
 # Short open flights. Use the same slab limits to collide and draw.
 for side,stops in [('W',[22,40.4,60.7,76.2,85.6,105,123,143,161,174]),('E',[22.3,40,59.34,72.9,83.5,104.6,119,139,158,174,199])]:
  for a in stops:
   _,_,_,l,r,_,_=next(q for q in walks if q[0]==side and q[1]<a<q[2])
   u,sign=(l,-1) if side=='E' else (r,1)
   h=walk_z(side,a)
   n=max(1,ceil((h-road(u+sign,a))/.2)-1)
   low=road(u+sign*.31*n,a)
   width=2.44 if a in (85.6,83.5,178,174) else 1.72
   x,y=frame(u,-a)
   for j in range(n):
    Z=h+(low-h)*(j+1)/(n+1)
    A=u+sign*.31*j;C=A+sign*.31
    B(56 if a==85.6 else 16,x+sign*.31*(j+.5),y,Z-.086,.31,width,.086)
    panels.append([min(A,C),max(A,C),a-width/2,a+width/2,Z,Z])
   for dy in [-width/2+.07,width/2-.07]:
    L(57 if a==85.6 else 22,(x,y+dy,h-.2),(x+sign*.31*n,y+dy,low),.09,None,4)

 def awning(side,u,s,e,z,reach,posts,paint):
  x,y=frame(u,-s if side=='E' else -e,-pi/2 if side=='E' else pi/2)
  w=e-s;Y=y-reach;h=z+3.39
  F(15,(x,Y-.13,h),(x+w,Y-.13,h),(x+w,y+.06,h+.38),(x,y+.06,h+.38))
  B(paint,x+w/2,Y,h-.28,w,.21,.3)
  for j in range(posts):
   X=x+.16+(w-.32)*j/(posts-1)
   foot=walk_z(side,s+X-x if side=='E' else e-X+x)
   B(paint,X,Y,foot,.143,.143,h-foot)
   barrier(X,Y,.14,.14)
   t.chunk(X,Y,1)
   B(22,X,Y,foot,.19,.19,.5)
   B(paint,X,Y,h-.53,.24,.23,.26)
   L(16,(X,Y-.11,h-.07),(X,y,h+.31),.079,None,4)
   L(paint,(X,Y,h-.95),(X,Y+.83,h-.02),.061,None,4)
   t.chunk(X,Y,0)
  B(4,x+w/2,Y-.1,h-.05,w,.12,.09)
 for key,side,u,e,reach in [('S104','E',9.53,33.04,3.04),('S105','W',-11.15,33.44,2.25)]:
  with t.owners.of(key):awning(side,u,11.5,e,-51.24,reach,8,4)
 from seattle.fits.fit_storefronts import fronts, bank_return
 from seattle.building import described  # it needs this module's frame
 measured=described('Commercial Street')
 for row in lots:
  key,side,wall,s,e,d,top,n,bays,paint,name,*_=row
  if key in [one.key for one in measured]:continue
  t.owners.start(key)
  rand=Random(int(key[1:]))
  def pane():return rand.choice([6,6,6,6,6,8,9,10,11])
  u,v,rot,w=front(row,cp)
  x,y=frame(u,v,rot)
  if key in fronts:t.fittings.begin(key)
  register(x+w/2,y+d/2,w,d,name)
  z=walk_z(side,(s+e)/2)
  hotel=n==3
  bank=key=='S138'
  if bank:z=cp(82)[2]  # the bank floor stays still when the walk moves
  trim=2 if paint in (18,24) else 4
  H=(top-z-1.23)/n
  # Rectangular street parapet in front of a lower pitched roof.
  c=x+w/2;ridge=top-1.08;eve=ridge-(.33 if bank else 1.08 if hotel else .71)
  if key=="R267":eve,ridge=-37.60,-35.12
  B(22,c,y+d/2,z-3,w,d,3)
  B(paint,c,y+d/2,z,w,d,eve-z)
  B(paint,c,y+.12,eve-.04,w,.29,top-eve-.06)
  for X in (x,x+w):
   F(15,(X,y,eve),(X,y+d,eve),(c,y+d,ridge),(c,y,ridge))
  F(paint,(x,y+d,eve),(x+w,y+d,eve),(c,y+d,ridge))
  B(trim,c,y-.095,top-.19,w+.12,.49,.19)
  if not bank:
   for j in range(2 if hotel else 1):
    X=x+w*(.32+.38*j);Y=y+d*(.23+.47*j)
    B(17,X,Y,eve-.16,.52,.61,top-eve+.43)
    B(17,X,Y,top+.21,.65,.73,.17)
  if side=='E' and s<91 or side=='W' and s<77:
   edge=6.51 if side=='E' else -8.67
   awning(side,wall,s,e,z,abs(edge-wall),max(3,round(w/2.62)+1),trim)
  x,y=frame(u,v,rot,1)
  cornice(c,y-.1,w,top-.11,trim,hotel or bank)
  if n>1:
   B(trim,c,y-.17,z+H-.15,w,.39,.2)
  if hotel:
   for j in range(bays*3):
    B(trim,x+w*(j+.5)/(bays*3),y-.265,top-1.04,.15,.26,.3)
   B(trim,c,y-.14,top-1.18,w,.22,.107)
  # Teller windows flanking the bank door, with deep voussoirs.
  if bank:
   for j in range(4):
    X=x+.26+(w-.52)*j/3
    B(2,X,y-.19,z,.41,.42,4.91)
    for dz in (.06,.35,3.1,4.68):B(4,X,y-.27,z+dz,.58,.54,.16)
   for j in range(3):
    X=x+.26+(w-.52)*(j+.5)/3
    if j==1:entry(X,y-.16,z,3.24)
    else:glass(X,y-.15,z+.61,1.61,2.5,pane(),4,True)
    def arch(a,r):return X+r*cos(a),y-.32,z+3.14+r*sin(a)
    for m in range(13):
     a=m*pi/13;b=(m+1)*pi/13
     F(6,(X,y-.32,z+3.14),arch(a,.92),arch(b,.92))
     F(2 if m%2 else 4,arch(a,.92),arch(a,1.18),arch(b,1.18),arch(b,.92))
     if m%3==0:L(28,(X,y-.34,z+3.14),arch(a,.92),.026,None,4)
   B(2,c,y-.34,z+4.48,8.36,.43,.62)
   lettering('DEXTER HORTON & CO.',c,y-.577,z+4.78,8.14,.55)
   t.fittings.end()
   t.fittings.runs[key]['addition']=bank_return(t,x,y,z,glass)
   t.owners.stop()
   continue
  unit=w/bays
  for j in range(bays+1):
   X=x+.11+(w-.22)*j/bays
   high=top-.36 if j in (0,bays) else z+min(4.25,H)
   B(trim,X,y-.13,z,.18,.21,high-z)
   B(trim,X,y-.16,z,.28,.29,.38)
   B(trim,X,y-.14,high-.32,.32,.36,.2)
  for j in range(bays):
   X=x+(j+.5)*unit
   if j==bays//2 or hotel and j%5==4 or key=='S391' and j==0:
    entry(X,y-.11,z,min(3.21,H-.32))
   else:
    glass(X,y-.102,z+.46,min(unit-.57,2.86),min(3.1,H-.82),pane(),trim,True)
   for level in range(1,n):
    Z=z+H*level+.58
    wid=min(1.22,unit-.78)
    glass(X,y-.091,Z,wid,min(2.58,H-1.14),pane(),trim,False,hotel)
  title={'R267':'ARLINGTON HOUSE'}.get(key)
  if title:
   width=min(w-.37,len(title)*.61)
   high=z+H-.41 if n>1 else top-1.32
   B(13,c,y-.29,high-.33,width,.22,.68)
   lettering(title,c,y-.421,high,width-.14,.58)
  # AL faces north. The short false front faces west and the long
  # visible wall faces south. Individual sash centres from fit_commercial.
  if key=='R267':
   x,y=frame(wall,-e,0,1)
   B(4,x+d/2,y-.09,eve-.24,d,.27,.19)
   for bottom,centres in [
     (-40.73,[6.07,8.96,12.15,14.25,16.50,20.04,23.76,24.92,28.39]),
     (-44.35,[3.68,6.97,10.01,13.36,15.46,17.72,21.71,26.02,28.64])]:
    for X in centres:glass(x+X,y-.09,bottom,.82,2.15,pane(),trim)
   for j in range(9):
    X=x+2+j*3.3
    if j in (2,6):entry(X,y-.1,z,3.12)
    else:glass(X,y-.08,z+.83,1.19,2.48,pane(),trim)
  # Openings on the opposite return are conjectural.
  if key in ('R267','S121'):
   north=key=='R267'
   x,y=frame(wall+(d if side=='E' else 0) if north else wall-(d if side=='W' else 0),-s if north else -e,pi if north else 0,1)
   for j in range(max(3,int(d/3.31))):
    X=x+2+j*3.31
    for level in range(n):
     if not level and j in (1,4):
      entry(X,y-.1,z)
      # The ground falls behind the shop.
      if key=='S121' and j==1:
       for k in (1,2):B(16,X,y-.1-.16*(3-k),z-.75,1.7,.32*(3-k),.75-.18*k)
     elif key=='R267' and level:glass(X,y-.09,-44.35+(level-1)*3.62,.87,2.15,pane(),trim)
     else:glass(X,y-.08,z+level*H+.69,1.1,2.06,pane(),trim)
  t.owners.stop()
 for one in measured:
  one.place(t,register,barrier)
 # The flagpole at the peak of the gabled house on Washington.
 x,y=frame(0,0)
 u,v,h=cp(109)
 L(22,(x+u,y+v,h-.4),(x+u,y+v,h+11.63),.069,.042)
 u,v,h=cp(82)
 assert abs(h-step_z)<1e-5, 'Review the locked bank benchmark'
 # The north end of the top landing is point 82. Keep the usable
 # sidewalk clear and give the solid landing priority over the deck.
 l,r=u,u+1.10
 s,e=-v,-v+1.86
 B(2,x+(l+r)/2,y-(s+e)/2,h-.19,r-l,e-s,.19)
 panels.insert(0,[l,r,s,e,h,h])
 # Comparison only. AO shows the planks near the foot of a flight.
 # The inferred total drop is better constrained than the riser count.
 B(59,x-9.95,y-82.475,ao_walk-.19,3.2,9.65,.19)
 for j in range(6):
  Z=h+(ao_walk-h)*j/6
  B(60,x+r-.125+.25*j,y-(s+e)/2,ao_walk-.025,.25,1.9,Z-ao_walk+.021)
 for j in range(7):
  B(61,x-8.48,y-78.15-j*1.42,ao_walk-.95,.16,.16,.79)
 # The clothing shop's board faces the crossing.
 u,s,span,height,h=10.36,90.504,-3.82,1.19,-48.87
 x,y=frame(u,-s,0,1)
 B(4,x+span/2,y,h-height/2,abs(span),.13,height)
 B(4,x+7.356-u,y,h-.14,.11,.18,.28)
 lettering('CLOTHING',x+span/2,y-.09,h,abs(span)-.05,height*.91)
 L(5,(x,y,h+1.1),(x+span,y,h+1.1),.058,None,4)
 for frac in (.12,.85):
  L(5,(x+span*frac,y,h+1.1),(x+span*frac,y,h+height/2),.031,None,4)
 return panels

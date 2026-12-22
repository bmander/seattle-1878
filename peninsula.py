"""South Seattle in the late 1870s. Coordinates follow the Commercial / Mill frame.
The register and visual geometry share one schedule. All ground levels are
hypotheses for this edition, independently of the optical roof controls.
"""
from math import sin,cos,pi,atan2,hypot,ceil
from random import Random
from bisect import bisect_right
from commercial import cols,sections
from grades import FLAT, grades

levels=grades["south_end"]

def interp(x,p):
 i=min(len(p)-2,max(0,bisect_right([q[0] for q in p],x)-1))
 (a,b),(c,d)=p[i:i+2]
 return b+(d-b)*max(0,min(1,(x-a)/(c-a)))

# Plan traces in metres south of Mill. Change of slope visible at the top
# of the beach in SPL 5110 / 5200. Edges between exposures are interpolated.
# AS shows water in the pool south of the pier, so the beach ends below it.
def terrain(u,v,end=352):
 s=-v
 if s<=242 and -41<=u<=40:return interp(u,list(zip(cols,sections[0])))
 west=interp(s,[(184,-41),(193,-66),(219,-61),(241,-54),(268,-52),(278,-54),(290,-56),(304,-56),(312,-54),(322,-49),(331,-38),(342,-24),(353,-10),(361,0)])
 east=interp(s,[(205,139),(235,145),(269,143),(277,136),(288,106),(301,91),(320,75),(337,56),(346,31),(356,15),(361,2)])
 lateral=min(u-west,east-u)
 wiggle=.65*sin(u*.54+v*.43)+.39*sin(v*1.2-u*.37)+.31*sin(v*.92+u*1.67)
 dist=min(lateral,end-s)
 d=dist+wiggle*max(0,min(1,(6-dist)/5))
 # Approach Jackson gradually, crest just west of the carriageway.
 center=interp(s,levels["crest"])
 shoulder=interp(s,levels["west_shoulder"]["profile"])
 land=center+shoulder*max(0,min(1,(-u-5)/22))
 land-=max(0,min(1,(u-10)/47))*max(0,min(1,(s-242)/35))*.77
 land-=max(0,min(1,(-u-50)/7))*.36
 land+=min(1,abs(s-242)/12,max(0,(abs(u)-9)/10))*wiggle*.09
 # The mapped Jackson lot and its shed occupy the east lip of the spit.
 # Taper the level yard back into the beach beyond the south fence.
 q=max(0,min(1,(u-97)/9,(v+276)/6,(-v-230)/11,(142-u)/4))
 land=land*(1-q)+levels["jackson_yard"]*q
 if d<0:
  foot=levels["beach_foot"]+.15*wiggle
  slope=max(0,min(1,-d/(5.6+sin(v*.56))))
  land=land*(1-slope)+foot*slope-max(0,-d-6)*.067
  if end<359:land-=max(0,s-end-4)*.22
 if u>40 and s<=242:land=min(land,FLAT)
 if u<-41 and s<=242:land=min(land,levels["west_flat_limit"])
 return max(levels["sea_floor"],land)

def landform(t,frame):
 x,y=frame(0,0)
 def grid(us,vs,extension=False):
  heights=[[round(terrain(u,v),4) for u in us] for v in vs]
  def pt(i,j):return (x+us[i],y+vs[j],heights[j][i])
  for i,u in enumerate(us[:-1]):
   for j,v in enumerate(vs[:-1]):
    if extension and (-41<=u<40 or (u>=40 and v>=-205)):continue
    corners=pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1)
    if max(q[2] for q in corners)<-54.8:continue
    road=(-9.03<=u<10 or (-288<=v<-270 and -55<=u<135) or (88<=u<108 and v>=-300))
    t.face(62 if min(q[2] for q in corners)<-52.12 else 46 if road else 49,*corners)
  return dict(us=us,vs=vs,grid=heights)
 us=sorted(set(cols+list(range(-90,-40))+list(range(-40,41,2))+list(range(40,144,2))+[-61.3,-60.69,139]))
 vs=sorted(set(list(range(-383,-241,2))+list(range(-379,-240,2))+[-316.42,-242]))
 g=grid(us,vs)
 g['north']=grid(us,[-242,-239,-235,-231,-227,-223,-219,-215,-211,-208,-205,-201,-197,-193,-190,-187,-184],True)
 return g

# (id, description, center, dimensions, orientation of gable face, floor,
# peak, eave, cladding, facade pattern, sources and uncertainty)
def schedule(cp):
 a,b,h=cp(226)
 m,n,z=cp(35)
 i,j,k=cp(56);r,s,q=cp(55)
 e,f,g=cp(54)
 return [
 (407,'Commercial · west gable dwelling',a+5.6,b,6.2,11.2,-pi/2,-50.5,h,-47.0,1,'cottage','AL AQ',[226],'The west peak is picked in AL, which also gives the eave and the floor. The length and the presence of the house in 1878 are uncertain.'),
 (408,'Felker yard · narrow board shed',-45.5,-325,3.5,5.2,-pi/2,-50.3,-46.45,-47.4,22,'lean','AL AQ',[],'A narrow board shed below the shed chimney in AL. Its west gable is measured there. The length is a guess.'),
 (409,'King approach · small shed on the shore',-46.2,-335,4.5,7.6,0,-51.8,-48.6,-50.1,23,'lean','AQ AL',[],'A small low shed near the edge of the shore deck in AQ and AL. It stands lower than its neighbors. The length is a guess.'),
 (410,'South end · shore store',-31,-347.3,10.6,10,-pi/2,-51.05,-42.5,-46,22,'stores','AQ',[],'A dark board building with a door and two windows in its west gable in AQ of 1883. AL of 1881 or 1882 shows open ground at this place, so it shows only with the later photographs of the yard and not in the walk. The length along King Street is a guess.'),
 (411,'King approach · yard shed',.9,-350.4,2.4,3.3,0,-51.16,-47.35,-49.1,23,'lean','AS',[],'A very small shed with a gable to the south, against the east end of the board shop in AS.'),
 (412,'East bank · small house',15.8,-334,5.5,6,0,-50.92,-47.35,-48.8,1,'cottage','AS',[],'Only a low roof shows at the left edge of AS, in front of the white house. The map of 1884 gives the place and the size.'),
 (413,'King Street · board shop',-6.8,-347,8.5,9.85,pi/2-.13,-51.16,-45.7,-48.3,22,'shop','AS',[],'The dark board building at the left of AS. The roof has two strips of skylight and a stovepipe. Two tall windows face the pier and the west gable is blank. Use unknown.'),
 (414,'East bank · outhouse',6.1,-352.6,1.6,1.6,0,-51.16,-48.6,-49.3,22,'lean','AS',[],'The outhouse at the picket fence beside the open pier in AS.'),
 (415,'Commercial · paired south gables',15.38,-252.3,6.5,12.4,0,-50.95,-44.16,-46.07,2,'cottage','AL',[],'Eastern gable of the light cottages seen to the right of the Arlington in AL. Street setback based on the 1884 sheet.'),
 (416,'Commercial · second gable',23.34,-252.1,7.66,13.7,0,-50.96,-44.15,-46.63,24,'cottage','AL',[],'Adjacent gable in AL. Occupant and construction date unresolved.'),
 (417,'North of Jackson · yard building',-25.6,-260.76,6.3,8.7,0,-50.73,-46.48,-47.9,22,'work','AL',[],'Low dark south face across Jackson in AL. Position estimated to the west of the Peiser sightline.'),
 (418,'Commercial · eastern boarding house',20.15,-318,10.74,16.8,-pi/2,-50.47,-41.91,-44.37,20,'boarding','AS AQ',[],'Larger building behind the small white house in AS. Footprint informed by the 1884 boarding house. Use in 1878 unknown.'),
 (419,'King Street · freight depot',(i+r)/2,(j+s)/2,8.9,hypot(r-i,s-j),atan2(s-j,r-i)-pi/2,-51.16,(k+q)/2,-43.98,2,'depot','AS AQ AU',[55,56],'Both ends of the long ridge are measured. The west end follows the two upper windows and the entrance in AS of October 1880. W of 1877 to 1879 has open water at this place and the print of 1878 has no such building. It therefore shows only with AS, AT, AQ and AU and not in the walk of 1878.'),
 (420,'Railway · engine house',e,f-13.7,11,27.4,pi,-51.16,g,-46.9,22,'engine','AS AT AU',[54],'The north ridge tip is surveyed in AS and AU. AT shows the south end. The print of 1878 does not draw it, so it may be a year or two too early here.'),
 (421,'King Street · trackside cabin',81.6,-387.9,6.6,8,pi/2,-51.16,-46.1,-48.1,23,'work','AS',[],'The board shed right of the tracks in AS, on the lumber deck.'),
 (422,'Railway · white office',88.8,-395.7,4.6,6,pi/2,-51.16,-46.75,-47.9,1,'cottage','AS',[],'The small white building behind the board shed in AS. Its use is inferred.'),
 (423,'Sash and door works',m+9,n+15.7,18,31.4,0,-51.16,-42.42,z,22,'factory','AT AQ AU',[35,39,40,52],'Sign ends, eave and smokestack are anchored. Earlier works interpreted from the 1880 print. The later outer sawmill and tower are omitted.'),
 ]

def build(t,frame,register,barrier,cp,g):
 # Windows and pickets draw from their own numbers. The plants below keep
 # the draws they had before the yard was redrawn from AS.
 rng=Random(1878)
 F,B,L=t.face,t.box,t.pole
 x,y=frame(0,0)
 def p(u,v,z):return x+u,y+v,z
 def box(m,u,v,z,w,d,h):B(m,*p(u,v,z),w,d,h)
 def pole(m,a,b,r,r2=None,n=6):L(m,p(*a),p(*b),r,r2,n)
 def lod(u=0,v=0,n=0):t.chunk(x+u,y+v,n)
 def stop(u,v,w,d):barrier(x+u,y+v,w,d)
 # Each strip is also a navigation surface including sloped and skew decks.
 paths=g['paths']=[]
 def deck(u,v,a,b,w,z,h=None,piers=False,rail=False):
  if h==None:h=z
  span=hypot(a-u,b-v); dx=(a-u)/span;dy=(b-v)/span
  if t.mask!=64:paths.append([u,v,dx,dy,span,w/2,z,(h-z)/span])
  def at(s,l=0,d=0):return (u+dx*s-dy*l,v+dy*s+dx*l,z+(h-z)*s/span+d)
  def V(s,l,d=0):return p(*at(s,l,d))
  lod()
  r=w/2
  bearing=round((atan2(dy,dx)%pi)*255/pi)
  F(63,(*V(0,-r),0,0,bearing),(*V(span,-r),255,0,bearing),(*V(span,r),255,255,bearing),(*V(0,r),0,255,bearing))
  for l in [-r,r]:F(22,V(0,l),V(span,l),V(span,l,-.21),V(0,l,-.21))
  for j in [0,span]:F(22,V(j,-r),V(j,r),V(j,r,-.21),V(j,-r,-.21))
  for side in [-1,1]:
   pole(22,at(0,side*(r-.16),-.24),at(span,side*(r-.16),-.24),.115,None,4)
   if rail:
    for dh in [.51,.97]:pole(23,at(0,side*(r-.08),dh),at(span,side*(r-.08),dh),.063,None,4)
  count=ceil(span/(4.1 if piers else 3.4))
  for k in range(count+1):
   s=span*k/count;U,V0,_=at(s)
   lod(U,V0,1)
   for l in [-r+.18,r-.18]:
    A,D,H=at(s,l)
    low=-55.4 if piers else min(H-.32,terrain(A,D)-.24)
    pole(39,(A,D,low),(A,D,H-.09),.169 if piers else .083,None,6)
    if rail:box(22,A,D,H,.119,.119,1.03)
    if piers and k<count and k%2==0:
     pole(16,at(s,l,-.29),at(s+span/count,l,-2.36),.086,None,4)
   if piers:
    pole(22,at(s,-r,-.34),at(s,r,-.34),.194,None,4)
    for j in range(1,ceil(w/4)):
     A,D,H=at(s,-r+w*j/ceil(w/4));pole(39,(A,D,-55.4),(A,D,H-.19),.155)
  lod()
 # Raised walks on the approaches, stopping at 66 ft crossings.
 for u in (-8.81,8.68):
  for a,b in [(243,258),(258,268.5),(289,306),(306,320),(320,331)]:
   deck(u,-a,u,-b,1.86,terrain(u,-a)+.17,terrain(u,-b)+.17)
 deck(-12,-287,-30,-287,1.81,-50.13,-49.81)
 deck(-30,-287,-42.4,-287,1.81,-49.81,-49.81)
 deck(-51.3,-297,-51.3,-311,1.48,-49.47,-49.69)
 deck(-51.3,-311,-52,-333,1.48,-49.69,-51.16,True)
 # One modest pile landing aligned with Jackson, as seen from the south.
 deck(-47,-278.35,-69,-278.35,4.6,-50.01,-51.4,True)
 deck(-69,-278.35,-119,-278.35,4.6,-51.4,None,True)
 # Narrow approach walks. Two gates at the Plummer home.
 deck(34,-269.99,86,-269.99,1.66,terrain(34,-269.99)+.14,terrain(86,-269.99)+.14)
 deck(106.68,-267.97,106.68,-224,1.68,-51.22,-51.46)
 deck(106.68,-224,106.68,-205,1.68,-51.46,-51.34)
 deck(108.4,-270.11,136.5,-270.11,1.6,-51.225,-51.23)
 deck(87.68,-244.8,87.68,-223.4,1.47,-51.29,-51.36)
 # King Street pile work and its eastward continuation across the flats.
 # The plan comes from AS, drawn out on the level of the deck.
 z=-51.16
 # Commercial Street bends west around the board shop to the yard.
 deck(-2,-333.6,-16,-342.6,7,-50.77,z,True)
 deck(-16,-339.6,-16,-354.6,7,z,None,True)
 deck(-52,-331,-56,-354.6,24,z,None,True)
 deck(-66,-362.9,-13,-362.9,16.6,z,None,True)
 deck(-46,-377.2,161,-377.2,12,z,None,True)
 # The pier north of the pool. AS shows it stripped to its caps in 1880.
 # The print of 1878 still draws it planked.
 deck(-13,-357.5,34,-357.5,9,z,None,True)
 deck(34,-365.6,73,-365.6,11.2,z,None,True)
 # The plank street from the lots to the yard.
 deck(65.5,-325.5,65.5,-360,15,-51.3,z,True)
 # Lumber and the engine house south of the tracks.
 deck(65,-391.5,161,-391.5,16.6,z,None,True)
 deck(104,-409.5,161,-409.5,19.4,z,None,True)
 # The sash works and the wharf of the gabled building behind them, from AT.
 deck(-43,-403.6,3,-403.6,40.8,z,None,True)
 deck(3,-410.5,37,-410.5,29,z,None,True)
 deck(110.6,-419.2,110.6,-462.5,13,z,None,True)
 # Low outer landing with rough-sawn boards and a line of mooring posts.
 deck(-36,-416,-80,-416,9.3,z,None,True)
 # Decks of one date. The freight sheds of the print stood in 1878,
 # the depot in October 1880. See the shader for the two masks.
 t.mask=128
 deck(73,-341.5,97,-341.5,13,z,None,True)
 t.mask=64
 deck(73,-365.8,129,-365.8,10.8,z,None,True)
 t.mask=0
 # A railing beside the pool, and one along the plank street.
 for (u,v),(A,D) in [((-12.8,-362.2),(-12.8,-370.6)),((57.9,-332),(57.9,-352.8))]:
  n=max(1,round(hypot(A-u,D-v)/2.1))
  for j in range(n+1):box(22,u+(A-u)*j/n,v+(D-v)*j/n,z,.11,.11,1.05)
  for dh in (.52,1):pole(23,(u,v,z+dh),(A,D,z+dh),.05,None,4)
  stop((u+A)/2,(v+D)/2,abs(A-u)+.1,abs(D-v)+.1)
 # Narrow-gauge track. Rails three feet apart, laid along a smooth line.
 def smooth(knots,step=5):
  line=[]
  for i,(a0,b0) in enumerate(zip(knots,knots[1:])):
   l=knots[max(0,i-1)];r=knots[min(i+2,len(knots)-1)]
   n=max(1,round(hypot(a0[0]-b0[0],a0[1]-b0[1])/step))
   for j in range(n):
    f=j/n
    line.append(tuple(.5*(2*a+(b-c)*f+(2*c-5*a+4*b-d)*f*f+(3*a-c-3*b+d)*f**3) for c,a,b,d in zip(l,a0,b0,r)))
  return line+[tuple(knots[-1])]
 def track(line,ties=True):
  for (u,v,H),(A,D,K) in zip(line,line[1:]):
   length=hypot(A-u,D-v)
   if length<.01:continue
   dx=(A-u)/length;dy=(D-v)/length
   def at(s,l,d):return u+dx*s-dy*l,v+dy*s+dx*l,H+(K-H)*s/length+d
   lod((u+A)/2,(v+D)/2)
   for l in (-.457,.457):
    pole(5,at(-.05,l,.075),at(length+.05,l,.075),.06,None,4)
    pole(14,at(-.05,l,.135),at(length+.05,l,.135),.034,None,4)
   if ties:
    for j in range(ceil(length/.68)):
     s=(j+.5)*length/ceil(length/.68);U,V,_=at(s,0,0);lod(U,V,1)
     pole(16,at(s,-.95,.02),at(s,.95,.02),.075,None,4)
  lod()
 # Coal wharf. W and AQ show a low deck at the level of the yard and beside
 # it a single high track that climbs all the way out. AQ gives the edges and
 # W the heights. W follows it to about u -336.
 knots=[(-22,-373.2,z),(-26,-372.2,z),(-42,-370.4,-50.55),(-61.6,-367.9,-49.8),(-79,-363.2,-49.2),(-102,-357,-48.65),(-128,-349.4,-48.05),(-157,-341,-47.4),(-180,-335.2,-47),(-200,-331.2,-46.65),(-213,-328.5,-46.35),(-227,-325.3,-46.05),(-243,-320.8,-45.8),(-271,-311,-45.4),(-303,-300,-45.2),(-336,-288.6,-45.1)]
 way=g['rail']=smooth(knots,6.4)
 for i,((u,v,H),(A,D,K)) in enumerate(zip(way,way[1:])):
  length=hypot(A-u,D-v);dx=(A-u)/length;dy=(D-v)/length
  def on(s,l,d):return u+dx*s-dy*l,v+dy*s+dx*l,H+(K-H)*s/length+d
  if u>-25.9:continue
  wide=4.2 if u>-227.1 else 7.65
  deck(*on(-.16,0,0)[:2],*on(length+.16,0,0)[:2],wide,H,K,True)
  for l in [-wide/2+.3,wide/2-.3]:
   pole(23,on(0,l,.089),on(length,l,.089),.116,None,4)
   if H-z>1.6:
    # Timber braces between the bents stop above the lower deck.
    pole(22,on(0,l,-.56),on(length,l,max(-4.57,z+.3-H)),.115,None,4)
    pole(22,on(0,l,max(-4.57,z+.3-H)),on(length,l,-.56),.115,None,4)
 far=[p for p in way if p[0]<-226.9]
 def beside(line,l):
  result=[]
  for i,(u,v,H) in enumerate(line):
   a=line[max(0,i-1)];b=line[min(i+1,len(line)-1)];n=hypot(b[0]-a[0],b[1]-a[1])
   result.append((u-(b[1]-a[1])/n*l,v+(b[0]-a[0])/n*l,H))
  return result
 track([p for p in way if p[0]>-227.1])
 # A switch, then two tracks to the end.
 for l in (-1.75,1.75):
  line=beside(far,l);line[0]=far[0]
  track(line)
 low=[(-61,-364.4),(-79,-355.6),(-107,-347),(-138,-338.6),(-176,-328.3),(-201,-323.2),(-229,-317),(-245,-311.4),(-268,-302.8),(-300,-291.8),(-333,-280.3)]
 lower=[p[:2] for p in smooth([(*p,0) for p in low],7)]
 for (u,v),(A,D) in zip(lower,lower[1:]):
  n=hypot(A-u,D-v);e=.35/n
  deck(u-(A-u)*e,v-(D-v)*e,A+(A-u)*e,D+(D-v)*e,11,z,None,True)
 # Three tracks on the low deck, joined at the yard. Their number is from AQ.
 for l in (-3.2,0,3.2):
  line=beside([(*p,z) for p in lower],l)
  track(smooth([(-24,-376.6 if l<0 else -374.6,z),(-44,-370.2+l*.5,z)]+line[:1],5)[:-1]+line,False)
 # The raised coal track of AS. It climbs from the yard beside the pool and
 # ends in the air above the plank street. AQ of 1883 shows it as well.
 # No source tells whether it stood in 1878.
 a,b,h=cp(37)
 ramp=[(a,b,h),(6,-369.05,-50.6),(40,-369.7,-49.6),(66.5,-370,-49.16)]
 for (u,v,H),(A,D,K) in zip(ramp,ramp[1:]):
  deck(u,v,A,D,2.7,H,K,True)
 box(22,66.2,-370,-49.1,.3,2.6,.35)
 # The surveyed foot of the ramp, a short timber between the rails.
 box(22,a,b,h-.1,.36,.36,.14)
 track([(-24,-368.9,z),*ramp],True)
 # The cupola of the barn S1920, from AS.
 box(22,77.5,-304.5,-41.2,2.2,4.6,2.4)
 box(15,77.5,-304.5,-38.8,2.8,5.2,.15)
 # Yard tracks and switches, traced from AS on the level of the deck.
 X,Y=18,-373.6
 for line in [
  [(-8,-373.6),(95,-373.6),(161,-376.6)],
  [(-24,-371.6),(-10,-376.4),(10,-377),(40,-377),(70,-376.6),(161,-376.6)],
  [(0,-380.5),(20,-377.9),(40,-376.6),(55,-375.2),(70,-373.7),(80,-373.6)],
  [(-24,-376.8),(-6,-380),(30,-380.2),(75,-380.2),(120,-379.9),(161,-379.4)],
  [(-24,-379.3),(-6,-381.4),(30,-381.6),(74,-381.6)],
  [(-22,-374.6),(-8,-381.4),(3,-386.4)]]:
  track(smooth([(*p,z) for p in line]),False)
 # The line of 1877 crosses the deck to the first trestle at the southeast
 # corner. No photograph shows this end of it. The curve is the easiest one
 # that clears the sheds and the engine house.
 from grades import grades as levels
 first=levels['beacon_hill']['first_trestle']['points']
 track(smooth([(*p,z) for p in [(74,-381.6),(92,-384),(107,-391),(122,-402.6),*first[:2]]])[:-2],False)
 # The railway leaves the yard over the flats, beyond the walk, in beacon.py.
 # The covered car is visible in Peiser. Place it on the north track.
 # Body details borrow common narrow-gauge joinery.
 box(16,X,Y,z+.92,8.98,2.24,.28)
 box(23,X,Y,z+1.19,8.17,2.19,2.34)
 stop(X,Y,9.13,2.34)
 for k in (-1,1):
  F(15,p(X-4.33,Y,z+3.85),p(X+4.33,Y,z+3.85),p(X+4.33,Y+k*1.24,z+3.52),p(X-4.33,Y+k*1.24,z+3.52))
  F(23,p(X+4.09*k,Y,z+3.84),p(X+4.09*k,Y-1.1,z+3.51),p(X+4.09*k,Y+1.1,z+3.51))
  box(5,X+4.65*k,Y,z+.98,.46,.29,.155)
  box(22,X,Y+k*1.147,z+1.23,2.27,.073,2.21)
  for j in [-1,1]:
   box(5,X,Y+k*1.201,z+2.33+1.039*j,3.4,.037,.067)
   pole(16,(X-1.07*j,Y+k*1.21,z+1.33),(X+1.07*j,Y+k*1.21,z+3.31),.051,None,4)
  for j in range(-4,5):box(16,X+j,Y+k*1.122,z+1.19,.058,.061,2.32)
  for a in [-3.37,-2.24,2.24,3.37]:
   u=X+a;v=Y+k*.46
   pole(5,(u,v-.082,z+.594),(u,v+.082,z+.594),.37,None,14)
   pole(16,(u,v-.147,z+.594),(u,v+.147,z+.594),.123,None,8)
   box(5,u,Y+k*.69,z+.546,.22,.15,.41)
  box(16,X+2.8*k,Y,z+.84,2.35,1.54,.18)
 # Evidence-specific elevations, measured roofs and different openings
 # for the houses, sheds and industrial structures.
 for sid,title,U,V,w,d,spin,fl,ridge,eave,wall,kind,frames,controls,note in schedule(cp):
  x,y=frame(U,V,spin)
  # The depot of 1880 and the store of 1883 leave the walk of 1878 open.
  if sid in (410,419):t.mask=64;t.footprints.append([*t.transform(x,y),w,d,t.angle])
  else:register(x,y,w,d,title)
  r=w/2;s=d/2
  trim=4 if wall in [1,2,24] else 2 if wall==20 else 23
  box(wall,0,0,fl,w,d,eave-fl)
  box(22,0,0,fl-.28,w+.065,d+.07,.28)
  for side in [-1,1]:
   for j in range(ceil(d/2.9)+1):
    box(39,side*(r-.19),-s+j*d/ceil(d/2.9),fl-5.27,.22,.22,5.03)
   F(wall,p(-r,s*side,eave),p(0,s*side,ridge),p(r,s*side,eave))
   for q in [-1,1]:
    box(trim,side*(r-.03),q*(s-.03),fl,.144,.147,eave-fl)
    pole(trim,(0,q*(s+.19),ridge),(side*(r+.26),q*(s+.19),eave-.12),.09,None,4)
   a=side*(r+.28)
   F(15,p(0,-s-.21,ridge),p(a,-s-.21,eave-.12),p(a,s+.21,eave-.12),p(0,s+.21,ridge))
   box(trim,a,0,eave-.27,.107,d+.46,.176)
  box(19,0,0,ridge-.025,.149,d+.46,.059)
  if kind not in ['engine','lean','factory','shop']:
   ht=1.31 if sid==410 else .88
   box(17,-.47,-s*.42,ridge-1.1,.46,.43,ht+1.1)
   box(17,-.47,-s*.42,ridge+ht-.08,.58,.53,.124)
  if sid==413:
   # Two strips of glass in the south slope, and a stovepipe.
   for j in (-1.7,.9):
    def slope(a,b,up=.03):return p(-r*a,b,ridge-(ridge-eave)*a+up)
    F(6,slope(.12,j),slope(.12,j+.55),slope(.62,j+.55),slope(.62,j),uv=True)
   pole(5,(.25,-s*.62,ridge-.4),(.25,-s*.62,ridge+1.2),.11,None,8)
  lod(0,0,1)
  def aperture(face,u,Z,width=.87,ht=1.61,door=False):
   side=abs(face)==2;sign=1 if face>0 else -1
   def P(q,v,h):
    return (sign*(r+v),u+q,Z+h) if side else (u+q,sign*(s+v),Z+h)
   def rect(m,q,v,h,W,D,H):box(m,*P(q,v,h),D if side else W,W if side else D,H)
   rect(5,0,.026,-.02,width+.13,.065,ht+.12)
   for k in [-1,1]:rect(trim,k*(width+.076)*.5,.095,0,.091,.102,ht+.13)
   rect(trim,0,.11,ht,width+.29,.185,.136)
   rect(trim,0,.112,-.083,width+.26,.2,.092)
   if door:
    rect(12 if width<1.6 else 22,0,.084,0,width,.073,ht)
    for j in range(1,ceil(width/.17)):rect(16,-width/2+j*width/ceil(width/.17),.124,.01,.013,.018,ht-.02)
    for k in [.25,ht-.25]:rect(23,0,.142,k,width,.067,.107)
    if width>1.8:rect(16,0,.152,0,.077,.089,ht)
    else:rect(14,-.32,.16,.9,.079,.086,.131)
   else:
    lit=rng.choice([6,6,6,6,8,9]) if kind not in ['lean','stores','engine'] else 6
    F(lit,*(p(*P(a,.086,b)) for a,b in [(-width/2,0),(width/2,0),(width/2,ht),(-width/2,ht)]),uv=True)
    for j in [-1,1]:rect(trim,j*width/6,.113,0,.031,.044,ht)
    for j in [.25,.5,.75]:rect(trim,0,.121,ht*j,width,.051,.059 if j==.5 else .029)
    if sid==407 and face<0:
     for j in [-1,1]:rect(16,j*(width*.71+.15),.084,-.035,width*.39,.073,ht+.05)
  if kind=='shop':
   for T in (-1.9,1.7):aperture(-2,T,fl+.75,.85,1.75)
  if sid==410:
   aperture(-1,0,fl+.02,1.5,2.5,True)
   for T in (-3.4,3.4):aperture(-1,T,fl+.95,.95,1.7)
  if sid==421:
   for T in (-1.7,1.5):aperture(1,T,fl+1,.95,1.3)
  for face in [] if kind=='shop' else [-1] if sid==421 else [1] if sid==410 else [-1,1]:
   if kind in ['factory','engine','stores','lean','work']:
    nr=2 if w>8 else 1
    for j in range(nr):aperture(face,(j+.5-nr*.5)*w/nr,fl+.02,min(3.7,w/nr*.57),min(3.7,eave-fl-.3),True)
    if ridge-eave>1.5:aperture(face,0,eave+.19,.74,.82)
   else:
    count=4 if kind=='boarding' else 2 if sid in (412,419,422) else 3
    for j in range(count):
     u=(j-(count-1)*.5)*w/(count+.48)
     if sid==419 and face==-1:
      # A door and two windows below, two windows above, no shutters.
      if j==0:aperture(face,-.4*w,fl+.06,1.05,2.6,True)
      for Z in (.95,4.1):aperture(face,(.2 if j else -.21)*w,fl+Z,.95,1.9)
      continue
     door=(face==-1 and j==(0 if sid==419 else count//2))
     aperture(face,u,fl+(.06 if door else .84),1.09 if door else .88,2.42 if door else 1.57,door)
     if eave-fl>5.5:aperture(face,u,fl+3.78,.9,1.68)
    if ridge-eave>1.65 and sid!=419:aperture(face,0,eave+.13,.63,.97)
  for face in [-2,2] if d>2 and kind!='shop' else []:
   nr=max(1,int(d/(4.1 if kind in ['engine','stores'] else 3.06)))
   for j in range(nr):
    T=d*((j+.5)/nr-.5)
    if kind in ['factory','depot'] and j in (1,nr-2):aperture(face,T,fl,2.32,2.69,True)
    else:aperture(face,T,fl+.93,.88,min(1.6,eave-fl-1.21))
    if eave-fl>5.5:aperture(face,T,fl+3.91,.85,1.54)
   if kind in ('stores','factory','work','engine','lean','shop'):
    for j in range(ceil(d/.27)):box(16,face*(r+.01)/2,-s+.27*j,fl,.047,.026,eave-fl)
  t.mask=0
  lod()
 x,y=frame(0,0)
 # Small pitched west-facing sign, transcribed from the 1880 photograph.
 a,b,h=cp(40);c,d,k=cp(39)
 pole(4,(a,b,h),(c,d,k),.063,None,4)
 for U,V,H in [(a,b,h),(c,d,k)]:
  box(22,U,V,H-2.55,.118,.118,2.55)
  pole(22,(U,V,H-.25),(U+1.64,V,H-2.65),.068,None,4)
 box(2,(a+c)/2,(b+d)/2,(h+k)/2-1.46,.35,b-d,1.46)
 t.bins[t.tile][2].append(['SASH & DOOR FACTORY',*t.transform(x+(a+c)/2-.188,y+(b+d)/2),(h+k)/2-.73,'W',b-d,1.47,t.angle])
 a,b,h=cp(52)
 box(17,a,b,-51.28,1.43,1.46,4.73)
 pole(5,(a,b,-46.55),(a,b,h),.52,.34,11)
 for level in [.05,.25,2.1,4.2,6.3]:
  pole(16,(a,b,h-level-.11),(a,b,h-level),.416+.021*level,None,11)
 stop(a,b,1.52,1.52)
 # Split picket enclosures. Keep gates on the actual circulation paths.
 def fence(u,v,A,D,white=False,picket=True):
  n=ceil(hypot(A-u,D-v)/2.03);lo=None
  stop((u+A)/2,(v+D)/2,abs(A-u)+.095,abs(v-D)+.095)
  for j in range(n+1):
   U=u+(A-u)*j/n;V=v+(D-v)*j/n
   Z=terrain(U,V)
   lod(U,V,1)
   box(2 if white else 23,U,V,Z-.17,.126,.126,1.57)
   if lo:
    a,b,c=lo
    for q in [.32,1.02]:pole(4 if white else 22,(a,b,c+q),(U,V,Z+q),.058,None,4)
    if picket:
     for m in range(1,11):
      P=a+(U-a)*m/11;Q=b+(V-b)*m/11;H=c+(Z-c)*m/11
      w=rng.uniform(1.12,1.23)
      box(2 if white else 22,P,Q,H-.04,.083,.083,w)
      pole(2 if white else 22,(P,Q,H+w-.04),(P,Q,H+w+.089),.057,.004,4)
   lo=U,V,Z
 for ends in [
  (-31.3,-290,-11,-290,True),(-11,-290,-11,-302,True),(-11,-304,-11,-316.5,True),
  (-11,-316.5,-30.85,-316.5,True),(-30.85,-316.5,-30.85,-311),
  # Four runs of pickets below the hotel yard, from AL.
  (-31.9,-326.6,-31.5,-336.7),(-43.2,-323,-34.1,-323),(-34.5,-310.5,-34.1,-323),(-27.1,-331.4,-20.4,-332.2),
  (10.5,-290,33,-290,True),(10.5,-290,10.5,-307,True),(10.5,-309,10.5,-317,True),
  (10.5,-319,10.5,-330,True),(10.5,-330,29,-330,True),(29,-330,29,-316,False,False),
  # The garden beside the open pier in AS, and white boards by the hut.
  (3.2,-352.6,3.2,-341),(7.4,-352.6,17.6,-352.6),(17.6,-352.6,17.6,-345.5),
  (52.8,-334.8,51.6,-340.2,True),
  (10.5,-268,34,-268,True),(10.5,-268,10.5,-254,True),(10.5,-251,10.5,-238,True),
  (34,-268,34,-250,False,False),(-41,-268,-26,-268),(-41,-250,-41,-268,False,False),
  (-49.79,-300.5,-49.79,-309)]:
  fence(*ends)
 # Fence positions are estimates. Gates face the two galleries.
 for lo,hi in [(-269.15,-257.62),(-256.16,-233)]:
  fence(107.94,lo,107.94,hi,True)
 for lo,hi in [(107.94,124.98),(126.34,137.6)]:
  fence(lo,-269.15,hi,-269.15,True)
 for ends in [(137.6,-269.15,137.6,-233),(107.94,-233,137.6,-233),
              (86.7,-267.8,86.7,-245),(86.7,-245,86.7,-238.3),(86.7,-235.25,86.7,-223.5),(54,-268,86.7,-268),(54,-268,54,-236)]:
  fence(*ends,False,False)
 lod()
 for A,D in [(107.94,-269.15),(107.94,-257.62),(107.94,-256.16),(124.98,-269.15),(126.34,-269.15)]:
  box(4,A,D,-51.43,.24,.24,1.66)
  box(4,A,D,-49.87,.36,.36,.09)
  pole(4,(A,D,-49.78),(A,D,-49.54),.17,.013,4)
 # Whitewashed plinths and the two solid bottom rails at the south corner.
 box(2,107.94,-263.4,-51.45,.14,11.45,.33)
 for A,D in [(107.98,124.98),(126.34,137.53)]:
  for h in (-51.29,-50.21):box(4,(A+D)/2,-269.15,h,D-A,.16,.178)
 rng=Random(1879);rng.getrandbits(32*4244)
 # Deciduous crowns in the AQ / AL silhouettes. Small bank scrub breaks
 # the exposed face into irregular patches. Keep a path around the trees.
 # AL shows two street trees on Jackson and an open yard behind the hotel.
 trees=[(-53.7,-288.4,10.1),(-51.2,-286.8,9.3),(-54.1,-291.4,9.8),
        (-53.45,-303.7,11.4),(-51.2,-305.1,10.25),(-49,-310.9,11.81),
        (-46.9,-307.8,9.91),(-48.25,-313.6,9.1),(-34.4,-313,1.6),
        (-21.6,-284.7,9.5),(-33,-300.6,3.2),(-15.4,-284.9,9.5),
        (-24.1,-311.65,1.6),(-17.1,-310,1.6),(-12.7,-302.4,1.7),
        (-26,-295.7,1.5),(-36.1,-307.5,6.4),(-31,-253,9.3),(-45,-249,7.6),
        (13,-326,8.3),(50,-326.7,9.9),(25,-343,7.1),(30,-337,5.6),
        (13,-295,8.5),(25,-292,8.4),(35,-307,9.3),(40,-312,10.4),
        (19,-261,6.9),(30,-265,7.14),(49,-256,8.3),(52,-264,7.1)]
 a,b,h=cp(294)
 trees.append((a,b,10.7))
 # Two photographed street trees and the clustered crowns behind the
 # roof in AB. Their counts and spacing beyond the fence are inferred.
 trees.extend([(105.23,-271.25,12.15),(106.05,-260.12,11.91),
   (110.2,-265.12,3.26),(118.4,-266.16,3.27),(115.3,-265.2,2.08),
   (113.2,-253.43,5.43),(111.3,-248.4,10.1),(115.6,-243.1,10.72),
   (121.4,-248.1,10.4),(129.6,-247.1,9.9),(135.5,-241.1,9.83),
   (107.7,-233.54,9.31),(124.65,-236.06,10.19),(133.12,-255.28,6.53),
   (108.5,-227.34,8.12),(85.12,-259,10.44),(84.2,-249.7,10.14),
   (83.4,-240.2,8.65),(79.3,-262,6.9),(68.6,-258.4,7.18),
   (59.61,-263.1,8.1),(64.85,-245.8,8.65),(52.8,-238.4,10.2),
   (61.22,-230.21,7.4),(39.41,-252.03,9.72),(42.17,-263.07,8.56)])
 # A tall band of deciduous crowns south of Main. In AB and AR
 # the canopy continues across the lower ridge. Trunks are conjectural.
 trees.extend([(49.1,-198.9,11.86),(52.6,-205.4,8.4),(57.3,-201.5,10.7),
               (62.2,-205.7,12.01),(65.3,-198.95,13.2),(70.2,-202.8,11.8),
               (75.95,-199.3,12.33),(79.7,-209.4,11.7),(82.5,-201.95,9.55),
               (87.1,-206.75,7.4),(71.4,-227.2,8.2),(78.4,-226.5,7.03),
               (64.6,-217.9,6.3),(83.9,-231.2,3.9),(65.2,-240.2,4.8)])
 # Glover shows trees and shrubs spilling north to the lean-to.
 # Preserve the original plant scatter everywhere else.
 old_count=len(trees)
 trees.extend([(108.85,-218.84,4.7),(110.34,-221.55,6.91),
               (114.07,-224.17,8.11),(122.7,-222.28,6.25),
               (127.3,-216.74,5.19),(130.19,-218.32,8.82),
               (133.74,-215.43,10.46),(135.85,-225.05,6.96),
               # A small fir and two bushes in AS.
               (26,-328.9,3.1),(36.5,-346.3,3.4),(47.5,-333.5,3.6)])
 g['trees']=trees
 for index,(U,V,S) in enumerate(trees):
  if index==old_count:
   garden_state=rng.getstate()
   rng.seed(437)
  Z=h if U==a else terrain(U,V)
  lod()
  stop(U,V,.41,.41)
  street_tree=U in (105.23,106.05)
  if street_tree:
   # Flag the two street trees separately for the unobstructed AX view.
   t.mask=64
   pole(2,(U,V,Z-.1),(U+.045,V+.03,Z+1.95),.279,.222,9)
  pole(39,(U,V,Z-1),(U,V,Z),.253,.244)
  pole(39,(U,V,Z),(U+.18,V+.11,Z+S*.73),.244,.073,8)
  for j in range(17):
   ang=j*2.398+U
   R=S*.217*(1-(j/17)**2)*rng.uniform(.72,1.2)
   if street_tree:R*=.66
   X=U+cos(ang)*R;Y=V+sin(ang)*R;H=Z+S*((.65+.34*j/17) if street_tree else (.49+.46*j/17))
   pole(39,(U+.09,V+.06,Z+S*((.34+.33*j/17) if street_tree else (.22+.39*j/17))),(X,Y,H),.086,.017,5)
   for i in range(7):
    q=ang+i*.84;w=rng.uniform(.097,.167)*S
    P=X+cos(q)*.57;Q=Y+sin(q)*.57;K=H+rng.uniform(-.87,.59)
    if street_tree:w*=.73
    dx=cos(q)*w;dy=sin(q)*w;tint=(i+j)%8
    F(53,(*p(P-dx,Q-dy,K-w),0,0,tint),(*p(P+dx,Q+dy,K-w),255,0,tint),(*p(P+dx,Q+dy,K+w),255,255,tint),(*p(P-dx,Q-dy,K+w),0,255,tint))
  t.mask=0
 rng.setstate(garden_state)
 import plummer
 plummer.build(t,frame,register,barrier,cp)
 # Driftwood on exposed strand and grasses on the lip of the bank.
 for j in range(6550):
  U=rng.uniform(-82,103) if j<3500 else rng.uniform(-80,-37);V=rng.uniform(-366,-248) if j<3500 else rng.uniform(-341,-271);Z=terrain(U,V,359)
  if Z < -54.6 or abs(V+278)<3 or abs(U)<10:continue
  angle=rng.uniform(0,pi)
  lod(U,V,1)
  # The beach is shorter than when this scatter was drawn. Skip what lay beyond.
  put=pole if terrain(U,V)>Z-.05 else lambda *_:None
  if Z<-53.48:
   if j%4==0:
    length=rng.uniform(.47,4.1)
    P,Q=U+cos(angle)*length,V+sin(angle)*length
    put(rng.choice([16,22,23,39]),(U,V,Z+.074),(P,Q,terrain(P,Q)+.048),rng.uniform(.06,.18),.048)
   else:
    r=rng.uniform(.058,.26)
    put(19,(U,V,Z-.13),(U+.067,V,Z+r*.41),r,.64*r,5)
  elif 88<U<108 and V>=-298:continue
  elif Z<-52.1 or (U>36 and abs(V+279)>11) or (U< -52 and V<-283):
   for a0 in range(3):
    dx=cos(angle+a0)*.36;dy=sin(angle+a0)*.36
    F(53,(*p(U-dx,V-dy,Z-.32),0,0,j%8),(*p(U+dx,V+dy,Z-.32),255,0,j%8),(*p(U+dx,V+dy,Z+.43),255,255,j%8),(*p(U-dx,V-dy,Z+.43),0,255,j%8))
 # Partially submerged pile remnants, rough timber rafts, ramps and cargo.
 for i in range(55):
  U=rng.uniform(-90,-69);V=rng.choice([-294,-330,-350])+rng.uniform(-4,4)
  lod(U,V,1)
  pole(39,(U,V,-55.53),(U+.3,V+rng.uniform(-.29,.29),rng.uniform(-54.09,-52.8)),.19,.127)
 for u,v in [(-76,-330),(-97,-332),(-97,-408),(-84,-427),(-69,-430),(47,-431)]:
  lod()
  for i in range(12):
   V=v+i*.355
   pole(rng.choice([16,22,39]),(u+rng.random(),V,-54.58),(u+rng.uniform(11,14),V+.22,-54.59),.168,.139,7)
  for U in [u+2,u+10]:pole(23,(U,v-.18,-54.45),(U,v+4.14,-54.45),.109)
 lod()

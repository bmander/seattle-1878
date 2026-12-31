"""South Seattle in the late 1870s. Coordinates follow the Commercial / Mill frame.
The register and visual geometry share one schedule. All ground levels are
hypotheses for this edition, independently of the optical roof controls.
"""
from seattle.paths import DATA
from seattle.eras import YARD
from math import sin,cos,pi,atan2,hypot,ceil
from random import Random
from bisect import bisect_right
from seattle.builders.commercial import cols,sections
from seattle.grades import FLAT, grades
from seattle.trees import clear, look as crown, room as space
from seattle.builders import king_street_1880 as king
import json

# Openings read in a photograph, by gable (1, -1) or side (2, -2): distance
# along the wall, sill above the floor, width, height, door.
OPENINGS={
 407:[(1,0,3.55,.63,.97),(2,-3.7,.85,.88,1.6),(2,-.2,.05,1.05,2.2,True),(2,3.4,.85,.88,1.6),
      (-2,-3.4,.85,.88,1.6),(-2,0,.85,.88,1.6),(-2,3.4,.85,.88,1.6),(1,-1.6,.85,.88,1.6),(1,1.6,.85,.88,1.6)],
 410:[(-1,0,.02,1.0,2.1,True),(-1,-2.9,1.2,.95,1.75),(-1,2.9,1.2,.95,1.75),(1,-2.4,.02,2.4,2.8,True),(1,2.4,.02,2.4,2.8,True),
      (2,-3.6,1.2,.95,1.7),(2,3.6,1.2,.95,1.7),(-2,-3.6,1.2,.95,1.7),(-2,3.6,1.2,.95,1.7)],
 418:[(-1,-1.55,4.4,.9,1.7),(-1,1.35,4.4,.9,1.7),(-1,-2.2,.8,.9,1.75),(-1,0,.05,1.1,2.4,True),(-1,2.2,.8,.9,1.75),
      *[(k,j,z,.85,1.6) for k in (-2,2) for z in (.85,3.9) for j in (-5.6,-1.9,1.9,5.6)],(1,-1.6,4.2,.85,1.6),(1,1.6,4.2,.85,1.6),(1,0,.05,1,2.3,True)],
}
for one,door in ((415,-2.3),(416,-2.5)):
 OPENINGS[one]=[(-1,0,4.35,.5,1.2),(1,0,4.35,.6,1.1),(-1,door,.05,1.0,2.3,True),(-1,0,.8,.9,1.75),(-1,2.4,.8,.9,1.75),
  *[(k,j,.8,.85,1.6) for k in (-2,2) for j in (-3.3,1.5,3.9)],(1,-2,.8,.9,1.7),(1,2,.8,.9,1.7)]
# AL shows the south wall of the south one. It is blank but for two windows toward its far end.
OPENINGS[416]=[q for q in OPENINGS[416] if q[0]!=2]+[(2,.75,1,.65,1.5),(2,2.5,1,.65,1.5)]

levels=grades["south_end"]
fences=json.loads((DATA/'fences_south.json').read_text())
# Rows of the schedule changed after a photograph, and the draws of the
# random stream their windows used before. The rest of the town keeps its own.
REDRAWN={407:26,410:0,415:30,416:30,418:74,423:18}

def interp(x,p):
 i=min(len(p)-2,max(0,bisect_right([q[0] for q in p],x)-1))
 (a,b),(c,d)=p[i:i+2]
 return b+(d-b)*max(0,min(1,(x-a)/(c-a)))

# Plan traces in metres south of Mill. Change of slope visible at the top
# of the beach in SPL 5110 / 5200. Edges between exposures are interpolated.
def shore(x,y):
 # Metres inside the bank between Commercial and Third, negative on the flats.
 line=levels["jackson_bank"]["line"];inside=False;near=1e9
 for (a,b),(c,d) in zip(line,line[1:]+line[:1]):
  t=max(0,min(1,((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2)))
  near=min(near,hypot(x-a-t*(c-a),y-b-t*(d-b)))
  if (b>y)!=(d>y) and x<(c-a)*(y-b)/(d-b)+a:inside=not inside
 return near if inside else -near

def bank(x,y):
 return interp(shore(x,y),levels["jackson_bank"]["profile"])

# AS shows water in the pool south of the pier, so the beach ends below it.
def terrain(u,v,end=352):
 h=spit(u,v,end)
 if u<56 or v>-184:return h
 from seattle.builders.pioneer_place import world
 x,y=world(u,v)
 # East of -325 the regional ground takes over, with the same bank.
 return max(h,bank(x,y)-.3*max(0,x+325))

def spit(u,v,end=352):
 s=-v
 if s<=242 and -41<=u<=40:return interp(u,list(zip(cols,sections[0])))
 west=interp(s,[(184,-41),(193,-66),(219,-61),(241,-54),(268,-52),(278,-54),(290,-56),(304,-56),(312,-56.5),(322,-56.5),(331,-56),(340,-54),(347,-40),(354,-12),(361,0)])
 east=interp(s,[(205,139),(235,145),(269,143),(277,136),(288,106),(301,91),(320,77),(337,70),(346,64),(352,48),(356,15),(361,2)])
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
 # AL and AQ show the foot of the lean-to and the low shed behind the Felker
 # House about a metre below the street side of the yard. AQ has the west wall of
 # the lean-to meet the ground at -50.7 over its whole length. In AL a post under
 # the privy reaches below -51.3.
 land-=max(0,min(1,(-u-42)/5,(s-309.5)/3.5))*(1-.1*max(0,min(1,(s-322)/16)))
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

def levels_of():
 """The ground by its columns and rows, and the strip north of it to Washington."""
 def grid(us,vs):return dict(us=us,vs=vs,grid=[[round(terrain(u,v),4) for u in us] for v in vs])
 us=sorted(set(cols+list(range(-90,-40))+list(range(-40,41,2))+list(range(40,144,2))+list(range(146,234,3))+[-61.3,-60.69,139]))
 vs=sorted(set(list(range(-383,-241,2))+list(range(-379,-240,2))+[-316.42,-242]))
 north=[-242,-239,-235,-231,-227,-223,-219,-215,-211,-208,-205,-201,-197,-193,-190,-187,-184]
 return grid(us,vs)|dict(north=grid(us,north))

def landform(t,frame):
 x,y=frame(0,0)
 def draw(us,vs,grid,extension=False,**_):
  def pt(i,j):return (x+us[i],y+vs[j],grid[j][i])
  for i,u in enumerate(us[:-1]):
   for j,v in enumerate(vs[:-1]):
    if extension and (-41<=u<40 or (u>=40 and v>=-205)):continue
    corners=pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1)
    if max(q[2] for q in corners)<-54.8:continue
    road=(-9.03<=u<10 or (-288<=v<-270 and -55<=u<186) or (88<=u<108 and v>=-300))
    t.face(62 if min(q[2] for q in corners)<-52.12 else 46 if road else 49,*corners)
 g=levels_of()
 draw(**g)
 draw(**g['north'],extension=True)
 return g

YARD_DECK=-51.16

def strip(u,v,a,b,w,z,h=None,piers=False,rail=False):
 """A walk or deck from one end to the other as src/city.js walks on it: start,
 direction, length, half the width, height and rise per metre."""
 if h is None:h=z
 span=hypot(a-u,b-v)
 return [u,v,(a-u)/span,(b-v)/span,span,w/2,z,(h-z)/span]

def coal_way():
 """The middle of the high track on the coal wharf. W and AQ show a low deck at the
 level of the yard and beside it a single high track that climbs all the way out.
 AQ gives the edges and W the heights. W follows it to about u -336."""
 from seattle.builders.railways import smooth
 z=YARD_DECK
 knots=[(-22,-373.2,z),(-26,-372.2,z),(-42,-370.4,-50.55),(-61.6,-367.9,-49.8),(-79,-363.2,-49.2),(-102,-357,-48.65),(-128,-349.4,-48.05),(-157,-341,-47.4),(-180,-335.2,-47),(-200,-331.2,-46.65),(-213,-328.5,-46.35),(-227,-325.3,-46.05),(-243,-320.8,-45.8),(-271,-311,-45.4),(-303,-300,-45.2),(-336,-288.6,-45.1)]
 return smooth(knots,6.4)

def low_way():
 """The middle of the low deck of the coal wharf."""
 from seattle.builders.railways import smooth
 low=[(-61,-364.4),(-79,-355.6),(-107,-347),(-138,-338.6),(-176,-328.3),(-201,-323.2),(-229,-317),(-245,-311.4),(-268,-302.8),(-300,-291.8),(-333,-280.3)]
 return [p[:2] for p in smooth([(*p,0) for p in low],7)]

def ramp_of(cp):
 a,b,h=cp(37)
 return [(a,b,h),(13,-370.1,-50.6),(55,-369.1,-49.6),(90,-367.9,-49.16)]

def decks(cp):
 """Every walk and deck in the order of drawing: ends, width, heights of the ends."""
 z=YARD_DECK
 out={}
 # Raised walks on the approaches, stopping at 66 ft crossings.
 out['streets']=[(u,-a,u,-b,1.86,terrain(u,-a)+.17,terrain(u,-b)+.17) for u in (-8.81,8.68)
                 for a,b in [(243,258),(258,268.5),(289,306),(306,320),(320,331)]]+[
  (-12,-287,-30,-287,1.81,-50.13,-49.81),
  (-30,-287,-42.4,-287,1.81,-49.81,-49.81),
  (-51.3,-297,-51.3,-311.3,1.48,-49.47,-50.1),
 ]
 # AL looks along this plank walk from the railway. A low timber edges it.
 out['edged']=[(-51.15,-a,-51.15,-b,2.55,terrain(-51,-a)+.27,terrain(-51,-b)+.27) for a,b in ((319.5,325),(325,331))]
 out['yard']=[
  (-42.5,-344.6,-34,-347.6,1.5,-51.17,-51.2,True),
  (-34,-347.6,-25,-347.6,1.5,-51.2,None,True),
  # One modest pile landing aligned with Jackson, as seen from the south.
  (-47,-278.35,-69,-278.35,4.6,-50.01,-51.4,True),
  (-69,-278.35,-119,-278.35,4.6,-51.4,None,True),
  # Narrow approach walks. Two gates at the Plummer home.
  (34,-269.99,86,-269.99,1.66,terrain(34,-269.99)+.14,terrain(86,-269.99)+.14),
  (106.68,-267.97,106.68,-224,1.68,-51.22,-51.46),
  (106.68,-224,106.68,-205,1.68,-51.46,-51.34),
  (108.4,-270.11,136.5,-270.11,1.6,-51.225,-51.23),
  (87.68,-244.8,87.68,-223.4,1.47,-51.29,-51.36),
  # King Street pile work and its eastward continuation across the flats.
  # The plan comes from AS, drawn out on the level of the deck.
  # Commercial Street bends west around the board shop to the yard.
  (3,-333.8,-6.6,-344.8,7,-50.77,z,True),
  (-7,-341.8,-7,-354.6,7,z,None,True),
  (-52,-331,-56,-354.6,24,z,None,True),
  (-66,-362.9,-4.6,-362.9,16.6,z,None,True),
  (-46,-376.7,161,-376.7,11.2,z,None,True),
  # The pier north of the pool. AS shows it stripped to its caps in 1880.
  # The print of 1878 still draws it planked.
  (-4.6,-358,52,-358,8.8,z,None,True),
  (52,-365.5,90,-365.5,11.4,z,None,True),
  # The plank street from the lots to the yard.
  (96,-325.5,90.26,-361.3,19,-51.3,z-.02,True),
  # Lumber south of the tracks.
  (76.5,-391,161,-391,17.4,z,None,True),
  # The sash works and the wharf of the gabled building behind them, from AT.
  (-43,-403.15,3,-403.15,41.7,z,None,True),
  (3,-410.5,37,-410.5,29,z,None,True),
  (110.6,-419.2,110.6,-462.5,13,z,None,True),
  # Low outer landing with rough-sawn boards and a line of mooring posts.
  (-36,-416,-80,-416,9.3,z,None,True),
 ]
 # Decks of one date. The freight sheds of the print stood in 1878,
 # the depot in the summer of 1880. See the shader for the two masks.
 out['early']=[
  (102.5,-341.5,124,-341.5,13,z,None,True),
  # The southern pier left the tracks directly, and the first trestle had only
  # its own width, where the deck of the engine house was laid later.
  (110.6,-399.5,110.6,-419.4,13,z,None,True),
  (131,-399.5,132.8,-409,4.6,z,None,True),
  (132.8,-408.6,138.6,-417.3,4.6,z,None,True),
  # The apron of the long shed S2171, as the print draws it.
  (-43,-392.5,-67,-392.5,21,z,None,True),
  # Planking before the two stores S2140 and S2141, open in AS.
  (-11.9,-338.9,-11.9,-356.3,3,z,None,True),
 ]
 out['later']=[
  (90,-365.5,123,-365.5,11.4,z,None,True),
  (104,-409.5,161,-409.5,19.4,z,None,True),
 ]
 way=out['coal']=[]
 for (u,v,H),(A,D,K) in zip(coal_way(),coal_way()[1:]):
  if u>-25.9:continue
  length=hypot(A-u,D-v);dx=(A-u)/length;dy=(D-v)/length
  far=length+.16
  way.append((u-dx*.16,v-dy*.16,u+dx*far,v+dy*far,4.2 if u>-227.1 else 7.65,H,K,True))
 out['low']=[]
 for (u,v),(A,D) in zip(low_way(),low_way()[1:]):
  e=.35/hypot(A-u,D-v)
  out['low'].append((u-(A-u)*e,v-(D-v)*e,A+(A-u)*e,D+(D-v)*e,11,z,None,True))
 # What AS shows laid of the street along King, and the whole of it from 1881.
 # The deck went on beside the bend of the trestle, with a train of coal cars at its north edge.
 out['later']+=[(125.5,-374.7,215,-373.2,9.8,z-.05,None,True),(215,-372.7,300,-371.2,8,z-.05,None,True)]
 # The pier of the two tracks. AS shows it as far as u 16. From there it runs on to the wharf of S1701 as a guess.
 out['later'].append((3,-385.6,34,-398.2,5.8,z-.02,None,True))
 out['laid']=[(1.5,-358,9,-358,7.7,z,None,True),(9,-355.75,31,-355.75,3.1,z,None,True)]
 out['street 1881']=[(-4.6,-358,52,-358,8.8,z,None,True)]
 ramp=ramp_of(cp)
 out['ramp']=[(u,v,A,D,2.7,H,K,True) for (u,v,H),(A,D,K) in zip(ramp,ramp[1:])]
 return out

def paths(cp):
 return [strip(*q) for rows in decks(cp).values() for q in rows]

# (id, description, center, dimensions, orientation of gable face, floor,
# peak, eave, cladding, facade pattern, sources and uncertainty)
def schedule(cp):
 m,n,z=cp(35)
 i,j,k=cp(56);r,s,q=cp(55)
 return [
 (407,'Commercial · house with a gallery',-19.3,-326.1,6.24,11.46,-pi/2,-50.3,-43.79,-46.26,1,'cottage','AL AQ',[],'AL and AQ agree on the west gable to about 5 pixels. A clapboard addition stands against it, and a gallery runs along the south side. The depth toward the street is estimated from the 1888 dwelling. Its presence in 1878 is uncertain.'),
 (408,'Felker yard · low board shed',-46.15,-334.8,5.1,7.7,0,-51.45,-48.55,-50.05,22,'lean','AL AQ',[],'Low gabled board shed at the foot of AL. Both side eaves are visible there, and the west side in AQ. Floor estimated.'),
 (409,'King approach · gabled board shed',-30.5,-325.4,5.2,4.9,-pi/2,-50.15,-46.72,-47.86,23,'lean','AQ AL',[],'Small gabled shed west of the white house in AL, with a lower annex on its west end. The gable also shows in AQ. The foot of its south wall is at 1143 in AL, height -50.2. It is a small outbuilding known only from these views of 1881 and 1883. The print of 1878 does not draw it.'),
 (410,'South end · shore store',-18,-350.1,9.35,14,-pi/2,-51.4,-44.6,-47.8,22,'stores','AQ',[],'Dark board building with its west gable toward the wharf in AQ. A small door and two windows are visible. AS of the summer of 1880 shows planking and open deck here, and AL has open ground up to about 28 metres west of Commercial Street, so the store came after them. The place in depth and the length are estimated. Glover draws two long stores here in 1878.'),
  (411,'King Street · small board shed',12.1,-351.9,2.3,2.6,0,-51.16,-47.4,-48.65,22,'lean','AS',[],'Small shed with a gable to the south, behind the board shop in AS. It is known only from this view of the summer of 1880.'),
  (413,'King Street · board shop',3.5,-348.9,7.95,12.3,pi/2-.05,-51.16,-45.8,-48.4,22,'shop','AS',[],'The dark board building at the left of AS. Two narrow troughs of boards lie on its shingles, and a tall stovepipe stands near the far end. Two tall windows face the street along King. Glover draws a gabled barn here with a wide door toward Commercial. AS sees only a part of the west gable, and it is blank there.'),
  (414,'King Street · outhouse',17.8,-353.9,1.5,1.5,0,-51.16,-48.6,-49.3,22,'lean','AS',[],'The outhouse at the picket fence beside the open pier in AS.'),
 (415,'Commercial · north twin gable',21.95,-244.42,7.75,10.3,-pi/2,-50.3,-42.31,-45.9,2,'cottage','AL',[],'North one of two white gables right of the Arlington in AL. An arched porch faces Commercial Street. The front stands at the street line of the 1884 sheet, and the picture then gives its width and heights.'),
 (416,'Commercial · south twin gable',21.95,-253.98,8,10.3,-pi/2,-50.3,-42.26,-45.92,2,'cottage','AL',[],'South one of the two white gables in AL, with the same arched porch. Occupant and construction date unresolved.'),
 (417,'North of Jackson · yard building',-25.6,-260.76,6.3,8.7,0,-50.73,-46.48,-47.9,22,'work','AL',[],'A small board shed with a pale roof that falls west, behind the Felker House in AL. Its foot gives the place, to about 5 metres along the line of sight.'),
 (418,'Commercial · boarding house with a veranda',21.05,-316.7,7,15,-pi/2,-50.47,-41.6,-44.6,2,'boarding','AQ',[],'White west gable with two upper windows over a veranda, in AQ. The picture gives the width and height at the street line of the 1884 sheet, where a boarding house stands. The length follows that sheet.'),
 (419,'King Street · freight depot',(i+r)/2,(j+s)/2,7.4,hypot(r-i,s-j),atan2(s-j,r-i)-pi/2,-51.16,(k+q)/2,-43.43,2,'depot','AS AQ AU',[55,56],'Both ends of the long ridge are measured. The west end follows the two upper windows and the entrance in AS of the summer of 1880. W of 1877 to 1879 has open water at this place and the print of 1878 has no such building. It therefore shows only with AS, AT, AQ and AU and not in the scene of 1878.'),
  (420,'Railway · engine house',142,-397.5,12.4,33,pi,-51.16,-45,-47.6,22,'engine','AQ AS AT AU',[54],'Long board shed with a row of windows and a vent on the ridge. The north end agrees in AQ and AS, the south end in AQ and AT. AQ and AT also show a second, higher shed at the south end. It is left out, because no view before 1880 has it. The print of 1878 draws open water south of the track here, and W, of 1877 to 1879, sees only trees in this direction. It therefore shows only with the photographs of 1880 and later.'),
  (421,'King Street · trackside cabin',104.5,-384.6,6.1,8,pi/2,-51.16,-46.5,-48.3,23,'work','AS',[],'The board shed right of the tracks in AS of the summer of 1880, on the lumber deck. The print of 1878 draws no building beside the track here, so it shows only with the photographs of 1880 and later.'),
  (422,'Railway · white office',110.6,-391.6,4.1,6,pi/2,-51.16,-46.8,-47.75,1,'cottage','AS',[],'The small white building behind the board shed in AS of the summer of 1880. Its use is inferred. The print of 1878 does not draw it, so it shows only with the photographs of 1880 and later.'),
 (423,'Sash and door works',m+9,n+15.75,18,19.7,0,-51.16,-42.42,z,22,'factory','AT AQ AU',[35,39,40,52],'The sign ends, the eave and the smokestack are anchored. AQ of 1883 and a stereo view of the coal wharf, labelled about 1878, both show the north gable at the smokestack, with a lean-to under it. In the stereo view the south end is a gable as well. AT of the summer of 1880 and AQ show a hipped addition of six metres there, so the addition appears only with the later photographs. The openings are interpreted. W, taken before the fire of July 1879, has open bay here, so it is older than the works that the print of 1878 draws.'),
 ]

def kerb(t,x,y,z,r,n=24):
 """The ring of squared timber on the planks, in which a turntable turns."""
 for i in range(n):
  a,b=2*pi*i/n,2*pi*(i+.96)/n
  low,top=[[(x+(r+o)*cos(q),y+(r+o)*sin(q),h) for q,o in ((a,.04),(b,.04),(b,.3),(a,.3))] for h in (z,z+.07)]
  t.chunk(x,y,1)
  for j in range(4):t.face(22,low[j-1],low[j],top[j],top[j-1])
  t.face(22,*top)
 t.chunk()

def build(t,frame,register,barrier,cp,g):
 # Windows and pickets draw from their own numbers. The plants below keep
 # the draws they had before the yard was redrawn from AS.
 rng=Random(1879)
 F,B,L=t.face,t.box,t.pole
 x,y=frame(0,0)
 def p(u,v,z):return x+u,y+v,z
 def box(m,u,v,z,w,d,h):B(m,*p(u,v,z),w,d,h)
 def pole(m,a,b,r,r2=None,n=6):L(m,p(*a),p(*b),r,r2,n)
 def lod(u=0,v=0,n=0):t.chunk(x+u,y+v,n)
 def stop(u,v,w,d):barrier(x+u,y+v,w,d)
 # Each strip is also a navigation surface including sloped and skew decks.
 paths=g['paths']=[]
 def deck(*ends,owner=None,**options):
  # A walk on short posts is a thing of its own. The decks on piles are one wharf.
  piers=len(ends)>7 and ends[7] or options.get('piers')
  name=owner or 'wharf:king'+{0:'',64:'-later',128:'-early'}[t.mask] if piers else 'walk'
  with t.owners.of(name,each=not piers):planks(*ends,**options)
 def planks(u,v,a,b,w,z,h=None,piers=False,rail=False):
  if h==None:h=z
  span=hypot(a-u,b-v); dx=(a-u)/span;dy=(b-v)/span
  t.owners.note('paths');paths.append(strip(u,v,a,b,w,z,h))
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
 planned=decks(cp)
 for q in planned['streets']:deck(*q)
 for q,(a,b) in zip(planned['edged'],((319.5,325),(325,331))):
  deck(*q)
  pole(22,(-52.55,-a,terrain(-52.5,-a)+.3),(-52.55,-b,terrain(-52.5,-b)+.3),.15,None,4)
 for q in planned['yard']:
  # The pier along King was a street under construction in AS.
  t.mask=128 if q[:2]==(-4.6,-358) else 0
  deck(*q)
 t.mask=0
 z=YARD_DECK
 t.mask=128
 for q in planned['early']:deck(*q)
 t.mask=64
 for q in planned['later']:deck(*q)
 for q in planned['laid']:deck(*q,owner=king.YARD_1880)
 for q in planned['street 1881']:deck(*q,owner=king.STREET_1881)
 t.mask=0
 # A railing beside the pool. AS has none along the plank street.
 for (u,v),(A,D) in [((-4.6,-358.9),(-6,-369.6))]:
  # AS has one rail and a timber along the edge beside the pool.
  n=max(1,round(hypot(A-u,D-v)/1.8))
  with t.owners.of('wharf:king'):
   for j in range(n+1):box(22,u+(A-u)*j/n,v+(D-v)*j/n,z,.11,.11,.88)
   pole(23,(u,v,z+.86),(A,D,z+.86),.05,None,4)
   pole(22,(u+.2,v,z+.12),(A+.2,D,z+.12),.16,None,4)
  stop((u+A)/2,(v+D)/2,abs(A-u)+.1,abs(D-v)+.1)
 # Narrow-gauge track. Rails three feet apart, laid along a smooth line.
 from seattle.builders.railways import CROSSOVER,FORK,LEAD,LOW,LOW_SIDES,NORTH,SIDING,TABLE,THROUGH,low_tracks,smooth,wharf_track,yard_1878
 def track(line,ties=True,owner='rails:king'):
  with t.owners.of(owner):iron(line,ties)
 # What AS and AQ show where the scene of 1878 has the switches of railways.py.
 LATER_RAILS='rails:king-later'
 def iron(line,ties=True):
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
 way=g['rail']=coal_way()
 coal=iter(planned['coal'])
 for i,((u,v,H),(A,D,K)) in enumerate(zip(way,way[1:])):
  length=hypot(A-u,D-v);dx=(A-u)/length;dy=(D-v)/length
  def on(s,l,d):return u+dx*s-dy*l,v+dy*s+dx*l,H+(K-H)*s/length+d
  if u>-25.9:continue
  wide=4.2 if u>-227.1 else 7.65
  deck(*next(coal))
  # Curbs and braces go when the wharf goes.
  with t.owners.of('wharf:king'):
   for l in [-wide/2+.3,wide/2-.3]:
    pole(23,on(0,l,.089),on(length,l,.089),.116,None,4)
    if H-z>1.6:
     # Timber braces between the bents stop above the lower deck.
     pole(22,on(0,l,-.56),on(length,l,max(-4.57,z+.3-H)),.115,None,4)
     pole(22,on(0,l,max(-4.57,z+.3-H)),on(length,l,-.56),.115,None,4)
 track([p for p in way if p[0]>-227.1])
 # A switch, then two tracks to the end.
 for side in (-1,1):track(wharf_track(way,side))
 for q in planned['low']:deck(*q)
 # Three tracks on the low deck, joined at the yard. Their number is from AQ.
 # In the yard they cross the high track, whose planks have begun to climb there, and one another.
 # The south one runs into the legs of the high track where that grows wide for its two tracks.
 for side,line in low_tracks().items():
  _,_,first,last=LOW_SIDES.get({-1:'low-north',1:'low-south'}.get(side),(0,0,LOW,None))
  track(smooth([(-24,-376.6 if side<0 else -374.6,z),(-44,-370.2+side*1.6,z)]+line[:1],5)[:-1]+line[:first+1],False,LATER_RAILS)
  track(line[first:last],False)
  if last:track(line[last-1:],False,LATER_RAILS)
 # The raised coal track of AS. It climbs from the yard beside the pool and
 # ends in the air above the plank street. AQ of 1883 shows it as well.
 # No source tells whether it stood in 1878.
 a,b,h=cp(37)
 ramp=ramp_of(cp)
 for q in planned['ramp']:deck(*q)
 with t.owners.of('wharf:king'):
  box(22,89.7,-367.9,-49.1,.3,2.6,.35)
  # The surveyed foot of the ramp, a short timber between the rails.
  box(22,a,b,h-.1,.36,.36,.14)
 track([(-24,-370.4,z),ramp[0]],False,LATER_RAILS)
 track(ramp,False)
 # Caps of the piles show along the south side of the ramp.
 with t.owners.of('wharf:king'):
  for (u,v,H),(A,D,K) in zip(ramp,ramp[1:]):
   n=ceil(hypot(A-u,D-v)/1.9)
   for j in range(n):
    q=(j+.5)/n;U,V,W=u+(A-u)*q,v+(D-v)*q,H+(K-H)*q;lod(U,V,1)
    for k in range(max(1,ceil((W-z-.3)/.62))):box(16,U,V-.1,W-.55-.62*k,.3,3.1,.3)
  lod()
 # Yard tracks and switches, traced from AS on the level of the deck.
 north=smooth([(*p,z) for p in NORTH])
 track(north[:FORK+1],False,LATER_RAILS)
 track(north[FORK:],False)
 track(smooth([(*p,z) for p in THROUGH]),False)
 track(smooth([(*p,z) for p in [(2.5,-381.1),(11.4,-380.3),(21.6,-378.9),(35.5,-377.3),(53.5,-376.3),(64.2,-374.4),(73.9,-373.1),(93.5,-372.7)]]),False,LATER_RAILS)
 track(smooth([(*p,z) for p in SIDING]),False)
 # Two tracks leave the deck on a pier of their own at the lower right of AS, and the siding goes on beside the lumber.
 for line in [[(-20,-375.4),(-12.6,-378.3),(-5.7,-380.9),(1,-383.2),(9.6,-386.8),(15.1,-389),(33,-396.4)],
  [(-12.6,-380.8),(-8.3,-382.9),(-2.5,-385.2),(4.5,-387.4),(12,-390.4),(26,-396.4)],
  [(96.8,-380.2),(125,-379.2),(161,-378.5)]]:
  track(smooth([(*p,z) for p in line]),False,'rails:king-1880')
 # AS of 1880 no longer has it.
 # The line of 1877 crosses the deck to the first trestle at the southeast
 # corner. No photograph shows this end of it. The curve is the easiest one
 # that clears the sheds and the engine house. The knots are in railways.py.
 from seattle.grades import grades as levels
 first=levels['beacon_hill']['first_trestle']['points']
 track(smooth([(*p,z) for p in [*LEAD,*first[:2]]])[:-2],False,'rails:king-lead')
 # The crossover that lets a coal train out past the siding. Its place is a guess.
 track(smooth([(*p,z) for p in CROSSOVER]),False,'rails:king-lead')
 # What joins these tracks in 1878, and the turntable. All of it is a guess, see railways.py.
 ours,middle=yard_1878()
 for row in ours.values():
  if row['lay']:track(row['lay'],False,'rails:yard')
 with t.owners.of('rails:yard'):
  kerb(t,x+middle[0],y+middle[1],z,TABLE)
  # Timber across the rails where a track ends.
  for name,end in (('siding',-1),('through',-1),('low',-1),('low-north',-1),('low-south',-1)):
   (a,b,h),(c,d,_)=ours[name]['points'][end],ours[name]['points'][end-1]
   long=hypot(a-c,b-d);dx,dy=(a-c)/long,(b-d)/long
   lod(a,b)
   for l in (-.62,.62):pole(39,(a-dy*l,b+dx*l,h-.1),(a-dy*l,b+dx*l,h+.95),.13,None,4)
   pole(23,(a-dy*.95,b+dx*.95,h+.72),(a+dy*.95,b-dx*.95,h+.72),.17,None,4)
 lod()
 # The railway leaves the yard over the flats, beyond the walk, in beacon.py.
 # The covered car of AS on the north track.
 with t.owners.of('car:king'):
  U,V,w,d=king.car(box,F,pole,p,z)
  t.block(x+U,y+V,w,d)  # and not stop(), which would be in the way before the car is there
 # Evidence-specific elevations, measured roofs and different openings
 # for the houses, sheds and industrial structures.
 for sid,title,U,V,w,d,spin,fl,ridge,eave,wall,kind,frames,controls,note in schedule(cp):
  if sid in king.ROWS:
   t.mask=64 if sid in YARD else 0
   king.put(t,sid,title,None if sid in YARD else register);t.mask=0;frame(U,V,spin);lod()
   continue
  x,y=frame(U,V,spin)
  draw=rng
  if sid in REDRAWN:
   for j in range(REDRAWN[sid]):rng.choice([6]*6)
   draw=Random(sid)
  # The railway buildings of 1880 and the store of 1883 leave the walk of 1878 open.
  if sid in YARD:t.mask=64;t.footprints.append([*t.transform(x,y),w,d,t.angle])
  else:register(x,y,w,d,title)
  r=w/2;s=d/2
  trim=4 if wall in [1,2,24] else 2 if wall==20 else 23
  box(wall,0,0,fl,w,d,eave-fl)
  box(22,0,0,fl-.28,w+.065,d+.07,.28)
  for side in [-1,1]:
   for j in range(ceil(d/2.9)+1):
    box(39,side*(r-.19),-s+j*d/ceil(d/2.9),fl-5.27,.22,.22,5.03)
   F(wall,p(-r,s*side,eave),p(0,s*side,ridge),p(r,s*side,eave))
   if w>5:box(39,0,side*(s-.12),fl-5.27,.22,.22,5.03)
   for q in [-1,1]:
    box(trim,side*(r-.03),q*(s-.03),fl,.144,.147,eave-fl)
    pole(trim,(0,q*(s+.19),ridge),(side*(r+.26),q*(s+.19),eave-.12),.09,None,4)
   a=side*(r+.28)
   F(15,p(0,-s-.21,ridge),p(a,-s-.21,eave-.12),p(a,s+.21,eave-.12),p(0,s+.21,ridge))
   if sid in (415,416):king.shingles(t,p(a,-s-.21,eave-.1),p(a,s+.21,eave-.1),p(0,s+.21,ridge+.02),p(0,-s-.21,ridge+.02),[8,15],seed=sid+side)
   box(trim,a,0,eave-.27,.107,d+.46,.176)
  box(19,0,0,ridge-.025,.149,d+.46,.059)
  if kind!='factory' and sid not in (407,410,415,416):
   ht=.88
   box(17,-.47,-s*.42,ridge-1.1,.46,.43,ht+1.1)
   box(17,-.47,-s*.42,ridge+ht-.08,.58,.53,.124)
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
    lit=draw.choice([6,6,6,6,8,9]) if kind!='stores' else 6
    F(lit,*(p(*P(a,.086,b)) for a,b in [(-width/2,0),(width/2,0),(width/2,ht),(-width/2,ht)]),uv=True)
    for j in [-1,1]:rect(trim,j*width/6,.113,0,.031,.044,ht)
    for j in [.25,.5,.75]:rect(trim,0,.121,ht*j,width,.051,.059 if j==.5 else .029)
  for face,off,sill,wide,high,*door in OPENINGS.get(sid,[]):aperture(face,off,fl+sill,wide,high,bool(door))
  # The sash works have wide doors and windows in rows. The rest have a list of openings.
  for face in [-1,1] if sid not in OPENINGS else []:
   for j in range(2):aperture(face,(j-.5)*w/2,fl+.02,min(3.7,w/2*.57),min(3.7,eave-fl-.3),True)
   if ridge-eave>1.5:aperture(face,0,eave+.19,.74,.82)
  for face in [-2,2]:
   nr=max(1,int(d/(4.1 if kind=='stores' else 3.06)))
   for j in range(0 if sid in OPENINGS else nr):
    T=d*((j+.5)/nr-.5)
    if j in (1,nr-2):aperture(face,T,fl,2.32,2.69,True)
    else:aperture(face,T,fl+.93,.88,min(1.6,eave-fl-1.21))
   if kind in ('stores','factory'):
    for j in range(ceil(d/.27)):box(16,face*(r+.01)/2,-s+.27*j,fl,.047,.026,eave-fl)
  t.mask=0
  lod()
 x,y=frame(0,0)
 king.yard(t,frame,box,pole,lod,terrain)
 king.mill(t,frame,pole,lod,terrain)
 # Parts of these buildings that AL shows beside the main roofs.
 def room(wall,l,r,s,e,foot,low,high,fall,cover=15):
  # A lean-to. 'fall' is the side of its low eave.
  register(x+(l+r)/2,y+(s+e)/2,r-l,e-s,'')
  box(wall,(l+r)/2,(s+e)/2,foot-1.2,r-l,e-s,low-foot+1.2)
  zs=dict(W=(low,high,high,low),S=(low,low,high,high))[fall]
  c=[(l,s),(r,s),(r,e),(l,e)]
  for (a,b),(q,h) in ((0,1),(1,2)),((2,3),(3,0)):
   for i,j in ((a,b),(q,h)):F(wall,p(*c[i],low),p(*c[j],low),p(*c[j],zs[j]),p(*c[i],zs[i]))
  k=(high-low)/((r-l) if fall=='W' else (e-s));g=.17
  edge=[(l-g,s-g),(r+(0 if fall=='W' else g),s-g),(r+(0 if fall=='W' else g),e+(0 if fall=='S' else g)),(l-g,e+(0 if fall=='S' else g))]
  F(cover,*(p(a,b,low+.05+k*((a-l) if fall=='W' else (b-s))) for a,b in edge))
  if wall==22 or wall==23:
   for j in range(1,ceil((r-l)/.27)):box(16,l+.27*j,s-.012,foot,.026,.03,low-foot)
   for j in range(1,ceil((e-s)/.27)):box(16,l-.012,s+.27*j,foot,.03,.026,low-foot)
 # The clapboard addition west of the white house, and its stovepipe.
 room(1,-27.75,-25.03,-329.15,-325.4,-49.7,-47.2,-46.25,'S')
 box(5,-26.95,-329.19,-48.75,.9,.06,1.3);box(6,-26.95,-329.23,-48.7,.78,.03,1.2)
 for q in (-.42,.42):box(4,-26.95+q,-329.25,-48.79,.08,.06,1.38)
 box(4,-26.95,-329.25,-48.12,.8,.06,.05)
 pole(5,(-26.5,-327.2,-46.75),(-26.5,-327.2,-45.45),.1,None,8);pole(5,(-26.5,-327.2,-45.45),(-26.5,-327.2,-45.3),.19,.02,8)
 # Its gallery on the south side.
 box(22,-21.25,-330.15,-49.93,7.4,1.85,.2)
 stop(-21.25,-330.15,7.4,1.85)
 for j in range(3):
  U=-24.8+j*3.45
  box(4,U,-330.95,-50.7,.13,.13,3.32)
 box(4,-21.25,-330.95,-47.5,7.4,.12,.17)
 F(15,p(-25.1,-331.2,-47.3),p(-17.45,-331.2,-47.3),p(-17.45,-329.2,-46.6),p(-25.1,-329.2,-46.6))
 # A lower annex at the west end of the board shed.
 room(22,-34.5,-32.95,-327.6,-324.9,-50.4,-48.35,-47.75,'W',22)
 # The veranda under the gable of the boarding house.
 box(22,12.6,-316.7,-50.67,1.9,7,.2);stop(12.6,-316.7,1.9,7)
 for j in range(4):box(4,11.8,-313.35-6.7*j/3,-51.2,.14,.14,4.2)
 box(4,11.8,-316.7,-47.2,.14,7,.24)
 F(15,p(11.45,-320.4,-46.98),p(13.55,-320.4,-46.4),p(13.55,-313,-46.4),p(11.45,-313,-46.98))
 # Porches of the twin gables. Three round-headed bays on the street, one on
 # each side, under a roof that falls toward the walk.
 for V0,V1 in ((-248.25,-240.6),(-257.95,-250.0)):
  l,r,foot,cap,spring=14.55,16.8,-50.02,-46.72,-47.75
  box(22,(l+r)/2,(V0+V1)/2,foot-.9,r-l,V1-V0,.9)
  stop((l+r)/2,(V0+V1)/2,r-l,V1-V0)
  bays=[((l,V0+(V1-V0)*j/3),(l,V0+(V1-V0)*(j+1)/3)) for j in range(3)]+[((l,V0),(r,V0)),((l,V1),(r,V1))]
  for (a,b),(c,d) in bays:
   for A,D in ((a,b),(c,d)):
    box(4,A,D,foot,.2,.2,cap-foot);box(4,A,D,foot,.3,.3,.3);box(4,A,D,spring-.12,.28,.28,.12)
   span=hypot(c-a,d-b);n=12;rad=span/2-.1
   for thick in (-.05,.05):
    dx,dy=((0,thick) if b==d else (thick,0))
    for j in range(n):
     q0,q1=pi*j/n,pi*(j+1)/n
     f0,f1=.5-cos(q0)*rad/span,.5-cos(q1)*rad/span
     h0,h1=spring+sin(q0)*(cap-spring-.12),spring+sin(q1)*(cap-spring-.12)
     F(2,p(a+(c-a)*f0+dx,b+(d-b)*f0+dy,h0),p(a+(c-a)*f1+dx,b+(d-b)*f1+dy,h1),p(a+(c-a)*f1+dx,b+(d-b)*f1+dy,cap),p(a+(c-a)*f0+dx,b+(d-b)*f0+dy,cap))
   box(4,(a+c)/2,(b+d)/2,cap-.04,abs(c-a)+.22,abs(d-b)+.22,.14)
  # The boards under the porch go down to the ground, and steps lead from its
  # middle bay to the street. A shed hides both in AL, so they are guesses.
  low=min(terrain(l-.1,V0+k*(V1-V0)/4) for k in range(5))
  box(22,l+.05,(V0+V1)/2,low-.3,.1,V1-V0,foot-.85-low+.3)
  for D in (V0+.05,V1-.05):box(22,(l+r)/2,D,low-.3,r-l,.1,foot-.85-low+.3)
  V=(V0+V1)/2;low=terrain(l-1.9,V);n=ceil((foot-low)/.2)
  for j in range(1,n):box(22,l-.27*(j-.5),V,foot-j*(foot-low)/n-.05,.29,1.5,.05)
  for D in (V-.75,V+.75):
   F(16,p(l,D,foot-.05),p(l,D,foot-.4),p(l-.27*(n-1),D,low-.1),p(l-.27*(n-1),D,low+.2))
   F(16,p(l,D,foot-.05),p(l-.27*(n-1),D,low+.2),p(l-.27*(n-1),D,low-.1),p(l,D,foot-.4))
  stop(l-.135*(n-1),V,.27*(n-1),1.5)
  F(15,p(l-.3,V0-.3,cap+.08),p(r,V0-.3,cap+.75),p(r,V1+.3,cap+.75),p(l-.3,V1+.3,cap+.08))
  for D in (V0,V1):F(2,p(l,D,cap+.1),p(r,D,cap+.1),p(r,D,cap+.72))
 # Small pitched west-facing sign, transcribed from the 1880 photograph.
 a,b,h=cp(40);c,d,k=cp(39)
 pole(4,(a,b,h),(c,d,k),.063,None,4)
 for U,V,H in [(a,b,h),(c,d,k)]:
  box(22,U,V,H-2.55,.118,.118,2.55)
  pole(22,(U,V,H-.25),(U+1.64,V,H-2.65),.068,None,4)
 box(2,(a+c)/2,(b+d)/2,(h+k)/2-1.46,.35,b-d,1.46)
 t.bins[t.tile][2].append(['SASH & DOOR FACTORY.',*t.transform(x+(a+c)/2-.188,y+(b+d)/2),(h+k)/2-.73,'W',b-d,1.47,t.angle])
 # A thin pole with scrolled irons at its foot stands on the middle of the board in AT.
 m,n,top=(a+c)/2,b+(d-b)*.49,(h+k)/2
 pole(4,(m,n,top),(m,n,top+4.3),.05,.03,6)
 for s in (-1,1):
  curl=[(m,n+s*(.12+.4*r*cos(q*pi/4)+.3),top+.32+.4*r*sin(q*pi/4)) for q in range(9) for r in [.75-.05*q]]
  for q in zip(curl,curl[1:]):pole(4,*q,.03,None,4)
 # The hipped addition at the south end, and the lean-to at the north gable.
 m,n,z=cp(35);l,r,far,near=m,m+18,n,n+5.9;ridge=-42.42;top=(m+9,near,ridge)
 t.mask=64
 box(22,m+9,(far+near)/2,-51.16,18,near-far,z+51.16)
 for q in ((l-.28,near),(l-.28,far-.2),(r+.28,far-.2)),((r+.28,far-.2),(r+.28,near)):
  for (a,b),(c,d) in zip(q,q[1:]):F(15,p(a,b,z-.12),p(c,d,z-.12),p(*top))
 t.mask=0
 l,r,near,far=m+.1,m+13,n+25.65,n+31.6;low=z-1.9
 register(x+(l+r)/2,y+(near+far)/2,r-l,far-near,'')
 box(22,(l+r)/2,(near+far)/2,-51.4,r-l,far-near,low+51.4)
 for u in (l,r):F(22,p(u,near,low),p(u,far,low),p(u,near,z-.15))
 F(15,p(l-.2,near,z-.02),p(r+.2,near,z-.02),p(r+.2,far+.25,low+.03),p(l-.2,far+.25,low+.03))
 for k in range(1,ceil((r-l)/.4)):box(16,l+.4*k,far+.012,-51.2,.03,.026,low+51.1)
 box(16,m+4,far+.03,-51.16,2.6,.09,2.4)
 a,b,h=cp(52)
 box(17,a,b,-51.28,1.43,1.46,4.73)
 pole(5,(a,b,-46.55),(a,b,h),.52,.34,11)
 for level in [.05,.25,2.1,4.2,6.3]:
  pole(16,(a,b,h-level-.11),(a,b,h-level),.416+.021*level,None,11)
 stop(a,b,1.52,1.52)
 # Split picket enclosures. Keep gates on the actual circulation paths.
 # The houses above may draw more or less. Everything below keeps its place.
 rng=Random(1879);rng.getrandbits(32*415)
 def fence(*ends):
  with t.owners.of('fence',each=True):pickets(*ends)
 def pickets(u,v,A,D,white=False,picket=True,draw=rng):
  n=ceil(hypot(A-u,D-v)/2.03);lo=None
  if draw is rng:stop((u+A)/2,(v+D)/2,abs(A-u)+.095,abs(v-D)+.095)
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
      w=draw.uniform(1.12,1.23)
      box(2 if white else 22,P,Q,H-.04,.083,.083,w)
      pole(2 if white else 22,(P,Q,H+w-.04),(P,Q,H+w+.089),.057,.004,4)
   lo=U,V,Z
 def boards(*ends):
  with t.owners.of('fence',each=True):upright(*ends)
 def upright(u,v,A,D,high,paint,draw):
  # Upright boards edge to edge on two rails.
  length=hypot(A-u,D-v);n=max(1,ceil(length/2.2));m=ceil(length/.21)
  dx,dy=(A-u)/length,(D-v)/length
  def edge(f,h):
   U,V=u+(A-u)*f,v+(D-v)*f
   return U,V,terrain(U,V)+h
  for j in range(n+1):
   U,V,Z=edge(j/n,0);lod(U,V,1)
   box(22,U+.07*dy,V-.07*dx,Z-.3,.12,.12,high+.3)
  for j in range(m):
   a,b,c=edge(j/m,-.12);U,V,Z=edge((j+.94)/m,-.12);top=high+.12+draw.uniform(-.03,.03)
   if j%10==0:lod(a,b)
   F(paint,p(a,b,c),p(U,V,Z),p(U,V,Z+top),p(a,b,c+top))
   F(paint,p(a+.03*dy,b-.03*dx,c),p(U+.03*dy,V-.03*dx,Z),p(U+.03*dy,V-.03*dx,Z+top),p(a+.03*dy,b-.03*dx,c+top))
  lod()
 # A number is a run of pickets that photographs contradict. The random
 # stream still passes over it.
 for ends in [
  (-31.3,-290,-11,-290,True),(-11,-290,-11,-302,True),(-11,-304,-11,-316.5,True),130,
  310,
  (10.5,-290,33,-290,True),(10.5,-290,10.5,-307,True),(10.5,-309,10.5,-317,True),
  (10.5,-319,10.5,-330,True),(10.5,-330,29,-330,True),(29,-330,29,-316,False,False),
  160,
  (10.5,-268,34,-268,True),140,
  (34,-268,34,-262,False,False),(-41,-268,-26,-268),(-41,-250,-41,-268,False,False),70]:
  if isinstance(ends,int):
   for j in range(ends):rng.random()
  else:fence(*ends)
 # Fences measured in the photographs, in world metres.
 from seattle.builders import pioneer_place
 for row in fences['fences']:
  line=[pioneer_place.local(*q) for q in row['line']]
  draw=Random(str(row['line']))
  for (a,b),(c,d) in zip(line,line[1:]):
   n=max(1,ceil(hypot(c-a,d-b)/2))
   for j in range(n):
    q=[a+(c-a)*j/n,b+(d-b)*j/n,a+(c-a)*(j+1)/n,b+(d-b)*(j+1)/n]
    stop((q[0]+q[2])/2,(q[1]+q[3])/2,abs(q[2]-q[0])+.095,abs(q[3]-q[1])+.095)
   if row['kind'] in ('boards','low'):boards(a,b,c,d,row['height'],row['paint'],draw)
   else:fence(a,b,c,d,row['paint'] in (1,2),row['kind']=='picket',draw)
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
 # Deciduous crowns in the AQ / AL silhouettes. Small bank scrub breaks
 # the exposed face into irregular patches. Keep a path around the trees.
 trees=[*[None]*18,(-45,-249,7.6),
        None,None,(25,-343,2.6),(30,-337,2.4),  # low in AS
        (13,-295,8.5),(25,-292,8.4),(35,-307,9.3),(40,-312,10.4),
        None,(30,-265,7.14),(49,-256,8.3),(52,-264,7.1)]
 # Point 294 is the foot of a tree seen from the north in W, AB and AR, which
 # leave its distance open. AQ puts its crown over the first tree of 'yard'.
 trees.append(None)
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
               (133.74,-215.43,10.46),(135.85,-225.05,6.96)])
 # AL counts the trees round the Felker House: three round crowns west of
 # the wing, two on Jackson Street east of it, a sapling at the
 # board fence. AQ adds one behind the boarding house.
 # None above stands for a tree that AL shows was not there.
 yard=[(-53.2,-302.6,10.4),(-46.3,-304.4,10.3),(-49.4,-308.2,9.4),(-24.66,-288.35,8.1),(-16.84,-288.35,8.2),
       (30.6,-325.2,9.2),(12.5,-246.8,4.2),(-35.6,-310.6,2.6),
       # A small fir and two bushes in AS.
       (47.1,-328.3,3.1),(45,-351,2.6),(80,-338,3.2),
       # The clump beside the white house in AS, and the tall tree behind it.
       (48,-336.5,5.6),(48,-341,5.4),(84,-325,12.5)]
 # Young trees in rows on the point south of Jackson. Glover draws about
 # thirty in 1878, and AS shows bushes there. Places and sizes are estimates.
 orchard=Random(1884)
 for i in range(7):
  for j in range(4):
   U=98+i*12+orchard.uniform(-2,2);V=-297-j*9.5+orchard.uniform(-1.6,1.6);S=orchard.uniform(2.6,4.3)
   X,Y=pioneer_place.world(U,V)
   # The barn S1920 and the sheds by the plank street keep their ground.
   if (U<127 and V>-317) or (U<129 and V<-332):continue
   if shore(X,Y)>7 and hypot(X+377,Y+923.5)>9:yard.append((U,V,S))
 g['trees']=[q for q in trees if q]+yard
 # AL shows the tree before the north twin gable as two thin bare stems from
 # one foot, with a light crown at the height of the eaves. The door and the porch
 # stay in view behind it. Its leaves, in May, are a guess.
 slim=(12.5,-246.8,4.2)
 def young(U,V):
  own=Random(415);Z=terrain(U,V)
  lod()
  stop(U,V,.2,.2)
  for a,b,h in ((-.5,.25,6.2),(.55,-.3,6.8)):
   fork=(U+a*.3,V+b*.3,Z+2.2);top=(U+a,V+b,Z+h)
   pole(39,(U,V,Z-.4),fork,.075,.06);pole(39,fork,top,.06,.015)
   for j in range(7):
    q=.42+.09*j;ang=j*2.4+a
    A=[u+(v-u)*q for u,v in zip(fork,top)];B=(A[0]+cos(ang)*.85,A[1]+sin(ang)*.85,A[2]+.55)
    pole(39,A,B,.02,.008,4)
    for i in range(3):
     w=own.uniform(.2,.33);c=ang+i*1.1;dx,dy=cos(c)*w,sin(c)*w
     P,Q,K=(B[n]+own.uniform(-.25,.25) for n in range(3))
     look=crown(i+j,'maple',U,V,True)
     F(53,(*p(P-dx,Q-dy,K-w),0,0,look),(*p(P+dx,Q+dy,K-w),255,0,look),(*p(P+dx,Q+dy,K+w),255,255,look),(*p(P-dx,Q-dy,K+w),0,255,look))
 stream=rng
 for index,tree in enumerate(trees+yard):
  if not tree:
   for j in range(255):rng.random()
   continue
  if index==len(trees):rng=Random(1881)
  U,V,S=tree
  if tree==slim:
   for j in range(255):rng.random()
   with t.owners.of('tree',each=True):young(U,V)
   continue
  S=clear(*pioneer_place.world(U,V),S,.4*S+.6)
  if index==old_count:
   garden_state=rng.getstate()
   rng.seed(437)
  if not S:
   for j in range(255):rng.random()
   continue
  Z=terrain(U,V)
  t.owners.start('tree',each=True)
  lod()
  stop(U,V,.41,.41)
  street_tree=U in (105.23,106.05)
  if street_tree:
   # things.json plants the two street trees after AX, which lacks them.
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
    dx=cos(q)*w;dy=sin(q)*w;tint=crown(i+j,'maple',U,V,True)
    F(53,(*p(P-dx,Q-dy,K-w),0,0,tint),(*p(P+dx,Q+dy,K-w),255,0,tint),(*p(P+dx,Q+dy,K+w),255,255,tint),(*p(P-dx,Q-dy,K+w),0,255,tint))
  t.mask=0
  t.owners.stop()
 rng=stream
 rng.setstate(garden_state)
 from seattle.builders import plummer
 plummer.build(t,frame,register,barrier,cp)
 # Driftwood on exposed strand and grasses on the lip of the bank.
 t.owners.start('ground')
 for j in range(6550):
  U=rng.uniform(-82,103) if j<3500 else rng.uniform(-80,-37);V=rng.uniform(-366,-248) if j<3500 else rng.uniform(-341,-271);Z=spit(U,V,359)
  # The bank south of Jackson came later, so its place in the stream stays.
  Q=terrain(U,V);dry=abs(Q-Z)>.05
  if Z < -54.6 or abs(V+278)<3 or abs(U)<10:continue
  angle=rng.uniform(0,pi)
  lod(U,V,1)
  # The beach is shorter than when this scatter was drawn. Skip what lay beyond.
  if Z<-53.48:
   if j%4==0:
    length=rng.uniform(.47,4.1)
    P,Q=U+cos(angle)*length,V+sin(angle)*length
    wood=rng.choice([16,22,23,39]);r=rng.uniform(.06,.18)
    if not dry:pole(wood,(U,V,Z+.074),(P,Q,terrain(P,Q)+.048),r,.048)
   else:
    r=rng.uniform(.058,.26)
    if not dry:pole(19,(U,V,Z-.13),(U+.067,V,Z+r*.41),r,.64*r,5)
  elif 88<U<108 and V>=-298:continue
  elif Z<-52.1 or (U>36 and abs(V+279)>11) or (U< -52 and V<-283):
   if dry:Z=terrain(U,V)
   if space(*pioneer_place.world(U,V))<.5:continue
   look=crown(j,'brush',U,V)
   for a0 in range(3):
    dx=cos(angle+a0)*.36;dy=sin(angle+a0)*.36
    F(53,(*p(U-dx,V-dy,Z-.32),0,0,look),(*p(U+dx,V+dy,Z-.32),255,0,look),(*p(U+dx,V+dy,Z+.43),255,255,look),(*p(U-dx,V-dy,Z+.43),0,255,look))
 # Partially submerged pile remnants, rough timber rafts, ramps and cargo.
 t.owners.stop()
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

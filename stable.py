"""S438. Northeast of Main & S Second. See public/survey/stable.html.
Glover gives the street elevations. Dimensions and hidden faces are estimates.
"""
import json
from math import pi
from pathlib import Path
from pioneer_place import world,angle

west,south,length,width=108.72,-175.42,21.4,10.7
u,v=west+length/2,south+width/2
floor=-51.21
eave,ridge=5.05,7.88
name="Main Street · probable Plummer stable"
def register_site():
 f=Path("register.json")
 rows=[r for r in json.loads(f.read_text()) if r['id']!='S438']
 rows.append(dict(id='S438',name=name,district='Main and South Second',
  stage='estimate',mesh='town',controls=[],views=['AB','AR'],walk='stable',
  parts=[[round(i,5) for i in (*world(u,v),length,width,angle)]],
  source='https://www.loc.gov/item/75696660/',evidence='survey/stable.html',
  notes="Glover draws a wide wagon entrance and two loft openings facing South Second. Seattle rented Mrs. Plummer’s stable for its fire engine. Property notices connect both the Plummers and W. H. Bow to lot 4 here in 1880. The 1878 occupant is uncertain. AB and AR provide context only."))
 f.write_text(json.dumps(rows,ensure_ascii=False,indent=1)+'\n')
if __name__=="__main__":register_site()

def build(t,frame,register,barrier,glass,walks):
 B,F,L=t.box,t.face,t.pole
 z=floor
 t.fittings.begin("S438")
 register(*frame(u,v),length,width,name)
 # West is the wagon end. Stop the solid shell short to leave a deep jamb.
 x,y=frame(west,v)
 def p(a,b,h):return (x+a,y+b,z+h)
 def box(m,a,b,h,w,d,c):B(m,*p(a,b,h),w,d,c)
 def beam(m,a,b,r):L(m,p(*a),p(*b),r,None,4)
 l,r=length,width/2
 recess=1.35
 bay=1.53
 box(39,l/2,0,-.66,l-.15,width-.14,.59)
 box(22,l/2,0,-.18,l+.08,width+.08,.18)
 box(2,(l+recess)/2,0,0,l-recess,width,eave)
 box(2,recess/2,0,3.91,recess,width,eave-3.91)
 for s in (-1,1):
  box(2,recess/2,s*(r+bay)/2,0,recess,r-bay,3.91)
  box(12,recess/2,s*bay,0,recess,.07,3.91)
  box(4,l/2,s*r,0,l,.12,.24)
  for i in [0,l]:box(4,i,s*r,0,.18,.18,eave)
  b=s*(r+.34)
  F(15,p(.04,0,ridge),p(l+.33,0,ridge),p(l+.33,b,eave-.16),p(.04,b,eave-.16))
  box(16,l/2,s*(r+.13),eave-.36,l,.29,.226)
  box(4,l/2+.16,b,eave-.34,l+.38,.135,.2)
  beam(4,(l+.29,0,ridge),(l+.29,b,eave-.16),.129)
 box(16,l/2+.17,0,ridge-.032,l+.42,.225,.137)
 for a in [0,l]:F(2,p(a,-r,eave),p(a,r,eave),p(a,0,ridge))
 # Broad squared shoulders with a short central gable above the cornice.
 h=6.84
 box(2,.012,0,eave-.1,.22,width+.15,h-eave+.1)
 for s in [-1,1]:
  F(2,p(-.099,0,h-.05),p(-.099,s*2.5,h-.05),p(-.099,0,8.26))
  F(2,p(.122,0,h-.05),p(.122,s*2.5,h-.05),p(.122,0,8.26))
  box(4,-.09,s*r,0,.142,.239,h)
  for m,d,k,w in [(16,.33,-.26,.075),(4,.365,-.185,.193),(4,.49,.008,.09),(19,.55,.098,.046)]:
   box(m,-.054,s*3.86,h+k,d,3.23,w)
  for m,offset,rad in [(16,-.21,.076),(4,-.065,.159),(19,.106,.074)]:
   beam(m,(-.138,0,8.26+offset),(-.138,s*2.46,h+offset),rad)
 box(12,recess/2,0,3.85,recess,2*bay,.07)
 box(5,recess-.05,0,.01,.105,2*bay,3.88)
 # Front elevation. Wagon doors stand back from the white casing.
 x,y=frame(west,v,-pi/2)
 for s in [-1,1]:
  glass(x+s*3.64,y-.016,z+1.67,.83,1.23,6,4)
  glass(x+s*1.22,y-.125,z+5.08,.71,1.04,6,4)
  box(4,s*(bay+.085),-.026,0,.205,.235,3.98)
  box(39,s*(bay+.085),-.065,0,.25,.213,.49)
  box(12,s*.751,recess-.14,.04,1.48,.136,3.78)
 box(4,0,-.05,3.91,3.61,.23,.224)
 box(16,0,-.097,4.131,3.81,.349,.057)
 box(4,0,-.11,4.189,3.87,.37,.098)
 t.chunk(x,y,1)
 for s in [-1,1]:
  for j in range(1,9):box(13,s*j*.166,recess-.218,.05,.019,.033,3.73)
  for a in [.112,1.382]:box(22,s*a,recess-.242,.09,.136,.071,3.63)
  for k in [.11,1.84,3.57]:
   box(22,s*.756,recess-.244,k,1.43,.077,.17)
   box(16,s*1.022,recess-.295,k+.05,.965,.042,.073)
  for k in [.267,2.01]:beam(22,(s*.165,recess-.226,k),(s*1.33,recess-.226,k+1.567),.086)
  box(16,s*.133,recess-.321,1.15,.069,.11,.26)
  for i in range(7):
   a=s*(2.63+.405*i)
   box(4,a,-.163,h-.432,.08,.149,.198)
 for i in range(6):box(39,0,.09+i*.209,-.01,3.02,.196,.045)
 # The south windows follow Glover. Repeat the stall spacing on the blind side.
 for s in [-1,1]:
  x,y=frame(u,v+s*r,0 if s<0 else pi)
  for i in range(5):
   a=(i-2)*4.09
   glass(x+a,y-.016,z+1.92,.936,1.067,8 if (s==-1 and i==3) else 6,4)
  t.chunk(x,y,1)
  for i in range(31):
   a=(i-15)*.68
   box(23,a,-.19,eave-.427,.079,.373,.138)
  for i in range(6):box(4,(i-2.5)*4.09,-.018,.225,.09,.072,eave-.53)
 x,y=frame(west+l,v,pi/2)
 for s in [-1,1]:glass(x+s*3.35,y-.017,z+1.92,.936,1.067,6,4)
 box(4,0,-.043,0,1.55,.19,2.54)
 box(12,0,-.152,0,1.289,.041,2.39)
 box(4,0,-.1,2.54,1.74,.262,.09)
 box(5,0,-.057,5.42,1.263,.15,1.14)
 for i in range(8):box(22,0,-.15,5.445+.14*i,1.28,.127,.073)
 t.fittings.end()
 # Two perpendicular walks, a cart apron and a low wheel threshold.
 x,y=frame(0,0)
 for a,b,c,d,top,turn in [(105.84,107.52,-177.25,-157,-51.34,127),
                         (107.52,132,-177.25,-175.62,-51.34,0),
                         (107.52,west,v-1.92,v+1.92,z-.025,127)]:
  w,depth=b-a,d-c
  walks.append([a,b,c,d,top])
  F(63,(*p(a,c,top-z),0,0,turn),(*p(b,c,top-z),255,0,turn),
       (*p(b,d,top-z),255,255,turn),(*p(a,d,top-z),0,255,turn))
  for s in [-1,1]:
   box(22,(a+b+s*(w-.1))/2,(c+d)/2,top-z-.248,.1,depth,.243)
   box(22,(a+b)/2,(c+d+s*(depth-.1))/2,top-z-.248,w,.1,.243)
 t.chunk()

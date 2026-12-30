"""Firs and tufts of grass, sown at random over the lots that the first model left open."""
from math import cos, sin
from seattle import trees
from seattle.builders import cherry, peterson

def firs(t):
 chunk,face,pole,block=t.chunk,t.face,t.pole,t.block
 land,owners,footprints,rand,U,choice,rd=t.land,t.owners,t.footprints,t.rand,t.U,t.choice,t.rd
 # Evergreen stands, orchard trees, split-rail fences
 def fir(x,y,s):
  h=land(x,y)
  # Keep the old scatter sequence outside the area planted by hand.
  garden=(-305<x< -147 and -216<y<90) or peterson.replaced(x,y) or (-308<x<-125 and -414<y<-397) or (-210<x<-130 and -467<y<-414)
  if not garden:s=trees.fit(x,y,s,s*.172,h)
  garden=garden or not s
  if not garden:
   owners.start('tree',each=True);chunk(x,y,1);pole(39,(x,y,h-.6),(x,y,h+s),s*.016,.02,5)
  for i in range(12):
   t=i/12;r=s*.172*(1-t)**.85;z=h+s*(.18+.81*t)
   for j in range(7):
    a=j*.898+i*2.3
    def p(b,k):return x+r*k*cos(a+b),y+r*k*sin(a+b),z+r*U(-.23,.12)
    args=choice([38,40,40]),(x,y,z+s*.137),p(-.3,.62),p(0,U(.87,1.3)),p(.3,.65)
    if not garden:face(*args)
  if not garden and s>5:block(x,y,.22,.22)
  if not garden:owners.stop()
 # Lots as they stood when the scatter was sown. Houses that have moved since keep
 # their old place here, or every later draw would change.
 sown=[lot for lot in footprints if tuple(lot[:2]) not in {(-233.89223,-203.37366),(-243.14223,-202.72366)}]+[
  (-234.08223,-204.25366,16,11,0),(-249.86729,-331.10878,12,10.1,0),(-94.08766,-247.19307,16,14,0),
  (-301.42,-481,9,17.68,0),(150.7295,-245.21071,14,13,0),(-294.35122,-241.24609,12,8.1,0),
  (-281.11142,-99.23022,15,11,0)]
 def outside(x,y):
  return (x< -148 or y< -114 or y>116 or x>110) and not (-311<x<-288 and -595<y<-570) and not (-191<x<-165 and -593<y<-568) and not cherry.replaced(x,y) and rd(x,y)>2.7 and not any(abs(x-a)<w/2+3 and abs(y-b)<d/2+3 for a,b,w,d,_ in sown)
 for i in range(1090):
  x=U(-299,85);y=U(-570,90)
  if not (y> -15 and -284<x< -186) and outside(x,y) and (y> -65 or rand.random()<.18):fir(x,y,U(5,14))

def tufts(t):
 chunk,face=t.chunk,t.face
 land,owners,street,U,choice,rd=t.land,t.owners,t.street,t.U,t.choice,t.rd
 owners.start('ground')
 for i in range(10200):
  x=U(-316,-72);y=U(-510,-92)
  if rd(x,y)<.28:continue
  chunk(x,y,2);h=land(x,y)
  for j in range(3):
   u=x+U(-.26,.26);v=y+U(-.19,.19)
   tint=choice([38,39,37,22])
   top=(u+U(-.18,.18),v+.06,h+U(.11,.46))
   # No verge tufts through the Columbia planks. Preserve the seeded draws.
   if -308<u<-131 and abs(v-street.edge('Columbia',1,u,8.33)[1])<1.15:continue
   if -456<v<-345 and abs(abs(u-street.edge("Second",1,v,0)[0])-8.36)<1.21:continue
   if -252<u<-146 and abs(v-street.edge("Columbia",-1,u,8.33)[1])<1.15:continue
   # A dry stem has the ink of timber. Its ao tells the shader that it is a plant.
   face(tint,(u-.072,v-.04,h-.11),(u+.042,v+.04,h-.076),top,ao=30 if tint==22 else 26)
 owners.stop()

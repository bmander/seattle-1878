"""The raised walk above the wharves on the west side of Front, with its stairs."""
import math

def build(t):
 """Returns the stairs at both ends, for the walk."""
 face,box,pole=t.face,t.box,t.pole
 land,blend,ys,owners,apron=t.land,t.blend,t.ys,t.owners,t.apron
 owners.start('walk:front')
 # Match the walkable platform to the same grid edges used by the renderer.
 l,bottom,r,upper=apron
 for y,v in zip(ys,ys[1:]):
  if y<bottom or v>upper:continue
  h,k=land(r,y),land(r,v)
  face(43,(l,y,h),(r,y,h),(r,v,k),(l,v,k))
  face(22,(l,y,-51.7),(l,v,-51.7),(l,v,k),(l,y,h))
  box(16,l-.08,y,-51.74,.2,.2,h+51.82)
 # Paired flights lead from the ends of the raised sidewalk to the lower
 # planking. Store the actual tread heights for free walking.
 flights=[]
 for y,sign in ((bottom,-1),(upper,1)):
  h=land(r,y)
  face(22,(l,y,-51.7),(r,y,-51.7),(r,y,h),(l,y,h))
  count=math.ceil((h+51.65)/.17)
  steps=[]
  for j in range(count):
   v=y+sign*(j+.5)*.32
   z=blend(h,-51.65,(j+1)/count)
   box(22,(l+r)/2,v,z-.19,r-l,.32,.19)
   box(16,(l+r)/2,v+sign*.15,z-.048,r-l,.045,.048)
   for x in (l+.1,r-.1):
    pole(16,(x,v,-51.74),(x,v,z-.16),.087)
    if j%4==0:box(16,x,v,z,.105,.105,1.06)
   steps.append(round(z,4))
  for x in (l+.1,r-.1):
   pole(16,(x,y,h+1),(x,y+sign*count*.32,-50.65),.067)
   box(16,x,y+sign*count*.32,-51.68,.105,.105,1.05)
  flights.append(dict(y=y,sign=sign,depth=.32,steps=steps))
 wharf_stair=columbia_stair(t)
 owners.stop()
 return flights,wharf_stair

# S shows a steep stair from the street at Columbia down to the planking, with
# a landing at its head. Its foot is hidden behind S1060. Rise, tread and
# width are estimates.
def columbia_stair(t):
 chunk,box,pole=t.chunk,t.box,t.pole
 land,blend=t.land,t.blend
 l,r,lo,hi=-326.25,-325,-407.4,-406.3
 top=land(r,lo)
 chunk()
 box(22,(l+r)/2,(lo+hi)/2,top-.12,r-l,hi-lo,.12)
 for y in (lo+.1,hi-.1):box(16,l+.1,y,-51.7,.14,.14,top+51.7-.12)
 count=math.ceil((top+51.65)/.2);tread=.21;steps=[]
 for j in range(count):
  z=blend(top,-51.65,(j+1)/count);v=hi+(j+.5)*tread
  if j<count-1:box(22,(l+r)/2,v,z-.05,r-l-.1,tread+.03,.05)
  steps.append(round(z,4))
 end=hi+(count-1)*tread
 for x in (l+.04,r-.04):pole(16,(x,hi,top-.16),(x,end,-51.6),.075,N=4)
 pole(16,(l+.04,hi,top+.92),(l+.04,end,-50.72),.045,N=4)
 pole(16,(l+.04,lo+.05,top+.92),(l+.04,hi,top+.92),.045,N=4)
 pole(16,(l+.04,lo+.05,top+.92),(r,lo+.05,top+.92),.045,N=4)
 for x,y,z in ((l+.04,lo+.05,top),(l+.04,hi,top),(l+.04,(hi+end)/2,(top-51.65)/2),(l+.04,end,-51.65)):
  box(16,x,y,z-.05,.09,.09,1.)
 chunk()
 return dict(x=[l,r],landing=[lo,hi],top=round(top,4),depth=tread,steps=steps)

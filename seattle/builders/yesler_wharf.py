"""The old Mill wharf and the deck of Mill Street, a set of rectangles on piles."""
import math
from seattle.builders import foreshore, pioneer_place

def build(t):
 chunk,face,pole=t.chunk,t.face,t.pole
 interp,owners,streets,docks=t.interp,t.owners,t.streets,t.docks
 # The old Mill wharf was a union of rectangles extending inland.
 # Trim it at the surveyed Commercial road patch or the wharf floats
 # above the lower grade, masking the cartway and blocking the view in M.
 def dock_top(x,y,w,d,h):
  poly=[(x+dx*w/2,y+dy*d/2) for dx,dy in [(-1,-1),(1,-1),(1,1),(-1,1)]]
  def clip(poly,axis,sign,k):
   out=[]
   for n,b in enumerate(poly):
    a=poly[n-1]
    l,r=[sign*(pioneer_place.local(*p)[axis]-k) for p in (a,b)]
    if (l>=0)!=(r>=0):out.append(tuple(p+(q-p)*l/(l-r) for p,q in zip(a,b)))
    if r>=0:out.append(b)
   return out
  def slab(poly):
   for i,b in enumerate(poly):
    a=poly[i-1]
    face(43,(*a,h-.46),(*b,h-.46),(*b,h),(*a,h),ao=25)
   for i in range(2,len(poly)):
    face(43,(*poly[0],h),(*poly[i-1],h),(*poly[i],h),ao=25)
  slab(clip(poly,1,1,-11))
  south=clip(poly,1,-1,-11)
  slab(clip(south,0,-1,-41))
  slab(clip(south,0,1,40))
 def dock_pile(x,y,r,top):
  u,v=pioneer_place.local(x,y)
  if -41<u<40 and v<-11:return
  chunk(x,y,1);pole(39,(x,y,-55.3),(x,y,top),r,.17)
 # The planks of Mill Street and Pioneer Place are a street, and came back after the fire.
 def pier(x,y):return owners.of('street:mill' if x>-400 and y<-535 else 'wharf:yesler')
 def wharf(x,y,w,d):
  with pier(x,y):
   owners.note('docks');docks.append([x-w/2,y-d/2,x+w/2,y+d/2]);chunk()
   dock_top(x,y,w,d,-51.65)
   for i in range(math.ceil(w/4)):
    for j in range(math.ceil(d/5)):
     X=x-w/2+.55+i*4;Y=y-d/2+.65+j*5
     dock_pile(X,Y,.22,-52.)
 owners.start('wharf:yesler')
 # F shows open beach below the log wall from Marion to Columbia, no deck.
 wharf(-329,(foreshore.DECK_END-604)/2,8,604+foreshore.DECK_END)
 for q in [(-338,-438,26,22),(-339,-499,19,112),(-345,-560,36,48),(-344,-600,39,35),(-343,-638,36,41),(-387,-624,58,17),(-373,-560,34,51)]:wharf(*q)
 # Skewed Mill Street wharf deck, striped into parallel strips for navigation
 for i in range(42):
  x=-326-i*2-1
  y=interp(x,streets['roads'][13]['points'])
  lo=y-14;hi=y+(44 if x< -385 else 36)
  with pier(x,(lo+hi)/2):
   owners.note('docks');docks.append([x-1,lo,x+1,hi]);chunk();dock_top(x,(hi+lo)/2,2.01,hi-lo,-51.649)
   if i%2==0:
    for j in [lo+.7,hi-.7]:
     dock_pile(x,j,.21,-51.95)
 owners.stop()

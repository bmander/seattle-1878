"""Lots that the first model built on and that other modules have replaced.

Their rectangles still keep the scattered trees away, and their paint and glass
still take their random numbers, or every later building would change.
"""

def panorama(t):
 """Returns the places in the list of footprints that marion.py, columbia.py and twin_gables.py fill later."""
 CP,footprints=t.CP,t.footprints
 marion_indices={}
 # Peterson panorama. Interpret the visible peak as the near end of each ridge.
 # The photo constrains a point, not the hidden depth or the number of rooms.
 for i,w,d,side,floors,rise in [
  (245,9.6,12,'W',2,3.24),(90,7.6,11,'W',1,2.9),
  (89,8.6,12,'S',1,4.35),(247,9.4,11,'W',2,3.63),(255,10.1,12,'W',2,3.22),
  (246,9.5,12,'W',2,3.28),(248,9,10,'W',2,3.6),(334,14,16,'W',2,5.29),
  (186,13,14,'W',2,3.56),(258,11,15,'W',2,3.32)]:
  if i==89:
   # Preserve the trim and five glass choices of the former House 5.
   t.spend(4,5,5,5,5,3)
  x,y,z=CP[i]
  xx=x+(d/2+.35)*(side=='W');yy=y+(d/2+.35)*(side=='S')
  if i in (90,89,247,248):
   # Preserve the seeded sampling area and decoration stream, then
   # install the surveyed lots after planting below.
   key={90:4,89:6,247:7,248:11}[i]
   marion_indices[key]=len(footprints)
   footprints.append([xx,yy,d if side=='W' else w,w if side=='W' else d,0])
   if i!=90:
    t.spend(4,*[5]*2*floors)
    if floors==2:t.spend(3)
   continue
  if i==246:
   # Keep the old exclusion rectangles during seeded planting only.
   twin_index=len(footprints)
   for offset in (0,-w):
    footprints.append([xx,yy+offset,d,w,0])
    t.spend(4,5,5,5,5,3)
   continue
  if i in (186,245,255,258,334):
   # Built in measured.py, or in data/houses/campus.json for 258. Keep the draws of its former trim and glass.
   t.spend(4,5,5,5,5,3)
   continue
 return marion_indices,twin_index

def gables(t,marion_indices):
 CP,fits,footprints,house=t.CP,t.fits,t.footprints,t.house
 # Matched west-facing gables. The house generator adds 0.38 m to each
 # side of the roof and drops the roof edge 0.16 m below the wall datum.
 for i,d in [(328,9),(327,13),(326,10),(325,10)]:
  x,y,z=CP[i];fit=fits[str(i)]
  if i in (325,326,328):
   marion_indices[{328:68,326:70,325:71}[i]]=len(footprints)
   footprints.append([x+.35+d/2,y,d,fit['halfWidth']*2-.76,0])
   t.spend(4,5,5)
   continue
  # hillside_1878.py draws S069. The first lot stays in the list until the trees stand.
  lot=(x+2.32+(d-2)/2,y),fit['halfWidth']*2-.76,d-2
  footprints.append([*lot[0],lot[2],lot[1],0])
  t.retired(house,*lot[0],*lot[1:],'W',1,color=1,custom=(-47.4,z,fit['drop']-.16))

"""The mesh of the ground on the grid of ground.py, and the sea."""
from seattle.grades import TIDE
from seattle.builders import front_wall, good_help, gulch
from seattle.builders.street_furniture import COLUMBIA

def build(t):
 """Returns the squares left out for the creek below Jackson and for the gulch, which draw their own ground."""
 face=t.face
 land,xs,ys,grid,owners=t.land,t.xs,t.ys,t.grid,t.owners
 owners.start('ground')
 # Terrain with shared vertices, cut around the original two Blender patches
 a,b,_=t.bins[t.tile]
 creek_indices=[]
 gulch_indices=[]
 for j,y in enumerate(ys):
  for i,x in enumerate(xs):
   a.append((x,y,grid[j][i],41,0,0,26))
   if i*j==0:continue
   if x<=front_wall.FACE and front_wall.SOUTH<y<=front_wall.NORTH:continue
   if x>-71 and x<=109 and y>-111 and y<=115 or x>-147 and x<=-71 and y>-92 and y<=58:continue
   if -725<y< -540 and -20<x<155 and gulch.near((x+xs[i-1])/2,(y+ys[j-1])/2):
    gulch_indices.append((i-1,j-1))
    continue
   if -875<y< -745 and -282<x< -60 and good_help.near_channel(xs[i-1],ys[j-1]):
    creek_indices.append((i-1,j-1))
    continue
   k=len(a)-1;l=k-len(xs);b.extend([l-1,l,k,l-1,k,k-1])
 # Connect cut edges and cap exposed fill along the bluff.
 for x in [-147,-71,109,-325]:
  for j,y in enumerate(ys[:-1]):
   if x==-325 and front_wall.SOUTH<=y<front_wall.NORTH:continue
   if (x==-325 and y< -220) or x==-147 and -92<=y<58 or x==-71 and (-111<=y<-92 or 58<=y<115) or x==109 and -111<=y<115:
    v=ys[j+1];h=land(x,y);k=land(x,v)
    # Along Front Street the cap goes with the walk above it, when the street is filled out.
    bluff=x==-325 and COLUMBIA<=y
    if bluff:owners.stop();owners.start('walk:front:north')
    face(22,(x,y,h),(x,v,k),(x,v,k-12),(x,y,h-12))
    if bluff:owners.stop();owners.start('ground')
 for y,l,r in [(-111,-71,109),(115,-71,109),(-92,-147,-71),(58,-147,-71)]:
  for x,u in zip(xs,xs[1:]):
   if l<=x<r:face(22,(x,y,land(x,y)),(u,y,land(u,y)),(u,y,land(u,y)-9),(x,y,land(x,y)-9))
 owners.stop()
 return creek_indices,gulch_indices

def sea(t):
 face=t.face
 face(45,(-1100,-1400,TIDE),(500,-1400,TIDE),(500,700,TIDE),(-1100,700,TIDE))

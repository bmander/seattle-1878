"""The bake of the town of 1878: what is built, in which order.

    python3 -m seattle.town            write public/coast/, in about three minutes
    python3 -m seattle.town --keep     also keep what owners.py needs, in build/owners.pickle

Do not change the order in main(), nor take away a draw. The oldest builders share
one stream of random numbers, and each later building depends on every earlier draw.
The order also numbers the footprints, the obstacles and the vertices of each tile.
"""
import json, random, sys
from seattle.paths import BUILD
from seattle.controls import CP, fits, streets, survey
from seattle import ground, houses, inventory, owners as book_of_owners, trees
from seattle.architecture import Fittings
from seattle.grades import grades
from seattle.maps import glover, harris, placed
from seattle.owners import Owners
from seattle.pen import Pen, root
from seattle.streetscape import Streets
from seattle.builders import (
 baxter, bay, block28, brotherhood, brown_church, cherry, coal_wharf, columbia, cove, denny_hill, denny_home,
 fences, foliage, foreshore, former_lots, frame_house, freight, front_apron, front_signs, front_street, front_wall,
 gasworks, good_help, gulch, house5, madison, marion, methodist, mill, mill_hill, mill_row, mill_shops,
 peterson, pioneer_place, planted, plymouth_church, scatter, schoolhouse, seawall, shed, street_furniture, terrain,
 twin_gables, union_shore, wharves, windward, yards, yesler_wharf)

class Town(Pen):
 """What every builder gets as t: the pen, and what the whole town shares.

 This much is there from the start. Some builders leave more for those after
 them, so the order of building matters for these: store_obstacles, place, garden_shade,
 slope, north, refitted, arthur_entry, strand and stewart.
 """
 def __init__(self):
  super().__init__()
  # One stream of random numbers for the oldest parts of the town, in the order
  # in which they are built. Each later building depends on every earlier draw,
  # also on those that nothing uses. Newer builders have a stream of their own.
  self.rand=random.Random(1878)
  self.U=self.rand.uniform;self.choice=self.rand.choice
  # The survey, controls.py.
  self.CP,self.fits,self.streets,self.survey=CP,fits,streets,survey
  # The ground, ground.py. mill_hill.py extends ys and grid to the south.
  self.land,self.surface,self.yard,self.rd=ground.land,ground.surface,ground.yard,ground.rd
  self.xs,self.ys,self.grid,self.axis=ground.xs,ground.ys,ground.heights(),ground.axis
  self.blend,self.interp=ground.blend,ground.interp
  self.apron,self.roads,self.occidental_fit=ground.apron,ground.roads,ground.occidental_fit
  self.peterson=peterson
  # Walks and fences by street, whose each piece is, and the runs for the photo editor.
  self.street=Streets(self)
  self.owners=Owners(self)
  self.fittings=Fittings(self,[])
  # Posts of the covers over the walks, each with the owner that dates it.
  self.posts=[]
  # Footprints, each after its name, of the shops that mill_shops.py draws before the Place.
  self.named=[]
  # Plank walks that stand proud of the street: middle, width, depth, angle and height.
  self.planks=[]
 def post(self,x,y,wide,angle,owner=None):
  self.owners.lists['posts'].append(owner or self.owners.now[0])
  self.posts.append([round(x,3),round(y,3),wide,wide,angle])
 def spend(self,*sizes):
  """Draw one number below each size and use none of them.

  These were the paint and the glass of houses that are gone or are drawn
  elsewhere now. Without the draws every building after them would change.
  """
  for n in sizes:self.rand.randrange(n)
 def spend_words(self,n):
  """The same for n draws of 32 bits."""
  for _ in range(n):self.rand.getrandbits(32)
 def house(self,*a,**k):frame_house.house(self,*a,**k)

def keep(t,sites,early):
 """Enough to work on owners.py without another bake."""
 import pickle
 (BUILD/'owners.pickle').write_bytes(pickle.dumps((dict(t.bins),t.obstacles,t.owners.marks,dict(t.owners.lists),sites,early)))

def write_tiles(t,sites,early):
 """Returns what index.gz keeps about the owners."""
 t.vertex_owners,t.sign_owners,ownership=book_of_owners.assign(t,sites,early)
 # Houses beyond the old edges are a mesh of their own in the first file. In the
 # mesh of the town they would coarsen the steps of its coordinates.
 outside_town=t.bins.pop('outer')
 for k,data in t.bins.items():t.write(k,data,*([outside_town] if k=='base' else []))
 # Tiles of an earlier bake that nothing stands on now.
 for old in root.glob('*_*_*.bin'):
  if old.stem not in t.bins:old.unlink()
 return ownership

def main():
 t=Town()
 root.mkdir(exist_ok=True)
 street,owners,fittings=t.street,t.owners,t.fittings
 obstacles,footprints=t.obstacles,t.footprints
 xs,ys,grid=t.xs,t.ys,t.grid
 # Houses are drawn before the beach and the ground south of Washington, and stand on them.
 south_rows,south_land=mill_hill.southern(t)
 houses.stand_on(dict(xs=xs,ys=south_rows+ys,grid=south_land+grid,place=pioneer_place.footing(lambda i:(*pioneer_place.local(*CP[i][:2]),CP[i][2])),
                      strand=union_shore.shape(t)[0],peterson=peterson.horizon()))
 creek_indices,gulch_indices=terrain.build(t)
 flights,wharf_stair=front_apron.build(t)
 terrain.sea(t)
 yesler_wharf.build(t)
 # Anchored landmarks
 with fittings.record("S000"):
  school=schoolhouse.build(t)
 # Keep the decoration stream stable on adjoining blocks.
 t.spend(4,5,5,5,5,3)
 with fittings.record("S001"):
  church=brown_church.build(t)
 # Preserve the former trim and sash draws for every subsequent lot.
 t.spend(4,5,5)
 with fittings.record("S002"):
  plymouth=plymouth_church.build(t)
 t.spend(4,5,5)
 # Point 249 is on the chimney, not a ridge endpoint.
 with fittings.record("S005"):
  fifth=house5.build(t)
 marion_indices,twin_index=former_lots.panorama(t)
 # Keep the trim and four pane draws of the replaced Denny building
 # in sequence so the existing collection of downtown lots stays fixed.
 t.spend(4,5,5,5,5)
 # S063. Keep both stairs and the tidal platform fixed to Front.
 with fittings.record("S063"):
  brotherhood.build(t)
 with owners.of('S063'):hall_deck=brotherhood.access(t)
 seawall.build(t)
 # S064. Keep the access stair independent of the adjustable warehouse.
 with fittings.record("S064"):
  baxter.build(t)
 with owners.of('S064'):baxter_deck=baxter.landing(t)
 # Preserve trim and window draws from the former three-storey house.
 t.spend(4,5,5,5,5,3,5,5,3)
 shed.build(t)
 windward.build(t)
 windward.rafts(t)
 shed.shore(t)
 shed.addition(t)
 former_lots.gables(t,marion_indices)
 # Preserve the old trim and glass draws for all subsequent buildings.
 t.spend(4,5,5)
 with fittings.record("S072"):
  dennyhome=denny_home.build(t)
 # The house at point 242 is in measured.py. Keep its trim and glass draws.
 t.spend(4,5,5)
 front_signs.former_shops(t)
 front_signs.build(t)
 mill_shops.build(t)
 # The Occidental Grocery. The camera of H falls behind it.
 t.mask=64
 with owners.of('S095'):mill_row.grocery(t)
 t.mask=192
 store_start=len(obstacles)
 mill_row.tall_store(t)
 t.store_obstacles=[store_start,len(obstacles)]
 # Preserve trim and pane draws from the previous S098 treatment.
 t.spend(4,5,5,5,5,3)
 t.mask=0
 with owners.of('wharf:yesler',loose=True):waterfront=mill.build(t)
 # Preserve draw positions in the old city-wide generator after separating mill details.
 t.spend_words(1261)
 with owners.of('wharf:commercial'):wharves.build(t)
 street_furniture.walks(t)
 street.central()
 street_furniture.poles(t)
 street_furniture.rail(t)
 street_furniture.lamps(t)
 scatter.firs(t)
 scatter.tufts(t)
 freight.build(t)
 t.place=place=pioneer_place.build_place(t)
 place['buildings']+=t.named
 methodist_walk=cherry.build(t)
 denny_hill.build(t)
 mill_row.build(t)
 # The return lies in the hand-planted yard. Register it after fir scatter
 # so adding to this house does not reseed vegetation across the town.
 footprints.append(fifth.pop("wingLot"))
 house5.yard(t)
 with fittings.record("S441"):
  bayhouse=madison.build(t)
 madison.yard(t)
 # Install the Denny frontage after the seeded garden fences.
 street.walk('Front',1,126,174,1.54)
 with owners.of('wharf:seneca',loose=True):t.strand=union_shore.build(t)
 with owners.of('beach',loose=True):foreshore.build(t)
 mill_hill.build(t)
 good_help.build(t,creek_indices)
 gasworks.build(t)
 cove.build(t)
 gulch.build(t,[(i,ys.index(-870)+j) for i,j in gulch_indices])
 peterson_sky=peterson.build(t)
 twins=twin_gables.build(t,twin_index)
 marion_walk=marion.build(t,marion_indices)
 columbia_walk=columbia.build(t,marion_indices)
 methodist.grounds(t,methodist_walk)
 block28.build(t)
 front_walk=front_street.build(t)
 houses.build(t)
 with owners.of('wharf:pike',loose=True):coal_wharf.build(t)
 shipping=bay.build(t,place)
 fences.build(t)
 yards.walks(t)
 with owners.of('stumps'):yards.debris(t)
 plants,sown=foliage.build(t)
 plants+=yards.plants(t,plants)
 print(len(plants),'plants beyond the photographs')
 fittings.save()
 (BUILD).mkdir(exist_ok=True)
 (BUILD/'planted.json').write_text(json.dumps(trees.planted))
 sites=inventory.compile_sites(footprints)
 early=place['millPhases']['early']
 if '--keep' in sys.argv:keep(t,sites,early)
 ownership=write_tiles(t,sites,early)
 # The order of these is the order in index.gz.
 info=dict(
  wharfStair=wharf_stair,bay=shipping,pike=coal_wharf.walks(),pier=bay.pier(),
  wharves=dict(decks=wharves.DECKS,street=wharves.STREET,high=wharves.HIGH,low=wharves.LOW),
  campusCuts=[[x,y,trees.cuts()[key]] for x,y,*_ in trees.campus() if (key:=(round(x,1),round(y,1))) in trees.cuts()],
  outskirts=glover.outskirts()|yards.outlines(),lakes=grades['outskirts']['lakes']['waters'],foliage=plants,sown=sown,open=planted.rings(),
  methodist=methodist_walk,columbia=columbia_walk,front=front_walk,marion=marion_walk,twins=twins,
  peterson=peterson_sky,strand=t.strand,arthur=t.arthur_entry,dennyhome=dennyhome,frontCut=front_wall.cut,
  hallDeck=hall_deck,baxterDeck=baxter_deck,madison=bayhouse,house5=fifth,stewart=t.stewart,north=t.north,
  slope=t.slope,school=school,church=church,plymouth=plymouth,waterfront=waterfront,boardwalk=street.route,
  walks=street.walks,fences=street.fences,place=place,apron=t.apron,flights=flights,frontGrade=ground.frontGrade,
  xs=xs,ys=ys,grid=grid,obstacles=obstacles,buildings=footprints,docks=t.docks,roads=t.roads,posts=t.posts,planks=t.planks,**ownership,
  tiles=[k for k in t.bins if k!='base'])
 inventory.export(info, root, sites)
 placed.export(root)
 harris.export(root)
 print(len(t.bins),sum(len(v[1]) for v in t.bins.values())//3,len(t.bins['base'][1])//3)

if __name__=='__main__':main()

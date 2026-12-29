# Fremont, Edgewater, Latona and Brooklyn, a second look

[DH, about 1891](http://127.0.0.1:3000/?photo=DH) · [DI, about 1890](http://127.0.0.1:3000/?photo=DI) · [DJ, 1893](http://127.0.0.1:3000/?photo=DJ) · [DK, 1892](http://127.0.0.1:3000/?photo=DK)

Four photographs of the 1890s show Fremont from Queen Anne Hill, from the trestle in the lake and from the north shore. In a second round their cameras were solved anew, with a sharper scan of the largest, and the buildings in them were measured one by one.

## A sharper DH

The pages on [Fremont](fremont.md) and on [Brooklyn](brooklyn.md) tell how the photographs came into the scene.

Paul Dorpat has a scan of DH of 1,300 pixels on [his site](https://pauldorpat.com/), against 768 at the library. It is cut narrower. So the picture of the walk is the library's at twice its size, with the sharper one laid into it. A pixel is 7 cm at the nearest house, 13 at the tannery and 25 at the stores.

## The cameras

`python3 -m seattle.fits.fit_fremont_latona` solves DH, DI, DJ and DK at once. The first fit took the west end of the tannery on the map for that of its three storeys. The map has a boiler room of one storey there, and DH shows it. The stores and houses west of Lake Avenue were in none of the marks and stood 10 to 45 pixels too far right.

| | Marks | Error, px of 900 | Held back | Their error |
|---|---|---|---|---|
| DH | 34 | 2.9, worst 7.5 | 6 | 5.3, worst 9.8 |
| DI | 15 | 2.9 | | |
| DJ | 14 | 1.9 | | |
| DK | 13 | 2.1 | | |

## The bank that is gone

The camera of DH comes out 15 m above the ground of today. If it is tied to that ground, the foot of the tannery sinks 3 to 4 m below the lake. So the ground was higher. DH shows it: a bank with houses on it falls to the shore road, and DJ shows its foot, cut off steeply behind a path. It went when the streets for the bridge and the canal were graded. `… fit_fremont_latona ground` builds it from the feet of the houses, from the path and from the size of the houses above the road, where nothing else tells the distance. There it is good to about 4 m in height.

## What changed

- **The three houses nearest the camera of DH** have models of their own, `src/later/landmarks/fremont-latona.js`: the long house with two tall chimneys, the house with a porch cut out of its west end and the cottage below it. The lines of their eaves give the way they are turned. How far off they stand is read from the height of their walls, good to 20 to 40 m.
- **The tannery** has its three storeys end 3.6 m short of the west end, where the boiler stood under a lean-to roof. Its windows, the gallery with the privy, the shaft, the two hatches and the pale joint of the roof are where DH has them.
- **The opera house** has its square front, its porch and its long roof. **The store with the lodge hall** has the four tall windows of the hall in its south wall.
- **63 houses** stand where DH shows them, set down with the new camera. Two are on footprints of the Baist atlas of 1908. The walls and the roofs are measured. For houses on the map of 1893 the map keeps the place, and DH gives the heights.
- **Eleven records of Koch's** are out. DH shows open ground or firs at their places. He draws a house beyond the outlet that is a stretch of road in the sharper scan.
- **The mill** has no dry kiln, no brick stack and no burner in DH and in DK of 1892. They are on the map of 1893 or in Koch's view, and come at the end of 1892 now, with the wharf of the kiln.
- **A large building on the shore road** is new. DJ shows its long roof at the left edge. The slant of its ridge and its eave gives the distance, good to about 30 m.
- **The shore by the trestle** runs 15 m farther west than in the atlas of 1908, for DJ looks down into water. The works beyond the trestle, the long shed and a boathouse stand behind the poles as in DJ.
- **Two buildings behind the stores**, a white house and a long dark one, are in DJ and not in DH. Their distance is the nearest on the line of sight that lies clear of Fremont Avenue.
- **The trestle** is measured in DJ from the bend at y 3940 to y 4030. The tracks lie 2.6 m farther west than before, and the road for wagons is 11.5 m wide there, not 8.2. It has the caps of its bents standing out 3 m west of the planks, one every 4.9 m, with a pile under each and the leaning poles that hold up the telegraph poles. The wires of the cars hang from poles between the tracks, with a bracket to either side. **Ewing Street** stands on bents for its first 45 m, as in DH.
- **What DK shows across the lake.** The hose cart house is a plain gable, the store at the east end of the row has two storeys, and a heap of slabs hides the lower half of the planing mill. The logs before the camera lie side by side, square to the line of sight. They were strewn at random before.
- **DI is of 1890 at the latest.** The ground of the opera house is open in it, and Koch draws the house at the end of 1890.
- **Between the houses** there are a rail fence, a board fence, brush, five dead trunks, the firs on the hill, the thicket and the path beside the trestle, and three telegraph poles, all read from DH and DJ.

## Latona and Brooklyn

The view from Denny Hall and the one across the bridge were solved together with the atlas of 1908. [Their page](brooklyn.md) has the cameras, the Latona Bridge and the houses.

- **The shore west of the bridge** is read from DM of 1891. A wet meadow reaches 20 to 60 m farther into the lake there than the atlas of 1908 has it, and rises to the deck.
- **The Latona Bridge** has a bent every 7.5 m, as DM shows them, with crossed boards on those from the shore to 35 m from the span. In DM it ends 96 m south of the span, and a road climbs from there to Lake View Avenue. The leg along the shore came with the electric cars.
- **The two streets of Latona before the camera of DM** were grass still, so their grading is put after July 1891.
- **The slope below Denny Hall** and the hill south of the bridge are bare but for single trees, as in DL. Trees of the first forest stood on both.

## Open

- A house on the hill is placed where the line of sight to its foot meets the ground of the scene. The slope is gentle, so the distance is good to about 15 m.
- What the smoke hides in DH, east of the store with the lodge hall, is from the map alone.
- The use of the large building in DJ is not known, nor that of the works and the boathouse there.
- The freight cars behind the mill in DH are not in the scene.

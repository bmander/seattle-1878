# The houses seen from the water tower, 1885 to 1895 · CE, CL, CM, DP, DR to DT, HC, HD

[Compare DR](http://127.0.0.1:3000/?photo=DR) · [HC](http://127.0.0.1:3000/?photo=HC) · [HD](http://127.0.0.1:3000/?photo=HD). The gallery and the roof of the Coppins Water Works at Ninth and Columbia gave photographers a view over all of First Hill. Two photographs taken in the street show some of the same houses from close by, so that the two kinds of picture can check each other. The works itself and the cameras on it are in [a chapter of their own](https://github.com/bmander/seattle-1878/blob/main/docs/research/coppins-water-works.md).

## The photographs

| | From | What it shows | Year |
|---|---|---|---|
| CE, CM | the hill above Seventh at Jefferson | north-west, over James and Cherry to the Central School and the bay | about 1885, and the winter of 1887 to 1888 |
| CL | the gallery | west, down to Seventh | winter of 1887 to 1888 |
| DP | Ninth and Cherry | the houses round the tower | after the map of 1893 |
| DR, DS | the roof over the gallery | east over Terry, and north to Marion | about 1891 |
| DT | the same roof | south-east, to James and Boren | about the spring of 1891 |
| HC | [the south side of Columbia, east of Terry](https://pauldorpat.com/2015/04/18/seattle-now-then-first-hill-row-houses/), MOHAI | 1016 Columbia and the row at 1020 to 1024 | about 1891, a guess |
| HD | [the lawn before the house of the Campbells on Boren](https://pauldorpat.com/archivepage/seattle-now-then-second-hill-from-first-hill/) | its west front | about 1895, a guess from the dress |

A sharper scan of the plate of DR, Warner 304, has taken the place of the old one. It was laid over it by 911 points that both have, to 0.4 pixels, so the camera and its marks stay as they were. A strip of one per cent at the right edge is still from the old scan.

## The cameras

`python3 -m seattle.fits.fit_water_tower` solves CL again with the houses between Seventh and Eighth, and `python3 -m seattle.fits.fit_water_tower_close` solves HC and HD. The other cameras are those of [the chapter on the works](https://github.com/bmander/seattle-1878/blob/main/docs/research/coppins-water-works.md).

HC fits 17 marks to 1.1 pixels at 900 pixels wide. The plan is that of the map of 1893, and no place on it had to move by more than 0.6 m. The upright edges of the houses stand upright in the picture though the horizon lies low on it. So the lens was raised, as on a view camera, and the point at which it aims is solved as well. HC and DR agree on the eaves and ridges to 0.4 m.

HD fits 13 marks to 2.7 pixels. It takes its scale from the heights of the gable in DT, and its eye is held near the height of the porch floor, which the picture shows on its edge. How far off the camera stood is known to about 4 m.

## The houses with models of their own

| House | Seen in | What the pictures show |
|---|---|---|
| The Ranke mansion, Terry and Madison | DR, DS | a round tower with bands of windows under a cone, its eave at 49.9 and its point at 53.9, a second cone behind the front roof, a porch of two floors with arches under a pale gable, a dormer whose roof runs down on one side, a great chimney |
| 1016 Columbia | HC, DR | a box under a hipped roof with a wide dark frieze, and a porch on slim posts with scrolls round its south-east corner |
| 1020 to 1024 Columbia | HC, DR | two ends under gables over corners that are cut back, a pointed roof with a dormer over an oriel and an open balcony in the middle, three doors behind friezes of spindles, four chimneys |
| The Campbell house, Boren and James | HD, DT | a tall gable to the street, a lower wing with a small window under the eave, a porch with a rail on one half and wide steps on the other, a bay to the south |
| 1008 and 1014 James, 1105 Cherry, the double house on James, 506 Tenth and its barn, the house at Eleventh and James, the tent | DT, DR | `src/later/landmarks/water-tower-james.js` has what was measured |
| 704 and 714 Ninth, 912 Cherry | DP | walls, eaves and porches on the streets by the tower |
| 1110 and 1122 Columbia, 1114 and 1123 Marion, the Lowman house | DR | west sides with their windows, porches, a tower at 1122 and a round one at 1123 |
| 616, 617, 618 and 622 Fifth, 515 Cherry, the house at Fifth and Cherry, 614, 708 and 712 Sixth, the dark house at Sixth and Cherry, the white box at Columbia | CE, CM | every window of the south and east sides. The two pictures agree on them to about 0.2 m |
| Chemical Engine House No. 2, Broadway and Terrace | DT, [a photograph of 1910](https://archives.seattle.gov/digital-collections/index.php/Detail/objects/35633) (Seattle Municipal Archives, no. 11937) | the eaves of its hose tower at 57.6 and the crest of its roof at 55.8 in DT. The later photograph has the same heights and gives the front |
| The tank tower at Broadway and Jefferson | DT, Koch | a shaft that leans in from 5.6 m to 3 m, and a gallery at 62.7. The map of 1893 has it as not in use |
| The houses between Seventh and Ninth | CL | the large white house and its carriage house at Ninth, 810 Seventh, 911 Eighth, and the cottages |

The models are in `water-tower*.js` in `src/later/landmarks/`. Some thirty houses farther off have their eaves, ridges and gables from DT and DS in their records.

**The mansion and the map.** In both DR and DS the west porch of the Ranke mansion stands about 1.5 m farther out than on the map of 1893, and the round tower 0.8 m. The model follows the pictures.

**1100 Tenth.** DS shows open ground where the map of 1893 has a mansion. The house goes up after the picture.

**The stable behind 507 Seventh.** The map of April 1888 has it, and neither CE nor CM shows any of it above the roof before it. So it stood no higher than 3.5 m, or it was built after both.

## The ground

`data/later/ground/yards-water-tower.json` has the slope between Seventh and Ninth in CL with its hollow, stumps and board fences. It has the weeds on the open lots at Boren and Cherry, the thicket on Jefferson, and the lawn of the Campbells, which lies 1.6 m higher than the model had it. The close belt of firs on the skyline of DR is planted as 188 trees between 700 and 850 m from the tower. Their tops are measured, and their places follow from a height of 20 to 28 m.

In CE and CM, Fifth and Sixth between Cherry and James, and Cherry from Fifth to Seventh, are bare earth with weeds and one plank walk. The model had planked streets there from the first map on. Now they are planked from the middle of 1888, which is a guess. The lots of 614 Sixth lie 2 m lower than the model had them.

## What is guessed

* All sides that look north and east, all colours, and the doors behind the shade of the porches.
* The south, east and west sides of the engine house, and the foot and the stair of the tank tower. Trees hide the foot in DT, and the stair is Koch's.
* The years of HC and HD. HC lacks the posts along the walk that DR has, so it is not of the same months.
* The wall under the second cone of the Ranke mansion. The map draws a round corner some four metres farther north than the pictures put the cone.
* Each single fir of the belt, and the year in which it was cut.

## What is open

* About Ninth and Spring and about Tenth and University the houses in DS stand 3 to 5 m higher than the ground of the model lets them. The ground there may be too low.
* The house at 578 Broadway stands about 4 m above the ground of the model in DT. Trees hide its foot, so either the ground is too low or its foundation is high.
* A pale building stands in DT where the model has the red brick of the Union Trunk house.
* The south parts of the blocks east of Boren fit the map, and the north parts stand 2 to 3 m farther north in DR than on the map of 1893.
* A dark house left of the middle in DS, a flat roof at Seventh and Marion in CL, and a dark house at the left edge of CL are not identified.
* 1016 Columbia has its kitchen side only from DR, from above.

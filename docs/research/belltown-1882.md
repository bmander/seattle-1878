# Belltown from the hill at Lenora, autumn 1882

Notes on photograph BE, "Denny Hill · Belltown and the Sound", by C. E. Watkins. The scan has
1400 x 920 pixels. It looks west by north down the slope to Front Street, from Blanchard to Battery,
and over the Sound to Magnolia. A pixel is about 5 cm at Blanchard, 10 cm at Bell and 15 cm at Battery.

The plan is that of the Sanborn maps of 1884 and 1888. `seattle/fits/fit_belltown.py` solves the
camera together with the houses, and with two more views of these years.

## The camera

| | before | now |
|---|---|---|
| place, x y z | -304.7, 822.6, 11.2 | -307.8, 825.9, 7.5 |
| marks | pose from Viewfinder | 56 corners of 12 houses |
| middle error of the marks | | 2.0 px |

The camera stood on the west side of Second Street, about 45 m north of Lenora, just north of the house
S663. It looks to 292 degrees on the compass and 8.4 degrees down. The lens takes in 36 degrees. With BE
alone the place is known to about 6 m each way and the height to 4 m. The other two views and the heights
printed at Front and Blanchard in 1888 narrow that to two or three metres.

The brief of December 2026 found seven marks of BE 26 px off. Those marks had places of the old camera. The camera was right:
57 marks now sit in it with a middle error of 1.4 px at 900 wide, the worst 3.3. The two other pictures of the fit are in the walk as well:
IA, Watkins 5226, looks from the same hill over Lenora, with 28 marks at 1.3 px, and IB, Belltown from the water about 1881, with 73 at 0.4 px.

An earlier fit took the large white building for a hall on the ground of Bell's hotel. Its errors were
a third larger. The Odd Fellows' hall of the map of 1884, 18 m farther south, fits to 1.4 px.

## The date

- BE is Watkins 5227, "Bell Town, Seattle, W. T.". The State Library of California has the
  [stereograph](https://calisphere.org/item/d95fd28e0486cac1618c16ea1b8d5a0f/). A small copy of it matches BE: 58 of 65 details
  in one half and 29 of 33 in the other fall in place together. The library dates it to the 1880s, and the
  [list of Watkins' views](https://www.carletonwatkins.org/getviewbyid.php?id=1004440) puts it with Washington Territory, 1882.
- Plate 5226 shows the same ship with two poles at the end of the same wharf, and the same iron chimney.
- Bell's hotel, furnished in November 1883, is not there.
- The brush on the slope is in leaf.

**The sun.** The eaves throw shadows on the south walls, which look to 131 degrees. The light grazes them from the
left. `python3 -m seattle.fits.fit_belltown sun` straightens five walls and tries every height and
direction of the sun and every width of the eaves.

| walls | sun toward | above the horizon | declination | time by the sun |
|---|---|---|---|---|
| all five | 214 | 28 | -8 | 14:00 |
| the hall alone | 211 | 36 | -2 | 13:40 |
| all but the hall | 214 | 28 | -8 | 14:00 |
| all but S654 | 215 | 30 | -6 | 14:00 |

The sun stood at a declination between -2 and -8. That is 28 September to 14 October, or the end of February to the
middle of March, when nothing is in leaf. The time is between 13:40 and 14:00, about ten to two. The hall has the
largest and cleanest wall. The steep small gables pull the other way and are weaker. With the rest of
Watkins' visit put in late summer, the scene takes 28 September, 1882.74. The day may be three weeks off
and the time a quarter of an hour. The comparison with
the photograph keeps the light of the evening. This link walks there at that hour:
`#lat=47.612690&lng=-122.343657&az=291.9&alt=-8.4&fov=36.2&year=1882.74&hour=13.8`

## Heights of the houses

In metres of the scene, where the printed 100 feet is -24.5.

| record | house | foot | eave | ridge |
|---|---|---|---|---|
| BS0336 | 124 Blanchard, the roof at the right edge | -6.8 | -0.5 | 2.1 |
| BS0824 | stable on the alley | -14.5 | -10.5 | -8.8 |
| S654 | Front and Blanchard | -20.8 | -17.0 | -14.8 |
| S653 | next to the north | -21.3 | -17.8 | -15.7 |
| S651 | Front south of Bell | -21.6 | -18.0 | -14.6 |
| S633 | Front and Bell | -24.7 | -20.3 | -17.7 |
| S628 | William Bell's house | -21.7 | -17.3 | -14.2 |
| BN0543 | Odd Fellows' hall, at its east end | -19.1 | -11.3 | -8.2 |
| S631 | Battery below Front | -26.6 | -22.5 | -20.8 |
| S629 | West and Battery | -31.3 | -27.1 | -22.3 |

## What the picture shows

- **The large shingled roof at the right** is the house at 124 Blanchard, BS0336, and not BS0295 across the
  street. The map of 1884 has BS0295 but ends at the north side of Blanchard. The boards decide it: they
  are 7.06 px high, which is 20 cm at BS0336 and 31 cm at BS0295. The first house hides the second.
- **The Odd Fellows' hall** has a plain white south wall without a window.
- **112 Bell**, a dwelling on the map of 1884, is a barn of dark boards here, with a wide door and a lean-to.
- **Bell Street** has a walk along each side. The two walks give the level of the street, about -23.
- **Three houses at 113 to 117 Bell**, on the map of 1884, are not built yet. Nor are Rowe's Block, Bell's Block
  and the other stores on the west side of Front, nor any house on the slope below the camera.
- **An open shed** with new boards on its roof stands beside the stable. It is taken for S655, which
  the print of 1878 has 10 m farther south. A low shed with a long roof shows over it and is taken for S652,
  11 m from its place in the print. Both may be other sheds than those of the print.
- **The white privy** behind the hall and the sheds between Blanchard and Bell are on no map.

## The shapes

`src/later/landmarks/belltown-1882.js` has the models of the later buildings, and the records of 1878 carry the rest under `looks`.

- **124 Blanchard** has a ladder on the roof, a brick chimney out of the flat roof of its kitchen and white boards on the ridge.
- **The stable** is of black boards under a pale roof, with one window of four panes.
- **Five sheds** stand under roofs of new boards, nearly white in the sun, that fall to the east.
- **The barn at 112 Bell** has a hatch over its door and an open lean-to with a brace.
- **2335 Front** has a strip of small openings right below its eave. **The store at Battery** has a steep gable across its long roof.
- **The north and west sides** of all of them are out of sight, and so is most of what faces Front. Those are guesses.
- **The brush** covers the ground that it covers in the picture. `seattle/fits/fit_belltown_slope.py` strews it, and the single plant is a guess.

## The ground

The ground of 1878 lay 1.5 to 5 m too low about Front and Bell, and up to 2.5 m too high on the slope
south of Blanchard. The yards `Y-belltown-hollow`, `Y-belltown-slope` and `Y-belltown-stable` run through the feet
of the houses. The map of 1888 prints 105 feet at Front and Bell, twice, and that of 1893 prints 105 at Front and
Battery. Both agree with the houses. But the map of 1893 has 95 at Front and Bell. Front and Bell Streets now have the 105
there, and why the later map differs is not known. Stumps, burnt trunks, fences and brush are in
`data/later/ground/yards-belltown-1882.json`. The place of each bush is a guess.

The firs of 1878 are gone from this ground and from the shore north of Battery by 1882, dead trunks too, for BE has none
there. The tall firs begin beyond the hall. The camera does not show how far north the open shore went.

## Open

- The name of whoever lived at 124 Blanchard.
- The white house with a porch below Front, VV0008. Its foot meets the ground of the model at (-504, 1083). Its distance rests on that
  ground alone. An earlier note here had it 26 m farther along the line of sight.
- The long building behind the hall toward Battery, with a dark porch, and the houses at First and Cedar.
- The hill in Second Street beside the camera. The model has it at 11 m, 5 m above the ground under the camera, and no
  corner of BE measures it.
- How far away the small sheds at the left stand. Two of them take their distance from the height of Blanchard Street, and the others from a guessed size.
- The model of the wharf with its ship and the iron chimney.

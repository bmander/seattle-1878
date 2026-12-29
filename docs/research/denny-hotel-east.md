# The houses east of the Denny Hotel, about 1892

Notes on the smaller houses in three views by A. J. McDonald: CT, east from the Denny Hotel; BF, north
from First Hill to Lake Union; and BG, past the hotel to the lake. The larger buildings of these views
are on the pages of [the hollow below the hotel](denny-swale-1892.md), [Pike and Terry](pike-terry-1892.md)
and [the foot of the hill](denny-east-1892.md). This page has the houses between them that had only the
plan of the map before.

The plan is that of the Sanborn map of 1893. `seattle/fits/fit_denny_hotel_east.py` does the measuring.
What was read in the scans, in pixels, is in `data/later/denny-hotel-east/` as `ct.picks.json`,
`bf.picks.json`, `bg.picks.json` and `gm.picks.json`. The models are in `src/later/landmarks/denny-hotel-east-*.js`.

## The cameras

They are those of the pages above and were not changed. The scans of all three are 1500 wide.

| | corners in the fit | middle error | worst |
|---|---|---|---|
| CT | 47 | 0.8 px | 6.3 px |
| BF | 57 | 0.8 px | 8.3 px |

In BF the corners held back have a middle error of 2.8 px. In CT, with every house left at its place on
the map, the middle error is 2.0 px. A pixel of CT is 11 cm at Sixth,
17 cm at Seventh and 22 cm at Eighth. One of BF is 18 cm at Howell and 30 cm at Depot.

## How a house was measured

The marks are the ends of the eaves, the tips of the gables and, where it can be seen, the foot. A house
keeps its place and size on the map as far as the marks allow. Of the first 62, 39 moved
less than a metre, and four more than two: DE0180, DE0633, DE0476 and DE0190. The rays
through the edges of windows and doors were brought to the plane of their wall, which gives their width,
their height and the sill. Where the foot is hidden and the map gives no height, the floor is set half a
metre over the ground of the scene. That floor is a guess, and the eave and ridge above it are not.

A side without a reading has windows by the rule of the stock houses. The colours are light or dark as
the photograph has them, and which colour it was is a guess.

## Heights

In metres of the scene, where the printed 100 feet is -24.5. The error is that of the marks of the house
in pixels of the scan, after the fit.

### From CT

| record | house | floor | eave | ridge | middle error, px |
|---|---|---|---|---|---|
| DE0671 | Cascade Laundry barn | -26.5 | -20.9 | -19.0 | 1.1 |
| DE0666 | Dwelling | -26.2 | -20.8 | -19.8 | 1.5 |
| DE0667 | Stable | -27.2 | -22.4 | -21.3 | 0.8 |
| DE0668 | Tenement | -22.4 | -16.5 |  | 0.7 |
| DE0673 | Dwelling | -23.0 | -17.8 |  | 0.3 |
| DE0677 | Two dwellings, 616 and 618 Pine | -24.1 | -18.3 |  | 0.5 |
| DE0659 | Furnished rooms, 1523 Sixth | -20.8 | -18.4 | -15.4 | 1.0 |
| DE0685 | Dwelling | -19.4 | -12.0 |  | 2.2 |
| DE0699 | Tenements, 1516 Sixth | -20.7 | -15.3 | -14.1 | 0.8 |
| DE0575 | Dwelling, 1623 Eighth | -9.5 | -3.1 | -1.8 | 0.7 |
| DE0576 | Dwelling, 1612 Eighth | -4.7 | 1.9 | 4.2 | 0.5 |
| DE0579 | Two dwellings, 1613 and 1615 Ninth | -7.2 | -1.6 | 2.2 | 0.1 |
| DE0551 | Dwelling | -13.7 | -10.5 | -8.3 | 0.3 |
| DE0550 | Shed | -14.1 | -12.1 | -11.7 | 0.4 |
| DE0710 | Dwelling | -7.8 | -5.2 | -4.1 | 0.9 |
| DE0714 | Dwelling | -5.7 | 0.1 | 1.9 | 0.3 |
| DE0717 | Dwelling, 815 Pine | -5.0 | 1.0 | 4.2 | 0.5 |
| DE0725 | Dwelling | -6.2 | -2.6 | 0.3 | 0.5 |
| DE0730 | Dwelling | -6.4 | -1.5 | 0.4 | 0.3 |
| DE0826 | Dwelling | -6.4 | -0.7 | 1.4 | 0.3 |
| DE0836 | Dwelling, 1508 Eighth | -7.0 | -2.9 | 0.2 | 0.2 |
| DE0823 | Dwelling, 622 Pike | -16.4 | -10.8 | -8.7 | 0.4 |
| DE0804 | Dwelling | -16.3 | -13.7 | -11.6 | 0.4 |
| DE0766 | Dwelling, 1123 Pine | 16.8 | 23.1 | 25.3 | 0.4 |
| DE0769 | Dwelling behind 1123 Pine | 18.8 | 23.1 | 24.7 | 0.6 |
| DE0770 | Cottage on the top of the hill | 24.2 | 27.7 | 29.8 | 0.3 |
| DE0772 | Long house on the alley | 14.9 | 18.8 | 20.0 | 0.7 |
| DE0716 | Dwelling | -8.1 | -1.0 | 0.9 | 0.3 |
| DE0737 | Free Methodist Church, 912 Pine | -10.8 | -1.5 | 1.1 | 0.2 |
| DE0859 | Chinese laundry | -21.3 | -18.9 | -17.2 | 1.3 |
| UN0435 | Dwelling, 1312 Tenth | 24.7 | 31.3 | 33.9 | 0.1 |
| UN0316 | Dwelling, Union | 11.0 | 14.0 |  | 0.2 |
| UN0315 | Pumping station of the Denny Water Company | 5.4 | 7.7 | 9.8 | 0.5 |
| UN0653 | Dwelling, 1108 Seneca | 39.2 | 46.2 |  | 1.0 |
| UN0628 | Dwelling, 1020 Seneca | 35.7 | 41.9 | 45.5 | 0.7 |

### From BF

| record | house | floor | eave | ridge | middle error, px |
|---|---|---|---|---|---|
| DE0592 | Dwelling | -17.0 | -14.0 | -12.0 | 1.2 |
| DE0461 | Dwelling | -18.2 | -12.2 | -10.4 | 0.9 |
| DE0462 | Dwelling | -17.9 | -14.5 | -12.9 | 1.2 |
| DE0468 | Dwelling, 1011 Olive | -17.5 | -13.9 | -12.0 | 0.6 |
| DE0487 | Dwelling | -17.4 | -12.5 | -10.5 | 0.8 |
| DE0491 | Dwelling | -16.7 | -12.1 | -9.9 | 0.8 |
| DE0490 | Dwelling, 1108 Howell | -16.5 | -12.5 | -10.9 | 0.9 |
| DE0489 | Dwelling | -16.9 | -12.3 | -10.6 | 0.3 |
| DE0488 | Dwelling | -17.2 | -12.7 | -10.8 | 0.3 |
| DE0476 | Dwelling, 1809 Minor | -16.5 | -11.6 | -9.8 | 0.5 |
| DE0178 | Two dwellings, 1906 and 1908 Twelfth | -15.9 | -8.2 | -5.4 | 1.2 |
| DE0313 | Dwelling, 1900 Twelfth | -15.1 | -10.6 | -7.8 | 7.0 |
| DE0182 | Dwelling, 1212 Stewart | -15.7 | -12.6 | -8.5 | 1.5 |
| DE0180 | German Methodist Episcopal Church | -15.3 | -11.0 | -6.5 | 0.4 |
| DE0335 | Dwelling | -15.2 | -11.6 | -8.5 | 2.0 |
| DE0480 | Store, 1200 Howell | -16.5 | -7.7 |  | 0.9 |
| DE0475 | Dwelling | -15.6 | -9.9 | -7.2 | 2.6 |
| DE0348 | Dwelling | -16.1 | -8.6 | -5.3 | 1.1 |
| DE0190 | Two dwellings, corner of Howard and Depot | -15.7 | -7.0 | -3.2 | 1.1 |
| DE0342 | Two stores, 2108 and 2110 Depot | -14.1 | -5.5 |  | 0.2 |
| DE0346 | Stores, 14 and 15 Depot | -13.3 | -2.6 |  | 0.1 |
| DE0629 | Dwelling, 1624 Minor | -1.2 | 2.1 | 4.5 | 0.7 |
| DE0762 | Dwelling, 1611 Minor | 8.2 | 14.3 | 15.8 | 0.6 |
| DE0765 | Dwelling, 1617 Minor | 13.1 | 17.1 | 19.3 | 0.9 |
| DE0633 | Dwelling | 11.7 | 14.6 | 17.2 | 1.5 |
| DE0748 | Dwelling | -11.6 | -8.5 | -7.0 | 0.2 |
| DE0744 | Stable | -7.5 | -5.4 | -3.8 | 0.4 |
| DE0743 | Dwelling | -7.5 | -4.5 | -2.3 | 0.1 |
| DE0300 | Two dwellings, 1108 Stewart | -16.8 | -13.2 | -11.2 | 0.5 |
| UN0158 | Shed | 5.3 | 7.5 | 8.3 | 2.4 |
| UN0156 | Shed | 5.2 | 6.7 | 7.4 | 1.4 |
| UN0157 | Shed | 4.5 | 5.5 | 5.6 | 0.5 |
| DE0344 | Store and tenements, 2107 on the alley | -16.2 | -7.8 | -6.2 | 0.1 |

### From BG

| record | house | floor | eave | ridge | middle error, px |
|---|---|---|---|---|---|
| DE0365 | Dwelling | -13.3 | -9.6 | -7.9 | 2.7 |
| DE0369 | Dwelling | -15.1 | -11.9 | -10.3 | 4.5 |

## READ THE PRESS

CT shows a wall of planks under the west edge of Terry, from Pike up to Union. It is 3 to 5 m high. White
letters 3 m high on its lower part say READ THE PRESS. A tree hides the first of them. South of the letters
the wall has light and dark stripes, about 2.5 m from one to the next. They are taken for boards over a dark
ground.

`seattle/fits/fit_denny_hotel_east_terry.py` measures it. The plank walk on the east side of Terry has its
heights from BF. Drawn into CT it falls on the upper edge of the light band over the wall, within 2 px, so
the two pictures agree. The band is the roadway. It falls to the west by 2 to 3 m over its width. The wall is
VF0001. The yards `Y-he-terry-street` and `Y-he-terry-slope` have the street and the lots below, which had
stood up to 9 m too high to see the wall. How the lots fall below the line of sight is a guess.

The wall of the model ends at y 213. CT has it go on to Union, where its top is 19.8 m and the printed
corner 21.2 m. But the camera of BF stands at y 198 with its ground at 20 m, and the wall has 17 m there.
That is not solved, and the street keeps its old height over the last metres.

The wall is dated with the grading of the street, which is a guess. The years of the letters are not known.

The old ground is only cut away west of x 503 for a later street, so thirteen points of the relief itself lie lower
here. They are `under` in `data/grades.json`, and nothing around them moves.

The letters are in full sight, so what stands before them is low or not there yet. DE0835, which BY shows, has the
greatest height that leaves them free. The storehouse UN0148 and the dwelling DE0841 are on the map of 1893 only.
CT has open ground at both places, so both come after it.

The two white cottages at Minor and Olive (DE0623) had been measured in BF before, but a mark that made them a part of the
church struck them out of the model. They stand again until the church takes the lot. Their gables, eaves and foot lie
within a pixel of BF.

## The mansion at Ninth and University

The map of 1893 has a house with a round tower, a porch around it, an open gallery and curved steps on a lawn over the
whole block (UN0439). Behind it stands a "windmill and tank house" with a round tank, one storey as high as four (UN0438).
CT shows both. `seattle/fits/fit_denny_hotel_east_lawn.py` measures them and
`src/later/landmarks/denny-hotel-east-lawn.js` builds them.

The tank house is a white tower that draws in from 5.6 m to 3.1 m. Its top is 12.5 m up, with three windows one over the other
on the west side. A dark platform and the tank stand on it. The windmill cannot be told from the dark trees
behind, so it is left out.

At the place of the map the mansion misses its marks in CT by 12 px. A seam between two sheets runs through the house. Moved
4.1 m to the south and 1.2 m to the west, the dome, both posts of the gallery and the porch fit to half a pixel. CT gives only
the place across the line of sight. The way of the move is taken from the 102 feet that the map prints from the house
to the stable.

| | elevation |
|---|---|
| foot of the porch | 23.5 |
| porch | 24.7 |
| second floor | 28.1 |
| eaves | 31.7 |
| gable of the gallery | 33.3 |
| tip of the dome | 36.8 |
| highest chimney | 38.5 |

The sides away from Ninth are by rule, on the plan of the map.

## The ground between Ninth and Eleventh

The relief there was up to 4.6 m too low. The map of 1893 prints 257, 281 and 309 feet along Seneca at Ninth, Tenth
and Eleventh, 292 at Eleventh and University and 255 at Eleventh and Union, and the relief did not have them. At
Tenth and University it prints 165. That is far below all around it, and is taken for a slip for 265.

With these six in `data/grades.json` the ground is 24.5 m at the tank house and 24.0 at 1312 Tenth (UN0435). CT has the foot of
the first at 24.3, and the second had been raised by a guess to 24.2. The feet of 1020 and 1108 Seneca (UN0628, UN0653) lie 1
to 2 m under a straight line between the corners, so they are rows of their own.

## The hill at Pine and Minor

CT shows 1123 Pine on the edge of a dark bank with Pine in a cut below it. In the model it stood on 8 m of boards, and the
houses behind it lay 8 to 15 m too low. The map prints 210 feet at the crossing. The two walks of Pine in CT climb in one
straight line from 4.3 m at Boren to 14.3 m past Minor, which makes 223 feet there. The 170 feet printed at Boren are 3 m
too low in BF in the same way, so neither is used. 1526 Boren stands in both pictures and fits both within a pixel, so the heights
of CT hold on this hill.

| foot in CT | elevation |
|---|---|
| 1123 Pine | 15.1 |
| gabled house behind it (DE0769) | 18.7 |
| cottage on the top (DE0770) | 24.1 |
| long house on the alley (DE0772) | 14.9 |

The three houses behind were by rule and are now measured. Two small sheds that CT shows on the alley are not on the map
and are left out.

## The printed corners, and the ground between Eighth and Terry

All 34 heights that the map of 1893 prints in this part were compared with the sheets. Three had been misread. The map has
157 feet at Eighth and Pine, not 151, 148 at Ninth and Pine, not 168, and 145 at Olive and Minor, not 125. The 168 had
made a step of 3 to 5 m along Ninth.

With 148 the lots between Ninth and Terry fell 8 m below Pine, since the ground of today has the pit of a bus station
there. The map marks an incline where the alley leaves Pine and a basement under the church at 912 Pine, so there was a drop, but a
smaller one. It is set to 3 m, a guess.

Between Eighth and Ninth the lots stood above both streets. CT shows the foot of 1612 Eighth at -4.9, of a white gabled
shed at -5.5 and of 816 Pine at -4.9, with the walk of Eighth at -10. The map draws the steps up to the houses. A light board
fence runs along the lots. The spots are in the yard of the earlier work on CT, `Y-denny-swale`.

## The firs on the skyline

A belt of dark firs with dead trunks runs along the whole horizon of CT. `seattle/fits/fit_denny_hotel_east_firs.py` reads
its tops in the scan. The trees stand where our ground has the foot of the belt:

| where | foot in CT | distance | height |
|---|---|---|---|
| crest of First Hill | v 287 | 1000 to 1100 m | 4 to 14 m |
| brow above Pine | v 297 | 1050 to 1220 m | 5 to 32 m |
| Capitol Hill, at the left edge | v 281 | 2000 m | 16 to 25 m |
| 23 dead trunks | | 1130 and 2010 m | 33 to 55 m |

Each tree, the depth of the belt and the year in which it was cut are guesses. The map of 1893 has streets there. The belt
east of Broadway in `yards-water-tower.json` goes in 1892.3, the date that CT has by a guess. CT shows that it still
stood.

## A picture by Haynes

Photograph GM is a view from beside the place of the Hotel Denny over Fourth and Pike to First Hill. The
[University of Washington](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/529) has it
with the date about 1890. The dome of the court house is not in it.

`seattle/fits/fit_denny_hotel_east_haynes.py` solves the camera from five towers on First Hill and beyond, three feet
of houses and ten sides of houses on the map. The marks are off by 1.9 px at 900 wide. The church tower at Fourth and Pine is
off by less than 4 px when it is held back from the fit. The eye was at (-99, 558, 20), good to 2 m along the ground.

The houses between Sixth and Ninth are too far off to be read in it. It shows those about Fourth, Pike and Pine, and
between Pike and Union, and they had only the plan of the map. 25 of them are measured in it as above, by
`gm.picks.json`. A pixel is 18 cm at Pine, 25 cm north of Pike and 32 cm on its south side.

| record | house | floor | eave | ridge | middle error, px |
|---|---|---|---|---|---|
| UN0038 | Lodgings, 405 and 407 Pike | -15.3 | -9.9 |  | 1.5 |
| UN0836 | Saloon, 401 Pike | -15.8 | -10.8 |  | 0.9 |
| UN0050 | Furnished rooms, 1430 Fourth | -15.6 | -11.3 |  | 1.0 |
| UN0037 | Lodgings, 415 to 423 Pike | -13.5 | -8.0 |  | 1.6 |
| PK0534 | Double dwelling, 1506 and 1508 Fourth | -17.3 | -10.2 | -7.0 | 1.9 |
| PK0314 | Dwelling | -18.3 | -14.6 |  | 0.4 |
| PK0309 | Dwelling | -17.8 | -12.9 | -11.3 | 1.1 |
| PK0311 | Store | -17.3 | -13.8 |  | 0.1 |
| PK0250 | Dwelling | -17.1 | -12.6 | -9.1 | 0.9 |
| PK0235 | Double dwelling, 316 and 318 Pine | -13.8 | -5.5 | -3.1 | 2.9 |
| PK0241 | Dwelling | -15.1 | -9.2 | -7.7 | 1.7 |
| DE0787 | Idaho Block | -15.2 | -8.3 |  | 2.1 |
| DE0664 | Two dwellings, 1513 and 1515 Fifth | -18.6 | -12.5 |  | 0.6 |
| DE0662 | Two dwellings, 1517 and 1519 Fifth | -19.2 | -13.2 |  | 0.5 |
| PK0536 | Outhouse | -17.5 | -14.2 | -11.6 | 0.8 |
| UN0081 | Dwelling, 1425 Fifth | -11.2 | -5.1 |  | 0.9 |
| UN0226 | Dwelling, 414 Union | -10.4 | -4.7 | -2.6 | 0.4 |
| UN0232 | Dwelling, 404 Union | -13.5 | -8.0 | -5.6 | 1.0 |
| UN0043 | Dwelling, 501 Pike | -15.7 | -10.9 |  | 0.2 |
| PK0224 | Tenement | -13.5 | -7.4 |  | 0.0 |
| VF0002 | Gabled building, corner of Fourth and Pike | -18.1 | -13.5 | -10.4 | 2.3 |
| UN0056 | Dwelling, 1429 Fifth | -12.6 | -6.8 | -4.1 | 0.8 |
| UN0062 | Dwelling | -12.0 | -9.4 | -7.2 | 0.7 |
| PK0306 | Shed | -21.4 | -15.6 | -13.1 | 0.8 |

**What the maps do not have.** A gabled building with a light roof stands on the corner of Fourth and Pike (VF0002).
In April 1888 the ground was open, and in 1893 a row of six stores had it.
The white house with a gallery beyond it, behind the north side of Pike, is VG0001 of the records of denny-winter.

**UN0037** is one house of 29 m on the map of 1893. In GM a blank white side wall stands in the middle of that front,
and the two low stores of 1888 are still west of it. So its west part, 415 and 417, is a later house (VF0003).

**PK0241** is one long house on both maps. GM shows a white gable at the west end of its east half, so the west half
must be lower.

**A shift.** The stores on the south side of Pike between Fourth and Fifth stand west of their place on the map in GM:
UN0836 by 1.4 m, UN0050 by 1.8, UN0038 by 3.8 and UN0037 by 1.0. So does UN0062 behind them, by 1.5. The dwelling UN0232 on Union, in the same block, stands
3.7 m west. The houses north of Pike have no such shift.

**401 Pike and 1430 Fourth** (UN0836, UN0050) stand in the model as photograph CY has them, of 1903, with the row on Fourth
([page](third-avenue-1903.md)). The rows above are what GM gives for them.

**The street is lower than our ground.** GM has the street at -18.2 to -18.7 by the corners of Fourth and Pike, and the
map of 1893 prints 117 feet there, which is -19.3. The ground of the scene has -16.5, from the plates of 1882. The roofs
stand as measured. The floors of the stores are on our ground, so their lower storeys are 2 m too low, and the shops of
UN0038 and UN0037 have no room. A cut of Fourth and Pike to the printed heights would mend that. It would touch other
parts, so it is not done.

## A band that is no fence

A light band crosses CT at u 478 to 705, v 433 to 441, south of Pine. The roadway of Eighth falls on the same
pixels to within 2, so it is taken for the street and has no fence here. `N-swale-eighth-south` stands on it.

## What is weak

- **UN0316** shows CT its white wall 3 m lower than our ground on the slope under Union. It has the windows of the
  picture and stands on our ground.
- **PK0534** has the longest wing of the map behind it. The eave of its north wall is 5 px off at the far end.
- **DE0313** misses its marks by 7 px. Its roof and the map do not agree, and it was left near the map.
- **DE0178**: the main ridge is 19 px off across, though the heights fit.
- **DE0180**, the German church, stands 3.9 m west of its place on the map.
- **DE0671 and DE0666** go on below the lower edge of CT. Their floors are guesses.
- **DE0823, DE0737 and DE0716** are half hidden. Their upper windows are read and the rest is not.
- **DE0859**, the Chinese laundry, shows one long roof slope. Two like it make a house 4.3 m wide, and the map
  draws 8.
- **DE0365 and DE0369** stand behind bushes in BG. The map gives them no porch and BG shows none.

## What cannot be told

Of the other houses of GM, trees hide PK0240, PK0254, PK0262, PK0263, PK0298, PK0300, PK0302, PK0303, PK0312, PK0313 and
PK0912. Those between Fifth and Seventh south of Pike are 5 to 10 px wide, and where they stand close together
a roof cannot be given to one of them. A white wall at u 211 to 220 fits UN0242 and not UN0236. They keep the stock shape.

DE0337, DE0449, DE0301, DE0306, DE0310, DE0453, DE0338, DE0318, DE0467, DE0581, DE0848, DE0850, DE0353 and
DE0622 are hidden in BF, or cannot be told from the houses beside them. DE0650 shows CT only its dark back
under a retaining wall, and DE0672 only a low dark roof. They keep the stock shape.

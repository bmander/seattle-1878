# Pike and Terry to Lake Union, about 1892

Notes on photograph BF, "First Hill, north to Lake Union", by A. J. McDonald. The scan has 1500 x 888
pixels. It looks north from the slope at Terry and Union over the homes along Pike to Lake Union. A
pixel is 4 cm at the nearest house, 10 cm at Pine, 18 cm at Howell and 30 cm at Depot.

The plan is that of the Sanborn map of 1893. `seattle/fits/fit_pike_terry_1892.py` solves the
camera, and `src/later/landmarks/pike-terry-1892.js` has the models. The map calls Terry Tenth, Boren
Eleventh and Minor Twelfth.

## The camera

In pixels of the scan. The camera of before was solved at 900 wide, where its error was 4.8.

| | before | now |
|---|---|---|
| marks | 8 | 57 corners on 24 buildings |
| error of the marks in the fit | rms 8 | middle 0.8, rms 2.6, worst 8.3 |
| marks held back | none | middle 2.8, rms 3.9, worst 8.2 |

It stood at x 567.3, y 198.4, z 21.8, with an uncertainty of 0.8, 2.6 and 0.3 m. The lens takes in
33.6 degrees across, give or take 0.4. The tilt is 4.4 degrees down.

The first fit had few houses beyond Howell and gave a lens of 34.3 degrees. The houses of the
middle distance then stood 1 to 5 m left of the map in the west and 3 to 7 m right of it in the east.
Eight of them are in the fit now. Seven others are not, and serve as a check: in the first fit they
stood 3.9 m off the map (rms), now 2.5 m. Two halves of the sound houses, fitted apart, gave the same
camera. BG, by the same photographer, has a lens of 33.8 degrees. The heights speak a little
against the change: the edge of the planks on Howell is now 5 px off and was 4.

The middle error of the corners held back is 2.6 at a width of 1400, and was 3.3. It does not reach
the 2 that was aimed at. What is left lies in the near houses. There 4 px are 20 cm, and the map is
not drawn finer than that. Houses there appear a few percent wider than the map draws them, and
corners on the two sides of one house pull against each other. Those that are more than 6 px off are
of this kind: the shed of 1504 Terry, the south east corner of 1006 Pike and the north west corner of
1012 Pike. No house was bent to make them smaller.

Two marks of Viewfinder were at the wrong place. "Cascade barn" is the stable on Olive, and its gable
stands over the high part and not over the middle. "Cascade house 1" is the corner of an eave one metre
farther west.

The heights rest on the plank streets of Olive and Howell, whose crossings have a printed height, and
on the water of Lake Union. CT looks at the same houses from Denny Hill. At three peaks the lines of
sight of the two cameras pass each other at 0.2, 0.7 and 1.0 m. So a height at Pike is right to about
0.3 m, and one at Howell to about a metre.

## Heights of the houses

In metres of the scene, where the printed 100 feet is -24.5. These are 59 buildings.

| record | house | floor | eave | ridge | own model |
|---|---|---|---|---|---|
| VP0001 | Double house, 1504 and 1506 Terry | -2.0 | 3.9 | 5.9 | yes |
| VP0002 | Dwelling, 1006 Pike | -0.5 | 6.5 | 8.8 | yes |
| VP0003 | Dwelling, 1012 Pike | 0.6 | 7.3 | 9.6 | yes |
| VP0004 | Dwelling, 1011 Pike | 6.9 | 13.2 | 14.3 | yes |
| VP0005 | Dwelling, 1526 Boren | 9.3 | 13.4 | 15.5 | yes |
| DE0172 | Pontius house, Depot and Lincoln | -16.4 | -5.9 | 0.4 |  |
| DE0178 | Two dwellings, 1906 and 1908 Twelfth | -16.6 | -8.9 | -5.5 |  |
| DE0180 | German Methodist Episcopal Church | -15.2 | -10.9 | -6.5 |  |
| DE0182 | Dwelling, 1212 Stewart | -16.2 | -12.7 | -8.2 |  |
| DE0190 | Two dwellings, corner of Howard and Depot | -16.0 | -7.5 | -3.6 |  |
| DE0300 | Two dwellings, 1108 Stewart | -16.8 | -13.2 |  |  |
| DE0307 | Dwelling, 1825 Eleventh | -16.6 | -11.2 | -9.0 |  |
| DE0313 | Dwelling, 1900 Twelfth | -15.2 | -10.8 | -8.3 |  |
| DE0314 | Seattle Artificial Stone and Sewer Pipe Co. | -16.5 | -11.9 | -8.0 |  |
| DE0315 | Dyer and Freed Manufacturing Co. planing mill | -18.0 | -11.8 | -10.4 |  |
| DE0319 | Second gable behind it | -16.5 | -14.1 | -11.2 |  |
| DE0320 | Gable behind the white house | -16.5 | -13.6 | -11.1 |  |
| DE0327 | Long hip on Twelfth | -16.2 | -13.1 | -11.6 |  |
| DE0335 | Dwelling, 1810 Minor | -15.3 | -11.3 | -8.2 |  |
| DE0337 | Second long hip on Twelfth | -16.2 | -12.9 | -10.8 |  |
| DE0339 | Second dark house with gables | -15.4 | -9.8 | -7.4 |  |
| DE0342 | Two stores, 2108 and 2110 Depot | -14.2 | -5.7 | flat |  |
| DE0344 | Store and tenements, 2107 on the alley | -16.2 | -7.8 | -6.2 |  |
| DE0346 | Stores, 14 and 15 Depot | -13.6 | -3.1 | flat |  |
| DE0348 | Dwelling, 1830 Thirteenth | -16.3 | -9.0 | -5.5 |  |
| DE0449 | Dwelling, 1819 Eleventh | -17.8 | -12.7 | -10.1 |  |
| DE0459 | Stores and tenements, Howell and Eleventh | -18.2 | -11.2 | flat | yes |
| DE0461 | White house with a hip, north of Howell | -17.7 | -12.2 | -10.3 |  |
| DE0462 | Small gabled house beside it | -17.6 | -14.0 | -12.0 |  |
| DE0468 | Dwelling, 1011 Olive | -16.9 | -14.0 | -12.0 |  |
| DE0475 | Dark house with two gables | -15.4 | -9.6 | -6.6 |  |
| DE0476 | Dwelling, 1809 Minor | -15.3 | -11.2 | -9.1 |  |
| DE0477 | Dark house on Minor | -14.9 | -11.6 | -8.8 |  |
| DE0480 | Store, 1200 Howell | -16.0 | -7.8 | flat |  |
| DE0482 | Gable beside it | -16.4 | -12.8 | -10.7 |  |
| DE0487 | White house on Howell | -16.4 | -12.7 | -10.2 |  |
| DE0488 | Dwelling, 1112 Howell | -16.8 | -12.9 | -10.7 |  |
| DE0489 | Dwelling, 1110 Howell | -17.0 | -12.6 | -10.2 |  |
| DE0490 | Dwelling, 1108 Howell | -16.6 | -12.7 | -10.7 |  |
| DE0491 | Dwelling, 1104 Howell | -16.8 | -12.2 | -9.5 |  |
| DE0494 | White cottage east of Minor | -16.4 | -10.3 | -7.0 |  |
| DE0592 | White gable on Olive | -16.8 | -14.2 | -12.2 |  |
| DE0599 | Private stable on Olive | -17.3 | -10.3 | -6.3 | yes |
| DE0623 | Cottages on Minor, north of Pine | -4.6 | -1.1 | 0.8 |  |
| DE0629 | Dwelling, 1624 Minor | -0.6 | 2.1 | 4.4 |  |
| DE0633 | Pale gable at the right edge | 12.2 | 15.1 | 17.7 |  |
| DE0738 | Dwelling, 1022 Pine | -3.0 | 1.9 | 4.8 | yes |
| DE0739 | Tenements, 1012 and 1014 Pine | -4.2 | -0.9 | 2.1 | yes |
| DE0743 | Dwelling, 1011 Pine | -7.2 | -4.0 | -1.7 |  |
| DE0744 | Cabins behind it | -7.6 | -5.5 | -3.4 |  |
| DE0748 | White cottage, 1520 Terry | -11.4 | -8.7 | -6.7 |  |
| DE0757 | Dwelling on Boren, north of Pike | 1.2 | 7.0 | 9.3 | yes |
| DE0762 | Dwelling, 1611 Minor | 9.0 | 14.0 | 15.9 |  |
| DE0765 | Dwelling, 1617 Minor | 13.0 | 17.1 | 19.4 |  |
| DE0848 | Dwelling, 1510 Terry | -2.6 | 0.5 | 2.0 |  |
| DE0850 | Shed behind 1012 Pike | -0.8 | 2.1 | 3.4 |  |
| UN0156 | Gabled shed on Pike | 5.3 | 6.9 | 7.5 |  |
| UN0157 | Low shed on Pike | 4.9 | 6.3 | 6.7 |  |
| UN0158 | Hipped shed on Pike | 5.4 | 7.6 | 8.7 |  |

## What the picture shows

- **1504 and 1506 Terry.** One house of two halves, each with a gable to the street, a porch under an
  arch in the outer corner and a steep stair.
- **1006 Pike.** A steep hip, a square bay under a gable, and windows with a border of small panes.
- **1012 Pike.** Dark shingles, an eyebrow in the roof, a vent on the ridge and a porch of two storeys. A
  fir hides most of the front.
- **1011 Pike.** The camera sees its back. The kitchen door stands open.
- **1526 Boren.** A pale house on the slope with a porch of small arches.
- **The house on Boren north of Pike.** Two hips and a bay that hangs on the upper floor. The draft had a
  gable.
- **1012 and 1014 Pine.** The map says two storeys. The picture has one, over an open space on posts.
- **The stable on Olive.** The white roof like a barn. A high part stands at the north east, and one low
  roof runs round its south and west sides.
- **1010 Howell.** The store with the high front and two light awnings.
- **1624 Minor and the cottages north of it.** Low white houses on the hill. The ground of the
  model lay too high here and hid them.

East of Twelfth the houses stand 1 to 4 m farther east in the picture than on the map, and by Eleventh 1 to
3 m farther west. A measured house that is a metre or more off is moved. Its neighbours, which the
picture does not show, are not.

## The middle distance

Records whose box falls into the frame, by their distance from the camera. A record counts as hidden when
nearer buildings or the hill cover two thirds of it. That was counted with boxes, not by eye, and
leaves out the trees.

| distance | records | measured | seen, not measurable | hidden |
|---|---|---|---|---|
| 500 to 700 m | 98 | 27 | 16 | 55 |
| 700 to 800 m | 28 | 4 | 6 | 18 |
| 800 to 1000 m | 112 | 0 | 26 | 86 |

"Seen, not measurable" means that enough of the box should show, but that no edge in the picture could be
given to that record with certainty.

- **The long white tenement**, u 953 to 1062, is two buildings: the two dwellings at Howard and Depot
  under a dark hip, and the stores at 2108 and 2110 Depot with a flat roof.
- **The white pyramid**, u 916, is the cone on the round corner of the store at 2107 on the alley.
- **The house with the pointed turret** is the Pontius house. The eaves, the cone and the line of the
  veranda are measured. The ridge is lost in the sky.
- **1212 Stewart**, beside the church, has its upper storey in a steep roof with two gables.
- **1900 Twelfth**, the pale house with the hip, and two dwellings at 1906 and 1908 Twelfth, the dark block
  behind it.
- **Stores, 14 and 15 Depot**, at the right: only the upper storey and the cornice show.

## The ground

The hill between Terry and Minor had few heights. It now has eleven more printed heights and the feet
of the houses in BF, all in `data/grades.json` under `outskirts`. Pine rises from 140 feet at Terry to 210
at Minor. The 170 feet printed at Boren are left out, since the walk of Pine stands 3 m higher there in
the picture.

Olive and Howell are plank streets on posts, 1.5 to 3 m above the lots. A plank walk climbs Terry to the
camera with a rail beside it. They are in `streets.json`. Fences, the fir, bare saplings, brush, three poles, the
knoll and the empty field are in `data/later/ground/yards-pike-terry-1892.json`.

## Not there yet

- **DE0607, DE0611, DE0612, DE0735 and DE0745.** The picture has open grass or the wall of another house at
  their places.
- **DE0625, on Minor.** Open grass.
- **The Norwegian Lutheran Church, DE0621.** Two cottages show at its lot. A church would hide them. This is
  less certain than the others.

## Guesses

- The sides away from the camera, which are the north and the east, and the depth of the porches.
- The colours. The picture gives light and dark.
- The width of the plank streets, 8 and 10 m. It is read off a narrow band of light.
- That the pale stems along Terry are saplings. They may be poles. They lean, and ours stand upright.
- The low part of 1611 Minor and the west end of 1617 Minor. The map does not have the first.
- The roofs of 1011 Pine, 1510 Terry and the cabins. Only pieces of them show.
- The planing mill at Howell. Long low roofs with a row of windows are taken for it.
- The year. The directory allows 1892 or 1893, the buildings 1891 to 1893.

## Open

- The house at 1810 Minor and the two behind it are matched by width only.
- Buildings of the middle distance that the picture shows and that no record fits: a long eave at u 0 to 28,
  v 411; a long house with two gables at u 95 to 160, v 408 to 418; a round white front at u 253, v 375; a
  pale hip at u 300 to 345, v 377; two gables at u 366 and 387, v 395; small white roofs at u 1130 to 1180,
  v 357 to 378; two pale houses at u 643 to 697, v 334 to 350.
- The hipped house at u 65 to 99, v 401, may be the one at the corner of Eleventh and Stewart, DE0301. Its
  eave would be 4 m above the ground, which is low for the two storeys of the map. It keeps the draft.
- A small shed with a gable at u 340, v 445, and the sheds behind the house on Terry at u 300 to 330, v 555
  to 570, are not matched.
- Beyond 800 m the houses keep the shapes of the drafts. A pixel there is 33 cm or more.
- CT has a wall with READ THE PRESS at Terry. BF does not show it.

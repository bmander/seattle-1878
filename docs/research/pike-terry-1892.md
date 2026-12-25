# Pike and Terry to Lake Union, about 1892

Notes on photograph BF, "First Hill, north to Lake Union", by A. J. McDonald. The scan has 1500 x 888
pixels. It looks north from the slope at Terry and Union over the homes along Pike to Lake Union. A
pixel is 4 cm at the nearest house, 10 cm at Pine and 18 cm at Howell.

The plan is that of the Sanborn map of 1893. `seattle/fits/fit_pike_terry_1892.py` solves the
camera, and `src/later/landmarks/pike-terry-1892.js` has the models. The map calls Terry Tenth, Boren
Eleventh and Minor Twelfth.

## The camera

In pixels of the scan. The camera of before was solved at 900 wide, where its error was 4.8.

| | before | now |
|---|---|---|
| marks | 8 | 36 corners on 16 buildings |
| error of the marks in the fit | rms 8 | middle 0.7, rms 3.0, worst 7.7 |
| marks held back | none | middle 3.5, rms 4.2, worst 7.3 |

It stood at x 568.3, y 201.7, z 21.6, with an uncertainty of 0.8, 2.4 and 0.24 m. The lens takes in
34.3 degrees across, give or take half a degree. The tilt is 4.5 degrees down.

The middle error of the corners held back is 3.3 at a width of 1400, and not the 2 that was aimed at.
Houses appear about 4 percent wider than the map draws them, by their eaves and by the drawing. Corners
on the two sides of one house then pull against each other. The five that are more than 6 px off are of
this kind: the shed of 1504 Terry, the south east corner of
1006 Pike, the north west corner of 1012 Pike, the west side of 1011 Pike and the south east corner of
1022 Pine. No house was bent to make them smaller.

Two marks of Viewfinder were at the wrong place. "Cascade barn" is the stable on Olive, and its gable
stands over the high part and not over the middle. "Cascade house 1" is the corner of an eave one metre
farther west.

The heights rest on the plank streets of Olive and Howell, whose crossings have a printed height, and
on the water of Lake Union. CT looks at the same houses from Denny Hill. At three peaks the lines of
sight of the two cameras pass each other at 0.5, 0.1 and 0.3 m. So a height at Pike is right to about
0.3 m, and one at Howell to about a metre.

## Heights of the houses

In metres of the scene, where the printed 100 feet is -24.5. These are 40 buildings.

| record | house | floor | eave | ridge | own model |
|---|---|---|---|---|---|
| VP0001 | Double house, 1504 and 1506 Terry | -2.0 | 3.9 | 5.9 | yes |
| VP0002 | Dwelling, 1006 Pike | -0.5 | 6.5 | 8.8 | yes |
| VP0003 | Dwelling, 1012 Pike | 0.6 | 7.3 | 9.6 | yes |
| VP0004 | Dwelling, 1011 Pike | 6.9 | 13.2 | 14.3 | yes |
| VP0005 | Dwelling, 1526 Boren | 9.3 | 13.4 | 15.5 | yes |
| DE0180 | German Methodist Episcopal Church | -15.2 | -10.9 | -6.5 |  |
| DE0314 | Seattle Artificial Stone and Sewer Pipe Co. | -16.5 | -11.9 | -8.0 |  |
| DE0315 | Dyer and Freed Manufacturing Co. planing mill | -18.0 | -11.8 | -10.4 |  |
| DE0335 | Dwelling, 1810 Minor | -15.3 | -11.3 | -8.2 |  |
| DE0459 | Stores and tenements, Howell and Eleventh | -18.2 | -11.2 | flat | yes |
| DE0461 | White house with a hip, north of Howell | -17.7 | -12.2 | -10.3 |  |
| DE0462 | Small gabled house beside it | -17.6 | -14.0 | -12.0 |  |
| DE0468 | Dwelling, 1011 Olive | -16.9 | -14.0 | -12.0 |  |
| DE0475 | Dark house with two gables | -15.4 | -9.6 | -6.6 |  |
| DE0476 | Dwelling, 1809 Minor | -15.3 | -11.2 | -9.1 |  |
| DE0477 | Dark house on Minor | -14.9 | -11.6 | -8.8 |  |
| DE0480 | Store, 1200 Howell | -16.0 | -7.8 | flat |  |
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

Houses east of about x = 728 stand 2.5 to 4 m farther east in the picture than on the map. The sheets do
not join well there. The five measured on Minor are moved. Their neighbours, which the picture does
not show, are not.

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
- The white tenement at u 955 to 1065, v 335 to 380, stands near Howard Street. Which record it is
  was not settled, and it was not measured.
- A white pyramid at u 915, v 345, and a white tent or roof at u 1165, v 365, have no record that I could
  find.
- A small shed with a gable at u 340, v 445, and the sheds behind the house on Terry at u 300 to 330, v 555
  to 570, are not matched.
- The houses north of Stewart keep the shapes of the drafts. A pixel there is 25 cm or more.
- CT has a wall with READ THE PRESS at Terry. BF does not show it.

# Front Street at Virginia, about 1884

Notes on photograph BU, "Front Street south from the Belltown ravine", by an unknown photographer. The scan has
1400 x 815 pixels. It looks south from the west walk of Front, just north of Virginia Street, over the new fill of that street to the houses on the lower side of Front and the bay beyond.
A pixel is 4 cm at the nearest house and 23 cm at the cannery on the shore.

## The camera

The marks from Viewfinder had places that were never measured: 10 of the 11 are corners of the old model. `seattle/fits/fit_belltown_1884.py` solves the camera anew,
from the houses of the maps of 1888 and 1893, buildings on the wharves and the sky line of the far shore.

| | now | about |
|---|---|---|
| place, x y z | -357.5, 660.9, -6.0 | 0.7, 1.5, 0.8 m |
| middle error of the marks | 2.3 px at 900 wide | |

Marks that were kept out of the fit tell more than those in it, at 1400 wide:

| kept out | error |
|---|---|
| smoke stack | 1.2 px |
| freight house on the Ocean Dock | 0.9 px |
| bunker of the coal wharf at King Street | 7.9 px |
| two corners of the plank house below Stewart | 5.5 and 5.9 px, 0.6 m |

The camera stood 1.6 m above the walk.

## The date

The rail along the walk has posts 1.05 m high. Their shadows are 3.2 m long and point across the walk to the east. The sun stood
18 degrees high at 282 degrees on the compass, which is a declination of about 21.5: the end of May to the middle of July, near six in the evening by the sun.

The year rests on what stands. The long coal wharf at King Street and the docks beside it are built. The Rose Block and the house at 115 Virginia,
both on the map of April 1888, are not there, and the stable behind 1719 Front is three metres shorter than on that map. The street is filled and not yet lined with
houses to the north. Between 1883 and 1887 nothing decides, and 1884 is a guess in the middle.

## The street and the fill

The walk gives the height of Front Street. Its west edge runs 12.3 m from the middle of the street all through the picture, which is
the house line of the map of 1888, and that agreement is the test.

| metres north of Stewart | 0 | 60 | 95 | 110 | 130 | 146 | 160 | 185 |
|---|---|---|---|---|---|---|---|---|
| height of the walk | -10.8 | -11.0 | -11.3 | -10.7 | -9.7 | -8.8 | -7.7 | -8.2 |

The map of 1888 prints heights at Virginia and Lenora that lie 3 to 8 m lower. They must be older than the fill, or
wrong. The map of 1893 has Front lower than BU north of Virginia, so it was cut again, and the model has that in 1889 with the grading of the year.

Virginia Street west of Front is a bank of rough earth with a white picket fence on its south side. It ends in the air to the north,
over a hollow with stumps, burnt trunks and brush. The hollow lies about five metres higher than the model of 1878 had it.

## The houses

Heights in metres of the scene. The distance comes from the plan of the maps.

| | house | foot | eave | ridge |
|---|---|---|---|---|
| VV0001 | 1725 Front | -13.1 | -8.4 | -5.4 |
| BS0777 | 1723 Front | hidden | -5.9 | -3.5 |
| BS0795 | 1719 Front | hidden | -5.4 | -3.5 |
| VV0002 | stable behind 1719 | -15.0 | -13.0 | -10.9 |
| PK0021 | barn above Stewart | -15.2 | -12.7 | -10.7 |
| PK0046 | plank house below Stewart | -15.7 | -11.9 | -10.5 |

- **1725 Front** has a ladder on its roof, five chimneys and pipes, a gallery with a thin rail along the north side, and a kitchen at the back over
  a basement of grey boards. The view from the shore of about 1881, photograph IB, has a house here whose ridge is 1.8 m lower. It is taken for
  the house of 1878, S676, which was raised or built anew.
- **The cannery** on the shore at Pike is there, two storeys of upright boards with a stovepipe. The receiving house on the wharf before it is not.
  The wall in BU is about 3 m longer toward the bay than the map of 1888 has it.
- **Closets, bins and sheds** stand behind the houses. None is on a map. How far away they stand comes from a guessed size.

`src/later/landmarks/belltown-1884.js` has the models, `seattle/fits/fit_belltown_yards.py` the ground, the fences, the stumps and the brush.

## Open

- The year.
- The fronts of the three houses to the street. BU shows only their edges.
- A row of bents with caps on the shore right of the cannery, about 60 m long. They may be the last of the coal wharf of 1872 or the first of the cannery's own.
- The hipped house on the bluff south of the barn, at 1509 Front, which the map of 1893 has much larger.
- The two poles, the telegraph pole at the left edge and the man on the walk are not in the model.

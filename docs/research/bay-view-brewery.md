# The Bay View Brewery and the trestle of the South Canal, about 1901 and 1902

Notes on photographs EL, EM and EN, and on the brewery in FC.

| | | size | looks |
|---|---|---|---|
| EL | [UW curtis/137](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/137), 1901 | 768 x 713 | north-west from Beacon Hill over the brewery |
| EM | [UW curtis/167](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/167), about 1902 | 768 x 627 | north along the flats from above Grant Street |
| EN | [MOHAI SHS12871](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/6962), about 1900 | 700 x 468 | south from Grant Street, with a beer wagon |
| FC | [UW seattle/956](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/956), about 1902 | see [the south flats](south-flats.md) | north over the brewery from the hill |

A fifth picture is a witness and is not in the survey: [MOHAI 1983.10.10091](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/5434),
by Webster and Stevens, about 1915. It shows the front to the street. It helps with walls and windows that had not changed. The brew
house had a floor more by then, so its top is not taken from there.

`seattle/fits/fit_bay_view.py` solves the five cameras together with one set of walls and heights. `seattle/fits/bay_view_ground.py`
writes the ground. `src/later/landmarks/bay-view.js` draws the brewery, the house on the hill, the saloon across the road, the yard and the
trestle. The records are `BV0001` to `BV0012` and `XB0002` to `XB0004`, the ground is `data/later/ground/yards-south-seattle.json`.

## The place

The library puts the brewery at South Holgate Street. Sheet 76 of the [Sanborn map of
1904](https://www.loc.gov/item/sanborn09315_005/) has it between Hanford and Winthrop, under the hill, and gives the plan. It is
read at 11.12 pixels to the metre. The sheet fits the scene by the middle of Grant Street and by the tracks at its north end. North and
south it is good to about 10 m, and another reading of the map of 1908 lies 30 m farther south.

## The dates

The museum has the large brewery built in 1890. Koch, who finished his view in January 1891, draws other buildings on the place.
So `LW0052`, the brewery of his view, stands in the model to the end of 1891 and the buildings of the photographs from 1892. Both
years are guesses.

The South Canal was to run from the tide flats through Beacon Hill to Lake Washington. Eugene Semple's company
[began it in 1901](https://www.historylink.org/File/3004). From 14 November [water washed the
earth out of the hill](https://geologywriter.com/?p=1694) beside the brewery, and a flume took it to the flats. The first place filled was north of the
brewery. EL has the flume and no fill yet. EM has the fill, so it is from the last weeks of 1901 or from 1902, though the library has 1901.

In EL and EM a flume crosses the road and trestles stand along the shore. On the map of 1904 a pig sty is on their line, so they were gone.
The trestle runs farther in EM than in EL, so EM is the later of the two.

EN has a shed beside the wagon that EL does not have. The bottling works of the map of 1904 stood on its place, and
the museum has a [picture of the bottling room](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/7240) of 1902.

## The cameras

| | place | marks | middle |
|---|---|---|---|
| EL | x -1103.0, y -3702.3, 47 m above the road | 22 | 1.5 px |
| EM | x -1139.1, y -3561.3, 20 m above the road | 13 | 0.6 px |
| EN | x -1006.4, y -3396.1, 1.3 m above the road | 20 | 1.3 px |
| FC | x -1179.4, y -3855.7, 44 m above the road | 10 | 1.0 px |
| witness | in front of the brewery | 16 | 1.0 px |

FC is still loose along its line of sight, by some 34 m. EM stands on the line of the flume, so it was probably taken from it.

## Heights

Metres above the planks of Grant Street. Those of the brewery are good to about 0.4 m.

| | |
|---|---|
| boiler house, its foot | 10.8, 4.1 |
| elevator, the wall at the road and the heads | about 10 and 14.6 |
| open shed on the flats, eave and ridge | 6.1 and 8.7 |
| shed beside the wagon, eave and ridge | 3.6 and 6.8 |
| trestle, caps and lower deck, 52 m west of the road | 14.6 and 6.1, falling 27 and 33 mm in the metre to the north |
| poles along the west rail of the road | 12 to 13 |
| house on the hill, floor, roof of the veranda, eave | 25, 29.6, 34.8 |

The house on the hill is on the map of 1904 with round bays at its two western corners and a veranda on all sides. Its width in EN
and on the map agree to about a fifth.

## The ground

The map of 1904 marks the foot of a bank between the track and the brewery. The feet of the walls in EL, EN and the witness give the
yard: it falls evenly from 4.1 m at the boiler house to the road in the north. The siding follows it.

The hill to the south is gone. EL was taken 47 m above the road and FC 44 m, where the present ground is some 10 and 17 m high. The model
raises the hill under both cameras and keeps it below their lines of sight. It has two states. The first is that of EL. The second starts late in
1901, when water had run over the hill, for FC looks through the place where the hill stood in EL. Only the two places and the sight lines
are known. The shape between and behind them is a guess.

North of the bulkhead sand lies on the flats in EM, and mud along the trestle. In FC bare flats reach far to the west and north. FC does
not tell what was filled from what the tide had left dry.

`BE0465`, a small house of Koch's view, ends in 1899, for EL has brush on its place. `TF0922`, a long white building of the same view, is
moved to the strip beside the road, for the hill stood where it was.

Two red buildings of Koch's view on the flats, `TF0914` and `TF0915`, are not in EM and go in 1898, which is a guess.

## The packing house at the end of the road

EM shows the plant of Frye and Bruhn 750 m off. `XB0005` has its outline: two stacks to 24 m above the planks, a tall block, a house with
two rows of windows and low sheds along the south edge of its wharf. Sheet 71 of the map of 1904 has the same row of sheds, in front of
a larger plant, and places the wharf. The heights are good to about 1.5 m and the distance to about 30 m. Six buildings of the
map of 1893 on its place, `TF0672` to `TF0678` without `TF0674`, end in 1897, which is a guess. The cattle shed `TF0679` stays, for the map of 1904 has one there.

## What is guessed

- the sides of the brewery to the hill, and the windows that other houses hide
- the racking room and wash house north of the brew house, which have their plan from the map of 1904
- the front of the saloon to the street and the lettering on it
- the legs of the flume, how it came down the hill, and the year in which the trestle went
- how far off the second flume in FC stood. It is taken to run level
- the back of the house on the hill, of the cordwood and of the shed in the yard, and the cottage at the left edge of EN
- where each tree and bush stands. The tops follow the edges in EL and FC
- the colours. The pictures have none, and the map says only brick, iron and wood

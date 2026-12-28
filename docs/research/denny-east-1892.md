# The north-east foot of Denny Hill · BG and BD

[Compare McDonald's photograph](http://127.0.0.1:3000/?photo=BG) and [La Roche's](http://127.0.0.1:3000/?photo=BD). Both were taken from the walk on the east side of Fourth Avenue between Stewart and Virginia, 23 m apart. BG looks east along Stewart to Capitol Hill, BD north-east over the church at Sixth and Virginia to Lake Union.

## The cameras

`python3 -m seattle.fits.fit_denny_east_1892` solves four pictures at once. The other two are prints of the University of Washington that see the same houses: seattle/1097 (E1) and laroche/338 (E2). They are not in the filmstrip. With `--write` the poses go into `data/later/captions.json` and `data/later/photographs.json`.

| Picture | x, y, z | Uncertain by | Lens | Fitted marks | Middle | Worst |
|---|---|---|---|---|---|---|
| BG | -64.8, 666.5, 13.8 | 1.9, 0.7, 2.1 m | 33.8° | 32 | 0.2 px | 2.7 px |
| BD | -58.1, 644.1, 13.3 | 2.2, 1.6, 2.0 m | 44.8° | 24 | 0.3 px | 3.5 px |
| E1 | -57.0, 678.8, 13.3 | 6.2, 2.6, 2.4 m | 49.9° | 6 | 1.7 px | 5.2 px |
| E2 | 3.6, 621.7, 3.1 | 2.3, 2.0, 1.6 m | 46.7° | 14 | 0.5 px | 3.5 px |

Errors are in pixels of a picture 1400 wide. The errors of the fitted marks are small partly because their heights are unknown, and because a corner on the map may move by a metre or two. The marks that never entered the fit tell more:

- BG, 20 marks: middle 3.4 px, worst 8.6 px. The worst is the north-west corner of 1901 Ninth, 500 m away.
- BD, 4 marks: middle 5.3 px, worst 10.4 px. The worst is the cottage 2004 Seventh. BG has it off to the same side, so the map is about 1.5 m out there and not the camera.

Before this BG rested on 9 marks with an error of 2.2 px, and BD on 6 with 1.2 px. Those errors came from marks whose heights had been guessed from cameras about 6 m too low, so they were small and the cameras were still wrong. The desk of the scene now shows 7.5 for BG and 0.6 for BD. In BG four of the old marks still have such guessed places. They are 5 to 18 px off at 900 wide and have been left as they were.

## Why both views had been raised

The scene had raised BG by 10.7 m and BD by 12.4 m. Three things were wrong together.

1. The cameras had been set about 6 m too low.
2. The hill of 1878 was still there under the pictures. Fourth and Fifth were cut 4 to 6 m into it before they were taken.
3. The swale at Seventh and Eighth lay 5 to 9 m above the heights printed on the map of 1893.

The ground now follows the streets of 1893 and the feet of the houses in the pictures. Neither view needs to be raised.

## The dates

BD is older than BG. The bank above Fourth is bare in BD and overgrown in BG, and the pole at the walk in BD is gone in BG. The white house at Fifth and Virginia stands in both and is not on the map of 1893. So BD stays at about 1891 and BG at about 1892. Neither year is certain.

## What was measured

Heights are in metres in the frame of the scene. The outlines come from the map of 1893, moved where the pictures ask for it.

| Building | Eave | Ridge | What the pictures show |
|---|---|---|---|
| 1935 Fifth | -2.9 | -0.4 | two hipped blocks, low light cresting on each ridge, brackets, tall windows, a hipped kitchen |
| 1933 Fifth | -4.6 | -1.7 | a steep white gable, a chimney with a white cap, a lower hipped kitchen with a stove pipe |
| 1923 Fifth | -3.1 | -1.3 at the platform | a long hipped house, a railed platform on the ridge, a ladder, a white chimney with a dark cap |
| Shed on the alley | -1.7 | 0.0 | upright boards, 10 m long |
| Lean shed beside it | -1.2 | -0.3 | a roof to one side |
| Fifth and Virginia, the south-west corner | -7.3 | -3.9 | a white gable, two dark windows, a porch under a vine |
| 514, 518 and 522 Virginia | -8.7, -10.7, -13.0 | -5.7, -7.7, -10.0 | three narrow gables that step down the hill |
| Norwegian and Danish Baptist Church | -17 | -11.2, tip of the spire -0.4 | a lattice of timber in the gable, a great pointed window, a tower with a round face, louvres, four gables and a spire |
| Fence on Fourth | | | two boards with signs. Read: RAYMONDS, SHOE IS THE BOSS, HAVEN, NEED MONEY. The price before SHOE looks like $3 |

These, and the pole on Fourth, have models of their own in `src/later/landmarks/denny-east-1892.js`. Some 45 more houses, from Fifth to Ninth between Stewart and Virginia, have the eaves, ridges, floors, kinds of roof and tones that BG or BD gives. The `why` of each record has its heights.

Three buildings of the pictures are not on the map of 1893, beside the house at Fifth and Virginia: a box of a house at Stewart and Ninth, a light block near Eighth and Stewart, and a long shed on Seventh.

The streets have the grades that the map prints, with the pictures between them. In the yards beside them the first spots of each record were read, and the rest lie on the surface between those. Ninth crosses the swale on a trestle. Virginia between Eighth and Ninth is still a bare hillside in BG and is laid out later. The electric line to Lake Union had been drawn on a trestle up to 7 m high across this ground. BG looks over the place and shows none, so the line lies on the ground.

The foot of Denny Hill was cut back at Sixth. The sheet of 1888 prints 110 feet at Stewart, that of 1893 prints 93, and 84 at Olive. The old ground keeps the 110 feet, and one yard, `Y-denny-sixth`, brings the later ground. It rises a little at the small gabled house at Seventh and Virginia, whose foot the pictures show to about 1 m. The railway of 1872 to Lake Union climbs out of the swale here. Between Olive and Virginia its slope is a guess: the 110 feet run down along the line no more steeply than a train can climb. The year of the cut is a guess too. The yard starts in 1881, before the houses that stand on it, though the sheet of 1888 still has the older number.

## What is guessed

- Colours, beyond light and dark.
- The walls that face north and east, away from both cameras.
- How far off the brush and the young trees at the lower edge of BG stand, and the place of each tree in the orchard.
- Whether the round face on the tower of the church is a clock or a window.
- The width of Fourth, 14.3 m from walk to walk, taken from the place of the cameras and the walk in BD.

## What stays open

- 1908 Eighth is on the map of 1893, but BG shows its lot bare.
- The open dark frame north-east of Ninth and Stewart (DE0864) was not measured, and the model there does not look like it.
- The heights read for four other records (DE0144, DE0147, DE0148 and DE0379) and for DE0435 do not fit or could not be read. They are as they were.
- Neither BG nor BD gives the height of the planing mill at Fifth and Olive (DE0522). Photograph CT sets a limit to it, see [the hollow below the Denny Hotel](denny-swale-1892.md).
- The planks that lean on the shed behind the fence, and a wood pile beside it, are not built.
- Many small houses beyond Seventh have the right place and height, but porches and wings that come from the map and not from the picture.
- East of x = 520 and south of y = 520 other photographs lead. Nothing was changed there.

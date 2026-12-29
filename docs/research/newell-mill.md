# Newell's mill in South Seattle, about 1902

Notes on photograph EK, "Newell's mill · sashes, doors and mouldings".
[UW curtis/1487](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1487), 768 x 512 pixels,
by Asahel Curtis. It looks north-west over the lumber yard at the mill on Seventh and Bradford. A pixel is about 9 cm at the gable.

`seattle/fits/fit_newell.py` solves the camera and the heights. `src/later/landmarks/newell-mill.js` draws the mill,
the sheds round it and the planing mill. `seattle/fits/fit_south_seattle_mill.py` reads the lumber and writes
`data/south-seattle-mill.json`, and `src/later/landmarks/south-seattle-mill.js` lays it. The records are `TF0691`, `TF0692`,
`SS0001` to `SS0005` and `XB0101` to `XB0104`.

## The date

The library has "circa 1907". The plate has the number 2788. Of the same photographer 1771 is of the end of 1901 or of 1902, 3042 and 3045 are of
about 1902 and 4252 is of about 1904. The planing mill in the picture is about 24 m long and its north end is free. On sheet
83 of the [Sanborn map of 1904](https://www.loc.gov/item/sanborn09315_005/) it is 37 m long, and a dry kiln leans on the new part. So 1902 is
the best guess, and the scene opens the picture in the late spring of that year.

## The plan

Sheet 83 gives the plan, read at 13.9 pixels to the metre. The corners of the blocks at Seventh and Bradford tie it to the
map of 1893, on which the scene is built. The saw mill has the same length on both maps. The sheet says shafting and
planers on the ground, circular saws on the second floor, storage on the third, and a lath and shingle mill at the west end.

## The camera

| | |
|---|---|
| place | x -1681.0, y -4111.8, 7.2 m above Seventh Avenue |
| lens | 48.8 degrees across |
| marks | 46, the middle one 0.4 px off, the worst 3.5 px |

The camera stood level with its lens lowered. It comes out above the lumber shed that the map of 1904 has at the south-east
corner, so the picture was probably taken from that roof.

## What the picture gives

Heights are in metres above Seventh Avenue, good to about 0.2 m among each other and 0.7 m together.

| | |
|---|---|
| eaves and ridge of the saw mill | 8.2 and 11.5 |
| upper windows on the south side | ten, 3.85 m apart, the fourth from the east a door for boards |
| flagpole on the east gable | 16.7 |
| barrels of water on the ridge | five |
| iron stacks | 19.4 and 22.9 |
| planing mill, eaves and ridge | 3.3 and 8.3 |

The sign on the gable says "Sash, Doors & Mouldings" in three lines, and below it "Newell's … Mill". The middle of the last
line is behind the roof of the platform and is left out in the model.

## What changed in the model

The mill was a low building with a cross gable and an invented sign, "Newell Mill & Mfg Co.". It now has the height, the
windows and the sign of EK. EK has open ground where the map
of 1904 has the office and where the map of 1893 has a small shed, so the office comes in 1903 and the shed goes before the picture. South of the mill stand a room on posts, an open gable, the cabin of the cut-off saw and a long lean-to.

## The lumber and the yard

The fit has the corners of each pile as pixels and casts them on the yard, 0.64 m below the street. A man on the ground
between the piles comes out 1.69 m tall, which bears out the scale. About 4,200 boards are laid one by one.

| | What is measured | |
|---|---|---|
| `XB0101` | piles before the lean-to and in the middle of the yard | place, length, height, how they lean |
| `XB0102` | the heap of slabs and the new boards that slide off the platform | place, outline, height |
| `XB0103` | long timbers across skids before the camera, planks on a hand truck | both ends of each timber, the near wheel |
| `XB0104` | the rack at the right, with timbers on it, and the ruts of the road | posts, braces, boards behind |

A pile is good to some 0.3 m near the camera and 1 m by the mill. The office of the map of 1904 stands on part of this ground,
so the timbers go when it comes, in 1903.

EK also corrected the sheds. What was an open gable south of the mill is a low roof on posts with its top cut off. The
shed `SS0005` is lower, since its roof does not show behind the lumber. The walls are dark with white
trim, and the ground is dark. The planing mill is white.

## What is guessed

- the red of the walls. Koch draws the mill red and EK only says that it was dark
- how the boards lie inside a pile, every slab and chip, and the grain and shade of each board
- the far wheel and the frame of the hand truck
- the years of the lumber, 1901.9 until the office comes or, for the rest, no end

- the north side and the west end over the water, which the picture does not show, and the log way
- the years of the sheds, taken as 1898, and of the planing mill, taken as 1899
- the year of the sign. It is of the time of EK and stands in the model from the start
- the kiln and the shingle mill, which have their plan from the map of 1904 and nothing else
- how the lumber lay before 1901.9

## Left out

- the two men in the yard, one at the left edge and one by the timbers
- the white building and the timbers beyond the mill at the far left, of which too little shows

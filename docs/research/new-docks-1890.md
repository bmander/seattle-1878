# The new docks and the rebuilt town, 1890 · CW

[Compare the photograph](http://127.0.0.1:3000/?photo=CW). It was taken over the water, from the outer end of the coal wharves at the foot of King Street, looking north-east. [Paul Dorpat shows a print](https://pauldorpat.com/2016/09/17/seattle-now-then-yeslers-wharf-1891/) and dates it to 1890 or 1891.

## The camera

The camera had been fitted to twelve marks, all on the hill. It stood 18 m too near the docks and 0.9 m too high, and the docks came out about 100 pixels off. `python3 -m seattle.fits.fit_new_docks_1890` now fits it to 36 points: corners of the brick blocks and the wharf sheds on the Sanborn map of 1893, and the marks on the hill. Twelve more points are held back and only tested.

| | Points | Middle error | Root mean square | Worst |
|---|---|---|---|---|
| Hill, fitted | 9 | 1.5 px | 2.2 | 4.3 |
| Blocks, fitted | 20 | 1.4 px | 1.9 | 3.8 |
| Wharves, fitted | 7 | 1.3 px | 3.7 | 9.0 |
| All fitted | 36 | 1.4 px | 2.4 | 9.0 |
| Held back | 12 | 2.6 px | 2.9 | 5.1 |

Pixels are those of the scan, 1400 wide. The camera stands at −822.9 east, −631.4 north and −39.8 up, give or take 3.4, 1.2 and 0.35 m. The lens takes in 40.5°, give or take 0.2°. One point is more than 6 pixels off, the south-east corner of the lower shed. Both sheds end about 3 m short of their outline on the map.

Three things that the fit does not use agree with it:

* The corners of the Harrington & Smith building come out within a pixel.
* The corner of the deck comes out within a metre.
* The deck comes out at the height that the scene had already.

The wharf sheet of the map joins the town at a slant. The docks lie where the photograph has them when the sheet is turned by 1.7° about its seam and brought in by up to 8 m. The docks from Yesler's Wharf to the Ocean Dock, their sheds and the vessels moved with it. The City Dock and the King Street wharves are outside the picture and were left.

The water stands 2.5 m below that of the scene, so the piles show to a greater depth.

## The date

After the spring and before December 1890. The month is a guess.

* The Burke Building and the Bailey Block are not there. The hill shows over their ground. The Burke Building had been dated too early.
* The Douthitt Building has only its lower floors, beside the finished Epler Block.
* The depot of the Puget Sound and Alaska Steamship Company on Yesler's Wharf is not there yet.
* Koch draws the three blocks in December 1890.

## What was measured

| What | From the photograph |
|---|---|
| Warehouse A | An arch 28.9 m wide and 10.7 m high, eaves at 4.7 m, 43.6 m deep. A low flat part lies north of it. OREGON IMPROVEMENT CO. follows the arch over a tall A. |
| Shed beside it | 9.5 m wide, eaves at 3.9 m, ridge at 6.2 m. The windows, the doors and the ventilator are placed one by one. |
| Deck of warehouse A | Thirty piles along the south side with a gap for a slip, and a cluster at the corner. |
| Yesler's warehouse | Eaves at 3.7 m, ridge at 8.9 m, YESLER WHARF over the doors, two broad white doors to the south, a dark hatch on the ridge. |
| Hatfield's shed | Eaves at 3.9 m, ridge at 7.5 m. The first bay is an open frame, and it ends 4.5 m short of the map. |
| Colman Dock | The hay shed with its low shed to the south. |
| Harrington & Smith | Two floors, 10.1 m, a black band with three rows of letters, windows 3.75 m apart, white posts with arms over a drive. |
| Storehouse on Yesler's Wharf | A wall of 13 m to the south, eight windows with white frames, two shutters. The store of C. L. Hibbard stands before it. |
| Commission houses on Western Avenue | Rows of round-headed windows 1.7 m apart, on four houses. |
| Noyes, Knipe and Campbell blocks | The backs: broad lights between piers, three rows seen. |
| Seven blocks from Columbia Street to Yesler Avenue, and the Epler Block | The backs: the place, width and number of the windows, and the top. CITY OF PARIS stands on the Union Block. |

Heights of the cornices over the street of the scene, each within a metre:

| Block | Photograph | Map of 1893 | Model before |
|---|---|---|---|
| Toklas, Singerman | 22.6 m | 19.5 m | 19.0 m |
| Union | 19.4 | 18.3 | 18.4 |
| Washington | 28.0 | 25.0 | 24.4 |
| Safe Deposit | 32.0 | 28.0 | 29.4 |
| Gordon Hardware | 23.8 | 21.9 | 21.8 |
| Kline & Rosenberg | 20.4 | 18.9 | 14.4 |
| Starr-Boyd | 20.6 | 19.5 | 19.3 |
| Colman | 12.1 | 9.8 | 9.9 |
| Frye | 24.9 | 19.8 | 20.2 |
| Holyoke | 24.6 | 21.9 | 21.9 |
| Haller | 26.5 | 19.8 | 21.2 |
| Epler | 17.7 | 16.5 | 18.5 |

The records carry the difference as `tall`, a factor on the heights of the model. Eight blocks that went up before the new street was laid also carry its level as `floor`. Without it the scene set some of them on the ground of 1878, up to 4 m too low.

## The vessels

No name can be read on any of them, and no source names them, so they have none.

* A side-wheeler of about 47 m along the outer end of the Ocean Dock, with a black funnel and no walking beam. It was drawn as the North Pacific by guess before. She carried a walking beam.
* A steam launch of about 15 m and a white scow with a boom in front of her.
* A small steam schooner with a dark hull off Yesler's Wharf.
* A passenger steamer between Colman Dock and Yesler's Wharf, partly behind piles.
* The stern of a large steamer with two white decks at the right edge. The T. J. Potter was already drawn there from another photograph. Whether it is she cannot be read.

The Fleetwood lay by guess in a slip that is empty here. She now comes there later in the year.

## What is guessed

The colours, the sides that face away from the bay, the front of the unfinished Douthitt Building, the far side of every vessel, and the days on which they lay there.

## What is open

* **The height of First Avenue.** Nearly every block from Yesler to Marion stands higher over the street of the scene than the map says, by about 2 m in the middle. Part of it can be parapets. The spacing of the floors on the backs would also suit a street 1 to 2 m higher than the scene has it. The blocks do not agree well enough to move a street that other photographs share.
* **The Haller Building** comes out 6.7 m higher than on the map, more than any other block.
* A white board on a grey wall beside Hatfield's shed, a board with letters on the roof of the storehouse, and a sign that begins with RISDON behind Hibbard's store are not modelled. The row under the windows of the storehouse begins with FISCHER, the rest is hidden.
* The first lines of the sign of Harrington & Smith, left of the name, and the second row on the machinery store are only partly legible and are left out. The upper row of that store runs 5 m past the end that the map gives it.
* The painted sign on the south wall of the Holyoke Block has a line above PACIFIC CARPET CO. that cannot be read.
* The lumber, the barrels and the people on the decks are only hinted at.

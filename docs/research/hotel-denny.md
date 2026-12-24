# Inside the Hotel Denny

Five photographs show the inside of the hotel, four of the lobby and one of the dining hall. They are fitted here to each other and compared with the insurance map of 1893. The empty lobby and its stairs are built in the walk. The dining hall is not. The outside is in `src/later/landmarks/hotel-denny.js`.

## The photographs

| Scan | Looks | Source |
|---|---|---|
| [lobby-west](../../public/research/hotel-denny/lobby-west.jpg) | west along the lobby, empty | Anders Wilse 998, about 1898, [UW Libraries](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/2684), PH Coll 285.70 |
| [lobby-stairs](../../public/research/hotel-denny/lobby-stairs.jpg) | north at the stairs, empty | Wilse 999, about 1898, [UW Libraries](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/2685), PH Coll 285.71 |
| [dining-hall](../../public/research/hotel-denny/dining-hall.jpg) | south, empty | Wilse 997, about 1898, [UW Libraries](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/2689), PH Coll 285.69 |
| [lobby-northwest](../../public/research/hotel-denny/lobby-northwest.jpg) | northwest, furnished | Asahel Curtis 2479, about 1903, scan in [Paul Dorpat's article](https://pauldorpat.com/2017/09/30/seattle-now-then-the-denny-hotel/). MOHAI has [a lantern slide of it](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/1871), 2002.3.1620 |
| [lobby-northeast](../../public/research/hotel-denny/lobby-northeast.jpg) | northeast, furnished | Photographer not named, [MOHAI](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/3085). The museum says about 1895, but the furniture is that of the opening in 1903 |

The strips of text that the libraries add below the pictures are cut off. Nothing else is changed.

**Rights.** We read all five as in the public domain in the United States. Wilse died in 1949 and Curtis in 1941, so even an unpublished picture of theirs is free 70 years later. An unpublished picture by an unknown hand is free 120 years after it was made, here in about 2023. What was published before 1931 is free too. MOHAI marks its scans “All Rights Reserved”, but a faithful copy of a flat picture gets no copyright of its own (*Bridgeman v. Corel*, 1999, a district court that others have followed). One case would be different: a picture first published between 1978 and 2002 with leave of the heirs stays protected to the end of 2047. We know of no such publication. This is our reading and not legal advice. Credit the libraries all the same.

## What fits

`python3 -m seattle.fits.fit_denny_interior` solves the four lobby cameras together with the columns, the desk and the newel of the stairs. The hall hangs on the lobby by one thing: the arch over its mantel is the arch behind the landing of the lobby stairs.

| Photograph | Error, px at 900 wide | Left out of the fit, px |
|---|---|---|
| [lobby-west](../../public/research/hotel-denny/fit-lobby-west.jpg) | 0.9 | 1.5 |
| [lobby-stairs](../../public/research/hotel-denny/fit-lobby-stairs.jpg) | 0.6 | 2.5 |
| [lobby-northwest](../../public/research/hotel-denny/fit-lobby-northwest.jpg) | 0.7 | 0.9 |
| [lobby-northeast](../../public/research/hotel-denny/fit-lobby-northeast.jpg) | 1.1 | 1.5 |
| [dining-hall](../../public/research/hotel-denny/fit-dining-hall.jpg) | 0.6 | no second view |

In the last column the sizes come from the other photographs and only the camera is solved.

- **The lobby.** Four columns stand in a row before the stairs, with a wide bay of 5.0 m in the middle and 3.8 and 3.9 m beside it. Two more stand 3.6 m nearer the front, on either side of the entrance. A third there would be in the open floor of the furnished views. The front of the desk and the first step are in one line 3.6 m behind the row. The desk has two equal arches of 2.0 m.
- **Heights.** The panelled foot of a column is 1.8 m high and the top of its capital 3.6 m. The stairs have risers of 176 mm and treads of 275 mm.
- **One arch, two rooms.** It is taken to be the same opening because both sides show a round arch with a bar at its spring. The double door beside the fireplace tests this, since the fit does not use its sides. Seen from the hall it runs from 4.5 to 6.5 m, seen from the lobby from 4.7 to 6.4 m. So the two fireplaces stand back to back, and the landing looks into the dining hall.
- **The hall looks south.** The outside of its north end has tall round-headed windows and no doors, as [a view from Third and Lenora](https://pauldorpat.com/2017/09/30/seattle-now-then-the-denny-hotel/) shows. The opening on the right leads to the low annex on the west.

**Scale.** The fit alone gives no scale. The wide bay is set to 5 m and compared with things of known size.

| | In the fit, m | Usual, m |
|---|---|---|
| Two risers and a tread | 0.63 | 0.61–0.64 |
| Library table | 0.72 | 0.74–0.78 |
| Leather armchair | 1.04 | 0.95–1.05 |
| Shoulder of the elk | 1.52 | 1.4–1.6 |
| Seat of a wooden chair | 0.48 | 0.44–0.47 |

That speaks for true metres within about 5 %.

## Against the map of 1893

[The fit on the map](../../public/research/hotel-denny/fit-plan.jpg). Only the middle of the stairs and the wall between lobby and hall are laid on it. Red is ours, blue are the cameras.

| | Photographs, m | Map, m | Difference |
|---|---|---|---|
| West splay of the front pavilion | −3.1 | −3.1 | −0.1 |
| Front of the pavilion, inside | −7.3 | −8.0 | +0.8 |
| Wide bay before the stairs, two columns | 0.0 and 5.0 | 0.4 and 5.5 | −0.4 |
| Front of the desk | 3.6 | 4.6 | −1.0 |
| Wall west of the stairs | −2.5 | −3.6 | +1.0 |
| East wall of the dining hall | 10.2 ± 0.4 | 11.0 | −0.8 |
| West wall of the dining hall | −6.2 ± 0.6 | −4.6 | −1.5 |
| South end of the opening to the annex | 18.0 ± 1.8 | 16.9 | +1.2 |

The map can be trusted for the outer walls and for which room lies where. Its inner lines are up to about a metre and a half off.

- The wide bay stands under the tower, between the two partitions that the map draws beside it.
- The map has a wall along the lobby where the photographs have open floor between two rows of columns. It is probably the wall of the bedroom floors above.
- The map cuts the southwest corner of the dining hall. In the photograph the slanting wall is in the southeast. We follow the photograph.
- The printed scale bar is about 5 % too long against the 66 feet of the streets on the same sheet. The streets are used.

## In the walk

From the middle of 1890 on the slider one can go up the porch, through the open front door and round the lobby, and climb the stairs to the balcony and the landing above it. Links lead [into the lobby](http://127.0.0.1:3000/?station=lobby) and [onto the balcony](http://127.0.0.1:3000/?station=balcony). The rooms are empty, as Wilse saw them, without the chandeliers, carpets and furniture of 1903.

| | |
| --- | --- |
| Measured in the photographs | The six columns, the desk with its arches, the first three flights with their posts, the balcony, the arch over it, the well in the ceiling, the beams, the front door, the windows of the west half and the west fireplace |
| Seen, not measured | The carving of the capitals and of the balcony, the panelling, the cornices, the pattern of the floor boards |
| By symmetry | The east half of the front, with its windows and its fireplace |
| Guessed | The ends of the corridors at 17.5 m to either side, the office behind the desk, the hall upstairs, all colours, the lanterns, the fire, and the chair, trestles and boards that stand about. A watchman lived in the empty hotel, but no source shows a fire in the lobby. Boards close the last flight, because nothing is known of the floor above |

**The porch** follows the architect's drawing and an advertisement of 1903: brick posts under a flat beam, and a broad stair between low walls. How many steps it had is a guess.

**The ground.** The hill was cut down for the hotel. We set the terrace at 17.0 m, the height at which the crown carries the house without high banks. The photographs CT and DA allow about 3 m more or less. Before, the walk had it on the uncut hill of 1878, which rises to 25 m there. The record is `Y-hotel-denny` in `data/later/ground/yards.json`.

`src/hotel/hotelPlan.js` holds all measures. `hotelRooms.js`, `hotelStairs.js` and `hotelThings.js` draw it, `hotelPaint.js` has the light, `hotelFloors.js` the walking, and `visiting.js` builds it when somebody comes near. `node test/check-hotel.mjs` walks from the street to the second landing and builds the model.

## What stays open

- The dining hall rests on one photograph. Its walls are good to about half a metre and its length is not measured. Its camera comes out about a metre beyond the north wall of the map, which is inside its error.
- Not measured yet: the last flight and the landing upstairs, the roof trusses, and the dormers of the hall. The dormers are missing on our outside too.
- The front door and the ends of the lobby are seen only at an angle.
- No photograph shows the bedroom floors, the kitchen or the laundry.
- How finished the rooms were in 1893 is not known. The map calls the hotel “left unfinished”. Wilse's empty rooms are five years later.

The sizes are in `data/interiors/hotel-denny.json`.

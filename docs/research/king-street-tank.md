# The water tower at King Street, 1880 to 1889 · AC, AL, AS, AT and BW

[Compare the photograph](http://127.0.0.1:3000/?photo=AQ). A tank on four tall legs stood beside the sash and door works of Stetson and Post, at the foot of King Street. It held water against fire. Photographers climbed to its gallery, and five of the photographs in the scene were taken there. It is now measured in three pictures of itself.

## The sources

| | From | What it shows | Year |
|---|---|---|---|
| AQ | the coal wharf | the whole tower, 235 m away | September 1882 |
| BS | the same place, the plate beside it | the tank over the roofs | September 1882 |
| CO | Denny Hill | the tank from the north | 1884 |
| Sanborn 1884 | | a circle, and "ELE TANK FOR FIRE USE". The fire pump of the works fills it from the bay | 1884 |
| Sanborn 1888 | | a circle in a square, "W. TANK. CAP. 8000 GALLS. ELEV. 45'" and "OFF. UNDER TANK FRAME" | April 1888 |

The map of 1893 has no tower. The works burned on 6 June 1889, and the tower goes with it in the scene.

AS and AT are of the summer of 1880, so it stood by then. The print of 1878 has a long shed on this ground.

## What was measured

`python3 -m seattle.fits.fit_king_street_tank` finds the place, the turn and the sizes together. The cameras keep their poses, but each picture may slide by a few pixels as a whole. The median error at 900 pixels wide is 0.1 in AQ, 0.5 in BS and 0.2 in CO.

* **The place.** The middle comes out 0.07 m from that of the circle on the map of 1888. This says little by itself, since the fit starts there and is held to it loosely, to 1 m. The circle of 1884 is 1.2 m away.
* **The frame.** It is 5.8 m square at the lowest girt and 3.0 m under the cap, 12 m higher. Two more girts divide it, and each panel has crossed braces.
* **The gallery.** It is 4.7 m square, with a rail 0.84 m high. Its floor is 12.6 m above the lowest girt and 11.8 m above the later deck.
* **The tank.** It is 3.6 m wide at the foot, 3.3 m at the lip and 3.65 m high, with seven hoops. That is about 7,900 gallons. The first figure on the map is hard to read, and this settles it as 8,000.
* **The height.** The foot of the tank is 41 feet over the lowest girt and its lip 53 feet. The map gives 45 feet and does not say from where to where.

The standard errors are 0.6 m east and 0.8 m north for the place, about 0.05 m for the widths and 0.13 m for the heights.

## The cameras

These poses were solved before from points across the town. The fit did not use them.

| | East of the middle, m | North, m | Eye over the gallery floor, m |
|---|---|---|---|
| AC | 0.7 | -7.9 | 2.5 |
| AL | -2.1 | -4.8 | 2.2 |
| AS | -13.9 | 6.6 | 2.0 |
| AT | -1.6 | -1.8 | 2.0 |
| BW | -1.9 | -0.6 | 1.7 |

All five eyes are at the height of a person or a tripod on the gallery. AT and BW stand on it or just beside it. AC and AL are a few metres off. AS is 15 m off, and is given to the tower because it is of the same day as AT and at the same height.

The cameras were left where they are, because much of the town is measured with them. Holding AL to the gallery raises the error of its marks from 3.8 to 8 pixels and more, and AS and AT get far worse. AC and BW could nearly stand there. So in the scene the tower would block its own photographs. AC, AL, AT and BW leave out what is nearest to the lens.

## The ground beside it in 1882

AQ and BS show open mud and loose piles south and west of the tower, and low old sheds where the lumber shed of the works is on the map of 1884. The deck and that shed now come between 1882 and 1884.

## What is guessed

* The first year, between 1878 and the summer of 1880.
* The ladder from the ground to the gallery. The one from the gallery to the lip is in AQ.
* The pipe, which is faint in AQ.
* The braces below the deck on the east and south sides.
* The office under the frame. Only the map of 1888 has it, and that of 1884 does not. It comes in the middle of 1886 in the scene. Its doors, windows and colours are guesses.
* The colour of the wood and of the hoops.

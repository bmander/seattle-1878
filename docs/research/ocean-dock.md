# The Ocean Dock, the City Dock and the wharves of 1882 and 1888 · BW, CQ and CA

Compare [BW](http://127.0.0.1:3000/?photo=BW), [CQ](http://127.0.0.1:3000/?photo=CQ) and [CA](http://127.0.0.1:3000/?photo=CA). CQ, of 1887, and BW, of the spring of 1888, show the docks of the Columbia & Puget Sound railroad before they burned in June 1889. CA shows the same water in the late summer of 1882, with the City Dock being built in front and the old wharves with their sheds behind. CW, of 1890, has a page of its own, `new-docks-1890.md`.

## The cameras

**BW.** The camera had been fitted to points on the hill and to the ridges of the docks as they stood in the model. Its lens was too narrow, 40.3° for 45.6°, and the docks came out about 100 pixels off. `python3 -m seattle.fits.fit_ocean_dock` solves the camera together with the bodies of the two docks, which it moves, turns and sizes. The photographer stood on the gallery of [the water tower](king-street-tank.md).

| BW, pixels at 900 wide | Points | Middle | Root mean square | Worst |
|---|---|---|---|---|
| Docks, fitted | 22 | 0.4 | 0.8 | 3.0 |
| Docks, held back | 3 | | 1.4 | 1.9 |
| Bluff at Magnolia | 1 | | 2.1 | |

The camera stands at −614.1 east, −882.4 north and −38.8 up, give or take 1.5, 1.6 and 0.2 m.

**CQ** keeps the camera that it had. The same solve moves it by less than its own error.

**CA** has a new camera, 14 m from the old one. Viewfinder had 33 points, the nearest of them 400 m away. [The page on King Street](king-street-1888.md) found that the Marshall Block then misses by 23 to 29 pixels of 1300, and asked for another building near the water. Three sheds of the map of 1884 now answer: S1533, S1554 and S1549. They missed by up to 27 pixels, to the same side as the block. `python3 -m seattle.fits.fit_ocean_dock_1882` takes all four in.

| CA, pixels at 1300 wide | Far points, root mean square | Three sheds, worst | Marshall Block, worst |
|---|---|---|---|
| All fitted | 2.0 | 5.3 | 6.1 |
| Sheds held back | 2.0 | 4.6 | 6.2 |
| Marshall Block held back | 2.0 | 4.8 | 6.7 |

The camera stands at −749.8 east, −694.5 north and −38.9 up, give or take 1.7, 0.5 and 0.5 m. Three things that the solve does not use agree with it. The outer edge of the old south wharf, drawn from the map and from T and AC, falls on that of the picture to about 4 m. The long shed S1546 falls on its roof. And the unfinished dock comes out straight, square to the wharves, over 55 m. Two of the old points are left out. They are the nearest ones and come out 11 and 8 pixels off.

BS, by the same photographer from the same wharf, was solved from other points and stands 6 m away.

## What was measured in BW and CQ

| What | Size |
|---|---|
| Ocean Dock | 54.5 by 29.7 m, give or take 0.9 and 0.5. Eaves 4.7 m over the planks, ridge 12.2 m. |
| City Dock | 60.1 by 18.4 m, eaves 3.8 m, ridge 7.9 m, with two low wings to the town. |
| Freight houses on Yesler's Wharf, LW0014 | Eaves 3.4 m, ridge 6.9 m. Both pictures agree to half a metre. Gables, where the map draws hips. |
| Hay warehouse, LW0019, and receiving house, VR0003 | Eaves 2.6 m on both. The receiving house stands 14 m east of the place on the map. |

The names on the roofs, the doors to the west, the outer piles one by one, the freight cars, the rails, the fences round the pool in the yard and the vessels are read in the two pictures. The ship in the slip is 70 m long.

BW also looks into the pool between the City Dock and the wharf at King Street. The logs, the bents without planks, the heaps of gravel and the braced trestle of that wharf are VR0015. Each is placed by its foot on the water, so 30 cm of tide would move the far ones by some metres.

## Behind the docks in CQ

| What | Size |
|---|---|
| Mechanics Mill, LW0060 | ridge 13 m over the deck, and a gable 14 m wide over the head of the incline |
| Commercial Mill No. 2, CO0214 | ridge 10 m |
| Commercial Mills, CO0203 | ridge no higher than 10 m. Steam hides its middle. |
| Baxter's hay warehouse, CO0805, and the one beside it, CO0804 | eaves 5.9 m and ridge 11 m; ridge 8.5 m |
| Seattle Feed Mills, CO0007 | eaves 4 m, ridge 6.3 m, with the gable to the west |
| Young Men's Christian Association, CO0019 | white, cornice at −32.8, five windows over three to the south, two verandahs under two gables at the back |

A pixel of CQ is 23 to 48 cm at these distances.

North of University Street a pixel is 60 cm or more. The bluff there has brush, a clump of dark trees and a few small roofs, and a long trestle follows the shore. The large works that the map of April 1888 has at its foot, PK0665, PK0666 and PK0668, and the house PK0898 on the bluff, cannot be found. The scene has them from the end of 1887.

## What was measured in CA

| What | Size |
|---|---|
| Hipped shed, VR0008 | 11.7 by 17.6 m, eaves 4.8 m |
| Shed at the edge, VR0009 | 11.4 by 8.1 m, eaves 3.1 m, ridge 5.8 m. AC of about 1881 has it on the same place to a metre |
| Shed beside it, VR0010 | 14.4 m long, eaves 4.2 m, ridge 6 m |
| Shed behind them, VR0011 | its west side only |
| City Dock being built, VR0013 | planks 18 m wide and 66 m long, open joists for 4 m along the west side, beams on piles to the east, pile drivers 11 to 15 m high |
| Marshall Block, VR0014 | a whitewashed back with three arched windows over a balcony, a flue and a dark annex |
| Yesler & Co.'s mill, LW0059 | eaves 8.0 m, ridge 11.8 m, one slender stack before its south wall |
| Seattle Boiler Works, CO0602 | a square front of two floors, 6.0 m, beside a wall of boards 6.9 m high |
| Hide store, CO0606 | the same wall of boards goes on, with a white corner of 5.6 m |
| Machine shop, CO0610, and sash factory, CO0615 | 5.5 m with a level top; eaves 4.0 m and ridge 6.1 m |

The deck of the old wharves comes out at −52.8, and that of Yesler's wharf in BW and CQ about a metre below the −51.6 of the scene.

## Dates

- CQ is of 1887. The Clayton Block shows both its sides, where the store of Toklas and Singerman, with 1887 on its front, would hide it. The two iron warehouses at the foot of Columbia Street, CO0393 and CO0398, would hide the long shed at Marion Street, and it is in full view. The Excelsior Works, CO0065, and the house at 1109 Front, PK0878, would stand before the Y.M.C.A. and the cracker factory. All five are on the map of April 1888. The scene has them from the end of 1887, which is a guess within these bounds.
- The Clayton Block, CO0478, and the art store, CO0306, are not yet in CA. The map of 1884 has both. They start in 1883 by guess.
- No steamer lies at the City Dock, at the end of Yesler's wharf or before the bunkers in CA. The Queen of the Pacific, the Zephyr and the Willamette had these berths by guess, and now take them after that summer.
- The old wharf south of Yesler's still stood in the late summer of 1882, with other sheds than in 1880. The scene keeps it to the spring of 1883. That month is a guess.
- The warehouse of 1878, S1545, is gone in CA. The one that the map of 1884 has at its place is a new record, VR0012.
- The shed at the foot of Main Street, S1557, is gone in CA.
- The west edge of the City Dock lies 6 to 8 m further in than on the map of 1884. It was widened after the picture.

## Guessed

- The sides that no picture shows: the backs of the sheds of 1882, the north sides of the docks and of the receiving house.
- The two far pile drivers are drawn on the pattern of the near one.
- The goods in the freight cars, and what the white box in the yard was for.

## Open

- **The height of the wharves.** Yesler's and Harrington's decks look 0.8 to 1.5 m lower than the scene has them, in BW, CQ and CA. On Harrington's wharf, where the scene has −52.55, the feet of the four old sheds put the deck at −52.8 in CA. The south edge in AC, of about 1881, gives −52.95, give or take 0.35. So that deck is right to a few tenths. Yesler's wharf stands at −51.6 in the scene, and BW and CQ have it about a metre lower. No older picture has a corner of it to check. The decks carry many buildings and are left.
- **Three stores on Front Street** south of Columbia, CO0502, CO0510 and CO0517, may be the white, grey and white backs in CA. Their tops lie on the horizon of the camera, so the picture does not tell how far off they are, and they are left.
- **A wall with two rows of letters** at the right edge of BW, behind the receiving house, cannot be read or matched with a building.
- **Tracks and slips in the yard of the City Dock** lie 5 to 13 m off the map of 1888 in BW. The cars and rails follow the picture, the decks the map.
- **The dock's own ridge points** of Viewfinder were taken in seven other pictures. BW no longer uses them, and the others do.

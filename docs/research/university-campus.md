# The university campus, 1895 to 1903

[Denny Hall from the east, LE](http://127.0.0.1:3000/?photo=LE) · [Its front, LF](http://127.0.0.1:3000/?photo=LF) · [From the north-east, LG](http://127.0.0.1:3000/?photo=LG) · [The back, LH](http://127.0.0.1:3000/?photo=LH) · [Clark Hall, LI](http://127.0.0.1:3000/?photo=LI) · [The gymnasium, LJ](http://127.0.0.1:3000/?photo=LJ)

The university moved from its hill down town to the forest between Lake Union and Lake Washington in September 1895. Denny Hall, then the Administration Building, was the first building there. An observatory and a pump house came in the same year, a gymnasium in 1896, two dormitories in 1899 and Science Hall in 1902. [The page on Brooklyn](brooklyn.md) has the town beside it.

## The photographs

The scans are those of the University of Washington Libraries.

| Picture | Date | What it gives |
|---|---|---|
| Sheets of the architect for Denny Hall, ac [1300](https://digitalcollections.lib.washington.edu/digital/collection/ac/id/1300), [1298](https://digitalcollections.lib.washington.edu/digital/collection/ac/id/1298), [1297](https://digitalcollections.lib.washington.edu/digital/collection/ac/id/1297) | 19 April 1894 | plan and elevations |
| Denny Hall, [seattle 4600](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/4600) LE and [4599](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/4599) LG | 11 June 1898 | the front and the east end as built |
| Denny Hall, [uwcampus 1438](https://digitalcollections.lib.washington.edu/digital/collection/uwcampus/id/1438), LF | 1895 | the front, with George Kinnear in a buggy |
| Denny Hall, [peiser 3](https://digitalcollections.lib.washington.edu/digital/collection/peiser/id/3), LH | 1 May 1901 | the back and the wing |
| Clark Hall, uwcampus [1492](https://digitalcollections.lib.washington.edu/digital/collection/uwcampus/id/1492) LI and [1453](https://digitalcollections.lib.washington.edu/digital/collection/uwcampus/id/1453) | about 1900, later | heights, windows, roofs |
| Lewis Hall, [curtis 1384](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1384) and [uwcampus 35818](https://digitalcollections.lib.washington.edu/digital/collection/uwcampus/id/35818) | about 1904, about 1900 | the same. The note to the second has the dates |
| The Observatory, uwcampus [35607](https://digitalcollections.lib.washington.edu/digital/collection/uwcampus/id/35607), [36968](https://digitalcollections.lib.washington.edu/digital/collection/uwcampus/id/36968), [1647](https://digitalcollections.lib.washington.edu/digital/collection/uwcampus/id/1647), [37340](https://digitalcollections.lib.washington.edu/digital/collection/uwcampus/id/37340) | the third 1896, the fourth before 1902 | the front, the south end, the back with the water tower |
| The gymnasium, uwcampus [1605](https://digitalcollections.lib.washington.edu/digital/collection/uwcampus/id/1605) LJ and [1619](https://digitalcollections.lib.washington.edu/digital/collection/uwcampus/id/1619) | about 1900, about 1896 | the west front and the south side |
| [The Assay Laboratory](https://digitalcollections.lib.washington.edu/digital/collection/uwcampus/id/1456) | about 1900 | its south side |
| Science Hall, uwcampus [37420](https://digitalcollections.lib.washington.edu/digital/collection/uwcampus/id/37420) and [1637](https://digitalcollections.lib.washington.edu/digital/collection/uwcampus/id/1637) | July 1902, later | the front and the round ends |
| [The field from the water tower](https://digitalcollections.lib.washington.edu/digital/collection/uwcampus/id/715), [the field from its edge](https://digitalcollections.lib.washington.edu/digital/collection/uwcampus/id/662) | about 1899, not dated | where the forest stood |
| [The pump house](https://digitalcollections.lib.washington.edu/digital/collection/uwcampus/id/1070) | between 1895 and 1901 | not used, see below |

## Denny Hall

`python3 -m seattle.fits.fit_denny_hall_uw` has the measurements. The model takes its lengths from the sheets of Charles W. Saunders and is corrected where the photographs show something else. One example is the wing, which has chimneys on a sheet and none in LH.

The building still stands. Its outline in OpenStreetMap gives the place, the direction and the scale, which is 98% of that on the sheet. The front is 53 m long between the low wings at its ends and 75 m over them, and turned 12° from the axis of the scene.

The four cameras miss their marks by 2.5 to 4.2 px at 900 px wide. They come out 0.5 to 2.6 m over the ground of the walk, where a camera on a stand should be.

DL looks from the belfry of this hall. The old place of its camera was 20 m wrong. [The page on Brooklyn](brooklyn.md#the-two-cameras) says what changed.

## The other buildings

`python3 -m seattle.fits.fit_campus_uw` has the measurements. The models are in `src/later/landmarks/uw-campus.js`, the records in `data/later/records/landmarks-university.json`.

| Record | Building | From the sources | Guessed |
|---|---|---|---|
| UW0001 | Denny Hall | nearly all | some sides of the wing, the colour of the roof |
| UW0002 | Observatory | the front, the south end, the tower | the scale and the two rooms behind |
| UW0003 | First water tower | how it looked | how far off it stood, its height, its years |
| UW0004 | Gymnasium and armory | the west front, the south side, the place to about 10 m | the paint, the other sides |
| UW0005 | Assay laboratory | the south side | which of three buildings of the atlas it is, the year |
| UW0006 | Lewis Hall | the plan, the front, one end | the back, the chimneys, the colour of the brick |
| UW0007 | Clark Hall | the same | the back, the chimney on the wing, the colour of the brick |
| UW0008 | Science Hall | the plan, the front | the heights, which were not solved with a camera, and the back |

- **The dormitories.** The library has a note that Clark Hall was a dormitory from 1896. Its note to a photograph of Lewis Hall says that the halls were built in 1899 and that the students had moved in by January 1900. The scene follows the second. In both, the camera from the plan of today misses the marks by less than 1 px, so the plan has not changed much.
- **The Observatory.** Its outline of today is about twice as long as the front in the photographs. With that length its door would be some 6 m high. [Baist's atlas of 1908](https://storage.googleapis.com/seatimemap/1908/19/84012/182995.png) has a square building with the round tower at its north-east corner, which agrees with the photographs. The model keeps the tower where it stands today and takes the rest from the photographs. The fit is a poor one, 5 px of 768.
- **The gymnasium.** The atlas gives it 65 by 39 m. The photograph gives 68 by 33 m, with a weak hold on the length of the atlas. A catalogue of 1896 is said to give 40 by 80 feet. With that size the people in the photograph would stand less than a metre tall, so it may be the floor for exercise alone.
- **The atlas.** The five buildings that still stand are 7 to 14 m off when the atlas is turned and scaled to fit them. The gymnasium and the assay laboratory are no better placed than that.

The field before the gymnasium was used for drill and for games, and was later called Denny Field. The clearing and the drives are in `data/later/ground/yards-university.json`. The drives are those of the atlas of 1908. LH, of 1 May 1901, still has a lawn where they run, so the scene has them from 1902 on, which is a guess.

- **Walks and paths.** LI shows two pale walks and a trodden path before Clark Hall, and LH a path at the end of the wing of Denny Hall. Their lines are read on the ground of the scene. That the walks are of planks is a guess.
- **Firs.** The feet of the seven firs on the lawn in LH are read in the picture. Of the firs behind the buildings in LE, LI and LJ only the direction and the top are. Their distance is a guess, and their height depends on it. `python3 -m seattle.fits.fit_campus_uw firs` places them.

## Left out and open

- The pump house of 1895, a low brick building with a tall stack on the shore of Lake Washington. The library says it stood where Montlake Boulevard is now. No source here gives the place along the shore.
- Two more wooden buildings beside the assay laboratory in the atlas, whose years are not known.
- The flagpole, the boardwalk and the goal posts of the field. The photographs show them and no camera is solved for them.
- The bushes and ferns before Denny Hall in LE, and the young firs beside it. The other trees at the edge of the clearing are those of the forest of the scene and not measured.
- The views from Denny Hall of about 1903, curtis [1558](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1558) and [1559](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1559), and the [field from the water tower](https://digitalcollections.lib.washington.edu/digital/collection/uwcampus/id/715). A camera for each would place the trees and the houses to the north.
- The ground. The gymnasium has a level yard whose height is a guess.

# Capitol Hill and the lake: Columbia School, Leschi and Madison Park

[JK, 1903](http://127.0.0.1:3000/?photo=JK) · [JL, about 1894](http://127.0.0.1:3000/?photo=JL) · [JM, about 1894](http://127.0.0.1:3000/?photo=JM) · [JO, about 1892](http://127.0.0.1:3000/?photo=JO) · [JP, about 1891](http://127.0.0.1:3000/?photo=JP)

East of Broadway the town of 1893 is known from the insurance map and from Koch's view, and hardly from photographs. Five pictures show buildings there plainly enough to measure. One is of a school on the hill. The others are of the two parks where the cable cars met Lake Washington.

## The photographs

| | Title there | Date | Shows |
|---|---|---|---|
| JK | [Columbia School](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/1828), Webster and Stevens | 1903 | the front and the east side |
| JL | [Boat houses at the end of the Yesler Avenue cable line](https://digitalcollections.lib.washington.edu/digital/collection/laroche/id/182) | 1893 to 1897 | the landing at Leschi, from the south |
| JM | [Leschi Park](https://digitalcollections.lib.washington.edu/digital/collection/boydBraas/id/44), Boyd and Braas | 1893 to 1897 | the same from higher up, with the park |
| JO | [Shore of Madison Park](https://digitalcollections.lib.washington.edu/digital/collection/laroche/id/13), La Roche | 1891 to 1893 | the Canoe Club, the bandstands, the boat house |
| JP | [Laurel Shade, Lake Washington](https://digitalcollections.lib.washington.edu/digital/collection/warner/id/14), Warner 515 | 1890 to 1892 | one bandstand from near |

A [view of the inclined tramway](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/1215) of about 1890 did not fit the map to better than 6 m. It helps only with dates. Other pictures of the ground are later than 1903 or show one house without a mark to place it.

## The fit

`python3 -m seattle.fits.fit_capitol_hill` solves the cameras, with the solver in `capitol_hill_solver.py`. Pictures of one place share their buildings and are solved together. The plans are those of the Sanborn map of 1893. Some marks were held back to test the result. Misses are in pixels of a picture 900 wide.

| | Marks fitted | Middle miss | Marks held back | Middle miss |
|---|---|---|---|---|
| JK | 15 | 1.9 | 5 | 1.7 |
| JL | 15 | 1.4 | 3 | 6.4 |
| JM | 13 | 2.4 | 3 | 3.4 |
| JO | 14 | 1.3 | 1 | 6.2 |
| JP | 14 | 2.2 | 3 | 16.7 |

JP is the weakest. Nearly all its marks are on one bandstand. The camera is held to the plank walk, whose edges give the height of the eye. The posts of the bandstand then come out as wide apart as on the map. One of the two stairs up the bank does not fit the map at all, by 131 pixels, and the eave on the right is 17 pixels off. JO has one test mark only.

## Columbia School

The model that was here before is rebuilt from JK. Measured are the belt between the floors, the eaves, the ridges, the bay with its two gables, the porch, and the windows of the south and east sides. The bay stands 4.5 m out. The other two sides are guesses, and so are all colours.

The picture gives heights only against each other. The floor lies at 57.5 m, near the ground of the scene. The street in the picture is cut two metres into the hill, and the lot is level. The scene has neither: it can only cut the ground within the old town. So the camera of JK stands a little under the ground here, and the view from it is blocked. The low shed with windows to the right of the school is not in the model, for its distance is not known.

## The landing at Leschi

Both pictures were taken from the casino on the slope. They show two sheds that the map does not have: an open boat house on posts and a shed with letters on its roof. The letters cannot be read. The pictures are later than the map, which was drawn in 1893. The shed of a barber on the map stood where they are.

| Elevation in the scene | |
|---|---|
| Wharf and plank walk | -47.5 m |
| Cornice of the saloon | -38.5 m |
| Ridge of the lettered shed | -41.2 m |
| Ridge of the boat house | -42.9 m |
| Top of the bandstand | -40.7 m |

The deck of the inclined tramway falls by 0.23 m for each metre. JL and JM agree on it to about half a metre. The walks and the pond are read from JM, where its rays meet the lawn. The bandstand has its height from JL and its look from a [photograph of April 1899](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/209).

## Madison Park

Three bandstands stand in the water along the plank walk. JP shows the middle one: a steep pyramid with a gable on each side, a lantern and a blunt spire. JO shows the southern one to be alike. That the northern one is too is a guess.

The Canoe Club has a ridge toward the lake, a half timbered gable on its long side and galleries on two floors. JO shows its south side behind a tree. The boat house lies on floats, with open galleries on both floors under a low roof with a lookout.

The boat house is not yet in JP. The boat works south of the club are not yet in JO, nor is their wharf. Both are on the map of 1893.

## Open

- The east shed at Leschi ends about 24 pixels farther right in JL than the map has it. It may have been made longer after 1893.
- The boat shop, the bath house and the pavilion at Madison Park, and the casino at Leschi, are in no picture that was solved.
- The lake of the scene lies 2 to 3 m below the walks. In the pictures it is one metre or less.
- Beds, rails and lamps in Leschi Park are not drawn.
- The rest of Capitol Hill, the Central district and Madison Street has no picture here, and its houses are as the maps give them.

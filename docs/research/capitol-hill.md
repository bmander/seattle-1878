# Capitol Hill and the lakes: Columbia School, Lake View Avenue, the laundry on Lake Union, Leschi and Madison Park

[JK, 1903](http://127.0.0.1:3000/?photo=JK) · [JL, about 1894](http://127.0.0.1:3000/?photo=JL) · [JM, about 1894](http://127.0.0.1:3000/?photo=JM) · [JO, about 1892](http://127.0.0.1:3000/?photo=JO) · [JP, about 1891](http://127.0.0.1:3000/?photo=JP) · [JQ, about 1895](http://127.0.0.1:3000/?photo=JQ) · [JR, about 1894](http://127.0.0.1:3000/?photo=JR)

East of Broadway the town of 1893 is known from the insurance map and from Koch's view, and hardly from photographs. Seven pictures show buildings there plainly enough to measure. One is of a school on the hill, and two look over Lake Union from its west slope. The others are of the two parks where the cable cars met Lake Washington.

## The photographs

| | Title there | Date | Shows |
|---|---|---|---|
| JK | [Columbia School](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/1828), Webster and Stevens | 1903 | the front and the east side |
| JL | [Boat houses at the end of the Yesler Avenue cable line](https://digitalcollections.lib.washington.edu/digital/collection/laroche/id/182) | 1893 to 1897 | the landing at Leschi, from the south |
| JM | [Leschi Park](https://digitalcollections.lib.washington.edu/digital/collection/boydBraas/id/44), Boyd and Braas | 1893 to 1897 | the same from higher up, with the park |
| JO | [Shore of Madison Park](https://digitalcollections.lib.washington.edu/digital/collection/laroche/id/13), La Roche | 1891 to 1893 | the Canoe Club, the bandstands, the boat house |
| JP | [Laurel Shade, Lake Washington](https://digitalcollections.lib.washington.edu/digital/collection/warner/id/14), Warner 515 | 1890 to 1892 | one bandstand from near |
| JQ | [Eastlake from south Lake Union](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/713) | about 1895 | two houses on Lake View Avenue, and the lake |
| JR | [Lake Union](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/142), also as [Fremont and Lake Union](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/216), C. L. Andrews | about 1894 | three houses at Franklin Street, a cottage, the laundry and the car barn on the lake |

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
| JQ | 6 | 1.8 | 7 | 2.1 |
| JR | 25 | 1.3 | 4 | 3.0 |

JP is the weakest. Nearly all its marks are on one bandstand. The camera is held to the plank walk, whose edges give the height of the eye. The posts of the bandstand then come out as wide apart as on the map. One of the two stairs up the bank does not fit the map at all, by 131 pixels, and the eave on the right is 17 pixels off. JO has one test mark only.

JQ rests on lines more than on corners. The shore of Lake Union fits at 14 points to half a pixel in the middle. The plank walk is the west edge of Lake View Avenue on the map and fits at ten points to 1.3. These two alone, with no house, put the camera 8 m from the final place and 2 m higher, if the search begins nearby. So the houses are needed, and they were found on the map by their shapes. Of the marks held back, the two on the cottage and the middle and a corner of 821 Lake View miss by 0.1 to 2.1 pixels, and the post of its porch by 4.4. The shed behind the cottage misses by 8.5. A small house far below misses by 22, but which house of the map it is was a guess.

JR rests on the shore of Lake Union too, which fits at 19 points to 1.0 pixel in the middle and 2.4 at worst, and on 25 marks on six buildings. Four of these buildings are on the map of 1893. The cottage and the laundry lie just past its edge and have their corners from sheet 329 of the map of 1905. An earlier attempt at this picture gave up, because the double house CA0038 should have stood where the picture has open water, and because the largest house had the wrong shape. Both are explained now. CA0038 stands behind the brow of the hill and shows only if its ridge is higher than -30.8 m. On Lake Avenue, at the 56 feet of the map, a house of a storey and a half stays under that. And the largest house agrees with its map in the bay, the low wing and the long side, to 5.8 pixels at worst.

Two things speak for this solution.

- The sheet of 1893 prints 115 feet in Franklin Street, which is -19.9 m. The feet of the two houses there come out at -20.1 and -19.8 m. The fit was drawn to that height, but by no more than 1.5 m.
- The two houses were looked for in 36 maps that were turned, moved or mirrored. No other pair of buildings came near them.

One doubt remains. Without the big house at the right the other marks fit to 1.0 pixel, and the laundry and the car barn, held back, are met to 5 pixels. The camera then stands 12 m nearer to the lake and 2 m lower, and the big house would have to stand 9 m from its place on the map. With all of them in the fit nothing moves by more than 3.4 m, so that is the one used here. The heights of the two solutions differ by up to 0.8 m.

## Lake View Avenue

JQ was taken from the slope of Capitol Hill, near what is now Interstate 5. A plank walk with a railing runs along the avenue. 821 Lake View stands below it. Its main floor is level with the walk, and the basement shows more of itself down the slope, as the "2 B" of the map says. It has a steep gable over a porch at the front, a second gable toward the south-west and a lower part behind. The cottage on the bank above lies broadside to the lake, with a gable in the middle and a porch in the corner beside it, as on the map. The far sides of both and the colours are guesses. The empty water tank that the map has behind the cottage is not in the picture, so it ends in 1894 here.

| Elevation in the scene | |
|---|---|
| Plank walk before 821 Lake View | -5.5 m |
| Main floor of 821 Lake View | -5.3 m |
| Eaves of 821 Lake View | -1.2 m |
| Peak of its front gable | 2.1 m |
| Foot of the cottage | 8.6 m |
| Eaves of the cottage | 12.1 m |

All of them may be wrong together by about a metre.

## Franklin Street and the laundry

JR was taken from the high bank of Lake View Avenue, 240 m north of the camera of JQ. The camera stands 8 m above the ground of the model. The map of 1905 letters "steep high bank" beside the avenue there, so the bank may be missing here, or the picture was taken from a house.

- 1117 Franklin is square, with two storeys on a basement and a low hipped roof that stands out by almost 0.8 m.
- 1123 Franklin is narrow, with a gable to the street, a small light in the gable and a bay toward the lake.
- The big house at the right is probably 1122 East Park Drive. It has a steep hipped roof with a short crest, a bay whose upper floor hangs over a door, and a low wing to the south.
- The cottage below, 1152 Eastlake, has a high hipped roof and three windows toward the lake. The roof behind it is probably 1156.

Two small houses at the lower edge were not used in the fit. A long roof with a white gable lies where the map has CA0044, and a second gable where it has the shed CA0107. Both have their heights from there.

The numbers are those of the map of 1905. The works with the tall chimney on the shore is the Seattle Laundry of that map. Its washing hall is 24 m long and runs from the street out over the lake, and the ridge in the picture is as long as that. The chimney stood 7 m nearer to the hall than in 1905. There are letters on the gable to the street, too small to read. That the firm was there under this name in 1894 is a guess. The rooms that the hall hides follow the map of 1905.

The car barn west of it gets its height from JR. At least 8 m of wall show under its eaves, so its floor lies no higher than -42 m.

The map of 1905 has Eastlake Avenue here on a trestle for the driveway and the electric cars, and that of 1893 prints 56 feet, or -37.9 m, on the avenue beside the car barn. A street of that height would stand before the laundry. But JR shows its gable down to -46 m. So the trestle of 1905 was not there yet, or it was much lower, and the 56 feet may be the grade that was planned. The model has no trestle here.

One house in the scene, CA0760, was known from Koch alone and stood where JR has open water. Koch draws it close to the house taken for CA0038, so it was probably counted twice. It is out of the scene.

| Elevation in the scene | |
|---|---|
| Foot of 1117 and 1123 Franklin | -20.1 and -19.8 m |
| Eaves of the two | -14.9 and -15.2 m |
| Foot and wall top of the big house | -10.1 and -4.4 m |
| Foot and wall top of 1152 Eastlake | -37.6 and -34.9 m |
| Eaves and ridge of the washing hall | -42.3 and -38.5 m |
| Top of the iron chimney | -30.5 m |
| Eaves and ridge of the car barn | -33.9 and -28.5 m |

These may be wrong together by about a metre too.

## A view that is not solved

[Eastlake neighborhood and Lake Union](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/2708), by A. J. McDonald, about 1895, looks north over the lake from higher up, with houses in front. The far shore fits to half a pixel, but from a whole band of places. The houses should then say which. They stand square to the scene, not to the grid of Capitol Hill, so they lie in the plat near Melrose and Howell or on the side of First Hill. About 20,000 places there were tried with the footprints of 1893 and of ten sheets of 1905. The best fits no better than the best on maps that were moved on purpose. So it has no camera, and its houses are not in the model.

## The ground of the west slope

The scene had this ground up to 29 m too low, for two reasons.

- The head of Lake Union has a flat bank for 150 m from the shore, because the town end was a marsh. That bank also cut into Capitol Hill, which is steep there, and left a cliff behind it. `seattle/builders/lakes.py` now lets the hill come down to the shore on that side, and most steeply under Franklin Street.
- The modern relief has Interstate 5 in it, and the heights printed on the map of 1893 were used only as far east as x 950. `data/grades.json` now has 47 more of them, from Pike Street to Lake View Avenue. The walk and the foot of the cottage in JQ are there too.

At Franklin Street the ground also follows the feet of the houses in JR. It meets them to 1 or 2 m and changes nothing farther off than 90 m (`near` in `data/grades.json`).

On the hill itself the printed heights lie about 2 m below the modern ground nearly everywhere. Only the west slope takes them. The rest keeps the modern relief.

## Houses that never stood

Twenty-four records were not houses. The tracing of the map of 1893 had taken the edge of a sheet, or a strip of the blue wash along the lake, for a building. They made dwellings of up to 47 m by 2.5 m on empty ground. A house has a yellow or red fill on the map, and these had none. They are removed: five on Capitol Hill, five in the Central district and fourteen along Madison Street and at Madison Park.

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
- The plank walk of Lake View Avenue with its railing, the poles and the fence posts of JQ are not drawn.
- The Green Lake cars run 1.3 m below the street for 15 m near x 384, y 1157. The simplified ground there came out 0.7 m higher with this bake, so the rails take the level in `carlines.json`, which is too low.
- The ground between the houses of Franklin Street and the lake is known at one cottage only. The shore at the laundry and the car barn is a guess, and so is when the trestle of Eastlake Avenue was built.
- The double house CA0038 stands up to 4 m in the slope at its uphill corner. JR keeps its ridge low, and the relief has rows only every 32 m there, too few for the cut that the house must have stood in.
- The barrels on the roof of the laundry and the poles in JR are drawn roughly or not at all. So are the bare trees between the houses and the lake.
- The rest of Capitol Hill, the Central district and Madison Street has no picture here, and its houses are as the maps give them.

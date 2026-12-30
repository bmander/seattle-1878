# Lake Union, its mill and the foot of Queen Anne Hill, 1890 to 1902

[Compare the south end of the lake](http://127.0.0.1:3000/?photo=JC), [Denny’s swale](http://127.0.0.1:3000/?photo=JD), [the mansion of the Bagleys](http://127.0.0.1:3000/?photo=JE), [the swale in 1896](http://127.0.0.1:3000/?photo=JF), [the Western Mill](http://127.0.0.1:3000/?photo=JG) and [Westlake at Thomas](http://127.0.0.1:3000/?photo=JH).

The scene had about 2,200 buildings here from the Sanborn sheets of 1893, and hardly one was known from a photograph. These six pictures show the ground north and west of the lake’s south end most plainly.

## The cameras

`python3 -m seattle.fits.fit_lake_union SCANS` solves them against corners of the sheets of 1888, 1893 and 1905. The addresses of the scans are at its head. Errors are in pixels of a picture 900 wide, across and up and down.

| Picture | Date | x, y, z | Uncertain by | Lens | Fitted marks | Held back |
|---|---|---|---|---|---|---|
| JC, McDonald | about 1893 | 341.2, 2536.5, 25.3 | 0.3, 0.4, 0.4 m | 45.1° | 2.5, 2.0 | 2.6, 4.3 |
| JD, McDonald | August, about 1892 | 0.0, 2673.1, 40.8 | 0.4, 1.2, 0.5 m | 39.5° | 4.3, 2.2 | 5.7, 4.0 |
| JE, McDonald | about 1895 | 1.4, 2689.9, 47.1 | 2.5, 3.4, 0.9 m | 44.1° | 2.3, 1.0 | 3.6, 2.4 |
| JF, Andrews | 1896 | 44.4, 2583.7, 15.5 | 0.6, 2.5, 0.9 m | 34.7° | 2.4, 1.4 | 3.9, 3.0 |
| JG, La Roche | winter of 1890 to 1891 | 772.9, 1833.2, -44.9 | 1.4, 1.6, 1.0 m | 60.8° | 1.9, 1.4 | 10.0, 0.2 |
| JH, unknown | about 1902 | 534.7, 1419.9, -38.6 | 2.4, 2.9, 0.8 m | 41.5° | 1.3 across | 5.5 across |

JD was first fitted to houses within 370 m alone, and its lens came out 4° too wide: the dome of the court house was 73 of the 1,972 pixels of the scan off, and the Clarendon Hotel 80. The fit now also has the tips of the court house and the Hotel Denny, the Denny School, the Hull Building, a church and cottages beyond the swale, and the corner of the Sarah B. Yesler. All of those, and six more that were held back, come out within two pixels across. The camera went 27 m up the hill. What is left is in the foreground: the house QA0188, 150 m away, is 7 to 19 px from its corners on the sheet, which is one or two metres, and the houses of the swale up to 7 px. The sheet is trusted to a metre there and not to half of one.

JF has the same fault in a smaller way. Its lens of 34.7° puts the court house about 23 px of a picture 900 wide too far left. A trial with distant marks gave 37.5°, but then the near corners were up to 12 px off. JC and JE have not been tried against anything far away.

In JG the held marks are far off across because of one of them, the second stack, 12.9 px away from its place on the sheet. The model has the stack where the picture shows it. In JH only two marks have a height, so the fit says little up and down. The tower of the Hotel Denny, 1 km away, comes out 6.7 px off across.

## What was measured

`python3 -m seattle.fits.read_lake_union` turns the marks in `data/later/lake-union/*.picks.json` into heights, windows and doors. Places and sizes are those of the sheets. Models are in `src/later/landmarks/lake-union.js`, `lake-union-westlake.js` and `works-mills.js`.

* **The houses of JC to JF**: heights of walls and roofs, and the doors, windows and chimneys on the sides that show.
* **The mansion of Clarence and Alice Bagley** (QA0189): its tower on the diagonal, eight-sided bay, dormer and arched veranda. It stands about 9 m north-east of its place on the sheet.
* **The Western Mill** (LW0032): the power house with three stacks of 28 to 30 m, about 7 m west of where they stood before, the saw mill with its low roof, the smithy and the tank on eight posts.
* **Westlake at Thomas**: the grocery of W. D. Graves (XD0001) with its bay windows and the painted wall, the meat market (XD0002), the cottage at 921 Thomas (XD0003), the store at 222 Westlake (XD0004), and the drug store, shed and shop of the sheet of 1893 (LU0804, LU0833, LU0810). The four XD buildings came after the sheet of 1893 and are on that of 1905.
* **Yards**: fences, poles and trees that the pictures show, and the lots along Thomas Street, from `seattle/fits/fit_lake_union_yards.py`.

## The street and its rails

`python3 -m seattle.fits.fit_westlake_rails --write` lays the car line anew. On record it ran 13 to 20 m east of the middle of Rollin Street, now Westlake Avenue, through the houses. In JH the rails of one track lie 0.8 m on either side of the middle line and those of a second 3.6 m east of it. In JG a car stands on the middle line beside the mill. The line now keeps to the middle from Denny Way to the edge of the sheet of 1893, north of the mill on the plank road. The second track has a record of its own, laid between 1893.5 and 1902.

Thomas Street climbs 1.7 m along the side of the grocery in JH and another metre to the cottage. The scene had it level. North of Mercer Street the ground lay 3 m below the planks that JG shows, and the street now goes over it on a fill.

## The dates

JD is of an afternoon of early August, most likely of 1892.

* The Sarah B. Yesler, which opened in October 1892, stands with its roof on.
* The house QA0258 and the shed QA0266 are on the sheet of 1893. In JD rows of a garden and brush are in their places, and both lie open to the camera. Koch has open ground there in 1891. So they were built between JD and the sheet. The other reading, that both came and went within two or three years, needs more to be true.
* A house of two storeys by the Children’s Home stands in JF of 1896 and not in JD.
* A. J. McDonald is in the city directory in 1892 and 1893 alone.
* The shadows on the white house QA0188 put the sun at 255° ± 3° and 37° ± 1.5° high. The eave of the porch throws its shadow on the west wall, from pixel (647, 900) to (688, 881). The north edge of the porch roof throws one on the wall of the main block, at x = 592 beside the corner at 600. The corner of the wing throws one on the roof of the porch. The walls are taken to run by the compass. The fit misses its marks by less than two pixels, and with either the second or the third shadow left out the sun moves by about a degree.
* The shadow of the Sarah B. Yesler across Second Avenue, whose tip is at (1765, 588), puts the sun 29° to 36° high, best about 35°. It says little of the bearing.
* So it was between half past three and ten to four by the sun, and either between the end of April and May 25 or between July 18 and the middle of August. The best days are about May 8 and August 3. The shadows cannot tell the two apart. August is a judgement: the trees are in dense leaf, and a hotel with its roof on fits better two months before its opening than five.

MOHAI writes 1896 and Dorpat about 1895. Nothing in the picture asks for a year so late. May of 1893, just before the sheet was drawn, is possible too.

## What is a guess

The sides that no picture shows, the colours, the year in which each of the XD buildings was built, and what stands behind the awnings in JH. The front window of the grocery is read from the shape under the awning.

## Two large houses taken again from the sheet

The records of the Denny mansion (QA0350) and of the Sarah B. Yesler (QA0451) stood 6 and 3 degrees askew to the sheet of 1893, and the hotel was 8 m too short. Both plans are now read again from the sheet. QA0348 is gone: it was the porch of the mansion, traced as a house of two storeys. The towers, the round bays and the roofs follow later photographs. The heights of the mansion are a guess. The eaves of the hotel, 10.9 m, come from a rough camera of a print of about 1955. Neither house has a model of its own yet.

## What is open

* Between the edge of the sheet of 1893 and y 2194 no picture shows the trestle. It is a straight line there.
* The pales at Westlake and Thomas are dark in JH. The scene has only white ones for a record.
* The ground at LU0021 lies about 3 m below the floor measured in JC.
* The shed on piles at the left of JG is on no sheet and is not drawn.
* The double house at 913 and 915 Thomas at the right edge of JH and the flats at 218 to 221 Westlake are not measured.
* More houses of JC and JD stand plainly in the pictures and are not read: LU0068 to LU0070, LU0073, LU0082, LU0115, LU0116, LU0140, LU0154, LU0202, QA0267, QA0356, QA0359, QA0360, QA0451, QA0453 and QA0454.
* The Cascade side and the east shore have no fitted picture yet.

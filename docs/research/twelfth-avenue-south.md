# Beacon Hill · Twelfth Avenue South and the slope below it

Three photographs look over the north west slope of Beacon Hill. GA was taken in about 1887, EX in about 1890 and FA in about 1898. The houses on Twelfth Avenue South, Eleventh, Tenth, Charles and Norman Street stand in front of them. The three cameras and the houses are solved at once.

[Open EX](http://127.0.0.1:3000/?photo=EX&split=1), [FA](http://127.0.0.1:3000/?photo=FA&split=1) or [GA](http://127.0.0.1:3000/?photo=GA&split=1).

`python3 -m seattle.fits.fit_twelfth_avenue_south` prints the cameras, the houses and the errors. The marks are in `seattle/fits/twelfth_avenue_marks.py`.

## How it is solved

Each house is a box under a gable or a hip. Its place and its sides start from the map of 1893 and may stray from it by about a metre. The heights of its foot, eave and ridge are free within wide limits, and its foot starts from the ground of the scene. All houses are square to the plat of the hill. Houses that stand in two or three of the pictures tie the cameras together. Some marks never enter the fit and show how good it is.

| Photograph | Camera | Lens | Marks | Half within | Root mean square | Worst | Held back |
| --- | --- | --- | --- | --- | --- | --- | --- |
| EX, about 1890 | (32.2, -2155.4, 31.9) | 40.8° | 115 | 0.5 px | 1.1 px | 5.4 px | 7 marks, half within 1.1, worst 8.8 |
| FA, about 1898 | (-36.9, -2258.8, 28.7) | 28.4° | 26 | 0.8 px | 1.9 px | 5.6 px | 2 marks, 0.9 and 6.7 |
| GA, about 1887 | (92.8, -2112.3, 31.0) | 21.4° | 56 | 0.7 px | 1.8 px | 7.0 px | 5 marks, half within 2.2, worst 5.0 |

These are pixels of the scans. EX is 754 pixels wide, FA 640 and GA 1400. At a width of 900 the root mean squares are 1.4, 2.7 and 1.2 pixels. The place of EX is good to 2 m and that of FA to 6 m along its line of sight.

The fit uses all of these marks, and the page of the photographs shows all of them.

The marks of GA alone leave its tripod free by about 9 m along its line of sight. The tripod of CG stands at (99, -2123, 38), and from behind it the crest would hide the houses. In front of it the slope has the height of GA at (92.6, -2112), and the marks fit there nearly as well, with 1.8 pixels instead of 1.6. So the place of GA rests on the slope too.

## The ground

The hill was 3 to 8 m too high east of the avenue and hid the houses from FA and GA. `house_feet` in `data/grades.json` now has the feet of the shed and of the double house there, the plank walk of the avenue in FA, the feet of BE0175 and BE0201, and the ground 1.7 m below the three cameras. Four spots of the slope between the camera of FA and the avenue are guesses that keep it below the lines of sight. Ten more hold the crest behind the cameras at its earlier height, where the car line of 1893 crosses it.

## What they show

* **The four cottages**, BE0314, BE0313, BE0311 and BE0326, are of one plan. A hipped roof runs down over a square bay with three tall lights, and a porch stands beside it. The eaves are at -9.6 to -10.7 and the ridges at -7.0 to -8.0.
* **BE0325** is not there yet in EX. One looks between the houses on both sides of it and sees open ground. Koch draws it.
* **BE0324** is a cottage of dark boards with its gable to the avenue.
* **BE0258** stood on tall posts with braces between them, and EX looks through below.
* **BE0201** has one storey above an open foot in GA and EX. FA has the same wall 3.5 m higher, with its windows repeated below. It is taken to have been raised, so VC0004 is the house before and BE0201 the house after.
* **BE0253** is one low storey with a gallery to the south west, where the map of 1893 writes two.
* **BE0175** has a roof that rises to a point, with the flue in it.
* **BE0083** and **TF0456** stand in GA. TF0452 and TF0460, which the map of April 1888 has, are not there yet, so GA is a little older than that map.

* **BE0254** at the right edge of EX is a long low house of 22.6 m, as on the map of 1893. Its west part is pale, its east part dark, and a small gable stands between them. BC of 1882 has a smaller house at its north west end, which is now VC0013 and goes when the row comes.
* **BE0320, 1124 Norman.** EX and FA meet within 0.5 m on the place of the map of 1893. CG and CH of about 1885 have a house of the same plan 7 m north west of it. That is VC0011 now, and it goes when BE0320 comes, about 1888. Whether it was moved or built anew is open.
* **BE0332**, below the camera of CG, has in EX a gable of upright boards and a low front under a lean roof, with a small window, a tall one, a door and another tall window. The lines of sight of CG and EX to the peak of the gable meet within 0.3 m, about 3 m south of the map. In CG the part before the gable has a gabled roof, so VC0012 is the house until about 1888. The right end is outside the picture and is a guess.
* **BE0079 and TF0461** have a roof across and white walls in GA, and their places and heights come from it. **BE0130** is not yet there in EX.
* **BE0103, BE0180, BE0199, BE0200, BE0203 and BE0213** have white walls in EX. BE0180, BE0200, BE0203, BE0250 and BE0254 stand 2 to 5 m south east of the map there, and the houses west of them do not. The map may be off here, so they stand where EX has them.
* **Eight sheds east of the avenue**, VC0001, VC0003 and VC0005 to VC0010, and VC0002 on the open ground of Norman Street stand in EX. No map has them.
* **BE0187** stands 14 m south of its place on the map of 1893. GA, EX and FA show its long white wall, and the three lines of sight meet within 1.2 m, inside Charles Street. So it was there in 1887 and still in 1898.
* **Open ground in EX** lies where Koch draws BE0173, BE0176 to BE0178, BE0210, BE0211, BE0248, BE0255, BE0256, BE0261, BE0270, BE0273 and BE0277 to BE0280 at the end of 1890, and where only the map of 1893 has BE0115, BE0262, BE0264, BE0267, BE0269, BE0276, BE0368, BE0370 and BE0453. The model had most of them there before. They now start after EX.
* **BE0248 and BE0277** have the place and the outline of the map. FA shows a white part and a lower grey one of BE0248, and a small gable beside a lower half of BE0277.
* **Gone in FA** are BE0204, BE0278, BE0279, BE0328 to BE0330, BE0363, BE0364 and BE0367 of the map of 1893. The plank walk shows behind the place of BE0204.
* **Roads and walks.** EX has a pale graded road at the bend, a track from the cottages to it and a walk before BE0254. They lie on the roads that CG and CH show, to about 3 m. FA has a straight white plank walk past the cottages, 5 m west of the walk on the map.
* **Yards.** GA has a board fence round the yard of BE0083 and one before BE0066. EX has stumps, a few of them taller than a man, and FA two poles by the walk.
* **Brush** covers most of the open slope in all three. It is planted where a picture is dark on open ground: 520 bushes in EX, 150 in GA, and a thicket of 377 young trees in FA. Which bush stands where is made up inside that. The spacing and the heights of 1 to 5 m are read by eye.

## Guesses and open questions

* FA has only a few points that another picture shows too. The houses of FB, EZ, EY and EU on the same slope could tie it down better, and nobody has done that yet.
* That the double house in FA is BE0366 is a guess. Its gable is 6.8 m wide and that of the map 9.4 m.
* The colours, the sides away from the cameras and the days between two pictures are guesses. The models list the openings that a photograph shows as `seen` and the others as `guessed`.
* The distance of VC0001 rests on one picture and is good to about 6 m.
* JA0570 on Weller has a clear grey front with white trim in FA. In EX its place is dark with two pale uprights, and that may or may not be the house. Its date stays as it was.
* A house with a gable to the south west stands just right of the road in FA, near (120, -1865), where the map has BE0263 and BE0255. It has the height of the first and nearly the width of the second. Both stay as they were.
* EX and FA both have a small white gable near (38, -1594), and no map has a house within 25 m. They may be two houses.
* A bright white peak stands beside the road in EX, near (160, -1486), and one near its end in FA. They are not in the same place. They may be tents. Neither is in the model.
* In EX a grey gable stands north east of BE0187 and a small white house with two windows south east of BE0111. Neither has a name yet.
* A view by Warner, 3111, looks along the railroad to this hill between 1887 and 1889 ([UW Libraries](https://digitalcollections.lib.washington.edu/digital/collection/warner/id/54)). The houses in it are only a few pixels wide, so it settles nothing here. A lantern slide of MOHAI (2002.3.485) shows the slope during the regrade, after the end of the timeline.

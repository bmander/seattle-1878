# Beacon Hill · Twelfth Avenue South and the slope below it

Three photographs look over the north west slope of Beacon Hill. GA was taken in about 1887, EX in about 1890 and FA in about 1898. The houses on Twelfth Avenue South, Eleventh, Tenth, Charles and Norman Street stand in front of them. The three cameras and the houses are solved at once.

[Open EX](http://127.0.0.1:3000/?photo=EX&split=1), [FA](http://127.0.0.1:3000/?photo=FA&split=1) or [GA](http://127.0.0.1:3000/?photo=GA&split=1).

`python3 -m seattle.fits.fit_twelfth_avenue_south` prints the cameras, the houses and the errors. The marks are in `seattle/fits/twelfth_avenue_marks.py`.

## How it is solved

Each house is a box under a gable or a hip. Its place and its sides start from the map of 1893 and may stray from it by about a metre. The heights of its foot, eave and ridge are free within wide limits, and its foot starts from the ground of the scene. All houses are square to the plat of the hill. Houses that stand in two or three of the pictures tie the cameras together. Some marks never enter the fit and show how good it is.

| Photograph | Camera | Lens | Marks | Half within | Root mean square | Worst | Held back |
| --- | --- | --- | --- | --- | --- | --- | --- |
| EX, about 1890 | (32.2, -2155.4, 32.4) | 40.8° | 113 | 0.5 px | 1.1 px | 5.2 px | 7 marks, half within 1.1, worst 8.7 |
| FA, about 1898 | (-37.5, -2265.6, 29.3) | 28.0° | 24 | 0.6 px | 1.9 px | 5.5 px | 2 marks, 0.9 and 6.7 |
| GA, about 1887 | (92.6, -2112.0, 31.2) | 21.5° | 54 | 0.7 px | 1.8 px | 6.8 px | 5 marks, half within 2.2, worst 5.2 |

These are pixels of the scans. EX is 754 pixels wide, FA 640 and GA 1400. At a width of 900 the root mean squares are 1.4, 2.7 and 1.2 pixels. The place of EX is good to 2 m and that of FA to 7 m along its line of sight.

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

* **BE0254** at the right edge of EX is a long low house of 22.6 m, as on the map of 1893. Its west part is pale, its east part dark, and a small gable stands between them.
* **BE0103, BE0180, BE0199, BE0200, BE0203 and BE0213** have white walls in EX. BE0180, BE0200, BE0203, BE0250 and BE0254 stand 2 to 5 m south east of the map there, and the houses west of them do not. The map may be off here, so they stand where EX has them.
* **Seven sheds east of the avenue**, VC0001, VC0003 and VC0005 to VC0009, and VC0002 on the open ground of Norman Street stand in EX. No map has them.
* **Open ground in EX** lies where Koch draws BE0173, BE0176, BE0177, BE0178, BE0187, BE0211, BE0248, BE0256, BE0261, BE0270 and BE0277 to BE0280 at the end of 1890, and where the map of 1893 has BE0115 and BE0276. The model had most of them there before. They now start between EX and Koch.
* **BE0363 and BE0364**, two sheds of the map of 1893, are gone in FA.

## Guesses and open questions

* That the double house in FA is BE0366 is a guess. Its gable is 6.8 m wide and that of the map 9.4 m.
* The colours, the sides away from the cameras and the days between two pictures are guesses. The models list the openings that a photograph shows as `seen` and the others as `guessed`.
* The distance of VC0001 rests on one picture and is good to about 6 m.
* GA has a house with a dark gable and two windows at its right edge that has no name yet.

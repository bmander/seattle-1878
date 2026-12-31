# The south flats, 1896 to 1903

Five photographs show the flats south of the town, where the scene had little but the map. One looks over the Bay View Brewery from the hill, two over the flats to West Seattle, one has the new trestle of Spokane Avenue, and the oldest was taken from the first land that the dredges made. `seattle/fits/fit_south_seattle_harbour.py` makes what stands in FD, FE and FG. The brewery and the trestle of the South Canal have [a page of their own](bay-view-brewery.md).

[Open FC](http://127.0.0.1:3000/?photo=FC&split=1), [FD](http://127.0.0.1:3000/?photo=FD&split=1), [FE](http://127.0.0.1:3000/?photo=FE&split=1), [FF](http://127.0.0.1:3000/?photo=FF&split=1) or [FG](http://127.0.0.1:3000/?photo=FG&split=1) beside the scene.

| | What it is | Where it is |
| --- | --- | --- |
| FC | Nobody named, part 2 of a panorama. The library has 1901, but the sand on the flats is later | [University of Washington](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/956) |
| FD | Asahel Curtis 3022, about 1901 | [University of Washington](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1496) |
| FE | Ambrose Kiehl, 1898 to 1916 | [University of Washington](https://digitalcollections.lib.washington.edu/digital/collection/kiehl/id/569) |
| FF | Webster & Stevens 6528, about 1903 | [University of Washington](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/6104) |
| FG | Nobody named. “Tide Flats, May 1896” on the plate, but its shadows are [of March, or of September 1895](https://github.com/bmander/seattle-1878/blob/main/docs/research/sundials/README.md), the left half of a panorama | [Seattle Now & Then, First Avenue South](https://pauldorpat.com/2011/11/05/seattle-now-then-first-avenue-south/) |

## The cameras

`python3 -m seattle.fits.fit_bay_view` solves FC, `fit_south_seattle_harbour_views` solves FD and FE together, and `fit_south_flats` solves FF.

| | FC | FD | FE | FF |
| --- | --- | --- | --- | --- |
| Marks | 10 | 18 | 19 | 51 |
| Half of them within, px | 1.0 | 0.3 | 0.5 | 0.6 |
| Worst, px | 2.7 | 2.2 | 2.6 | 2.5 |
| Error of the place, m | 34 along the view | 5, 6, 2 | 6, 6, 1 | 20, 7, 0.4 |
| Lens across, degrees | 36.2 | 32.7 | 42.5 | 50.0 |

**FC and FF are weaker than the other fits of the scene, and the small pixel errors do not say so.** The errors of the places say how much they can move. They come from these assumptions:

* FC is now solved in `fit_bay_view.py` together with EL, EM and EN, on ten marks with a middle of 1.0 px. The place is loose along the line of sight, by some 34 m. See [the brewery](bay-view-brewery.md).
* FD and FE share the elevator, Duwamish Head, the hut on the near island, eight single piles in the water and four rows. The rows of piles and the trestle run due north or due west, as the streets on the tide lands do. Both eyes are held to a man's height over the hill of the model, and the brow may not hide water that the pictures show. Without the hill the eyes come out 9 and 6 m above it, 20 to 30 m away. Most marks can be left out, and are then hit within 3 px. Two hold more than the others: Duwamish Head is missed by 6 px in FD, and the ruined sawmill by 20 px in FE, the only mark at that side.
* FF has a section of its own below.

The hill south of the brewery has the heights of today away from the brewery, after the cut of the canal, the streets and the freeway. Under EL, FC and FF the model now raises it, and what lies between them is a guess.

**In FD and FE the camera was wrong and the ground is right.** The older cameras stood too far back on the hill, by some 290 m in FD and 125 m in FE, and the trestle of the pictures came out bent with them. With the new ones it runs due north, 7 m from the line of First Avenue South on the map, which was not in the fit. The brow no longer hides the water. The houses of the map that stood before the lower half of FD are now behind the eye.

**FG has the best camera of the five.** `python3 -m seattle.fits.fit_tide_flats_1896` solves it by itself from 13 marks, on the court house, the spire of the academy, the freight depot and houses of the hill. The eye comes out at -708, -1204 and -49.2, good to 3 m, on the fill and near the height of a man above it. The marks are missed by 1.2 px in the mean at a width of 900. A mark that is left out is hit within 2 px. The Central Hotel, 1009 Jackson Street and 309 South Ninth Street are not in the fit, and are missed by 3, 1 and 5 px.

## The camera of FF

FF had seven marks along two lines, and the far end of one of them was smoke. It now has 51:

* 19 posts of the rail on the far side of Grant Street and 10 bents of piles on its near side. The posts stand 2.6 m apart in the fit. The bents are held to 16 feet, 4.88 m.
* two rows of single piles in the water, 8 and 11, by their feet. Each row has equal steps, 14.65 m in the fit, and both are held to the way of the avenues on the map of 1908.
* the edges of the deck of Grant Street, and three points on Spokane Avenue, which lies where [Baist's atlas of 1908](https://bmander.com/seamap) has the middle of the street. That map lies some 20 m too far north here beside the blocks of 1893 on which Newell's mill stands, and is moved by that much. The height of the horizon comes from the far shore.

The lens and the way the camera looks are now well held. The place along Grant Street hangs on Spokane Avenue alone, and on those 20 m. Call it good to 25 m that way and to 10 m across.

These marks are on the map of 1908 and were **left out of the fit**. The errors are in pixels, across and down. A dash is a line that has only a height.

| | Before | Now |
| --- | --- | --- |
| South corner of the Seattle Box Company, 620 m off | 0, 4 | 9, 2 |
| Trestle of the Northern Pacific, left and right | –, 1 and –, 3 | –, 0 and –, 1 |
| First Avenue South on its trestle, left and right | –, 1 and –, 3 | –, 3 and –, 1 |
| Railroad, where it leaves the avenue | 28, 0 | 24, 3 |
| Railroad, where it bends to the avenue | 2, 7 | 39, 1 |
| Railroad, where it meets Grant Street | 134, 11 | 265, 3 |

These marks do not say that the new camera is better. The heights are a little nearer and the places across the picture are not. What speaks for it is the rest of the picture, below. The last line is some 50 m on the ground. In the picture 85 m lie between the avenue and the railroad on Grant Street, and on the map 59 m, so no camera can meet both. The curve of the track is tighter in the picture as well. It was probably laid anew before 1908.

Two more things speak for the new lens and direction. The bents of the Northern Pacific trestle, 700 m off, come out 4.7 m apart, which was not in the fit. The rows of piles were turned 6 degrees against the avenues with the old camera.

The scene has the ground of today under this camera, and it hangs some 20 m over it.

## What was built from them

* **The grain elevator by the bay**, GS0208, 48 m long and 28 m high, from EV, EZ, FD and FE. It has the frieze of small lights, the five rows of windows and the cupola of FD. The note of the library to FE names the Centennial Mill, which may be this one.
* **The railroad beside Spokane Avenue**, GS0253, and the first 500 m of the avenue itself, laid over FF. The road leaves Grant Street aslant and bends twice.
* **The Seattle Box Works**, XB0105. The plan is that of 1908. FF shows it dark against the light, so only the height of its south end is read. The roofs, the walls and the height of the largest building are guesses.
* **The piles in the water**, XB0106, each at its place and height, with a pole and two posts on the near shore. **The broken wharf** at the right edge, XB0107, whose deck and inner rows are guesses.
* **Poles** with cross arms on Grant Street and Spokane Avenue, XB0111 to XB0113, and the plank road to the hill across from the avenue, XB0118.
* **The piles under Grant Street**, XB0133, in bents 4.9 m apart, from FF. Five piles in a bent are a guess.
* **A low trestle, a row of piles and a hut on the washed flats**, XB0131 and XB0132, from FC. The trestle and the row come out due east and west, as the streets on the tide lands ran. The camera did not know that.
* **Three trestles across the flats**, XB0114 to XB0116. FF shows them one behind the other. Their lines, and the names of the railroads, are from the map of 1908. The low trestle behind the box works, XB0117, is from FF alone.

`python3 -m seattle.fits.fit_south_seattle_flats` reads these from FF.
* **The felled slope** behind the brewery, GS0251, from EL and FC.

* **The flats of 1896**, from FG. The new fill, the burnt piles, the outfall of the dredge, posts, timbers, a shed on legs and the freight cars, XB0201 to XB0217 and XB0271 to XB0278. The depot, LW0027, has the ventilators of the picture.
* **The land that the dredges made**, XB0221 and XB0222, in two steps from FE and FD. Its height is a guess. FE has water where FD has land.
* **The trestle in the line of First Avenue South**, XB0224, another behind it that was gone by 1901, XB0225, and the wharf with huts, XB0226 to XB0229.
* **The trestle and the elevator at West Seattle**, LW0040, moved to where FD has them. The two cameras agree on the trestle within 15 m.
* **The mills and sheds on the made land**, XB0240 to XB0262, from FD. Widths and tops are measured. The distance is measured for those with a foot in sight and for those in both pictures, and is a guess for the others. What they were is not known.
* **The piles in the water**, XB0237 to XB0239 and XB0279, each read from the pictures.
* **Two ships at anchor**, XB0281 and XB0282, from FD. The water line gives the place.

## Looked at and not used

* **The brewery from the north, with its wagon and the men on the fence**, on [the page of Paul Dorpat](https://pauldorpat.com/2013/02/09/seattle-now-then-a-b50-crash-near-airport-way/). Its place moved by 70 m with small changes of what was assumed, so it has no letter. EN looks at the same buildings from the north, and could hold it.
* **Asahel Curtis 3042 and 3043**, about 1902, from two trestles on the flats. There is a line of hills in them and nothing near by that the map has.
* **The right half of the panorama of FG.** Only South School and a stack are certain in it, and the school comes out a fifth too large. The two long sheds beside the depot do not lie as on the map of 1893, so they had been changed by then.
* **The dredge Anaconda** on 29 July 1895, and Dorpat’s views of the flats of about 1902 and of the tents of 1889. None is fitted. The view of the tents looks south from Second and Cherry and has many buildings in it. Its brick hall with a gable and its block under scaffolds would have to be named first.

## Still open

* In FF the water comes up to the foot of the hill, and a dark bank with brush lies before the camera at the left. The model cannot yet cut the old flats below the water. The scene has the flats bare there, 0.4 m above the water. The picture was taken at high water.
* The dark banks behind the box works in FF, and the smoke over its far end. Neither can be told apart well enough.
* The house TF0925, from Koch, stands in the scene where FF has open water at the right edge. The place of the house is a guess.
* How much of the bare flats in FC was filled by the South Canal, and how much the tide had left dry.
* The pools and the pale straight line across the flats in FC, and the bank with a cut face before the camera of FF.
* The dark mass of roofs behind the shore in FD and FE. Only the parts that stand out of it are built. TF0341 and TF0336 lie in it, and cannot be told.
* The ship behind the town in FE. Her water line is hidden, so her place is not known.
* What the tall dark building at the left of FD was, XB0249, and what the round roof on the wharf was, XB0229.
* The pale building with a toothed cornice at the left edge of FG.
* The ground of the hill south of the brewery.

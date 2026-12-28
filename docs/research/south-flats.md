# The south flats · trestles, the brewery and the South Canal

Seven photographs of 1896 to 1903 show the flats south of the town, where the walk had little but the map. Three are of the South Canal of Eugene Semple and the Bay View Brewery, two look over the flats from Beacon Hill, one has the new trestle of Spokane Avenue, and the oldest was taken from the first land that the dredges made.

[Open ES](http://127.0.0.1:3000/?photo=ES&split=1), [ET](http://127.0.0.1:3000/?photo=ET&split=1), [EU](http://127.0.0.1:3000/?photo=EU&split=1), [EV](http://127.0.0.1:3000/?photo=EV&split=1), [EW](http://127.0.0.1:3000/?photo=EW&split=1) [EX](http://127.0.0.1:3000/?photo=EX&split=1) or [EY](http://127.0.0.1:3000/?photo=EY&split=1) beside the walk.

| | What it is | Where it is |
| --- | --- | --- |
| ES | Asahel Curtis 1771, 1901 | [University of Washington](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/167) |
| ET | Asahel Curtis, 1901. Also on [the page of Paul Dorpat](https://pauldorpat.com/2013/02/09/seattle-now-then-a-b50-crash-near-airport-way/), and larger there | [University of Washington](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/137) |
| EU | Nobody named, part 2 of a panorama, 1901 | [University of Washington](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/956) |
| EV | Asahel Curtis 3022, about 1901 | [University of Washington](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1496) |
| EW | Ambrose Kiehl, 1898 to 1916 | [University of Washington](https://digitalcollections.lib.washington.edu/digital/collection/kiehl/id/569) |
| EX | Webster & Stevens 6528, about 1903 | [University of Washington](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/6104) |
| EY | Nobody named. “Tide Flats, May 1896” on the plate, the left half of a panorama | [Seattle Now & Then, First Avenue South](https://pauldorpat.com/2011/11/05/seattle-now-then-first-avenue-south/) |

## The cameras

`python3 -m seattle.fits.fit_south_flats` solves them in three groups.

| | ES | ET | EU | EV | EW | EX |
| --- | --- | --- | --- | --- | --- | --- |
| Marks | 10 | 17 | 8 | 10 | 6 | 7 |
| Half of them within, px | 0.9 | 0.4 | 0.6 | 0.6 | 0.6 | 1.0 |
| Worst, px | 6.7 | 0.8 | 2.4 | 2.2 | 1.4 | 2.2 |
| Error of the place, m | 15, 22, 3 | 13, 25, 4 | 16, 34, 3 | 99, 93, 7 | 27, 28, 4 | 25, 16, 3 |
| Lens across, degrees | 44.6 | 45.5 | 45.0 | 28.4 | 39.0 | 42.7 |

**These are weaker than the other fits of the walk, and the small pixel errors do not say so.** There are few marks for each camera, most of them are solved from the same pictures, and none was held back. The errors of the places say how much they can move. They come from these assumptions:

* The canal group hangs on the line of Grant Street, the court house, the school and the slaughterhouse. Its scale rests on the white store, two storeys taken as 7.4 m, and on the foot of the brewery at the level of the street.
* EV and EW stand on the hill of the model, and share the elevator and Duwamish Head.
* EX has Grant Street, Spokane Avenue and the usual 4.9 m between bents of piles.

The hill south of the brewery is 20 to 38 m too low in the model under ET, EU and EX. Its heights are those of today, after the cut of the canal, the streets and the freeway. So these cameras hang in the air.

**EY is the best of the seven.** `python3 -m seattle.fits.fit_tide_flats_1896` solves it by itself, from the court house, the spire of the academy and four corners of the freight depot. Half of the six marks lie within 1.1 px, and the worst is 2.6 px off. The eye comes out at -707, -1204 and -50.3, on the fill and near the height of a man above it. Any corner of the depot can be left out, and is then hit within 3.5 px. The spire carries the lens. Without it the eye moves by 34 m, and the spire is missed by 27 px.

## What was built from them

* **The trestle of the South Canal**, GS0201 and `src/later/landmarks/south-canal.js`. A flume of planks on the top of the bents, a deck for the workmen 3 to 4 m below, the span over the street and the bend back to it. The line is good to some 15 m.
* **The brewery**, LW0052, had rested on Koch alone. It now has the corner and the width of ET and EU, some 25 m from its old place, and is turned by 15 degrees. The main block is 16 m high.
* **Beside it** the white tower GS0205, the ice house GS0206, the storehouse GS0207 and the brick tower with the cupola GS0209. **Across the street** the white store GS0202 and two small houses on piles, GS0203 and GS0204.
* **The railroads** by the brewery ran through its walls. They now run beside the street and behind the storehouse.
* **The grain elevator by the bay**, GS0208, some 52 m long and 30 m high, from EL, EP, EV and EW. The note of the library to EW names the Centennial Mill, which may be this one.
* **The railroad beside Spokane Avenue**, GS0253, from EX.
* **The sand** that the canal had washed out by the end of 1901, GS0252, and the felled slope behind the brewery, GS0251.
* **Two houses of Koch**, TF0914 and TF0915, are gone in 1901.

## Looked at and not used

* **The brewery from the north, with its wagon and the men on the fence**, on [the page of Paul Dorpat](https://pauldorpat.com/2013/02/09/seattle-now-then-a-b50-crash-near-airport-way/). It is the best picture of these buildings, of the 1890s. Its camera was tried with ET and EU. Its place moves by 70 m with small changes of what is assumed, and it pulls the others off their marks, so it has no letter. It did show that the cupola is on a brick tower behind the white one, and the shape of the storehouse.
* **Asahel Curtis 3042 and 3043**, about 1902, from two trestles on the flats. There is a line of hills in them and nothing near by that the map has.
* **The right half of the panorama of May 1896.** Only South School and a stack are certain in it, and the school comes out a fifth too large. The two long sheds beside the depot do not lie as on the map of 1893, so they had been changed by then.
* **The dredge Anaconda** on 29 July 1895, and Dorpat’s views of the flats of about 1902 and of the tents of 1889. None is fitted. The view of the tents looks south from Second and Cherry and has many buildings in it. Its brick hall with a gable and its block under scaffolds would have to be named first.

## Still open

* EV sees over the brow of the hill, and in the walk the brow and three houses from Koch stand before the lower half of it. The place of the camera is not good enough to say which of the two is wrong.
* The land that the dredges had made by 1901 behind the elevator, with its mills and sheds, in EV.
* The ground of the hill south of the brewery.
* The sides of the brewery to the north, which rest on Koch.
* The bridge from the storehouse to the ice house.

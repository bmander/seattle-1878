# Grant Street · the cottages on the tide flats

Three photographs from the brow of Beacon Hill show the rows of cottages that stood on piles along Grant Street, the plank road that is now Airport Way. The model had these houses from the Sanborn map of 1893 alone, with heights and fronts by rule. EK is of about 1890, EL of about 1898 and EM of 1900. The three cameras are solved together with 17 houses. `src/later/landmarks/grant-street.js` has the models.

[Open EK](http://127.0.0.1:3000/?photo=EK&split=1), [EL](http://127.0.0.1:3000/?photo=EL&split=1) or [EM](http://127.0.0.1:3000/?photo=EM&split=1) beside the walk.

| | What it is | Where it is |
| --- | --- | --- |
| EK | Nobody named. The file of Paul Dorpat is called “Beacon-2-Tides-c98” | [Seattle Now & Then, First Avenue South](https://pauldorpat.com/2011/11/05/seattle-now-then-first-avenue-south/) |
| EL | Anders Wilse 646, MOHAI 1983.10.6049.2 | [University of Washington](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/5851) |
| EM | Nobody named, SEA1464, UW290. The back has 1900, and that the trestle in front is now Airport Way | [University of Washington](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/537) |

## What was looked for and not found

**The cabins beside the railroad near Holgate Street**, TF0611 to TF0617 and TF0636 to TF0641, are in none of these pictures. EK, EL and EM end some 350 m to the north of them. The map of 1893 is the only source for them, and it has a plan and no more. They now have plain doors and two-light windows, bare boards for the most part, and the wall of the east row. All of that is a guess after the cottages up the street.

These were looked at and not used:

* Asahel Curtis 167, 1901, from the trestle of the South Canal by the Bay View Brewery. It is ES now, on [the page of the south flats](south-flats.md). The cabins would be a few pixels high in it, and none can be told from the rest.
* Curtis 1582, the Frye packing house at Ninth and Walker, about 1905, and University of Washington 736, north from Holgate Street on 10 June 1908. Both are after the end of the walk.
* The views of the South Canal of 1901 and of Spokane Avenue of about 1903, ET, EU and EX now. They look elsewhere.
* Dorpat’s pages on the brewery and on the hole at Holgate Street.

## The cameras

`python3 -m seattle.fits.fit_grant_street` solves them.

| | EK | EL | EM |
| --- | --- | --- | --- |
| Size of the scan, px | 1300 × 857 | 700 × 545 | 768 × 607 |
| Marks in the fit | 56 | 23 | 37 |
| Half of them within, px | 0.8 | 0.8 | 0.6 |
| Rms, px | 1.3 | 1.2 | 0.9 |
| Worst, px | 3.8 | 2.8 | 2.7 |
| Marks held back | 5 | 3 | 3 |
| Half of those within, px | 1.1 | 1.9 | 1.0 |
| Worst of those, px | 3.3 | 2.0 | 1.6 |
| Place, x, y and z | 48, -2171, 42 | -48, -2260, 31 | -80, -2273, 24 |
| Error of the place, m | 28, 20, 8 | 8 | 7 |
| Lens across, degrees | 38.8 | 32.8 | 41.0 |

The place of EK is weak here, along its line of sight above all. The houses lie well all the same, for the map holds them. [The row of views from the hill](beacon-frames.md) ties EK and EL to the far shore and to the town as well. The walk uses the cameras from there.

One check had no part in the fit. The deck of the trestle in front, read off EK, EL and EM at -51.4, runs within some 2 m of the Northern Pacific track of the map of 1893, over 230 m.

## The dates

**EK is older than its name.** The sawmill on the spit is at work, with two stacks and logs in its pond. The map of 1893 calls it abandoned, to be removed. The ground of the pattern shop, the office and the store room of the Washington Iron Works is open water with posts and beams. Koch draws the pattern shop at the end of 1890. No wire hangs over Grant Street for the cars of 1892. On the other hand Koch leaves out the houses west of the street, which stand here. The freight depot of June 1889 stands, and there is no court house yet in EN, the other half of the panorama. So the bounds are the middle of 1889 to the end of 1890, and 1890.6 is a guess.

**EL and EM** show the sawmill as a ruin and five houses that the map of 1893 does not have.

## The houses

| Row | Records | Eave over floor, m | Ridge over eave, m |
| --- | --- | --- | --- |
| East, seven alike | TF0528, 0532, 0537, 0562, 0566, 0569, 0571 | 2.6 | 2.5 |
| West, three alike | TF0533, 0536, 0563 | 2.6 | 2.4 |
| Two storeys | TF0527 | 5.9 | 2.3 |
| Small | TF0524, 0525 | 2.9 | 2.0 |
| South, on no map | GS0001 to GS0004 | 2.9 | 2.3 |

The floors lie at -51.3, some 0.3 m over the street. Every house of the map comes out within about a metre of its place there, and keeps it. The south row rests on EL and EM alone, and its places are good to some 3 m. GS0005, the dark low house at its end, was not in the fit. It was read off the two pictures, which agree to a metre.

**Fronts.** EK shows the doors and windows of the west row, and the white boards along the edge of its deck. The east row turns its back to the hill. It is of bare boards in EK, still dark in EL and white in EM, so the model paints it in 1899. The year is a guess, for EM is a hard print.

**The store**, TF0522, has a false front in EK. In EL and EM a store with such a front stands 6 m nearer the street, GS0006.

## The ground

* **The shore.** EK has water between the trestle and the houses under the hill. The model had a beach there, 15 to 40 m too far out, and the railroad lay on it. That stretch of `shoreline` in `data/grades.json` was interpolated. It now runs through seven points read off EK and EL. CH of 1885 had shown the same with 10 to 20 m, and the map of 1893 has these houses on piles. So the shore of 1878 moves with it. The tide in EK is not known, and a metre of it makes 5 to 7 m.
* **The railroad** stands on its trestle as far as y -2181.
* **Grant Street** was 18 m wide between the rows, after the map, and as wide by a guess beyond it. EK has 9 m between the rows, with open water before the east one, and EL shows 6 to 7 m over the first 60 m. The rest widens to the 16 m of the south sheet, which is a guess.
* **The electric cars** ran in the walk on a track of their own at the water, 10 m east of the street. The poles in EL and EM stand along the planks, so the cars run there now.
* **Bare piles** stand in rows to the east of the street, in the gaps of the west row, before the hill in EK, and in long rows out on the flats. Their fields and heights are read, each single pile is not.
* **The iron works.** The machine shop has a plain roof in EL and EM, 11 m high, and not the clerestory of Koch. In EK two lower sheds have its ground, which the model does not show. Two stores with false fronts, GS0007 and GS0008, stand at the crossing to Norman Street.
* **The sawmill** is a roof on posts from 1894, GS0009. The year is a guess between the map of 1893 and EL.

## Still open

* The houses below the hill in the front of EK have the plans of 1893 and heights by rule. Many can be measured in EK.
* The foundry is a dark shed with one long roof in EK, and has not been compared with its model.
* The flats were bare mud at low water, as in EL and EM. The walk keeps them under water.

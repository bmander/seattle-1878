# Beacon Hill · the railway trestles, the cove and Twelfth Street, 1882 to 1885

Five photographs look over the cove below Beacon Hill before the maps of the fire insurance reach it. BS and BC are of 1882 and by Carleton Watkins, BX is of the winter of 1883 to 1884, and CG and CH are Peiser's panorama of about 1885. `src/later/landmarks/beacon-railway.js` has the models, `data/later/records/landmarks-beacon-railway.json` the new records XC0001 to XC0006, and `data/later/ground/yards-beacon-railway.json` the ground.

[Open BC](http://127.0.0.1:3000/?photo=BC&split=1), [BX](http://127.0.0.1:3000/?photo=BX&split=1), [CG](http://127.0.0.1:3000/?photo=CG&split=1), [CH](http://127.0.0.1:3000/?photo=CH&split=1) or [BS](http://127.0.0.1:3000/?photo=BS&split=1) beside the scene.

## The cameras

The page on [the panorama](beacon-panorama.md) tells how CG, CH and BX were solved and has the houses on the hill.

| | BC | BX | CG | CH |
| --- | --- | --- | --- | --- |
| Marks in the fit | 15 | 54 | 137 | 52 |
| Median, px | 1.2 | 1.1 | 0.7 | 0.9 |
| Rms, px | 2.4 | 1.7 | 1.1 | 1.3 |
| Worst, px | 6.0 | 4.5 | 4.0 | 5.5 |
| Rms of the marks held back, px | none | 3.9 | 2.5 | 2.2 |
| Width of the scan, px | 1300 | 1517 | 1400 | 1280 |

**CG has its lens axis off the middle.** The print is trimmed, and its axis lies at 0.378 of the width. The camera of the scene carries that now, and the left edge, which was up to 14 px off, fits like the rest.

**BC was solved from the houses themselves.** `python3 -m seattle.fits.fit_beacon_railway` does it. The map of 1893 draws 822 and 826 South Twelfth in just the shapes that the photograph shows. Camera and houses are fitted together: eleven corners, with the sides of the map held to half a metre, the old railway over the flats behind the roofs, and the far shore. The picture alone leaves the height open: a floor of the near house anywhere from 1 to 4.5 in the scene fits, and the houses keep their shape to 5 %. The ground there, after the heights printed in 1893, lies between 1.0 and 2.1 and decides it, so the height is not checked by the photograph. Viewfinder's marks had both houses 9 to 11 m farther east, from an older camera. In CG, a third view, the ridge of the rear house falls 11 to 19 px west of the picture, 2 to 3 m on the ground. The place of the pair is good to that, their size to about 5 %.

**Marks that are not used.** Twelve marks lie on another building or on the older places: 28 to 31 in BC, 23, 24 and 60 in BX, 23, 24, 28, 29, 33, 34, 46, 287 and 288 in CG. `captions.json` has the reason for each. BC has no mark left, so the meter gives it no figure of its own.

## The two houses on Twelfth

| | 822, near | 826, behind |
| --- | --- | --- |
| Shape | L of two hip roofs | gable with a low part before it and a lean-to of boards |
| Sides, m | 13.3 × 4.9 and 5.1 × 7.2 | 7.1 × 9.1, 5.6 × 5.5 and 5.2 × 3.6 |
| Eave over the floor, m | 3.4 | 3.3, 4.5 and 2.6 |
| Ridge over the floor, m | 5.8 | 6.6 |

Measured from BC: the five openings of the south east side, the two windows to the north east, frieze, chimney, the porch deck in the corner, the lattice, the gate post, the close board fence whose top falls 0.6 m to the north west, the picket fence, the fence between the two lots, the stump and the young tree. Guessed: the sides away from the camera, the colours, the depth of the lean-to and how far off the firs and the burnt trunks stand. The family and the horse are not modelled.

The records BE0218 and VC0013 take over from S1720 and S1721 in 1880. Those had been drawn after AU, where they are a few pixels wide.

## The cove

* **The line of the Columbia & Puget Sound** at the foot of the hill (XC1007) is fitted to 21 points of its deck in BX and CH together, and passes them all within 3 px. Since then a short stretch by the shed S1711 has been bent up to 5 m farther east, so that it passes behind the shed. That bend is a guess. It lies up to 10 m east of the track of 1893. The two pictures also tell its height: the curve lay lower than the yard of the railways, best at -54.3 with 0.2 m of doubt. The high water of the scene, -54.65, would come up to the ties there, so it is drawn at -53.7. The old model of Beacon Hill drew a second trestle beside it, on a rougher course. That one is gone.
* **The broad trestle** (XC1004) carries the yard of the railways from 1883. It is 15 to 18 m wide and shows a dark closed side to the cove in BX and CH.
* **The narrow trestle of close piles** with its shelter, the hut on a float, the rows of piles and the booms (XC0006) are measured in BX and CH. Their tops lie at -52.5 to -53 and the water at -57.4, which is low tide. The scene has high water. Its rows of piles are drawn out to 750 m from the eye only, so the farther ones that BX shows are in the records and not on the screen.
* **The single fir** stands behind the seven cottages, at [-107.8, -1375.3], and not at the curve of the trestle. The lines of sight of BX with CG and with CH cross within 1.5 m of each other.
* **The seven cottages** (TF0372 to TF0383) have their floors 2 to 4 m above the old ground. The bank is raised (XC1006), and the open water comes close behind them as in all three pictures.
* **The board houses at Dearborn Street** (TF0409, TF0388 and TF0408) stand on the map of 1888. BX and CH show them already, the dark house with two storeys, eave 5.6 m over the ground, and a long lean-to. The small shed VB0019 stood 16 m off and is mended.
* **S1715**, a house on posts over the beach, was still there in the summer of 1880. BX has open water and piles on its place, so it ends before. The year is a guess.

## The wharves and shops

| Record | What it is | Measured in | Size, m | Eave and ridge over the floor, m |
| --- | --- | --- | --- | --- |
| XC0001 | First saw mill of Stetson & Post | BS and BX | 42 × 14.4 | 7.3 and 11.5 |
| XC0002 | Two sheds over the water, the nearer open at the end | BX and CH | 45 × 25.5 | 7.5 and 10.7, the rear one 13.8 |
| XC0005 | Long low shed by the machine shop | BX and CH | 31.9 × 9 | 3.8 and 6.4 |
| TF0044 | Car shop of the Columbia & Puget Sound | BX | 51 × 14.4 | 3.3 and 7.4 |
| PS0864, PS0883 | Hall & Paulson | BX and CH | 34 × 37 and 47 × 23, from the map | several parts, see the model |
| PS0354 | Grand Central | BX | 18.7 × 32.5, from the map | three storeys |

At that distance, 0.7 to 1.2 km, a pixel is 0.35 to 0.6 m. LW0030, the second mill of Stetson & Post, begins in the autumn of 1885 now, after the first had burnt.

The logs behind the boom (XC0003) and the lumber on the wharf (XC0004) lie where BS has them. Which log lies where is made up.

## Open questions

* The pair of houses on Twelfth could move 2 to 3 m east as a whole, see above. AU has not been solved again.
* The south side of the first mill is not in any picture.
* BS has railings along the plank deck in its foreground. They are not modelled. The timbers moored along the curve are. The forked track of the wharf lies 1 to 3 m off BS.
* Nine corners of 822 and 826 are now the marks of BC, with an rms of 1.8 px. The fit used the same corners, so they do not test it from outside.
* The New Arlington House (PS0442) shows its long white back in BX and CG. The top is 16.3 m above the street in both. BX has nine windows on each of two floors, with those of the stairs lower, and a wide opening and a door below. The foot of the wall is hidden, and the other three sides are guesses. The corners in the two pictures fall 8 m north of the map, along the sight, so the place is the map's.
* The City Stables (PS0554) and the saloon before them (PS0782) have their eaves at 10.2 and 8.8 m in CG, 11.4 and 10 m in BX. The model takes values between.
* The high gable of the Washington Iron Works (PS0755) lies within 2 m of the map of 1884 when BX and CG are taken together. It now stands at the date of BX.
* At Seventh and Weller, BX and CG have a small white gable and a larger house beside it. The gable lies 2.5 m from JA0348 of the map of 1888, with its eave at -45.4 and its ridge at -42.9. The larger house may be JA0349 or stand where JA0519 is. The pictures have 2 px for a metre there and cannot tell, so all three keep the heights of the rule.
* CG has a gabled coal shed at the gas works, that of the map of 1888, already in 1885.

# South of Jackson Street

About 2,000 buildings stand between Jackson Street and the tide flats in the model, most of them drawn from the maps alone. These pictures show some of them plainly. `seattle/fits/fit_south_of_jackson.py` solves the cameras, `src/later/landmarks/south-of-jackson.js` has the Academy of the Holy Names and `src/later/landmarks/king-street-yard.js` the yard at the foot of King Street.

## The pictures

* **JS** · First Hill · snow south of Jackson, about 1892. Seattle Now & Then, Paul Dorpat, https://pauldorpat.com/2011/12/24/seattle-now-then-the-jackson-street-regrade/.
* **JT** · Washington Street · the academy, about 1886. University of Washington Libraries, SEA0383, https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/383.
* **JU** · Jackson Street · down to the bay, about 1888. Seattle Now & Then, Paul Dorpat, https://pauldorpat.com/2011/12/24/seattle-now-then-the-jackson-street-regrade/.
* **JW** · Jackson Street · Academy of the Holy Names, about 1887. Seattle Now & Then, Paul Dorpat, https://pauldorpat.com/2011/12/24/seattle-now-then-the-jackson-street-regrade/.
* **JX** · King Street wharf · the yard and the hill, about 1886. Seattle Now & Then, Paul Dorpat, https://pauldorpat.com/2011/10/29/seattle-now-then-go-hing-on-king/.
* **JV** · the regrade of Jackson Street from the west, after 1906. University of Washington Libraries, https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1482. It is later than the years of the model, so it is a witness in the fit and for the years when houses went, and not a picture in the scene.

## The cameras

Scene coordinates in metres. The spread is one standard error of the fit.

| Picture | x | y | z | ± | Lens, degrees | Fitted | Held back |
| --- | ---: | ---: | ---: | --- | ---: | --- | --- |
| JS | 313.6 | -831.5 | 58.4 | 1.2, 8.1, 2.4 | 31.0 | 25 marks, 1.4 px | 2 marks, 2.8 px |
| JT | 207.5 | -988.4 | 11.8 | 1.3, 10.9, 1.7 | 32.4 | 13 marks, 1.0 px | |
| JU | 352.9 | -1334.0 | 15.3 | 10.6, 1.8, 1.0 | 36.4 | 13 marks, 2.3 px | |
| JV | -284.9 | -1071.9 | 5.4 | 7.3, 6.2, 4.6 | 41.8 | 21 marks, 1.4 px | 2 marks, 1.6 px |
| JW | 160.3 | -1205.6 | -5.0 | 1.0, 9.3, 0.9 | 26.4 | 14 marks, 1.7 px | 2 marks, 3.5 px |
| JX | -727.6 | -729.7 | -43.6 | 9.1, 5.6, 1.2 | 37.5 | 14 marks, 1.7 px | 5 marks, 4.0 px |

The marks are corners of buildings on the maps of 1888 and 1893. JS stands in the tower of the court house. The worst mark in JX is the little cabin by the track, which is 10 px narrower there than on the map. Its record now has the width of the picture.

## The academy

The plan is the map of 1893. Belts, cornice, tower and spire are measured in JS, JT, JU and JW, and the tip of the spire is a mark that the pictures share. The school stands on a level lot cut into the slope. Two bends at the foot of the stair in front are left out, and the paint is a guess.

## The yard at King Street

JX looks east from the coal wharf. All heights are scene heights, the planks lie at -51.6.

| Record | What | Eave or top | Ridge |
| --- | --- | ---: | ---: |
| XF0002 | Repair shop | -47.9 | |
| XF0002 | Seattle Brass and Bell Foundry | -47.3 | -44.5 |
| XF0003 | Standard Oil Company | -46.2 | -42.3 |
| XF0004 | Spring Hill Water Company | -46.9 | |
| XF0005 | Store, 14 Commercial | -45.1 | |
| XF0006 | Seamen’s Union, north and south | -45.1, -46.1 | |
| XF0007 | Locomotive house | -48.2 | -45.8 |
| PS0643 | Oil tank house | -47.0 | -45.7 |
| PS0644 | Dwelling, 411 Commercial | -46.2 | -44.1 |
| PS0647 | Cabin by the track | -48.8 | -47.7 |
| PS0659 | Lumber shed | -49.2 | -46.7 |

* **The foundry.** Its ridge is 18.2 m long in the picture, as on the map. Three skylights lie near it at 4.5, 9.2 and 14.0 m from the north end. The repair shop has three windows of twelve panes and a plank door.
* **The oil warehouse.** Horizontal boards and an open door in the west gable. On the map the track cuts off the corner beside it.
* **The three stores.** White fronts for the water company and for 14 Commercial. The board over the water company has letters too small to read. The front of the Seamen’s Union slopes down to the south.
* **The locomotive house.** Small windows stand 1.8 m apart along the west side south of the wider north end. Nearer than that a fence and cars hide the wall.

The oil warehouse covers the south end of the house with a gallery (S407) that older pictures show here, so that house now goes in 1885. The locomotive house takes over from S420 in 1882, for JX shows a wider north end. Both days are guesses.

What faces away from the wharf is a guess, and so is every colour except white: a comment beside each part says so.

## Houses on the hill

| Record | House | Wall, m | Rise, m | Roof | Picture |
| --- | --- | ---: | ---: | --- | --- |
| JA0176 | Dwelling, 813 Main | 4.3 | 2.8 | gable | JT |
| JA0177 | Dwelling, 817 Main | 3.4 | 2.7 | gable | JT |
| JA0201 | Dwelling, 208 South Eleventh | 4.2 | 3.6 | cross | JS |
| JA0202 | Dwelling, 901 Main | 7.6 | 2.4 | hip | JS, JT |
| JA0203 | Dwelling, 905 Main | 7.7 | 2.4 | hip | JS, JT |
| XF0008 | Dwelling, 409 South Ninth | 5.2 | 3.6 | gable | JU |
| JA0377 | Dwelling, 907 Main | 7.6 | 2.4 | hip | JS, JT |
| JA0389 | Dwelling, 302 South Eleventh | 6.5 | 3 | hip | JS |
| JA0391 | Dwelling, 1011 Main | 6.2 | 2.5 | hip | JS |
| JA0392 | Dwelling, 1013 Main | 5.1 | 2.4 | hip | JS |
| JA0396 | Dwelling, 308 South Eleventh | 6.2 | 2.4 | hip | JS |

**409 South Ninth.** A Gothic cottage: a carved peak on a steep gable, a bay of two storeys with a small roof at each, and a pilaster at each corner. The sides, the back and the porch rail are guesses.

JV shows that the row at 313 to 319 South Ninth, 818 Jackson, and 321, 409 and 413 South Ninth still stood in 1906.

## What did not stand yet

The hill east of South Ninth is open in JX from King to Lane, but for a few houses. Seventeen buildings of the map of 1893 therefore came after it, among them those at 508 and 510 South Twelfth, 1103, 1107 and 1126 Lane and 1229 to 1237 King. The white house at 706 South Eleventh stands. JU shows open ground where the sheds JA0409 and JA0411 and the cottage JA0357 are on the map of 1888.

## The ground

JS, JU and JW show the streets below Jackson higher than the relief of the model had them. Jackson at South Eleventh and South Twelfth, Weller and Lane now pass through the heights that the map of 1893 prints. The hill on Jackson east of South Twelfth keeps its old height, or the 210 ft at South Twelfth would lift it by up to 12 m and make the cable line too steep. The South School has a level yard of its own from 1889, at the 8.3 m that JS shows at its foot. The hill around it stays as it was, for the electric line on Beacon Hill runs 50 m away at 19 m. JU shows the lots at 409 South Ninth and north of Jackson at South Ninth 3 to 4 m higher than the relief had them, and `yards-south-of-jackson.json` raises them.

## Open questions

* The day of JX. The buildings leave it open between the middle of 1885 and April 1888.
* The white house north of Jackson at South Ninth (JA0894) is about 9.5 m long in JU and 13 m in the model. Its south end lies 4 m too far south.
* King at South Tenth still lies 3 m too high.
* Most houses south of Lane are too small in these pictures to measure.

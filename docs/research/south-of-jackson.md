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
| JS | 313.5 | -830.7 | 58.8 | 1.3, 8.1, 2.5 | 30.9 | 25 marks, 1.4 px | 2 marks, 2.6 px |
| JT | 207.4 | -988.1 | 11.7 | 1.3, 10.9, 1.8 | 32.4 | 13 marks, 0.9 px | |
| JU | 349.2 | -1331.7 | 15.0 | 16.2, 3.5, 1.0 | 37.4 | 10 marks, 1.7 px | |
| JV | -286.3 | -1070.7 | 4.2 | 7.4, 6.2, 5.0 | 41.6 | 21 marks, 1.4 px | 2 marks, 1.7 px |
| JW | 160.5 | -1209.1 | -5.1 | 1.0, 8.7, 0.9 | 27.3 | 14 marks, 1.7 px | 2 marks, 3.6 px |
| JX | -728.2 | -729.2 | -43.7 | 9.2, 5.7, 1.2 | 37.3 | 14 marks, 1.7 px | 5 marks, 4.0 px |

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
| PS0647 | Cabin by the track | -48.8 | -47.7 |

* **The foundry.** Its ridge is 18.2 m long in the picture, as on the map. Three skylights lie near it at 4.5, 9.2 and 14.0 m from the north end. The repair shop has three windows of twelve panes and a plank door.
* **The oil warehouse.** Horizontal boards and an open door in the west gable. On the map the track cuts off the corner beside it.
* **The three stores.** White fronts for the water company and for 14 Commercial. The board over the water company has letters too small to read. The front of the Seamen’s Union slopes down to the south.
* **The locomotive house.** Small windows stand 1.8 m apart along the west side south of the wider north end. Nearer than that a fence and cars hide the wall.

What faces away from the wharf is a guess, and so is every colour except white: a comment beside each part says so.

## Houses on the hill

| Record | House | Wall, m | Rise, m | Roof | Picture |
| --- | --- | ---: | ---: | --- | --- |
| JA0176 | Dwelling, 813 Main | 4.3 | 2.8 | gable | JT |
| JA0177 | Dwelling, 817 Main | 3.4 | 2.7 | gable | JT |
| JA0201 | Dwelling, 208 South Eleventh | 4.2 | 3.6 | cross | JS |
| JA0202 | Dwelling, 901 Main | 7.6 | 2.4 | hip | JS, JT |
| JA0203 | Dwelling, 905 Main | 7.7 | 2.4 | hip | JS, JT |
| JA0361 | Dwelling, 409 South Ninth | 6.8 | 3.6 | gable | JU |
| JA0377 | Dwelling, 907 Main | 7.6 | 2.4 | hip | JS, JT |
| JA0389 | Dwelling, 302 South Eleventh | 6.5 | 3 | hip | JS |
| JA0391 | Dwelling, 1011 Main | 6.2 | 2.5 | hip | JS |
| JA0392 | Dwelling, 1013 Main | 5.1 | 2.4 | hip | JS |
| JA0396 | Dwelling, 308 South Eleventh | 6.2 | 2.4 | hip | JS |

JV shows that the row at 313 to 319 South Ninth, 818 Jackson, and 321, 409 and 413 South Ninth still stood in 1906.

## The ground

JS, JU and JW show the streets below Jackson higher than the relief of the model had them. Jackson at South Eleventh and South Twelfth, Weller and Lane now pass through the heights that the map of 1893 prints. The foot of the South School is set at 8.3 m from JS.

## Open questions

* The day of JX. The buildings leave it open between the middle of 1885 and April 1888.
* King at South Tenth still lies 3 m too high.
* Most houses south of Lane are too small in these pictures to measure.

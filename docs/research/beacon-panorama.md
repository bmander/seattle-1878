# Beacon Hill · the panorama of 1885

Theodore Peiser took two photographs from one spot on Beacon Hill in about 1885. CG looks at the town and CH at the bay with its trestles. A third picture, BX of the winter of 1883 to 1884, shows the same shore and houses from nearer. The three cameras are solved together, and 30 houses and sheds with them. `src/later/landmarks/beacon-panorama.js` has the models that needed a shape of their own.

[Open CG](http://127.0.0.1:3000/?photo=CG&split=1), [CH](http://127.0.0.1:3000/?photo=CH&split=1) or [BX](http://127.0.0.1:3000/?photo=BX&split=1) beside the scene.

## The cameras

`python3 -m seattle.fits.fit_beacon_panorama` solves them. 1279 features that CG and CH both show lie on one homography to 1.4 px, so the two halves share one camera point. A house is a box with a gable, square to the plat of the hill. The maps of 1888 and 1893 and the heights printed at the street corners go in with an error of their own.

| | CG | CH | BX |
| --- | --- | --- | --- |
| Marks in the fit | 137 | 52 | 54 |
| Half of them within, px | 0.8 | 1.1 | 1.0 |
| Rms, px | 1.3 | 1.5 | 1.7 |
| Worst, px | 8.0 | 6.0 | 4.5 |
| Marks held back | 8 | 5 | 4 |
| Half of those within, px | 1.5 | 2.1 | 4.0 |
| Rms of those, px | 2.3 | 2.6 | 3.9 |
| Rms before, on Viewfinder's marks | 3.4 | 2.4 | 2.4 |
| Place, error in x, y and z, m | 1.2, 3.6, 0.9 | the same | 5.4, 7.2, 1.5 |
| Lens across, degrees | 40.4 | 40.4 | 25.5 |

Before, the cameras of CG and CH lay 9 m apart. BX moved by some 48 m.

One mark is more than 6 px off: a corner of the roof below the camera (R1) in CG, by 8 px. That roof is 95 m from the camera and at the edge of the scan. The place of the camera is least sure along the line of sight.

Two checks that had no part in the fit:

* The curve of the Columbia & Puget Sound track, drawn from the Sanborn maps, lies on the curved trestle in CG, CH and BX.
* The corners of the academy on the map of 1888 fall within 5 px of its corners in CG.

**CG is a trimmed print.** The axis of its lens lies some 215 px left of its middle. Marks at the left edge therefore come out 12 to 14 px too far left, on the docks beyond King Street. The camera of the scene has its axis in the middle, so the error stays there.

**Viewfinder's marks.** Some lie on the wrong building and are not used: b0 to b3 (28, 29, 287 and 288), the shore shed b8 (38) and two marks of the academy (34 and 46).

**The sheds of the Oregon Improvement Company.** Their peaks were 5 to 9 px off in all three pictures. Solved from the three, the north peak of the north shed lies 14 m east of its present place, with an error of 7 m, and its south peak 8 m east. The peaks of the south shed move by less than 4 m, and lie 1.5 m lower. The sheds are not moved here. They belong to the ground of the King Street pictures.

## The houses

| Record | Mark | What it is | Sides, m | Floor, z | Eave over floor | Ridge over eave | Error of the place, m |
| --- | --- | --- | --- | --- | --- | --- | --- |
| BE0327 | H1 | Gabled house at the right | 6.8 × 13.8 | 7.4 | 5.3 | 3.3 | 1.3 and 2.7 |
| BE0332 | R1 | Roof below the camera | 7.5 × 10.8 | 4.6 | 4.0 | 2.7 | 0.9 and 2.1 |
| BE0328 | R2 | Low roof below it | 5.8 × 8.9 | -6.0 | 2.0 | 2.1 | 2.0 and 4.5 |
| BE0320 | K1 | 1124 Norman | 4.9 × 7.9 | -16.5 | 3.6 | 1.5 | 1.3 and 3.2 |
| VB0001 | K2 | Shed behind it | 5.4 × 5.7 | -16.4 | 2.8 | 0.4 | 1.5 and 4.9 |
| VB0002 | K3 | House beside it | 7.5 × 4.3 | -21.3 | 4.6 | 1.8 | 2.6 and 8.4 |
| VB0004 | K5 | House behind that | 7.4 × 4.9 | -20.0 | 4.2 | 1.6 | 1.6 and 5.6 |
| VB0005 | K6 | Shed | 6.7 × 6.0 | -19.4 | 3.8 | 0.7 | 1.5 and 5.4 |
| VB0006 | K7 | House | 7.2 × 6.5 | -20.0 | 2.6 | 1.3 | 1.7 and 6.3 |
| VB0007 | K8 | House | 7.0 × 5.0 | -22.7 | 3.5 | 2.5 | 1.4 and 5.1 |
| BE0266 | D | 1125 Plummer | 6.0 × 8.6 | -13.5 | 3.7 | 3.5 | 0.8 and 2.0 |
| BE0274 | DS | Shed by it | 4.6 × 3.3 | -13.4 | 1.2 | 0.6 | 1.0 and 4.7 |
| VB0008 | F | Small house among the trees | 5.2 × 4.8 | -22.1 | 3.0 | 2.9 | 1.5 and 8.1 |
| BE0272 | J | Steep dark house | 7.8 × 6.6 | -27.2 | 6.4 | 4.2 | 2.0 and 4.4 |
| BE0249 | E | Two storeys on the road | 8.0 × 10.9 | -12.9 | 6.6 | 2.3 | 0.9 and 5.2 |
| VB0012 | P1 | Long house at the left of CH | 4.5 × 13.1 | -41.5 | 4.6 | 3.2 | 2.7 and 3.6 |
| VB0013 | P2 | House behind the trees in CH | 8.0 × 14.5 | -40.6 | 2.3 | 2.6 | 2.2 and 3.5 |
| TF0499 | N1 | Cottage by the railway | 5.0 × 9.3 | -48.6 | 5.6 | 3.1 | 1.2 and 2.1 |
| TF0501 | N2 | Cottage by the railway | 5.5 × 9.5 | -47.4 | 4.3 | 3.0 | 1.0 and 1.8 |
| TF0470 | W | Stable on the shore | 13.9 × 4.7 | -48.7 | 4.5 | 2.0 | 1.0 and 1.9 |
| TF0433 | C1 | White cottage | 8.2 × 6.2 | -52.0 | 4.3 | 2.1 | 0.8 and 1.1 |
| TF0430 | C2 | White cottage | 7.3 × 5.8 | -52.2 | 5.2 | 2.2 | 0.7 and 1.0 |
| TF0426 | C3 | White cottage | 6.8 × 5.6 | -50.7 | 4.0 | 2.1 | 0.7 and 1.0 |
| TF0425 | C4 | White cottage | 6.9 × 6.0 | -49.7 | 3.8 | 2.1 | 0.7 and 0.9 |
| BE0100 | M1 | 918 Mikado | 6.3 × 8.7 | -36.4 | 5.6 | 2.2 | 0.6 and 1.0 |
| BE0097 | D1 | Dark house beside it | 6.0 × 7.6 | -38.2 | 5.7 | 2.3 | 0.7 and 1.0 |
| BE0009 | B1 | House with the long roof | 7.5 × 4.0 | -33.3 | 3.9 | 1.4 | 3.3 and 5.2 |
| TF0440 | GA | Built between BX and CG | 8.4 × 6.4 | -41.9 | 5.8 | 2.5 | 0.8 and 2.2 |
| BE0005 | GB | Built between BX and CG | 11.4 × 7.1 | -42.5 | 6.0 | 3.0 | 1.0 and 2.0 |
| JA0562 | X4 | Old church, a guess | 6.4 × 9.9 | -21.3 | 4.8 | 2.8 | 1.1 and 4.1 |

Heights are those of the scene, with the printed zero at -55. The error of the place is mostly along the line of sight. Walls and roofs are good to some 0.2 to 0.5 m, and to more than a metre where the foot of a house is hidden: BE0328, VB0001 to VB0006 and BE0274.

* **Records that existed.** 21 records from the maps have the measured place, sides, walls and roof now. They stand by 1884.5 now, those of BX by 1883.5.
* **New records.** VB0001 to VB0023 are houses and sheds that no map has. Nine are in the table. The rest are small sheds and outhouses, set by the ground at their foot and by their width in the picture.
* **The seven white houses by the lone fir** (TF0372 to TF0383) stand in BX in the number and order of the map of 1888. They keep the shape from the map and got a start before BX.
* **Not there yet.** CG shows open ground where eighteen other records stood, and their starts are later now. `data/chronology/seen.json` lists them.
* **Built between BX and CG:** TF0440 and BE0005.

Windows and doors are drawn where a picture shows them. In `beacon-panorama.js` a list `seen` has the measured ones and a list `guessed` those on walls that no picture shows. The unpainted walls, the colours other than white and dark, and all chimneys on hidden roofs are guesses.

## The academy

The Academy of the Holy Names stands whole in CG, with three floors, a French roof with a dormer over each window and a flat cornice. Its eave is 13.5 m above the ground. Five windows on the south west wall and two on the wing are counted. There is no spire. Koch draws one over the entrance in 1890, so it comes later in the scene, in a year that is a guess. The entrance side is not in any picture and is a guess too.

## The ground

* **The hill.** The first surface was 3 to 9 m too high south of Norman Street and on the slope below Eleventh. It passes now through the heights printed at 31 crossings, and through the feet of four houses. `data/grades.json` has both.
* **The slope** was logged between October 1880 and 1882. AT still has the forest. Its outline is measured where the pictures show it and a guess beyond them. The stumps and trunks that stand out in CG are at their own places, and the others are scattered. Fallen logs are not modelled one by one.
* **Paths and the road.** CG shows eleven ways on the slope, and no graded street. Eighteen streets of the later plat start in 1887 for that reason.
* **The straight trestles.** The broad one, a guess between the sheets of the maps, lies within 10 px of the trestle in CH. It stood by BX, so it starts in 1883.7. Dorpat has it finished in September 1883. The narrow one beside it was missing. It is measured in CH, and BX agrees within 10 px. In BX its north part is still bare piles. The map of 1888 does not have it.
* **The piles in the cove** are read from BX, one by one or by the row. BX and CH agree when their tops lie at -53.0.
* **The trees at the left of CH.** The line of their tops is measured. Their number and feet are guesses.

## Jackson, King and South Eighth

The scene had retaining walls of up to 14 m here in 1884. No picture shows one. There were three causes, and all are mended.

* **An inlet that never was.** The beach at the head of Gas Cove ran on up Jackson Street, almost to South Eighth. The street at its printed height then stood on a wall above it. The beach ends now at the head of the cove. The hill passes through the heights that the map of 1888 prints at Jackson, King and Weller. The floor of the academy, measured in CG at -9.3, bears them out. The ground there is at -9.9.
* **Streets that came too early.** CG shows no graded street on the slope between Main, South Seventh and King. The road on Jackson ends at South Sixth. A pale narrow walk goes up the line of South Eighth, past a small white shed. Its place across the street is good to about 5 m, and that it was of planks is a guess.
* **Cuts drawn as walls.** The streets were graded after April 1888. A photograph of about 1891 on Paul Dorpat's page shows cuts with sides of earth on this slope and no wall. The banks here run 1 m for each metre of height, which is a guess.

| Corner | Feet in 1888 | Feet in 1893 | Change, m |
| --- | --- | --- | --- |
| Jackson and South Seventh | 50 | 58 | +2.4 |
| Jackson and South Eighth | 100 | 97 | -0.9 |
| Jackson and South Ninth | 140 | 141 | +0.3 |
| King and South Eighth | 80 | 67 | -4.0 |
| King and South Ninth | 130 | 118 | -3.7 |
| King and South Tenth | 150 | 140 | -3.0 |
| Weller and South Eighth | 60 | 43 | -5.2 |
| Weller and South Ninth | 90 | 91 | +0.3 |

The heights of 1888 are rounded to tens, so a change is good to a metre or two. On Main and east of South Tenth they lie 4 to 17 m below those of 1893 and are not used.

* **The dates of the cuts.** The cable cars ran on Jackson from 29 September 1888, so that street is graded by the middle of the year. South Eighth, South Ninth and King follow in the same season, which is a guess. The houses beside them that only the map of 1893 has come later. Weller between South Eighth and South Ninth opens late in 1890, for three stables stood in its line in April 1888.
* **King between South Seventh and South Eighth** is lettered "not opened" on the map of 1893, and stays a slope.
* **King at South Tenth** still lies on the old ground, 3 m above the height of 1893. Beyond it the streets have not been worked over: Jackson at South Eleventh and South Twelfth lies some 6 m below the printed 205 and 210 feet.
* **Main and Washington** pass through the heights of 1893 from South Eighth to South Twelfth. Before, the relief lay up to 6 m off them. At South Eighth the cause was a cap meant for the beach below, which reached too far up the hill.
* **The stumps.** Fourteen pale specks of two or three pixels stand as stumps on the slope. They may be ends of logs.

## Open questions

* **S1727**, the house at the lower bend (point 45, b4), stands 4.3 m nearer the shore than Viewfinder had it. The point is known from AU alone, whose ray passes 1.3 px from the gable at either place. CG, CH and BX decide for the new one, to about a metre. S1730 moved 10 m in the same way. `test/check-photographs.mjs` has the new point for b4, with the tolerance as it was.
* **The old church.** CG shows a white box with a door in the gable and three windows at the side, where the map of 1893 has the dwelling JA0566. The map of 1888 letters "Old church" 20 m to the north east and has nothing here. The scene takes the two for one building. That is a guess.
* **S1720 to S1723** stay where AU puts them. In CG and BX the marks on them (b0 to b3) do not meet the houses that stand there. In CG they are 20 to 50 px off. Behind S1723 both AU and CG show a hip roof that is missing. AU has to be solved again with the new heights of the hill before they can move.
* **The shoreline** south of the cottages. The water in CH reaches some 10 to 20 m farther in than in the scene. The tide of that day is not known, and a metre of tide makes 5 to 7 m there. EU and EV have since moved the shore south of y -1839 in: see [Grant Street](grant-street.md).
* **The date.** Nothing here narrows the 1885 of CG and CH.

## Sources

* Theodore Peiser, panorama from Beacon Hill, two halves, CG and CH.
* Beacon Hill and the railway trestles, BX, with [Paul Dorpat's notes](https://pauldorpat.com/2011/02/12/seattle-now-then-piners-point-and-plummers-bay/).
* Sanborn maps of 1888 and 1893.
* Koch's view of 1891.
* [Beacon Hill to the central district, about 1887 and about 1891](https://pauldorpat.com/archivepage/seattle-now-then-piners-point-and-plummers-bay/), two photographs on Paul Dorpat's page.

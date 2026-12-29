# From Seventh and Jefferson down to Third · CM and CE

[Compare CM](http://127.0.0.1:3000/?photo=CM) · [Compare CE](http://127.0.0.1:3000/?photo=CE)

Two photographs look north-west from almost the same spot near Seventh and Jefferson. CE was taken about 1885, CM in the winter of 1887–88. The photographers are not known. Together they show which houses came in between.

## The cameras

`python3 -m seattle.fits.fit_yesler_terrace_1888 --write` solves both cameras with the houses in front of them, and puts them into `data/later/captions.json`. The plans come from the Sanborn map of April 1888. Each house may move a little on it, and so may each sheet. The heights are on no map and are solved with the cameras. CZ, which looks at James Street from the court house, takes part with seven corners.

| | CM | CE |
|---|---|---|
| Place, east and north | 243.60, −731.50 | 239.71, −741.31 |
| Height of the lens | 25.43 | 24.91 |
| Uncertainty, east, north and height | 0.5, 0.9 and 0.2 m | 0.5, 1.0 and 0.2 m |
| Width of the view | 49.7° | 47.3° |
| Points fitted | 80 | 59 |
| Middle error, rms | 1.0, 2.3 | 0.9, 1.6 |
| Points left out in turn, middle error, rms | 2.6, 4.2 (69 points) | 2.4, 3.5 (56 points) |

Errors are pixels of a scan 1400 wide. For the second pair every sixth point was left out in turn and the rest fitted again. The aim was a middle error of 2 pixels. The fitted points are within it, the ones left out are not quite.

Before this the cameras stood on 13 and 9 marks, nearly all far away. Both have moved: CM 4.2 m and CE 2.8 m. CM's lens was raised, by an eighth of the width of the picture. This was not known, and it had been taken up by the place and the tilt.

What stays off by more than 6 pixels:

* The south-east corner of the eave of 622 Jefferson, 7.0. It is the nearest corner, where a few centimetres count.
* The north-east corner of 515 Cherry, 6.3.
* The bluff of Magnolia, 12 in CM and 7 in CE, to the same side. The place on the map of so distant a point is not sharp.
* Of the points left out: the alley cottage and its lean-to (up to 12.5), the east end of 511 Seventh (10), 617 Fifth (9), 515 Cherry (8), the ridge of 600 Jefferson (10) and a corner of 622 Jefferson (10). These houses have few other corners, so one that is left out has little to hold it.

## The houses

West, south, east and north wall, and the heights, are metres of the model. A height is good to about 0.2 m in relation to the camera.

| House | West, south, east, north | Heights |
|---|---|---|
| 622 Jefferson, white gable with the picket fence | 230.98, −684.97, 239.50, −679.75 | sill 13.5, eave 18.4, ridge 20.5 |
| 507½ Seventh, the half gable at the rear | 222.83, −666.24, 229.89, −661.18 | eave 13.1, ridge 16.3 |
| Cottage on the alley | 209.69, −662.82, 212.80, −654.90 | eave 9.4, ridge 11.5 |
| 516 Sixth | 181.08, −650.32, 186.10, −643.13 | eave 3.3, ridge 5.2 |
| 600 Jefferson, the house at the lower left | 186.49, −684.26, 197.14, −678.88 | floor 3.6, eave 8.0, ridge 10.6 |
| 511 Seventh, the tall house at the right | 238.76, −659.20, 248.73, −653.84 | sill 15.8, eave 20.5, ridge 23.0 |
| 603 James, the long hipped house | 183.12, −632.29, 192.72, −616.65, and to 198.89 | eave 7.1, ridge 9.4 |
| 512 James | 108.51, −590.01, 118.73, −584.64 | floor −8.4, eave −5.1, ridge −2.1 |
| 514 James | 124.81, −591.41, 131.06, −584.15 | floor −6.5, eave −0.6, top 1.5 |
| 516 James | 136.40, −591.51, 142.15, −584.13 | floor −5.5, eave 0.5, top 2.7 |
| 618 Fifth | 89.79, −545.18, 98.69, −538.85 | eave 1.6 |
| 616 Fifth | 97.99, −554.01, 108.69, −548.50 | eave −3.0, ridge −0.8 |
| 622 Fifth | 87.07, −529.94, 96.30, −522.88 | eave 5.4 |
| 617 Fifth, with its lean-to | 51.90, −548.10, 61.70, −537.60 | floor −5.1, eave 1.8, ridge 5.1 |
| 517 Cherry | 114.50, −533.10, 120.95, −522.40 | eaves 2.6 and 4.0, ridges 5.9 and 7.0 |
| 515 Cherry | 126.01, −531.02, 133.30, −522.53 | foot −0.9, eave 1.1, ridge 3.9 |
| 614 Sixth | 188.52, −553.10, 196.48, −547.65 | eave 4.5, ridge 6.7 |
| Sixth and Cherry | 184.88, −529.26, 198.59, −521.66 | eave 7.0 |
| 704 Fifth | from the map | foot 4.0, eave 9.5, ridge 13.0 |
| 722 Fifth | from the map | foot 5.5, eave 13.4 |
| 712 Sixth | 187.0, −462.0, 195.9, −456.3 | foot 4.2, eave 8.4 |

## Between Fifth and Third, and up to Madison

From 300 m on the two cameras are too close together to give a distance, 10 m apart. The place of these houses is the map's. The pictures give the heights, the roofs, the wings and the tone, read on walls that the map fixes. A height is good to about 0.3 m at 300 m and 0.5 m at 500 m.

| House | Place | Heights | Shape |
|---|---|---|---|
| 716 Sixth, FH0326 | 191.1, −450.7 | floor 6.7, eave 10.9, ridge 13.4 | white gable, dark wing at the rear |
| 715 Sixth, FH0267 | 151.2, −452.2 | floor 8.2, eave 12.2, ridge 15.3 | white gable with a wing |
| 519 Columbia, FH0258 | 144.3, −434.0 | floor 9.6, eave 14.1, ridge 17.0 | white, one and a half storeys |
| 523 Columbia, FH0260 | 158.5, −433.5 | floor 9.8, eave 14.3, ridge 18.3 | white, steep gable |
| The square house above Sixth, FH0305 | 206.3, −402.3 | floor 10.2, eave 17.1, ridge 20.1 | white, two storeys, hipped, two windows to a floor |
| FH0331 | 213.1, −459.5 | floor 8.0, eave 10.5, ridge 12.5 | low, hipped, weathered |
| FH0328, FH0309, FH0311 | 228 to 215, −451 to −431 | eaves 13.7, 13.4 and 12.2 | small and white |
| FH0300 and its shed | 229.7, −400.2 | floor 12.0, eave 15.0, ridge 17.2 | white gable |
| FH0122, left of the Central School | 199.0, −350.4 | floor 19.2, eave 26.2, ridge 28.5 | two storeys, a porch on both floors in the south-west corner, a gable with a bay beside it, a low hipped wing to the east |
| FH0119, its outhouse | 218.2, −349.5 | floor 18.6, eave 22.3 | hipped |
| 706 and 708 Fourth, FH0231 | −1.9, −470.6 | floor −10.2, eave −3.2 | dark, two storeys |
| Colman house, FH0265 | 12.2, −444.5 | floor −8.6, eave 1.0, tower eave 5.0 | brown, with a tower |
| 316 and 318 Marion, FH0018 | −57.7, −300.7 | floor −12.5, eave −6.9 | white, two storeys, hipped |
| FH0062 | 146.8, −304.0 | floor 11.6, eave 17.1, ridge 19.5 | gable, two storeys |
| 521 Madison, UN0834 | 152.1, −249.6 | floor 11.2, eave 16.4, ridge 19.8 | white gable |

The records on this ground, from Seventh to Third and from James to Madison, sorted by what the two pictures say of them:

| Distance from the camera | Under 300 m | 300 to 530 m | Together |
|---|---|---|---|
| Measured | 29 | 17 | 46 |
| Models of their own already, the church and the Central School | 0 | 2 | 2 |
| Seen but not measurable | 3 | 9 | 12 |
| Not there yet when the picture was taken | 2 | 6 | 8 |
| Hidden behind houses, trees and the edge of the hill, or outside the picture | 16 | 48 | 64 |
| All | 50 | 82 | 132 |

*Seen but not measurable*: 812 to 816 Third (VT0005, VT0006), a dark roof with a small dormer before the church, whose distance is not known. A white house of two storeys whose eave is near −3.5, which is FH0006 or FH0012; the two stand north of Marion and are not in the table. FH0041, FH0057, FH0059, FH0061, FH0071 and UN0830, of which a piece of roof or wall shows and fits the record. FH0263 behind its board wall, FH0318 behind the house before it, and FH0519 and FH0523 over the roof of 511 Seventh. Of these the pictures give only an upper limit.

*Not there yet*: these are on the map of April 1888, and a picture shows open ground in their place: 610 James (YT0040), FH0252, FH0286, FH0289, FH0297, FH0306 and FH0512 in CM, and 809 Seventh (FH0292) in CE. Their dates follow the pictures.

Eleven models of their own are in `src/later/landmarks/yesler-terrace-1888.js`: 622 Jefferson and its shed, 507½ and 511 Seventh, the cottage on the alley, 516 Sixth, 600 Jefferson, 603, 512, 514 and 516 James. The others are measured fields of their records.

Four things near the camera stand in the pictures and on no map, and have records VT0001 to VT0004: the shed behind 622 Jefferson, a house on Sixth north of Cherry whose distance is known to about 10 m, an outhouse behind 616 Fifth, and a hut on James at Sixth that only CE has.

CZ of 1891 had 512, 514 and 516 James from the other side. Its ridges and eaves agree with these within half a metre. It has the shape of 617 Fifth as well, which was first drawn as one dark gable. Its south wall is white, and the east end stood in the shade.

CC, from the King Street wharf, reads the ridge of 616 Fifth 1.7 m higher than it is here, at about 0.9 in place of −0.8. The lower height stays. In CM and in CE the ridge lies against the white wall of 618 Fifth, a few metres behind it, and the lower windows of that wall are clear above it. Raised by 1.7 m it would cover them. The ends of the ridge are within 4 pixels in both. CM and CE stand about 240 m away, CC 840 m, where the difference is only 6 pixels. Why CC has the peak higher is not known. The gable read there may be another one.

## What changed between the two

* **514 and 516 James** go up in CM, with lumber before them. CE has an empty lot there.
* **512 James** has a row of arched openings on the street in CE. In CM it has a steep gable and carved boards.
* The small houses of 1878 on this ground (S165, S1315, S1316, S1318, S1319 and S1398) are gone or built over in CE. The house at 511 Seventh, YT0187, keeps the walls of S165 and is longer.
* The hut on James at Sixth is gone in CM.
* Some houses and sheds are on the map of April 1888, and in neither picture, though their ground is in plain view. Their records start in 1888.

## The ground

James Street stands on braced posts along its south side between Fifth and Sixth, with a rail on top, and falls there about a metre below a straight grade. The plank street begins above the lots, which drop away to the south.

The yards from Seventh to Sixth and from Sixth to Fifth have heights read at the feet of the houses, the fences and the stable (`data/later/ground/yards-yesler-terrace-1888.json`). The file has the picket fences, the boards along the lane, the orchard, the poles on James and the bare ground before the fence. The root pile, the logs and the stone in front stand with the model of 622 Jefferson.

`data/later/ground` can now say from where to where a street stands on posts, and how coarse a yard is drawn. Without these the view from Fourth and Yesler would have passed the limit of 1.5 million triangles. It is at the limit now, and `main` was too.

Sixth Street was no street between Cherry and Marion in either picture. A pale track climbs there, on the raw slope. The graded street starts in late 1888, before CX of 1890 shows it. Columbia Street is cut into the slope above Sixth: a level shelf at 10.4 with a pale face behind it, beside the square house. The corners of 1893 are printed at the same height.

## What is guessed

The walls that face away from the camera. All colours but light and dark. The insides of the yards behind houses. The depth of the house on Sixth north of Cherry. The kind of each tree. The start of James Street above Sixth and of the yards, which only have to be there by 1885.

## What is open

* The orchard is in leaf in the scene. In CM it is bare, and the model has no bare trees. They hide the hut and the low roofs behind.
* The wagon on James Street and the small roofs beside the alley north of James are left out.
* Fifth Street between Cherry and Columbia has the heights printed in 1893, −2.6 at Cherry and −7.2 at Columbia. The yards beside it stand up to 8 m higher in CM, so there is a steep bank. The map of 1888 prints no height on Fifth, and neither picture shows the surface of the street. CX shows a high bank there in late 1890. Whether the street was cut before 1888 stays open.
* The spire of the Methodist church is drawn finished, without the scaffold of CM.
* **The house left of the Central School** is FH0122 on Sixth. An earlier version of this chapter called it 605 Spring. That house (UN0731) stands beyond the school.
* **812 to 814 Third** has two storeys on the map of 1888 and three in 1893. It is two records now, VT0005 until it was raised, about 1889, and FH0185 after that. 816 Third is VT0006 and then FH0027 in the same way. The heights of the older pair are a guess.
* **CX of late 1890** has a hipped house of two storeys on Columbia. It is 722 Fifth (FH0259). 519 Columbia (FH0258) has one and a half storeys in CM.
* Marion Street above Fifth stands on a tall wall of boards in the scene, because the street has its heights of 1893. Both pictures have a dark slope of earth there, and no wall. The older height of the street is not known.
* **Two gables in CE** stand between the house of 511 Seventh and the roof of 603 James. The left one, over a veranda roof, looks like S1397 of 1878, about three metres west of where it is drawn. It was not moved, since its place comes from other pictures.
* A pale building in CE left of 716 Sixth, at 1218 to 1268 across and 728 to 755 down, is on no map. It is taken for the shed S1346, which stands there on the print of 1878, and it is gone in CM.
* A white building with a hipped roof in CM, at 1236 to 1288 across and 268 to 286 down, is as wide as a large house beyond Madison. It has no record that fits.

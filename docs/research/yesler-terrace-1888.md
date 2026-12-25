# From Seventh and Jefferson down to Fifth · CM and CE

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

Eleven models of their own are in `src/later/landmarks/yesler-terrace-1888.js`: 622 Jefferson and its shed, 507½ and 511 Seventh, the cottage on the alley, 516 Sixth, 600 Jefferson, 603, 512, 514 and 516 James. The others are measured fields of their records.

Four things stand in the pictures and on no map, and have records VT0001 to VT0004: the shed behind 622 Jefferson, a house on Sixth north of Cherry whose distance is known to about 10 m, an outhouse behind 616 Fifth, and a hut on James at Sixth that only CE has.

CZ of 1891 had 512, 514 and 516 James from the other side. Its ridges and eaves agree with these within half a metre. It has the shape of 617 Fifth as well, which was first drawn as one dark gable. Its south wall is white, and the east end stood in the shade.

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

## What is guessed

The walls that face away from the camera. All colours but light and dark. The insides of the yards behind houses. The depth of the house on Sixth north of Cherry. The kind of each tree. The start of James Street above Sixth and of the yards, which only have to be there by 1885.

## What is open

* The orchard is in leaf in the walk. In CM it is bare, and the model has no bare trees. They hide the hut and the low roofs behind.
* The wagon on James Street and the small roofs beside the alley north of James are left out.
* Fifth Street between Cherry and Columbia has the heights printed in 1893. The yards beside it stand up to 8 m higher in CM, so there is a steep bank. The street was perhaps cut later.
* The spire of the Methodist church is drawn finished, without the scaffold of CM.
* 605 Spring, beside the Central School, is shorter in CM and has a porch of two storeys at its west end and a low wing behind.
* 812 to 814 Third (FH0185) is drawn with the three storeys of 1893. The map of 1888 has two, and CM shows only low roofs there, before the foot of the church. The record needs an earlier, lower house.

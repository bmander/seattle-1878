# Houses below the Central School

The ground is the slope between Madison and Seneca Street from Sixth Street to beyond Seventh, in 1887.

David Judkins stood in the tower of the wooden Central School and looked north (photograph BY). The school was in use from May 1883 to April 1888 and the trees are in leaf. Paul Dorpat thinks 1887 most likely, and the scene opens BY at 1887.5.

## Camera

BY had been solved from far points, and its eye fell on the south side of the tower. `seattle/fits/fit_valley.py` solves it again from corners of houses on the Sanborn map of 1888 and from the hills. It now stands at (210.9, −274.0, 39.65), in the north opening of the tower. The correction is in `data/cameras.json`. The scene clears the first 4.8 m in front of it, which takes away the louvres and the wall but leaves the crest of the north gable, as in the scan.

## Ground

Heights read in BY at the feet of houses, fences and poles are in `data/grades.json` with the year 1887. Seventh Street lay about 1.4 m lower at Spring Street than the corner printed on the sheet of 1893. The street therefore has two records, one for BY and one for the raised street. The year of the work is not known.

## Houses

Elevations are in metres of the model.

| House | Record | Floor | Eave | Ridge |
|---|---|---|---|---|
| 605 Spring | UN0731 | 16.95 | 24.75 | 26.7 |
| Its stable on the alley | UN0742 | 17.35 | 22.75 | 23.7 |
| 614 Madison | UN0757 | 18.75 | 22.65 | 25.65 |
| 1005 1/2 Seventh | UN0751 | 18.15 | 22.3 | 24.3 |
| 615 Spring | UN0730 | 16.75 | 21.6 | 23.45 |
| 614 Spring | UN0592 | 14.25 | 17.6 | 19.25 |
| 704 Spring | UN0596 | 12.4 | 14.75 | 16.3 |
| 1104 to 1110 Seventh | UN0593, UN0582 | 11.65, 11.4 | 15.4, 15.15 | 17.35, 17.1 |
| Seventh near Seneca, later a kindergarten | UN0571 | 10.3 | 13.3 | 16.8 |
| 724 Seneca | UN0599 | 9.1 | 15.25 | 16.6 |
| 714 Seneca | UN0556 | 4.75 | 5.95 | 8.65 |
| 1208 Seventh | UN0552 | 3.3 | 7.4 | 10.05 |

The plans are those of the map of 1888. BY gives the south and west sides. The north and east sides are guesses wherever `src/later/landmarks/below-the-school.js` gives them ordinary windows.

The map draws the kitchen of 614 Madison to the west of the house. In BY its pale roof falls to the alley, and a tree hides the rest.

Three sheds that BY shows are not on the map of 1888: UN0901 on the alley, UN0903 with a white roof on Seventh Street and UN0904, a hut of loose boards in the garden.

## Older houses

S1361 of the model of 1878 is gone in BY. S1280 and S1360 stood where 1108 Seventh and 615 Spring stand. Both may be the same houses, altered. The records of 1888 take over from them.

## Yards

`data/later/ground/yards-school.json` has the fences, the poles on Seventh Street and the trees. Their places and heights come from BY. How long each stood is a guess. Of the bushes the picture gives where they grew, not how many there were.

## Open

- Clothes posts and a trellis stand in the garden of 614 Madison.

## The pale roof at Sixth and University

BY has a pale roof at u 187 to 217, v 300 to 331. It bears on the date of the picture.

- Its right edge fits 601 University (UN0419) to about 4 pixels and misses 1208 Sixth (UN0551) by about 30.
- If it is 601 University, then 1208 Sixth and the house south of it (UN0559) were not there yet. They would hide it. CN, of March 1887 at the latest, shows both at their places on the map. BY would then be older than CN.
- A light line at u 218 to 240, v 302 lies where the ridge of 1208 Sixth should be, with a tree below it. So the house may be there after all.

The church and eight houses on Dexter that are on the map of April 1888 and not in BY fit either answer. The library says about 1885, Dorpat 1887. The scene keeps 1887.5, with 1883.6 and 1887.85 as the bounds. A better scan could settle it.

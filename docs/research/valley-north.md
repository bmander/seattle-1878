# The valley north of Pike Street in photograph BY

BY looks north from the tower of the Central School in the summer of 1887. These notes are about its far half: the ground from Pike Street to Lake Union, Queen Anne Hill and the far shore. Positions u and v are pixels of the scan, 1400 wide. Positions x and y are metres of the walk.

## What is seen

- The flat between Pike Street and the lake is open. There are houses, fences, stumps and brush, and no belt of firs.
- The south slope of Queen Anne Hill is open below a dark crest. CE, of about 1885, shows the slope pale under a dark crest too.
- On the foot of Capitol Hill, right of u 1000, logs and brush lie between a few firs and dead trunks. CT, of about 1892, still has dead trunks and single firs on that side.
- Four like cottages stand in a row at u 300 to 360, v 250 to 262, each with its gable to the south. The map of April 1888 has nothing there. They are DE0872 to DE0875. A low white house to the right of them, also not on the map, is DE0876.
- Eight houses on Dexter Avenue near y 1500 are on the map of April 1888 and not in BY. BY has no long church roof where the German church (DE0552) stands.
- The mill at the lake sends up smoke near u 825, v 180. The Western Mill of 1882 (LU1157) stands at u 816 to 819, v 177 in the model.

The camera is good here. The light road of Eighth Street lies at x 388 from y 165 to 470, and ground heights agree with the corner heights of the map within about 1.4 m.

## What is a guess

- The years in which the wood was cleared: 1884.5 on the flat and on Queen Anne Hill, 1885.5 below Capitol Hill. The bound is only that it was done by the summer of 1887.
- The east edge of the clearing on Capitol Hill.
- The distance of single firs and of the four cottages, from the ground at their foot. The depth of the cottages and both their years.

## The edge of the map of 1888

The map of April 1888 ends near Eighth Street and near Stewart Street. Many records beyond its paper had April 1888 as the earliest year, as if the map showed bare ground there. 101 of them, in the lists for Denny, Lake Union, Queen Anne and Belltown, now start from 1878.42 and say so. Five more are in capitol-hill.json and are not changed: CA0128, CA0171, CA0174, CA0189 and CA0228. Ground south of y 255 was not looked at. The rule is `covered()` in `seattle/later.py`, which counts ground up to about 30 m past the edge of a sheet.

## What is open

- The date. If houses on the map of April 1888 are missing in BY, the picture may be a good while older than that map. It could be from before 1887.
- The large houses at u 779 to 823, v 190 to 201. DE0295 and DE0299 are near and do not fit well.
- The house on the shore at u 791 to 801, v 178. LU0970 is at the place and has another size.
- The hipped house at u 326 to 347, v 272 to 286: DE0815 or DE0675. The white front at u 354 to 380, v 272 to 286: DE0818 or DE0677.
- The long low house at u 1095 to 1124 may be DE0489.
- The houses at u 995 to 1046, v 232 to 251 and at u 1112 to 1125, v 244 fall south of Pike Street in the ground plan.
- The long fences at u 440 to 560, v 160 to 195 are not built.
- A light walk climbs from (240, 230) to (175, 190), and tracks cross Queen Anne Hill at u 0 to 60, v 130 to 280. They have no record. They belong in streets.json.
- The smoke of the Western Mill is not drawn.
- The tip of the west shore is at (873, 170) in the scan, about x 1295, y 2710. The model has it at (861, 164), about x 1419, y 3127. Between u 750 and 830 the shore of the scan is about 100 to 260 m nearer. The far shore at v 157.5 is about x 1782, y 3505. The crest of Queen Anne Hill and the far hills agree.
- The wood on the east shoulder of Queen Anne Hill, u 700 to 830, is lower and thinner in the model than in the scan.

BG, BU, BZ, CI and CL look away from this ground. CB and CN have only sky or treetops where it would be. BD and BF, of the early 1890s, show the flat fully open.

## Dead trunks to add

These fourteen trunks are measured in BY. They are not in yards-north.json yet, because `src/later/ground/mesh.js` stops on the sort `snag`: it calls `cos` and `sin` without `Math`. Once that is mended this line can go in.

```json
{"id": "G-north-snags", "name": "Dead trunks north of Pike Street", "kind": "plants", "sort": "snag", "at": [[403.4, 143.8, 41.1, 0.6], [434.3, 195.6, 28.4, 0.5], [487.9, 246.9, 26.6, 0.6], [439.1, 193.2, 6.2], [442.1, 180.6, 7.2], [864.6, 1053.8, 20.9], [888.2, 985.4, 20.0], [650.8, 476.6, 31.7, 1.1], [654.7, 439.2, 21.2], [550.6, 244.6, 33.6, 0.7], [980.4, 907.5, 36.1], [1053.8, 942.5, 38.3], [593.9, 275.7, 9.1], [369.4, -46.8, 4.1, 0.8]], "built": [null, 1887.85], "start": 1878, "gone": [1883.6, null], "end": 1891, "why": "BY shows these trunks without boughs against the lake and the far shore.", "sources": ["photograph BY"], "guessed": "the depth of each, from the ground at its foot, and both years"}
```

The firs and low trees that are in the file have another effect. `test/check-ground.mjs`, line 91, counts every yard record with a kind above 3 as a fence, and plants of records have the kinds 10 to 14. It stops with "48 !== 2". With `kind > 3 && kind < 10` the check passes.

## Lists for seen.json

BY, there: DE0258, DE0575, DE0713, DE0835, DE0836, DE0872, DE0873, DE0874, DE0875, DE0876, LU0062, LU0114, LU0136, LU0956

BY, not yet: DE0002, DE0003, DE0007, DE0008, DE0011, DE0017, DE0093, DE0094, DE0097, DE0099, DE0100, DE0103, DE0106, DE0208, DE0211, DE0218, DE0366, DE0552, DE0599, DE0813, DE0814, LU0568, LU0573, LU0574, LU0577, LU0583, LU0587, LU0599, LU0771, LU0780, LU0794, LU0917, LU0920, LU1029, LU1032, LU1033, LU1034, LU1035, LU1036, LU1037, LU1039, LU1042, LU1045, LU1049, LU1050, LU1051, LU1054, LU1055, LU1056, LU1057, LU1059, LU1062, LU1063, LU1064, LU1136, LU1139, LU1190, UN0148

UN0148 is in the second list only. Its record is in university.json and was not changed.

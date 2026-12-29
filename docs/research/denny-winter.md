# Pike and Pine from Denny Hill, winter of 1886

CN looks south-east from Denny Hill over Third, Fourth and Fifth to First Hill. CB looks south by south-east from the lots west of Fifth, north of Olive, over a barn and a white house to First Hill. Both show the houses on Pike between Fourth and Sixth, CN from the west and CB from the north. This page has the cameras, the houses that were measured, and what is still a guess. Open `?photo=CN&split=1` or `?photo=CB&split=1` to compare.

## The cameras

The first cameras came from marks that are mostly far away. In CN the houses in front stood 5 to 8 px too far right, and in CB up to 35 px. CB had also been raised by 3.2 m to clear the ground of the scene. `python3 -m seattle.fits.fit_denny_winter` solves both again, with the corners of eleven buildings on the Sanborn map of 1888 beside the old marks. A height that both photographs see has to be the same in both.

| Photograph | Camera, east, north, height | Field | Corners in the fit | Corners held back |
|---|---|---|---|---|
| CN | -159.1, 559.0, 22.4 m | 40.3° | 1.0 px | 1.2 px, worst 2.0 |
| CB | 42.2, 675.1, -8.4 m | 35.7° | 2.7 px, worst 5.6 | 2.1 px |

CN is 1032 px wide and CB 1000 px. Paul Dorpat published an enlargement of the middle of CN. The columns between 145 and 400 are read in it. It is not in this repository.

## The houses

Each house stands on its plan on the map of 1888 or 1884. A pixel on a wall of that plan gives a height, or the place of a window. `python3 -m seattle.fits.houses_denny_winter` has the marks of the houses south of Pike and writes their records and shapes. The other models are in `src/later/landmarks/denny-winter.js`.

| Record | House | Replaces | Guessed |
|---|---|---|---|
| VG0001 | House at 418 Pike | PK0538, S1207 | the south and east sides, the chimney, and the year of the galleries |
| VG0002 | Stable at 418 Pike | PK0533 | the south and east sides, and the start |
| VG0003 | Outhouse at 418 Pike | PK0536 | the south and east sides, the door, and the start |
| VG0004 | House at 1510 Fifth | DE0782, S1205 | the south and east sides, and the depth between the gable and the low room |
| VG0005 | House at 1516 Fifth | DE0663, S1206 | the south and east sides, the porch and all windows |
| VG0006 | Cottage on the alley between Fourth and Fifth | PK0315, S1204 | the south and east sides |
| VG0007 | Store and hall, 425 Pike | UN0039, S1216 | the shop windows, the back, the east side, the colours of the front and the start |
| VG0008 | Dwelling, 501 Pike | UN0043 | the back and the east side, and the start |
| VG0009 | Dwelling, 503 Pike | UN0042 | the back and the east side, and the start |
| VG0010 | Dwelling, 505 Pike | UN0044 | the back and the east side, and the start |
| VG0012 | House at 1614 Fifth | DE0527 | the south and east sides, the door and the start |
| VG0013 | Barn at Fifth and Stewart | DE0520 | the south and east sides, the west doors and the start |
| VG0014 | Little barn on the lane | new | the distance, to about 8 m, the back, and all years |
| VG0015 | House at 401 Pike | UN0036 | the south and east sides, and the start |
| VG0016 | House at 1426 Fourth | UN0065 | the south and east sides, the porch and the start |
| VG0017 | Store and bakery on Pike | UN0032, UN0033 | what the boards said, the shop windows, the back and the start |
| VG0018 | House on the alley south of Pike | UN0062, S1217 | the south and east sides, and the start |
| VG0019 | House at 1425 Fifth | UN0081 | the lower floor, the south and east sides, and the start |
| VG0020 | Shed on the alley south of Pike | UN0051 | the roof, the back and the start |
| VG0021 | High shed on the alley south of Pike | UN0084 | the roof, the back and the start |
| VG0022 | House at 412 Union | UN0225, S1218 | the front, the lower floor and the start |
| VG0023 | House at 406 Union | UN0230, UN0235 | the front, the lower floor and the start |
| VG0024 | House at 404 Union | UN0228, UN0232 | the front, the lower floor and the start |
| VG0025 | House at 414 Union | UN0226 | the front, the east side and the start |
| VG0026 | House at 416 Union | UN0229 | all below the eaves, and the start |
| VG0027 | House behind 1409 Fifth | UN0213, S1221 | the south and east sides, and the start |
| VG0028 | House at 1409 Fifth | UN0216 | all sides but the west gable, and the start |
| VG0029 | House at 1413 Fifth | UN0208 | all sides but the west gable, and the start |
| VG0030 | House at 1415 Fifth | UN0202 | the walls, and the start |
| VG0031 | Grey shed south of 1425 Fifth | new | how far away it stood, its length, and the years |
| VG0032 | Stable on Fourth | UN0164 | the roof, the doors and the start |
| VG0033 | House on the alley west of Sixth | DE0783, S1211 | all but the north side of the roofs, and the start |
| VG0034 | House behind 1518 Fifth | DE0661, S1208 | the rest of the house, and the start |
| VG0035 | House at Fifth and Pine | DE0644 | the walls, and the start |
| VG0036 | North School, an engine house | PK0233, S691 | the height, which CN only gives a limit for, the north side and the ends |
| VG0037 | Rail fence before the camera of CB | new | how it goes on to both sides, and the years |
| VG0038 | Tent on Pike | new | how far behind Pike it stood, its length, and the years |
| VG0039 | Stable on the alley north of Pike | new | the back, the doors and the years |
| VG0040 | House at 1425 Sixth | UN0072 | the low rooms behind, the porch, the south and east sides, and the start |
| VG0041 | House at 1422 Sixth | UN0131, S1229 | the south and east sides, and the start |
| VG0042 | House at 1424 Fifth | UN0069 | the roof, the porch, the south and east sides, and the start |
| VG0043 | House at 1420 Fifth | UN0089, S1222 | the lower part, the south and east sides, and the start |
| VG0044 | House at 1414 Fifth | UN0103, S1224 | the south and east sides, and the start |
| VG0045 | House at 1412 Fifth | UN0206, S1223 | the lower floor, the south and east sides, and the start |
| VG0046 | House at Pike and Sixth | UN0106 | the south and east sides, and the start |
| VG0047 | House at 1418 Sixth | UN0254, S1230 | all but the west gable, and the start |
| VG0048 | Stable behind 1425 Sixth | UN0079 | the south and east sides, and the start |
| VG0049 | 1512 Fifth | DE0777, S1209 | the porch, the south and east sides, and the start |

The start of most of them is a guess too. Neither photograph has an earlier one of the same ground beside it, except the plates of Watkins of 1882, which show 418 Pike, 1510 and 1516 Fifth and the cottage on the alley.

### Two houses that both photographs measure

1425 Sixth and the house at Pike and Sixth are seen in CN and in CB. The north-west corner of 1425 Sixth comes out 1.6 m from the map, and its eaves at the same height to 0.3 m. The house at Pike and Sixth was measured in CB alone. Its gable then fell within 1.5 px of a gable that CN has between the trees. These two test the cameras at 420 m, far behind the marks that were fitted.

517 Pike (UN0048) is on the map of 1888 between them. It would cover 1425 Sixth in both photographs, so it was not built yet. The houses UN0355, UN0357 and UN0359 are not in CN either.

## Houses that belong to other parts

CN also shows houses that other parts of the work of December 2026 have on their lists: 1509 Fourth, 316 Pike, 315 and 317 Pike, 1528 Third, the cottage behind 1535 Fourth and 402 Union. They are measured with the same camera. `python3 -m seattle.fits.houses_denny_winter --offers` prints a record and a shape for each.

UN0045, the fourth house of the row on Pike, is on the list of the Central School. It has the shape of its neighbours in both photographs, and the model `denny-winter-pike-row` fits it.

The planing mill of Littell and Smythe (PK0267) is on the map of 1888 and not in CN. A long house with a dark hipped roof, 1528 Third, is seen where the mill would hide it. The scene still has the mill from 1884.6 on.

## The ground

`python3 -m seattle.fits.ground_denny_winter` lays one surface through the feet of the houses and the heights that the maps print at the corners. The old terrain was up to 4 m too high south of Pike and beside the camera of CB. CB shows the lots north of Olive before any grading, with brush and a rail fence where the streets of the maps run. Those streets, and the yard along Fifth, now begin in 1887.2 or 1887.3.

A street of the later town took its height from the old terrain where a yard with measured heights lies on it. Pike stood 3.8 m too high for that reason. `src/later/ground/plan.js` now takes the measured surface.

CN has brush and no house on the block between Fourth and Fifth north of the alley cottage. S1200 and S1201, which Glover draws there, are gone by then, and the four houses of the map of 1888 are not built yet. CB has brush where the map of 1888 has five small houses and sheds east and west of 1614 Fifth. North of Pike between Sixth and Seventh CB has open grass, so the sheds of the later maps there begin after it.

The fences on Pike, Fourth and the alleys, the rail fence before CB, the brush and the poles stand where a photograph has them. The trees on the slope before CN are different: their upper edge is measured, the single trees are not.

Sixth north of Pike was not a street yet in CB. Pale walks run through grass there, and Pine east of Fifth has a board fence and brush on its line. The street of the map of 1888 begins in 1887.3 in the scene. The little barn on the lane (VG0014) now stands 3.7 m farther east, where the edges of its roof and walls fit CB.

## Open

- CN may be older than 1886. The work on U found that CN and U fit one homography to 0.6 px, so CN looks like the left plate of the same panorama, of about 1884.8. This has not been checked here. The dates that rest on CN would move with it, among them the ends of S1202, S1219 and S1220.
- CB shows closed dark brush before the houses, pale broad stumps, cart tracks at both lower corners and dark trees at its left edge. The scene has open brush, dark thin stumps, no tracks and few trees there.
- The low house south of Pine (PK0296) shows its roof in CB, with the eave near -21.3. The ground of the scene lies only 1 m lower there, so it has no model of its own yet.
- A thin gap in the ground can still be seen from CB at Sixth and Pike.
- The two photographs have no exact date. CN was taken between 1885.2 and 1887.2 and CB between 1884.6 and 1887.85.
- The North School (VG0036, S691) stands on Third and Pine until the 1890s, but CN has only dark growth where its roof should be. Its lot is now at -11.5, the highest that lets the growth hide it, and its west end stands against the hill. The maps print lower figures at the corner, but Pine and Third were cut down there about 1889. Neither its height nor its look comes from CN.
- The barn UN0096 is not in CN. The grey boards at its place are a high fence farther away.
- How far behind Pike the tent of CB stood is not known. It could be 10 m nearer or farther.
- BV and AA keep their cameras.

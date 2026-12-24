# The edges of the valley in photograph BY

BY looks from the tower of the Central School in the summer of 1887. This note
covers its right edge (Seventh to Eighth, Madison to Seneca) and its left edge
(Fifth and Sixth, Spring to Union). CL, CB, CE and CN show other sides of the
same houses. Heights are elevations in metres.

## Cameras

`seattle/fits/fit_valley_others.py` checks the cameras against the map of 1888.

- CL, CN, CE, CM and CI are right as they are. A new fit moves CL by less than
  a pixel.
- CB, BZ and CT are off because of their `lift`. These entries bring them back:
  - BZ: move [0, 0, -1.4]. It then needs `near` 30.
  - CT: move [0, 0, -6.2].
  - CB: move [-1.0363, 2.1172, -3.5318], turn [0.000709, 0.002044, 0.008763],
    lens 0.008391. The camera is then 2.4 m under the ground of the walk.
- The three stay as they are on the page for now. The ground under them on Denny
  Hill would have to change first. The entries are for measuring only.

## Measured heights

| House | Record | Photograph | Eave | Ridge | Foot |
|---|---|---|---|---|---|
| 1114 Sixth, front | UN0574 | BY | 17.5 | 20.6 | |
| 1114 Sixth, wing | UN0574 | BY | 15.9 | 17.3 | 13.7 |
| 714 Spring | UN0595 | BY | 15.4 | 18.3 | 13.0 |
| House | UN0562 | BY | 14.4 | 16.7 | |
| Shed | UN0881 | BY | 13.9 | 15.5 | |
| 1211 Sixth | UN0490 | CB, CN | 11.4 to 11.6 | 14.2 | |
| 1208 Sixth | UN0551 | CB, CN | 9.7 to 10.0 | 12.5 to 12.7 | 7.2 |
| House | UN0559 | CN | 12.0 | 15.1 | 9.2 |
| 601 and 605 University | UN0419, UN0420 | CB, CN | 8.4 to 8.6 | | |
| 1408 Fifth | UN0238 | CB, CN | -5.2 | -2.3 to -2.6 | |
| 420 Union | UN0231 | CB, CN | -4.5 | -2.7 | |
| 513 Union | UN0241 | CB, CN | -4.3 | | |
| 523 Union | UN0242 | CB, CN | -5.1 | | |
| 722 Madison | UN0776 | CL | 28.4 | 30.0 to 30.2 | 20.6 |
| 717 Madison | FH0083 | CL | 27.7 | 29.7 | |
| 721 Madison | FH0126 | CL | 26.7 | 28.6 | |
| 723 Madison | FH0127 | CL | 27.0 | 28.9 | |
| 1013 Eighth | UN0772 | CL | 24.1 to 24.7 | 27.4 | |
| 1006 Seventh | UN0755 | CL | 22.0 | 25.5 | |

The top of the large fir at (200, -120) is at 30.4. It is 16.4 m tall. BY, CL,
CN and CB agree on its place.

## What is seen

- 714 Spring stands where the map of 1888 has it, about 3 m north of the plan
  of 1893. BY ends in the middle of its front.
- 717, 721 and 723 Madison end about 4 m short of the plan of 1893. Their rear
  parts are taken as later wings.
- The empty lot at the south-east corner of Seventh and Spring has a rail
  fence. 704 Spring has a board fence, shrubs, small trees and one large tree.
- The slope behind is logged, with slash and a few dead trunks.
- Seventh Street is an open bed of earth.

## What is a guess

- The years in `start` and `end`, where a record names them in `guessed`.
- Kinds of trees, and the sizes of the shrubs.
- The east half of 714 Spring, which BY does not show.
- The start of the shed UN0581 in 1888. Its ground shows only slash in BY.

## For the houses of the foreground

- The kindergarten UN0571 in CL: ridge 18.4, eave 14.8, foot 12.6. The south
  wall is long and white, with three small windows.
- 1104 to 1110 Seventh in CL: the east gables have peaks near 18.0 to 18.5 at
  y -107.3 and 17.2 to 17.7 at y -97.3. These are rough.
- 724 Seneca UN0599 in CN and CB: eave about 14.0, foot about 5.8 at the
  north-east corner. It reaches about 4 m farther north-east than its record.
- The light chimney of 704 Spring is also in CL.

## The ground of the walk

- South-east corner of Seventh and Spring: the feet of the fence are at 12.7 to
  13.1. The walk has 14.0 to 14.7. The rail fence therefore stands too high in
  the walk.
- North side of Spring at y -128.3: 11.7 to 12.0 in BY, 12.2 to 12.6 in the walk.
- Plank walk at x 316 to 321: 11.8 to 11.95 in BY, 12.7 to 12.9 in the walk.

## 1208 Sixth and the house south of it

The records UN0551 and UN0559 have `start` 1887.9, because BY shows the roof of
601 University where they would hide it. CN is older, 1885.2 to 1887.2, and
shows two houses with white gables there. Their feet, measured at the places on
the map, are at 7.2 and 9.2. That is the ground there. The small gable behind
them in CN is UN0562, with its ridge at 16.6 as in BY (16.7). CB shows two white
gables near the place of UN0559 too. So the two houses seem to stand by 1887.2,
and the pale roof in BY may be wrongly named. This is not settled.

## Open

- CB shows a broad gable from the north at 714 Spring that the model does not
  match.
- The old dwelling UN0589 is hidden behind the roof of 605 Spring.
- The cottages 1304 to 1320 Fifth (UN0353 to UN0361) seem to be the steep white
  gables in CN, but lie 11 to 17 pixels from them. They are not matched.
- The small roofs at u 0 to 120 of BY are not matched.
- The log and plank walk at u 1090 to 1230 of BY is not built.
- The walk still draws two firs in front of 724 Seneca, and the sheds UN0578
  and UN0590, where BY shows trees, slash and parts of light roofs.
- 1013 Eighth is still wider in the walk than in CL, although its rear part was
  made narrower.
- The walk draws three firs near Seventh where CL shows open ground.

## For seen.json

There:

- BY: UN0574, UN0595, UN0562, UN0567, UN0881
- CB: UN0419, UN0420, UN0490, UN0238
- CN: UN0419, UN0420, UN0490, UN0238, UN0231, UN0242, UN0241. Also UN0551 and
  UN0559, once their years are settled.
- CL: UN0776, UN0772, UN0755, FH0083, FH0126, FH0127

Not yet: none that could be told for certain.

Gone: none that could be told for certain.

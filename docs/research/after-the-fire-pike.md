# From a roof above Pike on the day of the fire, 6 June 1889

Notes on photograph CU, "The great fire". The camera looks south from a roof on the west side of
Second, half a block north of Pike. The scan has 1800 x 1118 pixels. A pixel is 1 cm on the nearest
roof, 5 cm at Concord House and 12 cm south of Union.

The plan is that of the Sanborn maps of 1888 and 1893.
`python3 -m seattle.fits.fit_after_the_fire_pike` checks the camera, and
`src/later/landmarks/after-the-fire-pike.js` has the models. The field, the light fences, the poles
and the bushes are in `data/later/ground/yards-after-the-fire-pike.json`, three board fences in
`data/later/ground/fences.json`.

## The date

The scene burns the business streets on the date 1889.43. CU opened on that very date, so Front
Street and the wharves were already gone from it. In the picture they still stand under the smoke.
CU now opens at 1889.429, just before.

## The camera

The stored camera comes from nine points of Viewfinder. I solved a second one from 21 corners of ten
houses on the maps, the north edge of Union Street and five of the nine points.

| | stored camera | second camera |
|---|---|---|
| place | -228.92, 403.91, 1.46 | -228.98, 404.05, 0.87 |
| uncertainty | | 0.34, 1.21, 0.26 m |
| lens | 47.03 degrees | 46.97, give or take 0.17 |
| corners of houses, middle and worst error | 1.1 and 17.3 px | 1.2 and 17.3 px |
| Viewfinder's points, middle and worst error | 1.9 and 5.2 px | |
| five marks held back, middle and worst error | | 4.0 and 6.8 px |
| north edge of Union | 4 to 7 px off | 1 px off |

Each house may stand about a metre off its place on the map in this fit. The worst corner is on the
nearest roof, where 17 px are 20 cm. The two cameras differ by less than the uncertainty in plan and
by 60 cm in height. So the stored one stays as it was. Heights near Union may be half a metre wrong.

## The terrace in the foreground

PK0217 is the terrace of four houses, 1513 to 1519 Second. It is not on the map of 1888. Its pale roof
fills the lower third of the picture.

- The roof steps down to the south with the street. Each part also falls about 60 cm from the front to
  the back. The first is at -3.3 at the front and -3.9 at the back, the second at -3.7 and -4.3.
- Low walls stand between the houses. Their tops are nearly level, so the roof meets them toward the
  front.
- Eight brick chimneys with a collar, 33 to 55 cm wide, and four thin iron pipes are placed to about
  20 cm. The dark strips beside the chimneys are their shadows, which fall to the east.
- A white cornice with a dark line under it runs along the rear wing.
- On the side of Second are flat roofs of bays, a little lower than the main one.

The front edge of the roof lies 3 m west of the front wall on the map. All other edges agree with
the map to half a metre. I followed the picture and do not know the reason.

Guessed: the fronts on Second with their doors, windows and steps, the backs, and the roofs of the
two southern houses, which the second wall hides.

## Heights of the other houses

In metres of the scene. The printed 100 feet is -24.5.

| record | house | eave | ridge | seen |
|---|---|---|---|---|
| PK0449 | Concord House | -13.6 | -10.9 | north side with eleven windows over eleven, roof pale at the east and dark at the west |
| PK0461 | Clayton House | -12.2 to -11.1 | flat | dark walls, pale roof that falls to the east, seven stubs of chimneys |
| PK0420 | 110 Pike | -13.75 | -10.6 | white north gable, two windows, a small entry, east wall, dark roof |
| PK0416 | 104 and 106 Pike | -12.0 | -10.0 | low gable of bare boards |
| PK0444 | saloon, 1428 Front | -15.4 | -13.7 | roof and top of the north wall |
| PK0435 | shed on the alley | -17.35 | -16.4 | dark north gable |
| PK0629 | small house behind 1410 Front | -22.3 | -21.05 | hipped roof, white north wall |
| PK0901 | rear wing of the doctor's house | -23.05 | -20.9 | white north gable with a dark band |
| PK0630 | Weed House, 1401 to 1407 Front | -16.8 | -15.95 | north end of the top floor, four openings |

All but the shed have a model of their own.

104 and 106 Pike was not finished. Its roof has boards along the ridge with open strips between
them and no shingles. The wall below has openings without sashes. It ends 6 m short of the house of
1893. So it went up in the spring of 1889, and the record says so.

On the roof of Clayton House something white and about 2 m high stands at the south-east corner. The
model has a box there. It may also be a part of a building behind it.

The posts at the east end of Concord House are those of an outside stair. The map writes such a stair
at the south side. The model puts landings and flights between the posts, and that is a guess.

## The ground

- The block between the alley and Second is grass from Pike to Union. Nothing stands in it. So the
  sheds PK0617 and PK0619, the stores PK0625 and the foundry PK0626 came after the fire.
- A dark board fence runs down the alley side of the field. A tall white one closes the yard of
  Concord House toward Pike and turns grey at the alley.
- In that yard tall bushes, some in flower, reach the lower windows.
- The nearest pole on Second has three long arms. Its foot is behind the roof. I took its distance from
  the length of the arms, as 2.7 m.
- 1326 Second (PK0921) and the old house at the corner of Union (S846) still stand. PK0399 and PK0406,
  behind 110 Pike on the map of 1893, are not there yet.

## Open

- The pale roof beside 110 Pike is the old cottage S279. It has an iron pipe, and the model gives it a
  dark roof with a brick chimney.
- The barn on Second south of Union (S261) has a white north wall and a pale roof here. The model of
  1878 paints it brown under a dark roof.
- The chimney on the Savery residence (PK0415) is white here and red in its model.
- A wing of 1412 to 1416 Front (PK0616) hides half of the small house PK0629 in the model. In the picture
  only a low lean-to is there.
- The model has regular rows of poles on Second beside those of the pictures. CU shows fewer.
- A cart, a wagon and some people are on Second. They are not in the model.

## Another picture of the corner

The University of Washington has the front of the Seattle Hardware Co. "in temporary quarters at
Second Avenue and Pike Street after the fire" ([Seattle collection,
1523](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/1523)). On the back
stands "2nd and Pike. July 1889 - Aug 1891". A broad gable of boards has three windows above, a wide
sliding door at the right and a sign that reads "Pike St." at the left corner. These match the
front of the horse car stable (PK0417) in photograph CJ. So the stable most likely became the hardware
store. The picture is not in the scene yet.

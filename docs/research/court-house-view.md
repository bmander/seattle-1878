# The streets below the court house · CZ

[Compare the photograph](http://127.0.0.1:3000/?photo=CZ). Frank La Roche took it from the new court house on Seventh Street, looking west down James and Jefferson to the business streets and the bay. It is his number 1019, "Seattle from Courthouse".

## The camera

The camera had been fitted to nine marks, none of them nearer than 200 m. They left the houses just below it 5 to 10 pixels out of place. `seattle/fits/fit_courthouse.py` fits it to 25 corners of houses on the Sanborn map of 1893 as well, from Fifth to Sixth along James and Jefferson. Only the place across the picture is used for these, since the map has no heights.

`python3 -m seattle.fits.fit_courthouse --write` puts the pose into `data/later/captions.json` and `data/later/photographs.json`.

CM looks at the same houses in 1888 from another side. Where a house is in both, its eaves and ridge agree to about half a metre: 512, 514 and 516 James, the white house north of the orchard at Sixth, and the one with the dark roof on Jefferson above Sixth.

## The date

A summer from 1891 on, most likely that of 1891. The court house opened in June 1891 and the trees are in leaf. The Seattle Theatre, opened in December 1892, is not there. `data/chronology/cameras.json` has the reasons. The ground of one cabin below Seventh, which the map of 1893 has, is still open grass.

## What was measured

The outlines are those of the map of 1893. The photograph gives the eaves, the ridges and the kind of roof.

* **Seventh Street.** The plank walk before the court house rises to the height that the map of 1888 prints at Terrace, 275 feet. The lots below it lie one to three metres lower, behind two rails on posts.
* **The cabins below the rail.** A steep hip with a lower gable behind it, a long low gable, a white cabin with a pair of windows and a stove pipe, and two low roofs.
* **Jefferson Street.** The low hipped house 515 in its garden, the white gable 514, the long house 424 with its dark east wall, and beside it 418 and 414 with flat fronts, each a step lower. [CR](yesler-mansion.md) sees gabled roofs behind these fronts.
* **James Street.** The three pale gables 513 to 517, each a step higher than the last. Opposite stand the twins 514 and 516, whose gables are cut back at the top.
* **Fifth Street.** The double houses 506 and 514 with flat roofs, the cottage 516½, the hipped twins 607 and 611, and the low roofs before the lodging house 618.
* **Below Fifth.** The livery stable 419 James, the double house 405 to 407 James, a dark square stable at Fourth, and the stable of the Yesler mansion with a hipped roof. The reservoirs on James are open basins of boards on the ground.
* **The Occidental Block.** Its cornice on Second Avenue is about 5 m higher than the model had it. The map prints 68 feet there, which is the same height within a metre. A photograph of its first years has a flight of eight or nine steps at the west end, and dark walls.
* **Trees.** The gardens on Jefferson and the orchard at Sixth. The firs that the model had here since 1878 are not in the picture.

## What is guessed

The colours, beyond light and dark. The walls that face away from the camera. How far each tree stands from the camera, and its kind. The walk south of Terrace. The elevation of the ground floor of the Occidental Block.

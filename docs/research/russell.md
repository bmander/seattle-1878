# The Russell at Third and Cherry

[See it in November 1888](http://127.0.0.1:3000/#lat=47.603471133&lng=-122.332092249&az=97.545&alt=14.388&fov=116.3429&year=1888.84&hour=11.94). A lodging house of four floors at the southeast corner, with a restaurant below. The map of April 1888 has the hole that was dug for it. By 1901 it was the St. Elmo Hotel. The model is `russell` in `src/later/landmarks/russell.js`.

## The pictures

| Picture | What it gives |
|---|---|
| [Asahel Curtis 1658](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1658), University of Washington, 1901 | The front on Third from across the street, cut off above the windows of the fourth floor |
| [Seattle collection 3102](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/3102), University of Washington, 1 July 1889 | The front from First and Cherry, 200 m off, with the cornice and the rail |
| CV, summer of 1889 | The front and the south wall, small |
| CU, 6 June 1889 | The house above the smoke of the fire |
| Sanborn 1888 | "Excavation for new building" |
| Sanborn 1893 | The plan, 12.3 by 20.4 m, four floors, and low additions on the south side |

Curtis 1658 and 3102 are not in the filmstrip of the scene.

## What was measured

`python3 -m seattle.fits.fit_russell` solves the camera of Curtis together with the sizes of the front. Half of its points are within 0.3 pixels, and the worst is 1.9 off, in a picture 768 wide. The length of the front comes from the map of 1893. The heights that Curtis cut off come from 3102, where the sills and heads that both pictures show are the scale. The two agree within 0.07 m.

Heights are above the walk on Third.

* **The windows.** Second floor 6.0 to 8.4 m, third 10.0 to 11.8 m, fourth 13.3 to 15.1 m.
* **The top.** The cornice ends at 17.2 m, the rail at 17.7 m, its higher part in the middle at 18.5 m.
* **The front.** Two windows, a pair between pilasters, two windows. The bay stands round the corner, 0.7 m out from both streets, over a corner that is cut off.
* **The south wall.** Its windows are 2.0, 6.9, 10.9, 14.6 and 16.1 m from the front, read from CV.

## What was read

* The ground floor has piers of brick on a dark base of stone, two wide shop windows, a door in the middle under a hood with a ball at each end, and a door with steps at the corner.
* Small gables stand over the windows of the third floor. Panels lie above and below the windows.
* In 3102 the walls are pale and the rail on the roof is dark. A low gable stands on the cornice over the middle. The belts go on round the corner along Cherry.

## The next house

The Coley House, next to the south, is on the map of 1893 and in Koch's view of the end of 1890. In CV the south wall of the Russell is bare to low down where it stood later, so the scene has it only after CV. The additions between the two houses are not in CV either.

## What is guessed

* The windows on Cherry, the door there at the rear, and the back.
* All colours but pale and dark.
* The steps to the middle door, and the place of the name.
* The month in which the house was finished, between the map of April 1888 and the fire.
* The year of the additions on the south side.

## What does not fit

The front stands two metres behind the walk of the model, where Curtis has the planks go up to the wall. A yard of planks fills the gap, in `data/later/ground/yards-russell.json`. CV puts the house about 0.6 m from where the map has it. The map was kept.

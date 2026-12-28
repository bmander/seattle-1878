# Ballard and Salmon Bay

[The photograph, DG](http://127.0.0.1:3000/?photo=DG)

The plat of Gilman Park, later Ballard, [was laid out in May 1888](https://historylink.org/File/521). The Sanborn map of 1893 has its mills along Salmon Bay. The scene had their outlines from the map and their shapes from Koch or by rule. This page has the photographs and surveys found since, and what was changed from them: the bay itself, the way of the railways over it, the two mills of Stimson and the refuse burners.

## The photograph of the mills

| | |
|---|---|
| Print | [UW Libraries, Warner & Randolph 118, WAR0253](https://digitalcollections.lib.washington.edu/digital/collection/warner/id/81), lettered “Ballard Sawmills” |
| Scan used | the one of the library, 640 × 432 with its mount |
| Date | “Probably between 1891 and 1892”, by the library. The day is a guess |
| Place, by the library | “probably on Salmon Bay” |

**Which mills.** Two mills stand side by side, each with a slide for logs into its open gable. The chimney of the left one rises to its right, that of the right one behind it, and the hood of a refuse burner between the two. On the map of 1893 only the mills of the Stimson Mill Company have that order. A camera in front of them meets eight of these points within 9 px. The same trial with the Seattle Cedar and Salmon Bay mills, and with the Salmon Bay and West Coast mills, misses by 70 px and more.

**The camera.** `python3 -m seattle.fits.fit_ballard` keeps the plan of 1893 and solves the camera and the heights together.

| | |
|---|---|
| Camera, x, y, z | 100.8, 7413.4, −49.6 |
| Good to | 6 m on the ground, 2.4 m up |
| Field of view | 45° |
| Error at 900 px wide | 7 px, with the gable of the north mill 19 px off |
| South mill, eave and ridge above the water | 9.8 and 12.7 m, ± 0.8 |
| North mill, eave and ridge | 11.1 and 12.5 m, ± 2 |
| Tops of the chimneys | 29.5 and 25.5 m, ± 2 |
| Top of the hood | 25.1 m, ± 2.5 |

One thing did not go into the fit. The map writes “250 feet to end of wharf” beside a wharf that runs off the sheet, and the survey of 1895 has its head at x 101 to 118, y 7410. The camera comes out there.

The water in the picture was taken as high tide. If it was lower, all heights are too large by the difference.

**The pump house.** The map has a brick pump house at the edge of the bay. In the picture its ground is in view and empty, so it comes in 1892 in the scene.

## The canal survey of 1895

The United States Engineers surveyed the way of the ship canal in 1895. The Museum of History & Industry has [an index](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/13400) and [the sheets](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/13405) as traced in 1904 and 1905, with high and low water, contours of two feet, tracks and buildings. `python3 -m seattle.maps.canal` lays nine of them on the ground of the scene by the crosses of their grid. The mills of 1893 then lie on those of the survey within 3 m along the whole shore of Ballard.

**The bay.** The locks raised Salmon Bay in 1916, and the relief of the scene comes from a modern model of the ground. In it the bay was dry land with firs on it. `salmon_bay` in `data/grades.json` now has the high water line of the survey, 217 points, and at the mills that of the map of 1893. `seattle/builders/lakes.py` shapes the ground to it.

**The level.** The page bends the relief with the earth, and the sheet of the sea is flat. At Ballard that made 3.8 m, and the shore drowned. The land around the bay is lifted by as much. Behind it the lift fades out within 850 m. The slope behind the mills follows the contours. The bed of the bay is a guess.

**The railways.** The line of the Seattle, Lake Shore & Eastern and of the Great Northern between Interbay and Ballard was a guess, up to 190 m off. Both now follow the survey, on trestles over the water. The electric cars of the West Street and North End line cross on a trestle of their own on Fifteenth Avenue, which the survey also shows. Its level is a guess.

## What is modelled

`src/later/landmarks/works-stimson.js` has the models, `data/later/records/landmarks-works.json` the records.

| | From the photograph | From the map | Guessed |
|---|---|---|---|
| LW0037 South mill | heights, the open gable, the slide on its bents, boards without paint, the small windows | plan, machine shop and filing room, boilers in a house of iron, dynamo, lath mill, the roof of iron at the bay end | the sides away from the camera, the stays of the chimney |
| LW0036 North mill | heights, the lighter boards, the row of windows under the eave, the slide | plan, boilers, shingle mill, the walk on a trestle and the conveyor to the south mill | the sides away from the camera |
| LW0064 Refuse burner | the hood | iron lined with brick, 60 feet high, spark arrester, conveyors from both mills | all below the hood |
| LW0065 Burner of Seattle Cedar | | brick, 36 feet high, wire netting, at the end of a conveyor over the water | the shape |
| LW0066 Burner of West Coast | | “300 feet to brick refuse burner”, 25 feet in diameter and 36 high, beyond the edge of the sheet | the shape, and where the 300 feet begin |
| Yard and wharf | the head of the wharf | outline, lumber 15 and 18 feet high | the level of the planks, how full the yard was |

The map writes “1B” on both mills of Stimson, one floor over a basement. The floor of the saws lies on the height of the bank at the end toward the railways and stands on posts at the bay. The mills were white before, with the name of the company in letters on the roof. No source has either, and both are gone.

In the water are log rafts, a pile driver at its place in the picture, and, before the other mills, rafts that are guesses.

**The log train.** [MOHAI has a photograph](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/8527) of the log train of Edgecomb & Moore on a trestle at Ballard, about 1890. The logs lie on pairs of trucks without a car between them. The train now stands on the spur to the mill trestle, the only one on the map of 1893 that leaves a line on the ground. That it was this trestle is a guess.

## Other pictures

None of these is in the scene. Dates are those of the libraries.

| Picture | What it shows | Use |
|---|---|---|
| [Asahel Curtis, 1904](https://digitalcollections.lib.washington.edu/digital/collection/panoram/id/104) | The Stimson mill, its yard and the log pond, a panorama of three pictures | After the timeline ends. Its log pond has rafts and loose logs |
| [MOHAI 1199](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/1199) | Office of the Stimson mill, about 1907 | After the timeline ends |
| [MOHAI 822](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/822) | Ships and small craft at the shore, about 1895 | Not placed |
| [UW, seattle 561](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/561) | Salmon Bay toward Lake Union, “between 1880 and 1900?” | Not placed. It shows marsh and a low far shore |
| [MOHAI 6431](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/6431) | The mouth of Salmon Bay, about 1898 | Below the town, not placed |
| [MOHAI 140](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/140) | “Salmon Bay waterway”, about 1900, a fast stream between cut banks | After the timeline ends |
| [MOHAI 4164](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/4164) | A sketch of the south side of the bay, marked 89 | Not measured. It has tall firs and an orchard with a house on that shore |
| [MOHAI 1819](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/1819) | A. N. Kear, wines, liquors and cigars, and a dining hall, about 1890 | The place rests on a note typed on the back. A street lamp stands in front, so it may be Seattle. Not used |
| [MOHAI 7078](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/7078) | Men and teams grading West Fifty-Seventh Street, about 1890 | Not placed |
| [MOHAI 6996](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/6996) | Ballard Avenue, about 1905 | After the timeline ends |
| [MOHAI 2984](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/2984) | The Oleson house on Sixty-Fourth Street, about 1900 | After the timeline ends |
| [MOHAI 9548](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/9548) | The fire station, about 1907 | After the timeline ends |
| [UW, seattle 2961](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/2961) | A building at the end of a pier, October 1890 | “Possibly” Ballard for the library. Not used |

[A plan of the harbor of November 1892](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/13398), [McKee's road map of 1894](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/13401) and [the plat of Ballard's Addition of 1890](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/14540) were found too. Nothing was measured from them.

## Open

- A better scan of WAR0253. In this one a pixel is 20 cm at the south mill.
- The mills at the left edge of the picture, with a tall chimney and two small ones. They stand north of Stimson and are not told apart.
- Whether the north mill is the older one, which Stimson bought in 1889.
- The houses and shops of Ballard Avenue. They have their plans from the map, but no photograph of the years of the timeline was found for them.

# Third Avenue from Denny Hill, 1903 · CY

[Compare the photograph](http://127.0.0.1:3000/?photo=CY). An unknown photographer looks south down Third Avenue from the slope of Denny Hill, ten years after the last map of the whole town. The smoking stack at the right belongs to the New Post Station, a steam plant that was finished in 1902.

## The stack

It is a round shaft of brick on a square foot. The ray through it crosses the block between Western Avenue and Post Street on which the map of 1908 has "Seattle Electric Co's Plant". Photographs of the New Post Station from 1906 and about 1910 show the same stack: the square foot with a stepped cap, the round shaft and the wider lip. The camera, which was fitted without the height of the stack, puts its crown at 5.4 m in the scene, 57 m above the street. [A report to the Pioneer Square board](https://www.seattle.gov/documents/departments/neighborhoods/historicpreservation/historicdistricts/pioneersquare/meetingdocuments/pspb080322steamplantpres.pdf) has 178 feet, which is 54 m. The likeness, the place and the height agree.

Stone and Webster built the plant from 1900 to 1902 for the Seattle Electric Company. It made current for the street cars and steam to heat the town. [PCAD](https://pcad.lib.washington.edu/building/24496/) has its history. The stack still stands.

## The date

From March 1903 to the end of that year, most likely in late spring or summer. The library says about 1895.

* The rails up the hill are those of the car line to the Washington Hotel. Men are still working on them, and no car or stairs are there. James Moore bought the empty Denny Hotel on 6 March 1903 and opened it as the Washington [in May](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/605).
* The tall white block left of the stack is the [Lumber Exchange](https://pcad.lib.washington.edu/building/11404/) at Second and Seneca, opened about 1 March 1903.
* Engine House No. 2 is still on its corner. It was moved half a block east [during the regrade of Pine Street in 1903](https://digitalcollections.lib.washington.edu/digital/collection/warner/id/66).
* The trees are in full leaf.

## The camera

The camera had been fitted to thirteen marks, most of them far off, and the church and the engine house at the left stood up to 55 pixels out of place on a scan 1800 wide. `python3 -m seattle.fits.fit_third_avenue --write` fits it to eleven corners from the maps as well. It moves 3.6 m east and 4.8 m south. The nearest corners now miss by 1.2 m at most, and most of the far marks by 5 pixels or less. The worst are the west corner of the church tower with 17 pixels and the pyramid of the Pioneer Building with 13. Leaving out any one corner moves the camera by 4.1 m at most.

## What was measured

* **Third and Pine.** The two streets here lie in a cut. The foot of the church tower is at -10.3 m and that of the hotel across the street at -11.0 m, where the model had the hill at -7.1 m. The map of 1893 prints 138 feet at the crossing, and the model has all of Third about 2 m higher than the printed figures. The church and the engine house, both of 1890, stand at the level of the lower street, so the cut is older than they are.
* **The Methodist Protestant church.** The ridge is a metre higher than drawn before, and the eaves a metre and a half lower. In CY the belfry of its tower is gone. [La Roche](https://digitalcollections.lib.washington.edu/digital/collection/laroche/id/326) shows it whole in 1891, so the model has it until 1900 and then the lower tower. That year is a guess.
* **The Lumber Exchange.** Four rows of paired windows show above the lower roofs, 3.2 m apart, in six bays on the north side. At that pitch the building has seven floors down to Second Avenue.
* **The slope in front.** La Roche shows it bare in 1891, and CY has no firs either. The young firs of 1878 are therefore gone from 1889 on.
* **Engine House No. 2.** [Warner's photograph of about 1891](https://digitalcollections.lib.washington.edu/digital/collection/warner/id/66) shows its first state: a dark house under a long hipped roof, with a wide window that breaks the eave and a round tower for the hoses. CY gives the heights. By 1903 the back had a gable.

## The town of 1903

The photograph opens the scene in May 1903, and one can walk on from there. The slider runs to July 1903 for its sake. The map of 1893 is the last source for the whole town, so the ten years after it have only the changes that this picture shows and a few that were known before, such as the fire that took the Yesler mansion on 1 January 1901.

* **New.** The New Post Station of 1902, the Lumber Exchange of 1903, the hotel at Third and Pine that the map of 1908 calls the Hotel Federal, and a white house above Pine. They are in `data/later/records/landmarks-1903.json`.
* **Gone.** Eight sheds and houses on the hill, because their ground is empty in the picture, and the five small buildings on the sites of the new ones. The years are guesses.
* **Not there.** All else that was built between 1893 and 1903. The hills and Second Avenue had filled up much more than the model shows. The name of the hotel in 1903 is not known. The weather of these years is lent by 1882 to 1891.

## What is guessed

The colours, beyond light and dark. The front of the hotel on Third, and the year in which it was built. The front of the Lumber Exchange on Second. The back of the New Post Station. The arches of the engine house, which Warner shows only from the side. The year of the cut on Third and Pine, and how far it reached to the west. The new rails, the men and the poles are not modelled.

The white cottage at the lower left of the picture is narrower than the school of 1893 that the model has on that ground, and it was left as it is. The house above Pine is placed by its corner on the ground of the model and may be a few metres off.

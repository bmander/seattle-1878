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

The camera had been fitted to thirteen marks, most of them far off, and the church and the engine house at the left stood up to 55 pixels out of place on a scan 1800 wide. `python3 -m seattle.fits.fit_third_avenue --write` fits it to corners between Pine and Seneca as well. It stood at x -110.0, y 589.3, z 27.8, give or take 0.2, 0.7 and 0.5 m.

Most of the corners miss by 1 to 4 pixels, which is up to 0.4 m near Pike. The worst are the west corner of the church tower with 17 pixels (1.2 m), and the Antlers and the Sterling with 8 to 12 (1.3 to 1.8 m), because the maps draw those blocks a little apart from one another. Leaving out any one corner moves the camera by 1.3 m at most.

Four points were held back from the fit. The Manhattan and the Plaza House miss by 0.36 and 0.34 m, the Antlers by 1.3 m. The stack of the New Post Station, 1.1 km away, misses by 18 pixels, which is 8 m there. That is more than the lens explains, and it is open.

## What was measured

* **Third and Pine.** The two streets here lie in a cut. The foot of the church tower is at -10.3 m and that of the hotel across the street at -11.0 m, where the model had the hill at -7.1 m. The map of 1893 prints 138 feet at the crossing, and the model has all of Third about 2 m higher than the printed figures. The church and the engine house, both of 1890, stand at the level of the lower street, so the cut is older than they are.
* **The Methodist Protestant church.** The ridge is a metre higher than drawn before, and the eaves a metre and a half lower. Its north side is measured window by window: the cross gable, the tracery and the arcade under the spire of the tower. The belfry of the tower is gone in CY. [La Roche](https://digitalcollections.lib.washington.edu/digital/collection/laroche/id/326) shows it whole in 1891, so the model has it until 1900 and then the lower tower. That year is a guess.
* **The Lumber Exchange.** Four rows of paired windows show above the lower roofs, 3.2 m apart, in six bays on the north side. At that pitch the building has seven floors down to Second Avenue.
* **The slope in front.** La Roche shows it bare in 1891, and CY has no firs either. The young firs of 1878 are therefore gone from 1889 on.
* **Engine House No. 2.** [Warner's photograph of about 1891](https://digitalcollections.lib.washington.edu/digital/collection/warner/id/66) shows its first state: a dark house under a long hipped roof, with a wide window that breaks the eave and a round tower for the hoses. CY gives the heights. By 1903 a long gabled house ran north from it, with a wide dormer over the wall on Third, and the hose tower was a plain round shaft. That state is a record of its own, VY0013.

* **Plymouth Church.** The wall toward the camera stands free from the roof to the basement windows. The great tower ends at 21.6 m above the floor and its spire 15.5 m higher. The gable has five tall windows, and the small tower at the corner of Third a flat top with battlements.
* **The hotel at Third and Pine.** Its upper floor on Pine has light panels between dark posts, windows in threes and a small gabled oriel. The bell roof of the turret starts 12.4 m above the floor.
* **Fourth and Pike.** The saloon on the corner and the lodgings south of it form one white front with a flat top 6 m above the street. A low open front follows and a second white house of two floors.
* **The livery barns.** The Pony Barns on Third and the barn behind them on Fourth have light flat roofs at -6.4 and about -8.6 m. The long dark wall at the left edge is that of the tenements at 1513 Fourth.

## The fronts that CY does not show

Other photographs of these years look at the streets. They were read for their fronts and have no camera here.

* **The hotel at Third and Pine**, about 1903 and 1904 ([MOHAI 1972.5346.28](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/9006), [UW SEA1176](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/1260)). The corner is cut off, and a square turret stands across it. Each street has three bays of two floors under small gables, with pairs of tall windows between. The gabled oriel of CY is the first of the three on Pine. Third falls away, so that shops stand in the basement at its lower end. The board with the name Hotel Federal is left out, for the view of 1903 does not show whether it hung there yet.
* **The Sterling**, about 1906 ([MOHAI 1972.5346.15](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/8983)). Five single windows to each floor under stone lintels. The library gives 1903 as its year.
* **The Denny Building with the Times**, about 1903 ([MOHAI 1972.5346.17](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/8991)). Both halves are of the same light brick. The library gives 1901 as its year.
* **The Plaza House**, about 1903 ([MOHAI 1972.5346.4](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/9014)). Threes of windows between piers, round heads on the top floor, a round oriel at the corner under a cone.
* **Second and Pike**, 1903 to 1905 ([UW SEA0762](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/1063)). The upper floor of the corner store is nearly all glass, in wide windows between dark posts.
* **Germania Hall**, about 1903 ([UW SEA0770](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/1143)). In CY only its long eave on Seneca, the small pediment over the middle and the roof show, and they end where the map of 1905 has the corners. The photograph has both fronts: flat piers between the windows, a pediment with the name toward Second and painted boards over the shops. Beside it runs one storey of shops, and behind them stands the old Plymouth Church, by then Olympic Hall, without its spire. CY has no spire there either. When it came down is a guess, 1895. [Dorpat](https://pauldorpat.com/2019/01/26/seattle-now-then-second-and-spring-1902/) writes that it was soon after the congregation left.
* **The trees of the University**, about 1906 ([UW SEA1404](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/1414)). The same dark belt stands above the houses of Fourth.

## The town of 1903

The photograph opens the scene in May 1903, and one can walk on from there. The slider runs to July 1903 for its sake. The map of 1893 is the last source for the whole town, so the ten years after it have only the changes that this picture shows and a few that were known before, such as the fire that took the Yesler mansion on 1 January 1901.

The Sanborn maps of 1904 and 1905 have this ground ten years after that of 1893. `python3 -m seattle.tools.plans_1905` ties them to the scene block by block. A building that is on them, and whose roof or wall is where CY has one, was standing in 1903.

* **New.** The New Post Station of 1902, the Lumber Exchange of 1903 and the hotel at Third and Pine are in `data/later/records/landmarks-1903.json`. `landmarks-third-avenue-1903.json` has 28 more: the brick blocks on Second, Third and Fourth between University and Pike, Germania Hall on Second and Seneca with the shops beside it, the Lincoln Hotel, the barns and tenements between Pike and Pine, houses on Fourth, Union and Seneca, the longer engine house and the white cottage behind it.
* **Gone.** The houses on whose ground these stand, those of the model of 1878 among them. The schoolhouse on Third and Pine, whose roof would hide the wall of the church. The Swedish church on Third north of Pike: its spire is missing in front of the plain wall of the Heussy Block, and the map of 1905 has a glazing shop on its lot.
* **The site of the Federal Building.** The Plummer Block and the Silver State Block are gone, and so are the houses behind them. The ground lies open from Union Street to Plymouth Church. The map says that the Federal Building was being built in June 1904.
* **The streets.** Pine and Third were cut below the old hill before 1893, and the plank walks of the 1870s that hung over the cut are gone with it. Third north of Pine is a new cut in bare earth, with rails that men are laying and a plank walk along its west side. Third below Pine and Pine itself show ruts in earth and no planks, except for a crossing. New poles without arms line the cut.
* **The university.** Round leafy trees hide the slope below the old building. The young firs of the 1880s are gone, and so is the observatory. A belt of large trees stands above the houses on Fourth, with a bare bank behind them.
* **Not there.** What was built between 1893 and 1903 beyond these blocks. The far town is still that of 1893. The name of the hotel in 1903 is not known. The weather of these years is lent by 1882 to 1891.

## What is guessed

The years. CY and the maps say that a building stood in 1903 and was not there in 1893, and seldom more, so most starts and ends between are guesses. The Denny Building and the Sterling have theirs from the library. The colours, beyond light and dark. The fronts that turn away from the camera and are not named above, and the south sides. The height of the ground on the open lots, and how far the trees stand from the camera.

## What is open

* The stack of the New Post Station in the fit of the camera.
* The distance south of Seneca, where only the rooming house of 1113 Third and Germania Hall were added.
* The Hotel Snoqualmie is pale in the model and dark with light trim in the picture.
* The men, the carriage and the heap of rubble in the cut are not modelled.

# The Yesler mansion and the hill behind it · CR

[Compare the photograph](http://127.0.0.1:3000/?photo=CR). It looks east over the corner of Third and James to the house of Henry and Sarah Yesler. The rails and the slots of the James Street cable cars lie in front, and the new court house stands on First Hill.

## The camera

Two points were all that the camera rested on. They put it 42 m too far west, with a lens of 20 degrees. `seattle/fits/fit_yesler_mansion.py` solves it again. The corners of the house on the Sanborn map of 1893 give the place across the picture. Lines that are level on the house each have one height, which the fit may choose. The cable slots, the walk and the wall of James Street run on lines of the map at the grade of the street. Posts give the tilt, and the dome of the court house and houses on Jefferson tie the picture to the hill.

The camera is good to about 1.5 m along James, 1.1 m across it, 0.6 m in height and 1.5 degrees in the lens, which has 51. It hangs over the west side of Third, at an upper floor. The photographer probably worked from a window of the Scurrey Block, 616 Third Avenue. That is a guess from the place, and the fit is held weakly to its front.

`python3 -m seattle.fits.fit_yesler_mansion --write` puts the pose into `data/later/captions.json` and the garden into `data/later/ground/yards-yesler-mansion.json`.

## The house

`src/later/landmarks/yesler-mansion.js` has the plan of the map of 1893. The heights are read in CR, in metres above the main floor, which lies at -23.3.

| | |
|---|---|
| Eaves | 8.6 |
| Ridges of the west and the north gable | 12.4 and 12.7 |
| Eave of the cap on the main roof | 15.1 |
| Highest ridge | 16.3 |
| Tower, eave and top | 12.8 and 16.4 |
| Back part, eave and crest | 8.1 and 11.9 |

The veranda with its turned posts in groups, the carriage porch, the crestings and the windows of the north and west sides stand where CR has them. The south side follows two photographs without a camera, [Prosch 265](https://digitalcollections.lib.washington.edu/digital/collection/prosch_washington/id/265) and [seattle 2842](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/2842), scaled by the plan.

Two chimneys on the south slope were added later from ER, CR and a photograph of 1889, see [Yesler Way and the City Hall](yesler-city-hall.md).

The trim is dark in CR, not far from the tone of the walls. In Prosch 265, an earlier picture, it is paler. The house was probably painted again between the two.

## The garden and James Street

The map of 1893 says that the block is bounded by a stone retaining wall. CR shows the wall on James, of rough stone in courses under a light coping, with a small gate and a carriage gate between white piers. Behind it are the drive, the footpath, edged beds and trees. Where the picture shows the foot of something whose place the map has, it gives the height of the lawn there. A smooth surface goes through these heights, and the paths, edges and plants are put on it.

The planks of the walk on James lie well above the roadway at the lower end of the block. The grade of the street between Third and Fourth has five more points from CR, and its roadway is earth, not planks.

Prosch 265 still has a picket fence on the south. So the wall came later than the house, and its year here, 1891, is a guess. A photograph taken after the fire of 1901, [imlsmohai 2848](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/2848), has broad stone steps at the corner of Third and James. They are not drawn.

## The court house

CR and a photograph from the south-west, [imlsmohai 5859](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/5859), were solved together with the plan of the map. Most points fall within 2 pixels. The basement floor lies at 31.4 metres, give or take 0.4. The heights are in metres above it.

| | |
|---|---|
| Lip of the main cornice | 15.2 |
| Peaks of the side pavilions and of the portico | 17.4 and 19.4 |
| Columns of the tower, foot and top | 24.3 and 30.1 |
| Foot of the lantern | 41.8 |
| Tip | 48.2 |

The tip is 158 feet up. The map prints 150 feet, and Koch's view does not settle it. The basement of the model is rough stone and stands on the lawn, with the offices over it and the court rooms on top. One can walk in and climb the tower, see [Inside the King County Court House](king-county-court-house.md).

In CR the building stands 1.7 pixels further right than its place on the map, about half a metre. It was left where the map has it.

## The hill

* **The brow.** The lots between Terrace and Alder below Seventh lay up to six metres too low. A straight walk of dark boards climbs the hill in CR. If it lies in the middle of Terrace Street, six points of its edge give the slope, and the feet of two cabins and of 611 Terrace agree with it.
* **On top.** 323 Seventh has high gables, a tall chimney and porches on two floors. 611 Terrace is white over a dark basement. A white cabin and a dark one, 405 and 401 Seventh, stand before the court house.
* **Below.** The square white house at Sixth, 523 Terrace, 427 and 430 Jefferson have low hipped roofs. 523 Terrace had a tall round tower in the model, which CR does not have.
* **Jefferson Street.** 414 and 418 have flat fronts in [CZ](court-house-view.md), and CR sees gabled roofs behind them.
* **The barn.** The stable behind 414 Jefferson is a gabled barn of upright boards with a loft door and a lean-to.

## What is guessed

The colours, beyond light and dark. The east side of the house and the parts of its south side that the plan does not give. The year of the wall, the paths and the walk up the hill. The heights of the garden south and west of the house and along Fourth. The place of the walk across Terrace Street, and its lower end. The floors of the houses whose feet are hidden, set two storeys below their eaves. The date of the picture itself: the cable cars and the court house give 1891 as the earliest year, and the house burned on 1 January 1901.

# Roofs above the schoolhouse

[Photo and map comparison](http://127.0.0.1:3000/survey/main-roofs.html) · [University cupola](http://127.0.0.1:3000/?place=mainroofs&photo=AB&mark=roofs) · [Denny Hill](http://127.0.0.1:3000/?place=mainroofs&photo=AR&mark=roofs) · [Main Street](http://127.0.0.1:3000/?place=mainroofs) · [West side of South Second](http://127.0.0.1:3000/?place=oldhouse)

In the two photo comparisons, choose Photo or Model to inspect each silhouette, or drag the opacity slider. The two labels follow the model. Under Details choose **Main roofs** to change cameras. Reset the zoom to dismiss the labels. AR opens with a 12 m near clipping plane because the reconstructed Moore house surrounds the station. Turn off the foreground cut in Details to see the obstruction. Both photographs retain their original solved Viewfinder poses. The two sets of image picks are local hypotheses, separate from the shared control points.

In AB the pale gable rises above the schoolhouse ridge, between the chimney and the bell tower. To its right a lower ridge runs nearly horizontally. AR shows a possible pair under the crowns from an angle farther west. On that interpretation the gable is about 100 metres north and 50 metres west of the Plummer residence, across Main from the grove. W is close to AR's line of sight and partly screened by a tree. In AL the Arlington wall obscures the predictions. The later Beacon Hill views do not give a clear third identification.

| Record | What determines the model | What remains open |
|---|---|---|
| S434 | The peak and both corners give a narrow pale gable facing north. AB suggests two dark openings. | The assumed 13.6 m depth runs south towards Main. The door, windows, exterior finish, stack and steps are interpretations. |
| S435 | The limits of a bright roof and the darker eave suggest a lower structure with an east–west ridge. | The eave is indistinct. The model uses one building. Several adjoining roofs could produce this outline. |
| S436 | The 1884 and 1888 Sanborn layers show a narrow dwelling on the west side of South Second, today's Occidental, across from the Plummer grounds. The later sheet marks it “D. (Old)”. | The photographs cannot isolate this roof among the trees. The build date, continuity between plans and appearance in 1878 are uncertain. |

[E. S. Glover’s view of Seattle from 1878](https://www.loc.gov/item/75696660/) shows a built frontage on the north side of Main, small structures south of it and trees on both sides of South Second. Its perspective is schematic. It neither fixes individual dimensions nor proves the identities of these buildings. The later Standard Theatre and Pacific House on the insurance maps have not been projected back into 1878.

## Reproducing the comparison

Run `python3 -m seattle.fits.fit_main_roofs`, then `python3 -m seattle.builders.main_roofs`, `python3 -m seattle.town`, `npm run build` and `npm test`. The fit holds the cameras fixed, using seven image positions in each print and a weak prior on the depth and pitch of the second roof. The script exports the picks and the fitted coordinates in `public/survey/main-roofs.json`. Units are pixels from the upper left of the distributed images. RMS distances to the chosen marks are about 1.9 px for AB at 2200 px wide and 2.2 px for AR at 2996 px wide. These measure agreement with the input picks. A different match could place a building on another lot. No sill was used to estimate street grade. Both street phases share the fitted roofs.

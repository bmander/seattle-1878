# Union Street north of the university

Open [Union Street](http://127.0.0.1:3000/?place=union) to face the cottages from the road. Head through the break in the pickets between the houses to reach the [back yards](http://127.0.0.1:3000/?place=cottages). This block uses the 66-foot reservation with a 1.36 m plank walk along the north side. The position of the walk within the reservation is an estimate.

[Compare the two gables in Y](http://127.0.0.1:3000/?place=cottages&photo=Y&mark=OBCWOPQPJVGLY&split=1). Use See X for the oblique view or See U for the later skyline. Turn off the pins to examine the eaves. The two gable peaks are Viewfinder controls 160 and 161. The broad date ranges of X and Y leave the exact appearance in 1878 open to revision.

Run `python3 -m seattle.fits.fit_union` to reproduce the dimensions in metres. The fit holds the north peak and street bearing fixed and uses hand-measured offsets from each peak to the two eaves in X, Y and U, plus the far ridge ends in X and Y. The roof edges include an assumed 32 cm side overhang and 26.5 cm end overhang. The errors below measure these local offsets in full scan pixels per coordinate. Absolute camera registration and the uncertainty in the roof controls are separate.

| Cottage | Wall width | Ridge rise above wall | Main wall length | Local RMS |
|---|---:|---:|---:|---:|
| West, 160 | 5.50 | 2.89 | 7.66 | 1.60 px |
| East, 161 | 5.87 | 3.42 | 8.24 | 2.66 px |

`north_union.py` models the high attic sash, low rear additions and the small gable with two vents near Third. The barn and three shed peaks follow sightlines in Y at assumed depths listed in `fit_union.py`. They have no independent depth solution. The south entrances, porch, yard boundaries, stored wood and planting are interpretations. Later buildings visible only in U have been left out of this block.

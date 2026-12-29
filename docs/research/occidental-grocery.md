# Pioneer Place | The Occidental Grocery and the gallery of Sammis

The grocery at the alley south of Mill Street (S095) is one building in two near photographs.

- [DF](http://127.0.0.1:3000/?photo=DF) is of about 1865. The signs read VARIETY STORE and KELLOGG & BRO DRUGGISTS. A skylight lies in the front slope of the roof, a wide window is below it, and a boarded stair climbs the alley to a door upstairs. This was the gallery of the photographer E. M. Sammis. [Paul Dorpat has the best copy](https://pauldorpat.com/2015/10/08/seattle-now-then-mill-street-near-pioneer-square/). The University of Washington has three more, from [A. Curtis](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/375), from [T. W. Prosch](https://digitalcollections.lib.washington.edu/digital/collection/prosch_washington/id/225) and [a third](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/3657) that shows a little more at the edges.
- [I](http://127.0.0.1:3000/?photo=I) shows it as the Occidental Grocery about 1883, with a balcony, and the row to its east.

Dorpat recognised the two as the same box. Prosch wrote in his album that Sammis built the house, with Gardner and David Kellogg in the drug store and A. S. Pinkham in the variety store.

Sammis made the only known photograph of Chief Seattle. It is not certain that he made it here. Dorpat puts that sitting in an earlier studio, at Main and Commercial.

## Was Chief Seattle photographed here?

Perhaps not. Sammis made the only known photograph of him. [Dorpat's column on Sammis](https://pauldorpat.com/2011/11/19/seattle-now-then-new-land-north-of-the-columbia/) says that he did the portraits of Chief Seattle and Doc Maynard at another and earlier studio, at the southeast corner of Main and Commercial. The Gazette of 1865 has him back from Olympia with a new gallery over Kellogg's drug store, and a library dates the portrait to 1864. Clarence Bagley wrote in 1931 that Sammis had his gallery on the ground floor of the Conklin House in August 1864, so [that studio](sammis-studio.md) is built in the Felker House. David Buerge and several newspapers put the sitting here, but we found no source of the time that does. The scene says so where it shows DF.

## How it was measured

No surveyed point is in DF. In I all of them are on this row, and the Viewfinder pose left their walls up to 4 m from the lots of the Sanborn map of 1884. `python3 -m seattle.fits.fit_gallery` finds the building, the row, the camera of DF and a correction for I together. It starts from lots 18 to 23 of the map. E, K, A and L keep their poses and hold the roof, the chimneys and the heights.

| Photograph | RMS of the chosen points |
|---|---|
| DF | 1.1 px of 1000 |
| I | 3.0 px of 2000 |
| E | 3.1 px of 1100 |
| K, A, L | 4.0, 1.6 and 2.7 px at 900 wide |

The camera of I moved 11 m and its lens is a fifth shorter. The building is 8.86 m wide, and its walls lie within 15 cm of the lot. The main block of 1865 is 11.05 m deep. These errors say how well the picks agree with each other. The place along the street is good to about 15 cm and the width too, if the map is right.

`data/gallery.json` holds the sizes. The model of 1878 and those of the other years read them there.

## Three states

| Years | Model | What it rests on |
|---|---|---|
| about 1865 to 1872 | LE0013 | DF. The roof ends in a gable over the back wall. The back is a guess. |
| 1872 to 1880 | [S095](http://127.0.0.1:3000/register.html?site=S095) | E has the balcony, the open stair to the studio door, two more chimneys and a wing behind in lighter shingles, as deep as the lot of 1884. The shopfront is that of I. |
| 1880 to the fire of 1889 | LE0015 | In I the stair is gone. Its line is left on the wall, the studio door is a window and G. W. Kimball, carpenter, has his board at the corner. |

The years 1872 and 1880 are guesses. The first lies between DF and E, the second between E and the map of 1884.

The survey took points 279 and 280 for the corners of the porch. They are on the top of the rail. The floor of the balcony is 80 cm lower than it was, and it covers the walk for 2.8 m, while the rail stands 1.5 m out.

## The neighbours

- **Across the alley.** DF shows the east half of a gable with a tall window. It may be the low shop S389 that E and K show with a cover over the walk, so LE0014 stands for it until then. The tall front at the right edge of I is No. 17 of the map of 1884, with two floors (LE0016). It followed S389 between E and that map.
- **Lots 20 to 23.** S387, S388, S098 and S144 moved up to 4 m west and are narrower. Each now has the width of its lot within 40 cm. S387 is still on the map of 1888, so it stands until the fire. The house S1508, known only from Glover's view, went back 2.4 m to clear S098.
- **S145 is gone from the scene.** The survey placed the window at the left edge of I on a shop in the middle of South Second. With the camera of I in its place that window is on the west wall of the furniture store (S146), below the eave and above the painted letters FU. L looks across that ground and shows the open street.

## What does not fit

The photographs put the foot of the walls near −52.0 m and the walk in front of them at −52.05. The street of the scene is at −51.6 there. The street was not changed, so the floor and the deck are half a metre higher than in the pictures, and the ground floor is that much lower. K has the point on the peak of S098 5.6 px too low.

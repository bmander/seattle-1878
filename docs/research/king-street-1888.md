# King Street wharf, winter of 1887 to 1888

[CC](http://127.0.0.1:3000/?photo=CC) · [CA, 1882](http://127.0.0.1:3000/?photo=CA)

CC looks from the coal dock at the foot of King Street to the north-east. A wharf with a hoist, two strings of freight cars, the depot, the St. Elmo Hotel and the livery stable are in front, the brick blocks of Commercial, Mill and Front streets behind, and the hill above them. All of the business part burned on 6 June 1889, so this is the last good look at the back of it. CA, by Carleton Watkins, looks over the same ground in 1882 from 70 metres away.

The map used beside it is the Sanborn map of April 1888.

## The camera

`python3 -m seattle.fits.fit_king_street_1888` solves CC and CA. CC had eighteen marks, nearly all on the hill a kilometre away. The corners, eaves and ridges of five buildings behind the cars hold it too: the depot, the St. Elmo Hotel, the shops at 119 to 125 Main, the Union Livery stable and the New England Hotel. The map gives them a loose place, and the fit may move each of them. Thirteen houses on the hill came last. Those that [CM](http://127.0.0.1:3000/?photo=CM) measured count with their heights, and the others with their place on the map only. They share one free shift, since the map of the hill may lie a little off that of the wharf. Every fourth hill mark, five lines of the front and six points of the hill houses are held back. The loss is robust.

| CC, px of 1800 | Hill marks alone | With the front | With the houses on the hill |
|---|---|---|---|
| Hill marks in the fit | 4.26 | 4.61 | 3.04 |
| Hill marks held back | 3.16 | 4.06 | 3.63 |
| Lines of the front in the fit | | 0.69 | 0.70 |
| Lines of the front held back | | 2.79 | 2.85 |
| Houses on the hill in the fit | | | 2.14 |
| Houses on the hill held back | | | 4.19 |

These are root mean squares. The middle of the errors at the hill marks is 2.8 px, or 2.2 px at 1400 wide. No mark is above 6 px at 1400 wide. The Episcopal spire is the worst, 5.2 px of 1800.

**The mark was wrong, not the pose.** `uphill cherry` was 13.5 px off. Its reading in the picture is right. Its place had been solved from views that are nearly parallel, and falls in the middle of Fourth Street. The register says so at S211, whose west gable stood ten metres farther west. With that place the mark is 3 px off. The first two columns of the table still have the old one. With the new place the old pose misses the marks of the fit by 2.84 px and those held back by 4.06 px. So the houses on the hill cost the first 0.2 px, the second gain 0.4 px, and the front stays as it was.

| | East, north, up, m | One standard error, m |
|---|---|---|
| CC | -714.9, -748.1, -44.0 | 2.2, 0.7, 0.2 |
| CA | -763.1, -703.1, -38.7 | 4.1, 2.1, 0.9 |

The common shift of the houses on the hill is 0.5 m to the west and 0.8 m to the south, with standard errors of 1.0 and 0.4 m. Two of them do not fit well. The peak of 616 Fifth is 6 px off each way, held back: CC has the ridge some 1.7 m higher than CM. The corners of 600 Jefferson are 4 to 5 px off across the picture, or a metre and a half.

CA stays as it was, with 1.86 px in the fit and 1.66 px held back, of 1300. The houses on the hill did not help there. In CC the corners of the Marshall Block of 1882 are met to 1.1 px without being in the fit. In CA they miss by 23 to 29 px, about 7 m. A camera for CA that takes them in stands 15 m away, puts the two nearest marks of the town 12 and 8 px off, and raises the error of the held-back marks from 1.6 to 2.5 px. So it was not taken. Another building at the foot of Main Street would be needed to tell which is wrong. Three sheds on the wharves have since told: CA has a new camera, and [the page on the Ocean Dock](ocean-dock.md) has the solve.

Two marks were left out, with the reason in `data/later/captions.json`: 22 is the place of another derrick, and 143 cannot be told on the scan.

## The front

| | Measured in CC |
|---|---|
| Wharf | 10 m wide, deck at -51.6. The map has it too, 7 m farther out at the join of its sheets. The place in the photograph is used |
| Hoist | 9.95 m high, two posts and a double leg |
| Inner track | rails near -51.9, from the wheels |
| Outer track | -52.55 on its trestle, rising to the shore |
| Depot | 7.7 by 31.3 m, eave 8.2 m, ridge 9.75 m over the floor |
| St. Elmo Hotel | 14.7 by 18.0 m, false front |
| Shops, 119 to 125 Main | eave 3.85 m, ridge 6.95 m |
| Union Livery stable | eave 5.0 m, ridge 9.05 m, with four lower parts |
| New England Hotel | 18.5 by 36.3 m, cornice 12.7 m |
| Warehouse at Washington Street | eave 6.9 m, ridge 9.95 m |
| San Francisco Hotel | eave 8.3 m, west gable 11.3 m |
| Marshall Block | top 11.5 m |

The four walls behind the cars are good to half a metre in place and 0.2 m in height.

**The cars.** The numbers on the inner track are 8486, 11996, 7088 and 8665, with a stock car among them and one car whose number is hidden. The car at the hoist reads 8483. 6466 was read before; the scan has 8486. Car 11996 comes out 10.3 m long. At the left edge stand a coach and a box car on the siding of the depot, and the end of a coach on the track to Ocean Dock. The siding was missing in the scene, and the map of 1888 has it.

**The signs.** ST ELMO HOTEL on the front, ST. ELMO HOTEL fading on the side, NEW ENGLAND HOTEL, SAN FRANCISCO STORE and DRY GOODS on the back of the Marshall Block, REAL ESTATE at the stable, and on the backs of Front Street HARDWARE CO., THE ARCADE, W. P. BOYD & CO. and DRUGS, A. B. STEWART & CO.

## The brick blocks

**The Occidental Hotel** ends at column 1107. The east corner it had in 1884 falls on 1111, and that of the enlarged hotel on 1224. So it had not yet been carried on to Second Street. The map of April 1888 has the longer form. The scene had it from the middle of 1887, and now has it from early 1888. Its three groups of windows, the eight chimneys and the few dormers of the south front follow CC, and so do the cornice at -32.0 and the top of the mansard at -27.0.

This rests on the date of CC, the winter of 1887 to 1888. An older date for CC would move the hotel back with it, but the scaffold on the Methodist spire speaks against one.

| | In CC | Before |
|---|---|---|
| Schwabacher's store on Mill Street, top | 16.7 m | 15.6 m |
| Front Street 56 to 60, top of the back wall | -35.8 | -38.5 |
| Front Street 61, eave of the south side | -30.0 | -32.5 |

The heights on Front Street now agree with the 40 and 56 feet of the map.

**The Yesler-Leary Building and the store of Miles** beside it are measured from eleven near photographs in [another chapter](yesler-leary.md), and the scene follows that. CC sees a bare wall over the roof of the store and seems to have that roof lower, at most 12.5 m over the street. EA, from near, has three full storeys and a cornice at 15 m. The near picture is followed, and what CC has there is open.

**From 1878.** The Brunswick Hotel, S127, once Squire's Opera House, fits as it was measured from photographs of 1880: its crown is at -38.0 there and at -38.1 here. Its hipped roof with a long lantern on top was not known before. The New England House, S398, had grown back to the alley and has a record of its own from 1883. The San Francisco Hotel, S384, is lower in CC than the model of 1878 and also has its later record from 1883.

**From CA.** The Ocean House, later the St. Elmo Hotel, was not yet there in the late summer of 1882. Only low sheds and loose timber are at its place. The map of 1884 has it, so it is put in 1883.

**From CO.** [Judkins's panorama of the autumn of 1884](judkins-panorama.md) has the depot already, with a white north part and a grey south part. It is far off there, so the shape follows CC and the year follows CO. CO also shows the north wall of the Marshall Block white. Its place would be 2 m farther east by CO. CC meets the map to 0.7 px, so the map is kept.

## The hillside south of James

From Third Street up to the skyline, columns 1060 to 1750 of the scan, 277 buildings of the scene stood or may have stood in the winter of 1887 to 1888. 29 of them CM has measured, and they were only used for the camera. The other 248 fall into three groups.

| | Buildings |
|---|---|
| Measured | 20 |
| Seen, but not measurable | 25 |
| Hidden or not to be told | 203 |

Of the 203, buildings in front cover 100 and the hill itself 60. Another 40 should show by their place on the map, but the scan has only trees, haze or a pale spot there. These are mostly sheds and houses near the crest: FH0387, FH0390, FH0391, FH0501, FH0510, FH0519, FH0520, FH0522, FH0558, FH0573, FH0579, FH0582, PS0578, YT0005, YT0006, YT0031, YT0052, YT0053, YT0102, YT0104, YT0107, YT0109, YT0114, YT0117, YT0126, YT0141, YT0143, YT0161, YT0169, YT0171, YT0172, YT0176, YT0201, YT0204, YT0205, YT0212, YT0229, YT0231, YT0233, YT0354. The last three are missing from the picture altogether.

Heights are metres of the scene, in which high tide is at -54.65. At this distance a pixel is 0.25 to 0.4 m, so they are good to about half a metre.

| Building | Ground or floor | Eave | Ridge or top | What CC shows |
|---|---|---|---|---|
| Yesler mansion, LC0002 | -23.3 | -15.0 | -11.7, tower -6.3 | Three front parts under gables and a hipped roof, a porch along the front with its roof at -19.4, a square tower |
| Turner Hall, LH0026 | | | -14.9 | A long dark roof level across the picture |
| Court house, LH0032 | | -22.7 | tower -19.1 | The pale building with the square tower |
| Below Fifth on James, YT0028 | -16.1 | -9.6 | -6.8 | The long white house. A gallery of two storeys along the west front, its upper floor at -12.1 |
| YT0119 | below -21 | -14.0 | -10.9 | A narrow white gable to the west |
| YT0120 | | -6.3 | -5.2 | As in CZ |
| 515 Jefferson, YT0149 | | -2.2 | -0.4 | As in CM |
| 621 Cherry, FH0515 | 6.5 | 11.3 | | White, one storey and a half |
| Seventh south of Cherry, FH0528 | 6.4 | 9.6 | | White gable to the west, a low roof behind at 8.8 |
| 609 Seventh, YT0033 | 6.1 | 10.2 | 13.6 | White gable to the west |
| 704 James, YT0039 | 15.7 | 18.8 | 21, gable 23 | Long side to the west, with a gable in it |
| 623 James, YT0155 | 14.9 | 17.6 | | Low and long, white |
| YT0193 | 8.7 | 14.2 | 15.5 | Gable of the wing to the west |
| 513 Eighth, YT0209 | 32.0 | 37.4 | 40.2 | |
| 711 Jefferson, YT0195 | 35.7 | 39.1 | 42.6 | On the skyline at the right, with a porch |
| 706 to 708 Eighth, FH0395 | 33.5 | 39.8 | 43.5 | Hipped, on the terrace |
| 700 Eighth, FH0533 | 33.6 | 38.1 | 40.9 | Hipped, on the terrace |
| Eighth and James, FH0549 | 32.2 | 38.0 | 40.0 | Hipped, with a porch to 36.1 |
| 704 Ninth, FH0534 | 39.8 | 44.9 | 48.7 | Two gables |
| 611 Ninth, YT0044 | 38.0 | 43.6 | 46.1 | Dark, against the sky |

The mansion, Turner Hall and the court house have models of their own. The rest are fields of the records. Turner Hall had stood 2.5 m too high, because Jefferson Street ran in one slope from Third to Fifth. The map of April 1888 prints 80 feet at Fourth, which is -30.6. That of 1905 prints 90, which is -27.6, and GY of about 1900 agrees with it, so the street has that height now. The hall keeps its own floor of -29.2, half a storey below the street at its east end. The court house stands on its floor of -31.0 whatever the street does. The white picket fence of the terrace on Eighth Street, its three slanting fences and the levelled lots on Seventh are in `data/later/ground/yards-king-street-1888.json`.

**Seen, but not measurable:**

- The terrace at 312 to 322 James, 414 and 422 James and the tenements YT0123: only parts of the roofs show. The roof of 414 James is 2.5 m lower here than CZ has it in 1891, and that of the tenements 1.7 m. The records keep the heights of CZ.
- YT0108: a white gable 8.8 m wide with its peak at -15.6. The map has 5.5 m.
- YT0037 and YT0042: a white gable from column 1320 to 1338 with its peak at 12.6, which fits neither outline.
- FH0506, a bare frame or a ruin. FH0512, FH0523, FH0536, FH0537, YT0055, YT0131, YT0159, YT0160, YT0166, YT0218, YT0220, YT0222 and PS0584, and the older houses S1323, S1324 and S1325. A wall or a roof shows behind trees or without a clear edge.
- The Coppins water works, LC0006. The tower and the hipped house below it agree with the model.

**On the map of April 1888 but not in CC:** 610 James, YT0040, the house YT0156 above Sixth, and FH0539 on the skyline, where CC has only sky. They now begin after this winter.

**Without a record:** a white gable at columns 1316 to 1341, rows 320 to 334, below the mansion, and a white box at columns 1530 to 1543, rows 295 to 308. Neither is drawn.

## What is guessed

- The years in which the wharf, the hoist and the siding were built. Only the map and CC bound them.
- The fronts of the depot, the stable, the shops and the Marshall Block, which look away from the camera.
- The house behind the depot. CC has its gable, but the map gives no building that ends there.
- The colours. Only the light and dark of the photograph is followed.
- The lettering of the coaches.

## What is open

- **Two dark buildings without windows** stand between Yesler-Leary and the Occidental, from column 703 to 775. The corners fall on those of the three-storey boarding house at Third and Cherry on the map, CO0743, but the eave is four metres too low for it and there are no windows. It may be an older building on that lot, or one nearer.
- **Front Street 56 to 61** lies some 20 columns left of its walls on the map, or 3 m. The camera is not good enough at that edge of the print to move the row.
- **A car behind the stock car**, with ...BRAKE FREIGHT on it, stands on a second track that no map shows. It is left out.
- **Board of Trade and the stores on James Street** are hidden behind the roofs in front.
- The board with WARNER'S SAFE... and the railing at the far left are not modelled.
- **The painted sign of the Marshall Block** is on its back in the scene from 1882. CA shows the wall still bare in that year, and no source tells when it was painted.
- **616 Fifth**, whose ridge CC has 1.7 m higher than CM, and 414 James and the tenements YT0123, which CC has lower than CZ.
- **The houses at the right edge** below Jefferson. The print has faded there.
- The hill has more trees in the scene than in CC, and they cover some of its houses.
- Poles stand along Commercial Street in the scene. CC has fewer, and smaller ones.

## Other pictures

Not in the scene, and worth adding: [the same wharf by Peiser](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/2893), with the same hoist, and [the New England Hotel](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/6050) from the street.

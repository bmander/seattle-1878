# King Street wharf, winter of 1887 to 1888

[CC](http://127.0.0.1:3000/?photo=CC) · [CA, 1882](http://127.0.0.1:3000/?photo=CA)

CC looks from the coal dock at the foot of King Street to the north-east. A wharf with a hoist, two strings of freight cars, the depot, the St. Elmo Hotel and the livery stable are in front, the brick blocks of Commercial, Mill and Front streets behind, and the hill above them. All of the business part burned on 6 June 1889, so this is the last good look at the back of it. CA, by Carleton Watkins, looks over the same ground in 1882 from 70 metres away.

The map used beside it is the Sanborn map of April 1888.

## The camera

`python3 -m seattle.fits.fit_king_street_1888` solves CC and CA. CC had eighteen marks, nearly all on the hill a kilometre away. The corners, eaves and ridges of five buildings behind the cars now hold it too: the depot, the St. Elmo Hotel, the shops at 119 to 125 Main, the Union Livery stable and the New England Hotel. The map gives them a loose place, and the fit may move each of them. Every fourth hill mark and five lines of the houses are held back. The loss is robust.

| CC, px of 1800 | Before | After |
|---|---|---|
| Hill marks in the fit | 4.26 | 4.61 |
| Hill marks held back | 3.16 | 4.06 |
| Lines of the houses in the fit | | 0.69 |
| Lines of the houses held back | | 2.79 |
| Walls of the houses on the map, middle | 19.3 | |

The middle of the errors on the hill is 2.7 px, or 2.1 px at 1400 wide. The hill pays about half a pixel for the houses.

| | East, north, up, m | One standard error, m |
|---|---|---|
| CC | -714.2, -747.8, -44.0 | 2.2, 0.7, 0.2 |
| CA | -763.1, -703.1, -38.7 | 4.1, 2.1, 0.9 |

CA stays as it was, with 1.86 px in the fit and 1.66 px held back, of 1300. One thing speaks against it. The Marshall Block of 1882 is in both pictures. In CC its corners on the map are met to 0.7 px, without being in the fit. In CA they miss by 22 to 28 px, about 7 m. A camera for CA that takes them in stands 15 m away, puts the two nearest marks of the town 12 and 8 px off, and raises the error of the held-back marks from 1.6 to 2.5 px. So it was not taken. Which of the two is wrong needs another building at the foot of Main Street.

Above 6 px in CC is only `uphill cherry`, 13.5 px. It is 3 px off in CA. The mark in CC is on another object, or the point on the hill is wrong. The Episcopal spire is 5.2 px off. Two marks were left out, with the reason in `data/later/captions.json`: 22 is the place of another derrick, and 143 cannot be told on the scan.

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

**The cars.** The numbers on the inner track are 8486, 11996, 7088 and 8665, with a stock car among them and one car whose number is hidden. The car at the hoist reads 8483. 6466 was read before; the scan has 8486. Car 11996 comes out 10.3 m long. At the left edge stand a coach and a box car on the siding of the depot, and the end of a coach on the track to Ocean Dock. The siding was missing in the walk, and the map of 1888 has it.

**The signs.** ST ELMO HOTEL on the front, ST. ELMO HOTEL fading on the side, NEW ENGLAND HOTEL, SAN FRANCISCO STORE and DRY GOODS on the back of the Marshall Block, REAL ESTATE at the stable, and on the backs of Front Street HARDWARE CO., THE ARCADE, W. P. BOYD & CO. and DRUGS, A. B. STEWART & CO.

## The brick blocks

**The Occidental Hotel** ends at column 1107. The east corner it had in 1884 falls on 1111, and that of the enlarged hotel on 1224. So it had not yet been carried on to Second Street. The map of April 1888 has the longer form. The walk had it from the middle of 1887, and now has it from early 1888. Its three groups of windows, the eight chimneys and the few dormers of the south front follow CC, and so do the cornice at -32.0 and the top of the mansard at -27.0.

This rests on the date of CC, the winter of 1887 to 1888. An older date for CC would move the hotel back with it, but the scaffold on the Methodist spire speaks against one.

| | In CC | Before |
|---|---|---|
| Schwabacher's store on Mill Street, top | 16.7 m | 15.6 m |
| Front Street 56 to 60, top of the back wall | -35.8 | -38.5 |
| Front Street 61, eave of the south side | -30.0 | -32.5 |

The heights on Front Street now agree with the 40 and 56 feet of the map.

**The Yesler-Leary Building and the store of Miles** beside it are measured from eleven near photographs in [another chapter](yesler-leary.md), and the walk follows that. CC sees a bare wall over the roof of the store and seems to have that roof lower, at most 12.5 m over the street. EA, from near, has three full storeys and a cornice at 15 m. The near picture is followed, and what CC has there is open.

**From 1878.** The Brunswick Hotel, S127, once Squire's Opera House, fits as it was measured from photographs of 1880: its crown is at -38.0 there and at -38.1 here. Its hipped roof with a long lantern on top was not known before. The New England House, S398, had grown back to the alley and has a record of its own from 1883. The San Francisco Hotel, S384, is lower in CC than the model of 1878 and also has its later record from 1883.

**From CA.** The Ocean House, later the St. Elmo Hotel, was not yet there in the late summer of 1882. Only low sheds and loose timber are at its place. The map of 1884 has it, so it is put in 1883.

**From CO.** [Judkins's panorama of the autumn of 1884](judkins-panorama.md) has the depot already, with a white north part and a grey south part. It is far off there, so the shape follows CC and the year follows CO. CO also shows the north wall of the Marshall Block white. Its place would be 2 m farther east by CO. CC meets the map to 0.7 px, so the map is kept.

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
- **The painted sign of the Marshall Block** is on its back in the walk from 1882. CA shows the wall still bare in that year, and no source tells when it was painted.
- **The camera of CA** and the Marshall Block, as told above.
- Poles stand along Commercial Street in the walk. CC has fewer, and smaller ones.

## Other pictures

Not in the walk, and worth adding: [the same wharf by Peiser](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/2893), with the same hoist, and [the New England Hotel](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/6050) from the street.

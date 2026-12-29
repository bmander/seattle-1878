# Mill Street and Front Street before the fire · DU to EA, 1884 to 1889

[Compare the photograph](http://127.0.0.1:3000/?photo=EA). Mill Street is now Yesler Way, and Front Street is First Avenue. They met at the busiest crossing of the town. Banks, ticket offices, saloons and stores stood round it, some of wood and some of brick, and all of them burnt on June 6, 1889. Ten photographs in the scene look along these two streets. This page is about the houses beside the Yesler-Leary Building and the Occidental Hotel, which have pages of their own.

## The order of the photographs

The pictures do not carry dates that can be trusted, but things in them do.

| | What it has | Put in |
|---|---|---|
| EB | the first horse car, and an open lot west of the corner building | autumn of 1884 |
| ED | deep snow, the bank corner across from the hotel | January 1885 |
| DU | a board of the Daily Times, which began on May 3, 1886. The sign of F. C. Young on the rail. The lot still open | late 1886 |
| DV | bills for I. W. Baird's Minstrels. The board of the Daily Times and the sign of Young, as in DU. No new front beside Yesler Hall. A bare tree | winter of 1886 to 1887 |
| DW | bills for Nellie Boyd in Passion's Slave. The board and the sign are gone. The new front beside Yesler Hall | March 1887 |
| DX | barrels and a heap of earth in the street before the open lot | summer of 1887 |
| DY | the Miles store on that lot | end of 1887 |
| EA | the store, its steps and signs. The hotel being made longer | early 1888 |
| DZ | the Korn Building at South Second | June 1889 |

* **DW is the only one with a day.** [The Post-Intelligencer of March 20, 1887](https://www.loc.gov/resource/sn83045611/1887-03-20/ed-1/?sp=8) has Nellie Boyd at Frye's Opera House from March 23 to 25, with Passion's Slave on the first evening.
* **DV is open.** Baird's company is in the paper on May 21, 1885, on June 9, 1887, and on March 1, 1888. The first is before the Daily Times, whose board hangs in the picture. The other two are after DW, which has a front beside Yesler Hall that DV does not have yet. So there may have been a visit that was not found.
* **DX is open.** A bill on the pole begins with MONDAY. The rest was not read.

## The cameras

`python3 -m seattle.fits.fit_mill_street` solves six cameras together with the corners of the houses on both sides of the streets. The older fit used the Yesler-Leary Building alone, and houses on the other side of the street were up to 25 pixels off.

| | Marks | Error at 900 pixels wide |
|---|---|---|
| DV | 84 | 2.0 |
| DW | 62 | 2.2 |
| DX | 26 | 2.1 |
| DY | 21 | 3.3 |
| EA | 27 | 2.1 |
| ED | 5 | 2.2 |

The error is the root of the mean square. To test the fit, each house was left out in turn and then looked for with the cameras of the rest. The stores 604 and 606 and the Masonic Hall came back within 1.3 pixels in DV and DW, the corner store within 1.3 in DV, 4.2 in DW and 5.2 in DY. The bank corner came back within 2 in EA, 7 in DX and 9 in ED. DU, DZ, EB and EC keep the cameras that they had.

## IQ, from the roof of the hotel

The library has a print of 4000 pixels that no study here had used. It looks up Front Street from the west end of the roof of the Occidental Hotel. `fit_mill_street_roofs.py` solves the camera from:

* the walls of the west side that DW and DY measured,
* ten corners that DW shows too, eight on nos 61 to 63 and two on the Masonic Hall. Their places are not given to the fit but come out of both pictures,
* five heights on the front of Frye's Opera House, which CD measured,
* four lines that run level across the street,
* corners of five houses of the east side on the maps, held to 0.7 m only.

The walls and shared corners are within 2.8 pixels at 900 wide and the heights within 0.7 m. The corners south of Marion Street are within 1.1 m of the maps. The camera comes out 25.8 m below the zero of the scene. That is 2.5 m over the roof of the hotel as it is drawn, a metre more than a man standing there, and is not explained.

Two things do not agree. IQ has both corners of Frye's Opera House 2 to 2.6 m farther west than the map. And it has the cornice of the theatre behind the front about 1.6 m higher than the model, which no picture had measured. An earlier fit took that cornice as known. It stood wrong by up to 2 m on the east side, and is given up.

Marks that were not in the fit agree with it. The eave and the top of the front of the Masonic Hall are 6 cm from the heights that DV and DW gave. The walls of the fit come from DW and DY, so those are no free test. Up the street there is one: with the front of the saloon at x -327.6 its ends lie at y -463.1 and -442.8, and the map of 1884 has -463.1 and -442.9. The long row beyond begins on the north side of Columbia Street.

* **The day.** Firs stand at the curbs and flags hang over the street, as for the Fourth of July. A banner reads "Portlands vs. Seattles, base ball matches, Saturday & Monday afternoons, at race track". The Fourth was a Saturday in 1885 and a Sunday in 1886, and both fit. The library has about 1884, but Frye's Opera House was opened in December of that year. The brick stores 56 to 58 are missing, which DU has after May 1886, so 1885 is taken.
* **The wooden stores, XA0020.** Three false fronts stand where nos 56 to 58 were built later. The first is the Chicago Boot & Shoe Store, with the three windows and the brackets of S080. The third may be S1901. The second fills a gap of the scene of 1878.
* **The Masonic Hall, XA0005,** has its false front already.
* **The stepped shops, XA0015,** are not there yet. Two of the old shops stand in their place, XA0030, with a gallery and a tall flagpole over the walk. The ground of the third, beside Yesler Hall, is dug up.
* **Yesler Hall, XA0024.** One roof runs from Front Street to the back wall, behind a front of boards with a flat cornice. The photographs of 1878 to 1880 have two lower fronts there. When it was changed is not known.
* **Sullivan's Block, XA0025.** A hip roof cut off by a deck, a plain south side with one small window, and a front that stands above the eave.
* **The Clayton Block, XA0026.** The map of August 1884 has it of frame and that of 1888 of brick. IQ has the brick one, so it was built new by July 1885. It has five windows on each upper floor of the south side, wide and narrow in turn.
* **Three dwellings on Columbia Street, XA0027,** of one plan, each 0.6 m higher than the one below.
* **The gabled house on Cherry Street, XA0028, and the lodging house on Columbia Street, XA0029.** The scene had a flat roof on the first. IQ shows a gable.
* **What IQ does not show of the east side.** It sees no front on Front Street but from behind. The shop fronts, the north sides, the backs and all colours are guesses.
* **Open.** A building with five chimneys north of Sullivan's Block is not identified. The hardware sign at 704 Front shows only HARD, the rest is read from the trade on the map.
* **No. 61** has its south wall in bare brick. Its cornice is lower than it was drawn, with plain wall above.

* **Nos 61 to 66, LK0013 to LK0015.** The fronts stand 3.6 m farther west than on the map, in line with nos 59 to 61. DW, DY and IQ show no step there. IQ looks along the street, so by itself it cannot tell a front farther west from a wall farther north. Its rays cross those of DW at the gable of no. 62 and at both ends of the bay windows. By them the wall between nos 62 and 63 is 3 m north of the map, and the north wall of no. 66 is on the line of the map. So nos 63 to 66 are 12.8 m wide here and 15.5 m on the map. Why they differ is open. They stood by 1885.
* **The Union Block and Toklas & Singerman, LK0016 and LK0017,** go back to the same line. DY has the front of the Union Block running on behind the bay window of no. 66. DW still has the roof of the wooden houses there in March 1887, so the block starts after it.
* **The saloon row, XA0021, and the corner of Columbia, XA0022.** One false front with three hooded windows covers two houses of the map. A narrow store with a tall blank front stands at its south side. The low store to the north has a wide roof over the walk that goes round the corner.
* **The long row, XA0023,** runs from Columbia Street almost to Marion Street behind one low front. It takes the place of LD0018 and of the separate shops of the maps.

## The south side of Mill Street

* **The line of the street.** All houses on the south side stand 1 to 3 m farther north in the photographs than on the maps. Korn's corner and the bank corner agree on one line.
* **Schwabacher's store, LK0008.** Its front was moved 1 m.
* **The low house with the bills, XA0009, and the drug store, XA0008.** Both are in EA only.
* **The bank corner, XA0007.** Two floors of wood with a cut corner, a deep cornice on brackets, two urns and a tall sign on the roof. In DX the words UNION TICKET OFFICE are over the corner door, and the lawyers Peterson and Faden have the window above.
* **The frame block, XA0011.** ED has a light front of two floors beside it, with one cornice over some 20 m. It stands on the ground of 17 Mill Street.
* **The Occidental Grocery, XA0012.** The model is that of 1880. It was moved to the later line of the street with its neighbours, for no later picture shows it. The camera of DW stands 2.4 m over the floor of its balcony, and the picture was probably taken from there. The camera of DV stood on the walk below. The house is set back so far that the edge of the balcony stays out of DV. How far it really stood is open.
* **The furniture store, XA0013.** The map has it clad in iron, and EA has FURN on a sign over the walk.
* **The Korn Building, XA0010.** Three floors of brick at the corner of South Second, with a cut corner and a porch. DZ was taken on the day before the fire, from the corner across.

## The north side of Mill Street

* **The Miles store, LK0002.** EB, DU and DV look over an open lot to the wall of the Post Building. The reading of the map of 1884 had the store there already. Miles had a shop in the corner building in March 1887, for his name is at its foot in DW. The belts and the cornice of the front fit EA within 10 cm.
* **The Post Building, LK0003.** Two floors, with pointed windows in pairs, balusters below them, a cornice on a cove and a round hood. Its west wall is of brick, with a painted board of a lumber company. The left part of the board is outside the picture.
* **The walk, XA0014.** It is some 6 m wide and level with the doors of the store. Seven steps lead down at its west end. The clock of the jeweller hangs from a mast at the curb. EA and DX agree on it within half a pixel.
* **The poles.** The one before the corner building meets in EA, DX and DZ within 1 pixel. The heights of the poles on both sides are measured in these three pictures.

## Front Street at James

* **602, XA0001.** A store of two floors at the corner, with a long wall on James Street that was let for bills. The map of 1884 still has the house of the Yeslers there.
* **604 and 606, XA0002 and XA0003.** A plain front with the board of a dress maker, and a front with a cornice in two steps.
* **608 and 610, XA0004.** Low shops of 1878 with new fronts under one roof over the walk.
* **The Masonic Hall, XA0005.** The hall of 1878 with a false front, two cornices and a pediment.
* **The Occidental Hotel from the west.** `seattle/fits/fit_mill_street_hotel.py` solves its west end and the camera of ED together, with DX held. ED stands 1.1 m lower than before and is right to 1.5 pixels with 20 marks, where it had 2.2 with 5. The west wall is 4.2 m wide, not 4.9 as on the map. James Street has three oriels, at 4.8, 19.8 and 34.6 m from the west, within about a metre. The tower roof, its dormer, the thin chimneys and the pairs of windows are drawn from DX. The basement with the arch of the brokers is that of DZ. The light colour of the walls is a guess from EB and DZ.
* **The furniture store, XA0013,** now stands 1 m farther back. DZ was taken from its front and has no wall of it in view.
* **DZ alone** has timbers on the street, XA0018. DZ and EC have an eight-sided sign and a post with street names, which meet within 3 pixels. Both awnings of the bank building are drawn from EA and DZ. EC has them rolled up.
* **The awnings of the bank corner.** DX has two of them side by side, the first with the name of Charles Naher and a watch painted on it, and a dentist's board over the window beside it. EB has one of the two already in the fall of 1884, and the rail of the walk.
* **The road at Commercial Street.** The barrels, the heap of earth and the curb of DX meet at -52.6 m, and the steps in EA end at -52.45. The ground of 1878 lay 1 m higher there in the scene. The later road goes down to that height from Front Street.
* **Roofs over the walk at Cherry Street, XA0019.** Three narrow outlines on the maps stood as sheds in the road of DW and DY. They are drawn as roofs on posts. No picture shows them near.
* **The walk of the bank corner, XA0017.** A pole with six arms, a clock on an arm, the sign of a piano store, that of Booth & Briscoe, searchers of records, a white lamp and a booth. DU and DV have a board of the Daily Times too. The clock and the board meet within 3 pixels in DU, DV and DW. The first letter of Booth is hidden and is a guess.
* **The poles of Front Street, V-ms-front.** The second and the third stand within a pixel of their places in DU, DV and DW.
* **Front Street 612 to 616, XA0015.** One stepped front of boards on the shops of 1878, S506 to S508. DV and DW both have it. Its ends and its step are within 3 pixels of the edges of those shops.
* **The new front of Yesler Hall, XA0016.** DW has it and DV does not, so it was built in the winter of 1886 to 1887. Its width and the side to Cherry Street are guesses.
* **Front Street 56 to 60, LK0010 to LK0012.** Drawn anew: a cove with ribs under a slope of tin, narrow windows in groups, and a small gable on no. 59. DW, DY and EC put the fronts 1 to 3.5 m farther west than the maps and the side walls 1 to 2.6 m farther north. CC has the back of the row 3 m farther north too. CO and CP have the back walls on the line of the map.
* **The curb, XA0006.** A dark pole, a pale one with five arms, a third with arms both ways, a lamp on a base of brick, a ramp, and a tree cut back to two stems.

## What is guessed

* The colours. All ten pictures are in one tone.
* The months of building, except where the table above holds them.
* The backs of all houses, and the shop fronts behind awnings, people and signs.
* The words on bills and boards where they are too small to read are left out.

## Still open

* The two corners of the hotel that lie farther up Mill Street are 4 to 7 pixels off in DX and EA. Both cameras want the hotel shorter there.
* DU, EB and EC were not solved again.
* **Front Street 61 to 74.** Only the setback is measured. How far the fronts of the Union Block and of Toklas & Singerman stand back rests on DY alone.
* The east side of Front Street beyond Cherry follows the maps. IQ shows its hardware store, a restaurant with a hipped roof and a long row of awnings, which are not drawn.
* **Mill and Commercial.** S105, the corner of 1878, ended in 1889 in the scene. EA has a low drug store there and the map of 1888 has other houses, so it ends in 1886.4 now. The day is a guess.

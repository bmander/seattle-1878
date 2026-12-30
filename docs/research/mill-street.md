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
| DV | 84 | 2.1 |
| DW | 70 | 2.1 |
| DX | 26 | 2.1 |
| DY | 21 | 3.4 |
| EA | 27 | 2.1 |
| ED | 5 | 2.2 |

The error is the root of the mean square. To test the fit, each house was left out in turn and then looked for with the cameras of the rest. The stores 604 and 606 came back within 1.3 pixels in DV and DW, the Masonic Hall within 2.8, the corner store within 1.8 in DV, 3.2 in DW and 5.9 in DY. The bank corner came back within 2.3 in EA, but 11 in DX and 14 in ED. DU, EC and EE were turned with the building, as the next section says, and are otherwise as they were. DZ and EB keep the cameras that they had.

## The direction of the bank building

The cameras are held by the Yesler-Leary Building, so a camera is wrong by as much as the building is. The first fit had it turned 0.8 degrees too far to the west. Near the corner nobody could see that. But in DW Frye's Opera House, 200 m up Front Street, came out 21 to 24 pixels off, though the house itself stands right: CD, CF, CO and CP agree on it with the maps.

* **DV and DW** see far up Front Street and ask for a turn of 1.6 degrees.
* **DX, EA and ED** look along Mill Street and ask for 0 to 0.3. With 1.6 degrees the west end of Mill Street goes 2 to 3 m off the maps.
* **All together** are best at 0.7, and the curve is flat from 0.3 to 1.
* **The map of 1888** asks for 0.8 on Front Street and 1.1 on Mill Street.

So the front on Front Street now has the direction of the map, and the building and its cameras are turned clockwise by 0.8 degrees round the corner. The opera house and the south wall of the Clayton Block are within 4.2 pixels in DW, the dome of the opera house within 1.6. Before the turn the errors above were lower by up to 0.1 in five of the pictures.

Whatever was measured from these cameras moved to where the corrected ones see it: the stores on the east side, the walks, the poles and the signs. The houses west of Front Street were set back to the side walls of the map, which the older cameras had seemed to contradict.

## IQ, from the roof of the hotel

The library has a print of 4000 pixels that no study here had used. It looks up Front Street from the west end of the roof of the Occidental Hotel. `fit_mill_street_roofs.py` solves the camera from:

* the side walls of the houses on the west side as the maps have them, for the distance along the street,
* ten corners that DW shows too, eight on nos 61 to 63 and two on the Masonic Hall. Their places are not given to the fit but come out of both pictures,
* five heights on the front of Frye's Opera House, which CD measured,
* four lines that run level across the street,
* corners of five houses of the east side on the maps, held to 0.7 m only.

The shared corners are within 2.6 pixels at 900 wide and the heights within 0.6 m. The corners of the east side are within 1.7 m of the maps. The camera comes out 27.0 m below the zero of the scene, some 1.2 m over the roof of the hotel as it is drawn, which is right for a camera on a stand. The fit before the turn had it 1.1 m higher.

The cornice of the theatre behind the front of the opera house came out about 1.6 m higher than the model with the camera before this one. No other picture has it, and it was not measured again.

The houses farther up on the west side, XA0020 to XA0023, moved with the camera, by 0.8 to 1.9 m towards the street and by up to 0.8 m in height. The front of the saloon, XA0021, is about 15 m wide in the picture and 20 m as drawn, so it covers one house of the map and not two. That is open.

* **The day.** Firs stand at the curbs and flags hang over the street, as for the Fourth of July. A banner reads "Portlands vs. Seattles, base ball matches, Saturday & Monday afternoons, at race track". The Fourth was a Saturday in 1885 and a Sunday in 1886, and both fit. The library has about 1884, but Frye's Opera House was opened in December of that year. The brick stores 56 to 58 are missing, which DU has after May 1886, so 1885 is taken.
* **The wooden stores, XA0020.** Three false fronts stand where nos 56 to 58 were built later. The first is the Chicago Boot & Shoe Store, with the three windows and the brackets of S080. The third may be S1901. The second fills a gap of the scene of 1878.
* **The Masonic Hall, XA0005,** has its false front already.
* **The stepped shops, XA0015,** are not there yet. Two of the old shops stand in their place, with a gallery and a tall flagpole over the walk. The ground of the third, beside Yesler Hall, is dug up.
* **The east side** up to Columbia Street is measured in IQ but not drawn from it yet: Yesler Hall under one roof, the hip roof of Sullivan's Block, the brick Clayton Block, three dwellings and a lodging house on Columbia Street. The commit "Correct the camera of IQ and the east side drawn from it" has models for them, taken out again.
* **No. 61** has its south wall in bare brick. Its cornice is lower than it was drawn, with plain wall above.

* **Nos 61 to 66, LK0013 to LK0015.** The fronts stand 1.6 m farther west than on the map, in line with nos 59 and 60. DV, DW, DY and IQ show no step there. If the side walls are those of the map, the four pictures agree on the line of each front within 0.8 m as far as no. 63. At the north end of no. 66 DW has it at -330.0 and IQ at -331.1. The rays of DW and IQ cross 1 to 1.5 m south of the map at the gables of nos 61 and 62, and 1.3 m north of it at the south window of no. 63. These stay open. They stood by 1885.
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
* **The poles of Front Street, V-ms-front.** They were placed before the turn and moved with the cameras. DU, DV and DW then agree on the first two within a pixel, on the third within 2.2 and on the fourth within 3.3. The second leans in DW and is drawn upright, so its top is 6 pixels off there.
* **Front Street 612 to 616, XA0015.** One stepped front of boards on the shops of 1878, S506 to S508. DV and DW both have it. Its ends and its step are those of the shops, and its front stands some 1.6 m behind theirs.
* **The new front of Yesler Hall, XA0016.** DW has it and DV does not, so it was built in the winter of 1886 to 1887. Its width and the side to Cherry Street are guesses. It is drawn on the line of the map, round the wing of the hall. DV and DW would have it 1.7 m farther back, and IQ has the corner of the hall 1.5 m off the map the other way.
* **Front Street 56 to 60, LK0010 to LK0012.** Drawn anew: a cove with ribs under a slope of tin, narrow windows in groups, and a small gable on no. 59. DV, DW and DY put the fronts 1.1 to 1.6 m farther west than the maps. The side walls are those of the maps, and CO and CP have the back walls there too. CC has the back of the row 3 m farther north. But it has the Yesler-Leary Building as far north as well, so that is an error of CC.
* **Sheds in the road at Columbia Street, CO0493.** The map of 1888 has narrow outlines there. DW has an open street at that place, so they start after it.
* **The curb, XA0006.** A dark pole, a pale one with five arms, a third with arms both ways, a lamp on a base of brick, a ramp, and a tree cut back to two stems.

## What is guessed

* The colours. All ten pictures are in one tone.
* The months of building, except where the table above holds them.
* The backs of all houses, and the shop fronts behind awnings, people and signs.
* The words on bills and boards where they are too small to read are left out.

## Still open

* The two corners of the hotel that lie farther up Mill Street are 4 to 7 pixels off in DX and EA. Both cameras want the hotel shorter there.
* **The turn of the bank building.** 0.8 degrees is what the map and all pictures together ask for. DV and DW alone still ask for twice that, the pictures of Mill Street for less.
* EB and DZ are held by the hotel too and were not turned. In them the bank building is now a little off, by some 1 to 2 pixels to the side. The Occidental Hotel and the south side of Mill Street stay where they were.
* DU and EC were not solved again. DU is off by up to 9 pixels at the bank building itself.
* **Front Street 61 to 74.** Only the setback is measured. DV and DW have the north end of the Union Block at -329.2, DY at -330.3 and IQ at -331.1. The block is drawn at -330.3.
* The east side of Front Street beyond Cherry follows the maps. IQ shows its hardware store, a restaurant with a hipped roof and a long row of awnings, which are not drawn.
* **Mill and Commercial.** S105, the corner of 1878, ended in 1889 in the scene. EA has a low drug store there and the map of 1888 has other houses, so it ends in 1886.4 now. The day is a guess.

# The hollow below the Denny Hotel, about 1892

Notes on photograph CT, "Denny Hotel, Capitol Hill and First Hill", by A. J. McDonald. The scan
has 1500 x 637 pixels. It looks east by south over the lots between Sixth and Ninth, Pike and
Olive, and on to the hills. A pixel is 11 cm at Sixth, 17 cm at Seventh and 22 cm at Eighth.

The plan is that of the Sanborn map of 1893. `seattle/fits/fit_denny_swale_1892.py` solves the
camera, and `src/later/landmarks/denny-swale-1892.js` has the models.

## The camera

| | before | now |
|---|---|---|
| marks | 7, all far away | 44, from Sixth to Capitol Hill |
| middle error of the marks in the fit | near houses 20 to 40 px too low | 0.8 px |
| worst mark in the fit | | 6.3 px |
| marks held back | none | 14, middle 2.2 px, worst 14.1 px |
| lift | 4.1 m | none |

The camera stood at x -69.4, y 598.5, z 14.9, with an uncertainty of 4.0, 1.8 and 1.3 m. That is on
the slope at the south end of the brow, below the hotel and not in one of its windows. The lens
takes in 37.5 degrees, give or take half a degree.

Each house in the fit may stand up to about half a metre off its place on the map. With every
house held to the map the middle error is 2.0 px and the worst 11.6 px. That worst one is the
north corner of the laundry's barn, where a dark passage hides the edge.

The heights rest on the numbers printed at the corners in 1893, on the walks of Seventh and Pine,
and on two eaves that BY gives. These two kinds of evidence differ by about a metre at the right
side of the picture. BY has the eave of 1422 Seventh at -5.7 and CT has it at -4.9. The fit lies
between them. So a height near Seventh is right to about half a metre, and one at Eighth or
beyond to about a metre.

The mark that is 14 px off is the spire of the Unitarian church in Viewfinder. Its height there
was taken from CT with the old camera, so it proves nothing about the new one.

## Heights of the houses

In metres of the scene, where the printed 100 feet is -24.5. These are 45 houses. The ridge or
the eave of some was hidden, and then the number follows from the part that shows.

| record | house | floor | eave | ridge | own model |
|---|---|---|---|---|---|
| DE0549 | Tenements, 1626 Seventh | -24.9 | -15.3 | flat | yes |
| DE0550 | shed on the slope | -14.0 | -11.9 | -11.4 |  |
| DE0551 | white cottage above Seventh | -13.4 | -10.5 | -7.8 |  |
| DE0552 | German Evangelical Church | -24.0 | -20.3 | -15.8 | yes |
| DE0553 | Stores and lodgings, 1616 to 1620 Seventh | -22.4 | -15.0 | flat | yes |
| DE0575 | Dwelling, 1623 Eighth | -9.8 | -6.5 | -3.1 |  |
| DE0579 | Two dwellings, 1613 and 1615 Ninth | -7.2 | -1.6 | 2.7 |  |
| DE0659 | Furnished rooms, 1523 Sixth | -20.6 | -18.6 | -15.4 |  |
| DE0666 | 1608 Sixth | -26.2 | -20.8 | -19.8 |  |
| DE0667 | white stable on the alley | -27.0 | -22.5 | -21.3 |  |
| DE0668 | galleries behind 1607 Seventh | -23.2 | -18.1 | flat |  |
| DE0671 | Cascade Laundry barn | -26.6 | -21.0 | -19.2 |  |
| DE0673 | galleries beside them | -23.2 | -18.2 | flat |  |
| DE0677 | Two dwellings, 616 and 618 Pine | -24.1 | -18.2 | flat |  |
| DE0678 | Dwelling, 1601 Seventh | -22.6 | -17.1 | -14.6 | yes |
| DE0682 | Portland Cracker Company | -24.5 | -17.2 | flat | yes |
| DE0685 | house on the alley south of Pine | -19.5 | -12.2 | flat |  |
| DE0686 | Candy Block, Portland Cracker Company | -24.2 | -15.0 | flat | yes |
| DE0688 | white shed | -11.3 | -9.4 | -8.9 |  |
| DE0690 | 1522 Seventh | -11.9 | -6.4 | -4.0 | yes |
| DE0699 | Tenements, 1516 Sixth | -20.7 | -15.3 | flat |  |
| DE0702 | 1518 Seventh | -12.8 | -4.8 | -2.0 | yes |
| DE0710 | cottage behind 1603 Eighth | -8.0 | -5.5 | -4.2 |  |
| DE0713 | House, 1603 Eighth | -8.2 | -1.6 | 1.4 | yes |
| DE0714 | house north of Pine, above Eighth | -5.0 | -0.2 | 1.8 |  |
| DE0717 | Dwelling, 815 Pine | -4.9 | 1.6 | 5.0 |  |
| DE0718 | House, 1530 Eighth | -6.1 | 1.6 | 6.7 | yes |
| DE0719 | House, 1529 Eighth | -7.3 | -0.9 | 3.9 | yes |
| DE0725 | second house south of 1530 Eighth | -5.7 | -0.4 | 2.0 |  |
| DE0730 | third house | -6.6 | -2.0 | 0.3 |  |
| DE0791 | Crescent Manufacturing Company, 1512 Sixth | -22.6 | -14.9 | flat | yes |
| DE0794 | 1514 Seventh | -12.8 | -4.8 | -2.0 | yes |
| DE0802 | house on the alley near Pike | -12.3 | -8.4 | -7.3 |  |
| DE0804 | white gable on the alley | -16.4 | -14.0 | -11.6 |  |
| DE0814 | Two dwellings, 602 and 604 Pike | -20.0 | -12.8 | -10.6 | yes |
| DE0823 | Dwelling, 622 Pike | -16.0 | -10.7 | -8.6 |  |
| DE0826 | fourth house | -5.6 | -0.3 | 1.5 |  |
| DE0836 | Dwelling, 1508 Eighth | -7.3 | -3.2 | -0.1 |  |
| UN0115 | Tenements, 701 to 711 Pike | -12.4 | 1.5 | flat | yes |
| UN0119 | Dwelling, 1428 Seventh | -9.4 | -5.1 | -2.4 |  |
| UN0144 | Stores, 723 and 725 Pike | -9.2 | -5.7 | flat |  |
| UN0145 | Double dwelling, 807 Pike | -8.1 | -4.2 | -1.8 |  |
| UN0146 | Dwelling, 811 Pike | -6.3 | -3.1 | -0.5 |  |
| UN0256 | First Unitarian Church | -7.6 | -3.3 | 3.4 | yes |
| UN0842 | Blacksmith and wagon shop, 1418 Eighth | -4.4 | -1.2 | flat |  |

1422 Seventh, UN0136, has its heights and its model from BY and keeps them.

## How many buildings

The count takes the ground from Fifth to Terry and from Pike to a little north of Olive, and the
buildings that stand there in the model at the date of CT.

| | buildings |
|---|---|
| measured: the 45 in the table, 1422 Seventh and the two power houses | 48 |
| in sight of the camera in the model, but not measured | 33 |
| inside the frame, but hidden or almost hidden | 87 |

The two lower rows come from the drawing that tells which photograph shows which building, and not from
the picture itself. Those not measured stand in the dark on the slope toward Ninth, behind the steam, or
crowded along Pike, where their edges cannot be told apart. Their heights follow the storeys on the map.
About half of the hidden ones are sheds. One more building is known by what it does not hide:

- **The Skookum planing mill, DE0522,** at Fifth and Olive. CT looks over its place at the houses of the
  hollow. So its roof stays below about -6 at the front and -3 at the back. The record had two storeys, but
  the sheet of 1893 gives the main part one storey over an open basement. It also names an electric motor, so
  the tall iron chimney that the model gave it is gone. The heights below that limit are guesses.

## What the picture shows

- **Tenements, 1626 Seventh.** The back has three floors. The record had two.
- **German Evangelical Church.** The pastor's house is at the west end and has two dormers. A low
  wing with the school stands beside it. The belfry is over the door on Seventh.
- **Seattle Steam Candy Company.** The name fills the wall over six windows. On the map of 1893 the
  same building is the Portland Cracker Company's candy block.
- **The steam** that crosses the picture does not come from the candy factory. It leaves a pipe on the
  roof of the power house of the electric cars. The pipe stands within two metres of the place
  that the plan of the engine room gives to the exhaust of the engines.
- **The two dark chimneys** that cut the frame belong to the Home Electric engine house, at the left,
  and to the power house of the cars. Both plants have one chimney here. The map of 1893 has a
  second one at the car house and an empty base at the other.
- **1518 and 1514 Seventh** are a pair, each the mirror of the other, with a bay, a white cornice and
  a small gable.
- **701 to 711 Pike** is dark on the north and light on the west. A white panel on the blank wall at
  Seventh is painted with something that cannot be read.

## The ground

The hill of 1878 lay up to 6 m too low between Seventh and Eighth and up to 3 m too high along Pike.
Pine, Pike, Seventh, Eighth and Ninth now have the printed heights at more corners. Between them the
yard `Y-denny-swale` runs through the feet of the houses. Pine is highest at Eighth, 157 feet, and
falls to 148 at Ninth. Plank walks run up both its sides.

Fences, a low wall, a board with bills, four poles and some brush are in
`data/later/ground/yards-denny-swale-1892.json`.

## Not there yet

- **The car painting shed, DE0862.** The map of 1893 has it on posts behind the car house. CT looks
  through its place at the roofs on Sixth, so it was built after the picture.

## Guesses

- The sides away from the camera: all fronts on Seventh and Pike and the east sides.
- The sashes, doors and colours. The picture gives light and dark, not colour.
- The roof of the Home Electric engine house. It lies below the picture's edge, and that is all CT
  says of it. The map writes 25 and 30 feet for its walls, and the lower eastern half is ours.
- The roofs of the six dwellings on Pine, DE0650, and of the stable DE0672. Only their dark
  backs show.
- The year. The buildings allow 1891 to 1893.

## Open

- The wall with READ THE PRESS is at Terry Avenue, on ground that photograph BF covers.
- A white tower at u 1352 to 1366, v 285 to 320, on First Hill, has no record that I could find.
- The white rectangle at u 1028 to 1087, v 385 to 420 is taken for the wagon shop at 1418 Eighth. The
  map gives that shop only a small place, so this may be another building.
- A light roof at the lower right, u 1400 to 1495, v 580 to 605, may be the drying platform of the
  Chinese laundry, DE0859. It reaches further north than the laundry does on the map.
- The map has iron chimneys on the two factories on Sixth. I could not find them in the picture.

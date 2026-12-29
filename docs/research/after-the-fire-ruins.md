# The ruins of June 1889 · EE, BN, CV, HK, HL

[Compare the photograph](http://127.0.0.1:3000/?photo=HK). The fire of June 6, 1889 burnt the town from the water to Second Avenue. For some weeks the walls of the brick houses stood by themselves. By the time of CV most of the high ones were down and business went on in tents. Five photographs of these weeks are in the scene, and the walls are measured in them.

## The photographs

| | From | What it shows | In the scene |
|---|---|---|---|
| EE | the crossing of Front Street and Yesler Avenue | the iron corner of the Yesler-Leary Building | 1889.45 |
| BN | Commercial Street at Washington Street | the bank of Dexter Horton without a roof | 1889.45 |
| HK | a window of the Boston Block | the fronts on Front Street, a new floor on Second Avenue | 1889.452 |
| HL | Yesler Avenue at Post Street | the backs of the same stores, the inside of the Post Building | 1889.45 |
| CV | the south-west | the bank with a new roof, cellars, pile drivers, tents | 1889.55 |

HK and HL are new. They are [Prosch Washington Views 167](https://digitalcollections.lib.washington.edu/digital/collection/prosch_washington/id/167) and [Boyd and Braas 93](https://digitalcollections.lib.washington.edu/digital/collection/boydBraas/id/93) of the University of Washington Libraries. Both are cut to the print. The days within June are guesses.

## The cameras

`python3 -m seattle.fits.fit_after_the_fire_ruins` solves HK and HL from the lines of the walls on the map of 1888. The heights of the storeys are solved with them. Errors are in pixels of a picture 900 wide.

| | Place x, y, z | Good to | Error | Held out |
|---|---|---|---|---|
| HK | -206.4, -424.3, -32.3 | 1 m | 1.6 | wall of 623: 0.9, north edge of 709: 2.1, pier of 711: 6.2 |
| HL | -402.9, -559.7, -49.9 | 0.8 m | 2.7 | wall between 625 and 623: 3.7 |

* **HK.** The walls alone put the camera 1.8 m behind the front of the Boston Block, give or take 2.4 m. So it looked out of a window there, on the third floor, and the fit now holds it to the front.
* **HL.** A first solution without the Post Building stood 16 m further south, off the street. Two corners of that building bring the camera to the middle of Yesler Avenue.
* **A check.** HK sees the fronts and HL the backs. The heads of the windows of the third floor come out at -34.3 and -34.2, those of the second at -39.15 for number 627 and -39.2.
* **EE.** Its camera stays. It gives both corners of the Post Building on Yesler Avenue within one pixel, and they had no part in its solution. But it sees the party wall of 623 Front Street 3.5 degrees left of where the map and HK have it. No other camera brings both together. This is open.
* **BN and CV.** Both stay. The foreground of CV fits better with its camera 0.65 m higher. That is left to the work on the hill in the same picture.

## What stood

Heights are those of the scene. The street lies at -51.2 at the corner of Yesler Avenue, 0.8 m lower than the feet printed in 1888. EE shows men on earth there, 1.8 m below the door of the bank.

* **613 to 619 Front Street.** The ground floor of the front: a piece of brick with three openings, then a girder on thin iron columns. Its top is broken between -45.5 and -42.6.
* **623.** Two party walls to -36.4 with their flues, and one metre of the white cornice. The front had fallen.
* **625.** The front to -38 with four windows over two wide openings.
* **627.** The front to its parapet at -31.1. Two rows of four windows.
* **The Safe Deposit Building.** The front with its gable to -28.8, arches on the street, and the north wall with stepped top and eight flues. The backs of 627 and of this house have three rows of eight windows.
* **705 to 713.** One front, number 709, 7.5 m wide, stood by itself to -32.2 with round arches above and low ones below. Beside it only girders were left, a low back wall, and a slab of one party wall with a flue.
* **The wall of the Union Block.** Broken in steps from -28.5 at a flue on the street to -33.2 at the back.
* **The Post Building.** HL shows the back room with three windows to a floor and white paint below, and the cellar wall on the west side. EE shows the front on Yesler Avenue and the wall toward the Miles store, with one piece 3 m higher than the rest.
* **The Yesler-Leary Building.** As in [its own chapter](yesler-leary.md), with the plaster and a chimney shaft on the party wall added.
* **The bank of Dexter Horton.** One storey of stone, 16.75 by 20.35 m. The front is from BN, the plastered side with its door and two barred windows from both BN and CV. Later it has a canvas roof and three chimneys.
* **The Marshall Block.** Two walls of its cellar in the foreground of CV, one with plaster, one with three arches. Brick lies up to the street on one side.
* **The store of Schwabacher Brothers.** HK shows its north wall. BN has the south wall at its full length, far off in the haze. In CV a piece of it with two rows of six windows still stands, and four openings of the ground floor.
* **East of Front Street.** One wall alone by Cherry Street and burnt poles in HK. In CV a store without a roof stands further south, with a bare south wall. HK has only burnt ground there in June, so it was going up.

* **The corner in EE.** Brick on the burnt walks of both streets, five charred poles, timbers that lean on the iron front, a plank up to the door of the bank and the beam that had been the edge of the walk.
* **Commercial Street in BN.** Two burnt poles and a stump at the corner, two poles near the camera, a safe, a hydrant and the rails of the horse cars.
* **Front Street in CV.** A scaffold of a new house on the east side, 34 m long, and a long pale cellar wall on the west side.

On Washington Street stand the brick stacks, the steam hoist, a cart, boxes and barrels of CV, and two pile drivers at the edge where the burnt planks ended. The nearer driver is 10.8 m high, the other 12.2 m. HK has the floor of a new store half laid on Second Avenue, with the board of L. A. Treen. The tent that came after it is a record of its own.

## The ground

Thirteen streets of the burnt blocks have records of their own from the fire until they were raised in 1890. Their heights are the feet printed in 1888 and what BN and CV give beside the bank. The lots and cellars are in `data/later/ground/yards-after-the-fire-ruins.json`. HL shows the lot west of the Post Building about 1.5 m under the street.

Front Street runs straight on to Yesler Avenue here, between the stores of HK and the block east of it. The record of the street before the fire, `R-front-14`, bends to the west below Cherry Street and passes through the stores 613 to 625. That record is older than this work and has not been changed.

## Guessed and open

* The loose brick, timber and iron lie by chance. Only the heaps are measured.
* How deep the scaffold on Front Street is, and the tops of the two near poles in BN.
* The colours. The pictures only tell light from dark.
* The day on which each ruin was pulled down. The high ones end at 1889.485, late in June, since CV no longer has them.
* The front of the Post Building behind the men in EE, and the wall between its two high pieces.
* The wall of 623 in EE, as told above.
* The shape and the name of the new store east of Front Street. Only two of its sides are seen.
* The ruins of the Occidental Hotel and of Frye's Opera House are those made before. [seattle 2416](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/2416), [seattle 3056](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/3056) and [Boyd and Braas 28](https://digitalcollections.lib.washington.edu/digital/collection/boydBraas/id/28) show more of the hotel than the model has.

# Pike, Union and Third in Judkins's panorama, autumn 1884

[The university and First Hill, U](http://127.0.0.1:3000/?photo=U) · [The town and the bay, CO](http://127.0.0.1:3000/?photo=CO) · [Second Avenue in summer, CP](http://127.0.0.1:3000/?photo=CP) · [Third Avenue in summer, GU](http://127.0.0.1:3000/?photo=GU) · [Pike Street and First Hill, GV](http://127.0.0.1:3000/?photo=GV)

U and CO are two plates from one tripod on the south slope of Denny Hill. They have the blocks at Pike, Union and Third in front, close enough to count windows. This page has the houses that are measured there, and the ground between them.

## How a house is measured

`python3 -m seattle.fits.fit_judkins_1884` takes the corners of a house as they are read in U, CO, CP, CI, GU and GV, and solves its place, its sides, the height of its walls and the rise of its roof. `data/judkins-1884.json` has the corners. The cameras stay as they are. [The page on the panorama](judkins-panorama.md) has its date and the camera, and the buildings of the town in CO.

One tripod gives the direction of a corner and not how far away it is. The distance comes from the map of 1884. A house may stand about a metre beside its place there, and each wall some 30 cm. The middle error of a corner in U is about one pixel of a scan 2342 wide. That is 6 cm at Third and Pike.

The windows and doors on the sides that a photograph shows are read from it. The other sides follow the rule for houses of that kind. Each record names what is guessed.

The sheet of 1884 lies about 1.8 m too far west along Third between Pike and Pine, by the houses there.

## Two sharper scans

GU and GV are pictures on Paul Dorpat's site. [GU](https://pauldorpat.com/x-swedish-luth-denny-knoll-f-denny-hill-c85web/) is the left part of CP at more than twice its scale. [GV](https://pauldorpat.com/2-fm-d-hill-c-1885-web/) is the plate of CN at 1.26 times its scale. `python3 -m seattle.fits.fit_judkins_1884_views` solves both cameras from the houses measured in U. Marks that were kept out of the solution are off by 2.8 pixels in GU and 2.9 in GV in the middle, of 1400. That is some 1.8 pixels at a width of 900.

GV and U share 338 features that lie on one another to within a pixel, so the two are plates from one tripod. The shadow of the church tower lies on the roof in the same place in both. They were probably taken on the same day, and CN with them.

## The houses

| Record | Building | What the photographs show |
|---|---|---|
| UN0002 | Double dwelling, 315 and 317 Pike | two storeys, hip roof, porch in the middle of the front |
| LC0018 | Swedish church | tower at the west end with a low pyramid roof, pointed windows on the north side |
| UN0193 | Stores at Third and Union | long gable, gallery on struts along the north side, stair, false front on Third |
| UN0007 | Dwelling, 1428 Third | low, hip roof |
| UN0027, UN0015 | Two houses on Third | gables, smaller and some metres beside the houses of the 1878 model |
| UN0192 | Dwelling, 312 Union | white gable with two windows |
| S842, S843 | Houses north of Pike | shingled gable, and a white one behind it |
| PK0917, PK0499 | Pair on Pike | two white gables, a shed along the west one |
| S689, S690, S874, S867, S1790 | Houses of 1878 that still stand | new walls and roofs. S874 on Third is 1.3 m higher than before |
| UN0371 | Dormitory of the university | two storeys, wide gable with three windows on each floor |
| UN0474, UN0516, UN0378 | Houses by the university | hip house on Fourth, cottage on Seneca, white gable |
| PK0450, PK0448, PK0455, PK0421 | Houses and stores by Second and Front | from CO |
| PK0722 | House on University, behind Front | two storeys with a white front, wide windows and two cornices |
| PK0760, PK0774, PK0886, PK0486, PK0095, PK0923, PK0457 | Houses, sheds and stables on the alleys | |
| UN0167 | Cottage west of Third, 313 University | hip roof, a lean-to on the west side |
| UN0364 | Boarding house of the university | two high storeys, hip roof, four narrow windows on each floor of the west side |
| UN0345 | Boarding house below the university | from GU, CI and CP: three storeys on the side of the hill, narrow windows, a white annex at the foot |
| S872 | House at Pike and Fourth | from GV: two storeys, hip roof, a low hipped block before the back door |
| PK0251 | House on Third, lot 1528 | from GV: a hip roof cut off flat, with a balustrade round the deck |
| PK0258, PK0521 | Small house and shed on the alley west of Second | hip roofs |
| LH0019 | Providence Hospital | see below |

S266 and S267 of the 1878 model are the houses UN0027 and UN0015. U shows them smaller and at other places, so the model of 1878 gives way to the measured houses in 1882. Whether they were altered or were like this from the start is not known.

The three houses with false fronts on the north side of Union, VG0024, UN0234 and VG0023, stand in U already, with their backs to the camera. So does the stable VG0032 on Fourth, whose record starts only in 1885. Their dates follow from that, and their shapes are not measured. The house UN0546 at Fifth and Spring stands in U too, on the place of S1270 of the 1878 model.

S873 is not in U, nor on the map of 1884. The gables near its place belong to S289.

## The hospital

U shows the north side of Providence Hospital as it was before the wing of 1887: three floors, a gallery on each floor of the west half, a mansard with dormers, and a tower with a clock face and a cross at the street. The heights are read from U. The plan is that of the map of 1888, whose north half fits U within half a metre. The map of 1884 has the same plan 2.4 m further south. The south and east sides are guesses.

The mill PK0267 is not in U. It starts after the photograph. The store PK0645 on the map of 1884 is not there either. U shows an open lot south of Union.

## The McNaught house

The house of James McNaught (LC0004) at Fourth and Spring stood where the maps of 1884 and 1893 have it, and lined up in no photograph. `python3 -m seattle.fits.fit_mcnaught` solves its place, its heights and its tower from U, GU, CD, CF, CE and CM, together with the picture of the Rainier Club that [Boyd and Braas](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/2794) took from the corner. The house goes 1.2 m west and 1.5 m north, give or take 0.3 and 0.6 m. The sizes start from the map of 1893, but no map has a say in the place. The map of 1888 has the west front and the north wall within 0.3 m of the result and the tower and the south wall within 0.8 m. The sheets of 1884 and 1893 lie one to three metres too far south here. At the hospital that of 1884 does the same.

The tower is 4.4 m wide and its top 18.3 m over the first floor, 1.4 m lower than before. One flat deck covers the whole roof, as the map of 1888 says. The flagstaff is not in CM, of the winter of 1887 to 1888, nor in any view before it, so it comes with the club in the middle of 1888. The tower at 1167, 420 in U, once taken for another building, is the tower of this house.

CD alone holds the place along Fourth. Without it the shift to the north is not found (-0.4 ± 1.3 m), and the map of 1888 is what speaks for it. The shift to the west stays between 0.7 and 1.8 m whichever photograph is left out. The chimney north of the tower is 5 pixels off in U and is the weakest mark. The low wing at the back is not measured but for its chimney, which stands out at 1037, 435 in U and also shows in CE and CM. The gable on the north end of the house, plain in U, is not in the model yet.

## The ground
Third is bare earth and grass between two walks of planks in U. The east walk is 3.3 m wide and the west one 1.9 m. Union is earth too. The model had planks on both. They come with the planks of Pike now, in 1887. That year is a guess.

Board fences 1.15 to 1.3 m high stand along Third, with a taller one on Pike. CO has three more on Second and Union. They take the place of the pickets of 1878, whose last day is a guess. Seven young trees stand on the walk before the stores, and one large bare tree on the west walk south of University. Their heights are measured.

A dense wood of young firs grows on the slope north of the university in U, from the houses on Union up to the open ground of the campus. The tops along its upper edge are read from U. With firs of about 12 m that edge lies near y = 95 in the plan. The single trees inside the wood are placed by a rule, so that none of them stands above that edge.

A few leafy trees stand on the lot behind the house at Front and Union in CO.

`data/later/ground/yards-judkins-1884.json` has the trees and the open lots, `fences.json` the board fences and `streets.json` the two streets.

## What is open

- The left lower corner of U is torn away. PK0251 and S872 stand there and are measured in GV alone. Trees hide the walls of PK0251.
- The south sides of all the houses, and the depth of those that only U shows.
- The dark gabled building in the front of CO, at 1700, 720.
- UN0681, UN0484, UN0163 and PK0883 are too hidden or too unclear in U to measure.
- PK0282, S259, PK0225, S248, S288 and S289 are measured in `data/judkins-1884.json`, but the records are not changed.
- The lowest storey of UN0345 is open to the north and west in GU, down to a foot at -13.9 m. The model has a level terrace there, three metres higher, that hides this storey. A picket fence of 1878 stands before it that GU does not show.
- PK0279 on the alley north of Pike is a white lean-to in GU, about 4.5 by 3.9 m, high to the east. The record is not changed.
- S689 stands with its back wall in the bank.

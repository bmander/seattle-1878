# The Yesler-Leary Building · DU to EE

[Compare the photograph](http://127.0.0.1:3000/?photo=DV). Henry Yesler and John Leary built it in 1883 at the corner of Front and Mill Streets, with a bank behind the corner door. William Boone and George Meeker were the architects. Its fronts were cast iron. It burnt on June 6, 1889. It stood at the busiest crossing of the town and was often photographed. Eleven of the pictures are now in the scene. The model is measured in them.

## The photographs

| | From | What it shows | Year |
|---|---|---|---|
| DU | the crossing | the corner, with two boys on the walk | 1886 or early 1887 |
| DV | the crossing | the whole building to the star on its vane, by Arthur Churchill Warner | about 1886 |
| DW | the crossing, 4 m above the street | the corner and Front Street, by Moore | March 1887 |
| DX | the walk on the south side of Mill Street | the bays on Mill Street, by Warner | 1887 |
| DY | across Front Street | the front on Front Street to its north end | 1887 or 1888 |
| DZ | Mill Street, from the east | the building the day before the fire | June 5, 1889 |
| EA | the railroad on Mill Street | the Post Building, the Miles store and the tower, by W. F. Boyd | about 1887 |
| EB | South Second at Mill, from the south-east | the first horse car, by Theodore Peiser | autumn of 1884 |
| EC | the crossing | the turntable of the cable cars, by Frank La Roche | spring of 1889 |
| ED | the walk on Mill Street | deep snow, from the album of Thomas Prosch | winter of 1884 to 1885 |
| EE | the crossing | the ruins | June 1889 |

`data/chronology/cameras.json` has the reasons for the years. The print or the catalogue says something else, or less, for four of them:

* EA has "the day before the fire" on its back. The east end of the Occidental Hotel still has its scaffolds, so it is not of 1889. Paul Dorpat showed this and has about 1887. CC, of the winter of 1887 to 1888, still has the shorter hotel, so EA is put in early 1888.
* EC has 1888 lettered on it. The cable cars on Front Street ran from March 1889.
* ED is of February 1884 in the library and of the winter of 1884 to 1885 in the album. The hotel is finished in it, which favours the album.
* DU is of 1883 to 1889 in the library. A board of the Daily Times, which began in May 1886, hangs at the curb. [The page of Mill Street](mill-street.md) puts DU, DV, DW, DX and DY in order.

## The cameras

`python3 -m seattle.fits.fit_yesler_leary` solves all eleven cameras and the building at once, from about 280 points.

Most of these photographers did not tilt the camera to get the tower in. They raised its lens, so that walls stay upright on the plate. The middle of the lens then lies far below the middle of the picture, by up to a third of its width. With the lens held to the middle the two streets would meet at 46 degrees. With its place left free they meet at 58, and the map has 60. An entry in `data/later/photographs.json` can now have a `centre` for this, in parts of the width and the height.

This building alone does not hold DZ and EB, which stand far from it. Their poses in the scene come from [the fit with the Occidental Hotel](first-street-car.md).

| | Median error at 900 pixels wide | Lens below the middle, parts of the height |
|---|---|---|
| DU | 1.5 | 0.23 |
| DV | 1.4 | 0.22 |
| DW | 1.5 | 0.27 |
| DX | 1.0 | 0.18 |
| DY | 1.6 | 0.08 |
| DZ | 0.5 | none |
| EA | 1.0 | none |
| EB | 0.9 | 0.07 above it |
| EC | 3.3 | 0.22 |
| ED | 0.8 | 0.21 |
| EE | 1.2 | 0.19 |

EC and DU are the weakest. The print of EC is small, and all of the building lies in one third of it.

A photograph gives no lengths by itself. The scale comes from the map of 1888 and is good to about three parts in a hundred. Two things check it. The map gives the walls 48 feet, which ends half a metre below the lip of the cornice, and the dome 80 feet, which is where the cap of the spire is.

## What was measured

Heights are above the ground floor, which lies at -50.28 m of the scene.

* **The plan.** The front on Mill Street is 21 m long up to the corner, that on Front Street 30.5 m. The map draws the second 2.6 m longer.
* **The direction.** The front on Front Street runs as on the map of 1888. The fit of this page had the building turned 0.8 degrees too far to the west, which put Frye's Opera House in the wrong place in DW. [The page of Mill Street](mill-street.md) tells how that came out.
* **The bays.** Two on each street, 4.8 m wide at the wall and 1.23 m deep. On Mill Street their middles are 13.3 and 23.1 m from the point where the two fronts would cross, on Front Street 12.3 and 25.0 m. The map has the two on Front Street 9.4 m apart, the photographs 12.7 m.
* **The corner.** An eight-sided bay, 3.16 m across, hangs over the door of the bank. The wall with the door runs along a chord of it, so five faces stand free. That wall looks almost straight along Commercial Street. All the pictures of it are from one side, so its direction is only good to about ten degrees.
* **The shelves.** The one at the sills is at 5.67 m, the belt at 10.13 m, the lip of the main cornice at 15.12 m. It reaches out 0.75 m.
* **The tower.** The lantern has the plan of the corner bay. Its eave is at 18.2 m, the neck of the spire at 23.4 m, its cap at 24.6 m, the ball at 27.6 m and the star at 29.6 m.
* **The flagstaff.** It stands behind the middle of the front on Front Street. Three pictures put its top at 26.4 m.
* **The Miles store.** EA gives its front: six divisions between brick piers, large windows with flat heads below and arches above, a belt at 10.35 m, a cornice from 14.0 to 15.4 m on curved brackets, and a chimney over every division. [The page of Mill Street](mill-street.md) has newer measures, with its west end 2.8 m nearer to the corner than on the map.
* **The Post Building.** Two storeys west of it, with three pairs of narrow round windows over a row of balusters, a cornice at 11 m and a round hood that reaches 12.2 m. Dark letters run round the lower half of the shell under the hood. They may end in BUILDING. The name in the model is that of the maps.
* **The ruin.** The wall towards the Miles store stood to its full height, 16.2 m at the street and 14.5 m at the back, with six chimneys on it and one more over the street.

## What was read

* Light strips of flat wall stand between groups of windows in a darker trim. From the corner there are two windows, a bay, two windows and a bay on Mill Street, and two windows, a bay, three windows, a bay and two windows on Front Street. A bay has two windows in front and one on each side.
* The windows of the second floor have flat heads, those of the third pointed ones, each with a ring over it. Thin columns with rings stand between them.
* A round pediment lies over the front of every bay, at the belt and at the cornice. The upper one carries an urn. Three-cornered pediments lie over the other groups. The face of the corner bay over the door has a head in its pediment.
* Behind the cornice is a curved roof of tin, with iron cresting and with eleven chimneys, each under a hood of small arches.
* The ribs of the spire have a row of studs. Four letters give the winds under the ball. An arrow and a star are over it.
* The door of the bank is deep behind two round columns, with BANK on the light over it. Panelled pilasters with leaves fold round both corners of that wall.
* The plank walk is more than a metre above Mill Street, on a wall of rough stone. Front Street climbs until it is level with it. DU and DV have a painted sign of F. C. Young & Co. on that wall. It hangs from the rail, one board on posts. DW has the rail without the sign. DX has the rail too. EC is without it.
* Charles Naher, watchmaker and jeweler, has the awning in DX.

## What is guessed

* All colours. The photographs only show that the trim was about half as bright as the walls.
* The stores on Front Street north of the windows of the bank, which stand in the shade of every picture.
* The second row of windows between the bays on Front Street. A pole hides one of them in DY.
* The walls at the back.
* When the sign, the rail and the awnings came and went.
* How far the plank walk went along Front Street.

## Sources

The University of Washington Libraries and MOHAI have nine of the prints, and Paul Dorpat published the other two. `data/later/photographs.json` links to each. PCAD has the [architects and the iron front](https://pcad.lib.washington.edu/building/5389/). Dorpat reprints the [Seattle Weekly Chronicle of August 23, 1883](https://pauldorpat.com/2018/04/07/seattle-now-then-mill-street-ca-1887/) on the basement.

# The Denny School, 1884 to 1902 · LA, LB, LC, LD, JD, JF

[Compare LA](http://127.0.0.1:3000/?photo=LA) · [LB](http://127.0.0.1:3000/?photo=LB) · [LC](http://127.0.0.1:3000/?photo=LC) · [LD](http://127.0.0.1:3000/?photo=LD). The school stood on the north side of Battery Street between Fifth and Sixth. Stephen J. Meany designed it, and it opened in 1884 in place of the Bell Town School. [The school district writes](https://www.seattleschools.org/wp-content/uploads/2021/07/denny.pdf) that its superintendent called it the finest schoolhouse on the West Coast. John Parkinson added two wings in 1891, which made twenty classrooms. The regrade of Denny Hill took part of it in 1906 and the rest in 1928. The belfry was kept and stands in Denny Park.

## The photographs

| | Source | Year | What it shows |
|---|---|---|---|
| LA | [UW Libraries, UW21451z](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/1453), and [a second print](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1111) | 1884, by the library | the school just built, on raw ground |
| LB | [UW Libraries, Warner 152](https://digitalcollections.lib.washington.edu/digital/collection/warner/id/152) | about 1890, by the library, and in winter by the shadows | its west end with the porch, and a flagpole on the belfry |
| LC | [MOHAI, imlsmohai 6922](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/6922) | about 1892 | the new wings, the new wall of the yard, saplings between stakes |
| LD | [UW Libraries, A. Curtis 04327](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1536) | about 1902 | the same, with grown trees and more poles |

**Two dates differ from those of the libraries.** MOHAI dates LC to about 1890. Both wings stand in it, so it was taken in 1891 at the earliest, and the fresh planks and the heap of earth by the west wing say not much later. The University dates LD to about 1905. Its negative has the number 04327. The Day School in Fremont, [FJ](b-f-day-school.md), has 04314 and was taken about 1902.

JD of about 1892 and JF of 1896 show the back of the school from more than a kilometre to the north. They were in the walk already. No close picture of the back or of the east side was found.

## The cameras

`python3 -m seattle.fits.fit_denny_school` solves the four cameras and 68 lengths of the building together. The plan starts from the Sanborn maps of 1888 and 1893 and may stray by some decimetres. The heights are free. The marks miss by 1.6 to 3.1 pixels at a width of 900, after the card and the borders round the prints are cut away.

| | East of the middle of the house, m | North of it, m | Eye over the ground floor, m |
|---|---|---|---|
| LA | −48.8 | −61.7 | 1.8 |
| LB | −73.4 | −36.0 | −1.5 |
| LC | −50.2 | −65.1 | −0.5 |
| LD | −56.9 | −65.2 | −0.7 |

East and north here are along Battery Street and square to it. All four stood at the corner of Fifth and Battery. The horizon lies low on the plates, so the point at which the lens aims is solved too.

**The height of the floor in the scene** is −0.2. At this height LC and LD stand 1.2 and 1.0 m above the street, and the walk before the wall of the yard lies on the ground of the model. JD, solved without the school, puts the floor 1.2 m lower, which is less than a tenth of a degree of its tilt. LA and LB then stand some four metres above the street of the model. The street was most likely cut down about 1891, when the yard got its wall. The model has only the later street.

## The measurements

Metres above the foot of the siding, which is the ground floor.

| | Before | Now |
|---|---|---|
| Eaves | 9.8 | 12.1 |
| Peak of the front pediment | 12.3 | 14.55 |
| Top of the dome | 24.3 | 27.8 |
| Sills and heads, ground floor | 0.9 to 3.4 | 1.3 to 4.15 |
| Sills and heads, upper floor | 5.8 to 8.3 | 6.0 to 8.85 |
| Basement above the ground of the yard | 1.8 | 1.6 |

* The windows stand in ones, twos and threes, not in even rows of pairs. From the corner to the projection there are one, three and one, and the same three groups on the projection itself. They have round heads below and flat arches above.
* Each group has its own hood: a small pediment over one, one with a flat top over three, and on the upper floor a shelf with a raised block.
* The projections on Battery Street and behind had windows only. The doors were at the ends, in the porches of the stair houses. The model had doors in the middle.
* With the wings came a door with a fanlight in the front wall on each side of the projection, in place of the last window, and long porches in the corners by the wings.
* The long side of the west wing has twelve sashes on each floor, in seven groups, under a pediment of its own. Below them the basement is a storey of brick with two doors to Fifth, for the ground falls there.
* A lattice went round the foot of the belfry until 1890 or later. LC and LD have a stepped base there. The belfry has eight arched sashes, and in LA the sky shines through them. [A photograph of it in Denny Park](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/1455) gives its notched corners, bosses and small pediments.

* The chimney of the west wing is a broad stack with panels, 4 m over the ridge. That of the east wing is much lower.

## The yard

`data/later/ground/yards-denny-school.json` has the ground. In LA and LB it is level, 1.6 m below the floor. By LC a wall of upright planks held it, 0.7 m over the walk, from the west wing round the corner and along Battery. Five broad steps lead up at the corner, and a slope through a gap in the wall leads to the west porch. Six saplings stood at the kerbs, and four of them live on in LD. **Battery Street** ran 5° askew over this block in the model and lay 9 m too far north at Sixth, on the yard. The Sanborn sheet of 1888 does not show its edges clearly. LC and LD have the walk and the kerb parallel to the front of the school, so the street now runs on straight.

A hydrant, a telegraph pole with three arms and a lower pole on Fifth are placed from both pictures.

## What is guessed

* The east half as the mirror of the west half. The windows at the east end of the front fit it.
* The doors, steps and porches of the back. Its windows are not guessed: laid over JD, they fall on those of the picture on all five fronts and both floors.
* The walls and doors in the shade of the porches. The sides of the wings that face the old house have no window in front, by LC and LD. Behind they have one on each floor, after JD.
* All colours. The house is painted white before 1891 and cream with tan trim after it, since its trim is darker than its boards in LC and LD.
* The years of the flagpole.

## What is open

* The planks of the yard wall stood upright. The walls of the model have them lying, between posts.
* The mound of earth and the seven bare fence posts of LA are not in the model.
* The small houses at the left edge of LB are not identified.
* [A photograph up Battery Street from the Bell Hotel](https://pauldorpat.com/2017/01/28/seattle-now-then-the-last-of-denny-hill-part-1/) of about 1887 shows the west front above the street. Its camera is not solved.

# Brooklyn, Latona and Ravenna, now the University District

[Brooklyn from Denny Hall, DL](http://127.0.0.1:3000/?photo=DL) · [The Latona Bridge, DM](http://127.0.0.1:3000/?photo=DM)

James Moore platted Brooklyn on 29 December 1890, on ground north of Portage Bay that he had cleared that year. Latona, to the west of it, was platted in October 1889, and Ravenna lay up the railway to the north-east. The Latona Bridge tied them to the town in 1891, and the electric cars came over it in 1892. The university moved here in 1895 and gave the district its later name. The timeline ends in 1893, before that.

## The photographs

| Picture | Date | What it gives |
|---|---|---|
| [View from the belfry of Denny Hall](https://pauldorpat.com/2013/06/29/seattle-now-then-the-latona-bridge/), DL. Another print is [UW seattle 1369](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/1369) | about 1896 | the places of 41 houses in Brooklyn, one by the bridge, the bridge, the poles of the car line |
| [The Latona Bridge](https://pauldorpat.com/2013/06/29/seattle-now-then-the-latona-bridge/), DM, lent to Paul Dorpat by Ron Edge | before July 1891 | the bridge, the house beside it, firs and stumps |
| [The bridge with electric cars](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/451) and [from the side](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/3464) | about 1892 and 1895 | the piles and the trusses |
| [Latona School and a class](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/965), and [the school in 1900](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/7046) | about 1891, 1900 | the front, the porches, the lantern |
| [Ravenna](https://digitalcollections.lib.washington.edu/digital/collection/warner/id/317) by Warner | between 1891 and 1895 | the curve of the railway, the station, the flour mill, the Seattle Female College |
| [Wreck of a train near Latona](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/1636) | 20 August 1894 | the railway at the edge of the water |
| Ravenna Park, [60](https://digitalcollections.lib.washington.edu/digital/collection/boydBraas/id/60), [100](https://digitalcollections.lib.washington.edu/digital/collection/boydBraas/id/100) and [115](https://digitalcollections.lib.washington.edu/digital/collection/boydBraas/id/115) by Boyd and Braas | 1890s | the big trees, not used for the model |

Three papers fix the streets: the [plat of the Latona Addition](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/14548), [Moore's advertisement for Brooklyn](https://pauldorpat.com/2014/07/12/seattle-now-then-a-brooklyn-home-taken-for-the-cleaners/) of 1 December 1890, and a map of the roads of 1894 on the page of the bridge.

Later pictures were looked at for comparison and not used: the panoramas of [1906](https://digitalcollections.lib.washington.edu/digital/collection/panoram/id/103) and [1909](https://digitalcollections.lib.washington.edu/digital/collection/panoram/id/50), and the [home of Cheshiahud](https://digitalcollections.lib.washington.edu/digital/collection/social/id/19480) on Portage Bay.

## The two cameras

`python3 -m seattle.fits.fit_brooklyn` solves both.

| | DL, from Denny Hall | DM, the bridge |
|---|---|---|
| Camera, x, y, z | 4653.2, 3698.2, 28.2 | 3495.6, 4059.4, −32.2 |
| Good to | 7 m, height 2 m | 7 m across, 21 m along the view |
| Field of view | 29.4° | 42.2° |
| Held by | the shores of Portage Bay and Lake Union, the skyline of Queen Anne Hill, Duwamish Head, the fence on Fifteenth Avenue, the place of the belfry | the bridge, the ground of the scene below the camera |
| Error at 900 px wide | 3.1 px | 1.5 px |

The first camera of DL had a field of 39.5°. It rested on the near shore, the bridge and the fence, and fitted them to 1.4 px, but Queen Anne Hill came out some 26 px too low, the far shore of Lake Union 14 px too low and the point of the later gas works 37 px off to the side. Its mistake was at the south end of the bridge: the trestle runs on over the land there, and the place where it begins was taken for the shore. The water ends 40 px farther right.

The camera now rests on what is far away and has not moved. The skyline of the hill fits to 2 px with trees of 4 m on it, the far shores to 3 px. The point of the gas works is still 13 px off. The shore there was filled for the works, so that may be the shore and not the camera. The span of the bridge was not used and tests the solution. It comes out 35 m long, and 37 m in DM. The first camera made it 44.

The height of the camera rests on the fence. Without it the far view allows 26 to 40 m, with a field between 28.6° and 32°, and Queen Anne Hill stays in its place.

`python3 -m seattle.fits.fit_brooklyn houses` sets the houses on the ground along their lines of sight. With the new camera they are a fifth smaller than before and stand 15 to 80 m from their first places, and three at the shore 140 to 190 m. Sixteen of them are moved along the line of sight, out of a street or off the water, most by less than 20 m. NS1225 beside the bridge stays where it was, since it goes with the bridge.

## The bridge

Koch draws it in December 1890, and [it was dedicated on 1 July 1891](https://www.historylink.org/File/20389). It ran 256 m from shore to shore, on the line of the present Sixth Avenue Northeast. DM gives a deck 11 to 12 m wide with trusses 5.8 m high above it. The span is 35 m long in DL and 37 m in DM, and the scene has 44. The deck climbs from 6 m above the lake in the north to 11.8 m at the south end of the span, and falls again to the shore.

The bridge of the scene is still the one of the first camera of DL, and so is the camera of DM. In DL the span now stands some 80 px too far right. It should begin about 48 m from the south shore and not 107, with its deck about 8 m above the lake. DM can be solved that way too, and fits better, but then the north shore at the bridge lies some 60 m south of that of the scene, and the house beside the bridge with it. The two pictures alone do not settle that shore.

Beside its north end stood a house of two storeys, about 22 by 8 m, its north side bare boards and its west side white. Koch has a large building there too. That it was a hotel is a guess. Its line is that of Clough Street, now Fifth Avenue Northeast, and DM shows rough ground there, so the street stops at the railway in the scene.

## The streets

| Then | Now |
|---|---|
| Bismarck, Gladstone, Latona, Logan and Clough | First, Second, Latona, Fourth and Fifth Avenue Northeast |
| Boise Street | Northeast 40th Street |
| Harrison Avenue | the west end of Northeast Pacific Street |
| Brooklyn Avenue | Twelfth Avenue Northeast |
| Broadway | Brooklyn Avenue Northeast |
| Columbus Avenue | University Way |
| Tremont Avenue | Fifteenth Avenue Northeast |

The names of Brooklyn are from [HistoryLink](https://www.historylink.org/File/3380), those of Latona from the plat. The cross streets of Brooklyn keep their present names in the scene, since Moore's are not known here. The road from Latona to Brooklyn beside the railway is that of the map of 1894. The railway follows the Burke-Gilman Trail, which was laid on its bed.

## The buildings

| Record | Building | From the pictures | Guessed |
|---|---|---|---|
| NS1002 | House at the bridge | place, size, north and west sides, sheds, privy | that it was a hotel, the south and east sides |
| NS1211 | Trusses of the bridge | all but the thickness of the timbers | |
| NS1212 | Latona School | front, porches, lantern | the side of the street, the back, the month it opened |
| NS1213 | Seattle Female College | the place and the large gables | size and plan |
| NS1214 | Water tower at Brooklyn Avenue and 47th | none, the crossing is from HistoryLink | how it looked |
| NS1215 | White farmhouse, Brooklyn | place, size, north-east side | the sides away from the camera |
| NS1216 | Italianate house beside it | place, size, dormers | the same |
| NS1012, NS1217 to NS1255 | Other houses of DL | place, rough size, roof | everything else |
| NS0604 | Ravenna station | roof and platform | the place, good to 40 m |
| NS0605 | Ravenna flour mill | front and east side | the place, good to 50 m, and the wing |

The six models are in `src/later/landmarks/portage-bay.js`, the records in `data/later/records/north-shore.json`. The houses of Latona that only Koch shows were moved between the streets of the plat, up to 24 m from where a plain reading of his print puts them. The houses of Ravenna stand where that reading puts them, which can be 100 to 250 m off out here.

Koch is the last to show most of Latona and Ravenna. Nothing shows that these houses went, and DL has many there, so they stay to the end of the timeline.

DL is three years later than the timeline. Few houses were built after the panic of 1893, so nearly all that it shows are in the scene, each with a start drawn by chance between 1891 and 1893. How many of them were there by then is not known.

## Left out and open

- The place of the span and the north shore at the bridge, see above.
- The fence along Fifteenth Avenue in DL. It may be that of the campus and so later than 1894.
- The first Congregational chapel of Brooklyn, at 4125 Brooklyn Avenue. When it was built is not certain.
- Lincoln Avenue, now Northeast 42nd Street, in Latona. The plat has it, but Koch shows only one street that way.
- The electric cars do not run yet. The line has tracks, poles and wires, but [its way out of the town](street-railways.md) needs a better route first.
- The hill of the campus is as empty as in Koch. What stood there before 1894 is not known here.

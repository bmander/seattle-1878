# Brooklyn, Latona and Ravenna, now the University District

[Brooklyn from Denny Hall, DL](http://127.0.0.1:3000/?photo=DL) · [The Latona Bridge, DM](http://127.0.0.1:3000/?photo=DM)

James Moore platted Brooklyn on 29 December 1890, on ground north of Portage Bay that he had cleared that year. Latona, to the west of it, was platted in October 1889, and Ravenna lay up the railway to the north-east. The Latona Bridge tied them to the town in 1891, and the electric cars came over it in 1892. The university moved here in 1895 and gave the district its later name. The timeline runs to the summer of 1903. [The campus](university-campus.md) has a page of its own.

## The photographs

| Picture | Date | What it gives |
|---|---|---|
| [View from the belfry of Denny Hall](https://pauldorpat.com/2013/06/29/seattle-now-then-the-latona-bridge/), DL. Another print is [UW seattle 1369](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/1369) | about 1896 | the places of 41 houses in Brooklyn, one by the bridge, the bridge, the poles of the car line |
| [The Latona Bridge](https://pauldorpat.com/2013/06/29/seattle-now-then-the-latona-bridge/), DM, lent to Paul Dorpat by Ron Edge | before July 1891 | the bridge, the house beside it, firs and stumps |
| The same picture in the library of the university, [seattle 451](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/451), and at MOHAI, [3464](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/3464) | before July 1891 | nothing more. Both are smaller prints of DM and not views of their own |
| [Latona School and a class](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/965), and [the school in 1900](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/7046) | about 1891, 1900 | the front, the porches, the lantern |
| [Ravenna](https://digitalcollections.lib.washington.edu/digital/collection/warner/id/317) by Warner | between 1891 and 1895 | the curve of the railway, the station, the flour mill, the Seattle Female College |
| [Wreck of a train near Latona](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/1636) | 20 August 1894 | the railway at the edge of the water |
| Ravenna Park, [60](https://digitalcollections.lib.washington.edu/digital/collection/boydBraas/id/60), [100](https://digitalcollections.lib.washington.edu/digital/collection/boydBraas/id/100) and [115](https://digitalcollections.lib.washington.edu/digital/collection/boydBraas/id/115) by Boyd and Braas | 1890s | the big trees, not used for the model |

Three papers fix the streets: the [plat of the Latona Addition](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/14548), [Moore's advertisement for Brooklyn](https://pauldorpat.com/2014/07/12/seattle-now-then-a-brooklyn-home-taken-for-the-cleaners/) of 1 December 1890, and a map of the roads of 1894 on the page of the bridge.

Later pictures were looked at for comparison and not used: the panoramas of [1906](https://digitalcollections.lib.washington.edu/digital/collection/panoram/id/103) and [1909](https://digitalcollections.lib.washington.edu/digital/collection/panoram/id/50), and the [home of Cheshiahud](https://digitalcollections.lib.washington.edu/digital/collection/social/id/19480) on Portage Bay.

## The two cameras

`python3 -m seattle.fits.fit_brooklyn_1908` solved both at once, with one bridge for the two pictures and with [Baist's atlas of 1908](https://storage.googleapis.com/seatimemap/1908/19/84012/182995.png). `fit_brooklyn.py` has the marks on the shores and the first solutions. DM still has its camera from there. DL was solved again by `python3 -m seattle.fits.fit_denny_hall_uw belfry`.

| | DL, from Denny Hall | DM, the bridge |
|---|---|---|
| Camera, x, y, z | 4628.2, 3703.7, 29.5 | 3459.7, 4118.3, −25.5 |
| Good to | 1 m | 13 m across, 45 m along the view, height 5 m |
| Field of view | 31.0° | 37.6° |
| Held by | the chimneys of Denny Hall, the shores, three houses of the atlas | the bridge, the hotel in the atlas, the ground of the scene |
| Error at 900 px wide | 7.0 px, before 2.9 | 1.2 px, before 1.5 |

The first camera of DL stood 20 m north-east of the belfry. The belfry had been put 18 m from where it is, the lake was taken as flat where the walk lowers it by the curve of the earth, and the lens was taken to point at the middle of a print that is a piece of a wider one. The skyline and the bridge had been placed with that camera and could not show the mistake. The chimneys of the hall stand in the foreground of DL, and they now hold the camera to the hall. The houses, paths and trees were set again from it. Those near the camera moved by a few metres, those at the shore by up to 50.

The error of the new camera is larger, since the feet of the three houses of the atlas come out some 2 m low in it, while their corners fit sideways to 1 to 9 px. The ground there may have been higher in 1896. The ground is raised by 2.4 m near the hall and less farther off when the feet of the houses are read.

The atlas is tied to the ground at 26 crossings. In Brooklyn its avenues lean by 2.6° against those of today, up to 10 m, and that was taken out before a house was read off.

Three houses of DL are tied to it: the white farmhouse, the Italianate house and the large hipped house on Brooklyn Avenue. The match of the other houses was tried and is no better than chance, so they keep the places of their lines of sight.

`fit_brooklyn_1908 houses` sets the houses on the ground and `yards` the fences, paths and trees. `bridge` wrote the bridge and the hotel, which have been changed by hand since, so it should not be run again. The three houses in the atlas are good to 4 m, the others to 10 m near the camera and 20 m at the shore. Some are moved along their line of sight, out of a street or off the water. NS1225 beside the bridge was not measured again.

## The bridge

Koch draws it in December 1890, and [it was dedicated on 1 July 1891](https://www.historylink.org/File/20389). The atlas gives its direction and north end. DL gives the place of the span, which begins 50 m from the south shore and is 37 m long. The deck is about 14 m wide between its rails and the trusses are 6.8 m high, in five panels. Two dark towers of piles stand under the ends of the span in DL. DM does not show them clearly, and they may be later.

The height of the deck is a choice between two readings. The first solution had 11 to 12 m over the lake. It rested on two marks in DM, taken for the water at the piles under the span. With them DL has the deck 3 to 5 px lower than DM. Without them the two agree to 1.5 px, both errors fall, and the deck stands 8.5 to 8.9 m over the lake. The marks are now taken for the lower ends of reflections. A pile does change its tone higher up in DM, but some 18 px of 2000 lower than the new solution has the water, so this is likely and not proved.

The hotel tests the camera of DM. The atlas draws a long house called Hotel beside the head of the bridge. DM by itself puts the middle of the house 1.5 m from it, 25 by 8.4 m and turned by the same angle to 1°. The atlas had a small weight in the solution, so the test is not quite free. The house is a hotel by the atlas of 1908. That it was one from the start is a guess. Clough Street, now Fifth Avenue Northeast, stops at the railway in the scene, since DM shows rough ground in its line.

The hill south of the bridge does not fit DM: as high as the scene has it, it is up to 27 px of 2000 off. Three of the firs measured there would stand in the lake and were left out.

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
| NS1002 | Hotel at the bridge | size, north and west sides, sheds, privy. The place is from the atlas | that it was a hotel from the start, the south and east sides |
| NS1211 | Trusses of the bridge | all but the thickness of the timbers | |
| NS1212 | Latona School | front, porches, lantern | the side of the street, the back, the month it opened |
| NS1213 | Seattle Female College | the place and the large gables | size and plan |
| NS1214 | Water tower at Brooklyn Avenue and 47th | none, the crossing is from HistoryLink | how it looked |
| NS1215 | White farmhouse, Brooklyn | size, heights, the low wing before it, the shed, windows. The place is from the atlas | the sides away from the camera |
| NS1216 | Italianate house beside it | size, dormers. The place is from the atlas | the same |
| NS1230 | Large hipped house | size, heights, porch, north wing. The place is from the atlas | the same |
| NS1220, NS1221 | Two stores with flat tops | place, size, tones, upper windows, awning | the shop fronts, the back |
| NS1226, NS1235 | House with a tall gable, cottage with three windows | place, size, the east side | the other sides |
| VX0200, VX0201 | Building with a blank wall, a small dwelling, both at the shore | place, rough size | what they were |
| VX0202 | First Congregational Church, 4125 Brooklyn Avenue | [the photograph](https://pauldorpat.com/2014/07/12/seattle-now-then-a-brooklyn-home-taken-for-the-cleaners/): two gables, tower, belfry. Place and plan are from the atlas | the year, the north and west sides |
| VX0203 | House at 45th Street and Brooklyn Avenue | [the photograph of 1898](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/3761): east and south sides. Place and size are from the atlas | the colour, the other sides, the year |
| NS1012, NS1217 to NS1255 | Other houses of DL | place, rough size, roof | everything else |
| NS0604 | Ravenna station | roof and platform | the place, good to 40 m |
| NS0605 | Ravenna flour mill | front and east side | the place, good to 50 m, and the wing |

The models are in `src/later/landmarks/portage-bay.js` and `brooklyn.js`, the records in `data/later/records/north-shore.json`. The houses of Latona that only Koch shows were moved between the streets of the plat, up to 24 m from where a plain reading of his print puts them. The houses of Ravenna stand where that reading puts them, which can be 100 to 250 m off out here.

Koch is the last to show most of Latona and Ravenna. Nothing shows that these houses went, and DL has many there, so they stay to the end of the timeline.

DL is of about 1896. Few houses were built after the panic of 1893, so each has a start drawn by chance in the years before it. How many of them were there by 1893 is not known.

DL also gives the fence of two rails on Fifteenth Avenue, a pale fence of boards, the path and the boardwalk up to Denny Hall, the firs and stumps on the slope, five poles and the trees at the shore. The four firs nearest to the camera have their feet hidden, so how far away they stand is a guess. NS0992 in Latona, which only Koch shows, was moved 27 m, since DM has open ground where it stood.

## Left out and open

- The height of the bridge over the lake, see above.
- Buildings at the north end of the bridge in DL, too small to measure.
- Which line the five poles of DL belong to. They stand in the scene without arms or wires.
- The boat houses, the wood piles and the track beside 41st Street in DL.
- [Brooklyn Avenue about 1905](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/3692) and [Latona and Brooklyn in 1902](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/214) were looked at. Neither has a camera here.
- When the Congregational church was built. The congregation dates from 1890.
- Lincoln Avenue, now Northeast 42nd Street, in Latona. The plat has it, but Koch shows only one street that way.
- The electric cars do not run yet. The line has tracks, poles and wires, but [its way out of the town](street-railways.md) needs a better route first.
- The bridge in the new camera of DL. Its span is some 7 px to the left there, and its deck stands 1.7 m higher over the lake than the two pictures say, for they were solved with a flat lake.
- The hill of the campus before 1894. What stood there is not known here.

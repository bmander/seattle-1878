# Fremont, 1888 to 1893

[DH, about 1891](http://127.0.0.1:3000/?photo=DH) · [DI, about 1890](http://127.0.0.1:3000/?photo=DI) · [DJ, 1893](http://127.0.0.1:3000/?photo=DJ) · [DK, 1892](http://127.0.0.1:3000/?photo=DK)

[The B. F. Day School](b-f-day-school.md) has a page of its own, with the views of 1902. The cameras and the houses below were done [a second time](fremont-latona.md) with a sharper scan. Where the numbers differ, the later ones count.

Fremont was platted in 1888 at the outlet of Lake Union. The scene had it from two sources. The Sanborn map of 1893 gives the buildings by the lake. Koch's view of 1891 gives the rest, and it is 100 metres off or worse here. No photograph had been used. Four are now fitted, and the shore, the streets, the trestle, the mills and the houses on the hill follow them.

## The photographs

All are at the University of Washington Libraries, in the Seattle Photographs.

| | Title there | Date | Marks | Error, px of 768 |
|---|---|---|---|---|
| DH | [Fremont looking north from Queen Anne](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/1422), UW23887z | "approximately 1890". The back says "Taken about 1891?" | 21 | 3.1 |
| DI | [Fremont from Queen Anne Hill](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/696) | between 1890 and 1910 | 14 | 1.8 |
| DJ | [Fremont 1893 from Boulevard](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/912), Clarence L. Andrews, UW4411 | 1893, by the photographer | 14 | 1.6 |
| DK | [Logs in Lake Union at Fremont 1892](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/961), Clarence L. Andrews, UW4412 | 1892, by the photographer | 13 | 1.3 |

DH has poles in the bay where the trestle of the electric cars ran, so it is of October 1890 or later. DI shows none and has fewer logs at the mill. It is taken to be the older one, but the print is worn there.

Two more were used without a camera:

- [The Shorey House](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/1186), about 1890, from near. The library says that W. A. Shorey built it in 1888 and 1889.
- [The first post office in Fremont](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/670), 1890. Its place is not known, so no building was made from it.

Paul Dorpat writes about [the raising of the street at the lake](https://pauldorpat.com/2017/12/09/seattle-now-then-grading-fremont/) by some twenty feet around 1911. The ground of today is no guide to the low part of the town.

## The fit

`python3 -m seattle.fits.fit_fremont` solves the four cameras and the heights of the roofs at once. The places of the marks are corners on the map of 1893. The streets have the heights printed on it.

| | Eave | Ridge or top |
|---|---|---|
| Tannery, above the lake | 9.8 m | 16.7 m |
| Saw mill | 6.8 m | 11.8 m |
| Planing mill | 5.6 m | 9.6 m, its stack 21 m |
| Depot | | 6.9 m, good to 1.3 m |

## What changed

- **The shore and the outlet** follow the map of 1893, and south of the tannery DH. Before that the shore was that of the Baist atlas of 1908, which draws it under later fill.
- **The streets by the lake** have the eleven heights printed on the map. Eight more, at the edge and on the road to the trestle, are guesses.
- **The hill** has no graded street in DH. The streets that only Koch draws are tracks now, on the lines of the present streets. That is a guess.
- **The mills, the tannery, the depot and the Shorey House** have models of their own in `src/later/landmarks/fremont.js`. Their floors are from the map, their heights and fronts from the photographs. What no picture shows is made up: most back walls, and the inside of the sheds.
- **Logs** lie in booms before the mill. The edge of the raft follows DH, three piles and the skids below the railway follow DK. Which log lies where is made up.
- **The trestle** follows the shore as in DJ. It has two tracks with the poles between them, a plank road of 8 m for wagons on the west side and a plank walk by the lake. Before, it had one track. How far the second track and the planks went is a guess.
- **55 houses on the hill** stand where DH shows them, 17 of them new. The other 38 were Koch's and moved 45 m in the middle, 116 m at most. Six more of Koch's stood on ground that DH shows bare, and are out.
- **112 records known from Koch alone** used to end with his view, in December 1890. They stay to the end of the timeline now, for the hill is full in DJ of 1893. That each of them stood so long is a guess.
- **Five buildings on the near shore** are new, from DH and DJ, good to about 20 m.
- **The firs** between Queen Anne Hill and the lake are felled, as DH shows. Nine dead trunks on the hill are placed from it.
- **The foundry** of the map of 1893 comes at the end of 1892. DK was taken from its corner of the shore, over open ground.

## Open

- A house on the hill is placed where the line of sight to its foot meets the ground of the scene. The slope is gentle there, so the distance is good to about 20 m only.
- Houses that others hide are missing. The colours are from a grey print: white, or not white.
- At the west end the woods come further down the hill in DH than in the scene. Their edge there is Koch's.

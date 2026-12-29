# Judkins's panorama from Denny Hill, autumn 1884

[The town and the bay, CO](http://127.0.0.1:3000/?photo=CO) · [The university and First Hill, U](http://127.0.0.1:3000/?photo=U) · [Moore's panorama, CF](http://127.0.0.1:3000/?photo=CF) · [Budlong's boathouse, CD](http://127.0.0.1:3000/?photo=CD)

David Judkins stood on the south slope of Denny Hill and took two plates from one tripod. U looks over the university to First Hill. CO looks down Second Avenue to the town and the bay. [Dorpat and Ron Edge](https://pauldorpat.com/2019/06/15/seattle-now-then-judkins-panorama-1880s/) give 1885 or 1886. The Opera House in CO shows that the pair is about a year older.

## The date

Frye's Opera House stood at Front and Marion. The map of 1884 calls it incomplete in June. It [opened on 1 December 1884](https://seattletheatrehistory.org/node/2100) and [was finished in 1885](https://pcad.lib.washington.edu/building/4631/). In CO it is there, but only as bare walls. The wall on the north side is stepped to the outline of the roof to come. At the back it ends in open piers. There is no roof and no dome.

The rails on Second Avenue give the other bound. The horsecars [began to run on 23 September 1884](https://www.historylink.org/File/2691), and the stable of the line stands at Second and Pike.

So CO and U were taken between late September and the end of November 1884. The scene opens them at the start of November. The day is a guess.

Other pictures move with them. AA has a horsecar but no stable, so it is of the first weeks of the line. CK shows a pointed frame where the dome came, so it is a little later than CO. The Swedish church in U was up three months before its dedication of 22 February 1885.

## The camera

`python3 -m seattle.fits.fit_judkins` solves the camera of CO. Viewfinder has it from 27 marks. The fit adds the school of the Holy Names, the Pavilion and the walls of three houses on the map of 1884. The tripod stays at the place of U.

The result moves the picture by about one pixel of the scan, which is 1800 wide. A bent lens does not make the errors smaller, so the scan is not warped. The camera was right. What did not match were the buildings and the date.

## The buildings

The houses below were moved, given other heights or given other years. Heights are in metres above high tide.

| Record | Building | What CO shows |
|---|---|---|
| LK0055 | The Opera House in building | bare walls, end bay to 31.4 |
| LK0006 | The Opera House, finished | not there yet. Heights from CD, CF and CP: cornice 25.4, dome 35.7 |
| CO0158 | Methodist Protestant Church | ridge along the street, belfry with a spire |
| LK0003 | Post Building | white west wall, two metres higher |
| LK0008 | Schwabacher's wing on Mill Street | blank white west wall, five windows on each floor of the north side |
| LK0014 | Safe Deposit Building | sign of a clothier painted on the north wall |
| CO0152 | Seattle Drug Store, Front and Madison | long white north side |
| CO0542 | St. Charles Hotel | white side with a row of windows, low roof |
| PS0081 | Railroad depot | hip roof, white |
| LW0059 | Mill on Yesler's wharf | wall and roof higher |
| LW0030 | Stetson and Post sawmill | wall and roof lower |
| S103 | Old warehouse at the end of Yesler's wharf | white gable. It stays until LW0015 takes its place |
| CO0821 | Shed at the shipyard, foot of Madison | on neither map |
| PK0924, PK0925 | Rough houses near Pike Street | on neither map |
| S807, S808, S846 | Houses in the foreground | moved to their roofs |

Many houses of 1878 had left the scene early, because the lines of a later map lie a few metres off their measured place. Where CO shows such a house, it stays.

## What is open

- Smoke covers parts of Front Street between Madison and Columbia. The stores there follow the map.
- South of Mill Street the west walls of the maps fall about 5 pixels to the right of those in CO. That is 2 m on the ground. The buildings there stay where the maps have them.
- Behind the Pavilion the roofs of the small shops on First and Second overlap. Their heights are guesses.
- The coal trestle across the bay curves a little more to the east than the model has it.
- Stetson and Post's mill burnt in 1885, as Prosch writes. The model has the same house before and after.

# Inside the gallery of Sammis, 1864

[Walk in](http://127.0.0.1:3000/?station=studio), or [look through the camera](http://127.0.0.1:3000/?station=portrait) as it stood for the portrait of Chief Seattle. From the middle of 1864 to early 1865 the east door of the Felker House (S406) on Jackson Street is open. A hall leads to the room where E. M. Sammis has his camera, before the wall, the curtain and the pedestal of that picture. The chief is not shown. The scenery is measured. That it stood in this house is told by a witness, 67 years later. The rest of the room is a guess.

## Where was it?

| Source | Says | Against it |
|---|---|---|
| Clarence Bagley, [“Chief Seattle and Angeline”](https://journals.lib.washington.edu/index.php/WHQ/article/view/7963), *Washington Historical Quarterly* 22 no. 4, October 1931, p. 259 | “In August, 1864, E. M. Sammis had a small photograph gallery in the ground floor of the ‘Conklin House,’ which then stood at the south-east corner of Main Street and First Avenue South” | He was there as a young man, but wrote it down 67 years later. The Felker House, which Mary Ann Conklin ran, stood on Jackson, a block from that corner. |
| [Paul Dorpat’s column on Sammis](https://pauldorpat.com/2011/11/19/seattle-now-then-new-land-north-of-the-columbia/) | The portraits of Chief Seattle and of Doc Maynard are from “another and earlier studio” at Main and Commercial. The Gazette of 1865 announces the new gallery over Kellogg’s. | It names the corner and not the house. |
| David Buerge’s essay [“Chief Seattle and Chief Joseph”](https://content.lib.washington.edu/aipnw/buerge2.html) and newspapers after it | The gallery at Front and Mill, over the drug store ([LE0013](occidental-grocery.md)) | It gives no source for the place. That gallery opened in 1865, and the University of Washington and MOHAI date the portrait to 1864. |

We follow Bagley as to the house and leave it where it stood. If he was right about the corner instead, the studio was in another building, of which we have no picture. If the portrait is of 1865, as one library has it, it could be from over the drug store after all. We have not seen Buerge’s book of 2017.

## The same scenery in four portraits

| Sitter | Scan | Camera from the wall | Error, px at 1000 high |
|---|---|---|---|
| Chief Seattle | [Dorpat, 2011](https://pauldorpat.com/2011/11/19/seattle-now-then-new-land-north-of-the-columbia/) | 4.7 m | 0.9 |
| David S. Maynard | MOHAI 7051 | 5.9 m | 3.1 |
| A woman, seated | UW POR850 | 7.9 m | 2.1 |
| A woman, standing | UW POR851 | 4.3 m | 2.1 |

`python3 -m seattle.fits.fit_studio` solves the four cameras together with one wall and one pedestal, and `--write` stores them in `data/studio.json`. The pedestal was moved from sitter to sitter, but its size and the wall stay the same.

| Part | Size |
|---|---|
| Rail on the wall | from 0.82 to 0.93 m above the floor, ± 3 cm |
| Skirting | 19 cm |
| Pedestal | 42 cm wide, 74 cm high, ± 3 cm |

Nothing in the pictures has a known length. The scale comes from the sitters, whose eyes are taken to be 63 mm apart, and at a usual height for the two who stand. If the scale is wrong, everything grows or shrinks together. The dark bands of the curtain were left out of the fit. They come out at the same height in all four, within a few centimetres, which speaks for one curtain, one wall and one scale. The seated woman’s camera is the least certain: its 7.9 m are more than the room of the house has.

The scene shows the arrangement for Chief Seattle. The urn, the chair, the cloth on the floor and the edge of the curtain are placed by his picture. The figures of the carpet were measured on the floors of the portraits, laid flat. A portrait of Clarence Bagley at the University of Washington (portraits 462) has the same banded curtain, with its tassels, and a folding chair.

## What is a guess

- **All colours.** The plates are black and white.
- **The room.** The size and the windows are those of the east end of the house in `felker.py`. Which room it was, the partition, the hall, the door between them, the boards and the ceiling are guesses. The wall of the scenery is put at the south end, so that the windows light the sitter from the side and the front.
- **The things around.** Camera and tripod are of a usual kind, at the place of the fit. The head rest, the muslin over the windows, the table with the plates, the lamps and the plant are what such a gallery would have.
- **The parts that no picture shows:** the curtain above and to the right, the left end of the carpet, the back of the chair behind the sitter.
- **The years.** The gallery opens in the middle of 1864 and is gone when that over the drug store opens. The day of the scene is in August 1864, after Bagley.

`src/studio/` builds it, and `test/check-studio.mjs` compares the scenery with points read in the portrait.

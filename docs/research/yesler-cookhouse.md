# Yesler's cookhouse

[The photograph, DE](http://127.0.0.1:3000/?photo=DE)

Henry Yesler built a cookhouse of hewn logs for the men of his steam mill in the winter of 1852 to 1853. It also served as courthouse, church, hotel and, in the war of 1856, as quarters. It was pulled down in July 1866. One photograph of it is known, in two prints and an engraving. A camera is fitted to it here, and the cookhouse and its three neighbours are modelled.

## The photograph

| | |
|---|---|
| Print | [UW Libraries, SEA1352](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/632), lettered “The cook house in 1866; built in 1853” |
| Scan used | the larger one in Paul Dorpat's [New Land North of the Columbia](https://pauldorpat.com/2011/11/19/seattle-now-then-new-land-north-of-the-columbia/) (2011), 1200 × 826 |
| Print in an album | [Prosch Seattle Views, volume 1, page 51](https://digitalcollections.lib.washington.edu/digital/collection/prosch_washington/id/223), PSE051, also UW5870, dated 1860. [HistoryLink](https://www.historylink.org/File/286) has a cleaned copy |
| Engraving after it | [UW Libraries, Curtis collection](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/376) |
| Building | [PCAD 14066](https://pcad.lib.washington.edu/building/14066/) |

**Date.** Thomas Prosch, who put a print into his album, dates it 1860. The library writes 1866 for the other print. Dorpat calls the picture one of the oldest that survive of any part of Seattle. His good guess is that E. A. Clark took it, who lived in the house beside the cookhouse and died in April 1860. The scene follows him and opens it in 1860. The range is 1858.5 to July 1866, when the cookhouse was gone.

**Two prints.** They are one exposure. Matched on the building and the people, they agree to 1.3 px of the larger scan. But each has been worked over.

- The album print is torn and shows a little more on both sides, on the right the clapboard wall of the store to the north. The library's print ends at the corner of that wall.
- The album print has no upper floor on the house beside the cookhouse, only sky. The other print has one, but its boards and windows look partly drawn.

The upper floor is taken to be real. In the sky of the album print a dark line is left where the tip of its cornice belongs, and another at the middle window. Of all places of that size in this sky, 0.4 and 0.3 in a hundred have a line as dark. The engraving has the upper floor too, and it was not made after the retouched print, for it also has the wall of the store and a brace that are outside it. So the sky was painted over the house.

**People.** Dorpat says that most of the people in front are Native. None is named. They are not modelled.

## Where it stood

No map shows the cookhouse and no other photograph in the scene does. The place comes from documents.

- C. H. Hanford put it on the west side of Commercial Street, now First Avenue South, on the second lot south of Mill Street, now Yesler Way. Greg Lange confirmed this from the Puget Sound Weekly of December 1866, which has a new building on the spot, and from affidavits of 1889. Both are in Dorpat's article. Prosch writes between Yesler Way and Washington Street, which agrees.
- Lange also found that it stood first in the line of what became Commercial Street and was moved. The date is not known. The photograph has it in a row with its neighbours, so the scene takes it to be after the move.
- Dorpat had earlier put it at the northwest corner of First and Yesler.

The lots are 60 feet long. From the south side of Mill, 9 m south of the middle of the street, the second lot runs from 27.4 to 45.7 m. Brick walls on the map of 1893 stand within half a metre of the next two lot lines, which is the check on this count.

The cookhouse and Clark's house together measure 17.1 m, and the lot 18.3 m. So the pair fills the lot, and the north wall of the cookhouse is put half a metre inside it. If the lot is right, the place along the street is good to about 2 m.

[AV](http://127.0.0.1:3000/?photo=AV) of 1865 looks this way, but a larger building hides the whole lot. It neither confirms the place nor speaks against it.

The [Coast Survey of 1854](https://historicalcharts.noaa.gov/image.php?filename=H00432-00-1854) has a block about 7.5 m square here, 5 m nearer the street. It is good to about 10 m, so it bears out the place but does not say whether the house had been moved by then. It draws neither Clark's house nor the other two, so they come after 1854 in the scene.

## The camera

`python3 -m seattle.fits.fit_cookhouse` solves camera and building together. What runs along the street has one vanishing point and what runs away from it another, also on the neighbours. The scale is from the Puget Sound Weekly of 30 July 1866: a hewed log building “about twenty-five feet square, a little more than one story high, with a shed addition in the rear”.

| | |
|---|---|
| Camera, x, y, z | −356.7, −597.0, −50.4 |
| Good to | 4.5 m along the view, 2.6 m across, 0.4 m up |
| Field of view | 22.9° |
| Error at 900 px wide | 4.4 px |
| Front of the cookhouse | 8.05 ± 0.64 m, or 26 feet |
| Depth | 7.0 ± 0.9 m, or 23 feet |
| Eave and ridge above the ground | 3.8 and 5.9 m |

The camera comes out in the corner of Mill and Commercial, 2.0 m above the ground at the cookhouse. The street rises to Mill, so that it stands 1.3 m above its own ground in the scene. It is about 12 m from the camera of [AE](http://127.0.0.1:3000/?photo=AE), the picture of Yesler's house, which Clark also took.

Signs that did not go into the fit:

- The men are 1.7 to 1.9 m tall with their hats on.
- If Clark's front is in line with the cookhouse, its north corner meets the south corner of the cookhouse to within 0.2 m.
- The corner of the store in the album print, which was not used, comes out at 12.9 m from the south corner of the cookhouse. The sliver of it at the edge of the library's print gives 12.7 m. The low house ends 0.3 m from where the model has it.
- The foot of the porch post nearest the cookhouse comes out on the same ground to within 0.1 m.

The scale rests on the newspaper. With ten times the freedom in its measure the front becomes 9.9 m, the depth 5.8 m and the camera moves back by 15 m.

The model is measured in this picture, so that its fit says nothing about the place or the scale.

## What is modelled

`src/later/landmarks/yesler-cookhouse.js` has the models, `data/later/records/landmarks-early.json` the records.

| | From the photograph | Guessed |
|---|---|---|
| LE0009 Yesler's cookhouse | the timbers and openings of the front, the boarded north side, the roof in four courses of split boards | the south and west sides, the size of the shed, which the newspaper mentions |
| LE0010 House of E. A. Clark | two floors, the cornice, the windows, the porch and its benches | the depth, the back, the roof, the end in 1870. The engraving has a sloping roof behind the cornice |
| LE0011 Low house south of Clark's | the wall behind the porch, the slope of the roof | the depth, the roof, the end in 1870 |
| LE0012 Store with a high awning | the end of the awning, the corner of the clapboard wall, the stage, one thick post | everything else |

The floors lie at the height of the open street in the model of 1878, which is 0.9 m lower than its plank walk.

## Open

- 1860 or 1866. Prosch and Dorpat speak for 1860. Who took it is Dorpat's guess.
- A small roof and a braced fence at the left edge, south of the low house, are not modelled.
- The day of the move, and what stood on the lot before.
- The edge of the low house's roof is steeper than a roof square to the street could look.
- The ground of 1860. The scene has that of 1878, and one still steps up onto its plank walk before the cookhouse although it is not drawn in 1860.

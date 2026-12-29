# Fremont and Edgewater in 1903

[IE, 1903](http://127.0.0.1:3000/?photo=IE)

Two photographs of 1903 were taken from the ground in Fremont, near enough to show the houses one by one. IE looks up Fremont Avenue past the refuse burner of the mill. IF looks along Blewett Street to a car that had left the track.

## The photographs

[Fremont to 1893](fremont.md) and [the B. F. Day School](b-f-day-school.md) have pages of their own.

| | Where it was found | Date | Used for |
|---|---|---|---|
| IE | [Paul Dorpat, on the darkroom of Ralph Waldo Johnson](https://pauldorpat.com/2010/10/16/queen-anne-addendum-2-ralph-waldo-johnson-his-darkroom/). The plate is signed Buck | 1903 | Fremont Avenue, the refuse burner, the hill |
| IF | [Paul Dorpat, a Fremont trolley derailed](https://pauldorpat.com/2013/06/07/seattle-now-then-a-fremont-trolley-derailed/). Signed Buck too | August 1903 | Blewett Street at Albion Place, now North 35th |

Two homes follow one photograph each at the University of Washington, whose cameras are not solved: [the J. W. Wheeler house](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/5850) of 1903 and [the Lough residence](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/153) of 1889. Their places are the houses at these addresses on the atlas of 1908. Their sizes are counted in clapboards and doors.

The plate of IE is also at MOHAI, with more of its left and upper edge. So the print on Dorpat's site is cropped, and the middle of the lens is not the middle of the print.

The scene ends on 1 July 1903. IF is of 21 August, seven weeks later. The month of IE is not known.

## The cameras

`python3 -m seattle.fits.fit_fremont_1903` solves both. The marks of IE are the school, whose heights are known, and corners of houses on the atlas of 1908 and the sheet of 1893.

| | Fitted marks | Marks held back | Place |
|---|---|---|---|
| IE | middle 1.9, rms 2.8 px at 900 wide | middle 4.1, rms 8.5 px | good to 3 m |
| IF | rms 5.9 px at 900 wide | none | good to 6 m along the street, 1 m across |

Two of the marks held back are far off, a cottage by 14 px and a hipped house by 27 px. The atlas may show a later house there. IF has few marks: one dark house, a second one drawn small on the atlas, and the gauge of the track. Its lens is not certain, and no mark is left to test the camera with. So the walk does not show IF as a view. It is a source for the corner only.

## What was measured

`python3 -m seattle.fits.fit_fremont_1903_houses` has a table with the walls, eaves and ridges of 26 buildings in pixels of IE. The camera looks along the lots, so widths are good to about 20 cm on the hill and heights to about 30 cm. How far away a house stands comes off a map, or from the place where the lines of sight of FH and IE cross.

- **The refuse burner** is the one on the sheet of 1893, "56' high" with a spark arrester. IE makes it 16.6 m to the point of its cap. The atlas of 1908 still has it. DH of about 1891 and DK of 1892 show the mill without it, so it is put at the end of 1892. It is a square shaft of brick, 3.3 m wide at the foot and 2.3 m at the top, with three iron bands, a box of boards, a gallery and a ladder.
- **The dark house at the left** has a gable of 8 by 13.5 m on the atlas. IE gives its distance to 5 m only.
- **The white store** beyond the planks stands where the sheet of 1893 has a store with a lodge hall upstairs.
- **The Baptist church** was known from the front. IE shows its back: a wing across the whole house, 13.3 m wide, and the hipped end of the main roof. Its floor lies 1.3 m lower than FH alone gave.
- **The fire station** has its eave in IE. The floor lies 1.7 m lower than before.
- **The dark house in IF** stands on the place of the Temperance Hall of the sheet of 1893, with the same width.
- **The large shingled house in IF** was a hospital later, at 3515 Woodland Park Avenue. IF shows the upper part of its side to Albion Place. Dorpat prints a drawing of the front, which is not modelled.
- **The barn in IF** has a louvred cupola and an upper floor on posts. It is not on the atlas of 1908.

Seventeen older records, most of them small houses, known from maps and from DH, now end where IE shows another house or a different one on their ground. The year is a guess. Some may be the same house, altered.

## What is a guess

The years in which the houses were built, the sides away from the camera, how far back most houses go, and all colours. How the slabs lie in their heaps is chance, only the outline of the heaps is measured. The records say the same one by one.

## What is open

- The driven track of the 1890s now lies on the right-hand one of the two tracks in IE, since no picture shows where it lay before. `python3 -m seattle.fits.fit_fremont_1903_tracks` lays both on the street. Their rails come out about 1.4 m apart there, which is standard gauge, as in IF. Where the left-hand track joins the other at either end is not known, nor whether the older electric lines had the same gauge. The cars still run along Ewing Street, while IF shows a line on Blewett Street that turns into Albion Place. Only its curve is built.
- The mill in IE behind the burner: a long shed with letters on its roof, of which PLANT and CAF can be read, a water tank on a frame, two iron stacks and a frame of heavy timbers. Their distances are not known. The scene has the mill of 1893 there.
- The stores of Fremont Avenue beyond the white one are those of the older records.
- The atlas and IE do not agree on the width of the school. The atlas gives 33 m, IE about 30 m.
- The fire station comes out 10 px too far to the right in IE, some 2 m.
- Some thirty more roofs on the upper hill are too small or too much hidden to be measured.
- People, wagons, the cars and the scraper in the pictures are left out.

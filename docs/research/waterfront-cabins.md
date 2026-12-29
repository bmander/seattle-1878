# The hillside from the bay, and the Hotel York

[The hillside, DD](http://127.0.0.1:3000/?photo=DD) · [The whole plate, GE](http://127.0.0.1:3000/?photo=GE) · [The Hotel York, GF](http://127.0.0.1:3000/?photo=GF)

A photographer on or by a wharf looked east at the bank below Front Street, from Pike Street to Pine. About ninety houses, cabins and sheds can be told apart. This chapter says how the scene was fitted to that picture.

## The pictures

- **DD** is Ron Edge's copy, 10,000 × 3,960 pixels, with his numbers on the cabins. It is the left part of a wider plate. Who lived there, and which cabin was Kikisoblu's, is in [the chapter on her home](kikisoblu-hillside.md).
- **GE** is that plate, 1,400 × 530 pixels, from two pages of Paul Dorpat, [the Louch grocery](https://pauldorpat.com/2015/05/23/seattle-now-then-the-louch-grocery-on-first-avenue/) and [the fire below the market](https://pauldorpat.com/2015/07/18/seattle-now-then-fire-below-the-market/). One laid over the other agrees with a correlation of 0.97.
- **GF** shows the Hotel York from the corner of Pike and First, from [Dorpat's page on the hotel](https://pauldorpat.com/2014/11/15/seattle-now-then-the-hotel-york/). The [Pacific Coast Architecture Database](https://pcad.lib.washington.edu/building/21963) dates it 1903 and names Towle and Wilcox as the architects.

**The date is open.** Dorpat dates the plate to about 1897. The houses in it agree with the map of 1893 in place and plan, with few exceptions. The scene shows it in the spring of 1894, because the town of the model is that of 1893 and what was built later is mostly missing.

## The camera

`python3 -m seattle.fits.fit_waterfront_cabins` finds it from corners of houses on the map of 1893.

| | |
|---|---|
| Camera, x, y, z | −892.0, 385.2, −49.5, good to about 9, 1 and 1 m |
| Focal length | 30,180 pixels of the scan |
| Error across, of 10,000 px | 33 or less for the corners in the fit, 81 or less for eight that were kept out |
| Error of the planks of West Street, up and down | 28 px or less |
| Scale at the cabins | about 65 px to the metre |

An older fit had the camera 116 m farther off and 16 m higher. The same pixels then gave heights that were too great. The two portraits DB and DC stand on this ground, so they were solved again and moved down by about 1.5 m.

GE has the camera of DD. Nothing in its right half went into the fit.

GF was solved from the hotel's own corners: the string course over the shops, the cornice, the eaves and the walk. The corner is cut off by 2.48 m. The mean error is 4.7 of 1,300 pixels. The lens was raised, which put its middle low in the print.

## What was read

`seattle/fits/waterfront_cabins_read.py` holds the pixels of 79 houses and sheds: walls, roofs, windows, doors, porches, posts and stairs. `python3 -m seattle.fits.fit_waterfront_cabins_houses --write` turns them into metres. For each house it needs one more thing, how far away it stood, and takes that from the map. So a house cannot be wrong in the picture by much, and its fit there is no test of its depth.

- **Measured in DD:** heights, the pitch of roofs, windows, the galleries of the Miles House, the bays and signs on the west side.
- **Measured in GF:** both street fronts of the Hotel York, with its bays, arches, bands and cornice.
- **From the map of 1893:** plans, floors, and what each house was for.
- **Read by the same rule:** the slope. `seattle/fits/fit_pike_hill.py` has 148 heights, where the ground, a post or the foot of a wall can be seen.
- **Brush** stands where the slope is dark in the print, one place every 1.9 m. The size of each bush is guessed.

Railroad Avenue north of Pike lies at −53.1 in this picture, 1.5 m lower than the model had it. Its decks and tracks were lowered there, with ramps to the old level at either end. Two baggage or mail cars and the end of a coach stand on it before the Louch store. Which of the four tracks they are on is a guess.

**The front of the wharf** (VD0010) has its posts, beams, ladders and hoist from DD. A house on a scow (VD0011), four boats with canvas over their loads and a small sloop lie before it. The tide was about 2 m lower than the sea of the scene, so all that floats stands higher here than in the print, and the lower rows of piles are under water.

**Front Street before the Miles House** is higher than the model had it, by up to 1.5 m between 385 and 425 m north. Its west walk stands on posts there and has two rails. The white fence with bills (VD0009) stands on the far side of the street.

**The dock at Pike Street** that the map of 1893 draws west of the avenue is not in DD, which has open water there. The scene ends it at 1894.0, and that date is a guess. DD shows a slip and a house on a scow in its place, and a pile driver before the fish market.

**Pike Street** runs on past Front Street as a bare grade, down to a fence of rails at the head of the long stair. A wagon stands at its top.

## Guessed

- **Colours.** The print is grey. Light boards are drawn as whitewash or cream and dark ones as bare wood.
- **Backs and hidden sides.** What faces away from the bay is plain.
- **The ground under West Street**, which was a trestle here. The slope is carried through under it.
- **Two cabins hidden behind others**, PK0153 and PK0163, are kept low enough not to show.
- **Years.** Ten houses of the map stand where DD shows something else or nothing. They end before 1894 here. Nine sheds that DD shows and the map does not have are new, VD0001 to VD0009, and begin late in 1893. So do the wharf front, the scow and the boats.

## Open

- A sharper copy of the whole plate would help. GE is too coarse for the houses at the right.
- The wharf decks south of Pike may be too high by the same 1.5 m. Nothing was changed there.
- The Hotel Snoqualmie at Third and Pike should show to the right of the Hotel York, and DD has sky there. A photograph of about 1891, the map of 1893 and a photograph of about 1902 all have the hotel. Its record was left as it is.
- The steeple of the First Methodist Protestant Church shows above the roofs in the model and not in DD.
- The signs and awnings on the Hotel York in 1903 are left out, because nobody dates them.

# The gas cove and the houses under Beacon Hill

Two photographs from the brow of Beacon Hill look down on the gas cove, the Washington Iron Works and the small houses between them and the hill. EU is of about 1890. FB is one of the plates of Anders Wilse of about 1898, and GI is a sharper copy of its middle. The model had these houses from the Sanborn map of 1893, with heights by rule. Now some sixty of them have the walls, the roofs and the openings that the pictures show, and 24 more stand that are on no map.

[Open EU](http://127.0.0.1:3000/?photo=EU&split=1), [FB](http://127.0.0.1:3000/?photo=FB&split=1) or [GI](http://127.0.0.1:3000/?photo=GI&split=1) beside the scene.

| | What it is | Where it is |
| --- | --- | --- |
| EU | Nobody named, about 1890 | `docs/research/grant-street.md` |
| FB | Anders Wilse 645, MOHAI | `docs/research/beacon-frames.md` |
| GI | The same plate, a print of Paul Dorpat, 1300 × 975 px over 16 degrees | [Seattle Now & Then](https://pauldorpat.com/) |

## The cameras

`python3 -m seattle.fits.fit_gas_cove` solves EU, EX, EV, EY, EZ, FA, FB and GI together with about fifty houses. `seattle/fits/gas_cove_marks.py` has the marks. It goes on from the fits of [Grant Street](grant-street.md) and [the row of views by Wilse](beacon-frames.md). The far shore, the town and the cottages of Grant Street are marks as before. The houses in front are new in the fit, each as a box with a roof. Its place and its sides come from the map with an error of their own, and its heights are free.

| | EU | EV | EY | EZ | FB | GI |
| --- | --- | --- | --- | --- | --- | --- |
| Marks in the fit | 97 | 26 | 12 | 22 | 21 | 8 |
| Rms, px of the scan | 0.9 | 1.2 | 1.7 | 1.0 | 1.5 | 1.4 |
| Marks held back | 6 | 0 | 2 | 3 | 2 | 1 |
| Rms of those, px | 4.2 | | 2.4 | 1.0 | 2.7 | 1.7 |
| Lens across, degrees | 39.9 | 31.6 | 57.4 | 65.9 | 28.0 | 16.4 |

EU stood at (36, -2162), 35 m over the datum, within some 1.5 m. Wilse stood at (-37, -2272) for EV, EY, FA, FB and GI, within 0.5 m across the view and 2.5 m along it. The place of EU was up to 4 m off before, along its line of sight.

EX and FA help in the fit, and the scene keeps the cameras that they had. EW stays out, for it sees none of these houses and its place came out 30 m worse with them.

## The map

The fit moves the houses of the map by less than a metre in the middle of the sheet. There are two exceptions.

* **The iron foundry** lies 4 m farther north than on the sheet. Four pictures agree on it to 1.3 px. Its size, 18.1 by 35.7 m, is that of the map with the bay of the cupolas.
* **The torn corner of the sheet**, west of the tannery, is stretched by 2 to 6 m. TF0575, TF0576, TF0603 and TF0606 stand where EU has them.

## The houses

`src/later/landmarks/gas-cove.js` has the models. A table in it, `LOOK`, names for each house the openings, pipes and porches that a picture shows. The front of most of them looks to the hill. The sides toward the water are in no picture, and they get a plain door and a window.

**The foundry**, LW0046, was of bare boards. Its south-west gable has two rows of eight tall windows. The long wall to the hill has none. GI shows three lanterns on the ridge, EU of 1890 one long one. The model changes them in 1894, which is a guess.

**The tannery**, TF0601, has a gable to the hill and walls of boards.

**Plant B of the Union Electric Company**, TF0462, had a long roof with a lantern over white walls in GI. The tall white front beside it is the boiler house, TF0469, and a wide dark coal house, VE0033, stands next to it with a track into its open end. EU of about 1890 has a lower dark boiler house, VE0034, and only the farther of the two stacks. The cabins along the railroad are not in EU, so they came after 1890.

**The warehouse of the Standard Oil**, TF0476, had low walls under two long light roofs, with a white front at the west corner. Its outline is that of the map.

**The cabins beside the railroad**, TF0488 to TF0511 and TF0902 to TF0907, were low and dark, of bare boards. GI shows the crowd of them. Only VE0016 and VE0017 are measured one by one.

**BE0317 and BE0312** are the dark house beside South Twelfth in FB, with a lower part under a hipped roof. The near corner of BE0317 stands some 4 m from the map.

### On no map

| | What stands there | Picture |
| --- | --- | --- |
| VE0001 to VE0008, VE0010 | Cabins, sheds and a privy, gone by 1893 | EU |
| VE0009, VE0011 | The white house below Eleventh and the long house on Tenth | FB, EZ |
| VE0012, VE0013 | Two sheds with white roofs beside the walk on South Eleventh | GI |
| VE0014, VE0021, VE0024 | Three white houses with a wing to the hill | GI, FB |
| VE0016 to VE0018 | Two cabins on the beach and a shed below the foundry | GI |
| VE0026, VE0027, VE0029 | Two privies and a shed | FB |
| VE0030, VE0031 | A dark shed on the hill and a privy with a white roof | EZ |

One picture and the ground give their places. They are good to about 4 m along the line of sight and to half a metre across it. VE0021 and VE0011 may be 20 m or more off along it, for the ground there is less sure.

## The dates

EU has open ground where the map of 1893 has TF0586 to TF0590, TF0595, TF0598, TF0600, TF0602, TF0604, TF0605, TF0610, BE0246, BE0310, BE0312, BE0316, BE0317, BE0454 and a few more. So these are later than about 1890. BE0360 is not in EU either, and Koch drew it at the end of 1890.

FB and GI have open ground, a walk or another house in the place of BE0359, TF0520, TF0558, TF0577, TF0580, TF0582, TF0584, TF0590 to TF0592, TF0595, TF0598, TF0600, TF0602, TF0604, TF0605 and TF0610. So these were gone by about 1898.

## The ground

* **The shore of the cove.** The model had a beach there, 40 to 100 m too far out, for this stretch was interpolated. EU and GI both show water up to the foundry and to the cabins. The two agree on its edge to some 3 m, and the map of 1893 colours the same line blue. `shoreline` in `data/grades.json` has it now. The height of the tide in the pictures is not known. The shore of 1878 moves with it.
* **The slope below the cameras of Wilse.** The hill of the model stood up to 11 m too high between the camera and South Twelfth, and hid the plank walk and BE0360. FB, EY and EZ put the walk on one level line at -14.2 m. A narrower walk runs 30 m above it, and FB and EZ together give its height, -11.4 to -12.7 m, within a pixel or two. So the slope is hollow. It passes through both walks and meets the old ground 42 m before the cameras. What lies between is a guess. The heights are in `beacon_hill.house_feet` of `data/grades.json`, so the hill of 1878 has them too.
* **The walk on South Eleventh.** GI has a broad plank walk before the white houses. FB, EY and EZ look at it from nearly the same side, so they do not give its height. The map prints 70 and 69 feet at the crossings of South Eleventh, -33.7 and -34.0 m here. At that height the lines of sight fall on one line, 11 m west of the middle of the street, as far as the walk on South Twelfth lies from its own. So it is the west walk of South Eleventh, and VE0012, VE0013, VE0014 and VE0024 stand beside it.
* **The feet of the houses in EU** hold the ground below that walk. It was 1 to 3 m off under some of them.
* **EY and EZ together.** The two cameras stood 85 m apart. The ends of the cross walks between the two walks on South Twelfth meet within half a metre. The second walk runs 20 m from the first, the width of the street. The dark shed VE0030 stands where the two pictures put it.
* **The flat round the electric plant** lies at -53.4, which was 2 to 3 m higher between the grades of the streets. At that height the feet of the hall and of the boiler house in GI fall on their lines in the map. The map prints 6 feet, -53.2, near by.
* **Two streets.** South Twelfth ends south of Norman Street as a road, and Judkins Street ends at South Eleventh. EU, FB and EZ have only grass and the walks beyond.
* **Trees, poles, fences and walks.** `python3 -m seattle.fits.fit_gas_cove_yards` puts them on the ground from the marks in `seattle/fits/gas_cove_yard_marks.py`. The alders and firs round the cove stand in EU. The poles, the firs on the slope and the rails before the white house stand in GI.

## Still open

* The camera of EW.
* The roofs of TF0576 and TF0603, which are 3 to 4 px off in EU, and that of BE0314, whose far end is 7 px off.
* The long shed in the front of EY, VE0032. EZ does not have it, so it stands within 78 m of the camera. The ground under it is 3 m too low: the hill fades there into the far terrain, and a point holds only two fifths.
* A white band high on the roof of the coal house, and the trestles of EU between the spit and the plant.
* BE0364, a shed of the map of 1893, stands in the front of EU in the model. The picture has open ground there.
* TF0552, TF0556, TF0557, TF0559 and TF0583. Trees or other roofs stand before them in every picture.

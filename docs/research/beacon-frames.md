# Beacon Hill · the row of views by Wilse

Anders Wilse carried his camera along the brow of Beacon Hill in about 1898 and numbered the plates 641 to 646. One of them, EV, was in the scene already. Four more now stand beside it, EY, EZ, FA and FB, and so does EX, the right half of the panorama that EU is cut from. Together they look all the way round from the academy on the hill to Duwamish Head.

[Open EX](http://127.0.0.1:3000/?photo=EX&split=1), [EY](http://127.0.0.1:3000/?photo=EY&split=1), [EZ](http://127.0.0.1:3000/?photo=EZ&split=1), [FA](http://127.0.0.1:3000/?photo=FA&split=1) or [FB](http://127.0.0.1:3000/?photo=FB&split=1) beside the scene.

`python3 -m seattle.fits.fit_beacon_frames` solves the cameras and prints all that follows. Do not use its `--write` for EX and FA any more. Their cameras in the scene come from a larger fit, on [the page of Twelfth Avenue South](twelfth-avenue-south.md), and their columns below are the older ones.

## The cameras

| | EU | EX | EV | EY | EZ | FA | FB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Marks in the fit | 70 | 7 | 26 | 12 | 23 | 14 | 18 |
| Half of them within, px | 0.1 | 0.3 | 1.1 | 0.9 | 0.6 | 0.4 | 0.5 |
| Worst, px | 8.2 | 0.4 | 2.4 | 3.3 | 2.3 | 4.3 | 4.6 |
| Marks held back | 2 | 1 | 0 | 3 | 1 | 2 | 4 |
| Half of those within, px | 6.8 | 4.1 | | 1.8 | 0.9 | 3.5 | 2.7 |
| Rms at 900 px wide | 1.1 | 1.8 | 1.7 | 1.9 | 1.4 | 2.7 | 2.3 |
| Lens across, degrees | 40.1 | 40.2 | 31.8 | 57.3 | 66.2 | 28.3 | 27.8 |

EU and EX share one place, at 37, -2163 and 37. It is good to some 2 m, where EU alone had left it open by 28 m. EV, EY, FA and FB share another, at -37, -2270 and 32, and EZ stands some 80 m to the north of it. Wilse’s lens differs from plate to plate because the prints are cut.

The errors are those of the marks. A place that is read wrongly on the map moves a camera by more. EX rests on 7 marks, and is the weakest of the row.

## The dates

EU and EX have the freight depot of 1889 and no court house on First Hill, which was finished in 1890. So they are of June 1889 to the end of 1890. The other four have the court house and the elevator by the bay. The library gives about 1898 for all of them, and nothing in them speaks against it.

## What they show

* **The row on Twelfth Avenue South**, BE0314, 0313, 0311 and 0326, stands in front of EX, EY and FA. The four are cottages of one plan under hipped roofs, with a bay window and a porch to the avenue. BE0325 between them and the dark house BE0324 is not there yet in EX. [A page of its own](twelfth-avenue-south.md) has a later and fuller fit of EX and FA, whose cameras are now those of the scene.
* **The ground under that row** was 2 to 4 m too low. The feet of the houses are now in `beacon_hill.house_feet` of `data/grades.json`.
* **The plant with two stacks**, TF0462. The stacks reach to -12.3 and -19.6, which is 39 and 32 m over the flats.
* **The spire of the Academy of the Holy Names** has its tip at 31.2, where the model had it 9 m lower. EX gives the height, and FG of 1896, from the other side of the flats, agrees. The spire by itself is some 20 m high.
* **The big barn** TF0896 stands in EU and is gone in EY, EZ and FB.
* **A white grain elevator** stands alone by the bay in EV and EZ, GS0208. [The page of the south flats](south-flats.md) has its measurements.

## Still open

* The foundry LW0046 lies some 5 m further west at its south end than on the map. EU has one long monitor on its roof, and EY has three lanterns.
* The elevator of West Seattle, LW0040, does not fit EZ or FD where Koch has it.
* The shed with a roof of boards in the front of EY, and the small house to its right. Neither is on a map.

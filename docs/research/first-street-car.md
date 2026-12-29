# The first street car, autumn of 1884 · EB and DZ

[Compare the photograph](http://127.0.0.1:3000/?photo=EB). Theodore Peiser took EB in the first days of the horse cars. No. 4 of the Seattle Street Railway stands on the curve from South Second into Mill Street. The Occidental Hotel of 1883 to 1884 is on the right, the Yesler-Leary Building behind, a beer hall on the left. The University of Washington has a copy as [A. Curtis 16377](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/2035). DZ, of June 5, 1889, looks the same way from nearly the same place.

## The cameras

`python3 -m seattle.fits.fit_first_street_car` solves EB and DZ together with the hotel, the beer hall and the curbs, in 5 seconds.

The older poses came from [the Yesler-Leary Building](yesler-leary.md) alone. It is 70 m off and fills a small part of the plate, so the cameras could slide towards it. EB stood 16 m too near. Now the front of the hotel on Mill Street holds both cameras. DX, ED and EA see its west end from the other side, and CC sees the east end. Those four cameras stay fixed.

| | Marks | Median error at 900 pixels wide |
|---|---|---|
| EB | 97 | 0.65 |
| DZ | 38 | 0.47 |
| CC | 16 | 0.05 |
| DX | | 2.1 |
| ED | | 3.2 |
| EA | | 4.1 |

CC has so little error because it may shift sideways freely. DX, ED and EA were solved without the hotel, and their errors on it are larger.

Three things from outside the pictures set the size of what is near: the 66 feet between the hotel and the houses across Mill Street on the map, a man of 1.8 m with his hat on, and a light pull of the camera towards the open street. Without the first two the man at the beer hall was 1.4 m tall.

## What was measured

* **The hotel.** The front on Mill Street is 49.8 m long. The map of 1884 has 49.3 m, but draws it 5 m too far south. The three oriels have their middles 3.4, 22.1 and 41.0 m from the west corner. The twelve windows between them, the strips of quoins, the sills and the belts have their places from EB, DZ and CC.
* **The beer hall.** Its corner is 3.8 m east and 1.2 m north of the one on the map. The walk at its foot is 0.9 m above the ground of 1878, the eave 4.2 m above the walk, the top of the false front 6.2 m. `src/later/landmarks/mill-saloons.js` has it and the higher house to the west.
* **The street.** Mill and South Second are dirt here with plank walks and a crosswalk of planks. DX and DZ have dirt on Mill Street too, so it stays dirt east of Commercial Street until the fire. The road lies 0.2 to 0.8 m above the ground of 1878. The planks cross South Second from corner to corner, in line with the south walk of Mill Street. EB has no telegraph poles here, and a gas lamp at the south-east corner.
* **The track.** The rails are 1.45 to 1.47 m apart, so the gauge is taken as standard, 1.435 m. The curve has a radius of about 13 m and comes up out of South Second.
* **The car.** The body is 3.9 m long, with five windows on a side. The axles are 1.67 m apart.

## What is open

* **The camera ends on a lot.** It stands 3 m behind the line of the lots on South Second and 5 m behind that on Mill Street, where the map of 1884 has a furniture store of one storey with an awning over the walk. EB shows neither. The map of 1888 has a store of two and a half storeys there. So the scene takes the old store down in the autumn of 1884 and puts the new one up in 1885. Both dates are guesses.
* **Why the beer hall is off the map** is not known. It may have been moved and raised with the street, or the older measure may be off.
* **The track beyond the picture**, south to Washington Street and along Mill to Second, is a guess.
* **The front of the hotel's ground floor west of the car** is mostly hidden. Its doors follow DZ and the map.
* **The words** "Slorah's Beer" and "Beer Hall, Wines, Liquors, Cigars" are read from the scan. The name below them is not clear and is left out.
* **The brick block in DZ**, at the left on the corner of the beer hall, reaches farther into the picture than PS0942 does in the scene. It is probably as far off to the west as the beer hall was. It was not measured.

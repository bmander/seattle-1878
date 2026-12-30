# The engine houses at King Street, and buildings beside the rails

Seven houses at the foot of King Street and Weller Street had tracks that ran up to a wall or in at a door, and one more stood at Interbay. Five of them held narrow engines or cars of the Columbia & Puget Sound Railroad, three stood beside a turntable for standard engines. In the scene their doors stand open, and an engine can go in. Their outlines come from the maps of 1888 and 1893, that at Interbay from Koch. No picture shows an inside.

`src/later/landmarks/railway-engine-houses.js` draws them. All lengths and heights are in metres. The top of the rails in the yard is at -51.43, the planks at -51.6.

## The houses

| Record | House | Years | Tracks | Doorways |
| --- | --- | --- | --- | --- |
| XF0007 | locomotive house of the Columbia & Puget Sound | 1882.8 to the fire | five narrow stalls on the long east side, and one track through the iron warehouse in its south end | 3.2 wide, 4.4 over the rails. That on the west 2.9 wide and 2.95 high, for cars alone |
| TF0018 | locomotive house on Weller Street | 1887.6 to the fire | one, standard, into the middle of the north end | 3.6 wide, 4.9 high |
| TF0044 | car shop of the Columbia & Puget Sound | 1883.8 to the fire | one, narrow, into the north-west gable, 1.5 beside its middle | 3.2 wide, 4.4 high |
| PS0995 | round house of the Columbia & Puget Sound | from 1889.9 | eleven, narrow, 9.3 degrees apart, from the turntable at -438.1, -1026.9 | 3.0 wide, 4.4 high |
| TF0013 | round house and sand house, 120 Weller | from 1890.1 | one, standard, into the north side past the sand house | 4.1 wide, 4.9 high |
| TF0046 | machine shop of the Columbia & Puget Sound | 1883.8 to the fire | one, narrow, into the north end of the west side | 3.2 wide, 4.4 high |
| PS0890 | car and machine shops of the Columbia & Puget Sound | from 1889.8 | one, narrow, into the west side near King Street | 3.2 wide, 4.4 high |
| NS1062 | engine house at Interbay, Seattle, Lake Shore & Eastern | from 1890.3 | one, standard, from the turntable into the west end | 3.6 wide, 4.9 high |

The table has the line of each stall where it meets the outer face of the wall. It is read off the maps and good to 0.3 m. Bearings are in degrees counterclockwise from the east, and give the way in. The tracks of XF0007, TF0018, TF0013 and TF0044 come in on a curve, so there the doorway itself stands 0.25 to 0.35 to the side from which they come.

| House | At the doorway | Bearing | Rails end |
| --- | --- | ---: | --- |
| XF0007, stall 1 | -441.77, -997.10 | 147.3 | 11.3 inside |
| XF0007, stall 2 | -443.83, -1000.30 | 147.3 | 11.3 inside |
| XF0007, stall 3 | -445.88, -1003.50 | 147.3 | 11.3 inside |
| XF0007, stall 4 | -447.93, -1006.69 | 147.3 | 11.3 inside |
| XF0007, stall 5 | -449.99, -1009.89 | 147.3 | 11.3 inside |
| XF0007, warehouse | -454.34, -1016.67 | 147.3 | goes on west through -464.85, -1009.91 |
| TF0018 | -539.50, -1015.32 | -70.5 | -534.03, -1030.78 |
| TF0044 | -500.70, -1030.65 | -55.3 | -473.37, -1070.11 |
| TF0013 | -540.43, -997.33 | -74.5 | -536.86, -1010.15 |
| PS0995, first stall | -456.63, -1014.31 | 145.8 | 17.5 inside |
| PS0995, last stall | -449.64, -1046.10 | -121.0 | 17.5 inside |
| TF0046 | -445.67, -1045.08 | -33.5 | -435.60, -1051.70 |
| PS0890 | -480.01, -975.75 | -33.0 | -464.80, -985.60 |
| NS1062 | -756.42, 5419.93 | 58.0 | -742.38, 5442.40 |

## What rests on what

**XF0007.** Photograph JX of about 1886 shows the west side with its small windows, the ventilator on the ridge and the wide north end. Those are as they were. The map of 1888 leads the tracks from the east turntable into the long east side, not into the end. JX does not show that side. The doors there have to be higher than the west eave, so the east slope of the roof is drawn flatter, with its eave at 5.0. That is a guess.

**TF0018 and TF0013** are known from the maps alone. The outline of TF0013 has five corners, for its south end is cut to a point beside the main line. The map letters it "Round Ho." and "sand house", though it held one engine.

**PS0995.** The map draws the tracks right up to the inner wall, and that gives their number and their angle. The roof, which falls to the outer wall, is a guess.

**TF0044.** BX of 1884 shows its gable to the cove and the wing beside it. The width is that of the map, 12.1.

**TF0046.** The map of 1888 draws a track up to the wall at the north end of its west side. BX and CH show the other long side, with a low eave to the cove. The west side is drawn higher, with room for an engine, and that is a guess.

**PS0890.** Three tracks curve to the west side on the map of 1893. That one of them ran in, and its door, is a guess. So is the height of the walls.

**NS1062** is known from Koch alone: a red house with a rounded roof and five windows beside the tracks, and a turntable at its west end. Koch gives its place to some tens of metres. The ground there lies at -50.1, and so does its floor.

The pits between the rails, the benches, the frames of the roofs, the pipes that take the smoke out and the way the doors fold are guesses, after what such houses had.

## The engine house of 1878

The engine house S420 on the wharf is a long board shed that stands closed. Photographs show it only from 1880 on, and none has its doors. The tracks beside it are drawn as the easiest curves that clear it.

## Buildings on the rails

`node test/check-clearance.mjs` holds every building, fence, pole, plant and wagon against the room of a car on every later track, in the years that both stand: 1.7 to each side and 4.6 high on standard rails, 1.4 and 4.1 on narrow ones. It says what stands in the way and how far it would have to move.

Its first run found some 140. The maps were read again at each of them.

* **Most of the tracks were off the map, not the houses.** Lines had been drawn with long straight pieces, up to 19 m beside the rails of the map. They are put back where the maps of 1888 and 1893 have them.
* **The map of 1884 lies about 6.5 m too far west north of Mill Street.** Measured against the map of 1888, whole blocks that did not change are shifted by 4 to 9 m. So the Ram's Horn railroad had not moved between the two maps, as it seemed. Houses that only the map of 1884 has are put 6 m farther east where they stood on the track: PK0895, CO0008, CO0778.
* **Outlines are drawn after the map** where a rectangle had stood for a wall that follows the track: CO0393, CO0617, PK0103, PS0679, TF0013, TF0441, TF0895.
* **Sheds under the coal trestle** at South Third (TF0037, TF0038, TF0040) stood on top of it. The map writes "under trestle" on them.
* **Houses beside a track that the map draws along their very wall** are moved by 0.2 to 2 m, so that the cars pass: TF0683, PS0876, BV0009, NS0428 and others. Each says so in its record.
* **Houses that only Koch draws** on the tracks at the foot of Beacon Hill (BE0484 to BE0490) and at Fremont (NS1047) are moved to the nearest free ground.

* **A shed and a track that two pictures place on each other.** The shed S1711 of 1878 is fitted to AU, and the curve XC1007 of 1879 to BX and CH. One of them is off by up to 5 m. The track gives way, for the shed is still there in 1882.
* **What stood in the way of a new track went when it came.** The sheds S408 and S410 and the fence and planks beside them end in 1884, the shed behind the sash works in the autumn of 1883. All three days are guesses after the tracks.
* **Trees, garden fences and poles** that are drawn by rule keep clear of the tracks. A plant that a picture shows is cut when the track is laid.

Tracks run through, over or under these on purpose, and `rails` in the record says which: the eight houses above, the coal piers LW0005 to LW0008, the coal house VE0033 of the electric plant, the sheds under the coal trestle, the gallery CO0085 over Railroad Avenue, the flume BV0012 of the South Canal, and the load XB0205 on its two flat cars.

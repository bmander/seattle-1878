# The hillside of cabins below Front Street, and Kikisoblu's home

[La Roche at the cabin of 1891, DB](http://127.0.0.1:3000/?photo=DB) · [Haynes at the older cabin, DC](http://127.0.0.1:3000/?photo=DC) · [The hillside from the bay, DD](http://127.0.0.1:3000/?photo=DD) · [The stair of Pike Street](http://127.0.0.1:3000/#lat=47.608473508&lng=-122.341170211&az=86.148&alt=6.875&fov=81.9636&year=1893.4) · [West Street, looking north](http://127.0.0.1:3000/#lat=47.608537283&lng=-122.341269711&az=305.773&alt=-8.594&fov=81.9636&year=1893.4)

Where the Pike Place Market now stands, squatters' cabins covered the bank between Front Street and the tracks. Kikisoblu, daughter of Chief Si'ahl, lived among them. The town called her Princess Angeline. This chapter covers the ground from Pike to Stewart Street, and the cabins next to West Street as far as the middle of the block beyond.

## Where she lived

The place is the finding of Ron Edge, Paul Dorpat and Jean Sherrard, in [Princess Angeline at home](https://pauldorpat.com/2017/10/22/seattle-now-and-then-princess-angeline-at-home/) (2017) and [The Princess and the Chief, revisited](https://pauldorpat.com/2019/12/12/seattle-now-then-the-princess-and-the-chief-revisited/) (2019). Edge numbered the same cabins in a panorama from the water and on the Sanborn map of 1893, and matched both with La Roche's portrait of her at her door. The tree, West Street, the cabins above it and the London House come into line only from cabin 24, between Pike and Pine just below West Street. The scene follows them and does not solve the place again.

- PH0001 is cabin 24, built for her by Amos Brown in 1891. The plan, 3.4 × 4.2 m, is the map's. The porch, the door, the slatted fence, the plank way up, the stump and the shed are La Roche's No. 99 (DB). The chimney and the netted garden are in a view of the back.
- PH0002 is the older cabin of split boards and shakes that F. Jay Haynes photographed in 1890 (DC). The article puts it directly south of the new one, by the stump that both pictures show. Nobody recorded when she moved in.

## The two portraits

`python3 -m seattle.fits.fit_kikisoblu` solves both cameras. In DB it starts from the plan of cabin 24, and the boards of the siding have to lie level. In DC the cabin and the camera come out together. The stump gives that cabin its place, and the tall shack behind it, taken as cabin 16 of the map, its direction.

| | DB, La Roche | DC, Haynes |
|---|---|---|
| Camera, x, y, z | −435.3, 357.4, −43.2 | −420.6, 347.3, −43.0 |
| Field of view | 66° | 33° |
| Error at 900 px wide | 8.6 px | 8.2 px |
| Eave and ridge above the floor | 2.2 and 3.8 m | 1.9 and 3.6 m |
| Middle of the cabin | from the map | −431.2, 356.5, good to about 1.5 m |
| Turned from the street | from the map | 10°, good to about 6° |

So the older cabin stood about 9 m south of the later one, from middle to middle. Both cabins were modelled from these pictures, so their fit is no test of the places. These are weaker or independent signs:

- Cabin 16 has in DC the height and the falling roof that the panorama gives it. Its direction went into the fit, its height did not.
- The house at the right edge of DB stands within about 4° of cabin 25.
- Both photographers stood on ground near −44.6 m, which agrees with the shelf in the panorama. This moved the ground by cabins 27 and 28, where a wall and a roof had been read as the ground.

The tree behind the shed is not on the map. It is drawn where its bearing in DB crosses that of its crown in DD.

DC looks across the ground of cabin 27, which is not there, so that cabin starts in 1891 here. The house on posts at the right edge of DC matches no house on the map of 1893 and is not drawn.

## The ground

The model had this bank up to 6 m too low and as one even slope. `python3 -m seattle.fits.fit_pike_hill` reads heights in the panorama where the ground can be seen. The camera is that of `seattle/fits/fit_waterfront_cabins.py`, [solved from corners of houses on the map](waterfront-cabins.md).

| | |
|---|---|
| Camera, x, y, z | −892, 385.2, −49.5 |
| Field of view | 18.8° |
| Error across, of 10,000 px | 33 or less |
| Error of the street deck, up and down | 28 px or less |
| Scale at the cabins | about 65 px to the metre |

It shows a shelf at about −42 to −45 m below West Street, 10 to 13 m above high tide, and then a steep drop to the tracks. The map of 1893 letters the same two edges, the upper line of the bluff and the lower line of the hill. The bank between the readings is drawn smoothly through them. North of Pine it is a guess.

West Street from Pike to Stewart was a trestle with a rail. The map of 1888 has it as not graded. Koch shows it in 1890 or 1891.

## The cabins

The map of April 1888 writes across this ground that it is steep, uneven and covered with squatters' shanties, and draws one of them. The map of 1893 draws and numbers all of them. So their places and sizes are from 1893, and the year in which each went up is drawn by chance: from 1883 to 1892 below West Street, where the older map only says that there were shanties, and after April 1888 above it.

Most of the cabins are read from the panorama, [house by house](waterfront-cabins.md), and their records say so. The rest have a common builder, `src/later/landmarks/squatters.js`: one low room, boards or siding with little paint, a shake or tarred roof, a stovepipe, posts on the side of the bay. What stands beside them, the washing, the barrels, the firewood and the bits of fence, is typical of the photographs and not known for any one cabin.

## Open

- No figure of Kikisoblu stands in the scene.
- The panorama is of the later 1890s. Cabins that changed after 1893 would be drawn in their later form.
- DB is dated to the years 1891 to 1896 only. The scene opens it in the spring of 1893.
- DD carries the numbers that Ron Edge drew on it. A clean print would be better.

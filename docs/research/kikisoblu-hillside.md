# The hillside of cabins below Front Street, and Kikisoblu's home

[Her cabin of 1891, from the south](http://127.0.0.1:3000/#lat=47.608506500&lng=-122.341724822&az=348.745&alt=1.146&fov=81.9636&year=1893.4) · [The older cabin in 1890](http://127.0.0.1:3000/#lat=47.608521628&lng=-122.341664958&az=305.773&alt=0&fov=81.9636&year=1890.5) · [The stair of Pike Street](http://127.0.0.1:3000/#lat=47.608473508&lng=-122.341170211&az=86.148&alt=6.875&fov=81.9636&year=1893.4) · [West Street, looking north](http://127.0.0.1:3000/#lat=47.608537283&lng=-122.341269711&az=305.773&alt=-8.594&fov=81.9636&year=1893.4)

Where the Pike Place Market now stands, squatters' cabins covered the bank between Front Street and the tracks. Kikisoblu, daughter of Chief Si'ahl, lived among them. The town called her Princess Angeline. This chapter covers the ground from Pike to Stewart Street, and the cabins next to West Street as far as the middle of the block beyond.

## Where she lived

The place is the finding of Ron Edge, Paul Dorpat and Jean Sherrard, in [Princess Angeline at home](https://pauldorpat.com/2017/10/22/seattle-now-and-then-princess-angeline-at-home/) (2017) and [The Princess and the Chief, revisited](https://pauldorpat.com/2019/12/12/seattle-now-then-the-princess-and-the-chief-revisited/) (2019). Edge numbered the same cabins in a panorama from the water and on the Sanborn map of 1893, and matched both with La Roche's portrait of her at her door. The tree, West Street, the cabins above it and the London House come into line only from cabin 24, between Pike and Pine just below West Street. The walk follows them and does not solve the place again.

- PH0001 is cabin 24, built for her by Amos Brown in 1891. The plan, 3.4 × 4.2 m, is the map's. The porch, the door, the slatted fence, the plank way up, the stump and the shed are La Roche's No. 99. The chimney and the netted garden are in a view of the back.
- PH0002 is the older cabin of split boards and shakes that F. Jay Haynes photographed in 1890. The article puts it directly south of the new one, by the stump that both pictures show. Its size is judged from its doorway, its angle is good to some degrees, and nobody recorded when she moved in.

## The ground

The model had this bank up to 6 m too low and as one even slope. `python3 -m seattle.fits.fit_pike_hill` finds the camera of the panorama from nine upright edges of buildings on the map and seven points along West Street, and reads heights where the ground can be seen.

| | |
|---|---|
| Camera, x, y, z | −1008, 390, −34 |
| Field of view | 14.7° |
| Error across, of 10,000 px | 17 or less for seven edges, 47 and 69 for two |
| Error of the street deck, up and down | 26 px or less |
| Scale at the cabins | about 65 px to the metre |

It shows a shelf at about −41 to −43 m below West Street, 11 to 14 m above high tide, and then a steep drop to the tracks. The map of 1893 letters the same two edges, the upper line of the bluff and the lower line of the hill. The bank between the readings is drawn smoothly through them. North of Pine it is a guess.

West Street from Pike to Stewart was a trestle with a rail. The map of 1888 has it as not graded. Koch shows it in 1890 or 1891.

## The cabins

The map of April 1888 writes across this ground that it is steep, uneven and covered with squatters' shanties, and draws one of them. The map of 1893 draws and numbers all of them. So their places and sizes are from 1893, and the year in which each went up is drawn by chance: from 1883 to 1892 below West Street, where the older map only says that there were shanties, and after April 1888 above it.

Nineteen cabins are read from the panorama for floor, height, roof or walls, and their records say so. The rest have a common builder, `src/later/landmarks/squatters.js`: one low room, boards or siding with little paint, a shake or tarred roof, a stovepipe, posts on the side of the bay. What stands beside them, the washing, the barrels, the firewood and the bits of fence, is typical of the photographs and not known for any one cabin.

## Open

- No figure of Kikisoblu stands in the walk.
- The panorama is of the later 1890s. Cabins that changed after 1893 would be drawn in their later form.
- The three photographs are not in the filmstrip.

# The docks between Marion and Columbia in 1886

[Moore's panorama, CF](http://127.0.0.1:3000/?photo=CF) · [Budlong's boathouse, CD](http://127.0.0.1:3000/?photo=CD) · [From the King Street wharf, CQ](http://127.0.0.1:3000/?photo=CQ)

George Moore's panorama shows the docks from the water at a time that no map covers. The map of June 1884 has open water here, and that of April 1888 has large iron warehouses. In between stood a hay warehouse, a long shed, Budlong's boathouse, a coal bunker on tall posts and some sheds on floats. Judkins shows the hay warehouse in the [autumn of 1884](judkins-panorama.md). The scene has the others from 1885 or 1886 until the new warehouses came.

## The buildings

| Record | Building | Middle, x and y | Size, m | Eave and ridge above the floor, m | From |
|---|---|---|---|---|---|
| LD0001 | Colman's hay warehouse | −475.1, −334.5 | 12.2 × 19.1 | 4.2, 7.5 | fitted |
| LD0002 | Long shed at the foot of Marion Street | −404.5, −332.8 | 12.5 × 35 | 4.35, 7.65 | fitted, length from the map |
| LD0003, LD0004 | Budlong's boathouse | −397.7, −346.1 | 8.7 × 27.1 | 3.4, 4.9 | fitted |
| LD0005, VR0102 | Coal bunkers | −403.6, −371.4 | 6.0 × 18.7 | 6.15, 8.05 | fitted |
| LD0006 | Boat shed on the water | −423.0, −371.6 | 3.4 × 8 | 1.75, 2.45 | read in CF |
| LD0007 | Gabled shed | −409.4, −392.5 | 8.9 × 7.2 | 3.2, 5.6 | read in CF |
| LD0008 | Shops, 200–202 Columbia, with the letters of a coal company | −399.5, −393.1 | 12.3 × 13.4 | flat, 5.1 | map and CF |
| LD0009 | House scow with a pile driver | −448.9, −388.5 | 13.4 × 5 | cabin 2.3 | read in CF |
| LD0010 | Boat shed on a float | −456.0, −397.2 | 3.8 × 8 | 2.2, 3.65 | read in CD |
| LD0011 | Landing float and mooring pile | −460.2, −399.7 | 8.8 × 4 | sheds to 1.8 | read in CF |
| LD0012 | Lumber on the dock | −443.0, −334.0 | nine piles and a heap | to 2.1 | seen in CF, places guessed |

Sizes are the front, then the depth. The records are in `data/later/records/landmarks-docks.json`, the models in `src/later/landmarks/marion-docks.js` and the two docks, D86-marion and D86-columbia, which take in the edge of the wharves of the map of 1884, in `data/later/ground/waterfront.json`.

## How they were measured

`python3 -m seattle.fits.fit_docks` solves the hay warehouse, the long shed, the boathouse and the bunkers together with the cameras of CF, CD and CQ. The Viewfinder poses rest on points on the hills. Here they are held by the gables, eaves and corners, by the plan of 1888 where a building was still there, and by the water at the foot of the piles. Errors are RMS at 900 px.

| Photograph | Moved, m | Points of the survey, px | The docks, px |
|---|---|---|---|
| CF | 5.9 west, 2.4 south, 0.9 down | 0.9 → 1.5 | 1.1 |
| CD | 5.1 west, 1.1 south, 1.5 down | 2.7 → 3.7 | 1.5 |
| CQ | not moved | 1.1 | 2.4 |

The walls come out good to about a metre from east to west and 0.6 m from north to south. The bunkers are good to 2 m from east to west, and their length to 3 m. The fit puts the hay warehouse 3 m east and 2 m south of its place on the map of 1888. The long shed measures 37.7 m, but the cornice works beside it on that map leave room for 35.

The smaller sheds are read off with these cameras. Those on the water get their distance from the waterline alone. The two photographs look across the water from only about 4 m above it, so 30 cm of tide moves such a shed by some metres. The scow is good to about 6 m.

## Which came first

CD has the boathouse open below, with boats between the posts. In CF the lower storey is boarded up. CD has no long shed at Marion Street, and the shops on Front Street show across the ground where CF has the gabled shed and the wall of the coal company. CD also has no roof on the coal bunkers. So CD is the older of the two. The scene has it at 1885.9 and CF at 1886.2. The distance between them is a guess.

CQ, of 1887 or 1888, still looks past the ground of Knapp, Burrell and Company at the west end of the long shed. Their store is on the map of April 1888. So it was built last, and CQ is not later than that map.

## What the map of 1888 made of them

- The long shed became three: the Queen City Boiler Works, a stable and a carpenter.
- The hay warehouse is drawn with the lines of a hip roof. CF and CQ both show a gable.
- A boathouse with a gallery, 28 by 11 m over all, lies on a float 80 m west of Budlong's mooring. Budlong's has the same size. The scene takes it for the same house, moved when the warehouses were built. No source says so.
- The coal bunkers stand 15 m to the north-east with the ridge from north to south. The scene takes them for new ones.

## What is guessed

- All days of building and removal, within the bounds of the maps and the photographs.
- The north and east sides of every building, and the outline of the docks away from the water.
- The missing letters of the coal company. WAR, then TER and COAL CO. can be read. The model leaves the middle blank.

- The distance of the hull on the dock, of the old piles south of Columbia Street and of the float behind them.
- That the Berlin was the restaurant of the maps.

The [shops behind the docks](ocean-dock-front.md) are on another page.

## The walk behind Front Street

Behind the bunkers CF and CD show a long platform with a railing, on posts, one storey above the dock. It is not a trestle. The map of 1888 has it as "Platf." behind the shops on Front Street, with a 2 for the second floor. Its floor is at -47.6, the height of Front Street there. With the edge at x = -348.5 the posts of the two photographs fall within 1 m of each other.

In CD a sign hangs over it at the back of 807-811 Front, which is a restaurant on both maps. The first line reads THE BERLIN. The second line ends in what may be HOUSE and is left out.

The map of 1888 has a storehouse behind the restaurant. Neither photograph shows it, so LD0018 is the row without it, up to 1887. IQ shows the front of the row, which XA0023 now draws in its place ([Mill Street](mill-street.md)). The floor of the row is set to the height of Front Street, with a storey below it at the back. Both photographs look across the ground of the shops at 114-116 Columbia, CO0777, to the walk. So these shops start in 1887 as well.

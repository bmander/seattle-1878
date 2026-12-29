# The Coppins Water Works and the view from its tower · CL, DN to DT

[Compare the photograph](http://127.0.0.1:3000/?photo=DN). Charles Coppin sold water on First Hill from a well at Ninth and Columbia. A tower with two tanks stood over the works, and photographers climbed to its gallery. The works is now measured in pictures of itself, and the ground across Ninth Avenue in the picture that David Judkins took from the gallery.

## The photographs

| | From | What it shows | Year |
|---|---|---|---|
| CL | the gallery | west, to the Central School and the bay | winter of 1887 to 1888 |
| DN | Ninth and Columbia | the works from the north-west | about 1892 |
| DO | the same negative | a lantern slide with colours laid on by hand | about 1892 |
| DP | Ninth and Cherry | the works from the south-west | after the map of 1893 |
| DQ | the garden of Granville Haller at Minor and James | the tower from the south-east | the 1890s |
| DR | the flat roof over the gallery | east over Terry | about 1891 |
| DS | the flat roof over the gallery | north to Marion | about 1891 |
| DT | the flat roof over the gallery | south-east to the Haller house | about the spring of 1891 |

`data/chronology/cameras.json` has the reasons for the years, and `data/later/captions.json` the sources. DP and DQ may be later than the map of 1893. DP opens in 1894, DQ at the date of the map.

The library dates DN to 1890. DR and DS show neither the smoke pipes nor the wind wheel, which would stand just before the lens. The map of 1893 has one iron pipe, "even with top of water tower", and that of 1888 has none. So the pipes and the wheel come in 1891 in the scene, and DN is given the summer of 1892. If DN is older, both went up earlier and were down again when DR was taken.

Three more prints are copies. The museum's SHS245 is a third print of the negative of DN. MOHAI 9547 and Warner 304 of the University are the plate of DR.

## The cameras

`python3 -m seattle.fits.fit_coppins` fits DN, DP and DQ together with the tower. Its place and outline come from the Sanborn map of 1893, its heights from the pictures. DO follows from DN, since they are one negative. The camera of CL is held to the gallery, 1.1 m from its middle. Those of DR, DS and DT are held to the flat roof above it. All four are fitted to corners of houses on the map.

| | Median error at 900 pixels wide |
|---|---|
| DN | 2.8 |
| DO | 3.7 |
| DP | 1.8 |
| DQ | 1.0 |
| DR | 1.6 |
| DS | 3.3 |
| DT | 3.4 |

DT rests on 29 marks, from the houses at Terry to the lots at Minor 300 m away. Before that it had marks near Terry only and stood on the floor of the gallery. Those marks fitted, but all that lies beyond Boren was 40 to 60 pixels too low in the picture. With its height left free the camera comes out at 64.3, give or take 1 m. The floor of the gallery is at 57.4 and the railed roof over it at about 62.3, so the photographer stood on that roof.

DR and DS were put in the gallery too, while they had marks within 150 m only. Such marks fit from either floor. DR now has 24 marks, out to the Carkeek house at 250 m, and DS has 10, out to Madison Street. The cameras in the gallery put the feet of the far houses 10 to 21 pixels too low in DR. With their heights left free the cameras come out at 64.6, give or take 0.8 m, and at 64, give or take 2.2 m. The far skyline of DR, which is not among the marks, falls into place as well. So all three pictures of about 1891 were taken from the roof. Only CL, some years older, was taken from the gallery: its own marks put it at 58.4.

The far marks also needed the ground. East of Boren the model lay 1.3 to 4 m too low. The heights that the map of 1893 prints at 19 crossings from Terry to Broadway are now in `data/grades.json`.

## What was measured

* **The tower.** It is 4.8 m square. The roof of the lower tank ends 13.9 m above the ground floor, the cornice is at 18.5 m, the eave of the gallery at 22.1 m and the rail on its top at 23.9 m. Each is good to about 0.3 m.
* **The pump house.** A gable to Columbia Street, with a dark lantern on the ridge that carries the wind wheel. The wheel has lost most of its blades.
* **The awning.** One long roof comes down from the west wing over the walk of Columbia Street and ends on posts at the roadway. Above its east end is a porch, open on three sides. A balcony with a solid parapet looks on the garden.
* **The dwelling.** Two storeys, white, with a chimney near the middle of its ridge.
* **The pipes.** Two iron smoke pipes, the taller one 25 m above the ground floor, tied to each other and to the tower. Only one is left in DQ.
* **The yard.** The lots along Ninth lie level behind a low wall, white on Ninth and dark on Columbia, with pickets on it. Two guards of slats stand at the kerb of Columbia, and a telephone pole at the corner.
* **The neighbours.** 704 Ninth at Cherry has a tower at its corner and a white fence. 714 and 716 stand between it and the works.
* **The block to the north.** Grass inside a picket fence, with a shed at Terry and Marion, in DR and DS.

## The ground across Ninth in CL

The map of 1888 has no sheet for the block between Eighth, Ninth, Columbia and Marion. CL is the only source for it.

* A large white house of two storeys with a hipped roof stands straight below the gallery, at the corner of Ninth and Columbia. Koch draws a house there too. By 1893 the lot is empty.
* A white carriage house with a pyramid roof stands beside it at the walk of Ninth, a cottage with a hipped roof lower down on Columbia, and a small white shed among the stumps.
* Columbia and Marion between Eighth and Ninth, and Eighth from Columbia to Madison, are not graded. Wheel tracks run along Eighth. A plank walk with a rail climbs Columbia.
* Ninth has a plank walk with a kerb.
* The rest is stumps, slash and low brush. The firs that the model had here since 1878 are gone, and so is the cottage of 1878 at Eighth and Marion.
* Below Eighth, 810 Seventh is tall and dark with a hipped roof, and the old tenement on Marion and the cottage beside it have hipped roofs too.

The house corners there are good to about a metre and a half beside Ninth, and to about eight metres for the cottage on Columbia. The ground of the block below Eighth and round Marion was up to five metres too high in the model. It is now cut to the picture, and [the houses there are measured in it](water-tower.md).

## What is guessed

* The south and east sides of the works below the tower, and the doors under the awning.
* The colours. DO was painted by hand, by someone who may not have seen the place.
* The front before 1893. The map of April 1888 draws a porch of two storeys along the dwelling and the pump house, and no balcony on the west side. No picture shows it, so the scene has the front of DN from the start.
* The year of the pipes and the wheel.
* The first year of the works. The tower is in CN, probably of the winter of 1885 to 1886.
* The year in which the three streets were graded. It lies between CL and Koch.
* Each stump and bush, except for the tall stumps beside the white shed.

## The view to the south-east in DT

**The year.** A stack smokes behind the tower of the Haller house. It stands where the Union Trunk Line had its power house, and the cars of the line ran on James from March 19, 1891. The double house 1008 and 1010 James stands, which Koch does not have at the end of 1890. The lot of 616 Terry, on the map of 1893, is still a lawn. A sapling is bare. So DT is put to the spring of 1891. The next springs are possible too.

**The names.** Carrie Campbell Coe lettered them on the print. From the left: Haller, Patty Harrington at 1002 Cherry, Phinny, Holmes, Campbell, Backus, the windmill, a house that Blethen and then Henry rented, a fire station with a question mark, and John Campbell at 506 Terry. The ones used here are those whose arrow ends on a house of the map.

Heights are elevations in the frame of the scene, in metres.

| Building | Eave | Ridge | What the picture shows |
|---|---|---|---|
| 1002 Cherry | 43.6 | 46.5 | white, one tall floor, a long roof to the north, a gable to Terry, two more roofs behind |
| Stable on its alley | 43.0 | 45.1 | upright boards, a door at the north end, a hut and a long low roof beside it |
| Cottage at the alley south of Cherry | 44.8 | 47.3 | two steep gables with a porch between them, a flat part behind, a tall white pole |
| 923 Cherry | 45.1 | 48.1 | boards framed by dark sticks, a roof that comes down to the west over a side porch |
| 919 Cherry | 44.8 | 48.2 | an arched window in the gable, a band of shingles, a square bay under the roof of the porch |
| 701 and 703 Boren, from behind | 48.9 | 53.5 | pale boards over dark shingles |
| 1008 and 1010 James | 48.1 | 51.5 | a white gable to the west, two wings to the north |
| 1014 James | 49.8 | 52.2 | tall and narrow, with a porch room under a pointed roof |
| 1105 and 1107 Cherry | 55.8 | 60.4 | a hipped roof with four white chimneys |
| 1120 Jefferson | 58.4 | 62.6 | a gambrel roof with a pale gable |
| The Haller house | 67.9 | 75.5 at the tower | |

The first five, 701 Boren and 1120 Jefferson have models of their own in `src/later/landmarks/cherry-terry-1891.js`. The fences, trees, poles and yards are in `data/later/ground/yards-cherry-terry-1891.json`.

**The cottage.** The map of 1893 has a house of two floors with a mansard roof on nearly the same ground. The cottage was raised or replaced between the picture and the map.

**The Haller house.** Its cornice and its tower stand 6 m higher in DT than the model had them. Later photographs show the lot behind a stone wall with a bank and a long stair at the corner of Minor and James. The house now has its floor at 58.4, about six metres above the crossing. DT asks for 59, give or take 1 m.

**1105 Cherry in DQ.** At the height that DT gives it, the roof of this house stands low on the right of DQ. That picture has a dark mass of about the same height there, but farther to the left. The place of DQ rests on the tower alone, so a near roof may be some way off to the side. This is not settled.

**What is a guess.** The sides that look south and east, all colours, how far the trees beyond Boren stand from the camera, and the ground of the Haller lot.

## The view to the east and north in DR and DS

Sixteen buildings that these two pictures show have models of their own, most of them in `src/later/landmarks/marion-terry-1891.js`. The Ranke mansion and the houses at 1016 to 1024 Columbia are measured anew in [the houses seen from the water tower](water-tower.md). Their corners and heights were read through the fitted cameras, with the outlines of the map of 1893 as a check. Heights are elevations in the frame of the scene, in metres.

| Building | Eave | Ridge | What the picture shows |
|---|---|---|---|
| 804 Terry | 47.4 | 50.5 | white, a gable to Terry, a second one over a bay to the south, a porch along the west side |
| 1007 to 1011 Marion, from behind | 48.5 | flat | a white end, three wings with light wells between them, six chimneys, two sheds on the fence |
| 1013 Marion | 49.0 | | bare studs and braces, no roof |
| 1014 Marion | 47.4 | 51.4 | white, with a narrow gabled wing |
| Cottage on the alley north of Marion | 46.3 | 49.3 | twin windows in a white gable over a porch |
| The Ranke mansion | 47.6 | 54.8 | two round towers with cones, a porch of two floors with arches |
| 1015 to 1019 Madison, from behind | 47.1 | 50.6 | a white end and a dark back |
| 813 Boren, from behind | 48.6 | 50.9 | square and dark, with a lower part to the west |
| 1016 Columbia | 47.8 | 50.2 | a pale square house with a porch to the street |
| 1020 to 1024 Columbia | 48.4 | 51.9 | two gables, and a pointed roof between them |
| 1110 Columbia | 47.6 | 53.4 | a broad dark gable to the west |
| Large house on Marion near Terry | 48.0 | 53.5 | dark shingles over pale boards, four gables, two tall chimneys |
| Its stable | 45.8 | 50.0 | the same colours, a gable with its peak cut off |
| House at Terry and Madison | 46.9 | 50.0 | dark, with white posts of two floors to the west |
| Hut beside Terry | 41.2 | 42.9 | small and dark, on the edge of the street |
| Tower beyond Madison | 49.5 | 51.4 | pale and tapering, with a finial |

The fences, poles, firs and open lots are in `data/later/ground/yards-marion-terry-1891.json`, the walks in `streets.json`, and the board fences in `fences.json`. Slatted boxes for street trees stand along both sides of Terry and the south side of Columbia. The trees in them are too thin to see.

**The house frame.** Koch does not draw a house at 1013 Marion at the end of 1890, and the map of 1893 has it finished. In DR it is a frame without a roof. The scene has it go up in the winter of 1890 to 1891. No paper read here gives the date.

**What is not there yet.** DR shows open ground where the map of 1893 has 1015 Marion, a double house at 814 Terry, a house north of 1020 Columbia, and some sheds. DS shows lumber where the map has two outhouses west of the stable on Marion. All of these come later in the scene.

**The large house on Marion.** The photograph puts it about a metre east of its outline on the map. The map draws its porch as a separate line, which had been taken for a shed.

**The tower beyond Madison.** No map read here has it. Only its direction from the camera is known. The scene puts it near Spring Street, and its size follows from that place.

**What is a guess.** All sides that look north and east, the fronts to Marion of the row and to Madison of the other row, all colours, and how far the firs stand from the camera.

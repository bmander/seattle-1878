# The railways, 1879 to 1903

This page tells where the tracks of `data/later/ground/railways.json` come from, how they hang together and what is guessed. [The street railways](street-railways.md) have a page of their own, and [docs/rails.md](../rails.md) tells how one drives on them.

## How they were laid

The tracks were read off the Sanborn maps of 1884, 1888 and 1893, warped as `data/later/traced` has them. The houses of the scene were traced from the same warp, so a track that runs clear of a house on the map does so here. `data/later/traced/rails.json` keeps the readings: the points of each track, and what it joins at its ends. `python3 -m seattle.tools.lay_rails` lays smooth lines through them, with exact joints and switches, and writes them into the records. The line usually stays within half a metre of the reading. So to move a track one changes its reading and runs the tool. It also puts the trains of `data/later/fleet.json` back on their rails, and says how far each has moved.

`node test/check-railways.mjs` asks whether each road is one piece at every date from 1879.9 to 1903.99, and looks at joints, switches, curves, grades, turntables and the room between two tracks.

| | |
| --- | --- |
| Rails over water and flats | -51.43 |
| Smallest curve | 60 m on the lines of ordinary gauge, 45 in their yards, 30 on narrow gauge |
| Steepest | 3.8 %, but for the ways up to the coal bunkers and three grades whose heights are measured in photographs |
| Two tracks side by side | 3.9 m or more from middle to middle, 3.3 on narrow gauge |

## The two gauges

The Columbia & Puget Sound, the old Seattle & Walla Walla, ran on rails three feet apart. The road from the south, the Lake Shore road and the Great Northern had the ordinary gauge. No engine leaves her gauge.

Before the fire both kinds of cars came to the City Dock and down West Street. The map draws one track there for the two, and photograph CC shows cars of the Northern Pacific on the dock. So these tracks have a third rail (`third`): the track from the docks to King Street, the two of the City Dock and West Street up to Mill Street. That there was such a rail is a guess. Narrow cars run on the right rail and the one between, 0.26 m beside the middle.

**Open question.** The coal road was later changed to the ordinary gauge. The day is not settled here, and the scene keeps it narrow to the end of 1903.

## Before the fire

**1879 to 1883.** The coal road alone, from King Street round the foot of Beacon Hill, see [Beacon Hill, the railway trestles](beacon-railway.md).

**The road from the south** comes in 1883, and over King Street in 1884, when the old mill there is gone. In front of the car shop it runs half a metre to a metre and a half west of where it was drawn before. It ends there until 1887, when it goes on into West Street.

**King Street.** The map of 1888 has four tracks side by side, three metres apart. Three of them are here, with a switch at each end of the second and the third. Between the platform of the storehouse and the locomotive house there is room for no more with cars on them. Where the points are is a guess, for the map shows no points at this scale.

**The two turntables.** The map letters both. That of the coal road is 42 feet across, east of the locomotive house, and that of the Northern Pacific is larger, by the shore. Six tracks lead from the first into the long east side of the house. Three of them are here. A shed in photographs BX and CH stands on that ground until about 1887, so the table, its way and the three tracks begin only then. How engines came into the house before is not known.

**The Ram's Horn, 1884.** The sheet of 1884 lies 4 to 9 m too far west north of Mill Street. Warehouses that stand on both maps show it. So the track lies where the map of 1888 has it. In 1884 it ended at a bumper at Columbia Street, and a piece north of Marion Street lay by itself. Between them was a blacksmith. Photographs CF and CD of about 1886 look across his ground, and the two are joined from 1885.4, which is a guess.

**West Street, 1888.** One track from Jackson Street to Mill Street, for the Lake Shore road and the Ram's Horn, which part there. At Jackson Street two sheets of the map meet and do not fit. South of it the track runs so near to that of the docks that the two are drawn as one. Three short tracks of the map are here too: the spur of the Standard Oil Company, the track at the platform of the depot and the one into the hydraulic lift of the coal bunkers.

## After the fire

For some weeks of 1889 the Lake Shore road north of the burned front hangs on nothing. The first tracks lie again from 1889.6.

**Railroad Avenue.** One track of ordinary gauge runs from King Street to the front. The map letters it “N.P.R.R. (S.L.S. & E. Div.)”. The two of the coal road beside it end at bumpers at Washington Street. Before, the scene had led one of them on to the north, through the corners of three buildings.

**The Great Northern** has four tracks on the avenue from 1891.8. The map shows a crossover between the third and the fourth and one to the Lake Shore road. The two between the other tracks are guesses, and so are the two north of the town, without which the road would have stood alone before the avenue was built. At the north end the four run into two.

**The yard of the Northern Pacific** south of King Street has its main track, a second beside it, the way past the transfer warehouses with a second track for a part of it, the link between them and the track to Lane Street. The map has some more that are not here.

**The round houses.** Eleven tracks lead from the turntable of the coal road into the quarter ring of its roundhouse, 9.3 degrees apart. That of the Northern Pacific has one stall in a plain shed, which the map calls the round house. Both tables are 7.4 m in radius on the map.

**The Seattle Terminal Railway** is on Koch's view of the end of 1890. How it met the others is not on it. The track in Lane Street before 1892 and the link at Dearborn Street are guesses.

## The way north

**Interbay.** Koch draws an engine house and a turntable. His view gives their place to some tens of metres. The way to the table, the two sidings and the crossover are guesses that stand for a yard. In the model of the ground the later bed lies on the slope of the hill between y 4800 and 5500, where the old line climbed 14 %. So the two roads run at its foot, up to 75 m farther west.

**Fremont.** The siding on the lake side of the depot and the track to the mill are on the map of 1893. The main track was up to 4 m too near to the depot, and now runs where the map has it.

**Ballard.** The track of the Lake Shore road leaves the map beside that of the Great Northern. They are joined there.

## The turntables

| | Middle | Radius, m | On the map | From |
| --- | --- | --- | --- | --- |
| `TT-cps-1888` | -406.1, -1024.4 | 8.0 | 6.2 | 1887.6 to the fire |
| `TT-np-1888` | -544.0, -983.3 | 9.2 | 9.1 | 1884 to the fire |
| `TT-cps` | -438.1, -1026.9 | 8.0 | 7.4 | 1889.8 |
| `TT-np` | -548.0, -981.3 | 9.2 | 7.4 | 1889.8 |
| `TT-interbay` | -763.4, 5408.7 | 9.2 | none | 1889.2 |

Three are larger than on the map, so that an engine with her tender finds room. Two of these also lie a metre from their place there, so that the neighbouring tracks run clear.

## What is not here

- Three more tracks of the first locomotive house, one of which ran through the iron warehouse and out again.
- Two of the three tracks into the machine shop of 1893, and three of the six that fan out at Spring Street.
- The outer tracks of the Northern Pacific's yard at the south edge of the map of 1893.
- The second track in Western Avenue and the one on the wharf at Lane Street.

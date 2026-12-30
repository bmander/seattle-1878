# Drive the engines

Three steam engines stand on their tracks this evening, and each can be driven. The page itself does not say so. Walk up to one and press E, or open [the *Geo. C. Bode*](http://127.0.0.1:3000/?engine=bode), [the *A. A. Denny*](http://127.0.0.1:3000/?engine=denny) or [the *Seattle*](http://127.0.0.1:3000/?engine=seattle). A rule book lies on the table in each cab. Click it or press U.

In the cab, point at a lever and pull it, or use its key or the panel. WASD moves about the cab and leans out of the window. Shift with the arrow keys turns the head. E climbs down, but only at a stand. The fireman keeps the fire and the water until you touch either, or press Y. The brakes of the cars are wound by brakemen, who listen for the whistle: one short to put them on, two short to let them off (keys 1 and 2 do the same). The *Denny* finds the passenger train on the road ahead of her until someone has brought the *Seattle* into the siding.

## Coal from Lake Union to Elliott Bay

The *Bode* can work her whole line: load at Lake Union, haul the coal over the hill to Pike Street, send it down to the wharf on the bay, and take the empty cars back. A round takes about twenty minutes. There is a yard at each end, with a switch, a siding, a second switch and a turntable, so that she can turn and get round her cars. The panel has a slate that always says what comes next.

| Key | |
| --- | --- |
| T | throws the next switch, on the side that the Johnson bar points to. On foot, press E at a switch stand |
| R | turns the table when the whole engine stands on it without cars |
| Q | pulls the pin. All the cars stay where they are |
| Z | drops only the last car |

She couples at either end when she comes up to cars at a walk. At Lake Union every car that stands still under the bin is filled. On Pike Street loaded cars that are left at the head of the incline go down on a rope to the bunker on the wharf and come back empty. No switch moves under a train, and cars left too near a switch block the other track.

**The yards are a guess.** The line, the landing in Lake Union, the scows, the incline and the bunker at Pike have sources. We found none for a yard at either end, for how the engine was turned or the cars were filled, or for what let them down the incline. The switches, both turntables, the coal bin with its derrick and the hoist are ours. They stand in the scene only, not in the photo views. The siding on Pike keeps clear of the two wheels that a photograph shows lying in the street.

| | *Geo. C. Bode* | *A. A. Denny* | *Seattle* |
| --- | --- | --- | --- |
| Known | Baldwin 0-6-0T, works no. 3603 of May 1874, 8 × 12 in cylinders, 30 in drivers | Mason bogie built in 1875 as the *Stockton*, bought in October 1876, “top-heavy and troublesome”, S&WW no. 1, rebuilt during 1878 as a 0-6-4T. Her outline, windows, lettering and outside valve gear are visible in the broadside photograph | Baldwin 0-4-0T, works no. 4108 of May 1877 |
| Sources | [PacificNG roster](http://www.pacificng.com/template.php?page=roads%2Fwa%2Fsct%2Froster.htm), [photograph](https://atom.pnrarchive.org/index.php/seattle-and-walla-walla-railroad-steam-locomotive-number-3-geo-c-bode-at-seattle-washington-in-1874) | [PacificNG, Stockton & Ione](https://pacificng.com/print.php?page=roads%2Fca%2Fsi%2Findex.htm), [photograph](https://atom.pnrarchive.org/index.php/seattle-and-walla-walla-railroad-steam-locomotive-number-1-a-a-denny-at-seattle-washington-circa-1878), [broadside photograph, about 1880](https://commons.wikimedia.org/wiki/File:AA_Denny_locomotive,_belonging_to_the_Columbia_and_Puget_Sound_Railway,_probably_1880_%28SEATTLE_235%29.jpg), [with an excursion train, about 1880](https://commons.wikimedia.org/wiki/File:Locomotive_AA_Denny,_ca_1880_%28MOHAI_5917%29.jpg) | [PacificNG roster](http://www.pacificng.com/template.php?page=roads%2Fwa%2Fsct%2Froster.htm) |
| Our estimate | weight, steam pressure, saddle tank, wood fuel, crosshead pumps | that the rebuilding was done by May, cylinders, drivers, pressure, coal fuel, one injector and one pump, colors, and that she looked in 1878 as she did about 1880 | everything else, and that she had the passenger train |

The *Denny* is drawn after the broadside photograph: the wide diamond stack, plain domes, headlamp on scrolls, four arched openings with the door second from the back, the panels with her name and a 1, the main rod to the rear axle, the guards over the wheels, and the reversing shaft over the boiler. Lengths were scaled by eye from her wheels, taken as 36 inches, with an allowance for the angle of the camera, so they may be off by some tenths of a metre. Her front, back and the inside of her cab are not visible there. The other sources were read as search extracts and summaries. We have not seen the picture of the *Bode*, so she, the *Seattle*, the cars, all liveries and all cab layouts follow common practice of the 1870s and are not portraits. Where the trains stand comes from Glover's print (see [Ships and trains](#ships-and-trains)). The one short and two short whistles are in [the standard code of 1875](https://mysite.du.edu/~jcalvert/railway/us1875.htm). The order of starting an engine follows [Forney's *Catechism of the Locomotive*](https://www.gutenberg.org/ebooks/76379). The rule books are written for this site. We know of none from these railroads.

`src/engines/locomotive.js` reckons the machine 240 times a second: a fire that is drawn by the exhaust, heat into saturated steam, a chest between throttle and valves, two double-acting cylinders at right angles with cutoff and expansion, adhesion, slip and sand, water that gathers in cold cylinders, feed, safety valve, grade, curves, and the slack and hand brakes of the train. So the usual mistakes have their usual ends. A start with the cocks shut can break a cylinder head, low water melts the fusible plug, and a curve taken too fast puts her on the ties. **Begin again** puts the train back. Weights, friction and heat rates are estimates that give speeds of about 5 to 20 mph.

The sounds are not recordings. `src/engines/engineVoice.js` computes them in an audio worklet from the state of the machine: each exhaust beat from the crank angle and the pressure left in the cylinder, the rail joints from the speed and the place of every axle, the whistle from the boiler pressure. The pitches of whistles and bells are estimates. `src/engines/engineSound.js` places stack, cab, running gear and dome around the listener and adds them to the evening mix.

`railways.py` lays the three lines from the tracks of the town, including a crossover in the yard and the two yards of the lake railway, and `town.py` writes them into `public/coast/index.gz`. `src/engines/engineModel.js` puts the engines together from `src/engines/engineBody.js` (frame, boiler, tanks and cab), `src/engines/engineGear.js` (wheels, cylinders, rods and valve gear) and `src/engines/engineCab.js` (backhead and controls). `src/engines/carModel.js` builds the cars and `src/machinery/workshop.js` the shapes and paints. Fine parts are made and drawn only when someone is near. `src/engines/yard.js` works the switches, the tables, the cars that stand alone, the coal and the rope, and lays the line under the *Bode* anew whenever one of them changes. `src/engines/yardModel.js` draws what moves there. `src/engines/trains.js` keeps the trains from running into one another, `src/engines/driving.js` holds the controls and `src/engines/ruleBook.js` the rule books, on the pages of `src/machinery/manual.js`. `src/engines/cabControls.js` lists every control once, for the cab, the panel, the books and the tests. `node test/check-engines.mjs` drives each engine over its line without a screen. `node test/check-yards.mjs` works the yards, checks that nothing stands in the way of the trains, and makes two round trips by doing only what the slate says. Add a word from the name of a test to run just that one, or `-v` for the log of the trips.

## The yard at King Street

`network_1878()` in `railways.py` gives the tracks of the coal road in 1878 as one set, `place.tracks1878` in the index, with a turntable (`tables1878`) and loose cars (`cars1878`). `src/rails/` makes a network of them. A branch begins exactly on its main track, and the rails in the town are drawn from the same points.

| Track | From where to where | Why it is there |
| --- | --- | --- |
| `mines` | the high wharf, the yard, the trestle to Beacon Hill | W and AS. The way over the deck is a guess, for no photograph shows it |
| `pier` | second track at the outer end of the high wharf | drawn there before, and we know no source for it. W and AQ show a single high track |
| `siding`, `through`, `north` | the main deck | AS of October 1880 |
| `ladder` | from the siding back to the main line | guess |
| `link` | from the through track to the north one | guess |
| `low` | from the north track down the low deck | W and AQ show the low deck. Its joint with the north track is a guess |
| `low-north`, `low-south` | beside it | the number of tracks is from AQ of 1883. Their switches are a guess |
| `table` | from the through track to the turntable | guess |

The siding, the ladder and the main line make a run-round with room for five coal cars and more. The north track ends near the turntable. There it runs only two metres from the through track, as in AS, so a car on one shuts the other. The empties that stand there have to go before an engine can get to the table.

**The turntable is a guess.** No source shows how the engines were turned at Seattle in 1878. It is 12 m across, enough for the *Denny*, and lies on the lumber deck where the engine house stood by October 1880. The cars that stand about are a guess too, and so are the stop blocks. Everything that we added has the owner `rails:yard` and goes in 1880, when AS shows the yard without it.

**What is left out.** The raised coal track beside the pool is drawn but belongs to no track of the list. AS and AQ show it, and no source tells whether it stood in 1878 or how it met the others. The outer end of the southern low track begins in 1880 only. The other rails of AS which cross ours have the owner `rails:king-later` and begin in 1880 as well.

In two places the line of the *Denny* lies beside the drawn rails: 8 cm where the high track comes down into the yard, and up to some 20 cm in the last metres before the trestle.

`node test/check-king-yard.mjs` checks that the tracks are smooth and meet exactly, that every one lies on drawn rails and every drawn rail has its track, and that nothing of 1878 stands within 1.4 m of the middle of a track up to 4.3 m over it.

## Ships and trains

`bay.py` builds the ships of the scene and the cars that stand without an engine. Two of the ships are in W: a large ship at the end of the coal trestle and a bark near Seneca. Both show in W as well. All others come from the print: two ships at the Pike Street coal wharf, one off it and one at anchor, a schooner at the end of the southern wharf, three in a row along the wharf of Harrington and Smith, small steamers at Yesler’s wharf and south of the slip and another in the bay, two sternwheelers, two sloops under sail, and a side-wheeler lettered J. B. Libby. The print stretches the bay: the head of the coal trestle lies about 500 m beyond its place in W. Vessels in open water are placed by the shift of the wharf heads around them, which leaves 50 m or more of doubt. The hulls and rigging at the wharves are drawn for a walker beside them, and the schooners share the drawing of the one at Yesler’s mill. The print also draws a coal train on the high track, a passenger train on the first trestle, small coal cars with roofs on the wharf at Pike, and a train on the lake railway near Pike and Fifth. The cars with roofs stand at the very end of the wharf here, a little farther out than on the print, to leave the bunker free for the cars on the rope. Glover used such things as signs of trade. Their places are his, and their build is typical of the time. The three trains with engines are no longer baked. They stand where the print has them until someone [drives them away](#drive-the-engines). No photograph except W shows any of them, so the photo views hide them. Every vessel floats at the tide of the model. `npm test` checks that each lies clear of the wharves and of the others.

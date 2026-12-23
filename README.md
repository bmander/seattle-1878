# Seattle, circa 1878 • Denny Hill, the Territorial University and Yesler’s Mill

## Run the walk

Use Node.js 22.12+ or 24. The baked scene, streamed tiles and survey images are included. Python 3 provides a local static server.

```sh
npm ci
npm run build
npm test
python3 -m http.server 3000 --bind 127.0.0.1 --directory dist
```

Open [the walk](http://127.0.0.1:3000/) or [Main Street at South Second](http://127.0.0.1:3000/?place=stable). Serve the contents of `dist/` to deploy the viewer. The location and comparison links below use this local server. The external map layers need a network connection.

The Three.js viewer lives in `src/`. Edit the Python building generators and `register.json` to revise the city. See [Build and check](#build-and-check) for regeneration. The early Blender studies and working research archive are stored separately.


### The opening

The walk opens on [E. S. Glover's print of 1878](https://www.loc.gov/item/75696660/). When the town has loaded, the model takes the place of the print from the same point of view, first in ink on paper and then in its own colours. Choose a numbered landmark or any spot in the town to go down to the street. A click during the change skips to the end of it. Then the line with the date appears here too: drag it and the whole town grows, burns and is rebuilt as seen from Glover’s place, and you go down to the street in the year you left it at. A numbered landmark shows only while its building stands. The later streets are drawn when the date first moves, the nearest first. The correction described below was made for 1878 only, so later buildings far from its street corners may sit a little off. Links with a place, a photograph, an engine or a view go straight there, and `?intro=0` starts at the university as before.

`python3 overlook.py` finds the camera. It fits one to the street corners in `glover/ties*.json` and to the horizon that Glover drew. The nearest one stands about 260 m above the bay and 2 km offshore. Glover drew no true perspective, so his corners lie a median of 148 pixels from that camera on a scan 9536 pixels wide. The script stores a smooth correction, which leaves 91. `src/sheet.js` holds the camera, and the viewer bends the first picture of the model by that much and lets go of it on the way down. The script writes `public/overlook/camera.json`, and `print.webp` if the scan is in `build/glover/`.

## Publish the walk

Pushing to `main` runs [Publish Seattle 1878](https://github.com/bmander/seattle-1878/actions/workflows/pages.yml). The workflow installs the locked dependencies with Node.js 24, builds the viewer and runs the tests. Only a passing build can deploy `dist/` to [the live walk](https://bmander.github.io/seattle-1878/). Include the regenerated tiles and survey data in your commit when changing the Python models.

GitHub Pages serves the project directly from this repository with **Settings → Pages → Source → GitHub Actions**. The workflow uses GitHub’s built-in token. Leave the separate `bmander.github.io` repository alone when publishing the walk.

Use **Run workflow** on `main` to republish without a new commit. Check [revision.txt](https://bmander.github.io/seattle-1878/revision.txt) for the commit currently served.

## A still evening on May 1, 1878

The evening sounds are on by default. Browsers hold them back until your first click, tap or key press. Use stereo headphones and start with a low volume. Turn the view to locate sources, or stand still and listen in place. Open **Settings** to change the volume or turn the sounds off. The walk remembers both. **Field notes** give an estimate of the mill level at your current position. Muting or hiding the tab suspends audio. The scene has no continuous wind or water sound.

This is an imagined Wednesday just after sunset. We let Yesler’s crew work late. A [Seattle description of another mill in 1883](https://www.loc.gov/resource/sn83045611/1883-08-04/ed-1/?sp=2) suggests a distant hum. Two engines work at different speeds. The lower, louder exhaust slows slightly as the saw takes a log. Nearby construction uses six recorded sequences of hammering with their original timing.

[Bagley, vol. I, p. 230](https://archive.org/details/historyofseattle01bagl/page/230/mode/1up) describes two engines at the 1869 mill. One powered the upper and lower circular saws and the other the planer, edger and cutoff saws. The [June 17, 1875 *Puget Sound Dispatch*, p. 3](https://www.loc.gov/resource/sn84022793/1875-06-17/ed-1/?sp=3) reported that Colman's refit left only the building. We borrow the earlier division of work as a hypothesis. I found no speed or valve specifications for the 1878 installation.

[John Bourne, *A Catechism of the Steam Engine*, questions 95–97 and 699](https://www.gutenberg.org/ebooks/10998) describes double action and gives a timber sawing example at 35 rpm driving two vertical saws. The walk assumes a 55 rpm double-acting engine exhausting to air. Each half-turn releases steam, with slight differences between cylinder ends. A roughly 7.6 to 1 speed increase would turn the circular saw at about 420 rpm. The model slows the engine by about 5% under load, with a small overshoot as the governor recovers. The smaller engine turns independently at about 86 rpm and shares the belt drive position. Its lighter exhaust pulses 2.88 times a second against the main engine’s 1.83. Both speeds, gearing, exhaust paths and exact locations are estimates.

At 2 m we assume 90 dBA for a cut, 78 for the main engine and 74 for the finishing engine and drive together. Allow at least 5–10 dB uncertainty. Each doubling of range costs about 6 dB plus air absorption in eight octave bands at 12 °C and 80% relative humidity. For mills the mix also allows 1 dB per doubling beyond 32 m for ground effects, capped at 4 dB. The Field notes estimate sums received powers from the three mill sources including the rhythmic exhaust in the engine level. Playback adds short reflections, binaural filtering with Web Audio HRTF panners, travel time for discrete events and compression for loud nearby machinery. The estimates describe outdoor levels. Headphone output depends on your equipment and volume setting.

The town has 81 potential songbird territories assigned to modeled vegetation. Robins sing in bouts above the gardens. Song sparrows, white-crowned sparrows and towhees sing less frequently, with Pacific wrens near woodland edges and the occasional killdeer on the flats. These are habitat and spacing assumptions. The modern field recordings include a [white-crowned sparrow in Seattle on May 1 at 8:25 pm](https://www.inaturalist.org/observations/114540984). Individual household activities, distant dogs, hammering, the quieter mill near Seneca, sash works and rail movements are interpretive.

[Recording credits, licenses and assumptions](public/sound/credits.txt) accompany the bank. The regular build uses the checked-in audio files. To regenerate them separately, run `python3 soundscape.py ../sound-cache` with NumPy, SciPy, curl and FFmpeg. The script downloads the licensed samples on first use, synthesizes machinery and household sounds, and measures the encoded clips for the level model.

## Move through the years

The line along the bottom holds the date. Drag it and the town around you is built, burns and is cleared while you stand still. The walk begins on May 1, 1878, and the line runs from 1859 to 1893. Press `[` and `]` for a year back and on, with Shift for a month, or press the play button. The dots are dates to jump to: the maps, the fire and Koch’s view. The small ticks above the line are the photographs taken near where you stand. H hides the line with the other controls.

Click a building to read when it was built and when it went, with the reason and the sources. The two dates move the walk to its first and last year. Where we only have bounds, such as two maps with and without the house, the date is a guess between them and the panel says so. One of the two is such a guess for 991 of the 1,022 buildings with a footprint. Opening a photograph moves the date to the best date of that photograph. **Walk** goes back to the date you left. `?year=1885` opens the walk in a year.

* `chronology/*.json` holds the dates that somebody has looked into, by building, wharf or line. [ERAS.md](ERAS.md) gives the form.
* `chronology.py` adds the guesses and writes everything into `public/coast/index.gz`. It takes about 20 seconds and needs no bake. `python3 chronology.py check` lists buildings without a reasoned date and dates that contradict each other.
* `later_years.py` draws one year for each building of the later town that has only bounds, and lets a building of 1878 with a guessed end go when its successor comes. Run it after a change to `chronology/` or `later/records/`, and `chronology.py` after it. `python3 later_years.py check` lists buildings that still share their ground in the same years.
* `owners.py` gives each corner of the baked mesh the building or thing that it belongs to. This is part of `python3 town.py`. The graphics card then leaves out whatever does not stand at the date.
* `src/time.js` holds the date, `src/lives.js` the lives and `src/timeline.js` the line. `node check-time.mjs` tests them.

Streets, grades, wharves and tracks change with the date as well. When a house comes up where you stand, you are set down beside it, and on your old spot when it is free again. The light is that of the same evening at every date. The engines of 1878 and the sounds of that evening are there from the middle of 1877 to the middle of 1879.

## The town after 1878

[Koch's view of Seattle](https://www.loc.gov/resource/g4284s.pm009750/), drawn eighteen months after the great fire, sets how far the later town reaches: from Lake Washington to West Seattle, and from Ballard, Green Lake and Ravenna to the south end of the tide flats. What stood there comes from the Sanborn maps of 1884, 1888 and 1893 first, then photographs, and from Koch where nothing better covers the ground.

| | Buildings standing |
|---|---|
| May 1878 | 1,029 |
| August 1884 | 2,071 |
| May 1889, before the fire | 6,245 |
| July 1889, after it | 5,875 |
| December 1890, Koch's view | 9,333 |
| 1893 | 11,783 |

* `later/records/<district>.json` has one building to a line, with its place, size, storeys, roof, bounds and sources. [ERAS.md](ERAS.md) gives the form. `landmarks-*.json` holds the ones with a model of their own in `src/later/landmarks/`. A landmark takes the place of a record with `replaces`.
* `evidence` says how the place, the size and the shape are known. The outline mostly comes from a map. The look of an ordinary house, its colour and its windows are drawn by rule from its kind and size, and are not evidence.
* `src/later/build.js` makes a building from its record in the browser. Look at one alone at `later.html?id=LP0001&view=corner`, or at samples of every kind at `later.html`.
* `later/ground/` holds the streets, grades, wharves, railways, car lines and felled woods with their dates, and [its own notes](later/ground/README.md). `later/fleet.json` holds the ships, trains and cars.
* `koch/` ties the print to the ground. `koch.py` turns a pixel of the print into metres. `python3 koch.py ties` tells how well: to about 10 metres in the middle of town, 15 to 30 on the hills east of it, and 100 to 250 or worse around Fremont, Interbay, Latona and Madison Park. Kirkland and the university shore are hardly tied at all.
* `python3 later.py check` lists records with something missing or on the ground of another. `node check-later.mjs`, `node check-ground.mjs` and `node check-fleet.mjs` build all of it without a screen, and run with `npm test`.

**51 more photographs**, BC to DA, follow the first 54 in the filmstrip. They were taken between 1865 and the 1890s, and two are later still. Each opens the walk at its own date. Their cameras come from Viewfinder, and their marks fit to a few pixels. The buildings were not fitted to them as they were to the first 54, so a wall can be some metres off. Where the ground of the walk is higher than the camera was, the view is raised, and the caption says so. **Clear what stands at the camera** hides walls and roofs just before the lens. `later/captions.json` has the captions, and `python3 later/photographs.py WORLD.json FOLDER` makes `later/photographs.json` and the scans from an export of Viewfinder and its pictures.

These pictures also corrected some dates: the horse car stable, the Columbia Street commission house, the railroad storehouse, Ocean Dock and City Dock, the Methodist church, some houses on Beacon Hill, and the firs on First Hill and Denny Hill. The burnt bank of Dexter Horton is drawn from two of them.

After a change to the records run `python3 chronology.py`, `python3 later_years.py` and `python3 chronology.py` once more, and then `npm run build`.

Notes on the dates: [the photographs](chronology/cameras.md) and [the named buildings of 1878](chronology/named.md).

## Drive the engines

Three steam engines stand on their tracks this evening, and each can be driven. The page itself does not say so. Walk up to one and press E, or open [the *Geo. C. Bode*](http://127.0.0.1:3000/?engine=bode), [the *A. A. Denny*](http://127.0.0.1:3000/?engine=denny) or [the *Seattle*](http://127.0.0.1:3000/?engine=seattle). A rule book lies on the table in each cab. Click it or press U.

In the cab, point at a lever and pull it, or use its key or the panel. WASD moves about the cab and leans out of the window. Shift with the arrow keys turns the head. The fireman keeps the fire and the water until you touch either, or press Y. The brakes of the cars are wound by brakemen, who listen for the whistle: one short to put them on, two short to let them off (keys 1 and 2 do the same). The *Denny* finds the passenger train on the road ahead of her until someone has brought the *Seattle* into the siding.

### Coal from Lake Union to Elliott Bay

The *Bode* can work her whole line: load at Lake Union, haul the coal over the hill to Pike Street, send it down to the wharf on the bay, and take the empty cars back. A round takes about twenty minutes. There is a yard at each end, with a switch, a siding, a second switch and a turntable, so that she can turn and get round her cars. The panel has a slate that always says what comes next.

| Key | |
| --- | --- |
| T | throws the next switch, on the side that the Johnson bar points to. On foot, press E at a switch stand |
| R | turns the table when the whole engine stands on it without cars |
| Q | pulls the pin. All the cars stay where they are |
| Z | drops only the last car |

She couples at either end when she comes up to cars at a walk. At Lake Union every car that stands still under the bin is filled. On Pike Street loaded cars that are left at the head of the incline go down on a rope to the bunker on the wharf and come back empty. No switch moves under a train, and cars left too near a switch block the other track.

**The yards are a guess.** The line, the landing in Lake Union, the scows, the incline and the bunker at Pike have sources. We found none for a yard at either end, for how the engine was turned or the cars were filled, or for what let them down the incline. The switches, both turntables, the coal bin with its derrick and the hoist are ours. They stand in the walk only, not in the photo views. The siding on Pike keeps clear of the two wheels that a photograph shows lying in the street.

| | *Geo. C. Bode* | *A. A. Denny* | *Seattle* |
| --- | --- | --- | --- |
| Known | Baldwin 0-6-0T, works no. 3603 of May 1874, 8 × 12 in cylinders, 30 in drivers | Mason bogie built in 1875 as the *Stockton*, bought in October 1876, “top-heavy and troublesome”, S&WW no. 1, rebuilt during 1878 as a 0-6-4T. Her outline, windows, lettering and outside valve gear are visible in the broadside photograph | Baldwin 0-4-0T, works no. 4108 of May 1877 |
| Sources | [PacificNG roster](http://www.pacificng.com/template.php?page=roads%2Fwa%2Fsct%2Froster.htm), [photograph](https://atom.pnrarchive.org/index.php/seattle-and-walla-walla-railroad-steam-locomotive-number-3-geo-c-bode-at-seattle-washington-in-1874) | [PacificNG, Stockton & Ione](https://pacificng.com/print.php?page=roads%2Fca%2Fsi%2Findex.htm), [photograph](https://atom.pnrarchive.org/index.php/seattle-and-walla-walla-railroad-steam-locomotive-number-1-a-a-denny-at-seattle-washington-circa-1878), [broadside photograph, about 1880](https://commons.wikimedia.org/wiki/File:AA_Denny_locomotive,_belonging_to_the_Columbia_and_Puget_Sound_Railway,_probably_1880_%28SEATTLE_235%29.jpg), [with an excursion train, about 1880](https://commons.wikimedia.org/wiki/File:Locomotive_AA_Denny,_ca_1880_%28MOHAI_5917%29.jpg) | [PacificNG roster](http://www.pacificng.com/template.php?page=roads%2Fwa%2Fsct%2Froster.htm) |
| Our estimate | weight, steam pressure, saddle tank, wood fuel, crosshead pumps | that the rebuilding was done by May, cylinders, drivers, pressure, coal fuel, one injector and one pump, colors, and that she looked in 1878 as she did about 1880 | everything else, and that she had the passenger train |

The *Denny* is drawn after the broadside photograph: the wide diamond stack, plain domes, headlamp on scrolls, four arched openings with the door second from the back, the panels with her name and a 1, the main rod to the rear axle, the guards over the wheels, and the reversing shaft over the boiler. Lengths were scaled by eye from her wheels, taken as 36 inches, with an allowance for the angle of the camera, so they may be off by some tenths of a metre. Her front, back and the inside of her cab are not visible there. The other sources were read as search extracts and summaries. We have not seen the picture of the *Bode*, so she, the *Seattle*, the cars, all liveries and all cab layouts follow common practice of the 1870s and are not portraits. Where the trains stand comes from Glover's print (see [Ships and trains](#ships-and-trains)). The one short and two short whistles are in [the standard code of 1875](https://mysite.du.edu/~jcalvert/railway/us1875.htm). The order of starting an engine follows [Forney's *Catechism of the Locomotive*](https://www.gutenberg.org/ebooks/76379). The rule books are written for this walk. We know of none from these railroads.

`src/locomotive.js` reckons the machine 240 times a second: a fire that is drawn by the exhaust, heat into saturated steam, a chest between throttle and valves, two double-acting cylinders at right angles with cutoff and expansion, adhesion, slip and sand, water that gathers in cold cylinders, feed, safety valve, grade, curves, and the slack and hand brakes of the train. So the usual mistakes have their usual ends. A start with the cocks shut can break a cylinder head, low water melts the fusible plug, and a curve taken too fast puts her on the ties. **Begin again** puts the train back. Weights, friction and heat rates are estimates that give speeds of about 5 to 20 mph.

The sounds are not recordings. `src/engineVoice.js` computes them in an audio worklet from the state of the machine: each exhaust beat from the crank angle and the pressure left in the cylinder, the rail joints from the speed and the place of every axle, the whistle from the boiler pressure. The pitches of whistles and bells are estimates. `src/engineSound.js` places stack, cab, running gear and dome around the listener and adds them to the evening mix.

`railways.py` lays the three lines from the tracks of the town, including a crossover in the yard and the two yards of the lake railway, and `town.py` writes them into `public/coast/index.gz`. `src/engineModel.js` puts the engines together from `src/engineBody.js` (frame, boiler, tanks and cab), `src/engineGear.js` (wheels, cylinders, rods and valve gear) and `src/engineCab.js` (backhead and controls). `src/carModel.js` builds the cars and `src/workshop.js` the shapes and paints. Fine parts are made and drawn only when someone is near. `src/yard.js` works the switches, the tables, the cars that stand alone, the coal and the rope, and lays the line under the *Bode* anew whenever one of them changes. `src/yardModel.js` draws what moves there. `src/trains.js` keeps the trains from running into one another, `src/driving.js` holds the controls and `src/manual.js` the rule books. `src/cabControls.js` lists every control once, for the cab, the panel, the books and the tests. `node check-engines.mjs` drives each engine over its line without a screen. `node check-yards.mjs` works the yards, checks that nothing stands in the way of the trains, and makes two round trips by doing only what the slate says. Add a word from the name of a test to run just that one, or `-v` for the log of the trips.

## Work in Yesler’s mill

The mill is at work this evening, and one can walk in from the wharf, up the stairs of the south gallery and through the open bays, or start [on the mill floor](http://127.0.0.1:3000/?place=mill). The crew looks after everything. Stop at one of seven places and press E to take it, or open [the main engine](http://127.0.0.1:3000/?station=engine), [the boiler](http://127.0.0.1:3000/?station=fire), [the log slip](http://127.0.0.1:3000/?station=logs), [the head saw](http://127.0.0.1:3000/?station=saw), [the finishing engine](http://127.0.0.1:3000/?station=finish), [the edger](http://127.0.0.1:3000/?station=edger) or [the swing saw](http://127.0.0.1:3000/?station=trim). Keys 1 to 7 go from one to the next. The machines and the crew are there from mid-1877 to the middle of 1879 on the slider. The empty hall stands from about 1869 until it burned in July 1879.

Point at a lever and pull it, or use its key or the panel. Whatever you touch is yours until you press Y or step away with E, and the crew keeps the rest going. X sends the whole crew to sit down. Then one person can fire the boiler, bar the big engine off its dead centre and warm it, throw the belt over, draw a log up from the bay, slab it, turn it, saw it into boards, edge them, cut them to length, plane them and see them on the pile. A board on the wall keeps the order and the count. The mill hand’s book explains all of it (U).

| | |
| --- | --- |
| Known | Two engines in the mill of 1869, one for the upper and lower circular saws, the other for planer, edger and cutoff saws ([Bagley, vol. I, p. 230](https://archive.org/details/historyofseattle01bagl/page/230/mode/1up)). Length, roof and chimney from photographs. Saw logs in the cove beside the mill in pictures of 1878 |
| Our estimate | That the division of work of 1869 still held in 1878, after a [refit of 1875 that left only the building](https://www.loc.gov/resource/sn84022793/1875-06-17/ed-1/?sp=3). Everything on the floor: which bays were open, where each machine stood, the slip on the north side, one boiler at 80 lb, cylinders of 16 × 30 and 9 × 14 in, 55 and 86 rpm, about 420 rpm at the saw, the carriage, all levers, the form of every casting, the tools and what hangs on the walls. They follow common practice of the 1870s and are not a portrait. The orders are invented |

`mill_plan.json` holds the plan of the floor: open bays, holes, solids and heights. `mill.py` bakes the house from it, `src/city.js` the walk, and `src/millPlan.js` adds the place of every machine. `src/millWorks.js` reckons the mill 240 times a second without a screen. `src/millEngine.js` has the boiler and the engines with their valves, governors, fly wheels and condensate. `src/sawing.js` has the logs. The section of a log is a polygon, each cut takes off exactly what lies beyond the saw, and wane, kerf, slabs and board feet follow from that. A cut takes power by its depth and feed, so a hard push slows the big engine and at last stalls the saw. Slabs go back under the boiler. The usual mistakes have their usual ends: a cylinder head, a burst fly wheel, a melted plug, or a saw without teeth. **Mend it and go on** puts it right.

`src/millHouse.js`, `src/millPower.js` (with `src/millBoiler.js`, `src/millIron.js`, `src/millFeed.js` and `src/millParts.js`), `src/millSaws.js` and `src/timber.js` draw what the simulation says, in the light of ten oil lamps from `src/millPaint.js`. `src/millHead.js` and `src/millSlip.js` hold the head saw's stands and the log slip, `src/millFinish.js` the edger, the rolls, the swing saw and the planer, `src/millTools.js` the shapes these share, `src/millProps.js` what lies about in the hall, `src/chips.js` the sawdust and `src/millYard.js` the wall boards, gallery, lean-to, stairs, posts and lumber outside. All of it is built when somebody first comes near.

The lamps throw shadows. `src/millShade.js` fills a grid of cells, some 15 cm wide, with whatever stands still in the mill, follows the light of each lamp through it and blurs the result. It takes small steps between the pictures, and the shadows fade in when they are ready. Only the carriage carries its own shadow about, moving parts otherwise throw none. The wear is painted by the graphics card too: sawdust near the saws, oil around the engines, rust on castings, knots and end grain in the wood. `src/working.js` holds the places, the panel and the hands, `src/millControls.js` the list of controls, `src/millWords.js` the advice, and `src/millBook.js` the book. `src/hands.js` is shared with the cabs of the engines.

The sounds near the mill are not recordings. `src/millVoice.js` computes them from the state of the machines, and `src/millSound.js` puts each at its place. Between 85 and 55 m from the walls they take over from the evening’s own mill, which sounds as before from everywhere else in the town. Stop the engine, and the town hears it stop. Levels and pitches are estimates.

`node check-mill.mjs` works the mill without a screen, and `node check-mill-voice.mjs` listens to it.

## Share a walking view

Copy the address bar after walking, turning or zooming. For example, [look toward Baxter’s gallery](http://127.0.0.1:3000/#lat=47.604537523&lng=-122.335986489&az=274.834&alt=9.74&fov=78.3211).

The fragment uses map latitude and longitude in degrees. `az` is clockwise from geographic north, `alt` is the angle above the horizon and `fov` is the horizontal field of view, all in degrees. The camera stands 1.67 m above the local walking surface. The lens stays within the viewer’s 0.65–5× zoom range, so very different screen shapes can limit how closely the framing matches.

Older links end in a `walk` value, which is ignored. While comparing a photograph, `?photo=` and `?mark=` still select the photograph and detail. The fragment keeps the walking view to return to.

## Photos of this spot

The pin button at the top of the walk checks all 105 calibrated frames, including cameras outside the viewer’s current field of view. The dot on each thumbnail projects the ground under your feet. Select a row to fly to the camera. The pin stays aligned as you pan, zoom or fade the photograph. **Photos** brings back the list for the same position. **Walk** returns to your saved view. A link with `?photo=B&spot=1` uses the walk fragment to restore the marker.

Results are grouped by estimated sightline, then sorted by image pixels per metre at your depth. The test uses the current town and campus geometry up to eye level. It omits streamed details and foliage cards. A building in the reconstruction may have been absent at the time of the exposure, so possible obstructions remain selectable. No full scan loads until you select a photograph.

## Inspect a building on the walk

[University](http://127.0.0.1:3000/?stop=1&site=S370) · [Schoolhouse](http://127.0.0.1:3000/?stop=3&site=S000) · [Brown Church](http://127.0.0.1:3000/?stop=4&site=S001) · [Plymouth Church](http://127.0.0.1:3000/?place=plymouth&site=S002)

Click or tap a building to open **Research**. Try the [Second and Stewart gallery house](http://127.0.0.1:3000/?place=stewart&site=S274). Its record links the directory and map study to the later photographs. A gold link opens a source or illustrated study in a separate tab. Expand **Field notes** to read the relevant sections of this document without leaving the walk.

Choose **Points & photos**, a ring in the scene or a named point in the panel to see its surveyed positions. The gold marker follows that point as you pan and zoom. Choose a camera to open the aligned photograph centered on the feature, then use **Walk** or Escape to return to the same selection. Press Escape again or click elsewhere to close it. The map register also groups photographs by point.

Opening a photograph from a building draws its outline on the scan with its name, and zooms in on it unless the feature has its own crop. `src/silhouette.js` projects the modelled roof, walls and porches through the solved camera and traces their outer edge, so the line shows where the model puts the building, not what was read off the print. It passes behind trees and houses in front. A few listed photographs miss the building, and the label says so. **Details** has a switch for the outline. The outline follows the building to its other listed photographs, and a link keeps it as `?photo=AY&outline=S831`.

**Observed in** lists actual measurements in the 54 photographs shipped with the walk. A camera may have several marks on one building. The list uses the persistent point ID on each mark in `controls.json`. Visibility is not inferred from a camera's field of view. A building can have other reference photos without any linked point in those views. AW and AX have separate local Plummer picks. The architecture editor retains its additional hand measurements.

The rings indicate the point coordinates even if the model covers them or the local fit has shifted. Building selection uses the first surface hit, exact mesh ranges where available, then the rotated footprints in the active Mill phase. The footprint fallback allows for overhanging roofs, so clicks on shared edges can be ambiguous. The panel uses small precomputed details of observed features. Full-resolution photographs load on selection. Sites with only reference views have no measured crop.

### Adding building research

Use the register site ID as the key in `src/research.js`. For example, Viewfinder point 324 belongs to S274. S324 is a different site. Add a short history, named studies and relevant section titles from this document. The build compiles linked sections to `research.json` and copies the standalone studies in `public/research/` to the site root. Update the register for survey notes, measurements and site-specific evidence. The map register and walk share the research index.

After changing the survey photos, observed points or register, run `python3 research_previews.py` with Pillow installed to regenerate the small images and index in `public/survey/details/`. Review automatic crops before committing, especially where a nearby roof blocks the view. Rebuild and run the tests.

## Fit a building to photographs

[Plummer residence](http://127.0.0.1:3000/fit.html?site=S432) · [Probable Plummer stable](http://127.0.0.1:3000/fit.html?site=S438) · [Probable soap factory](http://127.0.0.1:3000/fit.html?site=S437)

Open a fit from the building register, from a photograph with **Fit building**, or by clicking the building itself while walking near it. The filmstrip shows photographs whose image bounds overlap the projected building. This test includes partial views and makes no judgment about intervening objects or dates. Curated views appear first. All 54 camera poses and lenses stay fixed.

1. Compare two angles. Press **Frame** to enlarge a distant building or the zoom readout to see the whole plate. Drag empty space to pan. Press **G** to hide guides and **B** for a dashed outline of the original.
2. Drag a mint point onto a feature you recognize. For crowded corners, select its name and use **Place pick**. Gold rings show measured locations. The other view updates as the building moves.
3. Use the lock boxes beside dimensions you trust. **Auto-fit** runs on pick changes. With it off, collect several measurements, then choose **Fit views**. The Measurements tab lists residuals in native scan pixels and lets you exclude uncertain picks without deleting them.
4. Use **Review fit** to compare the current walk with the draft on the same measurements, then preview a temporary shape or apply it to your local walk. Reload an already open walk to see new changes. **Remove local fit** restores the original building. **File → Reset draft** resets the editor independently. Export JSON before changing browsers or preview addresses. Importing replaces the corresponding draft and can be undone.

The residence starts with 34 local building picks from AW and AX. The two fence markers per photograph stay fixed outside the fit. These same scans informed the original camera estimates, so their residuals are not independent validation. The stable and factory start without observations. The map drawing supplies their initial shapes. Adding new observations never updates the shared Viewfinder solve.

The standard building model has eight bounded parameters. The bank on Commercial Street has separate façade controls described below. S437 has an additional stack shift in metres, locked at zero by default. It extends the tapered shaft and moves the neck and lip together. Older drafts and preview links get a zero shift. East and north shifts follow the local Mill Street and South Second axes. Rotation is in degrees about the footprint center. The two spans scale the connected wings together. Floor shift moves the building vertically. Eave height and roof rise scale the walls and roof separately. Openings move with their walls. The solver minimizes a soft-L1 loss on pixel differences with a 4 px transition and weak quadratic penalties toward the original dimensions. These penalties stabilize sparse fits. With only one view, lock depth or position and look for a second bearing. Reported RMS excludes penalties and disabled measurements.

The applied fit changes the resident and streamed vertices, footprint polygons and collision boxes in this browser. Surrounding trees, service buildings, boardwalks and ground stay fixed. Large changes can create overlaps or expose foundations. Exported JSON contains site ID, baseline sizes, parameters, locks and native-pixel observations indexed by camera letter and feature name. Keep the matching camera snapshot with the file. No local adjustments overwrite the published geometry or GeoJSON.

### Buildings described by files

A building measured from photographs has one file in `buildings/`, named by its site ID. It holds:

- `sizes`, in metres, and `priors`, the expected value and spread of every size the fit may change
- `pieces`, the walls, roofs, cornices, windows and shop fronts made from those sizes. `kit.py` draws each piece and names the points a photograph can show, from the same numbers
- `picks`, the native scan pixels where those points appear. Name an edge by the two points it joins, `"cornice left outer to cornice right outer": [[445, 21], [585, 199]]`, to say only that the edge runs through two places. Their position along it does not count. Use `null` for a coordinate of a single point that the photograph does not give
- `plan`, sizes read off the 1884 Sanborn map with their tolerance. They work like priors
- `points`, the surveyed points that are part of the building. They follow it instead of holding a camera in place
- `touches`, a size that must meet a neighbour, written as the neighbour and an expression of its sizes: `"south": ["S398", "south+wide"]`
- `limits`, picks with `{"min": 564}` or `{"max": …}` in place of a coordinate. They count only when the model passes them
- `"walk": false` on a piece, usually a board of another year. It takes picks and helps the fit but is not built
- `guessed`, what no photograph settles, and `fit`, the photographs that take part. Picks in any other photograph only test the result

One solver fits all these buildings together with the cameras that saw them. The commands need NumPy, SciPy, embreex and opencv-python-headless:

- `python3 building.py draft S399` starts a file from the building's row in `commercial.py`, a plain box with a shop front. If one lot of the 1884 map lies under more than half of it, that lot gives its width, depth and storeys. `compare` draws it over any photograph. The file replaces the row, which can then go.
- `python3 building.py elevation S398 N` straightens a scan onto the front wall with a grid of metres. Read first sizes here.
- `python3 picking.py N 225 20 620 330` enlarges part of a scan. Every grid line is labelled with its native pixel. Read picks here.
- `python3 building.py snap S398` looks for the steepest change of tone beside each picked line and lists how far the line would move. Add `--write` to move the lines where at least nine tenths of the edge agrees. It can choose the wrong one of two parallel edges, so look at `compare` afterwards.
- `python3 building.py fit` solves the sizes and lists their uncertainty, the error in each photograph and the worst picks. It marks a size that rests mostly on its prior. It ends with every photograph that shows these buildings, used or not. Add `--write` to store the sizes and cameras and update the register.
- `python3 building.py check S398` predicts each group of picks from a fit that never saw it. The first line for each photograph takes the cameras from the neighbours alone. A large error means that only one photograph shows that part.
- `python3 building.py compare S398` puts the scan, the model outline with the picks, and the model side by side in `build/compare/`. Add `--baked` for the town as last generated.
- `python3 witness.py S398` prints that last list on its own: the years of each photograph, how much of the building it shows and whether the edges of the model lie on edges of the scan. It also gives the error of every surveyed point on the building and names the part of the building that would fit it better.
- `python3 sanborn.py S398` lists the lots of the 1884 map under a building and how far the map puts each wall from ours. `sheet S398` draws the map with its lots and our footprints.
- `python3 sightlines.py S398` lists the photographs that see a building, when they may have been taken and how large it appears in each. A photograph taken before the building went up is listed too, so read the dates.

Then run `python3 town.py`, `npm run build` and `npm test`.

**Which photographs agree.** `witness.py` slides the model over the scan by up to 20 px at 900 wide. A photograph agrees when fewer than 1% of the other places match as well as the model's own. This is a hint and no more. In `python3 witness.py chance` the 27 views used in the fits pass in 67% of cases, and places known to be wrong pass in 8%. Look at `compare` before using a starred photograph. The list of surveyed points is firmer, because it rests on marks made by hand.

**The 1884 map as data.** `sanborn.json` holds 1,873 outlines traced from the colours of the map: 1,748 wooden, 49 brick, 34 stone and 42 iron. For both sides of Commercial between Mill and Main it also holds the storeys and lettering, read by eye. `python3 sanborn.py trace` downloads the map to `build/sanborn/` and traces it again, and keeps those notes. Lettering that crosses a wall can split a lot or join two, so check the sheet before relying on one.

**Cameras.** The Viewfinder poses in `controls.json` stay as they are. `cameras.json` holds a move, a turn and a change of lens for each photograph that took part in a fit, with its uncertainty, and the new places of the surveyed points that belong to a building. `src/controls.js` applies both for the viewer. The older drafts in the editor keep the original poses.

**Surveyed points.** They stay fixed and pull on the cameras, with one exception. The survey measured this block from N and O, which both look along the street, so distances along it were weak. It gave the Brunswick 31.5 m where the 1884 map shows 28.2 m, and it put Jennings where the map has the furniture shop. Seven points on five buildings (91, 92, 93, 94, 109, 156 and 252) now follow the fitted buildings. They moved between 1.5 m, at the north end of the Brunswick, and 13 m, at the south corner of Jennings. The corner of the livery, 210, keeps its place. Eight photographs agree on it and so does the map.

N and O moved 6 and 8 m with their lenses 3 to 5% wider. They now fit distant buildings a little worse: the schoolhouse windows in N went from under 2.1 to 2.8 px. AN had no other surveyed point to hold it and moved 25 m, to the east boardwalk near Main. T moved 5 m, mostly along its line of sight.

**Commercial Street between Washington and Main.** Errors are RMS at 900 px. The last column uses cameras fitted without the building.

| Site | Along the street, m | Photographs | Error, px | Cameras from neighbours, px |
| --- | --- | --- | --- | --- |
| S132 Gabled house | 103.9–112.9 ± 0.9 | T, AN, N, O | 1.7–2.3 | 2.0–2.7 |
| S394 Furniture shop and beer hall | 116.4–130.7 ± 0.4 | AN, N, O | 2.7–4.3 | 2.8–4.6 |
| S139 San Francisco Store | 130.7–139.4 ± 0.3 | AN, AJ, N, O | 1.5–2.3 | 1.8–2.8 |
| S140 W. A. Jennings | 139.3–148.7 ± 0.3 | AN, N, O | 1.6–2.6 | 1.9–2.7 |
| S397 Furniture shop | 148.7–157.2 ± 0.3 | N, O | 1.1–1.3 | 1.2–1.4 |
| S398 New England House | 157.2–176.5 ± 0.3 | N, O | 1.3–1.6 | 1.4–1.7 |
| S123 Livery stable | 110.9–120.5 ± 0.3 | N, O | 1.3–1.4 | 1.5–1.8 |
| S404 Shop beside the livery | 120.5–129.0 ± 0.3 | N, O | 1.9–2.3 | 2.0–2.4 |
| S127 Brunswick Hotel | 130.4–158.9 ± 0.4 | N, O, AL | 1.1–2.0 | 1.3–2.0 |
| S405 East corner shops | 158.9–169.3 ± 0.3 | N, O | 0.9–1.3 | 1.4–1.5 |

- **The 1884 map.** The fitted walls lie between 0.4 m north and 1.9 m south of its lines. The gap grows toward Main. The hotels are 0.4 and 1.0 m wider than on the map. AL is a separate test. It sees the whole front of the Brunswick from King Street with 28 other surveyed points around it. With AL in the fit the hotel comes out at 28.5 ± 0.3 m, and the camera of AL moves only 0.3 m.
- **Taken out.** S395 stood on ground that the map and photographs give to other buildings. S396 rested on point 221, a parapet of the 1860s that is gone in AN, N and O, and is now a question for review. S403 was a low shop north of the livery. AJ, N and O all show the wall of the clothing shop through that lot, so it is open ground.
- **Raised buildings.** Some of these houses were jacked up in these years. Heights therefore rest on N and O where they show them, and the earlier photographs mostly settle shapes and widths. The San Francisco Store reads the same height within a few centimetres in AN, AJ, N and O. That suggests it was not raised between them.
- **Weakest.** S394 combines three small structures, seen well only in AN. AL still puts the cornice of New England House about 5 px too high. The covered walk at the east corner in O is not modeled.
- **Changing boards.** Boards and awnings are measured like walls, and each lists the photographs that show it. SAN FRANCISCO STORE hangs over the same shop on the west side in AN and O (1880). In N (1877–81) that shop reads MINER'S SUPPLIES, and the San Francisco Store board is across the street beside the Brunswick. In the same way FURNITURE in AN becomes BEER HALL in N. The walk follows N. L. A. Treen's board hangs in front of S394, not the gabled house. The outer edge of the awning on S132 is not measured in O, where deep snow covers it.
- **North of Washington.** The buildings between Mill and Washington are not fitted yet and stand too far south. The bank, S138, is as wide as on the 1884 map, 9.6 m, but the map puts it 4.3 m further north.

### The rest of the town · Glover’s print of 1878

E. S. Glover drew the whole town from above the bay in 1878. [His print](https://www.loc.gov/item/75696660/) sets the scope: each building he drew is to stand in the model. It does not settle what stood there. Sources that disagree are taken in this order: photographs, documents of the time, the 1884 map, the print.

`glover.py` ties the print to the map through street corners marked by hand. `python3 glover.py crop 4600 3000 5400 3500` enlarges a part of it with the streets and our buildings drawn in. `python3 glover.py sheet -330 -510 -110 -310` maps the same buildings over the 1884 lots. The census in `glover/<area>.json` lists each building drawn and the site that answers for it, or the better source that shows it was not there. `python3 glover.py status` lists what is missing.

`python3 houses.py views -150 -200` shows a place in every photograph that covers it, with the date of each.

`houses.py` turns short records in `houses/<area>.json` into buildings. Each record states which source decided its place, its size and its shape, and what is guessed. `python3 houses.py check` finds overlaps, houses in streets and claims without a source. `python3 houses.py compare S600 N` draws a house over a photograph. The register takes these sites from the records, so they are not in `register.json`. Run `python3 glover.py pictures` before the bake.

`underpinning.py` fits each of these houses to the slope that it stands on: boards or posts under a floor that the ground leaves, steps or a ramp to a high door, a rail round a high porch, windows raised out of the bank, a back door and stairs to the beach for a house on high piles. Where the height of the floor is a guess, the house rises out of the bank, and a shop keeps its floor by the street. No photograph shows most of these parts. Their form follows the houses on slopes in S, E, V and Z.

`node standing.mjs` measures from the baked meshes how every building stands: walls that end in the air, doors without a way down or buried, windows cut by the ground, buildings that overlap or stand in a street, fences and plank walks that float or run through a house, trees in streets. It takes four things as right: a floor on posts, an open bay under its lintel, a door beneath a stair, and an upper gallery in a house that has a way out below. `node standing.mjs doors` lists every finding of one kind. `npm test` holds the counts down. What is left are mostly sites fitted to photographs, whose floors were measured before the ground around them. S450, S814, S1297, S2171 and S2172 stand deepest in the bank. No wall ends in the air and no window is cut by the ground. Where a street climbs along a row of shop windows, `lows` in `kit.py` raises the sill of each one.

### Comparing fits across the city

The following drafts open with measured picks, fixed floor elevations and fixed horizontal centers. **Views** compares the original building with the draft in each photograph. Select a photograph letter to inspect it. **Fit** includes its enabled points in the solver. **Check** sets the entire photo aside, marks its observations blue and reports their errors separately. Switching roles starts the unlocked parameters from the original model and refits. **Measurements** retains individual exclusions when switching a photo back. **Preview walk** opens a temporary local view. The published geometry stays unchanged.

| Draft | Fitting photos | Check photos | Fit RMS, px | Check RMS, px |
| --- | --- | --- | --- | --- |
| [Occidental Hotel](http://127.0.0.1:3000/fit.html?site=S141&photo=P) | J, P, L · 50 picks | AV, K, AG · 33 picks | 20.50 → 17.21 | 4.71 → 4.78 |
| [Third Avenue schoolhouse](http://127.0.0.1:3000/fit.html?site=S000&photo=AB) | AB, AD, F, N, V · 67 picks | O, Y, X, M, AI, AJ, AL · 21 picks | 5.41 → 4.87 | 2.25 → 2.13 |
| [House 5](http://127.0.0.1:3000/fit.html?site=S005&photo=AB) | AB · 9 picks | F · 16 picks | 1.62 → 1.44 | 1.71 → 1.79 |
| [Madison above Second](http://127.0.0.1:3000/fit.html?site=S441&photo=F) | F · 16 picks | AL · 8 picks | 1.31 → 1.26 | 2.84 → 2.86 |
| [Denny residence near Union](http://127.0.0.1:3000/fit.html?site=S260&photo=AR) | AR, W · 21 picks | Z, G, AY · 4 picks | 5.20 → 5.16 | 3.58 → 3.60 |
| [Denny site on Front Street](http://127.0.0.1:3000/fit.html?site=S072&photo=AZ) | F, AZ · 13 picks | BA, AV · 9 picks | 1.26 → 1.17 | 1.64 → 1.86 |
| [Occidental Brotherhood Building](http://127.0.0.1:3000/fit.html?site=S063&photo=A) | A, F · 34 picks | AC, C, G, H · 13 picks | 3.95 → 3.75 | 4.39 → 4.29 |
| [S. Baxter & Co.](http://127.0.0.1:3000/fit.html?site=S064&photo=F) | F, A, G · 37 picks | AC, H, C · 15 picks | 3.00 → 2.97 | 3.90 → 3.91 |
| [Brown Church](http://127.0.0.1:3000/fit.html?site=S001&photo=F) | F, AR · 20 picks | AC, AB, W, G, Z · 10 picks | 1.23 → 1.11 | 9.35 → 9.76 |
| [Plymouth Church](http://127.0.0.1:3000/fit.html?site=S002&photo=V) | V, F · 13 picks | AC, G, Z · 7 picks | 5.63 → 5.07 | 4.02 → 4.12 |
| [Front Street double house](http://127.0.0.1:3000/fit.html?site=S273&photo=G) | G, AC · 8 picks | AY, H · 5 picks | 1.46 → 1.24 | 1.59 → 1.93 |
| [Second and Stewart](http://127.0.0.1:3000/fit.html?site=S274&photo=G) | G, AC · 9 picks | AY, H · 5 picks | 2.55 → 2.14 | 3.12 → 3.67 |
| [Felker House](http://127.0.0.1:3000/fit.html?site=S406&photo=AP) | AP · 21 picks | AQ · 8 picks | 22.86 → 18.68 | 5.53 → 5.78 |

The 423 observations include prior hand measurements, Viewfinder marks and new picks. Each check photo is excluded from this adjustment. Some contributed to the original geometry or camera solution, and the exposures span different years. Treat these as comparisons of two models on the same evidence. RMS pools all enabled two-dimensional errors in the specified group in native scan pixels. Compare each row against itself. These eleven drafts use **Fit at a common 900 px width** to multiply each coordinate residual by 900 divided by the scan width before the robust loss. Displayed errors always use original pixels.

- **Occidental Hotel.** The walk uses the joint roof and gallery fit described below. The editor can make a further adjustment. It slightly reduces training error but increases the pooled error on [AV](http://127.0.0.1:3000/fit.html?site=S141&photo=AV), K and AG, so the additional adjustment stays in the draft.
- **Third Avenue schoolhouse.** The roof anchors come from Viewfinder. The sash positions, eaves and sills use the original crop measurements in `fit_school.py` converted to the current scans without image shifts. Four upper windows in [the 1880 snow view](http://127.0.0.1:3000/fit.html?site=S000&photo=O) supplement the two peak checks there. The model turns +1.36°. Several residuals in AD point in the same direction, and Y gets slightly worse. The overall improvement is small.
- **Felker House.** The local Peiser camera was previously calibrated using this building. The trial varies only eave height and roof rise. It improves AP but worsens the west gable and gallery comparison in [AQ](http://127.0.0.1:3000/fit.html?site=S406&photo=AQ). Keep the existing dimensions pending better evidence. The two chimney projections are close in AQ, so no cap was assigned. The separate service shed and its chimney remain fixed.

The build writes importable drafts to `dist/survey/S141-fit.json`, `S000-fit.json`, `S001-fit.json`, `S002-fit.json`, `S005-fit.json`, `S441-fit.json`, `S063-fit.json`, `S064-fit.json`, `S072-fit.json`, `S260-fit.json`, `S273-fit.json`, `S274-fit.json` and `S406-fit.json`. The optional `checks` list and `normalize` flag travel with the draft. Existing drafts without these fields retain the original native-pixel objective. For the churches, schoolhouse and hotel, width and depth use each building’s own axes. East and north shifts still follow the district grid.

### Front and Stewart

[Look up at the double house](http://127.0.0.1:3000/?place=doublehouse) · [Climb Stewart](http://127.0.0.1:3000/?place=stewartrow) · [Corner veranda](http://127.0.0.1:3000/?place=stewart) · [Compare the dock panorama](http://127.0.0.1:3000/fit.html?site=S273&photo=AY)

**Point 270, S273.** In G a pair of pale gables stands at the left end of a long south wall. AC separates the peaks from a different bearing. Keeping the south peak at the Viewfinder position gives two wings facing Front, with 11.9 m between their ridges, an estimated 8.1 m ridge length and 3.15 m of roof rise. The wings run uphill at 16.8° to the town grid. The 1888 Sanborn double dwelling on block 208 lies roughly 20 m farther north. Its proportions inform the recessed court and shallow rear addition. Its identity is uncertain. The shared stair, window layout and floor level are interpretations.

Run `python3 fit_stewart.py` to fit the roof dimensions to offsets from the observed south peak in G and AC with weak dimensional priors. The second peak projects 0.87 px from its pick in AY and 1.51 px in H after aligning each crop at 270. These are relative offsets in the original scans. The table above evaluates all picks using the unshifted cameras. Both automatic drafts increase the check error, so the walk retains the starting dimensions.

**Point 324, S274.** Two ranks of posts turn the corner under a broad eave in G. The model puts 324 at that corner and follows the two roof edges, with stairs to a continuous lower gallery. Roof pitch, chimney heights and entrance placement are estimates. The far end in H is too obscured to use.

**Between the controls.** S439 and S440 follow the bright gables around (147, 214) and (168, 208) in AY. The second may correspond to the pale wall and chimney beside the gallery in G. Setbacks on the north side of Stewart determine depth along the camera rays. Both remain estimates. The old S294 site south of the street was omitted because its suggested views do not frame that location. The fences, planks and cuts in the hillside illustrate possible access.

### Who lived at 124 Stewart?

The [1876 directory, p. 70](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll2/id/10117) and [1879 directory, p. 66](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll2/id/2643) place J. D. Smith at Second and Stewart. In [August 1877](https://www.loc.gov/resource/sn83045610/1877-08-22/ed-1/?sp=3), Mrs. H. R. Spangle advertised dressmaking at her residence in the “house of J. D. Smith” at that intersection. None of those records says which corner.

The [1882 directory, p. 56](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll2/id/966) puts Smith on Second between Stewart and Virginia, narrowing the search to the north side of Stewart. The [1884–85 directory](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll2/id/1120) lists Frank Guttinburg at 124 Stewart. The [1888–89 directory](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll2/id/1402) lists John Mayfield there. A residence listing alone cannot establish ownership.

The [1893 Sanborn sheet](https://storage.googleapis.com/seatimemap/1893/19/83972/183093.png) shows a porch around three sides and two stories over a basement. In [September 1893](https://www.loc.gov/resource/sn83045604/1893-09-02/ed-1/?sp=6), an advertisement offered two furnished housekeeping rooms opposite the Denny Hotel with a “fine view of Sound and city.”

The [1887 waterfront view](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/1512) and [1886 First Hill photograph](https://digitalcollections.lib.washington.edu/digital/collection/prosch_washington/id/161) show possible later views of the gallery. In the waterfront scan the projected corner lies about 20 pixels above the candidate eave. These remain tentative identifications.

### Madison above Second

[Walk to the house](http://127.0.0.1:3000/?place=madison) · [Compare both photographs and maps](http://127.0.0.1:3000/Madison-comparison.jpg) · [Wharf panorama, F](http://127.0.0.1:3000/?photo=F&mark=madison) · [King Street, AL](http://127.0.0.1:3000/?photo=AL&mark=madison) · [Architectural fit](http://127.0.0.1:3000/fit.html?site=S441&photo=F)

[The Weed and Leary house](http://127.0.0.1:3000/Weed-Leary.html) brings together the Prosch album photograph, later views, city directories, newspaper accounts and insurance maps. Dr. Gideon Allen Weed built the house in 1876. John Leary lived here by 1882. The address later became 208 Madison. The album labels the close view 1878. Its high retaining wall may belong to the [September 1880 work](https://washingtondigitalnewspapers.org/?a=d&d=DAILINT18800915.1.3). The 1876 street cut and the January 1877 railing order do not establish when the wall was built. The current fit uses F and AL and leaves that wall out.

Site S441 stands north of Madison, on the Second Avenue side of the alley behind the Davis house. In Peterson’s June 1878 panorama the two tall west windows sit above projecting bays. A deep shadow separates that wall from a second hip facing Madison. In the later view from King Street the southern face is much more prominent. Viewfinder point 245 marks the smaller bright peak in front of the porch.

The 1884 and 1888 Sanborn sheets show a dwelling with projections on three sides on block 46. They guide the outline and position. The northern service wing is shown low as in F. Its depth, the roof junction, rear windows, steps and terrace are estimates. The short fence follows the pale line climbing beside the house in F. Its exact length and picket spacing are inferred. The later maps show garden stairs farther downhill. Their date is uncertain and they are omitted.

Run `python fit_madison.py` to repeat the joint fit. With fixed cameras the 16 hand picks in F give 1.31 px RMS and the eight in AL give 2.86 px RMS using square pixels on the bundled scans. The editor preserves the camera aspect ratio before resizing and reads 2.84 px for AL. Both helped locate the house, so neither error independently verifies it. In the editor a new fit uses F and reserves AL for comparison. The model adds no shared controls.

### House 5 near Third and Madison

[North shed roof](http://127.0.0.1:3000/?place=house5shed) · [Walk to the porch](http://127.0.0.1:3000/?place=house5porch) · [Both photographs and matching renders](http://127.0.0.1:3000/House-5-comparison.jpg) · [From the cupola, AB](http://127.0.0.1:3000/?photo=AB&mark=S27RKCBLGIAGQ) · [Peterson’s wharf panorama, F](http://127.0.0.1:3000/?photo=F&mark=S27RKCBLGIAGQ) · [Compare the gables](http://127.0.0.1:3000/fit.html?site=S005&photo=AB)

The study “The Davis households” in the building panel brings together the city directories, the 1880 census, Jennie Davis Schermer’s memories and the Sanborn maps. Point 249 falls on the southern of two dwellings on the west side of Third, just north of Madison. The 1884–85 and 1887 directories place clothing merchant Simon Davis on this corner. The 1885–86 volume says northeast. His brother Jacob was also listed on this stretch of Third. The assignment to Simon is probable for the 1880s and less certain for 1878. The west wing and connecting porch are visible in F in 1878. Their arrangement agrees with the 1884 and 1888 Sanborn outlines.

In AB, the chimney stands between the ends of the ridge. Taking its cap as Viewfinder point 249 places a narrow house downhill from Third Avenue. The ridge runs roughly parallel to Third. Two rows of windows face north, with the upper pair extending above the eaves. No clear openings resolve on the east wall. The tree masks the roof junction. The far eave of the lower wing is visible to its right.

The uphill section measures about 5.1 by 6.8 m. The chimney rises 1.1 m above the ridge and the roof rises 2.3 m above the outer eaves. The model assumes straight walls aligned with Third, equal window spacing at both ends and modest roof overhangs. The dark tree overlaps the west edge of the house in AB. Its position just inside the fence is estimated. The inferred pole line along Third stops short of this sightline. The fence hides the lower wall. The floor, surrounding grade, door, steps, railing, sash divisions and colours are interpretations. The house number is a survey label.

Run `python fit_house5.py` to reproduce the dimensions. Eight hand picks in AB give 1.37 px RMS. Five separate picks on the opposite peak and window centres in F give 2.25 px RMS. Both cameras helped locate 249, so these checks test the shape given that anchor. These errors exclude the two cap observations that the interactive editor also displays.

From the wharf, the lower gable has four tall openings and a small loft opening. The porch spans the recess on the south side between this gable and the taller house. The fitted wing projects 8.08 m downhill and is 5.72 m across, with a shallow shed roof on the north side. AB shows the change in roof pitch, but the tree and fence obscure the space below. The 1888 Sanborn map shows dashed edges on the downhill portion. The 1878 model interprets this as an open shelter with three estimated timber posts on bare ground. The porch deck is one step below the uphill floor. The door and wooden stair are placed to give access from the Madison side.

The wing fit uses ten hand picks in F with approximate dimensions from the later maps. Its RMS residual is 1.29 px. Three roof readings in AB give 3.86 px RMS. The low north eave and porch slope were interpreted using both images, so these figures measure agreement with the reconstruction. The editor still fits the main block to AB, moves both wings and the open shelter together and shows F as a check on that transformation. F helped shape the wing itself.

### Brown Church at Second Avenue

[Walk to the church](http://127.0.0.1:3000/?stop=4) · [Compare the wharf and Denny Hill](http://127.0.0.1:3000/fit.html?site=S001&photo=F)

The church had a flat deck over steep slate sides by June 1878. BA and AZ show an earlier low gable, so the mansard was new. F and AR put the spire .9 m north of Viewfinder point 336. In [F](http://127.0.0.1:3000/?photo=F) the west and south belfry openings appear just above two small dormers. [AR](http://127.0.0.1:3000/?photo=AR) shows the corresponding pair on the north roof. The south pair also appears in AC. Trees cut across the belfry in AB. G and Z contribute only the tip. The earlier west peak in AV (251) belongs to the old gable.

Run `python fit_brown.py` to repeat the fit to 13 corners in F and 7 in AR. Below the tip, the cornice of the belfry is 7.28 m down, the deck 11.16 m and the eave 14.94 m. The deck is 16.3 × 7 m. The residual is 1.2 px in each view. The check photos contribute nothing to the fit. In W and AB they are 11 and 15 px out.

The previous threshold lay about 4.4 m below the hillside. `brown_church.py` raises it 3.2 m, as high as the south windows in F allow, and cuts the ground before the front to leave 0.42 m below the landing. The cut falls from the middle of Second at 25 to 28 in 100. It was 42 in 100. The church stands with its front on the line of the street and its floor about 1.5 m below the roadway, so some cut is needed. No photograph shows it. The grade, foundation, entrance, trim, color and lower window pattern are estimates. The grid and three treads serve both the renderer and walking collisions. The tests check wall clearance and the sightline from landmark 4 in both Mill phases.

### First Plymouth Congregational Church

[Approach from Second](http://127.0.0.1:3000/?place=plymouth) · [Compare V with the wharf](http://127.0.0.1:3000/fit.html?site=S002&photo=V) · [Congregation history](https://plymouthchurchseattle.org/history)

The first church was dedicated in 1873. On the [1884 Sanborn plan, block 53](https://storage.googleapis.com/seatimemap/1884/20/167959/366207.png), the square marked TOWER projects from the southwest corner of a roughly 15 × 11 m hall on the east side of Second near Spring. The model holds the finial at Viewfinder 315. It uses the later map to estimate the shape in 1878, including a smaller northwest projection and shallow east extension. The east roof remains conjectural.

Run `python fit_plymouth.py` to repeat the height fit relative to the observed tip in V and F. The ridge sits 8.56 m below the finial, the eaves 15.41 m below it. V and F together put the hall .5 m farther east and .65 m farther south than the plan does. They show a needle 1.6 m wide at its foot. Three dark openings in V guide the north window spacing. G shows the taper of the spire above the Elephant Store. AC and Z give more distant checks. The four shared tip observations come from F, V, AC and G. The tip in Z is a tentative local identification. The editor compares absolute scan pixels and its optional adjustment worsens the combined check error, so the walk retains the map proportions.

The west elevation uses later photographs of the same building as Olympic Hall. [Margaret Conn’s parade view (1899)](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/1698) shows a single pointed louver under each visible tower gable. [Second and Spring (about 1902)](https://pauldorpat.com/2019/01/26/seattle-now-then-second-and-spring-1902/) shows a tall diamond-paned window beneath the west peak and a curved molding above. [Germania Hall (about 1903)](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/1143) shows the north cornice, the narrower tower window and the head of a side sash. The model carries these forms back to 1878 and retains the spire seen in the [Peterson view](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2198). Run `python plymouth_elevations.py` to repeat the local comparison. It fits a perspective for each of these three close views and estimates shared dimensions relative to the fixed 1878 roof. The belfry peaks sit about 0.52 m below the nave ridge. The main west light is about 1.82 m wide, with its head 14.77 m below the finial. The photographs constrain the upper parts much better than the sills.

| Olympic Hall detail | Previous median gap (px) | Revised median gap (px) |
| --- | ---: | ---: |
| Second and Spring | 13.3 | 5.2 |
| Conn parade | 6.7 | 3.4 |
| Germania Hall | 7.6 | 4.0 |

Each column refits its own local cameras. Distances are measured in the resized crops listed in the script. These are in-sample errors. The three close views have no surveyed camera positions and provide no observations to the shared solve or the five-view editor. The editor's additional glass and cornice handles remain available for future measurements.

The diagonal beside the tower in F suggests a stair. The south entrance, landing height, hillside cut, precise opening dimensions, colors and interior glow are inferred. `plymouth_church.py` generates the walls and all twelve walking surfaces from the same dimensions. Both Mill phases use the same church.

### The bank on Commercial Street

[Open the draft](http://127.0.0.1:3000/fit.html?site=S138&photo=AO). It fits AO and M with 13 picks, 24.06 → 15.87 px, and checks N and O with 3 picks, 10.30 → 5.03 px, in native pixels. The other shop fronts that had drafts here are now measured in `buildings/`.

The trim recess reaches its 0.33 m bound. The checks cover only the distant cornice. The three arches in AO still have appreciable errors. One window on the south return comes from intersecting image rays in AO with the assumed wall plane and is excluded from scoring. The footprint, the landing at control 82, the two walk phases, street profile and camera poses remain fixed.

In the east arcade, AK and AM have identical optical centers. They give a useful view of the earlier awning but no second baseline for its projection into the road. Individual post matches to the later arcade in M are uncertain, so the posts stay as drawn. The fitter warns when enabled measurements share a camera position, including across the fit/check split.

Run `python3 town.py` to regenerate `public/survey/architecture.json` and `public/survey/storefronts.json` together. The latter holds the compressed window on the return. `npm run build` writes the importable fit to `dist/survey/S138-fit.json`. The observations are in `fit_storefronts.py`.

### Extending the editor

- `fit_landmarks.py` defines the new photo measurements, check sets and feature points. `town.py` and the individual building generators record the affected mesh ranges, including the two hotel window groups.
- `architecture.py` records the vertex runs and collision boxes for each structure during `python3 town.py`. Its feature points use district metres and absolute model elevations. Keep `public/survey/architecture.json` alongside the matching baked tiles.
- `python3 fit_scans.py` uses Pillow to refresh the filmstrip thumbnails and pixel dimensions when the camera snapshot or scans change.
- `src/fitGeometry.js` shares the projection and transforms between editor and walk. `src/fitSolver.js` fits the active measurements. `src/fitWalk.js` applies the selected shapes as geometry streams in. `check-fit.mjs` checks independent projections, simulated recovery, fixed parameters, mesh boundaries and collision transforms.

## Reconstruction notes

The new 758.3 m walk heads south from Denny Hill via Second, Pike and Third to the university. The original Three.js walk follows a 999.5 m horizontal path from the Territorial University to the mill wharf. Another walk follows Cherry Street for 294.3 m between Front and Fourth. The scene extends the original university and Horton Blender export. Its geographic reference is the same Sanborn tile service used in [Viewfinder](https://viewfinder.bmander.com/). The map, camera comparisons and walk share one coordinate frame.

## The gable across Main

[Approach from Main](http://127.0.0.1:3000/?place=stable) · [Wagon doors on South Second](http://127.0.0.1:3000/?place=stablefront) · [Drawing, parcel evidence and sources](http://127.0.0.1:3000/survey/stable.html)

**S438 · Probable Plummer stable.** Glover shows the white gable on the northeast corner of Main and South Second. The council authorized rental of Mrs. Plummer’s stable for the fire engine in 1876. Two 1880 property notices connect the Plummers and W. H. Bow to lot 4 of block 10, and an advertisement places Bow’s stable at the intersection that year. The exact link to the city’s engine house and the summer 1878 occupant remain uncertain. The model omits a sign and belfry. The fire department moved its bell to Columbia Street in April 1878.

The 21.4 × 10.7 m hall, roof height and boardwalk elevations are estimates. The drawing suggests the entry, loft windows, long window row and parapet. Door construction, side trim and the two unseen walls are interpretations. AB and AR provide context only. No new control points enter the solve.

Run `python stable.py` to update the register, followed by `python town.py`, `npm run build` and `npm test`. The two street phases share the same building and walk surfaces.

## A trial fit for the chimney

[Open the AB trial](http://127.0.0.1:3000/fit.html?site=S437&photo=AB&trial=chimney) · [Download the fit](public/survey/S437-trial.json)

The trial opens in memory. **Inspect cap** zooms to the upper edge of a dark patch in the cupola photograph. **G** hides the guides. **Original** shows the starting height with dashes. In the Chimney tab, toggle the Plummer roof to see how closely the two buildings overlap in this projection. The violet rings show the two predicted house chimneys. Switch photos to see the sightline notes. Export trial edits to keep them. The ordinary draft is separate.

- The single tentative cap pick is (443.5, 387.5) on the 2200 × 1508 AB scan. Its date window ends in 1877, before the April 1878 advertisement. The patch could belong to a different building or be a blemish. The photograph cannot establish a tenant.
- With only stack shift free and a 1.5 m prior scale, the solve raises the tip by 1.25 m, from 11.71 to 12.96 m above the model floor. Error drops from 6.88 to 3.16 px. The fitted cap falls 3.12 px right and 0.46 px below the pick. Changing the assumed upper edge by ±2 px gives rises of 0.84–1.66 m. This checks sensitivity to the pick alone.
- A and E look through foreground shops. W includes a tree. AR and Z lack a clear cap and AU overlaps other rooflines. The study also screened 13 additional Viewfinder scans by projecting the original tip into their camera frames. Several are much later. None yielded a defensible second pick. The extra scans remain outside the fit.
- In the included Glover crop, approximate vertical spans run from y=415 to 502 at the stack and y=442 to 490 at the front wall. The illustration gives the chimney more prominence than either model. It informed the original reconstruction and supplies no independent metric constraint.

Run `node check-fit.mjs` after building to reproduce the fit and verify the changed vertices in both levels of detail.

## The chimney north of the Plummer home

[Stand on South Second](http://127.0.0.1:3000/?place=soap) · [Look across Main](http://127.0.0.1:3000/?place=soapmain) · [University cupola, AB](http://127.0.0.1:3000/?place=soap&photo=AB&mark=stack) · [Denny Hill, AR](http://127.0.0.1:3000/?place=soapmain&photo=AR&mark=stack) · [Drawing and newspaper clippings](public/survey/Seattle-Soap-Factory.pdf)

**S437 · Probable Seattle Soap Factory.** Glover’s 1878 drawing places a large chimney, a two-storey building and a low side wing on the southeast corner of Main and South Second, now Occidental Avenue South. Enoch & Heckson’s [April 1 advertisement](https://www.loc.gov/resource/sn83045610/1878-04-01/ed-1/?sp=4) names the intersection without specifying the corner. [By July 6](https://www.loc.gov/resource/sn83045610/1878-07-06/ed-1/?sp=3) the business had opened in the former hospital on Commercial Street. The model leaves the frontage unsigned and the chimney cold.

The drawing suggests the west opening pattern, squared parapet, roof direction and proportions of the stack. The footprint of 19.8 × 9.15 m, 12.2 m stack above approximate grade, brick, siding, yard trees, wood, casks and boardwalk are interpretations. The photograph comparisons project the model’s chimney cap through the fixed cameras. The marker is shown even where intervening buildings or trees obscure it. No control points or camera poses were changed.

Run `python soap_works.py` to regenerate the register entry and camera projections, followed by `python town.py`, `npm run build` and `npm test`. The walk and both photo views share one building. The main volume, wing, stack and boardwalk remain visible across distance. Smaller details stream in at street level.

## Roofs above the schoolhouse

[Photo and map comparison](http://127.0.0.1:3000/survey/main-roofs.html) · [University cupola](http://127.0.0.1:3000/?place=mainroofs&photo=AB&mark=roofs) · [Denny Hill](http://127.0.0.1:3000/?place=mainroofs&photo=AR&mark=roofs) · [Main Street](http://127.0.0.1:3000/?place=mainroofs) · [West side of South Second](http://127.0.0.1:3000/?place=oldhouse)

In the two photo comparisons, choose Photo or Model to inspect each silhouette, or drag the opacity slider. The two labels follow the model. Under Details choose **Main roofs** to change cameras. Reset the zoom to dismiss the labels. AR opens with a 12 m near clipping plane because the reconstructed Moore house surrounds the station. Turn off the foreground cut in Details to see the obstruction. Both photographs retain their original solved Viewfinder poses. The two sets of image picks are local hypotheses, separate from the shared control points.

In AB the pale gable rises above the schoolhouse ridge, between the chimney and the bell tower. To its right a lower ridge runs nearly horizontally. AR shows a possible pair under the crowns from an angle farther west. On that interpretation the gable is about 100 metres north and 50 metres west of the Plummer residence, across Main from the grove. W is close to AR's line of sight and partly screened by a tree. In AL the Arlington wall obscures the predictions. The later Beacon Hill views do not give a clear third identification.

| Record | What determines the model | What remains open |
|---|---|---|
| S434 | The peak and both corners give a narrow pale gable facing north. AB suggests two dark openings. | The assumed 13.6 m depth runs south towards Main. The door, windows, exterior finish, stack and steps are interpretations. |
| S435 | The limits of a bright roof and the darker eave suggest a lower structure with an east–west ridge. | The eave is indistinct. The model uses one building. Several adjoining roofs could produce this outline. |
| S436 | The 1884 and 1888 Sanborn layers show a narrow dwelling on the west side of South Second, today's Occidental, across from the Plummer grounds. The later sheet marks it “D. (Old)”. | The photographs cannot isolate this roof among the trees. The build date, continuity between plans and appearance in 1878 are uncertain. |

[E. S. Glover’s view of Seattle from 1878](https://www.loc.gov/item/75696660/) shows a built frontage on the north side of Main, small structures south of it and trees on both sides of South Second. Its perspective is schematic. It neither fixes individual dimensions nor proves the identities of these buildings. The later Standard Theatre and Pacific House on the insurance maps have not been projected back into 1878.

### Reproducing the comparison

Run `python fit_main_roofs.py`, then `python main_roofs.py`, `python town.py`, `npm run build` and `npm test`. The fit holds the cameras fixed, using seven image positions in each print and a weak prior on the depth and pitch of the second roof. The script exports the picks and the fitted coordinates in `public/survey/main-roofs.json`. Units are pixels from the upper left of the distributed images. RMS distances to the chosen marks are about 1.9 px for AB at 2200 px wide and 2.2 px for AR at 2996 px wide. These measure agreement with the input picks. A different match could place a building on another lot. No sill was used to estimate street grade. Both street phases share the fitted roofs.

## The grove from the cupola and the Plummer home

[Look south from the cupola](http://127.0.0.1:3000/?place=plummer&photo=AB&grove=1), [walk to the corner](http://127.0.0.1:3000/?place=plummer), or [come down Occidental](http://127.0.0.1:3000/?place=plummerwalk). Open Details to move between AB and the two new street photographs. Select the same porch or gable in both street views to compare the fit. The street trees remain in the walk. AX has a switch to hide them because they obscure the west porch and are absent from that print.

The Plummer house was on the **northeast corner of South Jackson Street and Occidental Avenue South**, east of Commercial Street. The handwritten caption on [page 58 of the Prosch album](https://digitalcollections.lib.washington.edu/digital/collection/prosch_washington/id/271) and both street records agree on the corner. The 1884 and 1888 Sanborn layers show a distinctive T-shaped dwelling there. The short gallery faced Occidental and the cross wing ran north from Jackson. The house burned on June 6, 1889.

The fixed AB camera puts the house about 960 m away. The bracket projects the plan extent at the estimated roof height, roughly 18.3 to 22.3 percent of the way across the original negative from the left edge. The bracket sits above the crowns for clarity. The gap immediately to its right looks along Occidental. The tree line continues west across other parcels. Foliage and intervening roofs prevent a firm identification of an individual gable. The records support a residence with planted grounds. They do not establish a public park or ownership of the entire grove.

### Two distinct camera angles

* [AW · Jackson corner](http://127.0.0.1:3000/?place=plummer&photo=AW&split=1) uses [UW Libraries, Asahel Curtis Collection 1250](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1250). It shows both verandas, a light picket fence, a low outbuilding and two trees in the street. UW gives a probable date of 1875–85 for the Curtis copy. The Prosch album gives 1865–70 for a matching scene. [Paul Dorpat's reproduction of the Peterson stereo pair and his column](https://pauldorpat.com/2016/11/19/seattle-now-then-jackson-st-and-first-avenue-south/) suggest the late 1870s. The column and library captions say northeast, despite a northwest label on the webpage. Dorpat quotes Roberta Frye Watt on the white siding, green blinds and decorative lattice.
* [AX · West porch](http://127.0.0.1:3000/?place=plummer&photo=AX&split=1) uses [Seattle Public Library, spl_shp_15007](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2211). SPL dates this Sammis view to 1885 and records the conflicting date on [UW Libraries, SEA3488](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/3659), about 1861–65. The two prints are copies of the same exposure. The second chimney in AX does not agree with the inferred rear stack in AW and was excluded from the AX fit.

The walk uses one shared house and a conjectural yard grade of 3.63 m in the project elevation frame. The 1884 footprint constrains the horizontal scale. The two photographs constrain relative heights, gallery dimensions, sash positions and camera poses. The back walls, extent of the shed, boardwalk, ground near the bay and spacing of most trees are inferred. The 1878 model retains railway structures that postdate the cupola picture. No changes were made to the shared Viewfinder data.

Run `python fit_plummer.py` to fit both local cameras and export the points, dimensions, bracket and register entries. Run `python town.py` to bake the geometry and walk surfaces, then `npm run build` and `npm test`. The 19 image picks per view give root mean square residuals of 4.6 px on the 768 px AW scan and 6.3 px on the 729 px AX scan. These are in-sample residuals. They do not measure independent ground accuracy. The local picks have their own IDs and are excluded from the shared control totals.

## Beacon Hill · looking across the southern flats

[Open AU with the split comparison](http://127.0.0.1:3000/?photo=AU&split=1). Drag across the hip roof closest to the camera and follow the row of gables down to the isolated tree at the curve of the trestle. The hill also appears from the peninsula, and one can walk over it.

The hill has three states on one surface.

* **1878, in the walk and in the earlier photographs.** The print of 1878 draws forest down to the shore, with eight houses along the beach road and above it (S1723 to S1730). They stand in small clearings. V shows forest without a gap in this direction, so the trees must have hidden them. The other six buildings of AU (S1720 to S1722 and S1731 to S1733) are in no source of 1878, and the walk leaves them out. The tree tops in V, W and AS lie 40 to 45 m above the ground of the model, so the firs here are 25 to 46 m tall. The railway crosses the flats on the first trestle. W shows it standing, with no line along the shore. AU has its bare piles on the same course. [Shipworm soon destroyed it](https://historylink.org/file/9925).
* **October 1880.** AS shows the track curving to the shore. AS, AT, AQ and U open with that line, the forest and the eight houses.
* **AU.** Its church has the enlargement of 1882. The logged slope, the six later buildings, fences and roads appear only when AU is open.

`grades.json` holds the course of the first trestle. AU and W disagree on the outer bend by up to 40 m, and the course lies between them. The state of the lower slope in 1880 is not modelled: AS shows some houses and clearings there.

The Viewfinder camera for AU remains at 47.594749197° N, 122.318337529° W, elevation 85.03 m. The old regional elevation grid put the ground here at about 33.6 m. The reconstruction sets it at 83.36 m by assuming 1.67 m from the ground to the lens. The same assumption applies at the other three stations. A high tripod, platform or roof would change those estimates.

* AU (1878–88) supplies the foreground, shoreline, curving trestle, exposed piles and extent of the logged slope. Beacon Hill 2 (1884–89), 3 (1884–88) and 4 (1878–1904) give additional angles. These ranges are the Viewfinder dating windows. Later construction visible in the other views was left out unless the form was also visible in AU.
* The near hip roof uses points 289, 30 and 31. The neighboring ridge uses 28 and 29. Points 288, 287, 38, 41, 42, 44 and 45 place six more roofs. Point 43 gives the treetop by the track. Optical points constrain the visible features. Floor levels, the amount of exposed foundation, unseen walls and roof slopes remain estimates. In particular, the work does not treat movable timber houses as benchmarks.
* The 20 forms include extensions and sheds. Eight have direct roof controls. The others use the apparent foot of the wall in AU, the fitted ground, or adjacency to a controlled building. Their corners, eaves and ridges were picked again in AU, with the walls square to the grid. Most of the picks fall within a pixel, the worst within five. Three houses on the beach road (S1724 to S1726) have their ridge from north to south and a veranda on the east wall. S1730 stands on a high base with a window in it. S1733 is a pair of gables. AU shows only the south and east walls. The openings of the other two, the steps and the base below the floor are guesses. Individual stumps, brush, fences and paths interpret the photograph. The later coal track meets the yard at the model's existing deck height of −51.16 m. Its continuation follows the photographed bend, with clearance for the shore buildings. The gabled house S1729 stands between the track and the road, so the track there lies up to 8 m farther west than the first estimate.
* The wider hillside is interpolated. Neither the new surface nor the other station dates establish a precise 1878 contour map. The view toward town remains incomplete, particularly the later piers and rows of houses.

Run `python beacon.py` from the project root with NumPy and SciPy after changing the regional grid or camera data. It reads the archived points in `source-index.json` and the poses in `public/survey/mill-study.html`, checks 37 terrain sightlines and writes `public/distance/beacon.gz`. The pack header includes the building dimensions and control references. The slope meets the last row of the walkable town, so run it after `town.py` when that row changes. The connecting yard track is in `peninsula.py`, built by `python town.py`. Run `npm run build` and `npm test` to rebuild the viewer and check the packed camera clearance and roof locations.

## The Lava Beds · looking north on South Second

[Enter the street](http://127.0.0.1:3000/?place=lava), [walk up to the earlier gables](http://127.0.0.1:3000/?place=millgable&mill=early), [stand by the shop](http://127.0.0.1:3000/?place=smithy) or [look across to the white house](http://127.0.0.1:3000/?place=whitehouse). Mill Street is to the north. Shift+P opens [The Lava Beds](http://127.0.0.1:3000/?place=lava&photo=P&split=1). Use Details → Compare the two gables to follow the same landmark to [AV](http://127.0.0.1:3000/?place=lava&photo=AV&mark=S3SWM3BDEAVSM&split=1). Drag the split across the roof edges. In Details, switch off **Show earlier Mill frontage** to see the shops from the same camera. **Lower South Second grade** changes the road independently. P opens with the lower grade and AV with the higher one. Both comparisons leave the walk settings intact.

P has a Viewfinder window of 1865–77. AV is [Viewfinder photo 18](https://viewfinder.bmander.com/api/blobs/ffc3cfaf5f7ee930f42ee74ec1125922835dbe386571bac8ed1ea9f4de4a21d5), a view across the livery stable with a derived window of 1862–65. These are station bounds, not exact exposure dates. The camera and image IDs in the local snapshot link to the original records. No changes were made to the shared bundle.

| Walk site | What the images show | What was inferred |
|---|---|---|
| S150 | P shows four upper sashes, a street entrance and a blank south end. | Street-width estimate for depth and scale. The identification of the peak in AU is disputed. The far wall and floor level are inferred. |
| S425–S426 | West pair in P. Two six-light openings, pilings, chimney, a gable and an attached lean-to. | Setbacks, connection to the shed, wall heights and rear openings. |
| S427 | The words WAGON and BLACKSMITH SHOP run along the high board behind the gables in P. | The connector in the lettering, street doors, length and occupation in 1878. |
| S428 | In P the dark west-facing gable has two low sashes and one in the loft. | Setback and depth. The two neighboring houses could have been connected. |
| S430–431 | Points 98 and 216 repeat across the hillside views. Compare P and AV with AG, AD, AK and AM using each register entry. | The hill pads, one-storey volumes, porch details and unseen walls. The D. R. Lord attribution follows Viewfinder. |

The light wooden buildings could move vertically. Their presence in P alone does not establish their survival into late 1878. The elevated walks, ruts, lumber and carts interpret what is visible on the street.

### How the foreground fits P

Viewfinder point 178 places the white house about 100 m away. At that depth, the ray through its apparent front sill meets the wall at −57.4 m on the local datum, below the model water plane of −54.65 m. The near workshops and house have been fitted together using the two opposing wall bases as an approximation to a 66 ft right of way. If both are at equal depth and close to the property lines, that span implies about 62 m along the street from the camera and a sill level near −54.4 m. The resulting back wall is close to the Washington Street line. Setbacks and changes of grade introduce uncertainty.

The shops on Mill stand from 1873, and dates before that show the earlier gables. The 1878 walk retains the lower South Second road. On the **Map**, choose **South Second at Mill** to [walk the earlier frontage](http://127.0.0.1:3000/?place=lava&mill=early). Use **South Second grade** to [try the higher road](http://127.0.0.1:3000/?place=lava&millGrade=high) with either frontage. The difference reaches about 3 m at midblock. Its magnitude and the date of the grade change are uncertain. The Viewfinder cameras are unchanged. At 1,500 pixels wide the revised walking model puts the white peak about 58 pixels left of the AU observation. Point 178 remains visible as a reference and no longer fixes this building.

Run `python3 fit_lava.py` to compare 26 hand-picked foreground features in P at 1,600 pixels wide. The median distance from the model projections to the picks falls from 81 to 2.4 pixels. The same features informed the fit, so the result measures image alignment and cannot establish the true depth or street level.

### Two earlier gables near Mill

Run `python3 fit_lava.py` to repeat the ray intersections. The 1600-pixel working copy of P and a 1450 × 865 crop of AV are defined in the script. The small roof cap (269) is already a shared control. Its identification as a school bell is uncertain. Four additional hand picks are local estimates, outside the Viewfinder adjustment.

| Matched endpoint | East along Mill (m) | North along Commercial (m) | Height on model datum (m) | Ray separation (m) |
|---|---:|---:|---:|---:|
| West gable peak | 85.23 | −22.22 | −46.74 | 0.43 |
| West gable east eave | 88.69 | −21.68 | −48.90 | 0.15 |
| East shed peak | 107.42 | 8.84 | −47.06 | 0.22 |
| East shed east eave | 110.78 | 8.98 | −48.51 | 0.12 |

The midpoint of the closest approach supplies each pick. Separation measures consistency of the rays and does not bound the position error. Symmetry about the peaks gives widths near 6.9 and 6.7 m. The return lengths are estimates. The west volume overlaps the later Mill frontage. Both early volumes stay resident in one small tile. The earlier frontage uses the capped gable (P01) and plank shed (P02) in place of S098 and S144–S149. Their porches, signs, chimney, collision boxes, building register entries and GeoJSON footprints follow the frontage selection. The shed has a recessed yard west of the street. The comparison isolates this block and cuts away the nearer Commercial Street buildings in AV.

### The capped gable and its yard

[Check the Beacon Hill photographs](http://127.0.0.1:3000/survey/mill-study.html) or [compare the south wall in P](http://127.0.0.1:3000/?place=lava&photo=P&mark=S3SWM3BDEAVSM&split=1). The south lean-to has a shorter left bay and a deeper right bay. On the 1,600-pixel copy of P the two roof edges end around rows 323 and 336. The front sill is near row 379. The roof profile is visible, while the exact construction, unseen sides, door details and length of each bay are estimates. The same shed in the earlier view AV is conjectural.

On the default walk and in the early views P and AV, the yard continues to the sill at about −54.55 m, then rises behind it toward Mill. A floor at −54.12 m leaves about 43 cm above the yard. These are local model elevations, inferred from the frontage in P. They do not determine the original tide or road grade.

The comparison projects the west gable peak into the saved camera solutions. Three Beacon Hill frames include the site. In AU the predicted peak is at (1056, 374), in Beacon Hill 2 at (875, 286) and in Beacon Hill 3 at (409, 316), all in original scan pixels. The later pair are only about 9 m apart and date to 1884 or later. The two earliest views constrain the roof much better than the distant photographs. None of the Beacon Hill views independently resolves the sill. The fourth misses the site to the right. These references add no controls to the shared solution.

## South peninsula · Jackson and King streets

[Explore the plan](http://127.0.0.1:3000/peninsula.html), [start on the Jackson landing](http://127.0.0.1:3000/?place=peninsula) or [out on the coal wharf](http://127.0.0.1:3000/?place=coal). Commercial Street leads back north to Mill. Other entrances use the place keys jackson, beach, felkerwest, felker, veranda, yards, king, depot, works and rail. The walk includes exterior spaces only.

The reconstruction interprets late 1878. The plan covers Felker House and 16 additional sites (S407–S411 and S413–S423). AL and AQ together fix the yard behind the Felker House: the lean-to, the privy (S1840), two board sheds and the white house with a gallery. The two views agree there to about 5 pixels. The other sites have estimated locations and dimensions from photographs. The register records those estimates and possible uses. The exposed east bank, back lots and land north of Jackson are particularly uncertain. We leave gaps where evidence runs out.

* [AL looking north](http://127.0.0.1:3000/?place=yards&photo=AL&split=1) includes the peak east of Felker (226). [SPL 5070](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/1419) says 1878 while Viewfinder suggests 1881–82.
* [AS](http://127.0.0.1:3000/?place=king&photo=AS&split=1) and [AT](http://127.0.0.1:3000/?place=works&photo=AT&split=1) correspond to the [right](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/3207) and [left](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/3204) portions of Peiser’s panorama dated October 15, 1880. The depot ridge (55, 56), factory eave, sign and stack (35, 39, 40, 52) and ramp (37) constrain the yard. [AU](http://127.0.0.1:3000/?place=depot&photo=AU&split=1) gives a view across the flats.
* [Jackson wharf, 1882](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/1443) and the [coal trestle, 1883](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/1524) help place the trees, bank and approach. The foot of one tree is control 294, seen only from the north. AQ and AL place its crown closer to the Felker House. The later tower and outer sawmill are omitted. The 1884 and 1888 sheets at [Seattle time map](https://bmander.com/seamap) inform dimensions and setbacks.
* **The camera of AS.** Viewfinder solved AS from five points of the yard, and they left its lens and tilt free. Its pose put the bare piles of the Beacon Hill trestle 12 pixels (at 900 wide) from their course in W and AU, the end of the engine house 58 pixels from where AQ sees it, and the foot of the depot too high by 34 of 1500 pixels. `fit_yard.py` solves it again. It adds the west gable of the depot, the plumb of its wall and the three-foot gauge of the tracks, and moves the five points with the camera, held by AQ and AU. A first fit leaves out the trestle, the engine house and the gas holder of the print. It meets them to 1.5 pixels, 7 pixels and 18 m. The pose in `cameras.json` uses the trestle and the engine house as well. The eye moves 5 m, the tilt by a degree and a half, and the lens is a quarter longer. The place along the line of sight is still uncertain by about 8 m.
* **The yard.** The plan of the decks comes from AS, laid out on the level of the yard at −51.16 m. The gauge of its rails there measures 0.89 m, close to three feet. The main deck is 11 m wide, with open water north and south of it, a plank street from the lots, and lumber decks south of the tracks. The curved tracks, switches, dark board shop (S413), outhouse, white house (S1698), board shed, office (S422) and barn (S1920) follow AS. The west and north walls of the barn fall on its lot on the map of 1884. The raised coal track beside the pool is in AS and AQ only, and nothing tells whether it stood in 1878.
* **1878 and 1880.** W, of 1877 to 1879, has open water where AS has the two-storey depot (S419), and the print of 1878 draws two lower sheds by the plank street instead (S1921, S1699). The walk has the sheds. AS, AT, AQ, AU and U have the depot. AQ of 1883 has a dark store at the foot of Commercial (S410). AS has planking and open deck there, so the store appears with AQ only. The engine house (S420), a cabin (S421), the office (S422) and the barn (S1920) are not on the print either, and no view of 1878 shows them. They show only with the photographs of 1880 and later. Two stores (S2140, S2141) and a house (S2142) of the print stand in the walk and are hidden in those photographs. `eras.py` holds the marks for all of this. The pier north of the pool is stripped to its caps in AS. The print still draws it planked, and so does the walk.
* **The sash works (S423).** AQ of 1883 puts the north gable at the smokestack, ten metres south of where the model had it, with a lean-to in front. A stereo view of the coal wharf on Paul Dorpat’s site (October 2011, `king-coal-fm-stereo-web1.jpg`), labelled about 1878, has the same gable, stack and lean-to, and the gabled building S1701 behind. We have no camera for it. Its ridge and west eave are equally long, so the south end was a gable. In AQ the eave runs about six metres farther and the roof is hipped, and AT of October 1880 agrees. The walk has the gable. The addition appears with the later photographs. S1701 now follows AT, AQ and the stereo view together, to about 4 pixels.
* **The long shed of the works (S2171, S2172).** The print of 1878 draws a long shed that runs west from the side of the works, with a great arched door in its gable. The stereo view shows its roof, much longer on the north side than on the south. AQ still has the east end of that roof in 1883. The walk has the whole shed, 34 m long, and the later photographs only the end. The length and the north slope are good to about 3 m; the south wall is a guess. The low shed S1700 of AQ and the 1884 map stands across this ground. The stereo view and the print do not have it, so it appears only with the later photographs.
* **Left out.** The open mill with three stacks behind the sign in AT, the second stack and the water tower in AQ do not rise above the works in the stereo view, so they are taken as later. The print does draw a stack behind the tall building on this wharf. Its place is not known well enough to build it.
* **The coal wharf.** W and AQ show a low deck at the level of the yard and, along its south side, a single high track that climbs from the yard to about 9.5 m above the tide. W follows both out to some 320 m from the yard. The number of tracks on the low deck is from AQ of 1883.
* The line of 1877 left the yard by its southeast corner. No photograph shows how its track crossed the deck. The curve here is the easiest one that clears the sheds.
* The waterline shows a single tide. The beach profile, yard elevations, pile heights, track curves and construction state are estimates. The Dexter Horton bank step (82) remains the sole fixed street benchmark. The model does not use timber building heights to determine the grade.
* East of South Second the ground below Jackson runs to the bank drawn on the map of 1884, `jackson_bank` in `grades.json`. AU shows land out to that line. AS (October 1880) shows a grass bank with driftwood east of Third and bushes on the point south of Jackson. Glover draws young trees and a low house on the point. Before this the field houses S1684–S1689 and S1705 stood on piles over the tide. The heights of the bank and the places of the trees are estimates. With the corrected camera of AS the bushes on the point end within about 6 m of the line of the map.
* Fences read in the photographs are rows of `fences_south.json`. `peninsula.py` draws them on its own ground.
* `peninsula.py` builds the terrain, wharves, buildings, grounds and collision surfaces with `felker.py`. The plan reads the same ground grid, site register and paths at build time. `src/peninsula.js` defines the walking branches. The three additional photo poses are from Viewfinder, with no changes to the shared solution.

## Felker House on Jackson Street · S406

[Start across Jackson Street](http://127.0.0.1:3000/?place=felker), [step onto the veranda](http://127.0.0.1:3000/?place=veranda), [look east from the beach](http://127.0.0.1:3000/?place=felkerwest) or [compare the photograph and render](http://127.0.0.1:3000/felker.html). The walk continues down Commercial, turns west on Jackson and crosses to the entrance steps. The lower gallery is open to walkers. Only the exterior is modeled.

Captain Leonard Felker built the house in 1853. Mary Ann Conklin managed it, and it stood until the 1889 fire. See [Seattle Public Library 40452](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/3649). The library dates Theodore Peiser’s photograph to about 1880. [SPL 22965](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2584) supplies the comparison image. [SPL 11996](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/1633) and 40452 show the same exposure. The 1878 scene borrows its details from this later print.

* The west gable peak, Viewfinder YEYKJTR7M5G4W (53), sets the origin of the main block. The chimney VHKFBZJIILQPA (51) belongs to the plank lean-to behind the wing. [AQ from the coal wharf](http://127.0.0.1:3000/?photo=AQ&mark=YEYKJTR7M5G4W&split=1) shows the west gable and returning gallery. [AL from King Street](http://127.0.0.1:3000/?photo=AL&mark=VHKFBZJIILQPA&split=1) helps place the shed. AR shows the ridge at long range.
* The [1888 sheet](public/survey/Felker-Map.jpg) from [Seattle time map](https://bmander.com/seamap) shows an L-shaped lodging house south of Jackson, west of Commercial. This later footprint constrains the estimate. AL and AQ see the rear wing at closer range. The main block measures about 11.1 × 7.6 m, the east wing extends the total depth to 18.5 m, and the veranda projects about 1.8 m.
* Run `python fit_felker.py` to reproduce the local fit for [AP](http://127.0.0.1:3000/?place=felker&photo=AP&split=1). The fit uses roof and gallery corners plus opening positions, including interpolated rows, with soft dimension estimates from the map and west view. The 30 image positions give 6.34 px RMS at 1515 px wide. The camera and building share these constraints. The residual measures agreement with the assumptions. AP has one corresponding Viewfinder landmark. Its residual appears separately below. The shared Viewfinder solution is unchanged.
* `felker.py` builds both galleries, joinery, doors and transoms, divided sash, three house chimneys, shed, fence, slatted guard, firewood and laundry. The rear openings, shed dimensions, yard, vegetation, foreshore and ground beneath the porch are estimates. The roof peak helps place the house in this scene. Only the Dexter Horton bank’s top step remains the fixed street benchmark.

## Building register

Open [the register](http://127.0.0.1:3000/?map=register) from the map. Search by name, site ID, control number or Viewfinder ID. Select a site and use its photo buttons. The triangles, blocks and lettering printed on the Sanborn sheets belong to those maps. Colored overlays show the modeled town. Open circles are research leads only. The GeoJSON download contains each modeled site as a MultiPolygon and each lead as a Point, in longitude and latitude.

The default 1878 walk has 295 modeled sites including detached sheds and warehouses. The earlier Mill Street frontage has 290. The default register groups 346 generated footprints into 286 sites. Nine more represent campus and wharf buildings already in the mesh. Old comparison stills document earlier revisions.

* 131 sites use one or more Viewfinder features. A single chimney, sign or roof point can constrain the position without establishing the entire footprint, occupancy or date.
* 163 are estimates from photographs or maps. Some have specific pixel picks. On the older valley roofs only the group of views is known.
* 14 leads remain outside the model. Open land means the reconstruction has no evidence-backed building there yet.

## Commercial Street from Mill through Main

[Walk north](http://127.0.0.1:3000/?place=commercial) or open the [plan and grade](http://127.0.0.1:3000/commercial.html). The diagram is generated from the same mesh schedule, walk panels and inventory as the viewer. Select a footprint for sources. The diagram shows the 21 frontages in `commercial.py` and `buildings/`, the two Mill corners and the San Francisco Hotel. Ten of the 21 are fitted to photographs. The others are photographic estimates around a few solved features. A continuous awning sometimes covers several shops whose dividing walls we cannot see. One volume can therefore represent several establishments.

| Walking start | Comparison | What to check |
| --- | --- | --- |
| [East boardwalk](http://127.0.0.1:3000/?place=arcade) | [M](http://127.0.0.1:3000/?photo=M&split=1), AK, AM | Roof posts, stairs and exposed timber along the Washington crossing |
| [Horton bank](http://127.0.0.1:3000/?place=bank) | [AO](http://127.0.0.1:3000/?photo=AO&split=1), M | Three arches and the fixed top step at control 82. The local boards change in AO. The AO camera lies inside the provisional shop across the road. A reversible photo cutaway opens this sightline. |
| [Brunswick](http://127.0.0.1:3000/?place=brunswick) | [N](http://127.0.0.1:3000/?photo=N&split=1), O | Thirteen windows in each upper row, the bracketed cornice and low shops on either side. AL shows the whole front from the south. |
| [New England House](http://127.0.0.1:3000/?place=newengland) | N, O | Five third-floor windows over six in two groups, eight shop openings and the bracketed cornice. Fitted in `buildings/S398.json`. |
| [Arlington House](http://127.0.0.1:3000/?place=arlington) | [AL](http://127.0.0.1:3000/?photo=AL&split=1), W | The northwest corner is solved. AL gives the short front and the long south return. The hotel is supported by 1881. Its inclusion in 1878 is provisional. |

### Reading different road surfaces

The project owner identifies four successive conditions. The original ground was close to sea level. Sawdust raised the neck between Pioneer Place and the small peninsula to the south. Crews cut back the fill to prepare for a log road. A later plank surface carried a thin layer of dirt. No construction date or precise elevation has been assigned to any of these conditions. A dirt surface alone cannot distinguish them.

Viewfinder locks the altitude of control 82 (B774HY7ODKO72) at 3.23088 m, or 10.6 ft. This is the bank's top step. The chart uses this benchmark as zero. In model coordinates its height is −51.76912 m, with a 55 m offset to Viewfinder altitude. The benchmark does not define contemporary mean sea level. Horizontal distance increases south from Mill (s = −v).

The [photo comparisons](http://127.0.0.1:3000/commercial.html) keep the step fixed while changing the bank sidewalk. Use `python3 fit_commercial.py` for per-frame ray intersections. The picks below use 900-pixel-wide frames.

| View | Pick | Assumed plane | Height relative to top step |
| --- | --- | --- | --- |
| M | Outer board near ramp (250, 574) | s = 82 m | about −0.18 m |
| M | Apparent ramp foot (250, 625) | s = 82 m | about −1.65 m |
| AO | Boards below stairs (417, 449) | u = −10 m | about −1.09 m |

The M board pick changes about 9 cm for a three-pixel vertical shift. The AO pick changes about 6 cm. Pose, perspective, the position of the assumed planes and the slope of the boards introduce additional uncertainty. AO has a locked camera altitude. The two board picks are at different positions. Their difference cannot date the work or measure a change of road height. The model uses the M walk for navigation. In AO only, the model draws a lower panel and a stair flight at the entrance. Riser count and projection are illustrative. The rest of the scene stays on the same provisional surface.

The gold profile retains the previous walkable interpolation, which was informed by photos across dates. Its roughly 1.1 m dip is a modeling choice. Neither M and N's overlapping date windows nor O's January 1880 snow supports treating them as a single grade survey. Camera heights over the mesh are diagnostics only. The profile needs a separate fit per road phase once observations can be assigned. Keep each deck and ramp tied to its own view. The five runs of walks total about 325 m.

For future solves, give large masonry buildings and uphill landmarks priority as candidates for stable controls after checking the feature persisted. Buildings on piles could move vertically. Keep plan observations separate from heights. For a group of identifiable features on a single timber building, fit a shared vertical translation for each period in which its support height was constant. Split the group if the structure changed. Roof heights, entrances, and sills cannot independently fix the road across dates. The existing shared Viewfinder camera and feature solutions are unchanged.

At Arlington, projecting the opposite parapet at (598, 246) onto the west wall places it 18.33 m south of the fixed corner. The far roof end at (815, 249) on that plane is 30.49 m east of the front.

The final layout represents a late-1870s interpretation. The 1884 Sanborn tiles help bound depths. Earlier photographs constrain a few surviving outlines and later ones help infer returns. The period source set spans changes in tenants and buildings, including the Dispatch and Pony Saloon sites. Sign texts, window divisions, unobserved side walls, doorways, gutters and exact stair locations remain estimates. No new street lamps were added.

### How to extend the city

1. Work through one district and year at a time. Check the register for an existing site, including its wings and chimneys. In `source-index.json`, the 361 Viewfinder points reference 101 photographs by stable ID. The four date fields are the lower and upper construction bounds followed by lower and upper removal bounds. Blank fields mean unknown. Compare the dated sources before transferring a building from a later map. Keep later-only evidence for a later phase.
2. Add a review record in `register.json` with an ID, point in local metres, source, controls and the next question. For each photograph record the pixels, resolution, end of the ridge and any obstruction. Record individual measurements apart from the Viewfinder solution. Distinct viewpoints are needed for triangulation.
3. Fit a specific building. Use multiple points for orientation where possible. With a single image, document the assumed depth and classify it as an estimate. Keep alternate identities out of the walk until resolved. Preserve the ID when changing the stage. Give a modeled record its parts as [x, y, width, depth, rotation in radians] in the town grid, rounded to five decimal places. Each part appears once. Use `mesh=town` for generated geometry. The supplemental outlines are only for pre-existing embedded geometry.
4. Describe the building in `buildings/`, as explained under [Buildings described by files](#buildings-described-by-files). `measured.py` has older examples of constructing a house on a solved baseline. The resident shell, streamed joinery, map footprint and collisions share a coordinate frame. Reproject in each camera and check a withheld view if available. Note any inferred elevations in the record.
5. Run `python3 verify.py`, `python3 town.py`, `npm run build` and `npm test`. Run `python3 inventory.py` alone when only metadata changed. It checks the registry against the footprint list and source IDs, then exports the map and GeoJSON. The counts in check.mjs are regression checks for this snapshot. Update them when the survey changes. Review the visible outlines, view dates and access from the street before promoting the result.

### Our Lady of Good Help

[Third Avenue entrance](http://127.0.0.1:3000/?place=goodhelp) · [Washington Street crossing](http://127.0.0.1:3000/?place=rockery) · [Six spire photographs and the 1878 grounds](public/survey/good-help/index.html)

S306 takes the tip of the cross from Viewfinder point 306. Latitude and longitude were locked in the source adjustment. The estimated altitude has a reported standard deviation of 1.17 m. V shows the earlier skyline. U and the two later Beacon Hill photographs postdate the 1882 enlargement. AU may also show the larger church. Only the spire is used as a shared feature.

The dimensions of the nave come from Paul Dorpat’s account. The original west entry and narrow tower follow the early photograph. The floor sits 22.2 m below the cross in this model. Neither the floor nor the creek bed has a surveyed height. The lower Mill Street grade options remain independent.

[Street grades and photographs](public/survey/good-help/index.html#grade) · The [1888 Sanborn atlas](https://www.loc.gov/item/sanborn09315_002/) gives heights relative to Elliott Bay tide water. Sheets 8 and 13 show 34, 50 and 80 ft along Mill and 14, 30 and 40 ft along Washington at the crossings of Third, Fourth and Fifth in the 1888 numbering. Glover in 1878 calls the church frontage Third. The shared 50 and 30 ft corners agree on both sheets.

In `good_help.py` these readings guide two interpolated street profiles, with tide water provisionally at scene z = −55 m. The walk blends into the existing slopes outside this area. The 20 ft fall over about 89 m along the church block gives a mean grade of 6.8%. Neither the 1888 streets nor the steps of the enlarged church establish a precise 1878 grade. The gate path rises onto a small shoulder under the original nave. The south and rear banks fall toward Washington and the creek. Beacon Hill supplies a sightline check, not an elevation for a hidden street corner.

Walk through the opening in the fence on Third or enter from Washington by the south gate. The beds and rockery are behind the east wall. From the Washington plank crossing the west bank leads downhill across Main to Gas Cove (`?place=gascove`). The [wider 1878 view](https://pauldorpat.com/wp-content/uploads/2017/03/x-1878-birdseye-seattle-so-end-detail.jpg) guides the course. The crossing, exact bends, channel width and fall are estimates. In the model the water descends 8.13 m from the crossing to the rendered tide at z = −54.65 m, then continues below the bay surface. The walk and the terrain mesh share the same channel samples.

### The gulch behind downtown

[The trestle on Jefferson](http://127.0.0.1:3000/?place=gulch)

The creek behind the parish came down First Hill. Glover draws its upper course in 1878: from about Eighth and Marion south-west to Columbia just below Seventh, to Cherry just above Sixth, and down to James between Fifth and Sixth. Columbia and Cherry cross it on short plank bridges. Below James it falls into a deep hollow in the block between Fourth and Fifth, and Jefferson crosses that on a trestle just above Fourth.

The Sanborn atlas of 1888 confirms the hollow and gives its depth. It labels the ground "Gulch", draws both banks from James to Jefferson, and prints 80 ft at its head east of Fifth and 60 ft just above Jefferson. Fifth stands at 130 and 115 ft on either side. The model has the 130 ft at James, but at Jefferson the 125 ft of 1893, which the ground around it follows. A "wooden bridge over gulch" on Jefferson has 100 ft on its deck. Two reservoirs in the bed were fed by springs. North of James the same sheet prints 130 and 140 ft inside the block toward Cherry, up to 9 m below the first model. In the atlas of 1893 the gulch is filled, and the sheets of 1884 do not reach it. The heights printed on Columbia at Sixth and Seventh, 214 and 215 ft, with higher ground on both sides, fit a hollow where Glover puts it.

`gulch.py` cuts the bed into the town and into the relief of First Hill, from `gulch` in `grades.json`. The bridges, a small stream below Cherry and the box under Fourth stand on it. Three things are estimates. The depth above James is about 2 to 3 m by eye from the print. The banks are cut at about 45 degrees, with the lines of 1888 taken as half way up. And the way of the water below Fourth is unknown: Glover draws Fourth and the block of the courthouse as solid ground, so the model takes it under them to the open creek south of Mill, 5 m lower. T and the views from Beacon Hill have trees or roofs in front of the hollow. House S1314 moved to the corner of Fifth and James, beside its place on the map of 1888, where the sheet notes it as below the street.

### Seattle Gas Light works · Gas Cove

[Walk onto the approach](http://127.0.0.1:3000/?place=gasworks) or [see the map, photographs and period reports](public/survey/gasworks/index.html). From Washington, cross the plank bridge and follow the east bank to the beach. The gas works stand farther east around the head of the cove, near Fifth and Jackson. The large building beside the creek in Glover’s drawing stands separately.

[No. 17 on Glover’s view](https://www.loc.gov/item/75696660/) supplies the arrangement of roofs and projecting wharf. [King Street, AS](http://127.0.0.1:3000/?photo=AS&mark=gasworks&split=1) constrains their apparent spacing, with its corrected camera to about 3 m across the view. [Beacon Hill, AU](http://127.0.0.1:3000/?photo=AU&mark=gasworks&split=1) is a check on the general location of the piled landing. The structures in the two photographs cannot all be matched confidently. The 1888 Sanborn buildings belong to a later plant.

S450 is one estimated site. The model in `gasworks.py` uses a 14.4 m polygonal enclosure, a wharf 2.05 m above the modeled tide, and a chimney rising 9.7 m above the deck. No Viewfinder control fixes those dimensions. The shore and walking surface share a two-metre grid whose outer rim joins the Beacon Hill mesh. Run `python3 beacon.py` and `python3 town.py` when changing the shore.

### Main Street to Gas Cove

[Main Street above the crossing](http://127.0.0.1:3000/?place=uppermain) · [South School](http://127.0.0.1:3000/?place=southschool) · [Shore sheds](http://127.0.0.1:3000/?place=coveyard)

From the church, walk south on Third to Main. Turn uphill across the brook and take the first road to the right for the gas works. Main also runs west to South Second. The dirt strips represent wear inside the 66-foot reserves. The timber crossing and the turn onto the wharf are estimates. The dashed lines on the map, under **66 ft rights-of-way**, show the estimated cartways.

[Sanborn sheet 13](https://www.loc.gov/resource/g4284sm.g4284sm_g093151888/?sp=15) labels the intersections along Main at Fourth, Fifth and Sixth with 20, 30 and 50 feet in 1888. At Fifth and Jackson the figure is 10 feet. We follow the general fall toward the water, leaving the creek open below the later street and more relief at the school. Street numbering changed. The church frontage called Third in Glover is Fourth on this sheet.

[Bagley, vol. I, p. 164](https://archive.org/details/historyofseattle01bagl/page/164/mode/1up) dates the South School to 1873. AS and AU locate point 50. S050 takes this as the west peak of a gable running along Main. The building projects east from that point. The footprint remains provisional.

[King Street, SPL 22751](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2382) and [Stetson and Post mill, SPL 22761](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2392) match existing views AS and AQ. AQ is a contextual reference only. The pale fences in AS guide the two downhill runs. The [district history, p. 160](https://www.seattleschools.org/wp-content/uploads/2024/04/Building-for-Learning-2022-Gatzert.pdf) gives 0.33 acre. `school_fences` in `cove.py` assumes a 120 ft square and a gate west of the steps. The lot shape, whitewash, height and presence of these fences in May 1878 remain estimates.

[AS, King Street](http://127.0.0.1:3000/?photo=AS&mark=uppermain&split=1) shows a pale gable and a second house with a wing (S451 and S452). The corrected camera of AS puts both farther east than before. Their distances are guesses, chosen where the hillside meets the houses and Main stays open. Farther down, the [two shore roofs](http://127.0.0.1:3000/?photo=AS&mark=coveyard&split=1) near the long fence suggest S453. All three borrow from an 1880 print. No completed house is assigned to Joe Surber, whose lot was only being cleared in April 1878. S454 comes from Glover alone. The [May 8 fire report](https://washingtondigitalnewspapers.org/?a=d&d=DAILINT18780508.1.3) does not pin the burned property to that drawing.

The profiles, model schedule and street links are in `cove.py`. After changing heights, run `python3 beacon.py`, `python3 town.py`, `python3 research_previews.py`, `npm run build` and `npm test`.

### White gable on Mill Street

[Walk to S449](http://127.0.0.1:3000/?place=millhill) or [compare it with K](http://127.0.0.1:3000/?place=millhill&photo=K&mark=millhill&split=1). The [maps and directory entries](public/survey/mill-hill/index.html) suggest a possible home for Charles Naher on the southwest corner of Mill and South Seventh.

In the 1200 × 993 scan the little cross gable peaks near (343, 680). Its position in K constrains a direction only. The model in `mill_hill.py` uses the proportions of the 1888 dwelling shifted about six metres toward Mill and two metres downhill. The upper approach and lot grade are estimates independent of the lower street settings. A second view showing the same roof and a known street corner would help test this placement.

### Pioneer Place | Mill Street south side

The 1878 walk carries forward the seven storefronts S098 and S144–S149. [Kellog’s 1874 view west along Mill](http://127.0.0.1:3000/?photo=L&split=1) shows the furniture store, Wisconsin House and harness sign. In the [May 1, 1878 Daily Intelligencer, page 3](https://www.loc.gov/resource/sn83045610/1878-05-01/ed-1/?sp=3), dentist J. S. Maggs advertised his office above a saddle and harness store on Mill Street east of the Occidental Hotel. This supports both businesses on the block that spring. The survival of every 1874 facade into May 1878 remains uncertain.

**The harness shop gallery, S149.** Compare [L, looking west](http://127.0.0.1:3000/?photo=L&mark=CW3QZGPZRS442) with [K, looking east](http://127.0.0.1:3000/?photo=K&mark=CW3QZGPZRS442). Point 182 identifies the west end of the railing. The measured corner in L and the horizontal coordinate in K put the joint about 0.7 m downhill from the survey position. Moving along this sightline preserves the close view. The joint now projects to (384.0, 767.4) in K against (383.8, 765.1) measured, and (69.0, 253.5) in L against (69.0, 253.8). Even an exact fit to both coordinates in L and the column in K leaves a 2.4 px vertical difference in K. Both cameras and the shared control are unchanged.

The next upright in L lies about 1.48 m uphill if it shares the outer rail plane. In K the short crossed rail spans about 23 pixels between the outer post and the trim, suggesting a 1.86 m return plus about 0.2 m to the front wall. The top of the front is inferred from the pale upright at the right of the rail in K. The two signs project toward the street. The wall behind them belongs to the three-window front west of the alley (S148).

On the Viewfinder [1884 plan](https://storage.googleapis.com/seatimemap/1884/19/83985/183113.png), the projection at No. 13 is about 5.5 m wide. The [1888 plan](https://storage.googleapis.com/seatimemap/1888/19/83985/183113.png) also labels the harness shop. Both sheets are later evidence. The control falls on an integer map pixel and may derive from the same map. Run `python3 fit_harness.py` to compare directions and project the rail, fascia and posts into the two original scans. These are approximate hand picks, with the cameras and shared point fixed. The four bays, post setbacks, rear wall and mounting of the blades are inferred.

Follow the south side west from [the shops east of Occidental Grocery](http://127.0.0.1:3000/?place=millrow) to [the first low gable](http://127.0.0.1:3000/?place=millwest), [the two shopfronts](http://127.0.0.1:3000/?place=westmill) and [the corner awning](http://127.0.0.1:3000/?place=millcorner). Press Shift+P for the relevant photograph. The last two stops use the eastward view K. From the first low gable you can walk beneath the awnings all the way to Commercial.

| Site | What the photographs show | Assumptions |
|---|---|---|
| [S387](http://127.0.0.1:3000/?map=register&site=S387) | [I](http://127.0.0.1:3000/?photo=I) shows a high false front immediately east of the grocery, two upstairs sashes and a divided storefront. | 5.99 m frontage at the assumed wall line. Rear depth 10.6 m. |
| [S388](http://127.0.0.1:3000/?map=register&site=S388) | A shorter parapet in I, a real estate sign, an offset entrance and a broad display window. | 6.16 m frontage, assumed depth 8.4 m. Only the trade is lettered. |
| [S389](http://127.0.0.1:3000/?map=register&site=S389) | The roof triangle and lean-to canopy appear in [E](http://127.0.0.1:3000/?photo=E), dated January 1878, and [K](http://127.0.0.1:3000/?photo=K). | The fitted span of 6.81 m includes the rake overhang. The wall is 6.13 m across. Depth 12.2 m is provisional. |
| [S390](http://127.0.0.1:3000/?map=register&site=S390) | E shows another lower gable. K shows divided glass above paneled bases and a continuous awning. | Two fronts, modeled together. Their widths are about 5.0 and 6.2 m. The partition, western roof and rear depths of 8.68 and 8.48 m are estimates. |
| [S104](http://127.0.0.1:3000/?map=register&site=S104) | [K](http://127.0.0.1:3000/?photo=K&split=1) shows five arched openings, close-set cornice brackets and a broad cover with slender braces. | The corner keeps its footprint and controls. The doorway positions and bracing pattern are approximate. |
| [S095](http://127.0.0.1:3000/?map=register&site=S095) | I shows the grocery's crossed balcony rails, two unequal upper sashes, a dark balcony doorway, shop glass and a carpenter's sign on the return. | The fixed chimney and porch controls constrain the roof and gallery. The lower openings are partly obscured. |
| [S098](http://127.0.0.1:3000/?map=register&site=S098) | The gabled building beyond S388 has three transomed entrances and three upper windows in I. | Peak 227 and chimney 171 remain fixed. The rear stack and back wall are inferred. |

Run `python3 fit_mill_row.py` to reproduce the measurements. For S387 and S388, the photographed parapets are fit to a vertical plane 10.6 m south of Mill's centre line, between the measured corner and gable. The RMS point distances on the 900-pixel-wide frame are 2.52 and 1.12 pixels. K gives an oblique view of the row. The two individual depths cannot be solved from these picks. S389 uses six picks in two frames with a 4.41 pixel RMS point distance. These residuals describe agreement with the chosen image points. They do not measure accuracy in metres.

The right edge of I shows a taller front near the alley. Its exact relationship to the low gable in E and K is unresolved. I is undated and does not by itself establish that the eastern shops survived unchanged into 1878. The alley beside the grocery remains unresolved.

#### Mill Street toward Commercial

The two S390 fronts form one register entry because the photographs do not establish an independent building boundary. The 1884 Sanborn sheet shows lot 16 in this interval. Its later businesses and storey count are excluded from the interpretation of 1878. The shopkeepers are unknown.

For S390, `western_picks()` intersects rays with an assumed wall at v = −10.92 m. In the 900 px frame of E the peak at (626, 366) and east rake at (592, 388) give a ridge 5.13 m above the walk. The model mirrors the visible half across the ridge. The other rake is obscured. In K the dark verticals at x = 536 and 567 near y = 662 set tentative entrance axes on the trim plane 18 cm in front of the wall. K is dated only to 1871 or later. These single-view intersections provide no independent depth measurement.

On S104 the Mill face runs between finials 183 and 143. In K the eastern tip of the cover at (478, 492) projects about 3.79 m from the wall and 4.81 m above the floor if it ends in the same plane as the eastern finial. Arched heads near x = 609, 630, 658, 713 and 780 determine the irregular spacing of the upper windows. The model retains the existing estimate for the Commercial return.

### First five studies

| Site | Source | What constrains it |
|---|---|---|
| S381 · Professor’s Row 0 | F, V, Y | Control 260 fixes the gable peak. The original auxiliary campus model supplies estimated dimensions. |
| S382 · First Yesler home | AE, AF, AG | The two upper parapet corners give a 7.57 m baseline. Front openings follow the 1859 view. The rear depth and continuity through 1878 are inferred. |
| S383 · Pioneer house | AF, AG, AV | Outer post tops fix 7.01 m across a three-bay porch, let into the middle of a front of 13.1 m. The wall is set back an estimated 1.77 m. |
| S384 · San Francisco Hotel | AH, AB | Two storeys per project owner. AH records the earlier gallery and balcony. The chimney cap is the single solved point. |
| S385 · Clock shop on Front | C, G, H, S | The clock is measured. S gives the width, the pediment and the upper openings. The shop front, occupant and date are uncertain. |

### San Francisco Hotel grade

Open [the hotel](http://127.0.0.1:3000/?place=sfhotel) and press Shift+P to compare with AH. In the 2540 × 1564 scan the board edge falls near image row 1311 and the balcony fascia near row 906. Intersecting those rays with the assumed frontage near Commercial station −209 m gives roughly −49.0 and −45.3 m in model coordinates. The hotel gallery remains at −49.04 m in the walking scene. That estimate comes from the earlier AH photograph. The raised shoulder at −49.30 m is a separate provisional surface based on the owner's account of higher ground. The timber hotel could have moved. Its gallery and chimney do not constrain the later road centre. The shoulder rises at the hotel's own lot. N and O show level ground at the corner across Main.

## Camera funnels

All 54 camera funnels share a static buffer of 432 gold line segments in world coordinates. Within half a metre of the camera itself, its wireframe hides to keep the walking view clear. The funnels use the same clipping distance as the town (1,800 m in the street view, 2,250 m in panoramic views). Buildings, trees and terrain can obscure part or all of a funnel. Selection checks for foreground geometry. The map gives access to hidden cameras. Tap a funnel to load that scan. During a walk and on hover the viewer requests no photographs or thumbnails.

The four corner rays in `src/photoGeometry.js` use the right, up and forward axes, horizontal field of view and aspect of the registered photograph. The wireframe extends 8 metres along the optical axis from each station. Its width and height follow the lens and scan proportions. The wireframes keep the same dimensions as you walk and zoom. The renderer moves to the selected camera with quaternion interpolation, respecting reduced motion. It uses the same full-window canvas throughout. The selected scan sits over its projected rectangle with a dimmed margin of the model visible beyond it. `npm test` checks all four corners and the reprojection of each measured feature for desktop, phone and the Details layout at two crop levels.

## Use the walk

Serve the contents of `dist/` over HTTP. Run `python3 -m http.server 3000 --directory dist` from the extracted project and open [the map](http://localhost:3000/?map=1). WebGL 2 is required. To deploy under /1878/, copy the contents of dist there, including the coast, distance and survey directories and the negative tile coordinates. Serve .bin and .gz as binary data. The loader accepts gzip bytes or transparent decompression. Keep the trailing slash. Deploy the whole directory together.

- M opens the map. Select a place, a numbered landmark or a red dot to go there. Blue markers A through BA open photographs. Their small dots and viewing cones indicate the solved stations. Drag and zoom the map or use Fit town. Switch map year or toggle the reconstruction footprints and street traces independently. T displays the local map and geometry cache count.
- A gold funnel marks the place and direction of a historical camera. Click or tap its frame or rays to move there. P or **Photo funnels** in Settings toggles them. Shift+P opens the comparison associated with the last place you chose. All 54 views are also accessible from the map or Details.
- Use the slider for opacity, or press Model or Photo. Choose Details for measurements, cutaways, other photographs and the split view with a movable seam. Scroll or use + and − to zoom. Drag the image to pan and click the magnification to reset. Show controls places a ring on each measured image position and a cross at the projection of its solved point. Pick a ring or use Inspect a landmark for a close-up. Choose See followed by another view letter to find the same point in that photograph. The URL follows the active photo and selected landmark. The optical treatment is disabled in photo mode to keep the projection linear. Left and right arrows cycle through photos when the slider is unfocused. Escape or Walk returns to the previous walking position. B hides the obstructing west shops. H hides the grocery block. Clear the corresponding checkbox to restore those models and inspect the conflict.
- Spread two fingers to zoom in and pinch them together to zoom out, or use the mouse wheel. Magnification ranges from 0.65× to 5×. Press 0 or tap the magnification to restore the usual field of view in place. The map and photograph viewer keep separate zoom controls.
- Use 1–8 to go to the numbered landmarks. Drag the scene to pan. Dragging right turns the camera left and dragging down tilts it up. Double-tap or double-click visible ground, a boardwalk or the wharf to hop there while keeping the current heading and zoom. Use WASD or the arrow keys for continuous walking. Shift runs. C toggles the photo grain, T the live tile map, H hides controls, [ and ] move the date by a year, F toggles fullscreen where supported and R returns to the university.
- The Settings button holds the evening sounds and their volume, the photo funnels, the photo grain and the live tile map. The walk remembers all but the tile map in this browser. `?ccd=0` opens a link without the grain.
- M also gives direct walking starts at the Occidental Hotel (`?place=pioneer`), Mill and Commercial (`?place=corner`) and on Commercial looking north (`?place=commercial`).
- Use `?place=cherry` and `?place=downhill` for the two ends of Cherry Street.
- Start on Denny Hill with `?place=denny`. Press Shift+P for the Judkins panorama. Open V and W to switch between the adjoining halves of station 2874. Try `?place=denny&photo=V&mark=I6OBUXC5LXDOW` to find the east gable of the Pike cottage in three views. Use `?place=summit` to look uphill from the university.
- Try `?map=1`, `?photo=E`, `?photo=F&split=1`, `?photo=F&mark=TFOIDYVQBR5TI` (west dockhouse peak), `?stop=6&tiles=1` or `?stop=8`. The debug switch exposes window.study.

## The distant landscape

Start at [Denny Hill](http://127.0.0.1:3000/?place=denny) for the university and Mount Rainier together. [Mount Rainier](http://127.0.0.1:3000/?place=rainier) faces the summit. [Elliott Bay](http://127.0.0.1:3000/?place=sound) faces the water from the end of the wharf. Start the guide there to return to the mill. Both views are available from the map.

The terrain is in the same city grid as the cameras, in metres with a 32.5° rotation. The regional grid uses an azimuthal equidistant projection about the university. The outer relief extends to about 178 km, with a simple effective Earth radius of 7,350 km to approximate curvature and ordinary atmospheric refraction. The backdrop renders through the active camera, including zoom and shift in photo mode. Its separate depth pass preserves the precision of the town geometry. The two relief grids and the sky texture load once. Street detail still streams independently.

Mount Rainier lies about 94 km away on a bearing of roughly 152.5° from Denny Hill. The Viewfinder project owner reports that Mount Rainier was hand-drawn onto the negative of the Judkins panorama (U). The solved camera places the actual summit about 17% of the image width beyond the right edge. The reconstruction preserves the scan and excludes the drawn summit from the camera fit. In W the projected summit lies about one quarter of the way across the image. Visibility changes with the weather. The walk uses a clear break below a cool evening sky throughout.

The region is based on modern [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), with much of the low industrial fill and the modern piers around Elliott Bay removed. Near the town the modern relief is bent to pass through the heights circled at the street crossings on the Sanborn sheets of 1893 and, where those have none, of [1888](https://www.loc.gov/item/sanborn09315_002/). They are listed under `outskirts` in `grades.json`. On First Hill the sheets of 1893 agree with today's ground to a few feet. Those of 1888 are often rounded to tens. Denny Hill was sluiced away after 1898, so the numbers are all that is left of its northern summit, 231 feet at Fourth and Blanchard. The 1893 survey comes after fifteen years of street work, and some crossings had been cut or filled by then. East of Fifth the walkable surface takes the same heights, except from Union to Pine, where two plates of 1882 show the ground (see below). The campus and the photographed blocks keep the grades fitted to their pictures.

Front Street from Madison to Pine stands up to 7 m higher than in the first model. AY, the Peterson view of 1878, and the heights printed in 1888 and 1893 agree on it. The change is listed under `front_street` in `grades.json`.

The shore north of Seneca follows the high-water line of the 1884 and 1888 sheets. The narrow beach and the clay bluff behind it are generalised. The tidal flats, vegetation, snow cover and fog remain estimates. The ground within 150 m of any building or street can be walked (see [The limits of the walk](#the-limits-of-the-walk)). The sky uses cloud luminance from the CC0 [Belfast Sunset (Pure Sky)](https://polyhaven.com/a/belfast_sunset_puresky) panorama with custom blue-hour lighting. The sky is illustrative. See [source credits](public/distance/credits.txt).

Streets and cleared land beyond the surveyed streets come from Glover's print of 1878, with street lines from the later sheets. They are listed in `glover/ground_town.json`. A street appears there only if the print draws it as opened. Columbia ends at Fifth, because S (summer of 1878) looks straight up it and shows stumps and brush above that corner. The railway from the Pike Street bunkers to Lake Union follows three maps. The print labels it "S.C. & T.R.W." and draws it from Pike round into the woods past Pine. The 1893 Sanborn sheet shows the trestle of the electric street railway between Eighth and Ninth, which [was built on the lots of the old coal road](https://www.historylink.org/File/7303). It lies about 12 m from the middle of today's Westlake Avenue. From Depot Street, now Denny Way, the line keeps to Rollin, now Westlake, and ends at the lake shore of the 1888 sheet. Between Pine and Eighth no map gives its place to better than about 15 m, and the model keeps to the floor of the valley. [Mackintosh's map of 1874](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/12708/), drawn while the line ran, confirms its two ends but is too small to measure.

Lake Union, Lake Washington and Green Lake are in `lakes.py`, with their shores and levels in `grades.json`. The shore of Lake Union is traced from the Baist atlas of 1908, which draws it under the later fill. The south end follows the Sanborn sheets of 1888 and 1893. It lay about 200 m south of today's. [Lake Washington stood 8.8 feet higher](https://en.wikipedia.org/wiki/Montlake_Cut) until 1916. Green Lake was [lowered by 7 feet in 1911](https://en.wikipedia.org/wiki/Green_Lake_(Seattle)). Both of these have their modern outlines, and Green Lake its modern level too, so it is too small here. The railway ends on a landing in Lake Union. [HistoryLink](https://www.historylink.org/File/5412) says that the coal was loaded from a dock there. Its form here is a guess, as are the bin, the scow with its derrick, the siding and the turntable on it. One can walk out on it. The logs and boards beside the track follow [a photograph of December 1871](https://www.historylink.org/File/5412).

The walk keeps the rails in Pike Street because the print of 1878 draws them, but they are in doubt. V, taken between 1877 and July 1879, shows the street between Second and Third with no rails or ties. Uprooted stumps and logs lie there, on a straight pale strip 1 to 3 m from the line of the model. It may be the old bed. `debris` in `glover/ground_yards.json` puts six stumps, eight logs and two wheels where V shows them, clear of the rails and the walks. Three logs that lie on the line of the rails are left out. V ends about 45 m east of Second, and nothing is drawn beyond. HistoryLink says that the company gave up the route in 1878, when the Seattle & Walla Walla reached Newcastle. So the rails were gone when V was taken, and we do not know whether that was before the summer of 1878. The rails keep to its bed all the way, between the houses that the print draws on both sides at Pine.

`foliage.py` plants the land that no photograph shows. None of its plants is evidence. The print suggests the pattern: rows of small round trees around the houses, tall firs left standing among the lots, brush on the bluff, and unbroken forest from about Tenth eastward and north of Cedar. Stumps, felled trunks and dead firs follow Peterson's view No. 1 of 1878 and a view of the shore from about 1881. Firs stand on the bluff north of Pike as in the Peterson view of about 1876. Nothing is planted in a street, against a wall or between a camera and a point measured in its photograph. The firs behind First Hill are held below the skyline of Peterson's panorama. Two slopes of the hill, south of James above Sixth and around Marion and Columbia above Sixth, are bare logged land with stumps, trunks and brush, as the photographs of about 1880 show them.

`yards.py` draws the land between the houses from `glover/ground_yards.json`: plank walks beyond the surveyed streets, worn earth, brush and burnt ground, and more plants. Every row names its photograph. S, F and AY of 1878 and V and W come first. The two plates of 1882 fill the ground that no earlier view covers, and their young firs are drawn smaller, at the size of four years earlier. For a wood or an orchard the photograph gives the outline and the kind of plant. The place of each trunk is a guess. The round tree on Front stands where the sightlines of AY and W cross. The distance of the old firs over the north bank comes from AY alone and is an estimate.

`trees.py` then tests every tree against F, S, V, W and G, the five photographs that look over the town. `trees.json` outlines the dark masses of foliage in each. A tree that would stand before a wall, a roof or the sky in one of them is made lower, or left out. This applies to the hand-placed trees as well. About one tree in nine is left out for this reason and as many are lowered. Run it after `town.py` when houses or plants have moved, then run `town.py` again.

No crown grows into a house. `clear()` in `trees.py` measures the room between a trunk and the nearest wall. Beside a house a tree is narrower or lower, and it is left out if less than a quarter of it would remain. `npm test` checks every footprint.

Trees far from the walk are drawn as crossed planes. Those within 50 m of the eye stand solid.

Two orchards follow the print directly. It fills the block between Third and Fourth south of James with rows of fruit trees, and T shows round crowns in rows there. At Fifth and Cherry it draws small trees along two sides of a block. The photographs show only low growth there, so these are young trees.

### Where the photographs and the print disagree

Of the 964 buildings that we count on the print, 957 stand in the walk. They share 928 buildings of the model, because the print often draws a wing or a neighbour as a house of its own. Seven are left out: C184, N89, H169, H170 and H197 to H199. Photographs of 1878 show their ground without them, and their records in `glover/` say which. `npm test` prints these numbers and fails if a building of the print is left out without a reason.

J148 and J149, two stores at the foot of Commercial, and J174, a house on its east side, were left out until now. W has none of them, but trees and nearer roofs hide most of that ground. W also shows open bay where the print and AQ have the sash works (S423, S2171), so W is older than the works, and the photograph says nothing of the ground as Glover drew it. The print stands, and the three are built as S2140, S2141 and S2142. AS shows bare planking there in October 1880, so the photographs of 1880 and later hide them.

A second pass over the whole print, with every counted building marked, added eight to the first count. Three of those already stood in the model.

A [newspaper notice of Glover’s sketch](https://pauldorpat.com/2009/10/13/another-edge-clipping-1878/) gives it “more than 1,200 buildings”. The count here takes a house and its wings as one building. Counted by separate roofed blocks, with each wing, addition and shed by itself, the same buildings come to 1,202. The notice may have counted that way. We have found no list of the buildings of 1878 to prove it.

C184 is a small tower on the wharf at Columbia. S shows the whole of that shore and no tower. The model had it as S1708 while S was thought to be of 1880 or 1881.

A photograph overrules the print only when it was taken in 1878, and only for the ground it shows. Three buildings stand where a photograph of another date shows open ground. AR (1865–81) is older than the views W and Z. B is dated 1877 or later and AP about 1880. So S1068, S1069 and S1676 follow the print, and the 1884 map where it shows them. AP, AR and B look past them. A fourth, S823, is gone: the shed that the print draws there is S272, which G shows.

S1717, a shed on Front at Spring, is moved. Peterson’s view of 1878 and AC show bare roadway where the print draws it. Trees hide the next 30 m to the south in both, so it stands behind them, about 15 m from its place on the print.

The same rule leaves out S251, S252, S275 and S277, below. The print draws a house near S275, but not the other three.

Peterson’s view of 1878 and F, of June 1878, were searched for buildings that the model lacked. F had none. Peterson’s view had three small sheds on the shore that Glover leaves out: S1718, S1719 and S1734. It also moved S801, S803–S806 and S814, up to 15 m, from their places on the print.

The houses away from the photographed streets were tested against every camera in the set. A line of sight reached 159 of those that rested on the print, and 142 of these were large enough in a photograph to look at. Twenty-nine could be told for certain or nearly so, and now follow the photograph in shape, place or both. So does S1532, which touches one of them. Trees, blur, nearer roofs, or a choice between two buildings leave the others as the print has them. S1344 had been claimed for photographs that show another house, so it is back on the print. S459 and S469 had been drawn from the gables of S865 and S1012. They are now the low house and the shed that the print draws there.

Two buildings in T that had matched nothing were found later. The dark gable beside S1533 is the warehouse S1528, which stood 18 m too far west. The small white house above Seventh is S1388, moved 11 m north.

S241, S242 and S243 were early guesses at gables in R. That photograph, of January 1880, shows bare snow at S241 and nothing in front of the bay-window house at S243. The print and the map of 1884 show nothing there either, so both are gone. S242 is now the house that the print draws at Fourth and Cherry, on the outline of 1884. R, T and AL show it there with one storey and an attic, where the print gives it two.

F, of June 1878, shows a fence, a garden or grass where the print puts S882, S883, S1354 and S1355. A place read from the print can be 12 m out, and trees and roofs hide ground that near. So the four stay. S883 stands farther up the slope, where F shows a small gable, and S882 behind the fence, where V shows a roof.

Of the 778 houses in `houses/`, 402 rest on the print alone for their shape. Their doors, windows and heights are guesses, and each record says which.

### The numbers on the print

The legend of the print names 18 buildings and places by number and two by letter. The numbers were read again on the print itself.

| Number | Name in the legend | Building |
| --- | --- | --- |
| 1 | Congregational Church | S002 |
| 2 | Methodist Church | S001 |
| 3 | Presbyterian Church | S012 |
| 4 | Episcopal Methodist Church | S218 |
| 5 | Baptist Church | S219 |
| 6 | Episcopal Church | S1046 |
| 7 | Catholic Church | S306 |
| 8 | Court House | S1048 |
| 9 | University | S370 |
| 10 | High School | S000 |
| 11 | Public schools | S050, S691, S1353 |
| 12 | Masonic Hall | S500 |
| 13 | Odd Fellows’ Hall | S076 |
| 14 | Y.M.C.A. rooms | S064 |
| 15 | Fire engine house | S1026 |
| 16 | Council Chamber | not found |
| 17 | Gas works | S450 |
| 18–20 | Lake Union, Lake Washington, Cascade Mountains | |
| A | Puget Sound Business College | S082 |
| B | Seattle and Walla Walla Railroad | the yard at King Street |

We could not find a 16 on this copy of the print. A blot covers Second near James, where the number may have been. No building carries the name of the Council Chamber until another copy settles it.

### Ships and trains

`bay.py` builds the ships of the walk and the cars that stand without an engine. Two of the ships are in W: a large ship at the end of the coal trestle and a bark near Seneca. Both show in W as well. All others come from the print: two ships at the Pike Street coal wharf, one off it and one at anchor, a schooner at the end of the southern wharf, three in a row along the wharf of Harrington and Smith, small steamers at Yesler’s wharf and south of the slip and another in the bay, two sternwheelers, two sloops under sail, and a side-wheeler lettered J. B. Libby. The print stretches the bay: the head of the coal trestle lies about 500 m beyond its place in W. Vessels in open water are placed by the shift of the wharf heads around them, which leaves 50 m or more of doubt. The hulls and rigging at the wharves are drawn for a walker beside them, and the schooners share the drawing of the one at Yesler’s mill. The print also draws a coal train on the high track, a passenger train on the first trestle, small coal cars with roofs on the wharf at Pike, and a train on the lake railway near Pike and Fifth. The cars with roofs stand at the very end of the wharf here, a little farther out than on the print, to leave the bunker free for the cars on the rope. Glover used such things as signs of trade. Their places are his, and their build is typical of the time. The three trains with engines are no longer baked. They stand where the print has them until someone [drives them away](#drive-the-engines). No photograph except W shows any of them, so the photo views hide them. Every vessel floats at the tide of the model. `npm test` checks that each lies clear of the wharves and of the others.

### Two plates from Denny Hill, 1882

Carleton Watkins took two adjoining plates from one spot on Denny Hill in 1882. One looks [east over Pike and Union](https://pauldorpat.com/2016/11/26/seattle-now-then-a-room-with-a-view-atop-the-wac-roof/first-capitol-ridge-early-fm-denny-h-web/) to the woods. The other, his [No. 5223](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1087), looks southeast to the university. They are not in our set. Between them they show most of the ground from Third to Ninth, where many houses rested on the print alone.

`python3 fit_hill.py` places the camera. It solves one position for both plates and a stereo card of No. 5223, from 18 points that other photographs had fixed and 17 details that the two plates share. The camera stands at x −166.2, y 576.9, z 28.9, within about 1, 5 and 1 m. The right plate looks along azimuth −72.0° with a focal length of 2019 px at 1600 px wide, the left along −39.1° with 1928 px. The points fall 4.7 px (rms) from their picks. Six points left out in turn, eight times over, fall 5.6 px away.

Two false controls were run the same way. Shuffled points miss by 170 to 220 px. The mirrored town is the harder test. The hillside is nearly a plane, and a mirrored plane looks much the same from below, so half of its points come within 8 px with the camera under the ground. But the university cupola and the tower of the hospital, which stand clear of the slope, then miss by 125 and 68 px. The rms is 40 px, and 131 px for points left out.

The plates correct 45 houses in `houses/hill.json` and two in `houses/campus.json`. The first 34 moved by 13 m in the middle case. S1209 moved only to make room. The feet of about 20 of them were then found to stand on outlines of the 1888 map, mostly within 15 px, though the map had no part in the camera. Matching a roof to a house of the print is a judgement, and S1235, S1236, S1246, S1248 and S1259 are the weakest. None of our other photographs shows them.

A second pass compared the houses that seemed to stand on bare ground with every roof in the plates that no record used, and with the outlines of 1888. North of University the print is off by 27 m (rms) from the houses that photographs place. Within about twice that, ten of these houses have a match: S1205, S1211, S1235, S1237, S1240, S1241, S1245, S1246, S1249 and S1259. S1216 is now the whole group of the print, a white block with two low additions. S1263, S1283, S1284 and S1285 took their form from the plates. Beyond Seventh the lots of 1888 fall about 10 to 20 px left of the roofs, or 4 to 8 m, so the map decides the place there. S1209, S1250–S1254 and S1264 still have nothing to show for them. They stay, since a plate of 1882 cannot say that they were not there in 1878. A plate of 1882 cannot tell how a house looked in 1878, so each record says that its form then is a guess. Where a plate shows bare ground or brush at a house of the print, the house stays and its record says so. Houses that only the plates show are left out.

A third pass set S1256, S1280 and S1360 on their roofs in the plates and on the outlines of 1888 beside them. S1282 now stands east of S1281, as in the print, on a shed of 1888. The light roof of S1360 may also be in F, of June 1878. The number and the order of the houses were then compared with the print block by block from Fifth to Ninth and from Union to Jefferson. The counts agree, except where a photograph moved a house over a street and its record says so. S1238 and S1239 still stand west of S1240 and S1241, though Glover draws them east. The plates show only bushes at both places. The plates also show about fourteen houses that no record uses. No view of 1878 has them, so they stay out. X shows two houses high in the woods, at u 357–385 and 397–418, that no record explains. Their roofs would stand about 4 m too high over the nearest modelled houses.

The ground between Fourth and Seventh, from Union to Pine, stood 2 to 5 m above the heights printed in 1888. The streets were cut later. The levels are under `east_of_fourth` in `grades.json`, and those farther east under `outskirts`. The lane off Pike and its board fences come from the plates too, and may be later than 1878.

The slope up to Ninth was stumps, brush and fallen trunks, with no living fir between Pine and Seneca. The forest front stood about 450 to 550 m east of our origin. The clearing in `glover/ground_town.json` now reaches x 445. In 1878 it may have been smaller.

### Older estimates checked against the photographs

Fourteen early sites below Pike and at University stood on guessed depths. Drawn over V, W, X, Y and Z, nine had nothing to show for them. S282, S283 and S292 stood on open field, S280 matched no roof, S329 and S335 repeated S851 and S828, and S332–S334 were roofs further off. They are gone. S281, S284, S285, S286 and S330 are rebuilt from the photographs in `houses/campus.json`.

The hill was then tested in the same way from F, S, V and W, strip by strip. The town was drawn from the camera of each photograph and compared with it roof by roof. Thirty-nine of the first estimates were wrong. The house that the photograph shows now stands in place of 35 of them. The other four, S321, S471, S472 and S488, matched nothing and are gone. S244 and S268 are review sites now: the photographs nearest 1878 show open ground there.

The first model had a false ridge between Third and Fifth south of James. At Fourth and Jefferson it stood 12 m above the 80 ft printed there in 1888. T gives an independent check. On the lower slope the gable of S1329 falls on the white gable in T without being moved, where before it stood 8 m too high, and the courthouse meets its own foot. `jefferson` in `grades.json` lowers the ground.

The same ridge ran on to Mill at Fifth, 8 m above the 115 ft printed there in 1893. The printed heights on all sides lie on one even slope, and no photograph or paper speaks of a cut. `mill_at_fifth` lowers the ground to them and keeps the yard of S449, which K shows. K looks up the street and gives only an upper limit below that yard. At Fourth and James the lots keep the ground that the photographs of the Baptist church and the Terry home show. The road lies 4 m below them, see `James from Second to Fourth`.

K also shows a tall blank white wall north of Mill, at u 180–208, with a low part beside it. Glover draws one house here in two tiers with blank walls, S1339. K gives its direction, width and height, about 9 m to the eaves. The distance follows the print.

East of the campus the ground stood up to 8 m above the edge of the campus mesh, in a bank along x 109 from Seneca to Union. No source has such a bank. `town.py` now starts from that edge. Two rays to white gables in Watkins’ plates of 1882, which had struck the bank, then reach two lots of the 1888 map. They are S1240 and S1241. After a change to these heights run `python3 farfield.py` and `python3 beacon.py` as well, since the relief beyond the town starts from its edge.

**Trinity church and the courthouse.** A photograph of the 1870s shows Trinity church, S1046, as a plain nave with its gable and steps toward the bay, and three arched windows on the side toward Jefferson. `python3 fit_quay.py trinity` solves the camera and the church together to 2 pixels in 1,200. A man at the door sets the width at 7.0 to 7.3 m. T and J both show this gable from the west, and together they fix its place. The bell tower beside it is a separate record, S2022. A picture of a two-storey courthouse with a tower, often dated 1876, is of a later building. T, of 1880 or later, still shows a low hipped house on the site, number 8 on Glover’s key. AU, of 1882, shows the tall one, and the 1884 plan has its tower. S1048 stays low.

**James and Mill.** A [view west from James](https://digitalcollections.lib.washington.edu/digital/collection/prosch_washington/id/231), about 1878, looks past the gallery of the Occidental Hotel to the shops beside S104. The best camera with its eye above the street leaves about 6 pixels in a picture 768 wide and is not proven. The hotel, S389 and S104 agree with it. The hotel hides S095, and S143 is out of the picture. It shows one long roof along Mill beside S389, where E, of January 1878, has a second small gable. The gallery may have run 8 to 11 m farther east. Neither was changed.

**Down Fourth from the University.** [Moore’s stereo](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/133), about 1874, was not solved. With the eye on the roof of the University, Fourth falls 150 pixels from its place in a picture 768 wide. It agrees with the gable, the lean-to and the porch of S375. S381 was not yet there, and S884 had no mansard.

East of Fifth the first model was up to 9 m too low. The modern relief there has the cut of Interstate 5 in it. `farfield.py` now fills the cut with a surface through the printed heights, and the two agree to about 0.6 m. Photographs of about 1880 put the brow of First Hill higher than the printed crossings, by 2 to 6 m between James and Jefferson and about 3 m between Marion and Columbia. The levels are the feet of houses there, listed as `photographs` under `outskirts` in `grades.json`. Between Madison and Marion the brow is set by the skyline in five photographs and now reaches 18 to 20 m, 1 to 3 m higher than before. It hides fourteen houses of the print from the wharves.

Second Avenue from Spring to Union was up to 5 m too high. The heights circled in 1888 agree with the feet of the houses and fences in V, W and AY. `second_avenue` in `grades.json` sets the ground by those heights. `third_avenue` raises two slopes that F and S show 1 to 3 m higher.

Third from Spring to University, and the Horton lot east of it, stood 2 to 5 m too low. They are part of the older baked campus. The map of 1888 prints 126 to 130 ft at Seneca and 120 ft at University. V and X, before 1880, show the street 2 to 3 m above that map from University to Union, so Third was cut down there later. The model keeps the older height. `campus.py` raises that ground with everything on it, from the heights under `horton_lot` in `grades.json`. The Horton roof was already in place, so its walls are now 3 m shorter. V, U and Y show the eaves near -5.5 and the foot near -12.3. The nine tall bare trees of the older model around that house are gone, because V and AY show its walls without them. North of University, `Spring to Union` under `third_avenue` gives the heights of the street and the lots beside it.

F and V fix a tall square house (S862) on the south-west corner of Third and Spring: the sight lines of its north-west eave meet within 0.1 m. The model had put that picture on S878, which stands behind it in the same line. The small white gable before it in F is S863, not a separate house behind Third. S458 goes to the place where the print and the plan of 1884 have it, below Fourth. The ground of these lots rises 3 to 5 m to meet the feet of both houses, see `Third below Spring` in `grades.json`.

Along Fourth the ground was up to 6 m higher from Marion to James, which buried the doors of S215 and its neighbours. S and AL show the feet of S215, S494 and S1024 1 to 3 m lower, close to the printed heights, and `Fourth from Marion to Cherry` in `grades.json` now sets that ground.

Twenty-one crossings still differed from the heights printed in 1888 and 1893 by 2 to 6 m. Each was tested by itself against the photographs. Two printed numbers had been misread or replaced: Fourth and James is 100 ft, not 106, and at (-81, -878) the map of 1888 prints 40 ft where that of 1893 has 47.

* **James was wrong.** J, of September 1881, shows the road in a cutting, with the fences of the lots on banks above it. The crossing of Second is at -43.9 (error 0.3 m) and that of Third at about -34 (0.8 m), as printed in 1888. The model stood 2.7 and 4 m too high. At Fourth J allows -24.5 to -20, and the model now has -20.5, 4 m above the printed height. `James from Second to Fourth` in `grades.json` lowers the road and keeps the lots. No photograph shows whether the whole cutting was there in 1878. The ordinances for James are of 1883 and 1884, but J is older.
* **On Third the maps are later than the photographs.** The plank crossings in U put Third at Union and at Pike at -17.3 and -17.5 (0.5 m), and U is of 1884 to 1888. V and X show the same level at Union and University before 1880. So Third was cut there after U. The list of the city's street works has no entry for Third north of Mill before 1890. At Marion a fence in T, on the west side south of the crossing, agrees with the model within 0.3 m if it stands on the lot line. The roadway at Marion and at Cherry is hidden.
* **On Second** the plank walk at Columbia in S (summer 1878) is at -40.3 (1 m), so the 60 ft printed later is a fill. At Madison and Spring the fences on the east side in F (June 1878) stand on the ground of the model within 0.5 m. The printed heights there would lift the road to the foot of those fences, or above it. The city listed works on Second from Mill to Pine in 1882.
* **On Fourth** the fence between Spring and Madison in F agrees with the model within 1 m, if it stands on the west lot line. At Marion only the lots are fixed, by S470 and S431, and the model lies within 1 m of the even slope between Madison and Columbia. The city listed works on Fourth from Seneca to Mill in 1883 and 1884. At Union a fence in U gives -13 to -15. The model has -13.0, the map -16.9.
* **Pike east of Third** follows two plates of 1882, good to 1 to 1.5 m. An ordinance of 1883 orders grading on Pike.
* **At Second and Pine** the walk and the fence in G and AC (1878 to 1883) put the north side of Pine at about -4.3, where the model has -5 and the map -9. Trees hide the crossing at Third, but the same fence and the feet of three houses lead up to it.
* **Mill at the hotel** is low in L of 1874 and still low in J of September 1881. The 30 ft printed in 1888 would reach the balcony of the hotel, so Mill was probably raised after J.
* **At (-81, -878)** no photograph shows the ground. The model lies 0.7 m under the height of 1888 and stays.

The list of the city's works is in the [Local Improvement District Records](https://archiveswest.orbiscascade.org/ark:80444/xv86859). It gives titles and dates, not depths. Madison (1882 to 1884), Union from Third to Eighth (1882), Spring, Cherry and Columbia (1883) are in it too. Only some entries say grading. Front Street was [graded earlier, in 1876 and 1877](https://www.historylink.org/File/10229), and the town of 1878 has that grade.

The streets were also searched for slopes above 25 in 100. James west of Second had a ridge of 1 to 3 m in the roadway, and on Third the shelves of S429 and S430 cut 4 m into the street. No source has either, and both are gone. Most of the rest are banks at the edge of a street under a house whose foot is measured, and the hillside of Denny Hill. Three more places had cross slopes in the road that no source has: Third beside S429 and S430, and the ends of Second, Third and Fourth at James, with up to 49 in 100. `street_ends` in `grades.json` now keeps the middle of each street near its height and lays the roadway even across, at 3 to 20 in 100. The banks stand beside the road, as J shows them on James. The cross slopes are guesses.

`python3 slopes.py` draws that search as a map of the slope of the ground, `build/slopes.png`, with the printed heights beside the model's at each crossing, and lists the steepest stretch and the largest change of grade of each street. `--before HEAD` sets the last commit beside it. The map showed two false banks across Columbia and Cherry, just east of Third and again east of Fourth, 25 to 30 in 100 in the roadway.

**Columbia** was graded by 1878. In S, of that summer, the edge of its north boardwalk climbs in one straight line from Front into the second block. Ten picks along it lie within 0.8 m of a slope of 12 in 100, and the crossing at Third reads the 86 ft printed there. The roadway now climbs evenly, 11 in 100 to Third and 14 in 100 past Fourth, and is nearly level for the last 40 m to Fifth. Above Third only the printed heights carry the line. The works listed for Columbia in 1883 are therefore not its first grading. **Cherry** follows R, of January 1880, and the boardwalk in T, which climbs in one line of 14.6 in 100 from Third to beyond Fifth. Whether that work was complete in 1878 is not known. Both are under `cross_streets` in `grades.json`.

Marion, Madison and Spring still climb in steps, up to 28 in 100. The city listed the grading of Madison and Spring only in 1882 to 1884, and no photograph of 1878 found so far shows an even roadway on any of the three, so they keep the ground of the lots.

The top of Denny Hill was 5 to 12 m too low on its east side. G and AC look at the hill from two places, and one surface now meets the outline in both to about 1.5 m. `hilltop.py` adds it to the ground, from `summit` in `grades.json`. The heights printed in 1893 at three crossings beside the summit lie 5 to 6 m below it. Those streets had probably been cut down by then. The ridge from Virginia to Blanchard was 3 to 7 m too low. AC and a view from the water of about 1881 show its outline from two places 250 m apart, and one surface now meets both to about 2 m. The feet of three houses in Watkins 5226 agree. The street at Third and Lenora, printed in 1893, lies 4 m below it.

The knoll on Front at Lenora was 4 to 10 m too low. The octagonal house and its neighbours stand on it against the sky in H, in AC and in Peterson’s view of 1878. The map of 1893 prints 201 ft on the lots there, and draws a bank and stairs down to Front, so the street had been cut into the hill. The older height, 130 ft, is on the map of 1888. The model has the lots of the photographs and the street of 1888.

The heights of 1893 also disagree with the model at six other points. Four of them, near (-208, 543), (-111, 570), (-19, 599) and (-112, 444), are 5 to 6 m below ground that G and AC show against the sky or under the feet of houses. Those streets were cut later, and the hill keeps its height. Two, near (-563, 697) and (-751, 1342), are the decks of streets and railways built over the beach after 1878. The beach stays low.

G also shows the trees that the loggers left on the hill, tall firs with bare stems and dead trunks. `firs.json` traces 62 of them, and `foliage.py` sets each where its sightline meets the hill. Eleven of these, over Front and Pine, are not planted: AY, taken in the summer of 1878, has open sky there. AC, taken later, shows most of them gone.

The ground between Second and Third at Union was about 3 m too high. V and X agree with the 100 and 114 ft printed at its corners in 1888. `below_union` in `grades.json` lowers it. West of Second the feet of the fences along Union, and of the brick house S261, stand 1 to 2 m lower still in V and W. `Union below Second` sets that ground.

S275, the hipped house on Second above Pine, is a later house too. Z and AA measure it. Peterson’s view of 1878, G and AC show a bare fenced slope there.

S251, S252 and S277 were built after 1878. Z (1878–83) shows and measures all three. Peterson’s view of 1878 does not: matched to AY within a pixel, it has a gabled house, a shed and orchard at S251, open sky at S252’s roof and open slope at S277. V, X, G and the print agree. They are review sites now, like the stable R230, and their survey points stay as references.

### Belltown in three later views

`fit_belltown.py` finds the cameras of three views, together with the houses in them. [Watkins 5227](https://pauldorpat.com/2013/09/20/seattle-now-then-rowes-row-at-1st-and-bell) of 1882 looks north-west from the knoll at Lenora. [Watkins 5226](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1160) of 1882 looks north from the brow of Denny Hill. The [third](https://digitalcollections.lib.washington.edu/digital/collection/hester/id/121) was taken from the water in about 1881, from the same wharf as AQ. The middle of it is now BB, by `fit_pike.py`; the other two stay outside our set. Its picks fit to 0.4 px of 769. A house left out of the fit falls 1 to 8 px from its roof, 3 px on average, which is about 4 m on the ground. In 5227 it falls 4 to 22 px of 1400 away. A mirrored picture fits none of the three. Watkins 5226 rests on six houses and is the weakest: a left-out house falls 6 to 14 px of 768 away.

The slope below Front is logged and bare in all three. How much of it was cut by 1878 is not known, so the firs of the print stay. Houses that stand only in these views were left out as later: the hall at Battery, a second square house on Blanchard, a two storey house at Front south of the octagon, five houses on the east side of Second from Virginia to Blanchard, and most of the block east of Front between Blanchard and Bell. No view shows the houses above Second north of Bell. Their records say so.

### Peterson's view of 1878 north of Pine

`python3 fit_hill.py north` places one more plate of 1882, Watkins 5219, which adjoins the left plate on the north. It shares 13 details with that plate. At the same spot it looks along azimuth −7.6° with a focal length of 1851 px at 1500 px wide. The details fall 1.5 px from their picks, 1.8 px when left out, and at least 58 px when shuffled. All of them lie in one narrow strip at its right edge. No house of the model stands in its field, so it settles nothing about the houses of the print. S696 and S697 lie outside it on the left.

Peterson's AY is the only photograph dated to 1878 that reaches this ground. A large print of it and an enlargement of Denny Hill, both in [Paul Dorpat's article](https://pauldorpat.com/2009/10/13/another-edge-clipping-1878/), are matched to our scan within 0.1 px in `fit_quay.py`. They change these buildings. G, taken between 1878 and 1883, agrees where it is named.

- S271, the Moore house, was drawn 10 m wide. AY and G both show a gable 6 m wide with an open lean-to on the west.
- S256 is shorter with a longer wing. S258 has lower eaves. S440 is shorter and stands 12 m farther back. AY and G agree on each to about 2 px.
- S2160, a dark shed behind the row on Pine, is new. Its sightlines in AY and G meet within 0.3 px. Of 1,090 false pairs of roofs, 26 pass the same test. S2161, a hut at a fence, is new and less certain.
- S682, a tall house at Front and Pine, is gone. AY shows a fence, brush and a hut there. The view from the water has a house there by about 1881. The print's tall house with a low wing is S800, just south of Pine.
- S683 is possibly a small gabled cottage below Stewart, and S684 possibly a pale roof near it. S687 is moved to an open shed that AY shows.
- AY shows open ground where S680, S685 and S821 were drawn. They now stand on the nearest ground that AY does not show. Those places are guesses.

S677 and S678 are two white gables that stand close together. The larger, on the right, is S677: its sightlines in AY, AC and a sharper copy of the view from the water cross within 12 m of the house on the map of 1888, with an error of about 10 m. The other pairings miss the map by 20 to 65 m. No pairing puts S678 on its lot in all three views, so it stands by the map. Left of x 80 AY reads 2 to 3 px off, because its last survey point is at x 128. The house of William Bell, S628, is 1.8 m higher and now meets its roof in Watkins 5227 within 3 px instead of 21.

The outline of Denny Hill in AY lies 2.0 px above the bare ground of the model on average, from 0.5 px below to 3.4 px above. One pixel is about 0.85 m there. Brush can account for that, so the ground is unchanged. Trees hide the knoll at Lenora from the same test. The large pale wall at AY x 148 to 158, below Pike, is S803. The view from the water shows it too, 7 to 8 m long. The grey roof above both white gables of S273 at AY x 118 to 135 is the house’s own two roofs, seen from the side. In G too the ridges stand about 1.5 m above the tips of the white gables, and nothing taller rises behind them. The model’s ridges lie 2 px low in AY, as the hill does, so the house is unchanged. The long rear part on the map of 1888 is not in these views. A long shed with a white roof stands by the coal railway in the view from the water of about 1881. Its line of sight and the one to S801 in AY do not meet at any place that fits both views, so S801 stays where AY puts it.

Dead trunks and brush make the northern skyline in AY. The generators may not plant a tree above it: `glover/ground_yards.json` holds the line as `skyline`, and `yards.py` and `src/horizon.js` keep the trees below. The tall firs and trunks that do rise above it are placed one by one from the picture. The houses that no photograph found so far shows keep the places of the print and the maps.

### The coal wharf at Pike Street

`coal_wharf.py` builds S698, the wharf of the Seattle Coal and Transportation Company. [Peterson's view of about 1876](https://pauldorpat.com/peterson-pike-wharf-c76web/), which is our [B](http://127.0.0.1:3000/?photo=B&outline=S698), shows a low deck on piles, a trestle above it for the coal cars, a long bunker at the outer end and part of the incline. It is placed by B and [BB](http://127.0.0.1:3000/?photo=BB&outline=S698), as described below. The accounts of its end differ: [PCAD](https://pcad.lib.washington.edu/building/20069) has shipworm bring it down in 1877, and [Paul Dorpat](https://pauldorpat.com/2010/07/18/seattle-now-then-pike-pier/) has it abandoned in 1878. The print draws it whole, so it stands in the model. The print also ends the wharf in an arm to the north. No photograph shows the arm: the bunker would hide it in B, and BB cuts it off. Its 36 m are an estimate.

The print leads the track across Front just north of the large false front, S803, and draws its rails on down Pike. The model does the same. The rails on Pike belong to the walk of 1878 only, since the line was given up soon after. Both the track and the deck below it can be walked.

No second photograph of the bunker standing turned up. The [Curtis copy at UW](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/132) and Dorpat's [detail of the incline](https://pauldorpat.com/pike-hillclimb-ca1877-web-3/) are both B again. [BB](http://127.0.0.1:3000/?photo=BB&outline=S698) shows the bare piles about 1881, from the King Street wharf that replaced this one. `python3 fit_pike.py` writes its camera from `fit_belltown.py`. The scan is [Dorpat's sharper detail](https://pauldorpat.com/pikepier-ruins-c1881-web-2/) of [the whole picture](https://digitalcollections.lib.washington.edu/digital/collection/hester/id/121), turned about the camera to bring the axis of the lens to its middle. Its 30 roof marks also guided the camera, so their errors are no independent test. Nor is the date more than "about 1881": the viewer files it under 1880 to 1882.

`python3 fit_pike.py wharf` fits one straight wharf to both pictures: 15 bents of the trestle, its track and its deck in B, and the heads of the piles in BB. It assumes even bays, a level deck and a straight line in plan from Front to the foot of the incline.

| | Fit | Spread |
| --- | --- | --- |
| Foot of the incline | (-439.0, 281.6) | 3 m along the wharf, 10 m across |
| Outer end of the bunker | (-611.5, 290.6), 173 m out | |
| Bunker | 45 m long | |
| Bearing toward the bay | 240°, west-southwest | 3° |
| Bay of the trestle | 6.73 m | 0.15 m |
| Track, low deck | -41.20, -48.45 | 0.2 m |

The place across the line is the weak part. B alone hardly fixes it. It rests on BB, where the piles end left of the pale house S809, and on taking that end for the last pile of the deck in B. The model used to follow the print, with a wharf 268 m long, farther north and turned 15° more to the west. Now the print gives only the crossing of Front and the arm.

B shows the incline from its right edge down into the trees, at a slope of 0.45. At that edge it is as high as Front, so the model runs a level trestle from Front to there. [AY](http://127.0.0.1:3000/?photo=AY) of 1878 disagrees: in [the largest print of it](https://pauldorpat.com/2009/10/13/another-edge-clipping-1878/) a short sloping piece on bents stands about 20 m nearer to Front. It may be a different structure, or a later one. This is open.

The sand under the wharf comes from the same two pictures. In both, the piles can be followed to where they enter it, and the line of the wharf turns those points into heights. B and BB agree within 1 m except at the last pile, where logs lie on the sand in B:

| Metres from the foot of the incline | 31 | 39 | 44 | 52 | 61 | 67 |
| --- | --- | --- | --- | --- | --- | --- |
| Sand above the tide in B | 2.4 | 1.4 | 1.1 | 0.9 | 0.0 | -0.6 |
| Sand above the tide in BB | 0.8 | 0.6 | 0.3 | 0.0 | -0.1 | -0.3 |

The profile between them is `pike` under `north_shore` in `grades.json`. It only raises the ground, by up to 3 m, and moves the tide line about 45 m out from the high-water line of the maps. The water's edge in both pictures lies about as far out all the way to Union, so the beach fades out over 70 to 80 m on either side instead of ending at the wharf. AY shows water at the foot of the bank there, where the tide was probably higher. `farfield.py` and `union_shore.py` both read the profile. After a change run `python3 farfield.py shore`, then `python3 town.py`.

### The wharves south of Yesler’s

`wharves.py` builds two wharves, the slip between them and the planked ground behind Commercial Street. The print of 1878 draws all of it, with the sheds. The outlines come from the 1884 map, which names the longer one Harrington & Smith’s Wharf. The basin that the map adds south of Washington is later and is left out.

T (about 1880) and AC (about 1881) test the outline. Their sight lines meet the south edge of the southern wharf and its neck within 3 m of the map. They and the print correct it in two places. The slip ran 42 m farther east than in 1884, to the back of the sheds, and Peiser’s view along it of [1881](https://pauldorpat.com/6-harington-crawford-dock-lk-nw-ca-1881-web/) shows the same. The head of the southern wharf stood 6 m farther out. North of S1533 T has water where the print draws planks, as on the map. The fire of July 1879 lies between the two, so 1878 stays open there, and we follow the map. The deck lies about a metre below Yesler’s wharf, at the height of the sheds in T, and the edges in AC agree to about .3 m.

T and AC also show the walls of nine sheds. Most have no windows. A record in `houses/` can say so with `blank`, and name the openings that a picture shows with `openings`. The edge timbers, mooring piles, sawn lumber and stacked wood are of the kind that T, AC and Peiser’s views of 1881 and 1882 show. The two gangways stand where T has them. Heaps of ship’s ballast in T and AC are later than any view of 1878 and are left out. S2100 and S2170 stood on this wharf until the fire or before it, and are described below.

Older and newer views were compared as well:

* E and F of 1878 do not show these wharves. E ends short of them and F faces north.
* W (1877 to 1879) shows three dark roofs of one height in a row on Harrington & Smith’s wharf: S1546, S2100 and a third, S2170. The third fits a shed 17 m long to about 3 pixels. T and AC have lumber or bare deck on the ground of the last two, so the photographs of 1880 and later hide them. The print draws one long shed for all three.
* W also has a gable that faces north near S1550. T puts the ridge of S1550 the other way. In W the peak is at (1375, 497) and the gable is about 35 pixels wide, which is 9 m at that wharf and the width of S1549. It lies 37 pixels west of the gable of S1549 in the model. Only this one sightline sees it, and it may also belong to Yesler’s wharf. The print draws nothing there beyond S1549 and S1550, so no building is added. The pair may have stood otherwise before the fire of 1879.
* AB (1871 to 1877) shows gabled roofs about where S1549, S1550 and S2100 stand. It is too coarse to say more.
* Watkins’ plates of 1882 show the wharves rebuilt after the fire, with ballast and new piles. Nothing in them is older than T, so they changed nothing.
* A (1878 to 1883) looks over the ground of S2100 and has no shed there. That agrees with a date after the fire.

E was also searched for the houses south of Mill that rest on the print alone. All of them lie behind nearer buildings in it. F looks north along the shore and sees none of them. W is too coarse there to tell one small house from the next. Their evidence stays the print.

### The limits of the walk

One can walk wherever something is modelled: First Hill, the streets to Lake Union, Belltown, Beacon Hill, the beach at Marion, and the wharves. The limits are the tide line, the walls of buildings, and 150 m from the nearest building or street. The coal wharf at Pike and the wharves above are open to their ends.

The town has a grid of its own. The bank below Front takes on the colour of that relief over the last sixty metres before y 304, by the same function, `wild` in `src/horizon.js`. Beyond the grid the walk uses the relief of `shore.gz` and the slope of Beacon Hill in `beacon.gz`. `src/outland.js` reads the height from the same triangles that are drawn, and lays a strip of triangles along the edge of the grid so that the two meet. Before that the edge was a ditch, up to 4.4 m deep, that could not be seen from the old limits of the walk. Eight sheds stand on piles over the water and cannot be reached on foot: S478, S481, S810, S1060, S1061, S1076, S1079 and S1080.

On this ground the woods of the relief stand among the houses, so the near and the far view are drawn with one range of depth. `npm test` checks that each district can be reached, that no outlying house can be walked through, that there is no step at the edge, and that the feet stay on the drawn ground.

## Cartography and dating

The 1884 Sanborn edition is the closest year on Viewfinder’s Seattle historical tile layer. Its streets were traced by hand, with the 1888 and 1893 editions available for comparison. Changing the basemap leaves the reconstruction fixed. All three maps postdate the intended scene. The campus interrupts Fourth and Fifth. Front and James meet the second street system at an angle, and Mill runs west to the docks. The street line from the university to the mill includes an inferred path through the grounds and ends by the earlier mill roof. Some eastern and southern segments extend through gaps in the sheets. The street reservation is 66 feet wide. Traffic wear, terrain grades and the extent of the plank walks are estimates. The limits of the walked scene are smaller than the historical sheets.

[Historical maps via bmander.com/seamap](https://bmander.com/seamap) use the template `https://storage.googleapis.com/seatimemap/{year}/{z}/{x}/{y}.png`. The viewer includes the unmodified 512 px overview tiles at z16 for each edition, covering x 10496–10498 and y 22886–22889 in Web Mercator XYZ. The route corridor also includes z17 at x 20993–20996 and y 45772–45778. Zooms 18 and 19 request the same service on demand. The local layers remain underneath if the service is unavailable. See also the [1884 Sanborn volume](https://www.loc.gov/item/sanborn09315_001/) and the [1875 Harris map at Seattle Public Library](https://spl.contentdm.oclc.org/digital/collection/p16118coll2/id/77).

The street picks in trace.py use native tile pixels, measured from (300,70) in tile (10496,22887) at zoom 16. Inverse Web Mercator gives latitudes and longitudes. Local x and y follow the original Blender model's 32.5° rotation about the university peak at 47.60791294304874, −122.33430300313955. The original local metric approximation uses 75,191 m per longitude degree and 111,182 m per latitude degree. Subtract 55 m from Viewfinder elevations. The generator uses (x, y, height) and Three.js uses (x, height, −y). See src/coords.js. Both town.py and the guide use public/survey/streets.json. The 64 m streaming grid only indexes geometry.

## Third Avenue schoolhouse

Press 3, then Shift+P. The camera opens at the schoolhouse in [AB](http://127.0.0.1:3000/?stop=3&photo=AB&mark=ZW57I7YGJU7ZG). Choose **See AD** to look back at the south side and the two entrances from Washington Street. A reversible cutaway hides the intervening blocks in the magnified AD view. The full walk retains them. F, N and V also open on the school when following the west peak. AD predates the walk.

Run `python3 fit_school.py` to reproduce the fit. The 46 hand-measured window centres remain separate from Viewfinder’s measurements. The ridge endpoints (308, 309) and bell cap (338) fix the building in space. Each view’s mean roof residual is subtracted when comparing the window grid to the scan. The viewer and tests retain the original poses and unshifted projections. For the 12 visible windows in AB the RMS difference is 1.15 px at 900 px wide. These are fit residuals on the same observations used to estimate the model.

The clapboard walls measure about 14.35 by 9.11 m. Each long side has two rows of four windows. AB gives the two east pairs. F and AD show three west upper windows. The two dark ground-floor openings on the west are interpreted as doors. Sash divisions, bell detail, attic vent, chimney, steps, paths and paint are estimates. The ground follows the visible low skirt in AB, raised about 4.4 m at the west wall, 2.2 m at the east and 1.2 m along the centre of Third opposite the school. These elevations are interpolated. The walker uses the same terrain triangles and step heights.

The browser version already includes the school. To add the same geometry and schoolyard to the separate corrected campus Blender file, run `SCHOOL_EXPORT=school.json python3 town.py` and then `blender -b Campus-AB.blend --python-exit-code 1 -P school_blender.py -- school.json Campus-School.blend`. The Blender study covers the campus, Horton home and school. The surrounding town is in the web walk.

## The campus cottage in AB

Open `?photo=AB&mark=U2X3HK2ISYIZE` and alternate Photo and Model. The roof peak is Viewfinder control 339, also visible in V, X and Y. The door and both windows are measured from AB alone. The camera rays intersect a plane 7.5 cm outside the existing north wall. These twelve hand picks are separate from the bundle adjustment. The step count, finish and parts of the shadowed side wall remain estimates.

Run `python3 fit_cottage.py` to recover the opening dimensions. The viewer already contains the rebuilt campus. To repeat the edit from the original Horton-Gloaming.blend campus, run `blender -b Horton-Gloaming.blend --python-exit-code 1 -P fit_cottage.py -P src/export_scene.py -- Campus-AB.blend` from the source root, then run `python3 src/bake.py` with NumPy and embreex installed. Then run `python3 campus.py` on a copy of the new grounds.bin to raise Third and the Horton lot. The resulting grounds.bin includes the stairs and the two six-over-six windows. The projection tests compare the final decoded corners against AB at the original 2428 × 1664 resolution.

## The wharves at Seneca Street

[Seneca landing](http://127.0.0.1:3000/?place=seneca) · [North wharf](http://127.0.0.1:3000/?place=northwharf) · [Compare the photographs and map](http://127.0.0.1:3000/Seneca.html)

Look across the water in [B](http://127.0.0.1:3000/?photo=B). The warehouse at left has a broad opening followed by four narrow windows. [AY](http://127.0.0.1:3000/?photo=AY) shows its west gable and the piles below. The roof runs inland about 18.5 m from point 116. [W](http://127.0.0.1:3000/?photo=W) looks back at the long roof from Denny Hill.

[Star Mills · Sources](http://127.0.0.1:3000/Star-Mills-Seneca.html) · [Compare two positions for S380](http://127.0.0.1:3000/Seneca.html#star)

At the right edge of B two freight doors line up below a small hatch. The same gable, with a low lean-to on its bay side, stands above the long roof in AY. The bearings of the two views cross within about 1 m for the peak, the west eave and the lean-to. This puts the mill of 1878 at the foot of Seneca, about 40 m south of pin 112. The [May 14, 1879 report](https://www.loc.gov/resource/sn83045610/1879-05-14/ed-1/?sp=3) describes a move and a large west addition, and pin 112 is the ridge of that later mill. A well-known picture of [Starr’s mill](https://pauldorpat.com/busby-mill-then-mr/) shows it enlarged, so it was not used.

Two [larger prints of AY](https://pauldorpat.com/2009/10/13/another-edge-clipping-1878/) give the rest of the shore in 1878. One continuous deck runs south from the landing to two tall board barns, S819 and S820, with white vents on their ridges. A wall of whole logs carries Front Street above it. A pile driver stands on the deck beside a small white shed, S816, which the first model took for a larger building. S447, the narrow shed by the slip and the long warehouse of the [1884 plan](https://www.loc.gov/item/sanborn09315_001/) are not in AY. The first is now a long wing inland of the mill, on the evidence of one dark line. Run `python3 fit_quay.py` for the residuals of seven of these buildings, between 0.3 and 1.5 pixels in the scan of AY. S820 also carries the bare north gable that W shows against the water. S812, S814, S1719 and S445 rest on single sightlines. So does S819. Its distance is known only within about 10 m. If it stood nearer the camera of AY, W would show it in the gap beside S820. The log wall stops it farther back.

The access ramps, slip limits, freight, skiff and planting are interpretations. The walk leaves water open between the piers and omits the later rail alignment. Run `python seneca_study.py` after `python town.py` to refresh the comparison. This uses SciPy and the original image crops and survey observations in `seneca_sources`. The photo bearings are checked again with point 112 withheld from all three camera fits.

## The beach below Front Street

[Compare the five roofs in AY and AC](http://127.0.0.1:3000/Front-Beach.html) · [Look down from the bluff](http://127.0.0.1:3000/?place=bluff) · [Stand on the beach](http://127.0.0.1:3000/?place=strand) · [Look back at the Denny house](http://127.0.0.1:3000/?place=arthur)

[AY from the dock](http://127.0.0.1:3000/?photo=AY) and [AC from the south](http://127.0.0.1:3000/?photo=AC) show a bright cut across the hillside below the Denny gable. The darker bank below it runs down to a handful of roofs at the water. [AR](http://127.0.0.1:3000/?photo=AR) shows a broken line of fences and trees along Front. A light diagonal in the bank suggests a descent. Its exact route, the rails, the landing, the skiff and individual plantings are interpretations.

The [1875 Harris plan](https://spl.contentdm.oclc.org/digital/collection/p16118coll2/id/77) labels the Denny block. The [1884 Sanborn](https://www.loc.gov/item/sanborn09315_001/) gives a short stretch of shoreline south of University. Its sheet ends at Front opposite the house. The [1888 plan](https://www.loc.gov/item/sanborn09315_002/) carries the line around the bend below Union. The earlier beach and tide level are estimates. We have left out the large industrial buildings shown on the later sheet.

S442–S446 are photographic estimates. The low west end of S442 projects near the little bright gable at the water in AY. S443 rises behind it. The dark broadside, streaked roof to the south and isolated roof toward Union are more tentative. Looking from the south compresses the distance along the shore. Several roofs overlap, especially in AC. The register keeps both views with each site. No new survey controls or business names are assigned.

Run `python shore_study.py` after `python town.py` to regenerate the roof overlays and plan.

## The foot of Marion

`foreshore.py` follows F and AY, numbers 2 and 1 of the same panorama. In F the log wall of Front Street is open for 14 m at Marion. Earth and fallen logs slope down between two stepped crib ends, and a low walk of logs crosses the foot. No deck stands below the wall from there to y -388, only a narrow beach with drift logs, so the deck of the first model now ends there. The slope is drawn in front of the street edge. In F it may run a few metres under the street.

S shows a steep stair from the street at Columbia down behind the shore sheds, with a landing at its head. It is built from there, and it can be walked. Its foot is hidden by S1060, so its lower half is a guess. No picture shows a deck or gangway from the planking to S478, S481, S1060 and S1061. The mill store and sheds farther out (S1076, S1079, S1080) and S810 are clear in no early view, so they too are left without one.

A sloop, a rowing boat and a flat scow lie where their waterlines in F meet the tide. AY shows two rafts of saw logs north of the hulk and a third beside the wharf. Their outlines are traced. The logs inside are placed at random. AY also shows a white house with dark doors, a stack and broken bulwarks on the hulk. Its place along the deck follows AY, its width is a guess.

## The Denny residence near Union

[Walk to the house](http://127.0.0.1:3000/?place=arthur) · [Fit the roof](http://127.0.0.1:3000/fit.html?site=S260&photo=AR) · [Study the photographs](http://127.0.0.1:3000/Denny-Residence.html)

[The Peiser photograph](https://digitalcollections.lib.washington.edu/digital/collection/peiser/id/109) places Arthur Denny’s home on the east side of Front between University and Union. The University of Washington gives 1865 as the construction year. The [Seattle Public Library print](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/1215) preserves a conflicting inscription giving 1886. The [1884 Sanborn plan](https://www.loc.gov/item/sanborn09315_001/) already shows the cross wing, two bays and recessed porch at this site. The [1888 plan](https://www.loc.gov/item/sanborn09315_002/) confirms the outline. These later sources guide the 1878 trim and garden. The finish and the exact sequence of additions remain uncertain.

[AR](http://127.0.0.1:3000/?photo=AR&mark=XLDBSBDSR6FD4) and [W](http://127.0.0.1:3000/?photo=W&mark=LAVENWUTPS2VK) show the north wall with one sash, the low rear roof and its two windows. Their similar bearings leave the depth of point 312 poorly constrained. Run `python3 fit_arthur.py` to reproduce the fit with 313 fixed and the ridge parallel to the mapped cross streets. The fitted east peak lies 3.5 m south of 312. Its projection falls within four native pixels of all three observations. The walking viewer keeps both original survey pins.

At Union the 1884 sheet cuts off the far side of Front. Its east property line passes about five metres below the front gable. The adjusted street centre follows this line at a 33 ft offset, preserving the original map picks and the full 66 ft reservation. The height of the stone wall and the number of steps are estimates.

## The Denny site on Front Street

[Walk to the house](http://127.0.0.1:3000/?place=dennyhome) · [Inspect the fit](http://127.0.0.1:3000/fit.html?site=S072&photo=AZ) · [Compare four photographs](http://127.0.0.1:3000/Denny-Home.html)

**The numbered panorama.** [Compare the prints](http://127.0.0.1:3000/Denny-Home.html#av-key). [Seattle Public Library SHP 22882](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2503) matches the full-resolution Viewfinder file for AV byte for byte. [The key reproduced by Paul Dorpat](https://i0.wp.com/pauldorpat.com/wp-content/uploads/2018/02/CLIP-Sammis-Legend-WEB-copy.jpg) labels No. 12 “A. A. Denny home; now Palace Hotel.” John Denny, David Denny and George Frye have separate entries. [Dorpat](https://pauldorpat.com/2011/11/19/seattle-now-then-new-land-north-of-the-columbia/) suggests Clarence Bagley compiled the identifications. After aligning the prints on 29 feature matches outside the house, point 179 lands on the little white gable above and left of 12. There is no leader line. The fitted gable is about 22 metres north of Marion’s north boundary, within the later [opera house site](https://www.loc.gov/item/sanborn09315_001/). The [Palace Hotel](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/387) was farther north. We use the photographed position.

**The house George Frye remembered.** A [September 27, 1883 interview](https://www.loc.gov/resource/sn83045611/1883-09-27/ed-1/?sp=2) describes Arthur’s hewn-timber residence, finished with early Yesler lumber. Frye said he married there. He and Louisa Denny [married in 1860](https://archive.org/details/historyofseattle01bagl/page/46/mode/2up). Arthur was already [listed at Front and Union in 1876](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll2/id/10098). Frye said the old house remained a dwelling until about 1881, when he added a new front for business. The [1882 directory](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll2/id/964) puts L. Rostein in fancy goods on this block. In 1883 Frye planned to demolish the house. Rostein needed premises and bought it for a nominal sum on condition he move it. The paper reports a move in progress to John Ross’s lot north of Maddocks. A family attachment is possible. The account gives a practical reason for saving it in 1883.

[Arthur Denny](https://archive.org/details/pioneerdaysonpug00denn/page/39/mode/2up) wrote that he built where Frye’s Opera House later stood. On [page 67](https://archive.org/details/pioneerdaysonpug00denn/page/67/mode/2up) he recalled opening the post office in a log cabin there in August 1853. The notes locate it at the northeast corner of First and Marion. [Emily Inez Denny](https://archive.org/details/blazingwayortrue00denn/page/62/mode/2up) also described a 16 × 20 ft board house built for David Denny between Madison and Marion. On [page 262](https://archive.org/details/blazingwayortrue00denn/page/262/mode/2up) she places his family on the Frye Block site. On [page 78](https://archive.org/details/blazingwayortrue00denn/page/78/mode/2up) she distinguishes their dwelling from Arthur’s. Frye’s estimate of 28 years in 1883 suggests about 1855. We cannot tell whether the house incorporated the earlier log cabin.

[Peiser’s closer portrait](https://digitalcollections.lib.washington.edu/digital/collection/peiser/id/109) shows Arthur’s later home between University and Union. Its ornate porch and tall gables belong farther north.

**The four views.** In [AZ](http://127.0.0.1:3000/?photo=AZ&mark=EEKLKCCDJMEKS), read the south slope from the chimney to the rear eave. [BA](http://127.0.0.1:3000/?photo=BA&mark=EEKLKCCDJMEKS) and [another print](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/1453) show a pale opening on the left and two dark sashes. The [larger print of F](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2547) shows a dark silhouette crossing the street rail. Only [F](http://127.0.0.1:3000/?photo=F&mark=EEKLKCCDJMEKS) shows this shape. It reaches below the edge of the street, so it stands in front of the street wall. We exclude it from both the model and the fit. The reconstructed windows follow BA. A single square-headed door in the left bay is inferred. A shows the plank walk running unbroken past the house and above its floor, so the way down to the door is not known. AZ appears to show a different arrangement. All overlays use the later terrain. AZ and BA start with a 68 m cutaway because the later wharf crosses the original sightline. Uncheck **Clear the later wharf at the camera** in Details to see the full scene.

Run `python3 fit_denny_home.py` to fit the shell to F and AZ with the west peak pinned. The walls measure about 7.8 m along the ridge and 5.3 m across the gable. The remaining five checks in BA and two in [AV](http://127.0.0.1:3000/?photo=AV&mark=EEKLKCCDJMEKS) give about 2.1 and 0.9 native pixels RMS respectively. The check photographs also contributed to the original Viewfinder solution. These residuals measure image agreement. The absolute survey accuracy remains unknown.

## The Occidental Brotherhood Building

[Walk to the hall](http://127.0.0.1:3000/?place=brotherhood) · [Fit the gables](http://127.0.0.1:3000/fit.html?site=S063) · [Photographs and clippings](http://127.0.0.1:3000/Occidental-Brotherhood.html)

Two Seattle Public Library records identify Viewfinder’s old dockhouse, S063. In [F](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/1414) it stands south of Baxter’s, out in the bay beyond the Front Street seawall. [A](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/1461) shows its opposite end. The library dates that print to 1880 and [another print](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/3609) to about 1878. A [notice on October 14, 1878](https://www.loc.gov/resource/sn83045610/1878-10-14/ed-1/?sp=2) names the hall without locating it. The ownership, other tenants and date of construction remain open.

The [November 9 paper](https://www.loc.gov/resource/sn83045610/1878-11-09/ed-1/?sp=3) reports that the new wreck master, Ike Waddell, appointed his opponent L. Diller deputy. In his [letter to King County voters](https://www.loc.gov/resource/sn83045610/1878-11-14/ed-1/?sp=2), Waddell called Diller an influential member of the Brotherhood.

A and F constrain the two gables, three window bays, doors and stair landing. The footprint measures about 12.5 × 9.5 m. Fitting the four Viewfinder positions as well as the image measurements gives a longer eastern overhang and a slightly off-centre ridge. The northwest eave remains about 16 pixels too far right in A. C and AC check the south door and silhouette. G and H only check the east peak. All six views contributed to Viewfinder’s original control network. The local fit leaves the shared solve untouched.

The Front Street rail in A crosses the doors in projection. To estimate its distance from the building, run `python3 fit_front_wall.py`. A constrains the rail and its base, while F shows the top of the log wall on either side of the hall. With both cameras fixed, a level wall fits about 8.6 m from the east façade. At a fixed 2 m gap, even with the heights free, the wall misses the four marks in F by 24 pixels RMS. The wider fit misses them by 2 pixels RMS. Adding loose constraints on handrail height and the grade at Baxter’s changes the distance by less than 0.1 m. This assumes the same straight wall in both photographs. Their dates may differ.

The model puts the face on a terrain grid line 8.4 m from the façade. The crest is 2.2 m higher than in the previous reconstruction, about 0.4 m below Front at the YMCA hall. The road eases up to Madison. Its rail turns toward Baxter’s sooner than in A. The return positions and the water level are estimates. A sloping bridge crosses to the foot of the south stair in F. We infer a lower flight around the corner to the paired doors hidden behind the street rail. The access platforms stay fixed to the grade when editing the shell. The tide, piles, exact door finish and allocation of rooms are uncertain.

## Baxter’s store at Front and Madison

[Walk to Baxter’s](http://127.0.0.1:3000/?place=baxter) · [Fit to the photographs](http://127.0.0.1:3000/fit.html?site=S064) · [Photographs, newspapers and plans](http://127.0.0.1:3000/Baxter.html) · [Waterfront, F](http://127.0.0.1:3000/?photo=F&mark=PECNDOL6ZQIZ4) · [Porch from Madison, A](http://127.0.0.1:3000/?photo=A&mark=PECNDOL6ZQIZ4)

The [Seattle Public Library copy of the 1878 Peterson panorama](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/1414) identifies S. Baxter & Co. and the YMCA above. The [June 4, 1878 meeting notice](https://www.loc.gov/resource/sn83045610/1878-06-04/ed-1/?sp=3) places the Library Association over Baxter’s store. Directories give 923 Front in 1885 and the southwest corner of Front and Madison in 1887.

Point 319 locates a finial, with the gallery at the right edge of A. The more prominent pale gable in A is S063, farther south. F shows three rows of four windows on the south wall, a pale west gable and a dark lowest level. G shows the high false front and hanging sign. The name painted on the model comes from the advertisement. The lettering on the actual sign is indistinct.

The [1877 account](https://www.loc.gov/resource/sn83045610/1877-02-10/ed-1/?sp=2) places librarian John Webster here on Tuesday, Thursday and Saturday evenings. In [May 1879](https://www.loc.gov/resource/sn83045610/1879-05-15/ed-1/?sp=3) the YMCA announced it would take its organ, stove and books to Bethel Hall to save $15 a month. The library collection’s next address is unclear.

The fit uses 34 local marks in F, A and G. Twelve more in AC, C and H check the shape. All six views already contributed to the position of the finial. These local picks leave the shared Viewfinder solution unchanged. The shell measures about 12 × 9 m in the model, with a 3.5 m gallery facing Front. A proposed 40-foot square building reported in 1876 has a conflicting corner description. The fit does not use those dimensions. The street edge in F runs just below the second row of windows. Projecting the lip at the stair head gives approximately row 520 on the 1600 × 905 scan. The former grade projected around row 542. The revised street rises about 2.45 m here, easing back into Front before Denny’s house and north of Madison. The shop threshold sits about 12 cm above grade. The stair and low landing stay fixed during building edits. Across Front, the porch house keeps control 242 at its solved height. Its estimated eave and ridge were raised to clear the new grade.

## The mill and Yesler’s wharf

Walk out from landmark 8 or start at `?place=wharf`. The cargo lane runs 280.2 m out past the schooner to the freight house. Start at `?place=inbound` to look back from the far end. The diagonal north branch can be explored on foot. Switch on Models in the map to compare the deck and buildings with the 1884 layer.

In `mill.py`, the high roof endpoints 321 and 103 set the origin and eastward axis of the mill. The stack ends at 104. The low roof control 320 lies 16.6 m beyond the western high point, 2.4 m north and 2.31 m lower. Try `?photo=AB&mark=TVDSNZEQFUKZC` and follow the same point to A and W. The lower shed span and the post spacing, raised floor, skids, loading bays and canopy are estimates informed by the views from Mill Street and across the bay. The camera in AB sits inside the modeled cupola. Its optional cutaway clips the first six metres and hides the campus tree layer.

The wharf outline comes from a simplified trace of Viewfinder’s 1884 Sanborn sheet at zoom 16, tiles 10496 and 10497 in rows 22888 and 22889. The 1884 map postdates the scene by about six years, and a fire came between. On 26 July 1879 the mill, the shops at the head of the wharf and the ground south to Washington Street burned. The shoreline end keeps the earlier mill, and later structures on the map are omitted.

Two views outside our set correct the map. [Peterson & Bro., No. 6](https://www.historylink.org/File/22722), is dated 1878 in the negative. It looks down the cove from the bank near the foot of Cherry, over saw logs that fill the water, to two two-masted schooners at the north edge of the wharf and the warehouse at its end. A [photograph of the ruins](https://pauldorpat.com/2016/05/28/seattle-now-then-seattles-first-big-fire/), taken on 27 July 1879, looks west along the wharf from the burned mill to the buildings that survived. `python3 fit_wharf.py` solves its camera together with three of those buildings, using W and AC as well. The warehouse at the end comes out 9.0 × 30.1 m and the freight house 10.9 × 38.5 m, both within a metre or two of the map.

- Point 100, once a small building, is a louvred lantern. It stands on a low store with a steep roof and a level ridge at least 18 m long. The awning in front of the store is probably the porch that Glover draws.
- West of it are two narrow stores with steep gables and a long white store. Their places along the street are good to about 3 m. Their depths are guesses.
- North of the mill the wharf reached 25 to 40 m farther into the cove than in 1884. W shows the water edge and Glover draws the same wedge. F, of June 1878, looks over open water and logs there, and sees the edge only at the foot of its frame. The model takes its line from W and keeps it out of the water of F.
- Two schooners lie at that edge, one on each side of the frame of F. No. 6 shows two there with their bowsprits apart, the right one ending at the shed at the end of the wharf. No. 6 has no proven camera, so their places along the edge are good to some 10 m only. One of them used to lie close before the camera of F, where no photograph has a ship.
- W shows no two-storey building on the south side of the wharf west of the mill. The model gives those lots one storey.

The Peterson view fits the warehouse and the lantern to 26 pixels in a picture 1,200 wide. A second attempt with the roofs of S101 and S102, the horizon and Duwamish Head did no better, and points left out of the fit missed by 30 to 270 pixels. Its camera is not proven, and nothing was placed from it. It shows a flat-topped board shed, open below, at the end of the wharf where the model has the gable of S103. A [view of 1878 or 1879](https://digitalcollections.lib.washington.edu/digital/collection/prosch_washington/id/136), W and the ruins show the gable, so S103 may be later than No. 6.

The long roofs at the left of No. 6 were real sheds. They are probably S2100 and S2170. W, of 1877 to 1879, shows a dark roof about 100 pixels long between S1539 and S1546. Its ends fit a shed 24 m long on the lines of the wharf within 2 pixels. A shorter one stands east of it. A [view of the mill from the foot of Cherry](https://pauldorpat.com/2016/05/28/seattle-now-then-seattles-first-big-fire/) shows the mill rebuilt after the fire and was not used.

F and AY show where the logs in the cove end. Inside that line they are placed at random. The lumber, casks, mooring gear and the third vessel are interpretive, and no vessel is identified.

Run `python3 fit_mill.py` to repeat the camera checks for AB and AC. A robust least-squares fit varies the three station coordinates, azimuth, tilt, roll and field of view with the survey points fixed. It moves the cupola camera by 0.21 m and the southern camera by 0.08 m. The viewer retains the Viewfinder poses. The new views bring 41 measured image positions, including repeated controls.

## The south end from the coal wharf and the Occidental Hotel

Three photographs outside our set show the ground between Mill and Jackson. `python3 fit_south.py` solves their cameras and tests them.

| Photograph | Camera | Known points left out in turn, rms | Points shuffled, rms |
|---|---|---|---|
| [Watkins 5213](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/1230) and [5211](https://pauldorpat.com/2015/02/21/seattle-now-then-the-stetson-and-post-block/watkins-central-waterfront-fm-king-st-coal-wharf-1882-web/), 1882 | The standpoint of AQ, which is the next frame | 2.1 px across, 3.3 px down, in copies of 770 to 1,560 | 317 px at best |
| [Peiser](https://pauldorpat.com/2019/01/05/seattle-now-then-a-look-across-skid-road-1884/), about 1884 | Roof of the Occidental Hotel, 30 m below the datum | 6.8 px across, 16.1 px down, of 1,280 | 196 px at best |

The peak of the white gable S1674 took no part in the fit. Its rays from 5213 and from AL pass 0.35 m apart, and 0.6 m from the peak of the model.

Both views are later than the print of 1878. They correct only houses that the print also shows.

* Watkins shows the backs of the shops on the west side of Commercial. S1667 and S1671 end where the map of 1884 ends them. The ridge of the long row S1658 is 1.6 m higher than the model had it.
* Peiser shows S1600, S1619 and the lot of S1589. S1600 is shorter than its lot, and S1601 fills the rest. The front of S1619 is lower.
* Peiser also shows S150 with four upper windows on South Second, as in P. Its eave stands at −48.1 m. The lower street of the walk puts it at −48.3 m. The street at its foot was then about 1.4 m higher than the lower street, so it had been filled in part by 1884.
* The ridge of the stable S438 lies where Peiser shows it. Its corners on the map took part in the fit of his camera.

Some later buildings are not in the model. Watkins shows a hipped house with five windows on the ground of S1672 and S1673. Peiser shows the Oriental House, the New Arlington House, a theatre on South Third and two-storey houses south of Main.

A [stereo view up Commercial by Huntington](https://pauldorpat.com/2016/11/19/seattle-now-then-jackson-st-and-first-avenue-south/commercial-n-fm-jackson-huntington-web/) shows the San Francisco Hotel with its gallery, as AH does. The Arlington House is not there yet, so the view is older than the print. Its camera is not solved, and nothing in the model rests on it.

The records of 32 houses state that no photograph found so far shows them. Copies of AU on other mounts are no sharper than ours.

## The slope from Mill to Spring in Watkins 5211

[Watkins 5211](https://pauldorpat.com/2015/02/21/seattle-now-then-the-stetson-and-post-block/watkins-central-waterfront-fm-king-st-coal-wharf-1882-web/) of 1882 shows First Hill in one frame. `python3 fit_slope.py` solves its camera again with nine survey points on the hill. The camera of `fit_south.py` missed them by 1.1 px across and 2.1 px down. The new one meets points left out of the fit to 1.2 px across and 1.3 px down. With the points shuffled the error is 124 px at best. One pixel is 0.4 to 0.7 m there.

The photograph fixes the direction of a house to about a metre and its distance to 10 to 20 m. T stands almost in the same line and helps little with the distance. S and AL bring it to about 2 m where they show the same house. Elsewhere the distance comes from the lot or the print, and the record says so.

* The white gable of S1013 is in 5211, S, T and F. The rays from the first three pass within 0.3 m of one place, 4 m from where the model had it.
* S1317 goes back to the print. The white gable once taken for it is S1390 on Seventh, and V has trees at its place. S1322 stands where the sight lines of T and Watkins 5211 meet, on a high basement, with its roof along the slope. S1316 goes back to the print, because the roof once taken for it stands farther up the hill. S1311 is lower than Glover draws it. S1344 has two full storeys.
* S has windows sharp enough to measure on 17 houses between Front and Sixth, and F on seven more. `openings` in the records holds them, by sight line on the wall, and `blank` leaves out the windows that a plain wall does not have. S1297 is kept low, because the porch of S1354 is clear above it in S. The long white wall between the trees in S and F is S1287.
* V shows S880 as a white gabled house on Spring and a low grey roof at S882. W, and Z of 1882, show water clear above the roofs on South Third Street. So S1598, S1615, S1621 and S1622 are lower than Glover draws them. They may have been newer than W, and the records say so.
* Watkins 5213 shows S1328, S1336 and S1337.
* The narrow white gable of S1024 is in S, 5211, T and AL. The four rays meet within a metre on its lot of 1884. It had been taken for a later gable on S496, which stands in front of it.
* Five houses of the print are left out: S1357, S1358 and S1385 to S1387. S, of the summer of 1878, shows their ground with no house on it, and F of June 1878 shows the same for the first two. `glover/hill.json` gives the reason for each. S1368, S1382, S1383 and S1408 stay, although photographs of 1880 to 1882 show bare ground or skyline there. In the views of 1878 the brow or trees hide their ground, so nothing of that year overrules the print. They may have gone by 1880.
* S shows S1776, S1880 and S1881, which Glover does not draw, so they stood in 1878.
* Most other small houses of the slope are behind trees, behind the brow or lost among other roofs. Their records say so.

As a control the outline of each moved house was compared with the edges in 5211 and T, and then put down at 150 other places within 60 m. The eight moved houses beat 94 % of these places at the middle, and 28 houses known from other photographs 85 %. A match by direction alone proves nothing: S1295, S1313 and S1321 have a light shape in the right direction and no better score than chance, and their records call them possible.

T and 5211 also show a roof near (33, -566), between Fourth and Fifth above James. The print has only trees there. V, of 1877 to 1879, has S878 in the way, S and R do not reach it, and the map of 1884 has no building. So it is left out as probably later.

The next frame north, on the same site, was taken from the same standpoint. Details left out of its fit are met to 1.7 px across and 1.8 px down. Smoke and blur hide the small houses in it, and nothing in the model rests on it.

Watkins also shows buildings later than the print, which are not in the model: the courthouse of 1882, the Stetson and Post terrace, the hospital with its tower, the cupola house near Madison and Sixth, a large house on the skyline near Marion, and several white blocks east of Fifth.

## Streets, boardwalks and lights

Open `?place=boards` to walk east along the south side of Pike from Second, turn south on Third and stop at Union. The planks run 181.5 m. Start at `?place=backboards` for the other end. Select **66 ft rights-of-way** to see both property lines in green.

The 66 ft dimension supplied for this reconstruction runs from fence to fence, including the strips used for walking. Each boundary is offset 33 ft (10.0584 m) perpendicular to the street. `trace.py` retains the Sanborn picks under `points`. `streetscape.py` derives `axis` and paired `edges`, allowing small adjustments on Second, Third and Pike to reconcile the later map with photographed houses. Adjacent offsets meet at the bends. The older clearance values only seed terrain sampling and scenery. The 66 ft rule governs the right-of-way overlay and generated residential frontage. Photographed commercial buildings, wharf decks and older campus fences retain their own geometry. The map does not establish individual lot boundaries or whether a street had been opened in 1878.

`fences.json` holds the fences that photographs show in the gardens and yards. Each line names its photograph. Most follow a street or lot line near the foot in the picture, because the ground of the model is up to 3 m off there. `streetscape.py` draws them. Rows under `instead` leave out older fences that a photograph contradicts. Lines traced only in the plates of 1882 say so. The print draws no lot fences in the blocks that were read, so none is taken from it. `python3 fences.py` lists lines that run into a house, a walk or a roadway. Four do so in their photographs. `meets` in the row says what they touch, and they are not listed.

Street wear is independent of those boundaries. `src/streetField.js` uses the estimated axes to place wheel ruts and a variable strip of earth, with more wear on lower Cherry and Front than on the hillside. The [road surfaces](#road-surfaces-from-the-photographs) come from the photographs. Off-centre plank paths generally measure 1.3–1.4 m across and follow the terrain about 11 cm above grade. The material treatment and the paths around individual porches are interpretations. Compare C, Q, X and AA for ground cover and boardwalk evidence. AA includes later features such as a streetcar and a lamp outside the Savery house that are excluded from this walk.

Only four street lamps remain. Viewfinder controls 101 and 102 locate the poles near Mill and Commercial. The additional two near downtown shops, the lantern shapes and the amount of light are inferred. The house windows and the Horton porch sconces are separate from street lighting.

### Road surfaces from the photographs

`road_textures.py` lays five photographs flat on the ground of the model with their calibrated cameras, evens out the light, leaves out people, shadows, captions and scratches, and pieces what remains into strips of 12.8 m that repeat. `public/roads.jpg` holds the strips and `src/roads.js` lays them along the streets.

| Strip | Photograph | Used on |
| --- | --- | --- |
| Beaten track in grass | V, Second above and below Pike, 1877–81 | Streets on the hill and north of the university |
| Front | A, south from Seneca, 1878–82 | Front along the shops |
| Cherry | Q, above Front, by 1888 | Cherry, and the busier ends of the hill streets |
| Commercial | N, north of Main, 1877–81 | Commercial, Mill and Washington |
| South Second | P, by 1877 | South Second and the Main Street cut, and the earth of the beaten track |

V looks down on Second from Denny Hill. The track there is 2.7 to 3.5 m wide in a right of way of 20 m. It keeps about 1.7 m east of the middle above Pike, and swings to 2 m west of it below. The walk follows that line from 84 m below Pine to 60 m below Pike, the stretch traced in V, and eases back to the middle of the street beyond. A barn hides it from 8 to 28 m below Pike, where the line is a guess. On other quiet streets the shape of the track is borrowed from Second and its small bends are invented.

Ruts and worn bands on Front and Commercial keep their measured place across the street. The rest is less certain. The low sight lines smear stones and grass along the view, so blades and clods smaller than about 10 cm are made up. The photographs have no colour, and the earth and grass are plausible shades. Run `python3 road_textures.py plans` to write the flattened photographs to `build/`.

## Union Street north of the university

Open [Union Street](http://127.0.0.1:3000/?place=union) to face the cottages from the road. Head through the break in the pickets between the houses to reach the [back yards](http://127.0.0.1:3000/?place=cottages). This block uses the 66-foot reservation with a 1.36 m plank walk along the north side. The position of the walk within the reservation is an estimate.

[Compare the two gables in Y](http://127.0.0.1:3000/?place=cottages&photo=Y&mark=OBCWOPQPJVGLY&split=1). Use See X for the oblique view or See U for the later skyline. Turn off the pins to examine the eaves. The two gable peaks are Viewfinder controls 160 and 161. The broad date ranges of X and Y leave the exact appearance in 1878 open to revision.

Run `python3 fit_union.py` to reproduce the dimensions in metres. The fit holds the north peak and street bearing fixed and uses hand-measured offsets from each peak to the two eaves in X, Y and U, plus the far ridge ends in X and Y. The roof edges include an assumed 32 cm side overhang and 26.5 cm end overhang. The errors below measure these local offsets in full scan pixels per coordinate. Absolute camera registration and the uncertainty in the roof controls are separate.

| Cottage | Wall width | Ridge rise above wall | Main wall length | Local RMS |
|---|---:|---:|---:|---:|
| West, 160 | 5.50 | 2.89 | 7.66 | 1.60 px |
| East, 161 | 5.87 | 3.42 | 8.24 | 2.66 px |

`north_union.py` models the high attic sash, low rear additions and the small gable with two vents near Third. The barn and three shed peaks follow sightlines in Y at assumed depths listed in `fit_union.py`. They have no independent depth solution. The south entrances, porch, yard boundaries, stored wood and planting are interpretations. Later buildings visible only in U have been left out of this block.

## Gardens and houses between campus and the bay

Start at [University slope](http://127.0.0.1:3000/?place=gardens) for a closer view from Denny Hill. The view opens up as you walk downhill. [Second below Union](http://127.0.0.1:3000/?place=lowersecond) starts opposite a new house at street level. Compare with [V](http://127.0.0.1:3000/?place=gardens&photo=V&split=1) and [W](http://127.0.0.1:3000/?place=gardens&photo=W&split=1) from the lower station. V and W share a camera centre. A feature in both halves would give no stereo baseline. The later U view is useful for orientation, but its later street wall and retouched mountain are excluded from this pass.

The district in `middle_distance.py` retains ten houses with two kinds of evidence.

* The house east of the school uses control 295 from P, U, V, X, Y and AD. The cottage above Second uses 296, which has only one observation in the local subset, AC. The older cottage below Third already used 113 and is now included in the geometry checks. All three controls preserve their Viewfinder coordinates.
* Eight roof peaks and two tree crowns use the single-view picks in `readings`. Each record gives a frame, two pixel coordinates on the full scan and an assumed northing in metres. Intersecting the camera ray with that plane estimates easting and height. Moving a plane changes the inferred size and depth. These picks are separate from the 579 Viewfinder observations.
* Rear walls, garden divisions, tree species and orchard spacing are interpretations. V and W guide the distribution of roofs and foliage, and the clearing beside Second in Z stays open. The earlier campus backdrop crossed Third Avenue. Eleven trees in smaller groups replace its 52 firs. The terrain and collision functions use the same tree list as the renderer.

The hill view keeps distant glass, doors, roofs, short fence sections and plank surfaces in memory. Pickets, stair joinery, branches and individual planks stream in closer to the camera. The hardwood silhouettes come from a seeded canvas atlas and fixed, intersecting planes. The trees can look flat at close range. The tests check each added footprint against the existing buildings and the 66-foot street reserves, and check for roof vertices in the resident mesh at the eight ray picks.

## Looking south from Denny Hill

Open `?place=denny&photo=U&split=1` to compare the slope with the Judkins panorama. The overlook stands at the same horizontal position, looking down Third toward the university. The walk uses eye height, and its field of view widens gradually as you leave the overlook. Photo mode uses the solved camera, including roll and field of view. The descent follows an inferred track to Stewart, then Second to Pike, Pike to Third, and Third to the campus path. Press 1 for the university, where the way to the mill begins.

The 1884 sheet stops between Pike and Pine. The 1888 sheet supplies the northern streets, the change of direction at Stewart and the eastern extensions of Union and Pike. The north and south sheets differ slightly in registration. The map defaults to 1888 when first opened on the hill. Streets may appear on these later maps before they would have been graded in the walking scene. The high ground and valley are reconstructed from camera positions, apparent wall heights, and the roof and eave controls. The western and eastern edges are scenic limits. The later Judkins scene is much denser than the interpretation of the late 1870s shown here.

`denny_hill.py` contains the grade sections, oriented houses, wings, boardwalks, fences and planting. It replaces the old distant hill mesh. The first northern pass included 80 footprints counting sheds, wings and outbuildings. A single house can have multiple footprints. The new photographs contribute 153 observations. Together they show 60 controls represented in the model, including existing campus and downtown features. Thirty-six additional distinct controls are associated with geometry across the full study.

| Control indices | Use in the reconstruction |
|---|---|
| 305, 310 and 312, 313 | Paired roof ends give bearing and length for the Pike cottage. At the Denny residence the map supplies the bearing and the image picks constrain length. |
| 311, 160, 161 | White house in W and the two gables in Y. Single ends constrain height and position. The roofs are assumed to run along the local north axis. |
| 189, 234, 235, 236 | Savery plinth and three eave corners. The house is later than 1878 and is not built. |
| 238, 272, 273 and 233, 274, 275 | Two upper houses on opposite sides of Second. Roof pitch and the depth of the eastern house are inferred. |
| 73, 123, 190, 191, 237 | Shed near X, two houses above Pine and the gables on either side of Second. |
| 2, 48, 74, 75, 113, 159, 213, 250, 303, 304 | Cottages and outbuildings on the way to campus. The dormer, ell, and chimney positions constrain individual features. Other walls and wings are estimates. |

Run `python3 fit_denny.py` to reproduce the additional hand fits. Six eave picks in V and X give an estimated 5.11 m wall width and 2.56 m drop from ridge to eaves at the Pike cottage, with 3.12 px RMS at 900 px wide. The white house in W comes out at 6.46 m across. The original Y-only estimates for the two cottage gables are retained for comparison. The walk now uses the multi-view roof fit described above. These picks are separate from the Viewfinder observations. An exact roof match does not establish the foundation height or rear depth. Unmeasured infill, trees, lot lines, window light and street surfaces are interpretations.

The Savery residence (S244) and house seven (S268) are left out of the walk. V and X, two views of 1871 to 1881, show open pasture on both lots, and Glover draws no building there in 1878. Both appear in AA, which has a streetcar and so dates from 1884 or later. They stay in the register as review sites, and their survey points stay as references. The University Inn (S374) is left out for the same reason. V, X and Y show open slope there, and only U, from 1884 or later, has the building. Yesler's College, which holds survey point 314, stands in Z and AC but not in G, W or AY, so it came later than those views. The site S262 is now the older house next to it, at Seneca and Second. U includes later buildings that the walk omits.

### House studies on the hill

Open `survey/houses/` for matching views of the previous and current geometry. Direct starts include `?place=pike`, `?place=gable`, `?place=third`, `?place=second` and `?place=hip`. Shift+P opens a related solved photo.

`residences.py` builds separate street and distance meshes. V and X guide the Pike cottage. The peaked window at 213 anchors the cross gable. The return wing and porch at 303 are interpretations of the silhouette visible from the hill. The two chimney tops at 74 and 75 stay at their solved positions. A later view down Second (Viewfinder photo VPJH4TIR5BXKK, “Pine street southward”) suggests shallow hipped roofs. Viewfinder lists June 20, 1884 and flags the date window as inconsistent, so this is only a guide to roof shape. With these roofs the new wall heights are 6.52 and 6.41 m across two stories. Those heights depend on the estimated ground and roof slopes.

The three upper lots at 123, 190 and 275 have estimated cuts into the slope to keep their uphill entries clear. Window spacing and porch depths follow visible elevations where possible. Occluded walls, rear wings, ornament, finishes and lighting are conjectural. A still frame adds short-range contact shading using the depth buffer. The moving view skips this pass.

## Six buildings on Marion

[Compare the rooflines in nine views](http://127.0.0.1:3000/Marion.html). In [AZ, before Front Street was filled](http://127.0.0.1:3000/?photo=AZ&mark=MXSL6UPWZEA6W), look for the Frye home and barn. The house shows two windows toward the water and a gable facing Marion. A long lean-to extends north of the barn. Both buildings reappear above the new street frontage in [Peterson’s June 1878 photograph](http://127.0.0.1:3000/?photo=F&mark=MXSL6UPWZEA6W). The earlier scan has a broad date range, so we cannot date their construction from it.

The fit keeps the Viewfinder cameras and four existing roof controls fixed. Measurements of the Frye home in F, AZ and G give a main block about 6.9 by 8.5 metres. Across nine marks in [the snow view BA](http://127.0.0.1:3000/?photo=BA&mark=MXSL6UPWZEA6W), withheld from that dimension fit, the root mean square error is about two pixels. Some of the same ridge points helped solve the cameras. Windows and roof edges are more informative checks than the ridges alone.

House 6 stands farther up Marion. The narrow gable south of the street belongs to a long house. Two other identifications remain tentative. [Compare the stepped frontage in BA and F](http://127.0.0.1:3000/Marion.html#case). Holding the facade plane fixed, its two top corners indicate a rise of about 1.7 metres. Four separate checks at the lower corners and window centres agree. A two-metre change in assumed depth shifts the result by about seven centimetres. This makes a lift plausible. It leaves the earlier street level unresolved.

For the small uphill gable the three sightlines span only about 15°. Keeping the rear wall out of Second Street puts the near peak 1.7 metres from its free intersection. One partly hidden roof directly behind the barn lacks a reliable match and is omitted.

Run `python3 fit_marion.py` to reproduce the fits, individual sightline intersections and local register entries. Then run `python3 town.py`, `python3 research_previews.py` and `npm run build`. The walk keeps the 1878 street and yard when comparing earlier photographs.

## The twin gables at Second and Marion

The two adjoining houses face west across Second. S009 is the Marion end. S010 is its southern neighbour. In the [photographs and plans](Twin-Gables.html) the row of six porch openings continues across the party line. Each door occupies the innermost opening of its half.

The near north peak is Viewfinder 246. The other peak is about 48 pixels to the right in F and 71 in S. A separation of 6.60 m gives about 48 and 71 pixels at the two solved cameras. N and O look along the ungabled wall towards the much lower return. T has a noticeable offset even at 246. AL shows the roofs above trees. All six camera poses remain unchanged.

On the [1884 plan](https://www.loc.gov/item/sanborn09315_001/) look for 13 and 12 in block 36. The one-storey wings enclose a court, with a shed across its back by [1888](https://www.loc.gov/item/sanborn09315_002/). That later map gives 822 and 820 Second and labels the pair as furnished rooms. The dwellings facing Marion uphill and the Stetson and Post row across Marion are separate. Neither the 1878 occupants nor the original use of the rooms has been established.

[Peiser and Judkins in 1886](https://pauldorpat.com/2018/04/28/seattle-now-then-5/) show the roof depth, two stacks and the broad south wall. [Peiser’s parade photograph](https://pauldorpat.com/2011/12/03/seattle-now-then-peisers-parade/) resolves the window divisions, cutwork and corner post. The porch is visible in the earlier photographs. The exact trim, shed, and two end stairs on the raised walk are interpretations.

## Columbia hillside · Peterson S

[Compare the hillside](http://127.0.0.1:3000/?photo=S&mark=columbia) or [walk up Columbia from Front](http://127.0.0.1:3000/?place=columbia). Follow the pale boardwalk on the north side of the road. The long white fence at its foot turns uphill past the open garden. A short bank carries the group of sheds above it. [Look back from Second](http://127.0.0.1:3000/?place=columbiaUpper) to see how much of each roof the neighboring houses hide.

The survey dates S to 1880–81. It is almost certainly of the summer of 1878. Its negative has no date. The same scow, leaning shed, skiff under a cover, ladder and pile of boards lie on the shore in [Peterson F, of June 1878](http://127.0.0.1:3000/?photo=F&mark=S475), with the tide about 2 m lower in S. [Paul Dorpat](https://pauldorpat.com/2016/03/05/seattle-now-then-albert-brauns-brewery-in-georgetown/colman-petersons-s-brewery-c78-web/) dates another print of the same negative to 1878. It was taken from the bend of Yesler’s wharf, within 3 m of the camera of AY. The cameras of S and F were about 16 metres apart. The same roof in both photographs gives a useful check on its shape but little leverage on its distance.

* **Front Street.** Points 326 and 325 locate the two pale cottages. [G along Front](http://127.0.0.1:3000/?photo=G&mark=IXM33Y7FSNJ42) helps separate their ridges. Compare the broad end house S477 with the [early view AZ](http://127.0.0.1:3000/?photo=AZ&mark=S477). The side gallery is a stronger clue than the arrangement of the windows.
* **Below Second.** [Point 248](http://127.0.0.1:3000/?photo=S&mark=UWTQNUPEIKKIS) ties the white house to several views along Commercial. The steep pair to its right in [T](http://127.0.0.1:3000/?photo=T&mark=S475) is a candidate match. The two peaks are modeled as a cross gable. S476 and S488 are the overlapping weathered gables lower down. S489, S490 and S491 form the band of low roofs to their right.
* **The uphill walk.** The [1884 Sanborn plan](https://www.loc.gov/item/sanborn09315_001/) shows small dwellings along the Columbia edge of blocks 37 and 36. Their scale and street setbacks inform the cottage S484 and the veranda house S485. By 1884 the Front Street end had already changed substantially. S shows which of them stood here in 1878.
* **Second and Columbia.** [Stand across the intersection](http://127.0.0.1:3000/?place=stacy) or [compare eight views of S485](http://127.0.0.1:3000/survey/stacy/index.html). In [AD](http://127.0.0.1:3000/?photo=AD&mark=S485) the two gables rise above a continuous porch. S and AD put the narrow west peak within about a metre of the model. AI and AM give partial checks on the south peak. Treat P and AJ as uncertain. The gallery recomputes the sightline distances from local scan picks in `public/survey/stacy/views.json` and the existing camera poses. These picks have no weight in Viewfinder.
* **Later evidence.** [Peiser’s May 1886 print](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2226) names M. V. B. Stacy and credits J. T. Jordan as builder. [Judkins in June](https://pauldorpat.com/2018/04/28/seattle-now-then-5/) shows how the boardwalks meet. The [1884–85 directory](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll2/id/1199) places Stacy on the northeast corner. The [1879 directory](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll2/id/2643) lists the Occidental Hotel. The occupant in 1878 remains unknown.
* **Walking the corner.** [Follow the planks](http://127.0.0.1:3000/?place=columbiaWalk) on the north side of Columbia across Second and uphill past the corner pickets. Enter through the gate just beyond the last porch post. A short flight of steps leads to the gallery, which turns along Second to the door. The east sidewalk runs north to the steps below the twin houses. The cartway stays unpaved within the 66-foot reservation. The street railway, wires and lamp in the 1886 views are absent here.
* **Model assumptions.** In `stacy.py` the two front peaks share a height, with the broader one set toward the west end of the Columbia wall. The roof behind them, small rear wing and ground beneath the house are estimated. The 1884 plan suggests the rear footprint. Peiser supplies the six-over-six windows and upper railing. The [pale boardwalk in Peterson S](http://127.0.0.1:3000/?photo=S&mark=columbiaWalk) constrains the climb. The model uses a 1.48 m walk and a roughly 15% grade at the house. The yard rises 1.83 m along the Columbia fence while the veranda stays level. The eight scan samples in `check.mjs` check the fit to S. The depth of each sample, timber supports, gate position and hidden boundary are estimates. These details could have changed after 1878. Regenerate with `python3 columbia.py`, `python3 town.py`, then `npm run build` and `npm test`.
* **Above the canopy.** S492–S496 represent the most legible upper silhouettes. The small distant fragments without a separable outline remain unmodeled. Tree crowns represent groups of foliage. Their trunks, the cellar heights, paint, obscured entrances and rear walls are conjectural.

The local picks in `columbia.py` use the full 1920 × 1483 scan. They are separate from Viewfinder measurements. Run `python3 columbia.py` before rebuilding the town and research previews after changes to those picks.

### The Little White Church

[Stand on Second](http://127.0.0.1:3000/?place=whiteChurch), [look south from Columbia](http://127.0.0.1:3000/?place=methodist) or [compare the prints and models](http://127.0.0.1:3000/survey/methodist/index.html).

First Methodist Episcopal Church stood on the east side of Second, a little south of Columbia. The [congregation’s history](https://firstchurchseattle.org/about/history/) dates the dedication to May 15, 1855. It credits the site to Carson Boren and records the white paint. This was a different congregation from Daniel Bagley’s Methodist Protestant church, the Little Brown Church.

**Which tower in 1878?** The tall spire. Glover draws it on the church in his view of 1878, a tall needle on a square belfry over a door between two windows, as in S. The [church timeline](https://firstchurchseattle.org/about/history/timeline/) also dates the view with the spire to 1878. Viewfinder assigns 1881–84 to point 332. S is the only photograph tied to that point in our copy of the survey, and S itself is almost certainly of the summer of 1878, so the survey’s date is probably mistaken. The Seattle Public Library dates copies of the scene to [about 1880](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2216) and [about 1885](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/1639). AD, of 1871–74, still shows the square belfry with corner pinnacles. The spire was built between that view and the print. Its month is not known.

* **The earlier tower.** In [AD](http://127.0.0.1:3000/?photo=AD&mark=YVWO3A2VWDOAQ) and [the Lava Beds](http://127.0.0.1:3000/?photo=P&mark=YVWO3A2VWDOAQ), short pinnacles rise above a square bell chamber. The [library drawing](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2614) shows louvers and four corner points. The seven photographs measuring point 262 use a separate silhouette. Treating that point as the northwest pinnacle puts the inferred early tower centre roughly 4.1 m from the later axis. That discrepancy could reflect a change to the building, the point identification or the camera solutions. It does not establish a move.
* **The spire.** [Peterson S](http://127.0.0.1:3000/?photo=S&mark=FEJWBHEL5VFAK) shows the narrow taper, overhanging cornice and three openings on Second. The model sets the finial half a metre north of Viewfinder 332, where S shows it. The [Curtis copy](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2216) shows dark ribs, louver slats, a roof ladder, panes in two columns of four, pale double doors and a low pediment. The body is 7 m wide, as in S. Its length of 18.3 m comes from the [1884 plan of block 31](http://127.0.0.1:3000/survey/block31.jpg). The rear, window count on the long walls, stair rise and foundation are estimates.
* **The neighbors.** The Curtis copy identifies the parsonage on the corner as built in 1875 and calls the house beyond the church the Atwood house. The [Daily Intelligencer of September 6, 1877](https://www.loc.gov/resource/sn83045610/1877-09-06/ed-1/?sp=3) reported I. Dillon’s appointment to the White Church. The [1879 directory](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll2/id/2622) places clergyman Isaac Dillon at Columbia and Second. These records support the use of S497 as a parsonage. They leave occupancy on this particular evening uncertain.

Run `python3 methodist_study.py` with NumPy and SciPy to reproduce the local camera estimate for the 1,050 × 856 library print. The 15 picks give a median image offset of 14.8 pixels. The finial is within four pixels, while the parsonage roof peak misses by about 37 pixels. The fit uses the reconstructed dimensions, so these offsets measure how closely the scene matches this print. They cannot independently verify the footprint.

### South of Columbia · block 31

[Walk to the southeast corner of Second and Columbia](http://127.0.0.1:3000/?place=southColumbia), [look along the church row](http://127.0.0.1:3000/?place=churchRow) or [compare the roofs](http://127.0.0.1:3000/survey/block31.html). The two-window gable of the parsonage opposite S485 gives the best starting point. Find it just left of the Methodist church in [Peterson S](http://127.0.0.1:3000/?photo=S&mark=block31).

* **S497, the parsonage.** Follow the west peak in S to the white gable in [T](http://127.0.0.1:3000/?photo=T&mark=S497). The fitted point projects about 3 scan pixels from the peak picked independently in [AL from King Street](http://127.0.0.1:3000/?photo=AL&mark=S497). The rays from S and T meet at about 21°. Moving the T pick just two pixels to the right shifts the fitted peak by 0.84 m. AM and AD offer possible earlier glimpses but disagree by 11 and 52 pixels respectively. The [1884 Sanborn plan](https://www.loc.gov/item/sanborn09315_001/) gives the two-sided porch and rear wing. At the right edge of [Peiser’s 1886 view](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2226), a stair rises from the fenced path to a porch with cutout brackets.
* **S498, probably the Atwood house.** The lower of the two white triangles immediately south of the church appears above dark foliage. The tentative match in [AD](http://127.0.0.1:3000/?photo=AD&mark=S498) misses by 26 pixels, with a gap of 1.1 m between the two sightlines. The upper triangle is S429. S and T place it 3.5 m west of point 99, which rests on earlier views of a boarded barn.
* **S499, [up Columbia](http://127.0.0.1:3000/?place=columbiaHill).** The gable partly hidden in S is now drawn from the photographs in `houses/`. The 1884 plan labels this site as a boarding house.

S is of 1878 and T of 1880 or later. The [caption on the close view](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/2216) dates the corner parsonage to 1875 and names the house beyond the church as the Atwood house. The identification of S498 with that house remains tentative. The church and parsonage are [shown together here](http://127.0.0.1:3000/survey/methodist/index.html). Fences, garden trees, wing depths and lot grades are approximate.

Run `python3 south_columbia.py` to reproduce the sightline checks. Each fit takes the point on the S ray closest to the second ray. Other photographs have no weight. A small gap measures agreement between the selected rays, with no allowance for an incorrect match or camera uncertainty. Picks are local to this reconstruction. Rebuild with `python3 columbia.py`, `python3 town.py`, `python3 research_previews.py` and `npm run build`.

## From the wharf · Peterson F

[Peterson’s wharf view](http://127.0.0.1:3000/?photo=F) is dated June 1, 1878 in Viewfinder, a month after the evening of the walk. Start at the low white gallery above the Frye house, follow the slope past the square tower, then look below the twin gables. Four small shore buildings meet the water at the right edge. The dark trees between the roofs leave a clear diagonal up Madison.

S455–S483 began as 29 estimated sites, each from one roof pick in the 1600 × 905 scan. S461 and S462 now use the Marion study above. The others were tested by drawing the model from the camera of F and laying the photograph over it. Those that matched a roof are refitted, most of them in `houses/`. Those that matched nothing are gone. The register names describe visible shapes. They do not identify the residents. Windows, doors, hidden walls and the extent of the platforms are provisional.

* [S · Columbia hillside](http://127.0.0.1:3000/?photo=S) continues the shore sheds to the south. The two photographs are taken from positions only about 16 metres apart. They show roof order more clearly than depth.
* [AZ · Before the fill](http://127.0.0.1:3000/?photo=AZ) shows a similar shallow gable with a side porch at the end of the row. [AL · From King](http://127.0.0.1:3000/?photo=AL) provides a more oblique view of the paired peaks uphill. Neither view establishes exact 1878 property lines.
* The solitary fir near the middle and the broad crowns around Brown Church and the terrace follow the silhouettes in F. Each crown can stand for several overlapping trees. Species, planting positions and individual heights are estimates.

The same geometry appears on the walk and in all photo views. Run `python3 peterson.py` after changing the picks or assumed distances, then `python3 town.py` to rebuild the town and GIS files. These observations stay local to the reconstruction.

## Front Street grade

The central blocks of Front Street rise about 2.6–2.9 m above the earlier nearly level road. The estimated profile in `town.py` runs along the traced Sanborn alignment. It gives the street a shallow crown, blends into the hillside and descends to the original Mill Street deck. The wharves remain at −51.65 m in local coordinates. The shop entrances, boardwalk, lamp bases, log seawall and railings follow the new surface. The solved photograph poses, control positions and heights of the measured parapets stay fixed.

C and E are interpreted as street-level photographs. The new camera clearances are approximately 1.48 m and 1.46 m respectively. These heights and the two stairways at the ends of the west sidewalk are reconstruction choices. The source photographs do not establish surveyed street grades. The tests check both stairways and cast rays at the terrain to verify the walking surface.

## The shops and walks of Front Street

`front_street.py` holds the raised plank walk between Madison and Columbia, its fences, and the shops of the west side from James to Columbia. A looks along them from the north, G from the upper room of a shop at Cherry, C, E and H from the street. The Union Market (S2024) shows only in H. E is Kellog’s view of January 1878. It shows two roofs over the walk before the pair of fronts at Cherry (S202), one above the other, and blank boards above the upper one. The second roof is in the model, with its boarded end at Cherry. Its posts are guesses. C, H and G have no close date. G and B show no sign of the high stores S076 and S081 that stand in C and H, so they are probably older. The white shop at Cherry (S1902) comes from C, H and R, the snow view of January 1880.

## Pioneer Place and the commercial district

In `pioneer_place.py`, the origin is the vertex of the street line at Mill and Commercial (−361.81, −586.67). The u axis runs east along Mill and the v axis runs north along Commercial. The local coordinates use metres. Commercial is open south to the far camera in N. The terrain below the new blocks and the walking surface use the same profile. Oriented collision boxes follow the buildings and covered sidewalks. The map's Models layer includes wings, sheds and distant scenery as separate footprints.

Try `?photo=K&mark=YYQ4RSGRPYRNM` to compare the same finial in K, L, M and N. J and P show the same hotel frontage from two directions. L looks west at the smaller gable. Use `?photo=J&split=1` for a movable comparison. The later Sanborn sheets guide street bearings. The photographed peaks and porch corner give the earlier Occidental a different outline from the later hotel. M and N guide frontage placement beyond Washington. Their road phases are unresolved. Rear elevations, street surfaces, canopies and lettering are interpretations. The sources span several years. The scene omits crowds, memorial decorations and snow.

### The livery behind the Occidental · S143

[Stand on Mill Street](http://127.0.0.1:3000/?place=hotelstable) and look across the yard. The tall, narrow door with the outside stair faces the hotel. In [Robinson’s view AG](http://127.0.0.1:3000/?photo=AG&mark=7VMEOHP22UHUC) you can see daylight under the building. [The Garfield memorial in J](http://127.0.0.1:3000/?photo=J&mark=7VMEOHP22UHUC) shows a pale boarded enclosure below that door and a small six-pane sash to its right. The [Seattle Public Library copy of J](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/1297) dates the gathering to September 27, 1881. [AV](http://127.0.0.1:3000/?photo=AV&mark=7VMEOHP22UHUC) supplies the earliest apparent sighting in the project, provisionally dated 1862–65. The sequence suggests the same building survived for roughly two decades.

**Why a stable?** On the [1884 Sanborn plan](https://www.loc.gov/item/sanborn09315_001/) the little rectangle at Second and Mill, beside the hotel coal and wood house, reads “Livery.” Its long walls run parallel to James. Both its position and bearing agree with the gable in the photographs. The [1888 plan](https://www.loc.gov/item/sanborn09315_002/) shows the enlarged hotel occupying the corner. [Paul Dorpat dates that expansion to 1887](https://pauldorpat.com/2014/09/20/seattle-now-then-the-occidental-hotel/). The footprint had disappeared by 1888. Whether the building was moved or dismantled is unknown.

**The hotel and the horses.** A [June 1878 notice](https://washingtondigitalnewspapers.org/?a=d&d=PSD18780622.1.7) names John Collins & Co. as proprietors of the Occidental. The [Daily Intelligencer, September 12, 1879](https://washingtondigitalnewspapers.org/?a=d&d=DAILINT18790912.1.3) calls Collins the hotel’s “principal owner and proprietor.” The livery probably belonged to that property. No separate title or lease for the stable has been established.

The [1876 directory, p. 73](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll2/id/10120) lists “Stevens, C, hostler, Occidental Hotel.” A hostler tended horses. The address associates Stevens with the hotel, but does not place him in this building in May 1878. The [Puget Sound Dispatch, January 26, 1878](https://washingtondigitalnewspapers.org/?a=d&d=PSD18780126.1.6) describes a new Concord omnibus serving the hotel. Its first trip met the steamer *City of Panama*. Townspeople could order it through the hotel. The report does not say where the team was kept.

**A misleading address.** W. H. Bow appears at the Occidental in [1876](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll2/id/10094) and [1879](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll2/id/2619). His [1877 advertisement](https://washingtondigitalnewspapers.org/?a=d&d=DAILINT18770529.1.4) puts his Union Livery Stable at First and Main. There is no firm basis for putting his business here. The large building lettered LIVERY STABLE in the foreground of AG is also separate.

**How the roof fits.** Run `python3 fit_hotel_stable.py`. Using a 13.5 m ridge estimated from the map, the roof edges relative to point 276 in AG, AV, J and [K](http://127.0.0.1:3000/?photo=K&mark=7VMEOHP22UHUC) give a bearing 30.5° north of Mill. The [Lava Beds view P](http://127.0.0.1:3000/?photo=P&mark=7VMEOHP22UHUC) was reserved as a check. Its visible eave fits better, though the peak itself still misses the photographed mark. All five cameras and the survey point stay fixed. The 1878 model assumes the enclosure and window visible in 1881 were already present. The rear doors and finishes are conjectural.

### Occidental Hotel

[Walk to the gallery](http://127.0.0.1:3000/?place=occidental) · [Fit the hotel](http://127.0.0.1:3000/fit.html?site=S141&photo=P) · [Compare the photographs](http://127.0.0.1:3000/Occidental-Hotel.html)

**The wooden hotel.** On the corner between James and Mill, the Occidental faced southwest across Pioneer Place. [John Collins & Co.](https://washingtondigitalnewspapers.org/?a=d&d=PSD18780622.1.7) ran it in 1878. That January the hotel sent its new [horse-drawn omnibus](https://washingtondigitalnewspapers.org/?a=d&d=PSD18780126.1.6) to meet the steamer *City of Panama*. The probable livery [behind the hotel](http://127.0.0.1:3000/?place=hotelstable&site=S143) has its own gable. The later brick hotel on the fire insurance maps had a different footprint.

**Reading the photographs.** In [the Lava Beds view P](http://127.0.0.1:3000/?photo=P&mark=7C7OLJYYRNLFE), follow the roof past the smaller gable and three skylights to its far end. The [Garfield memorial in J](http://127.0.0.1:3000/?photo=J&mark=7C7OLJYYRNLFE) shows the opposite long wall. The [library copy](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll4/id/1297) dates that gathering to September 27, 1881. [Kellog’s 1874 view L](http://127.0.0.1:3000/?photo=L&mark=VX4C4VJIFXXAM) shows three upper windows, two lower windows and a diamond between the crossed rails. Those details predate the memorial. The crowd, flags and bunting belong to the occasion.

**What fixes the shape.** Run `python3 fit_occidental.py` to reproduce the fit used in the walk. Forty-two measurements in J, P and L constrain the roof edges, gallery, openings and stacks. The solver minimises image errors scaled to metres at each feature, with extra weight on J. It keeps the three Viewfinder controls fixed at the two projecting gable peaks (263 and 284) and outer rail (283). The frontage runs 55.3° clockwise from Mill. The long ridge measures about 31.9 m over a wall about 30.8 m long. The old 20.8 m estimate ended the roof too early. A common gutter height and perpendicular ridges are assumptions. The full length of the rear wing in May 1878, positions of the hidden doors, step count, yard grade and paint colours are less certain.

**Checks.** [Across the livery in AV](http://127.0.0.1:3000/?photo=AV&mark=7C7OLJYYRNLFE), [east along Mill in K](http://127.0.0.1:3000/?photo=K&mark=AB3SGNYEZW5U4) and [Robinson’s AG](http://127.0.0.1:3000/?photo=AG&mark=AB3SGNYEZW5U4) provide 26 further measurements. These are withheld from the shape fit. The cameras and survey controls still share the Viewfinder solution. The two peaks project about ten pixels high in P. Neither the camera nor the photograph has been shifted to disguise that difference.

## From Cherry to the Occidental · block 28

[Start on Second](http://127.0.0.1:3000/?place=block28), [look across James from the Occidental](http://127.0.0.1:3000/?place=dispatch), [enter the alley](http://127.0.0.1:3000/?place=jamesAlley) or [stand on Front](http://127.0.0.1:3000/?place=masonic). [Compare the building outlines with the 1884 plan](http://127.0.0.1:3000/survey/block28/index.html). The alley runs down the middle of the block from Cherry to James. The covered sidewalk ends at the trees before Yesler’s first house.

* **Masonic Hall · S500.** In [AM](http://127.0.0.1:3000/?photo=AM&mark=KF5X5X6QN4POG) and [AK](http://127.0.0.1:3000/?photo=AK&mark=BOB2NWLZLQZNC), look above the foreground shops for a dark upper wall with three pale openings and a contrasting rake. [AV](http://127.0.0.1:3000/?photo=AV&mark=KF5X5X6QN4POG) gives an earlier view from a different direction. The west peak (203) and southeast eave (188) imply a roof about 9.1 m wide and 16.2 m deep. [Glover’s 1878 drawing](https://www.loc.gov/item/75696660/) marks the prominent gable as 12, Masonic Hall. The [1884 plan](https://www.loc.gov/item/sanborn09315_001/) shows jewelry and an outside stair nearby. The identification rests on the combined evidence. The December 28, 1877 [Daily Intelligencer](https://washingtondigitalnewspapers.org/?a=d&d=DAILINT18771228.1.3) describes the show windows. On January 12, 1878 the [Dispatch](https://washingtondigitalnewspapers.org/?a=d&d=PSD18780112.1.5) reported W. G. Jamieson’s move into the lower floor.
* **Rear dwelling · S502.** A [May 10 advertisement](https://washingtondigitalnewspapers.org/?a=d&d=DAILINT18780510.1.1) places a watch repair room at a residence immediately behind the hall. A [July notice](https://washingtondigitalnewspapers.org/?a=d&d=PSD18780720.1.4) names J. L. Jamieson. The small dwelling on the later plan is a candidate. The exact lot and outline are uncertain.
* **James Street · S503–505.** The [Dispatch masthead](https://washingtondigitalnewspapers.org/?a=d&d=PSD18780413.1.2) puts its offices on James. On [May 1](https://washingtondigitalnewspapers.org/?a=d&d=DAILINT18780501.1.1), Dr. G. V. Calhoun advertised No. 1 in the Dispatch Building opposite the Occidental. The larger two-storey range in Glover is a plausible site. An [attorney’s notice](https://washingtondigitalnewspapers.org/?a=d&d=DAILINT18780115.1.1) mentions premises next door. Two small law offices appear on the 1884 plan. Their number and widths in 1878 are estimates.
* **[Butler house · S501](http://127.0.0.1:3000/?place=butler).** The small pale gable in [AE](http://127.0.0.1:3000/?photo=AE&mark=OV6KKLJ4MH6XW), [AF](http://127.0.0.1:3000/?photo=AF&mark=OV6KKLJ4MH6XW) and [AV](http://127.0.0.1:3000/?photo=AV&mark=OV6KKLJ4MH6XW) uses 222. Projecting the eaves onto that plane gives a span of about 6.4–7.4 m. The yard drops locally to clear the visible wall. Viewfinder supplies the name. The [1879 directory](https://cdm16118.contentdm.oclc.org/digital/collection/p15015coll2/id/2618) gives Hillory Butler’s address as James and Mill, which does not confirm this corner. Survival to May 1878 is tentative.
* **Remaining roofs.** [H](http://127.0.0.1:3000/?photo=H) and [E](http://127.0.0.1:3000/?photo=E) show a broken line of parapets, galleries, the outside stair and trees. The model extends Yesler Hall to Front, keeps the stair gap and interprets six smaller storefronts. The pair of gables toward Second, two yard buildings and the open ground on the Cherry side follow Glover. The 1884 sheet helps set lot widths and the alley. Its much denser Cherry frontage is later evidence. The signs, shop divisions, sheds, fences and planting are approximate. Close views of 188, 203 and 222 offer a foreground cutaway to see past later roofs. Turn it off to inspect the occlusions. The surrounding block still represents 1878.

## The Cherry Street ascent

Cherry Street follows the four intersections traced from the 1884 Sanborn layer. In `cherry.py`, the cross streets come out at −48.92, −43.01, −31.88 and −16.91 m in model coordinates. The first block is an interpretation of the street and sightlines in Q and R. From Second to Fifth the roadway climbs evenly, by `cross_streets` in `grades.json`. The implied rise of about 32 m to Fourth is approximate. The Front Street grade stays fixed. The new slope blends into the neighboring blocks.

Third stood on a false ridge between Columbia and James. S shows the corner of Columbia near the height printed in 1884, 5 m lower. R, T and AL put the foot of the fence east of Third at Cherry 2.7 m lower, which is still 2 m above the printed height, with a steep bank up to the lots. `Third from Columbia to James` in `grades.json` holds these levels. S is of 1878, by its match with F, so Third was already down at Columbia. No photograph of 1878 reaches the crossing of Cherry, which may have been cut a little later. The roadway at Cherry is hidden. It now rises evenly toward that fence at about 9 in 100, with a short bank on the west down to the shelves of S429 and S430. The foot of the fence at Third and James stands on the older ground in AG, AV and AL, three views from 1865 to 1882. That is the lot. The road beside it is 4 m lower in J, as printed in 1888, and `James from Second to Fourth` lowers it. The ground below Trinity church is raised by 1 to 1.5 m, to the feet of the houses in J, T and AL.

The houses of the street follow R and Q on the outlines of 1884, with T, AL and AV for the depth. The building at point 224 is one of 20 m with a stepped front, not a narrow shop. The Terry house is a Gothic cottage. S163 on James has its ridge along the slope. The house at Fourth and James (S2023) is in R in January 1880, in T and AL, and on the plan of 1884. AG and AV of the 1860s show a barn a few metres farther south. Which of the two stood in 1878 is not known. S1038 shows only in Q and was gone by January 1880. The undertaker's shop and the shed behind it are in the photographs but not in the print, and may be later than 1878.

Open `?place=cherry&photo=Q&split=1` and compare R, taken a little farther north. Look for the projecting shop signs, timber gallery rail, long side of Yesler Hall, chimney over the hip roof on the right, the bay on the left and the Baptist cupola. The spring-bed and undertaker signs are visible in both. The two photographs share nine measured points and have little separation between their cameras. They are useful for identifying details but weak for determining depth on their own. For the upper slope, S and T add views from across the water. Use `?photo=Q&mark=AEJD7A3BEDGV6` to switch among the cupola observations.

| Controls | Interpretation |
|---|---|
| 211, 224 | Hall rear eave and shop parapet on opposite sides of Cherry. |
| 175, 244 | Chimney caps. Roof shape, setbacks and story heights were estimated around the first. The second is a reference only, because AL disagrees with its solved place. |
| 215, 266, 243 | Roof, projecting bay house cornice and cross-gabled house above Third. Point 243 was solved about 10 m too far east and is a reference only. |
| 333, 332, 262 | Baptist cupola, Methodist spire and the earlier Methodist corner pinnacle. |
| 12, 97, 214, 301 | Burnett gable, house above Columbia, 325 Columbia and the Terry house. The last point is the tip of its west gable, which AV, T and AL put 2.7 m farther north-east. |

Rear walls, orchard planting, fences and the parked wagon are conjectural. The wagon is set aside to leave a clear route. R shows snow while the walk keeps its wet dusk setting. S and T are later evidence, and the industrial waterfront visible in those images is only partly represented.

## Evidence and uncertainties

Viewfinder dates Kellog’s Front Street view to 1878 and Peterson’s wharf panorama to June 1878. Other stations have date ranges or only a lower bound. They supply additional angles. The reconstructed town combines evidence from different dates. A lower bound alone does not establish a photograph’s year.

The snapshot in public/survey/controls.json records station IDs, date windows, photo IDs, blob URLs, camera poses, horizontal fields of view, 274 solved points and 847 positions across 51 photographs. These include 846 Viewfinder observations and one local west peak pick in AP. Of those points, 218 occur in multiple photographs. The geometry uses 196 points with 709 observations. Seventy-eight points serve as references only. Image coordinates are normalized from the top left. The original project uses a bottom-origin vertical coordinate. Use the stable ID strings for updates. Numeric indices are local to this export. The two extra photographs AW and AX add 38 local image picks, bringing the total to 53 photographs. AP, AW and AX link to library prints. The other views link to their source stations.

| View | Viewfinder dates | Measurements | RMS at 900 px wide | Evidence and interpretation |
|---|---|---:|---:|---|
| A · Front Street south | 1878–1883 | 23 | 1.94 px | The 13.53 m dockhouse ridge and the southwest wall seen in F constrain the roof. The new dockhouse finial marks the end of the gallery. |
| B · Windward and the shed | 1877 or later | 10 | 2.31 px | The shed ridge spans 12.94 m. Its estimated width is 6.84 m. Windward’s bow and stern are about 53.4 m apart. |
| C · Front Street north | 1871–1889 | 12 | 5.96 px | Measured parapet corners span 10.71 m. The clock has a discrepancy of 19.6 px. |
| D · Yesler’s steam mill | 1865 or later | 7 | 1.25 px | Two roof points span 62.01 m. The mill uses them as a common ridge. Two lamp bases and hand-picked tops suggest heights of 2.98 and 3.35 m. |
| E · Kellog, Front Street | 1878 | 8 | 7.08 px | The pole and parapets locate the near street. The west porch corner at the far end misses by 13.4 px. See I for a closer look. |
| F · Peterson, from the wharf | June 1878 | 31 | 1.05 px | The panorama ties the dockhouse, four neighboring gables, school, university, Frye buildings, Shoudy home and square tower to the same hillside. |
| G · Elephant Store | 1878–1883 | 20 | 2.49 px | Four gable peaks also appear in F. The distant tree and houses suggest the Denny Hill skyline. |
| H · North from Mill Street | 1871–1889 | 16 | 1.66 px | The opposite view of E places the western chimney and shop corners. The camera falls behind the inferred grocery block. |
| I · Occidental Grocery | 1865 or later | 9 | 3.43 px | Two chimney tops, an eave and a porch span of 10.00 m constrain the corner grocery. |
| J · Occidental Hotel | 1871 or later | 7 | 2.38 px | Two gables, the south gallery and the stable behind the hotel. |
| K · Mill Street east | 1871 or later | 18 | 2.93 px | Paired finials set an 18.4 m frontage. The fixed camera is only about 0.12 m above the estimated wharf. |
| L · Mill Street west | 1874 | 16 | 2.40 px | Kellog’s reverse view places the furniture store, Wisconsin House and the harness sign. |
| M · Commercial Street north | 1877–81 | 18 | 3.05 px | The bank, projecting clothing sign and two cornices define the view toward Mill. |
| N · Commercial Street shops | 1877–81 | 26 | 2.03 px | The survey set a 31.5 m frontage on the Brunswick, since corrected to 28.6 m. The bank and corner shops repeat in M. |
| O · Commercial Street in snow | 10 January 1880 | 20 | 2.13 px | This later photograph checks the neighboring shop fronts. |
| P · The Lava Beds | 1865–77 | 19 | 4.77 px | Earlier view from South Second toward both hotel peaks. The low houses and sheds are approximate. |
| Q · Cherry from Front | 1871–88 | 9 | 2.80 px | Shop parapets and chimneys align the street. The station date range is wide. |
| R · The January snowfall | 10 January 1880 | 10 | 2.36 px | Snow outlines the grade at the cross streets and the planted margins. |
| S · Peterson, Columbia hillside | summer of 1878, survey 1880–81 | 18 | 1.57 px | The church, the gable of 325 Columbia and the houses to the north tie together the two panoramas S and F. |
| T · Across the bay, First Hill | 1880 or later | 16 | 1.34 px | The cupola, cross gable, bay-window house and the Terry house are visible from the water. |
| U · Judkins panorama | 1884–88 | 43 | 2.43 px | Later view south over Third and the campus. Rainier was hand-drawn onto the negative. |
| V · Pike valley, university | 1877–81 | 21 | 1.68 px | Station 2874, left half. |
| W · Pike valley, Elliott Bay | 1877–81 | 18 | 2.72 px | Same camera position looking west of Second. |
| X · Across the clearing | 1871–81 | 17 | 0.93 px | Gables and the picture shed below the camera. |
| Y · Prosch, Third Avenue | 1871–84 | 19 | 3.00 px | Cottages, the ell and the campus skyline. |
| Z · Second Avenue | 1878–83 | 24 | 3.13 px | Eaves and chimneys across the slope. |
| AA · Savery residence | 1878 or later | 11 | 1.23 px | View uphill toward the front balcony. |
| AB · From the cupola to the mill | 1871–77 | 19 | 2.65 px | Mill stack and three roof points. |
| AC · South of Yesler’s wharf | 1878–83 | 22 | 1.33 px | Freight house and wharf-end warehouse. |
| AD · Front Street from Washington | 1871–74 | 20 | 3.88 px | School west gable and south elevation. |
| AE · First Yesler home | 1859 | 6 | 1.70 px | The cornice and south wall show the early house. |
| AF · From Front | By 1865 | 6 | 3.81 px | The Pioneer house appears above the Yesler home. |
| AG · Robinson | 1865–71 | 22 | 3.03 px | Settlement before the later Commercial Street shops. |
| AH · Commercial Street | 1865–71 | 18 | 3.68 px | San Francisco Hotel chimney and gable. |
| AI · Commercial from Main | 1871–84 | 15 | 1.51 px | SPL 22960, earlier storefronts. |
| AJ · Pony Saloon | 1871–84 | 13 | 1.71 px | SPL 40427, eastern frontages before the Brunswick. |
| AK · Dispatch | 1871–74 | 10 | 3.00 px | SPL 22886, eastern colonnade. |
| AL · King Street | 1881–82 | 30 | 3.77 px | South wall of Arlington House. |
| AM · Washington crossing | 1871–74 | 25 | 3.28 px | Earlier raised walk and parapets. |
| AN · Jennings and San Francisco Store | 1871 or later | 5 | 1.83 px | Cornices and display bays. |
| AO · Dexter Horton bank | 1871 or later | 5 | 1.13 px | Fixed upper step and lower boards. |
| AP · Felker House | c. 1880, SPL | 1 | 4.68 px | Local Peiser camera fit. West peak only in this table. |
| AQ · Coal wharf | 1877 or later | 15 | 1.86 px | West gable and two levels of gallery. |
| AR · Denny Hill | 1865–81 | 11 | 1.55 px | Distant view of the peninsula. |
| AS · King Street | 1877 or later | 5 | 0.25 px | Depot and rail yard. |
| AT · Sash and door works | Undated | 7 | 4.18 px | Factory sign and stack. |
| AU · Beacon Hill | 1878–88 | 29 | 1.99 px | Looking across the southern flats. |
| AV · Across the livery stable | 1862–65 | 52 | 1.24 px | Compare the small roof cap in P and the probable livery behind the hotel. |
| AW · Plummer home | Local, disputed | 19 | 5.40 px | West and south gables, chimneys and verandas. |
| AX · West porch | Local, disputed | 19 | 7.82 px | West porch, corner post, eaves and upper sashes. |
| AY · Peterson dock panorama | 1878, lettered on another print | 15 | 1.78 px | Two peaks on Front, then two smaller roofs toward the corner gallery. |
| AZ · Front before the fill | 1865–71 | 11 | 1.23 px | Viewfinder 14. South eave, chimney and two side openings at point 179. |
| BA · Winter on the waterfront | 1871–77 | 19 | 1.07 px | Viewfinder 13. Compare the west end before the grade changed. |
| BB · Pike Street coal wharf, in ruins | Local, about 1881 | 30 | 0.96 px | Bare piles of the wharf below Denny Hill. The roofs above the shore fix the camera and were fitted with it. |

The check holds all 47 Viewfinder poses and the local AP pose fixed. Reprojecting every measured control gives a median error of 1.32 px and an RMS of 2.68 px at a common image width of 900 px. This is a consistency check on the Viewfinder solution. The observations contributed to the solutions they check. The errors say little about absolute accuracy, hidden walls or the fit of complete silhouettes. Earlier comparisons used only a subset of the first four photographs’ points. Outliers are retained here.

The old dockhouse width estimated from A alone was 7.59 m. F places the southwest wall farther from the ridge. An earlier fit of the eaves to five hand picks in A and F gave 9.37 m with a residual of 3.46 px RMS at 840 px wide. S063 now uses the full building fit in `fit_brotherhood.py`, giving a width of 9.50 m. Run `python3 fit_brotherhood.py` from the repository root to print residuals for each feature. Additional two-view fits in F and G set four street gable widths and roof drops. See fitfacades.py and public/survey/facades.json for picks, dimensions and residuals. The earlier one-view fits remain in controls.json for comparison. The shed uses its single-view fit with 6.35 px eave RMS at 900 px wide.

Street grades, building depths, storefront text, the earlier shoreline, log rafts, foliage, Denny Hill terrain and lighting are interpretations. The distant scenery extends beyond the ground that can be walked. B, H, V, X, AB, the school detail of AD, AE, AF, AG and AO offer reversible cutaways confined to photo mode. The physical walk retains its selected frontage. Early camera stations can be near or below the later street grade. The cutaways hide foreground geometry for comparison.

## Build and check

Run `npm ci`, `npm run build` and `npm test` with Node 22.12+ or Node 24. Third-party license notices are in dist/licenses.txt. The built site needs no Node installation. Source images, geometry and the overview run without a live Viewfinder API connection.

To regenerate, install NumPy and SciPy in your Python environment. Run `python3 trace.py` for the street coordinates, `python3 verify.py` to check the cameras and reproduce the single-view baselines, `python3 fitfacades.py` to recompute the paired roof fits, and `python3 town.py` to regenerate the town from the stored fits and campus. To regenerate the included regional files after changing terrain, install Pillow and ensure curl is available. Run `python3 farfield.py` after `town.py`, or `python3 farfield.py shore` for the near relief alone, and then `town.py` once more so that the houses outside stand on it. The first run fetches the public elevation tiles and HDR panorama into `far-cache/`. Then test and build as above. The campus mesh is supplied as a baked asset. The anchor table includes selected source measurements with uncertainty fields. Viewfinder edits require a new snapshot and review.

Ground elevations are in `grades.json`: street profiles, hill sections, spot heights, yards, beaches and the Beacon Hill contours, each with its evidence. The notes at the top of the file explain the units and shapes. `town.py` assembles the surface and the modules decide how neighbouring pieces blend. Floors, decks and plank walks stay with their buildings. After an edit, run `python3 town.py`, and `python3 beacon.py` if Beacon Hill or the southern shore changed. `farfield.py` also blends the distant relief into the edges of the town. `npm test` fails if the bake is older than the street levels in the file.

Shared code to reuse when adding a building or view:

- `grades.py` loads `grades.json`. `bench` shapes a yard from it and `plane` gives the height of a sloping one.
- `slopes.py` maps the slope of the ground and the grade of each street, and needs Matplotlib.
- `campus.py` gives the ground of the baked campus and moves its mesh to the heights in `grades.json`.
- `building.py` fits, checks and draws the files in `buildings/` from the pieces in `kit.py`.
- `sightlines.py` traces a photograph through the baked town, to see what hides what.
- `viewfinder.py` holds the camera poses, scan sizes and pixel projection for the fit scripts. `verify.py` keeps its own projection as an independent check.
- `fittings.record(site)` in `architecture.py` notes the mesh and collision runs of a structure for the photo editor.
- `save_sites` in `inventory.py` updates records in `register.json` without moving the others.
- `src/places.js` lists the starting views behind `?place=` links, each with the way there on foot from one of the lines in `src/streetLines.js`. `src/placeName.js` gives the part of town and the nearest street corner for the heading, and `src/compass.js` turns the dial beside them. `python3 corners.py` finds every corner where two streets of `glover.py` cross and writes `public/survey/corners.json`. Run it after changing a street. Farther than 150 m from any corner the heading gives the direction from the last one. The tests check that every linked place can be reached on foot. `src/settings.js` opens the settings menu and remembers its choices.

The tests verify projection at full scale and with an offset 3× crop. They decode the campus, base and all streamed detail files, check indices, check the street lines at 10 cm intervals, and verify Three.js camera projections. Additional checks verify the open bay, the two elevation grids and the summit bearing. They also check proximity of decoded mesh vertices to 191 modeled controls as a regression check. The tolerances are 34 cm for most vertices and 50 cm for chimney tops measured at the centers of rectangular caps. This test can detect displaced models but cannot validate the identity of a nearby vertex. At runtime the campus, terrain, coarse geometry and collision index stay resident. Medium and fine details stream within 161 and 85 m of tile centers with a 48 m look-ahead. Photo mode extends these radii to 240 and 145 m, and the wharf panorama, J through R and U through AA use 500 and 282 m. S, T, AB and AC extend to 925 and 465 m for views across the bay and down from the campus. Assets unload beyond another 72 m. Details can pop into view, especially after jumps. Only exterior navigation is modeled.

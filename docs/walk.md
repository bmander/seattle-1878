# Use the walk

Serve the contents of `dist/` over HTTP. Run `python3 -m http.server 3000 --directory dist` from the extracted project and open [the map](http://localhost:3000/?map=1). WebGL 2 is required. To deploy under /1878/, copy the contents of dist there, including the coast, distance and survey directories and the negative tile coordinates. Serve .bin and .gz as binary data. The loader accepts gzip bytes or transparent decompression. Keep the trailing slash. Deploy the whole directory together.

- M opens the map, turned to the street grid, with north to the upper right. It shows the town of the walk’s own date, and its slider moves that date. Click a building for its photographs and research and **Go to this building**, a gold dot for the photographs taken there, or open ground to stand on that spot. The search box finds buildings, corners, photographs and the places all over town that are good to start from. **Layers** has the photographs, the names, the 66 ft rights-of-way, the evidence for each building and the Sanborn maps of 1884, 1888 and 1893 underneath. Escape closes what is open on the map, then the map. T displays the local map and geometry cache count.
- In a photograph, point at a building to see its name and click it to read about it. **Go to this building** ends the comparison and stands you before it in the year of the photograph. **Show on the map** draws the line from the camera to the building. **Show the model here** cuts the building out of the scan, so that the model shows in its place. Escape first closes the panel and then the photograph.
- A gold funnel marks the place and direction of a historical camera. Click or tap its frame or rays to move there. P or **Photo funnels** in Settings toggles them. Shift+P opens the comparison associated with the last place you chose. All 54 views are also accessible from the map or Details.
- Use the slider for opacity, or press Model or Photo. Choose Details for measurements, cutaways, other photographs and the split view with a movable seam. Scroll or use + and − to zoom. Drag the image to pan and click the magnification to reset. Show controls places a ring on each measured image position and a cross at the projection of its solved point. Pick a ring or use Inspect a landmark for a close-up. Choose See followed by another view letter to find the same point in that photograph. The URL follows the active photo and selected landmark. The optical treatment is disabled in photo mode to keep the projection linear. Left and right arrows cycle through photos when the slider is unfocused. Escape or Walk returns to the previous walking position. B hides the obstructing west shops. H hides the grocery block. Clear the corresponding checkbox to restore those models and inspect the conflict.
- Spread two fingers to zoom in and pinch them together to zoom out, or use the mouse wheel. Magnification ranges from 0.65× to 5×. Press 0 or tap the magnification to restore the usual field of view in place. The map and photograph viewer keep separate zoom controls.
- Use 1–8 to go to the numbered landmarks. Drag the scene to pan. Dragging right turns the camera left and dragging down tilts it up. Double-tap or double-click visible ground, a boardwalk or the wharf to hop there while keeping the current heading and zoom. The clock moves on by the time of the way on foot. Use WASD or the arrow keys for continuous walking. Shift runs. C toggles the photo grain, T the live tile map, H hides controls, [ and ] move the date by a year, the comma and the period the time by an hour, F toggles fullscreen where supported and R returns to the university.
- The bag at the top, or I, opens the inventory: the telegram that you carry and the money that you have earned. This browser keeps it. Telegrams wait at the Western Union, `?station=telegraph`, and [Telegraph messenger](telegraph.md) tells more.
- The Settings button holds the sounds and their volume, the photo funnels, the photo grain, the live tile map, and the frontage and grade of South Second Street at Mill. The walk remembers the sounds, the funnels and the grain in this browser. `?ccd=0` opens a link without the grain.
- M also gives direct walking starts at the Occidental Hotel (`?place=pioneer`), Mill and Commercial (`?place=corner`) and on Commercial looking north (`?place=commercial`).
- Use `?place=cherry` and `?place=downhill` for the two ends of Cherry Street.
- Start on Denny Hill with `?place=denny`. Press Shift+P for the Judkins panorama. Open V and W to switch between the adjoining halves of station 2874. Try `?place=denny&photo=V&mark=I6OBUXC5LXDOW` to find the east gable of the Pike cottage in three views. Use `?place=summit` to look uphill from the university.
- Try `?map=1`, `?photo=E`, `?photo=F&split=1`, `?photo=F&mark=TFOIDYVQBR5TI` (west dockhouse peak), `?stop=6&tiles=1` or `?stop=8`. The debug switch exposes window.study.

## The opening

Without a link the walk begins on Denny Hill, late in the morning of March 7, 1886, looking south over the town and the bay to Mount Rainier. That view is there at once as a picture, and one can look around in it while the walk loads behind it: drag, use the left and right arrow keys, pinch or turn the wheel. The controls already say what they say in the walk. Settings and full screen answer early. Any other button, key or date that is pressed waits, with a gold ring around a button, and takes effect when the walk is there. A small sign above the hours says that the walk is still coming.

The walk then takes over in the direction in which one is looking. For somebody who only looks, it waits until the whole town of that day stands, so that no house appears later. A key to walk, a double-click on the ground or a press of a button brings it as soon as the ground, the walls and the houses within 150 m are there, and the farther ones follow. If the browser asks for reduced motion it changes over at once instead of fading. Without WebGL 2 the picture stands still.

A link with a place, a photograph, an engine, a year or a view shows the town growing from the village of 1851 up to the year of the link, and then fades to that view. The line of the years is the bar of the load: its first half follows the bytes that have come and its second half the building of the walk, at the end by the squares of streets and houses that are still to come. A line above it says what is being made, with a ring that turns also while the page is too busy to do anything else. `?intro=0` starts at the university in 1878 without either, as does `?ui=0`.

`src/entry/` is the picture. `gate.js`, the first script of the page, decides how a visit opens and asks for the front of the picture before all else. `index.js` turns the picture and keeps what is pressed, and `view.js` draws it with WebGL, without three.js. It is a cube of six faces, about 450 KB together, listed in `faces.js`. A poster of the first look and all faces in a few pixels lie within the page and fill in until the faces come. The files of the walk start after them. `src/lens.js` has the lens, the speed of turning and the limits, and `src/film.js` the grain, for the picture and the walk alike, so that nothing jumps when one takes the place of the other. `cover`, `arrive`, `along` and `reveal` in `src/main.js` are the side of the walk. `node test/check-entry.mjs` tests it.

`src/opening/` is the growing town. `index.js` is a small script within the page. `downloads.js` starts the downloads for both ways to open, before the viewer has come. `src/files.js` lists the files for it and for the walk, and `build.mjs` adds their sizes and the tiles around the first view. `stage.js` draws the town in a worker, so that it goes on growing while the page is busy, or on the page where a browser cannot do that. `bake.mjs` makes the model of `dist/opening/town.gz` during `npm run build`, from the same buildings, streets, wharves and tracks as the walk, simplified to about 140 KB. `views.js` holds the camera. `node test/check-opening.mjs` tests them.

The first picture of the growing town, the point with Dzidzilalich in 1851, is part of the page itself, so it shows before any other file has come. The canvas draws the same view and fades in over it. `node src/opening/poster.mjs` makes that picture, `poster.webp`, from the built `dist/`. Run it after a change to the look of the opening, to its first camera or to the village of 1851, and build again. It needs Playwright.

## Move through the years

The line along the bottom holds the date. Drag it and the town around you is built, burns and is cleared while you stand still. The walk begins on March 7, 1886, and the line runs from July 1851 to 1893. Links without a year show May 1, 1878. Press `[` and `]` for a year back and on, with Shift for a month. The dots are dates to jump to: Dzidzilalich, the first cabins, the Battle of Seattle, the maps, the fire and Koch’s view. The ground changes as well. In the first years the point south of Mill Street is almost an island beside a salt marsh, Front Street runs along an ungraded bank, and firs stand close behind the town. The small ticks above the line are the photographs taken near where you stand. H hides the line with the other controls.

Click a building to read when it was built and when it went, with the reason and the sources. The two dates move the walk to its first and last year. Where we only have bounds, such as two maps with and without the house, the date is a guess between them and the panel says so. One of the two is such a guess for 991 of the 1,022 buildings with a footprint. Opening a photograph moves the date to the best date of that photograph, and the model shows the town of that date. The line above the title gives the range in which the picture was taken and the month of the model. Every camera goes by the same dates as the walk, so two photographs of one month show the same buildings. **Walk** goes back to the date you left. `?year=1885` opens the walk in a year.

* `data/chronology/*.json` holds the dates that somebody has looked into, by building, wharf or line. [ERAS.md](ERAS.md) gives the form.
* `chronology.py` adds the guesses and writes everything into `public/coast/index.gz`. It takes about 20 seconds and needs no bake. `python3 -m seattle.chronology check` lists buildings without a reasoned date and dates that contradict each other.
* `later_years.py` draws one year for each building of the later town that has only bounds, and lets a building of 1878 with a guessed end go when its successor comes. Run it after a change to `data/chronology/` or `data/later/records/`, and `chronology.py` after it. `python3 -m seattle.later_years check` lists buildings that still share their ground in the same years.
* `owners.py` gives each corner of the baked mesh the building or thing that it belongs to. This is part of `python3 -m seattle.town`. The graphics card then leaves out whatever does not stand at the date.
* `src/time.js` holds the date, `src/lives.js` the lives and `src/timeline.js` the line. `node test/check-time.mjs` tests them.
* `src/sunTrail.js` holds the sun of the days that go by and `src/meanSky.js` the sky behind it. `node test/check-sun.mjs` tests both.

Streets, grades, wharves and tracks change with the date as well. When a house comes up where you stand, you are set down beside it, and on your old spot when it is free again. The date moves without changing the light: an evening stays an evening, and only the clock differs with the season. The engines of 1878 and the sounds of that evening are there from the middle of 1877 to the middle of 1879.

### The hours of a day

The walk begins just after sunset, in the light it was painted for. From then on the clock keeps real time, a second of the town for every second, so whoever stays for an hour sees the night fall. A hop moves it on by the time that the way would take on foot, at 1.4 metres a second: 100 metres cost 71 seconds. A photograph keeps its own hour, and the time spent with it is added on the way back. While the page is hidden the town waits. The trains, the cars and the mill do not catch up after a hop. The strip of skies above the line of the years goes on from there. It shows about a week, each hour in the colours of its own sky, with the arc of the sun by day and the phase of the moon by night. The needle in the middle is where you are. Drag the strip or flick it, turn the wheel over it, or click a place on it to glide there. The comma and the period go back and on by an hour, with Shift by a day. With the strip in focus the arrow keys move a quarter of an hour, with Shift an hour, and Page Up and Page Down a day. **Evening** returns to the hour of the first light on the same day, and shows once ten minutes have gone by. Links keep the hour, and `?hour=6.5` opens the walk at half past six in the morning.

* `src/sun.js` finds the sun, the moon with its phase and the turn of the stars for the latitude of Seattle. The clock goes by the sun, so that noon is when it stands highest.
* `src/daylight.js` has the skies by the height of the sun, one table for the morning and one for the afternoon. The shaders still mix their colours for the evening and multiply them by the light of the hour. Lamps and lit windows are kept apart from that. In the evening itself every shader goes its old way. As the time goes by, the light follows it every five seconds, and the rest of a still picture does not move.
* `src/sunShade.js` draws the shadows of the sun and the moon into two maps, a fine one around the eye and a coarse one of the town. They are drawn again only when the light, the date or the place changes.
* `src/stars.js` draws the 1,659 stars down to magnitude 5.2. `python3 -m seattle.tools.stars` makes the file.
* `src/ribbon.js` is the strip. `node test/check-hours.mjs` tests all of this.

The colours are chosen by eye. The moon gives more light than a real one. The weather of the hour changes them, see below. The windows go dark one after another before midnight and some light up before dawn. The birds, the hammering and the pianos keep to their hours. The mill works through the night. Photographs are always compared in the light of the evening. `?off=shade` leaves out the shadows, to compare.

### The seasons

Trees, brush and grass follow the date on the slider. The town was painted for the first of May, and on that day nothing about them has changed. In the middle of April the fruit trees bloom while the maples are only coming into leaf. The grass is dry by August, the maples and orchards turn in October, and by December only the firs and the evergreen part of the brush keep their leaves.

* `src/season.js` has the calendar of each kind of plant: when it comes into leaf, turns, falls and blooms. The shaders of the town, of the hills and of the later yards all ask there. No two trees keep the same date.
* `trees.look()` and `trees.leaf()` in `seattle/trees.py` mark the plants of the bake with their kind. The hardwoods of `foliage.py` have one already. For those planted by hand the pictures do not tell, so their height decides: brush, a fruit tree, or else an alder or a maple.
* The bare boughs are a second atlas in `src/horizon.js`, drawn from the same seed as the crowns in leaf.
* `node test/check-season.mjs` tests this.

The dates are the usual ones at Puget Sound and do not follow the weather of each year. The colours are chosen by eye. No fallen leaves lie on the ground. Photographs are always compared in the leaves of May, whatever their month. While more than about one year goes by in a second the seasons run together, for the reason given below for the sun. `?off=season` leaves them out, to compare.

### The weather

The sky, the air and the ground show the weather of the hour. Clouds close the sky and take away the sun. It rains and snows, and some mornings are lost in fog. The ground stays wet for some hours after rain, and snow lies on the ground, the roofs and the firs until it has melted. The sign below the compass gives the temperature with a small drawing of the sky. Hold the pointer over it for the word, the degrees Celsius and the source. The strip of the hours marks rain with lines and snow with dots.

Nobody wrote down these hours in Seattle, so they are worked out from three things. The observer at Olympia noted the rain and the highest and lowest temperature of every day from July 1877 on, and the one at Esquimalt on Vancouver Island from 1872. The Twentieth Century Reanalysis computes the weather of every day from old barometer readings alone. And the airport of Seattle has reported every hour since 1948. `seattle/tools/weather.py` looks for the day at the airport that is most like each day of the walk at the same time of the year, and takes over its hours: clouds, rain, fog and the course of the temperature. How warm and how cold the day became comes from the diaries and the reanalysis themselves, by a rule that was fitted to the thermometers in Seattle from 1894 to 1898.

So a wet week of 1878 is a wet week, but the hour of a single shower is borrowed. `python3 -m seattle.tools.weather check` tries the method on days whose weather is known:

* On days of the 1950s, 62 percent come out rightly as clear, mixed or overcast, against 46 percent for any day of the season. Clear and overcast are confused on 5 percent. Wet and dry are right on 76 percent, against 55.
* In 1897 and 1898 the highest temperature of the day is off by 1.3 °C on average and the lowest by 1.0 °C.
* From 1851 to 1855 nothing is worked out. Each year has the weather of the year twelve years later.
* From 1856 to 1871 there is only the reanalysis. In the years after, it has rain or none as the diaries do on about 80 percent of the days.

Some days show that it fits. Snow lies on 10 January 1880, as in the photographs of that day, and 6 June 1889, the day of the Great Fire, is warm and dry. The first of May 1878 was not left to the method alone. The walk was painted for an evening with gaps in the clouds, and Olympia noted only a few drops that day, so the day that stands in for it is the most similar one with such an evening, the third of 1,148. The Battle of Seattle, 26 January 1856, has a day without a gap in the clouds, for T. S. Phelps wrote that it was fought beneath an overcast and lowering sky.

* `src/weather.js` reads the file and tells the weather of any hour. `src/daylight.js` turns it into light and air for the shaders.
* `src/rainfall.js` draws the drops and flakes over the finished picture, so that a walker who stands still sees them fall without the town being drawn again. A map of what lies overhead keeps them out from under the roofs.
* `src/weatherGlass.js` is the sign below the compass. `node test/check-weather.mjs` tests all of this.

The rain makes no sound, there is no wind, and the bay does not grow rough. Without a graphics card, or with reduced motion set in the system, the drops stand still. Photographs are always compared in the still evening, whatever the weather.

### The sun of the days that go by

The date follows the knob. It gathers speed, runs and brakes, and the gold line ends where it is. In the meantime the sky shows the sun as a camera with its shutter open would record it, like the pinhole cameras that are left out for half a year. Every frame adds the tracks of the days since the last one. Near both ends of a trip these are single arcs. Further on they lie side by side as a band, which moves between the low track of December and the high one of June. The last sun sets as the date arrives, and the still evening comes back.

The tracks stand where the sun was, for the latitude of Seattle and the day of the year. A break in a line is a cloud, by the weather given above.

The sky behind the tracks has the mean colour of all the skies that go by. Night, dawn, noon and dusk count for as long as they last at that time of the year, and each hour has the clouds and the rain of the weather above. The mean is taken of the light and not of the numbers of the screen, as the eye does it with pictures that follow each other too fast. So a summer comes out bright and rather blue and a December dim and grey. The faster the years pass, the longer the time in the mean: at least one day, so that day and night never flash, then the days of about a fifth of a second, and at full speed several years. The moon and the stars are left out. The town keeps the light that it had.

A band that swings across the sky several times a second would flash, and that can bring on a seizure. Above about one and a half years a second the sky shows the whole year up to the date at once. The band then stands still, and only the gaps in it change from frame to frame, with the weather of the years that go by. `check-sun.mjs` counts the flashes at every pace and allows three a second. The hours have the same limit: the faster they go, the more their light runs together, and `check-hours.mjs` counts it. With reduced motion set in the system the date changes at once and the sky stays as it is.

## Share a walking view

Copy the address bar after walking, turning or zooming. For example, [look toward Baxter’s gallery](http://127.0.0.1:3000/#lat=47.604537523&lng=-122.335986489&az=274.834&alt=9.74&fov=78.3211).

The fragment uses map latitude and longitude in degrees. `az` is clockwise from geographic north, `alt` is the angle above the horizon and `fov` is the horizontal field of view, all in degrees. The camera stands 1.67 m above the local walking surface. The lens stays within the viewer’s 0.65–5× zoom range, so very different screen shapes can limit how closely the framing matches.

The figure beside the map button opens the same place, direction, angle and field of view in Google Street View. Google shows the panorama nearest to the place, from the height of its own camera, and takes a field of view of 10 to 100 degrees only, so a wider lens is cut to 100.

Older links end in a `walk` value, which is ignored. While comparing a photograph, `?photo=` and `?mark=` still select the photograph and detail. The fragment keeps the walking view to return to.

## Photos of this spot

The pin button at the top of the walk checks all 105 calibrated frames, including cameras outside the viewer’s current field of view. The dot on each thumbnail projects the ground under your feet. Select a row to fly to the camera. The pin stays aligned as you pan, zoom or fade the photograph. **Photos** brings back the list for the same position. **Walk** returns to your saved view. A link with `?photo=B&spot=1` uses the walk fragment to restore the marker.

Results are grouped by estimated sightline, then sorted by image pixels per metre at your depth. The test uses the current town and campus geometry up to eye level. It omits streamed details and foliage cards. A building in the reconstruction may have been absent at the time of the exposure, so possible obstructions remain selectable. No full scan loads until you select a photograph.

## All photographs

The button beside it opens [all photographs](http://127.0.0.1:3000/photographs.html), a page of its own that loads without the town. It has three views:

- **[Contact sheet](http://127.0.0.1:3000/photographs.html):** every photograph on one page, by period or by where it was taken. Type the name of a building, and the photographs that show it stay lit with a frame around it.
- **[Timeline](http://127.0.0.1:3000/photographs.html?view=years):** every photograph in the year in which it was most likely taken. Point at one to read why. The strip below shows how sure that is, against the number of buildings in the model. Drag it to move through the years. A gold date can be off by more than four years.
- **[One building](http://127.0.0.1:3000/photographs.html?view=building&site=S001):** when it stood, what is known of it, and each photograph that shows it, cut to the building and in order. Distant glimpses are left out until one asks for them.

A photograph opens in the walk, with the outline of the building if one was chosen. **Walk** on the page, and leaving the photograph, both return to the view that one came from, because the page carries it in its address. The page lists the buildings with a name of their own that are in clear view, see **Sighted by** below. The link `?map=S001` opens the map of the walk at a building.

## Inspect a building on the walk

[University](http://127.0.0.1:3000/?stop=1&site=S370) · [Schoolhouse](http://127.0.0.1:3000/?stop=3&site=S000) · [Brown Church](http://127.0.0.1:3000/?stop=4&site=S001) · [Plymouth Church](http://127.0.0.1:3000/?place=plymouth&site=S002)

Click or tap a building to open **Research**. Try the [Second and Stewart gallery house](http://127.0.0.1:3000/?place=stewart&site=S274). Its record links the directory and map study to the later photographs. A gold link opens a source or illustrated study in a separate tab. Expand **Field notes** to read the relevant sections of this document without leaving the walk.

Choose **Points**, a ring in the scene or a named point in the panel to see its surveyed positions. The gold marker follows that point as you pan and zoom. Choose a camera to open the aligned photograph centered on the feature, then use **Walk** or Escape to return to the same selection. Press Escape again or click elsewhere to close it. The [building register](http://127.0.0.1:3000/register.html) also groups photographs by point.

Opening a photograph from a building draws its outline on the scan with its name, and zooms in on it unless the feature has its own crop. `src/survey/silhouette.js` projects the modelled roof, walls and porches through the solved camera and traces their outer edge, so the line shows where the model puts the building, not what was read off the print. It passes behind trees and houses in front. A few listed photographs miss the building, and the label says so. It also says when the building is probably hidden, was not built yet or was gone. **Details** has a switch for the outline. The outline follows the building to the other photographs that face it, and a link keeps it as `?photo=AY&outline=S831`.

**Observed in** lists actual measurements in the 54 photographs shipped with the walk. A camera may have several marks on one building. The list uses the persistent point ID on each mark in `controls.json`. A building can have other reference photos without any linked point in those views. AW and AX have separate local Plummer picks. The architecture editor retains its additional hand measurements.

**Sighted by** lists every photograph of any year whose frame takes in the building, as **Photos of this spot** does for the ground under your feet. Each thumbnail carries the outline of the building, or a ring where the outline would be a speck. Photographs from the lifetime of the building come first, and the number on the tab counts only these. They stand in two groups:

- **In clear view:** the build draws the town of the day of each photograph through its solved camera and sees what is left of every building behind the hills and the houses in front. The best view comes first. Photographs in which somebody found the building by eye are here too. “Mostly hidden” means that less than 40 % of the building in the frame is free, and “taken from here” that the camera stood on it. Trees are not counted, and where a camera or a building of the model is a little off, a photograph can be listed that just misses it.
- **Facing it, but hidden or hard to make out:** the building is within the frame, but a hill or a house should hide it, or it is very small or cut off by the edge. The largest comes first.

Photographs from before it was built and after it was gone are folded up below. Buildings after 1878 have this list too.

The rings indicate the point coordinates even if the model covers them or the local fit has shifted. Building selection uses the first surface hit, exact mesh ranges where available, then the rotated footprints in the active Mill phase. The footprint fallback allows for overhanging roofs, so clicks on shared edges can be ambiguous. The panel uses small precomputed details of observed features. Full-resolution photographs load on selection. Sites with only reference views have no measured crop.

## Camera funnels

All 54 camera funnels share a static buffer of 432 gold line segments in world coordinates. Within half a metre of the camera itself, its wireframe hides to keep the walking view clear. The funnels use the same clipping distance as the town (1,800 m in the street view, 2,250 m in panoramic views). Buildings, trees and terrain can obscure part or all of a funnel. Selection checks for foreground geometry. The map gives access to hidden cameras. Tap a funnel to load that scan. During a walk and on hover the viewer requests no photographs or thumbnails. Where a click would open a photograph, its funnel is drawn again in broad white lines, with the date of the photograph above it, as closely as the date is known. No funnel lights up behind a wall that would catch the click.

The four corner rays in `src/survey/photoGeometry.js` use the right, up and forward axes, horizontal field of view and aspect of the registered photograph. The wireframe extends 8 metres along the optical axis from each station. Its width and height follow the lens and scan proportions. The wireframes keep the same dimensions as you walk and zoom. The renderer moves to the selected camera with quaternion interpolation, respecting reduced motion. It uses the same full-window canvas throughout. The selected scan sits over its projected rectangle with a dimmed margin of the model visible beyond it. `npm test` checks all four corners and the reprojection of each measured feature for desktop, phone and the Details layout at two crop levels.

## The limits of the walk

One can walk wherever something is modelled: First Hill, the streets to Lake Union, Belltown, Beacon Hill, the beach at Marion, and the wharves. The limits are the tide line, the walls of buildings, and 150 m from the nearest building or street. The coal wharf at Pike and the wharves above are open to their ends.

The town has a grid of its own. The bank below Front takes on the colour of that relief over the last sixty metres before y 304, by the same function, `wild` in `src/horizon.js`. Beyond the grid the walk uses the relief of `shore.gz` and the slope of Beacon Hill in `beacon.gz`. `src/outland.js` reads the height from the same triangles that are drawn, and lays a strip of triangles along the edge of the grid so that the two meet. Before that the edge was a ditch, up to 4.4 m deep, that could not be seen from the old limits of the walk. Eight sheds stand on piles over the water and cannot be reached on foot: S478, S481, S810, S1060, S1061, S1076, S1079 and S1080.

On this ground the woods of the relief stand among the houses, so the near and the far view are drawn with one range of depth. `npm test` checks that each district can be reached, that no outlying house can be walked through, that there is no step at the edge, and that the feet stay on the drawn ground.

# Build and check

Run `npm ci`, `python3 -m seattle.town`, `npm run build` and `npm test` with Node 22.12+ or Node 24. The second makes `public/coast/`, which is not in the repository, and needs what is in `requirements.txt`. Third-party license notices are in dist/licenses.txt. The built site needs no Node installation. Source images, geometry and the overview run without a live Viewfinder API connection.

To regenerate, install `requirements.txt` in your Python environment. Run the commands from the root of the repository. `seattle/paths.py` finds the folders. Run `python3 -m seattle.books` for the scanned books in `public/books/`, which needs `curl` and `pdftoppm`, `python3 -m seattle.maps.trace` for the street coordinates, `python3 -m seattle.fits.verify` to check the cameras and reproduce the single-view baselines, `python3 -m seattle.fits.fitfacades` to recompute the paired roof fits, and `python3 -m seattle.town` to regenerate the town from the stored fits and campus. To regenerate the included regional files after changing terrain, ensure curl is available. Run `python3 -m seattle.tools.farfield` after `town.py`, or `python3 -m seattle.tools.farfield shore` for the near relief alone, and then `town.py` once more so that the houses outside stand on it. The first run fetches the public elevation tiles and HDR panorama into `far-cache/`. Then test and build as above. The campus mesh is supplied as a baked asset. The anchor table includes selected source measurements with uncertainty fields. Viewfinder edits require a new snapshot and review.

Ground elevations are in `data/grades.json`: street profiles, hill sections, spot heights, yards, beaches and the Beacon Hill contours, each with its evidence. The notes at the top of the file explain the units and shapes. `ground.py` assembles the surface and the modules decide how neighbouring pieces blend. Floors, decks and plank walks stay with their buildings. After an edit, run `python3 -m seattle.town`, and `python3 -m seattle.tools.beacon` if Beacon Hill or the southern shore changed. `farfield.py` also blends the distant relief into the edges of the town. `npm test` fails if the bake is older than the street levels in the file.

Shared code to reuse when adding a building or view:

- `town.py` lists in `main()` what is built, in order. `Town` there is what each builder gets as `t`. The oldest builders share one stream of random numbers, so neither the order nor a draw may change. `t.spend` and `t.retired` make the draws of buildings that are gone.
- `pen.py` draws the mesh: `t.chunk`, `t.rotate`, `t.box`, `t.pole`, `t.face` and `t.block`.
- `ground.py` gives the ground of the town. It can be imported alone, for `surface(x, y)`, and `land(x, y)` for the grid that is walked on.
- `grades.py` loads `data/grades.json`. `bench` shapes a yard from it and `plane` gives the height of a sloping one.
- `slopes.py` maps the slope of the ground and the grade of each street.
- `campus.py` gives the ground of the baked campus and moves its mesh to the heights in `data/grades.json`.
- `building.py` fits, checks and draws the files in `data/buildings/` from the pieces in `kit.py`.
- `canal.py` lays the canal survey of 1895 on the ground from Salmon Bay to Lake Washington.
- `sightlines.py` traces a photograph through the baked town, to see what hides what.
- `viewfinder.py` holds the camera poses, scan sizes and pixel projection for the fit scripts. `verify.py` keeps its own projection as an independent check.
- `free_camera.py` is the camera of a photograph that the Viewfinder has not solved: its projection, the spread of a fit and its entry in `data/later/photographs.json`.
- `fittings.record(site)` in `architecture.py` notes the mesh and collision runs of a structure for the photo editor.
- `orders.py` frames a house stick by stick and writes its bill of lumber to `data/orders/`, for the mill.
- `save_sites` in `inventory.py` updates records in `data/register.json` without moving the others.
- `src/grass.js` is the one colour of grass, for the campus, Belltown, the rest of the town, the banks and the later streets. `turf` in `src/horizon.js` is the same grass on the relief beyond the town. Change both together.
- `src/places.js` lists the starting views behind `?place=` links, each with the way there on foot from one of the lines in `src/streetLines.js`. `src/placeName.js` gives the part of town and the nearest street corner for the heading, and `src/compass.js` turns the dial beside them. `python3 -m seattle.maps.corners` finds every corner where two streets of `glover.py` cross and writes `public/survey/corners.json`. Run it after changing a street. Farther than 150 m from any corner the heading gives the direction from the last one. The tests check that every linked place can be reached on foot. `src/settings.js` opens the settings menu and remembers its choices.

The tests verify projection at full scale and with an offset 3× crop. They decode the campus, base and all streamed detail files, check indices, check the street lines at 10 cm intervals, and verify Three.js camera projections. Additional checks verify the open bay, the two elevation grids and the summit bearing. They also check proximity of decoded mesh vertices to 191 modeled controls as a regression check. The tolerances are 34 cm for most vertices and 50 cm for chimney tops measured at the centers of rectangular caps. This test can detect displaced models but cannot validate the identity of a nearby vertex. At runtime the campus, terrain, coarse geometry and collision index stay resident. Medium and fine details stream within 161 and 85 m of tile centers with a 48 m look-ahead. Photo mode extends these radii to 240 and 145 m, and the wharf panorama, J through R and U through AA use 500 and 282 m. S, T, AB and AC extend to 925 and 465 m for views across the bay and down from the campus. Assets unload beyond another 72 m. Details can pop into view, especially after jumps. Only exterior navigation is modeled.

`node test/measure.mjs shoot <folder>` counts the triangles and draw calls of a frame at seven views of `dist/` and keeps their pictures. `node test/measure.mjs compare <before> <after>` says what changed between two builds, to the pixel. It takes a minute, needs Playwright, and is no part of `npm test`.

A real graphics card can be measured in the browser. Open the walk with `?debug=1` and enter `await study.turn()` in the console. It turns once around on the spot, as with the arrow key, and `await study.turn(true)` does so in the full picture of a walker who stands still. Both give milliseconds for the middle and the slow end (95%) of the frames: `every` from one frame to the next, `processor` in our own drawing code, and `graphics` on the graphics card, where the browser has `EXT_disjoint_timer_query_webgl2`, as Chrome does. A screen waits for its next beat, so `every` seldom falls below 16.7. `study.times()` gives the same numbers for the last 300 frames of any walk or ride. To see what a change of the renderer brings, add `off=` with one or more of these names, separated by commas, and compare:

- `chip` asks for the frugal graphics chip of a laptop that has two.
- `depth` leaves out the pass of `src/depthFirst.js`, which writes the depths of the near town before its colours, so that hidden walls are not shaded.
- `samples` blends the four samples of the edges after every pass of a frame, not only after the last.
- `shader` works out every texture and noise of the town's shader, also where nothing shows of it.
- `size` keeps the picture in motion at one size. Otherwise `src/pace.js` makes it smaller in steps while the frames run late, and larger again when there is room. `study.steps()` tells the step on foot and aboard an engine, where 0 is the full size.
- `walls` draws on foot also what stands behind the walls, see `src/hidden.js` below.

The large meshes, `base` first of all, are drawn in pieces. `src/chunks.js` divides them into squares with about 5000 triangles at most, hangs the pieces below the whole mesh and chooses those in view for each pass, also for the one below the water. Whoever picks, measures or edits works with the whole mesh as before. A piece follows the version numbers of its position and index, so set `needsUpdate` after a change. A piece also leaves out the triangles whose owner does not stand at the date. Faces in one plane may win over each other in another order than in one large mesh. That changes a few pixels in a picture.

The town after 1878 is sorted by date in the same way. `src/sift.js` puts what stands first and `src/later/ground/living.js` draws only that, so in 1878 none of the later streets, posts and timbers goes to the graphics card. It sorts again when the date has come to rest beyond the next first or last year. While the date glides, all is drawn and the shaders choose.

Nothing may be built in the way of a picture, nor in the way of the opening: `createViewer` in `src/scene.js` and `horizon` are generators too, and the first picture waits for `viewer.ready()`, which tells when the graphics card has its shaders. Long work is a generator that `src/spare.js` runs in slices: 4 ms after each picture in motion, 10 ms at a time while the eye rests, 40 ms under the opening, where nobody sees the pictures. In motion it does only what shows at the date. So a walk in 1878 plans the later town but builds nothing of it, and the streets and houses of later years are made ahead when one stands still. If the date moves before they are done, they appear a little later, the nearest first, and houses ahead of far streets. `viewer.prepare()` sends all shaders to the graphics card at the start, so that none is made when its first mesh comes into view.

On foot `src/hidden.js` also leaves out what stands behind the walls. It takes the flat panels of `base` that look largest from the eye, lays them into a grid of 256 by 144 depths and holds the box of each piece against it, for each pass and without looking at an earlier picture. A cell counts only where one panel covers it whole. So a gap between two houses stays open, and nothing that shows is left out. Panels of houses that do not stand at the date and those that a later street cuts into are not used. Photographs, flights and the view from above do without the test.

The pass below the water leaves out more, by the names of the meshes in `src/chunks.js`: woods, stumps and mountains at any distance, the joinery of the tiles beyond 45 m and the town beyond 400 m. The hills and the coarse houses around the bay stay, since they show in it from afar. Unlike the rest this changes the picture a little, in the water alone.

## Which photograph shows which building

`npm run build` works this out by itself, so a new building, date, camera or photograph needs no list. `src/survey/sightings.mjs` draws the later town, the town of 1878 and the hills for each camera, 1200 pixels on the longer side, with the number of a building in place of a colour. A building counts with 150 pixels or more, if they are 8 % of what it would show with nothing in front or at least 1000. A strip at the edge of a picture narrower than 4.5 % of it does not count, because the cameras are only solved to about a hundredth. The result is `dist/survey/sightings.gz`. The same drawing gives `dist/survey/seen/`, with a file for every photograph that says which building stands at each of its pixels and how far away. It loads when the photograph opens, and `src/survey/pointing.js` asks it what one has clicked. `ground.gz` beside them is the shaded ground of the map, from `src/survey/mapGround.mjs`. All of it takes about a minute and is kept in `build/sightings/` until the code, the records or the baked files behind it change.

Where a scan has a mount, a margin or a line of text around the picture, add the edges of the picture to `data/prints.json`, as left, top, right and bottom in shares of the scan. `node test/check-sightings.mjs` checks the drawing and compares the list with the points and references entered by hand: it finds about 80 % of them. The others are mostly a sign or a corner in a street view. They stay in the panel as before.

## Publish the walk

Pushing to `main` runs [Publish Seattle 1878](https://github.com/bmander/seattle-1878/actions/workflows/pages.yml). The workflow bakes the town, installs the locked dependencies with Node.js 24, builds the viewer and runs the tests. Only a passing build can deploy `dist/` to [the live walk](https://bmander.github.io/seattle-1878/). The bake also writes `Seattle-1878.geojson`, `Seattle-Lava-Beds.geojson`, `architecture.json` and `chimney.json` in `public/survey/`. Include those in your commit when changing the Python models.

GitHub Pages serves the project directly from this repository with **Settings → Pages → Source → GitHub Actions**. The workflow uses GitHub’s built-in token. Leave the separate `bmander.github.io` repository alone when publishing the walk.

Use **Run workflow** on `main` to republish without a new commit. Check [revision.txt](https://bmander.github.io/seattle-1878/revision.txt) for the commit currently served.

## How to extend the city

1. Work through one district and year at a time. Check the register for an existing site, including its wings and chimneys. In `data/source-index.json`, the 361 Viewfinder points reference 101 photographs by stable ID. The four date fields are the lower and upper construction bounds followed by lower and upper removal bounds. Blank fields mean unknown. Compare the dated sources before transferring a building from a later map. Keep later-only evidence for a later phase.
2. Add a review record in `data/register.json` with an ID, point in local metres, source, controls and the next question. For each photograph record the pixels, resolution, end of the ridge and any obstruction. Record individual measurements apart from the Viewfinder solution. Distinct viewpoints are needed for triangulation.
3. Fit a specific building. Use multiple points for orientation where possible. With a single image, document the assumed depth and classify it as an estimate. Keep alternate identities out of the walk until resolved. Preserve the ID when changing the stage. Give a modeled record its parts as [x, y, width, depth, rotation in radians] in the town grid, rounded to five decimal places. Each part appears once. Use `mesh=town` for generated geometry. The supplemental outlines are only for pre-existing embedded geometry.
4. Describe the building in `data/buildings/`, as explained under [Buildings described by files](fitting.md#buildings-described-by-files). `measured.py` has older examples of constructing a house on a solved baseline. The resident shell, streamed joinery, map footprint and collisions share a coordinate frame. Reproject in each camera and check a withheld view if available. Note any inferred elevations in the record.
5. Run `python3 -m seattle.fits.verify`, `python3 -m seattle.town`, `npm run build` and `npm test`. Run `python3 -m seattle.inventory` alone when only metadata changed. It checks the registry against the footprint list and source IDs, then exports the map and GeoJSON. The counts in `test/check-register.mjs`, `test/check-buildings.mjs` and `test/check-photographs.mjs` are regression checks for this snapshot. Update them when the survey changes. Review the visible outlines, view dates and access from the street before promoting the result.

## The map

`src/atlas/` draws the map on a canvas: `view.js` drags and zooms, `sheets.js` has the ground and the Sanborn tiles, `town.js` the town of a year, and `index.js` the search box, the layers and the panel. `src/footprints.js` lists every building seen from above with the years it stood. `src/approach.js` chooses where one stands to see a building: outdoors, near a street, with nothing in between. The places that the search box offers are `placeNames` in `src/places.js`, and the buildings whose names show from afar are `prominent` there. `src/survey/sanborn.js` lists the Sanborn editions and their tiles, for the map and for the register. `node test/check-atlas.mjs` checks these.

## Building register

Open [the register](http://127.0.0.1:3000/register.html), a page of its own that the map links to under Layers. `?site=S141` opens it at one building. Search by name, site ID, control number or Viewfinder ID. Select a site and use its photo buttons. The triangles, blocks and lettering printed on the Sanborn sheets belong to those maps. Colored overlays show the modeled town. Open circles are research leads only. The GeoJSON download contains each modeled site as a MultiPolygon and each lead as a Point, in longitude and latitude.

The default 1878 walk has 295 modeled sites including detached sheds and warehouses. The earlier Mill Street frontage has 290. The default register groups 346 generated footprints into 286 sites. Nine more represent campus and wharf buildings already in the mesh. Old comparison stills document earlier revisions.

* 131 sites use one or more Viewfinder features. A single chimney, sign or roof point can constrain the position without establishing the entire footprint, occupancy or date.
* 163 are estimates from photographs or maps. Some have specific pixel picks. On the older valley roofs only the group of views is known.
* 14 leads remain outside the model. Open land means the reconstruction has no evidence-backed building there yet.

## Adding building research

Use the register site ID as the key in `src/survey/research.js`. For example, Viewfinder point 324 belongs to S274. S324 is a different site. Add a short history and named studies. `src/survey/chapters.js` says which chapters of [docs/research](research/README.md) a site opens. The build compiles them to `research.json` and copies the standalone studies in `public/research/` to the site root. Update the register for survey notes, measurements and site-specific evidence. The register, the map and the walk share the research index.

After changing the survey photos, observed points or register, run `python3 -m seattle.tools.research_previews` to regenerate the small images and index in `public/survey/details/`. Review automatic crops before committing, especially where a nearby roof blocks the view. Rebuild and run the tests.

## A photograph beside the model

`node test/photo-desk.mjs` keeps the page of a photograph open without a window, after `npm run build`. `python3 -m seattle.tools.photo_desk` asks it for pictures: `compare` puts a piece of the scan above the same piece of the model, `over` draws the records on the scan, yellow where the walk shows them at the date of the picture and red where it does not, and `at` finds the point behind a pixel. The head of the file has examples.

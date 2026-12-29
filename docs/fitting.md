# Fit a building to photographs

[Plummer residence](http://127.0.0.1:3000/fit.html?site=S432) · [Probable Plummer stable](http://127.0.0.1:3000/fit.html?site=S438) · [Probable soap factory](http://127.0.0.1:3000/fit.html?site=S437)

Open a fit from the building register, from a photograph with **Fit building**, or by clicking the building itself while walking near it. The filmstrip shows photographs whose image bounds overlap the projected building. This test includes partial views and makes no judgment about intervening objects or dates. Curated views appear first. All 54 camera poses and lenses stay fixed.

1. Compare two angles. Press **Frame** to enlarge a distant building or the zoom readout to see the whole plate. Drag empty space to pan. Press **G** to hide guides and **B** for a dashed outline of the original.
2. Drag a mint point onto a feature you recognize. For crowded corners, select its name and use **Place pick**. Gold rings show measured locations. The other view updates as the building moves.
3. Use the lock boxes beside dimensions you trust. **Auto-fit** runs on pick changes. With it off, collect several measurements, then choose **Fit views**. The Measurements tab lists residuals in native scan pixels and lets you exclude uncertain picks without deleting them.
4. Use **Review fit** to compare the current scene with the draft on the same measurements, then preview a temporary shape or apply it to your local scene. Reload an already open scene to see new changes. **Remove local fit** restores the original building. **File → Reset draft** resets the editor independently. Export JSON before changing browsers or preview addresses. Importing replaces the corresponding draft and can be undone.

The residence starts with 34 local building picks from AW and AX. The two fence markers per photograph stay fixed outside the fit. These same scans informed the original camera estimates, so their residuals are not independent validation. The stable and factory start without observations. The map drawing supplies their initial shapes. Adding new observations never updates the shared Viewfinder solve.

The standard building model has eight bounded parameters. The bank on Commercial Street has separate façade controls described below. S437 has an additional stack shift in metres, locked at zero by default. It extends the tapered shaft and moves the neck and lip together. Older drafts and preview links get a zero shift. East and north shifts follow the local Mill Street and South Second axes. Rotation is in degrees about the footprint center. The two spans scale the connected wings together. Floor shift moves the building vertically. Eave height and roof rise scale the walls and roof separately. Openings move with their walls. The solver minimizes a soft-L1 loss on pixel differences with a 4 px transition and weak quadratic penalties toward the original dimensions. These penalties stabilize sparse fits. With only one view, lock depth or position and look for a second bearing. Reported RMS excludes penalties and disabled measurements.

The applied fit changes the resident and streamed vertices, footprint polygons and collision boxes in this browser. Surrounding trees, service buildings, boardwalks and ground stay fixed. Large changes can create overlaps or expose foundations. Exported JSON contains site ID, baseline sizes, parameters, locks and native-pixel observations indexed by camera letter and feature name. Keep the matching camera snapshot with the file. No local adjustments overwrite the published geometry or GeoJSON.

## Buildings described by files

A building measured from photographs has one file in `data/buildings/`, named by its site ID. It holds:

- `sizes`, in metres, and `priors`, the expected value and spread of every size the fit may change
- `pieces`, the walls, roofs, cornices, windows and shop fronts made from those sizes. `kit.py` draws each piece and names the points a photograph can show, from the same numbers
- `picks`, the native scan pixels where those points appear. Name an edge by the two points it joins, `"cornice left outer to cornice right outer": [[445, 21], [585, 199]]`, to say only that the edge runs through two places. Their position along it does not count. Use `null` for a coordinate of a single point that the photograph does not give
- `plan`, sizes read off the 1884 Sanborn map with their tolerance. They work like priors
- `points`, the surveyed points that are part of the building. They follow it instead of holding a camera in place
- `touches`, a size that must meet a neighbour, written as the neighbour and an expression of its sizes: `"south": ["S398", "south+wide"]`
- `limits`, picks with `{"min": 564}` or `{"max": …}` in place of a coordinate. They count only when the model passes them
- `"thing"` on a piece, a name in `data/chronology/things.json` whose years it follows, such as a board that hung for only part of the life of the shop
- `"walk": false` on a piece, usually a board of another year. It takes picks and helps the fit but is not built
- `guessed`, what no photograph settles, and `fit`, the photographs that take part. Picks in any other photograph only test the result

One solver fits all these buildings together with the cameras that saw them. The commands need `requirements.txt`:

- `python3 -m seattle.building draft S399` starts a file from the building's row in `commercial.py`, a plain box with a shop front. If one lot of the 1884 map lies under more than half of it, that lot gives its width, depth and storeys. `compare` draws it over any photograph. The file replaces the row, which can then go.
- `python3 -m seattle.building elevation S398 N` straightens a scan onto the front wall with a grid of metres. Read first sizes here.
- `python3 -m seattle.picking N 225 20 620 330` enlarges part of a scan. Every grid line is labelled with its native pixel. Read picks here.
- `python3 -m seattle.building snap S398` looks for the steepest change of tone beside each picked line and lists how far the line would move. Add `--write` to move the lines where at least nine tenths of the edge agrees. It can choose the wrong one of two parallel edges, so look at `compare` afterwards.
- `python3 -m seattle.building fit` solves the sizes and lists their uncertainty, the error in each photograph and the worst picks. It marks a size that rests mostly on its prior. It ends with every photograph that shows these buildings, used or not. Add `--write` to store the sizes and cameras and update the register.
- `python3 -m seattle.building check S398` predicts each group of picks from a fit that never saw it. The first line for each photograph takes the cameras from the neighbours alone. A large error means that only one photograph shows that part.
- `python3 -m seattle.building compare S398` puts the scan, the model outline with the picks, and the model side by side in `build/compare/`. Add `--baked` for the town as last generated.
- `python3 -m seattle.witness S398` prints that last list on its own: the years of each photograph, how much of the building it shows and whether the edges of the model lie on edges of the scan. It also gives the error of every surveyed point on the building and names the part of the building that would fit it better.
- `python3 -m seattle.maps.sanborn S398` lists the lots of the 1884 map under a building and how far the map puts each wall from ours. `sheet S398` draws the map with its lots and our footprints.
- `python3 -m seattle.sightlines S398` lists the photographs that see a building, when they may have been taken and how large it appears in each. A photograph taken before the building went up is listed too, so read the dates.

Then run `python3 -m seattle.town`, `npm run build` and `npm test`.

**Which photographs agree.** `witness.py` slides the model over the scan by up to 20 px at 900 wide. A photograph agrees when fewer than 1% of the other places match as well as the model's own. This is a hint and no more. In `python3 -m seattle.witness chance` the 27 views used in the fits pass in 67% of cases, and places known to be wrong pass in 8%. Look at `compare` before using a starred photograph. The list of surveyed points is firmer, because it rests on marks made by hand.

**The 1884 map as data.** `data/sanborn.json` holds 1,873 outlines traced from the colours of the map: 1,748 wooden, 49 brick, 34 stone and 42 iron. For both sides of Commercial between Mill and Main it also holds the storeys and lettering, read by eye. `python3 -m seattle.maps.sanborn trace` downloads the map to `build/sanborn/` and traces it again, and keeps those notes. Lettering that crosses a wall can split a lot or join two, so check the sheet before relying on one.

**Cameras.** The Viewfinder poses in `controls.json` stay as they are. `data/cameras.json` holds a move, a turn and a change of lens for each photograph that took part in a fit, with its uncertainty, and the new places of the surveyed points that belong to a building. `src/survey/controls.js` applies both for the viewer. The older drafts in the editor keep the original poses.

**Surveyed points.** They stay fixed and pull on the cameras, with one exception. The survey measured this block from N and O, which both look along the street, so distances along it were weak. It gave the Brunswick 31.5 m where the 1884 map shows 28.2 m, and it put Jennings where the map has the furniture shop. Seven points on five buildings (91, 92, 93, 94, 109, 156 and 252) now follow the fitted buildings. They moved between 1.5 m, at the north end of the Brunswick, and 13 m, at the south corner of Jennings. The corner of the livery, 210, keeps its place. Eight photographs agree on it and so does the map.

N and O moved 6 and 8 m with their lenses 3 to 5% wider. They now fit distant buildings a little worse: the schoolhouse windows in N went from under 2.1 to 2.8 px. AN had no other surveyed point to hold it and moved 25 m, to the east boardwalk near Main. T moved 5 m, mostly along its line of sight.

AV and AG moved about 5 m each, with their lenses 2% wider. `python3 -m seattle.fits.fit_sammis` solves them from the livery (S123), the bakery and saloon (S405) and the San Francisco Store (S139), and `--write` stores them. In AV the livery then fits to 0.5% of the width of the picture. The error grows towards the camera, to 3.5% at the south end of S405. In AG the shop next to it is off by 8%. The surveyed points go from 1.3 to 2.0 px in AV and from 3.3 to 4.5 px in AG. Eight points on the shops follow the fit.

I moved 11 m, with its lens a fifth shorter. All its points are on the row of the Occidental Grocery right before it, so a wrong pose had moved the row as well, up to 4 m along the street. `python3 -m seattle.fits.fit_gallery` solves the building, the row, I and the photograph DF of about 1865 together from the lots of 1884. Nine points follow. [Its chapter](research/occidental-grocery.md) has the rest.

**Commercial Street in 1865.** `data/later/records/landmarks-early.json` holds what stands in the foreground of [AV](http://127.0.0.1:3000/?photo=AV) and was gone before the 1880s: the wagon shop, the house of Thomas Mercer, Joseph Williamson, Welch & Greenfield and the house behind them, the shed and balcony beside the store of S. B. Hinds, and Sires’ Hotel. A shop with a false front of about 1868 is in AG and AH. The names come from the [numbered key](https://pauldorpat.com/wp-content/uploads/2018/02/CLIP-Sammis-Legend-WEB-copy.jpg) to AV. The models are in `src/later/landmarks/commercial-1865.js`. The two photographs make the row about 4 m longer than the ground between the livery and S405, so the shops are set a little closer together than they measure. The place of the hotel can be 10 m out. The store of Hinds is taken to be S139 and the bakery and saloon to be S405, from their measures. The steep roof of S139 is measured in AV.

**Yesler’s cookhouse.** The same file has the cookhouse, the house of E. A. Clark, the low house beyond it and the store to the north, from [DE](http://127.0.0.1:3000/?photo=DE). No map has them. The place is from documents and the scale from a newspaper of 1866, as [the chapter](research/yesler-cookhouse.md) explains.

**The shops on Mill Street.** S091, S092 and S1070 to S1073 are solved with D, AM, AI and M. D moved 0.5 m with its lens 1.4% longer, and its surveyed points went from 1.3 to 1.4 px. They count double (`FIRM` in `seattle/cameras.py`). AI keeps its surveyed camera (`HELD` in `seattle/block.py`). [The chapter](research/mill-street-shops.md) has the errors and the changing boards.

**The Stimson mills in Ballard.** `python3 -m seattle.fits.fit_ballard` solves the camera of [DG](http://127.0.0.1:3000/?photo=DG) and the heights of both mills. The plan is that of the Sanborn map of 1893. The error is 7 px at 900 px wide. [The chapter](research/ballard.md) has the rest.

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
- **Changing boards.** Boards and awnings are measured like walls, and each lists the photographs that show it. SAN FRANCISCO STORE hangs over the same shop on the west side in AN and O (1880). In N (1877–81) that shop reads MINER'S SUPPLIES, and the San Francisco Store board is across the street beside the Brunswick. In the same way FURNITURE in AN becomes BEER HALL in N. The scene follows N. L. A. Treen's board hangs in front of S394, not the gabled house. The outer edge of the awning on S132 is not measured in O, where deep snow covers it.
- **North of Washington.** The buildings between Mill and Washington are not fitted yet and stand too far south. The bank, S138, is as wide as on the 1884 map, 9.6 m, but the map puts it 4.3 m further north.

BY moved into the north opening of the tower of the Central School. `python3 -m seattle.fits.fit_valley` solves it from corners of houses on the Sanborn map of 1888 and from the hills. See [the houses below the school](research/below-the-school.md).

CF and CD moved about 6 m to the west. `python3 -m seattle.fits.fit_docks` solves them from the sheds on the docks between Marion and Columbia Street. See [their chapter](research/marion-docks.md).

CO turned by about one pixel. `python3 -m seattle.fits.fit_judkins` solves it with the tripod held at the place of U. See [Judkins's panorama](research/judkins-panorama.md).

## Comparing fits across the city

The following drafts open with measured picks, fixed floor elevations and fixed horizontal centers. **Views** compares the original building with the draft in each photograph. Select a photograph letter to inspect it. **Fit** includes its enabled points in the solver. **Check** sets the entire photo aside, marks its observations blue and reports their errors separately. Switching roles starts the unlocked parameters from the original model and refits. **Measurements** retains individual exclusions when switching a photo back. **Preview scene** opens a temporary local view. The published geometry stays unchanged.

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

- **Occidental Hotel.** The scene uses the joint roof and gallery fit described below. The editor can make a further adjustment. It slightly reduces training error but increases the pooled error on [AV](http://127.0.0.1:3000/fit.html?site=S141&photo=AV), K and AG, so the additional adjustment stays in the draft.
- **Third Avenue schoolhouse.** The roof anchors come from Viewfinder. The sash positions, eaves and sills use the original crop measurements in `fit_school.py` converted to the current scans without image shifts. Four upper windows in [the 1880 snow view](http://127.0.0.1:3000/fit.html?site=S000&photo=O) supplement the two peak checks there. The model turns +1.36°. Several residuals in AD point in the same direction, and Y gets slightly worse. The overall improvement is small.
- **Felker House.** The local Peiser camera was previously calibrated using this building. The trial varies only eave height and roof rise. It improves AP but worsens the west gable and gallery comparison in [AQ](http://127.0.0.1:3000/fit.html?site=S406&photo=AQ). Keep the existing dimensions pending better evidence. The two chimney projections are close in AQ, so no cap was assigned. The separate service shed and its chimney remain fixed.

The build writes importable drafts to `dist/survey/S141-fit.json`, `S000-fit.json`, `S001-fit.json`, `S002-fit.json`, `S005-fit.json`, `S441-fit.json`, `S063-fit.json`, `S064-fit.json`, `S072-fit.json`, `S260-fit.json`, `S273-fit.json`, `S274-fit.json` and `S406-fit.json`. The optional `checks` list and `normalize` flag travel with the draft. Existing drafts without these fields retain the original native-pixel objective. For the churches, schoolhouse and hotel, width and depth use each building’s own axes. East and north shifts still follow the district grid.

## Extending the editor

- `fit_landmarks.py` defines the new photo measurements, check sets and feature points. `town.py` and the individual building generators record the affected mesh ranges, including the two hotel window groups.
- `architecture.py` records the vertex runs and collision boxes for each structure during `python3 -m seattle.town`. Its feature points use district metres and absolute model elevations. Keep `public/survey/architecture.json` alongside the matching baked tiles.
- `python3 -m seattle.fits.fit_scans` uses Pillow to refresh the filmstrip thumbnails and pixel dimensions when the camera snapshot or scans change.
- `src/survey/fitGeometry.js` shares the projection and transforms between editor and scene. `src/survey/fitSolver.js` fits the active measurements. `src/survey/fitWalk.js` applies the selected shapes as geometry streams in. `check-fit.mjs` checks independent projections, simulated recovery, fixed parameters, mesh boundaries and collision transforms.

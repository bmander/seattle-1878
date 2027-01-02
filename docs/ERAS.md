# Seattle through time · 1851 to 1903

The scene began as one evening in May 1878. This file is the plan for the rest: everything
that stands in the scene has a start and an end, one can stand in a spot and move a slider
through the years, and the town that Augustus Koch drew in 1891 is there in full.

[Koch's view](https://www.loc.gov/resource/g4284s.pm009750/) says "eighteen months after the
Great Fire", so it shows about **December 1890** (1890.95). It sets the scope of the later
town as Glover's print sets that of 1878. It is the weakest source for what stood there.
Order of authority: photograph, document of the time, Sanborn map, print.

## Time

Decimal years everywhere, `1889.43` being the fire of June 6, 1889. The slider runs from
1851.5 to 1903.5. The page opens on 1878.33, and `?year=1890.95` opens on another date.

What burnt ends at `1889.43` in every record, whatever the hour. The build works out the hour from the
place, see [the great fire, hour by hour](research/great-fire.md).

A life is four bounds and, if one knows better, two best dates:

    "built": [1884.6, 1888.3],   not there at the first date, there at the second
    "gone":  [1889.43, 1889.43], still there at the first date, gone at the second
    "start": 1887, "end": 1889.43   best estimate, only when better than the middle of the bounds

`null` is an unknown bound. A building without a second date in `gone` stays to the end of the timeline. These are the same four dates that a point has in Viewfinder
(`dates` in source-index.json). A life needs a reason in words, `why`, and a source.

Dates that decide many lives:

| | |
|---|---|
| 1851.5 | the timeline begins, two months before the scouts of the Denny party |
| 1852.8 | the first cabins, and Yesler's choice of ground for the mill |
| 1854 | the Coast Survey of Duwamish Bay, a block for each building, month unknown |
| 1856.07 | the Battle of Seattle, 26 January 1856, and the plan of Lieutenant Phelps |
| 1878.42 | Glover's print and Peterson's panorama, F |
| 1884.6 | Sanborn map of August 1884, `data/sanborn.json` |
| 1888.27 | Sanborn map of April 1888, `data/later/traced/1888.json` |
| 1889.43 | the fire, `data/later/fire.json` holds its outline and its hours |
| 1890.95 | Koch |
| 1893.5 | Sanborn map of 1893, `data/later/traced/1893.json` |

## Places

Metres. x runs along the campus grid (32.5° north of east), y 90° left of it, z up from the
college datum, high tide at -54.65. `coords.js`, `sanborn.py` and `glover.py` convert.
Koch pixels are native pixels of the full scan, 15389 × 10416. `koch.py` converts between
them and the ground.

## Files

| | |
|---|---|
| `data/chronology/<part>.json` | lives of what the 1878 model already holds, by site id, and of all 223 photographs in `data/chronology/cameras.json` |
| `data/chronology/seen.json` | dated buildings that stand in a photograph, are not there yet or are gone |
| `data/planting.json` | plants and open ground that photographs before 1884 show, with their years. `seattle/builders/planted.py` describes the form. [foliage-early.md](research/foliage-early.md) tells how they were read |
| `data/later/records/<district>.json` | buildings raised after 1878, one record a line |
| `data/later/records/landmarks-early.json` | buildings of the 1860s on Commercial Street that photographs show and the 1878 model does not hold |
| `data/later/records/landmarks-1851.json` | Dzidzilalich, and the houses of mats to 1855. [dzidzilalich.md](research/dzidzilalich.md) gives the source of each detail |
| `data/later/records/landmarks-1852.json` | the first houses of the settlers, 1852 to 1855 |
| `data/later/records/landmarks-1856.json` | the houses of the Coast Survey of 1854 and of Phelps’s plan of 1856 that nothing else holds, Yesler’s first mill and the two block houses. [first-ground.md](research/first-ground.md) says how they were placed |
| `data/later/records/landmarks-bay-1854.json` | the six lone houses that the Coast Survey of 1854 draws at Duwamish Head, Pigeon Point and the mouth of the Duwamish. [first-ground.md](research/first-ground.md#around-the-bay) says how they were placed |
| `data/later/records/landmarks-university.json` | the campus of the university from 1895: Denny Hall, the observatory, the gymnasium, the dormitories and Science Hall. [university-campus.md](research/university-campus.md) says what each rests on |
| `data/later/records/landmarks-alki.json` | Alki Point: the winter of 1851, the town, the farm and the first summer houses, and the draw of 1902 on Spokane Avenue. [alki.md](research/alki.md) says what each rests on |
| `data/alki.json` | the high-water line, the marsh and the creek of Alki Point, and the open ground along its beach |
| `data/first/` | the ground of 1856, the forest on the hill, the first wharves and the breastwork. [first-ground.md](research/first-ground.md) says what each rests on |
| `src/first/` | bakes that ground and draws it until each place was filled or graded |
| `data/later/records/landmarks-cemeteries.json` | the graves of the Seattle Cemetery, 1864 to 1884, and the county building beside them. [seattle-cemetery.md](research/seattle-cemetery.md) says what is known and what is guessed |
| `data/later/records/landmarks-south-seattle.json` | the sheds and the planing mill of Newell’s mill, the Bay View Brewery and the trestle of the South Canal, from photographs EK to EN and the Sanborn map of 1904 |
| `data/later/records/landmarks-south-seattle-mill.json` | the lumber of Newell’s mill in photograph EK, and the box works, the piles and the broken wharf at Spokane Avenue in FF. [newell-mill.md](research/newell-mill.md) and [south-flats.md](research/south-flats.md) |
| `data/later/records/landmarks-electric-light.json` | the first electric station, on Jackson Street in 1886. [electric-light.md](electric-light.md) says what is known of it |
| `data/later/records/landmarks-docks.json` | the sheds, boathouses and floats between Marion and Columbia Street in 1885 and 1886, which no map shows |
| `data/later/ground/<part>.json` | streets, walks, decks, piers, rails, clearings with their lives |
| `data/later/traced/<year>.json` | footprints read off the 1888 and 1893 maps by `footprints.py` |
| `data/koch/` | street corners marked on the view, its legend, the census of what it draws |
| `src/later/` | the code that turns records into buildings in the browser |

A worker owns the files of its own district or part and touches no others.

## Chronology of the 1878 model

    "S274": {"built": [1871, 1878.42], "gone": [1888.27, 1893.5], "start": 1876,
             "why": "In F. Still on the map of 1888, replaced by a tenement on that of 1893.",
             "sources": ["photograph F", "Sanborn 1888", "https://…"]}

Cameras: `"A": {"taken": [1878.42, 1883.0], "best": 1879.5, "why": "…", "sources": […]}`. Where shadows tell the hour by the sun, `"hours": [15.5, 15.85], "hour": 15.65` stand after `best`, and the photograph can be seen in [its own sun](walk.md#the-hour-of-a-photograph). [The sundial](sundial.md) finds such hours.

## After the map of 1893

The Sanborn map of 1893 (`MAPPED` in `src/years.js`) is the last source for the whole town. From there to 1903.5 the scene shows the town of 1893 with the few changes that somebody has looked up. The streets, the ground and the car lines stay as they were, but for the brick laid from December 1893 on (`paved`, see [the page on it](research/street-paving.md)). Whatever stands in 1893 stays, unless `gone` has a second date: `"gone": [1893.5, 1903.9], "end": 1901`. An `end` of 1893.6 or 1894 without that second date only means that nobody has followed the building any further. New buildings get a `start` after 1893.5 as any other, and those on their ground a second date in `gone`. `data/later/records/landmarks-1903.json` has the first four.

## Reading a photograph

    "AR": {"there": ["S001", "S099"], "not yet": [], "gone": ["R251"], "note": "White dormers in the dark mansard at the left."}

A photograph and the buildings in it date each other. `python3 -m seattle.photo_dates open AR` lists the buildings
in the frame that may or may not have stood. Look for each one in the scan, `public/survey/<j>.jpg`.

* Write a building down only if you can tell it from its neighbours, or if its ground is in plain view and empty. Trees, smoke, a roof in front or a soft print leave it open.
* A building that stood on the same ground before is not the building. Compare roof, storeys and windows.
* A picture with firm dates gives bounds to the building: change `built` or `gone` in `data/chronology/<part>.json` or its record, name the photograph in `sources`, and say in `why` what is seen. A building with firm dates gives bounds to the picture: change `taken` and `best` in `data/chronology/cameras.json`.
* Never use a guess for this. `start` and `end` are often guesses, and so is a bound that rests on the photograph itself.
* Then run `python3 -m seattle.later_years`, `python3 -m seattle.chronology`, `python3 -m seattle.photo_dates check` and `node test/check-time.mjs`.

## A record of a later building

    {"id": "DT0123", "name": "Dwelling, 1414 Fifth", "kind": "dwelling",
     "at": [x, y], "size": [w, d], "turn": 0, "storeys": 2, "roof": "gable", "ridge": "in",
     "built": [1884.6, 1888.27], "gone": [1893.5, null], "evidence": {"place": "map", "size": "map", "shape": "print"}}

`at` is the middle of the main block. `size` is the width of the front, then the depth.
`turn` is in degrees counterclockwise. At 0 the front looks south (toward -y), at 90 east (+x),
at 180 north, at 270 west. In the building's own frame u runs along the front and v into the
building, both from the middle of the main block, so the front wall is at v = -d/2.

Optional fields. Leave out whatever is ordinary, the generator has a default for each kind.

| | |
|---|---|
| `outline` | `[x, y, x, y, …]` in the scene, instead of `at`, `size` and `turn`, for blocks that are not a rectangle. Counterclockwise. The first edge is the front |
| `wings` | `[[u, v, w, d, storeys, roof, ridge, wall, rise], …]`, middle and size of each in the frame of the main block, and, where a photograph gives them, the wall and the rise of its roof in metres, from the floor of the main block |
| `porches` | `[[u, v, w, d, storeys], …]`, porches read off the map, in place of `porch` |
| `kind` | dwelling, tenement, boarding, hotel, store, block (business block), warehouse, shed, stable, barn, mill, factory, church, school, public, hospital, depot, power, carbarn, tank, boathouse, outhouse |
| `walls` | frame (default), brick, stone, iron, log |
| `storeys` | halves have rooms in the roof. `basement` true for a high one |
| `wall`, `rise` | metres of wall above the floor and of roof above the eave, when known |
| `roof` | gable, hip, flat, mansard, lean, cross (gables on four sides), pyramid, monitor, sawtooth, barrel, cone |
| `clip` | metres cut off the tops of the gables of the main block, where the roof slopes back |
| `ridge` | in (gable to the front) or across. Default: along the longer side, both for the main block and for wings |
| `floor` | elevation of the ground floor, otherwise from the ground under it |
| `piles` | true: stands on piles over water or a gulch. A deck may have the metres between its inner rows instead of true, which are 6.4 otherwise. false on a rail: a track between the planks of a dock, without bents of its own |
| `rails` | how a railway track passes a building: `through` it on its own level, `over` it, or `under` a part of it. `why` tells of the track. `node test/check-clearance.mjs` lets such a building stand in the way |
| `hollow` | true: its model has open doors and is drawn from outside only, because another model fills it from within. So far [Yesler’s first mill](first-mill.md), the [power house](power-house.md), the [first electric station](electric-light.md), the [telephone exchange](telephone-exchange.md), the [Hotel Denny](research/hotel-denny.md), the [court house](research/king-county-court-house.md) and the brick [Central School](research/central-school-1889.md#inside) |
| `porch` | full, door, wrap, none. `balcony` true for an upper gallery |
| `steps` | aside: without a porch, the steps go down beside the door and not toward the street. For a house above a cut |
| `door` | left or right, the end of the front with the door of a dwelling, seen from the street |
| `bays` | `[[side, position 0–1, storeys], …]` bay windows. Sides are front, right, back, left |
| `towers` | `[{"at": [u, v], "wide": 3, "sides": 4, "high": 12, "roof": "cone", "rise": 5}, …]`. `high` from the floor to its eave. 4 sides are square, 8 octagonal, 24 round |
| `shop` | sides with shop fronts below, `["front", "left"]` |
| `style` | for business blocks: romanesque, italianate, plain, castiron |
| `party` | sides without openings, against a neighbour |
| `chimneys` | number, or `[[u, v, height above the ridge], …]` |
| `stack` | `[[u, v, wide, high above the floor, "brick" or "iron"], …]` |
| `paint`, `trim` | white, cream, buff, grey, sage, olive, tan, brown, barn, slate, weathered, brick, pinkbrick, sandstone, granite. |
| `wired` | the day from which its lamps are electric, one of the list in `src/later/wiring.js`. [electric-light.md](electric-light.md) says who had them |
| `sign` | lettering read in a source |
| `model` | name of a builder in `src/later/landmarks/`, for buildings that deserve their own |
| `tall` | factor on all heights of the model above its floor, where a photograph gives a cornice higher or lower than the model has it |
| `basin`, `filled` | read by the model `open-reservoir`: the edge of its water in the scene, `[x, y, x, y, …]` counterclockwise, where it is not the rectangle of `size`, and the year of the first water. Before it the ground is bare earth |
| `frame`, `lights` | read by single models: metres of open frame before a shed, and the part of a long wall that has windows, `[from, to]` between 0 and 1 |
| `measured` | `[x, y, turn, lift]`, read by the models of `mill-street.js`, whose numbers are places in the scene: the `at` and `turn` that those numbers belong to, when a corrected camera has since moved the record. `lift` raises everything but the floor |
| `replaces` | ids of drafts in other files that this record stands for. They stay out of the scene |
| `koch` | `[px, py]` middle of its foot on the view, `legend` its number there |
| `trace` | `[1893, n]`, the row of the traced map it came from |
| `about`, `why`, `sources`, `guessed` | words, as in data/houses/. The panel of the building shows `about` as its story |
| `pictures` | `{url: caption}`, pictures elsewhere that the panel of the building links to |
| `was` | ids of what stood there before, or of the 1878 site that it is an alteration of |

What the 1893 map shows and Koch does not was, as a rule, built after he drew:
`"built": [1890.95, 1893.5]`. It still gets its record.

`later.py` keeps some fields for itself: `read` (someone has looked at it), `x` (no building,
and why: such a record stays out of the scene but keeps its id), `maps` (the years whose map
shows it).

`python3 -m seattle.later check [district]` looks for mistakes: overlaps in the same year, buildings
in streets, bad fields. `python3 -m seattle.later look x0 y0 x1 y1` puts the map of 1893, Koch and
the records side by side.

## Ground

    {"id": "R-front-1", "kind": "street", "name": "Front Street", "line": [[x, y], …], "width": 25.6,
     "surface": "plank", "walks": [3.6, 3.6], "built": […], "gone": […]}
    {"id": "D-dock-3", "kind": "deck", "outline": [x, y, …], "level": -51.2, "piles": true, …}
    {"id": "T-slse", "kind": "rail", "line": […], "level": -51.1, "gauge": "standard", "trestle": true, …}
    {"id": "C-first-hill", "kind": "cleared", "outline": […], …}

Kinds: street (surface plank, dirt, brick, path), deck, rail (`gauge` standard, narrow, cable,
electric), turntable, wall, fill, yard, fence, board fence, growth, cleared, water, pole line. `level` is a number, or a list with one
height for each point of the line. Without it the thing lies on the ground. A yard is cut and
filled to its `level`, and its `bank` says how many metres its slopes run for each metre of height. A street with a
`level` is only filled, and goes over ground that stands above it. With a `bank` it is cut to its level too, and earth slopes up from its
edges to the old ground. `lots`, two depths in metres, left and right of the line, are cut with it for the houses. The old ground is there until the `start` of the street. A fence has a `style`, pickets,
low pickets, boards, low boards or rails. A board fence is measured: `level` or `height` is its top, `foot` the gap below the boards, and its rails are to the
left of the line. It can have a `ledge`, a `base`, `posts` and a grey `paint`, and with `board` and `gap` it is one of palings (see the README of `data/later/ground`). A yard with `spots`, a list of [x, y, z], has a smooth surface through them instead of a
level, and returns to the old ground over the last `fade` metres inside its outline. With `walled` it keeps its heights up to the outline, where a `wall` holds it, which has a record of its own. It is drawn in steps of 2.5 m, or of its own `step`. With `felled` a level yard also takes the trees
and stumps inside its outline. A `growth` has a
`style`, tree or shrub, and `plants`, a list of [x, y, height]. A street with `trestle` is open
underneath and gets a rail, all of it or, with two numbers, from where to where in metres along its line. One with `crossings` false has no planks from its walks over the streets that it meets. One with `rail`, from where to where in metres along its line, has two rails on posts there, along each edge that stands half a metre or more above the lots. A deck with `stairs` is one flight between its two levels. `unpaved`, from where to where in metres along the line, is a stretch of earth in a planked street, between two points of the line. `paved` is a list of what was laid on a street later, each with its `surface` (brick), dates, `why` and sources. `along`, from where to where in metres along the line, and `across`, in metres to the left of it, say which part. Without them it is the whole roadway. It lies at the height of the street, on top of the streets that cross it. A `wall` has its top at `level`, or `height` metres above the ground beside it, and is `width` thick. With `surface` stone it has two faces and a coping, and `posts` are places of square piers, in metres along its line. A `pole line` with `high` has a pole at each point of its line, as high as its number says. A rail with `arms` hangs its wires from one pole between two tracks, with a bracket to either side. `wide` is the distance between the rails in metres, where it is measured. A trestle street with `open` left or right, looking along its line, has no rail on that side. `bents` is how far apart its rows of piles stand, in metres, and `braced` from where to where they have crossed boards, in metres along the line.

The tracks of the steam railways are laid by a tool. One changes their reading in `data/later/traced/rails.json` and runs `python3 -m seattle.tools.lay_rails`, which writes `line` and `level`. A rail with `third` true has a third rail for narrow cars beside its right one, and one with `house` ends in that engine house. A `turntable` has `at`, `radius`, `level` and `gauge`. See [the notes on the railways](research/railways.md).

What grew and stood in the yards is in `data/later/ground/yards.json` and in files beside it named `yards-<part>.json`:

    {"id": "G-spring-615", "kind": "plants", "sort": "tree", "at": [[x, y, height], [x, y, height, width], …], "built": […], "gone": […], "why": …, "sources": […]}
    {"id": "O-madison-spring", "kind": "bare", "outline": [x, y, …], "start": 1884.5, "built": […], "gone": […], "why": …, "sources": […]}

A `sort` is tree (round, as a fruit tree), street (a round crown on a bare stem), shrub, fir, mast (a fir of the old wood with a bare trunk, its boughs on the upper 0.58 of its height), snag (a dead trunk) or stump. Heights are those of the picture.
`bare` is for ground that a photograph shows well enough to say what grew on it. From its `start` the trees of
1878 are gone there, dead trunks too, and the rule that plants and fences the yards of later houses leaves it alone,
but for houses built after its `end`. Give what the
picture shows as plants and fences.

## Working on a part

    pip install -r requirements.txt     what the tools need
    npm ci && npm run build             the viewer, 3 s

- `python3 -m seattle.maps.footprints sheet 1893 x0 y0 x1 y1 name` puts the Sanborn sheets of 1893 (or 1888, 1884) for
  a piece of ground into one picture, at up to 7 cm a pixel. The lettering is legible: number of
  storeys in the corner, D dwelling, S store, Sal. saloon, Lodgs. lodgings, x shingle roof,
  o slate or tin, dashed line porch or one-storey part, a cross through a building stable,
  yellow frame, red brick, blue stone, grey or brown iron or fireproof.
- `python3 -m seattle.maps.koch crop` cuts from the view, `python3 -m seattle.maps.koch around x y 120` shows a place in the scene there.
- Paul Dorpat's site (`https://pauldorpat.com/?s=words`) prints dated photographs of nearly every
  downtown corner with their stories. The University of Washington's collections
  (`digitalcollections.lib.washington.edu`) and Wikimedia Commons hold the pictures by Peterson,
  Warner, Boyd & Braas, La Roche and others. Newspapers of the time are at `www.loc.gov`.
- Say in `why` what a date rests on. A guess is welcome when it is called one (`guessed`).
  Never invent a source or a detail that was "read". Better a wide bound than a false one.
- Look at the pictures. A record that nobody compared with a map or a photograph is a draft.
- Text in the style of the README: plain, short sentences, no superlatives, no dashes for effect.
- Commit often to the branch of your own session and push it. Change no file outside your part.
  Do not open a pull request. `public/coast` is not in the repository: bake it for yourself.
- Commit messages say what is there now, not who asked for it.

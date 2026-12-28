# Matching a panorama closely

YOUR PART: one large photograph of the later town, named in your prompt with its ground. Two things are wanted, and both count: a camera that is fitted carefully, and buildings that are modelled closely, so that the scan and the model laid over each other agree building by building. When you are done the comparison in the scene (`?photo=XX`) should look like the photograph in outline, size, roof, openings and what stands between the houses.

So far these cameras come straight from Viewfinder and rest on a few marks, mostly far away. The houses are drafts: the outline is from a Sanborn map, and the height, roof, porch, windows and colour are drawn by rule.

Read first: `docs/fitting.md`, `docs/ERAS.md`, `docs/later-town.md`, the part "A photograph beside the model" in `docs/development.md`, and `docs/evidence.md`. Then look at how it was done before, in a chapter with its fit script: `court-house-view.md` with `fit_courthouse.py`, `marion-docks.md` with `fit_docks.py`, `coppins-water-works.md` with `fit_coppins.py`, and `valley-edges.md`, which holds measured heights and findings on several cameras.

## The camera

1. Look at the whole scan enlarged, piece by piece. Get the original from the `source` URL in `data/later/photographs.json` if it is larger than the scan here, and look in the libraries for a sharper print.
2. Mark many sharp corners, near and far and across the whole width: house corners with a known place on the Sanborn map, eaves, ridges, chimneys, and the horizon or shore. The old marks may be wrong. Drop one only with a reason.
3. Solve position, direction, roll and lens in `seattle/fits/fit_<name>.py`, with a robust loss, together with the heights you do not know. Hold some points back as a check that never enters the fit. Say what the error is for the fitted points and for the held-back ones, in pixels of the scan, and the uncertainty of the camera.
4. A height and a camera can trade against each other. Tie the heights to the ground, to street grades printed on the maps, and to other photographs that see the same houses.
5. If a second photograph of the same ground is in your prompt, solve the two together where they share buildings.
6. If the ground of the scene stands higher than the camera did (`lift`), find out whether the ground or the camera is wrong. Correct the ground on your own ground only, with evidence.

Aim for the middle of the errors at 2 px or less at 1400 px wide, and explain what stays above 6 px. That is an aim and not a gate: never bend a building or drop a point to reach it.

## The buildings

1. List every building that can be told apart in the picture, from the front to the skyline, and match each to its record. `photo_desk over` draws the records on the scan. Note what stands in the picture without a record, and what has a record and is not there.
2. Work from the front backwards. The buildings in the foreground and those that stand out in the middle get a close model: measured walls, eaves, ridges, wings, porches, chimneys, the count, place and kind of windows and doors, siding, trim, colours as light or dark, signs as read, steps and basements. Use the fields of the record where they are enough, and a model in `src/later/landmarks/` where they are not.
3. Buildings farther back get the measured storeys, height, kind and direction of roof, main wings, and tone. Do as many as can be measured, not a sample.
4. The ground between them belongs to the picture as well: street grades, plank walks, trestles, retaining walls, fences, stairs, sheds, wood piles, poles, trees, stumps, bare ground, and wharves, piles, cars and boats where they show.
5. What the photograph does not show stays a guess and is called one. Set `evidence` and `why` to what was really read. Never invent a detail, a name or a source.
6. Bring the dates in `seen.json`, `cameras.json` and the records in line with what the picture shows, by the rules in `ERAS.md`.
7. Compare after each round with `python3 -m seattle.tools.photo_desk compare` at the size of single houses, look at the result, and correct what differs. Look at the houses from the street in the scene as well, so that nothing floats, sinks or blocks the way. Go round until what is left cannot be read from the scan.

## Working beside the others

Seven sessions do this at the same time, each with its own picture, and one more works on Judkins's panorama from Denny Hill (CO and U) on `claude/zealous-darwin-cuf6o5`. To keep the branches easy to merge:

| Picture | Ground | New files are named | New ids |
|---|---|---|---|
| CM with CE | the hillside from Seventh and James down to Third | `yesler-terrace-1888` | VT |
| CG and CH, with BX | Beacon Hill, the cove and Jackson Street | `beacon-panorama` | VB |
| CC with CA | the King Street wharf to Third, before the fire | `king-street-1888` | VK |
| CW | the new docks and business blocks, after the fire | `new-docks-1890` | VW |
| BG with BD | the north-east foot of Denny Hill, west of x = 520 | `denny-east-1892` | VN |
| CT | the valley from the Denny Hotel to Terry, south of y = 520 | `denny-swale-1892` | VD |
| BF | Pike and Pine to Lake Union, east of x = 520 | `pike-terry-1892` | VP |

* Put new things in new files of your own: `seattle/fits/fit_<name>.py`, `data/later/records/landmarks-<name>.json`, `data/later/ground/yards-<name>.json`, `src/later/landmarks/<name>.js` and `docs/research/<name>.md`, with `_` for `-` in Python. Ids of new records are your two letters and four digits.
* An existing record on your ground is corrected in its own line of its own file. Do not sort or reformat a shared file.
* Leave the ground of another picture alone, also when you see it far behind. Use what stands there to check your camera. If something there is wrong, write it in your summary.
* A shared tool or a field of the generator may be extended if nothing else will do. Keep the change small, leave what others get from it as it is, and commit it by itself.
* Do not add photographs to the filmstrip. The letters would collide. Name good ones in your summary. Other pictures are welcome as evidence.
* Files that a command writes (`data/later/years.json`, `public/survey/*.geojson` and the like) are made again at each merge. Commit them last, in a commit of their own.

## Finishing

Write the chapter `docs/research/<name>.md`: the camera and its errors, the table of what was measured, what is guessed, what stays open. List it in `docs/research/README.md`, and add a line or two to `docs/later-town.md`.

Commit after each group of buildings and push to your own branch, so that nothing is lost. Before the end merge `origin/main`, bake and build again, and run `npm test`. A failing check gets fixed or reported, never weakened. Do not open a pull request and do not push to `main`.

End with a summary: the error of the camera before and after, how many buildings were measured and how many got a model of their own, what could not be matched and why, and what you noticed on the ground of others.

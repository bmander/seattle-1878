# Modelling landmarks

YOUR PART: detailed models of the landmarks listed in your prompt, one file each (or one for a few that belong together) in src/later/landmarks/, registered as the examples there show, and one records file `data/later/records/landmarks-NAME.json` that places them (schema of ERAS.md, with `model`). IDs are PREFIX0001 and so on

For each: 
1. Find photographs and drawings: pauldorpat.com (?s=…), Wikimedia Commons, digitalcollections.lib.washington.edu, loc.gov. Look at them. Note which you used in `sources`. Do not commit the pictures.
2. Take the footprint from the Sanborn map (`python3 -m seattle.maps.footprints sheet 1893 x0 y0 x1 y1 name`, 1888 and 1884 for older ones; the maps say storeys, heights of walls in feet at times, use of rooms), and the look from Koch (`python3 -m seattle.maps.koch around x y 80`), the street corner heights from the map if given.
3. Model it so that it is recognised at once from across the street and still holds up at the door: massing, roof, towers, the rhythm and kind of the windows (arched, paired, bays, oriels), cornice, entrance, shop fronts, materials, chimneys, stairs, lettering on signs that a source shows. Budget about 5,000 to 40,000 triangles, plain geometry with the materials of the kit, no textures from photographs.
4. Dates: `built` and `gone` with `why`. The scene shows it from `start` (or the middle of the bounds) on. If building took long and a source says so, `about` may tell it.
5. Look at it in the gallery (Playwright screenshots, see the comments in src/later for `?gallery` and `?model=`), next to the photographs, from the same direction, and correct it until they agree. Do this at least twice for each building.

A district worker's draft record of the same building exists in data/later/records/<district>.json: do not touch that file. Put the ids it has there (find them with `python3 -m seattle.later look …` or `list`) into `replaces` of your record: `"replaces": ["PS0123", "PS0124"]`. The build leaves those out.

Merge `origin/claude/magical-rubin-58hiih` when you start. If the kit lacks something, add it as a function beside your landmarks instead of changing shared files. Run `node test/check-later.mjs`, `npm run build`. Commit and push to your branch after each building, do not open a pull request. End with a short summary: which are well documented, which are guesses.

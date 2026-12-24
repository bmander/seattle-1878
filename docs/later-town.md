# The town after 1878

[Koch's view of Seattle](https://www.loc.gov/resource/g4284s.pm009750/), drawn eighteen months after the great fire, sets how far the later town reaches: from Lake Washington to West Seattle, and from Ballard, Green Lake and Ravenna to the south end of the tide flats. What stood there comes from the Sanborn maps of 1884, 1888 and 1893 first, then photographs, and from Koch where nothing better covers the ground.

| | Buildings standing |
|---|---|
| May 1878 | 1,029 |
| August 1884 | 2,071 |
| May 1889, before the fire | 6,245 |
| July 1889, after it | 5,875 |
| December 1890, Koch's view | 9,333 |
| 1893 | 11,783 |

* `data/later/records/<district>.json` has one building to a line, with its place, size, storeys, roof, bounds and sources. [ERAS.md](ERAS.md) gives the form. `landmarks-*.json` holds the ones with a model of their own in `src/later/landmarks/`. A landmark takes the place of a record with `replaces`.
* `evidence` says how the place, the size and the shape are known. The outline mostly comes from a map. The look of an ordinary house, its colour and its windows are drawn by rule from its kind and size, and are not evidence.
* `src/later/build.js` makes a building from its record in the browser. Look at one alone at `later.html?id=LP0001&view=corner`, or at samples of every kind at `later.html`.
* `data/later/ground/` holds the streets, grades, wharves, railways, car lines and felled woods with their dates, and [its own notes](../data/later/ground/README.md). `data/later/fleet.json` holds the ships, trains and cars.
* `data/koch/` ties the print to the ground. `koch.py` turns a pixel of the print into metres. `python3 -m seattle.maps.koch ties` tells how well: to about 10 metres in the middle of town, 15 to 30 on the hills east of it, and 100 to 250 or worse around Fremont, Interbay, Latona and Madison Park. Kirkland and the university shore are hardly tied at all.
* `python3 -m seattle.later check` lists records with something missing or on the ground of another. `node test/check-later.mjs`, `node test/check-ground.mjs` and `node test/check-fleet.mjs` build all of it without a screen, and run with `npm test`.

**51 more photographs**, BC to DA, follow the first 54 in the filmstrip. They were taken between 1865 and the 1890s, and two are later still. Each opens the walk at its own date. Their cameras come from Viewfinder, and their marks fit to a few pixels. The buildings were not fitted to them as they were to the first 54, so a wall can be some metres off. CX is an exception: its camera is [fitted to the buildings along Columbia Street](research/columbia-street-1890.md) by `seattle/fits/fit_columbia.py`. CD and CF are others: [the sheds on the docks between Marion and Columbia](research/marion-docks.md) moved them 6 m, by `seattle/fits/fit_docks.py`. Where the ground of the walk is higher than the camera was, the view is raised, and the caption says so. **Clear what stands at the camera** hides walls and roofs just before the lens. DE, the only photograph of [Yesler's cookhouse](research/yesler-cookhouse.md), is not in Viewfinder. `seattle/fits/fit_cookhouse.py` has its camera. `data/later/captions.json` has the captions, and `python3 -m seattle.tools.later_photographs WORLD.json FOLDER` makes `data/later/photographs.json` and the scans from an export of Viewfinder and its pictures.

**Five houses at Second, between Pike and Pine**, are fitted to the photographs. `src/later/landmarks/denny-hill-homes.js` has their models. They are the two hip houses above Pine in the front of CK, the steep gable and the hip house with the bay below them, and the Savery residence at Pike. For each I solved the walls, the eaves and the ridge from two to five of the views Z, AA, BV, CI, CK, CO and CP at once. About three corners in four agree within 3 pixels of the scans, the worst are off by 12. The horse car stable and the barn beside it have the ridges of the same views. The Sanborn maps lie 0.7 to 2 m too far south here. House seven of the survey shows that the camera of CK is off by about 4 pixels at Pike, so there the model stands a little above the picture. The board fence in the front of CK stands along the inner edge of the walk, 24 m long, with its top as measured in CK. `data/later/ground/fences.json` has it. It comes in 1883 with the later walk, and the yard fences of 1878 that reached the walk go that year. Both dates are guesses between Z and CK. The walk itself already lay within 0.3 m of the picture. A low dark band beyond the end of the walk, at Pine, is not built, for only CK shows it and its distance is not certain. The roadway of Second from Spring to Stewart is earth until 1887, as CK, CI, CO, CP and AA show it, and so are Pike, Pine and the part of Stewart that meet it. The planks after that year are a guess.

These pictures also corrected some dates: the horse car stable, the Columbia Street commission house, the railroad storehouse, Ocean Dock and City Dock, the Methodist church, some houses on Beacon Hill, and the firs on First Hill and Denny Hill. The burnt bank of Dexter Horton is drawn from two of them.

`data/chronology/seen.json` lists which dated buildings stand in a photograph, are not there yet or are gone. `python3 -m seattle.photo_dates` gives the bounds that follow, `python3 -m seattle.photo_dates check` finds contradictions, and `python3 -m seattle.photo_dates open AV` lists the buildings in the frame of AV that are still undecided.

After a change to the records run `python3 -m seattle.chronology`, `python3 -m seattle.later_years` and `python3 -m seattle.chronology` once more, and then `npm run build`.

Notes on the dates: [the photographs](../data/chronology/cameras.md) and [the named buildings of 1878](../data/chronology/named.md).

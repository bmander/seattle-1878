# Streets, car lines and cleared land, 1856 to 1893

Schema: section "Ground" of `ERAS.md`. `python3 -m seattle.tools.ground_records` checks all files.

- `streets.json`: streets that the Sanborn maps of 1884, 1888 and 1893 or Koch's view show open.
  `width` is the distance between the property lines. It is up to a quarter less where a house
  reaches in. `was` names what the record replaces: a street of the 1878 model, or the record
  of the same street from before the fire. `paved` is the brick laid on it later, with its own date
  and sources. `docs/research/street-paving.md` has the evidence.
- `carlines.json`: horse, cable and electric lines, and the bridge at Fremont. The Latona Bridge is
  three pieces of street in `streets.json`, since wagons used it before the cars.
  `power` names the power house.
- `fences.json`: board fences measured in a photograph. `level` is the top at each point of the
  line, `foot` the gap below the boards. `ledge` is a white ledge so many metres below the top,
  `base` the height of a white base board, `posts` the places of white posts with caps, in metres
  along the line, and `paint` can be grey. `band` is the height of one broad board along the
  top, `thick` the size of posts without a cap. With `timber` there are no boards at all, but one
  straight beam so high from point to point, its middle at `level`.
- A street of earth has grass at its sides. `bare` says that a photograph shows none.
  along the line, and `paint` can be grey. `board` is the width of a board and `gap` the space beside it.
- `yards-capitol-hill-1899.json`: the bare ground of the two reservoirs, the open part of Lake View Cemetery, the firs at
  its gravel pit and the wood beside the high reservoir, after photographs by Wilse of September 1899.
- `yards-pike.json`: the trees and the poles about Pike in photographs CI and CP, and the yard of
  Yesler's College in CO, with its bridge on the map of 1884.
- `yards-third-avenue-1903.json`: the trees, the poles and the open lots along Third Avenue in photograph CY. Written by
  `seattle/fits/fit_third_avenue_yards.py`, as are the records `VY0101` to `VY0108` of the streets and the rails.
- `yards-day-school.json`: the yard of the B. F. Day School with its street trees, its hedge and its poles, read from
  photograph FJ and a picture of 1900. The fence and the flagpole are in the model.
- `yards-brooklyn.json`: firs and stumps by the Latona Bridge in photograph DM.
- `yards-university.json`: the clearing of the university, the drives to Denny Hall and Science Hall from the atlas of 1908,
  and the level ground of the gymnasium. `docs/research/university-campus.md` has the evidence.
- `yards-fremont-latona.json`: the bank and the lots south-west of the outlet as DH of about 1891 shows them, before the
  ground was graded, with the fences, the brush and the dead trunks on them, the firs left on the hill of Fremont and the
  wharf of the dry kiln. `python3 -m seattle.fits.fit_fremont_latona ground` writes the bank, `… houses` the firs.
- `yards-fremont-1902.json`: stumps, trunks, firs and thickets on the logged slope of Queen Anne Hill, the firs on the sky line
  behind Fremont and the brush below it, read from photographs FH and FI. `python3 -m seattle.fits.fit_fremont_slopes --write`
  makes the whole file. The clearings `C-1902-…` in `cleared.json` go with it.
- `yards-fremont-1903.json`: the poles, rail, brush, fruit trees and the walk that photographs IE and IF of 1903 show in
  Fremont, and the fences of two homes. The curve of the track in IF is in `carlines.json`.
- `yards-after-the-fire-ruins.json`: the burnt lots, cellars and wharves of June and July 1889, bare earth and burnt planks, from
  photographs BN, CV, EE, HK and HL. `docs/research/after-the-fire-ruins.md` has the evidence.
- `cleared.json`: how the forest went back. Besides `cleared` it has the kinds `forest`, `park`,
  `cemetery`, `orchard` and `water`. A `forest` still stood in December 1890, and its `gone` is
  open. `cover` is meadow, stumps, orchard or forest. Each `cleared` record is the ground opened
  since the date before. Neighbours overlap a little. Inside the town of 1878 the trees stand in
  yards and stay, unless the record has `felled`. `used` is the part of Denny Park that was open
  before the first scene, when graves lay there, the last clearing of `data/glover/ground_town.json`. No
  later clearing touches it inside the outline.
- `corners.json`: `[x, y, z, year, "feet as printed"]` for the circled heights at the crossings.
  z = -55 + feet * 0.3048. Outside the town grid the curve of the earth is taken off as well.
  The heights of 1888 are from before the streets were raised.
- `yards.json`: ground cut and filled to one `level` inside its outline. `bank` is how many metres
  its slopes run for each metre of height, until they meet the old ground. With 0 the ground ends at a wall. A `fence` has a `line` and a `style`, pickets or boards.
  Its posts stand on the right of the line.
- `pike-hill.json`: the hillside of cabins between Pike and Stewart. A yard with `spots`, heights that
  `python3 -m seattle.fits.fit_pike_hill --write` reads from a photograph, three stairs, brush and a fence.
- `yards-judkins-1884.json`: the open lots, fences and street trees at Pike, Union and Third and the wood below the
  university, read from photographs U and CO.
- `yards-denny-swale-1892.json`: the lots between Pike and Olive, Sixth and Ninth, from the feet of the houses in
  photograph CT and the heights printed in 1893.
- `yards-belltown-1884.json`: the lots at Front and Virginia with the fill of that street, fences, stumps, burnt trunks and brush,
  read from photograph BU by `seattle/fits/fit_belltown_yards.py`.
- `yards-belltown-second.json`: the hollow at Second and Virginia, fences, stumps, burnt trunks and brush, read from photograph IA.
  `python3 -m seattle.fits.fit_belltown_second` makes the whole file. The cart tracks are in `streets.json`.
- `yards-belltown-1882.json`: the ground about Front and Bell and the slope below the camera, two fences and a rail,
  stumps, burnt trunks and brush, read from photograph BE.
- `yards-after-the-fire.json`: the bare lots, the brush, the fence and the poles on both sides of Columbia between Third
  and Fifth late in 1890, read from photograph CX.
- `yards-court-house.json`: trees of the gardens below the court house, read from photograph CZ, and the
  ground on which it shows no firs. The level lot of the court house and the brow of the hill at Terrace are from CR.
- `yards-south-of-jackson.json`: the level lot of the Academy of the Holy Names, read from photographs JU and JW,
  and two lots below it from JU.
- `yards-yesler-mansion.json`: the garden of the Yesler mansion with its stone walls, gates, beds and trees, read from
  photograph CR. `python3 -m seattle.fits.fit_yesler_mansion --write` makes the whole file. Its paths are in `streets.json`.
- `yards-lake-union.json`: fences, poles, firs and shrubs about the south end of Lake Union, read from photographs JC, JD, JF, JG and JH.
  `python3 -m seattle.fits.fit_lake_union_yards --write` makes the whole file.
- `yards-king-street-1888.json`: the wharf before the coal dock, the planks of the outer track, the terrace with white
  fences on Eighth Street, the lots on Seventh and the yard of Turner Hall, read from photograph CC.
- `yards-coppins.json`: the yard, the walk and the poles of the water works at Ninth and Columbia, read from
  photographs DN and DP. `yards-ninth.json`: stumps, brush and fences between Eighth and Ninth in photograph CL,
  and the fences on Terry in DR and DS.
- `yards-cherry-terry-1891.json`: fences, trees, poles and yards about Cherry, Terry and Boren, read from photograph DT, and the
  raised lot of the Haller house with its stone wall. The paths are in `streets.json`, two board fences in `fences.json`.
- `yards-denny-school.json`: the ground of the Denny School before and after 1891, from photographs LA to LD, with the
  planks that hold its yard, the street trees and two poles.
- `yards-central-school-1889.json`: the yard of the brick Central School with its bank, the planks that hold it, two broad
  stairs and the street trees, from photographs ME, MF, MG, MH and MI. The streets cut down round it are in `streets.json`.
- `yards-water-tower.json`: the slope between Seventh and Ninth with its fences and stumps, from photograph CL, the belt of firs
  in DR, thickets and weeds in DT, and the lawn of the Campbell house in HD.
- `yards-marion-terry-1891.json`: fences, firs, poles and open lots about Marion, Terry and Columbia, read from
  photographs DR and DS. The walks are in `streets.json`, the board fences in `fences.json`.
- `yards-denny-hotel-east.json`: Terry above Pike, the lots under its plank wall, the lawn of the mansion on Ninth and the
  firs along the skyline of First Hill and Capitol Hill, read from photograph CT.
- `yards-central-school.json`: the lots and the walk south of Pike at Second, the grove below Third and the trees by the
  University, read from photograph BZ. The fences are in `fences.json`.
- `yards-pike-terry-1892.json`: fences, poles, the fir, the brush and the knoll at Pike and Terry, read from photograph BF.
- `yards-waterfront-cabins.json`: brush, trees and poles on the hillside between Pike and Stewart in photograph DD.
  `python3 -m seattle.fits.fit_waterfront_cabins_ground <scan> --write` makes the whole file and three fences in `fences.json`.
- `yards-horton.json`: the street trees, the firs and the clipped evergreens at the home of Dexter Horton, read from photograph BQ.
- `yards-denny-east-1892.json`: the hill cut down along Fourth, Fifth and Virginia, the lots by Seventh and Ninth,
  and the brush, trees, fences and poles, read from photographs BG and BD.
- `yards-beacon-panorama.json`: fences, trees, stumps, piles in the cove and the narrow trestle, read from
  photographs CG, CH and BX. Their paths are in `streets.json`.
- `yards-south-seattle-mill.json`: the poles, the trestles over the flats and the narrow trestle at Spokane Avenue, read from
  photograph FF. `python3 -m seattle.fits.fit_south_seattle_flats --write` makes the whole file.
- `yards-grant-street.json`: bare piles, a narrow trestle, planks and the deck of the south row, read from
  photographs EU, EV and EW. Also the railroad beside Spokane Avenue, from FF.
- `yards-alki.json`: the pier, the field, the orchard and the stumps of Alki Point. Its roads and Spokane Avenue are in `streets.json`.
- `instreet.json`: shapes of `traced/1893.json` that lie in a street, and why.
- `yards-stetson-post.json`: the yard of the Stetson and Post Block behind its wall, and the walk before its
  shops. The bank before the houses is part of their model.
- `yards-city-hall.json`: the planks before the stable and the police station at Third, from photographs ER, ES and ET.
- `yards-after-the-fire-pike.json`: the open field between Pike and Union, the light fences about it, the poles on Second and
  the bushes of the yards at Pike, read from photograph CU. Three board fences are in `fences.json`.
- `yards-yesler-city-hall.json`: the poles on Yesler and Third, and the steep walk at Fourth, from photograph EP. The fence beside it is in `fences.json`.
- `yards-yesler-hill.json`: the bank below 227 Alder, the lots of 415 to 421 Terrace, 402 Fifth and 523 Terrace, two walks down Terrace, and the
  bushes and trees on the slope above Fifth, from photograph EP. The walks are in `streets.json`.
- `yards-mill-street.json`: the walks, the poles and the bare ground of Mill Street and of Front Street at James,
  from photographs DU to EA. The foot of James Street is here too, the rest of it in `streets.json`.
- `yards-capitol-hill.json`: the lawn of Leschi Park, the stair from the inclined tramway and the fence of Columbia School, from photographs
  JK, JL and JM. The tramway is in `carlines.json`, the walks in `streets.json`, the pond in `cleared.json`.
- `yards-gulch.json`: the gulch between Fourth and Fifth, James and Jefferson, as it was filled in 1890, and its head east of Fifth.
  `docs/research/upper-creek-gulch.md` has the evidence. Its `start` is also `filled` under `gulch` in `data/grades.json`.
- `yards-russell.json`: the planks between the walk of Third and the front of the Russell at Cherry.
- `yards-pioneer-square.json`: the open street at Second South and Yesler and the walk before the Seattle Theatre, from photographs KD and KC.
- `yards-court-house-hill.json`: Seventh between Jefferson and James: its bank, the rail fence, the poles, and the orchard at
  Cherry, from photographs DA and CZ.
- `yards-south-seattle.json`: the strip of the tracks and the terrace of the Bay View Brewery, from photographs EL and EN and the
- `yards-ocean-dock.json`: the trees between the University and the church at Second and Madison, from photographs CD and CF, and those on the bluff north of University Street, from CQ, and those on the slope of 1882, from CA.
- `yards-south-seattle.json`: the yard of the Bay View Brewery, the hill south of it before and after it was washed, the sand of the
  South Canal, poles and trees, from photographs EL, EM, EN and FC (`seattle/fits/bay_view_ground.py` writes the heights) and the
  map of 1904, and the lumber yard of Newell's mill in EK. The siding is in `railways.json`, Stevens Street in `streets.json`.
- `yards-foliage-north.json` and `yards-foliage-south.json`: the trees, brush, stumps and open ground that no other file has, from all
  dated photographs after 1883 that show any. The line between the two is y = -250. [North](../../../docs/research/foliage-north.md) and
  [south](../../../docs/research/foliage-south.md) list the photographs. What grew before 1884 is in `data/planting.json`.
- `yards-twelfth-avenue-south.json`: trees, thickets, stumps and a fence on the slope below Beacon Hill, read from photograph EX,
  and two poles on Twelfth in FA. The road, the tracks and the board walk of EX are in `streets.json`, `VC0101` to `VC0105`.

`level` is given where the street of 1893 lies more than 0.6 m from the ground of the model.
Beyond the town the old ground is not cut away. A yard there has `above`, and its ground lies on the old
land where its spots would be lower. `step` sets how many metres apart the ground of a yard with spots, a bank or a street is drawn. It is
optional, and larger where the detail does not show, for the picture has a limit of triangles, those of any one date. A street with a `step` is not
broken along the lines of the old ground.
A street with a `bank` is cut to it where the ground stands higher. Set its `start` before the houses
beside it, for they stand on the ground of their first day.
In the burnt district nine corners fall in gaps between the sheets, and their heights are
estimated from the corners beside them.

`crossings` true gives a street planks across it where it begins or ends at another, and false leaves them
out along it. `wires` is the first year of the
poles that the program sets along a street with shops, where a photograph shows none before. `unwired` is the
year in which they go, because a photograph gives the real ones from then on.

`current` is the line of the first electric station along a street, `{poles, lamps, every, to}`: the days of its poles and
of the lamps on them, which poles have a lamp, 2 for every other one, and how many metres along the street it goes, if not
all the way. Other light poles come late in 1886. See `docs/electric-light.md`.

`gravel` true gives an earth street pale gravel with the wheel tracks in it, as Linden Avenue has in FJ.
A yard may have `worn` lines, `[{line, wide, share}]`: there the grass is trodden down to gravel, all of it at a `share` of 1. With `green` the rest of it is grass and shows little earth.
A plant ends with the first cut of more than 0.4 m into the ground under it, by a street with a `bank` or by a yard. If a photograph among its
`sources` is dated after the cut and inside its life, it goes on from there on the new ground. So name every picture that shows it.
A fence of the style `hedge` is a clipped hedge, 2.8 m high.
The kind `wild` strews plants over an outline by a rule. `per` gives for each sort how many stand on a hundred square metres
and the least and the most height in metres. They keep clear of houses and streets, and no single one is real. The sorts for
open ground are `grass`, `fern`, `bramble`, `weeds` and `stone`, besides the trees, shrubs and stumps.

`start` is the best single year inside `built`. What lies beyond the Sanborn sheets rests on
Koch and on the present street, and is good to about 100 m.

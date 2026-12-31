# The gulch behind downtown

[The trestle on Jefferson](http://127.0.0.1:3000/?place=gulch)

The creek behind the parish came down First Hill. Glover draws its upper course in 1878: from about Eighth and Marion south-west to Columbia just below Seventh, to Cherry just above Sixth, and down to James between Fifth and Sixth. Columbia and Cherry cross it on short plank bridges. Below James it falls into a deep hollow in the block between Fourth and Fifth, and Jefferson crosses that on a trestle just above Fourth.

## How deep it was

The Sanborn atlas of April 1888 labels the ground "Gulch", draws both banks from James to Jefferson, about 17 m apart, and prints heights in feet above tide water. The bed lay 40 ft below the bridge on Jefferson, 20 ft below Fourth and 50 ft below James at Fifth.

| Place | 1888 | 1893 |
|---|---|---|
| Bed at its head, east of Fifth | 80 | |
| Bed just above Jefferson | 60 | |
| Deck of the "wooden bridge over gulch" | 100 | no bridge |
| Fourth and Jefferson | 80 | 89 |
| Fifth and Jefferson | 115 | 125 |
| Fifth and James | 130 | 146 |
| Sixth and James | 165 | 173 |
| Sixth and Jefferson | 140 | 175 |

The bridge is drawn about 18 ft wide, near the north side of the street. The banks run on across Fifth between James and Jefferson, with the name of the gulch between them and no bridge, so Fifth was not open there. Two reservoirs beside the bed were fed by springs. North of James the same sheet prints 130 and 140 ft inside the block toward Cherry, up to 9 m below the first model. The sheets of 1884 do not reach the gulch. The heights printed on Columbia at Sixth and Seventh, 214 and 215 ft, with higher ground on both sides, fit a hollow where Glover puts it.

## How it disappeared

On 28 April 1890 the city council ordered "that the Gulch between Jefferson and James Streets 4th and 5th be declared a nuisance and the same be filled by waste earth from jefferson and Sixth Streets grade" ([minutes, page 584](https://fromthepage.com/sma-archives/city-of-seattle-records/seacpm18900428/display/25114937) and [585](https://fromthepage.com/sma-archives/city-of-seattle-records/seacpm18900428/display/25114938)). It passed by five votes to one. The [Post-Intelligencer of the next day](https://www.loc.gov/resource/sn83045604/1890-04-29/ed-1/?sp=6), on page 6, gives it more ground: the gulch "running across the tier of blocks bounded by Fourth and Sixth streets and Yesler avenue and James streets" was "to be used as a dumping ground for earth from the Sixth and Jefferson street grades".

An ordinance of 3 May 1890 had Jefferson graded from Third to Broadway. An injunction stopped the work above Seventh, but it was finished between Third and Sixth, and the assessment for it was overdue on 28 February 1891 ([Lewis v. City of Seattle, 28 Wash. 639](https://static.case.law/wash/28/cases/0639-01.json)). The [records of the city clerk](https://archiveswest.orbiscascade.org/ark:80444/xv86859) also list Sixth from Yesler to James in 1890 and Fourth from Jefferson to Yesler in 1890 and 1891. So the gulch was probably filled between May 1890 and the next winter. No source gives the day.

The atlas of 1893 has no gulch and no bridge, but a water pipe in Jefferson and one of 24 inches in Fifth. The lots were not filled to the height of the streets. The tenements 414, 418 and 424 Jefferson have two basements. A stable south of Jefferson is "built on stilts (old)", a shed of the livery stable on James is "on stilts", and a "shanty on posts" at Fifth and James has its "eaves level with sidewalk". The alley is "not opened", and the reservoirs are empty. The photograph of 1891 from the court house, CZ, shows the tenements standing.

## The water below Fourth

Glover draws Fourth as solid ground, so by 1878 the water must have gone under it. On 17 August 1887 the council bought "sufficient Ironstone sewer pipe to build a culvert across Mill Street at Fourth Street" ([minutes](https://fromthepage.com/sma-archives/city-of-seattle-records/seacpm18870817/display/1822198)). That is the first record found of a culvert between the gulch and the church. An older one may have been there. The search went by the machine reading of the minutes and the papers, which misses words. What became of the water after the fill is not known. [The page on the church](good-help.md) follows the creek further down.

## In the model

`gulch.py` cuts the bed into the town and into the relief of First Hill, from `gulch` in `data/grades.json`. The bridges, a small stream below Cherry and the box under Fourth stand on it. Three things are estimates. The depth above James is about 2 to 3 m by eye from the print. The banks are cut at about 45 degrees, with the lines of 1888 taken as half way up. And the way of the water below Fourth is unknown: the model takes it under Fourth and the block of the courthouse to the open creek south of Mill, 5 m lower. T and the views from Beacon Hill have trees or roofs in front of the hollow. House S1314 moved to the corner of Fifth and James, beside its place on the map of 1888, where the sheet notes it as below the street. The ground at Fifth and Jefferson follows the 125 ft of 1893, not the 115 of 1888.

The gulch and its bridge stay open until 1890.8, a day guessed between the order of the council and the end of the work. From then on `Y-gulch-filled` in `data/later/ground/yards-gulch.json` fills it from Fourth to beyond Fifth. Jefferson and Fifth lie on the fill at the heights of 1893, and Fourth at Jefferson rises from 80 to 90 ft (`R-jefferson-1`, `R-fifth-7` and `R-fourth-3` in `streets.json`). The lots lie 3 to 6 m below the streets. That is a guess from the two basements. The houses that first show on the map of 1893 over the old bed begin after the fill.

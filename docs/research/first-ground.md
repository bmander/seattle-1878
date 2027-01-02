# The first ground, 1851 to 1856

The model of 1878 has streets that were filled, cut and planked. This is the ground before that, from the summer of 1851 until each place got the ground of 1878. It was made from what is known of January 1856, and the years before differ from it only as the section on 1851 tells. The curves are in `data/first/ground.json`, the forest too. `data/first/works.json` holds the first wharves and the breastwork, and `data/later/records/landmarks-1856.json` the buildings. `src/first/bake.js` turns the curves into a surface on cells of 2 m, and `npm run build` writes it to `first/land.gz`.

## Sources

- The [Coast Survey of 1854](https://historicalcharts.noaa.gov/image.php?filename=H00432-00-1854), H-432, a "preliminary survey of Duwamish Bay" at 1:10,000 by the party of James Alden, drawn by W. B. McMurtrie and George Farquhar. It has a black block for each building. The month is not known. [Below](#the-houses-of-1854) is what the model takes from it.
- The [plan of Lieutenant T. S. Phelps](https://en.wikipedia.org/wiki/Battle_of_Seattle_(1856)#/media/File:Plan_of_Seattle_1855-6.jpg), 1855 to 1856. It is not to scale. It was tied to the scene by Commercial, Mill and Main Street and by the houses that are known otherwise. North of Mill Street a place on it can be 50 m out, and more near the block house.
- [Phelps's account of the war](https://archive.org/details/ReminiscencesOfSeattleWashingtonTerritoryAndTheU.S.Sloop-of-war), *Reminiscences of Seattle*, 1881, read in the text of the Internet Archive. The town stood on a small peninsula. A low neck of marshy ground joined it to the mainland, and a narrow channel through the bar of sand let the water of the swamp out to the bay. The south and west banks rose three to fifteen feet from the beach. In the model they rise 3 to 16. A mound "about thirty feet above the level of the bay" stood where the neck met the main. It is 26 to 28 here. Yesler made the neck firm with earth and sawdust before the war. In October 1855 there were about thirty houses. The second block house stood two hundred feet east of the hotel, as here.
- [HistoryLink 11045](https://www.historylink.org/File/11045) on its errors: the north block house stood at Cherry Street, two blocks south of where he draws it, and the south one was built about two weeks after the battle.
- [HistoryLink 10229](https://www.historylink.org/File/10229) on the grading of Front Street from July 1876 to May 1877: a cut of 25 feet at Spring Street, a fill of 8 feet between Marion and Madison, log cribs up to 27 feet high.
- [HistoryLink 5208](https://www.historylink.org/File/5208) on the breastwork: 3,600 feet long, two fences five feet high and 18 inches apart with earth between them.
- [PCAD](https://pcad.lib.washington.edu/building/15609/) on the south block house: two floors of half-squared logs, the upper one standing out, under a gable roof.
- Paul Dorpat's history of the waterfront, [chapter 4](https://pauldorpat.com/seattle-now-then-archive/the-seattle-waterfront-an-illustrated-history/seattle-waterfront-history-chapter-4/) and [chapter 5](https://pauldorpat.com/seattle-now-then-archive/the-seattle-waterfront-an-illustrated-history/seattle-waterfront-history-chapter-5/), and [First and Seneca](https://pauldorpat.com/2016/12/24/seattle-now-then-first-and-seneca/): the low neck between Yesler Way and Washington Street, which high tides covered, the marsh and its bar of sand, the knoll at Cherry Street, the ravine at Seneca Street.
- The photographs AE and AF of about 1859 and AZ of 1869, from their own cameras in the model.

The weather of 1851 to 1855 is borrowed whole from 1863 to 1867. From 1856 on it is worked out from old barometer readings. `seattle/tools/weather.py` does it.

The day of the battle is overcast, for Phelps writes so.

## What was made of them

| Place | In 1856 | Later |
|---|---|---|
| Neck at Mill Street | about 1 m above high tide | sawdust and earth, by 1865 |
| Point | as in 1878, but for its edges | |
| Marsh | at high tide, with the four pools of the plan | filled southward from Mill Street, to Main by the end of 1877 and to Jackson in the spring of 1878, see [the sawdust fill](sawdust-fill.md) |
| Bar of sand | in line with Main Street, open at its west end | under the fill |
| Front Street, Columbia to Madison | a bank 1.5 to 2.5 m lower | raised in 1876 |
| Knoll at Cherry Street | 2.5 m higher | cut down in 1876 |
| Front Street between Madison and Spring | up to 4.5 m higher | cut in 1876 |
| Ravine at Seneca Street | open to the beach | bridged and filled in 1876 |

The cut at Spring Street is less than the 25 feet of the record, for the hill behind the street, which nobody graded, is not high enough for more.

## From 1851 to 1856

| Place | In 1851 | Until |
|---|---|---|
| Tide stream south of the long house | a "little crooked tide stream" with muddy banks (Bagley, page 20), open from the marsh to the bay, with a ford | filled by the sawdust of Yesler's mill in 1853 |
| Forest | down to the beach but for the point and the salt grass | cut around each house from the year of the house |
| Paths | along the row of mat houses, before the long house, to the ford | grown over or built on by 1853 |
| Streets, stumps, fences, wharf | none | 1853 to 1856 |

The course of the stream, the ford, the paths and the edge of the clearing are guesses. [Dzidzilalich, 1851](dzidzilalich.md) has the sources for the village.

## The houses of 1854

The survey draws 33 buildings in the town. Until it was used, the houses stood by Phelps's plan alone, and only 16 had a block of the survey within 30 m.

**How it was laid on the scene.** NOAA's scan has 14,374 × 9,163 pixels. The ruled grid of the sheet gives north. Felker's house, Yesler's home and the cookhouse, whose places come from photographs, maps and documents, and the middle of Commercial Street give the rest. The four agree to 2, 4, 7 and 3 m, at 0.748 m a pixel. The mill, which was not used, comes out 3 m from its place.

**A doubt.** By its scale of 1:10,000 the scan should have 0.847 m a pixel, and Alki fits that. With it, the known houses of Seattle miss by 13 to 31 m. So the draughtsmen seem to have drawn the town about an eighth too large, or the shore between is out. A single house is good to about 10 m.

| On the survey | In the model |
|---|---|
| Felker's house, an L with its long side to the north and a wing at the east end | S406, as it was. The wing of the survey is shorter, see [its page](felker-house.md) |
| A block of 19 by 8 m north of Mill Street | [Yesler's mill](../first-mill.md), FT0023, now of that size |
| Two blocks alone on the neck | the cookhouse, LE0009, which stays where the documents have it, and FT0008 |
| Eight along the west side of Commercial Street from Washington to Jackson, and two behind them | FT0003 to FT0007, FT0026 to FT0030 |
| Five along its east side, and six behind them in two lines | FT0013 to FT0017, FT0031 to FT0036 |
| Three toward the south-east shore | Plummer's first house, FT0019, FT0037 and FT0038 |
| Yesler's home and four more north of Mill Street | S382, FT0022, FT0039 to FT0041 |

The houses were set in line with the streets, and those that fell on Main Street beside it. None was moved by more than 14 m for that. Plummer's house stays 23 m from its block, on the ground of his house of 1859.

**What it does not have.** Nothing stands between the cookhouse and Washington Street. So the houses that Phelps has there, and those beside the cookhouse in photograph DE, now come in 1855 or later. That is a guess from an empty place on a map. It has no house at Second and Cherry, on First at Cherry or at Marion either, where texts put Boren, the Blaines, Latimer and the Dennys by 1854. So it does not draw every house, or draws some of them out of place. The model keeps those of the texts, and the three houses up the hill, FT0039 to FT0041, may be some of the same. They go before the pictures AE and AF of about 1859, which show others there.

### Around the bay

Outside the town and Alki the survey draws a house near Bell's cabin, a cabin at Duwamish Head and five houses by the Duwamish and its flats. The last six are `data/later/records/landmarks-bay-1854.json`.

For these the sheet was laid on the whole shore of the bay in the model, at 34 points from Alki to Beacon Hill. That gives 0.819 m a pixel, and half of the points lie within 31 m of the shore. At the river some miss by more than 100 m. The ground there follows the map of 1894, and the channels had moved in forty years.

| On the survey | In the model |
|---|---|
| "Cabin", on the spit below Duwamish Head | BY0001, on its place |
| Two on the grass of the east bank | BY0002 and BY0003, moved 122 and 91 m to stand behind the bank of 1894 |
| One in the woods on the bluff of Pigeon Point | BY0004, moved 72 m up to gentler ground |
| Two above the west bank | BY0005, within 11 m of its place, and BY0006, moved 128 m out of the river of 1894 |

Nobody is named for them. The first settlers of the county had claims farther up the river from September 1851. The two on the west bank are at or near the Duwamish village həʔapus, [site 45KI23](https://en.wikipedia.org/wiki/Duwamish_Number_1_Site), and the survey does not tell a house of the Duwamish from one of a settler. So these may have been either, and their logs and boards are stand-ins. We have not shown this to the Duwamish, Suquamish or Muckleshoot tribes, whose history it is.

The blocks measure 9 to 14 m, more than a cabin of the time was likely to. The houses have two thirds of that. Their form, their years and the clearings in the woods around three of them are guesses.

## What the houses were built of

Nobody drew or photographed the houses of Commercial Street before about 1859, but for the cookhouse. What is told of them:

- **Few were good.** Grant on the summer of 1855, as [Bagley](https://archive.org/details/historyofseattle01bagl) prints him on page 39: after the mill began, people built frame houses "with clapboards and white paint, and one-story or story and a half in height. Such comparatively good houses, however, were quite few, the rest were shanties or cabins."
- **Logs before the mill, sawn lumber after it.** Bagley, page 23, has only "perhaps eight or ten" log cabins put up before the mill, of which Maynard's store and the cookhouse were large. "All of these but the cookhouse disappeared during the later '50s." Arthur Denny, [Pioneer Days](https://archive.org/details/pioneerdaysonpug00denn), chapter VI: when Yesler began to cut lumber "we built frame houses and vacated our log cabins as speedily as possible". That was in March 1853, and [Blaine](https://archive.org/details/historyofseattle01bagl) had 26 of 30 houses built in the six months before December.
- **Round logs.** Emily Denny, who was a child in such a cabin, in [Blazing the Way](https://archive.org/details/blazingwayortrue00denn), page 64: "built usually of round logs of the Douglas fir, about six inches in diameter", with a door of thick hewn boards, cut across the middle on a slant so that the upper half opened by itself.
- **How they were put up.** Bagley, pages 23 and 24, on the cabins of pioneers at large: about 16 feet square, notched at the corners, the gables of logs that grow shorter toward the ridge, shakes held by poles, moss or clay between the logs, one small window of glass, cotton cloth or oiled paper, and outside a chimney of stones or more often of sticks laid as a crib and plastered with clay.
- **Hewn timber.** The cookhouse was "a dingy-looking hewed log building, about twenty-five feet square". Men of the town squared timbers for San Francisco from 1852 on, and in 1855 "a large amount of hewn timber on hand twelve inches square" went into the block house (Denny, chapter X).
- **Split cedar.** When no straight logs were left near Alki the party split cedar for two houses. Olympia in 1851 had about a dozen "one-story frame cabins, covered with split cedar siding" (Emily Denny).

So the model has the houses without a name as cabins and shanties, in `src/later/landmarks/first-houses.js`:

| Model | Houses | What is known |
|---|---|---|
| `log-house`, round logs | 12 | the kind of Emily Denny and Bagley |
| `hewn-house`, squared timbers with clay between, gables of split boards | 9 | as the front of the cookhouse |
| `cedar-house`, a frame under split boards four feet long | 7 | told of Alki and Olympia |
| `slab-house`, slabs of the mill with their bark, set on end | 5 | a guess. Yesler burned his slabs and then built his wharf on them. That anybody lived behind them is not told |

Which house was of which is chance, and so are the doors, windows, chimneys and stovepipes. **Twenty-one of logs or hewn timber is more than the texts allow if taken by the letter**: most of the houses are of the summer of 1853, when the mill ran, and Bagley has eight or ten of logs in all. A shanty of rough sawn boards may have been as common. Lumber was dear, though, and the mill sold most of it to ships, so the model leans to what cost only work. Houses with names, as those of Plummer, Mrs. Holgate, Latimer and the Blaines, and the hotel are of sawn boards, as the "comparatively good" ones.

The cabins of logs and of hewn timber, and Maynard's store, give way to plain [frame houses](#the-frame-houses) of the same size between 1857 and 1859, FT0042 to FT0060, so that only the cookhouse is left of logs by 1860. The years are guesses.

### The frame houses

Most of these stand until 1862 to 1866, when the houses of the photographs follow. No picture of any of them is known. Their neighbours were photographed by Clark about 1859 (AE, AF, DE), by Sammis about 1865 (AV) and by Robinson a few years later (AG), and those pictures agree:

- **White in front, bare behind.** The front has narrow clapboards and white paint. The sides and the back are mostly boards set on end, without paint. Harvey Scott, who came with the volunteers of 1856, remembered "from twelve to twenty houses, many of them whitewashed" (Bagley, page 75). Some houses are bare all over.
- **Low roofs of shingles**, with the ridge along the street or away from it. Many shops, and the home of Yesler, hide it behind a false front that ends in a straight board.
- **Sashes of twelve panes** in plain casings. Yesler's had dark shutters. There is no arched window and no carved trim among the small houses.
- **Porches on square posts** under a roof that is nearly flat, as at the Yesler home and the Pioneer house. They have no rails.
- **Small chimneys** of brick, or only a stovepipe.

`src/later/landmarks/frame-houses.js` builds them in four kinds:

| Model | Houses |
|---|---|
| `frame-house`, plain | FT0042, FT0045 to FT0048, FT0052, FT0056, FT0057 and FT0059, and those of Latimer, Plummer and Mrs. Holgate |
| `porch-house` | FT0051 and FT0055, the house of the Blaines, and the hotel FT0014 with two floors |
| `false-front-house` | FT0043, FT0044, FT0053 and the store FT0060 |
| `board-house`, bare boards with a door of planks | FT0049, FT0050, FT0054 and FT0058, the board house of the Dennys, and the house by the marsh |

Which house was of which kind is a guess, and so are its paint, its windows and its chimney. The green of the shutters is a guess too, for the pictures have only dark and light.

## Guesses

- The height of the neck. That high tides covered it is told, how deep is not. A walker crosses it dry in the model.
- The years between the few dates that the papers give for [the fill of the marsh](sawdust-fill.md). It also spreads from each building on it from the year in which that was built.
- The edge of the forest. Phelps draws woods close behind the houses. AF has bare ground with stumps up to about Third Street and tall firs beyond, and AZ only scattered firs on the ridge. The forest falls between those pictures and is gone from the streets by 1871. `src/first/woods.js` has the curve. Its 7,000 firs are not trees that anybody recorded.
- The streets, yards and fences of 1878 appear one to three years after the forest around them was cut.
- The houses. Place and size come from the survey of 1854 where it draws them. Phelps gives a small mark for each of the later ones, so that their size is a guess. What each was [built of](#what-the-houses-were-built-of), its shape and its use are guesses, and the years in which they came and went mostly so.
- The course of the breastwork, about 500 m of the 1,100 m that are told. The plan has the rest on ground that we could not place.
- The rigging, size and heading of the Decatur and the Brontes. Their anchorages are on the plan. Until 19 January the Decatur lay on the beach at Yesler's wharf for repair. The side of the wharf is a guess.

Not drawn: the camps of Curley's and Tecumseh's people, which the plan marks north of the mill and at the south end, for we found no picture of their houses there.

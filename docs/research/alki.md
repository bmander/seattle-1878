# Alki Point

The party that founded Seattle landed on Alki Point on 13 November 1851 and spent its first winter there. The scene has the point from that summer to 1903, with the forest, the first cabins, the farm that followed the town, and the first summer hotel. It also has the roads that led there.

The shore, the marsh, the hills and the places of the first buildings come from three surveys. Two of the buildings are known from photographs, the Maynard house and the Stockade Hotel. The panel of each building says what is a guess.

## The ground

`data/alki.json` holds the high-water line, the marsh behind the beach and its creek, read from the sheet that the Geological Survey surveyed in 1894. The heights are those of the ground today. `python3 -m seattle.tools.alki` makes `public/distance/alki.gz` from both. The two differ by up to 30 m along the beach, and the line in the model lies between them.

The model leaves out what the sea wall and the fills of the twentieth century changed. The slope of the beach, the height of the marsh and the depth of the water near the shore are guesses. The open ground along the beach and the forest behind it follow the Coast Survey of 1854. That survey also has a flat about 100 m deep between the beach and the knoll at the end of the point. By the heights of today the knoll begins much nearer the water, so the model cuts its foot back there.

The relief around Elliott Bay had two false shoals here, one north of Duwamish Head and one west of South Alki. They came from gaps in the tiles that it was made of. `src/alki/shoals.js` puts them back under water.

## The winter of 1851

Arthur Denny tells the story in [Pioneer Days on Puget Sound](https://archive.org/details/pioneerdaysonpug00denn), pages 27 to 42.

- Lee Terry and David Denny laid the first logs on 28 September 1851, for John Low. When the schooner Exact landed the families on 13 November the cabin had no roof.
- They finished it, and then built a second house of logs for Arthur Denny. After that no timber fit for logs was left within reach. The houses of Bell and Boren were of split cedar, "quite fancy, but not so substantial as the log houses".
- In December the brig Leonesa came for piles. The party felled the trees nearest the water, and Lee Terry drove oxen along the beach from Puyallup to haul them.
- The point had not been a general camping place. That winter more than a thousand Native people came, and most stayed until spring. Some built houses very near those of the settlers.
- Bell, Boren and the Dennys left for the east shore of the bay in April 1852.

Nobody who was there gives the place of a house. [PCAD](https://pcad.lib.washington.edu/building/18013/) says that the site of the first cabin has not been fixed. The monument to the landing stands at the foot of 63rd Avenue Southwest. But the survey of 1854, two and a half years later, has no house within 300 m of it, only the mill. The [Alki History Project](https://alkihistoryproject.com/wp-content/uploads/2018/01/townofalki_final_ahpverdistpro.pdf) also looks for the landing nearer the point. So the model puts the first four houses among the ten of that survey. Which of the ten they were is a guess. HistoryLink [counts](https://www.historylink.org/File/5392) twelve children and fewer adults than Denny, who has twelve of each.

The houses of mats among the cabins are of the kind described in the chapter on Dzidzilalich. Denny does not say what the houses of that winter were made of. We have not shown this page to the Duwamish, Suquamish or Muckleshoot tribes, whose history it is too.

## New York, or Alki

Charles Terry had a store on the point from the end of 1851 and laid off a town that he called New York. The plat of May 1853 has two streets along the shore, Front and 1st, and seven across them. William Renton ran a steam sawmill to the east. It was at work in August 1853. The beach has no shelter from the wind and the creek had too little water, and he moved the mill across the Sound in the spring of 1854.

The [Coast Survey of 1854](https://historicalcharts.noaa.gov/image.php?filename=H00432-00-1854) draws the town, at 1:10,000. Seven buildings stand in a row behind the beach and three behind them, all within 200 m of the end of the point. The mill is 730 m to the east. David Blaine counted "8 or 9 houses and a sawmill" in December 1853, and about thirty people.

The model takes the places and the size of the larger blocks from this sheet. It was laid on the shore of the model by the line from South Alki to Duwamish Head. Along the point the two agree to about 15 m. The three houses of the second row stand up to 20 m nearer the beach than on the sheet, clear of the knoll. Which building was a store and which a house, and what they looked like, are guesses. The sheet also marks a cabin on the spit east of Duwamish Head. The model has it, with five more houses of the sheet by the Duwamish.

The sources differ on two dates. The plat is of May 1853 in one and of the spring of 1852 in others. Terry traded the point to David Maynard in 1857, or in 1855 by PCAD. The model follows 1853 and 1857.

## The house of Maynard, Hanson and Olson

Maynard farmed here from 1857. His house burned in February 1858 and he built another, which still stands at 3045 64th Avenue Southwest. Hans Martin Hanson and Knud Olson bought it with 320 acres in 1868. Until 1905 it stood at the beach, a block north of its present lot.

[Paul Dorpat](https://pauldorpat.com/2020/08/06/seattle-now-then-doc-maynards-letters-and-house-1850-to-post-1905/) prints two photographs. One of about 1900 shows the gable toward the beach, behind tents on a platform. One from after 1905 shows the front from near, with people before it. The model takes the line of the roof, the windows, the door and the row of keyholes along the gable from the second. The width of 11.7 m is measured by the height of the people, good to about a metre. The depth, the back and the sides are guesses.

The place is that of a building on the sheet of 1894, good to about 30 m. The sheet also has a second building 100 m to the west, which the model takes for the barn, and a pier.

## Lights

By tradition Hanson hung a lantern on the point from the 1870s, on a post or on his barn. In 1887 the Lighthouse Service put a lens lantern on a post. The tower came in 1913.

## The beach after 1899

The Coney Island Baths opened in 1899 west of Duwamish Head. No picture or measure of them was found, and their model is a guess. In 1901 came a public bathing beach and the [Stockade Hotel](https://loghousemuseum.org/alki-walking-tour/), whose logs stood upright. It stood at the south-west corner of the present Alki and 63rd Avenues. A [paper](https://alkihistoryproject.com/wp-content/uploads/2019/01/if-at-first-you-don-protected.pdf) of the Alki History Project prints a photograph of about 1905 on its page 14, taken at a corner of the house. The model takes the gallery, the roof and the gables from it, and its size of 26 by 20 m, good to about 3 m.

Fir Lodge was begun in 1903 and lived in by the spring of 1904, so at the end of the timeline it is half built.

## The roads

In 1851 one came to Alki by water or along the beach. Three later roads matter here.

| Road | Years | From |
|---|---|---|
| Down the hill from West Seattle, along the top of the beach and round the point to South Alki, a track of earth | drawn in 1894, begun after 1888 | the sheet of 1894 |
| Spokane Avenue, a trestle with a deck of planks over the flats from Beacon Hill to West Seattle, with a draw | ordered late in 1901, opened in September 1902 | the [records of the county](https://alkihistoryproject.com/wp-content/uploads/2019/01/if-at-first-you-don-protected.pdf) in a paper of the Alki History Project, the finding aid of a [photograph collection](https://archiveswest.orbiscascade.org/ark:80444/xv70913), the [city](https://sdotblog.seattle.gov/2012/01/09/the-ten-bridges-of-the-spokane-street-corridor/), photograph FF for the first 500 m of its line and [Baist's atlas of 1908](https://bmander.com/seamap) for the rest |
| The boulevard of planks round Duwamish Head, on piles over the water, to Alki | planned in 1905, planked to 63rd Avenue in 1908 | the [Alki History Project](https://alkihistoryproject.com/wp-content/uploads/2019/11/alkimanchesterferryver2prot.pdf), county records that Dorpat quotes, and the [Log House Museum](https://loghousemuseum.org/alki-walking-tour/) |

The first two are in the model. With them one can go on foot from Pioneer Place to Alki in the summer of 1903: down Grant Street, over Spokane Avenue, along the shore to the ferry landing, up into West Seattle and down to the beach. The link along the shore of West Seattle is on the sheet of 1908. That it was there by 1903 is a guess.

The third is the plank road that people remember. It was built after the timeline ends in the summer of 1903, so it is not here.

The sources disagree about the beach. The sheet of 1894 draws a road along it. [Michael Ostrogorsky](https://michaelostrogorsky.substack.com/p/west-seattles-1913-alki-avenue-seawall) writes that until 1905 the only road was the beach itself. The Alki History Project has a steep wagon road cut down the hill in the middle of the 1890s, the present Bonair Drive. The model has a narrow track of earth.

## What was not read

The landmark papers of Fir Lodge were not found at the address given for them. The plats and road surveys of the county, and its orders for the bridge, are known here only from the papers that quote them.

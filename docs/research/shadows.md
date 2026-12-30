# The hour of the photographs, by their shadows

A shadow in a photograph shows where the sun stood, and that gives the hour of the day and the season. Twelve photographs have an hour from it so far. The clock in the scene runs by the sun, so an hour here is one of the scene, and noon is when the sun stands highest.

| Photograph | Hour by the sun | Sun | Season that the sun gives | From |
|---|---|---|---|---|
| CU · The great fire · 6 June 1889 | 3:15 to 3:45 pm | 259°, 42° high | near midsummer | a man in the lane, two chimneys |
| CI · Second Avenue south from Pike Street | 4:30 to 6:45 pm | west, low | April to September | the horsecar, a telegraph pole, the light on the walls |
| ER · City Hall and the Yesler mansion, across Third | noon to 12:20 pm | 184°, 58° high | end of April to mid-May, or August to the 20th | the tower and its eaves |
| KF · Phoenix Hotel, South Second and Washington | 1:10 to 2:10 pm | 230°, 52° high | mid-May to the end of July | three men in the street |
| KA · First Avenue South from Main Street, 1902 | 12:30 to 12:55 pm | 191°, 27° high | mid-October to early November, or February | a man, a signboard and its post |
| JH · Westlake Avenue at Thomas Street, 1902 | 2 to 2:25 pm | 214°, 21° high | the first three weeks of February, or end of October to early November | pickets, a telegraph pole |
| BU · Front Street from the Belltown ravine | 5 to 5:40 pm | 279°, 23° high | end of May to mid-July | the rail of the walk |
| BE · Denny Hill, Belltown and the Sound | 1:30 to 2:05 pm | 214°, 30° high | end of September to mid-October | eaves on five walls |
| JD · Denny’s swale from Second Avenue North and Aloha | 3 to 4 pm | 255°, 40° high | May to mid-August | poles, the light on the walls |
| GA · Mikado Street and the cove from Beacon Hill | 4:10 to 5 pm | 246°, 5° high | February, or mid-October to early November | the light on the walls |
| AS and AT · 15 October 1880 | 2:40 to 4:25 pm | | the day is known | the light on the walls, the tide |

CU is a test of the method. The fire began at about half past two on 6 June. The shadows were read without that date, and they give a midsummer sun at half past three.

### How it is measured

A point, its shadow and the sun lie on one line. In the picture, then, the line from any point to its shadow leads to the same place, the one opposite to the sun. Only the lens and the direction of the camera matter for this, and not where the things stand. Someone standing in the street gives more: hat, feet and the shadow of the hat tell the height of the sun as well, if the slope of the street is known. It is taken from the model.

The points marked in the scans are in [shadows.json](../../data/chronology/shadows.json), in pixels. `python3 -m seattle.tools.sun measure` reads them and tries every hour of every season. `node test/check-shadows.mjs` checks that the sun of the scene, at the date and hour that a photograph has now, throws the same shadows.

A height and a bearing give one hour but two days of the year, one before midsummer and one after it. Leaves, coats or the news of the town have to tell which.

### The light on the houses

`python3 -m seattle.tools.sun search` needs no marks. It lights the model with the sun of every hour and season, and asks which of them makes walls bright where they are bright in the scan. It was run for all 212 photographs. Few have a clear answer: JD and GA do, and ER gives the hour and the season that its shadows give. Most are too grey, or have too few houses near by. For BE, whose hour is known from eaves, the best sun is more than an hour off. So a weak result is a hint of where to look and no date.

### The tide

On a known day the water is a clock. In AS the piles of the wharf by the depot meet the water about three metres below the deck, which is within half a metre of high tide in the town. On 15 October 1880 the tide stood there from a quarter to one to half past four, and at ten in the morning it was two metres lower. The light on the houses says four o'clock without knowing of the tide.

Without a day the water says little. The same height comes back several times in each month.

### What is uncertain

* The hours are off from the clocks of the town. Until November 1883 those went by the mean sun, which can be a quarter of an hour ahead or behind. After that they showed Pacific time, nine minutes later still.
* The year never comes from the sun. Only the season does.
* In KF, KA, JH and GA the season was a guess before and now follows the sun. KA, JH and GA could be of the other half of the year.
* In CI the shadow of the pole on the fence and that of the horsecar differ by some forty degrees. Both run along the line of sight, where a pixel makes much of a difference. The hour rests on both and on the walls.

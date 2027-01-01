# The pile driver

Off the end of the lumber wharf at Seneca Street lies a scow with a steam pile driver. One can go aboard, raise steam in a cold boiler, move the scow, and drive the 48 piles of the next piece of the wharf. There is no panel. One takes hold of the things themselves. Every pile that will do is paid for at once. The price, less all that it cost, goes into the inventory.

`?station=piledriver` leads straight to it. On foot one goes to the end of the wharf and presses E.

## The work

The scow lies at her mooring, away from the boom and from the stake, and her boiler is cold.

1. **Raise steam.** Turn the wheel of the feed pump until the glass is half full. Open the damper, lay split wood, light it, and put coal on it.
2. **Start the engine.** Fill three oil cups. Open the drain cocks, the stop valve and a quarter of the throttle, and shut the cocks when they blow dry.
3. **Take on piles.** Cast off, and bring the scow to the boom with the four lines at her corners. Four piles hang alongside at the most. An iron ring goes on the butt.
4. **Find the stake.** A red flag marks it. Make fast within two yards of it, and the scow comes in the rest of the way.
5. **Pitch the pile.** The pile line hoists it by the butt into the leads, and it goes down to the ground.
6. **Drive.** The friction lever lifts the hammer. Let go, and it falls. After two good blows in a row the pile is accepted.
7. **On to the next.** Hang the hammer in the dogs, cast off, and go astern until the leads are clear.

Two hands are always aboard. They go aloft and hook the piles. A fireman, an engineer and a foreman come when one turns their tags on the board in the house, and each does his work without being told. Whoever touches what one of them works takes it over from him. The work rests when nobody is aboard. Things go wrong when one lets them: the head of a pile splits, the plug of the boiler melts, water in the cylinder takes its head off, or the hammer line parts at the head block. All of it goes on the account.

**Raising steam takes about two hours**, as long as the clock of the town says, which goes at its own pace. Cold water comes to the boil after an hour and a half, and sixty pounds follow twenty minutes later. The fire wants coal every half hour or so. The two hours are **our estimate**: we found no source for a small upright boiler. They come out of the heat of the coal, the water and the iron, and of a fire that hardly draws under a cold stack.

**Nobody has to wait.** The magnifier with the hours, from the rule of the years, stays at the foot of the page for whoever is aboard. Drag it to the left, and the hours go by. With Shift a minute takes a pixel, so steam comes up in some 115 pixels. The full stop goes on by an hour. The boiler has every minute that goes by in this way, up to sixty pounds. The hands mind the fire meanwhile, and their coal is on the account. The light, the weather and the tide go along, and so does the clock in the house. Without a fire that lasts the hours are of no use, and the crew says what is missing. All other work on the scow only goes at its own pace, and hours that one takes back do not cool the boiler. On a narrow page the glass shows only while steam comes up.

The work stands still while nobody is aboard. Whoever comes back within thirty minutes finds the boiler as it was.

## The four lines

Nothing steers the scow. She weighs ninety tons, floats free, and hangs on four lines, one from every corner to a cask that rides over an anchor. `mooring.js` works out what each of them does to her.

- **A line only pulls.** It gives a little, like a rope, and its pull grows with every inch that it is stretched. One that is longer than its way hangs slack and does nothing.
- **It pulls at its corner.** So a single line turns her as well as it draws her. To go straight one lets two of them run and hauls the other two in by turns.
- **It goes round the hull** when its cask lies on the other side, and not through it.
- **Hands pull it,** and no steam has any part in it. A man can put about 600 newtons, 135 pounds, on a line, and hauls the slower the more he pulls. The visitor counts for three, and for half as much again who draws at the line with their own hand. Alone and at the strength of one it would take too long. Turns round the bitts keep what is won.
- **The bitts hold it.** Turns round the two posts hold up to 15,000 newtons, and then they slip. With the turns off a line runs, but only as far as something draws it.
- **She carries her way.** The water slows her, less ahead than to the side, and the tide sets her a little. She turns, too. Whoever stops too late runs into a pile, the wharf or the boom.
- **Four fast lines stop her.** Once the turns are on at all the bitts she comes to rest, and within two yards of the stake she comes in over it.

One sees all of it. A line that pulls comes up out of the water and stands straight, a slack one hangs down in it, the casks lean, and the picture turns with the scow. When one points at the bitts, their line lights up. Away from the eye the lines are drawn thicker than they are, or nobody would see them.

From the boom to a stake it is some thirty metres. In a trial by computer somebody who follows the guide needed twelve to fifteen minutes for the first two piles, with all that belongs to them.

The foreman uses the same lines in the same way. He works them with the two hands, so with him it is three as well.

The bents stand across the wharf, and each is farther out than the last. So what is driven always lies ahead of the scow, and her lines stay clear of it. After each bent the skiff shifts the anchors of the two bow lines.

## Hands

Point at a thing, and a word tells what it is and what it does. Click a valve, hold a lever, drag the throttle. What one takes up, like the shovel or the oil can, goes along under the cursor until it is used. The shovel digs into the heap and throws the coal in at the door, and the can tips over the cup and pours. A click on the fire door or on the opening behind it does the same.

**Each line has two things to work.** A click on its bitts throws the turns off, and another puts them on again, from anywhere on the deck. The line itself one takes in the hand, on deck or just outside the rail, and pulls. What counts is the way that the rope runs on the screen: draw along it, and it comes by as much as the scow gives way. Then the hand goes forward for the next stroke, while the turns hold. Whoever only holds on hauls hand over hand. `hauling.js` has this.

While one hand holds something, moving the pointer turns the view, so one can lift the hammer and watch it rise. The space bar works what one looks at. A click on a thing out of reach walks there.

| Key | |
|---|---|
| W, A, S, D | walk |
| Space | work what one looks at, and held down at a line, haul |
| G | guide on or off |
| T | go to what comes next |
| U, P | the book, the account |
| , and . | an hour back or on |
| E | go ashore |

## The guide

It is on at first. A card says what to do next, why, and how far it has come. While steam comes up the magnifier with the hours glows. A gold line runs round the thing that is wanted, and shows through whatever stands before it. When that thing is out of view, an arrow at the edge of the picture points to it and names it. A ring on the deck shows where to stand. A frame on the water shows where the scow has to lie, and a mark on the leads how high to lift the hammer. While one hoists, the arrow points to the mark. For the lines it says one word for the hands at a time, or which line to take hold of, and it tells early when to stop her.

The guide reads the state of the machine at every moment and keeps no list of steps done. So it also finds the way back when something went wrong or was done out of order, and it leaves out what the crew does. Without the guide the foreman’s book in the house teaches the whole work.

`src/machinery/grasp.js` has the hands and `src/machinery/guide.js` the card and the marks. Neither knows anything of pile drivers, so that other machines can be worked in the same way. A place gives them its list of things, the shapes to draw the line round, and a function that tells the next step.

## About the deck

W, A, S and D lead about on the deck, and so does a double-click or a double tap on a spot of it. Whoever walks away from a thing lets go of it. Nobody falls overboard, and the ladder of the leads is not for the visitor.

`driverDeck.js` says where everything stands. The drawings and the way for the feet both read it, so that nobody walks through a cask. `solids` lists what is in the way. What reaches no higher than a knee, like the lines over the deck, one steps over. The walls of the house hide from the hand what is behind them. Only the bitts can be clicked through them, because there one calls to the men and does not reach for a thing.

| On the scow | |
|---|---|
| Scow with a boiler, a double engine and leads at the bow | **Known** as a kind of machine: Atkins had a “double engine steam pile driver” [10]. |
| Its size, 46 by 20 feet, and leads of 58 feet | **Our estimate**, for piles of 50 feet. The scow of 1874 may have been longer, see below. |
| A long low house over boiler and engine, the stack and a thinner pipe through its roof, a way past it on both sides | **Known** from the photographs [12, 13] |
| The winch in the open at the mouth of the house, and the hammer line straight from its drum to the head of the leads | **Known** from the photograph at Olympia [13] |
| The back legs of the leads as a ladder with boards nailed across, and stages of plank between them and the leads | **Known** from the photographs [12–15]. The five stages are as high as those of 1874, by their share of the leads. |
| A deck before the winch that is bare but for coils of line | **Known** from the photograph at Olympia [13] |
| That the thinner pipe is that of a stove for the crew | **Supposed.** Trautwine counts a cook among the crew [1]. |
| A gap in the roof over the boiler | **Supposed.** At Olympia the roof is open over the winch, and in 1874 something dark at the foot of the stack, perhaps the smoke box, stands above it. |
| Upright boiler, geared drum with a friction, winch heads on the drum shaft | **Supposed**, after hoisting engines of the time |
| A pinion of 28 teeth on the crank shaft, in a wheel of 84 on the drum shaft | **Our estimate**, so that three turns of the engine wind up as much line as the hammer needs for its speed |
| Band brake, pawl, eccentrics, throttle quadrant, feed pump, try cocks | **Supposed**. The brake and the pawl are only to look at. |
| A hand wheel on the feed pump, one lever for the drain cocks, a cord from the dogs to the engineer | **Supposed**, so that one person can work them |
| Four lines to anchors by which a scow is shifted, and hands that haul on them | **Supposed.** We found no account of it. For a long way a crew may have taken a line to the winch head. |
| The coloured bands on the bitts and the casks | **Invented** |
| That one visitor hauls like three men | **Invented**, to make the work easier |
| What a man pulls, the pull, the weight and the stretch of the lines, and what the water does to the scow | **Our estimate** |
| The mooring, the board with the tags, the clock | **Invented** |
| The ring put on while the pile hangs alongside, and that the scow comes in the last two yards by herself | **Invented**, to make the work easier |
| Stays, scarfs and the board at the head | **Supposed** |
| What stands in the house and where: coal bin, wood, casks, bench, shelf, tool chest | **Supposed.** No photograph shows the inside. A cask stands by the boiler at Tacoma [14]. |
| Grindstone, bilge pump, spare anchor, skiff | **Invented**, from what such work needs |

The model has about 230,000 triangles. Nails, bolts and small tools, a third of them, show only within 70 metres. `driverModel.js` makes it in twenty-five parts while the eye rests, each in a few hundredths of a second, and it shows when it is whole. Whoever goes aboard sooner waits for the rest.

### What the photographs show

Until we looked at these pictures the scow had an open deck with a small shelter at the stern, and the boiler and the engine stood in the rain. The line ran along the deck through a block at the foot of the leads. None of the pictures that we found has any of that.

| Photograph | What we read from it |
|---|---|
| Seattle, 4 May 1874, the first piles of the railroad to Walla Walla, by George Moore [12] | The whole scow from the side, as a dark shape: house, stack, second pipe, ladder leg, inner leg and five stages |
| Olympia, about 1889, George Savage and his crew [13] | The deck from above: winch, mouth of the house, roof, window, ladder, stage, coils of line, and the way past the house |
| Tacoma, about 1889 [14] | A hoisting engine and its boiler from near by, with a cone under the stack, a cask and the ladder. It stands on timbers, and perhaps not on a scow |
| Seattle, 1882, by Carleton Watkins, CA on this site [15] | The leads from behind: the ladder up to the head, and the stages |

We measured the picture of 1874 on an enlargement of a scan 768 pixels wide, so a number may be wrong by a few hundredths.

| From the leads to the stern is 1 | 1874 | Here |
|---|---|---|
| The house begins | 0.36 | 0.44 |
| The stack | 0.46 | 0.61 |
| The house ends | 0.84 | 0.83 |
| Height of the leads over the deck | 1.06 | 1.22 |

So our stack stands farther aft. Our engine with its two cylinders lies before the boiler, on a bed three and a half metres long, and the scow of 1874 must have had a shorter one or another order. The leads are higher for the length of the scow. By the men on its deck that scow was some 18 metres long, but a man is only sixteen pixels high there. We kept our own size, because the lines, the anchors, the stakes and the way the scow moves are all reckoned from it.

The pictures at Olympia and Tacoma are ten years younger than this summer. We take from them only what 1874 and 1882 show as well, or do not contradict.

## Money

The visitor has the job from the owner of the wharf at a price for each pile, and hires the machine and the crew.

| | Here | From where |
|---|---|---|
| Paid for a pile, furnished and driven | $7.50 | **Our estimate.** “$7 to $8 each” for 1,200 spruce piles at Philadelphia [1]. An estimate for Saginaw River, Michigan, has $4 [2]. We found no price from Puget Sound. |
| The pile, 50 feet of fir | $4.00 | **Our estimate**, 8 cents a foot. Hemlock was 6 to 8 cents a foot on the wharf at Philadelphia in 1873 [1]. |
| Coal | $6.00 a ton | **Known.** Renton Coal Company, Seattle, October 1876 [3]. In 1879 small coal went to steamers for $2 [4]. |
| Coal burned | about half a ton a day | **Known** for such a machine [1]. |
| Foreman | $3.50 a day | **Our estimate.** In Oregon in 1891 one had $105 a month [5]. |
| Engineer | $3.00 a day | **Our estimate**, a little under the $3.25 of a machinist in San Francisco in 1881 [6]. |
| Fireman | $2.25 a day | **Our estimate.** |
| Two men on the lines | $2.00 a day each | **Our estimate.** Labourers had $2 in San Francisco in 1881 [6]. Seabeck offered $35 a month for work around a pile driver in 1883 [7]. |
| The machine | $4,000 | **Our estimate**, between $6,000 at Philadelphia [1] and about $2,900 for one on the Siuslaw River, Oregon, in 1891 [5]. |
| Its life | 10 years of 150 days | **Our guess.** No source gives one. |
| Wear | $2.67 a day | **Worked out** from the two lines above. |
| Line, oil, tallow, caulking | $2.33 a day | **Our estimate.** With the wear it makes $5, and a scow with its driver was rented for $5 or $6 a day [8]. |
| A new hammer line, cylinder head, plug | $9, $12, $15 | **Invented.** |

A full crew costs $12.75 a day. In a day it drives about fourteen piles, and a pile then leaves some $2.05. Whoever does the work of a man saves his wages, and whoever is slow pays for everybody’s time.

**Time.** The hammer falls about as often as it did. What lies between two piles goes much quicker, and so a minute aboard counts for eight in the account. Coal counts for 3.5 times what goes on the fire, which brings a day of the crew to half a ton. While steam comes up the fire has all its time, and coal counts for what it is, about a hundred pounds. The clock does not run before there is steam, and it stops after 75 seconds in which nothing was done. Without that rule somebody who only looks about would run up a debt.

A pile that costs more than it brings leaves a debt. The next ones pay it off before anything goes into the purse. What is in the purse is never taken.

## The ground and the hammer

| | Here | From where |
|---|---|---|
| Hammer | 2,000 lb | **Known** as a size: the North Pacific Iron Works in Seattle cast one in 1880 [9]. |
| Lift | a drum with a friction, about ten feet | **Known** as a kind of machine. On this scow it is supposed. |
| Piles a day | 12 by the calendar, about 14 by the crew | A little under what is **known**: 15 to 20 in gravel, more in mud [1]. Here the scow goes to the boom for every four. |
| Blows for a pile | 30 to 45 | **Worked out.** At Duluth it took 50 to 150 [8]. |
| When a pile will do | 20 tons by the last blow, twice, from nine feet or more, and ten feet in the ground | The rule is **known**: Major Sanders, 1851 [1]. The 20 tons and the two blows are supposed. |
| How the ground holds | mud over firmer ground, a little different for each pile | **Our estimate.** There is no boring. |

The rule of Major Sanders takes the weight of the hammer times its fall, divided by eight times the distance that the pile went down. It gives twenty tons for a hammer of 2,000 pounds that falls ten feet and moves the pile three quarters of an inch. The well-known formula of *Engineering News* is younger.

Each blow gives its energy to the ground, less what stays in the pile and in its broomed head. `resistance()` in `driverPlan.js` says how hard the ground is at every depth.

## Place and time

The Sanborn map of 1884 shows a lumber wharf here, `D84-star` in `data/later/ground/waterfront.json`. Photographs of June 1878 show open water in its place. The scene lets it stand from 1882.5, which is a guess. We let the driving begin on Monday, 19 August 1878. One of those pictures, AY, also shows a pile driver on the deck beside the shed S816, a few steps away. So such machines worked here in that summer. That one of them drove these piles then **is invented**, and so are the stakes: eight bents of six. No work is done on a Sunday. When a bent is full it gets its cap.

The scow lies there from the spring of 1878 until the wharf of the record takes its place. It is not in the photographs, and it does not appear while one of them is shown. Going aboard moves the date to the day of the next pile.

**The Dick Atkins.** Henry A. Atkins, the first mayor of Seattle, advertised a “double engine steam pile driver” of this name from 1875 on [10]. In March 1878 he had the contract for a bridge over Black River [11]. Nothing says that he worked at Seneca Street, so the scow has no name.

## Files

| | |
|---|---|
| `src/piledriver/driverDates.js`, `driverPlan.js` | Where and when, all sizes, the stakes and the ground |
| `mooring.js`, `hauling.js` | The scow on her four lines, and a line in one's hand. No drawing |
| `driverEngine.js`, `driverWorks.js` | The boiler, the engine, the hammer and the crew. No drawing |
| `account.js` | Prices and the account |
| `driverControls.js`, `driverWords.js`, `driverBook.js`, `driverSources.js` | Everything one can take hold of, what is said, the two books |
| `driverGuide.js` | What comes next |
| `driverDeck.js` | Where everything stands on the deck, and how one walks between it |
| `driverHull.js`, `driverLeads.js`, `driverBoiler.js`, `driverHoist.js`, `driverGear.js`, `driverFixtures.js` | The drawings: the scow and the skiff, the leads with hammer and piles, the boiler, the engine, the house and what lies about, and what was added for the hands |
| `driverModel.js`, `pitching.js`, `driverSteam.js` | Puts the drawings together and moves them |
| `driverVoice.js`, `driverSound.js` | What one hears. All of it is computed |
| `driving.js` | The visitor aboard |
| `src/machinery/grasp.js`, `wield.js`, `guide.js`, `guide.css` | Hands, the tools in them, and guide, for any machine |

The heads of the driven piles, the piles alongside and the account are kept in the browser under `sea1878.piles.v1`, and whether the guide is on under `sea1878.guide.v1`. `node test/all.mjs piledriver` runs the checks.

## Sources

We read the newspapers and books as the text that a machine made from the scans, and took out plain misreadings.

1. John C. Trautwine, *The Civil Engineer’s Pocket-Book*, printing of 1883, pp. 320–324. [Scan](https://archive.org/details/civilengineerspo00traurich)
2. Annual report of the Secretary of War, 1874. [Scan](https://archive.org/details/annualreportsec46deptgoog)
3. *Daily Intelligencer*, Seattle, [4 October 1876](https://www.loc.gov/resource/sn83045610/1876-10-04/ed-1/). Those who held shares paid $4.
4. The same, [22 June 1879](https://www.loc.gov/resource/sn83045610/1879-06-22/ed-1/).
5. Annual report of the Chief of Engineers for the year to June 1892. [Scan](https://archive.org/details/annualreportchi01commgoog)
6. John S. Hittell, *The Commerce and Industries of the Pacific Coast*, 1882, pp. 100–103. [Scan](https://archive.org/details/cihm_15194)
7. *Puget Sound Argus*, [22 March 1883](https://www.loc.gov/resource/sn96061106/1883-03-22/ed-1/?sp=7). It goes on with a second, higher wage that the scan garbles.
8. Halbert P. Gillette, *Handbook of Cost Data*, 1905, pp. 473, 483–487. [Scan](https://archive.org/details/handbookofcostda03gill)
9. *Daily Intelligencer*, [27 February 1880](https://www.loc.gov/resource/sn83045610/1880-02-27/ed-1/?sp=3).
10. *Puget Sound Dispatch*, [24 June 1875](https://www.loc.gov/resource/sn84022793/1875-06-24/ed-1/), and the *Daily Intelligencer* of 1876 to 1878.
11. *Daily Intelligencer*, [26 March 1878](https://www.loc.gov/resource/sn83045610/1878-03-26/ed-1/).
12. George Moore, “Driving the first piling for the Seattle & Walla Walla Railroad”, 4 May 1874. University of Washington Libraries, Special Collections, [SEA3691](https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/3856), and a copy by Asahel Curtis, [CUR1118](https://digitalcollections.lib.washington.edu/digital/collection/curtis/id/356).
13. The pile driver of George Milton Savage at Olympia, about 1889. The same, [WAS0718](https://digitalcollections.lib.washington.edu/digital/collection/wastate/id/710).
14. J. T. Wagness, pile driver at the City Waterway, Tacoma, about 1889. The same, [WAS0719](https://digitalcollections.lib.washington.edu/digital/collection/wastate/id/185). The back says “1885(?)”.
15. Carleton Watkins, Seattle from the King Street wharf, 1882. It is photograph CA on this site.

## Still open

- What a pile cost and brought on Puget Sound. Bids for wharves may be in the newspapers of 1875 to 1885.
- Who built this wharf, and when.
- What the inside of the house looked like, and how the engine stood to the boiler.

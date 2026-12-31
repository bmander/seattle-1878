# The electric light

On the evening of 22 March 1886 a steam engine in a shed on Jackson Street turned two of Edison's dynamos, and eleven lamps of sixteen candles lit up before the mayor and the council. It was the first central station of Seattle. Until then the town had oil lamps, and since the end of 1873 gas.

The model shows this first station, the first houses on its wires and its first street lamps. Both nights here were clear and without a moon:

- [Jackson Street on 3 March 1886](http://127.0.0.1:3000/#lat=47.5992572&lng=-122.3337498&az=164&alt=6&fov=75&year=1886.1685&hour=21.5), with flames behind the windows, and [on 25 October](http://127.0.0.1:3000/#lat=47.5992572&lng=-122.3337498&az=164&alt=6&fov=75&year=1886.8151&hour=21.5), with the station at work
- [Commercial Street on 3 March](http://127.0.0.1:3000/#lat=47.6002062&lng=-122.3341708&az=354&alt=9&fov=80&year=1886.1685&hour=21.5) and [on 25 October 1886](http://127.0.0.1:3000/#lat=47.6002062&lng=-122.3341708&az=354&alt=9&fov=80&year=1886.8151&hour=21.5), with the San Francisco Store in the brick block on the left. The board with its name on the right hangs where the store was in 1880

| | |
| --- | --- |
| Known | The Seattle Electric Lighting Company got a franchise for 25 years in Ordinance 693 of 28 November 1885 ([HistoryLink](https://www.historylink.org/File/1657)). Its station was a small one with two steam dynamos for 600 lamps, and it had contracts for 250. Eleven lamps of sixteen candles burned at the first showing in the company's own rooms. A paper wrote that the room was at once "brilliant with a clear white light". The first customer was the San Francisco Store of Toklas and Singerman, a month later, before a crowd, one of whom recalled five lamps of 2,000 candles. The company lit streets in 1886 ([Building Washington](https://content.lib.washington.edu/ww-spwsweb/essay.html)). The station stood on Jackson Street between Commercial Street and South Second, with machines from Edison's works ([HistoryLink](https://www.historylink.org/File/5405)), in a shed, and fed a few customers nearby and a handful of street lamps ([HistoryLink](https://www.historylink.org/File/11189)) |
| Read | The San Francisco Store was in the Marshall Block at Commercial and Washington, 200 m from the station. The map of 1884 has dry goods there, and photograph CC of about 1888 has the name on its back wall. Late in 1887 or so it moved to Front and Columbia. Lamps of 2,000 candles were arc lamps, by the trade's own measure. The map of April 1888 has the "Seattle Electric Light Works" behind 1201 to 1205 Front Street, so the first station had moved by then |
| In doubt | No map shows the station. On those of August 1884 and April 1888 the two lots west of 21 Jackson Street are open ground. A building has to be somewhere, so it stands on one of them |
| Our estimate | The lot, the shed and its sign, the make of the engine, the form of the dynamos and how they stood, all after common practice of 1886. When it was built and that it closed late in 1887. All customers but the first, and their days: three houses in June, three in August and the Yesler-Leary Building in October 1886. The five arc lamps as part of the light in the store. The way of the wires, and that street lamps came in July and hung from every other pole |

## What it does to the town

A lamp of oil or gas is a small yellow flame, and most windows have only one. A lamp of 1886 with its thread of carbon had sixteen candles, about as much as a good gas burner. It was steady, it hung where it was wanted, and people who knew only flames called it white. The model draws it as they saw it: brighter, paler, and spread more evenly over the room. On a photograph of today it would be as yellow as an old bulb turned low. The company sold light at a flat rate by the month, so more windows of its customers are lit.

Direct current of 110 volts did not reach much farther than a mile. All customers here are within 350 m of the station.

The Milky Way does not change with it. All 600 lamps together gave about as much light as ten or fifteen street lights of today, and the glow over a town of ten thousand people was far too faint to hide it. That comes with the arc lamps on the streets and the stations of the 1890s, which are not in the model yet.

## How it is made

`src/later/wiring.js` has the list of the days on which houses got the electric light. A record in `data/later/records/` has its day as `"wired": 1886.3`, and it must be one of the list. The corners of a house carry the number of the day in five bits that were free, and `src/later/facade.js` changes the light behind the windows when the day comes. The next stations add their days to the list, up to 31.

The station is `LV0001` in `data/later/records/landmarks-electric-light.json`, with its model in `src/later/landmarks/electric-station.js`. One sees the machines through the open doors but cannot run them.

A street in `data/later/ground/streets.json` can have a `current`: `poles` is the day of its light poles, `lamps` that of the lamps on them, `every` which poles have one, and `to` how far along the street in metres it goes. Light poles on other streets with shops come at the end of 1886. They belong to the rivals of this company, who got their franchise in June 1886, and the day is a guess.

`node test/check-light.mjs` checks that all this agrees.

## What comes next

| Year | |
| --- | --- |
| 1886 | The Seattle Gas and Electric Light Company, franchise of 5 June, with a station at South Fourth and Main |
| By April 1888 | The Seattle Electric Light Works behind Front Street, on the map |
| 1889 | [The power house of the electric cars](power-house.md), which is in the model |
| After the fire | More companies, arc lamps on the streets, and a sky that slowly loses its stars |

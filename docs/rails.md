# Work the railways

Every engine that stands about in the town can be driven, and every car can be moved, from 1878 to the last date on the dial. The tracks of one railway hang together, so one can fetch cars from a wharf, make up a train in a yard, take it out on the line and turn the engine on a table. Nothing on the page says so. Walk up to an engine and press E.

[docs/engines.md](engines.md) tells how an engine is worked and what is known of the three of 1878. The passenger train of the Northern Pacific beside its depot, from late 1889 to early 1893, begins with a cold boiler and has a guide and a page of its own, [docs/express.md](express.md).

## On foot

| Near | Press E to |
| --- | --- |
| an engine | climb aboard. One can also click on her from farther off |
| a coupling | pull the pin, or put it in where two cars touch |
| the stand of a switch | throw it |
| the edge of a turntable | push it round to the next track |

## In the cab

A plan of the tracks lies beside the panel, with the way that the engine looks at the top. The gold line is the way that the switches are set for her. A click on a switch throws it, one on a turntable turns it on, and one on a mark at its rim brings it to that track. The wheel of the mouse makes the plan wider.

| Key | |
| --- | --- |
| Q | leaves all the cars |
| Z | leaves only the last one |
| T | throws the next switch on the side that the Johnson bar points to, or brings the table to her track |
| R | turns the table under her |
| U | opens the rule book |

She couples to whatever she comes up to at a walk, before her or behind her. Above 6 miles an hour she breaks something. A car that is left has its brakes tied down and stays, until the tracks or the trains of the date are others. Then everything is where the records have it. No switch moves under a train. Cars and engines that stand too near another track block it.

Water, coal and sand come aboard where the engine began, and beside every turntable.

## How it hangs together

| | |
| --- | --- |
| `src/rails/topology.js` | finds from the lines alone which tracks go on into one another, which of them branch off, and which end at a table |
| `src/rails/network.js` | the tracks, switches, tables and standing cars of one date. Shared by all engines |
| `src/rails/road.js` | the road of one engine through them as the switches stand, what she can couple to and what is in her way |
| `src/rails/track.js` | that road as one line |
| `src/engines/locomotive.js` | the machine. It works on a road of the network, or in the yards of the lake railway |
| `src/rails/shunting.js` | the engines on one network, and what a hand can do beside them |
| `src/rails/later.js` | the network of a date after 1878, from the records of `data/later/ground/railways.json` and `data/later/fleet.json` |
| `src/rails/kingStreet.js` | the network of 1878, from `railways.py` |
| `src/rails/engineSpecs.js`, `src/rails/rollingStock.js` | the figures of the later engines, and the lengths and weights of all cars |
| `src/rails/railModel.js`, `src/rails/board.js` | the switch stands and tables, and the plan beside the panel |
| `src/engines/driving.js` | the driver, for any of them |

Tracks are records with a line, a gauge and a span of time. Two tracks are joined where an end of one lies on the other within a few feet and runs the same way. So to join a siding one moves its end on to the main line, and there is no list of switches to keep. A track with a third rail takes narrow cars too, which then run beside its middle. An engine never leaves her gauge.

The network of a date is made when somebody comes within 420 m of a rail, and given up beyond 900 m. From then on the fleet asks it where its cars are. From afar an engine is the one of the fleet, and within 130 m she is drawn bolt by bolt.

The *Bode* has the railway to Lake Union to herself, with yards of her own where cars are filled and emptied, see `src/engines/yard.js` and [The lake railway](lake-line.md).

## Checks

| | |
| --- | --- |
| `test/check-network.mjs` | roads, coupling, tables and what blocks what, on a small railway made for it |
| `test/check-king-street.mjs` | the coal road of 1878, driven |
| `test/check-trains.mjs` | the later railways at every date at which something changes: each engine and car on record stands on a track, clear of the others, and can get away |
| `test/check-railways.mjs` | the records of the tracks |
| `test/check-clearance.mjs` | that no building stands on a rail |
| `test/check-rolling.mjs` | the later engines and the figures of the cars |

## What is known and what is not

Where the tracks lie comes from old maps, plats and photographs. The records name the source of each, and [the notes on the railways](research/railways.md) and [on the engine houses](research/engine-houses.md) tell more. How the tracks were joined is seldom to be read from a map of that scale, so many switches are our reading. Which way a switch was thrown, and which cars stood where on a given day, is known only from a photograph. The weights of cars and most figures of the engines are estimates by kind.

No. 2 of the Seattle, Lake Shore & Eastern, the *D. H. Gilman*, is drawn after her photograph. [Her page](research/gilman.md) tells what is measured and what is guessed.

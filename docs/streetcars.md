# Drive the street cars

From September 1884 horse cars run through Seattle, from September 1888 cable cars, and from March 1889 electric ones. Each of them stands on its line in the scene and can be driven. Move the slider to a year between 1884 and 1893, walk up to a car and press E, or open one of these:

| Line | Open in the scene | From |
| --- | --- | --- |
| Second Street, horses | [No. 4 with two greys, 1884](http://127.0.0.1:3000/?car=C-horse-1), [the open car, 1886](http://127.0.0.1:3000/?car=C-horse-3) | September 1884, until April 1889 |
| Yesler Avenue and Jackson Street, cable | [a grip car with its trailer, 1888](http://127.0.0.1:3000/?car=C-yesler-1) | September 1888 |
| Front Street, cable | [the train of 1889](http://127.0.0.1:3000/?car=C-front-1), [a closed car of 1890](http://127.0.0.1:3000/?car=C-first-1) | March 1889 |
| Second Street, electric | [the first electric cars](http://127.0.0.1:3000/?car=C-electric-2), [a larger car of 1892](http://127.0.0.1:3000/?car=C-consolidated-1) | March 1889 |
| Madison Street, cable | [from Western Avenue to the lake](http://127.0.0.1:3000/?car=C-madison-1) | April 1890 |

James Street and eight outer lines, from Ballard to Georgetown, follow in 1890 to 1892. `?car=` takes the id of any car in `data/later/streetcars.json`. The link goes to a date on which that car is there.

## At the levers

Point at a lever and pull it, or use its key or the panel. WASD walks about the car and leans out. The panel is there while you stand at the levers. Walk in among the benches and it goes, but the car runs on as you left the levers. Shift with the arrow keys turns the head. A line at the top says what to do next. The rule book (U) explains the car. E steps down, but only at a stand. The slider of the years is out of reach while you drive.

**A horse car** has two horses, and they can only pull. They cannot push the car back or hold it. The brake does that.

| Key | |
| --- | --- |
| ↑ | get up: from a stand to a walk, and from a walk to a trot |
| ↓ | whoa: from a trot to a walk, and from a walk to a stand |
| B V | brake crank on, off |
| Q | has the horses led round to the other end |
| Space, X | gong, headlamp |

To start: ↑, and then V. To stop: ↓ and B together. Downhill keep some brake on, or the car runs up on their heels. Uphill they tire. Let them stand with the brake on until they have their breath again.

**A cable car has no engine.** A rope runs in a slot under the street, always at the same speed, and the car holds on to it.

| Key | |
| --- | --- |
| ↑ ↓ | grip lever: open, loose, and then harder and harder on the rope |
| B V | wheel brake on, off |
| → ← | track brake on, off: blocks of pine on the rails, for the hills |
| 1 | the conductor’s brake |
| T | has the rope lifted into the open jaws, at a stand |
| P | has the car pushed, where there is no rope |
| 2 | signals the power house to stop the rope, or to start it again |
| R | turns the car at the end of the line |
| Space, X | gong, headlamp |

To start: T, a little ↑ to close the jaws on the rope, 1 to have the brake behind let off, then V and ← while the lever comes back. Let go before a let-go point and before the end.

**An electric car** takes its current from the wire over the street.

| Key | |
| --- | --- |
| ↑ ↓ | handle of the rheostat, point by point |
| ← → | reversing handle |
| B V | brake crank on, off |
| G | sand |
| K, R | hood switch, and a new fuse when the old one has gone |
| T | the trolley pole, off the wire or on it |
| Q | changes ends, and the conductor walks the pole round |
| Space, L, X | gong, car lamps, headlamp |

To start: wind the brake off with V, then take the points one after another. The first ones are only for starting.

All three kinds have the usual ends of the usual mistakes. A grip that slips too long burns out, a car that loses the rope on a hill runs away, a motor held on a hill with the current chars, a horse car that nobody brakes strikes the horses, and a corner taken too fast puts the car in the street. **Begin again** puts the car back where it stood.

## The others on the line

As soon as somebody takes a car, the others of its line set out with their crews. They keep their distance, stop at the ends and on the way, and turn. When the driver steps down, each runs on to its next stop and rests there.

On two tracks cars keep to the right. Where two tracks become one, a crew waits until the way is clear. Two crews who still meet nose to nose settle it: the one that has less far to go backs to the switch. A crew also gives way to you. Where two lines cross, one car goes at a time. A crew stops for somebody on the track, and nobody can walk through a car.

A date can take a car away. Whoever rides it then stands in the street. In the fire of June 1889 the tracks of Front Street and Yesler Avenue go for some days, and their cars with them.

## What is known and what is not

[The page on the street railways](research/street-railways.md) has the sources for each line. In short:

- **Known** from maps, photographs and accounts: the streets of the five main lines, their opening within some weeks, the loop out on Yesler and back on Jackson, the way out by Pike and back by Pine on the Front Street line, the power houses, and grip No. 6 with trailer No. 2.
- **Estimated**: how many cars ran and where they stand, their numbers and most colours, all weights, brakes and motors, the feeder along the long lines, the speed of the rope on Yesler and James, let-go points, passing places and curves.
- **Horse cars**: photographs show No. 4 and the open No. 5, each with two horses. The three turnouts, the place and number of No. 6, the weights, the pace, the brake and how the cars turned are guesses. In 1885 the hills called for an extra horse, by accounts read only in extracts. No picture of it is known to us, so each car has two.
- **Not found** in any source that we could open: the maker of the electric cars, their gears, and the volts on the wire. The model has 500.
- **The power** of the first electric line came from Fifth and Pine. One can [go in and work the house](power-house.md). Its load is reckoned by itself and does not follow the cars that one sees in the streets.
- **Outer lines**: one car each. Most of what they show but the line itself is a guess.
- **Open**: Yesler Avenue climbs up to 29 per cent for some 45 m above Fifth. The real climb was probably gentler.
- **Ours**: the rule books, what the crew says, and the rules by which crews make way. At a turntable the car is simply turned, and with two tracks it then stands on the other one.

The light is that of the evening of 1878 in all years. The sounds are computed and are not recordings.

## How the code is laid out

`src/streetcars/` holds it all. The files at the top do not know one kind of car from another.

| File | |
| --- | --- |
| `route.js` | lays a line for a date from its tracks and the ground of that date, with a rail for each way |
| `specs.js` | what a car is, from its line and its record |
| `traffic.js` | where each car stands, how far its road is free, and what the crews do. No drawing |
| `town.js` | the models of cars that are near. The fleet draws the others |
| `riding.js` | boarding, panel, keys, seat, headlamp, stepping down |
| `machines.js`, `builds.js` | the machine, and the model, book and voice, of each kind |
| `horse*.js`, `cable*.js`, `electric*.js` | machine, model, book, voice and sound of one kind |

`src/machinery/horses.js` has the horses, for the lumber wagon too. `src/machinery/seat.js` moves the seat and finds the ground to step down to, for the engines too. `src/later/ground/plan.js` and `mesh.js` draw the tracks. In `carlines.json` the field `apart` gives the metres between two tracks, one number or one for each point. Where it falls to 0 there is a switch. In `streetcars.json` a line may name other tracks for the way `back`.

A machine is told `bounds`, the free road in metres of its route, and `ahead` and `behind`, what ends it. It has `step(dt)`, `crew(dt, { stop })`, `place(s, way)`, `reverse()` and `secure()`. The tests run whole lines through this without a screen.

The page draws only when something moves. Cars that stand cost nothing but a look at their distance.

## How to check it

```
node test/check-streetcars.mjs           # all lines: places, tracks, traffic, dates
node test/check-streetcars.mjs "front runs" -v   # one check by a word of its name
node test/check-horse.mjs                # the horse cars
node test/check-cable.mjs                # the cable cars
node test/check-electric.mjs             # the electric cars
node test/streetcar-routes.mjs 1893      # lengths, grades and curves of the lines
```

In the page, `?car=C-front-1&debug` puts the traffic under `study.tramway` in the console.

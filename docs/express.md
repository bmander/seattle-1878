# The engine of the Northern Pacific

Beside the depot of the Northern Pacific on Railroad Avenue stands a passenger train: an engine of the American type, a tender, a baggage car and two coaches. One can climb up, bring the engine from a cold boiler to a hundred pounds of steam, and take the train to Smith Cove and home again. There is no panel. One takes hold of the things themselves, in the cab and beside her on the ground.

`?station=express` leads straight to the cab. On foot one goes to the engine and presses E. It is there from late 1889 to the spring of 1893, for as long as the fleet has this train.

## The day

1. **Look her over.** Three gauge cocks prove that there is water over the firebox.
2. **Light the fire.** Open the damper, lay split fir, light it, and put four shovelfuls of coal on it. Wood alone burns out in a few minutes.
3. **Oil round.** There are four cups, two on either side. One climbs down with the can and walks round the pilot.
4. **Raise steam.** It takes about three hours, or a pull at the glass with the hours.
5. **Make her ready.** Start the air pump, open the cylinder cocks, put the Johnson bar forward, try the air, and take the hand brake off.
6. **Pull out.** Bell, whistle, brakes off, one notch of the throttle. Shut the cocks when they blow dry.
7. **On the road.** Notch her up, and mind the fire, the glass and the bends. Whistle for the crossings. After about two miles put the air on for the stop at Smith Cove.
8. **Home again.** There is no table to turn her on, so she pushes her train back.

Driving takes some thirteen minutes, out and home. The guide in the corner knows all of it, see below. The fireman’s cap hangs on a hook at the back of the cab. Whoever takes it down has a fireman who minds the fire and the water, and whoever hangs it up again has them back.

Things go wrong when one lets them. Water in the cylinders knocks a head out, the bends beside the depot throw her off the rails above some twenty miles an hour, the plug melts when the water falls below the crown of the firebox, and the road has an end. Then she stands beside the depot on another morning, with a cold boiler. A dry cup runs hot, and she drags.

**Nobody has to wait for the steam.** The magnifier with the hours stays at the foot of the page for whoever is aboard. Drag it to the left, and the hours go by up to a hundred pounds, with the light and the weather. A watchman minds the fire meanwhile. Without a fire that lasts the hours are of no use, and the page says what is missing. Who comes to a cold engine in the dark begins at seven in the morning.

The train rests while nobody is aboard, and stays where one has left it. A page that is opened again within thirty minutes finds the boiler as it was, and the train beside the depot.

## The guide

It is the one of [the pile driver](pile-driver.md), with the same gold line, arrow and ring. `next()` in `expressGuide.js` looks at the engine as it is and names one thing to do, whatever has been done before and by whom. G turns it off and on, T takes one to the thing, and U opens the book, which says the same in one piece.

The things in the cab want somebody in the cab, and the cups want somebody on the ground. Whoever clicks one from the wrong side walks there. The shovel and the oil can go along under the cursor. The shovel digs into the coal of the tender and throws it in, by a click on the fire door or on the opening behind it, and the can pours into the cups. While she moves there is no way down, and who still stands beside her as she starts swings up into the cab.

## The parts

| | |
|---|---|
| `expressDates.js` | when the train is there. All that the page loads before somebody comes near |
| `expressPlan.js` | the figures of the engine, the cars, and the road, out of the tracks on record |
| `expressWorks.js` | the machine: a `Locomotive` of `engines/` with a fire to light, cups to fill and air brakes |
| `expressDeck.js` | where one can stand, and the ways between |
| `expressControls.js`, `expressWords.js` | what there is to work, and what there is to say |
| `expressGuide.js`, `expressBook.js` | the guide and the book |
| `expressModel.js`, `expressParts.js` | the drawing |
| `driving.js` | puts them together |

Most of the drawing is that of the engines of 1878. In `look` of a spec, `gauge` tells how many times as wide as on the narrow gauge the wheels stand, `board` and `boards` where the running boards lie, and one without a `bunker` has neither coal nor couplers of her own. Without them the three old engines come out as they were, to the last bit.

The cars stay with the fleet. `driving.js` gives each of them an `own()`, which tells where it is, and hides the plain engine of the fleet while the fine one is there. Once she has steam, the trains on record that stand on her road are gone, and they are back in the morning.

The brakes are reckoned as one pipe, one reservoir and one store for all the cars. Air in the pipe holds them off. The handle lets some of it out, and the shoes go on by what the pipe is below the store. Every use takes air from the store, so whoever pumps the handle has weaker brakes each time.

`node test/check-express.mjs` drives her along the guide from cold water to the cove and home, once as a machine and once as a visitor.

## What is known

**From sources.** The map of 1893 shows the depot and the track along it, and the tracks north along the shore. The Northern Pacific bought control of the [Seattle, Lake Shore and Eastern in 1890](https://www.historylink.org/file/1736), whose road this is as far as Smith Cove. Engines of this type were common on it: [a list of its locomotives](https://en.wikipedia.org/wiki/Northern_Pacific_Railway_locomotives) has them by the hundred. The [automatic air brake](https://en.wikipedia.org/wiki/Railway_air_brake) was the usual one on passenger trains by then.

**Supposed.** Which engine stood here is not known, so this one has no number and no maker. Seventeen by twenty-four inches, drivers of five feet, a hundred and forty pounds, seventy pounds of air in the pipe, the colors and all that is in the cab are estimates from the common practice of the time. We have found no drawing of this railroad for them. The three hours to raise steam come out of the heat of the coal, the water and the iron. The two streets for which she whistles are ours as well.

**Made up.** The run from the depot to Smith Cove and back, and a single visitor who does the work of a watchman, a hostler, a fireman and an engineer. In life the train went on from there, and an engine house sent her out with steam up. The road is one line here, though the junction between the two railroads is not on record.

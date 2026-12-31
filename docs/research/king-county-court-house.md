# Inside the King County Court House, 1891

[Walk in](http://127.0.0.1:3000/?station=courthouse), or go straight to [the open gallery](http://127.0.0.1:3000/?station=gallery), [the room behind the clocks](http://127.0.0.1:3000/?station=clockroom) or [the lantern on top](http://127.0.0.1:3000/?station=cupola). The front door on Seventh is open from June 1891 on, when the county moved in. One can climb from the lawn to the highest lookout, 41 metres up. The offices, the court rooms and the jail stay behind closed doors.

We found one floor plan and one description, and no photograph of the inside. So the way up to the second floor is measured. The way above it is a guess that fits between measured walls and heights.

## What we have

How the outside was measured is told [with the Yesler mansion](yesler-mansion.md#the-court-house).

| Source | Gives | Does not give |
|---|---|---|
| Sanborn fire insurance map of Seattle, 1893 | The plan of the whole house: walls, corridor, stairs, light wells and piers. Notes on the use of the rooms, the heating and the materials | Which floor a line belongs to, doors, anything within the tower |
| [*West Shore*, 30 November 1889](https://oregonnews.uoregon.edu/lccn/2012260361/1889-11-30/ed-1/seq-13/), pages 364 and 365 | A description from the architect’s design, with rooms and their sizes, the stair, the two lookouts and the clock | What was changed while they built. The house opened a year and a half later |
| Photographs [imlsmohai 5859](https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/5859), [Warner 15](https://digitalcollections.lib.washington.edu/digital/collection/warner/id/15) and [Warner 109](https://digitalcollections.lib.washington.edu/digital/collection/warner/id/109) | The portico with its open bays, the round windows of the tower, a pale housing with panels within the ring of columns, dials on the clocks, sky between the posts of the lantern | The inside |

## What is measured

Read off the map, in metres. The map is good to about half a metre here.

| Part | Size |
|---|---|
| Corridor | 56 long, 4.5 wide, through the length of the house |
| Way in from the portico | 4.7 wide, with two groups of steps |
| Main stair | one flight up the middle to a landing, then one to each side |
| Ring of eight piers under the tower | 5.9 from its middle |
| Openings for light over the corridor | two, 5.3 by 3.5 |
| Steps up from Seventh | 10.6 wide, with walls that swing out to the corners of the portico |
| Stack at the back | 2.1 square, beside the rear wing |

The map draws more steps than ours has, for the bank in the scene is only a metre and a half high.

The heights come from [the fit to two photographs](yesler-mansion.md#the-court-house). With the camera of imlsmohai 5859 known, each course of the front could be read off it, to about 20 cm. These are metres above the floor of the basement storey, which lies 0.3 above the lawn.

| On the outside | Height |
|---|---|
| Top of the arches under the portico | 2.8 |
| Course over the rough stone of the basement | 2.9 to 3.1 |
| Foot of the columns and pilasters, top of the balustrade | 4.1 |
| Lower windows, 0.75 wide | 4.2 to 6.8 |
| Upper windows, with round heads | 8.55 to 11.9 |
| Hoods over them | 12.4 to 13.05 |
| Architrave to the lip of the main cornice | 13.3 to 15.5 |
| Columns of the tower | 25.05 to 30 |
| Its cornice and the panels over it | 30 to 33.35 |
| Posts of the lantern | 41.25 to 42.6 |
| Tip | 48.27 |

The floors follow from them: the offices at 3.1, the court rooms at 7.6 and the foot of the tower at 14. The first model had the two upper floors a metre or two too high.

*West Shore* gives the materials: a basement of rough blue sandstone, brick and iron above it. Six Ionic columns, 4 feet thick and 36 feet high, carry the pediment. A copper Justice, 12 feet tall, stands on its top. One stepped out on the portico through a window. An entrance to the basement lies under the porch at each side. The photographs agree with all of this.

*West Shore* says that the floor of the upper lookout is 430 feet above the harbor. In the scene it lies 418 feet above high tide. The two were found without each other.

## Where the sources differ

* **The foot of the stair.** *West Shore* starts it on the basement floor, in a hall of 32 by 54 feet. The map has steps in the way in from the portico, and the stair beyond them. We follow the map: one climbs to the floor of the offices first, and the main stair starts there.
* **The height of the tower.** *West Shore* says 160 feet, the map 150, the photographs 158. We keep the photographs.
* **The clock.** *West Shore* says that citizens would give it. The photographs show dials. Whether the works were ever there we do not know, so the hands stand still at the time that the outside has always shown, 24 minutes past seven. From behind they run backward.

## What is a guess

- **The stair above the second floor.** *West Shore* only says that the main stair runs up to the lookout in the dome. The flight from the court rooms to the tower repeats the one below it. In the tower the stair goes up along three walls, then over a bridge into the housing within the columns, and there in a square to the room of the clocks. The housing had to be big enough for it. Its size, its door and its windows are guesses after the pale panels in the photographs.
- **The dome.** The boards and ribs, the shelf, the steep steps and the hatch into the lantern. The map says that the cap was of wood under tin.
- **The rooms.** *West Shore* lists who had offices on the first floor and that two court rooms and the library lay above. Which door was whose is ours.
- **All that one touches.** Iron stairs with treads of slate, oak panelling, plaster in two tones, piers and arches, lamps, benches, radiators, notice boards and fire pails are of a kind usual about 1890. The map does say that the house was heated by steam. The board in the round hall lists the doors as we gave them out. *West Shore* does speak of pillars with vaulted arches between them, and of floors of steel and cement.
- **The light.** Gas burns low by day in the halls, which have few windows. Glass closes the light wells at the top.
- **The works of the clocks.** An iron frame with wheels, four rods to the dials and gas burners behind them, as other tower clocks of the time had.
- **The outside that no picture shows.** The back, the roofs with their skylights, the doors under the side porches, the chimneys on the north, and the panes of the window to the portico. That Justice holds a sword is a guess. The engraving has her scales.
- **All colours.**

## In the code

`src/courthouse/` builds the inside. `courtPlan.js` has every measure, and the walk and the model both read it. `src/later/landmarks/court-house.js` builds the outside, which has real openings (`hollow` in the record). Its columns, cornices, clocks and the Justice are in `court-house-parts.js`. `test/check-court-house.mjs` walks from Seventh Street to every place on the way and to the lantern, and checks that nobody falls off.

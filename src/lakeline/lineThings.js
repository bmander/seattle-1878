// Everything that a hand on the ground can work on the lake railway. The model, the guide, the book and
// the tests all read this list. trade is the gang that has a thing until a visitor takes it from them.
//
//   hold    works for as long as the hand is on it
//   switch  one way and back again
//   slide   is pulled, or goes on by a notch with every click
//   press   does something once
//
// view is where one looks from there, if not at the thing. stand is where one takes hold of it: metres along
// the line and to the left of it, which is where the
// sidings lie. The bin, the derrick and the drum all are on the right.
const nth = ["first", "second", "third", "fourth", "fifth", "sixth"];
export const PINS = 8; // couplings near a visitor that are to be had at a time
export function thingsOf(yard) {
  const { gates } = yard.landing, [kip] = yard.pikeEnd.kip;
  return [
    ...gates.map((u, i) => ({ id: `chute${i}`, trade: "landing", kind: "switch", name: `Rope of the ${nth[i]} chute`, stand: [u + 0.5, -1.7], does: "Lets the chute down over the car, and the coal runs. Pull it again to shut it.", states: ["shut", "open"] })),
    { id: "crank", trade: "landing", kind: "hold", name: "Crank of the derrick", stand: [24, -4.6], does: "Hold it, and the full tub goes up. An empty one runs down again." },
    { id: "boom", trade: "landing", kind: "press", name: "Tail of the boom", stand: [22.7, -5.2], does: "Swings the boom from the scow to the bin, and back." },
    { id: "trip", trade: "landing", kind: "press", name: "Trip line of the tub", stand: [24, -4.6], does: "Tips the tub out, once it is over the bin." },
    { id: "hook", trade: "hoist", kind: "press", name: "Hook of the rope", stand: [kip - 0.2, -1.8], does: "Makes the rope fast to the cars on the kip, or takes it off again." },
    { id: "brake", trade: "hoist", kind: "slide", range: [0, 1], notch: 0.1, name: "Brake of the drum", stand: [kip + 2, -2.9], view: [kip + 9, -1.4, -0.7], does: "Presses a band on the drum. It is all that holds the cars on the hill." },
    { id: "steam", trade: "hoist", kind: "slide", range: [0, 1], notch: 0.1, name: "Steam to the drum", stand: [kip + 2, -2.9], view: [kip + 9, -1.4, -0.7], reach: 3, does: "Winds the cars up the hill." },
    { id: "bell", trade: "hoist", kind: "press", name: "Bell to the wharf", stand: [kip + 5, -2.1], does: "One stroke, and the hands down there open the doors of the cars." },
    ...yard.switches.map((sw) => ({ id: `switch-${sw.id}`, trade: null, kind: "press", sw, name: `Stand of ${sw.name}`, stand: [sw.at + 0.7, -2.7], does: "Throws the switch over to the other track." })),
    ...yard.tables.map((table) => ({ id: `table-${table.id}`, trade: null, kind: "press", table, name: `Pole of ${table.name}`, stand: [table.at - table.r - 0.7, -3.5], does: "Lean on it, and the table goes half round." })),
    ...Array.from({ length: PINS }, (_, i) => ({ id: `pin${i}`, trade: null, kind: "press", name: "Coupling pin", does: "Pull it, and the cars part. Put it in, and they go together." })),
  ];
}
export const trades = {
  engineer: { name: "the engine", crew: "engineer" },
  landing: { name: "the bin and the derrick", crew: "landing gang" },
  hoist: { name: "the rope", crew: "hoistman" },
};
export const refusals = {
  tubLow: "Wind the tub right up first.", notOver: "The boom has to be over the bin.", tubEmpty: "There is nothing in the tub.", binFull: "The bin is full to the brim.",
  ropeOut: "The cars hang on the rope. Bring them home first.", notClear: "The engine stands in the way. Draw her clear of the kip.", noneOnKip: "There are no loaded cars on the kip.",
  noRope: "There is nothing on the rope.", carsMove: "Not while the cars run.", notThere: "They are not over the bunker yet.", carsEmpty: "The cars are empty.",
  occupied: "Something stands in the way.", unknown: "That does not go now.",
};

import { board, boiler, dynamos, lookout, OUT, over } from "./lightPlan.js";
// Everything that a hand can work in the first station. There is no panel, as on the pile driver: the
// shed, the guide, the book and the tests all read this list. at is where one stands for a thing, as [s, l],
// and trade the one of the crew who has it until a visitor takes it over. Values live in
// LightWorks.ctl under the id.
//
//   hold    works for as long as the hand is on it, and the eye may look elsewhere meanwhile
//   switch  one way and back again
//   slide   is pulled, or goes on by a notch with every click. fine makes it slower under the hand
//   press   does something once
//   carry   goes along in the hand. to names where it is wanted
//   put     is a place for what one carries
//   wire    is thrown, and the tender leaves it as it is and minds the volts
//   read    only tells something
//
// look is where the eyes go there, if that is not the thing itself.
export const trades = {
  fire: { name: "the boiler", crew: "fireman" },
  engine: { name: "the engine", crew: "engineer" },
  board: { name: "the dynamos and the regulators", crew: "dynamo tender" },
};
export const feeders = [
  { id: "stores", name: "Wire to the stores", short: "the stores", does: "The San Francisco Store, and the shops and offices that came after it." },
  { id: "hotels", name: "Wire to the hotels", short: "the hotels", does: "Lamps in the rooms along Commercial Street." },
  { id: "streets", name: "Wire to the street lamps", short: "the street lamps", does: "The lamps on the poles of Jackson and Commercial Street." },
];
const shut = ["shut", "open"], off = ["off", "on"], front = boiler.s[0] - 1.35;
// Whoever turns a regulator wants to see the indicator over it.
const before = [over(0), -1.65], middle = [over(0), board.face, 1.62];
// On the roof one sees the town over one's hand.
const aloft = [-5.55, 0.45], town = [aloft[0] + 20 * Math.cos(OUT), aloft[1] + 20 * Math.sin(OUT), lookout.z + 1.67 - 20 * Math.tan(0.24)];
const bearings = { 1: [-3.55, -0.75], 2: [-3.6, 2.75] }; // where one stands by the outer end of each dynamo
export const things = [
  // The boiler.
  { id: "wood", trade: "fire", kind: "carry", to: ["door"], name: "Split wood", at: [front, -2.2], does: "An armful to start a fire with." },
  { id: "match", trade: "fire", kind: "carry", to: ["door"], name: "Matches", at: [front, -2.2], does: "One is enough, under dry wood." },
  { id: "coal", trade: "fire", kind: "carry", to: ["door"], name: "Coal", at: [front, -2.0], does: "Take a shovelful." },
  { id: "rake", trade: "fire", kind: "carry", to: ["door"], name: "Slice bar", at: [front, -2.2], does: "Breaks up the clinker, so that air gets through the fire." },
  { id: "door", trade: "fire", kind: "put", name: "Fire door", at: [front, -2.2], does: "Whatever the fire wants goes in here. Shut it afterwards, for cold air over the fire costs steam.", states: shut },
  { id: "damper", trade: "fire", kind: "switch", name: "Damper", at: [front, -1.9], does: "A ring on a chain. It opens the flue to the chimney, and the fire draws.", states: shut },
  { id: "feed", trade: "fire", kind: "slide", name: "Injector", at: [front + 0.1, -1.0], range: [0, 1], notch: 0.2, does: "A jet of steam that carries water from the barrel into the boiler. It wants 25 pounds of steam." },
  { id: "glass", trade: "fire", kind: "read", name: "Water glass", at: [front, -2.2], does: "Shows the water over the tubes. Never let it out of sight." },
  { id: "gauge", trade: "fire", kind: "read", name: "Steam gauge", at: [front, -2.2], does: "Pounds of steam. The safety valve lifts at 103." },
  { id: "steam", trade: "fire", kind: "switch", name: "Steam valve", at: [3.2, -0.6], reach: 3.6, does: "Lets the steam from the boiler into the pipe to the engine.", states: shut },
  { id: "blow", trade: "fire", kind: "hold", name: "Blow-off", at: [front + 0.1, -1.5], does: "Blows mud and water from the bottom of the boiler. Watch the glass." },
  // The engine.
  { id: "oil", trade: null, kind: "carry", to: ["cups", ...dynamos.map((d) => "cup" + d.n)], name: "Oil can", at: [5.25, 2.4], does: "For the brass cups on the engine and on the dynamos." },
  { id: "cups", trade: "engine", kind: "put", name: "Oil cups of the engine", at: [1.7, 0], does: "Three hundred turns a minute use a lot of oil." },
  { id: "cocks", trade: "engine", kind: "switch", name: "Cylinder cocks", at: [2.95, 0], does: "Let the water out of the cylinder. Open them before every start from cold.", states: shut },
  { id: "bar", trade: "engine", kind: "hold", name: "Fly wheel", at: [1.45, 0], does: "Both hands on the rim, and it turns. That brings the crank off its dead centre." },
  { id: "throttle", trade: "engine", kind: "slide", name: "Stop valve", at: [2.75, 0], range: [0, 1], notch: 0.125, does: "Lets steam into the engine. A little to warm it, and then wide open: the governor in the wheel does the rest." },
  // The dynamos.
  ...dynamos.flatMap(({ n }) => [
    { id: "brushes" + n, n, trade: "board", kind: "slide", name: `Brush rocker of No. ${n}`, at: bearings[n], range: [-1, 1], notch: 0.1, does: "Turns the copper brushes round the commutator. The place without sparks moves on as the load grows." },
    { id: "sand" + n, n, trade: "board", kind: "press", name: `Commutator of No. ${n}`, at: bearings[n], does: "Hold sandpaper to it while it turns. That takes off the black that the sparks have burnt." },
    { id: "cup" + n, n, trade: "board", kind: "put", name: `Oil cup of No. ${n}`, at: bearings[n], does: "For the bearings of the dynamo." },
    { id: "bearing" + n, n, trade: null, kind: "read", name: `Bearing of No. ${n}`, at: bearings[n], does: "Lay the back of your hand on it." },
  ]),
  // The switchboard.
  ...dynamos.flatMap(({ n }) => [
    { id: "field" + n, n, trade: "board", kind: "slide", fine: 0.4, name: `Regulator No. ${n}`, at: before, look: middle, range: [0, 1], notch: 0.05, does: `A lever over a row of studs, with wire behind them. Up, and dynamo No. ${n} makes more volts.` },
    { id: "main" + n, n, trade: "board", kind: "switch", name: `Main switch No. ${n}`, at: before, look: middle, does: `Puts dynamo No. ${n} on the bars. If they are alive already, its volts have to match theirs first.`, states: off },
  ]),
  { id: "volts", trade: null, kind: "read", name: "Indicator", at: before, look: middle, does: "The volts of the bars, and 110 is the mark. The red lamp says too high, the blue one too low." },
  { id: "ammeter", trade: null, kind: "read", name: "Ampere meters", at: before, look: middle, does: "The current of each dynamo. 255 amperes is all that one should give." },
  ...feeders.map(({ id, name, does }, i) => ({ id, trade: null, kind: "wire", name, at: before, look: middle, does, states: off })),
  { id: "shed", trade: null, kind: "wire", name: "Lamps of the shed", at: before, look: middle, does: "The eleven lamps over your head.", states: off },
  // By the door, and on the roof.
  { id: "renew", trade: null, kind: "press", name: "New lamps", at: [-5.9, 2.3], does: "Sends the boy round with a basket of them, for those that have burnt out." },
  { id: "book", trade: null, kind: "press", name: "Station book", at: [-3.75, -2.3], does: "How to run the station, and what is known of it." },
  ...Object.entries(trades).map(([id, { crew }]) => ({ id: "tag-" + id, trade: null, kind: "press", name: `Tag of the ${crew}`, at: [-5.6, 2.45], does: "Turn it, and he comes to work or sits down on the coal." })),
  { id: "ladder", trade: null, kind: "press", name: "Ladder", at: [-5.0, -1.6], does: "Up to the platform on the roof, where one sees the streets." },
  ...feeders.map(({ id, name }) => ({ id: "roof-" + id, wire: id, roof: true, trade: null, kind: "wire", name, at: aloft, look: town, does: "Call down, and the switch is thrown.", states: off })),
  { id: "tube", roof: true, trade: null, kind: "press", name: "Speaking tube", at: aloft, look: town, does: "Call down for every light of the neighborhood at once, off or on." },
  { id: "hatch", roof: true, trade: null, kind: "press", name: "Hatch", at: [-6.35, 0], does: "Down the ladder again." },
];
export const thing = (id) => things.find((q) => q.id === id);

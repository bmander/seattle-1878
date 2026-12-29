import { BELL_AT, standBy } from "./driverDeck.js";
import { LINES, lines } from "./mooring.js";
// Everything that a hand can work on the pile driver. There is no panel: the scow, the guide, the
// book and the tests all read this list. at is where one stands for a thing, and trade the man who
// has it until a visitor takes it from him. Values live in Driver.ctl under the id.
//
//   hold    works for as long as the hand is on it, and the eye may look elsewhere meanwhile
//   switch  one way and back again
//   slide   is pulled, or goes on by a notch with every click
//   call    is what one calls out to the hands, from anywhere on the deck: 1, 0 or -1
//   press   does something once
//   carry   goes along in the hand. to names where it is wanted
//   put     is a place for what one carries
//   read    only tells something
export const tug = (id) => `tug-${id}`; // the same line, for one’s own hands
export const things = [
  // The boiler.
  { id: "wheel", trade: "fire", kind: "hold", name: "Wheel of the feed pump", at: [-2.3, -1.65], does: "Turn it by hand, and it pumps water from the cask into the boiler. That is for a cold boiler." },
  { id: "feed", trade: "fire", kind: "switch", name: "Steam to the feed pump", at: [-2.3, -1.65], does: "With steam up the pump goes by itself. Open it when the glass is low, and shut it when that is full.", states: ["shut", "open"] },
  { id: "glass", trade: "fire", kind: "read", name: "Water glass", at: [-2.75, -1.45], does: "Shows how high the water stands over the tubes. Never let it out of sight." },
  { id: "gauge", trade: "fire", kind: "read", name: "Steam gauge", at: [-3.2, -1.6], does: "Pounds of steam. The valve lifts at ninety." },
  { id: "damper", trade: "fire", kind: "switch", name: "Damper", at: [-3.0, -1.45], does: "Opens the stack, and the fire draws. Shut, it holds the fire quiet.", states: ["shut", "open"] },
  { id: "wood", trade: "fire", kind: "carry", to: ["door"], name: "Split wood", at: [-3.6, -1.95], does: "An armful to start a fire with." },
  { id: "match", trade: "fire", kind: "carry", to: ["door"], name: "Matches", at: [-4.0, -1.3], does: "One is enough, under dry wood." },
  { id: "coal", trade: "fire", kind: "carry", to: ["door"], name: "Coal", at: [-4.35, -1.55], does: "A shovelful for the fire. It is on the account." },
  { id: "door", trade: "fire", kind: "put", name: "Fire door", at: [-3.4, -1.6], does: "Whatever the fire wants goes in here. Shut it afterwards, or cold air kills the draught.", states: ["shut", "open"] },
  { id: "whistle", trade: null, kind: "hold", name: "Whistle", at: [-3.8, -1.35], does: "Pull, and the whole waterfront hears it." },
  // The engine.
  { id: "oil", trade: "engine", kind: "carry", to: ["cup0", "cup1", "cup2"], name: "Oil can", at: [-5.0, 1.5], does: "For the three brass cups on the engine." },
  { id: "cup0", trade: "engine", kind: "put", name: "Oil cup of the cylinder", at: [-1.75, 1.45], does: "Keeps the piston from scoring." },
  { id: "cup1", trade: "engine", kind: "put", name: "Oil cup of the crosshead", at: [-1.35, 1.45], does: "Keeps the slide from running hot." },
  { id: "cup2", trade: "engine", kind: "put", name: "Oil cup of the drum shaft", at: [0.45, 1.55], does: "Keeps the bearing from seizing." },
  { id: "main", trade: "engine", kind: "switch", name: "Stop valve", at: [-2.1, -1.35], does: "Lets steam from the boiler to the engine.", states: ["shut", "open"] },
  { id: "cocks", trade: "engine", kind: "switch", name: "Drain cocks", at: [-1.75, 1.45], does: "Let the water out of the cylinders. Open them before the engine starts, and shut them when they blow dry.", states: ["shut", "open"] },
  { id: "throttle", trade: "engine", kind: "slide", name: "Throttle", at: [-1.1, 1.5], range: [0, 1], notch: 0.25, does: "Steam to the cylinders. The engine turns the drum and the winch heads." },
  { id: "dogs", trade: "engine", kind: "switch", name: "Cord to the hammer dogs", at: [-0.65, 1.6], does: "Works two iron pins high in the leads. Set, they catch the hammer as it comes back. Drawn, they let it go.", states: ["drawn", "set"] },
  { id: "friction", trade: "engine", kind: "hold", name: "Friction lever", at: [-0.45, 1.6], does: "Hold it, and the drum winds the hammer up. Let go, and the hammer falls." },
  // The lines and the piles.
  { id: "fast", trade: "lines", kind: "switch", name: "Bell", at: BELL_AT, reach: 5, does: "One stroke, and the two hands make all four lines fast. Another, and they stand by at the lines for what you call out.", states: ["cast off", "made fast"] },
  ...LINES.map((id) => ({ id, trade: "lines", kind: "call", reach: 16, name: `Bitts of the ${lines[id].name}`, at: standBy(id), does: "Call out to the hands what to do with this line." })),
  ...LINES.map((id) => ({ id: tug(id), trade: null, kind: "hold", name: lines[id].name.replace(/^./, (x) => x.toUpperCase()), at: standBy(id), does: "Hold it, and you haul as well, hand over hand. A turn round the bitts keeps what you win." })),
  { id: "take", trade: "lines", kind: "press", name: "Pile in the boom", at: [3.2, -2.5], reach: 3.9, does: "Hook it, and the winch hangs it alongside. There is room for four." },
  { id: "ring", trade: "lines", kind: "carry", to: ["butt", "ladder"], name: "Pile rings", at: [5.72, -2.28], does: "An iron ring goes on the butt of every pile, or the hammer splits it." },
  { id: "butt", trade: "lines", kind: "put", name: "Butt of the next pile", at: [6.35, -2.25], reach: 4, does: "This end will be the head. The ring goes on here." },
  { id: "ladder", trade: "lines", kind: "put", name: "Rungs of the leads", at: [5.85, 0], does: "The way up for the hands, and not for you. They take a ring aloft if you have forgotten it." },
  { id: "pitch", trade: "lines", kind: "hold", name: "Pile line", at: [0.05, -1.7], does: "Hold the end as it comes off the winch head, and the pile goes up into the leads." },
  // In the shelter, and astern.
  { id: "clock", trade: null, kind: "read", name: "Clock", at: [-6.2, -0.5], does: "The time of the town. The glass with the hours below moves it." },
  { id: "book", trade: null, kind: "press", name: "The foreman’s book", at: [-5.15, 1.25], does: "Everything about this machine, in the order in which one needs it." },
  { id: "account", trade: null, kind: "press", name: "The account book", at: [-5.15, 1.0], does: "What the piles have cost and brought." },
  { id: "tag-fire", trade: null, kind: "press", name: "Tag of the fireman", at: [-5.35, -0.35], does: "Turn it, and he comes to work or goes ashore." },
  { id: "tag-engine", trade: null, kind: "press", name: "Tag of the engineer", at: [-5.35, -0.35], does: "Turn it, and he comes to work or goes ashore." },
  { id: "tag-lines", trade: null, kind: "press", name: "Tag of the foreman", at: [-5.35, -0.35], does: "Turn it, and he comes to work or goes ashore." },
  { id: "skiff", trade: null, kind: "press", name: "Skiff", at: [-6.5, -0.3], reach: 4.6, does: "Takes you ashore." },
];
export const thing = (id) => things.find((q) => q.id === id);

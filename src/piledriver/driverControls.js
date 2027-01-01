import { standBy } from "./driverDeck.js";
import { LINES, lines } from "./mooring.js";
// Everything that a hand can work on the pile driver. There is no panel: the scow, the guide, the
// book and the tests all read this list. at is where one stands for a thing, and trade the man who
// has it until a visitor takes it from him. Values live in Driver.ctl under the id.
//
//   hold    works for as long as the hand is on it, and the eye may look elsewhere meanwhile
//   switch  one way and back again
//   slide   is pulled, or goes on by a notch with every click
//   haul    is a line that comes in as one pulls at it, or hand over hand for as long as one holds it
//   press   does something once
//   carry   goes along in the hand. to names where it is wanted
//   put     is a place for what one carries
//   read    only tells something
// through says that no wall hides it from the hand: one only calls to the men, and they do it.
export const tug = (id) => `tug-${id}`; // the same line, for one’s own hands
export const things = [
  // The boiler.
  { id: "wheel", trade: "fire", kind: "hold", name: "Wheel of the feed pump", at: [-0.3, -1.65], does: "Turn it by hand, and it pumps water from the cask into the boiler. That is for a cold boiler." },
  { id: "feed", trade: "fire", kind: "switch", name: "Steam to the feed pump", at: [-0.3, -1.65], does: "With steam up the pump goes by itself. Open it when the glass is low, and shut it when that is full.", states: ["shut", "open"] },
  { id: "glass", trade: "fire", kind: "read", name: "Water glass", at: [-0.75, -1.45], does: "Shows how high the water stands over the tubes. Never let it out of sight." },
  { id: "gauge", trade: "fire", kind: "read", name: "Steam gauge", at: [-1.2, -1.6], does: "Pounds of steam. The valve lifts at ninety." },
  { id: "damper", trade: "fire", kind: "switch", name: "Damper", at: [-1.0, -1.45], does: "Opens the stack, and the fire draws. Shut, it holds the fire quiet.", states: ["shut", "open"] },
  { id: "wood", trade: "fire", kind: "carry", to: ["door"], name: "Split wood", at: [-1.75, -1.55], does: "An armful to start a fire with." },
  { id: "match", trade: "fire", kind: "carry", to: ["door"], name: "Matches", at: [-2.0, -1.3], does: "One is enough, under dry wood." },
  { id: "coal", trade: "fire", kind: "carry", to: ["door"], name: "Coal", at: [-2.35, -1.4], does: "A shovelful for the fire. It is on the account." },
  { id: "door", trade: "fire", kind: "put", name: "Fire door", at: [-1.4, -1.6], does: "Whatever the fire wants goes in here. Shut it afterwards, or cold air kills the draught.", states: ["shut", "open"] },
  { id: "whistle", trade: null, kind: "hold", name: "Whistle", at: [-1.8, -1.35], does: "Pull, and the whole waterfront hears it." },
  // The engine.
  { id: "oil", trade: "engine", kind: "carry", to: ["cup0", "cup1", "cup2"], name: "Oil can", at: [-0.55, 1.4], does: "For the three brass cups on the engine." },
  { id: "cup0", trade: "engine", kind: "put", name: "Oil cup of the cylinder", at: [0.25, 1.4], does: "Keeps the piston from scoring." },
  { id: "cup1", trade: "engine", kind: "put", name: "Oil cup of the crosshead", at: [0.65, 1.4], does: "Keeps the slide from running hot." },
  { id: "cup2", trade: "engine", kind: "put", name: "Oil cup of the drum shaft", at: [2.45, 1.55], does: "Keeps the bearing from seizing." },
  { id: "main", trade: "engine", kind: "switch", name: "Stop valve", at: [-0.1, -1.35], does: "Lets steam from the boiler to the engine.", states: ["shut", "open"] },
  { id: "cocks", trade: "engine", kind: "switch", name: "Drain cocks", at: [0.25, 1.4], does: "Let the water out of the cylinders. Open them before the engine starts, and shut them when they blow dry.", states: ["shut", "open"] },
  { id: "throttle", trade: "engine", kind: "slide", name: "Throttle", at: [0.9, 1.4], range: [0, 1], notch: 0.25, does: "Steam to the cylinders. The engine turns the drum and the winch heads." },
  { id: "dogs", trade: "engine", kind: "switch", name: "Cord to the hammer dogs", at: [1.35, 1.6], does: "Works two iron pins high in the leads. Set, they catch the hammer as it comes back. Drawn, they let it go.", states: ["drawn", "set"] },
  { id: "friction", trade: "engine", kind: "hold", name: "Friction lever", at: [1.55, 1.6], does: "Hold it, and the drum winds the hammer up. Let go, and the hammer falls." },
  // The lines and the piles.
  ...LINES.map((id) => ({ id, trade: "lines", kind: "switch", reach: 16, through: true, name: `Bitts of the ${lines[id].name}`, at: standBy(id), does: "Two posts with turns of the line round them. A click throws the turns off, and the line runs out as she goes. Another puts them on again, and it holds." })),
  ...LINES.map((id) => ({ id: tug(id), trade: null, kind: "haul", reach: 4.5, name: lines[id].name.replace(/^./, (x) => x.toUpperCase()), at: standBy(id), does: "Take hold and pull it toward you, stroke by stroke. Or only hold on, and you haul hand over hand." })),
  { id: "take", trade: "lines", kind: "press", name: "Pile in the boom", at: [3.2, -2.5], reach: 3.9, does: "Hook it, and the winch hangs it alongside. There is room for four." },
  { id: "ring", trade: "lines", kind: "carry", to: ["butt", "ladder"], name: "Pile rings", at: [5.72, -2.28], does: "An iron ring goes on the butt of every pile, or the hammer splits it." },
  { id: "butt", trade: "lines", kind: "put", name: "Butt of the next pile", at: [6.35, -2.25], reach: 4, does: "This end will be the head. The ring goes on here." },
  { id: "ladder", trade: "lines", kind: "put", name: "Ladder of the leads", at: [4.95, 0], does: "The way up for the hands, and not for you. They take a ring aloft if you have forgotten it." },
  { id: "pitch", trade: "lines", kind: "hold", name: "Pile line", at: [2.05, -1.7], does: "Hold the end as it comes off the winch head, and the pile goes up into the leads." },
  // In the house, and astern.
  { id: "clock", trade: null, kind: "read", name: "Clock", at: [-3.7, 1.35], does: "The time of the town. The glass with the hours below moves it." },
  { id: "book", trade: null, kind: "press", name: "The foreman’s book", at: [-3.72, 1.3], does: "Everything about this machine, in the order in which one needs it." },
  { id: "account", trade: null, kind: "press", name: "The account book", at: [-3.72, 1.0], does: "What the piles have cost and brought." },
  { id: "tag-fire", trade: null, kind: "press", name: "Tag of the fireman", at: [-3.15, 1.35], does: "Turn it, and he comes to work or goes ashore." },
  { id: "tag-engine", trade: null, kind: "press", name: "Tag of the engineer", at: [-3.15, 1.35], does: "Turn it, and he comes to work or goes ashore." },
  { id: "tag-lines", trade: null, kind: "press", name: "Tag of the foreman", at: [-3.15, 1.35], does: "Turn it, and he comes to work or goes ashore." },
  { id: "skiff", trade: null, kind: "press", name: "Skiff", at: [-6.5, -0.3], reach: 4.6, does: "Takes you ashore." },
];
export const thing = (id) => things.find((q) => q.id === id);

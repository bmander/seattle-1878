import { SIDE, STEP } from "./expressDeck.js";
// Everything that a hand can work on the engine of the Northern Pacific. There is no panel: the engine,
// the guide, the book and the tests all read this list. at is where one stands for a thing, see
// expressDeck.js. Values live in Express.ctl under the id.
//
//   hold    works for as long as the hand is on it
//   switch  one way and back again
//   slide   is pulled, or goes on by a notch with every click
//   press   does something once
//   carry   goes along in the hand. to names where it is wanted
//   put     is a place for what one carries
//   read    only tells something
//
// grab is the name of its part in engines/engineCab.js, if that has another. crew is for what the
// fireman sees to while there is one.
const HEAD = [1.42, -0.05], RIGHT = [1.6, -0.5], LEFT = [1.55, 0.42];
export const things = [
  // Fire and water.
  { id: "tryCocks", group: "fire", kind: "press", name: "Gauge cocks", at: HEAD, does: "Open them, and they prove the glass: steam at the top one, water at the bottom one." },
  { id: "glass", group: "fire", kind: "read", name: "Water glass", at: HEAD, does: "Shows how high the water stands over the crown of the firebox. Never let it out of sight." },
  { id: "gauge", group: "fire", kind: "read", name: "Steam gauge", at: HEAD, does: "Pounds of steam. She goes with a hundred, and the valve lifts at a hundred and forty." },
  { id: "damper", group: "fire", kind: "switch", crew: true, name: "Damper", at: LEFT, does: "Lets air in under the grate, and the fire draws.", states: ["shut", "open"] },
  { id: "blower", group: "fire", kind: "switch", crew: true, name: "Blower", at: HEAD, does: "Sends a jet of steam up the stack, and that draws the fire while she stands.", states: ["shut", "open"] },
  { id: "wood", group: "fire", kind: "carry", to: ["door"], name: "Kindling", at: [0.85, 0.35], does: "An armful of split fir to start a fire with." },
  { id: "match", group: "fire", kind: "carry", to: ["door"], name: "Matches", at: HEAD, does: "One is enough, under dry wood." },
  { id: "coal", group: "fire", kind: "carry", crew: true, to: ["door"], name: "Coal", at: [0.85, -0.05], does: "Take the shovel, and a load out of the tender." },
  { id: "door", group: "fire", kind: "put", crew: true, name: "Fire door", at: HEAD, does: "Whatever the fire wants goes in here. Shut it afterwards, or cold air kills the draught.", states: ["shut", "open"] },
  { id: "feed0", group: "fire", kind: "switch", crew: true, name: "Right injector", at: RIGHT, does: "Lifts water from the tender into the boiler with a jet of steam, moving or standing.", states: ["shut", "open"] },
  { id: "feed1", group: "fire", kind: "switch", crew: true, name: "Left injector", at: LEFT, does: "The same on the other side. One of them is enough.", states: ["shut", "open"] },
  { id: "cap", group: "fire", kind: "switch", name: "The fireman’s cap", at: [0.9, 0.5], does: "Take it off the hook, and a fireman climbs up and minds the fire and the water. Hang it up again, and they are yours.", states: ["on its hook", "on the fireman’s head"] },
  // Oil.
  { id: "oil", group: "oil", kind: "carry", to: ["cup0", "cup1", "cup2", "cup3"], name: "Oil can", at: HEAD, does: "For the brass cups on the running gear. Climb down with it." },
  { id: "cup0", group: "oil", kind: "put", name: "Oil cup of the right crosshead", at: [6.3, -SIDE], does: "Keeps the guides from running hot." },
  { id: "cup1", group: "oil", kind: "put", name: "Oil cup of the right main rod", at: [4.85, -SIDE], does: "Keeps the big end from running hot." },
  { id: "cup2", group: "oil", kind: "put", name: "Oil cup of the left main rod", at: [4.85, SIDE], does: "Keeps the big end from running hot." },
  { id: "cup3", group: "oil", kind: "put", name: "Oil cup of the left crosshead", at: [6.3, SIDE], does: "Keeps the guides from running hot." },
  // Air.
  { id: "pump", group: "air", kind: "switch", name: "Steam to the air pump", at: HEAD, does: "The pump on her left side fills the reservoir with air, for the brakes of the whole train.", states: ["shut", "open"] },
  { id: "air", group: "air", kind: "read", name: "Air gauge", at: HEAD, does: "Pounds of air in the train pipe. Seventy hold the brakes off." },
  { id: "valve", group: "air", kind: "slide", name: "Air brake", at: RIGHT, range: [0, 1], notch: 0.25, does: "Lets air out of the train pipe, and the brakes go on along the whole train. Back at nothing they come off again." },
  { id: "hand", group: "air", grab: "brake", kind: "switch", name: "Hand brake", at: LEFT, does: "Chains the brakes of the tender. It holds her while there is no air.", states: ["off", "wound tight"] },
  // Going.
  { id: "throttle", group: "go", kind: "slide", name: "Throttle", at: HEAD, range: [0, 1], notch: 0.25, does: "Steam to the cylinders." },
  { id: "reverse", group: "go", kind: "slide", name: "Johnson bar", at: RIGHT, range: [-1, 1], notch: 0.25, does: "Forward to go ahead, back to go astern. Nearer to the middle the steam is cut off sooner, and works by its own push." },
  { id: "cocks", group: "go", kind: "switch", name: "Cylinder cocks", at: RIGHT, does: "Let the water out of the cylinders. Open them before she starts, and shut them when they blow dry.", states: ["shut", "open"] },
  { id: "sand", group: "go", kind: "switch", name: "Sand", at: RIGHT, does: "Runs sand on the rail before the drivers when they slip.", states: ["shut", "running"] },
  { id: "bell", group: "go", kind: "switch", name: "Bell rope", at: HEAD, does: "Ring before she moves, and along the street.", states: ["still", "ringing"] },
  { id: "whistle", group: "go", kind: "hold", name: "Whistle cord", at: HEAD, does: "Pull, and the whole waterfront hears it." },
  // And the rest.
  { id: "book", group: "rest", grab: "manual", kind: "press", name: "The engineer’s book", at: LEFT, does: "Everything about this engine, in the order in which one needs it." },
  { id: "down", group: "rest", kind: "press", name: "Cab steps", at: [STEP, 0], does: "Down to the ground, or up again. She has to stand still." },
];
export const thing = (id) => things.find((q) => q.id === id);

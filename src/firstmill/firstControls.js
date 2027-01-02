import { engine, saw } from "./firstPlan.js";
// Everything that a hand can work in the first mill. There is no panel, as in the first electric station,
// see lightworks/lightControls.js for the kinds: the mill, the guide, the book and the tests all read this
// list. at is where one stands for a thing, as [s, l], and trade the one of the crew who has it until
// a visitor takes it over. Values live in FirstWorks.ctl under the id.
export const trades = {
  fire: { name: "the fire", crew: "fireman" },
  engine: { name: "the engine", crew: "engineer" },
  saw: { name: "the saw", crew: "head sawyer" },
  set: { name: "the logs and the screws", crew: "log setters" },
};
const shut = ["shut", "open"], front = [-7.45, -2.9], lane = [-1.95, -2], setter = [1.7, 2.33];
export const things = [
  // The boiler.
  { id: "wood", trade: "fire", kind: "carry", to: ["door"], name: "Split wood", at: front, does: "Dry wood to start a fire with." },
  { id: "match", trade: "fire", kind: "carry", to: ["door"], name: "Matches", at: front, does: "One is enough, under dry wood." },
  { id: "slab", trade: "fire", kind: "carry", to: ["door"], name: "Slabs", at: front, does: "The outsides of the logs, cut to the length of the grate. Take an armful." },
  { id: "door", trade: "fire", kind: "put", name: "Fire door", at: front, does: "Wood goes in here. Shut it afterwards, for cold air over the fire costs steam.", states: shut },
  { id: "damper", trade: "fire", kind: "switch", name: "Damper", at: front, does: "A lever at the foot of the stack. It lets the fire draw.", states: shut },
  { id: "trials", trade: "fire", kind: "read", name: "Gauge cocks", at: front, does: "Three little cocks, one over the other. Water comes from those that lie under it, and steam from the others." },
  { id: "valve", trade: "fire", kind: "read", name: "Safety valve", at: [-7.3, -2.4], reach: 3.4, does: "A weight on a lever. Lift it, and your hand feels how hard the steam pushes. It opens by itself at 85 pounds." },
  // The engine.
  { id: "pump", trade: "engine", kind: "slide", name: "Cock of the feed pump", at: lane, range: [0, 1], notch: 0.2, does: "Water for the boiler. The engine works the pump, so none comes while she stands." },
  { id: "oil", trade: null, kind: "carry", to: ["cups"], name: "Oil can", at: [0.45, -2.7], does: "For the cups on the engine and on the shaft of the saw." },
  { id: "cups", trade: "engine", kind: "put", name: "Oil cups", at: [-2.75, -2], does: "On both bearings, the crank and the guides." },
  { id: "cocks", trade: "engine", kind: "switch", name: "Cylinder cocks", at: lane, does: "Let the water out of the cylinder. Open them before every start from cold.", states: shut },
  { id: "bar", trade: "engine", kind: "hold", name: "Fly wheel", at: [-3.9, -0.95], does: "Both hands on the rim, and it turns. That brings the crank off its dead centre." },
  { id: "throttle", trade: "engine", kind: "slide", name: "Throttle", at: lane, range: [0, 1], notch: 0.125, does: `Lets steam into the engine. A little to warm it, and then wide open: the two balls of the governor hold her at ${engine.rpm} turns.` },
  // The saw.
  { id: "lever", trade: "saw", kind: "slide", name: "Lever of the carriage", at: [2.55, -0.25], range: [-1, 1], notch: 0.25, fine: 0.6, does: "Forward, and the log goes into the saw. Back, and the carriage runs home. In the middle it stands." },
  { id: "blade", trade: "saw", kind: "read", name: "The saw", at: [2.55, -0.25], does: `${Math.round(2 * saw.r / 0.0254)} inches from tooth to tooth, and the first one on Puget Sound that steam turned.` },
  // The logs.
  { id: "log", trade: "set", kind: "press", name: "Next log", at: setter, does: "Roll it from the skids on to the carriage, with cant hooks." },
  { id: "dogs", trade: "set", kind: "switch", name: "Dogs", at: setter, does: "Iron hooks that bite into the log and hold it. Nothing goes into the saw without them.", states: ["up", "in the log"] },
  { id: "screws", trade: "set", kind: "press", name: "Screws", at: setter, does: "One at each end of the log. Together they push it toward the saw by the thickness of a board. Twice makes a plank." },
  // By the door.
  { id: "book", trade: null, kind: "press", name: "Mill book", at: [-8.9, -1.6], does: "How to run the mill, and what is known of it." },
  ...Object.entries(trades).map(([id, { crew }]) => ({ id: "tag-" + id, trade: null, kind: "press", name: `Tag of the ${crew}`, at: [-8.6, 2.1], does: id === "set" ? "Turn it, and they come to work or sit down on the lumber." : "Turn it, and he comes to work or sits down on the lumber." })),
];
export const thing = (id) => things.find((q) => q.id === id);

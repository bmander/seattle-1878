import { psi } from "../mill/millEngine.js";
import { inch } from "./firstPlan.js";
// What is said in the first mill: why something cannot be done, what broke, what one sees of a thing, and what
// somebody calls out. As in lightworks/lightWords.js.
const { abs, round } = Math;
export const refusals = {
  burning: "The fire burns already.",
  noWood: "Lay wood first.",
  green: "These slabs are wet from the bay. Dry split wood has to start the fire.",
  noSlabs: "No slabs are left. The saw has to make new ones.",
  choked: "The grate is heaped. Let it burn down first.",
  oiled: "The cups are full. They can hold no more.",
  loaded: "There is a log on the carriage already.",
  away: "The carriage has to be all the way home first.",
  dogged: "Lift the dogs first, or the log cannot roll on.",
  noLog: "There is no log on the carriage.",
  inCut: "The log is at the saw. Let the carriage run home first.",
  loose: "Drive the dogs into the log first. The screws only push it.",
  enough: "It stands out far enough. Saw it first.",
  noCan: "The oil can stands on the bench by the north wall.",
  empty: "You have nothing for the fire in your hands.",
};
export const wrecks = {
  head: ["The cylinder head is knocked out", "There was water in the cylinder. Steam gives way when the piston comes, and water does not. Open the cocks before every start from cold, warm the engine with a little steam, and leave them open until dry steam blows from them. A new head has to come from San Francisco."],
  bearing: ["A bearing has seized", "The cups ran dry, the metal ran, and the shaft stands. Go round with the oil can before a cup is empty."],
  wheel: ["The fly wheel has burst", "The engine ran away, and cast iron holds only so much speed. Shut the throttle as soon as an engine races."],
  crown: ["The boiler is burnt", "The water fell below the flues while the fire was hot. Iron with fire on one side and no water on the other turns red and gives way. The pump only works while the engine runs, so never let her stand over a hot fire with little water."],
  blade: ["The saw is torn from its shaft", "Nothing held the log. It turned under the teeth and jammed the blade. Drive the dogs into every log before it goes to the saw. A new one has to come by ship."],
};
// What is dangerous, wherever one stands.
export function alarm(w) {
  const { boiler: b, engine: e, crew, ctl } = w;
  if (w.wrecked) return "";
  if (!(crew.fire && crew.engine) && b.water < 0.1 && b.fire > 0.15) return e.ratio > 0.3 ? "The boiler is nearly dry! Open the cock of the pump." : "The boiler is nearly dry! Shut the damper, for the pump stands with the engine.";
  if (!crew.engine && e.knocking) return "The engine is knocking! There is water in the cylinder. Open the cocks.";
  if (!crew.engine && e.ratio > 1.35) return "She runs away! Shut the throttle.";
  if (!crew.engine && e.hot > 0.45) return "A bearing smokes! Bring the oil can.";
  if (w.log && !ctl.dogs && w.meets && ctl.lever > 0) return "The log is loose! Stop the carriage.";
  return "";
}
export function events(w, type, d) {
  const mine = (id) => !w.crew[id];
  return {
    pop: "The safety valve lifts.",
    lit: "It catches, and the wood begins to crackle.",
    out: "The fire has gone out.",
    stuck: mine("saw") && "The saw chokes in the wood! Ease the lever.",
    slab: mine("saw") && "The slab falls on the rolls. Two men cut it up for the fire.",
    board: mine("saw") && `A board ${round(d?.wide)} inches wide and ${round(d?.thick)} thick. Two men carry it to the pile.`,
    sawn: mine("set") && "That is all of this log. What is left goes to the fire.",
    rolled: mine("set") && "The log rolls on to the carriage.",
    shipped: "The pile goes down to the water, and off to a ship for San Francisco.",
  }[type] || "";
}
const share = (v) => (v < 0.03 ? "shut" : v > 0.97 ? "wide open" : `${round(v * 100)}% open`);
// How many of the three gauge cocks give water.
export const wet = (water) => [0.15, 0.45, 0.75].filter((level) => water > level).length;
// How hot the boiler is, as a hand or an ear tells it, and then the steam.
export const warmth = ({ t, pressure }) => (pressure >= psi ? `${round(pressure / psi)} pounds` : t < 30 ? "The boiler is cold" : t < 48 ? "The boiler is lukewarm" : t < 85 ? "The boiler is too hot to touch" : "The water sings");
// What one sees of a thing, or null.
export function state(w, id) {
  const { boiler: b, engine: e, ctl, crew, log } = w;
  if (id === "trials" && b.pressure < psi) return ["nothing but air from all three! The water is under them", "water from the lowest, and no steam yet", "water from the two lower ones, and no steam yet", "water from all three"][wet(b.water)];
  if (id === "trials") return ["steam from all three! The water is under them", "water from the lowest, steam from the others", "water from the two lower ones, steam from the top", "water from all three"][wet(b.water)];
  if (id === "valve") return b.popped ? "it blows" : b.pressure < 2 * psi ? "it lies heavy, with nothing under it" : `it feels like ${round(b.pressure / psi)} pounds`;
  if (id === "pump") return share(ctl.pump) + (ctl.pump > 0.03 && e.ratio < 0.1 ? ", but the pump stands" : "");
  if (id === "throttle") return share(ctl.throttle);
  if (id === "bar") return e.turns * 60 < 1 ? (e.onCentre ? "stands on its dead centre" : "stands") : `${round(e.turns * 60)} turns a minute`;
  if (id === "cups") return `${round(e.oil * 100)}% full`;
  if (id === "slab") return `${round(w.stock)} armfuls lie there`;
  if (id === "wood" || id === "match") return w.lit ? "the fire burns already" : "";
  if (id === "blade") return w.turns * 60 < 5 ? "stands" : `${round((w.turns * 60) / 10) * 10} turns a minute${w.biting > 500 ? ", in the wood" : ""}`;
  if (id === "lever") return abs(ctl.lever) < 0.04 ? "the carriage stands" : ctl.lever > 0 ? `forward, ${round(ctl.lever * 100)}%` : "back";
  if (id === "log") return log ? "one is on the carriage" : "two wait on the skids";
  if (id === "screws") return !log ? "nothing to push" : log.set > log.cut && !w.passed ? `the next cut is ${log.cut ? `${round(w.thick / inch)} inches from the last` : "the slab"}` : "nothing stands out to be sawn";
  if (id.startsWith("tag-")) return crew[id.slice(4)] ? "at work" : "resting";
  return null;
}

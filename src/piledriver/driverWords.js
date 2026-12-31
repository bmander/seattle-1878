import { psi } from "../mill/millEngine.js";
import { foot, inch } from "../mill/millPlan.js";
import { tug } from "./driverControls.js";
import { hammer } from "./driverPlan.js";
import { LINES, lines, SLIPS } from "./mooring.js";
import { ROOM, rule } from "./driverWorks.js";
// What is said on the pile driver: why something cannot be done, what broke, what
// a thing shows, and what the foreman calls out. What comes next is in driverGuide.js.
const { round } = Math;
const feet = (m) => round(m / foot);
const eighths = ["", "⅛", "¼", "⅜", "½", "⅝", "¾", "⅞"];
// As a foreman reads his rule: in eighths, and a long way in whole inches.
export const inches = (m) => {
  const n = round((m / inch) * 8);
  return n < 1 ? "0" : n >= 80 ? `${round(n / 8)}` : `${Math.floor(n / 8) || ""}${eighths[n % 8]}`;
};

export const refusals = {
  wrecked: "Not before the damage is mended.",
  noWood: "Coal does not catch by itself. Lay some split wood on the bars first.",
  unlit: "The wood does not burn yet. Hold a match to it.",
  laid: "There is wood enough on the bars.",
  burns: "The fire burns already.",
  noFire: "Time alone raises no steam. Light the fire first.",
  lowGlass: "Not with so little water over the tubes. Fill the boiler first.",
  thinFire: "That fire will not last. Put on coal first, three or four shovelfuls.",
  choked: "The grate is heaped. Let it burn down first.",
  oiled: "That cup is full.",
  pileIn: "There is a pile in the leads. Drive it home first.",
  hammerLow: "The hammer is down. Hoist it into the dogs first.",
  noBoom: "The piles lie in the boom, off the starboard side. Bring her over to it first.",
  underWay: "Let her come to a stop first.",
  coming: "One is on the hook already.",
  slungFull: "Four hang alongside. That is all there is room for.",
  enough: "That is as many as the job still needs.",
  noSteam: "The winch hardly turns. Give the engine steam.",
  noPile: "There is no pile in the leads.",
  ringOn: "The ring is on already.",
  doneWith: "This one has had its last blow.",
  noRoom: "The hammer sits on the head. Hoist it first.",
  nothingUnder: "There is nothing under the hammer yet. Leave it in the dogs.",
  castOff: "Cast off from the last pile first.",
  stands: "This one stands on the ground already. Now the hammer.",
  over: "Every pile of this job is driven.",
  noneSlung: "There is no pile alongside. They lie in the boom, off the starboard side.",
  madeFast: "All four lines are fast, and hold each other. Throw the turns off one that is in the way first: click its bitts.",
  notFast: "Make the scow fast first, or the pile stands where it likes.",
  offStake: "The leads do not stand over the stake. Bring her to the red flag.",
  noCan: "Oil goes in here. The can is on the shelf in the shelter.",
  noRing: "An iron ring goes on here. They lie at the starboard bow.",
  notYou: "The rungs are for the hands. They take a ring aloft for you, if you bring one.",
  unknown: "That does nothing.",
};
export const wrecks = {
  plug: ["The plug has melted", "The water fell below the tubes. The soft plug melted, as it was made to, and the steam has put out the fire. It saved the boiler, and everybody near it."],
  line: ["The hammer line has parted", "The hammer went up against the head block, and the engine went on pulling. Let go of the friction before it is so high. A new line has to be rove."],
  head: ["A cylinder head has gone", "Water stood in the cylinder, and it does not give way. The piston drove it through the iron. Open the drain cocks before the engine starts, and shut them only when they blow dry."],
};

// What one reads off a thing, or sees of it, in a word or two.
export function state(d, id) {
  const { boiler, ctl, engine } = d, { fire, water } = boiler;
  if (id === "gauge") return `${round(boiler.pressure / psi)} pounds`;
  if (id === "glass") return water <= 0 ? "no water in sight" : water > 1 ? "full to the top" : water > 0.72 ? "high" : water > 0.42 ? "about half" : water > 0.18 ? "low" : "very low";
  if (id === "door") return `${ctl.door ? "open" : "shut"}, ${!fire.lit ? (fire.wood ? "wood laid" : "no fire") : fire.fuel + fire.wood < 0.18 ? "fire going out" : fire.fuel + fire.wood < 0.42 ? "fire low" : fire.fuel < 0.95 ? "fire bright" : "fire heaped"}`;
  if (id === "throttle") return ctl.throttle < 0.02 ? "shut" : `${round(ctl.throttle * 100)}%`;
  if (id === "cocks" && ctl.cocks && ctl.main) return engine.wet > 0.05 ? "open, blowing water" : "open, blowing dry";
  if (id.startsWith("cup")) { const x = engine.cups[+id[3]]; return x < 0.15 ? "dry" : x < 0.6 ? "half full" : "full"; }
  const line = LINES.find((q) => q === id || tug(q) === id);
  if (line) {
    const { out, pull } = d.moor.lines[line], pounds = round(pull / 4.448 / 10) * 10, way = d.goes(line);
    return `${way > 0 ? "coming in" : way < 0 ? "loose" : "fast"}, ${feet(out)} feet out, ${pounds < 10 ? "slack" : `${pounds.toLocaleString("en-US")} pounds on it`}`;
  }
  if (id === "take" || id === "butt") return `${d.slung} of ${ROOM} alongside`;
  return null;
}
// What anybody aboard would shout, whether one wants a guide or not.
export function warning(d) {
  const { boiler, ctl, hammer: h, pile: q, engine } = d;
  if (ctl.friction && h.z > hammer.top - 0.35) return "High enough! Let go!";
  if (boiler.fire.lit && boiler.water < 0.1) return "The water is nearly out of the glass! Pump, or the plug melts!";
  if (engine.knock > 0.2) return "She is knocking! There is water in the cylinders. Shut the throttle, or open the cocks!";
  if (engine.oil < 0.08 && engine.turns > 0.4) return "She squeals. The oil cups are dry.";
  const tight = LINES.find((id) => d.moor.lines[id].pull > 0.75 * SLIPS);
  if (tight) return `The ${lines[tight].name} sings! Throw off its turns!`;
  if (q && !q.passed && !q.split && q.hurt > 0.75) return "The head is broomed badly. Shorter falls, or it splits.";
  return "";
}
// How a blow was, as the foreman calls it out.
export function called({ fall, set }, { good, blows }) {
  if (fall < rule.fall && blows > 3 && set < 0.06) return `${feet(fall)} feet of fall. It counts for the test from ${feet(rule.fall)}.`;
  return `${feet(fall)} feet, and down ${inches(set)} ${set > 0.0254 * 1.1 ? "inches" : "inch"}.${good === 1 ? " One more like that!" : ""}`;
}

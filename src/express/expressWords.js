import { MPH, psi, YARD } from "../engines/engines.js";
// What there is to say on the engine. No state of its own.
const { abs, max, min, round } = Math;
export const mph = (v) => `${round(abs(v) * MPH)} mph`;
export const pounds = (kPa) => `${round(kPa / psi)} pounds`;
export const yards = (m) => { const n = abs(m) / YARD; return n > 900 ? `${(n / 1760).toFixed(1)} miles` : `${round(n / 10) * 10} yards`; };
const share = (x) => `${round(min(1, max(0, x)) * 100)}%`;
// How a thing stands, for the tip at the hand.
export function state(d, id) {
  const { ctl, fire, air } = d;
  switch (id) {
    case "glass": case "tryCocks": { const x = d.level; return x < 0.02 ? "no water in sight" : x > 1 ? "full to the top" : `${share(x)} full`; }
    case "gauge": return d.pressure < psi ? `no steam, and water at ${round(d.boiler.t * 1.8 + 32)} °F` : pounds(d.pressure);
    case "door": return `${ctl.door ? "open" : "shut"}, ${fire.lit ? `fire ${share(fire.fuel)}` : fire.wood ? "wood laid" : "no fire"}`;
    case "air": return `${pounds(air.pipe)} in the train pipe, ${round(air.main / psi)} in the reservoir`;
    case "valve": return ctl.valve < 0.04 ? "released" : `${share(ctl.valve)} on`;
    case "throttle": return ctl.throttle < 0.01 ? "shut" : `${share(ctl.throttle)} open`;
    case "reverse": return abs(ctl.reverse) < 0.05 ? "in the middle" : `${abs(ctl.reverse) > 0.95 ? "full" : share(abs(ctl.reverse))} ${ctl.reverse > 0 ? "forward" : "back"}`;
    case "cap": return d.fireman ? "on the fireman’s head" : "on its hook";
    case "feed0": case "feed1": return ctl.feeds[+id[4]] ? "open" : "shut";
    case "cup0": case "cup1": case "cup2": case "cup3": { const x = d.oil[+id[3]]; return x < 0.12 ? "dry" : `${share(x)} full`; }
    default: return null;
  }
}
// Why something does not work.
export const refusals = {
  unknown: "That does nothing just now.",
  wrecked: "She will not go any more.",
  underWay: "Not while she runs.",
  burns: "The fire burns already.",
  laid: "There is wood enough in there.",
  noWood: "Coal does not catch by itself. It wants wood under it, and a match.",
  unlit: "Light the wood first.",
  lowGlass: "Not over a dry boiler. The crown sheet would burn.",
  doorShut: "Open the fire door first.",
  noCoal: "The tender is empty.",
  choked: "The grate is full. More would choke the fire.",
  oiled: "That cup is full.",
  noCan: "This wants the oil can.",
  noFire: "Hours are no use to a boiler without a fire.",
  thinFire: "The fire would burn out meanwhile. Put on some more coal, and the hours can go by.",
  hasSteam: "She has steam enough.",
  noSteam: "There is no steam for that yet.",
  noGround: "There is nothing to stand on out there.",
  handBrake: "The hand brake is still wound tight.",
};
export const wrecks = {
  head: ["She has knocked out a cylinder head", "There was water in the cylinder, and water does not give way. Open the cocks before you start her."],
  track: ["She has left the rails", "That was too fast for the curve. The bends beside the depot want less than fifteen miles an hour."],
  block: ["She ran into the end of the road", "Shut the throttle in good time, and put the air on."],
  plug: ["The soft plug has melted", "The water fell below the crown of the firebox. The plug let go, and put out the fire before anything worse happened."],
};
// What needs saying at once, or "".
export function warning(d) {
  const { ctl, fire } = d;
  if (d.wrecked) return "";
  if (d.water < 0.12 && fire.lit) return "The water is nearly out of the glass. Open an injector!";
  if (d.knocking) return "Water in the cylinders! Open the cocks.";
  if (d.slipping && ctl.throttle > 0.1) return "She slips. Ease the throttle, or give her sand.";
  if (d.lean > d.spec.tip * 0.72) return "Too fast for this curve!";
  if (ctl.hand && ctl.throttle > 0.1) return refusals.handBrake;
  if (ctl.throttle > 0.1 && ctl.valve > 0.1) return "The air is on, and she pulls against it.";
  if (d.water > 1.05 && ctl.throttle > 0.1) return "The boiler is too full. She carries water over.";
  if (d.hot > 0.4) return "Something runs hot. A cup is dry.";
  return "";
}

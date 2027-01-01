import { psi } from "../power/powerBoilerSim.js";
import { feeders } from "./lightControls.js";
import { RATED, wires } from "./lightElectric.js";
// What is said in the first station: why something cannot be done, what broke, what
// one sees of a thing, and what somebody calls out. As in power/powerWords.js.
const { max, min, round } = Math;
export const refusals = {
  shut: "Open the fire door first.",
  choked: "The grate is heaped. Let it burn down first.",
  clean: "It is clean. There is nothing to take off.",
  oiled: "The cups are full. They can hold no more.",
  stands: "The dynamo has to turn while you hold the sandpaper to it.",
  away: "The boy is out with the basket already.",
  burning: "The fire burns already.",
  noWood: "Lay wood first. Coal does not catch from a match.",
  empty: "You have nothing for the fire in your hands.",
  noCan: "The oil can stands on the bench at the back.",
  whole: "Every lamp on the wires is whole.",
};
export const wrecks = {
  head: ["The cylinder head is knocked out", "There was water in the cylinder. Steam gives way when the piston comes, and water does not, and in so quick an engine there is no time to notice. Open the cocks before every start from cold, warm the engine with a little steam, and leave them open until dry steam blows from them."],
  bearing: ["A bearing has seized", "The cups ran dry. At nearly three hundred turns a minute the metal ran within a minute, and the shaft stands. Go round with the oil can before a cup is empty."],
  wheel: ["The fly wheel has burst", "The engine ran away, and cast iron holds only so much speed. Shut the stop valve as soon as an engine races."],
  crown: ["The boiler is burnt", "The water fell below the tubes while the fire was hot. Iron with fire on one side and no water on the other turns red and gives way. Never let the water out of sight in the glass."],
  armature: ["An armature is burnt out", `The dynamo carried more than its ${RATED} amperes, or it sparked, for too long. The varnish went first, then the cotton, then the copper. A new one has to come from New York, and the town goes back to its oil lamps.`],
};

// What is dangerous, wherever one stands.
export function alarm(w) {
  const { boiler: b, engine: e, crew } = w;
  if (w.wrecked) return "";
  if (!crew.fire && b.water < 0.14 && b.fire > 0.2) return "The boiler is nearly dry! Open the injector.";
  if (!crew.engine && e.knocking) return "The engine is knocking! There is water in the cylinder. Open the cocks.";
  if (!crew.engine && e.ratio > 1.15) return "She runs away! Shut the stop valve.";
  if (w.volts > 118 && !crew.board) return `${round(w.volts)} volts! The lamps burn out. Turn the regulators back.`;
  return "";
}
export function events(works, type, d) {
  const mine = (id) => !works.crew[id];
  return {
    steamOn: mine("fire") && "The pipe cracks and ticks as it takes the steam.",
    jetOff: mine("fire") && works.ctl.feed > 0.12 && "The injector has let go of the water. It wants 25 pounds of steam.",
    pop: "The safety valve lifts.",
    onBars: `Dynamo No. ${d} is on the bars.`,
    surge: `A heavy surge! No. ${d} went on with the wrong volts.`,
    melted: `The lead in the safety catch of No. ${d} has melted. The boy puts in a new one.`,
    hot: `A bearing of dynamo No. ${d} is hot.`,
    burnt: `Lamps burn out on the wire to ${feeders.find((q) => q.id === d)?.short ?? "the shed"}.`,
    lit: "It catches, and the wood begins to crackle.",
    renewed: "The boy is back. All lamps are whole.",
  }[type] || "";
}
// What one sees of a thing, or null.
export function state(w, id) {
  const { boiler: b, engine: e, volts, machines, ctl, mains, crew } = w, m = machines[+id.at(-1) - 1];
  if (id === "gauge") return `${round(b.pressure / psi)} pounds`;
  if (id === "glass") return b.water < 0.05 ? "empty!" : b.water > 0.97 ? "full to the top" : `${round(b.water * 100)}% full`;
  if (id === "feed") return ctl.feed < 0.03 ? "shut" : `${round(ctl.feed * 100)}% open${w.jet > 0.5 ? "" : ", but it does not draw"}`;
  if (id === "throttle") return ctl.throttle < 0.01 ? "shut" : ctl.throttle > 0.99 ? "wide open" : `${round(ctl.throttle * 100)}% open`;
  if (id === "bar") return e.turns * 60 < 1 ? (e.onCentre ? "stands on its dead centre" : "stands") : `${round(e.turns * 60)} turns a minute`;
  if (id === "cups") return `${round(e.oil * 100)}% full`;
  if (id === "coal") return `${round(min(1, b.coal) * 100)}% of the grate is covered`;
  if (id === "wood" || id === "match") return w.lit ? "the fire burns already" : "";
  if (id.startsWith("cup")) return `${round(m.oil * 100)}% full`;
  if (id.startsWith("bearing")) return m.hot > 0.5 ? "hot! You take your hand away" : m.hot > 0.12 ? "warm" : "cool";
  if (id.startsWith("brushes")) return m.spark > 0.12 ? "sparks" : "no sparks";
  if (id.startsWith("sand")) return m.black > 0.4 ? "black" : m.black > 0.06 ? "a little dull" : "bright";
  if (id.startsWith("field")) return m.burnt ? "burnt out" : `${round(m.volts)} volts`;
  if (id.startsWith("main") && ctl[id]) return `on, ${m.amps < -3 ? "and it runs backward as a motor" : `${round(max(0, m.amps))} amperes`}`;
  if (id === "volts") return volts > 5 ? `${round(volts)} volts` : `the bars are dead, and the dynamos make ${machines.map((x) => round(x.volts)).join(" and ")} volts`;
  if (id === "ammeter") return `${machines.map((x) => round(max(0, x.amps))).join(" and ")} amperes`;
  if (id === "tube") return w.all ? "the neighborhood has light" : "the neighborhood is dark";
  if (id === "renew") return mains.renewing > 0 ? "the boy is out with them" : wires.some((k) => mains.wires[k].dead > 0.01) ? "some are wanted" : "none are wanted";
  if (id.startsWith("tag-")) return crew[id.slice(4)] ? "at work" : "resting";
  const x = mains.wires[id.replace("roof-", "")];
  return x ? (!ctl[id.replace("roof-", "")] ? "off" : volts < 20 ? "on, but there is no current" : `on, ${round(x.lamps * (1 - x.dead))} lamps${x.v < 0.92 ? ", red" : x.v > 1.05 ? ", too bright" : ""}`) : null;
}

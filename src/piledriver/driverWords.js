import { psi } from "../mill/millEngine.js";
import { foot, inch } from "../mill/millPlan.js";
import { hammer, stakes, stations } from "./driverPlan.js";
import { ROOM, rule } from "./driverWorks.js";
// What is said on the pile driver: why something cannot be done, what broke, and what comes next.
const { abs, hypot, max, round } = Math;
const feet = (m) => round(m / foot);
const eighths = ["", "⅛", "¼", "⅜", "½", "⅝", "¾", "⅞"];
// As a foreman reads his rule: in eighths, and a long way in whole inches.
export const inches = (m) => {
  const n = round((m / inch) * 8);
  return n < 1 ? "0" : n >= 80 ? `${round(n / 8)}` : `${Math.floor(n / 8) || ""}${eighths[n % 8]}`;
};

export const refusals = {
  wrecked: "Not before the damage is mended.",
  choked: "The grate is heaped. Let it burn down first.",
  pileIn: "There is a pile in the leads. Drive it home first.",
  hammerLow: "The hammer is down. Hoist it into the dogs first. (2, Space, G)",
  noBoom: "The piles lie in the boom, off the starboard side. Haul over to it first. (→)",
  underWay: "Let her come to a stop first. (B)",
  coming: "One is on the hook already.",
  slungFull: "Four hang alongside. That is all there is room for.",
  enough: "That is as many as the job still needs.",
  noSteam: "The winch hardly turns. Give the engine steam. (2, ↑)",
  noPile: "There is no pile in the leads.",
  ringOn: "The ring is on already.",
  doneWith: "This one has had its last blow.",
  noRoom: "The hammer sits on the head. Hoist it first. (2, Space)",
  nothingUnder: "There is nothing under the hammer yet. Leave it in the dogs.",
  castOff: "Cast off from the last pile first. (B)",
  stands: "This one stands on the ground already. Now the hammer. (2)",
  over: "Every pile of this job is driven.",
  noneSlung: "There is no pile alongside. The boom is off the starboard side. (→, L)",
  madeFast: "She lies fast. Cast off first. (B)",
  notFast: "Make the scow fast first, or the pile stands where it likes. (B)",
  offStake: "The leads do not stand over the stake. Haul to the red flag. (← → ↑ ↓)",
  unknown: "That does nothing.",
};
export const wrecks = {
  plug: ["The plug has melted", "The water fell below the tubes. The soft plug melted, as it was made to, and the steam has put out the fire. It saved the boiler, and everybody near it."],
  line: ["The hammer line has parted", "The hammer went up against the head block, and the engine went on pulling. Let go of the friction before it is so high. A new line has to be rove."],
};

export function readings(d, id) {
  const { boiler, hammer: h, pile: q } = d, steam = ["Steam, lb", round(boiler.pressure / psi)];
  const fire = boiler.fire.fuel < 0.18 ? "going out" : boiler.fire.fuel < 0.42 ? "low" : boiler.fire.fuel < 0.95 ? "bright" : "heaped";
  if (id === "fire") return [steam, ["Water", boiler.water <= 0 ? "out of sight" : boiler.water > 1 ? "over the glass" : `${round(boiler.water * 100)}%`], ["Fire", fire]];
  const over = d.head === null ? null : max(0, h.z - d.head);
  const last = !q?.blows ? "none yet" : `${inches(q.set)} in`;
  if (id === "deck") return [steam, ["Hammer", h.held ? "in the dogs" : "loose"], ["Blows", q?.blows ?? "—"], ["Piles driven", `${d.done} of ${stakes.length}`]];
  if (id === "engine") return [steam, ["Hammer over it", h.held ? "in the dogs" : over === null ? "up" : `${feet(over)} ft`],
    ["Blows", q?.blows ?? "—"], ["Last blow", last], ["In ground", q?.stands ? `${feet(max(0, q.d))} ft` : "—"]];
  const [e, n] = d.miss, way = (m, a, b) => abs(m) < 0.15 ? "" : `${m > 0 ? a : b} ${feet(abs(m)) || "½"} ft`;
  return [["The flag", d.over ? "none left" : [way(e, "↑", "↓"), way(n, "←", "→")].filter(Boolean).join(" ") || "in the leads"],
    ["Alongside", `${d.slung} of ${ROOM}`], ["Lines", d.ctl.fast ? "fast" : hypot(d.vx, d.vy) < 0.05 ? "slack" : `${(hypot(d.vx, d.vy) / foot).toFixed(1)} ft/s`],
    ["Piles driven", `${d.done} of ${stakes.length}`]];
}

// What to do next, with the key for it. at is the place where one stands.
export function advice(d, at) {
  const { boiler, ctl, crew, hammer: h, pile: q, engine } = d, place = (id) => stations.findIndex((s) => s.id === id) + 1;
  // The way to a place, and the keys for something there, with the way if one is elsewhere.
  const go = (id) => (at === id ? "" : ` (${place(id)})`), keyed = (id, keys) => `(${at === id ? "" : `${place(id)}, `}${keys})`;
  const mine = (id) => !crew[id];
  if (boiler.water < 0.2 && mine("fire")) return `The water is low. Start the feed pump. ${keyed("fire", "I")}`;
  if (boiler.fire.fuel < 0.25 && mine("fire")) return `The fire is going out. Put on coal. ${keyed("fire", "F")}`;
  if (at === "engine" && ctl.friction && h.z > hammer.top - 0.5) return "High enough! Let go. (Space)";
  if (at === "fire") {
    if (crew.fire) return "The fireman has the boiler. Touch a lever, and it is yours.";
    if (boiler.popped) return "The valve is blowing good steam away. Shut the damper. (K)";
    if (!ctl.damper && boiler.pressure < 75 * psi) return "Open the damper, and the steam comes up again. (K)";
    if (boiler.water > 0.9 && ctl.feed) return "That is water enough. Stop the pump. (I)";
    if (boiler.water < 0.4 && !ctl.feed) return "Start the pump while there is steam to spare. (I)";
    if (boiler.fire.fuel < 0.45) return "Another shovelful before it burns down. (F)";
    return "";
  }
  if (q?.split) return h.held ? `Cast off from the split pile. The crew saws it off under water, and you drive another beside it. ${keyed("lines", "B")}` : `Hoist the hammer into the dogs. ${keyed("engine", "G, Space")}`;
  if (q?.passed) {
    if (!h.held) return mine("engine") ? `That pile will do. Hoist the hammer into the dogs. (${at === "engine" ? (ctl.dogs ? "Space" : "G, Space") : "2, G, Space"})` : "That pile will do. The engineer hoists the hammer out of the way.";
    if (!mine("lines")) return "";
    return at === "lines" ? "Cast off from the pile, and haul astern out of the leads. (B, ↓)" : "Cast off and go on to the next one. (3, B)";
  }
  if (d.driving) {
    if (!q.ring && mine("lines") && q.hurt < 0.9) return d.clear ? `Put the ring on its head, or it will split. ${keyed("lines", "R")}` : "";
    if (!mine("engine")) return "";
    if (at !== "engine") return `The pile stands. Now the hammer.${go("engine")}`;
    if (q.hurt > 0.75) return "The head is broomed badly. Shorter falls, or it splits.";
    if (ctl.dogs && h.held) return "Draw the dogs, and the hammer goes down on the pile. (G)";
    if (ctl.throttle < 0.4) return "Open the throttle. (↑)";
    if (ctl.dogs && !h.held) return "The dogs are set. They would catch the hammer. (G)";
    if (!q.blows || engine.turns < 0.5) return "Hold the friction until the hammer is ten feet up, and let go. (Space)";
    if (q.fall < rule.fall) return "Higher. A blow counts for the test from nine feet. (Space)";
    if (q.good === 1) return "It hardly moves. One more like that, and it will do.";
    return "";
  }
  if (q) return q.stands || !mine("lines") ? "" : `Hold the pile line until it stands upright. ${keyed("lines", "O")}`;
  if (d.over) return "Every pile is driven. The scow has done its work here.";
  if (!mine("lines")) return at === "engine" && mine("engine") && ctl.throttle < 0.3 ? "The foreman wants the winch. Open the throttle. (↑)" : "";
  if (!h.held) return `The hammer has to hang in the dogs before she moves.${go("engine")}`;
  if (at !== "lines") return `Now the lines and the next pile.${go("lines")}`;
  const need = d.slung < 1 || d.atBoom && d.slung < Math.min(ROOM, stakes.length - d.done);
  if (d.load > 0) return "A pile is on the hook.";
  if (need && d.atBoom) return d.pulls < 0.35 ? refusals.noSteam : `Take on a pile. ${d.slung ? `${d.slung} of ${ROOM} hang alongside.` : ""} (L)`;
  if (ctl.fast && (need || !d.onStake)) return need ? "No pile is left alongside. Cast off, and haul over to the boom. (B, ↓, →)" : "Cast off, and haul to the red flag. (B)";
  if (need) return "The piles lie in the boom, to starboard. (→)";
  if (!d.onStake) { const [e, n] = d.miss; return `Bring the leads over the red flag. (${[abs(n) > 0.3 && (n > 0 ? "←" : "→"), abs(e) > 0.3 && (e > 0 ? "↑" : "↓")].filter(Boolean).join(" ")})`; }
  if (!ctl.fast) return "The flag is in the leads. Make fast. (B)";
  return `Hoist a pile. Hold the line until it stands. (O)`;
}

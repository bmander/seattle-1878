import { controlsAt, thicknesses } from "./millControls.js";
import { psi } from "./millEngine.js";
import { foot, inch } from "./millPlan.js";
import { breadth, clear, DOG, sawn, thickness } from "./sawing.js";
import { clean, suits, wantedThick } from "./uses.js";
// What is said in the mill: why something cannot be done, what broke, and what to do next.
const { abs, floor, max, min, round } = Math;

// The answers of Mill.act, by their codes.
export const refusals = {
  wrecked: "Not before the damage is mended.",
  shut: "Open the fire door first.",
  noFuel: "There are no slabs left. The saws have to make some.",
  choked: "The grate is heaped. Let it burn down first.",
  oiled: "She has all the oil she can hold.",
  atFoot: "There is a log at the foot of the slip already.",
  onChains: "The last log is still on the chains.",
  deckFull: "The deck holds no more. The sawyer has to take one first.",
  noLogs: "No log is near enough. More will drift in.",
  hooked: "The log is on the hooks. Throw the haul lever.",
  noLog: "There is no log at the foot of the slip.",
  coming: "Wait, it is still on its way.",
  occupied: "There is a log on the carriage.",
  notHome: "The carriage has to stand at home, at the west end.",
  noDeck: "No log is lying at the stop.",
  rolling: "The log has not come down to the stop yet.",
  dogsIn: "Draw the dogs first.",
  knees: "The knees are too far forward. There is no room for the log.",
  inCut: "The log is half sawn. Finish the cut.",
  atSaw: "Not beside the saw. Run the carriage back first.",
  reach: "The knees can go no farther.",
  turning: "Wait until the log lies still.",
  noLogOn: "There is no log on the carriage.",
  moving: "Stop the carriage first.",
  busy: "There is a board in the edger.",
  noBoard: "There is no board here.",
  still: "Nothing turns here. The finishing engine has to run.",
  ahead: "The rolls ahead are not clear.",
  setting: "Wait until the saw has moved to its mark.",
  narrow: "The board is not so wide.",
  leftovers: "There is no more room behind the edger. Send back what lies there, or scrap it.",
  nothingLeft: "Nothing is left over behind the edger.",
  tableFull: "There is no room before the edger yet.",
  sawOut: "Let the saw swing back first.",
  underSaw: "The board lies ready. Pull the saw across.",
  short: "The board is not so long.",
  full: "The off-bearers have no more room. Wait a little.",
  unknown: "That does nothing.",
};

export const wrecks = {
  plug: ["The plug has melted", "The water fell below the flues. The soft plug melted, as it was made to, and the steam has put out the fire. It saved the boiler, and everybody near it."],
  head: ["A cylinder head is gone", "Water does not squeeze. It gathered in the cold cylinder and the piston drove it through the cover. Open the cylinder cocks before you start, and leave them open until dry steam blows."],
  wheel: ["The fly wheel has burst", "Without the governor the engine ran away. Cast iron holds only so much, and then the rim flies apart. Shut the stop valve as soon as an engine races, and never run without the governor."],
  teeth: ["The saw has lost its teeth", "The knees stood too close, and the saw ran into the dogs. Look at what the knees still keep before you cut. Less than two inches is iron."],
};

// The key for a control, as it is written behind a sentence.
const keys = {};
for (const id of ["fire", "engine", "finish", "logs", "saw", "edger", "trim"]) for (const c of controlsAt(id)) keys[c.id] = c.keys;
const by = (id, k = 0) => `(${keys[id][k]})`, held = (id) => `(hold ${keys[id][0]})`;
const more = (id) => by(id, 0), less = (id) => by(id, 1), either = (id) => `(${keys[id].join(" ")})`;
const inches = (m) => { const v = round((m / inch) * 4) / 4; return `${v} in`; };
const size = (o) => `${o.thick} by ${o.wide}`;
const list = (all) => (all.length > 1 ? `${all.slice(0, -1).join(", ")} and ${all.at(-1)}` : `${all[0]}`);
// For whom a piece is, as a gauge shows it.
const whom = (q) => (q ? `${q.thick} x ${q.wide} x ${q.long}, ${q.have} of ${q.want}` : "for the stock");

export function advice(mill, station) {
  return mill.wrecked ? "" : says[station]?.(mill) ?? "";
}
function starting(engine, ctl, [throttle, cocks, bar]) {
  if (engine.knocking) return `It is knocking! There is water in the cylinder. Open the cocks. ${by(cocks)}`;
  if (engine.ratio < 0.05) {
    if (engine.onCentre || (engine.off < 0.3 && ctl[throttle] < 0.02)) return `The crank stands on its dead centre. Turn the wheel by hand until it is off. ${held(bar)}`;
    if (!ctl[cocks] && engine.condensate > 0.15) return `Open the cylinder cocks, to let the water out. ${by(cocks)}`;
    if (ctl[throttle] < 0.1) return `Now crack the stop valve, and let the cylinder warm. ${more(throttle)}`;
    return "";
  }
  if (ctl[cocks] && engine.condensate < 0.08) return `Dry steam at the cocks. Shut them. ${by(cocks)}`;
  if (ctl[cocks]) return "Let it turn slowly until the water is out.";
  return null;
}
const waits = (mill) => (mill.main.ratio < 0.3 ? "The saw stands. The main engine has to be started." : mill.ctl.belt ? "Wait until the saw has its speed." : "The saw stands. The main belt is on the loose pulley.");

const says = {
  fire({ boiler, ctl, main }) {
    const p = boiler.pressure / psi, { water, fire } = boiler;
    if (water < 0.15) return ctl.feed ? "The water is very low. Keep the pump going." : `The water is almost out of the glass. Start the pump at once. ${by("feed")}`;
    if (water > 0.95) return ctl.feed ? `The glass is full. Stop the pump. ${by("feed")}` : "";
    if (water < 0.35 && !ctl.feed) return `The water is getting low. Start the feed pump. ${by("feed")}`;
    if (fire.fuel < 0.55 && boiler.pile < 10) return refusals.noFuel;
    if (ctl.door) return fire.fuel < 0.9 && fire.green < 0.2 ? `Put on an armful of slabs. ${by("fuel")}` : `Shut the door. The cold air costs steam. ${by("door")}`;
    if (boiler.popped) return ctl.damper ? `The safety valve is blowing. Shut the damper, and save the steam. ${by("damper")}` : "The safety valve blows off what is too much.";
    if (!ctl.damper && p < 75) return `The fire needs air. Open the damper. ${by("damper")}`;
    if (fire.fuel < 0.6) return `The fire is burning thin. Open the door and feed it. ${by("door")}`;
    if (water > 0.72 && ctl.feed) return `That is water enough. Stop the pump. ${by("feed")}`;
    if (p < 45) return "The steam is low. A thin, bright fire makes it fastest.";
    return main.omega > 0.5 ? "" : "Steam is up. The engines can be started.";
  },
  engine(mill) {
    const { main, ctl, boiler, shaft, carriage, saws } = mill;
    if (main.ratio > 1.35) return `The engine is running away! Shut the stop valve. ${less("throttle")}`;
    if (boiler.pressure < 25 * psi && main.ratio < 0.5) return "There is not enough steam to start with. See to the fire.";
    if (main.ratio < 0.05 && ctl.belt && !ctl.throttle) return `Throw the belt off, so that the engine starts light. ${by("belt")}`;
    const start = starting(main, ctl, ["throttle", "cocks", "bar"]);
    if (start !== null) return start;
    if (!ctl.governor) return `Put the governor on, before the engine races. ${by("governor")}`;
    if (main.oil < 0.25) return main.hot > 0.3 ? `The bearings are hot. Oil them now. ${by("oil")}` : `The oil is running low. Go round with the can. ${by("oil")}`;
    if (carriage.stuck && ctl.belt) return "The saw is stuck in a log, and the belt slips. The sawyer has to back out.";
    if (!ctl.belt && ctl.throttle > 0.4 && main.ratio > 0.8) return `The engine has its speed. Throw the belt on. ${by("belt")}`;
    if (ctl.throttle < 0.7) return `Open the stop valve all the way. The governor does the rest. ${more("throttle")}`;
    if (shaft.slip > 0.15) return "The belt slips until the saw has come up.";
    if (saws.cutting > 0.4 && main.ratio < 0.85) return "The cut is heavier than the engine likes. The sawyer has to ease off.";
    return "";
  },
  finish(mill) {
    const { small, ctl, boiler } = mill;
    if (boiler.pressure < 25 * psi && small.ratio < 0.5) return "There is not enough steam to start with. See to the fire.";
    const start = starting(small, ctl, ["throttle2", "cocks2", "bar2"]);
    if (start !== null) return start;
    return ctl.throttle2 < 0.7 ? `Open the stop valve all the way. The governor does the rest. ${more("throttle2")}` : "";
  },
  logs(mill) {
    const { ctl, saws, yard } = mill, { hooked } = yard.slip;
    if (hooked && saws.ratio < 0.3) return "The chains stand. They run only with the main engine and its belt.";
    if (hooked) return ctl.haul ? (yard.deck.length > 3 ? "The deck is full. The log waits on the chains." : "") : `Now throw the haul lever. ${by("haul")}`;
    if (ctl.haul) return `The log is up. Stop the chains. ${by("haul")}`;
    if (yard.foot) return yard.foot.ready ? `Hook the log to the chains. ${by("hook")}` : "Here it comes. Wait until it lies at the foot.";
    return yard.deck.length > 2 ? "Three logs are waiting on the deck. That is enough." : `Bring in the next log with the pike pole. ${by("pick")}`;
  },
  saw(mill) {
    const { carriage: c, saws, ctl, yard } = mill, t = c.log, wanted = wantedThick(mill.needs());
    if (c.stuck) return `The saw is stuck in the cut. Pull the lever back to free it. ${less("carriage")}`;
    if (saws.ratio < 0.6 && !t?.split) return waits(mill);
    if (c.coming || c.turning) return "";
    if (saws.heat > 0.6) return "The saw is hot, and it wobbles. Feed it slower and let it cool.";
    if (t?.split) {
      if (saws.ratio < 0.86) return `The saw is losing its speed. Ease the lever. ${less("carriage")}`;
      return ctl.carriage < 0.05 ? `Go on with the cut. ${more("carriage")}` : "";
    }
    if (!t) {
      if (!c.home) return `Run the carriage home. ${less("carriage")}`;
      const next = yard.deck[0];
      if (!next || next === yard.slip.hooked) return "No log lies on the deck. One has to come up from the bay.";
      if (ctl.dogs) return `Draw the dogs before a log comes aboard. ${by("dogs")}`;
      if (c.knee > yard.room(next)) return `Draw the knees back, to make room for the log. ${held("back")}`;
      return `Let the first log roll over. ${by("load")}`;
    }
    const { thick, wide, least, upper, bark } = yard.offer(), N = sawn(t, 1, 0), both = N && sawn(t, -1, 0), deep = breadth(t);
    const last = both && (deep < (ctl.thick + 1) * inch || deep < 0.11);
    if (last && thick <= 0.002) return yard.clearEast ? `That is all of this log. Let the dogs go, and the off-bearers take it. ${by("dogs")}` : `Only one piece is left. Run it out past the saw. ${more("carriage")}`;
    if (!yard.clearWest) return `Run the carriage back, until the log is clear of the saw. ${less("carriage")}`;
    if (thick <= 0.002) {
      if (N && !both && deep < 1.25 * t.r) return ctl.dogs ? `Turn the log now, so that the flat side lies on the blocks. Draw the dogs. ${by("dogs")}` : `Turn it over with the cant hook. ${by("turn")}`;
      if (N && wanted.length && !wanted.includes(ctl.thick) && thicknesses.includes(wanted[0])) return `Nobody has ordered ${ctl.thick} inches. Wanted are ${list(wanted)}. Turn the gauge, or saw it for the stock. ${either("thick")}`;
      return `Set the log over for the next cut. ${by("set")}`;
    }
    if (yard.full) return refusals.full;
    if (least < DOG) return `The knees stand in the way of the saw. Draw them back. ${held("back")}`;
    if (!ctl.dogs) return `Drive in the dogs, or the log will roll. ${by("dogs")}`;
    if (bark && thick > 5 * inch) return `That is a thick slab, and good wood. Draw the knees back a little. ${held("back")}`;
    if (upper && !saws.both) return ctl.upper ? "Wait until the upper saw has its speed." : `The cut is ${round(wide / inch)} inches deep. The lower saw cannot reach so far. Start the upper one. ${by("upper")}`;
    return ctl.carriage > 0.05 ? "" : `Push the lever forward, and not too far. ${more("carriage")}`;
  },
  edger(mill) {
    const { yard, line, ctl } = mill, t = yard.table[0], o = yard.left;
    if (line.ratio < 0.5) return refusals.still;
    if (o) {
      const q = mill.fits(o, 2), [, room] = mill.measure(o);
      return q ? `${floor(room)} inches are left over, enough for ${size(q)}. Send the piece back ${by("again")}, or scrap it ${by("scrap")}.` : `${floor(room)} inches are left over, and no order wants them. Scrap the piece ${by("scrap")}, or send it back for the stock ${by("again")}.`;
    }
    if (yard.edgers.busy) return "";
    if (!t) return "No board is waiting. The next one comes from the saw.";
    if (!t.settled) return "";
    const [a, b, thick] = clear(t.poly), room = floor((b - a) / inch + 0.3);
    if (t.plain) return "This one is square already, and as wide as it should be. It goes straight on.";
    if (!yard.gap(t)) return refusals.ahead;
    const { q: fits } = mill.ripping(t);
    if (fits && ctl.width !== fits.wide) return `There are ${room} inches without bark. ${size(fits)} is wanted. ${either("width")}`;
    if (ctl.width > room) return `Only ${room} inches of it are without bark. Set the saws closer. ${either("width")}`;
    if (!fits && ctl.width <= room - 3) return `There are ${room} inches without bark. Set the saws wider. ${either("width")}`;
    return `Drop the feed rolls on the board. ${by("edge")}`;
  },
  trim(mill) {
    const { yard, line, ctl } = mill, t = yard.trimming;
    if (line.ratio < 0.5) return refusals.still;
    if (!t) return "No board is waiting. The next one comes from the edger.";
    if (!t.rests || yard.swing.out > 0.03) return "";
    if (t.stage === "square") return `Square the end. Pull the saw across. ${by("pull")}`;
    if (t.stage === "length") return `Now cut it to length. ${by("pull")}`;
    if (!t.squared) return `Run the board on to the saw. ${by("run")}`;
    const have = t.long / foot + 0.03, whole = 2 * floor(have / 2), order = t.wany ? null : mill.fits(t.wide ? t : { ...t, wide: floor(breadth(t) / inch + 0.15) }, 0);
    if (order?.dressed && !ctl.dress) return `This size is wanted dressed. Send it through the planer. ${by("dress")}`;
    if (order && !order.dressed && ctl.dress) return `This size is wanted rough. Let it pass by the planer. ${by("dress")}`;
    if (order && ctl.length !== order.long) return `${size(order)} is wanted ${order.long} feet long. Move the stop. ${either("length")}`;
    if (ctl.length > have) return `The board is only ${whole} feet long. Move the stop. ${either("length")}`;
    if (!order && ctl.length < whole && whole - ctl.length < 8) return `The board makes ${whole} feet. Move the stop. ${either("length")}`;
    return `Run the board on to the stop. ${by("run")}`;
  },
};

// Three or four gauges for the head of the panel.
export function readings(mill, station) {
  const { boiler, main, small, saws, yard, ctl } = mill;
  const steam = ["Steam", `${round(boiler.pressure / psi)} lb`];
  const speed = (name, turns) => [name, `${round(turns * 60)} rpm`];
  if (station === "fire") return [steam, ["Water", boiler.water < 0 ? "out of sight" : boiler.water > 1 ? "over the glass" : `${round(boiler.water * 10)} tenths`], ["Fire", boiler.fire.fuel < 0.4 ? "thin" : boiler.fire.green > 0.25 ? "green" : boiler.fire.fuel > 1.05 ? "heaped" : "bright"], ["Slabs", `${round(boiler.pile * 2.2046 / 10) * 10} lb`]];
  if (station === "engine") return [steam, speed("Engine", main.turns), speed("Saw", saws.turns), ["Oil", main.hot > 0.3 ? "hot bearings" : main.oil > 0.55 ? "good" : main.oil > 0.22 ? "low" : "dry"]];
  if (station === "finish") return [steam, speed("Engine", small.turns), speed("Line shaft", mill.line.turns)];
  if (station === "logs") return [["On the deck", `${yard.deck.filter((t) => t !== yard.slip.hooked).length} of 3`], ["Chains", yard.slip.v > 0.02 ? "running" : "still"], speed("Saw", saws.turns)];
  if (station === "saw") {
    const { thick, least, wide, bark } = yard.offer(), t = yard.carriage.log, face = t ? min(wide, mill.faceAt(t, breadth(t) - 1e-4)) : 0;
    return [speed("Saw", saws.turns), ["Next cut", !t ? "no log" : thick > 0.002 ? `${inches(thick)}, ${round(wide / inch)} deep` : "none set"], ["Left on", t ? inches(min(least, max(breadth(t), 0))) : "nothing"], ["Good for", thick > 0.002 && !bark ? whom(suits(mill.needs(), thick / inch, clean(thick / inch, face / inch), t.long / foot)) : "nothing yet"]];
  }
  if (station === "edger") {
    const t = yard.table[0], [a, b] = t ? clear(t.poly) : [0, 0];
    return [["Waiting", `${yard.table.length}${yard.aside.length ? `, ${yard.aside.length} left over` : ""}`], ["Without bark", t ? inches(b - a) : "no board"], ["Thick", t ? inches(thickness(t)) : "no board"], ["Good for", t ? whom(t.turn ? null : mill.ripping(t).q) : "nothing yet"]];
  }
  const t = yard.trimming;
  return [["Board", t ? `${inches(t.deep)} x ${t.wide ?? round(breadth(t) / inch)} in` : "none"], ["Long", t ? `${floor(t.long / foot)} ft ${floor(((t.long / foot) % 1) * 12)} in` : "none"], ["Planer", ctl.dress ? "in use" : "passed by"], ["Good for", t ? whom(t.wany ? null : mill.fits(t.wide ? t : { ...t, wide: floor(breadth(t) / inch + 0.15) }, 0)) : "nothing yet"]];
}

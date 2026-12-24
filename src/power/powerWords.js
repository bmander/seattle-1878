import { controlsAt, powerControls } from "./powerControls.js";
import { RATED, ROOM, VOLTS } from "./powerElectric.js";
import { LIFTS, psi } from "./powerBoilerSim.js";
import { stations } from "./powerPlan.js";
// What is said in the power house: why something cannot be done, what broke, what to do next,
// what a gauge shows, and what somebody calls out. As in mill/millWords.js.
const { abs, ceil, max, min, round, sin } = Math;

// The answers of Power.act, by their codes.
export const refusals = {
  wrecked: "Not before the damage is mended.",
  shut: "Open the fire door first.",
  choked: "The grate is heaped. Let it burn down first.",
  clean: "The fire is clean. There is no clinker to break.",
  stands: "The engine has to turn before the pencil can draw a card.",
  cardOn: "The pencil is drawing. Wait for one turn of the wheel.",
  oiled: "The cups are full. They can hold no more.",
  beltsStand: "The belts stand. Dressing takes only on a running belt.",
  dressed: "The belts have dressing enough. More would only make them sticky.",
  mustTurn: "The dynamo has to turn while you hold the sandpaper to it.",
  bright: "The commutator is bright already.",
  onBars: "Its main switch is closed. Open that first, or the battery gets five hundred volts.",
  magnetic: "It has its magnetism, and makes volts already.",
  noCar: "There is no car left in the house.",
  noCurrent: "There is no current. The cars cannot move.",
  leaving: "Wait. A car is moving already.",
  doorsShut: "Open the doors before the car runs through them.",
  noneOut: "There is no car on the line.",
  called: "One is told already. It will be at the doors soon.",
  full: "Both tracks are full.",
  quiet: "Nobody is ringing.",
  unknown: "That cannot be done.",
};

export const wrecks = {
  wheel: ["The fly wheel has burst", "The engine ran away. Nothing held it but the governor, and the governor belt was off. Ten feet of cast iron hold only so much speed, and then the rim flies through the wall. Shut the stop valve as soon as an engine races."],
  head: ["The cylinder head is knocked out", "There was water in the cylinder. Steam gives way when the piston comes, and water does not. Open the cocks before every start, and leave them open until dry steam blows from them. And do not fill a boiler over its glass."],
  crown: ["A boiler is burnt", "The water fell below the tubes while the fire was hot. Iron with fire on one side and no water on the other turns red and gives way. The steam came out through the fire door. Never let the water out of sight in the glass."],
  armature: ["An armature is burnt out", "The dynamo carried more than it was built for, and for too long. The varnish went first, then the cotton, then the copper. The plate says 124 amperes. When all the needles stand higher, put another dynamo on the bars."],
  shaft: ["The line shaft has seized", "A bearing ran dry, or the jaws of the coupling were thrown together at speed. The metal has run, the shaft stands, and the belts have jumped off. Go round with the oil can, and couple the halves only when they turn alike."],
};

// The key for a control, as it is written behind a sentence, and the number of a place.
const keys = {}, place = Object.fromEntries(stations.map((s, i) => [s.id, `(${i + 1})`]));
for (const id of Object.keys(powerControls)) for (const c of controlsAt(id)) keys[c.id] = c.keys;
const by = (id, k = 0) => `(${keys[id][k]})`, held = (id) => `(hold ${keys[id][0]})`;
const more = (id) => by(id, 0), less = (id) => by(id, 1);
const toward = (dial, from, to) => by(dial, to > from ? 0 : 1);
const lb = (kPa) => round(kPa / psi), whole = (x) => String(round(x) || 0), many = (n) => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][n] ?? String(n);
const big = (text) => text.replace(/^./, (a) => a.toUpperCase());
const NUMBERS = [1, 2, 3, 4, 5, 6], sideOf = (n) => (n < 4 ? "north" : "south");

export function advice(power, station) {
  const note = power.crewNote(station);
  if (power.crew[station]) return note ? `The ${stations.find((s) => s.id === station).crew} is ${note}.` : "";
  return says[station]?.(power) ?? "";
}

// What one boiler wants. The second word tells how much it matters.
function boiler(power, n) {
  const { ctl, main, feedWater } = power, b = power.boilers[n - 1], p = b.pressure / psi, all = main.pressure / psi;
  const feed = ctl["feed" + n], on = ctl["steam" + n], needed = on || all < 88;
  if (b.failed) return ["This boiler is burnt. Leave it.", 0];
  if (b.water < 0.18) {
    if (feed < 0.5) return [`The water is almost out of the glass. Open the feed valve at once. ${more("feed")}`, 9];
    return feedWater.pressure < b.pressure + 3 * psi ? [`The valve is open, but the feed main is weaker than the boiler. See to the pump. ${place.pumps}`, 9] : ["The water is very low. It is coming in now.", 1];
  }
  if (b.water > 0.95) return feed > 0.02 ? [`The glass is full. Shut the feed valve. ${less("feed")}`, 7] : ["The glass is too full. It will come down as the steam is drawn.", 0];
  if (ctl["door" + n]) {
    if (b.clinker > 0.3) return [`There is clinker on the grate. Break it up. ${by("rake")}`, 6];
    return b.coal < 0.76 ? [`Throw on coal, one shovel after the other. ${by("coal")}`, 6] : [`Shut the door. The cold air costs steam. ${by("door")}`, 6];
  }
  if (b.water < 0.36 && feed < 0.4) return [`The water is getting low. Open the feed valve. ${more("feed")}`, 5];
  if (b.water > 0.75 && feed > 0.02) return [`That is water enough. Shut the feed valve. ${less("feed")}`, 4];
  if (b.popped) return ctl["damper" + n] ? [`The safety valve is blowing. Shut the damper, and save the steam. ${by("damper")}`, 4] : ["The safety valve blows off what is too much.", 0];
  if (!ctl["damper" + n] && needed && p < 95) return [`The fire needs air. Open the damper. ${by("damper")}`, 5];
  if (needed && (b.coal < 0.55 || b.clinker > 0.5)) return [b.coal < 0.55 ? `The fire is thin. Open the door and feed it. ${by("door")}` : `The fire is choked with clinker. Open the door, and take the slice bar. ${by("door")}`, 4];
  if (!on && all < 88) {
    if (all < 0.7 * p && !power.boilers.some((x) => x.valve > 0.25)) return p > 34 ? [`There is no steam in the main. Open the steam valve of this one. ${by("steam")}`, 5] : ["Wait for thirty-five pounds.", 0];
    if (abs(p - all) < 6) return [`It has the same pressure as the main. Open its steam valve. ${by("steam")}`, 5];
    return p < all ? [`It has ${round(p)} pounds, and the main ${round(all)}. Wait until they are alike.`, 0] : [`It has ${round(p)} pounds, and the main only ${round(all)}. Shut the damper, and wait until they are alike.`, 0];
  }
  if (b.water < 0.5 && feed < 0.15 && on) return [`Open the feed valve a little. As much has to come in as goes out. ${more("feed")}`, 2];
  return ["", 0];
}
function engine(power, side) {
  const { ctl, main } = power, e = power.engines[side], L = side === "north" ? "N" : "S", id = (name) => name + L;
  if (e.wrecked) return "This engine is broken. The other one has to do the work.";
  if (e.ratio > 1.25) return `The engine is running away! Shut the stop valve. ${less(id("throttle"))}`;
  if (e.knocking) return `It is knocking! There is water in the cylinder. Open the cocks. ${by(id("cocks"))}`;
  if (main.pressure < 34 * psi && e.ratio < 0.3) return `There is not enough steam to start with. See to the fires. ${place.boilers}`;
  if (!ctl[id("governor")]) return `Put the governor belt on, before the engine races. ${by(id("governor"))}`;
  const west = sin(e.theta + 0.12) > 0, wrong = ctl[id("wrist")] * (west ? 1 : -1) < 0.5;
  const pull = `${west ? "Push the starting bar toward the boilers." : "Now pull the bar over toward the crank."} ${by(id("wrist"), west ? 0 : 1)}`;
  if (e.ratio < 0.05 && !ctl[id("hook")]) {
    if (!ctl[id("cocks")] && (e.iron < 95 || e.water > 0.1)) return `Open the cylinder cocks, to let the water out. ${by(id("cocks"))}`;
    if (e.off < 0.35 && abs(e.omega) < 0.35) return `The crank stands on its dead centre. Turn the wheel with the lever until it is off. ${held(id("bar"))}`;
    if (ctl[id("throttle")] < 0.18) return `Now crack the stop valve. ${more(id("throttle"))}`;
    return wrong ? pull : "";
  }
  if (!ctl[id("hook")]) {
    if (e.ratio > 0.2 && e.iron > 90) return `It turns by itself and the iron is warm. Drop the hook on its pin. ${by(id("hook"))}`;
    return wrong ? pull : e.ratio > 0.2 ? "Go on. The cylinder is not warm yet." : "";
  }
  if (e.ratio < 0.05) {
    if (ctl[id("throttle")] < 0.02) return "The engine rests. To start it, lift the hook and take the starting bar.";
    return `The valves stand wrong for a start. Lift the hook, and work them by hand. ${by(id("hook"))}`;
  }
  if (ctl[id("cocks")]) return e.water < 0.09 && e.iron > 112 ? `Dry steam at the cocks. Shut them. ${by(id("cocks"))}` : "Let it turn until the water is out.";
  if (ctl[id("throttle")] < 0.75) return `Open the stop valve all the way. The governor does the rest. ${more(id("throttle"))}`;
  if (e.oil < 0.25) return e.hot > 0.3 ? `The bearings are hot. Oil them now. ${by(id("oil"))}` : `The oil is running low. Go round with the can. ${by(id("oil"))}`;
  if (power.shaft.belts[side] > 0.05) return "The big belt slips. It wants dressing, or less load.";
  if (e.governor < 0.03 && e.ratio < 0.95 && power.board.amps > 60) return main.pressure < 80 * psi ? "The engine labours. The steam is too low for this load." : "The engine labours. There are more cars out than it can pull alone.";
  return "";
}
// How many dynamos the cars on the line ask for.
const asks = ({ line }) => min(6, max(1, ceil((line.cars * 37 * line.busy + 70) / 118)));

const says = {
  boilers(power) {
    const { ctl } = power, here = boiler(power, ctl.boiler);
    let n = 0, most = here[1];
    for (const b of power.boilers) if (b.n !== ctl.boiler) {
      const [, weight] = boiler(power, b.n);
      if (weight > most && (weight > 6 || !here[1])) { most = weight; n = b.n; }
    }
    if (n) return `${most > 6 ? `Look at the glass of No. ${n}!` : `No. ${n} wants a hand.`} ${toward("boiler", ctl.boiler, n)}`;
    if (here[0]) return here[0];
    return power.main.pressure < 80 * psi && power.boilers.some((b) => b.fire > 0.4) ? "The steam is rising. Clean fires and open dampers make it fastest." : "";
  },
  pumps(power) {
    const { ctl, feedWater: f, pumps, main, boilers, engines } = power;
    if (main.pressure < 14 * psi) return `The pumps run on steam, and there is none in the main yet. ${place.boilers}`;
    const lost = pumps.find((p) => p.n < 3 && !p.primed && ctl["pump" + p.n] > 0.03);
    if (lost) return ctl["pump" + lost.n] > 0.6 ? `The pump races and sucks air. Ease it, until the water takes hold. ${lost.n === 1 ? less("pump1") : less("pump2")}` : "Slowly now. The water is coming up the long pipe.";
    const steam = max(...boilers.map((b) => (b.failed ? 0 : b.pressure))) / psi, feed = f.pressure / psi;
    if (feed < steam + 9) {
      if (ctl.pump1 < 0.97) return `The feed main has ${round(feed)} pounds, the boilers ${round(steam)}. Give the pump more steam. ${more("pump1")}`;
      return ctl.pump2 < 0.97 ? `One pump is not enough. Start the second. ${more("pump2")}` : "Both pumps give what they can. Fewer feed valves must be open at once.";
    }
    if (feed > steam + 50 && ctl.pump1 + ctl.pump2 > 0.1) return `That is more pressure than the boilers need. Ease the pump. ${ctl.pump2 > 0.02 ? less("pump2") : less("pump1")}`;
    if (!ctl.heater && (engines.north.ratio > 0.5 || engines.south.ratio > 0.5)) return `The feed water is cold. Turn the exhaust into the heater. ${by("heater")}`;
    if (ctl.source && ctl.pump1 > 0.8) return `From the well a pump must not hurry, or it loses its water. ${less("pump1")}`;
    if (ctl.hose && pumps[2].rate < 0.15) return `No water in the hose. Start the fire pump. ${by("fire")}`;
    return "";
  },
  north: (power) => engine(power, "north"),
  south: (power) => engine(power, "south"),
  shaft(power) {
    const { ctl, shaft, dynamos, engines } = power, n = ctl.pulley, d = dynamos[n - 1];
    if (power.wrecked?.what === "shaft") return "";
    if (shaft.hot > 0.3 || shaft.oil < 0.22) return `${shaft.hot > 0.3 ? "The bearings smoke." : "The bearings are nearly dry."} Go round with the oil can. ${by("oilShaft")}`;
    const partly = dynamos.find((x) => ctl["clutch" + x.n] > 0.03 && ctl["clutch" + x.n] < 0.95 && shaft[sideOf(x.n)].turns > 1);
    if (d.glaze > 1) return `The clutch of No. ${n} is burning. Press it in all the way, or let it go. ${more("clutch")}`;
    if (partly === d) return `Go on slowly, until it no longer slips. ${more("clutch")}`;
    if (partly) return `The clutch of No. ${partly.n} is only half in. ${toward("pulley", n, partly.n)}`;
    if (shaft.squeal > 0 && shaft.grip < 0.9) return `The belts squeal. Hold the dressing to them. ${by("dress")}`;
    const quick = (k) => shaft[sideOf(k)].turns > 3.6;
    if (!NUMBERS.some(quick)) return `The shaft stands. An engine has to run first. ${engines.north.ratio > 0.1 || engines.south.ratio > 0.1 ? "It is coming up." : place.north}`;
    // Out with whatever only holds back, in with as many as the cars ask for.
    if (NUMBERS.filter((k) => ctl["clutch" + k] > 0.9 && quick(k)).length < asks(power)) {
      const free = NUMBERS.filter((k) => ctl["clutch" + k] < 0.04 && quick(k) && !dynamos[k - 1].burnt);
      if (free.includes(n)) return `Bring dynamo No. ${n} up. Move the lever slowly. ${more("clutch")}`;
      if (free.length) return `The cars want another dynamo. No. ${free[0]} is free. ${toward("pulley", n, free[0])}`;
      const other = engines.north.ratio < 0.5 ? "north" : engines.south.ratio < 0.5 ? "south" : "";
      if (other && !engines[other].wrecked) return `All dynamos of this half are running. The ${other} engine has to start as well. ${place[other]}`;
    }
    return "";
  },
  dynamos(power) {
    const { ctl, dynamos, crew } = power;
    const wants = (d) => {
      const n = d.n;
      if (d.burnt) return [`No. ${n} is burnt out. It needs a new armature.`, 0];
      if (d.heat > 1) return [`No. ${n} smells of hot varnish. It carries too much. The board has to take load off. ${place.board}`, 5];
      const apart = d.neutral - ctl["brushes" + n];
      if (d.spark > 0.1 && abs(apart) > 0.24) return [`The brushes spark. ${apart > 0 ? "The load has grown. Move them on, with the turning." : "The load has fallen. Move them back."} ${apart > 0 ? more("brushes") : less("brushes")}`, 4];
      if (d.black > 0.45 && d.turns > 2) return [`The commutator is black. Hold the sandpaper to it. ${by("sand")}`, 3];
      if (d.turns > 11 && d.volts < 60 && d.residual < 0.02 && !ctl["main" + n]) return [`It turns, but it has lost its magnetism. Flash the field. ${by("flash")}`, 4];
      if (d.oil < 0.25) return [`${d.hot > 0.3 ? "The bearing is hot." : "The oil cups are nearly dry."} Fill them. ${by("oilDynamo")}`, 3];
      return ["", 0];
    };
    const here = dynamos[ctl.dynamo - 1], [text, weight] = wants(here);
    if (weight) return text;
    const other = dynamos.find((d) => wants(d)[1] > 0);
    if (other) return `No. ${other.n} wants a hand. ${toward("dynamo", here.n, other.n)}`;
    if (text) return text;
    return !dynamos.some((d) => d.turns > 2) ? `Nothing turns. The clutches are at the line shaft. ${place.shaft}` : here.turns > 11 && here.volts < 60 && !crew.board ? `It turns, and waits for its field. That is done at the board. ${place.board}` : "";
  },
  board(power) {
    const { ctl, board, dynamos, line } = power, n = ctl.panel, d = dynamos[n - 1], bus = board.volts;
    const on = dynamos.filter((x) => ctl["main" + x.n]), live = on.length > 0 && bus > 180;
    if (on.length && bus < 180) return ctl.feeder1 || ctl.feeder2 ? `The bars are dead. Open the feeders, before you begin again. ${ctl.feeder1 ? by("feeder1") : by("feeder2")}` : ctl["main" + n] && d.volts < 180 ? `No. ${n} has no volts. Take it off the bars. ${by("main")}` : `Take the dead dynamos off the bars. ${toward("panel", n, on.find((x) => x !== d)?.n ?? n)}`;
    if (!on.length && (ctl.feeder1 || ctl.feeder2)) return `First open the feeders. No dynamo comes up with the whole line hanging on it. ${ctl.feeder1 ? by("feeder1") : by("feeder2")}`;
    // What works against the others.
    if (ctl["main" + n] && d.amps < -25) return `The others are driving No. ${n}. Give it more field, or take it off. ${more("field")}`;
    if (ctl["main" + n] && !ctl["equalizer" + n] && on.length > 1) return `Its equalizer is open. Close it, or one machine will take the whole load. ${by("equalizer")}`;
    for (const i of [0, 1]) if (live && board.feeders[i].open && !ctl["feeder" + (i + 1)]) return line.told === i ? `The wire of feeder No. ${i + 1} is on the ground. Wait until they have mended it.` : `Feeder No. ${i + 1} has flown open. Count to ten, and close it again. ${by("feeder" + (i + 1))}`;
    // Volts are mended at the machine that has the least load, or the most, so that they stay even.
    const low = live && bus < 478, high = live && bus > 530;
    if (low || high) {
      const able = on.filter((x) => (low ? ctl["field" + x.n] < 0.98 : ctl["field" + x.n] > 0.02)).sort((a, b) => (low ? a.amps - b.amps : b.amps - a.amps)), next = able.includes(d) && abs(able[0].amps - d.amps) < 15 ? d : able[0];
      if (next === d) return low ? `The volts are low. A little more field. ${more("field")}` : `Too many volts. That is hard on the lamps. Less field. ${less("field")}`;
      if (next) return `The volts are too ${low ? "low" : "high"}, and No. ${next.n} has the ${low ? "least" : "most"} to carry. ${toward("panel", n, next.n)}`;
    }
    // One more on the bars. The volts have to be alike first.
    const need = asks(power), waiting = dynamos.filter((x) => !ctl["main" + x.n] && !x.burnt && x.turns > 13.8);
    if (on.length < need && waiting.length) {
      const next = waiting.includes(d) ? d : waiting[0], aim = live ? bus : VOLTS;
      if (next !== d) return `No. ${next.n} is turning, and can go on the bars. ${toward("panel", n, next.n)}`;
      if (d.volts < 60 && ctl["field" + n] > 0.55) return d.residual < 0.02 ? `It will not build up. Its iron has lost the magnetism. Somebody has to flash the field. ${place.dynamos}` : "The volts are building up. Wait.";
      if (d.volts < aim - 9) return `Bring No. ${n} to ${round(aim)} volts. More field. ${more("field")}`;
      if (d.volts > aim + 9) return `${round(d.volts)} volts are more than the bars have. Less field. ${less("field")}`;
      if (!ctl["equalizer" + n]) return `The volts are right. Close the equalizer first. ${by("equalizer")}`;
      return `Now the main switch. ${by("main")}`;
    }
    if (!live) return dynamos.some((x) => x.turns > 5) ? "The dynamos are coming up to their speed." : `No dynamo turns yet. ${place.shaft}`;
    if (!ctl.light) return `There is current. Give the house its lamps. ${by("light")}`;
    if (on.length >= min(need, 2) || !waiting.length) for (const i of [1, 2]) if (!ctl["feeder" + i]) return `The bars are alive. Close feeder No. ${i}, and the cars can run. ${by("feeder" + i)}`;
    const mean = on.reduce((s, x) => s + x.amps, 0) / on.length;
    if (mean > 135) return "All the needles stand over the plate. Another dynamo has to help, or fewer cars.";
    if (ctl["main" + n] && on.length > 1 && abs(d.amps - mean) > 32) return `No. ${n} has ${d.amps > mean ? "more" : "less"} than its share. ${d.amps > mean ? `Less field. ${less("field")}` : `More field. ${more("field")}`}`;
    const uneven = on.find((x) => abs(x.amps - mean) > 45);
    return uneven && uneven !== d ? `The load is not shared alike. Look at No. ${uneven.n}. ${toward("panel", n, uneven.n)}` : "";
  },
  barn(power) {
    const { ctl, line, barn, board } = power, out = line.out.length + barn.cars.filter((c) => c.going === "out").length - line.coming.length;
    if (barn.ringing) return `The telephone rings. ${by("telephone")}`;
    if (barn.cars.some((c) => c.going)) return board.volts < 230 ? "The car stands. There is no current." : "";
    if (board.volts < 280) return `Without current no car can move. ${place.board}`;
    if (line.coming.length) return !ctl.doorA && !ctl.doorB ? `A car is coming in. Open the doors for it. ${line.lane(0).length < ROOM[0] ? by("doorA") : by("doorB")}` : "A car will be at the doors soon.";
    if (out < line.wanted && barn.cars.length) {
      const next = line.ready(board.volts);
      if (typeof next === "string") return "";
      if (!next.open && ctl[next.track ? "doorB" : "doorA"]) return "The doors are rolling open.";
      if (!next.open) return `${big(many(line.wanted))} cars should be out, and ${many(out)} ${out === 1 ? "is" : "are"}. Open the ${next.track ? "south" : "north"} doors. ${by(next.track ? "doorB" : "doorA")}`;
      return `Send out No. ${next.car.no}. ${by("send")}`;
    }
    if (out > line.wanted && barn.cars.length < ROOM[0] + ROOM[1]) return `${big(many(out))} cars are more than this headway needs. Call one in. ${by("recall")}`;
    if (line.stuck > line.cars / 2) return "Half the cars stand still. Something is wrong with the volts or with a wire.";
    return ctl.interval < 6 && board.amps > 700 ? "That is as much as the house can carry. A longer headway would ease it." : "";
  },
};

// Four to six gauges for the head of the panel.
export function readings(power, station) {
  const { boilers, main, feedWater, pumps, shaft, dynamos, board, line, barn, ctl } = power;
  const steam = ["Steam", `${lb(main.pressure)} lb`], bus = ["Bus bars", `${whole(board.volts)} volts`], load = ["Load", `${whole(board.amps)} amps`];
  const speed = (name, turns) => [name, `${whole(turns * 60)} rpm`];
  if (station === "boilers") {
    const b = boilers[ctl.boiler - 1];
    return [["Boiler", `No. ${b.n}, ${b.failed ? "burnt" : ctl["steam" + b.n] ? "on the main" : "by itself"}`], ["Its steam", `${lb(b.pressure)} lb`], ["Water", glassful(b.water)], ["Fire", b.fire < 0.12 ? "nearly out" : b.coal < 0.4 ? "thin" : b.clinker > 0.45 ? "full of clinker" : b.green > 0.16 ? "green" : b.fire < 0.35 ? "banked" : "bright"], ["Steam main", `${lb(main.pressure)} lb`]];
  }
  if (station === "pumps") return [["Feed main", `${lb(feedWater.pressure)} lb`], ["Steam", `${lb(max(...boilers.map((b) => (b.failed ? 0 : b.pressure))))} lb`], ["Feed water", `${whole(feedWater.warm * 1.8 + 32)}° F`], ["Pump No. 1", stroke(pumps[0])], ["Pump No. 2", stroke(pumps[1])]];
  if (station === "north" || station === "south") {
    const e = power.engines[station];
    return [steam, speed("Engine", abs(e.turns)), ["Power", `${whole(max(0, e.hp))} hp`], ["Steam cut off at", abs(e.turns) < 0.3 ? "still" : e.cut < 0.04 ? "once" : `${whole(e.cut * 100)}% of the stroke`], ["Cylinder", e.iron > 120 ? "hot" : e.iron > 80 ? "warm" : "cold"], ["Oil", e.hot > 0.3 ? "hot bearings" : e.oil > 0.55 ? "good" : e.oil > 0.22 ? "low" : "dry"]];
  }
  if (station === "shaft") {
    const d = dynamos[ctl.pulley - 1];
    return [speed("North half", shaft.north.turns), speed("South half", shaft.south.turns), ["Pulley", `No. ${d.n}, ${ctl["clutch" + d.n] < 0.04 ? "loose" : d.slipping > 0.02 ? "slipping" : "fast"}`], speed("Its dynamo", d.turns), ["Belts", shaft.grip > 0.92 ? "good grip" : shaft.grip > 0.8 ? "dry" : "glazed"], ["Oil", shaft.hot > 0.3 ? "hot bearings" : shaft.oil > 0.55 ? "good" : shaft.oil > 0.22 ? "low" : "dry"]];
  }
  if (station === "dynamos") {
    const d = dynamos[ctl.dynamo - 1];
    return [["Dynamo", `No. ${d.n}, ${d.burnt ? "burnt" : d.on ? "on the bars" : d.turns > 1 ? "running light" : "still"}`], speed("Speed", d.turns), ["Current", `${whole(d.amps)} amps`], ["Brushes", d.spark > 0.4 ? "flashing" : d.spark > 0.08 ? "sparking" : "quiet"], ["Commutator", d.black > 0.6 ? "burnt black" : d.black > 0.35 ? "dark" : "bright"], ["Windings", d.heat > 1 ? "too hot" : d.heat > 0.7 ? "hot" : d.heat > 0.3 ? "warm" : "cool"]];
  }
  if (station === "board") {
    const d = dynamos[ctl.panel - 1];
    return [bus, load, ["Panel", `No. ${d.n}, ${d.tripped ? "thrown out" : ctl["main" + d.n] ? "on the bars" : "open"}`], ["Its volts", whole(d.volts)], ["Its amperes", whole(d.amps)], ["Feeders", board.feeders.map((f, i) => (ctl["feeder" + (i + 1)] ? whole(f.amps) : "open")).join(" and ")]];
  }
  return [["Cars out", `${line.cars} of ${line.wanted}`], ["In the house", `${barn.cars.length}`], ["Headway", `${ctl.interval} minutes`], ["On the line", board.volts < 200 ? "dark" : line.stuck ? `${line.stuck} standing still` : "all moving"], ["Current", `${whole(board.volts)} volts`]];
}
const glassful = (w) => (w < 0 ? "out of sight" : w > 1 ? "over the glass" : `${round(w * 10)} tenths`);
const stroke = (p) => (p.rate < 0.01 ? "still" : !p.primed ? "sucking air" : `${whole(p.rate * 60)} strokes a minute`);

// What one sees or feels at a gauge.
export function looks(power, id) {
  const { ctl, boilers, feedWater: f, dynamos, board, line, barn } = power;
  const b = boilers[ctl.boiler - 1], w = b.water;
  if (id === "gauge") return `${lb(b.pressure)} pounds in No. ${b.n}. The valve lifts at ${lb(LIFTS)}. The main has ${lb(power.main.pressure)}.`;
  if (id === "glass") return w <= 0 ? "No water in sight. Shut the damper, and get water in at once." : `The glass of No. ${b.n} stands ${w > 1 ? "full to the top" : w > 0.75 ? "high" : w > 0.4 ? "about half full" : w > 0.18 ? "low" : "very low"}.`;
  if (id === "tryCocks") return `Top cock ${w > 0.85 ? "water" : "steam"}, middle ${w > 0.5 ? "water" : "steam"}, bottom ${w > 0.15 ? "water" : "steam"}.`;
  if (id === "feedGauge") {
    const over = (f.pressure - max(...boilers.map((x) => (x.failed ? 0 : x.pressure)))) / psi;
    return `${lb(f.pressure)} pounds in the feed main, ${over >= 0 ? `${round(over)} more than the steam. Water goes in.` : `${round(-over)} less than the steam. No water goes in.`}`;
  }
  if (id === "warmth") return `The feed water has ${whole(f.warm * 1.8 + 32)} degrees. ${f.warm > 75 ? "Nearly boiling, and it cost nothing." : f.warm > 40 ? "It could be warmer." : "Cold. The boilers have to warm it with coal."}`;
  if (id === "bearing") {
    const d = dynamos[ctl.dynamo - 1];
    return `The bearing of No. ${d.n} is ${d.hot > 0.5 ? "too hot to touch. Oil it" : d.hot > 0.2 ? "hot. It wants oil" : d.turns > 1 ? "warm, as it should be" : "cold"}. The cups are ${d.oil > 0.55 ? "full" : d.oil > 0.22 ? "half empty" : "dry"}.`;
  }
  const d = dynamos[ctl.panel - 1];
  if (id === "volts") return `Dynamo No. ${d.n} makes ${whole(d.volts)} volts. The bars have ${whole(board.volts)}.`;
  if (id === "bus") return `${whole(board.volts)} volts on the bars. ${board.volts < 100 ? "The cars stand." : board.volts < 440 ? "That is little. The cars crawl, and the lamps are brown." : board.volts > 545 ? "That is too much for the lamps." : "That is as it should be."}`;
  if (id === "ammeter") return `Dynamo No. ${d.n} gives ${whole(max(0, d.amps))} amperes${d.amps < -4 ? ", and takes some from the others" : d.amps > RATED * 1.1 ? ". That is more than its plate allows" : ""}. Its full load is ${RATED}.`;
  if (id === "slate") {
    const list = (cars) => (cars.length ? cars.map((c) => c.no).sort((a, c) => a - c).join(", ") : "none");
    return `Out: ${list(line.out)}. In the house: ${list(barn.cars)}. ${line.wanted} ${line.wanted === 1 ? "is" : "are"} wanted for a car every ${ctl.interval} minutes.`;
  }
  return "";
}

// What is called out when something happens. Small things only where the visitor has the place.
const calls = {
  clear: "The wire is up again, says a voice on the telephone. Close the feeder.",
  down1: "A voice says that a wire is down in the west. They are at work on it.",
  down2: "A voice says that a wire is down in the north. They are at work on it.",
  dead1: "A conductor asks what has become of the current. The west and the south stand dark.",
  dead2: "A conductor asks what has become of the current. The north and the east stand dark.",
  well: "Somebody only wants to know when the next car runs.",
};
export function events(power, type, detail) {
  const { crew, ctl } = power, mine = (station) => !crew[station];
  if (type === "breaker") return `Feeder No. ${detail} has flown open. ${power.line.short ? "Something on that line has gone to ground." : "The cars all drew at once."}`;
  if (type === "blackout") return "The bars are dead. Every car on the line stands, and the lamps are out.";
  if (type === "trip") return `Dynamo No. ${detail} had too much, and its switch has thrown itself out.`;
  if (type === "surge") return mine("board") ? `A bang and a flash. The volts of No. ${detail} were not those of the bars.` : "";
  if (type === "hammer") return mine("boilers") ? `The steam pipe bangs like a gun. No. ${detail} did not have the pressure of the main.` : "";
  if (type === "clash") return "The jaws of the coupling strike and fly back. The two halves do not turn alike.";
  if (type === "coupled") return mine("shaft") ? (detail ? "The jaws are in. The shaft is one piece now." : "The two halves turn each by itself.") : "";
  if (type === "scorch") return `The clutch of No. ${detail} smokes. It has slipped too long.`;
  if (type === "unmagnetized") return `The others have driven No. ${detail} like a motor, and it has lost its magnetism.`;
  if (type === "flashover") return `A ring of fire runs round the commutator of No. ${detail}.`;
  if (type === "runaway") return `The ${detail} engine is running away!`;
  if (type === "knock") return `Something knocks in the cylinder of the ${detail} engine.`;
  if (type === "unprimed") return mine("pumps") ? "The pump has lost its water, and races." : "";
  if (type === "primed") return mine("pumps") ? "The pump has its water." : "";
  if (type === "buildUp") return mine("board") ? `The needle of No. ${detail} climbs. It has built up its volts.` : "";
  if (type === "card") {
    const c = power.engines[detail].card;
    return c ? `The card shows ${round(c.hp)} horse power. Taken over the whole stroke, ${round(c.mep / psi)} pounds press on every square inch of the piston.` : "";
  }
  if (type === "telephone") return calls[detail] ?? "";
  if (type === "cleared") return mine("board") && !ctl["feeder" + detail] ? `The line of feeder No. ${detail} is clear again.` : "";
  if (type === "ring") return mine("barn") ? "The telephone rings." : "";
  if (type === "carOut") return mine("barn") ? `No. ${detail} rolls out.` : "";
  if (type === "carIn") return mine("barn") ? `No. ${detail} comes in.` : "";
  if (type === "pop") return mine("boilers") ? `The safety valve of No. ${detail} has lifted.` : "";
  return "";
}

// What cannot wait, at another place that nobody but the visitor looks after.
export function alarm(power, station) {
  const { crew, boilers, engines, shaft, dynamos, feedWater, wrecked } = power, free = (id) => id !== station && !crew[id];
  for (const side of ["north", "south"]) if (free(side) && !engines[side].wrecked) {
    if (engines[side].ratio > 1.25) return `The ${side} engine is running away! ${place[side]}`;
    if (engines[side].knocking) return `The ${side} engine is knocking. There is water in the cylinder. ${place[side]}`;
  }
  if (free("boilers")) {
    const low = boilers.reduce((a, b) => (b.water < a.water && !b.failed ? b : a));
    if (low.water < 0.12 && low.fire > 0.1) return `The water is low in boiler No. ${low.n}, and nobody is there. ${place.boilers}`;
  }
  if (free("shaft") && shaft.hot > 0.45 && wrecked?.what !== "shaft") return `The line shaft smells of burning. Its bearings want oil. ${place.shaft}`;
  const hot = dynamos.find((d) => d.heat > 1.05 && !d.burnt);
  if (hot && (free("dynamos") || free("board"))) return `Dynamo No. ${hot.n} is burning up. Take load off it. ${place.board === `(${stations.findIndex((s) => s.id === station) + 1})` ? place.dynamos : place.board}`;
  if (free("pumps") && boilers.some((b) => !b.failed && b.water < 0.3 && b.fire > 0.2 && b.pressure > feedWater.pressure)) return `The boilers want water, and the pump does not press. ${place.pumps}`;
  for (const side of ["north", "south"]) if (free(side) && engines[side].hot > 0.5) return `The ${side} engine runs hot. ${place[side]}`;
  if (free("boilers") && power.main.pressure < 55 * psi && engines.north.ratio + engines.south.ratio > 0.8) return `The steam is falling. ${place.boilers}`;
  return "";
}

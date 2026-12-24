import { clamp } from "../maths.js";
import { ROOM, FLEET, ROUND } from "./powerElectric.js";
import { LIFTS, psi, RATED } from "./powerBoilerSim.js";
// The eight hands of the power house. Each works one place through the same levers that a
// visitor has, by what can be seen there, and at the pace of a man who has time. A round is
// a generator that says after each motion how many seconds pass before the next.
// The electrician decides how many dynamos are to run, the others follow him.
const { abs, ceil, max, min, round, sign, sin } = Math;
const LETTER = { north: "N", south: "S" }, NUMBERS = [1, 2, 3, 4, 5, 6];
const sideOf = (n) => (n < 4 ? "north" : "south");

// A lever is moved, not set.
function* ease(ctl, id, to, rate = 0.4) {
  for (let i = 0; i < 400 && abs(ctl[id] - to) > 1e-3; i++) {
    ctl[id] += clamp(to - ctl[id], -rate / 30, rate / 30);
    yield 1 / 30;
  }
  ctl[id] = to;
}
// A few steps along the row, to the next boiler, dynamo, pulley or panel.
function* walk(ctl, dial, n, pace = 0.55) {
  while (ctl[dial] !== n) {
    ctl[dial] += sign(n - ctl[dial]);
    yield pace;
  }
}
const least = (list, by) => list.reduce((a, b) => (by(b) < by(a) ? b : a), list[0]);

// --- The fireman. He sees to whatever is most urgent among five fires and five glasses. ---
function* fireman(P) {
  const { ctl, notes, boilers } = P, looked = {};
  let carry = 4, since = P.clock;
  for (;;) {
    const { main } = P, broken = P.wrecked?.what === "crown" ? P.wrecked.where : 0;
    // How many boilers this evening needs. One more is soon wanted, one less can wait.
    const need = main.draw / (0.88 * RATED), fit = [2, 3, 4, 5, 1].filter((n) => n !== broken);
    const wish = clamp(ceil(need), 2, 5);
    if (wish === carry) since = P.clock;
    else if (P.clock - since > (wish > carry ? 25 : 240)) { carry += sign(wish - carry); since = P.clock; }
    if (main.pressure < 80 * psi && main.pressure > 5 * psi && carry < 5 && P.clock - since > 8) carry++;
    const use = fit.slice(0, carry);
    let best = null, most = 0.35;
    const job = (n, worth, what) => { if (worth > most) { most = worth; best = { n, what }; } };
    for (const b of boilers) {
      const { n } = b, on = use.includes(n), p = b.pressure, valve = ctl["steam" + n], feed = ctl["feed" + n], near = 0.04 * abs(n - ctl.boiler);
      if (n === broken) continue;
      if (ctl["door" + n]) job(n, 3 - near, "shut");
      // Water before everything else.
      const want = b.water < 0.25 ? 1 : b.water > 0.72 ? 0 : clamp(0.42 + (0.55 - b.water) * 2.4 + (valve ? 0 : -0.35));
      if (abs(feed - want) > 0.12 || (want === 0 && feed > 0)) job(n, (b.water < 0.2 ? 6 : b.water > 0.95 ? 4 : 0.6 + 3 * abs(b.water - 0.55)) - near, "water");
      // The damper goes by the gauge. The fire answers late, so it is moved early.
      const high = on ? 99.5 * psi : 90 * psi, low = on ? 96.5 * psi : 84 * psi;
      const air = p > high ? 0 : p < low ? 1 : ctl["damper" + n];
      if (air !== ctl["damper" + n] && !(b.water < 0 && air)) job(n, (p > high ? 1.2 + (p - high) / 20 : 0.9 + (low - p) / 60) - near, "damper");
      if (b.water < 0 && ctl["damper" + n]) job(n, 7, "damp");
      const bed = on || main.pressure < 80 * psi ? 0.74 : 0.5;
      if (b.coal < bed - 0.14 && b.green < 0.2 && b.water > -0.05) job(n, 0.7 + 4 * (bed - 0.14 - b.coal) - near, "fire");
      if (b.clinker > 0.42) job(n, 0.5 + 2 * (b.clinker - 0.42) - near, "rake");
      // In at the same pressure as the others, or first of all.
      const alone = !boilers.some((x) => ctl["steam" + x.n] && x.pressure > 30 * psi);
      if (on && !valve && (alone ? p > 34 * psi && b === least(boilers.filter((x) => use.includes(x.n) && !ctl["steam" + x.n]), (x) => -x.pressure) : abs(p - main.pressure) < 5 * psi)) job(n, 2.4 - near, "in");
      if (valve && !on && boilers.filter((x) => x.valve > 0.9 && use.includes(x.n)).length >= use.length) job(n, 0.8 - near, "out");
      if (valve && !on && p < main.pressure - 25 * psi) job(n, 2, "out");
      if (b.mud > 0.5 && b.water > 0.6 && p > 80 * psi) job(n, 0.5, "blow");
    }
    if (!best) {
      notes.boilers = main.pressure < 60 * psi ? "getting up steam" : "watching the glasses";
      // A look along the row, now and then.
      const idle = least(fit, (n) => looked[n] ?? 0);
      if (P.clock - (looked[idle] ?? 0) > 25) { yield* walk(ctl, "boiler", idle, 0.7); looked[idle] = P.clock; }
      yield 0.6;
      continue;
    }
    const { n, what } = best, b = boilers[n - 1];
    yield* walk(ctl, "boiler", n);
    looked[n] = P.clock;
    if (what === "shut") { ctl["door" + n] = 0; yield 0.4; }
    if (what === "water") {
      const want = b.water < 0.25 ? 1 : b.water > 0.72 ? 0 : clamp(0.42 + (0.55 - b.water) * 2.4 + (ctl["steam" + n] ? 0 : -0.35));
      notes.boilers = want ? `letting water into No. ${n}` : `shutting the water off No. ${n}`;
      yield* ease(ctl, "feed" + n, want, 0.8);
      yield 0.2;
    }
    if (what === "damper" || what === "damp") {
      ctl["damper" + n] = what === "damp" ? 0 : +(b.pressure < 98 * psi && (use.includes(n) || b.pressure < 88 * psi));
      notes.boilers = `minding the damper of No. ${n}`;
      yield 0.5;
    }
    if (what === "fire" || what === "rake") {
      notes.boilers = what === "fire" ? `firing No. ${n}` : `breaking up the clinker in No. ${n}`;
      yield 0.3;
      ctl["door" + n] = 1;
      yield 0.9;
      if (what === "rake" || b.clinker > 0.36) { P.act("rake"); yield 1.8; }
      for (let i = 0; i < 4 && b.coal < 0.76; i++) if (P.act("coal") === true) yield 1.1;
      ctl["door" + n] = 0;
      yield 0.5;
    }
    if (what === "in" || what === "out") {
      notes.boilers = what === "in" ? `joining No. ${n} to the main` : `taking No. ${n} off, to rest`;
      yield 0.8;
      ctl["steam" + n] = +(what === "in");
      if (what === "out") ctl["damper" + n] = 0;
      yield 1.2;
    }
    if (what === "blow") {
      notes.boilers = `blowing the mud out of No. ${n}`;
      for (let i = 0; i < 120 && b.water > 0.42 && b.mud > 0.15; i++) { ctl["blow" + n] = 1; yield 1 / 15; }
      ctl["blow" + n] = 0;
      yield 0.5;
    }
  }
}

// --- The water tender keeps the feed main some twenty pounds over the steam. ---
function* tender(P) {
  const { ctl, notes, feedWater: f, pumps, boilers } = P;
  let calm = 0;
  for (;;) {
    if (ctl.source && pumps[0].prime < 0.5 && ctl.pump1 > 0.6) yield* ease(ctl, "pump1", 0.5, 0.6);
    if (ctl.source && P.clock > 0) { notes.pumps = "going back to the city water"; yield 1; ctl.source = 0; yield 0.8; }
    if (ctl.fire) { ctl.fire = 0; yield 0.6; }
    if (!ctl.heater) { yield 0.8; ctl.heater = 1; yield 0.4; }
    const aim = max(60 * psi, ...boilers.map((b) => (b.failed ? 0 : b.pressure))) + 21 * psi, off = (aim - f.pressure) / psi;
    if (P.main.pressure < 12 * psi) { notes.pumps = "waiting for steam"; yield 1; continue; }
    if (abs(off) > 3) {
      const move = clamp(off * 0.008, -0.12, 0.12);
      // The second pump helps when the first is at its best.
      const id = (off > 0 && ctl.pump1 >= 0.92) || (off < 0 && ctl.pump2 > 0.02) ? "pump2" : "pump1";
      notes.pumps = id === "pump2" ? "minding the second pump" : off > 0 ? "giving the pump more steam" : "easing the pump";
      yield* ease(ctl, id, clamp(ctl[id] + move, id === "pump1" ? 0.06 : 0, 1), 0.5);
      calm = 0;
    } else notes.pumps = ++calm > 4 ? "listening to the pump" : "watching the feed gauge";
    yield abs(off) > 12 ? 0.4 : 0.9;
  }
}

// --- An engineer, the same rules for both engines. ---
const engineer = (side) => function* (P) {
  const { ctl, notes, main } = P, e = P.engines[side], L = LETTER[side], id = (name) => name + L, mine = NUMBERS.filter((n) => sideOf(n) === side);
  let stop = 0;
  for (;;) {
    if (e.wrecked || P.wrecked?.what === "shaft") {
      if (ctl[id("throttle")]) yield* ease(ctl, id("throttle"), 0, 2);
      notes[side] = "waiting for the mending";
      yield 1;
      continue;
    }
    if (!ctl[id("governor")]) { ctl[id("governor")] = 1; yield 0.3; }
    if (e.ratio > 1.3) {
      notes[side] = "shutting her down";
      yield* ease(ctl, id("throttle"), 0, 2.5);
      yield 2;
      continue;
    }
    const wanted = P.plan.run[side];
    if (!wanted && e.ratio > 0.1) {
      // Her dynamos first come off the bars.
      stop = mine.some((n) => ctl["main" + n]) && P.crew.board ? 0 : stop + 1;
      if (stop > 5) {
        notes[side] = "letting the engine stand";
        yield* ease(ctl, id("throttle"), 0, 0.3);
        yield 1.5;
        ctl[id("hook")] = 0;
        ctl[id("cocks")] = 1;
        while (abs(e.omega) > 0.02 && !P.plan.run[side]) yield 1;
      } else notes[side] = "listening to the engine";
      yield 1;
      continue;
    }
    stop = 0;
    if (!wanted) {
      notes[side] = "keeping the engine clean";
      if (ctl[id("throttle")]) ctl[id("throttle")] = 0;
      if (e.oil < 0.6) { yield 3; P.act("oil" + L); }
      yield 2;
      continue;
    }
    if (e.ratio < 0.25) {
      yield* start(P, e, id, side);
      continue;
    }
    if (!ctl[id("hook")]) { ctl[id("hook")] = 1; yield 0.4; }
    if (e.water > 0.22 && !ctl[id("cocks")]) { ctl[id("cocks")] = 1; yield 0.3; }
    else if (ctl[id("cocks")] && e.water < 0.06 && e.iron > 100) { ctl[id("cocks")] = 0; yield 0.3; }
    if (ctl[id("throttle")] < 1) yield* ease(ctl, id("throttle"), 1, 0.25);
    notes[side] = e.governor < 0.05 ? "watching the engine labour" : "listening to the engine";
    if (e.oil < 0.45 || (e.hot > 0.2 && e.oil < 0.8)) {
      notes[side] = "oiling round";
      yield 5;
      P.act("oil" + L);
    }
    yield 0.7;
  }
};
// From cold iron: cocks open, off the centre, a little steam by the starting bar, then the hook.
function* start(P, e, id, side) {
  const { ctl, notes, main } = P;
  ctl[id("throttle")] = ctl[id("hook")] = ctl[id("wrist")] = 0;
  ctl[id("cocks")] = 1;
  if (main.pressure < 36 * psi) { notes[side] = "waiting for steam"; yield 1.2; return; }
  notes[side] = "starting the engine";
  yield 1.2;
  for (let i = 0; i < 260 && e.off < 0.5 && abs(e.omega) < 0.35; i++) { ctl[id("bar")] = 1; yield 0.05; }
  ctl[id("bar")] = 0;
  yield 0.6;
  yield* ease(ctl, id("throttle"), 0.2, 0.3);
  // The bar goes over at each end of the stroke.
  const until = P.clock + 90;
  while (P.clock < until && (e.iron < 110 || e.water > 0.12 || e.ratio < 0.22)) {
    if (!P.plan.run[side] || P.wrecked) return;
    notes[side] = e.iron < 110 ? "warming the cylinder" : "working her over by hand";
    if (abs(e.omega) < 0.02 && e.off < 0.3) return; // on the centre again
    const want = sin(e.theta + 0.2) > 0 ? 1 : -1;
    ctl[id("wrist")] += clamp(want * (e.ratio > 0.4 ? 0.3 : 0.9) - ctl[id("wrist")], -0.16, 0.16);
    yield 1 / 30;
  }
  if (e.ratio < 0.12) return;
  ctl[id("hook")] = 1;
  yield 1.5;
  yield* ease(ctl, id("throttle"), 0.5, 0.2);
  if (e.water < 0.12) ctl[id("cocks")] = 0;
}

// --- The oiler has the clutches, the coupling, the belts and the bearings of the shaft. ---
function* oiler(P) {
  const { ctl, notes, shaft, engines, dynamos } = P;
  for (;;) {
    notes.shaft = "feeling the bearings";
    if (P.wrecked?.what === "shaft") { notes.shaft = "waiting for the mending"; yield 1; continue; }
    const quick = (n) => shaft[sideOf(n)].turns / 4.086, use = P.plan.use;
    // Out before in: whatever is off the bars and not wanted, or holds back an engine that starts.
    const out = NUMBERS.find((n) => ctl["clutch" + n] > 0 && !ctl["main" + n] && (!use.includes(n) || quick(n) < 0.35 || dynamos[n - 1].burnt));
    const into = NUMBERS.find((n) => ctl["clutch" + n] < 1 && use.includes(n) && quick(n) > 0.93 && !dynamos[n - 1].burnt);
    if (out || into) {
      const n = out ?? into;
      yield* walk(ctl, "pulley", n, 0.45);
      yield 0.4;
      notes.shaft = out ? `letting dynamo No. ${n} stand` : `bringing up dynamo No. ${n}`;
      yield* ease(ctl, "clutch" + n, out ? 0 : 1, out ? 0.6 : 0.24);
      yield 0.8;
      continue;
    }
    if (ctl.coupling) {
      // Each engine is to have its own half, unless one of them stands and its dynamos are needed.
      const both = engines.north.ratio > 0.8 && engines.south.ratio > 0.8, idle = ["north", "south"].find((s) => engines[s].ratio < 0.5);
      if (both || !idle || !NUMBERS.some((n) => sideOf(n) === idle && ctl["main" + n])) { yield 1.5; ctl.coupling = 0; yield 0.8; continue; }
    }
    if (shaft.oil < 0.45 || (shaft.hot > 0.2 && shaft.oil < 0.8)) { notes.shaft = "oiling the shaft"; yield 4; P.act("oilShaft"); yield 0.5; continue; }
    if ((shaft.grip < 0.82 || shaft.squeal > 0) && shaft.grip < 1 && shaft.north.turns + shaft.south.turns > 1) { notes.shaft = "dressing the belts"; yield 2; P.act("dress"); yield 1; continue; }
    yield 0.8;
  }
}

// --- The dynamo tender goes from one to the next: brushes, black, oil. ---
function* minder(P) {
  const { ctl, notes, dynamos } = P;
  let next = 1;
  for (;;) {
    // The ones that spark or will not build up come first.
    const bad = dynamos.find((d) => !d.burnt && d.spark > 0.12) ?? dynamos.find((d) => mute(d, ctl) || (d.hot > 0.25 && d.oil < 0.8));
    const n = bad ? bad.n : next, d = dynamos[n - 1];
    if (!bad) next = (next % 6) + 1;
    notes.dynamos = d.burnt ? "waiting for the mending" : d.turns > 2 ? `minding No. ${n}` : `wiping down No. ${n}`;
    yield* walk(ctl, "dynamo", n);
    yield 0.4;
    if (!d.burnt) {
      if (mute(d, ctl)) { notes.dynamos = `flashing the field of No. ${n}`; yield 1.4; P.act("flash"); yield 1; }
      const load = d.on ? (P.eye ? P.eye.amps[n - 1] : d.amps) : d.amps, there = clamp((0.62 * load) / 124, -1, 1);
      if (d.turns > 2 && abs(there - ctl["brushes" + n]) > 0.09) yield* ease(ctl, "brushes" + n, there, 0.5);
      if (d.turns > 2 && d.black > 0.32) { notes.dynamos = `cleaning the commutator of No. ${n}`; yield 1.2; P.act("sand"); yield 1.2; }
      if (d.oil < 0.45) { notes.dynamos = `oiling No. ${n}`; yield 2; P.act("oilDynamo"); }
    }
    yield 1.1;
  }
}
const mute = (d, ctl) => !d.burnt && d.turns > 11 && d.volts < 45 && d.residual < 0.02 && !ctl["main" + d.n];

// --- The electrician. ---
// How many dynamos the evening needs, and which. All others look at P.plan.
function think(P, dt) {
  const { plan, board, line, engines, dynamos, wrecked, crew } = P;
  plan.smooth += (board.amps - plan.smooth) * min(1, dt / 50);
  const cars = line.cars * 37 * line.busy + 6;
  plan.need = 0.35 * min(plan.smooth, cars * 1.3) + 0.65 * cars;
  // An engine can be reckoned with if it is whole and somebody will start it, or it runs.
  const can = {};
  for (const s of ["north", "south"]) can[s] = !engines[s].wrecked && wrecked?.what !== "shaft" && (crew[s] || engines[s].ratio > 0.85);
  const sound = (n) => !dynamos[n - 1].burnt && (crew.shaft || ctlIn(P, n)) && !(P.shy?.[n] > P.clock);
  const reach = (n) => can[sideOf(n)] || (P.shaft.joined > 0.5 && (can.north || can.south));
  let count = clamp(ceil((plan.need + 135) / 125), 2, 6);
  const single = count <= 3 && plan.need < 185 && P.main.pressure > 82 * psi, was = plan.count ?? count;
  if (count < was && ceil((plan.need + 165) / 125) >= was) count = was;
  const both = can.north && can.south, now = plan.run.north + plan.run.south;
  // More at once, less only after a while.
  const less = count < was || (single && now === 2 && both);
  plan.patience = less ? (plan.patience ?? 0) + dt : 0;
  if (less && plan.patience < 100) { count = was; if (now === 2 && both) return choose(count, false); }
  return choose(count, single);
  function choose(count, single) {
    plan.count = count;
    // Which engine rests: the one that worked alone the last time.
    if (single && both && now === 2) plan.rest = plan.rest === "south" ? "north" : "south";
    const run = { north: can.north, south: can.south };
    if (single && both) run[plan.rest ?? (plan.rest = "south")] = false;
    plan.run = run;
    const order = [2, 5, 1, 6, 3, 4].filter((n) => sound(n) && reach(n) && (run[sideOf(n)] || P.shaft.joined > 0.5));
    // Whatever is at work stays at work, as long as both engines have their share.
    order.sort((a, b) => P.ctl["main" + b] - P.ctl["main" + a]);
    const use = [], share = { north: 0, south: 0 }, most = run.north && run.south ? ceil(count / 2) : 3;
    for (const n of order) if (use.length < count && share[sideOf(n)] < most) { use.push(n); share[sideOf(n)]++; }
    plan.use = use;
  }
}
const ctlIn = (P, n) => P.ctl["clutch" + n] > 0.9;

function* electrician(P) {
  const { ctl, notes, board, dynamos, line } = P;
  const eye = (P.eye = { amps: dynamos.map((d) => d.amps), volts: board.volts }); // what he sees, evened out over a few swings of the needles
  let last = P.clock, again = [0, 0], patience = [7, 7], trim = 0;
  P.shy = {};
  const look = () => {
    const dt = P.clock - last;
    last = P.clock;
    if (dt <= 0) return;
    think(P, dt);
    const k = min(1, dt / 2.2);
    dynamos.forEach((d, i) => { eye.amps[i] += (d.amps - eye.amps[i]) * k; });
    eye.volts += (board.volts - eye.volts) * min(1, dt / 1.2);
  };
  for (;;) {
    look();
    const on = dynamos.filter((d) => ctl["main" + d.n]), { use } = P.plan;
    const dead = board.volts < 180;
    if (!ctl.light) { ctl.light = 1; yield 0.4; }
    if (dead) {
      // First clear the board. No dynamo comes up with the whole line hanging on it.
      notes.board = "clearing the board";
      const open = ["feeder1", "feeder2"].find((id) => ctl[id]);
      if (open) { ctl[open] = 0; yield 0.5; continue; }
      const stay = on.find((d) => d.turns < 13 || d.volts < 150);
      if (stay) {
        yield* walk(ctl, "panel", stay.n, 0.35);
        if (board.volts < 180) ctl["main" + stay.n] = ctl["equalizer" + stay.n] = 0;
        yield 0.5;
        continue;
      }
    }
    // A machine that is pushed by the others, or not turned any more, comes off.
    const lame = on.find((d) => d.turns < 11 || eye.amps[d.n - 1] < -45);
    if (lame) {
      notes.board = `taking No. ${lame.n} off the bars`;
      yield* walk(ctl, "panel", lame.n, 0.3);
      ctl["main" + lame.n] = ctl["equalizer" + lame.n] = 0;
      yield 0.8;
      continue;
    }
    // The wires. After a breaker has opened he counts to seven, and tries it.
    const strong = on.length >= min(2, use.length) && on.length > 0 && eye.volts > 400;
    let busy = false;
    for (const i of [0, 1]) {
      const id = "feeder" + (i + 1);
      if (ctl[id]) { if (board.feeders[i].amps > 20) patience[i] = 7; again[i] = 0; continue; }
      if (!again[i]) again[i] = P.clock + patience[i];
      if (strong && P.clock > again[i] + (line.told === i ? 45 : 0) && (i === 0 || ctl.feeder1 || again[0] > P.clock + 3)) {
        notes.board = `closing feeder No. ${i + 1}`;
        yield 0.5;
        ctl[id] = 1;
        patience[i] = min(24, patience[i] * 1.5);
        again[i] = 0;
        busy = true;
        yield 1.5;
        break;
      }
    }
    if (busy) continue;
    // One more on the bars.
    const next = use.map((n) => dynamos[n - 1]).find((d) => !ctl["main" + d.n] && !d.burnt && d.turns > 14.2 && ctlIn(P, d.n) && !(P.shy[d.n] > P.clock));
    if (next) { yield* bring(P, next, look); continue; }
    // One less.
    const spare = on.length > use.length || on.some((d) => !use.includes(d.n)) ? on.find((d) => !use.includes(d.n)) : null;
    if (spare && on.filter((d) => use.includes(d.n)).length >= use.length && use.length) {
      const f = "field" + spare.n;
      notes.board = `taking No. ${spare.n} off the bars`;
      yield* walk(ctl, "panel", spare.n, 0.4);
      for (let i = 0; i < 160 && eye.amps[spare.n - 1] > 10 && ctl[f] > 0.02; i++) { ctl[f] = max(0, ctl[f] - 0.0045); yield 0.1; look(); }
      ctl["main" + spare.n] = 0;
      yield 0.5;
      ctl["equalizer" + spare.n] = 0;
      yield* ease(ctl, f, 0.35, 0.25);
      continue;
    }
    // Every machine on the bars belongs on the equalizer too.
    const lone = on.find((d) => !ctl["equalizer" + d.n]);
    if (lone) { yield* walk(ctl, "panel", lone.n, 0.4); ctl["equalizer" + lone.n] = 1; yield 0.5; continue; }
    // Then the volts, and the even share.
    if (on.length && P.clock > trim) {
      const amps = (d) => eye.amps[d.n - 1], mean = on.reduce((s, d) => s + amps(d), 0) / on.length, wrong = 508 - eye.volts;
      const worst = least(on, (d) => -abs(amps(d) - mean));
      let d = null, move = 0;
      if (abs(wrong) > 7) {
        const free = on.filter((x) => (wrong > 0 ? ctl["field" + x.n] < 1 : ctl["field" + x.n] > 0));
        if (free.length) { d = least(free, (x) => amps(x) * sign(wrong)); move = clamp(wrong * 0.0016, -0.03, 0.03); }
      } else if (abs(amps(worst) - mean) > 14) { d = worst; move = clamp((mean - amps(worst)) * 0.0011, -0.03, 0.03); }
      if (d) {
        notes.board = abs(wrong) > 7 ? "minding the volts" : "sharing out the load";
        yield* walk(ctl, "panel", d.n, 0.3);
        yield* ease(ctl, "field" + d.n, clamp(ctl["field" + d.n] + move), 0.12);
        trim = P.clock + 0.8;
        yield 0.2;
        continue;
      }
    }
    notes.board = on.length ? "watching the needles" : "waiting for a dynamo";
    yield 0.35;
  }
}
// Field up, volts like those of the bars, equalizer, switch, and then its share of the load.
function* bring(P, d, look) {
  const { ctl, notes, board } = P, { n } = d, f = "field" + n;
  notes.board = `bringing No. ${n} to its volts`;
  yield* walk(ctl, "panel", n, 0.4);
  const live = () => board.volts > 180 && [1, 2, 3, 4, 5, 6].some((k) => k !== n && ctl["main" + k]);
  let good = 0;
  for (let t = 0; t < 45; t += 0.12) {
    look();
    if (d.turns < 13.5 || d.burnt || ctl["main" + n]) return;
    if (d.volts < 60 && t > 12) break; // it will not build up
    const aim = live() ? P.eye.volts + 2 : 505, off = aim - d.volts;
    if (d.volts < 300) ctl[f] = min(0.75, ctl[f] + 0.02);
    // The iron follows the rheostat slowly. Turn it to where the volts will be right, and wait.
    else ctl[f] = clamp(ctl[f] + clamp(off * 0.00035, -0.012, 0.012));
    good = abs(off) < 9 ? good + 1 : 0;
    if (good > 7) break;
    yield 0.12;
  }
  if (good <= 7) { P.shy[n] = P.clock + 12; return; }
  ctl["equalizer" + n] = 1;
  yield 0.5;
  // The series coils of the others lift it a little now.
  for (let i = 0; i < 60; i++) {
    look();
    const off = (live() ? board.volts : 505) - d.volts;
    if (abs(off) < 10) break;
    ctl[f] = clamp(ctl[f] + clamp(off * 0.0005, -0.012, 0.012));
    yield 0.12;
  }
  if (live() && abs(board.volts - d.volts) > 22) { ctl["equalizer" + n] = 0; P.shy[n] = P.clock + 6; return; }
  ctl["main" + n] = 1;
  yield 0.8;
}

// --- The starter: the headway by the time of the evening, the cars, the doors, the telephone. ---
function* starter(P) {
  const { ctl, notes, line, barn } = P;
  let quiet = 0, fair = 1;
  const doorOf = (track) => (track ? "doorB" : "doorA");
  for (;;) {
    const { crowd } = P, due = crowd > 1.12 ? 5 : crowd > 0.92 ? 6 : crowd > 0.76 ? 8 : 12, out = line.out.length + barn.cars.filter((c) => c.going === "out").length - line.coming.length;
    if (ctl.interval !== due) { notes.barn = "changing the headway"; yield 1.5; ctl.interval = due; yield 0.5; continue; }
    if (barn.ringing) { notes.barn = "answering the telephone"; yield 2.5; P.act("telephone"); yield 3; continue; }
    const wanted = min(FLEET, max(1, round(ROUND / ctl.interval))), moving = barn.cars.some((c) => c.going), live = P.board.volts > 380;
    fair += ((P.board.volts > 465 ? 1 : 0) - fair) * 0.12; // no more cars while the volts are low
    if (line.coming.length) {
      const at = line.free();
      notes.barn = "waiting for a car to come in";
      if (at && !at.open && live) { yield 0.8; ctl[doorOf(at.track)] = 1; yield 3.4; }
      yield 0.6;
      continue;
    }
    if (live && fair > 0.8 && !moving && out < wanted && barn.cars.length) {
      const next = line.ready(P.board.volts);
      if (typeof next !== "string") {
        notes.barn = `sending out No. ${next.car.no}`;
        if (!next.open) { ctl[doorOf(next.track)] = 1; yield 3.6; }
        for (let i = 0; i < 6; i++) { ctl.gong = i % 2 ? 0 : 1; yield 0.25; }
        ctl.gong = 0;
        yield 1.5;
        P.act("send");
        yield 9;
        quiet = 0;
        continue;
      }
    }
    if (live && !moving && out > wanted && barn.cars.length < ROOM[0] + ROOM[1]) { notes.barn = "calling a car in"; yield 1; P.act("recall"); yield 1; quiet = 0; continue; }
    // The north doors stand open as long as the cars run. The south ones are shut when nothing moves.
    if (!ctl.doorA && live) { yield 0.8; ctl.doorA = 1; }
    quiet = moving ? 0 : quiet + 1;
    if (quiet > 14 && ctl.doorB) { ctl.doorB = 0; yield 0.5; }
    notes.barn = moving ? "watching the car" : live ? "writing on the slate" : "waiting for the current";
    yield 0.8;
  }
}

export const crews = {
  boilers: fireman, pumps: tender, north: engineer("north"), south: engineer("south"),
  shaft: oiler, dynamos: minder, board: electrician, barn: starter,
};
export { LIFTS };

import { psi } from "../mill/millEngine.js";
import { clamp } from "../maths.js";
import { RATIO } from "./firstPlan.js";
// The crew of the first mill: the fireman, the engineer, the head sawyer, and the two who turn the screws.
// Each is a generator that looks at the works, does one thing, and yields the seconds until the next. A hand
// leaves alone what the visitor has taken.
const { max, min } = Math;

function* fireman(w) {
  const { ctl, boiler: b } = w;
  if (!w.crew.fire) return void (yield 0.6);
  const p = b.pressure / psi;
  // A cold grate: split wood, a match, and slabs on it.
  if (!w.lit) {
    ctl.damper = ctl.door = 1;
    yield 2;
    if (!w.wood) { w.act("wood"); yield 2; }
    if (w.crew.fire) w.act("match");
    yield 4;
  }
  ctl.damper = p > 81 ? 0 : p < 76 ? 1 : ctl.damper;
  if (b.fuel < (p < 64 ? 0.8 : 0.6) && p < 80) {
    yield 0.5;
    ctl.door = 1;
    yield 1.2;
    for (let i = 0; i < 3 && b.fuel < 0.85 && w.crew.fire; i++) { w.act("slab"); yield 1.8; }
    if (w.crew.fire) ctl.door = 0;
  } else ctl.door = 0;
  yield 0.8;
}

function* engineer(w) {
  const { ctl, engine: e, boiler: b } = w;
  if (!w.crew.engine) return void (yield 0.6);
  ctl.bar = 0;
  // The water is his, for his engine drives the pump.
  ctl.pump = b.water > 0.72 ? 0 : b.water < 0.35 ? 1 : b.water < 0.48 ? 0.75 : b.water > 0.6 ? min(ctl.pump, 0.35) : max(ctl.pump, 0.45);
  if (e.oil < 0.4) { w.act("cups"); yield 1.5; }
  if (b.pressure < 45 * psi && e.ratio < 0.5) return void (yield 1);
  if (e.ratio < 0.5) {
    // From cold: water out, a little steam, and off the dead centre if she stands there.
    ctl.cocks = 1;
    yield 0.8;
    if (e.onCentre) { ctl.throttle = 0; ctl.bar = 1; for (let i = 0; i < 20 && e.off < 0.5; i++) yield 0.2; ctl.bar = 0; }
    if (!w.crew.engine) return;
    ctl.throttle = max(ctl.throttle, 0.2);
    yield 1;
    if (ctl.throttle < 0.45) ctl.throttle += 0.05;
    return;
  }
  if (e.condensate < 0.1) ctl.cocks = 0;
  if (e.knocking) ctl.cocks = 1;
  if (ctl.throttle < 1 && e.condensate < 0.2) ctl.throttle = min(1, ctl.throttle + 0.12);
  yield 0.8;
}

function* sawyer(w) {
  const { ctl, log } = w;
  if (!w.crew.saw) return void (yield 0.5);
  if (w.engine.ratio < 0.85 && !w.inCut) { ctl.lever = 0; return void (yield 0.8); }
  // Home again once the board is off, or if there is nothing to saw.
  if (!log || w.passed || !(log.set > log.cut)) { ctl.lever = w.home ? 0 : -1; return void (yield 0.3); }
  if (!ctl.dogs) { ctl.lever = 0; return void (yield 0.5); }
  // He waits until the screws are still.
  if (w.home && ctl.lever <= 0) { yield 1.6; if (w.crew.saw && w.ctl.dogs && w.log && w.log.set > w.log.cut) ctl.lever = 0.8; return void (yield 0.3); }
  // He hears how she pulls, and gives so much as she bears.
  const r = w.saw / (w.engine.speed * 2 * Math.PI * RATIO), way = r < 0.8 ? -0.12 : r < 0.88 ? -0.04 : r > 0.93 ? 0.05 : 0;
  ctl.lever = clamp(ctl.lever + way, w.meets ? 0.15 : 0.8, 1);
  yield 0.3;
}

function* setters(w) {
  const { ctl } = w;
  if (!w.crew.set) return void (yield 0.6);
  if (!w.home) return void (yield 0.4);
  if (!w.log) {
    ctl.dogs = 0;
    yield 1.6;
    if (w.crew.set) w.act("log");
    yield 1.6;
  }
  if (!w.crew.set || !w.log) return;
  if (!ctl.dogs) { ctl.dogs = 1; yield 1; }
  // Two rounds after the slab: that makes a plank of two inches.
  const { log } = w, fresh = w.passed || !(log.set > log.cut);
  if (fresh) for (let i = 0, n = log.set ? 2 : 1; i < n && w.crew.set && w.log === log; i++) { w.act("screws"); yield 0.5; }
  yield 0.5;
}
export const crews = { fireman, engineer, sawyer, setters };

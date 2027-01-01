import { psi } from "../power/powerBoilerSim.js";
import { clamp } from "../maths.js";
// The three hands of the first station: the fireman, the engineer, and the dynamo tender, who has
// the board as well. Each is a generator that looks at the works, does one thing, and yields the
// seconds until the next. A hand leaves alone what the visitor has taken.
const { abs, max, min } = Math;
const VOLTS = 110;

function* fireman(w) {
  const { ctl, boiler: b } = w;
  if (!w.crew.fire) return void (yield 0.6);
  const p = b.pressure / psi;
  // A cold grate: wood, a match, and coal on it.
  if (!w.lit) {
    ctl.damper = ctl.door = 1;
    yield 2;
    if (!w.wood) { w.act("wood"); yield 2; }
    if (w.crew.fire) w.act("match");
    yield 4;
  }
  // The glass comes first.
  ctl.feed = b.water > 0.68 ? 0 : b.water < 0.3 ? 1 : b.water < 0.45 ? 0.8 : b.water > 0.58 ? min(ctl.feed, 0.35) : max(ctl.feed, 0.4);
  if (p < 25) ctl.feed = 0;
  ctl.damper = p > 98 ? 0 : p < 94 ? 1 : ctl.damper;
  ctl.blow = 0;
  ctl.steam = p > 30 ? 1 : ctl.steam;
  if (b.clinker > 0.4 || b.coal < (p < 88 ? 0.75 : 0.55) || (b.coal < 0.3 && p < 100)) {
    yield 0.5;
    ctl.door = 1;
    yield 1.1;
    if (b.clinker > 0.4 && w.crew.fire) { w.act("rake"); yield 1.8; }
    for (let i = 0; i < 4 && b.coal < 0.8 && w.crew.fire; i++) { w.act("coal"); yield 1.2; }
    if (w.crew.fire) ctl.door = 0;
  } else ctl.door = 0;
  yield 0.7;
}

function* engineer(w) {
  const { ctl, engine: e } = w;
  if (!w.crew.engine) return void (yield 0.6);
  ctl.bar = 0;
  if (e.oil < 0.4) { w.act("cups"); yield 1.5; }
  if (w.pipe < 60 * psi && w.engine.ratio < 0.5) return void (yield 1);
  if (e.ratio < 0.5) {
    // From cold: water out, a little steam, and off the dead centre if she stands there.
    ctl.cocks = 1;
    yield 0.8;
    if (e.onCentre) { ctl.throttle = 0; ctl.bar = 1; for (let i = 0; i < 20 && e.off < 0.5; i++) yield 0.2; ctl.bar = 0; }
    if (!w.crew.engine) return;
    ctl.throttle = max(ctl.throttle, 0.1);
    yield 1;
    if (ctl.throttle < 0.3) ctl.throttle += 0.04;
    return;
  }
  if (e.water < 0.1 && e.ratio > 0.3) ctl.cocks = 0;
  if (e.knocking) ctl.cocks = 1;
  if (ctl.throttle < 1 && e.water < 0.2) ctl.throttle = min(1, ctl.throttle + 0.12);
  yield 0.8;
}

function* tender(w) {
  const { ctl, mains } = w, [one, two] = mains.machines;
  if (w.crew.board) for (const m of mains.machines) {
    const id = "brushes" + m.n;
    if (abs(ctl[id] - m.neutral) > 0.1) ctl[id] = clamp(m.neutral, -1, 1);
    if (m.oil < 0.35) { w.act("cup", m.n); yield 0.8; }
    if (m.black > 0.45 && w.engine.ratio > 0.3) { w.act("sand", m.n); yield 0.8; }
  }
  if (!w.crew.board) return void (yield 0.6);
  if (w.engine.ratio < 0.9) return void (yield 0.8);
  const turn = (m, by) => { ctl["field" + m.n] = clamp(ctl["field" + m.n] + clamp(by, -0.05, 0.05)); };
  const on = mains.machines.filter((m) => ctl["main" + m.n]);
  if (!on.length) {
    // The first machine is brought up alone. Its wires come one after another.
    for (const id of ["stores", "hotels", "streets"]) if (mains.volts < 20 && ctl[id]) ctl[id] = 0;
    const m = one.burnt ? two : one;
    if (abs(m.volts - VOLTS) < 2.5) { ctl["main" + m.n] = 1; yield 1; } else turn(m, (VOLTS - m.volts) * (m.volts < 60 ? 0.02 : 0.0035));
    return void (yield 0.35);
  }
  // The pressure for all, and the load alike on both.
  const wrong = VOLTS - mains.volts;
  for (const m of on) turn(m, wrong * 0.0035 + (on.length > 1 ? ((mains.amps / 2 - m.amps) / 255) * 0.02 : 0));
  if (on.length === 1 && mains.amps > 40) {
    const m = on[0] === one ? two : one;
    if (!m.burnt) { if (abs(m.volts - mains.volts) < 1.6) { ctl["main" + m.n] = 1; yield 0.8; } else turn(m, (mains.volts - m.volts) * (m.volts < 60 ? 0.02 : 0.0035)); }
  }
  if (abs(wrong) < 4) for (const id of ["shed", "stores", "hotels", "streets"]) if (!ctl[id] && !w.off[id] && w.engine.ratio > 0.975 && (on.length > 1 || mains.amps < 60) && (w.pipe > 74 * psi || mains.amps < 60)) { ctl[id] = 1; yield 1.4; break; }
  if (Object.values(mains.wires).some((x) => x.dead > 0.06)) w.act("renew");
  yield 0.35;
}
export const crews = { fireman, engineer, tender };

import { nextOf, Path } from "../rails/track.js";
import { Hoist } from "../lakeline/hoist.js";
import { FILL, Landing, TON } from "../lakeline/landing.js";
import { Line } from "./rails.js";
// The lake railway as tracks, switches, turntables and cars that stand by themselves.
// The engine still runs on one line at a time. It is laid from the tracks as the
// switches stand, begins behind her and ends ahead of her, so that ahead is always
// where she looks. A thrown switch or a turned table lays it anew. No drawing here,
// so the tests can work the yards. Lengths in metres, u along a track, s along the line. The bin and the
// rope at the two ends are machines by themselves, see src/lakeline/. crew tells which of them has hired
// hands. Without those somebody has to work them.
const { abs, hypot, max, min, PI } = Math;
const MAIN = 0;
const ROOM = 2.15; // from centre line to centre line, for one car to pass another
const NARROW = 13.4; // from a switch to where cars on the two tracks clear each other
const BLADES = [-2, 6]; // a switch cannot be thrown under a train that stands here
const TURNING = 18; // seconds for half a turn
const LINK = 0.6; // metres more than usual between two cars that a hand can still couple

export class Yard {
  constructor(railways, plan, spec) {
    const line = (name) => new Line(railways[name]);
    this.spec = spec;
    this.plan = plan;
    this.limits = plan.limits;
    this.each = spec.cars.length + spec.cars.gap;
    this.tracks = [line("lake"), line("lakeLoop"), line("pikeLoop")];
    this.wharf = line("wharf");
    // out is the way along the line that leads out of town to the turntable.
    this.ends = [["lake", -1, "Lake Union"], ["pike", 1, "Pike Street"]].map(([key, out, name], i) => {
      const { loop: [a, b], table, stage, kip } = plan[key], [inner, outer] = out > 0 ? [a, b] : [b, a];
      return { key, out, name, loop: i + 1, inner, outer, table, stage, kip };
    });
    this.switches = this.ends.flatMap(({ key, name, out, loop, inner, outer }) => [
      { id: key + "Inner", name: `the first switch at ${name}`, at: inner, way: out, loop },
      { id: key + "Outer", name: `the switch by the table at ${name}`, at: outer, way: -out, loop },
    ]);
    this.tables = this.ends.map(({ key, name, table }) => ({ id: key, name: `the turntable at ${name}`, at: table, r: plan.radius }));
    this.events = [];
    this.crew = { landing: false, hoist: false };
    this.landing = new Landing(plan.lake.stage, (spec.cars.mass - spec.cars.tare) / TON);
    this.hoist = new Hoist(this);
    this.pours = []; // coal that falls out of the bin: { u, car }, without a car on the track
    this.clear();
  }
  get rope() { return this.hoist.rope; }
  get delivered() { return this.hoist.delivered; }
  get ropeLeft() { return this.hoist.secondsLeft; }
  clear() {
    for (const s of this.switches) s.set = 0;
    for (const t of this.tables) Object.assign(t, { angle: 0, turning: null });
    this.cuts = []; // cars that stand by themselves: { cars: [{ load, track, u }] }
    this.hoist.clear();
    this.landing.clear();
  }
  say(type, detail) {
    if (this.events.length < 50) this.events.push([type, detail]);
  }
  take() {
    const { events } = this;
    this.events = [];
    return events;
  }

  // Put the engine with her cars where the story begins, all switches set for the line.
  reset(loco) {
    this.clear();
    this.loco = loco;
    loco.yard = this;
    const { front, way = 1, length } = this.spec;
    this.lay({ track: MAIN, u: front - (way * length) / 2, way });
  }

  // --- The line under the engine. ---
  walk(track, u, way) {
    const parts = [], switches = [], { limits, tracks } = this;
    for (let n = 0; n < 12; n++) {
      if (track !== MAIN) {
        // Along a loop, and through the switch at the end of it.
        const end = way > 0 ? tracks[track].length : 0;
        const sw = this.switches.find((s) => s.loop === track && s.way === -way);
        parts.push({ track, a: u, b: end });
        switches.push(sw);
        if (!sw.set) return { parts, switches, stop: { kind: "switch", sw } };
        [track, u] = [MAIN, sw.at];
        continue;
      }
      const limit = way > 0 ? (this.rope ? this.ends[1].kip[0] - 1 : limits[1]) : limits[0];
      const next = [
        ...this.switches.map((sw) => ({ at: sw.at, sw })),
        ...this.tables.filter((t) => t.turning).map((table) => ({ at: table.at - way * table.r, table })),
        { at: limit, end: true },
      ].filter((q) => (q.at - u) * way > 1e-6).sort((a, b) => (a.at - b.at) * way);
      for (const q of next) {
        if (q.sw) {
          switches.push(q.sw);
          if (!q.sw.set) continue;
          parts.push({ track, a: u, b: q.at });
          if (q.sw.way !== way) return { parts, switches, stop: { kind: "switch", sw: q.sw } };
          track = q.sw.loop;
          u = way > 0 ? 0 : tracks[track].length;
          break;
        } else {
          // Rails lie a little beyond the block, and the line runs on over them.
          const last = q.end && !this.rope ? (way > 0 ? tracks[MAIN].length : 0) : q.at;
          parts.push({ track, a: u, b: last });
          return { parts, switches, stop: { kind: q.table ? "table" : this.rope && way > 0 ? "rope" : "end", over: abs(last - q.at) } };
        }
      }
      if (track === MAIN) break;
    }
    // She stands beyond the last mark, as when the rope goes out behind her.
    const u1 = u + way * 0.5;
    parts.push({ track, a: u, b: u1 });
    return { parts, switches, stop: { kind: "end", over: 0 } };
  }
  // Lay the line from a place under the engine, with ahead on one side of it.
  lay({ track, u, way }) {
    const { loco } = this, back = this.walk(track, u, -way), front = this.walk(track, u, way);
    const parts = [...back.parts.map(({ track, a, b }) => ({ track, a: b, b: a })).reverse(), ...front.parts];
    // The two pieces that meet under her are one.
    const k = back.parts.length;
    parts.splice(k - 1, 2, { track, a: parts[k - 1].a, b: parts[k].b });
    const path = this.path = new Path(this.tracks, parts);
    loco.line = path;
    loco.s = path.find(track, u) + loco.spec.length / 2;
    loco.rake.s = loco.s - loco.spec.length;
    this.free = [back.stop.over ?? 0, path.length - (front.stop.over ?? 0)];
    this.stops = [back.stop, front.stop];
    const marks = [...back.switches, ...front.switches].map((sw) => ({ sw, s: this.blades(sw) })).filter((m) => m.s !== null);
    this.marks = marks.sort((a, b) => a.s - b.s);
    loco.wet = loco.spec.wet.flatMap(([a, b, w]) => {
      const p = path.find(MAIN, a), q = path.find(MAIN, b);
      return p === null || q === null ? [] : [[min(p, q), max(p, q), w]];
    });
    this.meet();
  }
  // A switch on her line. One that is set against the siding she stands on ends the line.
  blades(sw) {
    return this.path.find(MAIN, sw.at) ?? this.path.find(sw.loop, sw.way > 0 ? 0 : this.tracks[sw.loop].length);
  }
  // Lay it anew after something changed. The engine stays where she is.
  relay() {
    this.lay(this.path.spot(this.loco.s - this.loco.spec.length / 2));
  }
  // Which cars she can couple to on her line, and what stands foul of it.
  meet() {
    const { path, loco, spec: { cars } } = this, half = cars.length / 2;
    const middle = loco.s - loco.spec.length / 2;
    let [low, high] = this.free;
    const stops = [...this.stops];
    loco.meets = { ahead: null, behind: null };
    for (const cut of this.cuts) {
      const at = cut.cars.map((c) => path.find(c.track, c.u));
      if (at.every((s) => s !== null)) {
        const a = min(...at) - half, b = max(...at) + half;
        if (a > middle) { if (!loco.meets.ahead || a < loco.meets.ahead.s) loco.meets.ahead = { cut, s: a }; }
        else if (!loco.meets.behind || b > loco.meets.behind.s) loco.meets.behind = { cut, s: b };
        continue;
      }
      // On another track, but perhaps too near to pass.
      const body = cut.cars.flatMap((c) => [-half, 0, half].map((d) => this.tracks[c.track].at(c.u + d)));
      for (const s of this.near(body)) {
        if (s > loco.nose && s - 1 < high) { high = s - 1; stops[1] = { kind: "foul" }; }
        if (s < loco.rear && s + 1 > low) { low = s + 1; stops[0] = { kind: "foul" }; }
      }
    }
    loco.bounds = [low, high];
    this.halt = stops;
  }
  // Places on the line within reach of any of these points.
  near(points) {
    const found = [], { path } = this;
    for (let i = 1; i < path.points.length; i++) {
      const [x, y] = path.points[i];
      if (hypot(x - points[0][0], y - points[0][1]) > 60) continue;
      for (let s = path.arc[i - 1]; s < path.arc[i]; s += 0.5) {
        const [a, b] = path.at(s);
        if (points.some((p) => hypot(p[0] - a, p[1] - b) < ROOM)) found.push(s);
      }
    }
    return found;
  }

  // --- Coupling and uncoupling. ---
  // Cars that the engine lets go. s is the middle of each on her line, the nearest first.
  leave(cars, places) {
    const { path, each } = this;
    cars.forEach((car, i) => {
      const { track, u } = path.spot(places[i]);
      Object.assign(car, { track, u });
    });
    // They stand coupled to whatever they touch.
    const touch = (cut) => cut.cars.some((c) => {
      const s = path.find(c.track, c.u);
      return s !== null && places.some((p) => abs(p - s) < each + 0.6);
    });
    const beside = this.cuts.filter(touch);
    this.cuts = this.cuts.filter((c) => !beside.includes(c));
    this.cuts.push({ cars: [...cars, ...beside.flatMap((c) => c.cars)] });
    this.meet();
  }
  // Every place where two cars are coupled or could be, for a hand on the ground: { at, link, act }.
  // at is the spot in the town, and act() pulls the pin or puts it in.
  couplings() {
    const { loco, path, each, tracks } = this, found = [], still = abs(loco.v) < 0.3, { gap, length } = this.spec.cars;
    const at = (c, d = 0) => [...tracks[c.track].at(c.u + d)];
    const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
    const strings = [[loco.behind, loco.placesBehind(), loco.rake.s, true], [loco.before, loco.placesBefore(), loco.s, false]];
    for (const [cars, places, from, back] of strings) for (const i of cars.keys()) {
      const s = i ? (places[i - 1] + places[i]) / 2 : from + ((back ? -1 : 1) * gap) / 2;
      found.push({ at: [...path.at(s)], link: true, still, act: () => loco.setOut(i, back) > 0 });
    }
    const cuts = this.cuts.map((cut) => ({ cut, cars: [...cut.cars].sort((a, b) => a.track - b.track || a.u - b.u) }));
    for (const { cut, cars } of cuts) for (let i = 1; i < cars.length; i++)
      if (cars[i].track === cars[i - 1].track) found.push({ at: mid(at(cars[i - 1]), at(cars[i])), link: true, still: true, act: () => { this.cuts = this.cuts.filter((c) => c !== cut).concat({ cars: cars.slice(0, i) }, { cars: cars.slice(i) }); this.meet(); this.say("pin"); return true; } });
    // Two strings that stand close enough together.
    for (const [i, a] of cuts.entries()) for (const b of cuts.slice(i + 1)) for (const [p, q] of [[a.cars.at(-1), b.cars[0]], [b.cars.at(-1), a.cars[0]]])
      if (p.track === q.track && abs(q.u - p.u - each) < LINK) found.push({ at: mid(at(p), at(q)), link: false, still: true, act: () => { this.cuts = this.cuts.filter((c) => c !== a.cut && c !== b.cut).concat({ cars: [...a.cars, ...b.cars] }); this.meet(); this.say("link"); return true; } });
    for (const [way, met] of [[1, loco.meets.ahead], [-1, loco.meets.behind]]) if (met) {
      const end = way > 0 ? loco.nose : loco.rear, apart = (met.s - end) * way;
      if (apart < gap + LINK) found.push({ at: [...path.at((met.s + end) / 2)], link: false, still, act: () => { loco.v = loco.rim = loco.rake.v = 0; loco.hitch(met.cut, way); this.say("link"); return true; } });
    }
    return found.filter((q) => q.at.every(Number.isFinite) && length);
  }
  // Cars that she runs up against. They come with her, the nearest first.
  join(cut) {
    this.cuts = this.cuts.filter((c) => c !== cut);
    const { path, loco } = this, middle = loco.s - loco.spec.length / 2, far = (c) => abs(path.find(c.track, c.u) - middle);
    const cars = [...cut.cars].sort((a, b) => far(a) - far(b));
    this.meet();
    return cars;
  }

  // --- Switches and tables. ---
  // Whether a train or a car stands on the blades.
  occupied(sw) {
    const on = (track, u) => {
      const d = track === MAIN ? (u - sw.at) * sw.way : track === sw.loop ? (sw.way > 0 ? u : this.tracks[track].length - u) : Infinity;
      return d > BLADES[0] && d < BLADES[1];
    };
    const { loco, path } = this, half = this.spec.cars.length / 2;
    for (let s = loco.rear; s < loco.nose + 1; s++) {
      const { track, u } = path.spot(min(s, loco.nose));
      if (on(track, u)) return true;
    }
    return this.cuts.some((cut) => cut.cars.some((c) => [-half, 0, half].some((d) => on(c.track, c.u + d))));
  }
  // Why not, or nothing when it is done.
  throw(sw) {
    if (this.occupied(sw)) return "occupied";
    sw.set = 1 - sw.set;
    this.relay();
    this.say("switch", sw);
    return null;
  }
  to(sw, set = sw.set) { return set ? "siding" : "line"; }
  // The switch that she comes to next. way is 1 ahead, -1 behind and 0 for the nearer.
  next(way) {
    return nextOf(this.marks.filter((m) => !this.occupied(m.sw)), this.loco, way);
  }
  // The table she stands on, if she is on it and nowhere beside it.
  table() {
    const { loco, path } = this, ends = [path.spot(loco.s), path.spot(loco.s - loco.spec.length)];
    return this.tables.find((t) => ends.every((e) => e.track === MAIN && abs(e.u - t.at) <= t.r + 0.02)) ?? null;
  }
  // Whether anything stands on a table, or half on it.
  covered(table) {
    const { loco, path } = this, half = this.spec.cars.length / 2, on = (track, u) => track === MAIN && abs(u - table.at) < table.r;
    for (let s = loco.rear; s < loco.nose + 1; s++) { const { track, u } = path.spot(min(s, loco.nose)); if (on(track, u)) return true; }
    return this.cuts.some((cut) => cut.cars.some((c) => [-half, 0, half].some((d) => on(c.track, c.u + d))));
  }
  // The table that she stands on goes round with her. One that is named may be empty.
  turn(which = null) {
    const { loco } = this, table = this.table();
    if (loco.held || which?.turning) return "turning";
    if (which && which !== table) {
      if (this.covered(which)) return "occupied";
      which.turning = { from: which.angle, t: 0, empty: true };
      this.relay();
      this.say("turn", which);
      return null;
    }
    if (!table) return "off";
    if (loco.behind.length || loco.before.length) return "cars";
    if (loco.v) return "moving";
    Object.assign(loco.ctl, { throttle: 0, brake: 1 });
    loco.held = true;
    table.turning = { from: table.angle, t: 0 };
    this.say("turn", table);
    return null;
  }
  // Half a turn, slow at both ends.
  swing(table, dt) {
    const { loco, path } = this, turn = table.turning;
    turn.t = min(1, turn.t + dt / TURNING);
    table.angle = turn.from + PI * turn.t * turn.t * (3 - 2 * turn.t);
    if (turn.t < 1) return;
    table.angle = (turn.from + PI) % (2 * PI);
    table.turning = null;
    if (turn.empty) { this.relay(); return void this.say("turned", null); }
    loco.held = false;
    const { u, way } = path.spot(loco.s - loco.spec.length / 2);
    this.lay({ track: MAIN, u: 2 * table.at - u, way: -way });
    this.say("turned", table);
  }

  // --- Coal in and coal out. ---
  // The cars that the engine holds, as places on the tracks.
  *held() {
    const { loco, path } = this;
    for (const [cars, places] of [[loco.behind, loco.placesBehind()], [loco.before, loco.placesBefore()]])
      for (const [i, car] of cars.entries()) yield [car, path.spot(places[i])];
  }
  *standing() {
    if (this.loco.v === 0) yield* this.held();
    for (const cut of this.cuts) for (const car of cut.cars) yield [car, car];
  }
  get lakeEnd() { return this.ends[0]; }
  get pikeEnd() { return this.ends[1]; }
  // Cars that stand under the bin, each with its chute: { car, u, gate }.
  under() {
    const { landing } = this;
    return [...this.standing()].flatMap(([car, { track, u }]) => { const gate = track === MAIN ? landing.gate(u) : -1; return gate < 0 ? [] : [{ car, u, gate }]; }).sort((a, b) => a.u - b.u);
  }
  fillable() { return this.under().filter(({ car }) => car.load < 1).length; }
  // Coal runs through every chute that is open. It stops by itself when the heap reaches the lip, but
  // where there is no car it falls on the track. A hired gang fills one car after another.
  fill(dt) {
    const { landing, crew } = this, { chutes } = landing.ctl, under = this.under();
    if (crew.landing) {
      const next = landing.bin > 0.01 ? under.find(({ car }) => car.load < 1) : null;
      chutes.fill(0);
      if (next) chutes[next.gate] = 1;
    }
    this.pours = [];
    chutes.forEach((open, gate) => {
      if (!open) return;
      const at = under.find((q) => q.gate === gate), most = (landing.carTons * dt) / FILL;
      if (!at) {
        // On what goes by it is lost as well.
        const got = landing.draw(most);
        landing.lost += got;
        if (got) { this.pours.push({ u: landing.gates[gate], car: null }); this.say("spill", got); }
        return;
      }
      const { car, u } = at;
      if (car.load >= 1) return;
      if (!car.load) this.say("fill", car);
      const got = landing.draw(min(most, (1 - car.load) * landing.carTons));
      if (!got) return;
      car.load = car.load + got / landing.carTons > 0.9999 ? 1 : car.load + got / landing.carTons;
      this.pours.push({ u, car });
      if (car.load === 1) { this.say("full", car); if (!this.fillable()) this.say("filled"); }
    });
    if (this.pours.length) this.loco.weigh();
    return this.pours.length > 0;
  }
  onKip() {
    const [a, b] = this.pikeEnd.kip, half = this.spec.cars.length / 2;
    return this.cuts.find((c) => c.cars.every((q) => q.track === MAIN && q.u - half > a - 0.3 && q.u + half < b + 0.3)) ?? null;
  }
  // Loaded cars that stand on the kip by themselves go to the rope.
  ready() {
    const { loco, path } = this, [a, b] = this.pikeEnd.kip, half = this.spec.cars.length / 2;
    const cut = this.cuts.find((c) => c.cars.some((q) => q.load > 0) && c.cars.every((q) => q.track === MAIN && q.u - half > a - 0.3 && q.u + half < b + 0.3));
    if (!cut) return null;
    // The engine has to be off the kip and clear of the cars.
    const clear = [loco.nose, loco.rear].every((s) => { const e = path.spot(s); return e.track !== MAIN || e.u < a - 1; });
    return clear ? cut : null;
  }
  // Returns true while something moves that is not the engine.
  step(dt) {
    let moved = false;
    for (const t of this.tables) if (t.turning) { this.swing(t, dt); moved = true; }
    if (this.fill(dt)) moved = true;
    if (this.landing.step(dt, this.crew.landing, (type, detail) => this.say(type, detail))) moved = true;
    if (this.hoist.step(dt)) moved = true;
    return moved;
  }
  get busy() {
    return !!this.rope || this.pours.length > 0 || this.hoist.wait > 0 || this.tables.some((t) => t.turning);
  }

  // --- What there is to do next. ---
  // The guide and the hired engineer all go by this: { id, text, act }. act is
  // "drive" with way, 1 ahead and -1 back, most, the speed that is safe, and room, the metres that are
  // left; "throw" with sw and way; "pin", "table", "fill", "shut", "hook", "rope" or "wait". out is
  // measured from the first switch of a yard toward its end.
  aim() {
    const { loco, path, spec, landing } = this, { behind, before } = loco, here = path.spot(loco.s - spec.length / 2);
    const u = here.track === MAIN ? here.u : (this.ends[here.track - 1].out > 0 ? this.ends[here.track - 1].inner : this.ends[here.track - 1].outer) + here.u;
    const cars = [...behind, ...before], loads = cars.filter((c) => c.load > 0.5).length, half = spec.cars.length / 2;
    const say = (id, text, act = "wait", more = {}) => ({ id, text, act, ...more });
    const drive = (id, text, way, most, room, more) => say(id, text, "drive", { way, most, room, ...more });
    const yards = (m) => Math.ceil(m / 0.9144), free = (way) => (way > 0 ? loco.bounds[1] - loco.nose : loco.rear - loco.bounds[0]);
    // Metres from the middle of the engine along her line to a place on the main track.
    const to = (v) => { const s = path.find(MAIN, v); return s === null ? null : s - (loco.s - spec.length / 2); };
    const end = this.ends.find((e) => (u - e.inner) * e.out > -45);
    if (loco.held) return say("turning", "The crew is walking the table round. Keep your hands off the throttle.");
    if (loco.before.length && !behind.length) return say("ahead", "The cars are before the engine. Pull the pin, run round them, and take them from the other side.", "pin");
    if (!end) {
      const cityward = here.way > 0, goal = this.ends[loads ? 1 : 0], near = abs((to(goal.inner) ?? 1e3)) - 25;
      if (cars.length) return loads ? (cityward ? drive("toPike", "Take the coal to Pike Street.", 1, 9, near) : drive("toPike", "Put the bar forward and take the coal to Pike Street.", 1, 9, near))
        : cityward ? drive("toLake", "Back the empty cars to Lake Union.", -1, 6, near) : drive("toLake", "Take the empty cars to Lake Union.", 1, 9, near);
      const met = loco.meets.ahead ? 1 : loco.meets.behind ? -1 : 0;
      const text = this.cuts.length ? `Your cars are at ${abs(this.cuts[0].cars[0].u - this.ends[0].table) < 200 ? "Lake Union" : abs(this.cuts[0].cars[0].u - this.ends[1].table) < 200 ? "Pike Street" : "a stand on the line"}.` : this.rope ? "The rope has your cars at Pike Street." : "";
      if (met) return drive("fetch", text, met, 6, met > 0 ? loco.meets.ahead.s - loco.nose : loco.rear - loco.meets.behind.s);
      return this.rope ? drive("fetch", text, here.way, 6, near) : say("none", text);
    }
    const { out, name } = end, [first, second] = this.switches.filter((s) => s.loop === end.loop), long = abs(end.outer - end.inner);
    const along = (v) => (v - end.inner) * out, at = along(u), outward = here.way === out, pike = end === this.pikeEnd;
    const cut = this.cuts.find((c) => c.cars.every((q) => q.track === MAIN && along(q.u) > -30));
    const set = (sw, siding) => {
      if (sw.set === +siding) return null;
      const s = this.blades(sw), way = s === null ? 0 : Math.sign(s - (loco.s - spec.length / 2)) || 1;
      return say("throw", `Have ${sw.name} set for the ${siding ? "siding" : "line"}.`, "throw", { sw, way });
    };
    if (outward) {
      if (behind.length) {
        const [tail, head] = [loco.tail, loco.rake.s].map((s) => path.spot(s)), clear = tail.track === MAIN ? along(tail.u) : 0;
        const over = head.track === MAIN ? along(head.u) - (long - NARROW) : 0;
        if (at < 0 && first.set) return set(first, false);
        if (over > 0 && !first.set) return drive("tooFar", `Too far. The cars stand in the way of the siding. Back up ${yards(over) + 1} yards.`, -1, 1, over + 0.9);
        // At the lake they had best stand where each has its chute, and then they need not be shifted.
        const place = pike ? NARROW + 2 : along(landing.gates[0]) - half, left = place - clear;
        if (clear < NARROW) return drive("drawIn", `Draw in along the line until your last car is past the first switch${at > 0 ? `, ${yards(left)} yards more` : ""}.`, 1, 3, left);
        if (!pike && left > 0.8) return drive("drawIn", `The cars are in the clear. ${yards(left)} yards more, and each stands under its chute.`, 1, 1.6, left);
        return say("pin", "The cars are in the clear. Stop, and pull the pin.", "pin");
      }
      if (this.table()) return loco.v ? drive("onTable", "Stop. She stands right on the table.", 1, 1, max(0, to(end.table) ?? 0)) : say("table", "Turn the table.", "table");
      if (cut || this.rope || pike) {
        if (at < long && second.set !== +(here.track !== MAIN)) return set(second, here.track !== MAIN);
        const left = to(end.table) ?? 0;
        return drive("onTable", "Run ahead on to the table and stop with the whole engine on it.", left < 0 ? -1 : 1, 3, abs(left));
      }
      return say("none", "");
    }
    // She looks toward the other end of the line.
    if (behind.length) {
      if (pike && loads) {
        const [a, b] = end.kip, places = [...this.held()].map(([, p]) => p), back = loco.tail;
        if (places.every((p) => p.track === MAIN && p.u - half > a - 0.3 && p.u + half < b + 0.3)) return say("pinKip", "All on the kip. Pull the pin and draw off the kip.", "pin");
        const tail = path.spot(back), blade = this.blades(second);
        // The switch by the table has to lie for the line, once she is past it with nothing on the blades.
        if (second.set && blade !== null) return set(second, false);
        return drive("push", "Push the cars back over the table to the head of the incline.", -1, 2, tail.track === MAIN ? b - 0.9 - tail.u : free(-1));
      }
      if (pike) return (first.set !== +(here.track !== MAIN) && at > 0 && set(first, here.track !== MAIN)) || drive("away", "The cars are empty. Away to Lake Union.", 1, 5, 60);
      const under = this.under(), open = landing.ctl.chutes.some((c) => c);
      if (loads < cars.length || under.some(({ car }) => car.load < 1)) {
        if (this.pours.some((q) => q.car)) return say("filling", "Stand still. The coal is coming down.", "fill");
        if (this.fillable()) return landing.bin > 0.05 ? say("fill", "Stop here. The bin is over the cars.", "fill") : say("empty", "The bin is empty. The derrick has to fill it out of the scow.", "fill");
        const shift = this.shift();
        return drive("under", `${loads ? "Not all are full. " : ""}Set the cars under the bin and stand still.`, shift * here.way < 0 ? -1 : 1, 1, abs(shift));
      }
      if (open) return say("shut", "The cars are full. Have the chutes shut before you move.", "shut");
      return (first.set !== +(here.track !== MAIN) && at > 0 && set(first, here.track !== MAIN)) || drive("leave", "All loaded. Off brakes, full steam and sand. The hill begins at the shore.", 1, 9, 300);
    }
    if (pike && this.rope) {
      if (at > along(end.kip[0]) - 6) return drive("clear", "Draw ahead, clear of the kip.", 1, 2, max(1, at - along(end.kip[0]) + 7));
      if (this.rope.hand) return say("rope", this.hoist.loaded ? "The cars hang on the rope. Let them down to the bunker." : "The cars are empty. Wind them up.", "rope");
      return say("ropeWait", `The rope has the cars${this.rope.phase === "down" ? " going down" : this.rope.phase === "dump" ? " over the bunker" : " coming up empty"}. ${Math.ceil(this.ropeLeft / 10) * 10} seconds.`, "rope");
    }
    if (pike && cut && cut.cars.some((c) => c.load) && cut.cars.every((q) => q.u > end.kip[0])) {
      if (!this.ready()) return drive("clear", "Draw ahead, clear of the kip.", 1, 2, 8);
      return say("hook", this.crew.hoist ? "The gang makes the rope fast." : "Climb down, and make the rope fast to the cars.", "hook");
    }
    if (cut) {
      const near = along(max(...cut.cars.map((c) => c.u * out)) * out), inside = near < long;
      const back = () => drive("couple", inside ? "Bar back, and back on to the cars at a walk." : "Back on to the empty cars at a walk.", -1, 1.6, loco.meets.behind ? loco.rear - loco.meets.behind.s + 0.1 : 20);
      const past = () => { const s = this.blades(first); return s === null ? 40 : max(1, s + BLADES[1] + 1 - loco.rear); };
      // The empties on the kip are behind her. Those in the loop have to be passed on the siding.
      if (!inside) return second.set && here.track === MAIN && at < long ? set(second, false) : back();
      if (here.track === MAIN && at > near) return set(second, true) || drive("round", "Run down the siding, past the first switch.", 1, 3, 60);
      if (here.track !== MAIN) return first.set ? drive("round", "Run down the siding, past the first switch, and stop.", 1, 3, past()) : set(first, true);
      return first.set && this.occupied(first) ? drive("beyond", "A little farther, until she is clear of the switch.", 1, 3, past()) : set(first, false) || back();
    }
    return say("none", "");
  }
  order() { return this.aim().text; }
  // How far along the track the cars that are not full have to go, so that each has a chute.
  shift() {
    const { gates } = this.landing, us = [...this.standing()].filter(([car, p]) => car.load < 1 && p.track === MAIN).map(([, p]) => p.u);
    if (!us.length) for (const [car, p] of this.held()) if (car.load < 1 && p.track === MAIN) us.push(p.u);
    if (!us.length) return 0;
    const a = max(...us), b = min(...us), top = gates[0], low = gates.at(-1);
    // Those at the ends go under the last chutes. A car that already is under them is no reason to move the rest.
    let best = Infinity;
    for (const g of gates) { const d = g - a; if (b + d > low - 1 && abs(d) < abs(best)) best = d; }
    return best === Infinity ? top - a : best;
  }
}

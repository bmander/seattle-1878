import { Line } from "./rails.js";
// The lake railway as tracks, switches, turntables and cars that stand by themselves.
// The engine still runs on one line at a time. It is laid from the tracks as the
// switches stand, begins behind her and ends ahead of her, so that ahead is always
// where she looks. A thrown switch or a turned table lays it anew. No drawing here,
// so the tests can work the yards. Lengths in metres, u along a track, s along the line.
const { abs, hypot, max, min, sign, PI } = Math;
const MAIN = 0;
const ROOM = 2.15; // from centre line to centre line, for one car to pass another
const NARROW = 13.4; // from a switch to where cars on the two tracks clear each other
const BLADES = [-2, 6]; // a switch cannot be thrown under a train that stands here
const TURNING = 18; // seconds for half a turn
const FILL = 4.5, DUMP = 2.4; // seconds for one car
const ROPE = { pace: 6, ease: 0.6, wait: 3, stop: 22.3 }; // stop: from the end of the wharf
const REACH = 250; // how far away the switchman heeds the engine

// The tracks under a train, end to end.
class Path extends Line {
  constructor(tracks, parts) {
    const points = [], from = [];
    let s = 0;
    for (const { track, a, b } of parts) {
      const { arc, points: all, at } = tracks[track], way = b >= a ? 1 : -1;
      from.push(s);
      s += abs(b - a);
      const inner = all.filter((_, i) => arc[i] > min(a, b) + 0.05 && arc[i] < max(a, b) - 0.05);
      if (way < 0) inner.reverse();
      for (const p of [at.call(tracks[track], a), ...inner, at.call(tracks[track], b)]) {
        const last = points.at(-1);
        if (!last || hypot(p[0] - last[0], p[1] - last[1]) > 0.01) points.push([...p]);
      }
    }
    super(points);
    Object.assign(this, { parts, from });
  }
  // The place on a track that lies s along the line, and which way the line runs there.
  spot(s) {
    let i = this.parts.length - 1;
    while (i > 0 && this.from[i] > s) i--;
    const { track, a, b } = this.parts[i], way = b >= a ? 1 : -1;
    return { track, u: a + way * (s - this.from[i]), way };
  }
  // The other way round. Null for a place that the line does not touch.
  find(track, u) {
    for (const [i, p] of this.parts.entries())
      if (p.track === track && u >= min(p.a, p.b) - 0.02 && u <= max(p.a, p.b) + 0.02) return this.from[i] + abs(u - p.a);
    return null;
  }
}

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
    this.clear();
  }
  clear() {
    for (const s of this.switches) s.set = 0;
    for (const t of this.tables) Object.assign(t, { angle: 0, turning: null });
    this.cuts = []; // cars that stand by themselves: { cars: [{ load, track, u }] }
    this.rope = null;
    this.delivered = 0;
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
    this.lay({ track: MAIN, u: loco.s - loco.spec.length / 2, way: 1 });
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
  // The switch that she comes to next. way is 1 ahead, -1 behind and 0 for the nearer.
  next(way) {
    const { loco } = this, open = this.marks.filter((m) => !this.occupied(m.sw)).map((m) => ({ ...m, far: m.s > loco.s - loco.spec.length / 2 ? m.s - loco.nose : m.s - loco.rear }));
    const ahead = open.filter((m) => m.far > 0).sort((a, b) => a.far - b.far)[0], behind = open.filter((m) => m.far <= 0).sort((a, b) => b.far - a.far)[0];
    const best = way > 0 ? ahead : way < 0 ? behind : !ahead || behind && -behind.far < ahead.far ? behind : ahead;
    return best && abs(best.far) < REACH ? best : null;
  }
  // The table she stands on, if she is on it and nowhere beside it.
  table() {
    const { loco, path } = this, ends = [path.spot(loco.s), path.spot(loco.s - loco.spec.length)];
    return this.tables.find((t) => ends.every((e) => e.track === MAIN && abs(e.u - t.at) <= t.r + 0.02)) ?? null;
  }
  turn() {
    const { loco } = this, table = this.table();
    if (loco.held) return "turning";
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
  // Under the bin the cars fill one after another.
  fill(dt) {
    const [a, b] = this.lakeEnd.stage;
    let next = null;
    for (const [car, { track, u }] of this.standing())
      if (track === MAIN && u > a && u < b && car.load < 1 && (!next || u < next.u)) next = { car, u };
    this.filling = next && { car: next.car, u: next.u };
    if (!next) return false;
    if (!next.car.load) this.say("fill", next.car);
    next.car.load = min(1, next.car.load + dt / FILL);
    this.loco.weigh();
    if (next.car.load === 1 && this.fillable() === 0) this.say("filled");
    return true;
  }
  fillable() {
    const [a, b] = this.lakeEnd.stage;
    return [...this.standing()].filter(([car, { track, u }]) => track === MAIN && u > a && u < b && car.load < 1).length;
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
  haul(dt) {
    const { rope, wharf, each } = this;
    if (!rope) {
      const cut = this.ready();
      this.wait = cut ? (this.wait ?? 0) + dt : 0;
      if (this.wait < ROPE.wait) return false;
      this.wait = 0;
      const start = this.pikeEnd.kip[0], cars = [...cut.cars].sort((a, b) => b.u - a.u); // the seaward one first
      this.cuts = this.cuts.filter((c) => c !== cut);
      const far = wharf.length - ROPE.stop - (cars[0].u - start) - each / 2;
      this.rope = { phase: "down", cars: cars.map((car) => ({ car, w: car.u - start })), d: 0, v: 0, far, i: 0, loads: cars.filter((c) => c.load > 0.5).length };
      this.relay();
      this.say("lower", cars.length);
      return true;
    }
    if (rope.phase === "dump") {
      const { car } = rope.cars[rope.i];
      if (car.load === 1) this.say("dump", car);
      car.load = max(0, car.load - dt / DUMP);
      if (!car.load && ++rope.i === rope.cars.length) {
        rope.phase = "up";
        this.delivered += rope.loads;
        this.say("raise", rope.cars.length);
      }
      return true;
    }
    const way = rope.phase === "down" ? 1 : -1, left = way > 0 ? rope.far - rope.d : rope.d;
    rope.v = min(rope.v + ROPE.ease * dt, ROPE.pace, Math.sqrt(2 * ROPE.ease * left) + 0.05);
    rope.d += way * min(left, rope.v * dt);
    if (left > 0.01) return true;
    rope.v = 0;
    if (way > 0) {
      Object.assign(rope, { phase: "dump", d: rope.far });
      return true;
    }
    this.rope = null;
    this.cuts.push({ cars: rope.cars.map(({ car }) => car) });
    this.relay();
    this.say("back", rope.cars.length);
    return true;
  }
  // Seconds until the rope has brought the cars back, more or less.
  get ropeLeft() {
    const { rope } = this;
    if (!rope) return 0;
    const run = (d) => d / ROPE.pace + ROPE.pace / ROPE.ease / 2, dump = DUMP * rope.cars.reduce((sum, { car }) => sum + car.load, 0);
    return (rope.phase === "down" ? run(rope.far - rope.d) : 0) + dump + run(rope.phase === "up" ? rope.d : rope.far);
  }

  // Returns true while something moves that is not the engine.
  step(dt) {
    let moved = false;
    for (const t of this.tables) if (t.turning) { this.swing(t, dt); moved = true; }
    if (this.fill(dt)) moved = true;
    if (this.haul(dt)) moved = true;
    return moved;
  }
  get busy() {
    return !!this.rope || !!this.filling || this.wait > 0 || this.tables.some((t) => t.turning);
  }

  // --- What there is to do next, for the slate in the cab. ---
  // out is measured from the first switch of a yard toward its end.
  order() {
    const { loco, path, spec } = this, { behind, before } = loco, here = path.spot(loco.s - spec.length / 2);
    const u = here.track === MAIN ? here.u : (this.ends[here.track - 1].out > 0 ? this.ends[here.track - 1].inner : this.ends[here.track - 1].outer) + here.u;
    const cars = [...behind, ...before], loads = cars.filter((c) => c.load > 0.5).length;
    const end = this.ends.find((e) => (u - e.inner) * e.out > -45);
    if (loco.held) return "The crew is walking the table round. Keep your hands off the throttle.";
    if (!end) {
      const cityward = here.way > 0;
      if (cars.length) return loads ? (cityward ? "Take the coal to Pike Street." : "Put the bar forward and take the coal to Pike Street.")
        : cityward ? "Back the empty cars to Lake Union." : "Take the empty cars to Lake Union.";
      return this.cuts.length ? `Your cars are at ${abs(this.cuts[0].cars[0].u - this.ends[0].table) < 200 ? "Lake Union" : abs(this.cuts[0].cars[0].u - this.ends[1].table) < 200 ? "Pike Street" : "a stand on the line"}.` : this.rope ? "The rope has your cars at Pike Street." : "";
    }
    const { out, name } = end, [first, second] = this.switches.filter((s) => s.loop === end.loop), long = abs(end.outer - end.inner);
    const along = (v) => (v - end.inner) * out, at = along(u), outward = here.way === out, pike = end === this.pikeEnd;
    const cut = this.cuts.find((c) => c.cars.every((q) => q.track === MAIN && along(q.u) > -30));
    const set = (sw, siding) => (sw.set === +siding ? "" : `Have ${sw.name} set for the ${siding ? "siding" : "line"} (T, with the bar toward it).`);
    if (outward) {
      if (behind.length) {
        const [tail, head] = [loco.tail, loco.rake.s].map((s) => path.spot(s)), clear = tail.track === MAIN ? along(tail.u) : 0;
        const over = head.track === MAIN ? along(head.u) - (long - NARROW) : 0;
        if (at < 0 && first.set) return set(first, false);
        if (over > 0 && !first.set) return `Too far. The cars stand in the way of the siding. Back up ${Math.ceil(over / 0.9144) + 1} yards.`;
        if (clear < NARROW) return `Draw in along the line until your last car is past the first switch${at > 0 ? `, ${Math.ceil((NARROW - clear) / 0.9144)} yards more` : ""}.`;
        return "The cars are in the clear. Stop, and pull the pin (Q).";
      }
      if (this.table()) return loco.v ? "Stop. She stands right on the table." : "Turn the table (R).";
      if (cut || this.rope || pike) {
        if (at < long && second.set !== +(here.track !== MAIN)) return set(second, here.track !== MAIN);
        return "Run ahead on to the table and stop with the whole engine on it.";
      }
      return "";
    }
    // She looks toward the other end of the line.
    if (behind.length) {
      if (pike && loads) {
        const [a, b] = end.kip, places = [...this.held()].map(([, p]) => p), half = spec.cars.length / 2;
        if (places.every((p) => p.track === MAIN && p.u - half > a - 0.3 && p.u + half < b + 0.3)) return "All on the kip. Pull the pin (Q) and draw off the kip.";
        const back = second.set ? set(second, false) : "";
        return back || "Push the cars back over the table to the head of the incline.";
      }
      if (pike) return first.set !== +(here.track !== MAIN) && at > 0 ? set(first, here.track !== MAIN) : "The cars are empty. Away to Lake Union.";
      if (this.filling) return "Stand still. The coal is coming down.";
      if (loads < cars.length) {
        const wait = this.fillable();
        return wait ? "Stop here. The bin is over the cars." : `${loads ? "Not all are full. " : ""}Set the cars under the bin and stand still.`;
      }
      return first.set !== +(here.track !== MAIN) && at > 0 ? set(first, here.track !== MAIN) : "All loaded. Off brakes, full steam and sand. The hill begins at the shore.";
    }
    if (pike && this.rope) return at > along(end.kip[0]) - 6 ? "Draw ahead, clear of the kip." : `The rope has the cars${this.rope.phase === "down" ? " going down" : this.rope.phase === "dump" ? " over the bunker" : " coming up empty"}. ${Math.ceil(this.ropeLeft / 10) * 10} seconds.`;
    if (pike && cut && cut.cars.some((c) => c.load) && cut.cars.every((q) => q.u > end.kip[0])) return this.ready() ? "The gang makes the rope fast." : "Draw ahead, clear of the kip.";
    if (cut) {
      const near = along(max(...cut.cars.map((c) => c.u * out)) * out), inside = near < long;
      // The empties on the kip are behind her. Those in the loop have to be passed on the siding.
      if (!inside) return second.set && here.track === MAIN && at < long ? set(second, false) : "Back on to the empty cars at a walk.";
      if (here.track === MAIN && at > near) return set(second, true) || "Run down the siding, past the first switch.";
      if (here.track !== MAIN) return first.set ? "Run down the siding, past the first switch, and stop." : set(first, true);
      return this.occupied(first) ? "A little farther, until she is clear of the switch." : set(first, false) || "Bar back, and back on to the cars at a walk.";
    }
    return "";
  }
}

import { alive } from "../time.js";
import { wrap } from "../maths.js";
import { layRoute, laying, PASS } from "./route.js";
import { carSpec } from "./specs.js";
// The cars of all lines on a date: where each stands, how far its road is free, and what
// the crews do while somebody drives a car of their line. No drawing here, so that the
// tests run whole lines without a screen.
//
// Where the two tracks of a line come together only cars of one direction may be under way,
// and where two lines meet only one car. A crew asks for such a zone before it goes in.
const { abs, max, min, PI, hypot, floor } = Math;
const ROOM = 2.5; // metres between the middles of two cars of different lines
const GAP = 3.5; // metres that a crew keeps from the car ahead
const LOOK = 45, FAR = 90; // metres before a zone at which a crew asks for it, and a visitor has it
const APART = 230, STAND = 7, TURN = 9; // metres between stops, seconds at a stop and at an end
const PLAN = 0.25; // seconds between two looks ahead
const END = 1; // metres of rail left at an end of the line

export class Traffic {
  // height(x, y, year) gives { z, paved } or null. make(spec, route) builds a machine.
  constructor({ lines, cars, tracks, height, make }) {
    this.height = height;
    this.make = make;
    this.tracks = tracks instanceof Map ? tracks : new Map(tracks.map((r) => [r.id, r]));
    this.lines = lines.map((line) => ({ line, route: null, year: null, singles: [], meets: null, stops: [], cars: [], running: false, clock: 0 }));
    this.year = null;
    for (const record of cars) {
      const state = this.lines.find((s) => s.line.id === record.line);
      if (!state) throw Error(`${record.id} runs on ${record.line}, which is no line`);
      state.cars.push({ record, spec: carSpec(state.line, record), state, machine: null, moved: false, crewed: false, aboard: false, goal: null, stuck: 0, blocked: {}, at: [], points: [], get car() { return this.machine; } });
    }
    this.all = this.lines.flatMap((s) => s.cars);
    this.walker = null; // [x, y, z] of somebody on foot, for whom the crews stop
    this.left = []; // cars that went with the last change of the date, with somebody aboard
  }
  get cars() { return this.all.filter((c) => c.machine); }
  find(id) { return this.all.find((c) => c.spec.id === id); }

  // --- The date. Lines are laid anew one by one, as somebody asks for them. ---
  date(year, now = () => true) {
    this.year = year;
    let missing = false;
    for (const state of this.lines) {
      if (state.year === year) continue;
      // What is gone goes at once. What comes may wait until somebody can see it.
      for (const car of state.cars) if (car.machine && !alive(car.record, year)) this.drop(car);
      if (now(state)) this.lay(state);
      else missing = true;
    }
    return missing;
  }
  drop(car) {
    if (car.aboard) this.left.push(car);
    Object.assign(car, { machine: null, moved: false, crewed: false, points: [] });
  }
  // Measures the rails of a date in small steps before anybody asks for them. lay() takes them then.
  *ahead(year, now = () => true) {
    for (const state of this.lines) {
      if (state.year === year || !now(state) || !state.cars.some((c) => alive(c.record, year))) continue;
      state.next = { year, route: yield* laying(state.line, this.tracks, year, (x, y) => this.height(x, y, year)) };
    }
  }
  lay(state) {
    const { year } = this, wanted = state.cars.filter((c) => alive(c.record, year));
    state.year = year;
    const { next } = state;
    state.next = null;
    const route = !wanted.length ? null : next?.year === year ? next.route : layRoute(state.line, this.tracks, year, (x, y) => this.height(x, y, year));
    const same = route && state.route?.tracks.join() === route.tracks.join();
    state.route = route;
    for (const other of this.lines) other.meets = null;
    if (!route) {
      for (const car of state.cars) if (car.machine) this.drop(car);
      return;
    }
    // Round a loop all run the same way, and a car alone on its line meets nobody.
    state.singles = route.loop || wanted.length < 2 ? [] : singles(route, max(...state.cars.map((c) => c.spec.length)));
    state.stops = [];
    for (const car of state.cars) {
      if (!wanted.includes(car)) continue;
      const { machine } = car;
      if (!machine) {
        car.machine = this.make(car.spec, route);
        this.home(car);
        continue;
      }
      // Rails that were laid again somewhere else leave no car where it was.
      const [x, y] = car.points[0] ?? [], found = !same && x !== undefined ? route.nearest(...middle(car)) : null;
      if (same || found?.off < 2) {
        const s = same ? machine.s : found.s + (machine.way * car.spec.length) / 2;
        Object.assign(machine, { route, s });
        // What a machine has marked on its route lies elsewhere now.
        if (!same) {
          const fresh = this.make(car.spec, route);
          for (const mark of ["gaps", "ropes", "feed"]) if (mark in fresh) machine[mark] = fresh[mark];
        }
        this.bound(car);
        this.body(car);
      } else {
        if (car.aboard) this.left.push(car);
        this.home(car);
      }
    }
  }
  // Back to where the records have the car.
  home(car) {
    const { record, state: { route }, spec: { length, lead }, machine } = car, { s } = route.nearest(...record.at);
    const way = abs(wrap(route.heading(s) - (record.turn * PI) / 180)) < PI / 2 ? 1 : -1;
    let front = s + (way * (length + lead)) / 2;
    if (!route.loop) front = way > 0 ? max(END + length, min(route.length - END, front)) : max(END, min(route.length - END - length, front));
    machine.place(front, way);
    Object.assign(car, { moved: false, crewed: false, halt: null, turning: 0, rest: 0, stuck: 0, goal: null });
    this.bound(car);
    this.body(car);
  }

  // --- Where a car is. ---
  extent({ machine: { s, way }, spec: { length } }) { return way > 0 ? [s - length, s] : [s, s + length]; }
  // The place of each body, from the front back, and points along the train for others.
  body(car) {
    const { machine: { s, way }, spec, state: { route } } = car, p = [0, 0, 0];
    car.at = [];
    // A pivot that lies far metres straight behind the last one. In a curve that is more rail.
    const behind = (from, [x, y], far) => {
      let u = from - way * far;
      for (let i = 0; i < 2; i++) {
        route.rail(u, way, p);
        u -= way * (far - hypot(p[0] - x, p[1] - y));
      }
      return u;
    };
    let last = null, u = s;
    spec.cars.forEach(({ long, base = long * 0.5, gap = 0.7 }, i) => {
      const hang = (long - base) / 2;
      u = last ? behind(u, last, spec.cars[i - 1].hang + hang) : s - way * (spec.lead + hang);
      spec.cars[i].hang = hang + gap;
      const front = [...route.rail(u, way, p)], v = behind(u, front, base), back = [...route.rail(v, way, p)];
      const flat = hypot(front[0] - back[0], front[1] - back[1]) || 1;
      car.at.push({ x: (front[0] + back[0]) / 2, y: (front[1] + back[1]) / 2, z: (front[2] + back[2]) / 2, yaw: Math.atan2(front[1] - back[1], front[0] - back[0]), pitch: Math.atan((front[2] - back[2]) / flat), front: u, back: v });
      last = back;
      u = v;
    });
    car.points = [];
    const n = Math.ceil(spec.length / 1.4);
    for (let i = 0; i <= n; i++) car.points.push([...route.rail(s - (way * spec.length * i) / n, way)]);
  }

  // --- The free road. ---
  // What stands on the rail of a car, as intervals of its route: other cars of the line
  // where they share a rail, cars of other lines where they come near it, and the walker.
  others(car, way = car.machine.way) {
    const { state } = car, { route } = state, out = [];
    for (const other of state.cars) {
      if (other === car || !other.machine) continue;
      const [low, high] = this.extent(other);
      if (other.machine.way === way || route.rails.length < 2) { out.push([low, high, other]); continue; }
      let from = null, to = null;
      for (let s = low; s <= high + 0.5; s += 1) if (route.gap(min(s, high)) < PASS) { from ??= min(s, high); to = min(s, high); }
      if (from !== null) out.push([from, to, other]);
    }
    const near = (points, who, room) => {
      let from = Infinity, to = -Infinity;
      for (const [x, y, z] of points) route.near(way, x, y, z, room, (s) => { from = min(from, s); to = max(to, s); });
      if (to >= from) out.push([from, to, who]);
    };
    for (const other of this.lines) if (other !== state && other.route) for (const c of other.cars) if (c.machine) near(c.points, c, ROOM);
    if (this.walker && !car.aboard) near([this.walker], "walker", 2);
    return out;
  }
  // Sets the free road before and behind, and what ends it.
  bound(car) {
    const { machine, state: { route }, spec } = car, [low, high] = this.extent(car), mid = (low + high) / 2, long = route.length;
    let top = route.loop ? Infinity : long - 0.3, end = route.loop ? -Infinity : 0.3, ahead = "end", behind = "end";
    for (const [a, b, who] of this.others(car)) {
      const shifts = route.loop ? [floor(mid / long) - 1, floor(mid / long), floor(mid / long) + 1] : [0];
      for (const k of shifts) {
        const from = a + k * long, to = b + k * long;
        if (from + to > 2 * mid) { if (from < top) [top, ahead] = [from, who]; }
        else if (to > end) [end, behind] = [to, who];
      }
    }
    // Whoever has come too near may still go away again.
    machine.bounds = [min(end, low), max(top, high)];
    car.blocked = machine.way > 0 ? { ahead, behind, room: top - high, back: low - end } : { ahead: behind, behind: ahead, room: low - end, back: top - high };
    // The curves and grades that it meets are those of its own track.
    machine.route = route.view(machine.way);
    // The machine may say what it is that comes nearer.
    machine.ahead = kind(car.blocked.ahead);
    machine.behind = kind(car.blocked.behind);
    if (machine.length && abs(machine.length - spec.length) > 0.05) throw Error(`${spec.id} is ${machine.length} m long, not ${spec.length}`);
  }

  // --- Zones that cars may not enter as they please. ---
  meets(state) {
    if (state.meets) return state.meets;
    state.meets = [];
    for (const other of this.lines) {
      if (other === state || !other.route) continue;
      const found = [];
      state.route.rails.forEach((rail, r) => rail.points.forEach(([x, y, z], i) => {
        for (const way of other.route.rails.length > 1 ? [1, -1] : [1]) other.route.near(way, x, y, z, 2.9, (s) => found.push([rail.arc[i], s, r]));
      }));
      found.sort((a, b) => a[0] - b[0]);
      let last = null;
      for (const [s, t] of found) {
        if (last && s - last.from < 400 && s - last.to < 8) { last.to = s; last.there = [min(last.there[0], t), max(last.there[1], t)]; }
        else state.meets.push((last = { kind: "meet", from: s, to: s, there: [t, t], other, key: "" }));
      }
    }
    return state.meets;
  }
  // Who is in the way at a zone: null when the car may go in.
  against(car, zone) {
    const { machine: { way }, state } = car, [low, high] = [zone.from, zone.to];
    if (zone.kind === "meet") {
      const { other, there: [a, b] } = zone;
      for (const c of other.cars) {
        if (!c.machine) continue;
        const [l, h] = this.extent(c), under = c.crewed || c.aboard, dir = this.heading(c), room = under ? 12 + abs(c.machine.v) * 5 : 1.5;
        // A car that stands clear of it or runs away from it does not count.
        if (h + (dir > 0 ? room : 1.5) > a && l - (dir < 0 ? room : 1.5) < b) return c;
      }
      // Nobody stops in the middle of it.
      const clear = way > 0 ? high + car.spec.length + GAP : low - car.spec.length - GAP;
      const block = this.others(car).find(([l, h, who]) => who !== "walker" && who.state === state && (way > 0 ? l < clear && h > high : h > clear && l < low));
      return block ? block[2] : null;
    }
    const last = way > 0 ? high >= state.route.length - 1 : low <= 1;
    const front = this.extent(car)[way > 0 ? 1 : 0];
    let same = 0;
    for (const c of state.cars) {
      if (c === car || !c.machine) continue;
      const [l, h] = this.extent(c), inside = h > low && l < high, dir = this.heading(c);
      if (inside && (last || dir !== way)) return c;
      if (inside) same++;
      // Whoever drives has the road from a little farther off.
      const far = dir > 0 ? low - h : l - high;
      if (!inside && dir !== way && ((c.aboard && abs(c.machine.v) > 0.3 && far > 0 && far < FAR) || c.granted === zone)) return c;
      if (!inside && last && c.granted === zone) return c;
      // The one in front goes first, or the two would wait for each other.
      if (!inside && last && dir === way && (way > 0 ? l > front : h < front)) return c;
      if (!inside && dir === way && c.granted === zone) same++;
    }
    if (last) return null;
    // There has to be a place to stand beyond it.
    const next = way > 0 ? state.singles.find((z) => z.from > high) : state.singles.findLast((z) => z.to < low);
    const from = way > 0 ? high : next ? next.to : 0, to = way > 0 ? (next ? next.from : state.route.length) : low;
    const there = state.cars.filter((c) => {
      if (c === car || !c.machine || c.machine.way !== way) return false;
      const [l, h] = this.extent(c);
      return h > from && l < to && !(h > low && l < high);
    });
    return there.length + same + 1 > floor((to - from - 4) / (this.long(state) + GAP)) ? there[0] ?? car : null;
  }
  long(state) { return max(...state.cars.map((c) => c.spec.length)); }
  heading({ aboard, machine: { v, way } }) { return aboard && abs(v) > 0.3 ? (v > 0 ? 1 : -1) : way; }

  // --- The crews. ---
  // Where a crew stops of itself: on ground that is nearly level, clear of every zone.
  stopsOf(state) {
    if (state.stops.length) return state.stops;
    const { route } = state, zones = [...state.singles, ...this.meets(state)], long = this.long(state) + 4;
    const drops = (state.line[state.line.kind]?.let_go ?? []).map((p) => route.nearest(...(Array.isArray(p) ? p : p.at)).s);
    for (let s = 60, last = 60 - APART / 2; s < route.length - 60; s += 3) {
      if (s - last < APART) continue;
      const steep = max(...[-long, -long / 2, 0, long / 2, long].flatMap((d) => [1, -1].map((way) => abs(route.view(way).grade(s + d)))));
      if (steep > 0.05 && s - last < APART * 2) continue;
      if (zones.some((z) => s + long > z.from && s - long < z.to) || drops.some((d) => abs(d - s) < 45)) continue;
      state.stops.push((last = s));
    }
    if (!state.stops.length) state.stops.push(route.length / 2);
    return state.stops;
  }
  // Somebody has taken a car: the others of the line set out.
  wake(state) {
    state.running = true;
    for (const car of state.cars) if (car.machine && !car.aboard && !car.machine.wrecked) this.send(car);
  }
  send(car, last = false) {
    if (!car.crewed) Object.assign(car, { crewed: true, turning: 0, rest: 1 + (car.spec.id.length + car.state.cars.indexOf(car) * 2.3) % 5, halt: null, stuck: 0, goal: null });
    car.last = last;
  }
  // The visitor has gone: each runs on to its next stop and stays there.
  calm(state) {
    state.running = false;
    for (const car of state.cars) if (car.crewed) car.last = true;
  }
  plan(car) {
    const { machine: m, state } = car, { route } = state, { way } = m, [low, high] = this.extent(car), nose = way > 0 ? high : low;
    const ahead = (s) => { const d = (s - nose) * way; return route.loop ? d - floor(d / route.length) * route.length : d; };
    this.bound(car);
    const { room, ahead: who } = car.blocked;
    let stop = who === "end" ? room - 1 : room - GAP, why = who;
    // Zones, in the order in which they come.
    car.granted = null;
    for (const zone of [...state.singles, ...this.meets(state)].sort((a, b) => way * (a.from - b.from))) {
      if (high > zone.from && low < zone.to) continue;
      const far = ahead(way > 0 ? zone.from : zone.to) - 3;
      if (far < -4 || far > LOOK) continue;
      const held = this.against(car, zone);
      if (!held) { if (zone.kind !== "meet") car.granted = zone; continue; }
      if (far < stop) [stop, why] = [max(0, far), held];
      // A car that stands for good where another wants to pass runs on.
      if (held !== car && held.state !== state && !held.crewed && !held.aboard && !held.machine.wrecked) this.send(held, true);
    }
    if (who.machine && who.state !== state && !who.crewed && !who.aboard && room < LOOK) this.send(who, true);
    // The next stop.
    if (car.halt === null) {
      const next = this.stopsOf(state).map((s) => [ahead(s), s]).filter(([d]) => d > 12).sort((a, b) => a[0] - b[0])[0];
      car.halt = next ? next[1] : undefined;
    }
    if (car.halt !== undefined) {
      const far = ahead(car.halt);
      if (far < -3 || (route.loop && far > route.length / 2)) car.halt = null;
      else if (far < stop + 0.5) [stop, why] = [far, "stop"];
    }
    car.stop = stop;
    car.why = why;
  }
  // The next zone before a car that a visitor drives, if somebody is in the way there.
  warn(car) {
    const { machine: m, state } = car, way = this.heading(car), [low, high] = this.extent(car);
    if (way !== m.way) return null;
    for (const zone of [...state.singles, ...this.meets(state)]) {
      const far = way > 0 ? zone.from - high : low - zone.to;
      if (far < 0 || far > FAR) continue;
      const who = this.against(car, zone);
      if (who && who !== car && this.heading(who) !== way || who && zone.kind === "meet" && who.state !== state) return { zone, who, far };
    }
    return null;
  }
  crew(car, dt) {
    const { machine: m } = car;
    if (car.turning) {
      if (m.way !== car.turning && !m.busy) {
        Object.assign(car, { turning: 0, halt: null, rest: TURN });
        this.plan(car);
      } else {
        car.rest -= dt;
        // It could not turn yet, or it takes its time.
        if (car.rest < 0 && m.way === car.turning && !m.busy) { m.reverse(); car.rest = 2; }
        m.crew(dt, { stop: 0 });
        return;
      }
    }
    const still = abs(m.v) < 0.05;
    if (car.rest > 0) {
      car.rest -= dt;
      m.crew(dt, { stop: 0 });
      return;
    }
    if (still && car.stop < 2) {
      if (car.why === "stop") {
        if (car.last) return this.rest(car);
        Object.assign(car, { halt: null, rest: STAND });
      } else if (car.why === "end") {
        if (car.last) return this.rest(car);
        car.turning = m.way;
        car.rest = 4;
        m.reverse();
      }
    }
    // Nobody waits for ever for a road that stays shut, once the visitor has gone.
    car.waits = still && car.stop < 2 ? (car.waits ?? 0) + dt : 0;
    if (car.last && car.waits > 20) return this.rest(car);
    m.crew(dt, { stop: max(0, car.stop) });
    car.stop -= max(0, m.v * m.way) * dt;
  }
  rest(car) {
    car.machine.secure();
    Object.assign(car, { crewed: false, granted: null, last: false });
  }
  // Where the front of a car stands once it has backed out of a single track, or null.
  retreat(car) {
    const { machine: { way }, state: { singles: all, route }, spec: { length } } = car, [low, high] = this.extent(car);
    const zone = all.find((z) => high > z.from && low < z.to);
    if (!zone || route.loop) return null;
    const goal = way > 0 ? zone.from - 4 : zone.to + 4;
    // Out of an end there is nowhere to go.
    return goal < length || goal > route.length - length ? null : goal;
  }
  // Two cars nose to nose on one track: a crew backs to the switch behind it. Between a
  // visitor and a crew it is the crew, and between two crews the one that has less far to go.
  yield(car, dt) {
    const { machine: m, state, blocked: { ahead: who, behind, room, back } } = car;
    if (car.goal === null) {
      const facing = who?.machine && who.state === state && who.machine.way !== m.way && room < 9 && abs(m.v) < 0.05 && abs(who.machine.v) < 0.05 && (who.aboard || who.crewed && who.goal === null);
      car.stuck = facing ? car.stuck + dt : 0;
      if (car.stuck < 5) return false;
      const goal = this.retreat(car), far = (c, g) => (g === null ? Infinity : abs(c.machine.s - g));
      if (!who.aboard) {
        const mine = far(car, goal), theirs = far(who, this.retreat(who));
        if (mine > theirs || mine === theirs && state.cars.indexOf(car) > state.cars.indexOf(who)) return false;
      }
      if (goal === null) {
        // It begins again elsewhere.
        if (car.stuck < 12) return false;
        m.place(this.clearing(car).s, m.way);
        Object.assign(car, { stuck: 0, halt: null, rest: STAND });
        return true;
      }
      car.goal = goal;
    }
    if ((m.s - car.goal) * m.way <= 0) {
      Object.assign(car, { goal: null, stuck: 0, halt: null, rest: 3 });
      return true;
    }
    if (back > 0.4) m.place(m.s - m.way * min(1.6 * dt, back - 0.3), m.way);
    // Whoever stands behind it goes back too.
    else if (behind?.machine && behind.state === state && behind.crewed && behind.goal === null && behind.machine.way === m.way) behind.goal = car.goal - m.way * (car.spec.length + GAP);
    else if ((car.stuck += dt) > 40) car.goal = null;
    return true;
  }
  // A stretch of free track for a car that has to go somewhere else.
  clearing(car) {
    const { state, spec, machine: { way } } = car, all = this.others(car);
    const free = this.stopsOf(state).filter((s) => all.every(([a, b]) => (way > 0 ? b < s - spec.length - 5 || a > s + 5 : b < s - 5 || a > s + spec.length + 5)));
    const from = state.cars.find((c) => c.aboard)?.machine.s ?? 0;
    return { s: free.sort((a, b) => abs(b - from) - abs(a - from))[0] ?? car.machine.s };
  }

  // Runs what runs. Returns the cars that moved.
  step(dt) {
    const moved = [];
    for (const state of this.lines) {
      if (!state.route) continue;
      state.clock -= dt;
      const look = state.clock <= 0;
      if (look) state.clock = PLAN;
      for (const car of state.cars) {
        const { machine: m } = car;
        if (!m || (!car.aboard && !car.crewed && !m.busy)) continue;
        const { s, way } = m;
        if (look) car.crewed ? this.plan(car) : this.bound(car);
        if (car.crewed && m.wrecked) car.crewed = false;
        const backed = car.crewed && this.yield(car, dt);
        if (car.crewed && !backed) this.crew(car, dt);
        if (!backed) m.step(dt);
        if (m.s !== s || m.way !== way) {
          car.moved = true;
          if (m.way !== way) this.bound(car);
          this.body(car);
        }
        moved.push(car);
      }
    }
    return moved;
  }
  // Back to its first place. Whatever stands there now goes to its own.
  restart(car) {
    this.home(car);
    for (const other of this.cars)
      if (other !== car && other.points.some(([x, y]) => car.points.some(([a, b]) => hypot(a - x, b - y) < ROOM))) {
        const on = other.crewed;
        this.home(other);
        if (on) this.send(other);
      }
  }
}
const middle = ({ points }) => points[floor(points.length / 2)];
const kind = (who) => (who === "end" ? "end" : who === "walker" ? "walker" : who ? "car" : null);

// The stretches of a route on which cars cannot pass. Between two of them there has to be
// room for a train, or they count as one.
export function singles(route, long) {
  const out = [];
  for (let s = 0; s <= route.length; s += 1) {
    if (route.gap(s) >= PASS) continue;
    const last = out.at(-1);
    if (last && s - last.to < long + 8) last.to = s;
    else out.push({ kind: "single", from: s, to: s });
  }
  const last = out.at(-1);
  if (last && last.to > route.length - 2) last.to = route.length;
  return out;
}

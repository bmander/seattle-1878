// The road of one engine through a network: the tracks before and behind her as the switches stand,
// the cars on them that she can couple to, and what stands in her way. It begins behind her and ends
// ahead of her, so that ahead is always where she looks. It answers to the same names as the yard of
// the lake railway, see src/engines/yard.js, so the engine works on either. No drawing here.
const { abs, hypot, max, min } = Math;
const REACH = 250; // metres from which the switchman heeds an engine
const ON = 0.7; // metres that a train may stick out over the edge of a table, for its wheels are farther in

// Places on a line within so many metres of a vehicle, whose body is given as points.
export function along(line, body, { pose: { x, y }, length }, room) {
  const found = [], { points, arc } = line, wide = length / 2 + room;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i];
    if (min(ax, bx) > x + wide || max(ax, bx) < x - wide || min(ay, by) > y + wide || max(ay, by) < y - wide) continue;
    for (let s = arc[i - 1]; s < arc[i]; s += 0.5) {
      const [a, b, z] = line.at(s);
      if (body.some((p) => hypot(p[0] - a, p[1] - b) < room && abs(p[2] - z) < 3)) found.push(s);
    }
  }
  return found;
}

export class Road {
  // home is where the story begins: { track, u, way, behind, before }, with the place of the middle of the
  // engine, and her cars from the engine outward. A car is { length, gap, mass, tare, base, load, flip }.
  constructor(network, loco, home) {
    Object.assign(this, { network, loco, home, gauge: loco.spec.gauge ?? network.tracks[home.track].gauge });
    network.roads.push(this);
    loco.yard = this;
    loco.reset();
  }
  reset(loco) {
    loco.behind = [...(this.home.behind ?? [])];
    loco.before = [...(this.home.before ?? [])];
    for (const car of [...loco.behind, ...loco.before]) Object.assign(car, { road: this, pose: null });
    loco.coupled = loco.behind.length > 0;
    loco.weigh();
    this.lay(this.home);
  }
  get tracks() { return this.network.tracks; }
  get cuts() { return this.network.cuts; }
  take() { return []; } // the network tells its own news

  lay(place) {
    const { loco, network } = this, { path, met, stops } = network.road(place, this.gauge);
    this.path = loco.line = path;
    loco.s = path.find(place.track, place.u) + loco.spec.length / 2;
    loco.rake.s = loco.s - loco.spec.length;
    this.stops = stops;
    this.marks = [...new Set(met)].map((sw) => ({ sw, s: this.blades(sw) })).filter((m) => m.s !== null).sort((a, b) => a.s - b.s);
    this.was = null;
    loco.wet = network.wet.flatMap(({ track, from, to, by }) => path.parts.flatMap((part) => {
      const a = max(from, min(part.a, part.b)), b = min(to, max(part.a, part.b)), p = part.track === track && a < b ? path.find(track, a) : null, q = p === null ? null : path.find(track, b);
      return q === null ? [] : [[min(p, q), max(p, q), by]];
    }));
    this.meet();
  }
  // Where a switch lies on the road, or the edge of a table before it.
  blades(sw) {
    const { path, network } = this;
    if (sw.kind === "table") {
      const on = path.find(sw.track, sw.radius);
      if (on !== null) return on;
      for (const { track, end } of sw.spokes) { const s = path.find(track, end ? network.tracks[track].length : 0); if (s !== null) return s; }
      return null;
    }
    return path.find(sw.track, sw.at) ?? path.find(sw.branch, sw.end ? network.tracks[sw.branch].length : 0);
  }
  get here() { return this.path.spot(this.loco.s - this.loco.spec.length / 2); }
  // Lay it anew after something changed. The engine stays where she is.
  relay() { this.lay(this.here); }

  // Where she and her cars are: a map from each to { pose, length }.
  poses() {
    const { loco, path, network } = this, key = `${loco.s} ${loco.behind.length} ${loco.before.length}`;
    if (this.was === key) return this.found;
    const found = new Map([[loco, { pose: network.lie(path, loco.s - loco.spec.length / 2, loco.spec), length: loco.spec.length }]]);
    for (const [cars, places] of [[loco.behind, loco.placesBehind()], [loco.before, loco.placesBefore()]])
      cars.forEach((car, i) => found.set(car, { pose: network.lie(path, places[i], car, car.flip), length: car.length }));
    this.was = key;
    return (this.found = found);
  }

  // Which cars she can couple to on her road, and what stands foul of it.
  meet() {
    const { path, loco, network } = this, middle = loco.s - loco.spec.length / 2;
    let low = 0, high = path.length;
    const stops = [...this.stops], wide = max(...[{ gauge: this.gauge, ...loco.spec }, ...loco.behind, ...loco.before].map((c) => network.wide(c)));
    loco.meets = { ahead: null, behind: null };
    const bodies = [];
    for (const cut of network.cuts) {
      const at = cut.cars.map((c) => path.find(c.track, c.u));
      if (at.every((s) => s !== null)) {
        const a = cut.cars.reduce((m, c, i) => (at[i] - c.length / 2 < m.s ? { cut, s: at[i] - c.length / 2, gap: c.gap } : m), { s: Infinity });
        const b = cut.cars.reduce((m, c, i) => (at[i] + c.length / 2 > m.s ? { cut, s: at[i] + c.length / 2, gap: c.gap } : m), { s: -Infinity });
        if (a.s > middle) { if (!loco.meets.ahead || a.s < loco.meets.ahead.s) loco.meets.ahead = a; }
        else if (!loco.meets.behind || b.s > loco.meets.behind.s) loco.meets.behind = b;
      } else for (const car of cut.cars) bodies.push(["foul", { pose: car.pose, length: car.length, wide: network.wide(car) }]);
    }
    for (const v of network.vehicles(this)) if (v.road || v.guest) bodies.push(["train", v]);
    // On another track, but perhaps too near to pass.
    for (const [kind, v] of bodies) for (const s of along(path, network.body(v), v, network.room(wide, v.wide))) {
      if (s > loco.nose && s - 1 < high) { high = s - 1; stops[1] = { kind }; }
      if (s < loco.rear && s + 1 > low) { low = s + 1; stops[0] = { kind }; }
    }
    loco.bounds = [low, high];
    this.halt = stops;
  }

  // --- Coupling and uncoupling. ---
  // Cars that the engine lets go. s is the middle of each on her road, the nearest first.
  leave(cars, places) {
    const { path, network } = this;
    cars.forEach((car, i) => {
      const { track, u, way } = path.spot(places[i]);
      Object.assign(car, { road: null, track, u, dir: way * (car.flip ?? 1), pose: network.lie(path, places[i], car, car.flip) });
    });
    this.was = null;
    // They stand coupled to whatever they touch.
    let all = cars;
    for (const cut of [...network.cuts]) {
      const touches = cut.cars.some((c) => { const s = path.find(c.track, c.u); return s !== null && cars.some((q, i) => abs(places[i] - s) < (q.length + c.length + q.gap + c.gap) / 2 + 0.6); });
      if (!touches) continue;
      network.cuts = network.cuts.filter((c) => c !== cut);
      all = network.chain(all, cut.cars);
    }
    network.cuts.push({ cars: all });
    network.meet();
  }
  // Cars that she runs up against. They come with her, the nearest first.
  join(cut) {
    const { path, loco, network } = this, middle = loco.s - loco.spec.length / 2, far = (c) => abs(path.find(c.track, c.u) - middle);
    network.cuts = network.cuts.filter((c) => c !== cut);
    const cars = [...cut.cars].sort((a, b) => far(a) - far(b));
    for (const car of cars) Object.assign(car, { flip: car.dir * path.spot(path.find(car.track, car.u)).way, road: this, pose: null });
    this.was = null;
    this.meet();
    return cars;
  }

  // --- Switches and tables. ---
  // Why not, or nothing when it is done.
  throw(sw) {
    if (sw.kind === "table") sw.wanted = this.stops.find((s) => s.table === sw && s.kind === "table") ? this.path.parts[this.stops[1].table === sw ? this.path.parts.length - 1 : 0].track : undefined;
    return this.network.throw(sw);
  }
  // The switch that she comes to next, or a table that is not in line. way is 1 ahead, -1 behind and 0 for the nearer.
  next(way) {
    const { loco } = this, middle = loco.s - loco.spec.length / 2;
    const open = this.marks.filter(({ sw }) => (sw.kind === "table" ? this.stops.some((s) => s.table === sw) && !this.stands(sw) : !this.network.occupied(sw)))
      .map((m) => ({ ...m, far: m.s > middle ? m.s - loco.nose : m.s - loco.rear }));
    const ahead = open.filter((m) => m.far > 0).sort((a, b) => a.far - b.far)[0], behind = open.filter((m) => m.far <= 0).sort((a, b) => b.far - a.far)[0];
    const best = way > 0 ? ahead : way < 0 ? behind : !ahead || behind && -behind.far < ahead.far ? behind : ahead;
    return best && abs(best.far) < REACH ? best : null;
  }
  // Whether the whole train stands on a table.
  stands(table) {
    return this.over(table) <= ON;
  }
  // How far the train sticks out over the edge of a table, at most.
  over(table) {
    const { loco, path } = this, i = path.parts.findIndex((p) => p.track === table.track);
    return i < 0 ? Infinity : max(path.from[i] - loco.rear, loco.nose - path.from[i] - 2 * table.radius, 0);
  }
  // The crew pushes her that much farther on before they turn it. Returns true while they do.
  settle(table, dt) {
    const { loco, path } = this, a = path.from[path.parts.findIndex((p) => p.track === table.track)], b = a + 2 * table.radius, off = loco.rear < a ? a - loco.rear : loco.nose > b ? b - loco.nose : 0;
    if (abs(off) < 0.005 || loco.nose - loco.rear > b - a) return false;
    const by = min(abs(off), 0.5 * dt) * Math.sign(off);
    loco.s += by;
    loco.rake.s += by;
    return true;
  }
  table() { return this.network.tables.find((t) => this.stands(t)) ?? null; }
  turn(to = null) {
    const { loco } = this, table = this.table();
    if (loco.held) return "turning";
    if (!table) return "off";
    if (abs(loco.v) > 0.02) return "moving";
    return this.network.turn(table, to);
  }
  // Water, coal and sand: where she began, and beside the engine houses.
  water() {
    const { loco, network, home } = this, [x, y] = loco.line.at(loco.s - loco.spec.length / 2), [a, b] = network.tracks[home.track].at(home.u);
    return hypot(a - x, b - y) < 25 || network.water.some(([p, q]) => hypot(p - x, q - y) < 40);
  }
  // The words for what a switch is set to.
  to(sw, set = sw.set) { return sw.kind === "table" ? "another track" : sw.names[set]; }
  get busy() { return this.network.busy; }
  step() { return false; } // the network is stepped once for all engines

  // --- What there is to know, for the slate in the cab. ---
  order() {
    const { loco, network } = this, here = this.here, { name, table } = network.tracks[here.track];
    if (loco.held) return "The crew is walking the table round. Keep your hands off the throttle.";
    if (table) return loco.v ? "Stop when the whole engine is on the table." : this.table() ? "She stands on the table. Turn it to the track that you want (R)." : "Draw on until the whole engine is on the table.";
    const met = loco.ctl.reverse < -0.05 ? loco.meets.behind : loco.meets.ahead, gap = met && abs(met.s - (met === loco.meets.ahead ? loco.nose : loco.rear));
    const what = met && gap < 300 ? ` ${met.cut.cars.length === 1 ? "A car stands" : `${met.cut.cars.length} cars stand`} ${met === loco.meets.ahead ? "ahead" : "behind"}. Come up to ${met.cut.cars.length === 1 ? "it" : "them"} at a walk to couple.` : "";
    return `You are on ${name}.${what}`;
  }
}

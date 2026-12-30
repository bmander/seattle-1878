import { Line } from "../engines/rails.js";
import { wrap } from "../maths.js";
import { ASIDE } from "./topology.js";
import { Path } from "./track.js";
// All tracks of one date that hang together, with their switches, their turntables and the cars that
// stand on them. Any number of engines work on it, each on a road of its own, see road.js. How the
// tracks meet is found from their places, see topology.js. No drawing here, so that the tests can
// work a yard. Lengths in metres, u along a track, s along the road of an engine.
const { abs, atan2, cos, hypot, max, min, PI, sin } = Math;
const TURNING = 18, QUICKEST = 3; // seconds for half a turn of a table, and for the least that it turns
const BLADES = [-2, 0, 2, 4, 6]; // a switch cannot be thrown under a train that stands here
const FARTHEST = 6000; // metres of road that are looked for before or behind an engine
const WIDE = { narrow: 2, standard: 2.8 }; // metres that a car takes up beside others
const APART = 0.15; // and that two of them keep between them
const ON = 0.05; // metres that a car may stick out over the edge of a table
const EPS = 1e-6;
const turnOf = (a) => ((a % (2 * PI)) + 2 * PI) % (2 * PI);

export class Network {
  // tracks as { id, name, gauge, points }, with points as [x, y, top of the rail]; tables as { id, name,
  // at, radius, level, gauge }; topology as joined() of topology.js tells it; water as places where
  // engines are looked after.
  constructor({ tracks, tables = [], water = [] }, { joints = [], switches = [], spokes = [] } = {}) {
    this.water = water;
    this.wet = []; // where the rail is slippery: { track, from, to, by }
    const lines = tracks.map(({ points }) => points.map((p) => [...p])), tip = (track, end) => lines[track].at(end ? -1 : 0);
    // The ends lie a few inches apart in the records. Here they are one.
    // Where a narrow track goes on as the third rail of a wide one they lie beside each other, and stay so.
    const third = (i) => !!tracks[i].third, mixed = (i, j) => third(i) !== third(j) && (third(i) ? tracks[j] : tracks[i]).gauge === "narrow";
    for (const { a, b } of joints) {
      if (mixed(a[0], b[0])) continue;
      const p = tip(...a), q = tip(...b), mean = p.map((v, i) => (v + q[i]) / 2);
      for (const e of [p, q]) mean.forEach((v, i) => (e[i] = v));
    }
    for (const { track, at, branch, end } of switches) if (!mixed(track, branch)) new Line(lines[track]).at(at, tip(branch, end));
    this.tracks = lines.map((points, i) => Object.assign(new Line(points), { id: tracks[i].id, name: tracks[i].name ?? tracks[i].id, gauge: tracks[i].gauge ?? "standard", third: third(i) }));
    this.links = this.tracks.map(() => [null, null]);
    for (const { a, b } of joints) {
      this.links[a[0]][a[1]] = { to: b };
      this.links[b[0]][b[1]] = { to: a };
    }
    this.switches = switches.map(({ track, at, way, branch, end }, i) => {
      const main = this.tracks[track], u = min(main.length, max(0, at)), one = main.id, other = this.tracks[branch].id;
      const sw = { kind: "switch", id: `${other}/${end ? "last" : "first"}`, i, track, at: u, way, branch, end, set: 0, names: [main.name, this.tracks[branch].name], ids: [one, other] };
      sw.blades = BLADES.flatMap((d) => [main.at(u + way * d), ...(d > 0 ? [this.tracks[branch].at(end ? this.tracks[branch].length - d : d)] : [])]);
      this.links[branch][end] = { sw };
      return sw;
    });
    // A table is a short track by itself, whose ends come to one track after another.
    this.tables = tables.map((t, i) => {
      const own = spokes.filter((s) => s.table === i).map(({ track, end, angle }) => ({ track, end, angle: turnOf(angle) }));
      const line = Object.assign(new Line([[0, 0, 0], [2 * t.radius, 0, 0]]), { id: t.id, name: t.name ?? "the turntable", gauge: t.gauge ?? "standard" });
      const table = { ...t, kind: "table", i, name: t.name ?? "the turntable", spokes: own, track: this.tracks.length, line, angle: own[0]?.angle ?? 0, turning: null };
      this.tracks.push(line);
      this.links.push([null, null]);
      line.table = table;
      own.forEach(({ track, end }) => (this.links[track][end] = { table }));
      this.point(table);
      return table;
    });
    this.on = this.tracks.map((_, i) => this.switches.filter((s) => s.track === i));
    this.roads = [];
    this.cuts = []; // cars that stand by themselves, from one end to the other: { cars: [{ track, u, dir, pose, … }] }
    this.events = [];
    this.guests = null; // tells of trains that others run on these tracks: [{ pose, length, wide }]
  }
  say(type, detail) {
    if (this.events.length < 50) this.events.push([type, detail]);
  }
  take() {
    const { events } = this;
    this.events = [];
    return events;
  }

  // --- Which way it goes. ---
  // The track at an end of a table, or undefined where there is only the pit.
  spokeAt(table, end) {
    if (table.turning) return undefined;
    const to = table.angle + (end ? 0 : PI);
    return table.spokes.find((s) => abs(wrap(s.angle - to)) < 0.02);
  }
  // From a place on a track to the end of the road, as the switches and the tables stand. The tracks on
  // it, the switches and tables that it comes to, and what stops it.
  walk(track, u, way) {
    const parts = [], met = [], seen = new Set();
    let far = 0, left = null, least = EPS;
    const run = (to) => {
      if (abs(to - u) > EPS || !parts.length) parts.push({ track, a: u, b: to });
      far += abs(to - u);
    };
    const enter = (next, from = null) => {
      [track, u, way] = next;
      [left, least] = [from, -EPS];
    };
    const tip = (t, end) => [t, end ? this.tracks[t].length : 0, end ? -1 : 1];
    const main = (sw) => [sw.track, sw.at, -sw.way];
    for (;;) {
      const key = `${track} ${way}`;
      if (far > FARTHEST || seen.has(key) && this.on[track].length < 2 || parts.length > 200) return { parts, met, stop: { kind: "far" } };
      seen.add(key);
      let turned = false;
      const coming = this.on[track].filter((sw) => sw !== left && (sw.at - u) * way > least).sort((a, b) => (a.at - b.at) * way);
      for (const sw of coming) {
        met.push(sw);
        if (!sw.set) continue;
        run(sw.at);
        if (sw.way !== way) return { parts, met, stop: { kind: "switch", sw } };
        enter(tip(sw.branch, sw.end), sw);
        turned = true;
        break;
      }
      if (turned) continue;
      run(way > 0 ? this.tracks[track].length : 0);
      const end = way > 0 ? 1 : 0, link = this.links[track][end], { table: here } = this.tracks[track];
      if (here) {
        const spoke = this.spokeAt(here, end);
        if (!spoke) return { parts, met, stop: { kind: here.turning ? "table" : "pit", table: here } };
        enter(tip(spoke.track, spoke.end));
      } else if (!link) return { parts, met, stop: { kind: "end" } };
      else if (link.to) enter(tip(...link.to));
      else if (link.sw) {
        met.push(link.sw);
        if (!link.sw.set) return { parts, met, stop: { kind: "switch", sw: link.sw } };
        enter(main(link.sw), link.sw);
      } else {
        const { table } = link, side = [1, 0].find((e) => { const s = this.spokeAt(table, e); return s?.track === track && s.end === end; });
        met.push(table);
        if (side === undefined) return { parts, met, stop: { kind: "table", table } };
        enter([table.track, side ? 2 * table.radius : 0, side ? -1 : 1]);
      }
    }
  }
  // The whole road through a place, from behind it to before it.
  road({ track, u, way }, gauge = null) {
    const back = this.walk(track, u, -way), front = this.walk(track, u, way), k = back.parts.length;
    const parts = [...back.parts.map(({ track, a, b }) => ({ track, a: b, b: a })).reverse(), ...front.parts];
    // The two pieces that meet at the place are one.
    parts.splice(k - 1, 2, { track, a: parts[k - 1].a, b: parts[k].b });
    return { path: new Path(this.tracks, parts, gauge === "narrow" ? (line) => (line.third ? ASIDE : 0) : null), met: [...back.met, ...front.met], stops: [back.stop, front.stop] };
  }

  // --- Cars that stand. ---
  // How a car lies whose middle is at s on a line, as the fleet wants it. flip is -1 where its front looks back.
  lie(line, s, { base, length }, flip = 1) {
    const h = (base ?? length / 2) / 2, a = line.at(s + h), b = line.at(s - h), yaw = atan2(a[1] - b[1], a[0] - b[0]);
    return {
      x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2,
      yaw: flip > 0 ? yaw : wrap(yaw + PI), pitch: flip * atan2(a[2] - b[2], hypot(a[0] - b[0], a[1] - b[1])),
    };
  }
  // Strings of cars that stand from the beginning, each car with its track, u and dir, and beside them the
  // vehicles of trains. Each switch is set as what stands on it lies.
  begin(strings, others = []) {
    this.cuts = strings.map((cars) => ({ cars }));
    const all = [...strings.flat(), ...others];
    for (const sw of this.switches) {
      const { length } = this.tracks[sw.branch];
      sw.set = +all.some((c) => c.track === sw.branch && (sw.end ? length - c.u : c.u) - c.length / 2 < BLADES.at(-1));
    }
    for (const car of strings.flat()) {
      const { path } = this.road({ track: car.track, u: car.u, way: 1 }, car.gauge);
      car.pose = this.lie(path, path.find(car.track, car.u), car, car.dir);
    }
  }
  // Two strings that touch become one, from end to end.
  chain(one, two) {
    const far = (a, b) => hypot(a.pose.x - b.pose.x, a.pose.y - b.pose.y);
    const [a, b, c, d] = [one[0], one.at(-1), two[0], two.at(-1)], ways = [far(b, c), far(b, d), far(a, c), far(a, d)], best = ways.indexOf(min(...ways));
    return [...(best < 2 ? one : [...one].reverse()), ...(best % 2 ? [...two].reverse() : two)];
  }
  // Pull the pin before the i-th car of a string, on foot.
  split(cut, i) {
    const at = this.cuts.indexOf(cut);
    if (at < 0 || !(i > 0 && i < cut.cars.length)) return false;
    this.cuts.splice(at, 1, { cars: cut.cars.slice(0, i) }, { cars: cut.cars.slice(i) });
    this.meet();
    this.say("pin", cut.cars[i]);
    return true;
  }
  // Drop it in again between two that touch.
  merge(one, two) {
    this.cuts = this.cuts.filter((c) => c !== one && c !== two);
    this.cuts.push({ cars: this.chain(one.cars, two.cars) });
    this.meet();
    this.say("link", two.cars[0]);
  }
  // The coupling within reach of someone on foot, as { x, y, far, and what it joins }.
  pin(x, y, reach) {
    let best = null;
    const between = (a, b, found) => {
      const [p, q] = [this.face(a, b), this.face(b, a)], at = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], far = hypot(at[0] - x, at[1] - y);
      if (far < reach && far < (best?.far ?? Infinity)) best = { x: at[0], y: at[1], far, ...found };
    };
    for (const cut of this.cuts) for (let i = 1; i < cut.cars.length; i++) between(cut.cars[i - 1], cut.cars[i], { cut, i });
    for (const road of this.roads) {
      const { loco } = road, vehicles = road.poses();
      for (const [back, cars] of [[true, loco.behind], [false, loco.before]])
        cars.forEach((car, i) => between(i ? vehicles.get(cars[i - 1]) : { ...vehicles.get(loco), length: loco.spec.length }, vehicles.get(car), { road, i, back }));
    }
    // Two strings that somebody has parted, or pushed together.
    for (const [n, one] of this.cuts.entries()) for (const two of this.cuts.slice(n + 1))
      for (const a of new Set([one.cars[0], one.cars.at(-1)])) for (const b of new Set([two.cars[0], two.cars.at(-1)]))
        if (hypot(a.pose.x - b.pose.x, a.pose.y - b.pose.y) < (a.length + b.length + a.gap + b.gap) / 2 + 0.6) between(a, b, { one, two });
    return best;
  }
  // The end of one vehicle that looks toward another.
  face(a, b) {
    const p = a.pose, q = b.pose, c = cos(p.yaw), d = sin(p.yaw), way = (q.x - p.x) * c + (q.y - p.y) * d > 0 ? 1 : -1;
    return [p.x + (way * c * a.length) / 2, p.y + (way * d * a.length) / 2];
  }

  // --- What stands in the way of what. ---
  // Everything on wheels, as { pose, length, wide, road or cut }.
  *vehicles(but = null) {
    for (const cut of this.cuts) for (const car of cut.cars) yield { pose: car.pose, length: car.length, wide: this.wide(car), cut };
    for (const road of this.roads) {
      if (road === but || !road.path) continue;
      for (const [one, { pose, length }] of road.poses()) yield { pose, length, wide: this.wide(one.spec ?? one), road };
    }
    for (const v of this.guests?.() ?? []) yield { ...v, guest: true };
  }
  // Points along the middle of a vehicle, no farther apart than this.
  body({ pose: { x, y, z, yaw, pitch }, length }, step = 1.5) {
    const n = max(2, Math.ceil(length / step)), out = [];
    for (let i = 0; i <= n; i++) {
      const d = (i / n - 0.5) * length;
      out.push([x + d * cos(yaw), y + d * sin(yaw), z + d * Math.tan(pitch)]);
    }
    return out;
  }
  wide({ wide, gauge }) { return wide ?? WIDE[gauge] ?? WIDE.standard; }
  room(a, b) { return (a + b) / 2 + APART; }
  occupied(sw) {
    if (sw.kind === "table") return this.blocked(sw) !== null;
    const [x, y] = sw.blades[0];
    for (const v of this.vehicles()) {
      if (hypot(v.pose.x - x, v.pose.y - y) > v.length / 2 + 9) continue;
      if (this.body(v, 0.8).some((p) => sw.blades.some((q) => hypot(p[0] - q[0], p[1] - q[1]) < 1 && abs(p[2] - q[2]) < 2))) return true;
    }
    return false;
  }
  // Why a table cannot turn, or null.
  blocked(table) {
    if (table.turning) return "turning";
    const { at: [x, y], radius: r } = table;
    for (const v of this.vehicles()) {
      if (hypot(v.pose.x - x, v.pose.y - y) > r + v.length) continue;
      const whole = v.guest ? false : v.road ? v.road.stands(table) : v.cut.cars.every((c) => this.within(table, c));
      if (whole) {
        if (v.road && abs(v.road.loco.v) > 0.02) return "moving";
        continue;
      }
      if (this.body(v, 0.5).some((p) => hypot(p[0] - x, p[1] - y) < r)) return v.road ? "cars" : "occupied";
    }
    return null;
  }
  within = (table, { track, u, length }) => track === table.track && u - length / 2 > -ON && u + length / 2 < 2 * table.radius + ON;
  meet() { for (const road of this.roads) road.meet(); }
  relay() { for (const road of this.roads) road.relay(); }

  // --- Switches and tables. ---
  // Why not, or nothing when it is done.
  throw(sw) {
    if (sw.kind === "table") return this.bring(sw, sw.wanted);
    if (this.occupied(sw)) return "occupied";
    sw.set = 1 - sw.set;
    this.relay();
    this.say("switch", sw);
    return null;
  }
  // The angles at which a table comes to a track with one of its ends, from 0 on to the left.
  stops(table) {
    const all = [];
    for (const { angle } of table.spokes) for (const a of [turnOf(angle), turnOf(angle + PI)]) if (!all.some((b) => abs(wrap(a - b)) < 0.02)) all.push(a);
    return all.sort((a, b) => a - b);
  }
  // On to the next track, or to an angle.
  turn(table, to = null) {
    const why = this.blocked(table);
    if (why) return why;
    let by;
    if (to === null) {
      const ways = this.stops(table).map((a) => turnOf(a - table.angle)).filter((d) => d > 0.02 && d < 2 * PI - 0.02);
      if (!ways.length) return "nowhere";
      by = min(...ways);
    } else by = wrap(to - table.angle);
    if (abs(by) < 0.02) return "there";
    for (const road of this.roads) if (road.stands(table)) {
      Object.assign(road.loco.ctl, { throttle: 0, brake: 1 });
      road.loco.held = true;
    }
    table.turning = { from: table.angle, by, t: 0, long: max(QUICKEST, (TURNING * abs(by)) / PI) };
    this.relay();
    this.say("turn", table);
    return null;
  }
  // Round to a track, with whichever end is nearer.
  bring(table, track) {
    const spoke = table.spokes.find((s) => s.track === track) ?? table.spokes[0];
    if (!spoke) return "nowhere";
    const ways = [spoke.angle, spoke.angle + PI];
    return this.turn(table, abs(wrap(ways[0] - table.angle)) <= abs(wrap(ways[1] - table.angle)) ? ways[0] : ways[1]);
  }
  point({ at: [x, y], radius: r, level, angle, line }) {
    const c = r * cos(angle), d = r * sin(angle);
    line.points[0] = [x - c, y - d, level];
    line.points[1] = [x + c, y + d, level];
  }
  swing(table, dt) {
    const { turning: q } = table;
    if (!q.t && this.roads.filter((road) => road.stands(table)).some((road) => road.settle(table, dt))) return;
    q.t = min(1, q.t + dt / q.long);
    const was = table.angle;
    table.angle = q.from + q.by * q.t * q.t * (3 - 2 * q.t);
    if (q.t === 1) {
      table.angle = turnOf(table.angle);
      table.turning = null;
    }
    this.point(table);
    // Cars that ride on it.
    const a = wrap(table.angle - was), [x, y] = table.at, c = cos(a), d = sin(a);
    for (const { cars } of this.cuts) for (const car of cars) if (car.track === table.track) {
      const { pose } = car, u = pose.x - x, v = pose.y - y;
      car.pose = { ...pose, x: x + u * c - v * d, y: y + u * d + v * c, yaw: wrap(pose.yaw + a) };
    }
    if (table.turning) return this.roads.forEach((road) => road.stands(table) && road.relay());
    for (const road of this.roads) if (road.loco.held && road.stands(table)) road.loco.held = false;
    this.relay();
    this.say("turned", table);
  }
  // Returns true while something turns.
  step(dt) {
    let moved = false;
    for (const t of this.tables) if (t.turning) { this.swing(t, dt); moved = true; }
    return moved;
  }
  get busy() { return this.tables.some((t) => t.turning); }

  poseOf(car) { return car.pose ?? car.road?.poses().get(car)?.pose ?? null; }
  // The nearest place on any track of a gauge, or on one of them: { track, u, far, dir }.
  nearest(x, y, { gauge = null, id = null } = {}) {
    let best = null;
    this.tracks.forEach((line, track) => {
      if (line.table || (gauge && line.gauge !== gauge && !line.third) || (id && line.id !== id)) return;
      const { points, arc } = line;
      for (let i = 1; i < points.length; i++) {
        const [a, b] = points[i - 1], [c, d] = points[i], l = arc[i] - arc[i - 1], t = min(1, max(0, ((x - a) * (c - a) + (y - b) * (d - b)) / (l * l || 1)));
        const far = hypot(a + (c - a) * t - x, b + (d - b) * t - y);
        if (far < (best?.far ?? Infinity)) best = { track, u: arc[i - 1] + t * l, far, yaw: atan2(d - b, c - a) };
      }
    });
    return best;
  }
}

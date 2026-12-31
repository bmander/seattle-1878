import { dateAt } from "../burning.js";
import { carMaterial } from "../engines/carModel.js";
import { assembled } from "../engines/engineModel.js";
import { FROM } from "../later/ground/plan.js";
import { RECORD, stands } from "../express/expressDates.js";
import { gap } from "../maths.js";
import { spare } from "../spare.js";
import { level } from "../streetcars/route.js";
import { alive, evening, when } from "../time.js";
import { specs } from "./engineSpecs.js";
import { Network } from "./network.js";
import { stock } from "./rollingStock.js";
import { along } from "./road.js";
import { shunting } from "./shunting.js";
import { joined, lying } from "./topology.js";
// The railways after 1878 as one network that can be worked. The records say what lay and what stood where at a
// date. From them come the tracks, the engines and the cars, as soon as somebody comes near any of them, and
// from then on the fleet asks here where its cars are. Each stays where somebody has left it until the
// tracks or the trains of the date are others. Then all is as the records have it.
const { cos, hypot, max, min, round } = Math;
const NEAR = 420, GONE = 900; // metres from the nearest rail within which they are wanted, and beyond which they are given up
const STEP = 4; // metres between points
const LIES = 0.8, ASTRAY = 1.4; // metres from its track, and from any, at which a car on record is still on it
const LOOK = 0.4; // seconds

// The points of a track record, each with the height of its rail. In steps, for spare time.
export function* laid(record, date, bed) {
  const { line, level: own = null } = record, points = [[...line[0].slice(0, 2), Array.isArray(own) ? own[0] ?? null : own]];
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / STEP));
    const [p, q] = Array.isArray(own) ? [own[min(i - 1, own.length - 1)] ?? null, own[min(i, own.length - 1)] ?? null] : [own, own];
    for (let k = 1; k <= n; k++) points.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, p === null || q === null ? null : p + ((q - p) * k) / n]);
  }
  return (yield* level(points, (x, y) => bed(x, y, date))) ? points : null;
}
// Which tracks and which trains there are at a date. Between two changes it is one word.
export function dated(records, fleet, date) {
  const rails = lying(records, date), trains = fleet.filter((r) => r.rail && r.cars && alive(r, date) && !(r.id === RECORD && stands(date)));
  return { rails, trains, key: [...rails, ...trains].map((r) => r.id).join() };
}
// The network of a date. bed(x, y, date) is what rails lie on, see bedOf() in src/streetcars/route.js.
export function* networkOf({ rails }, date, bed) {
  const tracks = [], tables = [];
  for (const r of rails) {
    if (r.kind === "turntable") { tables.push(r); continue; }
    const points = yield* laid(r, date, bed);
    if (points) tracks.push({ id: r.id, name: r.name, gauge: r.gauge, third: r.third, points });
    yield;
  }
  const links = joined(tracks, tables);
  yield;
  return new Network({ tracks, tables, water: tables.map((t) => t.at) }, links);
}
// Puts the trains of the records on it. things are those of the fleet, { record, name, spec, at, turn }, the cars
// of a record from its front to its end. Returns the engines as { spec, home, record, thing, tender } and all
// that is on wheels as pairs of a thing and its car. What lies on no track stays as it was.
export function marshal(network, trains, things) {
  const strings = [], heads = [], pairs = [], astray = [];
  let serial = 0;
  for (const record of trains) {
    const placed = things.filter((t) => t.record === record).map((thing) => {
      const [x, y] = thing.at, { gauge } = thing.spec, own = network.nearest(x, y, { gauge, id: record.rail }), spot = own?.far < LIES ? own : network.nearest(x, y, { gauge });
      return spot && (spot === own || spot.far < ASTRAY) && { thing, track: spot.track, u: spot.u, dir: cos(thing.turn - spot.yaw) > 0 ? 1 : -1 };
    });
    if (!placed.length || placed.some((p) => !p)) { astray.push(record.id); continue; }
    const at = placed.findIndex((p) => specs[p.thing.name]), cars = [];
    const car = (p) => {
      const { name, spec } = p.thing, one = { id: serial++, name, length: spec.long, wide: spec.wide, load: 1, ...stock(name), track: p.track, u: p.u, dir: p.dir, flip: 1 };
      pairs.push([p.thing, one]);
      cars.push(one);
      return one;
    };
    if (at < 0) { strings.push(placed.map(car)); continue; }
    const head = placed[at], spec = specs[head.thing.name], tender = spec.tender && placed[at + 1]?.thing.name === spec.tender.model ? placed[at + 1] : null;
    // Seen from her, whichever way the train is on record.
    const seen = (p) => { const c = car(p); c.flip = cos(p.thing.turn - head.thing.turn) > 0 ? 1 : -1; return c; };
    const before = placed.slice(0, at).reverse().map(seen), behind = placed.slice(at + (tender ? 2 : 1)).map(seen);
    heads.push({ record, spec: { ...spec, key: record.id, ...(tender ? {} : { tender: undefined }), wheelbase: head.thing.spec.base }, thing: head.thing, tender: tender?.thing, head, before, behind });
  }
  network.begin(strings, heads.flatMap(({ head, before, behind }) => [{ ...head, length: head.thing.spec.long }, ...before, ...behind]));
  const engines = heads.map(({ head: { track, u, dir }, before, behind, ...one }) => {
    const { spec } = one, { path } = network.road({ track, u, way: dir }, spec.gauge), more = spec.tender ? spec.tender.gap + spec.tender.length : 0;
    return { ...one, home: { ...path.spot(path.find(track, u) - more / 2), before, behind } };
  });
  return { engines, pairs, astray };
}

export function laterTrains({ viewer, terrain, fleet, records, bed }) {
  const material = carMaterial();
  let now = null; // the town of trains that is there: { key, … }
  let coming = null, clock = 0, last = null, guests = null;
  const far = (x, y, rails) => {
    let least = Infinity;
    for (const { line } of rails) if (line) for (let i = 1; i < line.length; i++) least = min(least, gap(x, y, line[i - 1], line[i]));
    return least;
  };
  const things = new Map();
  function release() {
    if (!now) return;
    for (const [thing, was] of things) Object.assign(thing, was, { spot: null, year: null });
    things.clear();
    now.town.dispose();
    now = null;
  }
  // From now on a thing of the fleet is where this says.
  function lead(thing, own) {
    things.set(thing, { at: thing.at, turn: thing.turn, own: thing.own });
    thing.own = () => {
      const spot = alive(thing.record, when.now) ? own() : null;
      return spot && alive(thing.record, dateAt(spot.x, spot.y)) ? spot : null;
    };
  }
  // In steps, for spare time. Given up as soon as nobody wants it any more.
  function* found(date, plan, wanted) {
    const steps = networkOf(plan, date, bed);
    let step;
    while (!(step = steps.next()).done) { yield; if (!wanted()) return null; }
    const network = step.value, { engines, pairs, astray } = marshal(network, plan.trains, fleet.things);
    if (astray.length) console.warn("No track under", ...astray);
    yield;
    return { network, engines, pairs };
  }
  function open(plan, { network, engines, pairs }) {
    release();
    network.guests = () => guests?.() ?? [];
    const town = shunting({ scene: viewer.scene, material, height: (x, y) => terrain().height(x, y), network, engines, assembled });
    for (const [thing, car] of pairs) lead(thing, () => network.poseOf(car));
    town.list.forEach((train, i) => {
      const { thing, tender, record } = engines[i];
      let key = null, spots = [];
      const at = (k) => {
        const { loco } = train;
        if (key !== loco.s || spots.line !== loco.line) { key = loco.s; spots = town.bodies(train); spots.line = loco.line; }
        return spots[k];
      };
      train.record = record;
      lead(thing, () => (train.fine ? null : at(0)));
      if (tender) lead(tender, () => at(1));
    });
    now = { key: plan.key, town, rails: plan.rails };
  }
  // What is wanted at the date from this place.
  function look(x, y) {
    const date = when.now, late = date >= FROM && !evening(date), here = fleet.things.filter((t) => !t.away || t.record.id === RECORD);
    // Those that the express has sent out of its way are not there.
    if (last?.date !== date || last.many !== here.length) last = { date, many: here.length, plan: late ? dated(records, here.map((t) => t.record).filter((r, i, all) => r !== all[i - 1]), date) : null };
    const { plan } = last;
    if (now && (!plan || now.key !== plan.key || far(x, y, now.rails) > GONE)) release();
    if (!plan || now || coming?.key === plan.key || far(x, y, plan.rails) > NEAR) return;
    const mine = (coming = { key: plan.key });
    const wanted = () => coming === mine && last.plan?.key === mine.key;
    mine.ready = spare.through(found(date, plan, wanted)).then((all) => {
      if (all && wanted()) open(plan, all);
    }).catch((error) => console.error("The railways", error)).finally(() => { if (coming === mine) coming = null; });
  }
  // Where there are no trains, nothing is near and nothing happens.
  const none = { list: [], show: () => false, detail: () => false, fills: () => false, step: () => false, reach: () => null, take: () => [], find() {}, put() {}, bounds() {}, restart() {}, nearest: () => ({ train: null, far: Infinity }) };
  const town = () => now?.town ?? none, ask = (what) => (...of) => town()[what](...of);
  return {
    get list() { return town().list; },
    // Whether there are any trains to work at the date, near the place.
    here: () => !!now && now.key === last?.plan?.key,
    // Called before anything else in each frame.
    look(x, y, dt) { if ((clock -= dt) <= 0 || last?.date !== when.now) { clock = LOOK; look(x, y); } },
    // For a link and for the tests: once what is near this place is there.
    async near(x, y) { look(x, y); await coming?.ready; },
    ...Object.fromEntries(["ready", "put", "bounds", "restart", "detail", "find", "fills", "nearest", "reach", "take", "step"].map((what) => [what, ask(what)])),
    show: (on) => town().show(on),
    // A train that others run on these tracks. tell() says where its cars are: [{ pose, length, wide }].
    guest(tell) { guests = tell; },
    // How much of a line is free for such a train, which stands from low to high: [from, to], or Infinity.
    free(line, low, high, wide) {
      let [from, to] = [-Infinity, Infinity];
      for (const v of now?.town.network.vehicles() ?? []) {
        if (v.guest) continue;
        for (const s of along(line, now.town.network.body(v), v, now.town.network.room(wide, v.wide))) {
          if (s > high) to = min(to, s - 1);
          else if (s < low) from = max(from, s + 1);
        }
      }
      return [from, to];
    },
    // The engine whose form from afar somebody has clicked on.
    hit: (object) => (object.userData.fleet ? now?.town.list.find((t) => t.record === object.userData.fleet) : null),
  };
}

import { model } from "../later/fleet/models.js";
import { LAST, span } from "../time.js";
import { builds } from "./builds.js";
import { makeMachine } from "./machines.js";
import { Traffic } from "./traffic.js";
// The cars in the walk: the fleet draws them from afar and in the middle distance, and
// here each gets its own model when somebody comes near it or boards it.
const { hypot, max, min } = Math;
const NEAR = 34, HEARD = 75, KEEP = 100; // metres within which a car has its own model, the same for one that runs, and beyond which it loses it
const SEEN = 620; // metres within which the rails of a new date matter
const DRAWN = 520; // metres within which a running car changes the picture

export async function streetcars() {
  const [records, tracks] = await Promise.all(["later/streetcars.json", "later/carlines.json"].map(async (url) => {
    const response = await fetch(url);
    if (!response.ok) throw Error(url + " " + response.status);
    return response.json();
  }));
  return { ...records, tracks };
}

export function town({ scene, records, height, fleet }) {
  const traffic = new Traffic({ ...records, height, make: makeMachine });
  for (const car of traffic.all) Object.assign(car, { model: null, far: Infinity });
  // The far forms stay with the fleet. It asks for them before each picture.
  fleet.join(traffic.all.flatMap((car) => car.record.cars.map((name, i) => ({
    record: car.record, name, more: i ? null : car.record.spec, ...model(name, i ? null : car.record.spec),
    own: () => (car.model || !car.machine ? null : car.at[i] ?? null),
  }))));

  function put(car, time, dt) {
    const { model: m, at } = car;
    if (!m) return;
    m.bodies.forEach((body, i) => {
      const { x, y, z, yaw, pitch } = at[i];
      body.rotation.set(0, yaw, pitch, "YZX");
      body.position.set(x, z, -y);
    });
    m.group.updateMatrixWorld(true);
    m.show(car.machine, time, dt);
  }
  function build(car, time) {
    if (car.model) return;
    car.model = builds[car.spec.kind].build(car.spec);
    car.model.group.name = car.spec.name;
    car.model.group.userData.car = car;
    scene.add(car.model.group);
    put(car, time, 1);
  }
  function raze(car) {
    if (!car.model) return;
    car.model.group.removeFromParent();
    car.model.dispose?.();
    car.model = null;
  }
  // The distance of each car from a place, and the nearest of them.
  function nearest(x, y) {
    let best = null, far = Infinity;
    for (const car of traffic.all) {
      car.far = car.machine ? car.points.reduce((d, p) => min(d, hypot(p[0] - x, p[1] - y)), Infinity) : Infinity;
      if (car.far < far) [best, far] = [car, car.far];
    }
    return { car: best, far };
  }
  // Draws in full what stands near, one new thing in each frame. True if something changed.
  function detail(zoom, time) {
    let changed = false;
    for (const car of traffic.all) {
      const { model: m, far } = car;
      if (m && (!car.machine || (far > KEEP * zoom && !car.aboard))) { raze(car); changed = true; continue; }
      if (!car.machine || (far > (car.machine.busy ? HEARD : NEAR) * zoom && !car.aboard && !m)) continue;
      if (!m) {
        if (changed) continue;
        build(car, time);
        changed = true;
      } else if (m.detail(car.aboard || far < NEAR * zoom * 1.2)) {
        put(car, time, 1);
        changed = true;
      }
    }
    return changed;
  }
  // Lays the lines anew that somebody can see from a place, one in each frame.
  let turn = 0;
  const sees = (x, y, zoom) => (state) => state.running || state.cars.some((c) => hypot(...(c.points[0] ?? c.record.at).slice(0, 2).map((v, i) => v - [x, y][i])) < SEEN * zoom);
  function date(year, x, y, zoom = 1, all = false) {
    const count = traffic.lines.length, near = sees(x, y, zoom), seen = (state) => all || near(state);
    const wanted = traffic.lines.findIndex((_, i) => { const s = traffic.lines[(turn + i) % count]; return s.year !== year && seen(s); });
    const next = wanted < 0 ? null : traffic.lines[(turn + wanted) % count];
    if (next) turn = (turn + wanted + 1) % count;
    if (!next && traffic.year === year) return false;
    traffic.date(year, (state) => all || state === next);
    for (const car of traffic.all) if (car.model && car.machine) put(car, 0, 0);
    return true;
  }
  return {
    // The rails that date() will ask for, in small steps.
    ahead: (year, x, y, zoom = 1) => traffic.ahead(year, sees(x, y, zoom)),
    traffic, put, build, detail, nearest, date,
    get list() { return traffic.all; },
    find: (id) => traffic.all.find((c) => c.spec.id.toLowerCase() === id?.toLowerCase()),
    // A date on which a car is there: the present one if it will do.
    dateOf(car, now) {
      const [start, end] = span(car.record).map((v, i) => (Number.isFinite(v) ? v : i ? LAST : 1887));
      for (const year of [now, start + 0.1, start + 0.02, (start + end) / 2, end - 0.02]) {
        if (!(year >= start && year < end + (end === LAST ? 1 : 0))) continue;
        traffic.date(year);
        if (car.machine) return year;
      }
      return null;
    },
    // Whether a walker at this place would stand in a car.
    fills: (x, y, z) => traffic.all.some(({ machine, points }) => machine && hypot(points[0][0] - x, points[0][1] - y) < 40 &&
      points.some((p) => hypot(p[0] - x, p[1] - y) < 1.25 && Math.abs(p[2] - (z ?? p[2])) < 3)),
    // Runs what runs. Tells whether that changes the picture.
    step(dt, time, zoom) {
      let seen = false;
      for (const car of traffic.step(dt)) {
        put(car, time, dt);
        if (car.aboard || car.far < DRAWN * max(1, zoom)) seen = true;
      }
      return seen;
    },
  };
}

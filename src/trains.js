import * as T from "three";
import { buildEngine, carMaterial, carShape, setOnLine, setTruck } from "./engineModel.js";
import { engines as specs } from "./engines.js";
import { Line } from "./rails.js";
import { Locomotive } from "./locomotive.js";

// The three trains in the town: where they stand, what they run into, and which
// of them still has to be reckoned from frame to frame.
const ROOM = 2.15; // metres from centre line to centre line that two trains need

export function trains(scene, place, height) {
  const material = carMaterial(), shapes = new Map(), all = new T.Group();
  all.name = "Trains";
  scene.add(all);
  const list = specs.map((spec) => {
    const line = new Line(place.railways[spec.line]), loco = new Locomotive(spec, line), model = buildEngine(spec);
    all.add(model.group);
    const kind = spec.cars.kind + spec.cars.load;
    if (!shapes.has(kind)) shapes.set(kind, carShape(spec.cars.kind, spec.cars.load));
    const { shape, pivots } = shapes.get(kind);
    const first = shape.mesh ? shape.mesh(material, "Car") : null;
    const cars = Array.from({ length: spec.cars.count }, () => {
      const car = new T.Mesh(first.geometry, material);
      car.name = "Car";
      car.rotation.order = "YZX";
      all.add(car);
      return car;
    });
    const train = { spec, line, loco, model, cars, carPivots: pivots, trestle: 0, aboard: false, yaw: 0, points: [] };
    for (const mesh of [model.group, ...cars]) mesh.userData.train = train;
    return train;
  });

  function put(train, time = 0, dt = 0) {
    const { spec, line, loco, model, cars, carPivots } = train;
    const rear = loco.s - spec.length;
    train.yaw = setOnLine(model.group, line, rear, model.pivots);
    if (model.drive) {
      setTruck(model.drive, line, rear + model.pivots[0], train.yaw);
      setTruck(model.trail, line, rear + model.pivots[1], train.yaw);
    }
    // A wreck leans, and stays where it is.
    if (loco.wrecked === "track") model.group.rotation.x = 0.13 * Math.sign(line.curve(loco.s) || 1);
    const each = spec.cars.length + spec.cars.gap;
    cars.forEach((car, i) => setOnLine(car, line, loco.rake.s - spec.cars.gap - i * each - spec.cars.length, carPivots));
    model.show(loco, time, dt);
    // Where the train stands, for others and for people on foot.
    const points = [];
    for (let s = loco.s; s > loco.s - spec.length; s -= 1.4) points.push(line.at(s));
    for (let s = loco.rake.s; s > loco.tail; s -= 1.4) points.push(line.at(s));
    train.points = points;
  }
  for (const train of list) put(train);

  // The free length of a line, up to the first train that stands on it.
  function bounds(train) {
    const { loco, line, spec } = train, [low, high] = spec.limits;
    const others = list.filter((t) => t !== train).flatMap((t) => t.points);
    const met = (s) => {
      const [x, y, z] = line.at(s);
      return others.some((p) => Math.abs(p[0] - x) < ROOM && Math.hypot(p[0] - x, p[1] - y) < ROOM && Math.abs(p[2] - z) < 4);
    };
    let top = high, end = low, ahead = null, behind = null;
    for (let s = loco.s + 1; s < high; s += 1) if (met(s)) { top = s - 1; ahead = true; break; }
    for (let s = (loco.coupled ? loco.tail : loco.s - spec.length) - 1; s > low; s -= 1) if (met(s)) { end = s + 1; behind = true; break; }
    loco.bounds = [end, top];
    train.blocked = { ahead, behind };
  }
  const near = (train, x, y) => train.points.reduce((d, p) => Math.min(d, Math.hypot(p[0] - x, p[1] - y)), Infinity);
  let clock = 0;
  return {
    list, group: all, put, bounds,
    find: (key) => list.find((t) => t.spec.key === key),
    // Whether a walker at this place would stand in a train.
    fills(x, y, z) {
      return list.some((t) => {
        const [px, py] = t.points[0];
        if (Math.hypot(px - x, py - y) > 90) return false;
        return t.points.some((p) => Math.hypot(p[0] - x, p[1] - y) < 1.25 && Math.abs(p[2] - (z ?? p[2])) < 3);
      });
    },
    nearest(x, y) {
      let best = null, far = Infinity;
      for (const t of list) {
        const d = near(t, x, y);
        if (d < far) [best, far] = [t, d];
      }
      return { train: best, far };
    },
    // Run what runs. Returns true when something moved.
    step(dt, time) {
      let moved = false;
      clock -= dt;
      for (const t of list) {
        if (!t.aboard && !t.loco.busy) continue;
        if (clock <= 0) {
          bounds(t);
          const [x, y, z] = t.line.at(t.loco.s - t.spec.length / 2), ground = height(x, y);
          t.trestle = !Number.isFinite(ground) || ground < z - 1.3 || ground > z - 0.05 && t.spec.line !== "lake" ? 1 : 0;
        }
        t.loco.step(dt);
        put(t, time, dt);
        moved = true;
      }
      if (clock <= 0) clock = 0.4;
      return moved;
    },
  };
}

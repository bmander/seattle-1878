import * as T from "three";
import { carMaterial, carShape } from "./carModel.js";
import { buildEngine } from "./engineModel.js";
import { engines as specs } from "./engines.js";
import { Line } from "./rails.js";
import { Locomotive } from "./locomotive.js";
import { wrap } from "../maths.js";

// The three trains in the town: where they stand, what they run into, and which
// of them still has to be reckoned from frame to frame.
const ROOM = 2.15; // metres from centre line to centre line that two trains need
const NEAR = 32; // metres within which a car is drawn bolt by bolt
const { atan2, cos, hypot, sin } = Math;

// Set a vehicle on the line by the two points that it turns on, as distances
// from its rear. rear is where that end stands, in metres of track.
const p = [0, 0, 0], q = [0, 0, 0];
function setOnLine(group, line, rear, [ahead, behind]) {
  line.at(rear + ahead, p);
  line.at(rear + behind, q);
  const long = hypot(p[0] - q[0], p[1] - q[1]), yaw = atan2(p[1] - q[1], p[0] - q[0]);
  const rise = (p[2] - q[2]) / long;
  group.rotation.set(0, yaw, Math.atan(rise), "YZX");
  group.position.set(q[0] - cos(yaw) * behind, q[2] - rise * behind, -(q[1] - sin(yaw) * behind));
  return yaw;
}
// A truck keeps to the curve while the engine above it cuts across.
function setTruck(node, line, at, yaw) {
  node.rotation.y = wrap(line.heading(at, 1) - yaw);
}

export function trains(scene, place, height) {
  const material = carMaterial(), all = new T.Group();
  all.name = "Trains";
  scene.add(all);
  const list = specs.map((spec) => {
    const line = new Line(place.railways[spec.line]), loco = new Locomotive(spec, line), model = buildEngine(spec);
    all.add(model.group);
    const { shape, pivots } = carShape(spec.cars, false), plain = shape.mesh(material).geometry;
    const cars = Array.from({ length: spec.cars.count }, () => {
      const car = new T.Mesh(plain, material);
      car.name = "Car";
      car.rotation.order = "YZX";
      all.add(car);
      return car;
    });
    const train = { spec, line, loco, model, cars, carPivots: pivots, plain, fine: null, trestle: 0, aboard: false, blocked: {}, far: 0, yaw: 0, points: [] };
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

  const meets = (points, x, y, z) => points.some((p) => Math.abs(p[0] - x) < ROOM && Math.hypot(p[0] - x, p[1] - y) < ROOM && Math.abs(p[2] - z) < 4);
  // The free length of a line, up to the first train that stands on it.
  function bounds(train) {
    const { loco, line, spec } = train, [low, high] = spec.limits;
    const others = list.filter((t) => t !== train).flatMap((t) => t.points);
    const met = (s) => meets(others, ...line.at(s));
    let top = high, end = low, ahead = null, behind = null;
    for (let s = loco.s + 1; s < high; s += 1) if (met(s)) { top = s - 1; ahead = true; break; }
    for (let s = loco.rear - 1; s > low; s -= 1) if (met(s)) { end = s + 1; behind = true; break; }
    loco.bounds = [end, top];
    train.blocked = { ahead, behind };
  }
  // Back to where she stood at first. Whatever was driven onto her place goes back to its own.
  function restart(train, time) {
    train.loco.reset();
    put(train, time);
    for (const other of list)
      if (other !== train && train.points.some((p) => meets(other.points, ...p))) restart(other, time);
  }
  const near = (train, x, y) => train.points.reduce((d, p) => Math.min(d, Math.hypot(p[0] - x, p[1] - y)), Infinity);
  let clock = 0;
  // Draw what stands near this place in full. Returns true if something changed.
  function detail(x, y, zoom) {
    let changed = false;
    for (const t of list) {
      changed = t.model.detail(t.far < 100 * zoom) || changed;
      for (const car of t.cars) {
        const close = t.far < NEAR * zoom + 20 && hypot(car.position.x + cos(t.yaw) * t.spec.cars.length / 2 - x, -car.position.z + sin(t.yaw) * t.spec.cars.length / 2 - y) < NEAR * zoom;
        if (close && !t.fine) {
          if (changed) continue; // one thing in each frame
          t.fine = carShape(t.spec.cars).shape.mesh(material).geometry;
          changed = true;
        }
        const shape = close ? t.fine : t.plain;
        if (car.geometry !== shape) [car.geometry, changed] = [shape, true];
      }
    }
    return changed;
  }
  return {
    list, group: all, put, bounds, restart, detail,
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
        t.far = near(t, x, y);
        if (t.far < far) [best, far] = [t, t.far];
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

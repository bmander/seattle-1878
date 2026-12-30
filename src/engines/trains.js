import * as T from "three";
import { carMaterial, carShape, coalShape } from "./carModel.js";
import { distant } from "./engineOutside.js";
import { engines as specs } from "./engines.js";
import { Line } from "./rails.js";
import { Locomotive } from "./locomotive.js";
import { wrap } from "../maths.js";
import { spare, until, whole } from "../spare.js";
import { Yard } from "./yard.js";
import { yardModel } from "./yardModel.js";

// The three trains in the town: where they stand, what they run into, and which
// of them still has to be reckoned from frame to frame. An engine that nobody has come near is drawn by
// distant() of engineOutside.js. The engine with her cab and all her bolts comes in time for those
// who walk up to her, and stays. Where she stands and what steam she has never depends on that.
const ROOM = 2.15; // metres from centre line to centre line that two trains need
const NEAR = 32; // metres within which a car is drawn bolt by bolt
const COMING = 260; // metres from which the engine herself is made. See test/check-near.mjs
const AGAIN = 30000; // milliseconds after which one that did not come is fetched anew
const { atan2, cos, hypot, max, sin } = Math;

// Set a vehicle on the line by the two points that it turns on, as distances
// from its rear. rear is where that end stands, in metres of track.
const p = [0, 0, 0], q = [0, 0, 0];
export function setOnLine(group, line, rear, [ahead, behind]) {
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

// Draws the engines one by one ahead of trains(), since each takes a while.
const drawn = new Map(), afar = (spec) => distant(spec, new Locomotive(spec, null));
export function* engines() {
  for (const spec of specs) {
    drawn.set(spec, yield* afar(spec));
    yield;
  }
}
// ready() waits until the card has the programs of what is new in the scene.
export function trains(scene, place, height, { ready = async () => {} } = {}) {
  const material = carMaterial(), all = new T.Group();
  all.name = "Trains";
  scene.add(all);
  const list = specs.map((spec) => {
    const line = new Line(place.railways[spec.line]), loco = new Locomotive(spec, line), model = drawn.get(spec) ?? whole(afar(spec));
    drawn.delete(spec);
    all.add(model.group);
    // Where there is a yard the cars are filled and emptied, so their coal is a thing by itself.
    const yard = spec.yard ? new Yard(place.railways, place.yards, spec) : null, build = yard ? { ...spec.cars, load: false } : spec.cars;
    const { shape, pivots } = carShape(build, false), plain = shape.mesh(material).geometry;
    const heap = yard && coalShape(build, false).mesh(material).geometry;
    const cars = Array.from({ length: spec.cars.count }, () => {
      const car = new T.Mesh(plain, material);
      car.name = "Car";
      car.rotation.order = "YZX";
      all.add(car);
      if (heap) car.add(new T.Mesh(heap, material));
      return car;
    });
    const train = { spec, build, line, loco, model, cars, carPivots: pivots, plain, heap, fine: null, fineHeap: null, trestle: 0, coming: null, aboard: false, blocked: {}, far: 0, yaw: 0, points: [], loose: [], yard, works: null };
    if (yard) {
      yard.reset(loco);
      // Not among the trains, since the tracks were there longer than these.
      scene.add((train.works = yardModel(yard, material)).group);
    }
    for (const mesh of [model.group, ...(yard ? [] : cars)]) mesh.userData.train = train;
    return train;
  });

  // Fetches and makes the engine herself, a slice at a time, and puts her where she was seen from
  // afar. Whoever waits for her cab is in a hurry.
  function fetch(train, hurry = false) {
    if (train.model.cab) return Promise.resolve();
    train.hurry ||= hurry;
    return train.coming ??= import("./engineModel.js").then(async ({ assembled }) => {
      const model = await spare.through(assembled(train.spec), { far: () => (train.hurry ? -2 : train.far) }), { group } = model;
      group.userData.train = train;
      group.visible = false;
      all.add(group);
      await ready();
      train.model.drop();
      train.model = model;
      group.visible = true;
      put(train);
    }).catch((error) => {
      console.warn(`${train.spec.name} did not come:`, error);
      setTimeout(() => (train.coming = null), AGAIN);
    });
  }
  function put(train, time = 0, dt = 0) {
    const { spec, loco, model, cars, carPivots, yard } = train, { line } = loco;
    const rear = loco.s - spec.length;
    train.yaw = setOnLine(model.group, line, rear, model.pivots);
    if (model.drive) {
      setTruck(model.drive, line, rear + model.pivots[0], train.yaw);
      setTruck(model.trail, line, rear + model.pivots[1], train.yaw);
    }
    // A wreck leans, and stays where it is.
    if (loco.wrecked === "track") model.group.rotation.x = 0.13 * Math.sign(line.curve(loco.s) || 1);
    const each = spec.cars.length + spec.cars.gap, turned = yard && loco.held ? yard.table() : null;
    if (turned) {
      // Half a turn about the middle of the table, from where she ran on to it.
      const [x, y] = yard.tracks[0].at(turned.at), a = turned.angle - turned.turning.from, { position: at } = model.group;
      const u = at.x - x, v = -at.z - y;
      at.x = x + u * cos(a) - v * sin(a);
      at.z = -(y + u * sin(a) + v * cos(a));
      model.group.rotation.y += a;
      train.yaw = wrap(train.yaw + a);
    }
    if (yard) putCars(train);
    else cars.forEach((car, i) => setOnLine(car, line, loco.rake.s - spec.cars.gap - i * each - spec.cars.length, carPivots));
    model.show(loco, time, dt);
    // Where the train stands, for others and for people on foot.
    const points = [];
    for (let s = loco.s; s > loco.s - spec.length; s -= 1.4) points.push(line.at(s));
    for (let s = loco.coupled ? loco.rake.s : loco.tail; s > loco.tail; s -= 1.4) points.push(line.at(s));
    for (let s = loco.nose; s > loco.s; s -= 1.4) points.push(line.at(s));
    train.points = points;
    train.loose = stray(train);
  }
  // Cars keep the end that they have toward the lake, whichever way the engine looks.
  function putCars({ spec, cars, carPivots, yard }) {
    const { length } = spec.cars;
    const set = (car, line, u) => {
      const mesh = cars[car.id], [coal] = mesh.children, k = max(0.03, car.load);
      setOnLine(mesh, line, u - length / 2, carPivots);
      coal.visible = car.load > 0.01;
      coal.scale.y = k;
      coal.position.y = 0.8 * (1 - k);
    };
    for (const [car, { track, u }] of yard.held()) set(car, yard.tracks[track], u);
    for (const cut of yard.cuts) for (const car of cut.cars) set(car, yard.tracks[car.track], car.u);
    for (const { car, w } of yard.rope?.cars ?? []) set(car, yard.wharf, w + yard.rope.d);
  }
  // Cars without an engine, for people on foot and for other trains.
  function stray({ yard, spec: { cars: { length } } }) {
    if (!yard) return [];
    const body = (line, u) => [-length / 2, -length / 6, length / 6, length / 2].map((d) => line.at(u + d));
    return [...yard.cuts.flatMap((cut) => cut.cars.flatMap((c) => body(yard.tracks[c.track], c.u))),
      ...(yard.rope?.cars ?? []).flatMap(({ w }) => body(yard.wharf, w + yard.rope.d))];
  }
  for (const train of list) put(train);

  const meets = (points, x, y, z) => points.some((p) => Math.abs(p[0] - x) < ROOM && Math.hypot(p[0] - x, p[1] - y) < ROOM && Math.abs(p[2] - z) < 4);
  // The free length of a line, up to the first train that stands on it.
  function bounds(train) {
    const { loco, spec, yard } = train, { line } = loco, [low, high] = spec.limits;
    // No other train comes to the lake, and the yard knows what stands there.
    if (yard) {
      const [behind, ahead] = yard.halt;
      train.blocked = { ahead: ahead.kind, behind: behind.kind };
      return;
    }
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
    train.works?.show(time, 1);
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
        const a = car.rotation.y, half = t.spec.cars.length / 2;
        const close = (t.yard || t.far < NEAR * zoom + 20) && hypot(car.position.x + cos(a) * half - x, -car.position.z + sin(a) * half - y) < NEAR * zoom;
        if (close && !t.fine) {
          if (changed) continue; // one thing in each frame
          t.fine = carShape(t.build).shape.mesh(material).geometry;
          if (t.yard) t.fineHeap = coalShape(t.build).mesh(material).geometry;
          changed = true;
        }
        const shape = close ? t.fine : t.plain;
        if (car.geometry !== shape) {
          [car.geometry, changed] = [shape, true];
          if (t.yard) car.children[0].geometry = close ? t.fineHeap : t.heap;
        }
      }
    }
    return changed;
  }
  return {
    list, group: all, put, bounds, restart, detail, fetch,
    // What one comes near is on its way before one can see any difference.
    approach(zoom) {
      for (const t of list) if (!t.coming && !t.model.cab && t.far < COMING * Math.max(1, zoom)) fetch(t);
    },
    find: (key) => list.find((t) => t.spec.key === key),
    // Whether a walker at this place would stand in a train.
    fills(x, y, z) {
      const inside = (p) => Math.hypot(p[0] - x, p[1] - y) < 1.25 && Math.abs(p[2] - (z ?? p[2])) < 3;
      return list.some((t) => {
        if (t.loose.some(inside)) return true;
        const [px, py] = t.points[0];
        if (Math.hypot(px - x, py - y) > 90) return false;
        return t.points.some(inside);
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
        const works = t.yard?.step(dt);
        if (t.works?.show(time, dt)) moved = true;
        if (!t.aboard && !t.loco.busy) {
          if (works) {
            put(t, time, dt);
            moved = true;
          }
          continue;
        }
        if (clock <= 0) {
          bounds(t);
          const [x, y, z] = t.loco.line.at(t.loco.s - t.spec.length / 2), ground = height(x, y);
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

import * as T from "three";
import { carMaterial, carShape, coalShape } from "./carModel.js";
import { assembled, buildEngine } from "./engineModel.js";
import { engines as specs } from "./engines.js";
import { Line } from "./rails.js";
import { Locomotive } from "./locomotive.js";
import { lives } from "../lives.js";
import { wrap } from "../maths.js";
import { kingStreet } from "../rails/kingStreet.js";
import { evening, when } from "../time.js";
import { Yard } from "./yard.js";
import { yardModel } from "./yardModel.js";
import { thrown } from "../rails/words.js";

// The three trains of 1878. The Bode has the railway to Lake Union to herself, with a yard at each end. The
// two engines of the coal road share one network of tracks, see src/rails/kingStreet.js.
const NEAR = 32; // metres within which a car is drawn bolt by bolt
const { atan2, cos, hypot, max, min, sin } = Math;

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

// Builds the engines one by one ahead of trains(), since each takes a while.
const built = new Map();
export function* engines() {
  for (const spec of specs) {
    built.set(spec, yield* assembled(spec));
    yield;
  }
}
const modelOf = (spec) => {
  const model = built.get(spec) ?? buildEngine(spec);
  built.delete(spec);
  return model;
};

// The train of the lake railway.
function lakeTrain(scene, all, material, place, height, spec) {
  const line = new Line(place.railways[spec.line]), loco = new Locomotive(spec, line), model = modelOf(spec);
  all.add(model.group);
  // The cars are filled and emptied, so their coal is a thing by itself.
  const yard = new Yard(place.railways, place.yards, spec), build = { ...spec.cars, load: false };
  const { shape, pivots: carPivots } = carShape(build, false), plain = shape.mesh(material).geometry, heap = coalShape(build, false).mesh(material).geometry;
  const cars = Array.from({ length: spec.cars.count }, () => {
    const car = new T.Mesh(plain, material);
    car.name = "Car";
    car.rotation.order = "YZX";
    all.add(car);
    car.add(new T.Mesh(heap, material));
    return car;
  });
  yard.reset(loco);
  const works = yardModel(yard, material);
  // Not among the trains, since the tracks were there longer than these.
  scene.add(works.group);
  const train = { spec, paper: spec, build, line, loco, model, cars, trestle: 0, aboard: false, blocked: {}, far: 0, yaw: 0, points: [], loose: [], yard, works };
  model.group.userData.train = train;
  let fine = null, fineHeap = null, clock = 0;

  function put(_, time = 0, dt = 0) {
    const { line } = loco, rear = loco.s - spec.length;
    train.yaw = setOnLine(model.group, line, rear, model.pivots);
    // A wreck leans, and stays where it is.
    if (loco.wrecked === "track") model.group.rotation.x = 0.13 * Math.sign(line.curve(loco.s) || 1);
    const turned = loco.held ? yard.table() : null;
    if (turned) {
      // Half a turn about the middle of the table, from where she ran on to it.
      const [x, y] = yard.tracks[0].at(turned.at), a = turned.angle - turned.turning.from, { position: at } = model.group;
      const u = at.x - x, v = -at.z - y;
      at.x = x + u * cos(a) - v * sin(a);
      at.z = -(y + u * sin(a) + v * cos(a));
      model.group.rotation.y += a;
      train.yaw = wrap(train.yaw + a);
    }
    putCars();
    model.show(loco, time, dt);
    // Where the train stands, for people on foot.
    const points = [];
    for (let s = loco.s; s > loco.s - spec.length; s -= 1.4) points.push(line.at(s));
    for (let s = loco.coupled ? loco.rake.s : loco.tail; s > loco.tail; s -= 1.4) points.push(line.at(s));
    for (let s = loco.nose; s > loco.s; s -= 1.4) points.push(line.at(s));
    train.points = points;
    train.loose = stray();
  }
  // Cars keep the end that they have toward the lake, whichever way the engine looks.
  function putCars() {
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
  // Cars without an engine, for people on foot.
  function stray() {
    const { length } = spec.cars, body = (line, u) => [-length / 2, -length / 6, length / 6, length / 2].map((d) => line.at(u + d));
    return [...yard.cuts.flatMap((cut) => cut.cars.flatMap((c) => body(yard.tracks[c.track], c.u))),
      ...(yard.rope?.cars ?? []).flatMap(({ w }) => body(yard.wharf, w + yard.rope.d))];
  }
  function bounds() {
    const [behind, ahead] = yard.halt;
    train.blocked = { ahead: ahead.kind, behind: behind.kind };
  }
  put();
  return {
    list: [train], put, bounds,
    // Back to where she stood at first.
    restart(_, time) {
      loco.reset();
      put(train, time);
      works.show(time, 1);
    },
    // Draw what stands near this place in full. Returns true if something changed.
    detail(x, y, zoom) {
      let changed = model.detail(train.far < 100 * zoom);
      for (const car of cars) {
        const a = car.rotation.y, half = spec.cars.length / 2, close = hypot(car.position.x + cos(a) * half - x, -car.position.z + sin(a) * half - y) < NEAR * zoom;
        if (close && !fine) {
          if (changed) continue; // one thing in each frame
          fine = carShape(build).shape.mesh(material).geometry;
          fineHeap = coalShape(build).mesh(material).geometry;
          changed = true;
        }
        const shape = close ? fine : plain;
        if (car.geometry !== shape) {
          car.geometry = shape;
          car.children[0].geometry = close ? fineHeap : heap;
          changed = true;
        }
      }
      return changed;
    },
    show(on, rails) { works.group.visible = rails && lives.alive(lives.number("rails:pike")); return false; },
    reach(x, y) {
      const sw = works.within(x, y, 2.4);
      return sw ? { far: 0, text: `Throw the switch for the ${yard.to(sw, 1 - sw.set)}`, act: () => thrown(yard.throw(sw), "the " + yard.to(sw)) } : null;
    },
    fills(x, y, z) {
      const inside = (p) => hypot(p[0] - x, p[1] - y) < 1.25 && Math.abs(p[2] - (z ?? p[2])) < 3;
      return train.loose.some(inside) || train.points.some(inside);
    },
    nearest(x, y) {
      train.far = train.points.reduce((d, p) => min(d, hypot(p[0] - x, p[1] - y)), Infinity);
      return { train, far: train.far };
    },
    take: () => yard.take().map((event) => [...event, train]),
    step(dt, time) {
      let moved = yard.step(dt);
      if (works.show(time, dt)) moved = true;
      clock -= dt;
      if (train.aboard || loco.busy) {
        if (clock <= 0) {
          clock = 0.4;
          bounds();
          const [x, y, z] = loco.line.at(loco.s - spec.length / 2), ground = height(x, y);
          train.trestle = !Number.isFinite(ground) || ground < z - 1.3 ? 1 : 0;
        }
        loco.step(dt);
        moved = true;
      }
      if (moved) put(train, time, dt);
      return !!moved;
    },
  };
}

export function trains(scene, place, height) {
  const material = carMaterial(), all = new T.Group();
  all.name = "Trains";
  scene.add(all);
  const lake = specs.filter((s) => s.line === "lake"), rest = specs.filter((s) => s.line !== "lake");
  const roads = [...lake.map((spec) => lakeTrain(scene, all, material, place, height, spec)), kingStreet({ scene, trains: all, material, height, place, engines: rest, model: modelOf })];
  const list = specs.map((spec) => roads.flatMap((r) => r.list).find((t) => t.spec.key === spec.key)), of = (train) => roads.find((r) => r.list.includes(train));
  const any = (what) => (...how) => { let found = false; for (const road of roads) if (road[what](...how)) found = true; return found; };
  return {
    list,
    put: (train, ...how) => of(train).put(train, ...how), bounds: (train) => of(train).bounds(train), restart: (train, ...how) => of(train).restart(train, ...how),
    // Whether the trains are there at the date. They go with their year.
    here: () => evening(when.now),
    // Whether any of it shows now. The tracks and what belongs to them were there longer.
    show(on, rails) {
      const changed = all.visible !== on;
      all.visible = on;
      for (const road of roads) road.show(on, rails);
      return changed;
    },
    // What a hand can reach from here, see src/rails/shunting.js.
    reach: (x, y) => roads.map((r) => r.reach(x, y)).filter(Boolean).sort((a, b) => a.far - b.far)[0] ?? null,
    find: (key) => list.find((t) => t.spec.key === key),
    // Whether a walker at this place would stand in a train.
    fills: (...at) => roads.some((r) => r.fills(...at)),
    nearest: (x, y) => roads.map((r) => r.nearest(x, y)).sort((a, b) => a.far - b.far)[0],
    take: () => roads.flatMap((r) => r.take()),
    detail: any("detail"),
    // Run what runs. Returns true when something moved.
    step: any("step"),
  };
}

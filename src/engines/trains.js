import * as T from "three";
import { carMaterial, carShape, coalShape } from "./carModel.js";
import { distant } from "./engineOutside.js";
import { engines as specs } from "./engines.js";
import { Line } from "./rails.js";
import { Locomotive } from "./locomotive.js";
import { lives } from "../lives.js";
import { wrap } from "../maths.js";
import { missed, spare, whole } from "../spare.js";
import { kingStreet } from "../rails/kingStreet.js";
import { evening, hauls, opens, when } from "../time.js";
import { Yard } from "./yard.js";
import { yardModel } from "./yardModel.js";
import { thrown } from "../rails/words.js";

// The three trains of 1878, and the Ant of 1872. The Bode has the railway to Lake Union to herself, with a yard at
// each end, and so had the Ant before her. Each goes with her own years. The
// two engines of the coal road share one network of tracks, see src/rails/kingStreet.js.
// An engine that nobody has come near is drawn by distant() of engineOutside.js. The engine with her cab
// and all her bolts comes in time for those who walk up to her, and stays. Where she stands and what
// steam she has never depends on that.
const NEAR = 32; // metres within which a car is drawn bolt by bolt
const runs = { bode: hauls, ant: opens }, there = (spec) => (runs[spec.key] ?? evening)(when.now); // whether an engine is in the town at the date
const COMING = 260; // metres from which the engine herself is made. See test/check-near.mjs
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

// Draws the engines one by one ahead of trains(), since each takes a while.
const drawn = new Map(), afar = (spec) => distant(spec, new Locomotive(spec, null));
export function* engines() {
  for (const spec of specs) {
    drawn.set(spec, yield* afar(spec));
    yield;
  }
}
const modelOf = (spec) => {
  const model = drawn.get(spec) ?? whole(afar(spec));
  drawn.delete(spec);
  return model;
};

// A train of the lake railway. own() tells whether the switches and tables that show are those of this one.
function lakeTrain(scene, all, material, place, height, spec, own) {
  const line = new Line(place.railways[spec.line]), loco = new Locomotive(spec, line);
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
  if (spec.cold) loco.chill();
  const works = yardModel(yard, material);
  // Not among the trains, since the tracks were there longer than these.
  scene.add(works.group);
  const train = { spec, paper: spec, build, line, loco, model: modelOf(spec), cars, trestle: 0, aboard: false, man: null, blocked: {}, far: 0, yaw: 0, points: [], loose: [], yard, works, get gone() { return !there(spec); } };
  train.model.group.userData.train = train;
  all.add(train.model.group);
  let fine = null, fineHeap = null, clock = 0;

  function put(_, time = 0, dt = 0) {
    const { model } = train, { line } = loco, rear = loco.s - spec.length;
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
    // Made good on the spot where she stands.
    restart(_, time) {
      loco.mend();
      yard.relay();
      put(train, time);
      works.show(time, 1);
    },
    // Draw what stands near this place in full. Returns true if something changed.
    detail(x, y, zoom) {
      let changed = train.model.detail(train.far < 100 * zoom);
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
    // She and her cars go when the line closes. The rails stay for a while.
    show(on, rails) {
      const { group } = train.model, runs = on && !train.gone, changed = group.visible !== runs;
      group.visible = runs;
      for (const car of cars) car.visible = runs;
      works.group.visible = rails && own() && lives.alive(lives.number("rails:pike"));
      return changed;
    },
    reach(x, y) {
      if (train.gone) return null;
      const sw = works.within(x, y, 2.4);
      return sw ? { far: 0, text: `Throw the switch for the ${yard.to(sw, 1 - sw.set)}`, act: () => thrown(yard.throw(sw), "the " + yard.to(sw)) } : null;
    },
    fills(x, y, z) {
      const inside = (p) => hypot(p[0] - x, p[1] - y) < 1.25 && Math.abs(p[2] - (z ?? p[2])) < 3;
      return !train.gone && (train.loose.some(inside) || train.points.some(inside));
    },
    nearest(x, y) {
      train.far = train.gone ? Infinity : train.points.reduce((d, p) => min(d, hypot(p[0] - x, p[1] - y)), Infinity);
      return { train, far: train.far };
    },
    take: () => yard.take().map((event) => [...event, train]),
    step(dt, time) {
      if (train.gone) return false;
      // Nobody runs the railway as a business with the Ant. The gangs at the bin and at the rope work unasked, for as
      // long as somebody has the engine or the rope has the cars.
      if (!spec.byHand) yard.crew.landing = yard.crew.hoist = train.aboard || loco.busy || yard.busy;
      let moved = yard.step(dt);
      if (works.show(time, dt)) moved = true;
      clock -= dt;
      // A hired engineer, see src/lakeline/engineman.js. He touches nothing before there is steam.
      if (!loco.firingUp) train.man?.step(dt);
      if (train.aboard || train.man || loco.busy) {
        if (clock <= 0) {
          clock = 0.4;
          bounds();
          const [x, y, z] = loco.line.at(loco.s - spec.length / 2), ground = height(x, y);
          train.trestle = !Number.isFinite(ground) || ground < z - 1.3 ? 1 : 0;
        }
        loco.step(dt);
        if (train.man && !train.aboard) loco.supply(dt);
        moved = true;
      }
      if (moved) put(train, time, dt);
      return !!moved;
    },
  };
}

// ready() waits until the card has the programs of what is new in the scene.
export function trains(scene, place, height, { ready = async () => {} } = {}) {
  const material = carMaterial(), all = new T.Group();
  all.name = "Trains";
  scene.add(all);
  const lake = specs.filter((s) => s.line === "lake"), rest = specs.filter((s) => s.line !== "lake");
  const now = () => lake.find(there) ?? lake[0];
  const roads = [...lake.map((spec) => lakeTrain(scene, all, material, place, height, spec, () => now() === spec)), coalRoad(rest)];
  const list = specs.map((spec) => Object.assign(roads.flatMap((r) => r.list).find((t) => t.spec.key === spec.key), { coming: null, hurry: false })), of = (train) => roads.find((r) => r.list.includes(train));
  // The two engines at King Street with their cars. They belong to the time around the walk alone, and before it
  // nobody can see or touch any of that.
  function coalRoad(engines) {
    const king = kingStreet({ scene, trains: all, material, height, place, engines, model: modelOf }), here = () => evening(when.now), only = (what, not) => (...how) => (here() ? king[what](...how) : not);
    for (const train of king.list) Object.defineProperty(train, "gone", { get: () => !here() });
    return {
      ...king, reach: only("reach", null), fills: only("fills", false), detail: only("detail", false), step: only("step", false),
      show(on, rails) {
        for (const car of king.cars) car.visible = here();
        return king.show(on && here(), rails);
      },
      nearest(x, y) {
        if (here()) return king.nearest(x, y);
        for (const train of king.list) train.far = Infinity;
        return { train: king.list[0], far: Infinity };
      },
    };
  }
  const any = (what) => (...how) => { let found = false; for (const road of roads) if (road[what](...how)) found = true; return found; };
  const put = (train, ...how) => of(train).put(train, ...how);
  // Fetches and makes the engine herself, a slice at a time, and puts her where she was seen from
  // afar. Whoever waits for her cab is in a hurry.
  function fetch(train, hurry = false) {
    if (train.model.cab) return Promise.resolve();
    train.hurry ||= hurry;
    return train.coming ??= import("./engineModel.js").then(async ({ assembled }) => {
      const model = await spare.through(assembled(train.paper), { far: () => (train.hurry ? -2 : train.far) }), { group } = model;
      group.userData.train = train;
      group.visible = false;
      all.add(group);
      await ready();
      train.model.drop();
      train.model = model;
      group.visible = true;
      put(train, 0, 1);
    }).catch(missed(train.spec.name, () => (train.coming = null)));
  }
  return {
    list, fetch,
    // What one comes near is on its way before one can see any difference.
    approach(zoom) {
      for (const t of list) if (!t.coming && !t.model.cab && t.far < COMING * max(1, zoom)) fetch(t);
    },
    put, bounds: (train) => of(train).bounds(train), restart: (train, ...how) => of(train).restart(train, ...how),
    // Whether the trains are there at the date. They go with their year.
    here: () => evening(when.now) || lake.some(there),
    // Whether any of it shows now. The tracks and what belongs to them were there longer.
    show(on, rails) {
      let changed = all.visible !== on;
      all.visible = on;
      for (const road of roads) if (road.show(on, rails)) changed = true;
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

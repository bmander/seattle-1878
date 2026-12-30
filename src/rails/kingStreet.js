import * as T from "three";
import { carShape } from "../engines/carModel.js";
import { Line } from "../engines/rails.js";
import { Network } from "./network.js";
import { lives } from "../lives.js";
import { shunting } from "./shunting.js";
import { joined } from "./topology.js";
// The coal road of 1878, from the high wharf at King Street through the yard to the foot of Beacon Hill, as
// one network. The A. A. Denny and the Seattle work on it, and every car is theirs to move. The tracks,
// the turntable and the loose cars come from railways.py, by way of index.gz.
const { cos, hypot, sin } = Math;
const NEAR = 32; // metres within which a car is drawn bolt by bolt

// What stands on the road beside the trains. A coal car weighs some two tons, and holds four and a half.
const kinds = {
  coal: { kind: "coal", length: 3.7, gap: 0.55, trucks: [0], axles: [-0.85, 0.85], base: 1.7, wide: 1.95, tare: 1900, mass: 6400 },
  flat: { kind: "flat", length: 7.4, gap: 0.6, trucks: [-2.3, 2.3], axles: [-0.55, 0.55], base: 4.6, wide: 2, tare: 3600, mass: 3600 },
  coach: { kind: "coach", length: 10.4, gap: 0.7, trucks: [-3.2, 3.2], axles: [-0.55, 0.55], base: 6.4, wide: 2.1, tare: 6900, mass: 6900 },
};
// The network, and where the engines and their cars begin: { network, engines: [{ spec, home, model, line }], cars }.
export function coalRoad(place, engines) {
  const tracks = place.tracks1878.map((t) => (t.id === "mines" ? { ...t, name: "the main line" } : t)), tables = place.tables1878.map((t) => ({ ...t, radius: t.r, drawn: true }));
  const network = new Network({ tracks, tables }, joined(tracks, tables)), cars = [], index = (id) => network.tracks.findIndex((t) => t.id === id);
  const main = network.tracks[index("mines")];
  network.water = [main.at(20), main.at(main.length - 20), ...tables.map((t) => t.at)].map(([x, y]) => [x, y]);
  const car = (kind, load, at) => { const one = { id: cars.length, gauge: "narrow", flip: 1, ...kinds[kind], load, ...at }; cars.push(one); return one; };
  // A train stands where it stood on the line that was drawn for it alone.
  const list = engines.map((own) => {
    const line = new Line(place.railways[own.line]), { count, kind, length, gap, load } = own.cars;
    const on = (s) => { const [x, y] = line.at(s), { track, u, yaw } = network.nearest(x, y); return { track, u, dir: cos(line.heading(s) - yaw) > 0 ? 1 : -1 }; };
    const seat = on(own.front - own.length / 2), behind = Array.from({ length: count }, (_, i) => car(kind, load && kind === "coal" ? 1 : 0, on(own.front - own.length - gap - length / 2 - i * (length + gap))));
    network.wet.push(...own.wet.map(([a, b, by]) => { const p = on(a), q = on(b); return { track: p.track, from: Math.min(p.u, q.u), to: Math.max(p.u, q.u), by }; }));
    return { spec: { ...own, gauge: "narrow" }, line, paper: own, home: { track: seat.track, u: seat.u, way: seat.dir, behind, before: [] }, stands: { ...seat, length: own.length } };
  });
  const strings = new Map();
  for (const { track, at, kind, load } of place.cars1878) {
    const one = car(kind, load, { track: index(track), u: at, dir: 1 }), row = strings.get(track + kind) ?? [];
    strings.set(track + kind, [...row, one]);
  }
  network.begin([...strings.values()], list.flatMap(({ stands, home }) => [stands, ...home.behind]));
  // The switchman has set the yard siding for the passenger train, which has to come in first.
  const siding = network.switches.find((sw) => sw.track === index("mines") && sw.branch === index("siding"));
  if (siding && !network.occupied(siding)) network.throw(siding);
  return { network, engines: list, cars };
}

export function kingStreet({ scene, trains, material, height, place, engines, model }) {
  const road = coalRoad(place, engines), { network, cars } = road;
  const town = shunting({ scene, trains, material, height, network, engines: road.engines.map((e) => ({ ...e, model: model(e.paper) })) });
  town.list.forEach((train, i) => Object.assign(train, { line: road.engines[i].line, paper: { ...road.engines[i].paper, yard: true } }));
  // One drawing for all cars of a kind, and a finer one as soon as somebody stands beside one.
  const shapes = new Map(), drawn = (one, fine) => {
    const key = one.kind + one.load + fine;
    if (!shapes.has(key)) shapes.set(key, carShape(one, fine).shape.mesh(material).geometry);
    return shapes.get(key);
  };
  const meshes = cars.map((one) => {
    const mesh = new T.Mesh(drawn({ ...one, load: !!one.load }, false), material);
    mesh.name = "Car";
    mesh.rotation.order = "YZX";
    trains.add(mesh);
    return mesh;
  });
  function settle() {
    cars.forEach((one, i) => {
      const { x, y, z, yaw, pitch } = network.poseOf(one), mesh = meshes[i], half = one.length / 2;
      mesh.position.set(x - half * cos(yaw) * cos(pitch), z - half * sin(pitch), -(y - half * sin(yaw) * cos(pitch)));
      mesh.rotation.set(0, yaw, pitch);
      mesh.userData.train = one.road ? town.list.find((t) => t.yard === one.road) : null;
    });
  }
  settle();
  return {
    ...town, cars: meshes,
    show: (on, rails) => town.show(on, rails && lives.alive(lives.number("rails:yard"))),
    put(...of) { town.put(...of); settle(); },
    restart(...of) { town.restart(...of); settle(); },
    step(dt, time) {
      const moved = town.step(dt, time);
      if (moved) settle();
      return moved;
    },
    detail(x, y, zoom) {
      let changed = town.detail(x, y, zoom);
      cars.forEach((one, i) => {
        const mesh = meshes[i], { x: a, y: b } = network.poseOf(one), as = { ...one, load: !!one.load }, fine = hypot(a - x, b - y) < NEAR * zoom;
        if (fine && !shapes.has(as.kind + as.load + true) && changed) return; // one drawing in each frame
        const shape = drawn(as, fine);
        if (mesh.geometry !== shape) { mesh.geometry = shape; changed = true; }
      });
      return changed;
    },
  };
}

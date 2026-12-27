// Tests of the gallery of E. M. Sammis in the Felker House: where it lies, the way on foot from
// Jackson Street into it, the front door in the mesh of the town, and the scenery against the
// portrait of Chief Seattle.
import assert from "node:assert/strict";
import * as T from "three";
import early from "../data/later/records/landmarks-early.json" with { type: "json" };
import { surface, unpackFirst } from "../src/first/surface.js";
import { panels } from "../src/hidden.js";
import { lives } from "../src/lives.js";
import { ajar, ajarGLSL, doorway, gated } from "../src/studio/doorway.js";
import { distance, studioFloors, within } from "../src/studio/studioFloors.js";
import { camera, chair, DECK, drape, face, FLOOR, floors, gate, GONE, hall, inside, lamps, lens, on, outside, pedestal, room, SAT, shape, SITE, sitting, solids, stands, START } from "../src/studio/studioPlan.js";
import { spots } from "../src/studio/darkDoor.js";
import { when } from "../src/time.js";
import { check, finish, log } from "./kit/check.mjs";
import { meshes, read } from "./kit/files.mjs";
import "./kit/page.mjs";
import { town1878 } from "./town1878.mjs";

const { abs, hypot, min, round } = Math;
const { city, town } = town1878(), first = surface(unpackFirst(read("dist/first/land.gz")));
const pose = { x: 0, y: 0, z: FLOOR }, street = first.extend(town, { top: () => null, blocked: () => false });
const walk = studioFloors(pose, () => stands(lives.year)).extend(street);

await check("it lies in the house of the town", () => {
  const house = city.inventory.find(({ id }) => id === SITE.id), [x, y, w, d, turn] = house.parts[0];
  assert(hypot(x - SITE.at[0], y - SITE.at[1]) < 0.001 && abs(w - SITE.long) < 0.001 && abs(d - SITE.deep) < 0.001 && abs(turn - SITE.turn) < 1e-5);
  assert(abs(town.height(...outside(gate.x, face + 0.7)) - DECK) < 0.001, "The veranda lies before the door");
  const [u, v] = inside(...outside(3, -2));
  assert(hypot(u - 3, v + 2) < 1e-9);
  // Until the gallery over the drug store opens.
  assert.equal(GONE, early.find(({ id }) => id === "LE0013").start);
  assert(stands(SAT) && !stands(START - 0.01) && !stands(GONE) && !stands(1878.33));
  assert(room.x[0] > hall.x[1] && gate.x - gate.half > hall.x[0] && gate.x + gate.half < hall.x[1]);
});

const G = 0.1;
function reached(year) {
  return lives.during(year, () => {
    const start = [gate.x - 0.9, face + 4], seen = new Set(), queue = [], add = (i, j, h) => { const k = `${i},${j}`; if (!seen.has(k)) seen.add(k), queue.push([i, j, h]); };
    add(round(start[0] / G), round(start[1] / G), street.height(...outside(...start)));
    for (const [i, j, h] of queue) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = (i + a) * G, y = (j + b) * G;
      if (x < -3 || x > 14 || y < -6 || y > 9) continue;
      pose.z = h, [pose.x, pose.y] = outside(i * G, j * G);
      if (walk.clear(pose.x, pose.y, ...outside(x, y))) add(i + a, j + b, walk.height(...outside(x, y)));
    }
    return queue.map(([i, j, h]) => [i * G, j * G, h]);
  });
}
await check("the way from Jackson Street into every corner", () => {
  const list = reached(SAT), indoors = list.filter(([x, y]) => within(...outside(x, y), FLOOR));
  const near = ([x, y]) => list.reduce((least, [a, b]) => min(least, hypot(a - x, b - y)), 99);
  for (const [name, p] of Object.entries({ hall: [5.5, 0], "studio door": [6.55, 2.8], "before the scenery": [8.8, -1.6], "behind the pedestal": [10.4, -3.2], "by the curtain": [8.1, -3.1], "behind the camera": [8.7, 2.4], "the east window": [10.5, -0.5], "the plant": [10, 1.1] })) assert(near(p) < 0.25, `No way on foot to ${name}, only to ${near(p).toFixed(2)} m`);
  assert(indoors.length > 1200, `${indoors.length} places within`);
  for (const [x, y, z] of indoors) {
    assert.equal(z, FLOOR);
    assert(x > hall.x[0] + 0.1 && x < room.x[1] - 0.1 && y > room.y[0] + 0.1 && (x > hall.x[1] || y > hall.y[0] + 0.1), `In a wall at ${[x, y]}`);
    assert(hypot(x - on(...pedestal.mid, 0)[0], y - on(...pedestal.mid, 0)[1]) > 0.35 && hypot(x - lens[0], y - lens[1]) > 0.25, `In a thing at ${[x, y]}`);
  }
  assert(!reached(1878.33).some(([x, y]) => y < face && x > 0 && x < SITE.long && y > -face), "The house is shut in 1878");
  log(`${indoors.length} places within of ${list.length}`);
});
await check("who looks through the camera gets away from it", () => lives.during(SAT, () => {
  const [x, y] = spots.portrait[0];
  [pose.x, pose.y] = outside(x, y), pose.z = FLOOR + spots.portrait[0][2];
  assert(walk.clear(pose.x, pose.y, ...outside(x, y - 0.14)) && abs(walk.height(pose.x, pose.y) - FLOOR) < 1e-9);
  [pose.x, pose.y] = outside(x, camera[2] - 0.3), pose.z = FLOOR;
  assert(!walk.clear(pose.x, pose.y, ...outside(x, camera[2] + 0.05)), "One walks into the camera");
  assert.equal(distance(...outside(...spots.studio[0].slice(0, 2)), FLOOR), 0);
}));

await check("the front door in the mesh of the town", () => {
  const [base] = meshes("public/coast/base.bin"), mesh = base.children[0], walls = panels(mesh), all = [];
  for (let i = 0; i < walls.owners.length; i++) if (gated(walls.at.subarray(12 * i, 12 * i + 12))) all.push(walls.owners[i]);
  // The front hides what is behind it, but not while the door is open.
  assert(all.length > 0 && all.every((o) => o === city.owners.indexOf(SITE.id)), `The panels with the door belong to ${all}`);
  const ray = new T.Raycaster(), hits = (x, z) => {
    const [a, b] = outside(x, face + 1.2), [c, d] = outside(x, 0);
    ray.set(new T.Vector3(a, FLOOR + z, -b), new T.Vector3(c - a, 0, b - d).normalize()), ray.far = 2;
    return ray.intersectObjects(base.children).filter(({ point }) => !ajar(point.x, -point.z, point.y)).length;
  };
  mesh.material.side = T.DoubleSide;
  when.set(SAT);
  assert.equal(doorway.gateOpen.value, true);
  for (const x of [-0.4, 0, 0.4]) for (const z of [0.1, 1, 2]) assert.equal(hits(gate.x + x, z), 0, `The door is shut at ${[x, z]}`);
  assert(hits(gate.x, 2.4) > 0 && hits(gate.x + 0.8, 1) > 0, "Only the door is open");
  when.set(1878.33);
  assert.equal(doorway.gateOpen.value, false);
  assert(hits(gate.x, 1) > 0, "The door is shut in 1878");
  assert(ajarGLSL.includes("gateOpen") && !ajarGLSL.includes("NaN"));
});

// Where the camera of the fit shows a point of the scenery, in the scan of the portrait.
const [cx, cy, cz, yaw, pitch, roll] = sitting.camera, { sin, cos } = Math;
function shown([x, y, z]) {
  const look = [sin(yaw) * cos(pitch), cos(yaw) * cos(pitch), sin(pitch)], right = [cos(yaw), -sin(yaw), 0];
  const up = [right[1] * look[2] - right[2] * look[1], right[2] * look[0] - right[0] * look[2], right[0] * look[1] - right[1] * look[0]];
  const d = [x - cx, y - cy, z - cz], dot = (a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2], a = dot(right), b = dot(up), k = (sitting.lens * sitting.size[1]) / dot(look);
  return [sitting.size[0] / 2 + k * (cos(roll) * a + sin(roll) * b), sitting.size[1] / 2 - k * (cos(roll) * b - sin(roll) * a)];
}
await check("the scenery is that of the portrait", async () => {
  const { curtainLine } = await import("../src/studio/scenery.js"), edge = curtainLine(0), at = (z) => { for (let t = 0; t <= 1; t += 0.001) { const [x, h] = edge(t); if (h <= z) return [x, -drape.out, h]; } };
  // As read in the scan.
  for (const [name, point, [u, v], off] of [
    ["the rim of the urn", [pedestal.mid[0] + 0.222, pedestal.mid[1], 1.33], [143, 145], 4],
    ["the top of the rail", [0.5, -0.028, shape.rail_top], [440, 312], 6],
    ["the curtain above", at(1.41), [452, 120], 5], ["the curtain below", at(0.64), [500, 430], 5],
    ["the near corner of the pedestal", [...pedestal.corner, shape.high], [113, 425], 6], ["its foot", [...pedestal.corner, 0], [116, 765], 6],
    ["the right arm of the chair", [chair.at[0] + 0.265, chair.at[1] - 0.26, chair.arms], [440, 468], 6],
  ]) {
    const got = shown(point);
    assert(hypot(name.includes("rail") || name.includes("curtain") ? 0 : got[0] - u, name.includes("curtain") ? got[0] - u : got[1] - v) < off, `${name} is at ${got.map(round)} instead of ${[u, v]}`);
  }
  for (const [a, b, c, d] of [...solids, camera, ...floors]) assert(a < b && c < d);
  for (const [x, y] of lamps) assert(within(...outside(x, y), FLOOR));
});
await check("the model", async () => {
  const { studioModel } = await import("../src/studio/studioModel.js"), model = studioModel(new T.Scene());
  let steps = 0, faces = 0;
  while (model.grow()) assert(++steps < 100, "The model never ends");
  model.group.traverse((o) => {
    const g = o.geometry;
    if (!g) return;
    faces += (g.index?.count ?? g.attributes.position.count) / 3;
    assert(g.attributes.position.array.every(Number.isFinite), `${o.name} has a hole in its numbers`);
    // Nothing comes through the walls of the house.
    g.computeBoundingBox();
    const box = g.boundingBox.clone().translate(o.position);
    assert(box.min.x > hall.x[0] - 0.2 && box.max.x < SITE.long && -box.max.z > -face && -box.min.z < face + 0.05 && box.max.y < room.high + 0.01, `${o.name} comes out of the house`);
  });
  assert(faces > 15000 && faces < 200000, `${faces} triangles`);
  // Whoever looks from the place of the camera does not see it.
  const camera_ = model.group.getObjectByName("Camera"), eye = (x, y, z) => { const [a, b] = outside(x, y); model.show(new T.Vector3(a, FLOOR + z, -b), 0); return camera_.visible; };
  assert(!eye(...lens) && eye(lens[0], lens[1] - 1.2, 1.67));
  log(`${round(faces / 1000)} thousand triangles`);
});
finish("The gallery of Sammis");

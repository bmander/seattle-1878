// Tests of the King County Court House as a place: the way on foot from Seventh Street under
// the portico, up the main stair and the tower to the lantern, and the model.
import assert from "node:assert/strict";
import * as T from "three";
import { courtFloors, distance, within } from "../src/courthouse/courtFloors.js";
import * as plan from "../src/courthouse/courtPlan.js";
import { exists, spots, stands } from "../src/courthouse/darkDoor.js";
import "./kit/page.mjs";
import { laterTown } from "./kit/later.mjs";

const { abs, floor, hypot, min, round } = Math, { doors, eight, encloses, flights, FLOOR, floors, holes, inside, lamps, levels, outside, piers, SITE, START, tower: [tx, ty], walls, wing } = plan;

const began = performance.now(), told = (what) => process.env.TIMES && console.log(what, Math.round(performance.now() - began));
// --- The ground, the streets and the court house of 1892, as the walk has them.
const { records, streets, later } = await laterTown({ now: 1892.4 }, ({ at }) => at && hypot(at[0] - SITE.at[0], at[1] - SITE.at[1]) < 90);
const record = records.find(({ id }) => id === SITE.record);
assert.deepEqual([record.at, record.turn, record.hollow], [SITE.at, SITE.turn, true], "The halls lie where the record is");
assert(abs(record.built[1] - START) < 1e-9 && exists(record.start) && !exists(record.start - 0.01) && !stands(START - 0.01) && stands(START) && stands(1903), "The years of the record");
const pose = { x: 0, y: 0, z: 0 };
let open = true;
told("town");
const world = courtFloors(pose, () => open).extend(later.extend(streets));
// The house on a bare lawn that ends a metre before the portico, which is all that the way within needs.
const lawn = 31.24 - FLOOR, onLawn = (X, Y) => inside(X, Y)[1] < -21;
const alone = courtFloors(pose).extend({ height: () => FLOOR + lawn, valid: onLawn, clear: (x, y, X, Y) => onLawn(X, Y) });

// Everywhere one gets by steps of 12 cm, as [x, y, z] from the floor of the basement storey.
const G = 0.12, box = [-29, 29, -22.3, 3], storey = (h) => floor((h - FLOOR + 5) / 0.9);
function reach([x, y]) {
  const seen = new Set(), queue = [], add = (i, j, h) => { const k = `${i},${j},${storey(h)}`; if (!seen.has(k)) { seen.add(k); queue.push([i, j, h]); } };
  pose.z = FLOOR + lawn;
  add(round(x / G), round(y / G), pose.z);
  for (const [i, j, h] of queue)
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const s = (i + a) * G, l = (j + b) * G;
      if (s < box[0] || s > box[1] || l < box[2] || l > box[3]) continue;
      const [X, Y] = outside(s, l);
      if (seen.has(`${i + a},${j + b},${storey(h)}`)) continue;
      pose.z = h;
      if (alone.clear(...outside(i * G, j * G), X, Y)) add(i + a, j + b, alone.height(X, Y));
    }
  return queue.map(([i, j, h]) => [i * G, j * G, h - FLOOR]);
}
const gap = (list, [x, y, z]) => list.reduce((least, [a, b, c]) => (abs(c - z) < 0.12 ? min(least, hypot(a - x, b - y)) : least), 99);
{
  const list = reach([0.25, -21.9]), at = (p, q, z) => [tx + p, ty + q, z], { offices, courts, tower, bridge, gallery, clock, shelf, lookout } = levels, third = (bridge - tower) / 3, rung = (clock - gallery) / 5;
  const places = {
    portico: [-7, -18.5, 0], hall: [tx, -8, offices], "north end": [-26.8, -3.5, offices], "south end": [27.3, -3.5, offices], "place under the stairs": [tx, -2.3, offices],
    "first landing": [tx, -2.3, plan.rests.first], "hall of the court rooms": [tx, -8.3, courts], "north well": [-7.8, -3.5, courts], "south well": [8.4, -3.5, courts], "second landing": [tx, -2.3, plan.rests.second],
    "foot of the tower": at(0, -3.2, tower), "first corner": at(3.3, -3.3, tower + third), "second corner": at(3.3, 3.3, tower + 2 * third), bridge: at(-1.9, 2.5, bridge), "stair house": at(0, 0, gallery),
    "west side of the gallery": at(0, -4.2, gallery), "east side of the gallery": at(0, 4.2, gallery), "north side of the gallery": at(-4.2, 0, gallery), "south side of the gallery": at(4.2, 0, gallery),
    "fourth turn": at(2.05, 2.05, gallery + 4 * rung), "room of the clock": at(0, 0, clock), "west dial": at(0, -4.3, clock), shelf: at(-1.9, -2.2, shelf), lantern: at(0.8, 0.3, lookout), "west side of the lantern": at(0, -0.8, lookout),
  };
  for (const [name, p] of Object.entries(places)) assert(gap(list, p) < 0.45, `No way on foot to the ${name}, only to ${gap(list, p).toFixed(2)} m`);
  for (const [name, [p]] of Object.entries(spots)) assert(gap(list, p) < 0.2, `?station=${name} puts one where nobody gets`);
  // One stays on the floors and within the walls.
  const eightfold = (x, y) => { const a = abs(x - tx), b = abs(y - ty); return Math.max(a, b, (a + b) * Math.SQRT1_2); };
  for (const [x, y, z] of list) {
    assert(z < lookout + 0.01, `Above the lantern at ${[x, y, z]}`);
    if (y < plan.front.face) continue;
    assert(z > -0.01, `Below the floor at ${[x, y, z]}`);
    if (z > tower + 0.01) assert(eightfold(x, y) < (z < gallery - 0.01 ? 4.7 : z < gallery + 0.01 ? 4.7 : z < clock - 0.01 ? 2.8 : 5.2), `Out of the tower at ${[x, y, z]}`);
    else if (z > offices && z < tower) assert(y < wing.y[1] - 0.1, `In a room behind the hall at ${[x, y, z]}`);
    if (abs(z - courts) < 0.01) for (const hole of holes.courts) assert(!encloses(hole, x, y), `Over the hole in the floor at ${[x, y, z]}`);
    if (abs(z - offices) < 0.01 || abs(z - courts) < 0.01) for (const [a, b] of piers) assert(Math.max(abs(x - a), abs(y - b)) > plan.pier * 0.8, `In a pier at ${[x, y, z]}`);
  }
  told("reach");
  const count = (z) => list.filter((p) => abs(p[2] - z) < 0.01).length;
  assert(count(offices) > 12000 && count(courts) > 2500 && count(tower) > 1500 && count(gallery) > 2500 && count(clock) > 3000 && count(lookout) > 150, "A floor is too small");
  console.log(`Verified the climb through the court house, ${list.length} places from the portico to ${lookout} m over the basement floor`);
}
{
  const go = (a, b, z) => { pose.z = FLOOR + z; return world.clear(...outside(...a), ...outside(...b)); }, { offices, courts, gallery, clock, lookout } = levels;
  // Up from the walk of Seventh and over the lawn, step by step as one goes.
  let y = -33;
  for (pose.z = world.height(...outside(0.15, y)); y < -15.8; y += 0.4) { assert(world.clear(...outside(0.15, y), ...outside(0.15, y + 0.4)), `No way from the street at ${y.toFixed(1)}`); pose.z = world.height(...outside(0.15, y + 0.4)); }
  assert(abs(pose.z - FLOOR) < 1e-6 && abs(streets.height(...outside(0.15, -23)) - FLOOR - lawn) < 0.05, "The lawn lies a step below the portico");
  for (const x of [-26, -12, 12, 26]) assert(!go([x, -22], [x, -15], lawn), `The front wall stands at ${x}`);
  assert(go([0.15, -22], [0.15, -15.8], 0) && go([0.15, -15.8], [0.15, -22], 0), "The front door is open");
  assert(!go([5, -18], [5, -15], 0) && !go([-7.5, -22], [-7.5, -19], 0), "One walks through the front");
  for (const d of doors.offices) assert(!go([d.x, d.side === "front" ? (d.x > -5 && d.x < 5.8 ? -8.4 : -5) : -1.8], [d.x, d.side === "front" ? (d.x > -5 && d.x < 5.8 ? -9.8 : -6.5) : -0.5], offices), `The door of the ${d.name} is closed`);
  assert(!go([-8, -3.5], [-9.5, -3.5], courts), "One falls into the well");
  for (const w of [0, 1, 2, 3]) { const u = [[0, -1], [1, 0], [0, 1], [-1, 0]][w]; assert(!go([tx + u[0] * 4.2, ty + u[1] * 4.2], [tx + u[0] * 5.6, ty + u[1] * 5.6], gallery), "One falls from the gallery"); assert(!go([tx + u[0] * 0.95, ty + u[1] * 0.95], [tx + u[0] * 1.8, ty + u[1] * 1.8], lookout), "One falls from the lantern"); assert(!go([tx + u[0] * 4, ty + u[1] * 4], [tx + u[0] * 5.4, ty + u[1] * 5.4], clock), "One walks through a clock"); }
  // Before the county moved in there is only the shut house.
  open = false;
  pose.z = FLOOR;
  assert(!go([0.15, -22], [0.15, -15.8], 0), "The door is shut before the opening");
  open = true;
  assert.equal(distance(...outside(0.4, -7), FLOOR + 5.9), 0);
  assert(within(...outside(tx, ty), FLOOR + levels.lookout + 1.67) && within(...outside(20, -3.5), FLOOR + offices + 1.67) && !within(...outside(0, -19), FLOOR + 1.67) && !within(...outside(0, -30), FLOOR));
  const [p, q] = inside(...outside(3, -4));
  assert(hypot(p - 3, q + 4) < 1e-9);
}
{
  // The plan agrees with itself.
  for (const [z, path] of floors) assert(path.length > 2 && Number.isFinite(z) && path.flat().every(Number.isFinite), `Floor at ${z}`);
  for (const w of walls) assert(w.length === 6 && w.every(Number.isFinite) && w[4] < w[5], `Wall ${w}`);
  for (const [name, f] of Object.entries(flights)) assert(f.rise > 0.15 && f.rise < (name === "ladder" ? 0.27 : 0.21) && f.tread >= (name === "ladder" ? 0.12 : 0.24), `The steps of ${name}`);
  for (const l of [...lamps.halls, ...lamps.tower]) assert(within(...outside(l[0], l[1]), FLOOR + l[2]), `A lamp outside at ${l}`);
  assert(eight(1).every(([x, y]) => abs(hypot(x - tx, y - ty) - 1 / Math.cos(Math.PI / 8)) < 1e-9));
}
{
  // The model.
  const { courtModel } = await import("../src/courthouse/courtModel.js");
  const model = courtModel(new T.Scene());
  let steps = 0, faces = 0;
  while (model.grow()) assert(++steps < 5000, "The model never ends");
  assert(model.ready);
  const low = [99, 99, 99], high = [-99, -99, -99];
  model.group.traverse((o) => {
    const g = o.geometry;
    if (!g) return;
    const at = g.attributes.position.array;
    faces += at.length / 9;
    assert(at.every(Number.isFinite), `${o.name} has a hole in its numbers`);
    for (let i = 0; i < at.length; i++) { const v = at[i] + o.position.getComponent(i % 3); low[i % 3] = min(low[i % 3], v); high[i % 3] = Math.max(high[i % 3], v); }
  });
  assert(faces > 60000 && faces < 260000, `${faces} triangles`);
  // Nothing stands out of the walls: x, z up, -y.
  assert(low[0] > -28.1 && high[0] < 28.6 && low[1] > -0.4 && high[1] < 43 && -high[2] > -17.05 && -low[2] < 4, `The model reaches from ${low} to ${high}`);
  console.log(`Verified the model of the court house, ${round(faces / 1000)} thousand triangles in ${steps} steps`);
}

// Tests of the brick Central School as a place: the way on foot from the yard through each of its
// porches, up both stairs and the clock tower to the platform on its top, and the model.
import assert from "node:assert/strict";
import * as T from "three";
import { exists, spots, stands } from "../src/school/darkDoor.js";
import { distance, schoolFloors, within } from "../src/school/schoolFloors.js";
import * as plan from "../src/school/schoolPlan.js";
import "./kit/page.mjs";
import { laterTown } from "./kit/later.mjs";

const { abs, floor, hypot, max, min, round } = Math;
const { benches, doors, edge, encloses, flights, FLOOR, floors, gates, holes, inside, lamps, landings, levels, outside, rests, SITE, START, storeyAt, tower: [tx, ty], V, walls, wells } = plan;
const { first, second, third, clock, loft, lookout } = levels;

// --- The ground, the streets and the school of 1890, as the walk has them.
const { records, streets, later } = await laterTown({ now: 1890.4 }, ({ at }) => at && hypot(at[0] - SITE.at[0], at[1] - SITE.at[1]) < 60);
const record = records.find(({ id }) => id === SITE.record);
assert.deepEqual([record.at, record.turn, record.hollow, record.floor], [SITE.at, SITE.turn, true, FLOOR], "The halls lie where the record is");
assert(exists(record.start) && !exists(record.start - 0.01) && !stands(START - 0.01) && stands(START) && stands(1903) && START >= record.built[1], "The years of the record");
const pose = { x: 0, y: 0, z: 0 };
let open = true;
const world = schoolFloors(pose, () => open).extend(later.extend(streets));
// The house in a bare yard, which is all that the way within needs.
const yard = -1.7, beyond = (X, Y) => abs(inside(X, Y)[1]) > 4.6;
const alone = schoolFloors(pose).extend({ height: () => FLOOR + yard, valid: beyond, clear: (x, y, X, Y) => beyond(X, Y) });

// Everywhere one gets by steps of 12 cm, as [x, y, z] from the floor of the porches.
const G = 0.12, storey = (h) => floor((h - FLOOR + 5) / 0.9);
function reach([x, y]) {
  const seen = new Set(), queue = [], add = (i, j, h) => { const k = `${i},${j},${storey(h)}`; if (!seen.has(k)) { seen.add(k); queue.push([i, j, h]); } };
  add(round(x / G), round(y / G), FLOOR + yard);
  for (const [i, j, h] of queue)
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const s = (i + a) * G, l = (j + b) * G;
      if (abs(s) > 24 || abs(l) > 8.9 || seen.has(`${i + a},${j + b},${storey(h)}`)) continue;
      const [X, Y] = outside(s, l);
      pose.z = h;
      if (alone.clear(...outside(i * G, j * G), X, Y)) add(i + a, j + b, alone.height(X, Y));
    }
  return queue.map(([i, j, h]) => [i * G, j * G, h - FLOOR]);
}
const gap = (list, [x, y, z]) => list.reduce((least, [a, b, c]) => (abs(c - z) < 0.12 ? min(least, hypot(a - x, b - y)) : least), 99);
{
  const list = reach([-21, -8.4]), at = (p, q, z) => [tx + p, ty + q, z], [p, q] = [wells[0], wells[1]];
  const places = {
    ...Object.fromEntries(gates.map(({ m, side, wall, tower }) => [`porch at ${m}, ${side}`, [m, wall + side * 0.45, first]])),
    ...Object.fromEntries(storeyAt.flatMap((z, i) => [[`north room ${i + 1}`, [-19.7, 0, z]], [`hall ${i + 1}`, [0, 0, z]], [`south room ${i + 1}`, [19.6, 0, z]], [`head of the north stair ${i + 1}`, [p[1][0] + 0.5, -2.4, z]], [`head of the south stair ${i + 1}`, [q[0][0] - 0.5, 2.4, z]]])),
    "corner of the tower": [-16.95, 2.7, rests.corner], "west side behind the clocks": at(0, -2.5, clock), "east side behind the clocks": at(0, 2.5, clock), "north side behind the clocks": at(-2.8, 0, clock), "south side behind the clocks": at(1.9, 0, clock),
    "first turn": at(-1.4, 0, rests.north[0]), "second turn": at(1.4, 0, rests.south[0]), "third turn": at(-1.4, 0, rests.north[1]), loft: at(1.4, 0, loft), "foot of the ladder": at(0, 1.85, loft), hatch: at(0, -0.55, lookout),
  };
  for (const [name, place] of Object.entries(places)) assert(gap(list, place) < 0.35, `No way on foot to the ${name}, only to ${gap(list, place).toFixed(2)} m`);
  for (const [name, [place]] of Object.entries(spots)) assert(gap(list, place) < 0.2, `?station=${name} puts one where nobody gets`);
  // One stays on the floors and within the walls.
  for (const [x, y, z] of list) {
    assert(z < lookout + 0.01, `Above the hatch at ${[x, y, z]}`);
    if (z < first + 0.01) continue;
    assert(y > V[0] && y < V[1] && abs(x) < 23, `Through a wall at ${[x, y, z]}`);
    if (z > third + 0.01) assert(abs(x - tx) < 3.3, `Out of the tower at ${[x, y, z]}`);
    if (z > clock + 9) assert(abs(x - tx) < edge.x && abs(y - ty) < edge.y, `Out of the loft at ${[x, y, z]}`);
    if (abs(z - second) < 0.01 || abs(z - third) < 0.01) for (const hole of wells) assert(!encloses(hole, x, y), `Over a stair at ${[x, y, z]}`);
    for (const [h, hole] of [[clock, holes.clock], [loft, holes.loft]]) if (abs(z - h) < 0.01) assert(!encloses(hole, x, y), `Over a hole at ${[x, y, z]}`);
  }
  const count = (z) => list.filter((p) => abs(p[2] - z) < 0.01).length;
  assert(count(first) > 15000 && count(second) > 14000 && count(third) > 14000 && count(clock) > 1700 && count(loft) > 450 && count(lookout) > 0, "A floor is too small");
  console.log(`Verified the climb through the Central School, ${list.length} places from the yard to ${lookout} m over the porches`);
}
{
  const go = (a, b, z) => { pose.z = FLOOR + z; return world.clear(...outside(...a), ...outside(...b)); };
  // From the yard up the steps of each porch, in the town as it is, step by step as one goes, and out at the other side.
  for (const { m, side, wall } of gates) {
    const way = (d) => outside(m, wall + side * d), ground = streets.height(...way(6));
    assert(abs(ground - FLOOR - yard) < 0.25, `The yard lies ${(ground - FLOOR).toFixed(2)} m from the porch at ${m}, ${side}`);
    let d = 6;
    for (pose.z = world.height(...way(d)); d > -1.6; d -= 0.4) { assert(world.clear(...way(d), ...way(d - 0.4)), `No way in at ${m}, ${side}, ${d.toFixed(1)} m before the wall`); pose.z = world.height(...way(d - 0.4)); }
    assert(abs(pose.z - FLOOR) < 1e-6, "The way in ends on the first floor");
    assert(go([m, wall - side], [m + 2, wall + side * 0.4], 0) === false, "One walks through the cheek of a porch");
  }
  for (const [x, y] of [[-10, V[0]], [-14, V[1]], [3, V[1]], [15, V[0]]]) for (const z of storeyAt) assert(!go([x, y + (y < 0 ? 0.9 : -0.9)], [x, y + (y < 0 ? -1 : 1)], z), `The wall of the hall at ${x}`);
  for (const [v, list] of [[V[0], doors.west], [V[1], doors.east]]) for (const x of list) for (const z of storeyAt) assert(!go([x, v + (v < 0 ? 0.6 : -0.6)], [x, v + (v < 0 ? -1 : 1)], z), `The door at ${x} is closed`);
  for (const z of [second, third]) assert(!go([-11, -1], [-11, -2.4], z) && !go([11, 1], [11, 2.4], z), "One falls down the stairs");
  for (const [u, v] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    assert(!go([tx + u * 2.9, ty + v * 2.8], [tx + u * 4.4, ty + v * 4.4], clock), "One walks through a clock");
    assert(!go([tx + u * 1.5, ty + v * 1.8], [tx + u * 3, ty + v * 3], loft), "One walks through the roof");
    assert(!go([tx, ty - 0.55], [tx + u * 0.9, ty - 0.55 + v * 1.2], lookout) || v === 1, "One falls from the top");
  }
  // Before it opened there is only the shut house.
  open = false;
  pose.z = FLOOR;
  assert(!go([-21.04, -4.1], [-21.04, -2], 0), "The door is shut before the opening");
  open = true;
  assert.equal(distance(...outside(0, 0), FLOOR + 6), 0);
  assert(within(...outside(tx, ty), FLOOR + loft + 1.67) && within(...outside(20, 0), FLOOR + third + 1.67) && !within(...outside(-21, -5), FLOOR + 1.67) && !within(...outside(0, -20), FLOOR));
}
{
  // The plan agrees with itself.
  for (const [z, path] of floors) assert(path.length > 2 && Number.isFinite(z) && path.flat().every(Number.isFinite), `Floor at ${z}`);
  for (const w of walls) assert(w.length === 6 && w.every(Number.isFinite) && w[4] < w[5], `Wall ${w}`);
  for (const [name, f] of Object.entries(flights)) { const [rise, tread] = name === "ladder" ? [0.36, 0.11] : name.startsWith("turn") ? [0.2, 0.2] : [0.19, 0.24]; assert(f.rise > 0.15 && f.rise < rise && f.tread >= tread, `The steps of ${name}`); }
  for (const l of [...lamps.halls, ...lamps.tower]) assert(within(...outside(l[0], l[1]), FLOOR + l[2]), `A lamp outside at ${l}`);
  // No door lies behind a stair, a pier or a bench.
  const free = (x, v) => [...(v < 0 ? [plan.stair.x] : [plan.stair.south]), ...plan.arches.x.map((a) => [a - 0.25, a + 0.25]), ...benches.filter(([, y]) => y === v).map(([a]) => [a - 0.9, a + 0.9])].every(([a, b]) => x + doors.half + 0.1 < a || x - doors.half - 0.1 > b);
  for (const [v, list] of [[V[0], doors.west], [V[1], doors.east]]) for (const x of list) assert(free(x, v), `Something stands before the door at ${x}`);
  assert(landings.turns.length === 3);
}
{
  // The model.
  const { schoolModel } = await import("../src/school/schoolModel.js");
  const model = schoolModel(new T.Scene());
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
    for (let i = 0; i < at.length; i++) { const v = at[i] + o.position.getComponent(i % 3); low[i % 3] = min(low[i % 3], v); high[i % 3] = max(high[i % 3], v); }
  });
  assert(faces > 60000 && faces < 220000, `${faces} triangles`);
  // Nothing stands out of the walls: x, z up, -y.
  assert(low[0] > -23.43 && high[0] < 23.19 && low[1] > -0.4 && high[1] < 32.2 && -high[2] > -3.68 && -low[2] < 3.75, `The model reaches from ${low} to ${high}`);
  console.log(`Verified the model of the Central School, ${round(faces / 1000)} thousand triangles in ${steps} steps`);
}

// The ground, the forest and the town of 1856, and how they turn into those of 1878.
//   node test/check-first.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { LOWER } from "../src/mill.js";
import { town1878 } from "../src/first/town1878.mjs";
import { local, PLAN, scene, SEA } from "../src/first/land.js";
import { surface, unpackFirst } from "../src/first/surface.js";
import { opened, openedGLSL } from "../src/first/woods.js";
import { lives } from "../src/lives.js";
import { events, FIRST, WALK, alive } from "../src/time.js";

const BATTLE = events[0].at, read = (p) => JSON.parse(readFileSync(new URL("../" + p, import.meta.url)));
assert.equal(events[0].name, "Battle of Seattle");
assert.ok(FIRST === 1856 && BATTLE > FIRST && BATTLE < FIRST + 0.08);

const data = unpackFirst(new Uint8Array(gunzipSync(readFileSync("dist/first/land.gz")))), first = surface(data);
const at = (u, v, year = BATTLE) => first.height(...scene(u, v), year), works = read("data/first/works.json");
// The neck lies within a metre or so of high tide, the marsh at it, and the point is dry.
assert.ok(at(-20, -20) > SEA && at(-20, -20) < SEA + 1.8, "neck " + at(-20, -20));
assert.ok(Math.abs(at(140, -120) - SEA) < 0.5 && at(100, -44) < SEA, "marsh and its pool");
assert.ok(at(0, -150) > SEA + 1.2, "point");
// The bank of Front Street, the knoll at Cherry Street and the hollow at Seneca Street.
assert.ok(first.height(-318, -380, BATTLE) < first.later(-318, -380) - 1.5, "Front was raised near Columbia");
assert.ok(first.height(-312, -508, BATTLE) > first.later(-312, -508) + 1.5, "the knoll was cut down");
assert.ok(first.height(-300, -37, BATTLE) < first.later(-300, -37) - 1.5, "the ravine was filled");

const { wide, high, cell, x: X, y: Y } = PLAN, { heights, years, kind } = data;
let edge = 0, cells = 0;
for (let j = 1; j < high - 1; j++) for (let i = 1; i < wide - 1; i++) {
  const k = j * wide + i;
  if (!kind[k]) continue;
  cells++;
  assert.ok(years[2 * k] <= years[2 * k + 1] && years[2 * k + 1] / 500 + 1800 < 1878, "all is graded before 1878");
  assert.equal(first.height(X + i * cell + 0.5, Y + j * cell + 0.5, 1878.01), null);
  if (kind[k] === 1 && [k - 1, k + 1, k - wide, k + wide].some((n) => !kind[n] && heights[2 * n + 1] > 100 * (SEA - 2))) edge = Math.max(edge, Math.abs(heights[2 * k] - heights[2 * k + 1]));
}
assert.ok(cells > 30000 && edge < 40, `a step of ${edge} cm at the edge`);

// The walk. One goes from the wharf along the houses, and not through the breastwork or the marsh.
const { town, city } = town1878(LOWER);
const works1 = { top: null, blocked: null };
const near = (box, u, v) => u >= box[0] && u <= box[2] && v >= box[1] && v <= box[3];
works1.top = (x, y, year) => { const [u, v] = local(x, y); return works.decks.find((d) => year >= d.start && year < d.end && near(d.box, u, v))?.level ?? null; };
works1.blocked = () => false;
const walk = first.extend(town, works1);
lives.during(BATTLE, () => {
  assert.ok(walk.valid(...scene(-60, 0)) && walk.height(...scene(-60, 0)) === -51.6, "on the wharf");
  assert.ok(!walk.valid(...scene(100, -44)), "in a pool");
  for (let v = -30; v > -240; v -= 5) assert.ok(walk.valid(...scene(-1, v)) && walk.clear(...scene(-1, v), ...scene(-1, v - 5)), "Commercial Street at " + v);
});
lives.during(WALK, () => assert.equal(walk.height(...scene(-1, -100)), town.height(...scene(-1, -100))));

// The forest is behind the town at the battle and gone by 1872. No tree stands in a house or before a camera.
const inTown = data.trees.filter(([, , , , end]) => end > BATTLE);
assert.ok(inTown.length > 3000 && data.trees.every(([, , , h, end]) => h > 20 && h < 60 && end < 1872));
assert.ok(opened(-300, -600) < FIRST && opened(200, 0) > 1860 && opened(200, 600) > opened(-250, -200));
assert.ok(openedGLSL.includes("smoothstep"));
for (const s of city.inventory) if (s.parts && s.life) for (const [x, y, w, d] of s.parts)
  for (const [a, b, , , end] of data.trees) if (Math.abs(a - x) < 4 && Math.abs(b - y) < 4) assert.ok(!alive(s.life, end - 0.05), `${s.id} has a tree in it`);
for (const [x, y, z, year] of [[-345.3, -602.6, -51.3, 1859.95], [-378.1, -591.8, -47.3, 1859.5], [-491, -745, -43.7, 1869.55], [-427.5, -863, -49.8, 1865], [-490, -504.6, -52.4, 1869.55]]) {
  const h = first.height(x, y, year);
  assert.ok(h === null || h < z - 0.8, `a camera of ${year} is ${h - z} m in the ground`);
  assert.ok(!data.trees.some(([a, b, , , end]) => end > year && Math.hypot(a - x, b - y) < 15), "a tree stands before a camera of " + year);
}

// What Phelps draws.
const plan = read("data/later/records/landmarks-1856.json"), names = plan.map((r) => r.name);
assert.ok(names.includes("North block house") && plan.filter((r) => alive(r, BATTLE)).length >= 20);
assert.ok(!alive(plan.find((r) => r.name === "South block house"), BATTLE), "it was built after the battle");
assert.ok(works.breastwork.start > BATTLE && works.breastwork.start < 1856.2);
const ships = read("data/later/fleet.json").fleet.filter((r) => ["V-decatur", "V-brontes"].includes(r.id));
assert.ok(ships.length === 2 && ships.every((r) => alive(r, BATTLE) && !alive(r, 1859)));
for (const r of plan) assert.ok(r.why && r.sources.length && r.guessed.length, r.id);
console.log(`Verified the first ground on ${cells} cells, ${data.trees.length} firs and ${plan.length} buildings of 1856. The step at the edge is ${edge} cm at most.`);

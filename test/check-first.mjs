// The village of 1851, the first cabins, the ground, the forest and the town of 1856, and how
// they turn into those of 1878.
//   node test/check-first.mjs
import assert from "node:assert/strict";
import { LOWER } from "../src/mill.js";
import { town1878 } from "./town1878.mjs";
import { nearestCorner, region } from "../src/placeName.js";
import { local, OVER, PLAN, scene, SEA, STREAM } from "../src/first/land.js";
import { surface, unpackFirst } from "../src/first/surface.js";
import { LONE, opened, openedGLSL } from "../src/first/woods.js";
import { lives } from "../src/lives.js";
import { events, FIRST, SUMMER, WALK, alive } from "../src/time.js";
import { json, read } from "./kit/files.mjs";

const BATTLE = events.find((e) => e.name === "Battle of Seattle").at;
assert.ok(FIRST === 1851 && SUMMER === 1851.5 && BATTLE > 1856 && BATTLE < 1856.08);
assert.equal(events[0].name, "Dzidzilalich");

const data = unpackFirst(read("dist/first/land.gz")), first = surface(data);
const at = (u, v, year = BATTLE) => first.height(...scene(u, v), year), works = json("data/first/works.json");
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
  assert.ok(years[2 * k] <= years[2 * k + 1] && years[2 * k + 1] / 500 + 1800 <= OVER + 0.001, "all is graded before the summer of 1878");
  assert.equal(first.height(X + i * cell + 0.5, Y + j * cell + 0.5, OVER + 0.01), null);
  if (kind[k] === 1 && [k - 1, k + 1, k - wide, k + wide].some((n) => !kind[n] && heights[2 * n + 1] > 100 * (SEA - 2))) edge = Math.max(edge, Math.abs(heights[2 * k] - heights[2 * k + 1]));
}
assert.ok(cells > 30000 && edge < 40, `a step of ${edge} cm at the edge`);

// The sawdust goes south street by street: by August 1874 it is before the Occidental, in December
// 1877 across Main and Washington, and in the spring of 1878 at Jackson. How much of the way to the
// ground of 1878 a place has come:
const risen = (u, v, year) => { const now = first.later(...scene(u, v)), old = at(u, v), h = at(u, v, year) ?? now; return (h - old) / (now - old); };
assert.ok(OVER < WALK);
assert.ok(risen(60, -14, 1874.6) > 0.95, "sawdust by the hotel in 1874");
for (const [u, v] of [[230, -186], [260, -186], [230, -190]]) assert.ok(risen(u, v, 1876) < 0.05 && risen(u, v, 1877.96) > 0.95, `Main Street at ${u}, ${v}`);
for (const [u, v] of [[215, -240], [230, -235], [215, -255]]) assert.ok(risen(u, v, 1877.5) < 0.05 && risen(u, v, 1878.2) > 0.95, `above Jackson at ${u}, ${v}`);
for (const [u, v] of [[215, -240], [230, -220]]) assert.ok(at(u, v, 1877) < SEA, "the tide south of Main");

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

// The forest is behind the town at the battle. By the summer of 1872 the slope up to the university
// is open (photographs X and BP), while the ridge behind keeps its wood until after January 1875
// (Y and BK). By the walk all of it is gone (BT). No tree stands in a house or before a camera.
const inTown = data.trees.filter(([, , , , end]) => end > BATTLE);
assert.ok(inTown.length > 3000 && data.trees.every(([, , , h, end]) => h > 0.9 && h < 60 && end < 1878.42));
assert.ok(!data.trees.some(([x, y, , , end]) => end > 1872.4 && x < 100 && y > -600 && y < 330), "the slope is open in 1872");
assert.ok(data.trees.filter(([x, y, , , end]) => end > 1875.04 && x > 150 && y > -600 && y < 330).length > 100, "the ridge is wooded in 1875");
assert.ok(opened(-300, -600) < 1856 && opened(200, 0) > 1860 && opened(200, 600) > opened(-250, -200));
assert.ok(openedGLSL.includes("smoothstep"));
for (const s of city.inventory) if (s.parts && s.life) for (const [x, y, w, d] of s.parts)
  for (const [a, b, , , end] of data.trees) if (Math.abs(a - x) < 4 && Math.abs(b - y) < 4) assert.ok(!alive(s.life, end - 0.05), `${s.id} has a tree in it`);
for (const [x, y, z, year] of [[-345.3, -602.6, -51.3, 1859.95], [-378.1, -591.8, -47.3, 1859.5], [-491, -745, -43.7, 1869.55], [-427.5, -863, -49.8, 1865], [-490, -504.6, -52.4, 1869.55]]) {
  const h = first.height(x, y, year);
  assert.ok(h === null || h < z - 0.8, `a camera of ${year} is ${h - z} m in the ground`);
  assert.ok(!data.trees.some(([a, b, , , end]) => end > year && Math.hypot(a - x, b - y) < 15), "a tree stands before a camera of " + year);
}

// The summer of 1851: the long house of Shaw and the houses of mats stand, and no house of a settler.
const village = json("data/later/records/landmarks-1851.json"), cabins = json("data/later/records/landmarks-1852.json"), old = json("data/later/records/landmarks-early.json");
const summer = village.filter((r) => alive(r, 1851.6)), long = village.find((r) => r.model === "long-house");
assert.ok(alive(long, SUMMER) && Math.abs(long.size[0] / 0.3048 - 200) < 1 && Math.abs(long.size[1] / 0.3048 - 40) < 0.1, "about 200 by 40 feet");
assert.ok(summer.filter((r) => r.model === "mat-house").length >= 6 && summer.some((r) => r.model === "fish-rack"));
assert.ok(cabins.every((r) => !alive(r, 1852.2)) && !old.some((r) => alive(r, 1852.2)), "no settler lives here before April 1852");
// One house at a time on the ground of the long one, and none when the mill is chosen.
for (let y = SUMMER; y < 1853; y += 0.01) assert.ok(village.filter((r) => r.model.startsWith("long-house") && alive(r, y)).length === (y < 1852.8 ? 1 : 0), "long house in " + y);
// All fronts look over the bay, and every house stands dry.
for (const r of village.filter((r) => r.model === "mat-house" || r.model === "long-house")) {
  const [[u, v], a] = [local(...r.at), (r.turn * Math.PI) / 180], front = local(r.at[0] + Math.sin(a), r.at[1] - Math.cos(a));
  if (alive(r, 1851.6)) assert.ok(front[0] < u - 0.8, r.id + " turns away from the water");
  assert.ok(first.height(...r.at, r.start ?? SUMMER) > SEA + 0.4, r.id + " is wet");
}
// Each says why, from what, and what is guessed.
for (const r of [...village, ...cabins]) assert.ok(r.why.length > 80 && r.sources.length && r.guessed.length && r.evidence, r.id);
// No tree or bush stands within a house of the first years.
for (const r of [...village, ...cabins, ...old].filter((r) => r.at)) {
  const a = (r.turn * Math.PI) / 180, [c, s] = [Math.cos(a), Math.sin(a)];
  for (const [x, y, , , end] of data.trees) {
    const [u, v] = [(x - r.at[0]) * c + (y - r.at[1]) * s, (y - r.at[1]) * c - (x - r.at[0]) * s];
    assert.ok(Math.abs(u) > r.size[0] / 2 || Math.abs(v) > r.size[1] / 2 || !alive(r, end - 0.05), `${r.id} has a tree in it to ${end}`);
  }
}
// No name of a street, a mill or a wharf before there is one.
const ground = { local, onPier: () => true }, spot = ([x, y]) => ({ x, y });
assert.equal(region(spot(scene(-20, -20)), ground, 1851.6), "Dzidzilalich");
assert.equal(region(spot(scene(-40, -190)), ground, 1851.6), "Dzidzilalich");
assert.equal(region(spot(scene(140, -120)), ground, 1851.6), "Salt marsh");
assert.equal(region(spot(scene(-20, -20)), ground, 1856), "Yesler’s Mill");
assert.deepEqual([1851.6, 1856].map((year) => nearestCorner(spot(scene(0, 0)), year).way), ["Near the later", "Near"]);
// The tide stream is open until the sawdust of the mill fills it.
const deepest = STREAM.map(([u, v]) => (at(u, v, 1854) ?? 0) - (at(u, v, 1851.6) ?? 0));
assert.ok(Math.max(...deepest) > 0.5, "the stream was " + deepest.map((d) => d.toFixed(1)) + " m deep");
// One walks through the long house from a door to the far end on the ground, not on a deck of 1878.
lives.during(1851.6, () => { for (let v = 4; v > -53; v--) assert.ok(Math.abs(walk.height(...scene(-11, v)) - at(-11, v, 1851.6)) < 0.01, "a step in the long house at " + v); });

// What Phelps draws.
const plan = json("data/later/records/landmarks-1856.json"), names = plan.map((r) => r.name);
assert.ok(names.includes("North block house") && plan.filter((r) => alive(r, BATTLE)).length >= 20);
assert.ok(!alive(plan.find((r) => r.name === "South block house"), BATTLE), "it was built after the battle");
assert.ok(works.breastwork.start > BATTLE && works.breastwork.start < 1856.2);
const ships = json("data/later/fleet.json").fleet.filter((r) => ["V-decatur", "V-brontes"].includes(r.id));
assert.ok(ships.length === 2 && ships.every((r) => alive(r, BATTLE) && !alive(r, 1859)));
for (const r of plan) assert.ok(r.why && r.sources.length && r.guessed.length, r.id);
// The Coast Survey of 1854 draws 33 buildings. Two of them are of 1878 still, Felker's house and Yesler's home, and one is the cookhouse.
const SURVEY = 1854.6, drawn = plan.filter((r) => alive(r, SURVEY));
assert.equal(drawn.length + 3, 33);
// The neck is empty south of the cookhouse, and nobody has built in Commercial or Main Street.
const corners = (r) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
  const a = (r.turn * Math.PI) / 180, [u, v] = [(i * r.size[0]) / 2, (j * r.size[1]) / 2];
  return local(r.at[0] + u * Math.cos(a) - v * Math.sin(a), r.at[1] + u * Math.sin(a) + v * Math.cos(a));
});
for (const r of [...drawn, ...old.filter((r) => alive(r, SURVEY))]) for (const [u, v] of corners(r)) {
  assert.ok(!(v < -50 && v > -95 && u < 40), `${r.id} stands on the neck in 1854`);
  assert.ok(v > -20 || u < -9 || u > 7.5, `${r.id} stands in Commercial Street`);
  assert.ok(u < -14 || v > -177.5 || v < -196.5, `${r.id} stands in Main Street`);
}
for (const r of plan) {
  assert.ok(r.id === "FT0023" || first.height(...r.at, r.start) > SEA + 0.4, `${r.id} is wet`);
  const a = (r.turn * Math.PI) / 180, [c, s] = [Math.cos(a), Math.sin(a)];
  for (const [x, y, , , end] of data.trees) {
    const [u, v] = [(x - r.at[0]) * c + (y - r.at[1]) * s, (y - r.at[1]) * c - (x - r.at[0]) * s];
    assert.ok(Math.abs(u) > r.size[0] / 2 || Math.abs(v) > r.size[1] / 2 || !alive(r, end - 0.05), `${r.id} has a tree in it to ${end}`);
  }
}
// The six lone houses around the bay stand dry, on ground that is nearly level, in clearings of their own.
const lonely = json("data/later/records/landmarks-bay-1854.json");
assert.equal(lonely.filter((r) => alive(r, SURVEY)).length, 6);
for (const r of lonely) {
  const a = (r.turn * Math.PI) / 180, feet = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
    const [u, v] = [(i * r.size[0]) / 2, (j * r.size[1]) / 2];
    return town.outland.height(r.at[0] + u * Math.cos(a) - v * Math.sin(a), r.at[1] + u * Math.sin(a) + v * Math.cos(a));
  });
  assert.ok(Math.min(...feet) > SEA + 0.4, `${r.id} is wet`);
  assert.ok(Math.max(...feet) - Math.min(...feet) < 1.6, `${r.id} stands on a slope`);
  assert.ok(r.why && r.sources.length && r.guessed.length, r.id);
}
for (const [x, y, reach, year] of LONE) assert.ok(reach > 20 && lonely.some((r) => r.at[0] === x && r.at[1] === y && year <= r.start && year > r.start - 0.5), `no house in the clearing at ${x}, ${y}`);
assert.deepEqual(lonely.map((r) => region(spot(r.at), town, SURVEY)), ["Duwamish Head", "Mouth of the Duwamish", "Mouth of the Duwamish", "Pigeon Point", "Mouth of the Duwamish", "Mouth of the Duwamish"]);
console.log(`Verified the first ground on ${cells} cells, ${data.trees.length} trees, ${summer.length} houses and sheds of 1851, ${drawn.length + 3} buildings of the survey of 1854 and ${plan.length} houses of 1854 to 1856. The step at the edge is ${edge} cm at most.`);

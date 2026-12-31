// The sundial of src/survey/sundial.mjs: a house and a post are shaded by rays under suns that
// the solver is not told, and it has to find these from the shades alone.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { sunWith, way } from "../src/sun.js";
import { cast, dabs, sky, solve, spreads, tree } from "../src/survey/sundial.mjs";

const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} instead of ${b}`);

// Spots over a stroke.
assert.deepEqual(dabs([[3, 4]]), [[3, 4]]);
assert.equal(dabs([[0, 0], [12, 0]]).length, 12);
const ring = dabs([[0, 0], [10, 0], [0, 10]]);
assert.ok(ring.length > 12 && ring.every(([x, y]) => x > 0 && y > 0 && x + y < 10), "Spots outside of their ring");

// A box of 6 by 8 m that is 5 m high, with a post of 3 m before it, as triangles.
function box(x0, y0, z0, x1, y1, z1) {
  const c = [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => [x, y, z])));
  return [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]].flatMap(([a, b, d, e]) => [[...c[a], ...c[b], ...c[d]], [...c[a], ...c[d], ...c[e]]]);
}
const faces = [...box(0, 0, 0, 6, 5, 8), ...box(9, 0, 3, 9.3, 3, 3.3)], all = tree(Float64Array.from(faces.flat()), faces.map((_, i) => (i < 12 ? 1 : 2)));
// Rays find the nearest thing, and the side of it that they see.
const hit = cast(all, [20, 1, 3.15], [-1, 0, 0]);
assert.equal(hit.n, 2);
near(hit.far, 10.7, 1e-9, "Distance");
assert.deepEqual(hit.normal.map((v) => Math.round(v) + 0), [1, 0, 0]);
assert.equal(cast(all, [20, 1, 3.15], [-1, 0, 0], { only: (n) => n === 1 }).n, 1);
assert.equal(cast(all, [20, 9, 3.15], [-1, 0, 0]), null);

// The ground around them, and what each sun shades there.
const ground = [];
for (let x = -14; x <= 22; x += 0.75) for (let z = -14; z <= 22; z += 0.75) if (!(x > -0.1 && x < 6.1 && z > -0.1 && z < 8.1)) ground.push([x, 0.01, z]);
for (const [dec, hour] of [[17, 15.65], [-3, 13.8], [21.5, 17.8], [-20, 10.5], [5, 8.25]]) {
  const { alt, az } = sunWith(dec, hour), sun = way(alt, az), dark = ground.map((p) => cast(all, p, sun, { any: true }));
  // Spots at the edge of the shade tell the most.
  const edge = ground.map((p, i) => ground.some((q, j) => dark[i] !== dark[j] && Math.hypot(p[0] - q[0], p[2] - q[2]) < 1.1));
  const points = (shade) => ground.filter((_, i) => edge[i] && dark[i] === shade).map((at) => ({ at, normal: [0, 1, 0], loose: 0.05 }));
  const strokes = [{ shade: true, points: points(true) }, { shade: false, points: points(false) }];
  const found = solve(() => ({ strokes, faces }), { tries: 6, metres: 0.05 }), { dec: days, hour: hours } = spreads(found.share, [0.05, 0.95]), what = `The sun of ${dec} at ${hour}`;
  assert.ok(found.agrees > 0.98, `${what} explains only ${found.agrees} of its own shades`);
  near(found.dec, dec, 1.5, what);
  near(found.hour, hour, 0.15, what);
  assert.ok(days[0] - 1 <= dec && dec <= days[1] + 1 && hours[0] - 0.1 <= hour && hour <= hours[1] + 0.1, `${what} lies outside of ${days} and ${hours}`);
  // A sun that is given is only judged.
  const wrong = solve(() => ({ strokes, faces }), { tries: 1, as: [dec, hour - 2] });
  assert.ok(wrong.hour === hour - 2 && wrong.agrees < 0.9, `${what} is no better than one two hours before`);
}
// Two suns that explain as much are told as two, and never as a third one between them. Here a
// post shades one spot in the morning and the other in the afternoon.
{
  const post = box(-0.2, 0, -0.2, 0.2, 4, 0.2), spot = (at) => ({ at, normal: [0, 1, 0], loose: 0 });
  const away = (hour) => { const { alt, az } = sunWith(0, hour), d = way(alt, az), t = 2 / d[1]; return [-d[0] * t, 0.01, -d[2] * t]; };
  const strokes = [{ shade: true, points: [spot(away(9)), spot(away(15))] }], found = solve(() => ({ strokes, faces: post }), { tries: 2 });
  const suns = [[found.dec, found.hour], ...found.others].map((s) => s[1]);
  assert.ok(suns.length > 1 && suns.some((h) => h < 11) && suns.some((h) => h > 13) && Math.abs(found.hour - 12) > 1, `Two suns came out as ${suns}`);
}
assert.equal(sky.cells.length, 3 * sky.rows * sky.columns);

// The strokes of the photographs.
const cameras = JSON.parse(readFileSync("data/chronology/cameras.json")), keys = new Set("note gnomon level piece posts rails shade sun error reach shadows year tries slack seed".split(" "));
const isPoint = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
for (const file of readdirSync("data/sundials")) {
  const dial = JSON.parse(readFileSync("data/sundials/" + file)), letter = file.replace(".json", "");
  assert.ok((cameras.cameras ?? cameras)[letter], `There is no photograph ${letter}`);
  for (const key of Object.keys(dial)) assert.ok(keys.has(key), `${file} has an unknown ${key}`);
  assert.ok(dial.shade?.length && dial.sun?.length, `${file} needs shade and sun`);
  for (const s of [...dial.shade, ...dial.sun]) assert.ok((Array.isArray(s) ? s : s.at).every(isPoint), `${file} has a stroke without pixels`);
  for (const { foot, top } of dial.posts ?? []) assert.ok(isPoint(foot) && isPoint(top), `${file} has a post without pixels`);
  for (const { from, to } of dial.rails ?? []) assert.ok(dial.posts[from] && dial.posts[to], `${file} has a rail without its posts`);
}
console.log("The sundial finds the sun of a shade");

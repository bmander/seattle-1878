// The precision of the scene: the meter, the control points solved again from the photographs, the
// map of the build, the ratings and the lists of work.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { boxOf } from "../src/footprints.js";
import { opened, quality } from "../src/precision/load.js";
import { leftOut, marked, solve, spread } from "../src/precision/network.mjs";
import { BANDS, NONE, bandOf, byteOf, metresOf, partNames, words } from "../src/precision/scale.js";
import { doubt } from "../src/precision/buildings.mjs";
import { views } from "../src/survey/controls.js";
import { check, finish, log } from "./kit/check.mjs";
import { json, read } from "./kit/files.mjs";

const data = opened(read("dist/survey/precision.gz")), points = marked(views), { planes, years } = data;
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
const at = (place, year) => {
  const i = Math.floor((place[0] - data.x) / data.cell), j = Math.floor((place[1] - data.y) / data.cell), k = j * data.wide + i;
  const plane = planes.reduce((best, p) => (Math.abs(p.year - year) < Math.abs(best.year - year) ? p : best));
  return { metres: plane.error[k] === NONE ? null : metresOf(plane.error[k]), count: plane.count[k], weakest: partNames[plane.weakest[k]] };
};

await check("the meter", () => {
  for (const metres of [0.01, 0.05, 0.3, 1, 7, 45, 900]) assert(Math.abs(Math.log(metresOf(byteOf(metres)) / metres)) < 0.025, `${metres} m comes back as ${metresOf(byteOf(metres))}`);
  assert(byteOf(1e9) < NONE && byteOf(1e-9) === 0);
  assert.deepEqual([0.02, 0.35, 0.96, 0.98, 1.44, 14.4, 144, 9.96, 996, 1560].map(words), ["2 cm", "35 cm", "95 cm", "1 m", "1.4 m", "14 m", "140 m", "10 m", "1 km", "1.6 km"]);
  assert.deepEqual([500, 50, 0.5, 0.001].map(bandOf), [0, 1, 5, BANDS.length - 1]);
});

await check("a point from made sights", () => {
  // Three cameras of the walk, with marks where a known place would show.
  const place = [40, 60, 20], cameras = [[-200, 0, 30], [40, -300, 40], [260, 90, 25]].map((cam) => {
    const d = place.map((v, i) => v - cam[i]), long = Math.hypot(...d), ahead = d.map((v) => v / long), flat = Math.hypot(ahead[0], ahead[1]);
    const right = [ahead[1] / flat, -ahead[0] / flat, 0], up = [right[1] * ahead[2] - right[2] * ahead[1], right[2] * ahead[0] - right[0] * ahead[2], right[0] * ahead[1] - right[1] * ahead[0]];
    return { cam, axes: [right, up, ahead], fov: 60, aspect: 1.4, rms: 2 };
  });
  const sights = cameras.map((q) => ({ q, obs: [0.5, 0.5] })), found = solve(sights, [0, 0, 0]);
  assert(Math.hypot(...found.at.map((v, i) => v - place[i])) < 0.01, `Solved at ${found.at}`);
  assert(found.error > 0.1 && found.error < 300 * spread(cameras[0]) * 1.5, `An error of ${found.error} m`);
  // A sight that passes by makes it worse, and two are worse than three.
  assert(solve([sights[0], sights[1], { q: cameras[2], obs: [0.53, 0.5] }], place).error > 2 * found.error);
  assert(solve(sights.slice(0, 2), place).error > found.error);
});

await check("the network", () => {
  const solved = points.filter((p) => p.error !== null), single = points.filter((p) => p.error === null);
  assert.equal(data.summary.control, solved.length, "The build is older than the marks");
  assert.equal(data.summary.single, single.length);
  assert(solved.length > 400);
  const marks = new Set(views.flatMap((q) => (q.marks ?? []).filter((m) => m.xyz).map((m) => m.id)));
  assert.equal(points.reduce((n, p) => n + p.ids.length, 0), marks.size, "Every mark belongs to one point");
  for (const id of marks) assert(quality(data.pointOf.get(id)).length > 20, id);
  for (const p of single) assert(p.photos.length === 1 || !p.sights, `${p.id} is seen from ${p.photos} and has no error`);
  for (const p of solved) assert(p.photos.length > 1 && p.error > 0.02, `${p.id}: ${p.error}`);
  // What the other photographs say of a mark misses by about as much as the errors allow.
  const cases = leftOut(points), share = cases.map((c) => c.miss / c.expected);
  log(cases.length, "left out, middle", middle(share), "beyond twice the error", share.filter((v) => v > 2).length / share.length);
  assert(cases.length > 1000 && middle(share) > 0.2 && middle(share) < 1, `The middle miss is ${middle(share)} of its error`);
  assert(share.filter((v) => v > 2).length < 0.08 * share.length, "The errors of the control points are too small");
});

await check("the map", () => {
  assert.equal(at([-3000, -500], 1878).metres, null, "Elliott Bay is water");
  const front = at([-160, -300], 1878.4), fremont = at([-200, 4800], 1893.5), forest = at([-160, -300], 1851.6);
  log({ front, fremont, forest });
  assert(front.metres < 5 && front.count > 0, `Front Street in 1878: ${front.metres} m`);
  assert(forest.metres > front.metres * 1.5, "The shore before the town is known less");
  // The town of photographs is closer than the hills behind it, in every year from 1870 on.
  const mean = ([l, b, r, t], plane) => { let n = 0, sum = 0; for (let x = l; x < r; x += 100) for (let y = b; y < t; y += 100) { const { metres } = at([x, y], plane.year); if (metres) (sum += Math.log10(metres)), n++; } return 10 ** (sum / n); };
  for (const plane of planes.filter((p) => p.year > 1870)) assert(mean(boxOf([[-300, -500], [100, 300]]), plane) < 0.5 * mean(boxOf([[3000, -500], [3400, 300]]), plane), `${plane.year}`);
  // Nothing in the scene is known to centimetres, and the map may not say so.
  for (const { error } of planes) assert(error.every((byte) => metresOf(byte) > 0.3));
});

await check("dates", () => {
  const life = { built: [1880, 1884], gone: [1890, null] };
  assert.equal(doubt({ built: [1880, 1884], gone: [1890, 1892] }, 1886, 0.07), 0, "Between its dates it stood");
  assert(doubt(life, 1903, 0.07) > doubt(life, 1893, 0.07), "What nobody followed grows less certain");
});

await check("years", () => {
  assert.deepEqual(data.summary.years.map((y) => y.year), years);
  for (const { year, buildings, error } of data.summary.years) assert(buildings > 0 && error > 0.3 && error < 50, `${year}: ${buildings} buildings, ${error} m`);
  // From 1893 on nobody has gone from house to house with a new map.
  const [a, b] = [1893.5, 1903.4].map((year) => data.summary.years.find((y) => y.year === year).error);
  assert(b > a, "The last years are not known better than the map of 1893");
});

await check("ratings", () => {
  const { photos } = json("dist/survey/photographs.gz");
  for (const p of photos) {
    assert.equal(data.photos[p.letter].short, p.rating.short, p.letter);
    assert(p.error === null ? p.rating.short === "Not rated" : p.error > 0.1 && p.error < 100, `${p.letter}: ${p.error}`);
  }
  assert(photos.filter((p) => p.error === null).length < 3, "Hardly any goes without a rating");
  // With its place from a control point, a building of its own model still has the errors of its
  // size, height and front. They are 49 cm together.
  assert(photos.every((p) => p.error === null || p.error > 0.49), "A photograph is rated better than any building in it can be");
});

await check("work", () => {
  const { work: { photos, areas } } = json("build/precision.json");
  assert(photos.length > 20 && areas.length > 8);
  assert(photos.every((p) => p.buildings > 0 && views.some((q) => q.letter === p.letter)));
  assert(areas.every((a) => partNames.includes(a.weakest) && a.at.every(Number.isFinite)));
});
finish("precision");

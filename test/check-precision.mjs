// The quality of the model: the meter, the control points solved again from the photographs, the
// maps of the build, the detail of buildings, the ratings and the lists of work.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { boxOf } from "../src/footprints.js";
import { placed, tells } from "../src/precision/cameras.mjs";
import { across, housed, opened, quality } from "../src/precision/load.js";
import { area, inverse, leftOut, marked, solve, spread } from "../src/precision/network.mjs";
import { BANDS, MANY, NONE, bandOf, byteOf, manyBand, manyByte, manyOf, metresOf, partNames, words } from "../src/precision/scale.js";
import { doubt, middle } from "../src/precision/buildings.mjs";
import { detailOf, evidenceOf, facts, usual } from "../src/precision/detail.mjs";
import { views } from "../src/survey/controls.js";
import { check, finish, log } from "./kit/check.mjs";
import { json, read } from "./kit/files.mjs";

const data = opened(read("dist/survey/precision.gz")), points = marked(views), { planes, years } = data;
const at = (place, year) => {
  const i = Math.floor((place[0] - data.x) / data.cell), j = Math.floor((place[1] - data.y) / data.cell), k = j * data.wide + i;
  const plane = planes.reduce((best, p) => (Math.abs(p.year - year) < Math.abs(best.year - year) ? p : best));
  return { metres: plane.error[k] === NONE ? null : metresOf(plane.error[k]), count: plane.count[k], weakest: partNames[plane.weakest[k]], detail: plane.detail[k] === NONE ? null : manyOf(plane.detail[k]), own: plane.own[k] };
};

await check("the meter", () => {
  for (const metres of [0.01, 0.05, 0.3, 1, 7, 45, 900]) assert(Math.abs(Math.log(metresOf(byteOf(metres)) / metres)) < 0.025, `${metres} m comes back as ${metresOf(byteOf(metres))}`);
  assert(byteOf(1e9) < NONE && byteOf(1e-9) === 0);
  assert.deepEqual([0.02, 0.35, 0.96, 0.98, 1.44, 14.4, 144, 9.96, 996, 1560].map(words), ["2 cm", "35 cm", "95 cm", "1 m", "1.4 m", "14 m", "140 m", "10 m", "1 km", "1.6 km"]);
  for (const n of [0.1, 1, 7, 45, 5000]) assert(Math.abs(Math.log(manyOf(manyByte(n)) / n)) < 0.025, `${n} things come back as ${manyOf(manyByte(n))}`);
  assert(manyOf(manyByte(0)) === 0 && manyByte(1e9) < NONE);
  assert.deepEqual([0, 0.9, 2, 5000].map(manyBand), [0, 0, 1, MANY.length - 1]);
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

// Whether two directions of an axis agree to so many radians.
const along = (a, b, most) => Math.abs(Math.sin(a - b)) < most;
await check("where a place may be", () => {
  // Three metres one way and one across it, turned by 0.6.
  const c = Math.cos(0.6), s = Math.sin(0.6), [long, short, turn] = area([9 * c * c + s * s, 8 * c * s, 0.3, 9 * s * s + c * c, 0.2, 4]);
  assert(Math.abs(long - 3) < 1e-9 && Math.abs(short - 1) < 1e-9 && along(turn, 0.6, 1e-9), `${[long, short, turn]}`);
  assert.equal(across([2.5, 0.2]), "10 m by 80 cm");
  // Two cameras side by side see a far point well across and badly along their view.
  const q = (cam, bearing) => ({ letter: cam.join(), cam, axes: [[Math.sin(bearing), -Math.cos(bearing), 0], [0, 0, 1], [Math.cos(bearing), Math.sin(bearing), 0]], fov: 60, aspect: 1.4, rms: 1 });
  const pair = [[0, 0, 0], [0, 20, 0]].map((cam) => ({ q: q(cam, Math.atan2(100 - cam[1], 200)), obs: [0.5, 0.5] })), found = solve(pair, [200, 100, 0]);
  assert(found.area[0] > 5 * found.area[1] && along(found.area[2], Math.atan2(90, 200), 0.05), `${found.area}`);
  assert(found.area[0] <= found.error + 1e-6);
  // A camera before a group of marks is known worst toward them, and better by more of them.
  const camera = q([0, 0, 0], 0), marks = [[80, -20, 4], [95, 15, -3], [110, -5, 10], [90, 5, 0], [100, 25, 6], [120, -25, 2]].map((xyz) => ({ xyz, rays: [] }));
  const [few, all, closer] = [[marks.slice(0, 5), 1], [marks, 1], [marks, 0.1]].map(([some, loose]) => area(inverse(tells(camera, some, loose))));
  assert(all[0] > all[1] && along(all[2], 0, 0.3), `${all}`);
  assert(few[0] > all[0] && all[0] > closer[0], "More marks and better points place it better");
  assert.equal(tells(camera, marks.slice(0, 3), 1), null, "Three marks leave a camera free");
});

await check("the cameras", () => {
  const cameras = placed(views, points, 1.9), none = views.filter((v) => !data.cameras[v.letter]);
  assert.deepEqual(Object.keys(data.cameras).sort(), views.map((v) => v.letter).sort());
  assert(none.length < 8 && views.filter((v) => v.marks.length < 4 && views.filter((o) => o.cam.join() === v.cam.join()).length === 1).every((v) => none.includes(v)), `${none.map((v) => v.letter)}`);
  const found = [...cameras.values()].filter(Boolean);
  log("cameras to", middle(found.map((c) => c.error)), "without", none.map((v) => v.letter));
  for (const { error, area: [long, short] } of found) assert(error > 0.1 && long >= short && short > 0 && long <= error * 1.001);
  // V and W were taken from one tripod.
  assert.deepEqual(data.cameras.V, data.cameras.W);
  for (const p of data.points) assert.equal(p.area === null, p.error === null, p.name);
  for (const p of data.points) if (p.area) assert(p.area[0] >= p.area[1] && p.area[0] <= p.error + 0.011, `${p.name}: ${p.area} and ${p.error}`);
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
  // Two photographs from one spot, such as DN and DO, solve nothing, though their lines meet in the camera.
  for (const p of solved) assert(p.sights.every(({ q }) => Math.hypot(...p.at.map((v, i) => v - q.cam[i])) > 1), `${p.id} is solved in a camera`);
  assert.equal(points.find((p) => p.id === "dn-10").error, null);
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

await check("details of a record", () => {
  const house = { evidence: { place: "map", size: "map", shape: "guess" }, storeys: 2, walls: "frame", wings: [{}, {}], roof: "gable", paint: "#fff" };
  assert.equal(facts(house), 4, "The outline, the storeys and two wings. Nobody saw the roof or the paint");
  assert.equal(facts({ ...house, evidence: { size: "map", shape: "photograph" } }), 6, "A photograph shows the roof and the paint");
  assert.equal(facts({ ...house, evidence: { size: "map", shape: "photograph" }, guessed: ["paint"] }), 5, "A guess does not count");
  assert.equal(facts({ ...house, wall: 3 }), 5);
  assert.equal(facts({ ...house, wall: 3, guessed: ["Rear walls and paint"] }), 5, "A guess about the rear walls leaves the measured height");
  assert.equal(facts({ ...house, wall: 3, guessed: ["wall"] }), 4);
  const model = { ...house, model: "x", evidence: { size: "map", shape: "photograph" } };
  assert.equal(detailOf(model, 100), 100);
  assert.equal(detailOf(model, 100, 5), 20, "Five that share a model have a fifth each");
  assert.equal(detailOf({ ...house, model: "x" }, 100), 4, "A model whose looks nobody knows is a stock house");
  assert.equal(evidenceOf({ sources: ["Sanborn 1888"] }).shape, "guess");
  assert.equal(usual([[10, 5], [20, 50], [30, 60]])(20), 50);
});

await check("detail", () => {
  const houses = housed(json("dist/survey/quality.gz")), find = (id) => houses.find((h) => h.id === id);
  assert(houses.length > 16000 && houses.every((h) => h.detail >= 0 && h.usual > 0 && h.name && h.shape.flat().every(Number.isFinite)));
  // The Yesler mansion and the University have models of their own.
  for (const id of ["LC0002", "S370"]) assert(find(id).kind === 3 && find(id).detail > 100, `${id}: ${find(id).detail} details`);
  // The houses of Beacon Hill come in a file of their own. A point in photographs of the old bank
  // says nothing of the one of 1892 on its lot.
  for (const id of ["S1720", "S1733"]) assert(find(id).detail > 0, `${id} has no details`);
  const { summary: { measured } } = json("build/precision.json");
  assert(find("LP0010").metres >= measured.map.place, `LP0010 is no better than its map: ${find("LP0010").metres} m`);
  // The town on the hill is richer than the rows of Fremont, though both are where they should be.
  const front = at([-160, -300], 1878.4), fremont = at([-200, 4800], 1893.5);
  log({ front, fremont });
  assert(front.detail > 5 * fremont.detail, `${front.detail} and ${fremont.detail}`);
  for (const { year, buildings, own, classes } of data.summary.years) {
    assert.equal(classes.reduce((a, b) => a + b), buildings, `The classes of ${year} are not all of its buildings`);
    assert.equal(classes[2] + classes[3], own);
    const standing = houses.filter((h) => h.from <= year && year < h.to).length;
    assert(Math.abs(standing - buildings) <= 0.01 * buildings + 1, `The map shows ${standing} of ${buildings} buildings in ${year}`);
  }
  for (const { count, own } of planes) assert(own.every((n, k) => n <= count[k]));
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
  // size and height. They are 39 cm together.
  assert(photos.every((p) => p.error === null || p.error > 0.39), "A photograph is rated better than any building in it can be");
});

await check("work", () => {
  const { work: { photos, areas } } = json("build/precision.json");
  assert(photos.length > 20 && areas.length > 8);
  assert(photos.every((p) => p.buildings > 0 && views.some((q) => q.letter === p.letter)));
  assert(areas.every((a) => [...partNames, "look"].includes(a.weakest) && a.own <= a.buildings && a.at.every(Number.isFinite)));
});
finish("precision");

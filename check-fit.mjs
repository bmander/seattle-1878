import trial from "./public/survey/S437-trial.json" with { type: "json" };
import assert from "node:assert/strict";
import fs from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { decode } from "./src/scene.js";
import {
  sites,
  initial,
  camera,
  world,
  local,
  coverage,
  projection,
  newDraft,
  within,
  validateDraft,
  transform,
} from "./src/fitGeometry.js";
import { extend } from "./src/city.js";
import { measures, fit, rms, refit } from "./src/fitSolver.js";
import { applySite, pickedSite } from "./src/fitWalk.js";
import survey from "./public/survey/controls.json" with { type: "json" };
import chimney from "./public/survey/chimney.json" with { type: "json" };

const views = survey.photos.map(camera);
const city = JSON.parse(gunzipSync(fs.readFileSync("public/coast/index.gz")));
const near = (a, b, tolerance = 1e-7) => assert(Math.abs(a - b) < tolerance, a + " differs from " + b);
const residence = newDraft("S432", views);
assert.equal(measures(residence, views).length, 34);
for (const q of views) {
  assert(fs.existsSync("dist/survey/thumb/" + q.letter + ".jpg"));
  if (q.letter in chimney.views) {
    const uv = projection(sites.S437, initial(sites.S437), q)["Chimney cap"];
    near(uv[0] / q.w, chimney.views[q.letter][0]);
    near(uv[1] / q.h, chimney.views[q.letter][1]);
  }
  if (!residence.obs[q.letter]) continue;
  const screen = projection(sites.S432, initial(sites.S432), q);
  for (const m of q.marks) {
    if (m.name.startsWith("Corner")) continue;
    near(screen[m.name][0], m.fit[0] * q.w);
    near(screen[m.name][1], m.fit[1] * q.h);
  }
}
assert(rms(measures(residence, views, fit(residence, views))) < rms(measures(residence, views)));
for (const [id, site] of Object.entries(sites)) {
  const d = newDraft(id, views);
  assert.deepEqual(validateDraft(JSON.parse(JSON.stringify(d)), views), d);
  assert.throws(() => validateDraft({ ...d, params: [NaN] }, views));
  assert.throws(() => validateDraft({ ...d, obs: { AB: { [site.feature]: [-1, 4, true] } } }, views));
  if (site.picks) {
    const rows = measures(d, views);
    const params = refit(d, views);
    const next = measures(d, views, params);
    const saved = JSON.parse(fs.readFileSync("dist/survey/" + id + "-fit.json"));
    assert.deepEqual(saved, { ...d, params });
    const check = (r) => r.check && r.enabled;
    assert.equal(rows.length, { S000: 88, S141: 54, S406: 29 }[id]);
    assert(rows.some(check) && rms(next) < rms(rows));
    // The wharf view is a counterexample to trusting in-sample improvement.
    assert.equal(rms(next, check) < rms(rows, check), id !== "S406");
    assert(params.slice(0, 3).every((n) => n === 0));
    console.log(
      id,
      "fit and check RMS",
      ...[rms(rows), rms(next), rms(rows, check), rms(next, check)].map((x) => x.toFixed(2)),
    );
    const test = structuredClone(d);
    for (const l of d.checks) for (const m of Object.values(test.obs[l])) m[0] += 10;
    assert.deepEqual(refit(test, views), params);
    test.params = params;
    test.checks = Object.keys(test.obs);
    assert.deepEqual(refit(test, views), initial(site));
    assert.throws(() => validateDraft({ ...d, checks: ["missing"] }, views));
    assert.throws(() => validateDraft({ ...d, normalize: "yes" }, views));
    d.checks = [];
    d.locked.fill(false);
    d.normalize = false;
  } else if (id !== "S432") {
    assert.equal(measures(d, views).length, 0);
    assert.deepEqual(fit(d, views), initial(site));
  }
  const prior = initial(site);
  // Test with synthetic evidence only. Never write these picks to the scene.
  const truth = [0.8, 0.55, 0.2, 4, prior[4] * 1.06, prior[5] * 0.96, prior[6] + 0.3, prior[7] - 0.2];
  if (id === "S141") truth.push(0.27, -0.24);
  if (id === "S437") {
    truth.push(1.25);
    d.locked[8] = false;
  }
  d.obs = {};
  for (const q of views)
    if (coverage(site, truth, q)) {
      for (const [key, pt] of Object.entries(projection(site, truth, q))) {
        if (within(q, pt)) (d.obs[q.letter] ??= {})[key] = [...pt, true];
      }
    }
  const recovered = fit(d, views);
  recovered.forEach((v, i) => near(v, truth[i], 0.05));
  assert(rms(measures(d, views, recovered)) < 0.05);
  d.locked[0] = true;
  assert.equal(fit(d, views)[0], 0);
  for (const row of Object.values(d.obs)) for (const m of Object.values(row)) m[2] = false;
  assert.deepEqual(fit(d, views), prior);
  const copy = structuredClone(city);
  const adjust = applySite(copy, id, truth),
    move = transform(site, truth);
  for (let i = 0; i < city.place.boxes.length; i++) {
    const from = city.place.boxes[i],
      to = copy.place.boxes[i];
    if (!site.boxes.includes(i)) {
      assert.deepEqual(to, from);
      continue;
    }
    const xyz = world(move(local([from[0], from[1], 0])));
    near(xyz[0], to[0]);
    near(xyz[1], to[1]);
    near(to[4] - from[4], (4 * Math.PI) / 180);
  }
  if (id === "S406") {
    const parts = (info) => info.inventory.find((s) => s.id === id).parts;
    assert.deepEqual(parts(city)[2], parts(copy)[2]);
    const t = extend({}, copy);
    for (const [a, b, c, d, z] of city.place.peninsula.decks) {
      const [x, y, h] = world(move([(a + b) / 2, (c + d) / 2, z]));
      near(t.height(x, y), h);
    }
  }
  if (id === "S000") {
    const t = extend({}, copy);
    assert(!t.valid(...copy.school.lot.slice(0, 2)));
    for (const [a, b, y, z] of city.school.treads) {
      const [i, j] = city.school.axis,
        [x0, y0] = city.school.origin;
      const [x, y1, h] = world(
        move(local([x0 + (i * (a + b)) / 2 - j * y, y0 + (j * (a + b)) / 2 + i * y, z])),
      );
      near(t.height(x, y1), h);
    }
  }
  for (const [tile, [start, end]] of Object.entries(site.tiles)) {
    const b = gunzipSync(fs.readFileSync("public/coast/" + tile + ".bin"));
    const group = new T.Group();
    decode(b, JSON.parse(b.subarray(0, b.indexOf(10))), group, new T.MeshBasicMaterial());
    const object = group.children[0],
      pos = object.geometry.attributes.position;
    assert(start >= 0 && end <= pos.count && end > start);
    const point = (i) => [pos.getX(i), -pos.getZ(i), pos.getY(i)];
    const unchanged = point(start ? start - 1 : end);
    const before = point(start);
    assert.equal(pickedSite({ object, face: { a: start } }), id);
    const original = pos.array.slice(3 * start, 3 * end);
    adjust(group);
    if (site.windows) {
      const bands = new Map();
      for (const [a, b, param] of site.windows) for (let i = a; i < b; i++) bands.set(i, param);
      assert.equal(bands.size, 1720);
      for (let i = start; i < end; i++) {
        const j = 3 * (i - start);
        const [x, z, y] = original.subarray(j, j + 3);
        const expected = world(move(local([x, -y, z])));
        if (bands.has(i)) expected[2] += truth[bands.get(i)];
        expected.forEach((v, k) => near(point(i)[k], v, 0.0001));
      }
    }
    world(move(local(before))).forEach((v, i) => near(v, point(start)[i], 0.0001));
    assert.deepEqual(point(start ? start - 1 : end), unchanged);
  }
}
console.log(
  "Verified camera projections, six multi-view fits, locks, exclusions, mesh ranges and collision updates.",
);

// Reproduce the one-pick experiment without seeding the ordinary draft.
const s = sites.S437;
const blank = newDraft("S437", views);
const legacy = { ...blank, locked: blank.locked.slice(0, 8), params: blank.params.slice(0, 8) };
assert.deepEqual(validateDraft(legacy, views), blank);
const d = validateDraft(structuredClone(trial), views);
d.params = initial(s);
assert.deepEqual(d.locked, [...Array(8).fill(true), false]);
assert.equal(measures(d, views).length, 1);
near(rms(measures(d, views)), 6.88, 0.01);
d.params = fit(d, views);
d.params.forEach((v, i) => near(v, trial.params[i]));
near(rms(measures(d, views)), 3.16, 0.01);
for (const [key, pt] of Object.entries(s.points)) {
  const expected = pt.slice();
  if (["Chimney cap", "West lip", "East lip"].includes(key)) expected[2] += d.params[8];
  transform(s, d.params)(pt).forEach((v, i) => near(v, expected[i]));
}
const adjustStack = applySite(structuredClone(city), "S437", d.params);
const [cx, cy, cz] = s.points["Chimney cap"];
for (const [tile, [start, end]] of Object.entries(s.tiles)) {
  const b = gunzipSync(fs.readFileSync("public/coast/" + tile + ".bin"));
  const group = new T.Group();
  decode(b, JSON.parse(b.subarray(0, b.indexOf(10))), group, new T.MeshBasicMaterial());
  const pos = group.children[0].geometry.attributes.position;
  const before = pos.array.slice();
  adjustStack(group);
  let moved = 0;
  for (let i = start; i < end; i++) {
    const [x, h, y] = before.subarray(3 * i, 3 * i + 3);
    near(pos.getX(i), x, 0.0001);
    near(pos.getZ(i), y, 0.0001);
    const [u, v] = local([x, -y, h]);
    const crown = Math.abs(u - cx) < 0.8 && Math.abs(v - cy) < 0.8 && h > cz - 2.55;
    if (crown) moved++;
    near(pos.getY(i), h + (crown ? d.params[8] : 0), 0.0001);
  }
  assert(moved > 0 && moved < end - start);
  console.log("S437", tile, moved, "stack vertices raised, remaining vertices fixed.");
}

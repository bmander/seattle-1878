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
import { measures, fit, rms } from "./src/fitSolver.js";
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
  if (id !== "S432") {
    assert.equal(measures(d, views).length, 0);
    assert.deepEqual(fit(d, views), initial(site));
  }
  const prior = initial(site);
  // Test with synthetic evidence only. Never write these picks to the scene.
  const truth = [0.8, 0.55, 0.2, 4, prior[4] * 1.06, prior[5] * 0.96, prior[6] + 0.3, prior[7] - 0.2];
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
    adjust(group);
    world(move(local(before))).forEach((v, i) => near(v, point(start)[i], 0.0001));
    assert.deepEqual(point(start ? start - 1 : end), unchanged);
  }
}
console.log(
  "Verified camera projections, three multi-view fits, locks, exclusions, mesh ranges and collision updates.",
);

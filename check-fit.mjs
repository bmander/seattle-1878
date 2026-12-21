import trial from "./public/survey/S437-trial.json" with { type: "json" };
import assert from "node:assert/strict";
import fs from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { decode } from "./src/scene.js";
import {
  sites,
  fixed,
  valid,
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
import { measures, fit, rms, refit, sharedCenters, streetFits } from "./src/fitSolver.js";
import { applySite, pickedSite } from "./src/fitWalk.js";
import survey from "./public/survey/controls.json" with { type: "json" };
import chimney from "./public/survey/chimney.json" with { type: "json" };

const views = survey.photos.map(camera);
const sameStation = ["AK", "AM", "M"].map((letter) => ({ letter, enabled: true }));
assert.deepEqual(sharedCenters(sameStation, views), [["AK", "AM"]]);
sameStation[0].enabled = false;
assert.deepEqual(sharedCenters(sameStation, views), []);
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
  if (id === "S141") {
    // Compare the same 60 landmarks available before the hotel rebuild.
    // Measured peaks and the handrail are fixed controls, not fit evidence.
    const fixedMarks = new Set(["Flag peak","South peak","Right rail"]);
    const added = new Set(["Sign","James rail","Mill rail","Wing stack","West stack"]);
    assert.deepEqual(d.checks, ["AV","K","AG"]);
    for(const [letter,n,limit] of [["J",13,35],["P",18,11],["L",5,5],
                                   ["AV",16,5],["K",3,8.5],["AG",5,3]]) {
      const q = views.find(v=>v.letter===letter);
      const pixels = projection(site,initial(site),q);
      const errors = Object.entries(d.obs[letter])
        .filter(([k])=>!fixedMarks.has(k) && !added.has(k))
        .map(([k,[x,y]])=>Math.hypot(pixels[k][0]-x,pixels[k][1]-y));
      assert.equal(errors.length,n);
      assert(Math.hypot(...errors)/Math.sqrt(n) < limit, "Hotel alignment in "+letter);
    }
  }
  if (id === "S072") {
    const old = structuredClone(d);
    old.obs.F.Chimney[0] += 1;
    const expected = structuredClone(old);
    for (const name of ["Crown", "Left jamb", "Right jamb"]) {
      assert(!Object.hasOwn(site.points, name));
      old.obs.F[name] = [605, 504, true];
    }
    assert.deepEqual(validateDraft(old, views), expected);
  }
  if (site.picks) {
    const rows = measures(d, views);
    const params = refit(d, views);
    const next = measures(d, views, params);
    const saved = JSON.parse(fs.readFileSync("dist/survey/" + id + "-fit.json"));
    assert.deepEqual(saved, { ...d, params });
    const check = (r) => r.check && r.enabled;
    assert.equal(
      rows.length,
      { S004: 15, S006: 33, S007: 16, S068: 18, S000: 88, S001: 28, S002: 20, S005: 25, S441: 24, S072: 22, S260: 25, S063: 47, S064: 52, S273: 13, S274: 14, S141: 83, S406: 29, S139: 22, S140: 16, S127: 54, S138: 16 }[id],
    );
    assert(rows.some(check) && rms(next) < rms(rows));
    // These drafts improve the training photos but lose on the checks.
    assert.equal(rms(next, check) < rms(rows, check), !["S004","S007","S068","S141","S406","S001","S002","S005","S441","S072","S260","S064","S273","S274"].includes(id));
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
    d.locked = d.locked.map((_, i) => fixed(site, i));
    d.normalize = false;
  } else if (id !== "S432") {
    assert.equal(measures(d, views).length, 0);
    assert.deepEqual(fit(d, views), initial(site));
  }
  const prior = initial(site);
  // Test with synthetic evidence only. Never write these picks to the scene.
  let truth = [0.8, 0.55, 0.2, 4, prior[4] * 1.06, prior[5] * 0.96, prior[6] + 0.3, prior[7] - 0.2];
  if (site.front) {
    const invalid = prior.slice();
    invalid[2] += 0.02;
    assert(!valid(site, invalid));
    assert.throws(() => applySite(structuredClone(city), id, invalid));
    const unlocked = structuredClone(d);
    unlocked.locked[2] = false;
    assert.throws(() => validateDraft(unlocked, views));
    truth = prior.map((x, i) =>
      fixed(site, i)
        ? x
        : x + [0.21, id === "S138" ? -0.1 : -0.53, 0.17, 0.22, id === "S139" ? 0.12 : -0.18][i - 6],
    );
    assert(valid(site, truth));
  }
  if (id === "S141") truth.push(0.27, -0.24);
  if (id === "S437") {
    truth.push(1.25);
    d.locked[8] = false;
  }
  // The Stewart roofs and House 5 span just a few dozen pixels in the distant views.
  // Simulate higher resolution for the noiseless recovery test so the
  // regularization prior does not dominate the synthetic measurements.
  const synthetic = (city.marion[id] || city.stewart[id] || id === "S005" || id === "S441" || id === "S260" || id === "S072" || id === "S063" || id === "S064") ? views.map(q => ({
    ...q, w:q.w*8, h:q.h*8, project:pt => q.project(pt)?.map(x => x*8) ?? null,
  })) : views;
  d.obs = {};
  for (const q of synthetic)
    if (coverage(site, truth, q)) {
      for (const [key, pt] of Object.entries(projection(site, truth, q))) {
        if (within(q, pt)) (d.obs[q.letter] ??= {})[key] = [...pt, true];
      }
    }
  const recovered = fit(d, synthetic);
  recovered.forEach((v, i) => near(v, truth[i], 0.05));
  assert(rms(measures(d, synthetic, recovered)) < 0.05);
  d.locked[0] = true;
  assert.equal(fit(d, synthetic)[0], 0);
  for (const row of Object.values(d.obs)) for (const m of Object.values(row)) m[2] = false;
  assert.deepEqual(fit(d, synthetic), prior);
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
    near(to[4] - from[4], (truth[3] * Math.PI) / 180);
    if (site.front) {
      const shear = to[5] || 0;
      near(shear, site.patch ? truth[7] / site.size[0] : 0);
      assert.deepEqual(copy.place.bankStep, city.place.bankStep);
      assert.deepEqual(copy.place.commercialWalks, city.place.commercialWalks);
      if (site.patch) {
        const terrain = extend({}, copy);
        for (const u of [-0.4, 0.4]) {
          const [a, b, w, d, angle] = to;
          const x = u * w,
            y = -d / 2 + x * shear;
          const ok = (dy) =>
            terrain.valid(
              a + x * Math.cos(angle) - (y + dy) * Math.sin(angle),
              b + x * Math.sin(angle) + (y + dy) * Math.cos(angle),
            );
          assert(!ok(0.12));
          assert(ok(-0.61));
        }
      }
    }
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
  if (city.marion[id]) {
    const t=extend({},copy);
    const {origin:[x,y],treads}=city.marion[id];
    for (const [a,b,v,h] of treads) {
      const [X,Y,Z]=world(move(local([x+(a+b)/2,y+v,h])));
      near(t.height(X,Y),Z);
    }
    for(const [x,y] of copy.marion[id].lots)assert(!t.valid(x,y));
  }
  if (city.stewart[id]) {
    const t = extend({}, copy);
    const {origin:[x,y],axis:[c,s],treads} = city.stewart[id];
    for (const [a,b,v,z] of treads) {
      const u = (a+b)/2;
      const [X,Y,Z] = world(move(local([x+c*u-s*v,y+s*u+c*v,z])));
      near(t.height(X,Y), Z);
      assert(t.valid(X,Y));
    }
  }
  if (["S000", "S001", "S002", "S005", "S441", "S072", "S260"].includes(id)) {
    const t = extend({}, copy);
    const entry = { S000: "school", S001: "church", S002: "plymouth", S005: "house5", S441: "madison", S072: "dennyhome", S260: "arthur" }[id];
    for (const lot of copy[entry].lots) assert(!t.valid(...lot.slice(0, 2)));
    if (id === "S441") assert.equal(copy.madison.lots.length,6);
    if (id === "S005") {
      assert.equal(copy.house5.lots.length, 5); // Two wings plus three posts.
      for (const x of [-148.28,-145.18,-142.17]) {
        const test = y => t.valid(...world(move(local([x,y,site.center[2]]))).slice(0,2));
        assert(!test(-202.26) && test(-203.15));
      }
    }
    for (const [a, b, y, z] of city[entry].treads) {
      const [i, j] = city[entry].axis,
        [x0, y0] = city[entry].origin;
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
    if (city.marion[id] && tile === "base") {
      // Check the actual roof, not just another projection of the editor cage.
      for(const key of ["Peak","Far peak","Left rake","Right rake","Far left rake","Far right rake"]){
        const target=world(site.points[key]);
        let gap=Infinity;
        for(let i=start;i<end;i++) if(object.geometry.attributes.ink.getX(i)===15)
          gap=Math.min(gap,Math.hypot(...point(i).map((n,k)=>n-target[k])));
        assert(gap<.03,id+" "+key);
      }
      const rows=measures(newDraft(id,views),views);
      assert(rms(rows)<4 && rms(rows,r=>r.check)<3,id+" reprojection");
    }
    if (id === "S063" && tile === "base") {
      const ink = object.geometry.attributes.ink;
      const glass = [];
      for (let i=start;i<end;i++) {
        if (![6,9].includes(ink.getX(i))) continue;
        const quad = Array.from({length:4},(_,j)=>point(i+j));
        glass.push(quad[0].map((_,j)=>quad.reduce((sum,p)=>sum+p[j]/4,0)));
        i+=3;
      }
      // Three upper lights per gable, flanking pairs below and a low
      // pair at water level. No stray window row on the blind wall.
      assert.equal(glass.length,12);
      for (const name of ["E1","E2","E3","W1","W2","W3","ES","EN","WN","WS","Lower north","Lower south"]) {
        const target=world(site.points[name]);
        assert(glass.some(q=>Math.hypot(...q.map((v,j)=>v-target[j]))<.075),name);
      }
      assert.equal(copy.brotherhood.lots.length,1);
      assert.deepEqual(copy.hallDeck,city.hallDeck);
    }
    if (id === "S064" && tile === "base") {
      const ink = object.geometry.attributes.ink;
      const panes = [];
      let sill = false;
      for (let i=start;i<end;i++) {
        const [x,y,z] = point(i);
        if (Math.abs(x+322.95)<.03 && Math.abs(y+237)<1.2 && Math.abs(z+46.29)<.03) sill = true;
        if (![6,9].includes(ink.getX(i))) continue;
        const quad = Array.from({length:4},(_,j)=>point(i+j));
        panes.push(quad[0].map((_,j)=>quad.reduce((sum,p)=>sum+p[j]/4,0)));
        i+=3;
      }
      assert(sill, "Baxter threshold at the raised sidewalk");
      for (const [key,pt] of Object.entries(site.points)) {
        if(!key.startsWith("Bay ")) continue;
        const target=world(pt);
        assert(panes.some(q=>Math.hypot(...q.map((v,j)=>v-target[j]))<.03),key);
      }
      assert.equal(copy.baxter.lots.length,4);
      assert.deepEqual(copy.baxterDeck,city.baxterDeck);
    }
    if (id === "S005" && tile === "base") {
      // Match the permanent geometry, even before detail tiles arrive.
      const ink = object.geometry.attributes.ink;
      const panes = [];
      for (let i = start; i < end; i++) {
        if (![6,8,9].includes(ink.getX(i))) continue;
        const quad = Array.from({ length: 4 }, (_, j) => point(i+j));
        panes.push(quad[0].map((_, j) => quad.reduce((sum,p) => sum+p[j]/4,0)));
        i += 3;
      }
      assert.equal(panes.length,16);
      // The walk and the permanent mesh must agree on the open passage.
      const shed = new T.Vector3(-146.7,-16.6,203.15);
      object.material.side = T.DoubleSide;
      function hits(direction, distance) {
        return new T.Raycaster(shed, direction, 0, distance).intersectObject(object)
          .some(hit => hit.face.a >= start && hit.face.a < end);
      }
      assert(hits(new T.Vector3(0,1,0), 2.6));  // Roof overhead
      assert(!hits(new T.Vector3(0,0,-1), 1.9)); // No north wall
      assert(!hits(new T.Vector3(-1,0,0), 2.2)); // Open downhill end
      assert(!hits(new T.Vector3(1,0,0), 5.1));  // Open uphill end
      for (const [key,pt] of Object.entries(site.points)) {
        const target = world(pt);
        const delta = xyz => Math.hypot(...xyz.map((n,j) => n-target[j]));
        if (/upper|lower|^Loft$|^West [1-4]$/.test(key)) {
          assert(panes.some(xyz => delta(xyz) < .03),key);
        } else if (key !== "Stack base") {
          const material = key === "Chimney cap" ? 5 : 15;
          let distance = Infinity;
          for (let i = start; i < end; i++)
            if (ink.getX(i) === material) distance = Math.min(distance,delta(point(i)));
          assert(distance < .03,key);
        }
      }
      const rows = measures(newDraft(id,views),views);
      const wing = r => /^(West |Wing |Porch |Loft)/.test(r.key);
      assert.equal(rows.filter(wing).length,10);
      assert(rms(rows, wing) < 1.35);
      for (const [letter,limit] of [["AB",1.4],["F",2.3]])
        assert(rms(rows, r => r.letter===letter && !wing(r) && r.key!==site.feature) < limit,letter);
    }
    if (id === "S002" && tile === "base") {
      // Both west lights must survive streaming, share the fitted heads
      // and sills, and leave the published observations untouched.
      const ink = object.geometry.attributes.ink;
      // The hood and cornice must move with their editor handles.
      // The measured spire foot remains above the hoods.
      const foot = world(site.points["Spire foot"])[2];
      for (const name of ["Bell gable W", "Bell gable S", "Bell gable N", "Bell gable E",
                          "Bell SW", "Bell NW", "Bell SE", "Bell NE"]) {
        const marker = world(site.points[name]);
        assert(marker[2] < foot);
        let distance = Infinity;
        for (let i = start; i < end; i++)
          if (ink.getX(i) === 15)
            distance = Math.min(distance, Math.hypot(...point(i).map((v,j) => v - marker[j])));
        assert(distance < .03, name + " does not meet the roof");
      }
      const panes = [];
      for (let i = start; i < end; i++)
        if (ink.getX(i) === 7 && ink.getW(i) === 255) panes.push(point(i));
      for (const label of ["Nave", "Tower"]) {
        const key = label + " glass head";
        const [x, y, top] = world(site.points[key]);
        const bottom = world(site.points[label + " glass sill"])[2];
        const pane = panes.filter(([u]) => Math.abs(u - x) < .03);
        assert(pane.some(([, v, z]) => Math.abs(v-y) < .03 && Math.abs(z-top) < .03));
        near(Math.min(...pane.map(p => p[2])), bottom, .03);
        assert(Object.values(site.picks).every(picks => !(key in picks)));
      }
    }
    const unchanged = point(start ? start - 1 : end);
    const before = point(start);
    assert.equal(pickedSite({ object, face: { a: start } }), id);
    const original = pos.array.slice(3 * start, 3 * end);
    adjust(group);
    if (site.addition?.tile === tile) {
      const detail = group.children[1];
      assert.equal(detail.userData.fitSite, id);
      assert(detail.geometry.attributes.position.count > 0);
    }
    if (site.patch?.tile === tile) {
      const detail = group.children[1];
      assert.equal(pickedSite({ object: detail, face: { a: 0 } }), id);
      const index = object.geometry.index;
      const [a, b] = site.patch.hide;
      let hidden = 0;
      for (let j = 0; j < index.count; j += 3) {
        const i = index.getX(j);
        if (i < a || i >= b) continue;
        assert.equal(index.getX(j + 1), i);
        assert.equal(index.getX(j + 2), i);
        hidden++;
      }
      assert(hidden > 100);
      const verts = detail.geometry.attributes.position;
      for (const [first, end, param] of site.patch.bands) {
        assert(first >= 0 && end <= verts.count && first < end);
        assert(Object.values(site.bands).includes(param));
        assert(Number.isFinite(verts.getY(first)));
      }
    }
    if (site.windows) {
      const bands = new Map();
      for (const [a, b, param] of site.windows) for (let i = a; i < b; i++) bands.set(i, param);
      assert.equal(bands.size, 2920);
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
  "Verified camera projections, multi-view fits, locks, exclusions, mesh ranges and collision updates.",
);

// Apply all four together to the same streamed tile, then reload it.
// A neighbor must not acquire duplicate overlays or the wrong picking ID.
{
  const fits = streetFits(views);
  assert.equal(Object.keys(fits).length, 4);
  const info = structuredClone(city);
  const apply = Object.entries(fits).map(([id, params]) => {
    assert.deepEqual(params, JSON.parse(fs.readFileSync("dist/survey/" + id + "-fit.json")).params);
    return applySite(info, id, params);
  });
  const tile = sites.S139.patch.tile;
  const bytes = gunzipSync(fs.readFileSync("public/coast/" + tile + ".bin"));
  for (let n = 0; n < 2; n++) {
    const group = new T.Group();
    decode(bytes, JSON.parse(bytes.subarray(0, bytes.indexOf(10))), group, new T.MeshBasicMaterial());
    for (const fn of apply) fn(group);
    const ids = group.children.slice(1).map((object) => pickedSite({ object, face: { a: 0 } }));
    assert.deepEqual(ids.sort(), Object.keys(fits).sort());
    assert.equal(group.children[0].userData.fitted.length, 4);
  }
  const t = extend({}, info, true);
  for (let v = -180; v <= -76; v += 0.25) assert(t.valid(...world([0, v, 0])));
  const [u, v, z] = city.place.bankStep;
  near(t.height(...world([u + 0.45, v - 0.5, 0])), z, 0.001);
  console.log("Four Commercial Street drafts, shared tile reload, route and bank step verified.");
}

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

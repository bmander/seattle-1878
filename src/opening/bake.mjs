// The town of the opening: every building as a box with a roof and the years it stood, the
// streets, rails and wharves, the ground, and when the forest on it was cleared. Everything
// comes from the files of the walk. build.mjs writes it to dist/opening/town.gz, and
// town.js draws it while the walk itself is still loading.
import { readFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import * as T from "three";
import { beacon } from "../beacon.js";
import { extend } from "../city.js";
import { sites1878, wharves } from "../footprints.js";
import { nearRelief } from "../horizon.js";
import { frame, plan } from "../later/plan.js";
import { lives } from "../lives.js";
import { outland } from "../outland.js";
import { inside } from "../outskirts.js";
import { decode } from "../scene.js";
import { makeTerrain } from "../terrain.js";
import { FIRST, LAST, span } from "../time.js";
import { FAR, FELLED, LOW, NEAR, TICKS, tick } from "./grids.js";

const open = (path) => {
  const data = readFileSync(path);
  return new Uint8Array(data[0] === 31 ? gunzipSync(data) : data);
};
const json = (path) => JSON.parse(new TextDecoder().decode(open(path)));
const head = (data) => JSON.parse(new TextDecoder().decode(data.subarray(0, data.indexOf(10))));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// A date as a byte: 0 was always there, 255 never goes.
export function tickOf(year) {
  if (year <= FIRST) return 0;
  return year >= LAST ? 255 : clamp(Math.round(tick(year)), 1, 254);
}

// The height of the ground of the walk, as in survey/sightings.mjs.
function groundOf(city) {
  lives.load(city);
  const scene = new T.Scene(), paint = new T.MeshBasicMaterial(), campus = open("public/grounds.bin"), meta = head(campus);
  decode(campus, meta, scene, paint, city.campusOwners);
  const slope = beacon(open("public/distance/beacon.gz"), new T.Scene(), "", {}, city.inventory.filter((s) => s.parts && s.district === "Beacon Hill"));
  const relief = nearRelief(open("public/distance/shore.gz"), city);
  const terrain = extend(Object.assign(makeTerrain(scene.getObjectByName("land"), meta.trees), { outland: outland(relief, slope.ground, city) }), city);
  return terrain.height;
}

const each = (q, fn) => {
  for (let j = 0, k = 0; j < q.ny; j++) for (let i = 0; i < q.nx; i++, k++) fn(q.x + i * q.d, q.y + j * q.d, k);
};
// Heights in a grid. The bay lies at LOW, and specks of land in it are left out.
function sample(q, height, speck) {
  const out = new Float64Array(q.nx * q.ny);
  each(q, (x, y, k) => (out[k] = height(x, y)));
  const seen = new Uint8Array(out.length);
  for (let k = 0; k < out.length; k++) {
    if (seen[k] || !(out[k] > LOW)) continue;
    const island = [k];
    seen[k] = 1;
    for (let n = 0; n < island.length; n++) {
      const i = island[n] % q.nx;
      for (const [to, there] of [[island[n] - 1, i > 0], [island[n] + 1, i < q.nx - 1], [island[n] - q.nx, true], [island[n] + q.nx, true]])
        if (there && to >= 0 && to < out.length && !seen[to] && out[to] > LOW) (seen[to] = 1), island.push(to);
    }
    if (island.length < speck) for (const n of island) out[n] = LOW;
  }
  return out;
}
// Grows what is marked by some squares and takes as many away again, which leaves the gaps filled.
function closing(marks, { nx, ny }, times) {
  const pass = (from, want) => from.map((v, k) => {
    const i = k % nx, j = (k - i) / nx;
    return v === want || (i && from[k - 1] === want) || (i < nx - 1 && from[k + 1] === want) || (j && from[k - nx] === want) || (j < ny - 1 && from[k + nx] === want) ? want : v;
  });
  for (const want of [1, 0]) for (let i = 0; i < times; i++) marks = pass(marks, want);
  return marks;
}
// A value of a grid with lines at any distance, or null outside it.
function inGrid({ us, vs, grid }, u, v) {
  if (u < us[0] || v < vs[0] || u > us.at(-1) || v > vs.at(-1)) return null;
  const i = Math.max(0, us.findIndex((w) => w >= u) - 1), j = Math.max(0, vs.findIndex((w) => w >= v) - 1);
  const a = (u - us[i]) / (us[i + 1] - us[i]), b = (v - vs[j]) / (vs[j + 1] - vs[j]);
  return (grid[j][i] * (1 - a) + grid[j][i + 1] * a) * (1 - b) + (grid[j + 1][i] * (1 - a) + grid[j + 1][i + 1] * a) * b;
}
function grounds(city) {
  const height = groundOf(city), { place } = city, c = Math.cos(place.angle), s = Math.sin(place.angle);
  // The walk has boards over the bay, where it says how high they are. Here the bay is water.
  const land = (x, y, z) => (!Number.isFinite(z) || z < -53.4 || (x < -318 && z < -48.4) ? LOW : z);
  const point = (x, y) => {
    const a = x - place.origin[0], b = y - place.origin[1], u = a * c + b * s, v = b * c - a * s;
    return Math.max(...[place.peninsula, place.peninsula.north].map((g) => inGrid(g, u, v) ?? -99));
  };
  const raw = new Float64Array(NEAR.nx * NEAR.ny);
  each(NEAR, (x, y, k) => {
    const z = height(x, y), low = point(x, y), dry = y < 760 ? land(x, y, z) : z >= -53.4 ? z : LOW;
    // Lots that the walk has no ground for, since houses stand on them.
    const lot = x > -350 && x < -120 && y > -800 && y < -380 && dry === LOW;
    raw[k] = dry === LOW && low > -54.3 ? low : lot ? -51.4 : dry;
  });
  // The low point of the south hangs on the town by streets on fill. Close the gaps of up to 120 m.
  const old = Uint8Array.from(raw, (z) => z > LOW), whole = closing(old, NEAR, 3);
  each(NEAR, (x, y, k) => {
    if (whole[k] && !old[k] && x < -150 && y > -1050 && y < -380) raw[k] = -51.4;
  });
  let next = 0;
  const near = sample(NEAR, () => raw[next++], 300);
  const far = sample(FAR, (x, y) => land(x, y, height(x, y)), 60);
  return { near, far };
}
const packed = (heights) => Uint8Array.from(heights, (z) => clamp(Math.round((z - LOW) * 1.6), 0, 255));

// Boxes: x, y, width, depth, turn, height of the eaves, rise of the roof, kind of roof
// (0 flat, 1 with its ridge across, 2 along, 3 hipped), first and last tick, 1 for brick or stone.
function boxes(city, records) {
  const rows = [], put = (x, y, w, d, turn, high, rise, roof, [from, to], stone) => {
    if (w * d > 32 && x > -1200 && x < 3300 && y > -3000 && y < 3400 && to > from) rows.push([x, y, w, d, turn, high, rise, roof, tickOf(from), tickOf(to), +stone]);
  };
  // The buildings of 1878 have no storeys in the index. Their size tells about how high they are.
  for (const site of sites1878(city)) for (const [x, y, w, d, turn] of site.parts) {
    const least = Math.min(w, d), big = w * d > 160 || /hotel|university|hall|church|school/i.test(site.name);
    put(x, y, w, d, turn, big ? 7.5 : least > 5.5 ? 4.9 : 3, big ? 2 : Math.min(3.2, least * 0.42), d >= w ? 2 : 1, span(site.life), false);
  }
  for (const r of records) {
    if (r.kind === "outhouse") continue;
    const { main, wings } = plan(r), { x, y, c, s, turn } = frame(r), stone = r.walls ? ["brick", "stone"].includes(r.walls) : r.kind === "block";
    for (const m of [main, ...wings]) {
      const [u, v] = m.at, [w, d] = m.size, flat = m.rise < 0.3 || m.roof === "flat" || m.roof === "lean";
      const roof = flat ? 0 : ["hip", "pyramid", "mansard", "cone"].includes(m.roof) ? 3 : (m.ridge ?? (d >= w ? "in" : "across")) === "in" ? 2 : 1;
      put(x + u * c - v * s, y + u * s + v * c, w, d, turn, m.high, flat ? 0 : m.rise, roof, span(r), stone);
    }
  }
  // Neighbours one after the other pack best.
  const order = new Map(rows.map((r) => [r, hilbert((r[0] + 1200) / 36, (r[1] + 3000) / 50)]));
  return rows.sort((a, b) => order.get(a) - order.get(b));
}
function hilbert(x, y) {
  let d = 0;
  x |= 0, y |= 0;
  for (let s = 64; s; s >>= 1) {
    const a = x & s ? 1 : 0, b = y & s ? 1 : 0;
    d += s * s * ((3 * a) ^ b);
    if (b) continue;
    if (a) (x = 127 - x), (y = 127 - y);
    [x, y] = [y, x];
  }
  return d;
}

export function bake(records) {
  const city = json("public/coast/index.gz"), { near, far } = grounds(city), list = [], index = {};
  let size = 0;
  const put = (name, data) => {
    const raw = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    index[name] = [size, data.length];
    list.push(raw, new Uint8Array(-raw.length & 3));
    size += raw.length + (-raw.length & 3);
  };
  const at = (x, y) => {
    for (const [q, z] of [[NEAR, near], [FAR, far]]) {
      const i = Math.round((x - q.x) / q.d), j = Math.round((y - q.y) / q.d);
      if (i >= 0 && j >= 0 && i < q.nx && j < q.ny) return z[j * q.nx + i];
    }
    return LOW;
  };
  put("near", packed(near));
  put("far", packed(far));

  const rows = boxes(city, records), byte = (k, scale) => Uint8Array.from(rows, (r) => clamp(Math.round(r[k] * scale), 0, 255));
  // Places as steps from one to the next in half metres, low bytes first.
  for (const [k, name] of ["x", "y"].entries()) {
    const n = rows.length, out = new Uint8Array(2 * n);
    let last = 0;
    rows.forEach((r, i) => {
      const v = Math.round(r[k] * 2), step = v - last;
      out[i] = step & 255, out[i + n] = (step >> 8) & 255;
      last = v;
    });
    put(name, out);
  }
  put("w", byte(2, 2)), put("d", byte(3, 2));
  put("t", Uint8Array.from(rows, (r) => Math.round((((r[4] % Math.PI) + Math.PI) % Math.PI / Math.PI) * 64) % 64));
  put("h", byte(5, 2)), put("r", byte(6, 4)), put("k", byte(7, 1)), put("a", byte(8, 1)), put("b", byte(9, 1));
  put("z", Uint8Array.from(rows, (r) => clamp(Math.max(-51.5, at(r[0], r[1])) - LOW, 0, 255)));
  put("m", byte(10, 1));

  const folder = "data/later/ground/", pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]]);
  const felled = new Uint8Array(FELLED.nx * FELLED.ny).fill(255);
  for (const r of json(folder + "cleared.json")) {
    if (["forest", "water"].includes(r.kind) || r.cover === "forest") continue;
    const ring = pairs(r.outline), from = r.id === "C-1878" ? 0 : tickOf(span(r)[0]);
    each(FELLED, (x, y, k) => { if (from < felled[k] && inside(x, y, ring)) felled[k] = from; });
  }
  each(FELLED, (x, y, k) => {
    if (at(x, y) <= -50) felled[k] = 1;
    // The low point never had a forest.
    if (x > -800 && x < -100 && y > -1300 && y < -340) felled[k] = 0;
  });
  put("c", felled);

  // Streets and rails in pieces that follow the ground.
  const pieces = [], line = (points, wide, [from, to], kind) => points.slice(1).forEach((q, n) => {
    const p = points[n], many = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / (kind ? 90 : 60)));
    for (let i = 0; i < many; i++) {
      const [a, b, c, d] = [i, i + 1].flatMap((k) => [0, 1].map((e) => Math.round(p[e] + ((q[e] - p[e]) * k) / many)));
      if (a > -1300 && a < 3300 && b > -3600 && b < 3600) pieces.push([a, b, c, d, clamp(Math.round(wide), 1, 255), tickOf(from), tickOf(to), kind]);
    }
  });
  for (const r of json(folder + "streets.json")) line(r.line, r.width * 0.62, span(r), 0);
  for (const [a, b, wide] of city.roads) line([a, b], wide * 0.8, [-Infinity, Infinity], 0);
  for (const r of json(folder + "railways.json")) line(r.line, 5, span(r), 1);
  ["sx0", "sy0", "sx1", "sy1"].forEach((name, k) => put(name, Int16Array.from(pieces, (p) => p[k])));
  ["sw", "sa", "sb", "sk"].forEach((name, k) => put(name, Uint8Array.from(pieces, (p) => p[4 + k])));

  // Wharves in triangles, in half metres.
  const decks = wharves(city, null);
  for (const r of json(folder + "waterfront.json")) {
    if (r.kind !== "deck" || !r.outline) continue;
    const [from, to] = span(r);
    decks.push({ shape: pairs(r.outline), from, to });
  }
  const corners = [], first = [], last = [];
  for (const { shape, from, to } of decks) {
    const ring = shape.map(([x, y]) => new T.Vector2(x, y));
    if (T.ShapeUtils.isClockWise(ring)) ring.reverse();
    for (const face of T.ShapeUtils.triangulateShape(ring, [])) {
      for (const i of face) corners.push(Math.round(ring[i].x * 2), Math.round(ring[i].y * 2));
      first.push(tickOf(from)), last.push(tickOf(to));
    }
  }
  put("dk", Int16Array.from(corners)), put("da", Uint8Array.from(first)), put("db", Uint8Array.from(last));

  // How many buildings stand at each tick, small ones as well.
  const spans = [...sites1878(city).map((s) => span(s.life)), ...records.map(span)];
  put("n", Uint16Array.from({ length: TICKS + 1 }, (_, i) => {
    const year = FIRST + ((LAST - FIRST) * i) / TICKS;
    return spans.reduce((n, [from, to]) => n + (from <= year && year < to), 0);
  }));

  // The length of the index, the index, and the numbers.
  let names = JSON.stringify(index);
  names += " ".repeat(-names.length & 3);
  const text = new TextEncoder().encode(names), length = new Uint8Array(new Uint32Array([text.length]).buffer);
  return gzipSync(Buffer.concat([length, text, ...list]), { level: 9 });
}

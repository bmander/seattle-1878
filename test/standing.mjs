// How everything in the town stands on the ground, measured from the baked
// meshes and the height that the walk uses.
//
//     node test/standing.mjs          counts, the worst of each kind, and build/standing.json
//     node test/standing.mjs doors    every finding of one kind
//
// Kinds: air (a wall ends above the ground and nothing is under it), sunk (a wall
// stands less than 1.7 m out of the ground), doors (no way down, or buried), loft
// (the same, more than 2.4 m up), windows (cut by the ground), overlap, street (a
// building in a roadway), fences, planks, plants. "high" is no fault: a floor or
// the paint of a wall ends that far above the ground, on boards or posts. The size
// of a finding is in metres.
import fs from "node:fs";
import zlib from "node:zlib";
import { pathToFileURL } from "node:url";
import * as T from "three";
import { decode } from "../src/scene.js";
import { makeTerrain } from "../src/terrain.js";
import { extend } from "../src/city.js";
import { nearRelief } from "../src/horizon.js";
import { beacon } from "../src/beacon.js";
import { outland } from "../src/outland.js";
import { standing } from "../src/outskirts.js";

const LATER = 64, GLASS = new Set([6, 7, 8, 9, 10, 11, 46, 47]), LEAF = 12, FOOTING = 22;
// Logs and their braces, and the trunks of trees. They hold a wall up and are not one.
const PILE = 39;
const GROUND = new Set([25, 26, 27, 41, 45, 48, 49, 55, 62, 37, 38, 40]);
// The first mark has an older use at two places, eras.py.
const kept = (x, y) => (x > -340 && x < -300 && y > -650 && y < -610) || (x > -425 && x < -405 && y > -879 && y < -860);

// Triangles by squares of 4 m. Steep ones and level ones apart.
export class Surfaces {
  constructor() {
    this.size = 4;
    this.steep = new Map();
    this.level = new Map();
    this.all = [];
  }
  add(mesh) {
    const { position: p, ink } = mesh.geometry.attributes, index = mesh.geometry.index;
    if (!ink) return;
    const n = index ? index.count : p.count, s = this.size;
    for (let f = 0; f < n; f += 3) {
      const k = [0, 1, 2].map((i) => (index ? index.getX(f + i) : f + i)), raw = ink.getX(k[0]), m = raw % 64;
      const q = k.map((i) => [p.getX(i), -p.getZ(i), p.getY(i)]);
      if (GROUND.has(m) || (raw - m === LATER && !kept(q[0][0], q[0][1]))) continue;
      const [a, b, c] = q, u = b.map((v, i) => v - a[i]), v = c.map((w, i) => w - a[i]);
      const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0], size = Math.hypot(nx, ny, nz);
      if (size < 1e-7) continue;
      const tilt = Math.abs(nz) / size, where = tilt < 0.3 ? this.steep : tilt > 0.75 ? this.level : null;
      if (!where) continue;
      const t = [a, b, c, m];
      const x = q.map((e) => e[0]), y = q.map((e) => e[1]);
      for (let i = Math.floor(Math.min(...x) / s); i <= Math.floor(Math.max(...x) / s); i++)
        for (let j = Math.floor(Math.min(...y) / s); j <= Math.floor(Math.max(...y) / s); j++) {
          const key = i * 10000 + j;
          (where.get(key) ?? where.set(key, []).get(key)).push(t);
        }
      if (where === this.steep && (m === LEAF || GLASS.has(m))) this.all.push(t);
    }
  }
  near(where, x, y) {
    return where.get(Math.floor(x / this.size) * 10000 + Math.floor(y / this.size)) ?? [];
  }
  // Heights of the walls that a short line across a wall meets: [low, high, material].
  walls(x, y, nx, ny, reach = 0.4) {
    const result = [];
    for (const t of new Set([...this.near(this.steep, x - nx * reach, y - ny * reach), ...this.near(this.steep, x + nx * reach, y + ny * reach)])) {
      const d0 = (t[0][0] - x) * ny - (t[0][1] - y) * nx, d1 = (t[1][0] - x) * ny - (t[1][1] - y) * nx, d2 = (t[2][0] - x) * ny - (t[2][1] - y) * nx;
      if (d0 < 0 === d1 < 0 && d1 < 0 === d2 < 0) continue;
      const d = [d0, d1, d2];
      const cut = [];
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3;
        if (d[i] < 0 === d[j] < 0) continue;
        const k = d[i] / (d[i] - d[j]), q = t[i].map((v, a) => v + k * (t[j][a] - v));
        cut.push([(q[0] - x) * nx + (q[1] - y) * ny, q[2]]);
      }
      if (cut.length < 2 || Math.min(cut[0][0], cut[1][0]) > reach || Math.max(cut[0][0], cut[1][0]) < -reach) continue;
      result.push([Math.min(cut[0][1], cut[1][1]), Math.max(cut[0][1], cut[1][1]), t[3]]);
    }
    return result;
  }
  // Does a post or a wall go down to the ground near a place? Posts under a floor stand up to 4.8 m apart.
  held(x, y, g, top, reach = 1.6) {
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1])
      for (const t of this.near(this.steep, x + i * reach, y + j * reach)) {
        const z = [t[0][2], t[1][2], t[2][2]];
        if (Math.min(...z) < g + 0.15 && Math.max(...z) > top - 0.7 && t.slice(0, 3).some((q) => Math.hypot(q[0] - x, q[1] - y) < reach)) return true;
      }
    return false;
  }
  // Levels at a point, from below.
  floors(x, y) {
    const result = [];
    for (const [a, b, c] of this.near(this.level, x, y)) {
      if ((x < a[0] && x < b[0] && x < c[0]) || (x > a[0] && x > b[0] && x > c[0]) || (y < a[1] && y < b[1] && y < c[1]) || (y > a[1] && y > b[1] && y > c[1])) continue;
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      const s = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / area, t = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / area;
      if (s < -1e-3 || t < -1e-3 || s + t > 1.001) continue;
      result.push(a[2] + s * (b[2] - a[2]) + t * (c[2] - a[2]));
    }
    return result.sort((p, q) => p - q);
  }
}

// Leaves of doors and panes, as [x, y, low, high, wide, material]: triangles that share corners.
function panels(triangles) {
  const parent = triangles.map((_, i) => i), at = new Map();
  const root = (i) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  triangles.forEach((t, i) => {
    for (const q of t.slice(0, 3)) {
      const key = q.map((v) => Math.round(v * 25)).join() + (t[3] === LEAF);
      if (at.has(key)) parent[root(i)] = root(at.get(key));
      else at.set(key, i);
    }
  });
  const groups = new Map();
  triangles.forEach((t, i) => {
    const r = root(i), g = groups.get(r) ?? groups.set(r, [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity, t[3], 0]).get(r);
    const [u, v] = [1, 2].map((k) => t[k].map((w, a) => w - t[0][a]));
    g[7] += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
    for (const q of t.slice(0, 3)) for (let a = 0; a < 3; a++) {
      g[a] = Math.min(g[a], q[a]);
      g[a + 3] = Math.max(g[a + 3], q[a]);
    }
  });
  const all = [...groups.values()].map(([a, b, c, d, e, f, m, area]) => [(a + d) / 2, (b + e) / 2, c, f, Math.hypot(d - a, e - b), m, area]);
  // A leaf fills its frame, so the slanting board of a gable is none. Nor is a
  // panel that is planted on a larger leaf.
  const leaves = all.filter((p) => p[5] === LEAF), planted = (p) => leaves.some((q) => q !== p && q[4] >= p[4] && q[3] - q[2] > p[3] - p[2] + 0.3
    && q[2] < p[2] + 0.05 && q[3] > p[3] - 0.05 && Math.hypot(q[0] - p[0], q[1] - p[1]) < q[4] / 2 + 0.1);
  return all.filter((p) => p[5] !== LEAF || (p[6] > 0.5 * p[4] * (p[3] - p[2]) && !planted(p)));
}

export function sides([x, y, w, d, a = 0]) {
  const c = Math.cos(a), s = Math.sin(a);
  return [[0, -1, w, d], [1, 0, d, w], [0, 1, w, d], [-1, 0, d, w]].map(([u, v, long, deep], i) => {
    const nx = u * c - v * s, ny = u * s + v * c;
    return { side: "front right back left".split(" ")[i], nx, ny, long, x: x + (nx * deep) / 2, y: y + (ny * deep) / 2 };
  });
}
export const inside = ([a, b, w, d, r = 0], x, y) => {
  const c = Math.cos(r), s = Math.sin(r), u = (x - a) * c + (y - b) * s, v = (y - b) * c - (x - a) * s;
  return Math.min(w / 2 - Math.abs(u), d / 2 - Math.abs(v));
};
function depth(p, q) {
  const ring = ([x, y, w, d, a = 0]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) =>
    [x + (i * w * Math.cos(a) - j * d * Math.sin(a)) / 2, y + (i * w * Math.sin(a) + j * d * Math.cos(a)) / 2]);
  let least = Infinity;
  for (const a of [p[4] ?? 0, (p[4] ?? 0) + Math.PI / 2, q[4] ?? 0, (q[4] ?? 0) + Math.PI / 2]) {
    const [s, t] = [p, q].map((r) => ring(r).map(([x, y]) => x * Math.cos(a) + y * Math.sin(a)));
    least = Math.min(least, Math.max(...s) - Math.min(...t), Math.max(...t) - Math.min(...s));
  }
  return least;
}
const gap = (x, y, [a, b], [c, d]) => {
  const u = c - a, v = d - b, t = Math.min(1, Math.max(0, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1)));
  return Math.hypot(x - a - t * u, y - b - t * v);
};

export function measure(world, map, surfaces, { later = new Set(), trees = [], fences = [] } = {}) {
  const found = [], say = (kind, size, id, x, y, what) => found.push({ kind, size: +size.toFixed(2), id, x: +x.toFixed(1), y: +y.toFixed(1), what });
  const sites = map.inventory.filter((s) => s.parts && s.district !== "Beacon Hill" && !later.has(s.id));
  const parts = sites.flatMap((s) => s.parts.map((part, i) => ({ id: s.id, part, i })));
  const cells = new Map();
  for (const p of parts) {
    const [x, y, w, d] = p.part, r = Math.hypot(w, d) / 2 + 2;
    for (let i = Math.floor((x - r) / 16); i <= Math.floor((x + r) / 16); i++)
      for (let j = Math.floor((y - r) / 16); j <= Math.floor((y + r) / 16); j++)
        (cells.get(i * 1e4 + j) ?? cells.set(i * 1e4 + j, []).get(i * 1e4 + j)).push(p);
  }
  const around = (x, y) => cells.get(Math.floor(x / 16) * 1e4 + Math.floor(y / 16)) ?? [];
  const within = (x, y, room = 0) => around(x, y).find((p) => inside(p.part, x, y) > room);
  // Over the bay the walk has no ground. There the tide is, or a deck.
  const known = new Map();
  const land = (x, y) => {
    const key = Math.round(x * 200) * 4e6 + Math.round(y * 200);
    if (!known.has(key)) known.set(key, lies(x, y));
    return known.get(key);
  };
  const lies = (x, y) => {
    const z = world.height(x, y) ?? -54.65;
    if (Math.abs(z + 51.65) > 1e-9) return Math.max(z, -54.65);
    return surfaces.floors(x, y).filter((h) => h < z + 0.4).at(-1) ?? -54.65;
  };
  const shapes = {};

  for (const { id, part } of parts) {
    const rows = (shapes[id] ??= []);
    for (const { side, nx, ny, long, x, y } of sides(part)) {
      const n = Math.max(2, Math.round(long / 1.2));
      let clear = 9, footing = 0, seen = 0, buried;
      const stands = [], hangs = [];
      for (let i = 0; i < n; i++) {
        const t = ((i + 0.5) / n - 0.5) * long * 0.94, a = x - ny * t, b = y + nx * t;
        // The wall stands inside another part.
        if (around(a, b).some((p) => p.part !== part && inside(p.part, a + nx * 0.35, b + ny * 0.35) > 0)) continue;
        const walls = surfaces.walls(a, b, nx, ny).filter(([l, h, m]) => h - l > 0.02);
        if (!walls.length) continue;
        const g = land(a + nx * 0.45, b + ny * 0.45);
        // Join what touches, from the tallest piece down.
        const main = walls.filter((w) => w[1] - w[0] > 1.2 && w[2] !== PILE).sort((p, q) => q[1] - q[0] - p[1] + p[0])[0];
        if (!main) continue;
        let low = main[0], painted = walls.filter((w) => w[2] !== FOOTING && w[1] - w[0] > 1.2).reduce((v, w) => Math.min(v, w[0]), Infinity);
        for (let more = true; more;) {
          more = false;
          for (const w of walls) if (w[0] < low - 0.01 && w[1] > low - 0.15) (low = w[0]), (more = true);
        }
        seen++;
        if (painted < 1e9) footing = Math.max(footing, painted - g);
        const top = Math.max(...walls.filter((w) => w[1] - w[0] > 0.5).map((w) => w[1])) - g;
        if (top < clear) (clear = top), (buried = [a, b]);
        // An eave or a gallery may reach over the wall beneath it.
        const under = () => surfaces.walls(a, b, nx, ny, 2.4).some((w) => w[0] < g + 0.15 && w[1] > g + 0.4) || (low - g < 2.6 && surfaces.held(a, b, g, g + 0.9, 2.2))
          // A sill or a plinth in the line of the wall belongs to an open bay or a doorway.
          || walls.some((w) => w[0] < g + 0.15 && w[1] > g + 0.12);
        if (low - g > 0.12 && !surfaces.held(a, b, g, low, 2.4) && !under()) hangs.push([i, low - g, [a, b]]);
        else stands.push(i);
      }
      if (!seen) continue;
      // An open bay has a lintel: a gap as high as a man and less than 5 m wide, between walls that stand.
      const bay = ([i, h]) => {
        const l = stands.filter((k) => k < i).at(-1), r = stands.find((k) => k > i);
        return h > 1.9 && ((r - l - 1) * long * 0.94) / n < 5;
      };
      const [air, spot] = hangs.filter((q) => !bay(q)).reduce((v, [, h, p]) => (h > v[0] ? [h, p] : v), [0]);
      rows.push({ side, air: +air.toFixed(2), clear: +clear.toFixed(2), footing: +footing.toFixed(2) });
      if (air) say("air", air, id, ...spot, side);
      if (clear < 1.7) say("sunk", 1.7 - clear, id, ...buried, side);
      if (footing > 2.9) say("high", footing, id, x, y, side);
    }
  }

  // Doors and windows. A way out below makes an upper door a matter of the house alone.
  const out = new Map(), lofts = [];
  for (const [x, y, low, high, wide, m] of panels(surfaces.all)) {
    let best, least = 0.75;
    for (const p of around(x, y))
      for (const q of sides(p.part)) {
        const off = Math.abs((x - q.x) * q.nx + (y - q.y) * q.ny), along = Math.abs((y - q.y) * q.nx - (x - q.x) * q.ny);
        if (along < q.long / 2 + 0.2 && off < least) (least = off), (best = { ...q, id: p.id });
      }
    if (!best) continue;
    const { nx, ny, id } = best, g = land(x + nx * 0.6, y + ny * 0.6);
    if (m !== LEAF) {
      const over = g - low;
      if (over > 0.1 && high > g - 3) say("windows", over, id, x, y, `${(high - low).toFixed(1)} m high`);
      continue;
    }
    if (high - low < 0.7 || wide < 0.5) continue;
    // The walk may pass over a door on a stair or a gallery. The door then has a floor of its own under it.
    const covered = g - low > high - low && surfaces.floors(x + nx * 0.6, y + ny * 0.6).some((z) => Math.abs(z - low) < 0.45);
    if (g - low > 0.3 && !covered) { say("doors", g - low, id, x, y, "buried"); continue; }
    if (low - g < 0.45) { if (!covered) out.set(id, Math.min(low, out.get(id) ?? Infinity)); continue; }
    // Can one get down from the sill to the ground?
    const step = 0.25, reach = 72, level = (a, b) => {
      const h = land(a, b);
      return [...surfaces.floors(a, b).filter((z) => z > h - 0.02 && z < low + 0.6), h];
    };
    const seen = new Set(), todo = [];
    for (const k of [1, 2, 3, 4]) for (const z of level(x + nx * k * 0.25, y + ny * k * 0.25))
      if (Math.abs(z - low) < 0.45) todo.push([Math.round((nx * k * 0.25) / step), Math.round((ny * k * 0.25) / step), z]);
    let down = false;
    for (let q = 0; q < todo.length && !down; q++) {
      const [i, j, z] = todo[q], key = `${i},${j},${Math.round(z * 10)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const a = x + i * step, b = y + j * step;
      if (z - land(a, b) < 0.12) { down = true; break; }
      for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (Math.max(Math.abs(i + u), Math.abs(j + v)) > reach) continue;
        for (const w of level(a + u * step, b + v * step)) if (Math.abs(w - z) < 0.42) todo.push([i + u, j + v, w]);
      }
    }
    if (down) out.set(id, Math.min(low, out.get(id) ?? Infinity));
    else if (low - g > 2.4) lofts.push([low, low - g, id, x, y, todo.length ? "a landing without steps" : "nothing under the sill"]);
    else say("doors", low - g, id, x, y, todo.length ? "a landing without steps" : "nothing under the sill");
  }
  // A gallery upstairs is reached from inside.
  for (const [low, size, id, x, y, what] of lofts)
    if (what === "nothing under the sill" || !(out.get(id) < low - 2)) say("loft", size, id, x, y, what);

  // Buildings in each other and in the roads.
  for (let i = 0; i < parts.length; i++)
    for (let j = i + 1; j < parts.length; j++) {
      const p = parts[i], q = parts[j];
      if (p.id === q.id || Math.abs(p.part[0] - q.part[0]) > 60 || Math.abs(p.part[1] - q.part[1]) > 60) continue;
      const into = depth(p.part, q.part);
      if (into > 0.3) say("overlap", into, p.id, (p.part[0] + q.part[0]) / 2, (p.part[1] + q.part[1]) / 2, q.id);
    }
  const roads = map.outskirts.roads.flatMap((r) => r.points.slice(1).map((q, i) => [r.points[i], q, r.width / 2, r.name]))
    .concat(map.roads.map(([a, b, half]) => [a, b, 4, "surveyed"]));
  for (const { id, part } of parts) {
    let worst = 0, name;
    for (const [a, b, half, road] of roads) {
      if (gap(part[0], part[1], a, b) > 60) continue;
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
      for (let k = 0; k <= n; k++) {
        const x = a[0] + ((b[0] - a[0]) * k) / n, y = a[1] + ((b[1] - a[1]) * k) / n;
        if (Math.hypot(x - part[0], y - part[1]) > 60) continue;
        const into = inside(part, x, y) + half;
        if (into > worst) (worst = into), (name = road);
      }
    }
    if (worst > 0.3) say("street", worst, id, part[0], part[1], name);
  }

  // Fences and plank walks.
  for (const [name, x, y, u, v] of fences) {
    const long = Math.hypot(u - x, v - y), n = Math.max(1, Math.round(long / 1.1));
    let off = 0, at, through = 0, where;
    for (let i = 0; i < n; i++) {
      const a = x + ((u - x) * (i + 0.5)) / n, b = y + ((v - y) * (i + 0.5)) / n;
      const house = within(a, b, 0.2);
      if (house) (through += long / n), (where = [a, b, house.id]);
      const g = land(a, b), w = surfaces.walls(a, b, -(v - y) / long, (u - x) / long, 0.25).filter((q) => q[2] !== PILE && q[1] > g - 2 && q[0] < g + 3);
      if (!w.length || house) continue;
      const low = Math.min(...w.map((q) => q[0])) - g, high = Math.max(...w.map((q) => q[1])) - g;
      const wrong = low > 0.45 ? low : high < 0.35 ? high - 1 : 0;
      if (Math.abs(wrong) > Math.abs(off)) (off = wrong), (at = [a, b]);
    }
    if (off) say("fences", Math.abs(off), name, ...at, off > 0 ? "in the air" : "in the ground");
    if (through) say("fences", through, name, where[0], where[1], "through " + where[2]);
  }
  for (const [x, y, u, v, w] of map.walks) {
    const n = Math.max(1, Math.round(Math.hypot(u - x, v - y)));
    let through = 0, where;
    for (let i = 0; i < n; i++) {
      const a = x + ((u - x) * (i + 0.5)) / n, b = y + ((v - y) * (i + 0.5)) / n, house = within(a, b, 0.1);
      if (house) (through += 1), (where = [a, b, house.id]);
    }
    if (through) say("planks", through, "walk", where[0], where[1], "through " + where[2]);
  }

  // Trunks in houses, streets and doorways.
  for (const [kind, x, y] of trees) {
    // The snags stand where a photograph has them.
    if (kind === "Brush" || kind === "Snag") continue;
    const house = within(x, y, 0);
    // The bake leaves out its own trees in houses.
    if (house && kind !== "Tree" && house.id !== "S371") say("plants", 9, kind, x, y, "in " + house.id);
    for (const [a, b, half, name] of roads) {
      const into = half - gap(x, y, a, b);
      if (into > 0) say("plants", into, kind, x, y, "in " + name);
    }
  }
  return { found: found.sort((a, b) => b.size - a.size), shapes };
}

export function load() {
  const read = (f) => { const b = fs.readFileSync("public/" + f); return b[0] === 31 ? zlib.gunzipSync(b) : b; };
  const scene = (f) => {
    const b = read(f), s = new T.Scene(), m = JSON.parse(b.subarray(0, b.indexOf(10)));
    decode(b, m, s, new T.MeshBasicMaterial());
    return [s, m];
  };
  const [campus, meta] = scene("grounds.bin"), map = JSON.parse(read("coast/index.gz"));
  const slope = beacon(new Uint8Array(read("distance/beacon.gz")), new T.Scene(), "").ground;
  const land = makeTerrain(campus.getObjectByName("land"), meta.trees);
  land.outland = outland(nearRelief(new Uint8Array(read("distance/shore.gz")), map), slope, map);
  const surfaces = new Surfaces();
  for (const s of [campus, scene("coast/base.bin")[0], ...map.tiles.filter((t) => !t.endsWith("_3")).map((t) => scene(`coast/${t}.bin`)[0])])
    for (const mesh of s.children) if (mesh.name !== "land") surfaces.add(mesh);
  return { world: extend(land, map), map, surfaces, woods: land.woods };
}

// Later buildings, the plants the bake drew, and every fence.
export function extras(map, woods) {
  const later = new Set(["S410", "S419", "S420", "S421", "S422"]);
  for (const f of fs.readdirSync("data/houses")) for (const [id, q] of Object.entries(JSON.parse(fs.readFileSync("data/houses/" + f)))) if (q.since) later.add(id);
  // What scene.js draws of the campus trees, and what the bake planted after trees.json.
  const cut = new Map(JSON.parse(fs.readFileSync("data/trees.json")).cuts.map(([x, y, s]) => [`${x},${y}`, s]));
  // trees.py leaves the wagon roads free.
  const lines = map.outskirts.roads.flatMap((r) => r.points.slice(1).map((q, i) => [r.points[i], q, r.width / 2])).concat(map.roads.map(([a, b]) => [a, b, 4]));
  const driven = (x, y) => lines.some(([a, b, w]) => gap(x, y, a, b) < w + 0.35);
  const kept = ([, x, y]) => cut.get(`${Math.round(x * 10) / 10},${Math.round(y * 10) / 10}`) !== 0;
  const planted = fs.existsSync("build/planted.json") ? JSON.parse(fs.readFileSync("build/planted.json")).map(([x, y]) => ["Tree", x, y]).filter(kept).filter(([, x, y]) => !driven(x, y)) : [];
  const fences = map.fences.map(([name, , ...q]) => [name, ...q]);
  for (const f of JSON.parse(fs.readFileSync("data/fences.json")).fences) f.line.slice(1).forEach((q, i) => fences.push([f.name, ...f.line[i], ...q]));
  const trees = map.foliage.concat(standing(woods, map).map(([k, x, y]) => [k, x, y]).filter(kept), planted);
  return { later, trees, fences };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { world, map, surfaces, woods } = load();
  const { found, shapes } = measure(world, map, surfaces, extras(map, woods));
  fs.mkdirSync("build", { recursive: true });
  fs.writeFileSync("build/standing.json", JSON.stringify({ found, shapes }));
  const kinds = {};
  for (const f of found) (kinds[f.kind] ??= []).push(f);
  for (const [kind, rows] of Object.entries(kinds)) {
    if (process.argv[2] && process.argv[2] !== kind) continue;
    console.log(`${kind}: ${rows.length}, on ${new Set(rows.map((r) => r.id)).size}`);
    for (const r of rows.slice(0, process.argv[2] ? 1e9 : 12)) console.log(`   ${r.size.toFixed(2).padStart(6)}  ${r.id}  ${r.x},${r.y}  ${r.what}`);
  }
}

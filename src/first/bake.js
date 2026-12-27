// The first ground on its raster, for build.mjs: heights, years and what covers it.
import { packFirst } from "./surface.js";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { lives } from "../lives.js";
import { FRONTAGE, GABLES, LOWER } from "../mill.js";
import { span } from "../time.js";
import { before, firstLand, local, PLAN, SEA } from "./land.js";
import { firstCut, woods } from "./woods.js";
import { town1878 } from "./town1878.mjs";

const NONE = -51.65; // what the terrain of the walk says of open water
export function groundOf1878({ city, town }) {
  const { x, y, wide, high, cell } = PLAN, raw = new Float32Array(wide * high), land = new Float32Array(wide * high);
  lives.load(city);
  // Without anything that was built, which is what stands in no year.
  lives.during(-1e4, () => {
    for (let j = 0, k = 0; j < high; j++) for (let i = 0; i < wide; i++, k++) raw[k] = town.height(x + i * cell, y + j * cell) ?? NaN;
  });
  const wet = (k) => Math.abs(raw[k] - NONE) < 1e-3;
  for (let k = 0; k < raw.length; k++) {
    let all = 0;
    if (wet(k)) for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) all += wet(k + a + b * wide) ? 1 : 0;
    land[k] = all > 4 ? NaN : raw[k];
  }
  // Between the points of the raster, from the nearest where one is missing.
  const at = (X, Y) => {
    const a = (X - x) / cell, b = (Y - y) / cell, i = Math.max(0, Math.min(wide - 2, Math.floor(a))), j = Math.max(0, Math.min(high - 2, Math.floor(b))), k = j * wide + i;
    const s = Math.max(0, Math.min(1, a - i)), t = Math.max(0, Math.min(1, b - j));
    const h = (land[k] * (1 - s) + land[k + 1] * s) * (1 - t) + (land[k + wide] * (1 - s) + land[k + wide + 1] * s) * t;
    return Number.isFinite(h) ? h : land[k + (s > 0.5 ? 1 : 0) + (t > 0.5 ? wide : 0)];
  };
  return { land, at };
}
// The steepest that the older ground may leave that of 1878.
const SLOPE = 0.45;
export function bakeFirst(bare = false) {
  const world = town1878(LOWER, bare), { land, at } = groundOf1878(world), { land: yards } = groundOf1878(town1878(LOWER | GABLES, bare)), { x, y, wide, high, cell } = PLAN, n = wide * high;
  const data = JSON.parse(readFileSync(new URL("../../data/first/ground.json", import.meta.url)));
  const houses = world.city.inventory.filter((s) => s.life && s.parts).flatMap((s) => {
    const start = Math.max(1853, s.life.start ?? span(s.life)[0]);
    return s.parts.filter(([a, b]) => Number.isFinite(at(a, b))).map(([a, b, w, d, turn]) => ({ x: a, y: b, w, d, turn, start }));
  }).filter((q) => q.start < 1877);
  const first = firstLand(data, at, houses);
  const heights = new Int16Array(2 * n), years = new Uint16Array(2 * n), cover = new Uint8Array(3 * n), kind = new Uint8Array(n);
  for (let j = 0, k = 0; j < high; j++) for (let i = 0; i < wide; i++, k++) {
    const X = x + i * cell, Y = y + j * cell, old = first.old(X, Y), [from, to] = first.years(X, Y);
    if (to < FRONTAGE) land[k] = yards[k];
    const now = land[k];
    // 1 lies otherwise than in 1878, 2 has no ground in 1878.
    kind[k] = !Number.isFinite(old) || i < 2 || j < 2 || i > wide - 3 || j > high - 3 ? 0 : Number.isFinite(now) ? +(Math.abs(old - now) > 0.06) : 2 * +(old > SEA - 2);
    heights.set([Math.round(100 * (Number.isFinite(old) ? old : -60)), Math.round(100 * (Number.isFinite(now) ? now : Number.isFinite(old) ? old : -60))], 2 * k);
    years.set([from, to].map((v) => Math.round((Math.max(1800, v) - 1800) * 500)), 2 * k);
    cover.set(first.cover(X, Y).map((v) => Math.round(255 * v)), 3 * k);
  }
  // No slits and holes between places that differ, and all of the point as one.
  const seen = kind.slice(), around = [-3, -2, -1, 0, 1, 2, 3];
  for (let j = 3, k; j < high - 3; j++) for (let i = 3; i < wide - 3; i++) {
    if (seen[k = j * wide + i] || !Number.isFinite(land[k]) || heights[2 * k] < -5900) continue;
    const X = x + i * cell, Y = y + j * cell, [u, v] = local(X, Y);
    if ((v < 0 && v > -345 && u > -66 && u < 150) || around.some((a) => around.some((b) => seen[k + a + b * wide]))) kind[k] = 1;
  }
  // Beside the planks of Mill Street the raster of 1878 has their curb, not the ground.
  for (let k = 0; k < n; k++) {
    const i = k % wide, j = (k - i) / wide;
    if (kind[k] === 1 && y + j * cell < -555 && i > 3 && j > 3 && i < wide - 3 && j < high - 3 && around.some((a) => around.some((b) => Math.abs(a) < 3 && Math.abs(b) < 3 && kind[k + a + b * wide] === 2)))
      heights[2 * k + 1] = Math.min(heights[2 * k + 1], -5176);
  }
  // A rim of two cells that is the same in both. From there the older ground falls or rises
  // as a slope, so that no cliff stands where the two meet.
  const beside = [-1, 1, -wide, wide, -wide - 1, -wide + 1, wide - 1, wide + 1], known = (k) => Number.isFinite(land[k]);
  const inner = (k) => { const i = k % wide, j = (k - i) / wide; return i > 2 && j > 2 && i < wide - 3 && j < high - 3; };
  for (let turn = 0; turn < 2; turn++) {
    const before = kind.slice();
    for (let k = 0; k < n; k++) if (!before[k] && known(k) && inner(k) && beside.some((d) => before[k + d])) {
      kind[k] = 1;
      heights[2 * k] = heights[2 * k + 1];
    }
  }
  const low = new Float32Array(n).fill(-1e9), up = new Float32Array(n).fill(1e9), rim = [];
  for (let k = 0; k < n; k++) if (kind[k] && known(k) && inner(k) && beside.some((d) => !kind[k + d] && known(k + d))) rim.push([k, (low[k] = up[k] = heights[2 * k + 1])]);
  for (let turn = 0; turn < 4; turn++) for (let q = 0; q < n; q++) {
    const k = turn % 2 ? n - 1 - q : q;
    if (kind[k] && inner(k)) for (const d of beside) {
      const step = SLOPE * 100 * cell * (Math.abs(d) === 1 || Math.abs(d) === wide ? 1 : Math.SQRT2);
      low[k] = Math.max(low[k], low[k + d] - step);
      up[k] = Math.min(up[k], up[k + d] + step);
    }
  }
  for (let k = 0; k < n; k++) if (kind[k]) heights[2 * k] = Math.round(Math.min(up[k], Math.max(low[k], heights[2 * k])));
  for (const [k, z] of rim) heights[2 * k] = z;
  // Trees on the first ground, and beyond the raster on that of 1878.
  const top = (X, Y) => {
    const k = Math.round((Y - y) / cell) * wide + Math.round((X - x) / cell);
    return X < x + (wide - 3) * cell && kind[k] ? heights[2 * k] / 100 : lives.during(-1e4, () => world.town.height(X, Y));
  };
  const early = world.city.inventory.filter((s) => s.life && s.parts).flatMap((s) => s.parts.map(([a, b, w, d]) => [a, b, Math.hypot(w, d) / 2 + 9, Math.max(1853, s.life.start ?? span(s.life)[0])]));
  const read = (name) => JSON.parse(readFileSync(new URL(`../../data/later/records/landmarks-${name}.json`, import.meta.url)));
  const homes = ["1851", "1852", "1856", "early"].flatMap(read).filter((r) => r.start > 1852.2 && r.start < 1856.2).map((r) => [...r.at, Math.hypot(...r.size) / 2 + 7, r.start]);
  const trees = woods(data.woods, top, [...early, ...homes]);
  // What stood on the point before the settlers, and fell by the end of 1855.
  const village = read("1851").filter((r) => !(r.start >= 1851.9) && r.end < 1852).map((r) => ({ ...r, turn: (r.turn * Math.PI) / 180 }));
  const sites = [...homes, ...early.filter(([, , , year]) => year < 1856.2)];
  // Metres from the walls of a house, as one stands along its front and its side.
  const clearOf = ({ at: [a, b], size: [w, d], turn }, X, Y) => {
    const c = Math.cos(turn), s = Math.sin(turn), u = (X - a) * c + (Y - b) * s, v = (Y - b) * c - (X - a) * s;
    return Math.max(Math.abs(u) - w / 2, Math.abs(v) - d / 2);
  };
  const dry = (X, Y) => {
    const i = Math.round((X - x) / cell), j = Math.round((Y - y) / cell), k = j * wide + i;
    if (village.some((r) => clearOf(r, X, Y) < 4.5)) return false;
    if (i >= wide - 3) return Number.isFinite(top(X, Y)) && Math.abs(top(X, Y) - NONE) > 0.01;
    if (i < 2 || j < 2 || j > high - 3 || (kind[k] === 0 && !Number.isFinite(land[k]))) return false;
    const z = heights[2 * k] / 100, [fill, bare] = before(X, Y, z), [u, v] = local(X, Y);
    // A bank of gravel or clay carries none.
    if (z < SEA + 1.05 || fill > 0.05 || bare > 0.4 || cover[3 * k + 1] > 90 || (u < -8 && v < -90 && heights[2 * k - 4] / 100 < SEA + 0.7)) return false;
    return Math.abs(heights[2 * k + 2] - heights[2 * k - 2]) < 420;
  };
  const cut = firstCut(data.woods, top, dry, sites, trees);
  // Those that somebody has left have room about them.
  const { firs } = data.woods.kept, clearOfThem = ([X, Y]) => !firs.some(([a, b, , , room]) => Math.hypot(X - a, Y - b) < room);
  const left = firs.map(([X, Y, high, end]) => [X, Y, Math.floor(top(X, Y) * 100 - 25) / 100, high, end]);
  // Wild roses about the long house, which flourished along the shore, as Bagley tells it: close
  // behind it, at both ends, and a few in front away from the doors. In the winter after the
  // last summer here the house was "partly overgrown" with them.
  const long = village.find((r) => r.model === "long-house"), [half, deep] = long.size.map((v) => v / 2), c = Math.cos(long.turn), s = Math.sin(long.turn);
  const rose = (u, v, k, end) => {
    const X = long.at[0] + u * c - v * s, Y = long.at[1] + u * s + v * c, z = heights[2 * (Math.round((Y - y) / cell) * wide + Math.round((X - x) / cell))] / 100;
    if (z > SEA + 0.8) cut.push([X, Y, z - 0.1, 1.1 + 1.2 * k, end]);
  };
  for (let i = 0; i < 46; i++) {
    const k = (i * 0.618) % 1, u = -half + (i + 0.5) * ((2 * half) / 46);
    if (k < 0.72) rose(u, deep + 1.3 + 2.6 * ((i * 0.37) % 1), k, 1852.8);
  }
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++) rose(side * (half + 1.4 + ((i * 0.618) % 1) * 2.4), -deep + 2 + i * 2, (i * 0.37) % 1, 1852.8);
  for (const u of [-0.93, -0.55, 0.12, 0.5, 0.9]) rose(u * half, -deep - 1.1, 0.1, 1852.8);
  const all = [...trees, ...cut].filter(clearOfThem).concat(left);
  const rows = Int16Array.from(all.flatMap(([a, b, z, h, end]) => [a * 10, b * 10, z * 100, h * 100, (end - 1850) * 1000].map(Math.round)));
  const parts = [heights, years, cover, kind, rows].map((a) => Buffer.from(a.buffer));
  return gzipSync(packFirst(new Uint8Array(Buffer.concat(parts))), { level: 9 });
}

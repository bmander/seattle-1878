// The first ground as numbers, from the file that bake.js wrote: how high it lies in a year,
// and the terrain of the walk with it.
import { lives } from "../lives.js";
import { folded, plane, unfolded } from "../repack.js";
import { before, DONE, mix, OVER, PLAN, SAWDUST, SEA, smooth } from "./land.js";

const { x: X, y: Y, wide, high, cell } = PLAN, N = wide * high;

// The file for the page has the same numbers in columns, each split into its low and high
// bytes. A height and the year of its change is what it differs from the plane through its
// neighbours, the later of two is what it differs from the earlier, and a number of a tree is
// what it differs from that of the tree before. It takes less than half as much.
const columns = (count) => [[0, 2, N, wide], [1, 2, N, wide, 0], [2 * N, 2, N, wide], [2 * N + 1, 2, N, 0, 2 * N], ...[0, 1, 2, 3, 4].map((k) => [6 * N + k, 5, count, 1])];
export function packFirst(bytes) {
  const all = new Uint16Array(bytes.slice().buffer), out = new Uint8Array(bytes.length), count = (all.length - 6 * N) / 5;
  let to = 0;
  for (const [first, step, n, row, other] of columns(count)) {
    const q = new Uint16Array(n);
    for (let i = 0; i < n; i++) q[i] = all[first + step * i] - (other === undefined ? 0 : all[other + step * i]);
    for (let i = 0; i < n; i++) {
      const u = folded(q[i] - near(q, i, row));
      out[to + i] = u, out[to + n + i] = u >> 8;
    }
    to += 2 * n;
  }
  for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++) out[to++] = bytes[8 * N + 3 * i + k];
  out.set(bytes.subarray(11 * N, 12 * N), to);
  return out;
}
const near = (q, i, row) => row > 1 ? plane(q, i, row) : row && i ? q[i - 1] : 0;
function spread(bytes) {
  const out = new Uint8Array(bytes.length), all = new Uint16Array(out.buffer), count = (all.length - 6 * N) / 5;
  let at = 0;
  for (const [first, step, n, row, other] of columns(count)) {
    const q = new Uint16Array(n);
    for (let i = 0; i < n; i++) q[i] = unfolded(bytes[at + i] | (bytes[at + n + i] << 8)) + near(q, i, row);
    for (let i = 0; i < n; i++) all[first + step * i] = q[i] + (other === undefined ? 0 : all[other + step * i]);
    at += 2 * n;
  }
  for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++) out[8 * N + 3 * i + k] = bytes[at++];
  out.set(bytes.subarray(at), 11 * N);
  return out;
}

export function unpackFirst(packed) {
  const bytes = packed.length < 12 * N || packed.length % 2 ? packed : spread(packed);
  const part = (Type, first, count) => new Type(bytes.slice(first, first + count * Type.BYTES_PER_ELEMENT).buffer);
  if (bytes.length < 12 * N || (bytes.length - 12 * N) % 10) throw Error("Truncated first ground");
  const rows = part(Int16Array, 12 * N, bytes.length / 2 - 6 * N), trees = [];
  for (let i = 0; i < rows.length; i += 5) trees.push([rows[i] / 10, rows[i + 1] / 10, rows[i + 2] / 100, rows[i + 3] / 100, 1850 + rows[i + 4] / 1000]);
  return { trees, heights: part(Int16Array, 0, 2 * N), years: part(Uint16Array, 4 * N, 2 * N), cover: part(Uint8Array, 8 * N, 3 * N), kind: part(Uint8Array, 11 * N, N) };
}

// Before this year none of the decks, walks and steps of 1878 is there. Not all have a date.
const PLANKED = 1857;
// The surface as numbers: its height in a year, for whoever walks and builds on it.
export function surface({ heights, years, kind }) {
  const day = (k) => 1800 + years[k] / 500;
  const inside = (i, j) => i >= 0 && j >= 0 && i < wide - 1 && j < high - 1 && !!(kind[j * wide + i] && kind[j * wide + i + 1] && kind[(j + 1) * wide + i] && kind[(j + 1) * wide + i + 1]);
  const until = (i, j) => { const k = j * wide + i; return (day(2 * k + 1) + day(2 * k + 3) + day(2 * (k + wide) + 1) + day(2 * (k + wide) + 3)) / 4; };
  // What the sawdust of the mill had filled by 1856, in metres.
  const fill = new Float32Array(N);
  for (let k = 0; k < N; k++) if (kind[k]) fill[k] = before(X + (k % wide) * cell, Y + Math.floor(k / wide) * cell, heights[2 * k] / 100)[0];
  // The height in a year, or null where the ground is that of 1878 by then.
  function height(x, y, year = lives.year) {
    if (year > OVER) return null;
    const a = (x - X) / cell, b = (y - Y) / cell, i = Math.floor(a), j = Math.floor(b);
    if (!inside(i, j) || year >= until(i, j)) return null;
    const open = 1 - smooth(...SAWDUST, year), at = (k) => mix(heights[2 * k], heights[2 * k + 1], smooth(day(2 * k), mix(day(2 * k), day(2 * k + 1), DONE), year)) / 100 - open * fill[k], k = j * wide + i, s = a - i, t = b - j;
    return s > t ? at(k) * (1 - s) + at(k + 1) * (s - t) + at(k + wide + 1) * t : at(k) * (1 - t) + at(k + wide) * (t - s) + at(k + wide + 1) * s;
  }
  // The ground of 1878 at a place, or null where there was none.
  function later(x, y) {
    const i = Math.round((x - X) / cell), j = Math.round((y - Y) / cell), k = j * wide + i;
    return i >= 0 && j >= 0 && i < wide && j < high && kind[k] === 1 ? heights[2 * k + 1] / 100 : null;
  }
  // The terrain of the walk with this ground on it.
  function extend(town, works) {
    const dry = SEA + 0.13;
    let last = null;
    // The decks and steps that stand by then are walked on as before.
    function on(x, y) {
      const { year } = lives;
      if (last && last.x === x && last.y === y && last.year === year) return last.z;
      let z = height(x, y, year);
      if (z !== null && year >= PLANKED) {
        const deck = town.height(x, y), old = later(x, y);
        if (Number.isFinite(deck) && deck > z && (old === null ? town.valid(x, y) || town.built?.(x, y) : deck > old + 0.3)) z = deck;
      }
      const planks = works?.top(x, y, year) ?? null;
      if (planks !== null && !(z > planks + 0.3)) z = planks;
      last = { x, y, year, z };
      return z;
    }
    const free = (x, y) => !works?.blocked(x, y, lives.year) && !town.built?.(x, y) && !town.vehicles?.(x, y);
    const top = (x, y) => on(x, y) ?? town.height(x, y);
    function valid(x, y) {
      const z = on(x, y);
      return z === null ? town.valid(x, y) && !works?.blocked(x, y, lives.year) : z >= dry && free(x, y);
    }
    function bay(x, y) {
      const z = on(x, y);
      return z === null ? !!town.bay?.(x, y) && !works?.blocked(x, y, lives.year) : z < dry && free(x, y);
    }
    function clear(x, y, a, b) {
      let h = top(x, y);
      const n = Math.max(1, Math.ceil(Math.hypot(a - x, b - y) / 0.2));
      for (let i = 1; i <= n; i++) {
        const p = x + ((a - x) * i) / n, q = y + ((b - y) * i) / n, k = top(p, q);
        if (!valid(p, q) || !Number.isFinite(k) || Math.abs(h - k) > 0.38) return false;
        h = k;
      }
      return true;
    }
    return { ...town, height: top, valid, bay, clear, raw: town };
  }
  return { height, later, extend, inside, until };
}

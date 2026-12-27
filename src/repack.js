// The meshes of 1878 for the page. The bake writes each corner with its place in full, which the
// tools and the tests read. build.mjs packs them closer without losing a bit, and meshes.js
// reads both.
//
// Most corners lie where an earlier one lies, for each wall has its own. Such a corner is only
// how many corners ago that was. The others are what they differ from the new corner before.
import { unweave, weave } from "./weave.js";

const text = new TextDecoder(), letters = new TextEncoder();
// A line of JSON and then the numbers: this is the form of all such files.
export const headOf = (bytes) => JSON.parse(text.decode(bytes.subarray(0, bytes.indexOf(10))));
export const joined = (head, parts) => {
  const first = letters.encode(JSON.stringify(head) + "\n"), out = new Uint8Array(first.length + parts.reduce((sum, p) => sum + p.length, 0));
  out.set(first);
  let at = first.length;
  for (const part of parts) out.set(part, at), (at += part.length);
  return out;
};
// A difference of 16 bits, with its sign in the lowest one. It goes round, so nothing is too far.
export const folded = (d) => ((d << 1) ^ ((d << 16) >> 31)) & 65535;
export const unfolded = (u) => (u >>> 1) ^ -(u & 1);

export function pack(bytes) {
  const head = headOf(bytes), out = [];
  let at = bytes.indexOf(10) + 1;
  const parts = head.parts.map((part) => {
    const { count: n, indices, owners } = part, q = [0, 1, 2].map((j) => Uint16Array.from({ length: n }, (_, i) => bytes[at + 2 * j * n + i] + 256 * bytes[at + (2 * j + 1) * n + i]));
    const seen = new Map(), back = new Uint8Array(2 * n), fresh = [];
    for (let i = 0; i < n; i++) {
      const key = q[0][i] * 2 ** 32 + q[1][i] * 65536 + q[2][i], ago = i - (seen.get(key) ?? -Infinity);
      seen.set(key, i);
      if (ago < 65536) (back[i] = ago & 255), (back[n + i] = ago >> 8);
      else fresh.push(i);
    }
    const m = fresh.length, places = new Uint8Array(6 * m);
    for (let j = 0; j < 3; j++) for (let k = 0, last = 0; k < m; k++) {
      const v = q[j][fresh[k]], u = folded(v - last);
      places[2 * j * m + k] = u & 255;
      places[(2 * j + 1) * m + k] = u >> 8;
      last = v;
    }
    const rest = 4 * n + 4 * indices + (owners ? 2 * n : 0), tail = bytes.slice(at + 6 * n, at + 6 * n + rest);
    // The steps of the triangles with their sign in the lowest bit.
    for (let i = 4 * n, end = i + indices; i < end; i++) {
      const d = tail[i] | (tail[i + indices] << 8) | (tail[i + 2 * indices] << 16) | (tail[i + 3 * indices] << 24), u = (d << 1) ^ (d >> 31);
      for (let k = 0; k < 4; k++) tail[i + k * indices] = u >>> (8 * k);
    }
    out.push(back, places, tail);
    at += 6 * n + rest;
    return { ...part, fresh: m };
  });
  if (at !== bytes.length) throw Error("Incomplete scene data");
  return joined({ ...head, parts }, out);
}
// The places of a part, as three numbers of 16 bits for each corner. They begin at a byte, and
// size is how many bytes they take.
export function places(bytes, at, { count: n, fresh: m }) {
  const q = new Uint16Array(3 * n), news = at + 2 * n;
  let x = 0, y = 0, z = 0;
  for (let i = 0, k = news; i < n; i++) {
    const ago = bytes[at + i] | (bytes[at + n + i] << 8);
    if (ago) {
      const from = 3 * (i - ago);
      q[3 * i] = q[from], (q[3 * i + 1] = q[from + 1]), (q[3 * i + 2] = q[from + 2]);
    } else {
      q[3 * i] = x += unfolded(bytes[k] | (bytes[k + m] << 8));
      q[3 * i + 1] = y += unfolded(bytes[k + 2 * m] | (bytes[k + 3 * m] << 8));
      q[3 * i + 2] = z += unfolded(bytes[k + 4 * m] | (bytes[k + 5 * m] << 8));
      k++;
    }
  }
  return { q, size: 2 * n + 6 * m };
}

// Beacon Hill has a form of its own: four columns of 16 bits for the corners, then three of 32
// for the triangles. Its ground, which comes first, goes as weave.js tells. A new corner there
// lies about as far beyond an edge as the one across lies before it, and only what is wrong with
// that is kept. Of all else each number is what it differs from the one before.
const guess = (a, b, c) => Math.round(0.8 * (a + b) - 0.6 * c);
export function packHill(bytes) {
  const head = headOf(bytes), { verts: n, faces: f, marks } = head, from = bytes.indexOf(10) + 1, tail = from + 8 * n, m = 3 * (f - marks.ground);
  const old = [0, 1, 2, 3].map((j) => Int16Array.from({ length: n }, (_, i) => bytes[from + 2 * j * n + i] | (bytes[from + (2 * j + 1) * n + i] << 8)));
  const links = Uint32Array.from({ length: 3 * f }, (_, i) => {
    const at = tail + 4 * (i % 3) * f + Math.floor(i / 3);
    return bytes[at] | (bytes[at + f] << 8) | (bytes[at + 2 * f] << 16) | (bytes[at + 3 * f] << 24);
  });
  const { steps, numbers, order } = weave(links.subarray(0, 3 * marks.ground)), ground = order.length, place = new Map(order.map((v, i) => [v, i])), { beside } = unweave(steps, numbers, marks.ground, ground);
  // Corners of the ground, then all others that something uses.
  for (const v of links.subarray(3 * marks.ground)) if (!place.has(v)) place.set(v, order.length), order.push(v);
  const all = order.length, corners = new Uint8Array(8 * all), braid = new Uint8Array(Math.ceil(steps.length / 3)), rest = new Uint8Array(4 * m);
  for (let j = 0; j < 4; j++) {
    const q = order.map((v) => old[j][v]);
    for (let i = 0; i < all; i++) {
      const u = folded(q[i] - expected(q, beside, i, 1, 0));
      corners[2 * j * all + i] = u & 255, corners[(2 * j + 1) * all + i] = u >> 8;
    }
  }
  steps.forEach((s, i) => (braid[Math.floor(i / 3)] += s * 5 ** (i % 3)));
  for (let i = 0, last = 0; i < m; i++) {
    const v = place.get(links[3 * marks.ground + i]), d = v - last, u = (d << 1) ^ (d >> 31);
    for (let k = 0; k < 4; k++) rest[k * m + i] = u >>> (8 * k);
    last = v;
  }
  return joined({ ...head, verts: all, woven: { ground, steps: steps.length, numbers } }, [corners, braid, rest, bytes.subarray(tail + 12 * f)]);
}
// What number i of a column is expected to be. The columns lie side by side in q, wide of them.
function expected(q, beside, i, wide, j) {
  const a = i * 3 < beside.length ? beside[3 * i] : -1;
  if (a < 0) return i ? q[(i - 1) * wide + j] : 0;
  return guess(q[a * wide + j], q[beside[3 * i + 1] * wide + j], q[beside[3 * i + 2] * wide + j]);
}
// The corners of the hill, four numbers for each, its triangles, and where they end in the file.
export function unpackHill(bytes, at, { verts: n, faces: f, marks, woven: { ground, steps: many, numbers } }) {
  const corners = new Int16Array(4 * n), index = new Uint32Array(3 * f), steps = new Uint8Array(many + 2), m = 3 * (f - marks.ground);
  for (let i = 0, from = at + 8 * n; i < many; i += 3) {
    const b = bytes[from++];
    steps[i] = b % 5, steps[i + 1] = Math.floor(b / 5) % 5, steps[i + 2] = Math.floor(b / 25);
  }
  const land = unweave(steps, numbers, marks.ground, ground);
  index.set(land.index);
  for (let j = 0; j < 4; j++) for (let i = 0, low = at + 2 * j * n; i < n; i++, low++)
    corners[4 * i + j] = unfolded(bytes[low] | (bytes[low + n] << 8)) + expected(corners, land.beside, i, 4, j);
  const from = at + 8 * n + Math.ceil(many / 3);
  for (let i = 0, last = 0, to = 3 * marks.ground; i < m; i++) {
    const u = bytes[from + i] | (bytes[from + m + i] << 8) | (bytes[from + 2 * m + i] << 16) | (bytes[from + 3 * m + i] << 24);
    index[to + i] = last = (last + unfolded(u)) | 0;
  }
  return { corners, index, end: from + 4 * m };
}

// The relief beyond the town: a grid of heights of 16 bits. Each is what it differs from the
// plane through its neighbours to the west, the south and the southwest. outland.js reads it.
export function packRelief(bytes) {
  const head = headOf(bytes), wide = head.x.length, n = wide * head.y.length, from = bytes.indexOf(10) + 1, out = new Uint8Array(2 * n);
  const q = Int32Array.from({ length: n }, (_, i) => bytes[from + i] | (bytes[from + n + i] << 8));
  for (let i = 0; i < n; i++) {
    const u = folded(q[i] - plane(q, i, wide));
    out[i] = u & 255, out[n + i] = u >> 8;
  }
  return joined({ ...head, plane: true }, [out]);
}
export const plane = (q, i, wide) => (i % wide ? q[i - 1] : 0) + (i >= wide ? q[i - wide] : 0) - (i % wide && i >= wide ? q[i - wide - 1] : 0);
export function unpackRelief(bytes, at, wide, high) {
  const n = wide * high, q = new Int16Array(n);
  for (let i = 0; i < n; i++) q[i] = unfolded(bytes[at + i] | (bytes[at + n + i] << 8)) + plane(q, i, wide);
  return q;
}

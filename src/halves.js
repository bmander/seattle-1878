// Most of the town of 1878 is gone by 1890, after the fire and all that was built since. The
// build cuts its large file in two: coast/base.bin has what stands some time from REBUILT on,
// and coast/gone.bin the rest. A visit to a later year goes without the second one.
//
// The bake counts the corners through, and fits, picking and the church go by these numbers.
// So the two make up the very meshes of the bake again, and the first half alone knows which
// numbers its corners have there.
import * as T from "three";
import { enclose } from "./chunks.js";

const text = new TextDecoder(), letters = new TextEncoder();
// Flags as lengths of runs that take turns: not, so, not, so.
const runsOf = (flags) => {
  const runs = [];
  let last = 0, from = 0;
  for (let i = 0; i <= flags.length; i++) if (i === flags.length || flags[i] !== last) runs.push(i - from), (from = i), (last = flags[i]);
  return runs;
};
// The number in the whole mesh of each corner of the first half.
function numbersOf(runs) {
  const all = new Uint32Array(runs.reduce((sum, n, i) => sum + (i % 2 ? n : 0), 0));
  for (let i = 0, at = 0, k = 0; i < runs.length; at += runs[i++]) if (i % 2) for (let j = 0; j < runs[i]; j++) all[k++] = at + j;
  return all;
}

// Whose the triangles of a file of the bake are, for each part.
export function* ownersOf(bytes) {
  const head = JSON.parse(text.decode(bytes.subarray(0, bytes.indexOf(10))));
  let at = bytes.indexOf(10) + 1;
  for (const part of head.parts) {
    const { count: n, indices: k, owners } = part, index = new Uint32Array(k), own = new Uint16Array(n), links = at + 10 * n, tail = links + 4 * k;
    for (let i = 0, now = 0; i < k; i++) index[i] = now += bytes[links + i] | (bytes[links + k + i] << 8) | (bytes[links + 2 * k + i] << 16) | (bytes[links + 3 * k + i] << 24);
    if (owners) for (let i = 0, now = 0; i < n; i++) own[i] = now += bytes[tail + i] | (bytes[tail + n + i] << 8);
    yield { part, at, index, own };
    at = tail + (owners ? 2 * n : 0);
  }
  if (at !== bytes.length) throw Error("Incomplete scene data");
}
// Cuts a file of the bake into two of the same form. late() says of an owner whether it goes to
// the first. A corner of both lies there too. The second has the numbers of the whole mesh.
export function cut(bytes, late) {
  const head = JSON.parse(text.decode(bytes.subarray(0, bytes.indexOf(10)))), halves = [{ parts: [], out: [] }, { parts: [], out: [] }];
  for (const { part, at, index, own } of ownersOf(bytes)) {
    const { count: n, indices: k } = part, stays = new Uint8Array(k / 3), used = new Uint8Array(n);
    for (let t = 0; t < k; t += 3) if (late(own[index[t]])) (stays[t / 3] = 1), (used[index[t]] = used[index[t + 1]] = used[index[t + 2]] = 1);
    const corners = runsOf(used), triangles = runsOf(stays), place = new Uint32Array(n);
    numbersOf(corners).forEach((v, i) => (place[v] = i));
    for (const [h, half] of halves.entries()) {
      const first = h === 0, mine = [], links = [];
      for (let i = 0; i < n; i++) if (!used[i] !== first) mine.push(i);
      for (let i = 0; i < k; i++) if (!stays[(i / 3) | 0] !== first) links.push(first ? place[index[i]] : index[i]);
      const m = mine.length, l = links.length, data = new Uint8Array(12 * m + 4 * l);
      for (let j = 0; j < 10; j++) for (let i = 0; i < m; i++) data[j * m + i] = bytes[at + j * n + mine[i]];
      for (let i = 0, last = 0; i < l; i++) {
        const step = links[i] - last;
        for (let j = 0; j < 4; j++) data[10 * m + j * l + i] = step >> (8 * j);
        last = links[i];
      }
      for (let i = 0, last = 0; i < m; i++) {
        const step = own[mine[i]] - last;
        for (let j = 0; j < 2; j++) data[10 * m + 4 * l + j * m + i] = step >> (8 * j);
        last = own[mine[i]];
      }
      half.parts.push({ ...part, count: m, indices: l, corners, ...(first ? {} : { triangles }) });
      half.out.push(data);
    }
  }
  return halves.map(({ parts, out }, h) => {
    const mine = head.signs.map((_, i) => late(head.signOwners?.[i] ?? 0) === (h === 0)), some = (list) => list?.filter((_, i) => mine[i]);
    const first = letters.encode(JSON.stringify({ ...head, parts, signs: some(head.signs), signOwners: some(head.signOwners) }) + "\n");
    const all = new Uint8Array(first.length + out.reduce((sum, data) => sum + data.length, 0));
    all.set(first);
    let at = first.length;
    for (const data of out) all.set(data, at), (at += data.length);
    return all;
  });
}

// The mesh of the bake from the two halves of it, whose parts are given too.
export function joined(late, gone, { corners, triangles }) {
  const geometry = new T.BufferGeometry(), from = [late.geometry, gone.geometry], numbers = numbersOf(corners);
  const weave = (runs, [one, two], size, out) => {
    // The first run is of the second half.
    for (let i = 0, at = 0, a = 0, b = 0; i < runs.length; i++) {
      const n = runs[i] * size;
      if (i % 2) out.set(one.subarray(a, (a += n)), at);
      else out.set(two.subarray(b, (b += n)), at);
      at += n;
    }
    return out;
  };
  for (const [name, { itemSize, array }] of Object.entries(late.geometry.attributes)) {
    const both = from.map((g) => g.attributes[name].array);
    geometry.setAttribute(name, new T.BufferAttribute(weave(corners, both, itemSize, new array.constructor(both[0].length + both[1].length)), itemSize));
  }
  const links = from.map((g) => g.index.array);
  links[0] = links[0].map((v) => numbers[v]);
  geometry.setIndex(new T.BufferAttribute(weave(triangles, links, 3, new Uint32Array(links[0].length + links[1].length)), 1));
  enclose(geometry);
  const mesh = new T.Mesh(geometry, late.material);
  mesh.name = late.name;
  return mesh;
}
// Lets the first half alone tell the numbers that its corners have in the whole mesh.
export const numbered = (mesh, { corners }) => ((mesh.userData.numbers = numbersOf(corners)), mesh);
export const numberOf = (mesh, corner) => mesh.userData.numbers?.[corner] ?? corner;

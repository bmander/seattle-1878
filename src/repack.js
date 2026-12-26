// The meshes of 1878 for the page. The bake writes each corner with its place in full, which the
// tools and the tests read. build.mjs packs them closer without losing a bit, and decode() in
// scene.js and hill() in beacon.js read both.
//
// Most corners lie where an earlier one lies, for each wall has its own. Such a corner is only
// how many corners ago that was. The others are what they differ from the new corner before.
const text = new TextDecoder(), letters = new TextEncoder();
const headOf = (bytes) => JSON.parse(text.decode(bytes.subarray(0, bytes.indexOf(10))));
const joined = (head, parts) => {
  const first = letters.encode(JSON.stringify(head) + "\n"), out = new Uint8Array(first.length + parts.reduce((sum, p) => sum + p.length, 0));
  out.set(first);
  let at = first.length;
  for (const part of parts) out.set(part, at), (at += part.length);
  return out;
};
// A difference of 16 bits, with its sign in the lowest one. It goes round, so nothing is too far.
const folded = (d) => ((d << 1) ^ ((d << 16) >> 31)) & 65535;
const unfolded = (u) => (u >>> 1) ^ -(u & 1);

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
    const rest = 4 * n + 4 * indices + (owners ? 2 * n : 0);
    out.push(back, places, bytes.subarray(at + 6 * n, at + 6 * n + rest));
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
// for the triangles. Here each number is what it differs from the one before.
export function packHill(bytes) {
  const head = headOf(bytes), { verts: n, faces: f } = head, from = bytes.indexOf(10) + 1, out = bytes.slice(from);
  for (let j = 0; j < 4; j++) for (let i = 0, last = 0, at = 2 * j * n; i < n; i++, at++) {
    const v = out[at] | (out[at + n] << 8), u = folded(v - last);
    out[at] = u & 255, (out[at + n] = u >> 8);
    last = v;
  }
  for (let i = 0, last = 0; i < f; i++) for (let j = 0; j < 3; j++) {
    const at = 8 * n + 4 * j * f + i, v = out[at] | (out[at + f] << 8) | (out[at + 2 * f] << 16) | (out[at + 3 * f] << 24), d = (v - last) | 0, u = (d << 1) ^ (d >> 31);
    for (let k = 0; k < 4; k++) out[at + k * f] = u >>> (8 * k);
    last = v;
  }
  return joined({ ...head, steps: true }, [out]);
}
// Makes the numbers of the hill whole again, in place.
export function corners(list) {
  for (let i = 0; i < list.length; i++) list[i] = unfolded(list[i] & 65535) + (i < 4 ? 0 : list[i - 4]);
  return list;
}
export function triangles(list) {
  for (let i = 0, last = 0; i < list.length; i++) list[i] = last = (last + unfolded(list[i])) | 0;
  return list;
}

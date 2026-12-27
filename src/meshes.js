// The files of the meshes of 1878 as numbers for the graphics card. Nothing here knows three.js or
// the page, so that the crew can do it beside the page, see crew/town.js.
import { headOf, places, unfolded, unpackHill } from "./repack.js";

// The town, a tile or the campus. File layout: metadata line, then byte planes of quantized
// positions, material, two window coordinates, ambient visibility and signed delta triangle
// indices. Parts of the town end with two planes of owners, each as its step from the one before.
export function readMeshes(bytes) {
  const meta = headOf(bytes);
  let offset = bytes.indexOf(10) + 1;
  const parts = meta.parts.map((part) => {
    const { origin, step, count: n, indices: k, name, owners } = part, packed = part.fresh === undefined ? null : places(bytes, offset, part);
    // The rest of a corner lies behind its place, which takes six bytes unless it is packed.
    const looks = offset + (packed?.size ?? 6 * n), pos = new Float32Array(3 * n), attrs = new Uint8Array(4 * n), index = new Uint32Array(k);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 3; j++) {
        const u = offset + 2 * j * n + i;
        pos[i * 3 + j] = origin[j] + (packed ? packed.q[i * 3 + j] : bytes[u] + 256 * bytes[u + n]) * step[j];
      }
      const a = pos[i * 3 + 1];
      pos[i * 3 + 1] = pos[i * 3 + 2];
      pos[i * 3 + 2] = -a;
      for (let j = 0; j < 4; j++) attrs[i * 4 + j] = bytes[looks + j * n + i];
    }
    offset = looks + 4 * n;
    for (let i = 0, now = 0; i < k; i++) {
      const j = offset + i, by = bytes[j] | (bytes[j + k] << 8) | (bytes[j + 2 * k] << 16) | (bytes[j + 3 * k] << 24);
      index[i] = now += packed ? unfolded(by) : by;
    }
    offset += 4 * k;
    let own = null;
    if (owners) {
      own = new Uint16Array(n);
      for (let i = 0, now = 0; i < n; i++) own[i] = now += bytes[offset + i] | (bytes[offset + n + i] << 8);
      offset += 2 * n;
    }
    return { name, pos, attrs, index, own, ball: ballAbout(pos) };
  });
  if (offset !== bytes.length) throw new Error("Incomplete scene data");
  return { meta, parts };
}

// Beacon Hill, as four whole numbers for each corner, and its trees.
export function readHill(data) {
  const head = headOf(data), { verts, faces, trees, woven } = head;
  let offset = data.indexOf(10) + 1;
  function planes(Type, n, stride) {
    const a = new Type(n * stride), b = new Uint8Array(a.buffer), bytes = stride * Type.BYTES_PER_ELEMENT;
    for (let k = 0; k < bytes; k++) for (let j = k; j < b.length; j += bytes) b[j] = data[offset++];
    return a;
  }
  // The build packs the file of the bake, see repack.js.
  const own = woven && unpackHill(data, offset, head), corners = own ? own.corners : planes(Int16Array, verts, 4), index = own ? own.index : planes(Uint32Array, faces, 3);
  if (own) offset = own.end;
  if (data.length !== offset + trees * 16) throw Error("Truncated Beacon Hill");
  // Whoever adds up along a triangle gets the last bit by where it begins. In both forms the ones
  // of the ground begin at their least corner, so that a height is the same for all.
  const before = (a, b) => corners[4 * a] - corners[4 * b] || corners[4 * a + 1] - corners[4 * b + 1] || corners[4 * a + 2] - corners[4 * b + 2];
  for (let i = 0; i < 3 * head.marks.ground; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2];
    if (before(b, a) < 0 && before(b, c) <= 0) (index[i] = b), (index[i + 1] = c), (index[i + 2] = a);
    else if (before(c, a) < 0) (index[i] = c), (index[i + 1] = a), (index[i + 2] = b);
  }
  return { head, corners, index, plants: new Float32Array(data.slice(offset).buffer) };
}

// The box around corners, as [least x, y, z, most x, y, z], and the sphere about its middle, as
// three.js works them out, but in a tenth of the time.
export function roomOf(p) {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (let j = 0; j < 3; j++) {
    let least = Infinity, most = -Infinity;
    for (let i = j; i < p.length; i += 3) {
      if (p[i] < least) least = p[i];
      if (p[i] > most) most = p[i];
    }
    (low[j] = least), (high[j] = most);
  }
  const [x, y, z] = low.map((v, j) => (v + high[j]) * 0.5);
  let far = 0;
  for (let i = 0; i < p.length; i += 3) {
    const a = x - p[i], b = y - p[i + 1], c = z - p[i + 2], d = a * a + b * b + c * c;
    if (d > far) far = d;
  }
  return { box: [...low, ...high], sphere: [x, y, z, Math.sqrt(far)] };
}
export const ballAbout = (p) => roomOf(p).sphere;

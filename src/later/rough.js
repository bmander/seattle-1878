// What a later house is from afar: its shell without what is too thin to be seen from there, and
// without the model of a landmark, which comes only when somebody is near or looks through a glass,
// see focus() in index.js. In the place of a model stands the plain house of its record, in the paint
// of the model. Where that would look like something else, as for a trestle, a graveyard or a great
// hotel, the large faces of the model itself do. A few, such as a pond full of logs, have nothing but thin
// parts, and keep their model. npm run build finds out which, see rough.mjs, and
// writes them to later/far.gz, with the chimneys of all models and with what one bumps into.
import { headOf, joined } from "../repack.js";
import { SURFACES } from "./styles.js";
import { raise, settle } from "./town.js";
import { PAINT, SURFACE, packService } from "./wiring.js";

// A part is left out if it is less wide than the first number in metres, a face if it is narrower than
// the second. A metre is less than two dots of a picture from FULL in index.js on.
export const THIN = [1.3, 0.6];
const LOW = 200, WIDE = 2 ** 17; // The corners lie on a lattice of 10 cm, this many metres around the middle.

// Takes what is thin out of a sink, from the corner v0 and the place i0 of the index on.
export function thin(sink, v0, i0, [size, edge] = THIN) {
  const { position: p, index } = sink, n = sink.count - v0, root = new Int32Array(n).map((_, i) => i), at = new Map();
  const find = (i) => {
    while (root[i] !== i) i = root[i] = root[root[i]];
    return i;
  };
  // A part is what hangs together by its corners.
  for (let i = 0; i < n; i++) {
    const [x, z, y] = [0, 1, 2].map((k) => Math.round(p[3 * (v0 + i) + k] * 10)), key = ((x + WIDE / 2) * 4096 * WIDE + (y + WIDE / 2) * 4096) + z + LOW * 10, first = at.get(key);
    if (first === undefined) at.set(key, i);
    else root[find(i)] = find(first);
  }
  for (let i = i0; i < sink.indices; i += 3) {
    const a = find(index[i] - v0);
    root[find(index[i + 1] - v0)] = a;
    root[find(index[i + 2] - v0)] = a;
  }
  const box = new Float32Array(6 * n).fill(-Infinity), own = new Int32Array(n).fill(-1), corner = (i, k) => p[3 * index[i] + k];
  for (let i = 0; i < n; i++) for (let k = 0, r = 6 * find(i); k < 3; k++) {
    const v = p[3 * (v0 + i) + k];
    box[r + k] = Math.max(box[r + k], v), box[r + 3 + k] = Math.max(box[r + 3 + k], -v);
  }
  let to = i0, count = v0;
  for (let i = i0; i < sink.indices; i += 3) {
    const r = 6 * find(index[i] - v0), [, middle] = [0, 1, 2].map((k) => box[r + k] + box[r + 3 + k]).sort((a, b) => a - b);
    if (middle < size) continue;
    const [a, b, c, d, e, f] = [0, 1, 2].flatMap((k) => [corner(i + 1, k) - corner(i, k), corner(i + 2, k) - corner(i, k)]);
    const area = Math.hypot(c * f - e * d, e * b - a * f, a * d - c * b), long = Math.max(Math.hypot(a, c, e), Math.hypot(b, d, f), Math.hypot(a - b, c - d, e - f));
    if (area < edge * long) continue;
    for (let k = 0; k < 3; k++) index[to + k] = index[i + k];
    to += 3;
  }
  // The corners that are left move up. None moves over one that is still to come.
  for (let i = i0; i < to; i++) own[index[i] - v0] = 0;
  for (let i = 0; i < n; i++) if (!own[i]) {
    const from = v0 + i;
    for (const [name, k] of [["position", 3], ["face", 4], ["look", 1], ["bays", 1], ["rest", 1], ["life", 1]]) sink[name].copyWithin(k * count, k * from, k * (from + 1));
    own[i] = count++;
  }
  for (let i = i0; i < to; i++) index[i] = own[index[i] - v0];
  sink.count = count, sink.indices = to;
}

// The bits of a look for the surface and the paint, those for the trim, and those that each house has for
// itself: its number and its electric light. The rest is the footing.
const ROOF = (SURFACE - 1) | ((PAINT - 1) << 8), WALL = ROOF | (31 << 16), OWN = (packService(31) | (31 << 27)) >>> 0;
const roofs = new Set(["roof", "tinroof", "tarroof", "slateroof"].map((name) => SURFACES.indexOf(name)));
const walls = new Set(["clapboard", "shingles", "scales", "boards", "brick", "ashlar", "rustic", "corrugated", "log", "castiron"].map((name) => SURFACES.indexOf(name)));
const masks = { wall: WALL, roof: ROOF };
// Whether a corner belongs to a wall or a roof, and what of its look a plain house takes over.
export const kindOf = (look) => (roofs.has(look & (SURFACE - 1)) ? "roof" : walls.has(look & (SURFACE - 1)) ? "wall" : null);
export const paintOf = (look) => look & masks[kindOf(look)];
// The look without what is the house's own.
export const common = (look) => (look & ~OWN) >>> 0;

// The plain house of a record, in the paint of its model.
export function plain(kit, e, paints) {
  const { sink } = kit, v0 = sink.count;
  raise(kit, e, false, true);
  if (paints) for (let i = v0; i < sink.count; i++) {
    const kind = kindOf(sink.look[i]), paint = paints[kind] ?? null;
    if (paint !== null) sink.look[i] = ((sink.look[i] & ~masks[kind]) | paint) >>> 0;
  }
}
// One house from afar, for shelling() in town.js. far is what unpack() gives, or null without the file.
export function stand(kit, e, far) {
  const { sink } = kit, v0 = sink.count, i0 = sink.indices, known = far?.get(e.r.id), shape = known?.shape;
  if (known?.model) raise(kit, e, false);
  else if (!shape) {
    plain(kit, e, known);
    thin(sink, v0, i0);
  } else {
    settle(kit, e);
    const n = shape.look.length, own = (kit.service | (kit.seed << 27)) >>> 0;
    while (v0 + n > sink.room) sink.grow(sink.room * 2);
    while (i0 + shape.index.length > sink.indexRoom) sink.growIndex(sink.indexRoom * 2);
    for (let i = 0; i < n; i++) {
      const to = v0 + i;
      sink.position[3 * to] = e.q.x + shape.spot[3 * i] / 10;
      sink.position[3 * to + 1] = e.floor + shape.spot[3 * i + 1] / 10;
      sink.position[3 * to + 2] = -e.q.y + shape.spot[3 * i + 2] / 10;
      for (let k = 0; k < 4; k++) sink.face[4 * to + k] = shape.face[4 * i + k] * 20;
      sink.look[to] = (shape.look[i] | own) >>> 0, sink.bays[to] = shape.bays[i], sink.rest[to] = shape.rest[i], sink.life[to] = shape.life[i] || kit.life;
    }
    for (const i of shape.index) sink.index[sink.indices++] = v0 + i;
    sink.count += n;
  }
  const { x, y } = e.q;
  return known ? { solids: known.solids, smokes: known.smokes.map(([a, b, z, ...rest]) => [x + a, y + b, e.floor + z, ...rest]) } : { solids: kit.solids, smokes: kit.smokes };
}

// The file: a line of JSON, then all numbers of one kind together, first their low bytes. `houses` has
// { id, wall, roof, solids, smokes, shape, model } for each record with a model. `model` is the name of one
// that is drawn from afar as well, and then there is no shape. A part of a shape that stands for
// other years than the house has its own `life`, and the others have 0.
const LISTS = ["x", "z", "y", "s", "t", "wide", "high", "skin", "back"];
export function pack(houses) {
  const lists = Object.fromEntries(LISTS.map((name) => [name, []])), skins = new Map();
  const head = houses.map(({ id, wall, roof, solids, smokes, shape, model }) => {
    if (!shape) return [id, wall, roof, solids, smokes, ...(model ? [0, 0, model] : [])];
    shape.look.forEach((look, i) => {
      // Each corner says what it differs from the one before, and each place of the index how long ago its corner was new.
      ["x", "z", "y"].forEach((name, k) => lists[name].push(shape.spot[3 * i + k] - (i && shape.spot[3 * (i - 1) + k])));
      ["s", "t", "wide", "high"].forEach((name, k) => lists[name].push(shape.face[4 * i + k]));
      const skin = [look, shape.bays[i], shape.rest[i], shape.life[i]].join();
      if (!skins.has(skin)) skins.set(skin, skins.size);
      lists.skin.push(skins.get(skin));
    });
    let most = -1;
    for (const i of shape.index) lists.back.push(i > most ? 0 : most - i + 1), (most = Math.max(most, i));
    return [id, wall, roof, solids, smokes, shape.look.length, shape.index.length];
  });
  const parts = LISTS.map((name) => {
    const list = Int16Array.from(lists[name]), n = list.length, out = new Uint8Array(2 * n);
    if (list.some((v, i) => v !== lists[name][i])) throw Error("Too large a number for far.gz: " + name);
    for (let i = 0; i < n; i++) out[i] = list[i] & 255, out[n + i] = list[i] >> 8;
    return out;
  });
  return joined({ houses: head, skins: [...skins.keys()].map((text) => text.split(",").map(Number)) }, parts);
}
export function unpack(data) {
  const { houses, skins } = headOf(data), corners = houses.reduce((sum, h) => sum + (h[5] ?? 0), 0), places = houses.reduce((sum, h) => sum + (h[6] ?? 0), 0), lists = {};
  let at = data.indexOf(10) + 1;
  for (const name of LISTS) {
    const n = name === "back" ? places : corners;
    if (at + 2 * n > data.length) throw Error("Incomplete shapes of the far houses");
    const from = at;
    lists[name] = Int16Array.from({ length: n }, (_, i) => data[from + i] | (data[from + n + i] << 8));
    at += 2 * n;
  }
  const far = new Map();
  let v = 0, p = 0;
  for (const [id, wall, roof, solids, smokes, n, m, model] of houses) {
    const house = { wall, roof, solids, smokes, shape: null, model: model ?? null };
    far.set(id, house);
    if (n === undefined || model) continue;
    const shape = (house.shape = { spot: new Int16Array(3 * n), face: new Int16Array(4 * n), look: new Uint32Array(n), bays: new Uint32Array(n), rest: new Uint32Array(n), life: new Uint32Array(n), index: new Uint16Array(m) }), last = [0, 0, 0];
    for (let i = 0; i < n; i++, v++) {
      ["x", "z", "y"].forEach((name, k) => (shape.spot[3 * i + k] = last[k] += lists[name][v]));
      ["s", "t", "wide", "high"].forEach((name, k) => (shape.face[4 * i + k] = lists[name][v]));
      [shape.look[i], shape.bays[i], shape.rest[i], shape.life[i]] = skins[lists.skin[v]];
    }
    for (let i = 0, most = -1; i < m; i++, p++) {
      // A new corner is the next one, and has nothing.
      const back = lists.back[p];
      if (back < 0) throw Error("A corner that is not there yet");
      shape.index[i] = back ? most - back + 1 : (most += 1);
    }
  }
  return far;
}

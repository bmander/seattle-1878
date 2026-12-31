// How much there is to each building that has a model of its own, and to the wharves, ships, walks
// and signs of 1878: the separate parts that its triangles make, each shape counted once. Two
// hundred equal pickets are one part. It takes a while, so build.mjs keeps the answer in build/.
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { beacon } from "../beacon.js";
import { landmarkNames } from "../later/landmarks/index.js";
import { survey } from "../later/layout.js";
import { Kit, Sink, raise } from "../later/town.js";
import { oldMaps } from "../survey/oldMaps.js";
import { lives } from "../lives.js";
import { headOf } from "../repack.js";
import { decode } from "../scene.js";

const open = (path) => { const data = readFileSync(path); return new Uint8Array(data[0] === 31 ? gunzipSync(data) : data); };
// Water, leaves and the stand-ins for afar, as in sightings.mjs.
const thin = (kind) => kind === 45 || (kind >= 52 && kind <= 55) || (kind >= 59 && kind <= 61);
// Fences, yards and trees are counted from the files that say which of them somebody saw.
const thing = /^(walk|wharf|street|ship|raft|sign|rails|lamp|poles|cars)\b/;
const CELL = 100; // metres

// Adds the parts of some triangles [corner, corner, corner, …] to `shapes`, by a shape, with the
// middle of the first of its kind. What hangs together by its corners, to a centimetre, is one part.
export function partsOf(p, corners, shapes = new Map()) {
  const at = new Map(), up = [];
  const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  const nodes = corners.map((c) => {
    const key = `${Math.round(100 * p[3 * c])},${Math.round(100 * p[3 * c + 1])},${Math.round(100 * p[3 * c + 2])}`;
    if (!at.has(key)) at.set(key, up.push(up.length) - 1);
    return at.get(key);
  });
  for (let i = 0; i < nodes.length; i += 3) for (const k of [1, 2]) up[root(nodes[i + k])] = root(nodes[i]);
  const boxes = new Map();
  nodes.forEach((n, i) => {
    const r = root(n), box = boxes.get(r) ?? boxes.set(r, [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]).get(r);
    for (let k = 0; k < 3; k++) {
      const v = p[3 * corners[i] + k];
      if (v < box[k]) box[k] = v;
      if (v > box[k + 3]) box[k + 3] = v;
    }
  });
  // The same however it is turned, to 5 cm.
  for (const [a, b, c, d, e, f] of boxes.values()) {
    const shape = `${Math.round(20 * Math.hypot(d - a, f - c))},${Math.round(20 * (e - b))}`;
    if (!shapes.has(shape)) shapes.set(shape, [(a + d) / 2, -(c + f) / 2]);
  }
  return shapes;
}

// { buildings: { id: parts }, things: [[x, y, parts, from, to], …] }
export function parts(records) {
  if (!landmarkNames().length) throw Error("The landmarks are missing. Bundle this with the plugin of bundle.mjs.");
  const city = JSON.parse(new TextDecoder().decode(open("public/coast/index.gz"))), found = new Map(), paint = new T.MeshBasicMaterial();
  const of = (id) => found.get(id) ?? found.set(id, new Map()).get(id);
  lives.load(city);
  const count = ({ attributes: { position, ink, owner }, index: { array: index } }) => {
    const by = new Map();
    for (let i = 0; i < index.length; i += 3) {
      const n = owner.array[index[i]];
      if (n && !(ink && thin(ink.getX(index[i]) % 64))) (by.get(n) ?? by.set(n, []).get(n)).push(index[i], index[i + 1], index[i + 2]);
    }
    for (const [n, corners] of by) partsOf(position.array, corners, of(lives.id(n)));
  };
  for (const [file, runs] of [["public/grounds.bin", city.campusOwners], ["public/coast/base.bin"], ...city.tiles.map((t) => [`public/coast/${t}.bin`])]) {
    const scene = new T.Scene(), data = open(file);
    decode(data, headOf(data), scene, paint, runs);
    scene.traverse(({ geometry: g }) => g?.attributes.owner && count(g));
  }
  // The houses of Beacon Hill are in the file of its ground.
  const { hill } = beacon(open("public/distance/beacon.gz"), new T.Scene(), "", {}, city.inventory.filter((s) => s.parts && s.district === "Beacon Hill"));
  count(hill.geometry ?? hill);
  const kit = new Kit(new Sink(1 << 15));
  for (const e of survey(records, () => -40)) if (e.r.model) for (const near of [false, true]) {
    kit.sink.reset();
    raise(kit, e, near);
    partsOf(kit.sink.position, Array.from(kit.sink.index.subarray(0, kit.sink.indices)), of(e.r.id));
  }
  const buildings = {}, things = [];
  for (const [id, shapes] of found) {
    if (!thing.test(id)) {
      if (/^[A-Z]+\d+$/.test(id)) buildings[id] = shapes.size;
      continue;
    }
    // What is long lies in several squares.
    const cells = new Map(), life = lives.span(lives.number(id)).map((v) => (Math.abs(v) < 1e5 ? v : null));
    for (const [x, y] of shapes.values()) {
      const key = `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`, cell = cells.get(key) ?? cells.set(key, [x, y, 0]).get(key);
      cell[2]++;
    }
    for (const [x, y, n] of cells.values()) things.push([Math.round(x), Math.round(y), n, ...life]);
  }
  // Trees and fences of 1878 that a photograph shows. Their dates are those of what stands there.
  const yards = JSON.parse(readFileSync("data/glover/ground_yards.json", "utf8")), fences = ["fences", "fences_south"].flatMap((f) => JSON.parse(readFileSync(`data/${f}.json`, "utf8")).fences);
  const grown = city.owners.filter((id) => /^(tree|fence)@/.test(id)).map((id) => [id, ...id.split("@")[1].split(",").map(Number)]);
  const put = (kind, x, y) => {
    const [id] = grown.filter(([id, a, b]) => id.startsWith(kind) && Math.hypot(a - x, b - y) < 5).sort((p, q) => Math.hypot(p[1] - x, p[2] - y) - Math.hypot(q[1] - x, q[2] - y))[0] ?? [];
    const [from, to] = id ? lives.span(lives.number(id)) : [1870, oldMaps.find((m) => m.id === "1888").at];
    things.push([Math.round(x), Math.round(y), 1, ...[from, to].map((v) => (Math.abs(v) < 1e5 ? +v.toFixed(2) : null))]);
  };
  for (const [, x, y] of [...yards.trees, ...yards.landmarks.flatMap((g) => g.rows)]) put("tree", x, y);
  for (const { line } of fences) put("fence", ...line[0]);
  return { buildings, things };
}

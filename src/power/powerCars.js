import * as T from "three";
import { tracks, UP } from "./powerPlan.js";
import { powerMaterial } from "./powerPaint.js";
import { make } from "./powerThings.js";
import { buildElectric } from "../streetcars/electricModel.js";
import { lines, trolleyCar } from "../later/fleet/electricCar.js";
import { model } from "../later/fleet/models.js";
import { drawing, plate } from "../machinery/workshop.js";
// The cars that stand in the house. They are those of the town, streetcars/electricModel.js,
// taken apart: all that stands fast on a car is one mesh, the wheels, the pole and its rope
// are one each, and the lettering lies on one picture for each number. Every car draws the
// same shapes. Which cars are in the house and where, the simulation says.
const { PI, abs, asin, cos, max, min, sin, exp } = Math;
const both = [-1, 1];
export const RAIL = 0.024; // straps of iron on the planks, so low that nobody trips and the doors pass over them
export const WIRE = 4.42, DOOR = 4.388; // the trolley wire over the floor, under the tie beams of the roof, and at the lintel of the doors
const DIP = 0.65; // from here to the doors it comes down
// Height of the wire over the floor. Outside it climbs to that of the street.
export const wireAt = (s) => (s > DIP ? WIRE : s > 0 ? DOOR + ((WIRE - DOOR) * s) / DIP : min(5.8, DOOR - s * 0.16));
// The first cars have small numbers and open platforms. Those of the Consolidated company
// begin with No. 22 in data/later/streetcars.json, and have closed ends.
export const kindOf = (no) => (no >= 20 ? "electric-consolidated" : "electric");
const NUMBER = "#";
const spec = (kind) => ({ ...model(kind).spec, number: NUMBER, lit: 0, gauge: tracks.gauge / 2 - 0.004 });

// Several meshes that hang in one frame made into one geometry.
function merged(list) {
  const parts = list.map(([mesh, x = 0, y = 0, z = 0]) => ({ g: mesh.geometry, at: [mesh.position.x + x, mesh.position.y + y, mesh.position.z + z] }));
  const count = parts.reduce((n, { g }) => n + g.attributes.position.count, 0), pos = new Float32Array(count * 3), normal = new Int16Array(count * 4), look = new Uint8Array(count * 4);
  let k = 0;
  for (const { g, at } of parts) {
    const p = g.attributes.position.array;
    for (let i = 0; i < p.length; i++) pos[k * 3 + i] = p[i] + at[i % 3];
    normal.set(g.attributes.normal.array, k * 4);
    look.set(g.attributes.look.array, k * 4);
    k += g.attributes.position.count;
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(pos, 3));
  g.setAttribute("normal", new T.BufferAttribute(normal, 4, true));
  g.setAttribute("look", new T.BufferAttribute(look, 4));
  g.computeBoundingSphere();
  return g;
}
// The lettering: every line of words has a row of the picture, and the plates their share of it.
const WIDE = 768;
function words(signs) {
  const rows = [], at = new Map();
  let y = 0;
  for (const { text, wide, high, ink } of signs) {
    const key = [text, wide, high, ink].join();
    if (at.has(key)) continue;
    const tall = min(72, (WIDE * high) / wide) | 0, long = min(WIDE, Math.round((tall * wide) / high));
    at.set(key, { y, tall, long });
    rows.push({ text, ink, y, tall, long });
    y += tall + 2;
  }
  const high = 2 ** Math.ceil(Math.log2(y)), pos = [], normal = [], uv = [];
  for (const { text, at: p, side = 1, face, wide, high: h, ink } of signs) {
    const cell = at.get([text, wide, h, ink].join()), g = plate(null, p, face ? [0, face, 0] : [-side, 0, 0], [0, 0, 1], wide, h).geometry;
    pos.push(...g.attributes.position.array);
    normal.push(...g.attributes.normal.array);
    const u = g.attributes.uv.array;
    for (let i = 0; i < u.length; i += 2) uv.push((u[i] * cell.long) / WIDE, 1 - (cell.y + (1 - u[i + 1]) * cell.tall) / high);
  }
  const g = new T.BufferGeometry();
  for (const [name, list, n] of [["position", pos, 3], ["normal", normal, 3], ["uv", uv, 2]]) g.setAttribute(name, new T.BufferAttribute(new Float32Array(list), n));
  g.computeBoundingSphere();
  const picture = (no) => drawing(WIDE, high, (c) => {
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (const { text, ink, y, tall, long } of rows) {
      const parts = (text === NUMBER ? String(no) : text).split("|");
      c.fillStyle = ink;
      parts.forEach((part, i) => {
        c.font = `bold ${(tall * 0.74) / parts.length}px Georgia, 'Times New Roman', serif`;
        c.fillText(part, long / 2, y + (tall * (i + 0.54)) / parts.length, long * 0.9);
      });
    }
  });
  return { g, picture };
}
// The shapes of one kind of car.
function shapes(kind) {
  const signs = [], o = spec(kind), q = lines(o);
  o.draw = (b, own, fine) => trolleyCar(b, own, fine, fine ? (s) => signs.push(s) : () => {});
  const built = buildElectric({ cars: [o] }), m = built.moving;
  while (built.detail(true));
  const fast = ["near", "platforms", "inside", "handle", "reverse", "brake", "gong", "sand", "breaker", "lamps", "manual", "pole", "lamp box"].map((name) => [m[name]]);
  const far = merged([[m.far], [m["lamp box"]]]), near = merged([...fast, [m.base]]);
  const front = merged([[m["front axle"], -o.base / 2, -q.r, 0]]), rear = merged([[m["rear axle"], o.base / 2, -q.r, 0]]), pole = merged([[m["trolley pole"]]]), rope = merged([[m.line]]);
  const glass = m.glass.geometry.clone();
  built.dispose();
  return { o, q, far, near, front, rear, pole, rope, glass, letters: words(signs), cleat: [-q.h + 0.32, 0.28, q.platform + 1.02] };
}

// The truck of such a car, and its body without one, for the shop. Both are drawn by the
// town's drawing, which begins with the truck and goes on with the sills of the body.
export function apart(kind = "electric") {
  const o = { ...spec(kind), number: "", company: "", line: "", front: "" }, sills = new Error("sills");
  const cut = (own, then) => {
    const b = make(6), box = b.box;
    b.box = function (paint, s, l, z, top) {
      if (paint === "frame" && z[0] === o.floor - 0.14) { b.box = box; if (then()) throw sills; b.count = 0; }
      return box.call(b, paint, s, l, z, top);
    };
    try { trolleyCar(b, own, true, () => {}); } catch (e) { if (e !== sills) throw e; }
    return b;
  };
  return { o, q: lines(o), truck: () => cut({ ...o, bare: false }, () => true), body: () => cut({ ...o, bare: true, open: true }, () => false) };
}

export function buildCars(kit, places) {
  const moves = new T.Group(), kinds = { electric: shapes("electric") }, slots = [], ropes = new T.Vector3(), cleat = new T.Vector3(), ahead = new T.Vector3(1, 0, 0);
  moves.name = "moves";
  kit.group.add(moves);
  const mesh = (geometry, material, parent, name) => { const m = new T.Mesh(geometry, material); m.name = name; parent.add(m); return m; };
  const pictures = new Map(), painted = (kind, no) => {
    const key = kind + no;
    if (!pictures.has(key)) pictures.set(key, powerMaterial(kit.uniforms, kinds[kind].letters.picture(no)));
    return pictures.get(key);
  };
  function slot(kind) {
    const k = (kinds[kind] ??= shapes(kind)), node = new T.Group(), lod = new T.LOD(), { base } = k.o, { r, base: [bs, , bz] } = k.q;
    lod.addLevel(mesh(k.near, kit.metal, node, "car"), 0);
    lod.addLevel(mesh(k.far, kit.metal, node, "car from afar"), 17);
    node.add(lod);
    const letters = mesh(k.letters.g, kit.metal, node, "lettering"), glass = mesh(k.glass, kit.glass, node, "panes"), axles = [mesh(k.front, kit.metal, node, "front axle"), mesh(k.rear, kit.metal, node, "rear axle")];
    glass.renderOrder = 1;
    axles.forEach((a, i) => a.position.set((i ? -1 : 1) * base / 2, r, 0));
    const pole = mesh(k.pole, kit.metal, node, "trolley pole"), rope = mesh(k.rope, kit.metal, node, "rope");
    pole.position.set(bs, bz, 0);
    moves.add(node);
    const one = { kind, k, node, letters, axles, pole, rope, no: null, seen: false, s: 0, pitch: 0.05 };
    slots.push(one);
    return one;
  }
  function find(no) {
    const kind = kindOf(no);
    let free = null;
    for (const a of slots) {
      if (a.no === no) return a;
      if (a.no === null && a.kind === kind) free = a;
    }
    const a = free ?? slot(kind);
    a.no = no;
    a.s = NaN;
    a.letters.material = painted(kind, no);
    return a;
  }
  const show = (power, time, dt) => {
    const { cars } = power.barn;
    for (const a of slots) a.seen = false;
    let running = false;
    for (const car of cars) {
      const a = find(car.no);
      const { k, node, pole, rope } = a, { r, base: [bs, , bz], pole: long } = k.q, fresh = Number.isNaN(a.s), ran = !fresh && abs(car.s - a.s) > 1e-5;
      a.seen = node.visible = true;
      a.s = car.s;
      node.position.set(car.s, UP + RAIL, -tracks.l[car.track]);
      for (const x of a.axles) x.rotation.z = -car.s / r;
      // The car nearest to the doors has its pole on the wire. The others have theirs tied down.
      let first = true;
      for (const other of cars) if (other.track === car.track && other.s < car.s) first = false;
      let to = 0.045;
      if (first || ran) { to = a.pitch; for (let i = 0; i < 4; i++) to = asin(min(0.6, max(0.02, (wireAt(car.s + bs - long * cos(to)) - RAIL - 0.055 - bz) / long))); }
      a.pitch += (to - a.pitch) * (fresh ? 1 : 1 - exp(-dt * (ran ? 30 : 3)));
      pole.rotation.z = -a.pitch;
      cleat.set(k.cleat[0], k.cleat[2], -k.cleat[1]);
      ropes.set(bs - long * cos(a.pitch), bz + long * sin(a.pitch) - 0.05, 0).sub(cleat);
      rope.position.copy(cleat);
      rope.scale.x = ropes.length();
      rope.quaternion.setFromUnitVectors(ahead, ropes.normalize());
      if (ran && !running) { running = true; places.car.set(car.s, UP + 1, -tracks.l[car.track]); }
    }
    for (const a of slots) if (!a.seen) { a.node.visible = false; a.no = null; }
    if (!running && !cars.length) places.car.set(8, UP + 1, -tracks.l[0]);
  };
  return { show, moves };
}

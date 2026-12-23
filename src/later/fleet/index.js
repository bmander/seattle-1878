// What floats and rolls, 1859 to 1893: ships, trains, street cars and wagons.
// later/fleet.json says what lies or stands where, from when to when. The models
// are drawn in the browser, each when somebody first comes within sight of it.
import * as T from "three";
import { gunzipSync, strFromU8 } from "fflate";
import { carMaterial } from "../../carModel.js";
import { lettering } from "../../drawings.js";
import { alive } from "../../time.js";
import { engineMaterial, plate, shop } from "../../workshop.js";
import { model } from "./models.js";
import { radians, setOut, waterAt } from "./place.js";

const SIGN = 170; // metres within which one can read a name
const { atan2, hypot, max, min } = Math;

async function records() {
  for (const name of ["later/fleet.gz", "later/fleet.json"]) {
    const response = await fetch(name).catch(() => null);
    if (!response?.ok) continue;
    const bytes = new Uint8Array(await response.arrayBuffer());
    // Some servers unpack a .gz on the way.
    return JSON.parse(strFromU8(bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes)).fleet;
  }
  return [];
}

// Signs with the same words are one piece.
function together(list) {
  const by = new Map();
  for (const [g, m] of list) by.set(m, [...(by.get(m) ?? []), g]);
  return [...by].map(([m, all]) => {
    if (all.length === 1) return [all[0], m];
    const g = new T.BufferGeometry();
    for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2]])
      g.setAttribute(name, new T.BufferAttribute(Float32Array.from(all.flatMap((one) => [...one.attributes[name].array])), size));
    g.computeBoundingSphere();
    return [g, m];
  });
}
// Two forms of one model, and the painted names, shared by all records that ask for it.
function maker(material, plain) {
  const shapes = new Map(), painted = new Map();
  const paint = (words, wide, high, ink) => {
    const key = [words, wide, high, ink].join();
    if (!painted.has(key)) {
      const tall = 64, map = lettering(words, min(1024, Math.round((tall * wide) / high)), tall, { ink });
      painted.set(key, engineMaterial(plain, map, 1));
    }
    return painted.get(key);
  };
  function shape(key, spec, fine) {
    const id = key + (fine ? "+" : "-");
    if (!shapes.has(id)) {
      const b = shop(), signs = [];
      const hull = spec.draw(b, spec, fine, (sign) => signs.push(sign));
      const mesh = b.mesh(material);
      shapes.set(id, { geometry: mesh.geometry, signs: fine ? together(signs.map((sign) => letter(sign, hull))) : [] });
    }
    return shapes.get(id);
  }
  function letter({ text, at, side = 1, face, wide, high, ink, u, t, h }, hull) {
    // On the side of a car, or on its end where face tells which.
    let up = [0, 0, 1], right = face ? [0, face, 0] : [-side, 0, 0];
    const by = h ?? hull;
    if (u !== undefined && by?.point) {
      // Painted on the planks: it lies as the side of the ship does.
      const p = by.point(u, t, side), q = by.point(u + wide / by.long / 2, t, side), r = by.point(u - wide / by.long / 2, t, side), v = by.point(u, t + 0.05, side);
      const unit = (a, c) => { const d = a.map((x, i) => x - c[i]), n = hypot(...d); return d.map((x) => x / n); };
      right = side > 0 ? unit(r, q) : unit(q, r);
      up = unit(v, p);
      at = [p[0], p[1] + side * 0.09, p[2]];
    }
    const mesh = plate(paint(text, wide, high, ink), at, right, up, wide, high);
    return [mesh.geometry, mesh.material];
  }
  return {
    shape,
    dispose() {
      for (const { geometry, signs } of shapes.values()) { geometry.dispose(); for (const [g] of signs) g.dispose(); }
      for (const m of painted.values()) { m.uniforms.drawn.value?.dispose(); m.dispose(); }
    },
  };
}

// height(x, y) gives the ground or the deck for wheels that have no level of their own.
export async function createFleet({ viewer, when, invalidate = () => {}, height, list }) {
  const group = new T.Group(), material = carMaterial();
  group.name = "Fleet";
  viewer?.scene?.add(group);
  const nowhere = { value: new T.Vector3(0, -900, 0) }, off = () => ({ value: 0 });
  const make = maker(material, { lamp: nowhere, fire: nowhere, lampPower: off(), firePower: off(), flicker: { value: 1 } });
  const ground = height ?? ((x, y) => viewer?.terrain?.height?.(x, y));

  // One entry for each vessel or vehicle. A train is as many as it has cars.
  const things = [];
  for (const record of list ?? await records()) {
    const add = (name, at, turn) => {
      const { key, spec } = model(name, record.spec);
      if (spec) things.push({ record, key, spec, at, turn, far: spec.far ?? max(260, spec.long * 40), near: spec.near ?? max(28, spec.long * 1.6), mesh: null, year: null, up: false });
    };
    if (record.cars) for (const car of setOut(record, (name) => model(name).spec)) add(car.name, car.at, car.turn);
    else add(record.model, record.at, radians(record.turn));
  }

  function put(thing) {
    const { record, spec, at: [x, y], turn, mesh } = thing, c = Math.cos(turn), d = Math.sin(turn), half = (spec.base ?? spec.long * 0.5) / 2;
    let z, pitch = 0;
    if (spec.floats) z = waterAt(x, y, record.lake);
    else if (Number.isFinite(record.level)) z = record.level;
    else if (Array.isArray(record.level)) {
      // A height for each point of the line.
      const near = record.line.reduce((best, p, i) => { const f = hypot(p[0] - x, p[1] - y); return f < best[0] ? [f, i] : best; }, [Infinity, 0])[1];
      z = record.level[near];
    } else {
      const a = ground(x + c * half, y + d * half), b = ground(x - c * half, y - d * half);
      if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
      z = (a + b) / 2;
      if (Math.abs(a - b) < half * 0.7) pitch = atan2(a - b, half * 2);
    }
    if (!Number.isFinite(z)) return false;
    // Models of ships begin at the stern. All others have their middle at 0.
    const back = spec.floats ? spec.long / 2 : 0;
    mesh.rotation.set(0, turn, pitch, "YZX");
    mesh.position.set(x - c * back * Math.cos(pitch), z - back * Math.sin(pitch), -(y - d * back * Math.cos(pitch)));
    return true;
  }
  const show = (thing, fine) => {
    const { mesh } = thing, { geometry, signs } = make.shape(thing.key, thing.spec, fine);
    mesh.geometry = geometry;
    thing.fine = fine;
    mesh.clear();
    for (const [g, m] of signs) mesh.add(new T.Mesh(g, m));
  };
  const eye = new T.Vector3();
  let last = null;
  // Called before each frame. It draws at most one new model in one frame, and asks
  // for the next frame as long as some are missing.
  function update(now = when?.now, camera = viewer?.camera) {
    if (typeof now !== "number") now = when?.now;
    if (!camera) return false;
    camera.getWorldPosition(eye);
    // Someone far above sees as far as someone who stands there with a glass.
    const zoom = max(1, (camera.projectionMatrix?.elements[5] ?? 1.6) / 1.6);
    let wanting = null, best = Infinity;
    for (const thing of things) {
      const { at: [x, y], far, near } = thing;
      const gone = !alive(thing.record, now), d = hypot(x - eye.x, -y - eye.z, 0) / zoom;
      if (gone || d > far) { if (thing.mesh) thing.mesh.visible = false; continue; }
      const fine = d < near * (thing.fine ? 1.15 : 1), ready = thing.mesh && thing.fine === fine;
      if (!ready && d / far < best) [wanting, best] = [[thing, fine], d / far];
      if (thing.mesh) {
        if (thing.year !== now) { thing.set = put(thing); thing.year = now; }
        thing.mesh.visible = thing.set;
        const read = d < SIGN;
        for (const sign of thing.mesh.children) sign.visible = read;
      }
    }
    if (wanting) {
      const [thing, fine] = wanting;
      if (!thing.mesh) {
        thing.mesh = new T.Mesh(undefined, material);
        thing.mesh.name = thing.record.name ?? thing.record.id;
        thing.mesh.userData.fleet = thing.record;
        group.add(thing.mesh);
        thing.set = put(thing);
        thing.year = now;
        thing.mesh.visible = thing.set;
      }
      show(thing, fine);
      invalidate();
    }
    last = now;
    return !!wanting;
  }
  return {
    group, update, things,
    get now() { return last; },
    // The ground has changed: the heights are read again.
    settle() { for (const thing of things) thing.year = null; invalidate(); },
    dispose() {
      group.removeFromParent();
      make.dispose();
      material.dispose();
      group.clear();
      things.length = 0;
    },
  };
}

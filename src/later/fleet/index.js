// What floats and rolls, 1851 to 1893: ships, trains, street cars and wagons.
// data/later/fleet.json says what lies or stands where, from when to when. The models
// are drawn in the browser, each when somebody first comes within sight of it.
import * as T from "three";
import { carMaterial } from "../../engines/carModel.js";
import { lettering } from "../../machinery/drawings.js";
import { spare } from "../../spare.js";
import { alive } from "../../time.js";
import { engineMaterial, plate, shop } from "../../machinery/workshop.js";
import { model } from "./models.js";
import { radians, setOut, waterAt } from "./place.js";

const SIGN = 170; // metres within which one can read a name
const NEAR = 0.8; // metres between the rail on record and a deck that carries it
const AWAY = 250; // metres from which a thing is drawn with the landscape
const { atan2, hypot, max, min } = Math;

async function records() {
  const response = await fetch("later/fleet.json").catch(() => null);
  return response?.ok ? (await response.json()).fleet : [];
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
  const paint = (words, wide, high, ink, bow) => {
    const key = [words, wide, high, ink, bow].join();
    if (!painted.has(key)) {
      const tall = bow ? 160 : 64, map = lettering(words, min(1024, Math.round((tall * wide) / high)), tall, { ink, bow });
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
  function letter({ text, at, side = 1, face, wide, high, ink, u, t, h, tilt, bow }, hull) {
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
    // Words that climb to the right, by radians.
    if (tilt) [right, up] = [right.map((x, i) => x * Math.cos(tilt) + up[i] * Math.sin(tilt)), up.map((x, i) => x * Math.cos(tilt) - right[i] * Math.sin(tilt))];
    const mesh = plate(paint(text, wide, high, ink, bow), at, right, up, wide, high);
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
  // Town and landscape are drawn one after the other, each with its own depths. What is
  // far off is drawn with the landscape, so that hills hide it and no far plane cuts it.
  // Its depths without colour stay with the town and hide the houses behind it.
  const far = viewer?.far && new T.Group(), blind = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide });
  if (far) { far.name = "Fleet far off"; viewer.far.add(far); }
  const nowhere = { value: new T.Vector3(0, -900, 0) }, off = () => ({ value: 0 });
  const make = maker(material, { lamp: nowhere, fire: nowhere, lampPower: off(), firePower: off(), flicker: { value: 1 } });
  const ground = height ?? ((x, y) => viewer?.terrain?.height?.(x, y));

  // One entry for each vessel or vehicle. A train is as many as it has cars.
  const things = [];
  for (const record of list ?? await records()) {
    const add = (name, at, turn, level, rise = 0) => {
      const { key, spec } = model(name, record.spec);
      if (spec) things.push({ record, key, spec, at, turn, level, rise, reach: spec.far ?? max(260, spec.long * 40), near: spec.near ?? max(28, spec.long * 1.6), mesh: null, year: null, up: false });
    };
    if (record.cars) for (const car of setOut(record, (name) => model(name).spec)) add(car.name, car.at, car.turn, car.level, car.rise);
    else add(record.model, record.at, radians(record.turn));
  }

  // Things that somebody else moves. own() tells where one is now, as { x, y, z, yaw, pitch },
  // or null while it is not there or its mover draws it.
  function join(list) {
    for (const { record, key, spec, own } of list)
      things.push({ record, key, spec, own, at: [0, 0], turn: 0, reach: spec.far, near: spec.near, mesh: null, year: null, up: false });
  }
  function follow({ mesh, there, spot: { x, y, z, yaw, pitch } }) {
    mesh.rotation.set(0, yaw, pitch, "YZX");
    mesh.position.set(x, z, -y);
    there?.position.copy(mesh.position);
    there?.rotation.copy(mesh.rotation);
    return true;
  }
  function put(thing) {
    if (thing.own) return follow(thing);
    const { record, spec, at: [x, y], turn, level, mesh } = thing, c = Math.cos(turn), d = Math.sin(turn), half = (spec.base ?? spec.long * 0.5) / 2;
    let z, pitch = 0;
    if (spec.floats) z = waterAt(x, y, record.lake);
    else {
      const a = ground(x + c * half, y + d * half), b = ground(x - c * half, y - d * half);
      const there = Number.isFinite(a) && Number.isFinite(b);
      // Rails in a deck or a street lie flush with it. Others lie at their own level.
      if (there && !(Number.isFinite(level) && max(Math.abs(a - level), Math.abs(b - level)) > NEAR)) {
        z = (a + b) / 2;
        if (Math.abs(a - b) < half * 0.7) pitch = atan2(a - b, half * 2);
      } else {
        z = level;
        pitch = atan2(thing.rise, half * 2);
      }
    }
    if (!Number.isFinite(z)) return false;
    // Models of ships begin at the stern. All others have their middle at 0.
    const back = spec.floats ? spec.long / 2 : 0;
    mesh.rotation.set(0, turn, pitch, "YZX");
    mesh.position.set(x - c * back * Math.cos(pitch), z - back * Math.sin(pitch), -(y - d * back * Math.cos(pitch)));
    thing.there?.position.copy(mesh.position);
    thing.there?.rotation.copy(mesh.rotation);
    return true;
  }
  const show = (thing, fine) => {
    const { mesh, there } = thing, { geometry, signs } = make.shape(thing.key, thing.spec, fine);
    mesh.geometry = geometry;
    if (there) there.geometry = geometry;
    thing.fine = fine;
    for (const sign of thing.signs ?? []) sign.removeFromParent();
    thing.signs = signs.map(([g, m]) => new T.Mesh(g, m));
  };
  function place(thing, away, read) {
    const { mesh, there } = thing, seen = away ? there : mesh;
    mesh.visible = thing.set;
    mesh.material = away ? blind : material;
    mesh.renderOrder = away ? -9 : 0;
    if (there) there.visible = away && thing.set;
    for (const sign of thing.signs) {
      if (sign.parent !== seen) seen.add(sign);
      sign.visible = read;
    }
  }
  const eye = new T.Vector3();
  let last = null, missing = true, sight = null;
  // Called before each frame. It puts all things in their places. A model that is missing is
  // drawn in the time between the frames, the one that looks largest first.
  function update(now, camera) {
    if (typeof now !== "number") now = when?.now;
    sight = camera ?? viewer?.camera;
    missing = !!look(now, sight);
    if (missing) spare.wake();
    last = now;
    return missing;
  }
  const quit = spare.add({
    waiting: () => missing && !!sight,
    soon: () => true,
    work() {
      const next = look(last, sight);
      if (next) draw(...next);
      missing = !!look(last, sight);
      if (next) spare.show(invalidate, !missing);
    },
  });
  // The model that is wanted most, and whether from near by, or null.
  function look(now, camera) {
    if (!camera) return null;
    camera.getWorldPosition(eye);
    // Someone far above sees as far as someone who stands there with a glass.
    const zoom = max(1, (camera.projectionMatrix?.elements[5] ?? 1.6) / 1.6);
    // In the open country both share one range of depth already.
    const apart = far && camera.far < 1e5;
    let wanting = null, best = Infinity;
    for (const thing of things) {
      const { reach, near } = thing;
      if (thing.own) {
        const spot = thing.own();
        // The one that moves writes its place anew.
        if (spot !== thing.spot) thing.year = null;
        thing.spot = spot;
        if (spot) thing.at = [spot.x, spot.y];
      }
      const [x, y] = thing.at, gone = thing.own ? !thing.spot : !alive(thing.record, now), off = hypot(x - eye.x, -y - eye.z, eye.y + 50), d = off / zoom;
      if (gone || d > reach) {
        if (thing.mesh) thing.mesh.visible = false;
        if (thing.there) thing.there.visible = false;
        continue;
      }
      const fine = d < near * (thing.fine ? 1.15 : 1), ready = thing.mesh && thing.fine === fine;
      if (!ready && d / reach < best) [wanting, best] = [[thing, fine], d / reach];
      if (thing.mesh) {
        if (thing.year !== now) { thing.set = put(thing); thing.year = now; }
        place(thing, apart && off > AWAY, d < SIGN);
      }
    }
    return wanting;
  }
  // The next look() puts it in its place.
  function draw(thing, fine) {
    if (!thing.mesh) {
      thing.mesh = new T.Mesh(undefined, material);
      thing.mesh.name = thing.record.name ?? thing.record.id;
      thing.mesh.userData.fleet = thing.record;
      group.add(thing.mesh);
      if (far) far.add(thing.there = new T.Mesh(undefined, material));
      thing.year = null;
    }
    show(thing, fine);
  }
  return {
    group, update, things, join,
    get now() { return last; },
    // Whether all that shows from here is there.
    get settled() { return !missing; },
    // The ground has changed: the heights are read again.
    settle() { for (const thing of things) thing.year = null; invalidate(); },
    dispose() {
      quit();
      group.removeFromParent();
      far?.removeFromParent();
      blind.dispose();
      make.dispose();
      material.dispose();
      group.clear();
      far?.clear();
      things.length = 0;
    },
  };
}

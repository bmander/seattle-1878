// What floats and rolls, 1851 to 1893: ships, trains, street cars and wagons.
// data/later/fleet.json says what lies or stands where, from when to when. The models
// are drawn in the browser, each when somebody first comes within sight of it.
import * as T from "three";
import { carMaterial } from "../../engines/carModel.js";
import { lettering } from "../../machinery/drawings.js";
import { spare } from "../../spare.js";
import { dateAt } from "../../burning.js";
import { alive } from "../../time.js";
import { engineMaterial, plate } from "../../machinery/workshop.js";
import { crew } from "../../crew.js";
import { model } from "./models.js";
import { aground } from "../../afloat.js";
import { sea } from "../../tide.js";
import { TIDE, radians, setOut, waterAt } from "./place.js";

const SIGN = 170; // metres within which one can read a name
const NEAR = 0.8; // metres between the rail on record and a deck that carries it
const AWAY = 250; // metres from which a thing is drawn with the landscape
const { atan2, hypot, max, min } = Math;

export async function records() {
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
// Two forms of one model, and the painted names, shared by all records that ask for it. The crew
// draws them, see src/crew/fleet.js.
function maker(material, plain) {
  const shapes = new Map(), painted = new Map();
  const paint = (words, wide, high, ink, bow, caps) => {
    const key = [words, wide, high, ink, bow, caps].join();
    if (!painted.has(key)) {
      const tall = bow ? 160 : 64, map = lettering(words, min(1024, Math.round((tall * wide) / high)), tall, { ink, bow, caps });
      painted.set(key, engineMaterial(plain, map, 1));
    }
    return painted.get(key);
  };
  const idOf = ({ key }, fine) => key + (fine ? "+" : "-");
  function finish({ position, normal, look, sphere: [x, y, z, r], signs }) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(position, 3));
    g.setAttribute("normal", new T.BufferAttribute(normal, 4, true));
    g.setAttribute("look", new T.BufferAttribute(look, 4));
    g.boundingSphere = new T.Sphere(new T.Vector3(x, y, z), r);
    return { geometry: g, signs: together(signs.map(({ text, wide, high, ink, bow, caps, at, right, up }) => {
      const mesh = plate(paint(text, wide, high, ink, bow, caps), at, right, up, wide, high);
      return [mesh.geometry, mesh.material];
    })) };
  }
  // Orders a form. then() is called when it is there. One that fails is not asked for again.
  function order(thing, fine, rank, then) {
    const id = idOf(thing, fine), { name, more } = thing;
    shapes.set(id, null);
    crew.call("fleet.draw", { name, more, fine }, { rank }).then((made) => {
      if (gone) return;
      shapes.set(id, finish(made));
      then();
    }).catch((error) => gone || (console.error("The model of " + name, error), shapes.set(id, false), then()));
  }
  let gone = false;
  return {
    // The form if it is there, null while it is on its way, false if it failed, or undefined.
    shape: (thing, fine) => shapes.get(idOf(thing, fine)),
    order,
    dispose() {
      gone = true;
      for (const { geometry, signs } of [...shapes.values()].filter(Boolean)) { geometry.dispose(); for (const [g] of signs) g.dispose(); }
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
      if (spec) things.push({ record, name, more: record.spec, key, spec, at, turn, level, rise, reach: spec.far ?? max(260, spec.long * 40), near: spec.near ?? max(28, spec.long * 1.6), mesh: null, year: null, up: false });
    };
    if (record.cars) for (const car of setOut(record, (name) => model(name).spec)) add(car.name, car.at, car.turn, car.level, car.rise);
    else add(record.model, record.at, radians(record.turn));
  }

  // Things that somebody else moves. own() tells where one is now, as { x, y, z, yaw, pitch },
  // or null while it is not there or its mover draws it. name and more are those of model(). Any
  // thing can also be away for a while: somebody else draws it, or its train has gone.
  function join(list) {
    for (const { record, name, more, key, spec, own } of list)
      things.push({ record, name, more, key, spec, own, at: [0, 0], turn: 0, reach: spec.far, near: spec.near, mesh: null, year: null, up: false });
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
    if (spec.floats) {
      z = waterAt(x, y, record.lake);
      // On the bay it goes with the tide, and sits on the ground when that falls dry.
      if (z === TIDE) z = max(sea.level, min(TIDE, aground(viewer?.terrain?.outland?.bed, x, y, spec.draft)));
    }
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
    const { mesh, there } = thing, { geometry, signs } = make.shape(thing, fine);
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
  let last = null, sight = null, next = { missing: true }, coming = 0;
  // Called before each frame. It puts all things in their places. The crew draws the models that
  // are missing, those first that look largest, and each joins the scene in spare time.
  function update(now, camera) {
    if (typeof now !== "number") now = when?.now;
    sight = camera ?? viewer?.camera;
    next = look(now, sight);
    if (next.drawn || next.order) spare.wake();
    last = now;
    return next.missing;
  }
  const quit = spare.add({
    waiting: () => !!sight && !!(next.drawn || (next.order && coming < 2 * crew.hands)),
    soon: () => true,
    work() {
      next = look(last, sight);
      if (next.drawn) {
        draw(...next.drawn);
        next = look(last, sight);
        spare.show(invalidate, !next.missing);
      } else if (next.order) {
        coming++;
        make.order(...next.order, () => {
          coming--;
          next = look(last, sight);
          spare.wake();
        });
        next = look(last, sight);
      }
    },
  });
  // Of the models that are missing the one that is wanted most of those that are drawn, and of those
  // to be ordered, each with whether it is for near by.
  function look(now, camera) {
    if (!camera) return { missing: true };
    camera.getWorldPosition(eye);
    // Someone far above sees as far as someone who stands there with a glass.
    const zoom = max(1, (camera.projectionMatrix?.elements[5] ?? 1.6) / 1.6);
    // In the open country both share one range of depth already.
    const apart = far && camera.far < 1e5;
    const found = { missing: false, drawn: null, order: null }, best = { drawn: Infinity, order: Infinity };
    for (const thing of things) {
      const { reach, near } = thing;
      if (thing.own) {
        const spot = thing.own();
        // The one that moves writes its place anew.
        if (spot !== thing.spot) thing.year = null;
        thing.spot = spot;
        if (spot) thing.at = [spot.x, spot.y];
      }
      const [x, y] = thing.at, gone = thing.away || (thing.own ? !thing.spot : !alive(thing.record, dateAt(x, y, now, !!thing.spec.floats))), off = hypot(x - eye.x, -y - eye.z, eye.y + 50), d = off / zoom;
      if (gone || d > reach) {
        if (thing.mesh) thing.mesh.visible = false;
        if (thing.there) thing.there.visible = false;
        continue;
      }
      const fine = d < near * (thing.fine ? 1.15 : 1), ready = thing.mesh && thing.fine === fine;
      if (!ready) {
        const shape = make.shape(thing, fine), what = shape ? "drawn" : "order";
        // What the crew could not draw is missed no more, see order().
        found.missing ||= shape !== false;
        if (shape !== null && shape !== false && d / reach < best[what]) (found[what] = what === "order" ? [thing, fine, (1000 * d) / reach] : [thing, fine]), (best[what] = d / reach);
      }
      if (thing.mesh) {
        if (thing.year !== now || (thing.spec.floats && Math.abs(thing.tide - sea.level) > 0.004)) { thing.set = put(thing); thing.year = now; thing.tide = sea.level; }
        place(thing, apart && off > AWAY, d < SIGN);
      }
    }
    return found;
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
    get settled() { return !next.missing; },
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

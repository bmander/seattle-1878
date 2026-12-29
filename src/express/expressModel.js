import * as T from "three";
import { assembled } from "../engines/engineModel.js";
import { setOnLine } from "../engines/trains.js";
import { dial, needle } from "../machinery/drawings.js";
import { engineMaterial, glowMaterial, plate, shop } from "../machinery/workshop.js";
import { carried, FLAME } from "../piledriver/driverFixtures.js";
import { things } from "./expressControls.js";
import * as P from "./expressParts.js";
import { spec } from "./expressPlan.js";
// The engine that one drives, bolt by bolt. Most of her is drawn by engines/engineModel.js, as those of 1878
// are. Here are the parts that are her own, see expressParts.js, and the box around every thing by which a
// hand finds it. Her tender and her cars stay with the fleet.

const three = ([s, l, z]) => new T.Vector3(s, z, -l);
const { look: { gauge: K, floor: F, back: BH, half: W, boiler: [C, R, FRONT], door, cab }, stroke, drivers } = spec;

export function expressModel(scene) {
  const group = new T.Group(), hold = new T.Group(), grabs = [], blocks = [], homes = {}, hands = {}, leaders = [];
  let made = null, metal = null, hot = null, valve, cock, needleOf, cap, flame, turned = 0, knob = 0;
  group.name = "Engine of the Northern Pacific";
  group.visible = false;
  hold.rotation.order = "YZX";
  scene.add(group, hold);
  function grab(name, node, at, size, { skin = node.isMesh ? node : null, shape = skin, local = false } = {}) {
    const own = skin?.material, box = new T.Mesh(new T.BoxGeometry(size[0], size[2], size[1]), metal);
    box.position.copy(three(at));
    if (!local) box.position.sub(node.position);
    box.visible = false;
    box.name = name;
    box.userData = { shape: shape ?? box, light: skin && ((on) => { skin.material = on ? hot : own; }) };
    node.add(box);
    grabs.push(box);
    return box;
  }
  const put = (b, to = made.group) => { const mesh = b.mesh(metal, "express"); to.add(mesh); return mesh; };

  // Part by part, one with every next(). The town can go on meanwhile.
  function* build() {
    made = yield* assembled({ ...spec, front: 0, limits: [0, 1] });
    yield;
    const { group: her, moving, hot: warm } = made;
    hot = warm;
    metal = moving.body.material;
    group.add(her);
    while (made.detail(true)) yield;
    put(P.outside());
    yield;
    put(P.within());
    for (const s of spec.look.lead) leaders.push(put(P.leader(s)));
    valve = put(P.handle());
    cock = put(P.turncock());
    needleOf = put(P.airHand());
    cap = put(P.cap());
    const { uniforms } = metal, face = 0.076;
    her.add(plate(engineMaterial(uniforms, dial(LINE), 0.6), [P.AIR[0] - 0.012, P.AIR[1], P.AIR[2]], [0, -1, 0], [0, 0, 1], 2 * face, 2 * face));
    yield;
    // What the engines of 1878 have as well, by the names that it has here.
    const names = new Map(things.map((q) => [q.grab ?? q.id, q.id]));
    for (const box of made.grabs) {
      const id = names.get(box.name), { parent } = box, { width, height, depth } = box.geometry.parameters;
      if (!id || id === "coal") continue;
      box.name = id;
      const skin = parent.isMesh ? parent : null, own = skin?.material;
      let shape = skin;
      if (id === "gauge") { shape = new T.Mesh(new T.CylinderGeometry(0.135, 0.135, 0.06, 32).rotateZ(Math.PI / 2), metal); shape.position.copy(box.position); }
      else if (!skin) { shape = new T.Mesh(new T.BoxGeometry(width * 0.8, height * 0.9, depth * 0.7), metal); shape.position.copy(box.position); }
      if (!skin) { shape.visible = false; parent.add(shape); }
      box.userData = { shape, light: skin && ((on) => { skin.material = on ? hot : own; }) };
      grabs.push(box);
    }
    // A finger on a wheel or a tap wants more room than the thing takes up.
    grab("valve", valve, [P.VALVE[0] - 0.12, P.VALVE[1], P.VALVE[2]], [0.34, 0.2, 0.2]);
    grab("pump", cock, P.TURNCOCK, [0.1, 0.12, 0.12]);
    const ring = new T.Mesh(new T.CylinderGeometry(0.092, 0.092, 0.05, 28).rotateZ(Math.PI / 2), metal);
    ring.position.copy(three(P.AIR));
    ring.visible = false;
    her.add(ring);
    grab("air", her, P.AIR, [0.09, 0.2, 0.2], { shape: ring });
    grab("cap", cap, [P.HOOK[0], P.HOOK[1] - 0.04, P.HOOK[2] - 0.04], [0.26, 0.3, 0.2]);
    const step = new T.Mesh(new T.BoxGeometry(0.42, 0.03, 0.22), metal);
    for (const side of [-1, 1]) {
      const plank = step.clone();
      plank.position.copy(three([(door[0] + door[1]) / 2, side * (W + 0.04), 0.73]));
      plank.visible = false;
      her.add(plank);
      grab("down", her, [(door[0] + door[1]) / 2, side * (W + 0.02), F - 0.35], [0.5, 0.3, 0.9], { shape: plank });
    }
    yield;
    // The four cups. Two sit on the guides, and two go round with the rods.
    const r = drivers / K, back = spec.look.cylinder / K - stroke / K / 2 - 0.09, guide = back - stroke / K - 0.06, gear = moving.cylinders.parent;
    for (const [i, side, onRod] of [[0, -1, 0], [1, -1, 1], [2, 1, 1], [3, 1, 0]]) {
      const node = onRod ? moving["main" + side] : gear, spot = onRod ? [0, side * 0.72, 0.07] : [guide, side * 0.75, r + 0.11];
      const cup = put(P.cup(spot), node);
      const box = new T.Mesh(new T.BoxGeometry(0.15, 0.2, 0.15), metal);
      box.position.set(0, 0.05, 0);
      box.name = "cup" + i;
      box.visible = false;
      box.userData = { shape: cup, light: (on) => { cup.material = on ? hot : metal; } };
      cup.add(box);
      grabs.push(box);
    }
    // What one takes along, where it lies, and in the hand.
    homes.wood = put(P.woodHere());
    homes.oil = put(P.canHere());
    homes.coal = put(P.shovel());
    homes.match = put(P.tinHere());
    const heap = put(P.heap()), { WOOD, COAL, CAN, TIN } = P, mid = ([a, b]) => (a + b) / 2;
    grab("wood", homes.wood, [mid(WOOD.s), mid(WOOD.l), F + 0.1], [0.46, 0.54, 0.34]);
    grab("coal", heap, COAL, [0.75, 1.5, 0.95]);
    grab("coal", homes.coal, [-0.1, -0.46, 2.15], [0.7, 0.3, 0.6]);
    grab("oil", homes.oil, [CAN[0], CAN[1], CAN[2] + 0.1], [0.16, 0.16, 0.24]);
    grab("match", homes.match, [TIN[0], TIN[1], TIN[2] + 0.05], [0.12, 0.14, 0.14]);
    for (const id of ["wood", "coal", "match", "oil"]) { hands[id] = put(carried[id](), hold); hands[id].visible = false; }
    const wick = shop();
    wick.turned("white", FLAME, [FLAME[0], FLAME[1], FLAME[2] + 0.035], [[0, 0.002], [0.3, 0.007], [0.7, 0.004], [1, 0.0005]], 8);
    flame = wick.mesh(glowMaterial([1.0, 0.62, 0.22], 2.4));
    flame.geometry.setAttribute("uv", new T.BufferAttribute(new Float32Array(flame.geometry.attributes.position.count * 2).fill(0.5), 2));
    hands.match.add(flame);
    // What hides the things behind it from the hand.
    const block = ([s0, s1], [l0, l1], [z0, z1]) => { const mesh = new T.Mesh(new T.BoxGeometry(s1 - s0, z1 - z0, l1 - l0), metal); mesh.position.copy(three([(s0 + s1) / 2, (l0 + l1) / 2, (z0 + z1) / 2])); mesh.visible = false; her.add(mesh); blocks.push(mesh); };
    block([BH + 0.02, FRONT + 1], [-R, R], [F - 0.4, C + R]);
    for (const l of [[-W, -W + 0.04], [W - 0.04, W]]) { block([door[1] + 0.05, cab[1]], l, [F - 0.05, F + 0.95]); block([cab[1] - 0.02, cab[1]], l[0] < 0 ? [-W, -R] : [R, W], [F, F + 1.2]); }
    block([cab[0], cab[1]], [-W, W], [F - 0.08, F - 0.06]);
    her.updateMatrixWorld(true);
  }
  const work = build();
  let ready = false;
  const eye = new T.Vector3(), way = new T.Vector3(), forward = new T.Vector3(), lamp = new T.Vector3();
  return {
    group, grabs, blocks,
    get ready() { return ready; },
    get engine() { return made?.group; },
    get places() { return made?.places; },
    // Draws the next part. When there is none left the engine is whole.
    grow() { if (!ready && work.next().done) ready = true; return !ready; },
    // The nearest point of a thing from an eye in the town, in there by a share, or null.
    nearest(name, eye, share = 1) {
      let best = null, least = Infinity;
      for (const g of grabs) if (g.name === name) {
        const { width: w, height: h, depth: d } = g.geometry.parameters, p = g.worldToLocal(eye.clone()), half = way.set(w, h, d).multiplyScalar(share / 2);
        p.clamp(half.clone().negate(), half);
        const at = g.localToWorld(p), far = at.distanceTo(eye);
        if (far < least) { least = far; best = at; }
      }
      return best;
    },
    // What the guide draws its line round.
    shape(name, eye) {
      let best = null, least = Infinity;
      for (const g of grabs) if (g.name === name) { const d = g.getWorldPosition(new T.Vector3()).distanceTo(eye); if (d < least) { least = d; best = g.userData.shape; } }
      return best;
    },
    // What somebody has in the hands, before an eye that looks this way.
    carry(what, eye, yaw, pitch) {
      for (const id in homes) homes[id].visible = id !== what;
      for (const id in hands) hands[id].visible = id === what;
      hold.visible = !!what;
      if (!what) return;
      hold.position.copy(eye);
      hold.rotation.set(0, yaw, pitch);
      hold.updateMatrixWorld(true);
    },
    // On her road, with everything as the works have it. dt is the time since the last picture.
    show(d, clock, dt) {
      const { ctl, air } = d;
      setOnLine(made.group, d.line, d.s - spec.length, made.pivots);
      if (d.wrecked === "track") made.group.rotation.x = 0.13 * Math.sign(d.line.curve(d.s) || 1);
      // The wheel in the cab is that of the hand brake here. The air goes by its own handle.
      made.show(Object.create(d, { ctl: { value: { ...ctl, brake: ctl.hand } } }), clock, dt);
      for (const w of leaders) w.rotation.z = -d.s / P.SMALL;
      const ease = 1 - Math.exp(-dt * 14);
      valve.rotation.y = turned += (0.7 - 1.7 * ctl.valve - turned) * ease;
      cock.rotation.x = knob += (ctl.pump * 7 - knob) * ease;
      needleOf.rotation.x = needle(air.pipe);
      cap.visible = !d.fireman;
      flame.material.uniforms.time.value = clock;
      group.updateMatrixWorld(true);
    },
    // An eye over a place on her, or beside her, so high above the rail.
    eye: ([s, l], high) => eye.set(s, high, -l).applyMatrix4(made.group.matrixWorld),
    // From where the headlamp shines, and which way.
    get beam() { return [lamp.copy(made.places.headlamp).applyMatrix4(made.group.matrixWorld), forward.set(1, -0.06, 0).transformDirection(made.group.matrixWorld)]; },
    get turn() { return made.group.rotation.y; },
  };
}
const LINE = 70; // pounds, where the red begins on the gauge for the air

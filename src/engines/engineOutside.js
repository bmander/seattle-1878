import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { coarsely, engineMaterial, glowMaterial, shop } from "../machinery/workshop.js";
import { body, cabLines, measures } from "./engineBody.js";
import { gear } from "./engineGear.js";
import { wrap } from "../maths.js";
// What one sees of an engine from the next street, with its light: the body, the wheels and rods,
// and the bell. engineModel.js puts the cab and all small things to it. Until somebody comes near
// there is only distant(): the same drawn with a coarse hand, and in as few pieces as can be. The road
// engines of the later years have no need of it. From afar the fleet draws them, see src/rails/later.js.
const { PI, sin, cos, max } = Math;

export function* outside(spec) {
  const e = measures(spec), { look, bh } = e;
  const uniforms = {
    lamp: { value: new T.Vector3() }, fire: { value: new T.Vector3() },
    lampPower: { value: 0.12 }, firePower: { value: 0 }, flicker: { value: 1 },
  };
  const metal = engineMaterial(uniforms), group = new T.Group(), moving = {};
  group.name = spec.name;
  group.rotation.order = "YZX";
  const add = (sh, name, parent = group) => {
    const mesh = sh.mesh(metal, name);
    // Parts of a truck keep their place when the truck turns under the engine.
    if (parent !== group) mesh.position.sub(parent.position);
    parent.add(mesh);
    return (moving[name] = mesh);
  };
  const pivot = (s, parent = group) => {
    const node = new T.Group();
    node.position.set(s, 0, 0);
    parent.add(node);
    return node;
  };
  add(yield* body(e), "body");
  yield;
  const middle = look.truck ? (look.truck[0] + look.truck[1]) / 2 : 0;
  const drive = e.bogie ? pivot(look.axles[1]) : group, bogie = e.bogie ? pivot(middle) : null;
  // The running gear is drawn for the narrow gauge. On a wider one all of it is as many times larger.
  const { k } = e, wheels = k === 1 ? e : measures(shrunk(spec, k)), under = k === 1 ? drive : pivot(0);
  under.scale.setScalar(k);
  // On a stiff engine the truck behind and the wheels before turn under the frame.
  const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
  const trail = bogie ?? (look.truck ? pivot(middle / k, under) : null), guide = look.guides ? pivot(mean(look.guides) / k, under) : null;
  const turn = yield* gear(wheels, add, under, trail, guide);
  yield;
  // The bell swings in its yoke.
  const { s: bs, z: bz, size } = e.bell, big = (x) => x * size;
  const sh = shop([bs, 0, bz]);
  sh.rod("iron", [bs, -big(0.2), bz], [bs, big(0.2), bz], big(0.016)).block("iron", [bs - big(0.03), bs + big(0.03)], [-big(0.05), big(0.05)], [bz - big(0.04), bz + big(0.03)], 0.008);
  sh.turned("brass", [bs, 0, bz - big(0.02)], [bs, 0, bz - big(0.27)], [[0, 0], [0, 0.022], [0.06, 0.05], [0.14, 0.074], [0.3, 0.086], [0.55, 0.097], [0.75, 0.115], [0.9, 0.142], [0.97, 0.156], [1, 0.156], [1, 0.14], [0.8, 0.108], [0.4, 0.082], [0.1, 0.05]].map(([k, r]) => [k, big(r)]), 32);
  sh.rod("iron", [bs, 0, bz - big(0.08)], [bs, 0, bz - big(0.26)], big(0.008)).ball("iron", [bs, 0, bz - big(0.26)], big(0.024), 8);
  // A wheel at its side for the cord.
  sh.ring("iron", [bs, big(0.245), bz], [0, 1, 0], big(0.085), big(0.009), 24, 6);
  for (let i = 0; i < 4; i++) sh.rod("iron", [bs, big(0.245), bz], [bs + big(0.085) * cos(i * PI / 2), big(0.245), bz + big(0.085) * sin(i * PI / 2)], big(0.007));
  sh.rod("iron", [bs, big(0.19), bz], [bs, big(0.25), bz], big(0.014));
  const bell = add(sh, "bell");

  // --- Things that give light. ---
  const { doorZ, doorW, doorH, lamp } = cabLines(e), lampAt = e.lamp.s + e.lamp.long / 2;
  const fireLight = glowMaterial([1.6, 0.42, 0.06]), lens = glowMaterial([1.5, 1.05, 0.5]);
  const firelit = new T.Mesh(oval(bh - 0.014, doorW * 1.02, doorZ, doorH * 1.02), fireLight);
  const headlight = new T.Mesh(oval(lampAt + 0.036, e.lamp.r, e.lamp.mid, e.lamp.r), lens);
  group.add(firelit, headlight);
  const lampPoint = new T.Vector3(lamp[0] - 0.05, lamp[2] + 0.03, -lamp[1]), firePoint = new T.Vector3(bh - 0.16, doorZ + 0.05, 0);
  const trucks = [[e.bogie ? drive : null, look.axles[1]], [trail, middle], [guide, look.guides && mean(look.guides)]].filter(([node]) => node);
  return {
    e, uniforms, metal, group, moving, add, wheels, under, trail, turn, bell,
    // The two points that the engine turns on.
    pivots: e.bogie ? [look.axles[1], middle] : e.road && trail ? [mean(look.axles), middle] : look.guides?.length > 1 ? [mean(look.guides), mean(look.axles)] : [look.axles[0] - 0.05, look.axles.at(-1) + 0.05],
    // All that turns under her, each with how far from her rear it stands. follow() sets them on a line
    // when she herself stands there, see setOnLine() in trains.js. A pair of guiding wheels also swings aside.
    trucks,
    follow(line, rear) {
      const { position: { x, z }, rotation: { y: yaw } } = group;
      for (const [node, s] of trucks) {
        const [a, b] = line.at(rear + s);
        node.rotation.y = wrap(line.heading(rear + s, 1) - yaw);
        if (node === guide) node.position.z = ((a - x) * sin(yaw) - (b + z) * cos(yaw)) / k;
      }
    },
    // The fire shows when its door is open, and under the pan. wide is how far it is open.
    light({ ctl, fire, beat, theta }, time, wide) {
      const { glow } = fire, pulse = 1 + 0.5 * beat * max(0, sin(theta * 4));
      fireLight.uniforms.power.value = max(0.02, glow * 1.25 * pulse);
      fireLight.uniforms.time.value = lens.uniforms.time.value = time;
      lens.uniforms.power.value = ctl.lamp ? 1.5 : 0.02;
      uniforms.flicker.value = 0.94 + 0.05 * sin(time * 11.3) + 0.04 * sin(time * 17.9 + 1);
      uniforms.firePower.value = glow * pulse * (0.012 + 0.2 * wide) * (0.9 + 0.12 * sin(time * 8.1) + 0.1 * sin(time * 21));
      group.updateMatrixWorld(true);
      uniforms.lamp.value.copy(lampPoint).applyMatrix4(group.matrixWorld);
      uniforms.fire.value.copy(firePoint).applyMatrix4(group.matrixWorld);
    },
  };
}

// The engine for those who are far off, as she stands before anybody has driven her: loco gives the
// place of her levers. It has what trains.js asks of a model, but no cab to climb into, and no places
// for steam and sound. Those come with the engine of engineModel.js.
export function* distant(spec, loco) {
  const work = outside(spec);
  let step;
  while (!(step = coarsely(() => work.next())).done) yield;
  const { group, metal, turn, pivots, trucks, follow, light } = step.value, apart = trucks.map(([node]) => node);
  turn(loco);
  for (const node of [...apart, group]) weld(node, metal, apart);
  return {
    group, pivots, trucks, follow,
    detail: () => false,
    show: (loco, time) => light(loco, time, 0),
    drop() {
      group.removeFromParent();
      group.traverse((mesh) => { mesh.geometry?.dispose(); mesh.material?.dispose(); });
    },
  };
}
// Makes one mesh of all that hangs from a node and has this material, but for what turns by itself.
function weld(node, material, apart) {
  const all = [];
  node.updateMatrixWorld(true);
  const back = node.matrixWorld.clone().invert(), take = (from) => {
    for (const child of from.children) if (!apart.includes(child)) {
      if (child.material === material) all.push(child);
      take(child);
    }
  };
  take(node);
  const whole = mergeGeometries(all.filter((mesh) => mesh.geometry.attributes.position.count).map((mesh) => mesh.geometry.applyMatrix4(back.clone().multiply(mesh.matrixWorld))));
  // The way she is built still knows the parts, but nobody wants their corners any more.
  for (const mesh of all) mesh.removeFromParent(), (mesh.geometry = null);
  for (const child of [...node.children]) if (!child.isMesh && !apart.includes(child)) child.removeFromParent();
  whole.computeBoundingSphere();
  node.add(Object.assign(new T.Mesh(whole, material), { name: "outside" }));
}

// The same engine with every length a k-th of it. The rest of her look are names and counts.
function shrunk(spec, k) {
  const small = (x) => (Array.isArray(x) ? x.map(small) : typeof x === "number" ? x / k : x), counts = ["main", "open", "arms", "bell_size", "gauge"];
  return {
    ...spec, bore: spec.bore / k, stroke: spec.stroke / k, drivers: spec.drivers / k, length: spec.length / k,
    look: Object.fromEntries(Object.entries(spec.look).map(([name, x]) => [name, counts.includes(name) ? x : small(x)])),
  };
}
function oval(s, wide, z, high) {
  const pos = [], uv = [], n = 28;
  for (let i = 0; i < n; i++)
    for (const q of [null, i, i + 1]) {
      const a = (q * 2 * PI) / n, x = q === null ? 0 : cos(a), y = q === null ? 0 : sin(a);
      pos.push(s, z + high * y, wide * x);
      uv.push(0.5 + x / 2, 0.5 + y / 2);
    }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
  geometry.setAttribute("uv", new T.BufferAttribute(new Float32Array(uv), 2));
  geometry.computeBoundingSphere();
  return geometry;
}

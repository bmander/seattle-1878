import * as T from "three";
import { crosshair } from "../gameMode.js";
import { chance, clamp, wrap } from "../maths.js";
import { shop } from "./workshop.js";
// A tool in the hand: the shovel for the coal and the can for the oil. It is where the hand points, so
// that the lip of the blade, or the end of the spout, lies under the cursor, and in Game Mode in the middle.
// It goes into the coal and comes up full, throws that into the fire, and tips the can over a cup.
// What happens in the boiler is settled at the click, elsewhere. Here one sees how.
const { asin, atan2, cos, exp, hypot, min, PI, sin } = Math;
const HAND = new T.Vector3(0.12, -0.46, 0.22); // of whoever holds it, from the eyes: ahead, up, to the right
const SLOPE = 0.37; // radians by which the handle of the shovel rises over its blade
const FULL = [-0.2, 0.32], EMPTY = [-1.1, 0.42]; // how far the blade may point down and up
const TOOLS = { coal: { far: 1.28, near: 0.6, arm: 1.75 }, oil: { far: 0.66, near: 0.36, arm: 1.15 } }; // metres from the eye to the tip of it, and how far one reaches with it
const IDLE = [0.22, -0.5]; // where it is while the cursor is not on the picture, as a share of half of it
const QUICK = 15; // a second. How closely it follows
const LINGERS = 7, LEFT = 3.2; // seconds that an empty shovel stays in the hand, and metres from its place at which it does not
const LUMPS = 16, FLIES = 0.3; // seconds from the blade into the fire
// Seconds after the click at which the coal leaves the blade, and at which the blade meets the heap.
export const THROWN = 0.42, MEETS = 0.24;
const DUG = 0.86;

// --- The drawings. The tip is at [0, 0, 0], and one works toward s. ---
export function scoop() {
  const b = shop(), row = (s, wide, side, z) => [[s, wide, z + side], [s, wide * 0.93, z + side * 0.3], [s, wide * 0.72, z], [s, 0, z - 0.004], [s, -wide * 0.72, z], [s, -wide * 0.93, z + side * 0.3], [s, -wide, z + side]];
  // The pan is worn bright, and turned up at its sides and at the back.
  b.surface("worn", [row(0, 0.125, 0.012, 0.003), row(-0.1, 0.132, 0.035, 0), row(-0.24, 0.128, 0.052, 0.002), row(-0.32, 0.112, 0.062, 0.016), row(-0.345, 0.085, 0.045, 0.045)]);
  const up = (k) => [-0.3 - k * cos(SLOPE), 0, 0.03 + k * sin(SLOPE)], [s, , z] = up(0.86);
  b.turned("worn", up(0), up(0.2), [[0, 0.012], [0.3, 0.021], [1, 0.02]], 10).rod("ash", up(0.19), up(0.84), 0.0175, 0.016, 10);
  // The grip, like a D.
  for (const l of [-1, 1]) b.rod("ash", up(0.8), [s, l * 0.052, z], 0.01, 0.009, 7);
  b.rod("walnut", [s, -0.058, z], [s, 0.058, z], 0.014, 0.014, 9);
  return b;
}
export function load() {
  const b = shop();
  for (let i = 0; i < 46; i++) {
    const s = -0.03 - 0.27 * chance(i, 1), l = 0.2 * (chance(i, 2) - 0.5), high = 0.085 * (1 - 70 * l * l) * (1 - 22 * (s + 0.18) ** 2);
    b.lump("coal", [s, l, 0.014 + high * chance(i, 3) ** 0.5], 0.018 + 0.022 * chance(i, 4), chancer(i));
  }
  return b;
}
// A can with a long spout, held by its loop.
export function can() {
  const b = shop(), k = [-0.3, 0, -0.17]; // the middle of its foot
  b.turned("brass", k, [k[0], 0, k[2] + 0.15], [[0, 0.05], [0.02, 0.058], [0.1, 0.06], [0.46, 0.058], [0.72, 0.04], [0.95, 0.019], [1, 0.019]], 20, 1);
  b.turned("brass", [k[0], 0, k[2] + 0.148], [k[0], 0, k[2] + 0.17], [[0, 0.022], [0.7, 0.022], [1, 0.012]], 14, 3);
  b.pipe("brass", [[k[0] + 0.035, 0, k[2] + 0.095], [-0.2, 0, -0.02], [-0.11, 0, -0.004], [0, 0, 0]], 0.0052, { bend: 0.05, n: 7 });
  b.ring("brass", [k[0] - 0.066, 0, k[2] + 0.08], [0, 1, 0], 0.036, 0.0045, 16, 6);
  return b;
}
const chancer = (i) => { let k = 0; return () => chance(i, 5 + k++); };

// viewer, canvas   as for the other hands. It has to be made before them, since they keep the cursor to themselves
// material()       what tools are drawn with
// near()           { grabs, blocks } that the tool does not go through, or null
// still            whether the page moves nothing that it need not
// The places that it works on are functions that give a point in the town, since engines move.
export function wielder({ viewer, canvas, material, near = () => null, still = () => false }) {
  const root = new T.Group(), node = new T.Group(), ray = new T.Raycaster();
  let made = null, shown = null, home = null, full = false, leaving = false, stroke = null, then = null, over = 0, pours = 0, clock = 0;
  let cursor = null, yaw = 0, was = 0;
  const eye = new T.Vector3(), now = { p: new T.Vector3(1, -0.6, 0.2), turn: 0, tilt: 0, roll: 0 }, flying = [];
  node.rotation.order = "YZX";
  root.name = "tool";
  root.visible = false;

  // --- Where the hand is. ---
  const watch = (e) => {
    if (e.pointerType === "touch" && e.type === "pointerup") return void (cursor = null);
    const r = canvas.getBoundingClientRect();
    cursor = [(2 * (e.clientX - r.left)) / r.width - 1, 1 - (2 * (e.clientY - r.top)) / r.height];
  };
  for (const type of ["pointermove", "pointerdown", "pointerup"]) canvas.addEventListener(type, watch, true);
  canvas.addEventListener("pointerleave", () => { cursor = null; });

  // --- The body: ahead x, up y, to the right z, from the eyes. ---
  const UP = new T.Vector3(0, 1, 0), body = (at) => at.clone().sub(eye).applyAxisAngle(UP, -yaw), town = (p) => p.clone().applyAxisAngle(UP, yaw).add(eye);
  const pose = (p, turn, tilt, roll = 0) => ({ p, turn, tilt, roll });
  const mixed = (a, b, k) => pose(a.p.clone().lerp(b.p, k), a.turn + wrap(b.turn - a.turn) * k, a.tilt + (b.tilt - a.tilt) * k, a.roll + (b.roll - a.roll) * k);
  const set = ({ p, turn, tilt, roll }) => { now.p.copy(p); Object.assign(now, { turn, tilt, roll }); };
  const angle = (e) => clamp(SLOPE - e, ...(full ? FULL : EMPTY));
  // Under the cursor, with the hand where a hand is.
  function follow(pitch) {
    const { far, near: least } = TOOLS[shown], [x, y] = crosshair() ? [0, 0] : cursor ?? IDLE, { camera } = viewer;
    const v = camera ? new T.Vector3(x, y, 0.5).applyMatrix4(camera.projectionMatrixInverse) : new T.Vector3(0, 0, -1), c = cos(pitch), s = sin(pitch);
    const way = new T.Vector3(-v.z * c - v.y * s, -v.z * s + v.y * c, v.x).normalize(), things = near();
    let long = far;
    if (things) {
      ray.set(eye, way.clone().applyAxisAngle(UP, yaw));
      ray.near = 0;
      ray.far = far + 0.06;
      for (const { distance } of ray.intersectObjects([...things.grabs, ...(things.blocks ?? [])], false)) if (distance > 0.05) long = min(long, distance - 0.06);
    }
    const p = way.multiplyScalar(clamp(long, least, far)), a = p.x - HAND.x + 0.25, b = p.z - HAND.z;
    return pose(p, atan2(-b, a), shown === "oil" ? 0.06 : angle(asin(clamp((HAND.y - p.y) / HAND.distanceTo(p), -1, 1))));
  }
  // Before a place in the town, so far back and up from it, or as near to that as the arms are long.
  function at(place, back, up, tilt, roll = 0) {
    const q = body(place()), shoulder = new T.Vector3(0, -0.35, 0), far = q.distanceTo(shoulder), { arm } = TOOLS[shown];
    if (far > arm) q.lerp(shoulder, 1 - arm / far);
    const turn = atan2(-q.z, q.x);
    return pose(new T.Vector3(q.x - back * cos(turn), q.y + up, q.z + back * sin(turn)), turn, tilt, roll);
  }

  // --- What it does. ---
  // keys are [seconds, the pose then], and the last of them leads back to the hand if it has no pose. marks are [seconds, what happens then].
  function play(keys, marks = [], after = null) {
    finish();
    stroke = { t: 0, from: mixed(now, now, 0), keys, marks: [...marks], after };
  }
  // What has begun is done, however soon the next thing comes.
  function finish() {
    const { marks = [] } = stroke ?? {};
    stroke = null;
    for (const [, act] of marks) act();
    pours = 0;
  }
  function stir(dt, hand) {
    const s = stroke;
    s.t = still() ? Infinity : s.t + dt;
    while (s.marks.length && s.marks[0][0] <= s.t) s.marks.shift()[1]();
    let from = [0, () => s.from];
    for (const [t, to] of s.keys) {
      if (s.t < t) {
        const k = (s.t - from[0]) / (t - from[0]);
        return set(mixed(from[1](), to?.() ?? hand, k * k * (3 - 2 * k)));
      }
      from = [t, to ?? (() => hand)];
    }
    set(from[1]());
    stroke = null;
    s.after?.();
    if (!stroke && then) { const next = then; then = null; next(); }
  }
  // Lumps on their way from the blade, or falling off it. They keep to a place that moves.
  function loosen(count, to, seconds, high, spread) {
    if (still()) return;
    const mid = to();
    for (let i = 0; i < count; i++) {
      const n = i + clock * 7, p = new T.Vector3(-0.04 - 0.24 * chance(n, 1), 0.03 + 0.05 * chance(n, 2), 0.18 * (chance(n, 3) - 0.5));
      const off = node.localToWorld(p).sub(mid), goes = new T.Vector3(chance(n, 4) - 0.5, 0.6 * (chance(n, 5) - 0.5), chance(n, 6) - 0.5).multiplyScalar(spread);
      if (flying.length >= LUMPS) flying.shift();
      flying.push({ to, off, goes, high, t: -0.1 * chance(n, 7), long: seconds * (0.85 + 0.3 * chance(n, 8)), n, size: 0.7 + 0.8 * chance(n, 9) });
    }
  }
  const below = (deep) => { const p = node.getWorldPosition(new T.Vector3()); p.y -= deep; return () => p; };
  const lay = (on) => { full = on; if (made) made.load.visible = on; };
  function pick(id, from) {
    leaving = false;
    if (shown === id) return;
    drop();
    shown = id;
    home = from;
    build();
    // Engines of other colours are drawn with other stuff.
    const metal = material();
    for (const mesh of [made.coal, made.oil, made.load, made.lumps, made.strand]) mesh.material = metal;
    made.coal.visible = id === "coal";
    made.oil.visible = id === "oil";
    root.visible = true;
    yaw = was;
    set(at(from, 0.1, 0.1, id === "coal" ? -0.5 : 0));
    pin();
  }
  function build() {
    if (made) return;
    const metal = material(), one = (b, to = node) => { const mesh = b.mesh(metal, "tool"); to.add(mesh); return mesh; };
    made = { coal: one(scoop()), oil: one(can()) };
    made.load = one(load(), made.coal);
    made.load.visible = false;
    const b = shop();
    b.lump("coal", [0, 0, 0], 0.03, chancer(3));
    made.lumps = new T.InstancedMesh(b.mesh(metal).geometry, metal, LUMPS);
    made.lumps.frustumCulled = false;
    made.lumps.count = 0;
    const c = shop();
    c.rod("gold", [0, 0, 0], [0, 0, -1], 0.0022, 0.0016, 6, 0);
    made.strand = one(c, root);
    root.add(node, made.lumps);
    viewer.scene.add(root);
  }
  function pin() {
    node.position.copy(town(now.p));
    node.rotation.set(now.roll, yaw + now.turn, now.tilt);
    root.updateMatrixWorld(true);
  }
  // Into the heap, a push, and up with it.
  function dig(from, after = null) {
    over = 0;
    lay(false);
    play([[MEETS, () => at(from, 0.16, 0.1, -0.42)], [0.42, () => at(from, -0.08, -0.03, -0.2)], [0.58, () => at(from, 0.02, 0.14, 0.24)], [DUG, null]],
      [[0.42, () => lay(true)], [0.52, () => loosen(4, below(0.45), 0.34, 0, 0.12)]], after);
  }
  function fling(to) {
    play([[0.2, () => at(to, 0.62, -0.02, 0.1)], [THROWN + 0.02, () => at(to, 0.16, 0.05, 0.06)], [0.56, () => at(to, 0.2, 0.04, -0.3, 0.5)], [0.92, null]],
      [[THROWN, () => { lay(false); loosen(LUMPS, to, FLIES, 0.06, 0.2); }]]);
    over = LINGERS;
  }
  function away() {
    if (!shown) return;
    over = 0;
    then = null;
    leaving = true;
    play([[0.34, () => at(home, 0.1, 0.1, shown === "coal" ? -0.5 : 0)]], [], drop);
  }
  function drop() {
    stroke = then = null;
    leaving = false;
    over = pours = 0;
    lay(false);
    shown = null;
    if (made) { made.coal.visible = made.oil.visible = made.strand.visible = false; }
  }
  return {
    // The tool that is not in its place, by the name of what one takes: coal or oil.
    get shown() { return shown; },
    get full() { return full; },
    get tip() { return node.position; },
    // From its place into the hand, the shovel by way of the heap.
    take(id, from) {
      pick(id, from);
      then = null;
      if (id === "coal") dig(from); else play([[0.3, null]]);
    },
    // The coal goes in there, or the oil. The shovel stays in the hand for a while, for the next one. The
    // can does until the last cup is full.
    give(to, last = false) {
      if (shown === "coal") return fling(to);
      if (shown !== "oil") return;
      then = last ? away : null;
      play([[0.26, () => at(to, 0.02, 0.07, 0.1)], [0.42, () => at(to, 0.01, 0.05, -0.62)], [0.9, () => at(to, 0.01, 0.05, -0.7)], [1.02, () => at(to, 0.03, 0.08, 0.05)], [1.26, null]],
        [[0.38, () => { pours = 1; }], [0.92, () => { pours = 0; }]]);
    },
    // A whole shovelful at a word. Tells after how many seconds it flies.
    stoke(from, to) {
      if (shown === "coal" && full) { fling(to); return THROWN; }
      pick("coal", from);
      dig(from);
      then = () => { fling(to); over = 1; };
      return DUG + THROWN;
    },
    // Where it came from. What is on the shovel goes back onto the heap.
    back() {
      if (!shown || leaving) return;
      then = null;
      if (!full) return away();
      leaving = true;
      play([[0.24, () => at(home, 0.05, 0.3, 0.05)], [0.44, () => at(home, 0.05, 0.26, -0.3, 1.7)]], [[0.38, () => { lay(false); loosen(10, home, 0.24, 0, 0.3); }]], away);
    },
    away,
    // At once, with whatever flies.
    drop() { drop(); flying.length = 0; root.visible = false; },
    // Goes along with an eye that looks this way. Tells whether there is anything to see of it.
    step(dt, at, turned, pitch) {
      was = turned;
      eye.copy(at);
      if (!shown && !flying.length) { const had = root.visible; root.visible = false; return had; }
      clock += dt;
      yaw = turned;
      if (shown) {
        const hand = follow(pitch);
        if (stroke) stir(dt, hand);
        else {
          const k = still() ? 1 : 1 - exp(-QUICK * dt), side = hand.p.z - now.p.z;
          hand.roll = clamp(side * 0.9, -0.3, 0.3);
          set(mixed(now, hand, k));
          if (over > 0 && ((over -= dt) <= 0 || eye.distanceTo(home()) > LEFT)) away();
        }
      }
      pin();
      if (made) {
        made.strand.visible = pours > 0;
        if (pours) { made.strand.position.copy(node.position); made.strand.scale.set(1, 0.09, 1); }
        fly(dt);
      }
      return true;
    },
  };
  function fly(dt) {
    const at = new T.Matrix4(), p = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3();
    let count = 0;
    for (let i = flying.length - 1; i >= 0; i--) {
      const f = flying[i];
      if ((f.t += dt) >= f.long) { flying.splice(i, 1); continue; }
      const u = clamp(f.t / f.long), falls = f.high ? u : u * u;
      p.copy(f.to()).addScaledVector(f.off, 1 - u).addScaledVector(f.goes, u);
      p.y += f.off.y * (u - falls) + f.high * 4 * u * (1 - u);
      made.lumps.setMatrixAt(count++, at.compose(p, q.setFromEuler(e.set(f.n + 9 * f.t, 2 * f.n, 7 * f.t)), s.setScalar(f.size)));
    }
    made.lumps.count = count;
    made.lumps.instanceMatrix.needsUpdate = true;
  }
}

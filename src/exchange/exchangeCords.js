import * as T from "three";
import { across, board, jackAt, PAIRS, pairAt } from "./exchangePlan.js";
import { shop } from "../machinery/workshop.js";
// The twenty cords with their plugs. A plug rests upright in its hole on the shelf, tip up. From
// its foot the cord goes down through the shelf, round the pulley of a lead weight and up again
// to a hook, so that the weight takes up whatever the plug leaves slack. Rear cords are green
// and front cords red, which is our choice.
const { PI, max, min, hypot, exp, cos, sin } = Math;
const { face, shelf, rows } = board;
const STEPS = 18, ROUND = 7, THICK = 0.0031, LOW = 0.15, BEHIND = 0.026;
export const plugs = Array.from({ length: PAIRS * 2 }, (_, k) => ({ i: (k >> 1) + 1, end: k & 1 ? "b" : "a" }));

// A plug along z from its foot: the sleeve of hard rubber, the brass and its tip.
function plug(paint) {
  const b = shop();
  b.turned("rubber", [0, 0, 0], [0, 0, 0.046], [[0, 0.0052], [0.05, 0.0066], [0.35, 0.0071], [0.4, 0.0064], [0.46, 0.0064], [0.5, 0.0071], [0.92, 0.0068], [1, 0.0055]], 16, 1);
  b.turned("brass", [0, 0, 0.046], [0, 0, 0.076], [[0, 0.0046], [0.05, 0.0036], [0.6, 0.0036], [0.64, 0.0026], [0.72, 0.0026], [0.78, 0.0037], [0.9, 0.0034], [1, 0.0012]], 14, 3);
  b.turned(paint, [0, 0, -0.016], [0, 0, 0.002], [[0, 0.0032], [0.3, 0.0041], [1, 0.0043]], 10, 0); // the whipping of the cord
  return b;
}
const weight = () => {
  const b = shop();
  for (const k of [-1, 1]) b.block("brass", [-0.009, 0.009], [k * 0.0055 - 0.0008, k * 0.0055 + 0.0008], [-0.012, 0.012], 0.0004);
  b.turned("brass", [0, -0.0045, 0], [0, 0.0045, 0], [[0, 0.013], [0.2, 0.013], [0.5, 0.0095], [0.8, 0.013], [1, 0.013]], 18, 1);
  b.turned("drab", [0, 0, -0.072], [0, 0, -0.01], [[0, 0.0105], [0.04, 0.0125], [0.88, 0.0125], [1, 0.005]], 16, 1);
  return b;
};

// One cord above the shelf: a tube whose points are set anew whenever its plug moves.
function tube(material, paint) {
  const n = STEPS * ROUND * 6, geometry = new T.BufferGeometry(), look = shop().rod(paint, [0, 0, 0], [0, 0, 1], 0.01, 0.01, 3).mesh(material).geometry.attributes.look.array;
  const looks = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) looks.set(look.subarray(0, 4), i * 4);
  geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(n * 3), 3));
  geometry.setAttribute("normal", new T.BufferAttribute(new Int16Array(n * 4), 4, true));
  geometry.setAttribute("look", new T.BufferAttribute(looks, 4));
  const mesh = new T.Mesh(geometry, material);
  mesh.name = "moves";
  mesh.frustumCulled = false;
  const p = new T.Vector3(), before = new T.Vector3(), d = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(), ring = Array.from({ length: STEPS + 1 }, () => Array.from({ length: ROUND + 1 }, () => [new T.Vector3(), new T.Vector3()]));
  const { position, normal } = geometry.attributes;
  // Along a curve with four points, in the axes of three. Gives its length.
  return { mesh, bend(a, b, c, e) {
    let long = 0;
    for (let k = 0; k <= STEPS; k++) {
      const t = k / STEPS, q = 1 - t;
      p.set(0, 0, 0).addScaledVector(a, q * q * q).addScaledVector(b, 3 * q * q * t).addScaledVector(c, 3 * q * t * t).addScaledVector(e, t * t * t);
      d.set(0, 0, 0).addScaledVector(a, -q * q).addScaledVector(b, q * q - 2 * q * t).addScaledVector(c, 2 * q * t - t * t).addScaledVector(e, t * t).normalize();
      if (k) long += p.distanceTo(before);
      before.copy(p);
      u.set(0, 0, 1).addScaledVector(d, -d.z);
      if (u.lengthSq() < 1e-4) u.set(1, 0, 0).addScaledVector(d, -d.x);
      u.normalize();
      v.crossVectors(d, u);
      for (let j = 0; j <= ROUND; j++) {
        const w = (j * 2 * PI) / ROUND, [at, out] = ring[k][j];
        out.set(0, 0, 0).addScaledVector(u, cos(w)).addScaledVector(v, sin(w));
        at.copy(p).addScaledVector(out, THICK);
      }
    }
    let i = 0;
    const put = ([at, out]) => { position.setXYZ(i, at.x, at.y, at.z); normal.array.set([out.x * 32767, out.y * 32767, out.z * 32767, 0], i * 4); i++; };
    for (let k = 0; k < STEPS; k++) for (let j = 0; j < ROUND; j++) {
      const [q, r, s, t] = [ring[k][j], ring[k + 1][j], ring[k + 1][j + 1], ring[k][j + 1]];
      put(q); put(r); put(s); put(q); put(s); put(t);
    }
    position.needsUpdate = normal.needsUpdate = true;
    return long;
  } };
}

export function buildCords(kit) {
  const paints = { a: "green", b: "claret" }, m = new T.Matrix4(), one = new T.Quaternion(), size = new T.Vector3(1, 1, 1), at = new T.Vector3();
  const list = plugs.map(({ i, end }, k) => {
    const s = rows[end], l = across(pairAt(i)), group = kit.pivot(s, l, shelf);
    group.name = "moves";
    const mesh = plug(paints[end]).mesh(kit.metal, "moves");
    group.add(mesh);
    const cord = tube(kit.metal, paints[end]);
    kit.group.add(cord.mesh);
    // The grab lies along the plug and goes with it.
    const grab = kit.grab(`plug${i}${end}`, [s, l, shelf + 0.034], [0.026, 0.026, 0.084], group);
    grab.position.set(0, 0.034, 0);
    return { i, end, k, group, cord, seat: new T.Vector3(s, shelf, -l), pos: new T.Vector3(s, shelf, -l), lean: 0, far: -1 };
  });
  const weights = kit.many(weight(), "moves", list.length, () => {}), strand = shop().rod("duck", [0, 0, 0], [0, 0, 1], THICK * 0.9, THICK * 0.9, 6, 0);
  const strands = kit.many(strand, "moves", list.length * 2, () => {});
  weights.frustumCulled = strands.frustumCulled = false;
  const hooks = shop();
  for (const { i, end } of list) hooks.rod("brass", [rows[end] - BEHIND, across(pairAt(i)), shelf - 0.04], [rows[end] - BEHIND, across(pairAt(i)), shelf - 0.026], 0.003, 0.003, 6);
  kit.add(hooks, "Hooks of the cords");

  const goal = new T.Vector3(), step = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), e = new T.Vector3();
  function hang(p) {
    // The foot looks away from the tip. lean 0 is upright, 1 is level with the tip in the board.
    const w = (p.lean * PI) / 2, reach = hypot(p.pos.x - p.seat.x, p.pos.y - p.seat.y, p.pos.z - p.seat.z);
    a.copy(p.pos).add(b.set(sin(w), -cos(w), 0).multiplyScalar(0.012));
    b.copy(p.pos).add(c.set(sin(w), -cos(w), 0).multiplyScalar(0.03 + 0.3 * reach));
    c.copy(p.seat).setY(shelf + 0.02 + 0.32 * reach);
    e.copy(p.seat).setY(shelf - 0.03);
    p.cord.mesh.visible = reach > 0.004;
    const long = reach > 0.004 ? p.cord.bend(a, b, c, e) - 0.018 : 0, low = min(shelf - 0.09, LOW + max(0, long) / 2);
    weights.setMatrixAt(p.k, m.makeTranslation(p.seat.x - BEHIND / 2, low, p.seat.z));
    [0, 1].forEach((q) => strands.setMatrixAt(p.k * 2 + q, m.compose(at.set(p.seat.x - q * BEHIND, low, p.seat.z), one, size.set(1, shelf - 0.03 - low, 1))));
    p.group.position.copy(p.pos);
    p.group.rotation.z = w;
  }
  return {
    // Where the plug of a pair is just now, [s, l, z].
    where(i, end) { const { pos } = list[(i - 1) * 2 + (end === "b")]; return [pos.x, -pos.z, pos.y]; },
    show(exchange, time, dt, state = {}) {
      let moved = false;
      const held = /^(\d+)([ab])$/.exec(state.hand ?? ""), jack = /^jack(\d+)$/.exec(state.point ?? "");
      for (const p of list) {
        const n = exchange.pairs[p.i][p.end], hand = held && +held[1] === p.i && held[2] === p.end;
        let lean = 1, pace = 2.6;
        if (n || (hand && jack)) {
          const [x, z] = jackAt(n || +jack[1]), y = z + 0.004, l = -across(x);
          // First before the hole, then in.
          const off = hypot(p.pos.y - y, p.pos.z - l);
          goal.set(face + (n && off < 0.003 && p.lean > 0.97 ? 0.055 : 0.105), y, l);
          if (n && off < 0.003) pace = 0.9;
        } else if (hand) { goal.set(face + 0.2, shelf + 0.13, p.seat.z); lean = 0.35; }
        else {
          lean = 0;
          // Out of the hole, back over the seat, and down into it.
          const off = hypot(p.pos.x - p.seat.x, p.pos.z - p.seat.z);
          if (p.lean > 0.97 && p.pos.x < face + 0.1) { goal.set(face + 0.105, p.pos.y, p.pos.z); lean = 1; pace = 1.2; }
          else goal.copy(p.seat).setY(off > 0.004 ? max(shelf + 0.05, min(p.pos.y, shelf + 0.05 + off)) : shelf);
        }
        if (p.far < 0) { p.pos.copy(goal); if (n) p.pos.x = face + 0.055; p.lean = lean; }
        step.copy(goal).sub(p.pos);
        const far = step.length(), turn = lean - p.lean;
        if (far < 1e-5 && turn === 0 && p.far >= 0) continue;
        p.far = far;
        // Quick in the middle of its way and slow at the end.
        const go = dt > 0 ? min(1, max((pace * dt) / max(far, 1e-6) * min(1, 0.25 + far * 9), 0.0005 / max(far, 1e-6))) : 0;
        p.pos.addScaledVector(step, go);
        p.lean = Math.abs(turn) < 0.01 ? lean : p.lean + turn * (1 - exp(-dt * 16));
        hang(p);
        moved = true;
      }
      if (moved) weights.instanceMatrix.needsUpdate = strands.instanceMatrix.needsUpdate = true;
      return moved;
    },
  };
}

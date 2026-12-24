import * as T from "three";
import { UP, cross, inner, posts, stores } from "./powerPlan.js";
import { TAU, abs, about, both, bucket, chance, coat, cos, hat, broom, make, sin, slab, spike, stick, upN, upS, wallE, wallW } from "./powerThings.js";
import { roofAt, trusses } from "./powerWalls.js";
// What a house gathers that has been worked in for some years: buckets against fire, coats,
// a broom, the pipe of the gas light that was here before the lamps, webs in the corners.
const [S0, S1] = inner.s, [L0, L1] = inner.l, smithE = wallW(cross.smithy + 0.12);
// Round buckets of tin on pegs, painted red so that nobody carries them off.
function fires(b, at, x0, n, z) {
  slab(b, "board", at, [x0 - 0.2, x0 + 0.42 * (n - 1) + 0.2], [0, 0.024], [z + 0.2, z + 0.3], 0.005);
  for (let i = 0; i < n; i++) {
    const x = x0 + 0.42 * i; b.shade = 0.9; stick(b, "iron", at(x, 0.024, z + 0.25), at(x, 0.17, z + 0.27), 0.012, 0.012, [1, 0, 0]);
    const c = at(x, 0.17, z - 0.32); b.shade = 0.9 + 0.2 * chance(i, x0);
    b.turned("red", c, [c[0], c[1], c[2] + 0.28], [[0, 0], [0, 0.095], [0.03, 0.1], [0.96, 0.14], [1, 0.146], [1, 0.138], [0.82, 0.128], [0.82, 0]], 20);
    b.circle("water", [c[0], c[1], c[2] + 0.235], [0, 0, 1], 0.131, 20);
    b.pipe("iron", [at(x - 0.138, 0.17, z - 0.055), at(x - 0.1, 0.17, z + 0.18), at(x, 0.17, z + 0.262), at(x + 0.1, 0.17, z + 0.18), at(x + 0.138, 0.17, z - 0.055)], 0.0045, { bend: 0.06, n: 5 });
  }
}
function spittoon(b, [s, l, z]) { b.shade = 0.8; b.turned("brass", [s, l, z], [s, l, z + 0.15], [[0, 0.09], [0.1, 0.12], [0.45, 0.125], [0.62, 0.085], [0.72, 0.075], [1, 0.125], [0.98, 0.112], [0.74, 0.06], [0.5, 0.05]], 22, 3); }
// A row of hooks on a board.
function hooks(b, at, x0, n, z) {
  b.shade = 0.8; slab(b, "board", at, [x0 - 0.12, x0 + 0.24 * (n - 1) + 0.12], [0, 0.022], [z - 0.05, z + 0.05], 0.005);
  for (let i = 0; i < n; i++) { const x = x0 + 0.24 * i; b.pipe("iron", [at(x, 0.02, z + 0.02), at(x, 0.075, z + 0.015), at(x, 0.085, z + 0.05)], 0.005, { bend: 0.02, n: 5 }); }
}
// What is left of the gas: a pipe along the brick and brackets, their burners gone and
// the ends stopped with caps. That gas was here first is a guess.
function gas(b, at, x0, x1, z, drops) {
  b.shade = 0.75; const r = 0.013, y = 0.035;
  b.pipe("iron", [at(x0, y, z), at(x1, y, z)], r, { n: 7 });
  for (const x of [x0, x1]) b.rod("iron", at(x - 0.02, y, z), at(x + 0.02, y, z), 0.019, 0.019, 6, 3);
  const n = Math.max(1, Math.round(abs(x1 - x0) / 1.7));
  for (let i = 0; i <= n; i++) { const x = x0 + 0.1 + ((x1 - x0 - 0.2) * i) / n; slab(b, "iron", at, about(x, 0.009), [0, y + r + 0.003], about(z, r + 0.003), 0.002); spike(b, at, x, z + 0.03, 0.02, 0); }
  for (const x of drops) {
    b.rod("iron", at(x - 0.026, y, z), at(x + 0.026, y, z), 0.019, 0.019, 7, 3);
    b.pipe("iron", [at(x, y, z), at(x, y, z - 0.42), at(x, 0.26, z - 0.42), at(x, 0.26, z - 0.36)], 0.009, { bend: 0.05, n: 7 });
    b.turned("brass", at(x, y, z - 0.45), at(x, y, z - 0.39), [[0, 0.01], [0.3, 0.018], [0.7, 0.018], [1, 0.01]], 10, 3);
    b.rod("iron", at(x, 0.26, z - 0.375), at(x, 0.26, z - 0.345), 0.014, 0.014, 6, 3);
  }
}
export function trim() {
  const b = make(5);
  // Engine room.
  fires(b, smithE, 2.75, 4, 1.7);
  gas(b, smithE, -8.2, -1.4, 2.62, [-6.6, -3.2]); gas(b, smithE, 1.5, 8.2, 2.62, [2.9, 6.9]);
  gas(b, wallE(cross.fire[0]), -3.6, 1.0, 3.05, []);
  hooks(b, smithE, -7.9, 5, 1.72); coat(b, smithE, -7.9, 1.68, "drab", 0.7, 0.85, 7); hat(b, smithE, -7.42, 1.8, "soot", 1.1); coat(b, smithE, -7.18, 1.68, "frame", 1.4, 0.95, 9);
  spittoon(b, [38.4, -1.15, 0]); spittoon(b, [posts.s[8] + 0.35, posts.l[0] + 0.1, 0]);
  // Boiler house: the hose of the washing, a broom for the paving.
  broom(b, wallE(S1), 1.35);
  { const at = wallE(S1); b.shade = 0.8; stick(b, "iron", at(2.95, 0, 1.55), at(2.95, 0.2, 1.6), 0.025, 0.025, [0, 0, 1]); for (let i = 0; i < 5; i++) { const r = 0.27 + 0.012 * i, c = [2.95, 1.55 - r + 0.04]; b.shade = 0.7 + 0.08 * i; b.pipe("rubber", Array.from({ length: 17 }, (_, k) => { const w = (k * TAU) / 16; return at(c[0] + r * 0.8 * sin(w), 0.04 + 0.035 * i, c[1] + r * cos(w)); }), 0.017, { bend: 0, n: 6 }); } b.shade = 1; b.pipe("rubber", [at(3.17, 0.18, 1.2), at(3.2, 0.2, 0.5), at(3.24, 0.24, 0.02), at(3.6, 0.35, 0.018)], 0.017, { bend: 0.12, n: 6 }); b.turned("brass", at(3.6, 0.35, 0.018), at(3.82, 0.41, 0.018), [[0, 0.021], [0.2, 0.021], [0.25, 0.017], [1, 0.009]], 10, 3); }
  // Car house: buckets, brooms and coats of the men who wash the cars.
  fires(b, upN, 12.2, 4, 1.35); fires(b, upN, 49.95, 3, 1.35);
  gas(b, upN, 1.2, 36.8, 4.25, [8.7, 16.9, 25.1, 33.3]); gas(b, upN, 38.6, 60.9, 4.25, [41.6, 52.0]); gas(b, upS, 17.2, 53.0, 4.25, [21.0, 29.3, 41.6, 49.8]);
  hooks(b, upN, 28.45, 5, 1.72); coat(b, upN, 28.45, 1.68, "frame", 1.2, 0.95, 21); coat(b, upN, 28.93, 1.68, "drab", 0.8, 0.9, 22); hat(b, upN, 29.41, 1.8, "drab", 0.6);
  broom(b, upN, 20.0); broom(b, upN, 20.25);
  bucket(b, [20.6, L1 - 0.3, UP], { seed: 11, water: 0.5 }); bucket(b, [20.95, L1 - 0.24, UP], { seed: 12, turn: 1 });
  spittoon(b, [16.75, -5.15, UP]); spittoon(b, [stores.landing.s[0] - 0.35, 2.6, UP]);
  return b;
}

// Webs: in the corners of the rooms, behind the trusses, and at the heads of windows. Each is
// a triangle between two walls, that hangs through a little.
export function webs() {
  const list = [], corner = (at, u, v, size) => list.push([at, at.map((x, i) => x + u[i] * size), at.map((x, i) => x + v[i] * size)]);
  const e = 0.012, Z1 = 3.36;
  for (const [s, k] of [[S0 + e, 1], [cross.smithy - 0.12 - e, -1], [cross.smithy + 0.12 + e, 1], [cross.fire[0] - e, -1]]) for (const w of both) { const l = w * (L1 - e); corner([s, l, Z1], [k, 0, 0], [0, -w, -0.3], 0.5 + 0.35 * chance(s, w)); corner([s, l, Z1 - 0.2], [k, -w * 0.1, 0], [0, -w * 0.25, -1], 0.45 + 0.3 * chance(w, s)); }
  for (const w of both) for (const s of trusses) for (const k of both) if (chance(s, w + 3 * k) > 0.35) { const l = w * (L1 - 0.02), p = [s + k * 0.13, l, 8.46]; corner(p, [0, -w, 0.02], [k * 0.9, 0, 0.35], 0.45 + 0.5 * chance(k, s)); }
  for (const s of trusses) for (const w of both) if (chance(s, w) > 0.5) { const p = [s, w * 0.11, 8.8]; list.push([p, [s, w * 0.11, 9.7], [s, w * (0.85 + 0.2 * chance(w, s)), 9.18]]); }
  for (const x of [cross.windows - 0.06, cross.windows + 0.06]) for (const w of both) corner([x + (x < cross.windows ? -e : e), w * (L1 - e), roofAt(L1) - 0.2], [x < cross.windows ? -1 : 1, 0, 0.1], [0, -w, -0.1], 0.8);
  for (const [s, k] of [[S0 + e, 1], [S1 - e, -1], [cross.fire[1] + e, 1]]) for (const w of both) corner([s, w * (L1 - e), roofAt(L1) - 0.06], [k, 0, -0.1], [0, -w, 0.05], 0.7 + 0.5 * chance(s, w));
  return list;
}
// The mesh of them, for the material of powerWalls.js whose right half is the web.
export function webMesh(material) {
  const pos = [], normal = [], uv = [], st = [[0.505, 0.01], [0.98, 0.01], [0.505, 0.96]];
  for (const [p, q, r] of webs()) {
    const u = q.map((x, i) => x - p[i]), v = r.map((x, i) => x - p[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], k = Math.hypot(...n) || 1;
    [p, q, r].forEach(([s, l, z], i) => { pos.push(s, z, -l); normal.push(n[0] / k, n[2] / k, -n[1] / k); uv.push(...st[i]); });
  }
  const g = new T.BufferGeometry();
  for (const [key, a, n] of [["position", pos, 3], ["normal", normal, 3], ["uv", uv, 2]]) g.setAttribute(key, new T.BufferAttribute(new Float32Array(a), n));
  g.computeBoundingSphere();
  const mesh = new T.Mesh(g, material);
  mesh.name = "webs"; mesh.renderOrder = 2;
  return mesh;
}

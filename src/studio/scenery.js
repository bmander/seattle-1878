import * as T from "three";
import { shop } from "../machinery/workshop.js";
import { tile } from "../phonograph/surfaces.js";
import { chance } from "../power/powerWalls.js";
import { carpet, chair, cloth, drape, on, pedestal, room, shape } from "./studioPlan.js";
// The scenery that Sammis used again and again, arranged as for the portrait of Chief Seattle.
// Its sizes and places are measured in the photographs. Its colours are ours, for a wet plate
// shows blue as white, and red, green and yellow as dark.
const { PI, abs, cos, floor, hypot, max, min, sin } = Math;
const mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const span = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n, i));

// A drawn cloth or paper through rows of points of the fit, round where it bends. st gives the
// share of the drawing for a row and a column.
export function drawn(kit, texture, rows, st, name) {
  const m = rows.length, k = rows[0].length, pos = [], uv = [], index = [];
  rows.forEach((row, i) => row.forEach((p, j) => { const [x, y, z] = on(...p); pos.push(x, z, -y); uv.push(...st(i, j)); }));
  for (let i = 1; i < m; i++) for (let j = 1; j < k; j++) { const a = (i - 1) * k + j - 1, b = a + 1, c = i * k + j - 1, d = c + 1; index.push(a, c, d, a, d, b); }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new T.BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  // Only what has this counts in machinery/shade.js. The shader of a drawing does not read it.
  g.setAttribute("look", new T.BufferAttribute(new Uint8Array((4 * pos.length) / 3), 4));
  g.computeBoundingSphere();
  const mesh = new T.Mesh(g, kit.paper(texture));
  mesh.name = name;
  return kit.hang(mesh);
}
const block = (b, paint, x, y, z, bevel = 0.004) => { const [a, c] = [on(x[0], y[0], z[0]), on(x[1], y[1], z[1])]; return b.block(paint, ...a.map((v, i) => (v < c[i] ? [v, c[i]] : [c[i], v])), bevel); };

// --- Drawings. ---
// Octagons in rows, each in three light bands: by turns one with a dark heart and a light one
// with a thin dark ring. One drawing covers two of them either way.
const carpetDrawing = () => tile(1024, 1024, (c, w, h) => {
  const PITCH = w / 2, m = PITCH / carpet.pitch;
  c.fillStyle = "#97805c"; c.fillRect(0, 0, w, h);
  const shape_ = (x, y, half, n, fill) => { const r = (half * m) / cos(PI / n), turn = n === 8 ? PI / 8 : 0; c.fillStyle = fill; c.beginPath(); for (let i = 0; i < n; i++) c.lineTo(x + r * cos(turn + (i * 2 * PI) / n), y + r * sin(turn + (i * 2 * PI) / n)); c.fill(); };
  const pale = "#d9cdaa", brown = "#7c5a40";
  for (let i = -1; i < 3; i++) for (let j = -1; j < 3; j++) {
    const x = (i + 0.5) * PITCH, y = (j + 0.5) * PITCH, dark = (i + j) % 2 === 0;
    for (const [r, fill] of [[0.178, pale], [0.166, brown], [0.156, pale], [0.144, brown], [0.134, pale], [0.12, dark ? "#33201c" : "#c4b48e"]]) shape_(x, y, r, 8, fill);
    if (dark) for (const [r, fill] of [[0.055, "#8a3a2c"], [0.03, "#33201c"]]) shape_(x, y, r, 8, fill);
    else for (const [r, fill] of [[0.098, "#5a3a2c"], [0.086, "#d3c5a0"], [0.03, "#a88f66"]]) shape_(x, y, r, 16, fill);
    // What fills the corners between four of them, and the little diamonds between two.
    for (const [r, fill] of [[0.06, "#4a4a38"], [0.043, pale], [0.022, "#5a2a22"]]) shape_(x + PITCH / 2, y + PITCH / 2, r, 4, fill);
    shape_(x + PITCH / 2, y, 0.016, 4, "#33201c");
  }
  // The rows of the weave.
  c.fillStyle = "rgba(20,12,8,.14)";
  for (let y = 0; y < h; y += 5) c.fillRect(0, y, w, 2);
  for (let i = 0; i < 3000; i++) { c.fillStyle = i % 2 ? "rgba(255,240,205,.07)" : "rgba(20,10,5,.09)"; c.fillRect(w * chance(i, 3), h * chance(5, i), 14, 4); }
});
// The border of the pedestal: a white wave with leaves in its bends, on a dark ground, and a
// light rope along both edges.
function scroll(c, x0, y0, wide, high, waves) {
  c.save(); c.translate(x0, y0);
  c.fillStyle = "#33211c"; c.fillRect(0, 0, wide, high);
  const mid = high / 2, a = high * 0.24, at = (x) => mid + a * sin((x / wide) * waves * 2 * PI);
  c.strokeStyle = c.fillStyle = "#e9e0c6"; c.lineCap = "round";
  c.lineWidth = high * 0.12; c.beginPath();
  for (let x = 0; x <= wide; x += 3) c.lineTo(x, at(x));
  c.stroke();
  for (let i = 0; i < waves * 2; i++) {
    const x = ((i + 0.5) / (waves * 2)) * wide, up = i % 2 ? -1 : 1, y = mid - up * a * 0.35;
    for (let k = -2; k <= 2; k++) { c.beginPath(); c.ellipse(x + k * high * 0.13, y - up * high * (0.13 - 0.04 * abs(k)), high * 0.05, high * 0.13, k * 0.45 * up, 0, 2 * PI); c.fill(); }
    c.beginPath(); c.arc(x + wide / waves / 4, mid + up * high * 0.02, high * 0.045, 0, 2 * PI); c.fill();
  }
  for (const y of [0, high]) {
    c.fillStyle = "#d9cfb4"; c.fillRect(0, y - high * 0.055, wide, high * 0.11);
    c.fillStyle = "rgba(60,40,30,.5)";
    for (let x = 0; x < wide; x += 9) { c.beginPath(); c.moveTo(x, y + high * 0.05); c.lineTo(x + 3, y + high * 0.05); c.lineTo(x + 7, y - high * 0.05); c.lineTo(x + 4, y - high * 0.05); c.fill(); }
  }
  c.restore();
}
// One side of it: the borders above and below, and between them a plain grained paper. For the
// portrait of the chief it had more: beside its front corner a strip of an ornamental paper
// between two white lines, and the same paper all over the side to its right. There something white
// also hides the border at the foot of the front.
const PX = 1600; // to the metre
// The ornamental paper: wavy lines upright, and dark scallops along both edges.
function marbled(c, x0, wide, h) {
  c.fillStyle = "#d2c7ad"; c.fillRect(x0, 0, wide, h);
  c.save(); c.beginPath(); c.rect(x0, 0, wide, h); c.clip();
  for (let k = 0; k < 9; k++) { c.strokeStyle = k % 2 ? "rgba(74,56,42,.75)" : "rgba(100,80,62,.6)"; c.lineWidth = wide / 45; c.beginPath(); for (let y = 0; y <= h; y += 6) c.lineTo(x0 + wide * (0.16 + 0.085 * k) + wide * (0.05 * sin(y / 37 + k * 0.5) + 0.03 * sin(y / 13 + k)), y); c.stroke(); }
  c.fillStyle = "#3a2a22";
  for (const [x, way] of [[x0, 1], [x0 + wide, -1]]) for (let y = -20, i = 0; y < h + 30; y += 58, i++) { const r = wide * (0.06 + 0.07 * chance(i, way + 2)); c.beginPath(); c.ellipse(x, y, r, 27, 0, 0, 2 * PI); c.fill(); c.beginPath(); c.ellipse(x + way * r, y + 14, r * 0.5, 12, 0.5 * way, 0, 2 * PI); c.fill(); }
  c.restore();
}
const side = (kind) => tile(Math.round(shape.wide * PX), Math.round(shape.high * PX), (c, w, h) => {
  c.fillStyle = "#978d78"; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? "rgba(250,240,215,.16)" : "rgba(45,35,25,.16)"; c.fillRect(w * chance(i, 11), h * chance(13, i), 3, 4); }
  const strip = 0.082 * PX, line = 0.011 * PX, base = shape.base * PX;
  c.fillStyle = "#ece4cf";
  if (kind === "front") { marbled(c, w - line - strip, strip, h); c.fillStyle = "#ece4cf"; for (const x of [w - line, w - 2 * line - strip]) c.fillRect(x, 0, line, h); }
  if (kind === "right") { marbled(c, line, w - 2 * line, h); c.fillStyle = "#ece4cf"; c.fillRect(0, 0, line, h); }
  scroll(c, 0, 0, w, shape.border * PX, 2);
  if (kind !== "front") return scroll(c, 0, h - base, w, base, 2);
  c.fillStyle = "#e4dcc8"; c.fillRect(0, h - base, w, base);
  c.fillStyle = "rgba(50,38,30,.75)";
  for (let i = 0; i < 9; i++) { const x = w * chance(i, 21); c.beginPath(); c.ellipse(x, i % 3 ? h - base + 3 : h - 14, 26 + 40 * chance(3, i), 5, 0.04, 0, 2 * PI); c.fill(); }
}, false);
// The curtain, from the floor to TOP: a dark cloth with a sheen in stripes and dark bands across.
const TOP = 2.56, HOLD = [1.96, 0.62]; // guesses: the pole, and where the cloth is caught up
const curtainDrawing = () => tile(1024, 1024, (c, w, h) => {
  c.fillStyle = "#5e3230"; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 700; i++) { c.fillStyle = i % 2 ? "rgba(190,140,120,.1)" : "rgba(20,8,8,.12)"; c.fillRect(w * chance(i, 7), 0, 1 + 5 * chance(9, i), h); }
  const [low, high] = drape.bands, step = high[0] - low[0];
  for (let k = -2; k < 5; k++) for (const [d0, d1, fill] of [[low[0] - 0.012, low[1] + 0.012, "rgba(150,110,95,.35)"], [...low, "#2b1416"]]) { c.fillStyle = fill; c.fillRect(0, h * (1 - (d1 + k * step) / TOP), w, (h * (d1 - d0)) / TOP); }
});

// --- What is built. ---
export function buildScenery(kit) {
  const b = shop(), wide = [middleLeft(), middleRight()];
  // The back wall: light above, a dark rail, below it a cloth that is loosely tacked on, and a
  // tall skirting with a light top edge.
  b.shade = 0.8;
  const top = [on(wide[0], 0, shape.rail_foot), on(wide[1], 0, shape.rail_foot), on(wide[1], 0, room.high), on(wide[0], 0, room.high)];
  b.face("plaster", ...top);
  b.shade = 0.62;
  const wrinkles = (x, z) => 0.012 * sin(x * 5.3 + 3 * z) * sin(z * 7 + x) + 0.007 * sin(x * 13 - z * 9 + 2 * sin(z * 5)) + 0.004 * sin(x * 31 + z * 17);
  const [z0, z1] = [shape.skirting - 0.02, shape.rail_foot + 0.02];
  b.surface("linen", span(24, (v) => span(120, (u) => { const x = mix(...wide, u), z = mix(z0, z1, v); return on(x, -0.018 - wrinkles(x, z) * sin(PI * v) ** 0.5, z); })));
  b.shade = 0.9;
  block(b, "walnut", wide, [-0.028, 0], [shape.rail_foot, shape.rail_top], 0.006);
  b.shade = 0.6;
  block(b, "linen", wide, [-0.026, 0], [0, shape.skirting - 0.016], 0.002);
  b.shade = 0.95;
  block(b, "linen", wide, [-0.036, 0], [shape.skirting - 0.016, shape.skirting], 0.005);
  kit.add(b, "Back wall");

  // The carpet, with a dark octagon at its spot.
  const { x, y, pitch, spot } = carpet, st = (u, v) => [(u - spot[0]) / pitch / 2 + 0.25, (v - spot[1]) / pitch / 2 + 0.75];
  const ground = span(30, (v) => span(50, (u) => { const a = mix(...x, u), c = mix(...y, v); return [a, c, 0.008 + 0.002 * sin(a * 4 + c * 3)]; }));
  drawn(kit, carpetDrawing(), ground, (i, j) => st(ground[i][j][0], ground[i][j][1]), "Carpet");

  buildCloth(kit);
  buildCurtain(kit);
  buildPedestal(kit);
  buildUrn(kit);
  buildChair(kit);
  return {};
}
const middleLeft = () => on(room.x[1], 0, 0)[0], middleRight = () => on(room.x[0], 0, 0)[0];

// The white cloth on the carpet, by its outline, with a few long wrinkles.
function buildCloth(kit) {
  const b = shop(), n = cloth.length, mid = cloth.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]);
  const edge = cloth.flatMap((p, i) => { const q = cloth[(i + 1) % n]; return span(11, (k) => [mix(p[0], q[0], k), mix(p[1], q[1], k)]).slice(0, 11).map(([x, y]) => { const r = 1 + 0.012 * sin(x * 23 + y * 31) + 0.008 * sin(x * 51); return [mid[0] + (x - mid[0]) * r, mid[1] + (y - mid[1]) * r]; }); });
  edge.push(edge[0]);
  const high = (x, y, v) => 0.013 + 0.0035 * (2 + sin(x * 7 + 4 * sin(y * 6)) * sin(y * 9 + 3 * sin(x * 5)) + 0.4 * sin(x * 31 - y * 24 + 3 * sin(x * 8)));
  b.shade = 1.3;
  b.surface("linen", span(26, (v) => edge.map(([x, y]) => { const a = mix(mid[0], x, max(v, 0.002)), c = mix(mid[1], y, max(v, 0.002)); return on(a, c, v === 1 ? 0.009 : high(a, c, v)); })));
  kit.add(b, "Cloth on the floor");
}

// Every fold runs from the pole to the place where the cloth is caught up at the right.
export function curtainLine(s) {
  const left = [[0.5, TOP], [0.565, 2.1], ...drape.edge, [1.05, 0.28], [1.3, 0.24], [1.62, 0.36], HOLD.map((v, i) => v - [0.06, 0.12][i])];
  const right = [2.02, 2.03, 2.04, 2.05].map((x, i) => [x, mix(TOP, HOLD[1] + 0.1, i / 3)]);
  const walk = (line, t) => {
    const d = [0]; for (let i = 1; i < line.length; i++) d.push(d[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    const at = t * d.at(-1); let i = 1; while (i < line.length - 1 && d[i] < at) i++;
    const k = (at - d[i - 1]) / (d[i] - d[i - 1]); return [mix(line[i - 1][0], line[i][0], k), mix(line[i - 1][1], line[i][1], k)];
  };
  return (t) => { const [a, c] = [walk(left, t), walk(right, t)]; return [mix(a[0], c[0], s), mix(a[1], c[1], s)]; };
}
function buildCurtain(kit) {
  const FOLDS = 8.5, texture = curtainDrawing();
  const lines = span(150, (s) => curtainLine(s)), rows = span(70, (t) => lines.map((line, j) => {
    const s = j / 150, [x, z] = line(t), deep = mix(0.052, 0.03, t);
    return [min(x + 0.012 * sin(s * FOLDS * 4 * PI) * (1 - t), middleRight() - 0.01), -drape.out - deep * sin(s * FOLDS * 2 * PI + 0.8 * sin(3 * t)) - 0.012 * sin(s * 47 + 5 * t), z];
  }));
  // The bands were woven level, so the drawing goes by the height.
  drawn(kit, texture, rows, (i, j) => [(j / 150) * 3, rows[i][j][2] / TOP], "Curtain");
  // What hangs down below the cord.
  const tail = span(24, (t) => span(60, (u) => {
    const r = 0.05 + 0.09 * smooth(0, 0.6, t), w = u * 2 * PI, q = r * (1 + 0.18 * sin(9 * w));
    return [HOLD[0] + 0.02 + 0.9 * q * cos(w), -drape.out - 0.01 - 0.6 * q * sin(w), mix(HOLD[1] - 0.02, 0.02, t)];
  }));
  drawn(kit, texture, tail, (i, j) => [j / 60, tail[i][j][2] / TOP], "End of the curtain");
  const b = shop(), end = middleRight() - 0.01;
  b.rod("mahogany", on(0.36, -drape.out, TOP + 0.03), on(end, -drape.out, TOP + 0.03), 0.017, 0.017, 10);
  b.ball("mahogany", on(0.35, -drape.out, TOP + 0.03), 0.032);
  for (const x of [0.44, end - 0.1]) b.rod("iron", on(x, 0, TOP + 0.03), on(x, -drape.out, TOP + 0.03), 0.008, 0.008, 6);
  for (let i = 0; i < 17; i++) b.ring("brass", on(mix(0.5, 2.02, i / 16), -drape.out, TOP + 0.02), [1, 0.12, 0], 0.027, 0.003, 14, 5);
  // The cord with its tassels, as in the portrait of Clarence Bagley before the same curtain.
  b.shade = 0.6;
  b.pipe("rope", span(14, (k) => on(HOLD[0] + 0.02 + 0.075 * cos(k * 2 * PI), -drape.out - 0.01 - 0.06 * sin(k * 2 * PI), HOLD[1] + 0.012 * sin(k * 2 * PI))), 0.009, { n: 6, bend: 0.02 });
  for (const [dx, long] of [[-0.05, 0.13], [-0.015, 0.2]]) {
    const at = [HOLD[0] + dx, -drape.out - 0.085], z = HOLD[1];
    b.rod("rope", on(...at, z), on(...at, z - long), 0.005, 0.005, 5);
    b.turned("wine", on(...at, z - long + 0.02), on(...at, z - long - 0.1), [[0, 0.006], [0.12, 0.019], [0.28, 0.012], [0.34, 0.017], [1, 0.021]], 12, 1);
  }
  kit.add(b, "Curtain pole");
}

// The square pedestal under its papers.
function buildPedestal(kit) {
  const { mid, u, v } = pedestal, h = shape.wide / 2, papers = { front: side("front"), right: side("right"), plain: side("plain") };
  const at = (a, c, z) => [mid[0] + u[0] * a + v[0] * c, mid[1] + u[1] * a + v[1] * c, z];
  [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([p, q], k) => {
    const rows = [0, 1].map((z) => [-1, 1].map((x) => at(h * (p - q * x), h * (q + p * x), 0.012 + z * (shape.high - 0.012))));
    // Its first edge runs away from the corner by the camera, so that side looks to the right.
    drawn(kit, papers[k === 3 ? "right" : k === 2 ? "front" : "plain"], rows, (i, j) => [j, i], `Pedestal, side ${k + 1}`);
  });
  const b = shop(), e = h + 0.006;
  b.shade = 0.95;
  b.face("linen", ...[[-e, -e], [e, -e], [e, e], [-e, e]].map(([a, c]) => on(...at(a, c, shape.high))));
  // Rope along its edges.
  for (const z of [shape.high, shape.high - shape.border]) b.pipe("linen", [[-e, -e], [e, -e], [e, e], [-e, e]].map(([a, c]) => on(...at(a, c, z))), 0.0065, { closed: true, bend: 0.01, n: 6 });
  kit.add(b, "Pedestal");
}

// The urn, by the outline that the portrait of the chief shows: radius and height.
const URN = [
  [0.203, 0.744], [0.203, 0.8], [0.2, 0.812], [0.188, 0.82], [0.196, 0.835], [0.197, 0.848], [0.17, 0.868], [0.17, 0.879], [0.112, 0.894], [0.094, 0.905],
  [0.09, 0.946], [0.092, 0.968], [0.108, 0.98], [0.108, 0.993], [0.09, 1.002], [0.1, 1.012], [0.137, 1.057], [0.165, 1.09], [0.182, 1.124], [0.194, 1.165],
  [0.198, 1.2], [0.196, 1.222], [0.187, 1.236], [0.187, 1.288], [0.2, 1.3], [0.222, 1.308], [0.222, 1.35], [0.214, 1.358], [0.19, 1.358], [0.178, 1.33], [0.17, 1.24], [0.1, 1.17], [0.001, 1.16],
];
function buildUrn(kit) {
  const b = shop(), [x, y] = pedestal.mid, N = 28, round = 168;
  b.shade = 1.12;
  // Plaster or painted wood. Flutes swell on the lower half of the bowl.
  const flute = (z) => smooth(1.005, 1.05, z) * (1 - smooth(1.17, 1.212, z)), rows = [];
  URN.forEach(([r, z], i) => { if (i) { const [q, w] = URN[i - 1], n = max(1, floor(hypot(r - q, z - w) / 0.012)); for (let k = 1; k <= n; k++) rows.push([mix(q, r, k / n), mix(w, z, k / n)]); } else rows.push([r, z]); });
  b.surface("plaster", rows.map(([r, z], i) => span(round, (u) => {
    const w = u * 2 * PI, out = i < rows.length - 24 ? 0.011 * flute(z) * (abs(cos((w * N) / 2)) ** 0.7 - 0.6) : 0;
    return on(x + (r + out) * cos(w), y + (r + out) * sin(w), z);
  })));
  kit.add(b, "Urn");
}

// A low-backed armchair of wood, by its arms and one of its legs in the portrait of the chief. The
// rest of it is the common chair of this kind.
function buildChair(kit) {
  const b = shop(), { at: [x, y], arms, seat } = chair, turn = 0.12;
  const put = (a, c, z) => on(x + a * cos(turn) - c * sin(turn), y + a * sin(turn) + c * cos(turn), z);
  b.shade = 0.75;
  // The seat, a little hollow, and four splayed legs with their stretchers.
  const seatAt = (w, r) => [0.235 * r * cos(w), 0.215 * r * sin(w) - (sin(w) < 0 ? 0.015 * r : 0)];
  const plate = (z, r) => span(36, (u) => put(...seatAt(u * 2 * PI, r), z));
  b.surface("walnut", [plate(seat - 0.028, 0.02), plate(seat - 0.028, 0.93), plate(seat - 0.012, 1), plate(seat, 0.97), plate(seat - 0.006, 0.8), plate(seat - 0.012, 0.4), plate(seat - 0.012, 0.02)]);
  const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [[p * 0.15, q * 0.13, seat - 0.02], [p * 0.235, q * 0.215, 0.012]]);
  for (const [a, c] of legs) b.turned("walnut", put(...a), put(...c), [[0, 0.013], [0.12, 0.016], [0.2, 0.021], [0.26, 0.014], [0.3, 0.02], [0.55, 0.021], [0.6, 0.014], [0.66, 0.018], [1, 0.011]], 10, 1);
  const half = legs.map(([a, c], i) => a.map((v, k) => mix(v, c[k], i < 2 ? 0.55 : 0.45)));
  for (const [i, j] of [[0, 3], [1, 2], [0, 1]]) b.turned("walnut", put(...half[i]), put(...half[j]), [[0, 0.007], [0.5, 0.013], [1, 0.007]], 8);
  // The bow of arms and back, with a crest behind, on turned spindles.
  const bow = (w) => [0.268 * cos(w) * (1 + 0.04 * abs(cos(w))), 0.05 + 0.235 * sin(w)], around = [[-0.272, -0.25], ...span(18, (k) => bow(PI - k * PI)), [0.272, -0.25]];
  const rail = (wide, z, high) => { const inner = around.map(([a, c]) => [a * (1 - wide), c > 0 ? c * (1 - wide) : c]); return [[around, z], [around, z + high], [inner, z + high], [inner, z], [around, z]].map(([line, h]) => line.map(([a, c]) => put(a, c, h))); };
  b.surface("walnut", rail(0.17, arms - 0.022, 0.026));
  const crest = span(18, (k) => bow(PI * (0.87 - 0.74 * k))), q = (r, h) => crest.map(([a, c]) => put(a * r, c * r, h));
  b.surface("walnut", [q(1, arms), q(1.04, arms + 0.075), q(0.95, arms + 0.078), q(0.9, arms), q(1, arms)]);
  for (const k of [-0.06, 0.09, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.91, 1.06]) {
    const w = PI * (1 - k), top = k < 0 || k > 1 ? [k < 0 ? -0.25 : 0.25, -0.17] : bow(w).map((v) => v * 0.92), foot = seatAt(k < 0 || k > 1 ? (k < 0 ? PI + 0.35 : -0.35) : w, 0.86);
    b.turned("walnut", put(...foot, seat - 0.01), put(...top, arms - 0.02), [[0, 0.007], [0.3, 0.012], [0.45, 0.014], [0.6, 0.008], [1, 0.007]], 8);
  }
  kit.add(b, "Armchair");
}

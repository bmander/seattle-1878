import { boilers, chimneys, cross, exhaust, heater, inner } from "./powerPlan.js";
import { PI, about, abs, both, chance, cos, inside, lights, max, min, order, piece, roofAt, round, sin, trusses, without } from "./powerWalls.js";
// The roof of the power house from below. The map says trusses, and nothing more. These are
// king posts of fir with rods of iron, of the kind that spanned a sixty foot house, with
// purlins and two inch boards on them. A lantern with slats stands over the cars, as outside,
// and another over the fires, for steam and heat. Lights of ribbed glass over the repair shop.
const flat = (x, y, z) => [x, y, z], [S0, S1] = inner.s, L = inner.l[1], [F0, F1] = cross.fire;
export const purlins = [1.56, 3.1, 4.65, 6.2, 7.75];
export const lanternRoofs = [[6.05, 33.95], [65.2, 75.6]]; // the first is on the shell of the house too
const HALF = 1.42;
export const skylights = [43.6, 51.8].flatMap((s) => both.map((side) => ({ s: about(s, 1.15), l: order(side * 3.22, side * 4.52), side })));
// What goes through the roof, and the holes that leave room for it.
// The exhaust pipe behind the fire wall (powerPipes.js), and the waste pipe of each safety valve (powerBoilers.js).
export const riser = { at: [63.3, heater.at[1]], r: exhaust.r };
const wastes = boilers.map(({ l }) => ({ at: [69.32, l - 0.2], r: 0.047, gap: 0.05 }));
const through = [...chimneys.map(({ at, r }) => ({ at, r, gap: 0.14 })), { ...riser, gap: 0.06 }, ...wastes];
const cuts = [...lanternRoofs.map(([a, b]) => [a, b, -HALF, HALF]), ...skylights.map(({ s, l }) => [...s, ...l]), ...through.map(({ at: [s, l], r, gap }) => [...about(s, r + gap), ...about(l, r + gap)])];
const spans = [[S0, F0], [F1, S1]];

export function roofing() {
  const b = inside(4);
  for (const side of both) {
    b.along = [0, side, -0.326];
    for (const [from, to] of spans) for (let s = from, i = 0; s < to - 0.01; i++) {
      let e = s + 0.17 + 0.07 * chance(i, side + 3);
      if (to - e < 0.12) e = to;
      const joint = purlins[floor3(chance(i, side + 7))];
      for (const [k, [u, v]] of [[0, joint], [joint, L]].entries()) for (const [p, q, c, d] of without([s, e - 0.004, ...order(side * u, side * v)], cuts)) {
        b.shade = 0.62 + 0.5 * chance(i * 1.3 + side, k + from);
        const m = d - c > 0.01 ? d - (side > 0 ? 0.004 : 0) : d;
        b.face("board", [p, c, roofAt(c)], [q, c, roofAt(c)], [q, m, roofAt(m)], [p, m, roofAt(m)]);
      }
      s = e;
    }
    // Something dark behind the joints.
    b.shade = 0.3;
    for (const [from, to] of spans) for (const [p, q, c, d] of without([from, to, ...order(0, side * L)], cuts)) b.face("board", [p, c, roofAt(c) + 0.008], [q, c, roofAt(c) + 0.008], [q, d, roofAt(d) + 0.008], [p, d, roofAt(d) + 0.008]);
  }
  b.along = null;
  // Purlins from truss to truss, notched over the rafters, that keep clear of the hot iron.
  for (const [from, to] of spans) {
    const stops = [from, ...trusses.filter((s) => s > from && s < to), to];
    for (let i = 1; i < stops.length; i++) for (const l of [0, ...purlins.flatMap((x) => [x, -x])]) {
      const top = roofAt(l) - (l ? 0.018 : 0.03), z = [top - (l ? 0.2 : 0.16), top];
      const free = l ? through.filter((h) => abs(h.at[1] - l) < h.r + 0.12) : lanternRoofs.map(([a, c]) => ({ at: [(a + c) / 2], r: (c - a) / 2 - 0.12 }));
      for (const [p, q] of without([stops[i - 1], stops[i], 0, 1], free.map((h) => [h.at[0] - h.r - 0.22, h.at[0] + h.r + 0.22, 0, 1]))) { b.shade = 0.85 + 0.25 * chance(i, l); piece(b, "floor", flat, [p, q], about(l, 0.055), z); }
    }
  }
  // Short pieces that frame the big chimney where the purlin had to be cut.
  { const [s] = chimneys[0].at, r = chimneys[0].r + 0.22; b.shade = 0.8; for (const x of [s - r - 0.1, s + r]) if (x < S1 - 0.1) b.cut("floor", "s", [x, x + 0.1], [[6.25, roofAt(6.25) - 0.02], [L, roofAt(L) - 0.02], [L, roofAt(L) - 0.2], [6.25, roofAt(6.25) - 0.2]]); }
  // Where a waste pipe takes the place of a purlin, a second timber lies beside it.
  for (const { at: [s, l] } of wastes) for (const x of purlins.flatMap((q) => [q, -q])) if (abs(l - x) < 0.167) { const y = x + (l > x ? -0.115 : 0.115); b.shade = 0.8; piece(b, "floor", flat, about(s, 1.0), about(y, 0.05), [roofAt(abs(y) + 0.05) - 0.22, roofAt(abs(y) + 0.05) - 0.018]); }
  return b;
}
const floor3 = (x) => 1 + Math.floor(x * 2.99);

const TIE = [8.17, 8.47], under = (l) => roofAt(l) - 0.21; // the tie beam, and the back of the rafters
const FOOT = 0.32; // of the king post: where the struts stand on its shoulders
export function trussWork() {
  const b = inside(4);
  for (const [j, s] of trusses.entries()) {
    const wide = about(s, 0.12), tone = s > F1 ? 0.75 : 0.95;
    b.shade = tone * (0.85 + 0.25 * chance(j, 1));
    b.block("floor", wide, [-L, L], TIE, 0.014);
    b.along = "z"; b.shade = tone * (0.85 + 0.25 * chance(j, 2));
    // The king post, with shoulders above and below for what leans on it.
    const h = under(0) - 0.02, half = [[0.17, TIE[1]], [0.17, TIE[1] + FOOT - 0.1], [0.105, TIE[1] + FOOT], [0.105, h - 0.42], [0.17, h - 0.32], [0.17, h - 0.06]];
    b.cut("floor", "s", about(s, 0.1), [...half, ...half.map(([l, z]) => [-l, z]).reverse()], { bevel: 0.008 });
    for (const side of both) {
      const cut = (paint, x, points) => { const [p, q] = [points[0], points[1]]; b.along = [0, side * (q[0] - p[0]), q[1] - p[1]]; b.cut(paint, "s", x, points.map(([l, z]) => [side * l, z]), { bevel: 0.008 }); };
      b.shade = tone * (0.85 + 0.25 * chance(j, 5 + side));
      cut("floor", wide, [[0.17, under(0.17)], [8.62, under(8.62)], [8.32, TIE[1] - 0.05], [8.0, TIE[1]], [7.9, under(7.9) - 0.26], [0.17, under(0.17) - 0.26]]);
      // Two struts on each side, that stand against the king post and the foot of the rod.
      b.shade = tone * (0.8 + 0.25 * chance(j, 9 + side));
      cut("floor", about(s, 0.075), [[0.17, TIE[1] + 0.02], [2.86, under(2.86) - 0.26], [3.12, under(3.12) - 0.26], [0.17, TIE[1] + 0.21]]);
      cut("floor", about(s, 0.075), [[3.18, TIE[1]], [6.32, under(6.32) - 0.26], [5.86, under(5.86) - 0.26], [3.18, TIE[1] + 0.17]]);
    }
    b.along = null;
    // Templates of stone on the corbels.
    for (const side of both) { b.shade = 0.9; b.box("stone", about(s, 0.22), order(side * (L - 0.27), side * L), [TIE[0] - 0.035, TIE[0] - 0.001]); }
  }
  return b;
}
// Rods, stirrups, straps at the heels, nuts with their washers, and iron dogs.
export function trussIron() {
  const b = inside(4);
  for (const s of trusses) {
    for (const side of both) {
      for (const l of [3.12, 6.36]) {
        const y = side * l;
        for (const x of [-0.045, 0.045]) if (l < 4 || x > 0) b.rod("iron", [s + (l < 4 ? x : 0) + (l < 4 ? 0 : 0), y, TIE[0] - 0.06], [s + (l < 4 ? x : 0), y, under(l) + 0.05], 0.013, 0.013, 7, 0);
        b.shade = 0.8; b.block("cast", about(s, 0.085), about(y, 0.06), [TIE[0] - 0.022, TIE[0] - 0.001], 0.004);
        for (const x of l < 4 ? [-0.045, 0.045] : [0]) b.turned("worn", [s + x, y, TIE[0] - 0.024], [s + x, y, TIE[0] - 0.05], [[0, 0.024], [1, 0.024]], 6, 3);
        b.shade = 1;
      }
      // A strap round the heel, drawn up with two bolts.
      for (const x of both) { b.along = [0, side * 0.55, 1]; const p = (l, z) => [s + x * 0.1225, side * l, z]; b.shade = 0.85; b.face("iron", p(8.1, TIE[0] - 0.004), p(8.17, TIE[0] - 0.004), p(7.78, under(7.78) + 0.01), p(7.71, under(7.71) + 0.01)); b.along = null; b.studs("worn", [p(8.08, TIE[0] + 0.1), p(7.82, under(7.82) - 0.1)], [x, 0, 0], 0.018, 0.9); }
      b.box("iron", about(s, 0.1255), order(side * 8.09, side * 8.16), [TIE[0] - 0.012, TIE[0] - 0.002]);
    }
    // The stirrup under the tie beam at the king post.
    for (const x of both) { b.shade = 0.8; b.box("iron", order(s + x * 0.121, s + x * 0.13), [-0.035, 0.035], [TIE[0] - 0.01, TIE[1] + 0.01]); b.box("iron", order(s + x * 0.101, s + x * 0.13), [-0.035, 0.035], [TIE[1] + 0.002, TIE[1] + 0.012]); b.box("iron", order(s + x * 0.101, s + x * 0.109), [-0.035, 0.035], [TIE[1] + 0.01, TIE[1] + 0.5]); b.studs("worn", [0.2, 0.42].map((z) => [s + x * 0.109, 0, TIE[1] + z]), [x, 0, 0], 0.018, 0.9); }
    b.box("iron", about(s, 0.13), [-0.035, 0.035], [TIE[0] - 0.012, TIE[0] - 0.002]);
    for (const x of both) for (const side of both) b.pipe("iron", [[s + x * 0.095, side * 0.13, under(0) - 0.2], [s + x * 0.128, side * 0.13, under(0) - 0.2], [s + x * 0.128, side * 0.42, under(0.42) - 0.12], [s + x * 0.11, side * 0.42, under(0.42) - 0.12]], 0.008, { bend: 0.01, n: 5 });
  }
  return b;
}

// Lanterns: a box over the ridge with slats on both sides.
const EAVE = 12.36, TOP = 12.93, head = (l) => TOP - ((TOP - EAVE) * abs(l)) / 1.5;
export function lanterns() {
  const b = inside(5);
  for (const [k, [s0, s1]] of lanternRoofs.entries()) {
    const n = round((s1 - s0) / 2.05), step = (s1 - s0) / n, out = k ? 1.62 : 1.47;
    for (const side of both) {
      const y = side * HALF;
      // A curb, posts, boards up to the slats, and the plate.
      b.shade = 0.8; piece(b, "floor", flat, [s0, s1], order(y, y + side * 0.06), [roofAt(1.5) - 0.18, 11.42]);
      piece(b, "floor", flat, [s0, s1], order(y - side * 0.03, y + side * 0.06), [EAVE - 0.1, EAVE + 0.02]);
      for (let i = 0; i <= n; i++) { b.shade = 0.75 + 0.3 * chance(i, side + k); b.block("floor", [max(s0, s0 + i * step - 0.05), min(s1, s0 + i * step + 0.05)], order(y - side * 0.04, y + side * 0.06), [11.1, EAVE], 0.006); }
      for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const z = 11.44 + 0.135 * j, x = [s0 + i * step + 0.05, s0 + (i + 1) * step - 0.05]; b.shade = 0.75 + 0.35 * chance(i * 7 + j, side + k); b.along = "s"; b.face("grey", [x[0], y - side * 0.03, z + 0.13], [x[1], y - side * 0.03, z + 0.13], [x[1], y + side * 0.075, z], [x[0], y + side * 0.075, z]); b.face("grey", [x[0], y - side * 0.03, z + 0.145], [x[1], y - side * 0.03, z + 0.145], [x[1], y + side * 0.075, z + 0.015], [x[0], y + side * 0.075, z + 0.015]); }
      // Its own little roof.
      b.along = "s";
      for (let i = 0; i < 9; i++) { const [u, v] = [i, i + 1].map((x) => (side * out * x) / 9); b.shade = 0.65 + 0.4 * chance(i, side + 30); b.face("board", [s0 - 0.1, u, head(u)], [s1 + 0.1, u, head(u)], [s1 + 0.1, v * 0.998, head(v)], [s0 - 0.1, v * 0.998, head(v)]); }
      b.shade = 1; if (k) b.face("roof", [s0 - 0.15, 0, TOP + 0.05], [s1 + 0.15, 0, TOP + 0.05], [s1 + 0.15, side * (out + 0.03), head(out) + 0.03], [s0 - 0.15, side * (out + 0.03), head(out) + 0.03]);
      b.along = null;
    }
    for (const s of [s0, s1]) {
      b.along = "z";
      for (let i = 0; i < 14; i++) { const [u, v] = [i, i + 1].map((x) => -HALF - 0.05 + ((2 * HALF + 0.1) * x) / 14); b.shade = 0.7 + 0.4 * chance(i, s); b.face("board", [s, u, roofAt(u) - 0.02], [s, v - 0.003, roofAt(v) - 0.02], [s, v - 0.003, head(v)], [s, u, head(u)]); }
      b.along = null; b.shade = 0.75; b.cut("floor", "s", [s - 0.05, s + 0.05], [[-1.62, roofAt(1.62) - 0.02], [0, roofAt(0) - 0.02], [1.62, roofAt(1.62) - 0.02], [1.62, roofAt(1.62) - 0.2], [0, roofAt(0) - 0.2], [-1.62, roofAt(1.62) - 0.2]]);
    }
    // Rafters and iron ties across.
    for (let i = 1; i < n; i++) { const s = s0 + i * step; b.shade = 0.75; b.cut("floor", "s", about(s, 0.035), [[-HALF, head(HALF) - 0.005], [0, TOP - 0.005], [HALF, head(HALF) - 0.005], [HALF, head(HALF) - 0.11], [0, TOP - 0.12], [-HALF, head(HALF) - 0.11]]); b.rod("iron", [s, -HALF, EAVE - 0.05], [s, HALF, EAVE - 0.05], 0.009, 0.009, 5, 0); }
  }
  return b;
}
// Lights of glass in the slope over the repair shop, in bars of iron.
export function topLights(panes) {
  const b = inside(6);
  for (const { s: [s0, s1], l: [l0, l1] } of skylights) {
    const top = (l) => roofAt(l) + 0.26, wall = (put, x) => { b.shade = 1.1; piece(b, "weather", put, x, [0, 0.04], [0, 1]); };
    for (const [l, d] of [[l0, -1], [l1, 1]]) wall((x, y, z) => [x, l + d * y, roofAt(l) - 0.03 + z * 0.29], [s0 - 0.04, s1 + 0.04]);
    for (const [s, d] of [[s0, -1], [s1, 1]]) wall((x, y, z) => [s + d * y, x, roofAt(x) - 0.03 + z * 0.29], [l0, l1]);
    b.shade = 0.8;
    for (let i = 0; i <= 5; i++) { const s = s0 + ((s1 - s0) * i) / 5; piece(b, "iron", (x, y, z) => [x, y, top(y) + z], about(s, 0.008), [l0, l1], [-0.03, 0.008]); }
    piece(b, "iron", (x, y, z) => [x, y, top(y) + z], [s0, s1], about((l0 + l1) / 2, 0.012), [-0.006, 0.006]);
    panes.push(...lights((x, y) => [x, y, top(y)], [s0, s1], [l0, l1], 5, 2));
    // A tin gutter for what drips from the lower edge, that every such light needed.
    const low = abs(l0) > abs(l1) ? l0 : l1, z = roofAt(low) - 0.05, y = low - Math.sign(low) * 0.05;
    b.shade = 0.8; b.surface("tin", Array.from({ length: 6 }, (_, i) => { const a = PI + (i * PI) / 5; return [s0 - 0.06, s1 + 0.06].map((s) => [s, y + 0.045 * cos(a), z + 0.045 * sin(a)]); }));
  }
  return b;
}
// Sheet iron where hot pipes go through wood: a plate below with a round hole, a cone on the
// slope above. zed is the slope, or a level for a floor.
export function collar(b, [s, l], r, zed, { half = r + 0.24, up = 0.34, way = 1, paint = "iron" } = {}) {
  const n = 24, spot = (i, q) => { const w = (i * 2 * PI) / n; return [cos(w) * q, sin(w) * q]; };
  b.shade = 0.8;
  for (let i = 0; i < n; i++) {
    const corner = (k) => { const [x, y] = spot(k, 1), m = half / max(abs(x), abs(y)); return [s + x * m, l + y * m]; }, ring = (k) => { const [x, y] = spot(k, r + 0.012); return [s + x, l + y]; };
    const [a, c, d, e] = [corner(i), corner(i + 1), ring(i + 1), ring(i)];
    b.face(paint, ...[a, c, d, e].map(([x, y]) => [x, y, zed(y)]));
  }
  if (up) b.turned(paint, [s, l, zed(l) - (zed(l + 0.5) === zed(l) ? 0 : way * 0.1)], [s, l, zed(l) + way * up], [[0, r + 0.12], [0.5, r + 0.05], [0.85, r + 0.012], [1, r + 0.012]], 28);
  b.studs("worn", Array.from({ length: 12 }, (_, i) => { const q = (i % 3) / 2 - 0.5, k = floor(i / 3), h = half - 0.03, [x, y] = [[q * 2 * h, -h], [h, q * 2 * h], [-q * 2 * h, h], [-h, -q * 2 * h]][k]; return [s + x, l + y, zed(l + y) - 0.001]; }), [0, 0, zed(0) > 5 && way > 0 ? -1 : 1], 0.012, 0.5);
}
const floor = Math.floor;
export function flashings() {
  const b = inside(5);
  for (const { at, r } of through) {
    if (abs(at[1]) < HALF && r < 0.1) { collar(b, at, r, (l) => head(l) - 0.012, { half: 0.16, up: 0 }); continue; } // up through the lantern
    collar(b, at, r, (l) => roofAt(l) - 0.014, { half: r > 0.1 ? r + 0.24 : 0.16, up: 0 }); collar(b, at, r, (l) => roofAt(l) + 0.135, { half: r + 0.3, up: r > 0.2 ? 0.34 : 0 });
  }
  return b;
}

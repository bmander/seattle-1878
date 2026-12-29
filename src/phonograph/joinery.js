import { plate } from "../machinery/workshop.js";
import { chance } from "../power/powerWalls.js";
import { frame, max, min, piece, plaster, raised, round, toned, WOOD, without } from "../hotel/hotelWood.js";
import { drape, hanging } from "./furnish.js";
// What the mill of the owners sold for the inside of a house: floors, walls of matched boards
// or paper, stairs, sashes. b is the shop, sheet gathers what bears a drawing, see surfaces.js,
// and g is what is of glass.
const THICK = 0.032;

// A floor of boards along x or y, with what lies under it.
export function deck(b, [x0, x1, y0, y1], z, { along = "y", tone = 1, under = "plaster", deep = 0.16 } = {}) {
  toned(b, tone, () => b.face(along === "y" ? "boards" : "across", [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]));
  toned(b, 0.85, () => b.box(under, [x0, x1], [y0, y1], [z - deep, z - 0.03]));
}
// The face of a wall with openings left free.
export const boarded = (b, put, x, z, cuts = [], { paint = "beads", tone = 0.9 } = {}) => toned(b, tone, () => plaster(b, put, x, z, cuts, paint));
// A papered wall: a dado of boards with its cap, or a skirting alone, the paper, a border and
// a moulding under the ceiling.
export function papered(b, sheet, put, x, [z0, z1], cuts, { name = "hall", dado = 0.98, frieze = 0.36, skirt = 0.17, tone = 0.7, crown = 0.13, moulded = true } = {}) {
  const low = z0 + (dado || skirt), top = z1 - crown, rail = top - frieze;
  // Behind the paper is plaster, which the shadows know.
  toned(b, 0.8, () => plaster(b, put, x, [low, z1], cuts, "plaster", -0.02));
  if (dado) boarded(b, put, x, [z0, low], cuts, { tone: 0.72 });
  for (const [a, c, e, g] of without([...x, low, rail], cuts)) sheet.wall(name, put, [a, c], [e, g], { up: z0 });
  if (frieze) for (const [a, c, e, g] of without([...x, rail, top], cuts)) sheet.wall(`${name}Border`, put, [a, c], [e, g], { up: rail });
  const run = (z, h, out, paint = WOOD, shade = tone) => { for (const [a, c] of without([...x, z, z + h], cuts)) toned(b, shade, () => piece(b, paint, put, [a, c], [0, out], [z, z + h])); };
  if (dado) run(low - 0.03, 0.05, 0.028), run(low + 0.02, 0.02, 0.045);
  run(z0, skirt, 0.024), run(z0 + skirt, 0.022, 0.014);
  run(rail - 0.018, 0.026, 0.022), run(rail + 0.008, 0.012, 0.03);
  if (crown && moulded) run(z1 - 0.06, 0.06, 0.08, "cream", 0.95), run(z1 - 0.095, 0.035, 0.055, "cream", 0.9), run(z1 - 0.13, 0.035, 0.03, "cream", 0.95);
}
export const skirting = (b, put, x, z, high = 0.14, paint = WOOD, tone = 0.65) => toned(b, tone, () => { piece(b, paint, put, x, [0, 0.02], [z, z + high]); piece(b, paint, put, x, [0, 0.03], [z + high, z + high + 0.02]); });

// --- Stairs. ---
// A flight as a frame of its own: x along the way up from the first riser, y across, z up.
export function frameOf({ along, way, from, side: [a] }) {
  return along === "y" ? (x, y, z) => [a + y, from + way * x, z] : (x, y, z) => [from + way * x, a + y, z];
}
export function flight(b, f, { closed = true, paint = "fir", tone = 0.8, riser = "cream", deep = 0.2, sheet = null } = {}) {
  const put = frameOf(f), { n, rise, tread, z } = f, wide = f.side[1] - f.side[0], edge = [];
  for (let k = 0; k < n; k++) {
    const x = k * tread, h = z + k * rise, top = h + rise;
    if (closed) toned(b, 0.78 + 0.08 * chance(k, z), () => { piece(b, riser, put, [x, x + 0.018], [0, wide], [h, top - THICK]); piece(b, riser, put, [x - 0.014, x], [0, wide], [top - THICK - 0.014, top - THICK]); });
    if (k < n - 1) toned(b, tone * (0.88 + 0.2 * chance(z, k)), () => {
      piece(b, paint, put, [x - 0.02, x + tread + 0.018], [0, wide], [top - THICK, top]);
      b.rod(paint, put(x - 0.02, 0, top - THICK / 2), put(x - 0.02, wide, top - THICK / 2), THICK / 2, THICK / 2, 8);
    });
    // The profile over which a runner of carpet lies.
    edge.push([x - 0.005, h + 0.005], [x - 0.005, top - THICK - 0.012], [x - 0.036, top - THICK + 0.004], [x - 0.036, top - 0.006], [x - 0.024, top + 0.005]);
  }
  if (sheet) {
    const c = [wide / 2 - 0.31, wide / 2 + 0.31];
    let run = 0;
    for (let i = 1; i < edge.length; i++) {
      const [[x0, z0], [x1, z1]] = [edge[i - 1], edge[i]], next = run + Math.hypot(x1 - x0, z1 - z0);
      sheet.face("runner", [put(x0, c[0], z0), put(x0, c[1], z0), put(x1, c[1], z1), put(x1, c[0], z1)], [[0, run], [0.62, run], [0.62, next], [0, next]]);
      run = next;
    }
    for (let k = 1; k < n; k++) { const x = k * tread - 0.014, h = z + k * rise + 0.014; b.rod("brass", put(x, c[0] - 0.05, h), put(x, c[1] + 0.05, h), 0.006, 0.006, 6); for (const y of [c[0] - 0.05, c[1] + 0.05]) b.ball("brass", put(x, y, h), 0.011, 5); }
  }
  // The strings on both sides, and plaster or boards below.
  const k = rise / tread, run = (n - 1) * tread, lean = (x, y, h) => put(x, y, z + rise + x * k + h);
  toned(b, 0.66, () => { for (const y of [[0, 0.03], [wide - 0.03, wide]]) piece(b, WOOD, lean, [-0.02, run], y, [-rise - 0.06, closed ? 0.05 : 0.0]); });
  if (closed) toned(b, 0.9, () => piece(b, "plaster", lean, [0, run + 0.02], [0, wide], [-rise - deep, -rise - deep + 0.02]));
  return { put, lean, run, k };
}
// Boards that close the space under a flight, on the side y, down to the floor at z0.
export function spandrel(b, f, y, z0, way = 1, from = 0.02) {
  const put = frameOf(f), k = f.rise / f.tread, run = (f.n - 1) * f.tread, top = (x) => max(z0, f.z + f.rise * 0.6 + x * k);
  toned(b, 0.72, () => b.face("beads", put(from, y, z0), put(run, y, z0), put(run, y, top(run)), put(from, y, top(from))));
  toned(b, 0.6, () => piece(b, WOOD, put, [from, run], way > 0 ? [y, y + 0.02] : [y - 0.02, y], [z0, z0 + 0.12]));
}

// --- Windows. The wall of the shell has a real hole there, so one sees the town. ---
// head: "round" fills the corners over a round head. deep is the depth of the reveal.
export function sash(kit, b, put, [x0, x1], [z0, z1], { wide = 0.1, foot = true, cap = true, head = "flat", deep = 0.1, bars = 1, tone = 0.8 } = {}) {
  const mid = (z0 + z1) / 2, r = (x1 - x0) / 2, c = (x0 + x1) / 2, y = [-0.07, -0.035];
  toned(b, tone, () => frame(b, put, [x0, x1], [z0, z1], wide, cap, foot, deep));
  toned(b, 0.95, () => {
    for (const q of [[x0, x0 + 0.045], [x1 - 0.045, x1], ...(bars ? [[c - 0.011, c + 0.011]] : [])]) piece(b, "cream", put, q, y, [z0, z1]);
    for (const [q, o] of [[[z0, z0 + 0.07], 0], [[mid - 0.02, mid + 0.02], 0.012], [[z1 - 0.045, z1], 0]]) piece(b, "cream", put, [x0, x1], [y[0], y[1] + o], q);
    b.turned("brass", put(c, -0.022, mid + 0.02), put(c, -0.022, mid + 0.032), [[0, 0.016], [1, 0.012]], 10, 3);
  });
  if (head === "round") toned(b, tone, () => corners(b, put, c, z1 - r, r - 0.012, r + 0.004, r + 0.004, -0.03, 0));
  pane(kit, put, [x0, x1], [z0, z1], -0.052);
}
export function pane(kit, put, [x0, x1], [z0, z1], y) {
  const o = put(0, 0, 0), r = put(1, 0, 0).map((v, i) => v - o[i]);
  kit.hang(plate(kit.glass, put((x0 + x1) / 2, y, (z0 + z1) / 2), r, [0, 0, 1], x1 - x0, z1 - z0));
}
// What is between a round of the radius r about c and z, and a square of the half width a and the
// half height h. from is where it begins, 0 for the upper half alone and -PI/2 or so for all.
export function corners(b, put, c, z, r, a, h, y, from = 0) {
  const n = from ? 32 : 16, w = (i) => from + ((from ? 2 * Math.PI : Math.PI) * i) / n, out = (q) => { const k = min(a / max(1e-6, Math.abs(Math.cos(q))), h / max(1e-6, Math.abs(Math.sin(q)))); return [c + k * Math.cos(q), z + k * Math.sin(q)]; };
  for (let i = 0; i < n; i++) {
    const [p, q] = [w(i), w(i + 1)], at = (v) => [c + r * Math.cos(v), z + r * Math.sin(v)], [e, f, g, k] = [at(p), at(q), out(q), out(p)];
    b.face(WOOD, put(e[0], y, e[1]), put(f[0], y, f[1]), put(g[0], y, g[1]), put(k[0], y, k[1]));
    b.face(WOOD, put(e[0], y, e[1]), put(f[0], y, f[1]), put(f[0], y - 0.07, f[1]), put(e[0], y - 0.07, e[1]));
  }
}
// Lace that hangs over the glass, and heavy cloth on a pole before it, tied back to the sides.
export function curtains(b, sheet, put, [x0, x1], [z0, z1], { lace = 0.5, drapes = null, y = 0.035, floor: low = z0, over = 0.14 } = {}) {
  const c = (x0 + x1) / 2, top = z1 + 0.06;
  if (lace) for (const s of [-1, 1]) {
    const [a, d] = s < 0 ? [x0 + 0.01, c + 0.03] : [c - 0.03, x1 - 0.01], rows = hanging(a, d, z1 - 0.04, z0 + 0.02, { folds: 5, deep: 0.012, rows: 8, n: 30, side: s, wide: (t) => 1 - lace * Math.sin(Math.min(1, t * 1.15) * 2.2) ** 2 * 0.9 });
    sheet.skin("lace", rows.map((row) => row.map(([x, o, z]) => put(x, -0.012 + o, z))), (i, j) => [j * (0.56 / 30), -i * (1.9 / 8) * (z1 - z0) / 2]);
  }
  if (!drapes) return;
  const [a, d] = [x0 - over, x1 + over], pole = (x) => put(x, y + 0.05, top + 0.06);
  toned(b, 1, () => { b.rod("brass", pole(a - 0.03), pole(d + 0.03), 0.014, 0.014, 10); for (const x of [a - 0.04, d + 0.04]) b.ball("brass", pole(x), 0.03, 8); });
  for (const x of [a, d]) b.rod("brass", put(x, 0, top + 0.06), pole(x), 0.008, 0.008, 6);
  const tie = z0 + (z1 - z0) * 0.28 - low, tall = top - low, k = 1 - tie / tall;
  for (const s of [-1, 1]) {
    const w = (d - a) * 0.36, [e, f] = s < 0 ? [a, a + w] : [d - w, d], shape = (t) => (t < k ? 1 - 0.58 * (t / k) ** 1.6 : 0.42 + 0.3 * Math.min(1, ((t - k) / (1 - k)) * 1.6));
    drape(b, drapes, (x, o, z) => put(x, y + 0.05 + o, z), e, f, top + 0.05, low + 0.01, { folds: 6, deep: 0.032, n: 60, rows: 20, side: s, wide: shape });
    const m = s < 0 ? a + w * 0.21 : d - w * 0.21;
    b.pipe("gold", [put(m - w * 0.23, y, low + tie), put(m - w * 0.22, y + 0.09, low + tie - 0.01), put(m + w * 0.22, y + 0.09, low + tie - 0.01), put(m + w * 0.23, y, low + tie)], 0.008, { bend: 0.03, n: 6 });
    for (let i = 0; i < 9; i++) { const q = e + ((f - e) * (i + 0.5)) / 9; b.ring("brass", put(q, y + 0.05, top + 0.055), [put(1, 0, 0)[0] - put(0, 0, 0)[0], put(1, 0, 0)[1] - put(0, 0, 0)[1], 0], 0.02, 0.003, 12, 4); }
  }
}
// The front of something built in, in panels.
export function fronted(b, put, [x0, x1], [z0, z1], y, n, { paint = WOOD, tone = 0.8 } = {}) {
  const w = (x1 - x0) / n;
  toned(b, tone, () => { piece(b, paint, put, [x0, x1], [0, y], [z0, z1]); for (let i = 0; i < n; i++) raised(b, put, [x0 + i * w + 0.05, x0 + (i + 1) * w - 0.05], [z0 + 0.06, z1 - 0.05], { y, high: 0.014, paint }); });
}

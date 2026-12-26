import { plate } from "../machinery/workshop.js";
import { chance } from "../power/powerWalls.js";
import { balustrade, door, frame, leaf, lining, max, newel, piece, plaster, round, side, toned, WOOD, without } from "../hotel/hotelWood.js";
import { arch, attic, bellAt, boards, flights, front, gate, hall, hatch, high, landing, levels, oculus, rows, tower, upper } from "./towerPlan.js";
// The rooms on the way up: the hall behind the front door, the landing over it, the attic, the
// inside of the tower and the little room under its bell. All of it is a guess, in the plain
// joinery that the mill of the owners sold: matched boards, plaster, and turned balusters.
const { p: P, q: Q, mid: [cx, cy] } = tower, X = (p) => cx + p, Y = (q) => cy + q;
const { first, second, third, fourth, ladder } = flights, THICK = 0.032;

// Boards come in lengths of about 2 m. Much longer ones are also so thin in the picture that
// a renderer without a graphics card gets their depth wrong.
const lengths = ([a, c], k) => { const n = max(1, round((c - a) / 2.1)), cut = (i) => (i <= 0 ? a : i >= n ? c : a + ((c - a) * (i + 0.36 * (chance(k, i) - 0.5))) / n); return Array.from({ length: n }, (_, i) => [cut(i), cut(i + 1)]); };
// Floor boards along x or y, with what lies under them.
function deck(b, [x0, x1, y0, y1], z, { along = "y", paint = "fir", wide = 0.12, under = "lime", deep = 0.16, tone = 0.72 } = {}) {
  const [a, c] = along === "y" ? [x0, x1] : [y0, y1], n = max(1, round((c - a) / wide)), w = (c - a) / n;
  for (let i = 0; i < n; i++) {
    const q = [a + i * w + 0.001, a + (i + 1) * w - 0.001];
    b.along = along === "y" ? "l" : "s";
    lengths(along === "y" ? [y0, y1] : [x0, x1], i).forEach((run, j) => toned(b, tone * (0.84 + 0.3 * chance(i + 7 * j, z)), () => {
      const [[a, c], [e, g]] = along === "y" ? [q, run] : [run, q];
      b.face(paint, [a, e, z], [c, e, z], [c, g, z], [a, g, z]);
    }));
    b.along = null;
  }
  toned(b, 0.7, () => { b.box(under, [x0, x1], [y0, y1], [z - deep, z - 0.03]); });
}
// Upright or level matched boards on a wall, with openings left free.
function matched(b, put, [x0, x1], [z0, z1], cuts = [], { paint = "matched", tone = 0.8, wide = 0.1, level = false } = {}) {
  const [a, c] = level ? [z0, z1] : [x0, x1], n = max(1, round((c - a) / wide)), w = (c - a) / n;
  toned(b, tone * 0.35, () => plaster(b, put, [x0 - 0.006, x1 + 0.006], [z0, z1], cuts, paint, -0.006));
  for (let i = 0; i < n; i++) {
    const q = [a + i * w + 0.003, a + (i + 1) * w - 0.003], was = b.along;
    const long = put(level ? 1 : 0, 0, level ? 0 : 1).map((v, k) => v - put(0, 0, 0)[k]);
    b.along = long;
    for (const [e, g, h, k] of without(level ? [x0, x1, ...q] : [...q, z0, z1], cuts))
      (level ? lengths([e, g], i) : [[e, g]]).forEach(([e, g], j) => toned(b, tone * (0.86 + 0.26 * chance(i + 5 * j, a)), () => b.face(paint, put(e, 0, h), put(g, 0, h), put(g, 0, k), put(e, 0, k))));
    b.along = was;
  }
}
// A flight as a frame of its own: x along the way up from the first riser, y across, z up.
function frameOf({ along, way, from, side: [a] }) {
  return along === "y" ? (x, y, z) => [a + y, from + way * x, z] : (x, y, z) => [from + way * x, a + y, z];
}
function flight(b, f, { closed = true, paint = "fir", tone = 0.72, riser = "cream", deep = 0.2 } = {}) {
  const put = frameOf(f), { n, rise, tread, z } = f, wide = f.side[1] - f.side[0];
  for (let k = 0; k < n; k++) {
    const x = k * tread, h = z + k * rise;
    if (closed) toned(b, 0.72 + 0.1 * chance(k, z), () => piece(b, riser, put, [x, x + 0.018], [0, wide], [h, h + rise - THICK]));
    if (k < n - 1) toned(b, tone * (0.86 + 0.24 * chance(z, k)), () => piece(b, paint, put, [x - 0.028, x + tread + 0.018], [0, wide], [h + rise - THICK, h + rise]));
  }
  // The strings on both sides, and boards below.
  const k = rise / tread, run = (n - 1) * tread, lean = (x, y, h) => put(x, y, z + rise + x * k + h);
  toned(b, 0.62, () => { for (const y of [[0, 0.03], [wide - 0.03, wide]]) piece(b, WOOD, lean, [-0.02, run], y, [-rise - 0.06, closed ? 0.05 : 0.0]); });
  if (closed) toned(b, 0.75, () => piece(b, "lime", lean, [0, run + 0.02], [0, wide], [-rise - deep, -rise - deep + 0.02]));
  return { put, lean, run, k };
}
// Boards that close the space under a flight, on the side y, down to the floor at z0.
function spandrel(b, f, y, z0, way = 1, from = 0.02) {
  const put = frameOf(f), k = f.rise / f.tread, run = (f.n - 1) * f.tread, top = (x) => f.z + f.rise * 0.6 + x * k, n = round((run - from) / 0.11), w = (run - from) / n;
  for (let i = 0; i < n; i++) {
    const [a, c] = [from + i * w + 0.003, from + (i + 1) * w - 0.003];
    b.along = "z";
    toned(b, 0.62 * (0.88 + 0.22 * chance(i, z0)), () => b.face("matched", put(a, y, z0), put(c, y, z0), put(c, y, max(z0, top(c))), put(a, y, max(z0, top(a)))));
    b.along = null;
  }
  toned(b, 0.6, () => piece(b, WOOD, put, [from, run], way > 0 ? [y, y + 0.02] : [y - 0.02, y], [z0, z0 + 0.12]));
}
// A window seen from within, behind a blind of thin linen that lets the evening through.
function window(kit, b, put, [x0, x1], [z0, z1], { wide = 0.1, blind = 0.45, foot = true } = {}) {
  toned(b, 0.8, () => {
    frame(b, put, [x0, x1], [z0, z1], wide, false, foot, 0.085);
    const y = [-0.06, -0.03], mid = (z0 + z1) / 2;
    for (const q of [[x0, x0 + 0.05], [x1 - 0.05, x1], [(x0 + x1) / 2 - 0.012, (x0 + x1) / 2 + 0.012]]) piece(b, "cream", put, q, y, [z0, z1]);
    for (const q of [[z0, z0 + 0.07], [mid - 0.02, mid + 0.02], [z1 - 0.05, z1]]) piece(b, "cream", put, [x0, x1], y, q);
  });
  toned(b, 0.9, () => { piece(b, "duck", put, [x0 + 0.02, x1 - 0.02], [-0.025, -0.02], [z1 - (z1 - z0) * blind, z1]); b.rod("fir", put(x0 + 0.02, -0.022, z1 - (z1 - z0) * blind), put(x1 - 0.02, -0.022, z1 - (z1 - z0) * blind), 0.011, 0.011, 6); });
  sky(kit, put, [x0, x1], [z0, z1]);
}
// The evening behind a pane, for the shell of the house has none that one can look through.
function sky(kit, put, [x0, x1], [z0, z1], y = -0.075) {
  const o = put(0, 0, 0), r = put(1, 0, 0).map((v, i) => v - o[i]);
  kit.hang(plate(kit.sky, put((x0 + x1) / 2, y, (z0 + z1) / 2), r, [0, 0, 1], x1 - x0, z1 - z0));
}
const skirting = (b, put, x, z, high = 0.2, paint = "cream") => toned(b, 0.8, () => { piece(b, paint, put, x, [0, 0.02], [z, z + high]); piece(b, paint, put, x, [0, 0.03], [z + high, z + high + 0.02]); });

// --- The hall and the landing over it. ---
export function buildHouse(kit) {
  const b = lining(), [x0, x1] = hall.x, [y0, y1] = hall.y, top = upper.high;
  const W = side([x0, y0], [x1, y0]), S = side([x1, y0], [x1, y1]), E = side([x1, y1], [x0, y1]), N = side([x0, y1], [x0, y0]), long = y1 - y0, broad = x1 - x0;
  // A dado of boards and papered plaster over it, green below and brown above.
  const dress = (wall, x, [z0, z1], cuts, paper) => {
    for (const [a, c, e, g] of without([...x, z0, z0 + 0.98], cuts)) if (g > z0 + 0.97) matched(b, wall.put, [a, c], [e, g], [], { paint: "matched", tone: 0.7, wide: 0.085 });
    toned(b, 1, () => plaster(b, wall.put, x, [z0 + 0.98, z1], cuts, paper));
    for (const [a, c] of without([...x, z0 + 0.95, z0 + 1], cuts)) toned(b, 0.62, () => { piece(b, WOOD, wall.put, [a, c], [0, 0.03], [z0 + 0.95, z0 + 1.0]); piece(b, WOOD, wall.put, [a, c], [0, 0.045], [z0 + 1.0, z0 + 1.02]); });
    for (const [a, c] of without([...x, z0, z0 + 0.1], cuts)) toned(b, 0.6, () => piece(b, WOOD, wall.put, [a, c], [0, 0.026], [z0, z0 + 0.17]));
    toned(b, 0.9, () => { piece(b, "cream", wall.put, x, [0, 0.07], [z1 - 0.06, z1]); piece(b, "cream", wall.put, x, [0, 0.035], [z1 - 0.13, z1 - 0.06]); });
  };
  const gx = gate.x.map((x) => x - x0), over = [gate.head + 0.1, gate.head + 0.5];
  dress(W, [0, broad], [0, hall.high], [[gx[0] - 0.02, gx[1] + 0.02, 0, over[1]]], "drab");
  const parlours = [[1.9, 2.75], [5.3, 6.15]], rear = [0.62, 1.42];
  dress(S, [0, long], [0, hall.high], parlours.map((q) => [...q, 0, 2.3]), "drab");
  dress(E, [0, broad], [0, hall.high], [[...rear, 0, 2.2]], "drab");
  // The wall beside the stairs goes on through the well.
  toned(b, 1, () => plaster(b, N.put, [0, long], [0, hall.high], [], "drab"));
  toned(b, 0.95, () => plaster(b, N.put, [0, long], [hall.high, top], [], "cream"));
  dress(N, [0, y1 - first.to], [0, hall.high], [], "drab");
  dress(N, [0, y1 - first.to], [levels.upper, top], [], "cream");
  dress(N, [y1 - first.from, long], [0, hall.high], [], "drab");
  dress(N, [y1 - second.from, long], [levels.upper, top], [], "cream");
  for (const q of parlours) door(b, S.put, q, [0, 2.3], { leaves: 1, tone: 0.7, casing: 0.12 });
  door(b, E.put, rear, [0, 2.2], { leaves: 1, tone: 0.7, casing: 0.12 });

  // The front door, both leaves open, and the light over it.
  toned(b, 0.8, () => {
    const deep = front - y0 - 0.0;
    for (const [a, c] of [[gx[0] - 0.12, gx[0]], [gx[1], gx[1] + 0.12]]) piece(b, WOOD, W.put, [a, c], [0, 0.04], [0, over[1] + 0.12]);
    piece(b, WOOD, W.put, [gx[0] - 0.12, gx[1] + 0.12], [0, 0.04], [over[1], over[1] + 0.12]);
    piece(b, WOOD, W.put, gx, [deep, 0.03], [gate.head, over[0]]);
    for (const x of [[gx[0] - 0.02, gx[0]], [gx[1], gx[1] + 0.02]]) piece(b, WOOD, W.put, x, [deep, 0.02], [0, over[1]]);
    piece(b, WOOD, W.put, gx, [deep, 0.0], [over[1] - 0.02, over[1]]);
    piece(b, "stone", W.put, gx, [deep - 0.02, 0.03], [-0.03, 0.012]);
  });
  sky(kit, W.put, gx, [over[0], over[1]], -0.06);
  const wide = (gx[1] - gx[0]) / 2, open = { rows: [0.3, 0.2, 0.5], glass: 0.5, knob: wide - 0.07 };
  toned(b, 0.72, () => {
    leaf(b, (x, d, z) => [gate.x[0] - 0.01 - x, y0 + 0.045 + d, z], wide, [0.015, gate.head - 0.01], open);
    leaf(b, (x, d, z) => [gate.x[1] + 0.0 + d, y0 + x, z], wide, [0.015, gate.head - 0.01], open);
  });

  // Floors and ceilings.
  deck(b, [x0, x1, y0, y1], 0, { deep: 0.06 });
  deck(b, [x0, x1, front, y0], 0.005, { deep: 0.04, along: "x" });
  boards.upper.forEach((r) => deck(b, r, levels.upper, { deep: levels.upper - hall.high }));
  // The wall goes on up past the floor of the attic.
  toned(b, 0.95, () => plaster(b, N.put, [y1 - second.to - 0.02, y1 + 2.42], [top, levels.attic], [], "cream"));
  const lid = (z, cut) => { for (const [a, c, e, g] of without([x0, x1, y0, y1], cut)) b.face("lime", [a, e, z], [a, g, z], [c, g, z], [c, e, z]); };
  toned(b, 0.92, () => lid(top, [[...second.side, -2.4, second.to]]));
  // The edges of both wells.
  const lip = (x, y, z) => toned(b, 0.85, () => b.box("cream", x, y, z));
  lip([first.side[1] - 0.02, first.side[1]], [-1, first.to], [hall.high, levels.upper - 0.03]);
  lip([first.side[0], first.side[1]], [first.to - 0.02, first.to], [hall.high, levels.upper - 0.03]);

  // The stairs, with a post at the foot of each.
  flight(b, first), flight(b, second);
  const wideS = first.side[1] - first.side[0];
  spandrel(b, first, wideS + 0.005, 0);
  spandrel(b, second, wideS + 0.005, levels.upper, 1);
  toned(b, 0.9, () => plaster(b, side([x1, first.to + 0.02], [x0, first.to + 0.02]).put, [first.side[0] - x0 + x1 - x0 - wideS, broad], [0, hall.high], [], "drab"));
  const post = (x, y, z, h = 1.08) => newel(b, [x, y], z, z + h, 0.055, 0.66, 0.05), e = first.side[1] - 0.02;
  post(e, first.from - 0.06, 0, 1.2);
  post(e, second.from - 0.06, levels.upper, 1.15);
  const rail = (p, q, more) => balustrade(b, p, q, { tone: 0.66, foot: 0.07, ...more });
  // The rail of the first flight ends where the ceiling comes down to it.
  rail([e, first.from, first.rise], [e, first.from + 9 * first.tread, 10 * first.rise], { high: 0.84 });
  rail([e, second.from, levels.upper + second.rise], [e, second.from + 10 * second.tread, levels.upper + 11 * second.rise], { high: 0.84 });
  rail([e, second.to - 0.3, levels.upper], [e, first.to, levels.upper], { high: 0.86 });
  post(e, first.to, levels.upper);

  // The landing: a window over the street, three doors, and paper with a border.
  const wx = [0.88, 1.66];
  dress(W, [0, broad], [levels.upper, top], [[...wx, 4.48, 6.2]], "cream");
  window(kit, b, W.put, wx, [4.48, 6.2]);
  dress(S, [0, long], [levels.upper, top], [[1.2, 2.0, 4, 6.2], [4.2, 5.0, 4, 6.2]], "cream");
  for (const q of [[1.2, 2.0], [4.2, 5.0]]) door(b, S.put, q, [4, 6.2], { leaves: 1, tone: 0.7, casing: 0.12 });
  dress(E, [0, broad], [levels.upper, top], [[0.62, 1.42, 4, 6.2]], "cream");
  door(b, E.put, [0.62, 1.42], [4, 6.2], { leaves: 1, tone: 0.7, casing: 0.12 });
  // Runners of carpet.
  const strip = (x, y, z) => {
    const lay = (paint, [a, c], h) => { for (const [e, g] of lengths(y, 3)) b.face(paint, [a, e, z + h], [c, e, z + h], [c, g, z + h], [a, g, z + h]); };
    lay("claret", x, 0.008);
    for (const s of [x[0] + 0.04, x[1] - 0.06]) lay("gold", [s, s + 0.018], 0.0095);
  };
  toned(b, 0.6, () => {
    strip([-2.1, -1.5], [-4.7, 2.8], 0);
    strip([-2.1, -1.5], [-4.6, 2.9], levels.upper);
  });
  kit.add(b, "Hall and landing");
}

// --- The attic, a long room under the flat of the roof. ---
export function buildAttic(kit) {
  const b = lining(), [x0, x1] = attic.x, [y0, y1] = attic.y, z = levels.attic, top = attic.high;
  boards.attic.forEach((r) => deck(b, r, z, { deep: 0.1, tone: 0.6, wide: 0.15 }));
  const W = side([x0, y0], [x1, y0]), S = side([x1, y0], [x1, y1]), E = side([x1, y1], [x0, y1]), N = side([x0, y1], [x0, y0]);
  const ax = arch.x.map((x) => x - x0), gap = [...ax, z, arch.head];
  for (const [wall, long, cuts] of [[W, x1 - x0, [gap]], [S, y1 - y0, []], [E, x1 - x0, []], [N, y1 - y0, []]]) {
    matched(b, wall.put, [0, long], [z, top], cuts, { tone: 0.74, wide: 0.12, level: true });
    for (const [a, c] of without([0, long, z, z + 0.1], cuts)) toned(b, 0.55, () => piece(b, "matched", wall.put, [a, c], [0, 0.02], [z, z + 0.14]));
  }
  // The ceiling of boards on the joists of the flat roof.
  toned(b, 0.62, () => { b.along = "s"; b.face("matched", [x0, y0, top], [x0, y1, top], [x1, y1, top], [x1, y0, top]); b.along = null; });
  for (let x = x0 + 0.35; x < x1; x += 0.61) toned(b, 0.62 + 0.15 * chance(x, 3), () => { for (let i = 0; i < 4; i++) b.box("fir", [x - 0.028, x + 0.028], [i, i + 1].map((k) => y0 + ((y1 - y0) * k) / 4), [top - 0.14, top]); });
  // The way into the tower, cased on this side.
  toned(b, 0.8, () => { frame(b, W.put, ax, [z, arch.head], 0.11, true, false, 0.085); });
  // The rail round the stairs.
  const e = second.side[1] + 0.03, rail = (p, q) => balustrade(b, p, q, { tone: 0.62, foot: 0.07, high: 0.9 });
  newel(b, [e, second.to - 0.06], z, z + 1.05, 0.05, 0.62, 0.045);
  newel(b, [e, -2.42], z, z + 1.05, 0.05, 0.62, 0.045);
  rail([e, second.to - 0.1, z], [e, -2.38, z]);
  rail([e, -2.42, z], [x0, -2.42, z]);
  toned(b, 0.6, () => { b.box("cream", [second.side[1], second.side[1] + 0.02], [-2.4, second.to], [upper.high, z - 0.03]); b.box("cream", second.side, [-2.42, -2.4], [upper.high, z - 0.03]); });

  // What a house puts under its roof: trunks, a bed frame, a rolled carpet, boxes.
  const trunk = (x, y, w, d, h, paint, k = 0) => {
    toned(b, 0.8, () => {
      b.block(paint, [x - w / 2, x + w / 2], [y - d / 2, y + d / 2], [z + 0.02, z + h * 0.68], 0.012);
      b.block(paint, [x - w / 2, x + w / 2], [y - d / 2, y + d / 2], [z + h * 0.69, z + h], 0.03);
      for (const s of [-0.36, -0.02, 0.32]) b.box("fir", [x + s * w, x + s * w + 0.05], [y - d / 2 - 0.006, y + d / 2 + 0.006], [z + 0.02, z + h + 0.007]);
      for (const s of [-1, 1]) b.block("brass", [x - 0.05, x + 0.05].map((v) => v + k), [y + s * (d / 2 + 0.004) - 0.004, y + s * (d / 2 + 0.004) + 0.004], [z + h * 0.52, z + h * 0.76], 0.002);
    });
  };
  trunk(2.6, 2.45, 0.95, 0.52, 0.62, "leather");
  trunk(1.45, 2.5, 0.8, 0.48, 0.55, "olive");
  trunk(1.4, 2.5, 0.62, 0.4, 0.98, "walnut");
  toned(b, 0.7, () => { b.block("matched", [-0.6, 0.1], [2.35, 2.9], [z, z + 0.46], 0.006); b.block("fir", [-0.5, 0], [2.42, 2.85], [z + 0.46, z + 0.8], 0.006); });
  toned(b, 0.8, () => { b.rod("claret", [2.95, -2.6, z + 0.13], [2.95, 0.4, z + 0.13], 0.13, 0.13, 18); b.ring("rope", [2.95, -1.9, z + 0.13], [0, 1, 0], 0.13, 0.008, 20, 5); b.ring("rope", [2.95, -0.3, z + 0.13], [0, 1, 0], 0.13, 0.008, 20, 5); });
  // The table with the lamp.
  toned(b, 0.8, () => { b.block("walnut", [0.45, 1.3], [0.85, 1.4], [z + 0.7, z + 0.735], 0.01); for (const x of [0.52, 1.23]) for (const y of [0.92, 1.33]) b.turned("walnut", [x, y, z], [x, y, z + 0.7], [[0, 0.018], [0.1, 0.028], [0.4, 0.02], [0.75, 0.03], [1, 0.03]], 10); b.block("walnut", [0.5, 1.25], [0.9, 1.35], [z + 0.6, z + 0.7], 0.004); });
  kit.add(b, "Attic");
}

// --- Within the tower: a turning stair to the gallery, and the ladder from there. ---
export function buildTower(kit) {
  const b = lining(), z = levels.attic, g = levels.gallery, top = levels.bell - 0.16;
  const corner = [[-P, -Q], [P, -Q], [P, Q], [-P, Q]].map(([p, q]) => [X(p), Y(q)]), walls = corner.map((c, i) => side(c, corner[(i + 1) % 4]));
  const [W, S, E, N] = walls, w = 2 * P, pair = [[P - 0.76, P - 0.16], [P + 0.16, P + 0.76]], way = arch.x.map((x) => X(P) - x).sort((p, q) => p - q);
  const lights = pair.map((x) => [...x, 7.55, 9.35]), eye = [P - 0.24, P + 0.24, 9.96, 10.44], gap = [...way, z, arch.head];
  matched(b, W.put, [0, w], [z, top], [...lights, eye], { tone: 0.84 });
  matched(b, S.put, [0, 2 * Q], [z, top], [], { tone: 0.84 });
  matched(b, E.put, [0, w], [z, top], [gap], { tone: 0.84 });
  matched(b, N.put, [0, 2 * Q], [z, top], [], { tone: 0.84 });
  lights.forEach((q, i) => window(kit, b, W.put, pair[i], q.slice(2), { wide: 0.08, blind: 0.22, foot: true }));
  toned(b, 0.8, () => frame(b, W.put, eye.slice(0, 2), eye.slice(2), 0.07, false, false, 0.085));
  sky(kit, W.put, eye.slice(0, 2), eye.slice(2), -0.05);
  // The ceiling of the gallery reaches farther than the floor above it.
  const rim = [X(-rows[0][0]), X(rows[0][0]), Y(-rows[0][1]), Y(rows[0][1])];
  toned(b, 0.75, () => { for (const [a, c, e, g] of without([X(-P), X(P), Y(-Q), Y(Q)], [rim])) b.box("matched", [a, c], [e, g], [top, top + 0.03]); });
  // The passage through the wall of the tower.
  toned(b, 0.8, () => { frame(b, E.put, way, [z, arch.head], 0.09, false, false, 0.085); });
  for (const { put, long } of [W, S, N]) skirting(b, put, [0, long], z, 0.14, WOOD);

  deck(b, [X(-P), X(P), Y(-Q), Y(Q)], z, { deep: 0.1, tone: 0.75 });
  deck(b, [...arch.x, ...arch.y], z + 0.003, { along: "x", deep: 0.05 });
  boards.gallery.forEach((r) => deck(b, r, g, { deep: 0.16, under: "matched", tone: 0.75 }));
  // The first flight up the north wall, the landing in the corner, the second along the east.
  const w3 = third.side[1] - third.side[0], rail = (p, q, more) => balustrade(b, p, q, { tone: 0.66, foot: 0.07, high: 0.82, ...more }), e = third.side[1] - 0.02;
  flight(b, third), flight(b, fourth), spandrel(b, third, w3 + 0.005, z);
  deck(b, [landing.x[0], landing.x[1] + 0.02, ...landing.y], landing.z, { deep: 0.12 });
  // What is under the landing and the second flight is closed off.
  spandrel(b, fourth, -0.006, z, -1);
  toned(b, 0.62, () => { b.along = "z"; b.face("matched", [fourth.to, Y(0.72), z], [fourth.to, Y(Q), z], [fourth.to, Y(Q), g - 0.16], [fourth.to, Y(0.72), g - 0.16]); b.along = null; });
  newel(b, [e, third.from - 0.05], z, z + 1.12, 0.05, 0.66, 0.045);
  newel(b, [e, Y(0.74)], landing.z - 0.1, landing.z + 1.1, 0.045, 0.66, 0.045);
  rail([e, third.from, z + third.rise], [e, Y(0.7), landing.z]);
  rail([X(-0.7), Y(0.74), landing.z + fourth.rise], [X(-0.7) + 4 * 0.21, Y(0.74), landing.z + 5 * fourth.rise]);
  // The rails of the gallery round the well.
  const post = (x, y) => newel(b, [x, y], g, g + 0.98, 0.04, 0.66, 0.04), y0 = Y(-0.115), x0 = X(-0.715), y1 = Y(0.7), x1 = fourth.to - 0.08;
  for (const [x, y] of [[x0, y0], [x0, y1], [x1, y1]]) post(x, y);
  rail([X(-P), y0, g], [x0, y0, g]), rail([x0, y0, g], [x0, y1, g]), rail([x0, y1, g], [x1, y1, g]);
  toned(b, 0.7, () => { b.box("cream", [X(-P), X(-0.73)], [Y(-0.12), Y(-0.1)], [g - 0.16, g - 0.03]); b.box("cream", [X(-0.75), X(-0.73)], [Y(-0.1), Y(0.72)], [g - 0.16, g - 0.03]); b.box("cream", [X(-0.73), fourth.to], [Y(0.7), Y(0.72)], [g - 0.16, g - 0.03]); });

  // The ladder: steep, with open steps and a rope for the hand.
  const { lean, run } = flight(b, ladder, { closed: false, tone: 0.8 });
  for (const y of [-0.02, ladder.side[1] - ladder.side[0] + 0.02]) {
    b.rod("steel", lean(0, y, -0.16), lean(0, y, 0.78), 0.011, 0.011, 8), b.rod("steel", lean(run * 0.72, y, -0.16), lean(run * 0.72, y, 0.78), 0.011, 0.011, 8);
    b.pipe("rope", [lean(-0.02, y, 0.5), lean(0, y, 0.78), lean(run * 0.36, y, 0.7), lean(run * 0.72, y, 0.78)], 0.014, { bend: 0.1, n: 7 });
  }
  kit.add(b, "Tower");
}

// --- The little room under the bell. ---
export function buildBell(kit) {
  const b = lining(), z0 = levels.bell, [hw, hd] = rows[0], floor = [X(-hw), X(hw), Y(-hd), Y(hd)];
  for (const r of without(floor, [[...hatch.x, ...hatch.y]])) deck(b, r, z0, { deep: 0.16, under: "matched", tone: 0.85, wide: 0.1 });
  toned(b, 0.7, () => { for (const x of [[hatch.x[0] - 0.02, hatch.x[0]], [hatch.x[1], hatch.x[1] + 0.02]]) b.box(WOOD, x, hatch.y, [z0 - 0.17, z0 + 0.004]); b.box(WOOD, hatch.x, [hatch.y[1], hatch.y[1] + 0.02], [z0 - 0.17, z0 + 0.004]); b.box(WOOD, hatch.x, [hatch.y[0] - 0.02, hatch.y[0]], [z0 - 0.17, z0 + 0.004]); });
  // The walls in level boards that follow the bell. s is the side: the way out and the way along it.
  const sides = [[0, -1, 1, 0], [1, 0, 0, 1], [0, 1, -1, 0], [-1, 0, 0, -1]], { r, z: ez } = oculus, rim = r + 0.015;
  const across = (u, z) => { const [p, q] = bellAt(z); return u ? [p, q] : [q, p]; }; // how far out, and half the way along
  for (const [ox, oy, ax, ay] of sides) {
    const at = (s, z, back = 0) => { const [out] = across(ox, z); return [X(ox * (out - back) + ax * s), Y(oy * (out - back) + ay * s), z]; };
    const wide = (z) => across(ox, z)[1];
    // Boards of about 10 cm, cut at the bends, and round the light.
    const cuts = [];
    for (let k = 1; k < rows.length; k++) { const [a, c] = [rows[k - 1][2], rows[k][2]], n = max(1, round((c - a) / 0.1)); for (let i = 0; i < n; i++) cuts.push([a + ((c - a) * i) / n, a + ((c - a) * (i + 1)) / n]); }
    const b0 = b.along;
    b.along = ox ? "l" : "s";
    cuts.forEach(([a, c], i) => {
      const [e, g] = [a + 0.002, c - 0.002], tone = 0.95 * (0.88 + 0.22 * chance(i, ox * 3 + oy * 5));
      const hole = (z) => (Math.abs(z - ez) < rim ? Math.sqrt(rim * rim - (z - ez) ** 2) : 0);
      const board = (e, g, back) => {
        if (!hole(e) && !hole(g) && !(ez > e && ez < g)) return b.face("matched", at(-wide(e), e, back), at(wide(e), e, back), at(wide(g), g, back), at(-wide(g), g, back));
        // Thin slices follow the round.
        const n = 6;
        for (let j = 0; j < n; j++) { const [h, k] = [j, j + 1].map((t) => e + ((g - e) * t) / n), [m, l] = [hole(h), hole(k)]; for (const s of [-1, 1]) b.face("matched", at(s * wide(h), h, back), at(s * m, h, back), at(s * l, k, back), at(s * wide(k), k, back)); }
      };
      toned(b, tone * 0.4, () => board(a, c, -0.008));
      toned(b, tone, () => board(e, g, 0));
    });
    b.along = b0;
    // The light: a deep round frame, and a brass one with the pane, which is turned open a little.
    const ring = (i, rr, back) => { const w = (i * Math.PI) / 12, z = ez + rr * Math.sin(w); return at(rr * Math.cos(w), z, back); };
    const plane = across(ox, ez)[0];
    const flat = (i, rr, out) => { const w = (i * Math.PI) / 12; return [X(ox * out + ax * rr * Math.cos(w)), Y(oy * out + ay * rr * Math.cos(w)), ez + rr * Math.sin(w)]; };
    toned(b, 0.8, () => {
      for (let i = 0; i < 24; i++) {
        b.face(WOOD, ring(i, r, 0.03), ring(i + 1, r, 0.03), ring(i + 1, r + 0.07, 0.03), ring(i, r + 0.07, 0.03));
        b.face(WOOD, ring(i, r + 0.07, 0.03), ring(i + 1, r + 0.07, 0.03), ring(i + 1, r + 0.07, 0), ring(i, r + 0.07, 0));
        b.face(WOOD, ring(i, r, 0.03), ring(i + 1, r, 0.03), ring(i + 1, r, -0.11), ring(i, r, -0.11));
      }
    });
    toned(b, 0.8, () => { const line = Array.from({ length: 24 }, (_, i) => flat(i, r - 0.008, plane + 0.12)); b.pipe("brass", line, 0.008, { closed: true, n: 6, bend: 0.01 }); });
    const o = [X(ox * (plane + 0.12)), Y(oy * (plane + 0.12)), ez];
    kit.hang(plate(kit.glass, o, [ax, ay, 0], [0, 0, 1], 2 * r * 0.72, 2 * r * 0.72));
    // The rafters at the corners.
    toned(b, 0.7, () => { for (let k = 1; k < rows.length; k++) { const c = (row) => [X((ox + ax) * (row[0] - 0.012)), Y((oy + ay) * (row[1] - 0.012)), row[2]]; b.rod(WOOD, c(rows[k - 1]), c(rows[k]), 0.03, 0.03, 8, 0); } });
    toned(b, 0.7, () => piece(b, WOOD, (x, y, z) => at(x, z, y), [-wide(z0), wide(z0)], [0, 0.02], [z0, z0 + 0.11]));
  }
  const [tw, td] = rows.at(-1);
  toned(b, 0.9, () => { const n = 14, w = (2 * tw) / n; for (let i = 0; i < n; i++) { b.shade = 0.8 + 0.2 * chance(i, 9); b.along = "l"; b.face("matched", [X(-tw + i * w + 0.003), Y(-td), high], [X(-tw + i * w + 0.003), Y(td), high], [X(-tw + (i + 1) * w - 0.003), Y(td), high], [X(-tw + (i + 1) * w - 0.003), Y(-td), high]); } b.along = null; });
  // The rail of the hatch.
  const rail = (p, q) => balustrade(b, p, q, { tone: 0.7, foot: 0.07, high: 0.72, every: 0.1 }), h = [hatch.x[0] - 0.02, hatch.x[1]], y = [hatch.y[0] + 0.34, hatch.y[1] + 0.015];
  for (const [x, v] of [[h[0], y[0]], [h[0], y[1]]]) newel(b, [x, v], z0, z0 + 0.88, 0.032, 0.7, 0.034);
  rail([h[0], y[0], z0], [h[0], y[1], z0]), rail([h[0], y[1], z0], [h[1], y[1], z0]);
  kit.add(b, "Room under the bell");
}

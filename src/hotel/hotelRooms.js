import { chance } from "../power/powerWalls.js";
import { plate } from "../machinery/workshop.js";
import { MID, back, beam, ceiling, column, columns, dado, desk, door as gate, east, ends, entry, fireplace, front, low, mirror, north, south, splay, stairs, well, west, windows } from "./hotelPlan.js";
import { DARK, PALE, PI, WOOD, abs, cornice, cos, door, frame, girder, leaf, lining, max, min, panelled, piece, plaster, raised, round, shut, side, sin, toned } from "./hotelWood.js";
// The rooms of the ground floor: floor boards, plaster, panelling, the six columns with the
// beams on them, the front door with its lights, the windows, the desk and the doors of the
// corridor. The desk, the panelling and the columns are drawn from the photographs. The
// colours are ours, for the photographs have none.

// Boards along x, one beside the other.
export function boards(b, [x0, x1], [y0, y1], z = 0, wide = 0.105) {
  const n = round((y1 - y0) / wide), w = (y1 - y0) / n;
  b.along = "s";
  for (let i = 0; i < n; i++)
    for (let x = x0 - chance(i, y0) * 3.4; x < x1; ) {
      const e = x + 2.6 + 2.2 * chance(x, i), a = max(x0, x), c = min(x1, e), y = y0 + i * w;
      b.shade = 0.72 + 0.34 * chance(i * 3.1, x);
      if (c - a > 0.02) b.face("fir", [a, y, z], [c, y, z], [c, y + w, z], [a, y + w, z]);
      x = e;
    }
  b.along = null;
  // What shows in the finest cracks.
  b.shade = 0.7;
  b.face("fir", [x0, y0, z - 0.003], [x1, y0, z - 0.003], [x1, y1, z - 0.003], [x0, y1, z - 0.003]);
  b.shade = 1;
}
export const level = (b, paint, [x0, x1], [y0, y1], z) => b.face(paint, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);

function post(b, x, y) {
  const four = [0, 1, 2, 3].map((k) => { const c = [1, 0, -1, 0][k], s = [0, 1, 0, -1][k]; return (half) => (u, o, z) => [x + c * (half + o) - s * u, y + s * (half + o) + c * u, z]; });
  const { plinth, cap, shaft, abacus, top } = column, foot = 0.215;
  toned(b, 0.95, () => {
    b.block(WOOD, [x - plinth, x + plinth], [y - plinth, y + plinth], [0, 0.2], 0.008);
    b.block(WOOD, [x - plinth + 0.012, x + plinth - 0.012], [y - plinth + 0.012, y + plinth - 0.012], [0.2, 0.235], 0.012);
    b.box(WOOD, [x - foot + 0.02, x + foot - 0.02], [y - foot + 0.02, y + foot - 0.02], [0.23, 1.78]);
    b.block(WOOD, [x - cap, x + cap], [y - cap, y + cap], [dado - 0.05, dado], 0.012);
    b.block(WOOD, [x - cap + 0.015, x + cap - 0.015], [y - cap + 0.015, y + cap - 0.015], [dado - 0.085, dado - 0.05], 0.01);
    for (const face of four) {
      const put = face(foot - 0.02), n = 4, z0 = 0.235, z1 = 1.43, h = (z1 - z0) / n;
      for (const u of [[-foot, -foot + 0.075], [foot - 0.075, foot]]) piece(b, WOOD, put, u, [0, 0.02], [z0, z1 + 0.3]);
      for (let i = 0; i <= n; i++) piece(b, WOOD, put, [-foot + 0.075, foot - 0.075], [0, 0.02], [z0 + i * h - (i ? 0.035 : 0), z0 + i * h + 0.035]);
      for (let i = 0; i < n; i++) raised(b, put, [-foot + 0.09, foot - 0.09], [z0 + i * h + 0.05, z0 + (i + 1) * h - 0.05], { y: 0, high: 0.02, edge: 0.03 });
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) raised(b, put, [-0.15 + i * 0.078, -0.15 + i * 0.078 + 0.062], [1.5 + j * 0.11, 1.585 + j * 0.11], { y: 0, high: 0.026, edge: 0.016 });
    }
  });
  // The shaft is square, with flutes on every side.
  const head = 3.06, core = shaft - 0.016;
  b.box("cream", [x - core, x + core], [y - core, y + core], [dado, top - 0.12]);
  b.block("cream", [x - shaft - 0.018, x + shaft + 0.018], [y - shaft - 0.018, y + shaft + 0.018], [dado, dado + 0.07], 0.016);
  b.block("cream", [x - shaft - 0.012, x + shaft + 0.012], [y - shaft - 0.012, y + shaft + 0.012], [head - 0.035, head], 0.014);
  for (const face of four) {
    const put = face(core), n = 7, w = (2 * shaft) / (2 * n - 1);
    for (let i = 0; i < n; i++) piece(b, "cream", put, [-shaft + 2 * i * w, -shaft + (2 * i + 1) * w], [0, 0.016], [dado + 0.07, head - 0.03], 2 + 4 + 8);
    for (const z of [[dado + 0.07, dado + 0.12], [head - 0.09, head - 0.03]]) piece(b, "cream", put, [-shaft, shaft], [0, 0.0155], z);
    // Leaves of the capital, in two rows, curling out at their tips.
    for (const [row, z0, high, many, out] of [[0, head, 0.23, 3, 0.055], [1, head + 0.15, 0.28, 4, 0.085]])
      for (let i = 0; i < many; i++) {
        const wide = (2 * shaft) / many, u = -shaft + (i + 0.5) * wide, rows = [];
        for (let k = 0; k <= 6; k++) {
          const t = k / 6, half = wide * 0.52 * sin(PI * (0.2 + 0.74 * t)), o = 0.016 + out * t * t + row * 0.004, z = z0 + high * (t < 0.85 ? t * 1.1 : 0.935 - (t - 0.85) * 0.5);
          rows.push([-1, -0.5, 0, 0.5, 1].map((q) => put(u + q * half, o + 0.014 * (1 - q * q) - (abs(q) === 0.5 ? 0.006 : 0), z)));
        }
        b.surface("cream", rows);
      }
  }
  b.block("cream", [x - abacus, x + abacus], [y - abacus, y + abacus], [top - 0.1, top], 0.018);
  // The bracket with its two scrolls between the capital and the beam.
  b.box("cream", [x - 0.24, x + 0.24], [y - 0.2, y + 0.2], [top, beam]);
  for (const s of [-1, 1]) {
    const c = [x + s * 0.245, top + 0.115];
    b.rod("cream", [c[0], y - 0.21, c[1]], [c[0], y + 0.21, c[1]], 0.112, 0.112, 18);
    for (const w of [-1, 1]) for (const [r, t] of [[0.088, 0.012], [0.045, 0.011]]) b.ring("cream", [c[0], y + w * 0.212, c[1]], [0, 1, 0], r, t, 18, 5);
  }
}

// A window with two sashes, seen from within.
function window(b, panes, kit, put, [x0, x1], [sill, head]) {
  toned(b, 0.8, () => {
    frame(b, put, [x0, x1], [sill, head], 0.13, true, true);
    const y = [-0.16, -0.12], mid = (sill + head) / 2;
    for (const q of [[x0, x0 + 0.06], [x1 - 0.06, x1]]) piece(b, WOOD, put, q, y, [sill, head]);
    for (const q of [[sill, sill + 0.08], [mid - 0.03, mid + 0.03], [head - 0.06, head]]) piece(b, WOOD, put, [x0, x1], y, q);
  });
  const o = put(0, 0, 0), r = put(1, 0, 0).map((v, i) => v - o[i]);
  panes.push(plate(kit.glass, put((x0 + x1) / 2, -0.14, (sill + head) / 2), r, [0, 0, 1], x1 - x0, head - sill));
}

function entrance(b, panes, kit) {
  const { put } = side([0, gate], [mirror(0), gate]), [x0, x1, , head] = entry.leaf, [t0, t1] = entry.over;
  const outer = [entry.lights[0][0], entry.lights[1][1]], glaze = ([a, c], [e, f]) => panes.push(plate(kit.glass, put((a + c) / 2, -0.1, (e + f) / 2), [1, 0, 0], [0, 0, 1], c - a, f - e));
  toned(b, 0.8, () => {
    // Posts and bars on both faces of the wall.
    for (const y of [[0, 0.06], [-0.27, -0.2]]) {
      for (const q of [[outer[0] - 0.16, outer[0]], [entry.lights[0][1], x0], [x1, entry.lights[1][0]], [outer[1], outer[1] + 0.16]]) piece(b, WOOD, put, q, y, [0, t1 + 0.16]);
      piece(b, WOOD, put, [outer[0], outer[1]], y, [t1, t1 + 0.16]);
      piece(b, WOOD, put, [outer[0], outer[1]], y, [head, t0]);
    }
    for (const q of [[outer[0] - 0.02, outer[0]], [entry.lights[0][1], x0], [x1, entry.lights[1][0]], [outer[1], outer[1] + 0.02]]) piece(b, WOOD, put, q, [-0.22, 0], [0, t1]);
    piece(b, WOOD, put, [outer[0], outer[1]], [-0.22, 0], [head, t0]);
    piece(b, WOOD, put, [outer[0], outer[1]], [-0.22, 0], [t1, t1 + 0.02]);
    piece(b, WOOD, put, [outer[0] - 0.22, outer[1] + 0.22], [0, 0.12], [t1 + 0.16, t1 + 0.22]);
    for (const [a, c] of entry.lights) {
      piece(b, WOOD, put, [a, c], [-0.16, -0.05], [0, entry.sill]);
      for (const w of [1, -1]) raised(b, (x, y, z) => put(x, w > 0 ? y : -0.21 - y, z), [a + 0.07, c - 0.07], [0.22, entry.sill - 0.1], { y: -0.05, high: 0.02 });
      piece(b, WOOD, put, [a, c], [-0.14, -0.02], [entry.sill, entry.sill + 0.05]);
      glaze([a, c], [entry.sill + 0.05, head]);
      glaze([a, c], [t0, t1]);
    }
    const m = (x0 + x1) / 2;
    piece(b, WOOD, put, [m - 0.05, m + 0.05], [-0.14, -0.04], [t0, t1]);
    glaze([x0, m - 0.05], [t0, t1]);
    glaze([m + 0.05, x1], [t0, t1]);
    piece(b, "stone", put, [x0, x1], [-0.25, 0.02], [-0.02, 0.012]);
    // Both leaves stand open.
    for (const s of [0, 1]) {
      const way = s ? -1 : 1, x = s ? x1 : x0, [c0, s0] = [cos(1.72), sin(1.72)], at = (u, y, z) => [x + way * (c0 * u - s0 * y), gate - 0.02 + s0 * u + c0 * y, z];
      leaf(b, at, (x1 - x0) / 2, [0.015, head - 0.01], { rows: [0.32, 0.18, 0.5], glass: 0.5, knob: (x1 - x0) / 2 - 0.08 });
      const d = at(1, 0, 0), o = at(0, 0, 0);
      panes.push(plate(kit.glass, at((x1 - x0) / 4, 0, 1.95), d.map((v, i) => v - o[i]), [0, 0, 1], (x1 - x0) / 2 - 0.22, 1.2));
    }
  });
}

// The surround of a fireplace on a side wall. put has x along the wall and y out of it.
function hearth(b, put, c) {
  const { half, out, shelf, open, high } = fireplace;
  toned(b, 0.7, () => {
    for (const s of [-1, 1]) {
      const q = [c + s * half, c + s * (open + 0.12)].sort((p, r) => p - r);
      piece(b, WOOD, put, q, [0, out], [0, shelf - 0.1]);
      panelled(b, (x, y, z) => put(x, y + out, z), q, [0, shelf - 0.1], { wide: 0.5, squares: 1, rows: 2, cap: 0.05 });
    }
    piece(b, WOOD, put, [c - half, c + half], [0, out], [high + 0.12, shelf - 0.1]);
    for (let i = 0; i < 6; i++) raised(b, put, [c - 0.6 + i * 0.2 + 0.02, c - 0.6 + (i + 1) * 0.2 - 0.02], [high + 0.2, shelf - 0.18], { y: out, high: 0.022 });
    piece(b, WOOD, put, [c - half - 0.06, c + half + 0.06], [0, out + 0.08], [shelf - 0.1, shelf - 0.05]);
    piece(b, WOOD, put, [c - half - 0.1, c + half + 0.1], [0, out + 0.13], [shelf - 0.05, shelf]);
  });
  // Brick between the wood and the fire.
  for (const q of [[c - open - 0.12, c - open], [c + open, c + open + 0.12]]) piece(b, "brick", put, q, [0, out - 0.03], [0, high + 0.12]);
  piece(b, "brick", put, [c - open, c + open], [0, out - 0.03], [high, high + 0.12]);
  piece(b, "char", put, [c - open, c + open], [0.0, 0.01], [0, high]);
  piece(b, "slate", put, [c - half, c + half], [out, out + 0.42], [0, 0.015]);
}

// One wall whole: plaster above, panelling below, the cornice on top.
export function dress(b, { put, long }, z, { cuts = [], panel = true, crown = true, high = dado, round = [0, 0] } = {}) {
  plaster(b, put, [0, long], [panel ? high - 0.05 : 0, z], cuts);
  if (panel) {
    // Doors stop the panelling, a window only its upper part.
    const stops = cuts.filter(([, , a]) => a < high).sort((p, q) => p[0] - q[0]);
    let x = 0;
    for (const [a, c, sill] of stops) {
      panelled(b, put, [x, a - 0.14], [0, high], { tone: DARK });
      if (sill > 0.3) panelled(b, put, [a - 0.14, c + 0.14], [0, sill - 0.05], { tone: DARK, squares: 0, cap: 0.03 });
      x = c + 0.14;
    }
    panelled(b, put, [x, long], [0, high], { tone: DARK });
  }
  if (crown) cornice(b, put, [0, long], z, "cream", round);
}

export function buildRooms(kit) {
  const b = lining(), panes = [], { group } = kit;
  boards(b, [ends[0], ends[1]], [south, north]);
  boards(b, [west, east], [front, south]);
  boards(b, [splay[0][0], mirror(splay[0][0])], [gate - 0.02, front]);
  boards(b, [stairs.west, stairs.east], [north, back]);
  boards(b, [stairs.east, desk.piers[2] + desk.wide], [north, back]);
  // Ceilings.
  level(b, "white", [west, east], [gate, 0], ceiling);
  level(b, "white", [ends[0], ends[1]], [0, north], low);
  level(b, "white", [stairs.west, well.x[0]], [north, back], low);
  level(b, "white", [well.x[0], stairs.east], [north, well.y[0]], low);
  level(b, "white", [stairs.east, desk.piers[2] + desk.wide], [desk.y, back], low);

  // The front rooms.
  const win = (a, c) => [a, c, windows.sill, windows.head];
  const W = side([west, south], [west, front]), E = side([east, front], [east, south]);
  dress(b, W, ceiling);
  dress(b, E, ceiling);
  hearth(b, W.put, south - fireplace.y);
  hearth(b, E.put, fireplace.y - front);
  const fw = side([west, front], splay[0]), fe = side([mirror(splay[0][0]), front], [east, front]), [f0, f1] = windows.front;
  // The splayed walls stand out into the room where they meet the front.
  const lean = Math.tan(Math.atan2(front - splay[1][1], splay[1][0] - splay[0][0]) / 2);
  for (const [w, q, round] of [[fw, [f0 - west, f1 - west], [0, lean]], [fe, [mirror(f1) - mirror(splay[0][0]), mirror(f0) - mirror(splay[0][0])], [lean, 0]]]) {
    dress(b, w, ceiling, { cuts: [win(...q)], round });
    window(b, panes, kit, w.put, q, [windows.sill, windows.head]);
  }
  const sw = side(...splay), se = side([mirror(splay[1][0]), gate], [mirror(splay[0][0]), front]);
  for (const [w, q, round] of [[sw, windows.splay, [lean, 0]], [se, [se.long - windows.splay[1], se.long - windows.splay[0]], [0, lean]]]) {
    dress(b, w, ceiling, { cuts: [win(...q)], round });
    window(b, panes, kit, w.put, q, [windows.sill, windows.head]);
  }
  const d = side(splay[1], [mirror(splay[1][0]), gate]), hole = [entry.lights[0][0] - 0.16 - splay[1][0], entry.lights[1][1] + 0.16 - splay[1][0], 0, entry.over[1] + 0.16];
  dress(b, d, ceiling, { cuts: [hole] });
  entrance(b, panes, kit);

  // The corridor to both sides, and its doors.
  const across = (x, y) => (x < MID ? side([x, y], [ends[0], y]) : side([ends[1], y], [x, y]));
  for (const w of [side([ends[0], south], [west, south]), side([east, south], [ends[1], south])]) dress(b, w, low, { cuts: [] });
  const nw = across(stairs.west, north), ne = across(desk.piers[2] + desk.wide, north);
  // The arched opening in the north wall of the corridor is boarded up.
  const bay = [-4.4, -5.9].map((x) => stairs.west - x);
  dress(b, nw, low, { cuts: [[...bay, 0, 3.07]] });
  toned(b, 0.8, () => { frame(b, nw.put, bay, [0, 3.07], 0.15); shut(b, nw.put, bay, [0, 3.07]); });
  for (let x = bay[0]; x < bay[1] - 0.05; x += 0.15) toned(b, 0.75 + 0.4 * chance(x), () => piece(b, "board", nw.put, [x + 0.002, x + 0.148], [-0.09, -0.06], [0, 3.07]));
  dress(b, ne, low);
  for (const [w, q] of [[side([ends[0], north], [ends[0], south]), [north - 2.3, north - 0.6]], [side([ends[1], south], [ends[1], north]), [0.6 - south, 2.3 - south]]]) {
    dress(b, w, low, { cuts: [[...q, 0, 2.95]] });
    door(b, w.put, q, [0, 2.95]);
  }
  // Pilasters where the beam over the columns meets the walls.
  for (const [x, s] of [[west, 1], [east, -1]]) toned(b, 0.95, () => b.box("cream", [x, x + s * 0.12], [-0.2, south + 0.1], [dado, beam]));

  // Beams.
  girder(b, [west, 0], [east, 0], beam, ceiling);
  for (const x of [0, 5]) girder(b, [x, gate], [x, -0.1], beam, ceiling);
  kit.add(b, "Rooms");

  const c = lining();
  for (const [x, y] of columns) post(c, x, y);
  kit.add(c, "Columns");
  for (const p of panes) { p.name = "Panes"; p.renderOrder = 2; group.add(p); }
  return {};
}

// --- The desk: a panelled counter, three piers and two round arches, and the office behind. ---
export function buildDesk(kit) {
  const b = lining(), { y, thick, piers, wide, counter, spring, side: gap } = desk, end = piers[2] + wide, wall = side([end, y], [piers[0], y]);
  const r = (piers[1] - piers[0] - wide) / 2, arc = (m, from, rad = r) => Array.from({ length: 17 }, (_, i) => { const w = PI - (PI * i) / 16; return [m + rad * cos(w), from + rad * sin(w)]; });
  const mids = [0, 1].map((k) => (piers[k] + wide + piers[k + 1]) / 2), top = low;
  toned(b, 0.74, () => {
    b.cut(WOOD, "l", [y + thick, y], [[piers[0], spring], ...mids.flatMap((m) => arc(m, spring)), [end, spring], [end, top], [piers[0], top]], { bevel: 0.006 });
    for (const m of mids) for (const [rad, out] of [[r + 0.09, 0.035], [r + 0.17, 0.018]]) b.cut(WOOD, "l", [y, y - out], [...arc(m, spring, rad), ...arc(m, spring, rad - 0.08).reverse()], { bevel: 0.005 });
    // The frieze with its row of teeth.
    piece(b, WOOD, wall.put, [0, wall.long], [0, 0.06], [3.84, 3.9]);
    for (let x = 0.04; x < wall.long; x += 0.11) piece(b, WOOD, wall.put, [x, x + 0.06], [0, 0.07], [3.92, 3.99]);
    piece(b, WOOD, wall.put, [-0.05, wall.long + 0.05], [0, 0.13], [4, 4.05]);
    piece(b, WOOD, wall.put, [-0.08, wall.long + 0.08], [0, 0.18], [4.05, 4.1]);
    for (const x of piers) {
      const m = x + wide / 2, h = wide / 2, front = (u, o, z) => [m - u, y - o, z];
      b.box(WOOD, [x, x + wide], [y, y + thick], [0, spring - 0.32]);
      panelled(b, front, [-h, h], [0, counter + 0.02], { tone: 0.9, wide: 0.4, squares: 1, rows: 1 });
      piece(b, WOOD, front, [-h - 0.03, h + 0.03], [0, 0.05], [counter + 0.02, counter + 0.12]);
      for (let i = 0; i < 5; i++) piece(b, WOOD, front, [-h + 0.02 + i * 0.066, -h + 0.055 + i * 0.066], [0, 0.016], [counter + 0.14, spring - 0.36]);
      // The capital.
      for (const [o, z0, z1] of [[0.02, spring - 0.34, spring - 0.3], [0.03, spring - 0.3, spring - 0.12], [0.06, spring - 0.12, spring - 0.05], [0.085, spring - 0.05, spring]]) b.block(WOOD, [x - o, x + wide + o], [y - o, y + thick + o], [z0, z1], 0.012);
      for (let i = 0; i < 4; i++) for (const s of [0.09, 0.2]) b.ball(WOOD, [x + 0.045 + i * 0.087, y - 0.035, spring - 0.32 + s], 0.034, 5);
    }
  });
  for (let k = 0; k < 2; k++) {
    const x = [wall.long - (piers[k + 1] - piers[0]), wall.long - (piers[k] + wide - piers[0])];
    piece(b, WOOD, wall.put, x, [-0.12, -0.01], [0, counter]);
    panelled(b, (u, o, z) => wall.put(u, o - 0.01, z), x, [0, counter - 0.02], { tone: 0.95, wide: 0.27, squares: 0, rows: 2, skirt: 0.14 });
  }
  toned(b, 1.05, () => piece(b, WOOD, wall.put, [0.02, wall.long - 0.02], [-thick - 0.35, 0.07], [counter - 0.02, counter + 0.035]));
  // The arch on the side of the stairs.
  const m = (gap[0] + gap[1]) / 2, s = (gap[1] - gap[0]) / 2, x = stairs.east;
  toned(b, 0.74, () => {
    b.cut(WOOD, "s", [x + 0.2, x], [[gap[0], 2.9], ...arc(m, 2.9, s), [gap[1] + 0.3, 2.9], [gap[1] + 0.3, 3.98], [gap[0], 3.98]], { bevel: 0.006 });
    b.box(WOOD, [x, x + 0.2], [gap[1], gap[1] + 0.3], [0, 2.9]);
    b.box(WOOD, [x + 0.02, x + 0.18], [gap[0], gap[1]], [0, counter]);
    panelled(b, side([x, gap[0]], [x, gap[1] + 0.3]).put, [0, gap[1] + 0.3 - gap[0]], [0, counter], { tone: 0.9, wide: 0.3, squares: 0, rows: 2, skirt: 0.14 });
    b.box(WOOD, [x - 0.05, x + 0.25], [gap[0], gap[1]], [counter, counter + 0.035]);
  });
  // The office. Nothing shows more of it than plain walls and one door.
  const rest = side([x, gap[1] + 0.3], [x, back]);
  dress(b, rest, low, { crown: false });
  plaster(b, side([x, gap[0] - 0.35], [x, gap[1] + 0.3]).put, [0, gap[1] + 0.65 - gap[0]], [3.98, low]);
  for (const w of [side([end, y + thick], [end, back]), side([end, back], [x + 0.2, back]), side([x + 0.2, back], [x + 0.2, gap[1] + 0.3])]) {
    const inner = w.a[1] === back && w.b[1] === back, q = [1.1, 2];
    dress(b, w, low, { cuts: inner ? [[...q, 0, 2.6]] : [] });
    if (inner) door(b, w.put, q, [0, 2.6], { leaves: 1 });
  }
  toned(b, PALE, () => piece(b, "fir", side([end, back], [x, back]).put, [2.5, 4], [0.05, 0.3], [1.9, 1.94]));
  kit.add(b, "Desk");
  return {};
}

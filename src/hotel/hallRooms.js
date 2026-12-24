import { chance } from "../power/powerWalls.js";
import { plate } from "../machinery/workshop.js";
import { annex, arches, corners, doors, eave, face, gable, half, lanterns, leaf as swing, long, mantel, mid, north, opening, south, thick, windows } from "./hallPlan.js";
import { arch, back, rear } from "./hotelPlan.js";
import { boards, level } from "./hotelRooms.js";
import { lantern } from "./hotelThings.js";
import { PI, WOOD, cos, door, frame, lining, max, min, piece, plaster, raised, side, sin, toned } from "./hotelWood.js";
// The dining hall below its roof: floor boards, white walls with their few mouldings, windows
// in deep plastered openings, the doors, the annex on the west and the two mantels.
export const NIGHT = 0.38; // the tone of the wood, which is nearly black in the photograph
const wall = (i) => side(corners[i], corners[(i + 1) % 8]);

// The plaster round an opening, the board under it and the sashes at its back.
function sashes(b, panes, kit, put, [x0, x1], [z0, z1], { deep = 0.24, foot = true } = {}) {
  for (const [x, w] of [[x0, 1], [x1, -1]]) b.face("lime", ...[[x, 0, z0], [x, -deep, z0], [x, -deep, z1], [x, 0, z1]][w > 0 ? "slice" : "reverse"]().map((p) => put(...p)));
  b.face("lime", put(x0, 0, z1), put(x0, -deep, z1), put(x1, -deep, z1), put(x1, 0, z1));
  const y = [-deep - 0.04, -deep + 0.02], wide = x1 - x0, two = wide > 1.25;
  toned(b, NIGHT, () => {
    if (foot) piece(b, WOOD, put, [x0 - 0.03, x1 + 0.03], [-deep, 0.05], [z0 - 0.04, z0]);
    for (const q of [[x0, x0 + 0.07], [x1 - 0.07, x1], ...(two ? [[(x0 + x1) / 2 - 0.06, (x0 + x1) / 2 + 0.06]] : [])]) piece(b, WOOD, put, q, y, [z0, z1]);
    const middle = (z0 + z1) / 2;
    for (const q of [[z0, z0 + 0.09], [middle - 0.04, middle + 0.04], [z1 - 0.07, z1]]) piece(b, WOOD, put, [x0, x1], y, q);
    // Four panes to a sash.
    for (const [a, c] of two ? [[x0, (x0 + x1) / 2], [(x0 + x1) / 2, x1]] : [[x0, x1]]) piece(b, WOOD, put, [(a + c) / 2 - 0.012, (a + c) / 2 + 0.012], [-deep - 0.03, -deep], [z0, z1]);
    for (const z of [(z0 + middle) / 2, (z1 + middle) / 2]) piece(b, WOOD, put, [x0, x1], [-deep - 0.03, -deep], [z - 0.012, z + 0.012]);
  });
  const o = put(0, 0, 0), r = put(1, 0, 0).map((v, i) => v - o[i]);
  panes.push(plate(kit.glass, put((x0 + x1) / 2, -deep - 0.02, (z0 + z1) / 2), r, [0, 0, 1], wide, z1 - z0));
}
// A leaf of the doors between the halls: small panes of wood above, a pane of glass, panels below.
function glazed(b, panes, kit, put, wide, high) {
  const s = 0.1, rows = [[0.16, 0.86], [0.96, 1.16], [1.26, 2.02], [2.12, high - 0.11]];
  toned(b, 0.62, () => {
    for (const q of [[0.004, s], [wide - s, wide - 0.004]]) piece(b, WOOD, put, q, [-0.045, 0], [0.01, high]);
    for (const q of [[0.01, 0.16], [0.86, 0.96], [1.16, 1.26], [2.02, 2.12], [high - 0.11, high]]) piece(b, WOOD, put, [s, wide - s], [-0.045, 0], q);
    rows.forEach(([z0, z1], i) => {
      if (i === 2) return;
      piece(b, WOOD, put, [s, wide - s], [-0.032, -0.013], [z0, z1]);
      const parts = i === 1 ? [[s, wide - s]] : [[s, wide / 2 - 0.03], [wide / 2 + 0.03, wide - s]];
      if (i !== 1) piece(b, WOOD, put, [wide / 2 - 0.03, wide / 2 + 0.03], [-0.045, 0], [z0, z1]);
      for (const [a, c] of parts) for (const way of [1, -1]) raised(b, way > 0 ? (x, y, z) => put(x, -0.013 + y, z) : (x, y, z) => put(a + c - x, -0.032 - y, z), [a + 0.02, c - 0.02], [z0 + 0.02, z1 - 0.02], { y: 0, high: 0.012, edge: 0.025 });
    });
  });
  for (const y of [0.05, -0.095]) b.ball("brass", put(wide - 0.05, y, 1.06), 0.028, 6);
  const o = put(0, 0, 0), r = put(1, 0, 0).map((v, i) => v - o[i]);
  panes.push(plate(kit.glass, put(wide / 2, -0.022, 1.64), r, [0, 0, 1], wide - 2 * s, 0.78));
}
// The mouldings of a wall and its foot, left out where something opens in it.
const COURSES = [[0.035, 4.27, 4.32], [0.06, 4.32, 4.39], [0.03, 4.6, 4.68], [0.05, 5.1, 5.18], [0.09, 5.27, 5.36], [0.14, 5.36, eave]];
function mould(b, put, length, cuts = [], top = eave) {
  const free = (z0, z1, wide) => cuts.filter(([, , a, c]) => a < z1 && c > z0).sort((p, q) => p[0] - q[0]).reduce((parts, [a, c]) => { const [x0, x1] = parts.pop(); return [...parts, [x0, max(x0, a - wide)], [min(x1, c + wide), x1]]; }, [[0, length]]).filter(([a, c]) => c - a > 0.01);
  for (const [out, z0, z1] of COURSES) for (const x of free(z0, z1, 0)) piece(b, "lime", put, x, [0, out], [z0, z1], 2 + 4 + 8 + 16 + 32);
  if (top > eave) for (const [out, z0, z1] of [[0.05, top - 0.12, top - 0.06], [0.1, top - 0.06, top]]) for (const x of free(z0, z1, 0)) piece(b, "lime", put, x, [0, out], [z0, z1], 2 + 4 + 8 + 32);
  toned(b, NIGHT, () => { for (const x of free(0, 0.25, 0.14)) { piece(b, WOOD, put, x, [0, 0.035], [0, 0.22]); piece(b, WOOD, put, x, [0, 0.022], [0.22, 0.26]); } });
}

export function buildHall(kit) {
  const b = lining(), panes = [], { group } = kit;
  // Every row of boards ends in the wall, also where that slants.
  const rows = 246, deep = (north - south) / rows;
  const reach = (y) => corners.slice(1, 5).reduce((x, [x0, y0], i, list) => { const q = list[i + 1]; return q && y >= y0 && y <= q[1] && q[1] > y0 ? x0 + ((q[0] - x0) * (y - y0)) / (q[1] - y0) : x; }, mid + face) - mid;
  for (let i = 0; i < rows; i++) { const y = south + i * deep, w = max(reach(y + 0.001), reach(y + deep - 0.001)) + 0.02; boards(b, [mid - w, mid + w], [y, y + deep]); }
  boards(b, [rear.x[0] - 0.05, rear.x[1] + 0.05], [back, south]);
  boards(b, [annex.x[0], annex.x[1]], annex.y);
  boards(b, [annex.x[1], mid - half], [opening[0], opening[1]]);

  for (const i of [1, 2, 3, 5, 6, 7]) {
    const { put } = wall(i), l = long(i), gaps = [...(windows[i] ?? []), ...(doors[i] ?? [])];
    // Seen from the hall the west wall runs from north to south.
    const wide = i === 6 && [corners[6][1] - opening[1], corners[6][1] - opening[0], 0, opening[2]];
    if (wide) gaps.push(wide);
    plaster(b, put, [0, l], [0, eave], gaps);
    mould(b, put, l, gaps);
    for (const [x0, x1, z0, z1] of windows[i] ?? []) sashes(b, panes, kit, put, [x0, x1], [z0, z1]);
    for (const [x0, x1, , z1] of doors[i] ?? []) {
      if (i === 2) { door(b, put, [x0, x1], [0, z1], { tone: NIGHT }); continue; }
      // In the southwest one looks through the panes into the dark.
      toned(b, NIGHT, () => frame(b, put, [x0, x1], [0, z1], 0.14, false));
      for (const s of [0, 1]) glazed(b, panes, kit, (x, y, z) => put(s ? x1 - x : x0 + x, y - 0.05, z), (x1 - x0) / 2, z1);
      toned(b, 0.3, () => piece(b, "walnut", put, [x0, x1], [-0.3, -0.29], [0, z1]));
      piece(b, WOOD, put, [x0, x1], [-0.3, 0.01], [-0.02, 0.008]);
    }
    if (wide) toned(b, NIGHT, () => {
      const w = 0.24, y = [-thick - 0.04, 0.05];
      for (const q of [[wide[0], wide[0] + w], [wide[1] - w, wide[1]]]) piece(b, WOOD, put, q, y, [0, wide[3]]);
      piece(b, WOOD, put, [wide[0], wide[1]], y, [wide[3] - w, wide[3]]);
      for (const z of [0, 0.05]) piece(b, WOOD, put, [wide[0] - 0.05 + z, wide[1] + 0.05 - z], [y[1], y[1] + 0.03], [wide[3] - 0.05 - z, wide[3] + 0.05 - z]);
    });
  }

  // The wall to the lobby. In its middle stands the breast of the chimney with the arch, through
  // which the landing of the stairs looks into the hall.
  const S = wall(0), at = (x) => x - corners[0][0], m = mantel, gate = doors[0][0], sides = [at(mid - m.breast), at(mid + m.breast)];
  plaster(b, S.put, [0, sides[0]], [0, gable]);
  plaster(b, S.put, [sides[1], S.long], [0, gable], [gate]);
  mould(b, S.put, S.long, [[...gate], [...sides, 0, 9]], gable);
  toned(b, 0.62, () => frame(b, S.put, [gate[0], gate[1]], [0, gate[3]], 0.13, false));
  // Both leaves stand open into the hall.
  for (const [x, way, turn] of [[rear.x[0], 1, PI / 2 + 0.03], [rear.x[1], -1, swing]]) {
    const [c, s] = [cos(turn), sin(turn)];
    // The left leaf is built on its other face, so that both show the same side to the room.
    glazed(b, panes, kit, way > 0 ? (u, y, z) => [x + c * u + s * y, south + s * u - c * y, z] : (u, y, z) => [x - c * u + s * y, south + s * u + c * y, z], (rear.x[1] - rear.x[0]) / 2 - 0.005, rear.high - 0.01);
  }
  const bow = (x, z, r, n = 24) => Array.from({ length: n + 1 }, (_, i) => [x + r * cos((PI * i) / n), z + r * sin((PI * i) / n)]);
  const hole = [[arch.x - arch.half, arch.sill], [arch.x + arch.half, arch.sill], ...bow(arch.x, arch.bar, arch.half)];
  const breast = [[-m.breast, 0], [-m.fire, 0], [-m.fire, m.high], [m.fire, m.high], [m.fire, 0], [m.breast, 0], [m.breast, gable], [-m.breast, gable]].map(([x, z]) => [mid + x, z]);
  b.cut("lime", "l", [back + 0.16, south + m.out], breast, { holes: [hole] });
  toned(b, NIGHT, () => {
    for (const [r0, r1, out] of [[arch.half, arch.half + 0.2, 0.05], [arch.half + 0.12, arch.half + 0.24, 0.09]]) b.cut(WOOD, "l", [south + m.out, south + m.out + out], [...bow(arch.x, arch.bar, r1), ...bow(arch.x, arch.bar, r0).reverse()], { bevel: 0.008 });
    for (const s of [-1, 1]) piece(b, WOOD, (x, y, z) => [arch.x + s * (arch.half + x), south + m.out + y, z], [0, 0.22], [0, 0.06], [m.floor, arch.bar]);
    b.box(WOOD, [arch.x - arch.half - 0.02, arch.x + arch.half + 0.02], [back + 0.13, south + m.out + 0.08], [arch.bar - 0.1, arch.bar + 0.05]);
    b.box(WOOD, [arch.x - arch.half - 0.02, arch.x + arch.half + 0.02], [back + 0.05, south + m.out], [arch.sill - 0.06, arch.sill + 0.01]);
  });

  // The north end: two tall windows with round heads, and a third high up in the chimney.
  const holes = arches.map(([x, w, low, spring]) => [[mid + x - w, low], [mid + x + w, low], ...bow(mid + x, spring, w)]);
  b.cut("lime", "l", [north + 0.26, north], [[mid - face, 0], [mid + face, 0], [mid + face, gable], [mid - face, gable]], { holes });
  const N = wall(4), an = (x) => corners[4][0] - x;
  mould(b, N.put, N.long, [...arches.map(([x, w, low, spring]) => [an(mid + x + w), an(mid + x - w), low, spring + w]), [an(mid + m.breast), an(mid - m.breast), 0, 3.2]], gable);
  toned(b, NIGHT, () => {
    for (const [x, w, low, spring] of arches) {
      const c = mid + x, y = [north + 0.18, north + 0.24], bar = (q, z) => b.box(WOOD, q, y, z), great = w > 0.9;
      b.cut(WOOD, "l", y, [...bow(c, spring, w), ...bow(c, spring, w - 0.08).reverse()]);
      for (const s of [-1, 1]) bar([c + s * (w - 0.04) - 0.04, c + s * (w - 0.04) + 0.04], [low, spring]);
      bar([c - 0.05, c + 0.05], [low, spring + w - 0.02]);
      bar([c - w, c + w], [spring - 0.05, spring + 0.05]);
      bar([c - w, c + w], [low, low + 0.1]);
      if (great) for (const z of [(low + spring) / 2]) bar([c - w, c + w], [z - 0.04, z + 0.04]);
      b.box(WOOD, [c - w - 0.03, c + w + 0.03], [north - 0.05, north + 0.2], [low - 0.04, low]);
    }
  });
  for (const [x, w, low, spring] of arches) panes.push(plate(kit.glass, [mid + x, north + 0.21, (low + spring + w) / 2], [-1, 0, 0], [0, 0, 1], 2 * w, spring + w - low));

  // The annex: one low room, its two rows of windows over panels that reach the floor.
  const { x: [x0, x1], y: [y0, y1], high } = annex, box = [side([x0, y0], [x1, y0]), side([x1, y0], [x1, y1]), side([x1, y1], [x0, y1]), side([x0, y1], [x0, y0])];
  const south_ = annex.south.map(([x, w, ...z]) => [x - w - x0, x + w - x0, ...z]), north_ = annex.north.map(([x, w, ...z]) => [x1 - x - w, x1 - x + w, ...z]);
  const past = [opening[0] - y0, opening[1] - y0, 0, opening[2]], out = [3.4, 4.4, 0, 2.5];
  [south_, [past], north_, [out]].forEach((gaps, k) => {
    const { put, long: l } = box[k];
    const clear = k % 2 ? gaps : gaps.map(([a, c, , z]) => [a - 0.1, c + 0.1, 0, z + 0.1]);
    plaster(b, put, [0, l], [0, high], clear);
    toned(b, NIGHT, () => {
      let x = 0;
      for (const [a, c] of [...clear].sort((p, q) => p[0] - q[0])) { if (a - x > 0.02) piece(b, WOOD, put, [x, a], [0, 0.035], [0, 0.22]); x = c; }
      if (l - x > 0.02) piece(b, WOOD, put, [x, l], [0, 0.035], [0, 0.22]);
    });
    if (k % 2 === 0) for (const [a, c, z0, z1] of gaps) {
      sashes(b, panes, kit, (x, y, z) => put(x, y + 0.02, z), [a, c], [z0, z1], { deep: 0.14 });
      toned(b, NIGHT, () => {
        for (const q of [[a - 0.1, a], [c, c + 0.1]]) piece(b, WOOD, put, q, [-0.12, 0.03], [0, z1 + 0.1]);
        piece(b, WOOD, put, [a, c], [-0.12, 0.03], [z1, z1 + 0.1]);
        piece(b, WOOD, put, [a, c], [-0.12, 0], [0, z0 - 0.04]);
        for (const q of [[a, (a + c) / 2], [(a + c) / 2, c]]) raised(b, put, [q[0] + 0.06, q[1] - 0.06], [0.24, z0 - 0.12], { y: 0, high: 0.02 });
      });
    }
  });
  door(b, box[3].put, [out[0], out[1]], [0, out[3]], { leaves: 1, tone: NIGHT });
  level(b, "white", [x0, x1], [y0, y1], high);
  toned(b, NIGHT, () => piece(b, WOOD, box[1].put, [past[0] - 0.02, past[1] + 0.02], [0, 0.04], [past[3], past[3] + 0.12]));

  // The heating is in. A radiator stands by the slanting wall.
  const R = wall(1);
  toned(b, 0.8, () => { for (let i = 0; i < 4; i++) { const x = 1.56 + i * 0.09; for (const y of [0.09, 0.17]) b.rod("cast", R.put(x, y, 0.05), R.put(x, y, 0.86), 0.034, 0.034, 8); b.pipe("cast", [R.put(x, 0.09, 0.84), R.put(x, 0.13, 0.9), R.put(x, 0.17, 0.84)], 0.034, { n: 7 }); piece(b, "cast", R.put, [x - 0.04, x + 0.04], [0.06, 0.2], [0.05, 0.13]); } });
  for (const [x, y, z, , hook] of lanterns) {
    lantern(b, [x, y, z]);
    if (hook) b.pipe("iron", [[x, y, z + 0.24], [x, y, z + 0.3], [...hook, z + 0.32]], 0.006, { n: 5 });
  }
  kit.add(b, "Dining hall");
  for (const p of panes) { p.name = "Panes"; p.renderOrder = 2; group.add(p); }
  return {};
}

// --- The mantels. Posts with turned shafts carry a deep shelf, tiles stand over the fire, and in
// the south a rail runs round the top of it before the arch. ---
export function buildMantels(kit) {
  const b = lining(), m = mantel;
  for (const [y0, way] of [[south + m.out, 1], [north, -1]]) {
    const put = (x, y, z) => [mid + way * x, y0 + way * y, z], bar = (x, y, z, paint = WOOD) => piece(b, paint, put, x, y, z), d = m.deep, h = m.half;
    toned(b, NIGHT + 0.06, () => {
      for (const s of [-1, 1]) {
        const q = (a, c) => (s > 0 ? [a, c] : [-c, -a]);
        bar(q(m.fire, h), [0, d - 0.14], [0, m.frieze + 0.02]);
        bar(q(m.fire - 0.02, h + 0.03), [0, d + 0.02], [0, 0.16]);
        bar(q(m.fire, h), [0, d], [0.16, 0.94]);
        for (const [a, c] of [[m.fire, (m.fire + h) / 2], [(m.fire + h) / 2, h]]) raised(b, put, q(a + 0.04, c - 0.04), [0.24, 0.86], { y: d, high: 0.02 });
        bar(q(m.fire - 0.02, h + 0.02), [0, d + 0.03], [0.94, 1.02]);
        for (const x of [m.fire + 0.13, h - 0.13]) {
          const c = put(s * x, d - 0.1, 0);
          // The shafts are cut in rings.
          b.turned(WOOD, [c[0], c[1], 1.02], [c[0], c[1], 1.86], [[0, 0.09], [0.06, 0.09], [0.08, 0.06], ...Array.from({ length: 13 }, (_, i) => [0.12 + i * 0.058, i % 2 ? 0.078 : 0.052]), [0.9, 0.06], [0.93, 0.09], [1, 0.09]], 12);
          bar(q(x - 0.11, x + 0.11), [0, d + 0.01], [1.86, 1.98]);
          for (const z of [2.05, 2.17, 2.29]) b.ball(WOOD, put(s * x, d - 0.08, z), 0.06, 7);
        }
        bar(q(m.fire + 0.02, h), [0, d - 0.06], [1.98, m.frieze]);
      }
      bar([-m.fire, m.fire], [0, d - 0.12], [m.high, m.high + 0.06]);
      bar([-m.fire, m.fire], [0, d - 0.12], [m.high + 0.06, m.frieze]);
      for (const [a, z, o] of [[0.02, [m.frieze, m.frieze + 0.09], 0.04], [0.05, [m.frieze + 0.09, m.frieze + 0.2], 0.02], [0.1, [m.frieze + 0.2, m.frieze + 0.27], 0.1], [0.16, [m.frieze + 0.27, m.shelf], 0.18]]) bar([-h - a, h + a], [0, d + o], z);
      for (let i = 0, n = 34; i < n; i++) bar([-h + ((i + 0.2) * 2 * h) / n, -h + ((i + 0.75) * 2 * h) / n], [d, d + 0.05], [m.frieze + 0.11, m.frieze + 0.18]);
      if (way > 0) {
        bar([-h, h], [0, d - 0.04], [m.shelf, m.floor - 0.08]);
        for (let i = 0; i < 5; i++) raised(b, put, [-h + (i * 2 * h) / 5 + 0.05, -h + ((i + 1) * 2 * h) / 5 - 0.05], [m.shelf + 0.05, m.floor - 0.12], { y: d - 0.04, high: 0.018 });
        bar([-h - 0.04, h + 0.04], [0, d + 0.02], [m.floor - 0.08, m.floor]);
        for (const s of [-1, 1]) { const x = s * (h - 0.06); bar([x - 0.06, x + 0.06], [d - 0.12, d], [m.floor, m.rail + 0.02]); bar([x - 0.03, x + 0.03], [0, d - 0.12], [m.rail - 0.07, m.rail]); for (let y = 0.05; y < d - 0.13; y += 0.1) bar([x - 0.015, x + 0.015], [y, y + 0.03], [m.floor, m.rail - 0.07]); }
        bar([-h, h], [d - 0.1, d - 0.02], [m.rail - 0.07, m.rail]);
        for (let i = 1, n = 38; i < n; i++) { const x = -h + (i * 2 * h) / n; b.turned(WOOD, put(x, d - 0.06, m.floor), put(x, d - 0.06, m.rail - 0.07), [[0, 0.018], [0.2, 0.012], [0.5, 0.022], [0.8, 0.012], [1, 0.018]], 5); }
      }
    });
    // Pale tiles, and the dark behind.
    for (let i = 0; i < 6; i++) toned(b, 0.85 + 0.3 * chance(i, way), () => bar([-m.fire + (i * m.fire) / 3 + 0.012, -m.fire + ((i + 1) * m.fire) / 3 - 0.012], [d - 0.12, d - 0.1], [m.high + 0.09, m.frieze - 0.03], "porcelain"));
    const inner = way > 0 ? -0.68 : 0.012;
    b.face("char", put(-m.fire, inner, 0), put(m.fire, inner, 0), put(m.fire, inner, m.high), put(-m.fire, inner, m.high));
    if (way > 0) {
      for (const s of [-1, 1]) piece(b, "firebrick", put, s > 0 ? [m.fire, m.fire + 0.02] : [-m.fire - 0.02, -m.fire], [inner, 0], [0, m.high], 4 + 8);
      piece(b, "char", put, [-m.fire, m.fire], [inner, 0], [m.high, m.high + 0.02], 32);
      b.box("slate", [mid - m.fire, mid + m.fire], [y0 + inner, y0 + 0.05], [-0.01, 0.012]);
    }
    bar([-h, h], [d, d + 0.55], [-0.01, 0.014], "slate");
  }
  kit.add(b, "Mantels");
  return {};
}

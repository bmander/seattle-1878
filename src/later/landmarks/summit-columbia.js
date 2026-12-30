// The house at the north-east corner of Summit Avenue and Columbia Street, later the Otis Hotel, as the
// Sanborn map of 1893 has it.
//
// KH, Asahel Curtis's view from the crossing, gives the tower, the west side and the bay at the south-west corner.
// imlsmohai 3423 looks from the north-west and gives the bay there, the terrace and the roof of the tower. Both cameras were
// solved together (seattle/fits/fit_summit_columbia.py). The walls stand on the lines of the map.
// Guessed: the east half of the south side, the east and north sides, the rooms of one floor behind, the top of
// the chimney on the bay, the north side of the loggia, and the paint, for the pictures give only light and dark.
// docs/research/summit-columbia.md
//
// Metres of the scene and elevations.
import { register } from "./index.js";
import { grow } from "../build.js";
import { house } from "./below-the-school.js";
import { door, opening } from "./church-parts.js";

const long = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const FLOOR = 52.3, LINTEL = 55.0, SILL = 56.0, CORNICE = 58.13, SLATE = 58.46, TOP = 60.72;
const TOWER = { w: 876.78, e: 880.85, n: -398.99, s: -403.2 };

register("summit-columbia", house((t) => {
  const { kit, X, Y, Z, P, trim, paint, part, stack } = t, white = "plain/" + trim, dark = "plain/" + paint;
  const boards = kit.facade({ on: "clapboard", paint, trim, bays: 0, belts: false, corners: false, foot: "boards" });
  const shingles = "shingles/" + paint, { w, e, n, s } = TOWER;
  const wall = (a, b, low, high, more) => kit.wall(P(...a), P(...b), high - low, boards, { from: Z(low), relief: false, ...more });
  const window_ = (a, b, x, sill, head, wide, more) => opening(kit, P(...a), P(...b), { x, y: Z(sill), w: wide, h: head - sill, trim, bars: [1, 2], lit: 0.25, ring: 0.13, ...more });
  const board = (a, b, low, high, out = 0.05, skin = white, x0 = 0, x1 = long(a, b)) => kit.fine(() => kit.bar(kit.onWall(P(...a), P(...b)), x0, x1, Z(low), Z(high), out, skin, { ends: true }));
  const at = (p, z) => [...P(...p), Z(z)];

  // ---- The walls of the house, two floors under a cornice with dentils.
  const front = [[880, s], [880, -408.05], [881.25, -408.05]], bayFoot = [[881.25, -408.05], [881.25, -409.02], [885.2, -409.02], [885.2, -408.05]];
  const bay = [[881.25, -408.05], [882.33, -409.02], [884.12, -409.02], [885.2, -408.05]];
  const back = [[885.2, -408.05], [896.7, -408.05], [896.7, -399.05], [887.4, -399.05], [887.4, -392.72], [878.65, -392.72]];
  const corner = [[878.65, -392.72], [878.02, -393.45], [878.02, -394.87], [878.4, -395.5]], link = [[878.4, -395.5], [878.4, n]];
  for (const path of [front, back, link]) for (let i = 1; i < path.length; i++) wall(path[i - 1], path[i], FLOOR, SLATE);
  for (let i = 1; i < 4; i++) {
    wall(bayFoot[i - 1], bayFoot[i], FLOOR, SILL);
    wall(bay[i - 1], bay[i], SILL, SLATE, { foot: 0 });
    wall(corner[i - 1], corner[i], FLOOR, 60.85);
  }
  // The bay is square below and has cut corners above. Two little lids cover the difference.
  for (const p of [[bayFoot[0], bayFoot[1], bay[1]], [bay[2], bayFoot[2], bayFoot[3]]]) kit.flat(p.map((q) => P(...q)), Z(SILL), "tinroof/tin");
  const all = [...front, ...bayFoot.slice(1), ...back.slice(1), ...corner.slice(1), link[1]], upper = [...front, ...bay.slice(1), ...back.slice(1), ...corner.slice(1), link[1]];
  kit.fine(() => {
    for (const [z0, z1, out] of [[52.42, 52.57, 0.07], [LINTEL, 55.12, 0.05]]) kit.band(all.map((p) => P(...p)), Z(z0), Z(z1), out, white, { closed: false });
    kit.band(bayFoot.map((p) => P(...p)), Z(55.93), Z(SILL) + 0.02, 0.06, white, { closed: false });
  });
  const line = upper.map((p) => P(...p));
  kit.band(line, Z(58.34), Z(SLATE), 0.17, white, { closed: false });
  kit.band(line, Z(CORNICE), Z(58.24), 0.05, white, { closed: false });
  kit.fine(() => {
    for (let i = 1; i < line.length; i++) {
      const p = kit.onWall(line[i - 1], line[i]), l = long(line[i - 1], line[i]), m = Math.max(1, Math.round(l / 0.21));
      for (let k = 0; k < m; k++) kit.bar(p, ((k + 0.25) * l) / m, ((k + 0.75) * l) / m, Z(58.23), Z(58.35), 0.11, white, { top: false });
    }
  });

  // ---- The third floor stands behind a mansard of shingles, and a low metal roof lies on it.
  const low = [[880, -408.05], ...bay, ...back.slice(1, 5), [878.4, -392.72], [878.4, -400.55], [880, -400.55]], high = grow(low, -0.63), edge = low.length;
  // The roof ends at the tower, which is open inside. So its faces are cut along the walls of the tower.
  const cut = (points, axis, side, where) => points.flatMap((p, i) => {
    const q = points[(i + 1) % points.length], [g, h] = [side * (p[axis] - where), side * (q[axis] - where)], k = g / (g - h);
    return [...(g >= 0 ? [p] : []), ...(g * h < 0 ? [p.map((v, j) => v + (q[j] - v) * k)] : [])];
  });
  const beside = (points, skin) => {
    const west = cut(points, 0, -1, e);
    for (const piece of [cut(points, 0, 1, e), cut(west, 1, 1, n), cut(west, 1, -1, s)]) if (piece.length > 2) kit.plane(piece.map(([x, y, z]) => at([x, y], z)), skin);
  };
  for (let i = 0; i < edge; i++) if (i !== 2) beside([[...low[i], SLATE], [...low[(i + 1) % edge], SLATE], [...high[(i + 1) % edge], TOP], [...high[i], TOP]], shingles);
  // A short steep slope of metal, and a deck behind it. KH shows the slope, and the view from the north that no more rises over the bay.
  const deck = grow(low, -1.6), RISE = 61.5;
  for (let i = 0; i < edge; i++) { const j = (i + 1) % edge; beside([[...high[i], TOP], [...high[j], TOP], [...deck[j], RISE], [...deck[i], RISE]], "tinroof/tin"); }
  kit.flat(deck.map((p) => P(...p)), Z(RISE), "tinroof/tin");
  kit.fine(() => kit.band([[880.63, s], ...high.slice(0, 10), [879.03, n]].map((p) => P(...p)), Z(60.52), Z(TOP) + 0.03, 0.08, white, { closed: false }));
  // The windows in the mansard stand upright. Their cheeks run back into the slope.
  const attic = (a, b, x, wide, panes = 2) => {
    const p = kit.onWall(P(...a), P(...b)), l = x - wide / 2, r = x + wide / 2, z0 = Z(58.95), z1 = Z(60.55), out = -0.06, face = kit.facade({ on: "shingles", paint, trim, bays: 0, corners: false });
    const deep = (z) => -0.63 * ((z - Z(SLATE)) / (TOP - SLATE));
    kit.quad(p(l, z0 - 0.3, out), p(r, z0 - 0.3, out), p(r, z1, out), p(l, z1, out), face);
    kit.quad(p(l, z1, out), p(r, z1, out), p(r, z1, deep(z1)), p(l, z1, deep(z1)), white);
    for (const u of [l, r]) kit.plane([p(u, z0 - 0.3, out), p(u, z1, out), p(u, z1, deep(z1))], shingles);
    const q = (u, d = out) => p(u, 0, d).slice(0, 2);
    for (let i = 0; i < panes; i++) opening(kit, q(l), q(r), { x: (wide * (i + 0.5)) / panes, y: z0, w: wide / panes - 0.2, h: z1 - z0 - 0.12, trim, ring: 0.11, bars: [1, 2], lit: 0.2, out: 0.05 });
  };
  attic([880, s], [880, -408.05], 3.25, 1.65);
  attic(link[0], link[1], 1.35, 1.1);
  for (const x of [2.2, 5.6]) attic(back[0], back[1], x, 1.5);
  for (const x of [2.4, 6.4]) attic(back[1], back[2], x, 1.5);
  attic(back[2], back[3], 4.6, 1.5);
  attic(back[3], back[4], 3.2, 1.5);
  attic(back[4], back[5], 3.2, 1.5);

  // ---- The bay at the south-west corner. Oval windows light the third floor.
  const oval = (i, aside) => {
    const [a, b, c, d] = [at(low[i], SLATE), at(low[i + 1], SLATE), at(high[i + 1], TOP), at(high[i], TOP)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), along = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, 0], mid = [0, 1, 2].map((k) => (a[k] + b[k]) * 0.17 + (c[k] + d[k]) * 0.33 + along[k] * aside);
    const up = [0, 1, 2].map((k) => (c[k] + d[k] - a[k] - b[k]) / 2), dot = up[0] * along[0] + up[1] * along[1], rise = up.map((v, k) => v - dot * along[k]), m = Math.hypot(...rise);
    const v = rise.map((q) => q / m), o = [along[1] * v[2], -along[0] * v[2], along[0] * v[1] - along[1] * v[0]], N = 20;
    const p = (rx, ry, w, out) => [0, 1, 2].map((k) => mid[k] + along[k] * rx * Math.cos(w) + v[k] * ry * Math.sin(w) + o[k] * out), turn = (k) => (2 * Math.PI * k) / N;
    kit.plane(Array.from({ length: N }, (_, k) => p(0.31, 0.45, turn(k), 0.03)), { on: "glass", paint: "slate", trim, bays: 0, storeys: 1, window: "none", top: "none", ground: "same", door: 15, first: 0, lit: 0 });
    kit.fine(() => {
      for (let k = 0; k < N; k++) {
        const [g, h] = [turn(k), turn(k + 1)];
        kit.quad(p(0.31, 0.45, h, 0.1), p(0.31, 0.45, g, 0.1), p(0.44, 0.58, g, 0.1), p(0.44, 0.58, h, 0.1), white);
        kit.quad(p(0.44, 0.58, h, 0.1), p(0.44, 0.58, g, 0.1), p(0.44, 0.58, g, 0), p(0.44, 0.58, h, 0), white);
        kit.quad(p(0.31, 0.45, g, 0.03), p(0.31, 0.45, h, 0.03), p(0.31, 0.45, h, 0.1), p(0.31, 0.45, g, 0.1), white);
        kit.quad(p(0.09, 0.15, h, 0.05), p(0.09, 0.15, g, 0.05), p(0.115, 0.175, g, 0.05), p(0.115, 0.175, h, 0.05), "plain/black");
      }
      for (let k = 0; k < 8; k++) { const g = (Math.PI * (k + 0.5)) / 4; kit.beam(p(0.115, 0.175, g, 0.045), p(0.31, 0.45, g, 0.045), 0.025, 0.02, "plain/black", { ends: false }); }
      kit.beam(p(0, 0.54, Math.PI / 2, 0.07), p(0, 0.66, Math.PI / 2, 0.07), 0.1, 0.14, white);
    });
  };
  oval(1, 0.1);
  oval(3, -0.1);
  for (const i of [0, 2]) window_(bay[i], bay[i + 1], 0.73, 56.12, 57.86, 0.82);
  window_(bayFoot[0], bayFoot[1], 0.47, 53.14, 54.92, 0.48, { ring: 0.1 });
  window_(bayFoot[2], bayFoot[3], 0.47, 53.14, 54.92, 0.48, { ring: 0.1 });
  for (const x of [0.72, 3.23]) {
    window_(bayFoot[1], bayFoot[2], x, 53.14, 54.92, 0.74, { ring: 0.12 });
    kit.fine(() => kit.screen(at([881.25 + x - 0.35, -409.07], 55.66), at([881.25 + x + 0.35, -409.07], 55.66), 0.27, "spindles", paint));
  }
  // Between the ovals the chimney takes the whole front of the bay, over a sloping shoulder.
  const C = [882.33, -409.02, 884.12, -408.0];
  kit.quad(at([C[0], C[1]], SLATE), at([C[2], C[1]], SLATE), at([C[2] - 0.03, C[1] + 0.2], 58.95), at([C[0] + 0.03, C[1] + 0.2], 58.95), shingles);
  stack((C[0] + C[2]) / 2, (C[1] + 0.2 + C[3]) / 2, 58.5, 63.5, { wide: 1.73, deep: 0.82 });
  // Two more stand in the roof.
  stack(883.2, -396.6, 60.9, 63.6, { wide: 0.9, deep: 1.45 });
  stack(891.6, -402.8, 61, 63.6, { wide: 1.3, deep: 0.7 });

  // ---- The bay at the north-west corner goes through all three floors.
  const lid = [[880.2, -392.72], ...corner, [879.35, -395.5], [879.35, -393.65], [880.2, -393.65]];
  wall([880.2, -392.72], corner[0], SLATE, 60.85, { foot: 0 });
  wall(corner[3], [879.35, -395.5], SLATE, 60.85, { foot: 0 });
  wall([880.2, -393.65], [880.2, -392.72], SLATE, 60.85, { foot: 0 });
  kit.flat(lid.map((p) => P(...p)), Z(60.98), "tinroof/tin");
  kit.band(lid.map((p) => P(...p)), Z(60.8), Z(60.98), 0.1, white);
  for (const [sill, head] of [[53.3, 54.95], [56.35, 57.95], [59.55, 60.72]]) {
    window_(corner[0], corner[1], 0.48, sill, head, 0.68, { ring: 0.12 });
    window_(corner[1], corner[2], 0.71, sill, head, 0.8, { ring: 0.12 });
    window_([880.2, -392.72], corner[0], 0.8, sill, head, 0.72, { ring: 0.12 });
  }
  // ---- The other windows. West side first, then those that no picture shows.
  window_(front[0], front[1], 2.5, 56.4, 57.94, 0.95);
  window_(front[0], front[1], 2.9, 53.2, 54.95, 0.95);
  window_(link[0], link[1], 1.8, 56.1, 57.86, 0.95);
  window_(link[0], link[1], 1.75, 53.2, 54.95, 0.95);
  for (const [i, list] of [[0, [1.6, 4.6, 7.2, 9.9]], [1, [2.2, 4.6, 7]], [2, [2.6, 6.6]], [3, [3.1]], [4, [2.4, 4.6, 6.3]]])
    for (const x of list) {
      window_(back[i], back[i + 1], x, 56.2, 57.9, 0.9);
      if (i < 1 ? x < 7 : i === 1 ? x < 6 : i === 4) window_(back[i], back[i + 1], x, 53.2, 54.95, 0.9);
    }

  // ---- The tower. A wall with a hole in it, flat or round at the top, is laid round the hole.
  const pierced = (a, b, z0, z1, { x, wide, sill, head, round = false, skin = boards, foot = 0 }) => {
    const l = long(a, b), p = (u) => [a[0] + ((b[0] - a[0]) * u) / l, a[1] + ((b[1] - a[1]) * u) / l], r = wide / 2, spring = round ? head - r : head;
    if (sill > z0) kit.wall(P(...a), P(...b), sill - z0, skin, { from: Z(z0), foot, relief: false });
    const base = Math.max(sill, z0), up = (z) => z - base, arc = (from, to) => Array.from({ length: 7 }, (_, i) => { const g = from + ((to - from) * i) / 6; return [r * Math.cos(g), up(spring) + r * Math.sin(g)]; });
    const more = { from: Z(base), relief: false, foot: sill > z0 ? 0 : foot };
    const left = round ? arc(Math.PI, Math.PI / 2).map(([u, z]) => [x + u, z]) : [[x - r, up(head)], [x, up(head)]];
    const right = round ? arc(Math.PI / 2, 0).map(([u, z]) => [r + u - r + 0, z]) : [[0, up(head)], [r, up(head)]];
    kit.wall(P(...a), P(...p(x - r)), z1 - base, skin, { ...more, top: [...left, [x, up(z1)], [0, up(z1)]] });
    // The right half counts from its own left edge, the jamb.
    kit.wall(P(...p(x + r)), P(...b), z1 - base, skin, { ...more, top: [[l - x - r, up(z1)], [-r, up(z1)], ...right.map(([u, z]) => [u - r, z])] });
  };
  // The lining of a hole, as deep as the wall is thick.
  const lining = (a, b, { x, wide, sill, head, round = false }, thick = 0.3) => {
    const q = kit.onWall(P(...a), P(...b)), r = wide / 2, spring = round ? head - r : head;
    const line = [[x - r, sill], [x + r, sill], ...(round ? Array.from({ length: 13 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 12), spring + r * Math.sin((i * Math.PI) / 12)]) : [[x + r, head], [x - r, head]])];
    line.forEach(([u, z], i) => { const [u2, z2] = line[(i + 1) % line.length]; if (Math.hypot(u2 - u, z2 - z) > 0.01) kit.quad(q(u, Z(z), 0), q(u2, Z(z2), 0), q(u2, Z(z2), -thick), q(u, Z(z), -thick), white); });
  };
  const NW = [w, n], SW = [w, s], SE = [e, s], NE = [e, n], sw = [878.4, n];
  const inside = kit.facade({ on: "boards", paint, trim, bays: 0, corners: false, belts: false });
  const faces = [
    { a: NW, b: SW, porch: { x: 2.37, wide: 2.5 }, arch: 2.1 },
    { a: SW, b: SE, porch: { x: 1.93, wide: 2.5 }, arch: 2.0 },
    { a: NE, b: NW, porch: { x: 3.0, wide: 1.05 }, arch: 2.45 },
  ];
  const loggia = [[w + 0.3, s + 0.3], [e - 0.3, s + 0.3], [e - 0.3, n - 0.3], [w + 0.3, n - 0.3]];
  for (const { a, b, porch, arch } of faces) {
    const low_ = { ...porch, sill: FLOOR, head: 54.78 }, high_ = { x: arch, wide: 1.17, sill: 58.98, head: 61.32, round: true };
    pierced(a, b, FLOOR, LINTEL, { ...low_, foot: Math.min(-0.3, kit.ground(...P(...a)) - 0.4, kit.ground(...P(...b)) - 0.4) });
    wall(a, b, LINTEL, 58.4, { foot: 0 });
    pierced(a, b, 58.4, 62.5, high_);
    lining(a, b, low_);
    lining(a, b, high_);
    // The courses, and the white frieze under the eave.
    for (const [z0, z1, out] of [[LINTEL, 55.14, 0.06], [55.93, 56.06, 0.07], [58.3, 58.45, 0.08], [62.18, 62.36, 0.05]]) board(a, b, z0, z1, out);
    kit.fine(() => {
      const q = kit.onWall(P(...a), P(...b)), l = long(a, b), r = 0.585;
      // The round arch with its keystone, and narrow lights beside it between small piers.
      for (const [x0, x1] of [[0, arch - r - 0.02], [arch + r + 0.02, l]]) kit.bar(q, x0, x1, Z(60.62), Z(60.8), 0.1, white);
      for (let i = 0; i < 12; i++) {
        const [g, h] = [(i * Math.PI) / 12, ((i + 1) * Math.PI) / 12], c = (R, k, o) => q(arch + R * Math.cos(k), Z(60.735) + R * Math.sin(k), o);
        kit.quad(c(r, g, 0.08), c(r + 0.26, g, 0.08), c(r + 0.26, h, 0.08), c(r, h, 0.08), white);
        kit.quad(c(r + 0.26, g, 0.08), c(r + 0.26, g, 0), c(r + 0.26, h, 0), c(r + 0.26, h, 0.08), white);
      }
      kit.bar(q, arch - 0.09, arch + 0.09, Z(61.3), Z(61.68), 0.15, white);
      for (const m of [-1, 1]) {
        const [i0, i1] = [arch + m * (r + 0.1), arch + m * (r + 0.36)];
        kit.bar(q, i0 - 0.09, i0 + 0.09, Z(58.98), Z(60.62), 0.09, white);
        kit.bar(q, i1 - 0.13, i1 + 0.13, Z(59.1), Z(60.55), 0.03, "plain/black");
        kit.bar(q, arch + m * (r + 0.53) - 0.05, arch + m * (r + 0.53) + 0.05, Z(58.98), Z(60.62), 0.07, white);
      }
      kit.bar(q, arch - 1.25, arch + 1.25, Z(58.85), Z(58.98), 0.14, white);
      // The arch stands in a shallow panel.
      for (const [x0, x1, z0, z1] of [[-1.42, 1.42, 61.76, 61.8], [-1.42, -1.38, 60.8, 61.8], [1.38, 1.42, 60.8, 61.8]]) kit.bar(q, arch + x0, arch + x1, Z(z0), Z(z1), 0.03, dark);
    });
  }
  wall(SE, NE, 58.4, 62.5, { foot: 0 });
  board(SE, NE, 62.18, 62.36);
  // Within: the loggia with its floor and ceiling, and the porch with the door of the house.
  const room = (path, z0, z1, floor, holes) => {
    kit.flat(path.map((p) => P(...p)), Z(z0), floor);
    kit.flat([...path].reverse().map((p) => P(...p)), Z(z1), "boards/" + trim);
    path.forEach((p, i) => {
      const q = path[(i + 1) % path.length], hole = holes[i];
      if (hole === null) return;
      if (hole) pierced(q, p, z0, z1, { ...hole, x: long(p, q) - hole.x, skin: inside });
      else kit.wall(P(...q), P(...p), z1 - z0, inside, { from: Z(z0), foot: 0, relief: false });
    });
  };
  const arch = { wide: 1.17, sill: 58.98, head: 61.32, round: true }, way = { sill: FLOOR, head: 54.78 };
  room(loggia, 58.5, 62.3, "deck/plank", [{ ...arch, x: 1.7 }, undefined, { ...arch, x: 2.15 }, { ...arch, x: 1.8 }]);
  room(loggia, FLOOR, 54.95, "deck/plank", [{ ...way, x: 1.63, wide: 2.5 }, undefined, { ...way, x: 2.7, wide: 1.05 }, { ...way, x: 2.07, wide: 2.5 }]);
  door(kit, P(e - 0.32, n - 0.3), P(e - 0.32, s + 0.3), { x: 2.1, y: Z(FLOOR), w: 1.15, h: 2.05, light: 0.35, trim, paint: "maroon" });
  // Second floor: a pair of windows to the west over a panel, a closer pair to the south.
  for (const x of [1.35, 2.75]) window_(NW, SW, x, 56.16, 57.92, 0.6);
  board(NW, SW, 56.04, 58.05, 0.05, white, 1.72, 2.38);
  board(NW, SW, 55.42, 55.93, 0.05, white, 0.95, 3.15);
  for (const x of [1.35, 2.75]) board(NW, SW, 55.52, 55.83, 0.07, dark, x - 0.27, x + 0.27);
  for (const x of [1.76, 2.38]) window_(SW, SE, x, 56.2, 57.86, 0.46);
  // Columns on panelled pedestals: two at the steps, one in the west opening. A rail closes that.
  const pedestal = (x, y, z0, z1) => kit.fine(() => {
    const c = P(x, y);
    kit.post(c, Z(z0), Z(z1), 0.36, trim);
    kit.post(c, Z(z1) - 0.1, Z(z1), 0.46, trim);
    kit.post(c, Z(z0), Z(z0) + 0.1, 0.44, trim);
    kit.box([c[0] - 0.1, c[1] - 0.19, Z(z0) + 0.2], [c[0] + 0.1, c[1] + 0.19, Z(z1) - 0.2], dark);
    kit.box([c[0] - 0.19, c[1] - 0.1, Z(z0) + 0.2], [c[0] + 0.19, c[1] + 0.1, Z(z1) - 0.2], dark);
  });
  const column = (x, y) => {
    pedestal(x, y, FLOOR, 53.13);
    kit.fine(() => kit.lathe(P(x, y), [[0.15, Z(53.13)], [0.15, Z(53.2)], [0.115, Z(53.27)], [0.115, Z(53.8)], [0.09, Z(54.55)], [0.14, Z(54.62)], [0.15, Z(54.78)]], { sides: 12, skin: white }));
  };
  column(877.86, s + 0.02);
  column(879.62, s + 0.02);
  column(w + 0.02, -400.45);
  for (const x of [877.86, 879.62]) pedestal(x, s - 0.16, 51.5, FLOOR);
  kit.steps(P(878.74, s), [0, -1], { wide: 1.4, top: Z(FLOOR), skin: "plank", sides: paint });
  // A roof of four slopes, whose eave hangs half a metre below the top of the wall. Scrolls carry it.
  kit.pyramid(P((w + e) / 2, (n + s) / 2), [e - w, n - s], Z(63.03), 1.77, { over: 0.59, skin: "slateroof/weathered", trim, deep: 0.16 });
  kit.fine(() => {
    for (const [a, b] of [[NW, SW], [SW, SE], [SE, NE], [NE, NW]]) {
      const q = kit.onWall(P(...a), P(...b)), l = long(a, b);
      for (let i = 0; i <= 8; i++) { const x = 0.06 + ((l - 0.12) * i) / 8; kit.beam(q(x, Z(62.29), 0), q(x, Z(62.29), 0.5), 0.13, 0.11, dark); }
    }
  });

  // ---- The terrace along Summit and round the north side. It has a panelled rail with balls on its posts.
  const T = [[887.4, -390.65], [w - 0.06, -390.65], [w - 0.06, n]], skirt = kit.facade({ on: "boards", paint, trim, foot: "boards" });
  kit.flat([T[0], T[1], T[2], [878.4, n], ...[...corner].reverse(), [887.4, -392.72]].map((p) => P(...p)), Z(FLOOR), "deck/plank");
  const rail = (a, b, parts, ends = [true, true]) => kit.fine(() => {
    const q = kit.onWall(P(...a), P(...b)), l = long(a, b), step = l / parts;
    for (let i = 0; i <= parts; i++) {
      if ((!i && !ends[0]) || (i === parts && !ends[1])) continue;
      const c = q(i * step, 0, -0.08).slice(0, 2);
      kit.post(c, Z(FLOOR), Z(53.28), 0.17, trim);
      kit.post(c, Z(53.22), Z(53.3), 0.24, trim);
      kit.lathe(c, [[0.03, Z(53.3)], [0.09, Z(53.37)], [0.11, Z(53.44)], [0.08, Z(53.52)], [0, Z(53.56)]], { sides: 8, skin: white });
    }
    for (let i = 0; i < parts; i++) {
      const g = q(i * step, 0, -0.08), h = q((i + 1) * step, 0, -0.08), z = (k) => [[g[0], g[1], Z(k)], [h[0], h[1], Z(k)]];
      kit.beam(...z(53.13), 0.12, 0.07, white, { ends: false });
      kit.beam(...z(52.54), 0.1, 0.06, white, { ends: false });
      kit.beam(...z(52.83), 0.05, 0.54, "boards/" + paint, { ends: false });
    }
  });
  for (let i = 1; i < 3; i++) {
    const [a, b] = [P(...T[i - 1]), P(...T[i])];
    kit.wall(a, b, 0.02, skirt, { from: Z(FLOOR) - 0.04, foot: Math.min(-0.3, kit.ground(...a) - 0.4, kit.ground(...b) - 0.4) });
    board(T[i - 1], T[i], 52.05, FLOOR + 0.02, 0.05);
  }
  board(NW, SW, 52.05, FLOOR, 0.05);
  board(SW, [880, s], 52.05, FLOOR, 0.05, white, 0, 0.75);
  rail(T[0], T[1], 4);
  rail(T[1], T[2], 3, [false, true]);
  rail([w, -400.65], [w, -402.55], 1, [false, true]);
  kit.solid(X(w - 0.1), Y(n), X(878.4), Y(-390.6));
  kit.solid(X(878), Y(-392.7), X(887.4), Y(-390.6));
  kit.solid(X(w), Y(s), X(880), Y(n));

  // ---- The rooms of one floor behind: the kitchen, an entry at the north-east corner and a porch at the south-east.
  const guess = (wide) => kit.facade({ on: "clapboard", paint, trim, storeys: 1, first: 2.7, bays: Math.max(1, Math.round(wide / 2.6)), window: "sash", corners: false, foot: "boards", lit: 0.3 });
  kit.body([part(887.4, -399.05, 892.4, -390.8, 55.0, 56.0, { roof: "hip", storeys: 1, over: 0.3 }), part(894.3, -399.1, 898.4, -397.4, 54.8, 55.3, { roof: "lean", up: "front", storeys: 1, over: 0.2 }), part(896.7, -400.7, 898.4, -399.1, 54.8, 55.3, { roof: "lean", up: "left", storeys: 1, over: 0.2 })],
    { dress: (q) => (q.side === "front" ? null : guess(q.long ?? 2)) });
  t.deck(892.9, -409.7, 896.6, -408.05, FLOOR - 0.05);
  t.lean(892.9, -409.7, 896.6, -408.05, 55.0, 55.45, "back", { over: 0.25, skin: "tinroof/tin" });
  t.posts([[893.02, -409.58], [894.75, -409.58], [896.48, -409.58]], FLOOR, 55.0, 0.15);
  kit.fine(() => { for (const [a, b] of [[[892.95, -409.62], [894.75, -409.62]], [[892.95, -408.05], [892.95, -409.62]]]) kit.rail(P(...a), P(...b), Z(FLOOR), { high: 0.8, skin: trim }); });
  door(kit, P(892.9, -408.05), P(896.6, -408.05), { x: 2.5, y: Z(FLOOR), w: 0.95, h: 2.05, light: 0.35, trim, paint: "maroon" });
  kit.steps(P(895.6, -409.7), [0, -1], { wide: 1.2, top: Z(FLOOR), skin: "plank", sides: paint });
}));

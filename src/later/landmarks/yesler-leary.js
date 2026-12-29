// The Yesler-Leary Building of 1883 at the corner of Front and Mill, burnt on 6 June 1889,
// and its neighbours along Mill Street: the long brick row with the store of Z. C. Miles
// and the narrow Post Building.
//
// The corner building is measured from the photographs DU to EE by
// seattle/fits/fit_yesler_leary.py: both fronts, the five bays, all heights and the tower.
// Read in the same pictures: the windows, the little columns between them, the pediments,
// chimneys and cresting, the door of the bank, the walk with its wall and rail. The plan of
// docs/research/yesler-leary.md names them. Guesses: all colours (the photographs have light
// strips of wall between trimmings half as bright), the stores on Front Street, the back.
import { register } from "./index.js";
import { grow } from "../build.js";
import { along, angle, awning, outline, span } from "./burnt-parts.js";

const FLOORS = [5.67, 10.13, 15.12], TRIM = "tan", trim = "plain/tan", TIN = "tinroof/tin", TOP = 16.25;
// Middles of the bays and of the groups of windows, metres from the point where the lines of
// the two fronts would cross. [middle, windows].
const MILL = { bays: [23.09, 13.26], groups: [[18.15, 2], [8.1, 2]], half: 1.16, base: 2.41, chimneys: [25.7, 20.7, 16.2, 10, 6.6], from: 5.48 };
const FRONT = { bays: [12.27, 25.02], groups: [[6.4, 2], [18.9, 3], [30.3, 2]], half: 1.06, base: 2.44, chimneys: [4.2, 8.6, 15.3, 20.9, 28.1, 32.7], from: 3.06 };
const OUT = 1.23, EIGHT = 1.58, WIDE = [1.12, 0.66];
const sizes = (n) => n * WIDE[0] + 0.5;

// One street front. at(x, out) is a place x metres from the crossing, t the way along the wall.
function street(kit, a, b, plan, way) {
  const l = span(a, b), t = (x) => (way > 0 ? x - plan.from : l - (x - plan.from)), at = (x, out = 0) => along(a, b, t(x), out);
  const bay = (m) => [at(m - way * plan.base), at(m - way * plan.half, OUT), at(m + way * plan.half, OUT), at(m + way * plan.base)];
  return { a, b, l, t, at, bay, way, plan, p: kit.onWall(a, b) };
}
// The line of a floor along both streets, round every bay and the tower.
function around(mill, front, eight) {
  return [mill.a, ...mill.plan.bays.flatMap(mill.bay), mill.b, ...eight, front.a, ...front.plan.bays.flatMap(front.bay), front.b];
}

// A slender column with rings, on a foot.
function colonette(kit, at, z0, z1, r = 0.085) {
  const h = z1 - z0, y = (k) => z0 + k * h;
  kit.lathe(at, [[r * 1.6, z0], [r * 1.6, y(0.05)], [r, y(0.08)], [r * 1.5, y(0.3)], [r * 0.9, y(0.32)], [r, y(0.36)], [r * 0.85, y(0.86)], [r * 1.8, y(0.95)], [r * 1.8, z1]], { sides: 6, skin: trim });
}
// The mouldings round a window: x its middle, z0 and z1 its foot and top. The third floor
// has a pointed one with a ring over it, the second a flat one with a raised middle.
function hood(kit, p, x, z0, z1, wide, pointed) {
  const r = wide / 2, n = 10, foot = pointed ? z1 - r : z1 - 0.26 * r, out = 0.06;
  const inner = (s) => foot + (pointed ? Math.sqrt(Math.max(0, r * r - (s * r) ** 2)) : 0.26 * r * (1 - s * s));
  const outer = (s) => (pointed ? foot + Math.sqrt(Math.max(0, 1 - s * s)) * (r + 0.13) + 0.17 * Math.exp(-((s / 0.22) ** 2)) : foot + 0.2 + 0.1 * (Math.abs(s) < 0.5 ? 1 : 0));
  const wing = (s) => s * (r + 0.13);
  for (let i = 0; i < n; i++) {
    const [g, h] = [-1 + (2 * i) / n, -1 + (2 * (i + 1)) / n];
    kit.quad(p(x + g * r, inner(g), out), p(x + h * r, inner(h), out), p(x + wing(h), outer(h), out), p(x + wing(g), outer(g), out), trim);
    kit.quad(p(x + wing(g), outer(g), out), p(x + wing(h), outer(h), out), p(x + wing(h), outer(h), 0), p(x + wing(g), outer(g), 0), trim);
  }
  for (const s of [-1, 1]) kit.bar(p, x + (s < 0 ? -r - 0.13 : r), x + (s < 0 ? -r : r + 0.13), z0, foot, out, trim, { top: false });
  const c = z1 + (pointed ? 0.5 : 0.42), q = (a, k, o) => p(x + k * Math.cos(a), c + k * Math.sin(a), o);
  for (let i = 0; i < 8; i++) {
    const [g, h] = [i, i + 1].map((k) => (k * Math.PI) / 4);
    kit.quad(q(g, 0.09, 0.07), q(g, 0.16, 0.07), q(h, 0.16, 0.07), q(h, 0.09, 0.07), trim);
  }
}
// The window heights of the two upper floors.
const OPEN = [[6.43, 8.83], [10.8, 13.33]];

// A group of windows between little columns, from x0 to x1 on a wall. arrises: whether a
// column stands at the ends too.
function group(kit, a, b, x0, x1, n, wide, step, arrises = true) {
  const p = kit.onWall(a, b), m = (x0 + x1) / 2, post = 0.15;
  OPEN.forEach(([z0, z1], k) => {
    const low = FLOORS[k], head = k ? 13.95 : 9.35;
    // The panelled foot under the sills.
    kit.bar(p, x0, x1, low + 0.12, z0 - 0.14, 0.1, trim, { ends: arrises });
    kit.bar(p, x0, x1, z0 - 0.14, z0 - 0.03, 0.17, trim, { ends: arrises });
    for (let i = 0; i < n; i++) {
      const x = m + (i - (n - 1) / 2) * step;
      kit.bar(p, x - step / 2 + 0.2, x + step / 2 - 0.2, low + 0.24, z0 - 0.26, 0.14, trim);
      hood(kit, p, x, z0, z1, wide, k === 1);
      if (i) colonette(kit, p(x - step / 2, 0, 0.13).slice(0, 2), z0, head, 0.06);
    }
    if (arrises) for (const x of [x0 + post, x1 - post]) {
      kit.bar(p, x - post, x + post, low + 0.12, z0 - 0.02, 0.24, trim);
      colonette(kit, p(x, 0, 0.13).slice(0, 2), z0 - 0.02, head);
      kit.bar(p, x - post, x + post, head, head + 0.24, 0.24, trim);
    }
  });
}
// A flat pilaster with a sunk panel, over the upper floors or the ground floor.
export function pilaster(kit, a, b, x0, x1, z0, z1, { foot = 0.6, head = 0.52, out = 0.16, leaves = 0 } = {}) {
  const p = kit.onWall(a, b), w = x1 - x0, top = z1 - head;
  kit.bar(p, x0, x1, z0, z1, out, trim);
  kit.bar(p, x0 - 0.06, x1 + 0.06, z0, z0 + foot, out + 0.07, trim);
  kit.bar(p, x0 - 0.04, x1 + 0.04, z0 + foot, z0 + foot + 0.1, out + 0.05, trim);
  for (const s of [x0 + 0.04, x1 - 0.09]) kit.bar(p, s, s + 0.05, z0 + foot + 0.2, top - 0.1, out + 0.035, trim);
  for (const y of [z0 + foot + 0.2, top - 0.15]) kit.bar(p, x0 + 0.09, x1 - 0.09, y, y + 0.05, out + 0.035, trim);
  kit.bar(p, x0 - 0.05, x1 + 0.05, top, top + 0.08, out + 0.06, trim);
  kit.bar(p, x0 - 0.09, x1 + 0.09, z1 - 0.12, z1, out + 0.12, trim);
  if (leaves) for (let i = 0; i < leaves; i++) for (const [y, o] of [[top + 0.1, 0.05], [top + 0.24, 0.1]]) {
    const x = x0 + ((i + 0.5) * w) / leaves;
    kit.quad(p(x - 0.07, y, out + 0.02), p(x + 0.07, y, out + 0.02), p(x + 0.09, y + 0.2, out + o + 0.04), p(x - 0.09, y + 0.2, out + o + 0.04), trim);
  }
}
const urn = (kit, at, z, k = 1) => {
  kit.box([at[0] - 0.13 * k, at[1] - 0.13 * k, z - 0.2 * k], [at[0] + 0.13 * k, at[1] + 0.13 * k, z + 0.12 * k], trim);
  kit.lathe(at, [[0.27, 0.12], [0.3, 0.2], [0.09, 0.32], [0.09, 0.4], [0.24, 0.54], [0.25, 0.6], [0.08, 0.8], [0.05, 0.86], [0.09, 0.93], [0.09, 0.98], [0, 1.05]].map(([r, y]) => [r * k, z + y * k]), { sides: 8, skin: trim });
};
// A round pediment with a shield and an urn, on the front of a bay.
function crown(kit, a, b, z, wide, rise, out, vase = 1) {
  const l = span(a, b), g = along(a, b, (l - wide) / 2, out), h = along(a, b, (l + wide) / 2, out), p = kit.onWall(g, h);
  kit.pediment(g, h, z, rise, { skin: TRIM, out: 0.1, curved: true });
  kit.bar(p, wide / 2 - 0.13, wide / 2 + 0.13, z, z + rise + 0.18, 0.2, trim);
  for (const s of [-1, 1]) kit.bar(p, wide / 2 + s * 0.32 - 0.07, wide / 2 + s * 0.32 + 0.07, z, z + rise * 0.55, 0.12, trim);
  if (vase) urn(kit, along(g, h, wide / 2, 0.02), z + rise + 0.3, vase);
}
// Blocks in a row under a shelf, along every edge of a path.
function blocks(kit, path, z0, z1, wide, step, inner, outer) {
  for (let i = 0; i + 1 < path.length; i++) {
    const l = span(path[i], path[i + 1]);
    if (l < 0.5) continue;
    const p = kit.onWall(path[i], path[i + 1]), n = Math.max(1, Math.round(l / step));
    for (let k = 0; k < n; k++) {
      const x = ((k + 0.5) * l) / n;
      kit.quad(p(x - wide / 2, z0, outer), p(x + wide / 2, z0, outer), p(x + wide / 2, z1, outer), p(x - wide / 2, z1, outer), trim);
      kit.quad(p(x - wide / 2, z0, inner), p(x + wide / 2, z0, inner), p(x + wide / 2, z0, outer), p(x - wide / 2, z0, outer), trim);
      for (const s of [-1, 1]) kit.quad(p(x + (s * wide) / 2, z0, inner), p(x + (s * wide) / 2, z0, outer), p(x + (s * wide) / 2, z1, outer), p(x + (s * wide) / 2, z1, inner), trim);
    }
  }
}

const strips = (kit) => kit.facade({ on: "plain", paint: "cream", trim: TRIM, bays: 0 });
// A pilaster of the ground floor, with a second panel over its leaves and brackets on top.
export function lowPilaster(kit, a, b, x0, x1) {
  pilaster(kit, a, b, x0, x1, 0, 3.82, { leaves: 3 });
  pilaster(kit, a, b, x0, x1, 3.82, 4.98, { foot: 0.05, head: 0.1, out: 0.1 });
  const p = kit.onWall(a, b);
  for (const x of [x0 + 0.1, x1 - 0.1]) kit.bar(p, x - 0.06, x + 0.06, 4.98, 5.45, 0.34, trim);
}
// The door of the bank on the cut corner, from b to c. Without a sign it is the empty frame
// that was left after the fire.
export function doorway(kit, b, c, sign) {
  // The corner: a deep doorway behind two round columns.
  const wall = strips(kit), cut = span(b, c), L = 1.32, R = 3.38, deep = 1.05, lintel = 4.95, q = kit.onWall(b, c);
  kit.wall(b, along(b, c, L), FLOORS[0], wall, { relief: false });
  kit.wall(along(b, c, R), c, FLOORS[0], wall, { relief: false });
  kit.quad(q(L, lintel, 0), q(R, lintel, 0), q(R, FLOORS[0], 0), q(L, FLOORS[0], 0), trim);
  if (sign) kit.quad(q(L, -0.3, -deep), q(R, -0.3, -deep), q(R, lintel, -deep), q(L, lintel, -deep), trim);
  kit.quad(q(L, -0.3, 0), q(L, -0.3, -deep), q(L, lintel, -deep), q(L, lintel, 0), "plain/cream");
  kit.quad(q(R, -0.3, -deep), q(R, -0.3, 0), q(R, lintel, 0), q(R, lintel, -deep), "plain/cream");
  kit.quad(q(L, lintel, -deep), q(R, lintel, -deep), q(R, lintel, 0), q(L, lintel, 0), trim);
  kit.quad(q(L, 0.2, 0.15), q(R, 0.2, 0.15), q(R, 0.2, -deep), q(L, 0.2, -deep), "ashlar/granite");
  kit.quad(q(L, -0.6, 0.15), q(R, -0.6, 0.15), q(R, 0.2, 0.15), q(L, 0.2, 0.15), "ashlar/granite");
  kit.fine(() => {
    // Pilasters fold round both corners of the cut.
    for (const [g, h, x0, x1] of [[b, c, 0.02, 0.36], [b, c, cut - 0.44, cut - 0.02]]) lowPilaster(kit, g, h, x0, x1);
    // The doorway: round columns, two leaves with glass, and the word on the light over them.
    for (const x of [L - 0.17, R + 0.17]) {
      const v = along(b, c, x, 0.06);
      kit.lathe(v, [[0.27, 0], [0.27, 0.25], [0.21, 0.32], [0.2, 1.42], [0.25, 1.44], [0.25, 1.52], [0.18, 1.56], [0.16, 3.2], [0.2, 3.26], [0.2, 3.34], [0.17, 3.36], [0.27, 3.72], [0.3, 3.8], [0.3, 3.86]], { sides: 12, skin: trim });
      kit.bar(q, x - 0.17, x + 0.17, 3.86, 4.98, 0.18, trim);
    }
    if (sign) {
      for (const [x0, x1] of [[L + 0.32, 2.35], [2.35, R - 0.32]]) {
        kit.bar(q, x0 + 0.02, x1 - 0.02, 0.2, 3.6, -deep + 0.07, "plain/brown", { under: false });
        kit.bar(q, x0 + 0.13, x1 - 0.13, 1.55, 3.3, -deep + 0.09, "plain/black");
        for (const z of [0.4, 0.95]) kit.bar(q, x0 + 0.13, x1 - 0.13, z, z + 0.4, -deep + 0.11, "plain/brown");
      }
      kit.bar(q, L, R, 3.6, 3.72, -deep + 0.16, trim);
      kit.bar(q, L + 0.32, R - 0.32, 3.72, 4.7, -deep + 0.05, "plain/black");
      kit.letters(sign, along(b, c, L + 0.4, -deep), along(b, c, R - 0.4, -deep), 4, 0.42, { ink: "cream", board: "black", out: 0.08 });
    }
    // The rounded upper corners of the opening.
    for (const s of [0, 1]) for (let i = 0; i < 4; i++) {
      const [g, h] = [i, i + 1].map((k) => (k * Math.PI) / 8), x = (w) => (s ? R - 0.45 + 0.45 * Math.sin(w) : L + 0.45 - 0.45 * Math.sin(w)), y = (w) => lintel - 0.45 + 0.45 * Math.cos(w);
      kit.quad(q(x(g), y(g), 0.01), q(x(h), y(h), 0.01), q(x(h), lintel, 0.01), q(x(g), lintel, 0.01), trim);
    }
  });
}

register("yesler-leary", (kit, record, plan) => {
  const [a, b, c, d, e] = outline(plan), mill = street(kit, a, b, MILL, -1), side = street(kit, c, d, FRONT, 1);
  const wall = strips(kit), iron = kit.facade({ on: "plain", paint: TRIM, trim: TRIM, bays: 1, lit: 0.35 });
  // The corner bay is an eight-sided tower. The wall over the door of the bank is a chord of it,
  // so that five faces and two halves stand free.
  const cut = span(b, c), out = angle(b, c) - 90, r = EIGHT / Math.cos(Math.PI / 8), middle = along(b, c, cut / 2 + 0.04, r * Math.sin(Math.PI / 8));
  const eight = (apothem, first = 0, n = 8) => Array.from({ length: n }, (_, i) => {
    const t = ((out - 112.5 + 45 * (i + first)) * Math.PI) / 180, q = apothem / Math.cos(Math.PI / 8);
    return [middle[0] + q * Math.cos(t), middle[1] + q * Math.sin(t)];
  });
  const tower = eight(EIGHT, 0, 6), path = around(mill, side, tower);
  const fronts = [mill, side];

  // The two upper floors. Light strips of wall, and dark iron where there are windows.
  const upper = (g, h, kind, n = 1) => {
    for (const k of [0, 1]) kit.wall(g, h, FLOORS[k + 1] - FLOORS[k], kind ? { ...iron, bays: 1, window: (k ? "ogee" : "shoulder") + kind, top: (k ? "ogee" : "shoulder") + kind } : wall, { from: FLOORS[k], relief: false });
  };
  for (const s of fronts) {
    const marks = [];
    for (const m of s.plan.bays) {
      const ring = s.bay(m);
      for (let i = 0; i < 3; i++) upper(ring[i], ring[i + 1], i === 1 ? "pair" : "one");
      kit.flat(ring, FLOORS[0] - 0.02, trim);
      // The hollow curve under the bay.
      const steps = [[0, FLOORS[0] - 0.35], [0.45, FLOORS[0] - 0.62], [0.85, FLOORS[0] - 1.05]].map(([q, z]) => ring.map((v, i) => { const foot = s.at(m + (i < 2 ? -s.way : s.way) * s.plan.base * (i % 3 ? 0.8 : 1)); return [v[0] + (foot[0] - v[0]) * q, v[1] + (foot[1] - v[1]) * q, z]; }));
      for (let k = 1; k < steps.length; k++) for (let i = 0; i < 3; i++) kit.quad(steps[k][i], steps[k][i + 1], steps[k - 1][i + 1], steps[k - 1][i], trim);
      marks.push([s.t(m) - s.plan.base, s.t(m) + s.plan.base, 0]);
    }
    for (const [m, n] of s.plan.groups) marks.push([s.t(m) - sizes(n) / 2, s.t(m) + sizes(n) / 2, n]);
    marks.sort((g, h) => g[0] - h[0]);
    let x = 0;
    for (const [x0, x1, n] of [...marks, [s.l, s.l, 0]]) {
      if (x0 - x > 0.05) upper(along(s.a, s.b, x), along(s.a, s.b, x0));
      if (n) upper(along(s.a, s.b, x0), along(s.a, s.b, x1), n === 3 ? "triple" : "pair");
      x = x1;
    }
  }
  upper(b, tower[0]);
  for (let i = 0; i < 5; i++) upper(tower[i], tower[i + 1], "one");
  upper(tower[5], c);
  kit.flat(tower, FLOORS[0] - 0.3, trim);

  // The ground floor. Mill Street has shops beside the corner, Front Street the windows of the
  // bank, then more shops.
  const glass = kit.facade({ on: "plain", paint: TRIM, trim: TRIM, bays: 1, first: FLOORS[0], ground: "shop", window: "none", lit: 0.6 }), bank = { ...iron, window: "bankpair", top: "bankpair", bays: 1 };
  const posts = [[], []];
  const row = (s, k, list) => {
    for (const [x0, x1, f] of list) {
      const [g, h] = [s.t(x0), s.t(x1)].sort((p, q) => p - q);
      if (f !== glass) kit.wall(along(s.a, s.b, g), along(s.a, s.b, h), FLOORS[0], f, { relief: false });
      else {
        const n = Math.max(1, Math.round((h - g) / 3.3));
        for (let i = 0; i < n; i++) {
          const [x, y] = [i, i + 1].map((j) => g + ((h - g) * j) / n);
          kit.wall(along(s.a, s.b, x), along(s.a, s.b, y), FLOORS[0], { ...glass, door: i % 2 ? 0 : 15 }, { relief: false });
          posts[k].push(x);
        }
        posts[k].push(h);
      }
    }
  };
  row(mill, 0, [[5.48, 6.9, wall], [6.9, 26.5, glass]]);
  row(side, 1, [[3.06, 4.95, wall], [4.95, 7.95, bank], [7.95, 10.3, wall], [10.3, 13.3, bank], [13.3, 17.7, wall], [17.7, 33, glass], [33, 33.58, wall]]);
  doorway(kit, b, c, record.sign ?? "BANK");

  // Walls at the back, and the roof.
  const rear = kit.facade({ on: "brick", paint: "brick", trim: "brick", window: "brick", storeys: 3, first: FLOORS[0], lit: 0.25 });
  kit.wall(d, e, TOP, { ...rear, bays: 0 });
  kit.wall(e, a, TOP, { ...rear, bays: 0 });

  // The three shelves that run round the building at the sill, the belt and the cornice.
  const turn = [...path, along(d, e, 1.4)];
  const shelf = (z, high, reach) => kit.band(turn, z - high, z, reach, trim, { closed: false });
  shelf(FLOORS[0], 0.17, 0.24);
  shelf(FLOORS[1], 0.17, 0.24);
  shelf(FLOORS[2], 0.18, 0.77);
  kit.band(turn, FLOORS[2], FLOORS[2] + 0.17, 0.63, trim, { closed: false, under: false, lift: 0.12 });
  kit.band(turn, FLOORS[2] - 0.42, FLOORS[2] - 0.18, 0.34, trim, { closed: false, top: false });
  // The curved roof of tin behind the cornice follows the bays.
  const low = [a, ...mill.plan.bays.flatMap(mill.bay), b, c, ...side.plan.bays.flatMap(side.bay), d];
  const slope = [[0.35, 15.38], [0.02, 15.82], [-0.35, 16.08], [-0.85, TOP]].map(([o, z]) => grow(low, o, false).map((v) => [...v, z]));
  for (let k = 1; k < slope.length; k++) for (let i = 0; i + 1 < low.length; i++) kit.quad(slope[k - 1][i], slope[k - 1][i + 1], slope[k][i + 1], slope[k][i], TIN);
  const edge = slope[3].map((v) => v.slice(0, 2)), n = edge.length;
  kit.flat([...edge, along(d, e, span(d, e) - 0.2), e], TOP, "tarroof/tar");
  for (const [g, h, k] of [[slope, d, n - 1], [slope, a, 0]]) kit.plane([[...h, 15.3], ...g.map((s) => s[k])], trim);

  // Chimneys, with a hood of four small arches.
  for (const s of fronts) for (const x of s.plan.chimneys) kit.at({ at: s.at(x, -0.55), turn: angle(s.a, s.b) }, () => {
    kit.box([-0.4, -0.3, 15.3], [0.4, 0.3, 17.35], "plain/cream");
    kit.box([-0.62, -0.46, 17.35], [0.62, 0.46, 17.52], trim, { under: true });
    kit.box([-0.5, -0.36, 17.52], [0.5, 0.36, 18.02], trim);
    kit.hip([-0.5, -0.36, 0.5, 0.36], 18.02, 0.12, { over: 0.1, skin: trim, trim: TRIM, deep: 0.05 });
    kit.fine(() => {
      kit.pediment([-0.56, -0.44], [0.56, -0.44], 17.5, 0.34, { skin: TRIM, out: 0.08, curved: true });
      kit.pediment([0.56, 0.44], [-0.56, 0.44], 17.5, 0.34, { skin: TRIM, out: 0.08, curved: true });
    });
  });

  // The lantern goes on up from the corner bay, and the spire stands on it.
  const lamp = eight(EIGHT), foot = 15.25, eave = 18.16;
  kit.walls(lamp, eave - foot - 0.3, { ...iron, window: "lantern", top: "lantern" }, { from: foot, relief: false });
  kit.band(lamp, foot, foot + 0.42, 0.1, trim);
  kit.band(lamp, eave - 0.17, eave, 0.33, trim);
  kit.band(lamp, eave - 0.42, eave - 0.17, 0.12, trim, { top: false });
  const first = Math.PI / 180, spin = (-90 - (out - 112.5)) * first;
  const bell = [[1.72, eave], [1.64, 19.1], [1.53, 20], [1.32, 20.95], [1.05, 21.9], [0.65, 22.85], [0.45, 23.25]];
  kit.lathe(middle, bell, { sides: 8, skin: TIN, turn: spin });
  kit.lathe(middle, [[0.5, 23.22], [0.5, 23.36], [0.37, 23.42], [0.37, 24.2], [0.42, 24.26], [0.62, 24.56], [0.6, 24.68], [0.38, 24.84], [0.17, 25.15], [0.11, 25.45], [0.2, 25.62], [0.2, 25.72], [0.06, 26]], { sides: 8, skin: trim, turn: spin });

  // The raised walk with its wall of rough stone. Mill Street lies more than a metre lower, and
  // Front Street climbs until it is level with it.
  const reach = 3.3, last = 16.5, rim = grow([a, b, c, side.at(last)], reach, false), kerb = [a, b, c, side.at(last)];
  for (let i = 0; i < 3; i++) {
    kit.quad([...rim[i], -0.07], [...rim[i + 1], -0.07], [...kerb[i + 1], -0.07], [...kerb[i], -0.07], "deck/plank");
    kit.wall(rim[i], rim[i + 1], -0.07, kit.facade({ on: "ashlar", paint: "granite", bays: 0 }), { from: 0, relief: false });
  }
  kit.wall(a, rim[0], -0.07, kit.facade({ on: "ashlar", paint: "granite", bays: 0 }), { relief: false });
  // One walks round it, not through its wall.
  const [w0, w1] = [along(a, b, 0, reach), along(a, b, mill.l + 0.8, 0)];
  kit.solid(w0[0], w0[1], w1[0], w1[1]);
  for (let x = 0.5; x < 13; x += 1.6) {
    const m = side.at(x, reach / 2);
    kit.solid(m[0] - 1.15, m[1] - 1.15, m[0] + 1.15, m[1] + 1.15);
  }

  kit.fine(() => {
    const beside = (i) => i >= 9 && i <= 14;
    // Under the shelves: teeth, a frieze, and the brackets of the main cornice.
    blocks(kit, turn, 5.32, 5.5, 0.13, 0.34, 0, 0.17);
    blocks(kit, turn, 9.76, 9.96, 0.15, 0.32, 0, 0.18);
    blocks(kit, turn, 14.08, 14.28, 0.1, 0.24, 0, 0.17);
    blocks(kit, turn, 14.55, 14.94, 0.24, 0.98, 0.1, 0.68);
    blocks(kit, turn, 14.8, 14.94, 0.2, 0.49, 0.1, 0.52);
    for (const [z0, z1, o] of [[4.98, 5.3, 0.1], [5.3, 5.34, 0.13], [9.36, 9.46, 0.13], [13.86, 14.06, 0.11], [14.28, 14.38, 0.19], [14.38, 14.7, 0.07]]) kit.band(turn, z0, z1, o, trim, { closed: false });
    blocks(kit, turn, 14.42, 14.68, 0.62, 0.98, 0.05, 0.11);

    for (const s of fronts) {
      for (const m of s.plan.bays) {
        const ring = s.bay(m);
        for (let i = 0; i < 3; i++) {
          const l = span(ring[i], ring[i + 1]);
          group(kit, ring[i], ring[i + 1], 0, l, i === 1 ? 2 : 1, i === 1 ? WIDE[1] : 0.68, i === 1 ? WIDE[0] : 1.3, false);
        }
        // Columns on every arris of the bay, with a second one where it leaves the wall.
        const posts = grow(ring, 0.05, false);
        OPEN.forEach(([z0], k) => {
          const head = k ? 13.95 : 9.35;
          for (const v of [...posts.slice(1, 3), along(ring[0], ring[1], 0.32, 0.05), along(ring[3], ring[2], 0.32, -0.05)]) {
            colonette(kit, v, z0 - 0.02, head, 0.105);
            kit.lathe(v, [[0.2, FLOORS[k] + 0.1], [0.2, z0 - 0.05]], { sides: 8, skin: trim });
          }
          for (const x of [0.02, 2 * s.plan.base - 0.02]) colonette(kit, along(ring[0], ring[3], x, 0.1), z0 - 0.02, head, 0.07);
        });
        crown(kit, ring[1], ring[2], FLOORS[2] + 0.2, 1.75, 0.68, 0.5, 0.75);
        crown(kit, ring[1], ring[2], FLOORS[1] + 0.02, 1.9, 0.62, 0.1, 0);
      }
      for (const [m, n] of s.plan.groups) {
        const x = s.t(m), w = sizes(n) / 2;
        group(kit, s.a, s.b, x - w, x + w, n, WIDE[1], WIDE[0]);
        kit.pediment(along(s.a, s.b, x - 1.05, 0.55), along(s.a, s.b, x + 1.05, 0.55), FLOORS[2] + 0.25, 0.85, { skin: TRIM, out: 0.12 });
      }
    }
    // The corner bay. The face over the door has the pediment with the head.
    for (let i = 0; i < 5; i++) group(kit, tower[i], tower[i + 1], 0, span(tower[i], tower[i + 1]), 1, 0.62, 1.2, false);
    for (const v of eight(EIGHT + 0.05, 0, 6)) OPEN.forEach(([z0], k) => {
      colonette(kit, v, z0 - 0.02, k ? 13.95 : 9.35, 0.105);
      kit.lathe(v, [[0.19, FLOORS[k] + 0.1], [0.19, z0 - 0.05]], { sides: 8, skin: trim });
    });
    crown(kit, tower[2], tower[3], FLOORS[1] + 0.02, 1.2, 0.62, 0.1, 0);
    kit.lathe(along(tower[2], tower[3], span(tower[2], tower[3]) / 2, 0.3), [[0.05, 10.35], [0.13, 10.5], [0.13, 10.66], [0, 10.78]], { sides: 7, skin: trim });
    for (let i = 0; i < 5; i++) crown(kit, tower[i], tower[i + 1], FLOORS[2] + 0.2, 1.2, 0.5, 0.45, 0.72);

    // Pilasters fold round both corners of the cut, and close the two ends.
    const flat = [[b, c, 0.02, 0.36], [b, c, cut - 0.44, cut - 0.02], [a, b, mill.l - 0.46, mill.l - 0.04], [c, d, 0.02, 0.32], [c, d, side.l - 0.62, side.l - 0.04], [a, b, 0.1, 0.62]];
    for (const [g, h, x0, x1] of flat) {
      pilaster(kit, g, h, x0, x1, 5.75, 9.4, { leaves: 2 });
      pilaster(kit, g, h, x0, x1, 10.2, 13.9, { leaves: 2 });
      if (g !== b) lowPilaster(kit, g, h, x0, x1);
    }
    kit.pediment(along(a, b, mill.l - 0.8, 0.1), along(a, b, mill.l + 0.1, 0.1), FLOORS[0], 0.32, { skin: TRIM, out: 0.12 });

    // The spire: ribs with studs, a round gable and an urn over each face of the lantern.
    const eaves = eight(EIGHT + 0.12);
    for (let i = 0; i < 8; i++) {
      const g = lamp[i], h = lamp[(i + 1) % 8];
      crown(kit, g, h, eave, 0.92, 0.38, 0.14, 0.52);
      hood(kit, kit.onWall(g, h), span(g, h) / 2, foot + 0.62, foot + 2.12, 0.66, true);
      kit.box([eaves[i][0] - 0.1, eaves[i][1] - 0.1, foot + 0.4], [eaves[i][0] + 0.1, eaves[i][1] + 0.1, eave - 0.2], trim);
      const t = (out - 112.5 + 45 * i) * first, on = (w, z, o = 0.02) => [middle[0] + (w + o) * Math.cos(t), middle[1] + (w + o) * Math.sin(t), z];
      for (let k = 1; k < bell.length; k++) {
        const [[r0, z0], [r1, z1]] = [bell[k - 1], bell[k]];
        kit.beam(on(r0, z0), on(r1, z1), 0.09, 0.08, trim, { ends: false });
        for (let j = 0; j < 4; j++) {
          const m = on(r0 + ((r1 - r0) * (j + 0.5)) / 4, z0 + ((z1 - z0) * (j + 0.5)) / 4, 0.07);
          kit.box([m[0] - 0.045, m[1] - 0.045, m[2] - 0.045], [m[0] + 0.045, m[1] + 0.045, m[2] + 0.045], trim);
        }
      }
    }
    // The vane: four letters, a ball, an arrow and a star. North on the plan is 57.5° from u.
    kit.post(middle, 25.9, 29.5, 0.06, "plain/iron");
    kit.lathe(middle, Array.from({ length: 7 }, (_, i) => [0.2 * Math.sin((i * Math.PI) / 6), 27.59 - 0.2 * Math.cos((i * Math.PI) / 6)]), { sides: 10, skin: "plain/gold" });
    const north = 57.5 - (plan.q.turn * 180) / Math.PI;
    ["N", "W", "S", "E"].forEach((letter, i) => {
      const t = (north + 90 * i) * first, on = (w, z) => [middle[0] + w * Math.cos(t), middle[1] + w * Math.sin(t), z];
      kit.beam(on(0, 26.85), on(0.62, 26.85), 0.035, 0.035, "plain/iron");
      kit.beam(on(0, 26.45), on(0.4, 26.85), 0.03, 0.03, "plain/iron");
      kit.beam(on(0, 27.25), on(0.4, 26.85), 0.03, 0.03, "plain/iron");
      // A letter of three or four strokes, in the plane of its arm.
      const strokes = { N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]], E: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.8, 0.5], [0, 0, 1, 0]], S: [[0, 0, 1, 0], [1, 0, 1, 0.5], [1, 0.5, 0, 0.5], [0, 0.5, 0, 1], [0, 1, 1, 1]], W: [[0, 1, 0.25, 0], [0.25, 0, 0.5, 0.7], [0.5, 0.7, 0.75, 0], [0.75, 0, 1, 1]] }[letter];
      for (const [x0, y0, x1, y1] of strokes) kit.beam(on(0.64 + x0 * 0.3, 26.65 + y0 * 0.4), on(0.64 + x1 * 0.3, 26.65 + y1 * 0.4), 0.05, 0.06, "plain/iron");
    });
    const wind = (z, w) => [middle[0] + w * Math.cos(0.5), middle[1] + w * Math.sin(0.5), z];
    kit.beam(wind(28.5, -1), wind(28.5, 0.95), 0.05, 0.12, "plain/iron");
    kit.plane([wind(28.32, 0.8), wind(28.5, 1.15), wind(28.68, 0.8)], "plain/iron");
    for (const s of [-1, 1]) kit.beam(wind(28.5 + 0.14 * s, -0.95), wind(28.5 + 0.1 * s, 0.4), 0.04, 0.05, "plain/iron");
    for (let i = 0; i < 4; i++) kit.beam(wind(29.58 - 0.17 * Math.sin((i * Math.PI) / 4), -0.17 * Math.cos((i * Math.PI) / 4)), wind(29.58 + 0.17 * Math.sin((i * Math.PI) / 4), 0.17 * Math.cos((i * Math.PI) / 4)), 0.04, 0.04, "plain/iron");

    // Iron cresting on the edge of the roof, and the flagstaff.
    kit.band(edge, TOP - 0.06, TOP + 0.09, 0.09, trim, { closed: false });
    for (let i = 0; i + 1 < n; i++) if (span(edge[i], edge[i + 1]) > 0.4 && !beside(i)) kit.rail(edge[i], edge[i + 1], TOP + 0.08, { high: 0.95, pattern: "cresting", skin: "iron" });
    for (const s of fronts) {
      const [g, h] = s === mill ? [mill.at(MILL.bays[1] - MILL.base - 0.4, -0.85), mill.at(MILL.from + 1.2, -0.85)] : [side.at(FRONT.from + 1.6, -0.85), side.at(FRONT.bays[0] - FRONT.base - 0.4, -0.85)];
      kit.rail(g, h, TOP + 0.08, { high: 0.95, pattern: "cresting", skin: "iron" });
    }
    kit.cylinder(side.at(19, -1.4), TOP, 26.4, 0.09, 0.05, { sides: 6, skin: "plain/white" });
    kit.lathe(side.at(19, -1.4), [[0.05, 26.35], [0.13, 26.45], [0.13, 26.55], [0, 26.65]], { sides: 8, skin: "plain/gold" });

    // Between the shops iron columns, and the frames of the arched windows of the bank.
    for (const [s, k] of [[mill, 0], [side, 1]]) for (const x of posts[k]) {
      const v = along(s.a, s.b, Math.min(s.l - 0.15, Math.max(0.15, x)), 0.08);
      kit.lathe(v, [[0.2, 0], [0.2, 0.3], [0.15, 0.36], [0.15, 1.4], [0.19, 1.45], [0.13, 1.55], [0.12, 3.25], [0.23, 3.7], [0.23, 3.82], [0.13, 3.84], [0.13, 5]], { sides: 8, skin: trim });
    }
    for (const x of [6.45, 11.8]) {
      const p = side.p, m = side.t(x);
      for (const s of [-1, 1]) hood(kit, p, m + s * 0.66, 0.95, 4.65, 0.72, true);
      for (const s of [-1.32, 0, 1.32]) {
        kit.lathe(p(m + s, 0, 0.1).slice(0, 2), [[0.17, 0], [0.17, 0.9], [0.1, 0.95], [0.1, 3.2], [0.18, 3.6], [0.18, 3.7], [0.1, 3.75], [0.1, 4.95]], { sides: 8, skin: trim });
      }
      kit.bar(p, m - 1.45, m + 1.45, 0, 0.9, 0.08, trim);
    }

    // The rail of the walk: one board on posts, in EB, DU, DV, DW and DX, some 0.55 m high. EC is without it.
    const line = grow([a, b, c, side.at(6)], reach - 0.12, false);
    kit.during(1884.6, 1888.3, () => { for (let i = 0; i < 3; i++) {
      const l = span(line[i], line[i + 1]), m = Math.max(1, Math.round(l / 2.6));
      kit.beam([...line[i], 0.45], [...line[i + 1], 0.45], 0.09, 0.2, "plain/weathered");
      for (let k = 0; k <= m; k++) kit.post(along(line[i], line[i + 1], (k * l) / m), -1, 0.5, 0.16, "plain/weathered");
    } });
  });

  // The boards of F. C. Young hung on the wall of the walk in DU and DV, the awnings of the
  // jeweler are those of DV and DX. When they came and went is a guess.
  kit.during(1885, 1887.1, () => kit.fine(() => {
    const [g, h] = [rim[1], rim[2]], l = span(g, h) - 1.35, at = (s) => along(g, h, l - 1.24 * l * (1 - s), 0.05);
    const say = (text, s0, s1, z, high, ink, board, font = 0) => kit.letters(text, at(s0), at(s1), z, high, { ink, board, font, out: 0.07 });
    say("MEN'S FURNISHING GOODS,", 0, 0.26, -0.16, 0.46, "white", "black");
    say("VALISES, UMBRELLAS &C.", 0, 0.26, -0.62, 0.46, "white", "black");
    say("F.C. YOUNG & CO.", 0.26, 0.73, -0.36, 0.66, "black", "white", 1);
    say("816 FRONT ST.", 0.26, 0.73, -0.62, 0.26, "black", "white");
    say("LATEST STYLES &", 0.73, 1, -0.16, 0.46, "white", "black");
    say("FINEST GOODS.", 0.73, 1, -0.62, 0.46, "white", "black");
    say("NOVELTIES IN NECKWEAR. SHIRTS & UNDERWEAR. ARRIVING DAILY.", 0, 1, -1, 0.38, "white", "black");
  }));
  // DZ has the awnings on the day before the fire. In EC they are rolled up.
  // In DX the two meet, and the first begins 60 cm farther from the corner.
  const later = [[4.6, 9.85], [10.75, 14.8]];
  for (const [from, to, cloths] of [[1884.6, 1885, [[10.3, 14.85]]], [1885, 1888.3, [[5.2, 10.3], [10.3, 14.85]]], [1888.3, 1889.28, later], [1889.35, 1890, later]]) kit.during(from, to, () => {
    const p = kit.onWall(a, b);
    for (const [x0, x1] of cloths) {
      awning(kit, a, b, x0, x1, 5.1, { out: 2.65, drop: 3, skin: "plain/canvas" });
      kit.fine(() => { for (const x of [x0, x1]) for (const way of [0, 1]) { const k = [p(x, 5.1, 0.1), p(x, 2.1, 0.1), p(x, 2.1, 2.65)]; kit.plane(way ? k.reverse() : k, "plain/canvas"); } });
    }
  });
  kit.during(1885, 1888.3, () => {
    kit.fine(() => {
      // The lettering and the watch painted on the slope of the first awning, as DX has them.
      const p = kit.onWall(a, b), long = Math.hypot(3, 2.55), slope = Object.create(kit);
      const lie = (x, s, o) => p(x, 5.1 - 3 * s + (o * 2.55) / long, 0.1 + 2.55 * s + (o * 3) / long);
      const write = (text, x0, x1, s, high) => {
        slope.onWall = () => (x, y, o) => lie(x0 + x, s - y / long, o);
        slope.letters(text, along(a, b, x0), along(a, b, x1), 0, high, { ink: "black", board: "canvas", out: 0.03 });
      };
      write("CHAS. NAHER", 5.45, 9.7, 0.44, 0.5);
      write("WATCHMAKER & JEWELER.", 5.4, 9.9, 0.86, 0.36);
      const ring = (r, o, skin) => kit.plane(Array.from({ length: 20 }, (_, i) => lie(7.5 + r * Math.cos((i * Math.PI) / 10), 0.6 - (r * Math.sin((i * Math.PI) / 10)) / long, o)), skin);
      ring(0.42, 0.03, "plain/black");
      ring(0.36, 0.045, "plain/cream");
      ring(0.24, 0.06, "plain/weathered");
      ring(0.21, 0.075, "plain/cream");
      kit.bar(p, 2.2, 3.9, 5.76, 6.1, 1.5, "plain/black");
      kit.letters("DENTIST.", along(a, b, 2.2), along(a, b, 3.9), 5.79, 0.28, { ink: "cream", board: "black", out: 1.52 });
      // The cloth of the window beside it is gathered up, and hangs down at both ends.
      const cloth = (points) => { for (const way of [0, 1]) kit.plane((way ? [...points].reverse() : points).map(([x, y]) => p(x, y, 0.4)), "plain/canvas"); };
      cloth([[0.5, 4.75], [4.85, 4.75], [4.85, 5.1], [0.5, 5.1]]);
      cloth([[0.5, 2.9], [1.15, 4.75], [0.5, 4.75]]);
      cloth([[4.1, 2.75], [4.5, 2.6], [4.85, 4.75], [3.9, 4.75]]);
      cloth([[1.6, 4.75], [2.6, 4.45], [3.9, 4.4], [4.0, 4.75]]);
    });
  });
});

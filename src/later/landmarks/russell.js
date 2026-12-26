// The Russell at Third and Cherry, a lodging house of 1888, later the St. Elmo Hotel.
//
// Its front on Third is measured on a photograph by Asahel Curtis of 1901, with the camera of
// seattle/fits/fit_russell.py, to about 0.1 m along the front and 0.2 m in height. The cornice,
// the rail over it and the pale paint are from a view up Cherry Street of 1 July 1889. The
// windows of the south wall are those of photograph CV. Guessed: the windows on Cherry, the
// back, the colours, the steps to the middle door and where the name stood.
// docs/research/russell.md has the pictures and the numbers.
//
// z = 0 is the walk on Third. Cherry climbs, so the ground floor goes into the hill.
import { register } from "./index.js";
import { Front } from "./street-front.js";

const PALE = "clapboard/white", TRIM = "plain/white", DARK = "plain/brown", BRICK = "brick/brick", BASE = "ashlar/weathered";
// Heights over the walk: the wall above the shops, sills and heads of three floors, belts, cornice.
const FLOOR = 5.35, ROWS = [[6.1, 8.44], [10.05, 11.82], [13.35, 15.13]], BELTS = [[5.95, 6.1, 0.14], [9.0, 9.22, 0.3], [9.9, 10.05, 0.14], [13.2, 13.35, 0.14], [15.28, 15.4, 0.08], [15.86, 15.96, 0.08]];
const CORNICE = 16.2, TOP = 17.15;
// The bay round the corner: how far its faces to the streets stand out, and where they begin and end.
const OUT = 0.74, B0 = 0.16, B1 = 1.6, WALL = 2.4, CUT = 1.9;

register("russell", (kit, record, plan) => {
  const { w, d } = plan.q, P = (u, v) => [u - w / 2, v - d / 2];
  const [sw, se, ne] = [P(w, 0), P(w, d), P(0, d)];
  const bay = [P(0, WALL), P(-OUT, B1), P(-OUT, B0), P(B0, -OUT), P(B1, -OUT), P(WALL, 0)];
  const street = [ne, ...bay, sw], ring = [...bay, sw, se, ne];
  const smooth = kit.facade({ on: "clapboard", paint: "white", trim: "white", bays: 0 });
  const wall = (a, b, from, high = CORNICE + 0.1) => {
    kit.wall(a, b, high - from, smooth, { from, foot: 0, relief: false });
    return new Front(kit, a, b, { levels: [from, high], skin: PALE, stone: TRIM, wood: "brown" });
  };
  // A window on the wall with boards round it. bar is the height of a transom.
  const sash = (f, x0, x1, y0, y1, { n = 1, bar, post = 0.14 } = {}) => {
    const one = (x1 - x0 - (n - 1) * post) / n, foot = bar ?? y1;
    for (let i = 0; i < n; i++) f.glass(x0 + i * (one + post) + one / 2, y0, one, foot - y0, { out: 0.03, lit: 0.3 });
    if (bar) f.glass((x0 + x1) / 2, bar + 0.08, x1 - x0, y1 - bar - 0.08, { out: 0.03, up: 1, lit: 0.3 });
    kit.fine(() => {
      for (const [l, r] of [[x0 - 0.15, x0], [x1, x1 + 0.15]]) f.bar(l, r, y0, y1 + 0.13, 0.07, TRIM, { under: false });
      for (let i = 1; i < n; i++) f.bar(x0 + i * (one + post) - post, x0 + i * (one + post), y0, foot, 0.07, TRIM, { top: false, under: false });
      if (bar) f.bar(x0, x1, bar, bar + 0.08, 0.07, TRIM, { ends: false });
      f.bar(x0, x1, y1, y1 + 0.13, 0.07, TRIM, { ends: false });
    });
  };

  // ---- The three upper floors on Third: single windows left and right of a pair between pilasters.
  const f = wall(P(WALL, 0), sw, FLOOR), x = (u) => u - WALL;
  const singles = [[2.97, 3.71], [4.65, 5.37], [8.91, 9.63], [10.53, 11.25]], pair = [6.58, 7.67];
  ROWS.forEach(([y0, y1], k) => {
    const bar = k ? undefined : 7.93;
    for (const [a, b] of singles) sash(f, x(a), x(b), y0, y1, { bar });
    sash(f, x(pair[0]), x(pair[1]), y0, y1, { n: 2, bar, post: 0.2 });
    kit.fine(() => {
      // Panels: over the windows of the second and the fourth floor, and under those of the fourth.
      if (k !== 1) for (const [a, b] of [...singles, pair]) f.bar(x(a) - 0.15, x(b) + 0.15, y1 + 0.3, y1 + 0.62, 0.05, TRIM);
      if (k === 2) for (const [a, b] of [...singles, pair]) f.bar(x(a) - 0.15, x(b) + 0.15, 12.78, 13.12, 0.04, TRIM);
    });
  });
  // Small gables over the windows of the third floor, a flat hood over the pair.
  for (const [a, b] of singles) {
    const m = x((a + b) / 2);
    f.bar(m - 0.62, m + 0.62, 11.98, 12.12, 0.12, TRIM);
    kit.fine(() => kit.pediment(f.at(m - 0.7), f.at(m + 0.7), 12.12, 0.36, { out: 0.26, skin: "white", trim: "white" }));
  }
  f.bar(x(6.3), x(7.95), 11.98, 12.1, 0.12, TRIM);
  f.bar(x(6.2), x(8.05), 12.1, 12.42, 0.26, TRIM);
  for (const [a, b] of [[5.89, 6.33], [8.02, 8.46], [11.8, w]]) f.bar(x(a), x(b), FLOOR, CORNICE, 0.12, TRIM, { top: false });

  // ---- The bay, one window to a face on each floor.
  for (let i = 0; i < 5; i++) {
    const g = wall(bay[i], bay[i + 1], 5.05), m = g.l / 2, half = i === 1 || i === 3 ? 0.36 : 0.33;
    ROWS.forEach(([y0, y1], k) => sash(g, m - half, m + half, y0, y1, { bar: k ? undefined : 7.93 }));
    kit.fine(() => {
      g.bar(m - half, m + half, 15.45, 15.78, 0.04, TRIM);
      g.bar(m - half, m + half, 12.78, 13.12, 0.04, TRIM);
    });
  }
  // Its underside goes in to the cut corner in two steps, the hood of its third floor goes round.
  const cut = [P(0, CUT), P(CUT, 0)];
  kit.flat([...bay, P(1.6, 1.6)].reverse(), 5.05, DARK);
  kit.band(bay, 5.05, 5.3, 0.12, TRIM, { closed: false });
  kit.band(bay, 12.02, 12.42, 0.26, TRIM, { closed: false, lift: 0.3 });

  // ---- Cherry Street, where only the belts and the cornice can be made out.
  const c = wall(ne, P(0, WALL), FLOOR), long = c.l;
  ROWS.forEach(([y0, y1], k) => {
    for (const s of [1.1, 4.3, 7.8, 11.3, 14.8]) if (k || s > 3) sash(c, s - 0.37, s + 0.37, y0, y1, { bar: k ? undefined : 7.93 });
  });
  c.bar(0, 0.4, FLOOR, CORNICE, 0.12, TRIM, { top: false });
  // Belts and the cornice go along both streets and round the bay.
  for (const [y0, y1, out] of BELTS) kit.band(street, y0, y1, out, TRIM, { closed: false });
  kit.cornice(street, CORNICE, { high: TOP - CORNICE, out: 0.7, skin: "white", every: 1.15, closed: false });

  // ---- The south wall and the back: plain boards and a gutter.
  const s = wall(sw, se, 0, TOP - 0.15), b = wall(se, ne, 0, TOP - 0.15);
  for (const [y0, y1] of ROWS) {
    for (const at of [2.0, 6.9, 10.9, 14.6, 16.1]) sash(s, at - 0.36, at + 0.36, y0, y1);
    for (const at of [2.2, 6.1, 10]) sash(b, at - 0.36, at + 0.36, y0, y1);
  }
  // Both reach down to the ground, which rises along them.
  for (const [p, q] of [[sw, se], [se, ne]]) kit.wall(p, q, 0.01, smooth, { relief: false });
  kit.band([sw, se, ne], TOP - 0.3, TOP, 0.28, TRIM, { closed: false });
  kit.flat(ring, TOP - 0.05, "tarroof/tar");

  // ---- The ground floor: brick piers on a base of stone, two shop windows, a door between.
  const g = new Front(kit, P(0, 0), sw, { levels: [0, FLOOR], skin: BRICK, stone: TRIM, wood: "brown", foot: BASE }), deep = 0.3;
  const back = (u0, u1, y0, y1) => {
    kit.quad(g.p(u0, y0, 0), g.p(u0, y0, -deep), g.p(u0, y1, -deep), g.p(u0, y1, 0), DARK);
    kit.quad(g.p(u1, y0, -deep), g.p(u1, y0, 0), g.p(u1, y1, 0), g.p(u1, y1, -deep), DARK);
    kit.quad(g.p(u0, y0, 0), g.p(u1, y0, 0), g.p(u1, y0, -deep), g.p(u0, y0, -deep), DARK);
    kit.quad(g.p(u0, y1, -deep), g.p(u1, y1, -deep), g.p(u1, y1, 0), g.p(u0, y1, 0), DARK);
  };
  for (const [u0, u1] of [[CUT, 2.46], [5.89, 6.33], [8.02, 8.46], [11.8, w]]) {
    g.rect(u0, u1, 0, 1.54, BASE);
    g.rect(u0, u1, 1.54, 4.84, BRICK);
    kit.fine(() => {
      g.bar(u0 - 0.02, u1 + 0.02, 1.5, 1.6, 0.05, TRIM);
      g.bar(u0 - 0.04, u1 + 0.04, 3.75, 4.08, 0.07, TRIM);
      g.bar(u0 - 0.06, u1 + 0.06, 4.55, 4.84, 0.12, TRIM);
    });
  }
  for (const [u0, u1] of [[2.46, 5.89], [8.46, 11.8]]) {
    g.rect(u0, u1, 0, 0.77, BASE);
    back(u0, u1, 0.77, 4.84);
    g.rect(u0, u1, 0.77, 1.54, DARK, -deep + 0.06);
    const m = (u0 + u1) / 2, l = u1 - u0;
    g.glass(m, 1.54, l, 2.5, { across: 3, up: 2, out: -deep, lit: 0.6 });
    g.glass(m, 4.04, l, 0.8, { across: 3, up: 1, out: -deep, lit: 0.6 });
    kit.fine(() => {
      for (const y of [1.48, 3.98]) g.bar(u0, u1, y, y + 0.12, -deep + 0.1, DARK, { ends: false });
      for (const at of [u0 + l / 3, u1 - l / 3]) g.bar(at - 0.09, at + 0.09, 1.54, 4.84, -deep + 0.09, DARK, { top: false, under: false });
      g.bar(u0, u1, 0.72, 0.82, 0.05, TRIM);
    });
  }
  // The middle door, under a hood on brackets with a ball at each end.
  const [d0, d1] = [6.33, 8.02], mid = (d0 + d1) / 2;
  g.rect(d0, d1, 0, 0.9, BASE);
  back(d0, d1, 0.9, 4.84);
  g.rect(d0, d1, 0.9, 1.75, DARK, -deep);
  g.glass(mid, 1.75, 1.35, 2.05, { across: 2, up: 1, out: -deep + 0.01, lit: 0.7 });
  g.rect(d0, d1, 1.75, 4.84, DARK, -deep - 0.02);
  g.glass(mid, 3.95, 1.35, 0.72, { head: 2, across: 1, up: 1, out: -deep + 0.01, lit: 0.7 });
  g.rect(CUT, w, 4.84, FLOOR, TRIM);
  g.bar(5.8, 8.55, 5.1, 5.35, 0.7, TRIM);
  g.bar(5.7, 8.65, 5.35, 5.6, 0.9, TRIM);
  g.bar(5.9, 8.45, 5.6, 6.0, 0.75, TRIM);
  for (const u of [6.11, 8.24]) {
    kit.fine(() => {
      kit.bar(g.p, u - 0.19, u + 0.19, 4.35, 5.1, 0.55, TRIM);
      kit.lathe(g.at(u, 0.55), [[0.2, 6.0], [0.2, 6.1], [0.12, 6.15], [0.21, 6.3], [0.18, 6.45], [0, 6.52]], { sides: 8, skin: TRIM });
    });
  }
  kit.fine(() => {
    g.bar(mid - 0.05, mid + 0.05, 0.9, 3.8, -deep + 0.06, DARK, { top: false, under: false });
    g.bar(d0, d1, 3.8, 3.95, -deep + 0.09, DARK, { ends: false });
    g.bar(CUT, 5.7, 5.12, 5.35, 0.25, TRIM);
    g.bar(8.65, w + 0.1, 5.12, 5.35, 0.25, TRIM);
  });
  kit.steps(g.at(mid), [0, -1], { wide: 1.6, top: 0.9 });
  kit.letters("THE RUSSELL", g.at(6.0), g.at(8.35), 5.65, 0.3, { ink: "black", board: "white", out: 0.77 });

  // ---- The cut corner below the bay: a door over a few steps, in a frame of brick.
  const k = new Front(kit, ...cut, { levels: [0, FLOOR], skin: BRICK, stone: TRIM, wood: "brown", foot: BASE }), half = k.l / 2;
  for (const [a, e] of [[0, half - 0.75], [half + 0.75, k.l]]) {
    k.rect(a, e, 0, 1.54, BASE);
    k.rect(a, e, 1.54, FLOOR, BRICK);
  }
  k.rect(half - 0.75, half + 0.75, 0, 0.9, BASE);
  k.hole(half, 0.9, 1.5, 3.5, { head: 2, deep: 0.5 }, DARK);
  k.doorway(half, 0.9, 1.5, 3.5, { head: 2, deep: 0, back: 0.5 });
  // The wall over its arch.
  for (let i = 0; i < 8; i++) {
    const at = (j) => { const t = Math.PI - (j * Math.PI) / 8; return [half + 0.75 * Math.cos(t), 3.65 + 0.75 * Math.sin(t)]; }, [p, q] = [at(i), at(i + 1)];
    k.poly([p, q, [q[0], FLOOR], [p[0], FLOOR]]);
  }
  kit.steps(k.at(half), [-1, -1], { wide: 1.7, top: 0.9 });
  // Under the boards of Cherry a wall of brick goes into the hill.
  const n = new Front(kit, ne, P(0, CUT), { levels: [0, FLOOR], skin: BRICK, stone: TRIM, foot: BASE });
  n.rect(0, n.l, 0, FLOOR, BRICK);
  // Where the street has climbed to the second floor, a door of its own to the stairs of the map.
  c.bar(0.4, 1.8, 6.1, 8.75, 0.06, TRIM);
  c.glass(1.1, 6.2, 1.0, 2.3, { across: 2, up: 1, out: 0.08, lit: 0.6 });

  // ---- On the cornice: a low gable over the pair, a rail with posts, higher in the middle.
  kit.fine(() => kit.pediment(g.at(5.95, 0.5), g.at(8.4, 0.5), TOP, 0.5, { out: 0.2, skin: "white", trim: "white" }));
  const rail = [P(0.1, WALL + 0.1), ...bay.slice(1, 5).map(([u, v]) => [u + 0.1, v + 0.1]), P(2.04, 0.25)], line = (p, q, z) => kit.beam([...p, z], [...q, z], 0.09, 0.09, DARK);
  for (let i = 1; i < rail.length; i++) line(rail[i - 1], rail[i], 17.62);
  line(P(2.04, 0.25), P(5.95, 0.25), 17.62);
  line(P(8.4, 0.25), P(w - 0.4, 0.25), 17.62);
  for (const z of [17.9, 18.45]) line(P(6.11, 0.25), P(8.24, 0.25), z);
  for (const [u, high] of [[2.04, 18.1], [6.11, 18.6], [8.24, 18.6], [w - 0.4, 17.75]]) {
    kit.post(P(u, 0.25), TOP - 0.05, high, 0.2, DARK);
    kit.fine(() => kit.lathe(P(u, 0.25), [[0.14, high], [0.15, high + 0.06], [0.06, high + 0.12], [0.1, high + 0.2], [0, high + 0.3]], { sides: 8, skin: DARK }));
  }
  kit.fine(() => {
    for (let i = 0; i < rail.length - 1; i++) kit.post(rail[i], TOP - 0.05, 17.6, 0.08, DARK);
  });

  // ---- What the map of 1893 has between the house and the next, and CV has not.
  kit.during(1890.2, 1915, () => {
    const boards = kit.facade({ on: "boards", paint: "white", bays: 0, foot: "boards" }), shed = kit.facade({ on: "boards", paint: "white", window: "cottage", bays: 2, foot: "boards" });
    kit.block({ at: [w / 2 + 1.27, 1.2 - d / 2 + 3.8], size: [1.5, 9.1], high: 3.2, facade: boards, facades: { front: kit.facade({ on: "boards", paint: "white", window: "none", ground: "door", door: 0, bays: 1 }) }, roof: "flat" });
    kit.at({ at: [w / 2 + 1.3, d / 2 - 2.9], z: 5.9 }, () => kit.block({ size: [2.5, 5.8], high: 2.7, facade: shed, roof: "lean", up: "left", rise: 0.5 }));
  });
});

// What stood of the brick town in June 1889: walls without roofs, a corner of the Occidental
// Hotel as high as a mast, fronts one could see the sky through. Nearly all of it was pulled
// down before the end of the month.
//
// One model, "ruin". The shape is found by the id of the record; a record without one of its
// own gets two broken walls and a heap. Each record has the outline of the building that
// burnt, so that the walls stand where they stood. From photographs: the Occidental Hotel,
// Front Street 56 to 62, the Yesler-Leary Building, Frye's Opera House, the wall of Toklas and Singerman, the bank of
// Dexter Horton, which got a roof again. The edge of
// every break and the heaps between the walls are drawn by chance.
import { register } from "./index.js";
import { along, outline, span } from "./burnt-parts.js";
import { doorway, lowPilaster } from "./yesler-leary.js";

const BRICK = "brick/brown";

// A flat piece with the places of its corners on the texture, so that the courses of a wall
// run on from one piece to the next.
export function sheet(kit, points, places, skin) {
  if (!kit.on) return;
  const k = kit.skin(skin), low = Math.floor(Math.min(...places.map((q) => q[1])));
  let first = -1;
  points.forEach((q, i) => {
    const n = kit.vertex(q[0], q[1], q[2], places[i][0], places[i][1] - low, 0, 0, k);
    if (!i) first = n;
  });
  kit.fan(first, points.length);
}

// A wall from a to b with a broken top. top: [[x, z], …], the line of the break. holes:
// { x, w, z0, z1, arch }, openings one can see through. It is cut into upright strips.
export function broken(kit, a, b, top, holes = [], { thick = 0.5, skin = BRICK, inside = skin, foot = -1.4, rough = 0.5, step = 0.9 } = {}) {
  const l = span(a, b), cuts = new Set([0, l]);
  for (let x = step; x < l; x += step) cuts.add(x);
  for (const [x] of top) if (x > 0 && x < l) cuts.add(x);
  for (const h of holes) {
    const n = h.arch === "low" ? 3 : h.arch ? 6 : 1;
    for (let i = 0; i <= n; i++) cuts.add(h.x - h.w / 2 + (h.w * i) / n);
  }
  const xs = [...cuts].filter((x) => x >= 0 && x <= l).sort((p, q) => p - q).filter((x, i, all) => !i || x - all[i - 1] > 1e-4);
  const line = (x) => {
    for (let i = 1; i < top.length; i++) if (x <= top[i][0]) {
      const [p, q] = [top[i - 1], top[i]];
      return p[1] + ((q[1] - p[1]) * (x - p[0])) / Math.max(1e-6, q[0] - p[0]);
    }
    return top[top.length - 1][1];
  };
  // Bricks break in steps, so the line goes by courses of a quarter metre.
  const z = xs.map((x) => Math.round((line(x) + (kit.rand() - 0.5) * rough) * 4) / 4);
  const p = (x, y, back) => [...along(a, b, x, back ? -thick : 0), y];
  const block = (i, l0, l1, h0, h1, ends) => {
    const [x0, x1] = [xs[i], xs[i + 1]];
    if (h0 - l0 < 0.05 && h1 - l1 < 0.05) return;
    sheet(kit, [p(x0, l0), p(x1, l1), p(x1, h1), p(x0, h0)], [[x0, l0], [x1, l1], [x1, h1], [x0, h0]], skin);
    sheet(kit, [p(x1, l1, 1), p(x0, l0, 1), p(x0, h0, 1), p(x1, h1, 1)], [[l - x1, l1], [l - x0, l0], [l - x0, h0], [l - x1, h1]], inside);
    kit.quad(p(x0, h0), p(x1, h1), p(x1, h1, 1), p(x0, h0, 1), skin);
    if (l0 > foot + 0.01) kit.quad(p(x0, l0, 1), p(x1, l1, 1), p(x1, l1), p(x0, l0), skin);
    if (ends[0]) kit.quad(p(x0, l0, 1), p(x0, l0), p(x0, h0), p(x0, h0, 1), skin);
    if (ends[1]) kit.quad(p(x1, l1), p(x1, l1, 1), p(x1, h1, 1), p(x1, h1), skin);
  };
  for (let i = 0; i + 1 < xs.length; i++) {
    const m = (xs[i] + xs[i + 1]) / 2, first = !i, last = i + 2 === xs.length;
    let l0 = foot, l1 = foot;
    const here = holes.filter((h) => Math.abs(m - h.x) < h.w / 2).sort((g, h) => g.z0 - h.z0);
    for (const h of here) {
      const r = h.w / 2, head = (x) => h.z1 + (h.arch ? (h.arch === "low" ? 0.35 : 1) * Math.sqrt(Math.max(0, r * r - (x - h.x) ** 2)) : 0);
      const jamb = [Math.abs(xs[i] - (h.x - r)) < 0.01, Math.abs(xs[i + 1] - (h.x + r)) < 0.01];
      block(i, l0, l1, Math.max(l0, Math.min(h.z0, z[i])), Math.max(l1, Math.min(h.z0, z[i + 1])), [first, last]);
      // The faces of the opening at its two sides.
      for (const [k, x, y] of [[0, xs[i], z[i]], [1, xs[i + 1], z[i + 1]]]) if (jamb[k]) {
        const t = Math.min(h.z1, y);
        if (t > h.z0) k ? kit.quad(p(x, h.z0, 1), p(x, h.z0), p(x, t), p(x, t, 1), skin) : kit.quad(p(x, h.z0), p(x, h.z0, 1), p(x, t, 1), p(x, t), skin);
      }
      l0 = head(xs[i]);
      l1 = head(xs[i + 1]);
    }
    if (z[i] > l0 && z[i + 1] > l1) block(i, l0, l1, z[i], z[i + 1], [first, last]);
  }
}

// A heap of bricks and iron.
export function heap(kit, [x, y], r, high) {
  const n = 9, rim = [], mid = [], turn = kit.rand() * 6;
  for (let i = 0; i < n; i++) {
    const t = turn + (i * 2 * Math.PI) / n, q = r * (0.75 + 0.5 * kit.rand()), s = q * (0.35 + 0.25 * kit.rand());
    const u = x + q * Math.cos(t), v = y + q * Math.sin(t);
    rim.push([u, v, Math.min(0.05, kit.ground(u, v)) - 0.15]);
    mid.push([x + s * Math.cos(t), y + s * Math.sin(t), high * (0.6 + 0.4 * kit.rand())]);
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    kit.quad(rim[i], rim[j], mid[j], mid[i], "tarroof/sandstone");
    kit.plane([mid[i], mid[j], [x, y, high]], "tarroof/sandstone");
  }
  kit.fine(() => {
    for (let i = 0; i < 26; i++) {
      const t = kit.rand() * 6.3, q = r * Math.sqrt(kit.rand()) * 1.25, w = 0.12 + kit.rand() * 0.22, u = x + q * Math.cos(t), v = y + q * Math.sin(t), z = Math.max(-0.1, high * (0.8 - q / r));
      kit.at({ at: [u, v], z, turn: kit.rand() * 180 }, () => kit.box([-w, -w / 2, -0.15], [w, w / 2, w * 0.7], kit.rand() < 0.3 ? "plain/cream" : "brick/brick"));
    }
    for (let i = 0; i < 4; i++) {
      const t = kit.rand() * 6.3, q = r * 1.1;
      kit.beam([x + q * Math.cos(t), y + q * Math.sin(t), 0.1], [x - q * 0.5 * Math.cos(t + 0.5), y - q * 0.5 * Math.sin(t + 0.5), high * 1.15], 0.16, 0.2, i % 2 ? "plain/black" : "plain/iron");
    }
  });
}
const stack = (kit, at, z0, z1, wide = 0.75) => {
  kit.box([at[0] - wide / 2, at[1] - wide / 2, z0], [at[0] + wide / 2, at[1] + wide / 2, z1], BRICK);
  kit.fine(() => kit.box([at[0] - wide / 2 - 0.1, at[1] - wide / 2 - 0.1, z1 - 0.55], [at[0] + wide / 2 + 0.1, at[1] + wide / 2 + 0.1, z1 - 0.25], BRICK, { under: true }));
};
const row = (from, to, n, w, z0, z1, arch = 1) => Array.from({ length: n }, (_, i) => ({ x: from + ((i + 0.5) * (to - from)) / n, w, z0, z1, arch }));
const quoins = (kit, a, b, xs, z0, z1, skin = "plain/tan") => kit.fine(() => {
  const p = kit.onWall(a, b);
  for (const x of xs) for (let z = z0; z < z1 - 0.4; z += 0.62) kit.bar(p, x - 0.3, x + 0.3, z, z + 0.42, 0.12, skin);
});

const SHAPES = {
  // The Occidental Hotel. The west tip stood to its full height with two chimneys, so did
  // the cut corner toward Second Street and a chimney near it. The rest was low walls.
  LK0030(kit, ring) {
    const [a, b, c, d] = ring, i = ring[8], j = ring[9], w = span(j, a), m = w / 2, stucco = { skin: "plain/tan", inside: BRICK };
    // The face of the tip: the door of the bank, then one tall opening where the floors were.
    broken(kit, j, a, [[0, 19.6], [m - 0.9, 20], [m - 0.6, 16.7], [m + 0.6, 16.9], [m + 0.9, 20.4], [w, 20.2]], [{ x: m, w: 2.3, z0: 0.3, z1: 3, arch: 1 }, { x: m, w: 1.7, z0: 5.6, z1: 14.6, arch: 1 }], { ...stucco, thick: 0.75, rough: 0.3 });
    broken(kit, a, b, [[0, 20.2], [1.3, 19.4], [1.8, 12], [2.1, 7.4], [6.5, 6.6], [11, 5.6], [15, 5.2], [16.5, 2.2], [24, 1.2], [33, 0.6]], [{ x: 4.6, w: 1.5, z0: 1.2, z1: 3, arch: 1 }, ...row(7.5, 15.5, 4, 1.2, 1, 3, 1)], stucco);
    const near = along(j, i, 0), far = along(j, i, 20);
    broken(kit, far, near, [[0, 0.8], [6, 2.4], [9, 5.4], [17.6, 6.2], [18.4, 13], [18.8, 18.6], [20, 19.6]], row(9.5, 17.5, 4, 1.2, 1, 3, 1), stucco);
    quoins(kit, j, a, [0.5, w - 0.5], 5.8, 18.6);
    kit.fine(() => { const p = kit.onWall(j, a); for (const z of [5, 9.7, 14.9, 18.7]) for (const [x0, x1] of [[0, m - 0.9], [m + 0.9, w]]) kit.bar(p, x0 - 0.15, x1 + 0.1, z, z + 0.4, 0.35, "plain/tan"); });
    stack(kit, along(j, a, 0.6, -0.4), 19, 23.4);
    stack(kit, along(j, a, w - 0.6, -0.4), 19, 23);
    // The corner at Second Street.
    const s = span(b, c), h = 17.2;
    broken(kit, b, c, [[0, h], [s * 0.4, h - 1.8], [s, h - 0.5]], [0.6, 5.4, 10.1].map((z, k) => ({ x: s / 2, w: k ? 1.8 : 2.4, z0: z, z1: z + (k ? 2.4 : 2.8), arch: 1 })), { ...stucco, thick: 0.7 });
    const l = span(a, b);
    broken(kit, along(a, b, l - 12), b, [[0, 1.2], [3, 4.8], [8.6, 5.3], [9.4, 11], [10, h - 1], [12, h]], [{ x: 5, w: 1.6, z0: 0.4, z1: 3, arch: 1 }, { x: 7.6, w: 1.5, z0: 0.4, z1: 3, arch: 1 }], stucco);
    broken(kit, c, along(c, d, 14), [[0, h - 0.5], [2, h - 1.6], [2.8, 9], [3.4, 5.4], [9, 4.6], [14, 1]], [{ x: 6, w: 1.4, z0: 1, z1: 3, arch: 1 }], stucco);
    quoins(kit, b, c, [0.35, s - 0.35], 5.4, h - 1.8);
    stack(kit, along(b, c, 0.55, -0.45), h - 1, h + 3);
    stack(kit, along(b, c, s - 0.55, -0.45), h - 1.2, h + 2.6);
    // The chimney with its piece of wall inside the block.
    const e = along(a, b, l - 19, -9), f = along(a, b, l - 13.5, -9);
    broken(kit, e, f, [[0, 17.4], [1.2, 17], [1.5, 12.2], [5, 11.6], [5.5, 10]], [{ x: 3.2, w: 1.1, z0: 6, z1: 8, arch: 1 }], { thick: 0.6 });
    stack(kit, along(e, f, 0.5, -0.3), 16, 19);
    for (const [x, back, r, q] of [[8, 3.5, 3, 1.2], [22, 5, 4.5, 1.9], [33, 6, 5, 1.6], [44, 9, 5, 2], [58, 8, 4.5, 1.5], [66, 6, 3.5, 1.3]]) heap(kit, along(a, b, x, -back), r, q);
  },
  // The Yesler-Leary Building, measured in EE. The wall towards the Miles store stood to its full
  // height with a chimney for every room, and so did the iron front of the ground floor at the
  // corner, with some of its frames on Mill Street further west.
  LK0038(kit, ring) {
    const [a, b, c, d, e] = ring, l = span(a, b), deep = span(e, a), iron = "plain/tan";
    broken(kit, e, a, [[0, 14.4], [4, 14.3], [8, 14.4], [17, 15.2], [22, 15.5], [deep - 1.8, 15.6], [deep, 16.2]], [], { thick: 0.5, rough: 0.12, inside: "brick/pinkbrick" });
    stack(kit, along(e, a, deep - 0.4, -0.25), 16, 17.9);
    // Plaster of the upper rooms, and the white shaft of a chimney (EE).
    for (const [x0, x1, z0, z1, out] of [[19.6, 26.2, 8.9, 11.8, 0.53], [17.6, 18.5, 8.4, 12.1, 0.64]]) kit.bar(kit.onWall(a, e), x0, x1, z0, z1, out, "plain/canvas");
    for (const x of [3.7, 7.4, 12.2, 16.7, 21.4, 25.3]) stack(kit, along(e, a, deep - x, -0.25), 14, 14.9 + (25.3 - x) * 0.07, 0.85);
    kit.fine(() => {
      const p = kit.onWall(e, a);
      // Where the floors met the wall, and the pier at its street end.
      for (const z of [5.3, 9.8]) kit.bar(p, 0, deep, z, z + 0.16, 0.03, "plain/weathered");
      kit.bar(p, deep - 0.7, deep, 0, 16, 0.2, "brick/brick");
    });
    doorway(kit, b, c);
    // The wall of the basement under them.
    for (const [g, h, x0, x1] of [[a, b, 0, 6], [a, b, l - 5.7, l], [b, c, 0, span(b, c)], [c, d, 0, 14.6]]) {
      kit.bar(kit.onWall(g, h), x0, x1, -1.6, 0, 0.06, "ashlar/weathered");
      kit.bar(kit.onWall(h, g), span(g, h) - x1, span(g, h) - x0, -1.6, 0, 0.3, "ashlar/weathered");
    }
    // Frames of iron: posts and a beam, from x0 to x1 on a front.
    const frame = (g, h, x0, x1, posts) => {
      const p = kit.onWall(g, h);
      for (const x of posts) kit.box([...along(g, h, x).map((v) => v - 0.13), -0.2], [...along(g, h, x).map((v) => v + 0.13), 4.95], iron);
      for (const [y0, y1, o] of [[4.75, 5.05, 0.05], [5.05, 5.2, 0.2]]) {
        kit.bar(p, x0, x1, y0, y1, o, iron);
        kit.quad(p(x1, y0, -0.2), p(x0, y0, -0.2), p(x0, y1, -0.2), p(x1, y1, -0.2), iron);
      }
    };
    frame(a, b, l - 5.6, l, [l - 5.5, l - 1.42]);
    frame(a, b, 0.2, 5.9, [0.4, 3, 5.8]);
    frame(c, d, 0, 14.5, [1.9, 3.4, 4.9, 7.2, 8.7, 10.2, 14.4]);
    broken(kit, along(a, b, l - 1.42), b, [[0, 5.6], [1.42, 6]], [], { thick: 0.2, skin: "plain/cream", inside: iron, rough: 0.2 });
    broken(kit, c, along(c, d, 1.9), [[0, 6], [1.9, 5.4]], [], { thick: 0.2, skin: "plain/cream", inside: iron, rough: 0.2 });
    broken(kit, along(b, c, 0, -0.02), along(b, c, span(b, c), -0.02), [[0, 5.9], [1.5, 6.2], [3, 5.9], [4.6, 6]], [{ x: span(b, c) / 2, w: 3, z0: -0.5, z1: 5.1 }], { thick: 0.3, inside: iron, rough: 0.3 });
    kit.fine(() => {
      lowPilaster(kit, a, b, l - 0.46, l - 0.04);
      lowPilaster(kit, c, d, 0.02, 0.32);
      kit.beam([...along(c, d, 13.4, -0.6), 0], [...along(c, d, 13.6, -0.7), 8.2], 0.22, 0.22, "plain/black");
    });
    for (const [g, x, y, r, q] of [[0, 4, 3, 3, 0.5], [0, 11, 5, 3.6, 0.6], [0, 13, 14, 4, 0.9], [1, 8, 5, 3, 0.7], [1, 17, 4, 3, 0.8]]) heap(kit, g ? along(c, d, x, -y) : along(a, b, x, -y), r, q);
  },
  // Front Street 60 to 62: three fronts that still stood in a line, without floors or roofs.
  LK0031(kit, ring) {
    const [a, b, c, d] = ring, l = span(a, b), n1 = 8.9, n2 = 18.3, tan = { skin: "plain/tan", inside: BRICK, thick: 0.6 };
    const win = (x0, x1, z, arch) => { const w = x1 - x0; return [0.15, 0.42, 0.6, 0.86].map((k) => ({ x: x0 + k * w, w: 1.05, z0: z, z1: z + 2.2, arch })); };
    const shop = (x0, x1) => [{ x: (x0 + x1) / 2, w: x1 - x0 - 1.3, z0: 0.05, z1: 4.1 }];
    broken(kit, a, along(a, b, n1), [[0, 12.6], [0.7, 12.4], [0.9, 10.6], [3.2, 10.4], [3.4, 11.9], [3.9, 11.9], [4.1, 10.2], [7, 9.9], [n1, 9.7]], [...shop(0, n1), ...win(0, n1, 5.9, 1)], tan);
    broken(kit, along(a, b, n1), along(a, b, n2), [[0, 17], [1.2, 17.6], [n2 - n1, 16.6]], [...shop(0, n2 - n1), ...win(0, n2 - n1, 6.2, "low"), ...win(0, n2 - n1, 10.9, 1)], tan);
    const t = l - n2;
    broken(kit, along(a, b, n2), b, [[0, 16.4], [t * 0.28, 15.8], [t * 0.5, 20], [t * 0.72, 15.9], [t, 16.2]], [{ x: t / 2, w: 3, z0: 1, z1: 3.3, arch: "low" }, { x: 1.2, w: 1.3, z0: 0.1, z1: 3.2, arch: "low" }, { x: t - 1.2, w: 1.3, z0: 0.1, z1: 3.2, arch: "low" }, ...win(0, t, 6.4, 0), ...win(0, t, 11.2, "low")], { ...tan, skin: "brick/pinkbrick" });
    // The walls between the houses, broken down toward the back.
    broken(kit, along(a, b, n1, -14), along(a, b, n1, 0), [[0, 5], [4, 7], [8, 12.5], [11, 15.5], [14, 17.4]], [], { thick: 0.45 });
    broken(kit, b, along(b, c, 24), [[0, 16.2], [3, 14], [6, 12.6], [12, 10], [18, 6.4], [24, 3]], [], { thick: 0.45 });
    broken(kit, along(d, a, span(d, a) - 16), a, [[0, 2.4], [6, 4.4], [10, 7.6], [16, 11.6]], [], { thick: 0.45 });
    kit.fine(() => {
      const p = kit.onWall(a, b);
      for (const [x0, x1, zs] of [[0, n1, [4.6, 5.3]], [n1, n2, [4.8, 5.6, 9.9, 15.2]], [n2, l, [5, 5.8, 10.3, 15.1]]]) for (const z of zs) kit.bar(p, x0, x1, z, z + 0.26, 0.2, "plain/tan");
      for (const x of [0.35, n1, n1 + 2.6, n1 + 6.8, n2, n2 + 2.4, l - 2.4, l - 0.4]) kit.bar(p, x - 0.3, x + 0.3, 0, x < n1 - 1 ? 9 : 15, 0.2, x > n2 ? "ashlar/sandstone" : "plain/tan");
      // Timbers that hold the fronts up from behind.
      for (const x of [3, 6.5, 12, 16, 21, 25]) kit.beam([...along(a, b, x, -7), 0], [...along(a, b, x, -0.7), 9], 0.25, 0.25, "plain/plank");
    });
    for (const [x, y] of [[4, 6], [13, 7], [22, 8], [15, 14], [6, 14]]) heap(kit, along(a, b, x, -y), 3.6, 1.6);
  },
  // Frye's Opera House: broken walls and a pier with two tall flues.
  LK0032(kit, ring) {
    const [a, b, c, d] = ring, tan = { skin: "plain/tan", inside: BRICK, thick: 0.6 }, g = span(b, c);
    broken(kit, a, along(a, b, 12), [[0, 9.4], [4.8, 9], [5.4, 12.6], [6.4, 13], [7, 8.2], [10, 5.6], [12, 1.5]], [...row(0.8, 5, 2, 1.1, 5.9, 8, 0), { x: 2.8, w: 3.4, z0: 0.1, z1: 3.9 }, { x: 9, w: 3, z0: 0.1, z1: 3.6 }], tan);
    broken(kit, along(b, c, 14), along(b, c, 30), [[0, 4], [3, 7], [4, 14], [5, 15.8], [7.5, 16], [8.2, 9], [12, 6], [16, 3]], [{ x: 10.4, w: 1.5, z0: 0.6, z1: 3, arch: 1 }], tan);
    broken(kit, along(b, c, 18.3), along(a, d, 18.3), [[0, 15.6], [5, 13.8], [10, 9], [16, 7.4], [24, 6], [30, 3.6], [37, 9]], [{ x: 20, w: 1.6, z0: 0.5, z1: 2.8, arch: 1 }]);
    broken(kit, c, along(c, d, 26), [[0, 14.6], [9, 14.8], [16, 13.4], [20, 9], [26, 4]], []);
    broken(kit, along(b, c, g - 6), c, [[0, 11], [2, 13.6], [6, 14.6]], []);
    for (const s of [5.6, 7.1]) stack(kit, along(b, c, 14 + s, -0.6), 15, 19.4, 0.85);
    for (const [x, y] of [[6, 8], [16, 9], [27, 8], [32, 26], [18, 27], [8, 26]]) heap(kit, along(a, b, x, -y), 4.2, 1.7);
  },
  // Front Street from the oriel house to Columbia: the wall between Union Block and Toklas,
  // whole to its row of chimneys, and iron posts of the shop fronts.
  LK0033(kit, ring) {
    const [a, b, c, d] = ring, l = span(a, b), deep = span(d, a);
    broken(kit, d, a, [[0, 14.6], [4, 14.8], [deep - 2.5, 15.6], [deep - 2, 17.6], [deep - 0.9, 17.8], [deep, 16.8]], [], { inside: "plain/tan", rough: 0.2 });
    for (let i = 1; i < 7; i++) stack(kit, along(d, a, (deep * i) / 7, -0.25), 14.5, 16.7, 0.8);
    broken(kit, b, along(b, c, 13), [[0, 5.6], [2, 5], [5, 3.6], [9, 3], [13, 1]], [{ x: 5, w: 1.4, z0: 1, z1: 2.8 }]);
    kit.fine(() => {
      for (let i = 1; i < 9; i++) kit.cylinder(along(a, b, (l * i) / 9, -0.2), -0.3, 4.6, 0.13, 0.11, { sides: 8, skin: "castiron/iron" });
      kit.beam([...along(a, b, 0.6, -0.2), 4.7], [...along(a, b, l * 0.67, -0.2), 4.6], 0.3, 0.35, "plain/iron");
    });
    for (const [x, y] of [[6, 6], [15, 8], [10, 17], [18, 22], [7, 27]]) heap(kit, along(a, b, x, -y), 4, 1.7);
  },
  // Front Street 56 to 59: walls between the stores, white inside, and posts of iron.
  LK0034(kit, ring) {
    const [a, b, c, d] = ring, l = span(a, b), deep = span(b, c);
    broken(kit, b, c, [[0, 10.4], [2, 9.6], [deep * 0.6, 9.8], [deep * 0.8, 7], [deep, 5]], [], { rough: 0.25, skin: BRICK, inside: "plain/cream" });
    const x = l * 0.31;
    broken(kit, along(a, b, x, -20), along(a, b, x), [[0, 6], [5, 8.4], [18, 9.6], [20, 10]], [], { rough: 0.25, inside: "plain/cream" });
    broken(kit, a, along(a, b, x), [[0, 7.5], [x * 0.5, 9.4], [x, 10]], [{ x: x * 0.5, w: x * 0.6, z0: 0.05, z1: 3.7 }, ...row(0.6, x - 0.6, 4, 0.9, 5.6, 7.4, "low")], { skin: "plain/tan", inside: BRICK });
    kit.fine(() => {
      for (let i = 1; i < 8; i++) kit.cylinder(along(a, b, x + ((l - x) * i) / 8, -0.2), -0.3, 4.4, 0.12, 0.1, { sides: 8, skin: "castiron/iron" });
      kit.beam([...along(a, b, x, -0.2), 4.5], [...along(a, b, l, -0.2), 4.5], 0.3, 0.4, "plain/iron");
    });
    for (const [q, y] of [[5, 6], [17, 7], [28, 6], [22, 14]]) heap(kit, along(a, b, q, -y), 3.4, 1.4);
  },
  LK0035: (kit, ring) => bank(kit, ring, false),
  LK0036: (kit, ring) => bank(kit, ring, true),
};
// Dexter Horton's bank and the store against it. The stone walls of one storey stood to
// the cornice: three arches of the bank, a door and two shop windows of the store, and on
// Washington Street a door and two windows in chipped plaster (photographs BN and CV).
function bank(kit, ring, roof) {
  const [a, b, c, d] = ring, l = span(a, b), deep = span(b, c), high = 5.3, stone = { skin: "ashlar/sandstone", inside: BRICK, thick: 0.55, rough: 0 };
  const flat = (n) => [[0, high], [n, high]], half = 9.6;
  const arches = [1.9, 4.8, 7.7].map((x) => ({ x, w: 1.7, z0: 0.1, z1: 2.9, arch: 1 }));
  broken(kit, a, b, flat(l), [...arches, { x: half + 1.5, w: 1.3, z0: 0.1, z1: 3.5 }, { x: half + 3.8, w: 1.5, z0: 0.7, z1: 3.5 }, { x: half + 6.1, w: 1.5, z0: 0.7, z1: 3.5 }], stone);
  broken(kit, b, c, flat(deep), [], { ...stone, skin: BRICK });
  broken(kit, c, d, [[0, 4.9], [l * 0.4, 4.3], [l * 0.7, 4.8], [l, high]], [{ x: l * 0.3, w: 1.2, z0: 0.8, z1: 2.8, arch: "low" }], { ...stone, skin: BRICK, rough: 0.4 });
  broken(kit, d, a, flat(deep), [{ x: deep * 0.35, w: 1.4, z0: 0.1, z1: 3.1 }, { x: deep * 0.62, w: 1.25, z0: 0.9, z1: 3, arch: "low" }, { x: deep * 0.83, w: 1.25, z0: 0.9, z1: 3, arch: "low" }], { ...stone, skin: "plain/tan" });
  broken(kit, along(a, b, half, -deep + 0.6), along(a, b, half, -0.6), [[0, 3.6], [deep * 0.5, 4.8], [deep - 1.2, 5]], [], { thick: 0.45 });
  const p = kit.onWall(a, b);
  kit.bar(p, -0.25, l + 0.2, high - 0.15, high + 0.2, 0.35, "plain/sandstone");
  for (const [x, back] of [[1, 6], [1, 14], [l - 1.2, 10]]) stack(kit, along(a, b, x, -back), high - 1, high + 1.3, 0.6);
  // The vault, which kept the money through the fire.
  const v = along(a, b, 6.2, -deep + 4);
  kit.box([v[0] - 1.7, v[1] - 1.7, -0.3], [v[0] + 1.7, v[1] + 1.7, 3], BRICK);
  if (roof) kit.flat([a, b, c, d], high - 0.1, "canvas/canvas");
  else for (const [x, back, r] of [[4, 6, 2.6], [13.2, 6, 2.6], [13, 15, 3]]) heap(kit, along(a, b, x, -back), r, 0.9);
  quoins(kit, a, b, [0.35, l - 0.35], 0, high - 0.3, "plain/sandstone");
  kit.fine(() => {
    // Plaster gone from the brick in patches.
    const q = kit.onWall(d, a);
    for (let i = 0; i < 9; i++) {
      const x = 1 + kit.rand() * (deep - 3), z = 3.3 + kit.rand() * 1.2;
      kit.bar(q, x, x + 0.6 + kit.rand() * 1.2, z, z + 0.3 + kit.rand() * 0.5, 0.02, BRICK);
    }
    for (const { x } of arches) kit.arch(a, b, { at: x, foot: 0.1, wide: 1.7, high: 3.65, thick: 0.35, out: 0.1, skin: "ashlar/sandstone" });
  });
}

register("ruin", (kit, record, plan) => {
  const ring = outline(plan), shape = SHAPES[record.id];
  if (shape) return shape(kit, ring);
  const [a, b, c] = ring, l = span(a, b), m = span(b, c);
  broken(kit, a, b, [[0, 6], [l * 0.3, 4.4], [l * 0.5, 2], [l * 0.75, 3.6], [l, 5.4]], row(1, l - 1, Math.max(1, Math.round(l / 3.5)), 1.4, 0.8, 2.6, 1));
  broken(kit, b, c, [[0, 5.4], [m * 0.4, 3], [m, 0.6]]);
  for (let i = 0; i < 3; i++) heap(kit, along(a, b, l * (0.2 + 0.3 * i), -m * (0.25 + 0.2 * i)), Math.min(l, m) * 0.18, 1.3);
});

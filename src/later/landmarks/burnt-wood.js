// Five wooden buildings of the town that burnt on 6 June 1889: the Pacific House, the
// Kenyon Block, the Pontius Building where the fire began, Langston's livery stable and the
// Post Office on Mill Street.
//
// Outlines and storeys come from the maps of 1884 and 1888. The fronts come from photographs:
// Pacific House February 1886, Kenyon Block on the day of the fire, the stable of the middle
// eighties, the Post Office of about 1886. No clear picture of the Pontius front was found;
// its balcony on two floors is on the map, its windows and cornice are guesses. So are most
// back walls and all colours.
import { register } from "./index.js";
import { along, angle, front, outline, span } from "./burnt-parts.js";

// A false front: a flat piece of wall over the eaves with rounded shoulders behind it.
function shoulders(kit, a, b, z, high, skin, trim, deep = 3.2) {
  const l = span(a, b), arc = Array.from({ length: 9 }, (_, i) => [(deep * i) / 8, high * (0.5 + 0.5 * Math.cos((i * Math.PI) / 8))]);
  for (const [x, s] of [[0, 1], [l, -1]]) {
    const pts = [[0, 0], ...arc.map(([d, h]) => [d, h])].map(([d, h]) => [...along(a, b, x, -d), z + h]);
    kit.plane(pts, skin, { twoSided: true });
    kit.fine(() => { for (let i = 1; i < arc.length; i++) kit.beam([...along(a, b, x, -arc[i - 1][0]), z + arc[i - 1][1]], [...along(a, b, x, -arc[i][0]), z + arc[i][1]], 0.16, 0.12, trim); });
  }
  kit.wall(along(a, b, l, -0.25), along(a, b, 0, -0.25), high, skin === undefined ? undefined : kit.facade({ on: "boards", paint: "weathered", bays: 0 }), { from: z });
}

register("pacific-house", (kit, record, plan) => {
  const ring = outline(plan), [a, b, c, d] = ring, low = 4.4, each = 3.9, floors = [low, each, each], top = low + 2 * each;
  const face = kit.facade({ on: "clapboard", paint: "buff", trim: "brown", window: "pair", corners: true, lit: 0.4 });
  const w = (n, wide, low = "shop") => ({ wide, up: "pair", n, low });
  const opt = { floors, face, piers: 0.4, out: 0.12, string: false, shop: { paint: "brown", trim: "brown" } };
  const north = front(kit, a, b, { ...opt, parts: [w(2, 7), w(2, 7), w(2, 7)] });
  const east = front(kit, d, a, { ...opt, parts: [w(3, 11, { window: "pair", bays: 3 }), w(1, 3, "door"), w(4, 15, { window: "pair", bays: 3 }), w(1, 4.4)] });
  const rear = kit.facade({ ...face, storeys: 3, first: low, window: "sash", bays: 8, lit: 0.3 });
  kit.wall(b, c, top, rear);
  kit.wall(c, d, top, { ...rear, bays: 5 });
  kit.cornice([d, a, b], top - 0.35, { high: 1.05, out: 0.75, skin: "brown", every: 0.8, closed: false });
  kit.parapet(ring, top, 0.7, "boards/buff", { cap: "brown" });
  kit.flat(ring, top + 0.15, "tarroof/tar");
  for (const [x, v] of [[0.3, 0.25], [0.7, 0.3], [0.35, 0.7], [0.66, 0.8]]) kit.chimney([a[0] + (b[0] - a[0]) * x + (d[0] - a[0]) * v, a[1] + (b[1] - a[1]) * x + (d[1] - a[1]) * v], top, top + 2.2, { wide: 0.7, deep: 0.6 });
  kit.fine(() => {
    // A frieze of upright slats under every row of windows, shelves over the windows.
    for (const [p, q, made] of [[a, b, north], [d, a, east]]) {
      const at = kit.onWall(p, q), l = span(p, q);
      for (const z of [low, low + each]) {
        for (let x = 0.4; x < l - 0.3; x += 0.42) kit.bar(at, x, x + 0.13, z + 0.2, z + 0.58, 0.06, "plain/brown");
        kit.bar(at, 0, l, z + 0.58, z + 0.68, 0.12, "plain/brown", { ends: false });
      }
      made.edges.slice(1).forEach((e, i) => {
        const w0 = made.edges[i], n = p === a ? 2 : [3, 1, 4, 1][i];
        for (let k = 0; k < 2; k++) for (let j = 0; j < n; j++) {
          const x = w0 + ((j + 0.5) * (e - w0)) / n, z = low + k * each + 2.6;
          kit.bar(at, x - 1.05, x + 1.05, z, z + 0.14, 0.24, "plain/brown");
        }
      });
    }
    kit.letters("PACIFIC HOUSE", along(d, a, 20, 0.16), along(d, a, 29, 0.16), top - 0.62 - 0.2, 0.5, { ink: "cream", board: "brown" });
    kit.letters("GROCERS", along(a, b, 14.6, 0.16), along(a, b, 18.6, 0.16), low - 0.6, 0.45, { ink: "black", board: "cream" });
    // The board that stands out over the walk.
    kit.at({ at: along(a, b, 14.2, 1.15), z: 0, turn: angle(a, b) + 90 }, () => {
      kit.box([-0.9, -0.04, 2.9], [0.9, 0.04, 3.9], "plain/cream");
      for (const s of [-1, 1]) kit.letters("GROCERS", [0.8 * s, 0.06 * s], [-0.8 * s, 0.06 * s], 3.25, 0.36, { ink: "black", board: "cream" });
    });
  });
});

register("kenyon-block", (kit, record, plan) => {
  const ring = outline(plan), [a, b, c, d] = ring, l = span(a, b), low = 4.1, up = 3.7, top = low + up;
  const face = kit.facade({ on: "clapboard", paint: "white", trim: "cream", window: "tall", corners: true, lit: 0.35 });
  const parts = [{ wide: 1, up: "tall", n: 2 }, { wide: 1, up: "tall", n: 2 }, { wide: 1, up: "tall", n: 2 }];
  front(kit, a, b, { floors: [low, up], face, parts, piers: 0.32, out: 0.1, string: false, sills: false, shop: { paint: "white", trim: "cream" } });
  const side = kit.facade({ ...face, storeys: 2, first: low, bays: 5 });
  kit.wall(d, a, top, { ...side, bays: 5 });
  kit.wall(b, c, top, { ...side, bays: 0 });
  kit.wall(c, d, top, { ...side, bays: 4 }, { gable: 1.9 });
  // The false front hides a low gable that runs back from the street.
  kit.wall(along(a, b, 0), along(a, b, l), 2.4, kit.facade({ ...face, bays: 0 }), { from: top });
  shoulders(kit, a, b, top, 2.4, "clapboard/white", "plain/cream");
  kit.gable([a[0], a[1] + 0.3, b[0], c[1]], top, 1.9, { along: "v", over: 0.3, ends: [0, 0.3], skin: "roof/shingle", trim: "cream" });
  kit.cornice([a, b], top - 0.1, { high: 0.5, out: 0.5, skin: "cream", every: 1.4, closed: false });
  kit.fine(() => {
    const p = kit.onWall(a, b);
    kit.bar(p, -0.1, l + 0.1, top + 2.3, top + 2.45, 0.2, "plain/cream");
    kit.letters("KENYON BLOCK", along(a, b, l / 2 - 3, 0.08), along(a, b, l / 2 + 3, 0.08), top + 1.4, 0.62, { ink: "black", board: "white" });
    kit.letters("1883", along(a, b, l / 2 - 1, 0.08), along(a, b, l / 2 + 1, 0.08), top + 0.65, 0.55, { ink: "black", board: "white" });
    kit.letters("SHOES", along(d, a, span(d, a) - 4, 0.1), along(d, a, span(d, a) - 0.6, 0.1), top - 0.55, 0.75, { ink: "white", board: "black" });
    kit.letters("GLOBE PRINTING CO.", along(d, a, 3.5, 0.1), along(d, a, 9.5, 0.1), low - 0.15, 0.5, { ink: "black", board: "white" });
  });
  kit.chimney([a[0] + 3.5, 3], top + 1, top + 3.3, { wide: 0.6 });
});

register("pontius", (kit, record, plan) => {
  const ring = outline(plan), [a, b, c, d] = ring, l = span(a, b), low = 3.9, up = 3.6, top = low + up;
  const face = kit.facade({ on: "clapboard", paint: "white", trim: "cream", window: "sash", corners: true, lit: 0.35 });
  front(kit, a, b, { floors: [low, up], face, piers: 0, parts: [{ wide: 1, up: "sash", n: 2 }, { wide: 1, up: "sash", n: 2 }], sills: false, string: false, shop: { paint: "white", trim: "brown" } });
  const side = kit.facade({ ...face, storeys: 2, first: low, bays: 4 });
  kit.wall(b, c, top, side);
  kit.wall(c, d, top, { ...side, bays: 3 }, { gable: 1.7 });
  kit.wall(d, a, top, { ...side, bays: 0 });
  kit.wall(a, b, 2, kit.facade({ ...face, bays: 0 }), { from: top });
  shoulders(kit, a, b, top, 2, "clapboard/white", "plain/cream", 2.4);
  kit.gable([a[0], a[1] + 0.3, b[0], c[1]], top, 1.7, { along: "v", over: 0.25, ends: [0, 0.3], skin: "roof/shingle", trim: "cream" });
  kit.cornice([a, b], top + 1.65, { high: 0.45, out: 0.45, skin: "cream", every: 0.9, closed: false });
  // The balcony on two floors over the walk, on posts.
  const out = 3.1, p = kit.onWall(a, b);
  for (const z of [low - 0.1, top - 0.15]) {
    if (z < top - 1) kit.box([a[0], a[1] - out, z - 0.18], [b[0], a[1], z], "deck/plank", { under: true });
    else kit.quad(p(-0.2, z - 0.35, out + 0.25), p(l + 0.2, z - 0.35, out + 0.25), p(l + 0.2, z + 0.25, 0), p(-0.2, z + 0.25, 0), "roof/shingle", { twoSided: true });
  }
  for (let i = 0; i <= 4; i++) kit.post([a[0] + 0.1 + ((l - 0.2) * i) / 4, a[1] - out + 0.1], 0, top - 0.4, 0.14, "plain/white");
  kit.rail([a[0], a[1] - out + 0.1], [b[0], a[1] - out + 0.1], low - 0.1, { high: 0.95, pattern: "rail", skin: "white" });
  for (const x of [a[0] + 0.1, b[0] - 0.1]) kit.rail([x, a[1]], [x, a[1] - out + 0.1], low - 0.1, { high: 0.95, pattern: "rail", skin: "white" });
  kit.fine(() => {
    kit.rail([a[0], a[1] - out + 0.1], [b[0], a[1] - out + 0.1], top - 0.95, { high: 0.45, pattern: "fringe", skin: "white" });
    // The shop in the basement. The words are a guess.
    kit.letters("CABINET SHOP", along(b, c, 1.2, 0.08), along(b, c, 5.2, 0.08), 0.1, 0.4, { ink: "black", board: "cream" });
  });
  kit.chimney([a[0] + 2.4, 2], top + 0.6, top + 2.9, { wide: 0.55 });
});

register("langston-stable", (kit, record, plan) => {
  const ring = outline(plan), [a, b, c, d] = ring, l = span(a, b), low = 4.6, up = 3.6, top = low + up;
  const face = kit.facade({ on: "clapboard", paint: "white", trim: "brown", window: "tall", lit: 0.2, corners: true });
  kit.wall(a, b, low, kit.facade({ ...face, bays: 0, corners: false }));
  kit.wall(a, b, up, { ...face, bays: 7 }, { from: low });
  kit.wall(a, b, 1.9, kit.facade({ ...face, bays: 0, corners: false }), { from: top });
  shoulders(kit, a, b, top, 1.9, "clapboard/white", "plain/brown", 2.6);
  const side = kit.facade({ ...face, storeys: 2, first: low, bays: 5, window: "sash" });
  // The painted words stand between the last window and the street.
  const turn = along(d, a, span(d, a) - 4.8);
  kit.wall(d, turn, top, { ...side, bays: 4 });
  kit.wall(turn, a, top, { ...side, bays: 0 });
  kit.wall(b, c, top, side);
  kit.wall(c, d, top, { ...side, bays: 4 });
  const us = ring.map((q) => q[0]), vs = ring.map((q) => q[1]);
  kit.hip([Math.min(a[0], d[0]), a[1] + 0.3, Math.max(b[0], c[0]), Math.max(...vs)], top, 3, { over: 0.35, skin: "roof/shingle", trim: "white" });
  kit.cornice([a, b], top + 1.75, { high: 0.45, out: 0.5, skin: "brown", every: 2.6, closed: false });
  kit.chimney([a[0] + 1.1, a[1] + 2.6], top, top + 3.1, { wide: 0.75 });
  kit.fine(() => {
    const p = kit.onWall(a, b), m = l * 0.36;
    // The wide door with one leaf slid back, windows and small doors beside it.
    kit.bar(p, m - 1.7, m + 1.7, 0.05, 3.5, 0.03, "plain/black");
    kit.bar(p, m + 1.75, m + 4.4, 0.08, 3.5, 0.14, "boards/weathered");
    for (const x of [m - 1.85, m + 1.7, m + 4.4]) kit.bar(p, x, x + 0.18, 0, 3.7, 0.18, "plain/white");
    kit.bar(p, m - 1.9, m + 4.6, 3.55, 3.75, 0.22, "plain/white");
    for (const [x, z, w, h] of [[1.7, 0.8, 1, 2.3], [l - 4.4, 0.1, 1.1, 3.2], [l - 2, 0.1, 1.1, 2.6]]) {
      kit.bar(p, x - w / 2 - 0.14, x + w / 2 + 0.14, z - 0.1, z + h + 0.16, 0.05, "plain/brown");
      kit.bar(p, x - w / 2, x + w / 2, z, z + h, 0.07, "glass/black");
      kit.bar(p, x - w / 2 - 0.25, x + w / 2 + 0.25, z + h + 0.1, z + h + 0.24, 0.22, "plain/brown");
    }
    for (let i = 0; i < 7; i++) {
      const x = ((i + 0.5) * l) / 7;
      kit.bar(p, x - 0.72, x + 0.72, low + 2.76, low + 2.92, 0.24, "plain/brown");
    }
    kit.letters("LANGSTON'S STABLE.", along(a, b, 0.5, 0.06), along(a, b, 10.8, 0.06), low - 0.42, 0.75, { ink: "maroon", board: "white" });
    const e = span(d, a), s = (t, x0, x1, z, h) => kit.letters(t, along(d, a, e - x0, 0.06), along(d, a, e - x1, 0.06), z, h, { ink: "maroon", board: "white" });
    s("LANGSTON'S", 4.2, 0.4, low + 2.1, 0.62);
    s("LIVERY", 4.2, 0.4, low + 1.1, 0.8);
    s("STABLE.", 3.8, 0.8, low + 0.2, 0.6);
    // The horse sign that hangs out over the walk.
    kit.at({ at: along(a, b, l - 1, 1.6), turn: angle(a, b) + 90 }, () => {
      kit.box([-1.4, -0.05, 2.9], [1.4, 0.05, 4.6], "plain/white");
      for (const v of [-0.07, 0.07]) kit.letters("LIVERY STABLE", v < 0 ? [-1.3, v] : [1.3, v], v < 0 ? [1.3, v] : [-1.3, v], 4.1, 0.38, { ink: "black", board: "white" });
    });
  });
});

register("post-office-mill", (kit, record, plan) => {
  const ring = outline(plan), [a, b] = ring, l = span(a, b), low = 3.7, high = 7.2;
  const face = kit.facade({ on: "clapboard", paint: "white", trim: "cream", window: "none", bays: 0 });
  kit.wall(a, b, high, face);
  for (let i = 1; i < ring.length; i++) kit.wall(ring[i], ring[(i + 1) % ring.length], 5.2, { ...face, bays: i === 1 || i === ring.length - 1 ? 0 : 2, window: "sash", storeys: 1, corners: true });
  kit.flat(ring, 5, "tarroof/tar");
  for (const [p, q] of [[b, along(a, b, l, -1)], [along(a, b, 0, -1), a]]) kit.wall(p, q, high - 5.2, face, { from: 5.2 });
  kit.wall(along(a, b, l, -0.3), along(a, b, 0, -0.3), high - 5, kit.facade({ on: "boards", paint: "weathered", bays: 0 }), { from: 5 });
  kit.cornice([a, b], high - 0.3, { high: 0.5, out: 0.4, skin: "cream", every: 0.9, closed: false });
  kit.fine(() => {
    const p = kit.onWall(a, b);
    kit.bar(p, 0, l, low - 0.1, low + 0.2, 0.2, "plain/white");
    // Three tall double doors with glass, the middle one open, a small porch at the east end.
    for (const [i, x] of [1.45, 4.1, 6.4].entries()) {
      kit.bar(p, x - 0.95, x + 0.95, 0, 3.3, 0.06, "plain/cream");
      if (i === 2) kit.bar(p, x - 0.75, x + 0.75, 0.05, 3.1, 0.08, "plain/black");
      else for (const s of [-0.76, 0.04]) {
        kit.bar(p, x + s, x + s + 0.72, 0.1, 3.1, 0.1, "plain/weathered");
        kit.bar(p, x + s + 0.12, x + s + 0.6, 0.95, 2.95, 0.12, "glass/black");
      }
    }
    for (const x of [0.12, 2.75, 5.25, l - 0.12]) kit.bar(p, x - 0.12, x + 0.12, 0, low, 0.14, "plain/white");
    kit.box([b[0] - 1.6, b[1] - 1, 0], [b[0] - 0.1, b[1], 2.6], "boards/tan");
    kit.quad([b[0] - 1.8, b[1] - 2, 2.2], [b[0], b[1] - 2, 2.2], [b[0], b[1], 2.95], [b[0] - 1.8, b[1], 2.95], "canvas/tan", { twoSided: true });
    kit.letters("POST OFFICE", along(a, b, 2.2, 0.08), along(a, b, 7, 0.08), low + 0.5, 0.7, { ink: "black", board: "white" });
  });
});

// The houses of the fire department.
//
//   engine-house-1883, -1888   brick, on Columbia Street, lost in the fire of 1889
//   fire-headquarters          brick, Seventh and Columbia, opened in November 1890
//   engine-house-2, -3, -4     wood, Third and Pine, Main Street, Fourth and Battery, 1890
//
// Measured: plans, storeys and the heights of the hose towers, off the Sanborn maps of
// 1888 and 1893. The headquarters follow a photograph (Seattle Photograph Collection 788)
// of the front. The house on Columbia Street follows one with a hose team before it, whose
// parapet says "Rebuilt 1888". That its front was the same before is a guess. No photograph of
// No. 3 and No. 4 in their first state was found. They are guesses in the manner of the
// chemical engine house on Broadway of the same year (the same collection, 492).
import { register } from "./index.js";
import { corners, onto, raised, volume } from "./public-parts.js";

const black = "plain/black";
// A door for the engines under a round or a flat arch: dark leaves with panes above.
function gate(kit, a, b, at, wide, high, { round = true, ring, leaf = "maroon", out = 0.2, thick = 0.5 } = {}) {
  const p = onto(kit, a, b), r = wide / 2, spring = round ? high - r : high, g = -0.35;
  kit.bar(p, at - r, at + r, g, spring, 0.03, "plain/" + leaf);
  if (round) kit.plane(Array.from({ length: 13 }, (_, i) => p(at + r * Math.cos((i * Math.PI) / 12), spring + r * Math.sin((i * Math.PI) / 12), 0.03)), black);
  if (ring) kit.arch(a, b, { at, foot: g, wide, high: high - g, thick, out, skin: ring, sides: 18, ...(round ? {} : { head: 0.2 }) });
  kit.fine(() => {
    kit.bar(p, at - 0.05, at + 0.05, g, spring, 0.08, black);
    kit.bar(p, at - r, at + r, spring - 0.12, spring + 0.08, 0.1, "plain/cream");
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (const y of [spring - 0.95, spring - 0.5]) kit.bar(p, at + s * (0.2 + (i * (r - 0.3)) / 3) - 0.13, at + s * (0.2 + (i * (r - 0.3)) / 3) + 0.13 * 1, y, y + 0.36, 0.06, "glass/slate");
    for (const s of [-1, 1]) kit.beam(p(at + s * 0.15, 0.1, 0.07), p(at + s * (r - 0.15), spring - 1.1, 0.07), 0.05, 0.12, "plain/cream");
  });
}

// A ramp of planks from a door at u down to the street, as steep as one in four.
function ramp(kit, u, v, wide) {
  const h = wide / 2, drop = (l) => 0.1 - Math.min(kit.ground(u - h, v - l), kit.ground(u + h, v - l));
  let l = 1.2;
  while (l < 7 && l < 4 * drop(l)) l += 0.4;
  const [a, b] = [u - h, u + h], [g, k] = [a, b].map((x) => kit.ground(x, v - l) + 0.04), e = v - l;
  const low = [a, b].map((x) => Math.min(kit.ground(x, v), kit.ground(x, e)) - 0.4);
  kit.quad([a, e, g], [b, e, k], [b, v, -0.02], [a, v, -0.02], "deck/plank");
  kit.quad([a, v, low[0]], [a, e, low[0]], [a, e, g], [a, v, -0.02], "boards/weathered");
  kit.quad([b, e, low[1]], [b, v, low[1]], [b, v, -0.02], [b, e, k], "boards/weathered");
  kit.quad([a, e, low[0]], [b, e, low[1]], [b, e, k], [a, e, g], "boards/weathered");
}

// The brick house on Columbia Street: a wide door between two narrow windows, three windows
// under one arch above it, stone blocks at every spring and crown, bands of teeth.
function firstHouse(kit, rebuilt) {
  const rect = [-3.5, -8.8, 3.1, 8.8], low = 4.7, top = 9, [a, b, c, d] = corners(rect), l = 6.6, m = l / 2, brick = "brick/brick", dark = "brick/darkbrick", stone = "plain/sandstone";
  const wall = kit.facade({ on: "brick", paint: "brick", trim: "brick", storeys: 2, first: low, window: "none", foot: "brick", lit: 0.3 }), p = onto(kit, a, b);
  ramp(kit, a[0] + m, a[1], 3.2);
  kit.wall(a, b, top, { ...wall, bays: 0 });
  // Toward the water five windows on each floor, on the other side a house stands close.
  kit.wall(b, c, top, { ...wall, bays: 5, window: "round", top: "round", ground: "same" });
  kit.wall(c, d, top, { ...wall, bays: 2, window: "brick", top: "brick", ground: "same" });
  kit.wall(d, a, top, { ...wall, bays: 0 });
  kit.flat([a, b, c, d], top - 0.2, "tarroof/tar");
  const rim = top + 1;
  for (const [g, h] of [[b, c], [c, d], [d, a]]) kit.parapet([g, h], top, 0.55, brick, { closed: false });
  kit.box([a[0], a[1], top], [b[0], a[1] + 0.3, rim], brick);
  if (rebuilt) kit.box([a[0] + m - 1.7, a[1], rim], [a[0] + m + 1.7, a[1] + 0.3, rim + 0.8], brick);
  // An opening with a low arch: x0 to x1, from y0 to the spring y1, rise r.
  const hole = (x0, x1, y0, y1, r, skin, out = 0.03) => {
    const h = (x1 - x0) / 2, u = x0 + h;
    kit.plane([p(x0, y0, out), p(x1, y0, out), ...Array.from({ length: 9 }, (_, i) => p(u + h * Math.cos((i * Math.PI) / 8), y1 + r * Math.sin((i * Math.PI) / 8), out))], skin);
  };
  const narrow = [0.95, l - 0.95], w = 0.42, g1 = 2.75, u0 = low + 1.05, u1 = low + 2.75;
  hole(m - 1.4, m + 1.4, -0.1, g1, 1, black);
  hole(m - 1.4, m + 1.4, u0, u1, 0.8, black);
  for (const x of narrow) for (const [y0, y1] of [[0.4, g1 + 0.1], [u0, u1]]) hole(x - w, x + w, y0, y1, 0.42, black);
  kit.fine(() => {
    // The leaves of the door, folded back into the dark.
    for (const s of [-1, 1]) {
      kit.bar(p, m + s * 1.03 - 0.35, m + s * 1.03 + 0.35, -0.1, 2.9, 0.05, "boards/maroon");
      for (const y of [0.2, 1.1, 2]) kit.bar(p, m + s * 1.03 - 0.24, m + s * 1.03 + 0.24, y, y + 0.7, 0.08, "plain/brown");
    }
    // Sashes: frames, meeting rails and lit panes.
    const sash = (x0, x1, y0, y1) => {
      kit.bar(p, x0 + 0.05, x1 - 0.05, y0 + 0.05, (y0 + y1) / 2 - 0.04, 0.05, "glass/slate");
      kit.bar(p, x0 + 0.05, x1 - 0.05, (y0 + y1) / 2 + 0.04, y1, 0.05, "glass/slate");
      kit.bar(p, x0, x1, (y0 + y1) / 2 - 0.04, (y0 + y1) / 2 + 0.04, 0.08, "plain/cream");
      for (const x of [x0, x1 - 0.05]) kit.bar(p, x, x + 0.05, y0, y1, 0.08, "plain/cream");
      kit.bar(p, x0, x1, y0, y0 + 0.06, 0.08, "plain/cream");
    };
    for (const x of narrow) sash(x - w, x + w, u0, u1), kit.bar(p, x - w, x + w, 1.62, 1.7, 0.06, "plain/brown"), kit.bar(p, x - 0.55, x + 0.55, u0 - 0.14, u0, 0.12, stone);
    for (const [x0, x1, y] of [[m - 1.4, m - 0.6, u1], [m - 0.52, m + 0.52, u1 + 0.25], [m + 0.6, m + 1.4, u1]]) sash(x0, x1, u0, y);
    for (const s of [-1, 1]) kit.bar(p, m + s * 0.56 - 0.05, m + s * 0.56 + 0.05, u0, u1 + 0.6, 0.12, "plain/cream");
    kit.bar(p, m - 1.6, m + 1.6, u0 - 0.14, u0, 0.12, stone);
    // Arches of two rings of brick with a crown stone, blocks of stone where they spring.
    for (const [x, wide, y, r] of [[m, 2.8, g1, 1], [m, 2.8, u1, 0.8], ...narrow.flatMap((x) => [[x, 2 * w, g1 + 0.1, 0.42], [x, 2 * w, u1, 0.42]])]) {
      const n = wide > 2 ? 16 : 8, t = wide > 2 ? 0.42 : 0.32, h = wide / 2;
      const at = (i, k, o) => p(x + (h + k) * Math.cos((i * Math.PI) / n), y + (r + k) * Math.sin((i * Math.PI) / n), o);
      for (let i = 0; i < n; i++) {
        kit.plane([at(i, 0, 0.12), at(i, t, 0.12), at(i + 1, t, 0.12), at(i + 1, 0, 0.12)], i % 2 ? dark : brick);
        kit.plane([at(i, t, 0), at(i + 1, t, 0), at(i + 1, t, 0.12), at(i, t, 0.12)], dark);
        kit.plane([at(i, 0, 0.12), at(i + 1, 0, 0.12), at(i + 1, 0, 0), at(i, 0, 0)], dark);
      }
      kit.bar(p, x - 0.12, x + 0.12, y + r - 0.06, y + r + t + 0.1, 0.22, stone);
    }
    for (const y of [g1 - 0.35, u1 - 0.3]) for (const [x0, x1] of [[0, 0.5], [1.4, 1.87], [l - 1.87, l - 1.4], [l - 0.5, l]]) kit.bar(p, x0, x1, y, y + 0.36, 0.17, stone);
    // Corner piers, teeth between the floors and under the parapet, blocks on the parapet.
    for (const x of [0, l - 0.42]) kit.bar(p, x, x + 0.42, -0.2, rim, 0.12, brick), kit.bar(p, x - 0.03, x + 0.45, low + 0.05, low + 0.45, 0.2, stone);
    for (const y of [low, top - 0.15]) {
      kit.bar(p, 0.42, l - 0.42, y + 0.3, y + 0.45, 0.2, brick);
      for (let x = 0.5; x < l - 0.55; x += 0.3) kit.bar(p, x, x + 0.15, y, y + 0.3, 0.16, dark);
    }
    for (const x of [0, m - 1.75, m + 1.45, l - 0.3]) kit.bar(p, x, x + 0.3, top + 0.45, top + 0.8, 0.24, stone);
    kit.bar(p, -0.05, l + 0.05, rim - 0.12, rim + 0.05, 0.22, brick);
    if (rebuilt) {
      kit.bar(p, m - 1.8, m + 1.8, rim + 0.68, rim + 0.85, 0.16, brick);
      kit.letters("REBUILT", [a[0] + m - 1.1, a[1]], [a[0] + m + 1.1, a[1]], rim + 0.22, 0.4, { ink: "sandstone", board: "brick", out: 0.1 });
      kit.letters("1888", [a[0] + m - 0.7, a[1]], [a[0] + m + 0.7, a[1]], top + 0.42, 0.4, { ink: "sandstone", board: "brick", out: 0.1 });
    }
    const [x, y] = p(l - 0.2, 0, 0.45);
    kit.box([x - 0.15, y - 0.15, 2.3], [x + 0.15, y + 0.15, 2.85], "lamp/cream", { under: true });
    kit.beam(p(l - 0.2, 2.3, 0.1), p(l - 0.2, 2.3, 0.45), 0.05, 0.05, "plain/iron");
  });
  // The map of 1884 writes a tower 40 feet high, with the bell.
  if (!rebuilt) {
    volume(kit, [-1.6, -6.4, 1.2, -3.6], top - 0.2, 10.6, { ...kit.facade({ on: "clapboard", paint: "tan", trim: "cream", foot: "wall" }), bays: 0 });
    kit.belfry({ at: [-0.2, -5], wide: 2.7, from: 10.6, high: 1.9, skin: "cream", roof: "pyramid", rise: 1.4, posts: 2, finial: 0.6 });
  }
}
const street = [[-3.5, -8.8], [3, -8.8]];
register("engine-house-1883", (raw) => raised(raw, 0.25, [0, -10], street, (kit) => firstHouse(kit, false)));
register("engine-house-1888", (raw) => raised(raw, 0.25, [0, -10], street, (kit) => firstHouse(kit, true)));

register("fire-headquarters", (raw) => raised(raw, 0.3, [0, -10], [[-12.8, -8.8], [12.8, -8.8]], (kit) => {
  const rect = [-12.8, -8.8, 12.8, 9.5], first = 5.2, eave = 8.8, brick = "brick/brick", stone = "sandstone", light = "plain/sandstone";
  const wall = kit.facade({ on: "brick", paint: "brick", trim: stone, storeys: 2, first, window: "lintelpair", every: 4.6, foot: "stone", lit: 0.35 }), none = { ...wall, every: 0, bays: 0 };
  volume(kit, rect, 0, eave, { all: wall, front: none }, { roof: "hip", rise: 3.6, over: 0.7, skin: "roof/shingle", trim: stone, deck: 0.4 });
  const path = corners(rect), [a, b] = path, p = onto(kit, a, b), c = 12.8;
  // Five arches: three great ones, a smaller one at the left, one at the right.
  for (const [x, w] of [[1.6, 1.9], [6.2, 4.1], [12.8, 4.1], [19.4, 4.1]]) gate(kit, a, b, x, w, w > 3 ? 4.15 : 3.3, { ring: brick, thick: 0.75, out: 0.1 });
  gate(kit, a, b, 23.9, 1.9, 3.3, { ring: brick, thick: 0.75, out: 0.1 });
  // The upper floor: a window, a pair, five in the middle, a pair, a window.
  const up = (u0, u1, bays, window) => kit.wall([u0, rect[1] - 0.04], [u1, rect[1] - 0.04], eave - first, { ...none, storeys: 1, first: 0, bays, window }, { from: first, foot: 0 });
  up(-12.8, -9.6, 1, "lintel");
  up(-9.6, -4.8, 1, "lintelpair");
  up(4.8, 9.6, 1, "lintelpair");
  up(9.6, 12.8, 1, "lintel");
  const mid = [-4.8, -9.25, 4.8, -8.8];
  volume(kit, mid, first - 0.2, eave + 0.9, { front: { ...none, storeys: 1, first: 0, bays: 5, window: "lintel" }, left: none, right: none, back: null });
  kit.fine(() => {
    kit.bar(p, 0, 25.6, first - 0.45, first - 0.15, 0.16, light);
    // Quoins of brick beside the windows, a frieze of teeth under the eave.
    for (const x of [0.55, 2.65, 3.6, 7.6, 18, 22, 22.95, 25.05]) for (let y = 0; y < 7; y++) kit.bar(p, x - 0.14 - (y % 2) * 0.08, x + 0.14 + (y % 2) * 0.08, first + 0.6 + y * 0.32, first + 0.82 + y * 0.32, 0.09, brick);
    const q = onto(kit, [mid[0], mid[1]], [mid[2], mid[1]]);
    kit.letters("FIRE DEPARTMENT HEADQUARTERS", [mid[0] + 0.2, mid[1]], [mid[2] - 0.2, mid[1]], eave - 0.75, 0.55, { ink: "sandstone", out: 0.07 });
    kit.bar(q, 4.1, 5.5, first - 1, first - 0.35, 0.1, light);
    kit.letters("1890", [mid[0] + 4.1, mid[1] - 0.1], [mid[0] + 5.5, mid[1] - 0.1], first - 0.92, 0.45, { ink: "brown", out: 0.03 });
    for (const x of [-3.35, 3.35]) {
      const l = p(c + x, 3.95, 0.35);
      kit.box([l[0] - 0.17, l[1] - 0.17, 3.7], [l[0] + 0.17, l[1] + 0.17, 4.25], "lamp/gold", { under: true });
      kit.pyramid(l.slice(0, 2), 0.42, 4.25, 0.25, { skin: "iron", trim: "iron", over: 0.02, finial: 0 });
    }
  });
  for (const [r, z] of [[[a, b], eave], [[b, path[2]], eave], [[path[3], a], eave]]) kit.cornice(r, z - 0.75, { high: 0.75, out: 0.35, skin: "brick", style: "corbel", every: 0.42, closed: false });
  // Above the middle a balcony on corbels and an open room under a broad roof.
  const box = [-4.9, -9.9, 4.9, -3.2], z = eave + 0.9, deck = z + 0.2;
  kit.box([box[0], box[1], z], [box[2], box[3], deck], light, { under: true });
  kit.cornice(corners(box), z - 0.75, { high: 0.75, out: 0.02, skin: "brick", style: "corbel", every: 0.55 });
  kit.walls(corners(box), 0.95, { ...none, on: "clapboard", paint: "tan", trim: "tan", storeys: 1, first: 0 }, { from: deck, foot: 0 });
  const back = [-4.4, -7.4, 4.4, -3.3];
  volume(kit, back, deck, deck + 3, { ...none, on: "shingles", paint: "tan", trim: "tan", storeys: 1, first: 0, bays: 4, window: "sash" });
  for (let i = 0; i <= 7; i++) kit.post([box[0] + 0.15 + (i * 9.5) / 7, box[1] + 0.15], deck + 0.9, deck + 2.7, 0.18, "tan");
  for (const s of [-1, 1]) for (const v of [-7.7, -5.4, -3.4]) kit.post([s * 4.75, v], deck + 0.9, deck + 2.7, 0.18, "tan");
  kit.hip(box, deck + 2.7, 1.9, { over: 0.9, trim: "tan" });
  // The same at the back, lower. In DA its broad roof breaks the south slope over a dark open side. DA gives the eave at 17.6 to 18 metres and the top of the roof at 22.
  volume(kit, [-4.35, 0.6, 4.35, 9.1], eave - 0.3, eave + 1.75, { ...none, on: "clapboard", paint: "brown", trim: "tan", storeys: 1, first: 0 }, { roof: "hip", rise: 2.3, over: 0.6, trim: "tan" });
  // The tower for hoses and bell at the back. The map of 1893 gives 65 feet, and so does CX.
  const t = [9, 2, 13, 6.3], th = 13.4;
  volume(kit, t, 0, th, { ...none, storeys: 3, first, bays: 1, window: "brick" });
  kit.cornice(corners(t), th - 0.5, { high: 0.6, out: 0.35, skin: "brick", style: "corbel", every: 0.45 });
  kit.belfry({ at: [11, 4.15], wide: 3.9, from: th, high: 2.6, skin: "tan", roof: "spire", rise: 2.8, posts: 2, finial: 0.8 });
  kit.chimney([-9, 4], eave + 1, eave + 4.4, { wide: 0.9, deep: 0.9 });
  kit.fine(() => kit.box([-12.8, -12, kit.ground(0, -10.4) - 0.2], [12.8, -8.8, kit.ground(0, -10.4) + 0.06], "deck/plank"));
}));

// The wooden houses: clapboards below, shingles above, one or two doors, a tower.
const wood = (kit, more) => kit.facade({ on: "clapboard", paint: "maroon", trim: "cream", storeys: 2, first: 4.4, window: "sash", corners: true, belts: true, shingled: true, foot: "stone", lit: 0.35, every: 3.4, ...more });
// House No. 2 follows two photographs. Warner's of about 1891 (Warner 66) shows it from Third:
// dark, with a long roof hipped at both ends, a wide window under a flat roof of its own that
// breaks the eave, and the round tower with its lantern and pole. CY, of 1903, gives the heights
// from behind: the eave at 6 m, the ridge at 8.6, that of the tower at 10.1. By then a gable had
// taken the place of the hip at the back. The arches of the front are seen from the side only.
register("engine-house-2", (raw) => raised(raw, 0.3, [0, -8], [[-6.3, -6.5], [5.5, -6.5]], (kit) => {
  for (const u of [-1.6, 3]) ramp(kit, u, -6.5, 3.4);
  const wall = wood(kit, { paint: "barn", trim: "barn", first: 3.3, corners: false, every: 4.2 }), none = { ...wall, every: 0, bays: 0 }, r = [-6.3, -6.5, 5.5, 12], eave = 5.7, ridge = 8.4;
  const path = corners(r), [a, b] = path;
  path.forEach((p, i) => kit.wall(p, path[(i + 1) % 4], eave, i ? wall : none));
  // The ridge lies toward the front, so that the slope behind it is long and low.
  const o = 0.6, m = (r[0] + r[2]) / 2, low = eave - 0.25, out = corners([r[0] - o, r[1] - o, r[2] + o, r[3] + o]), s = [m, -2.9, ridge], n = [m, 3.6, ridge], c = out.map((p) => [...p, low]);
  for (const face of [[c[0], c[1], s], [c[1], c[2], n, s], [c[2], c[3], n], [c[3], c[0], s, n]]) kit.plane(face, "roof/shingle");
  kit.eaves(out, low, { trim: "barn", over: o });
  kit.fine(() => { for (const q of [s, n]) kit.finial(q.slice(0, 2), ridge, 0.45, "barn"); });
  // Doors under arches, and over them the arches of an open gallery.
  for (const x of [4.7, 9.3]) gate(kit, a, b, x, 3.1, 3.05, { ring: "shingles/barn", thick: 0.28, out: 0.1 });
  const p = onto(kit, a, b);
  for (const x of [4.2, 7, 9.8]) {
    kit.plane([p(x - 1, 3.75, 0.03), p(x + 1, 3.75, 0.03), ...Array.from({ length: 9 }, (_, i) => p(x + Math.cos((i * Math.PI) / 8), 4.4 + 0.75 * Math.sin((i * Math.PI) / 8), 0.03))], black);
    kit.fine(() => kit.arch(a, b, { at: x, foot: 3.75, wide: 2, high: 1.45, thick: 0.2, out: 0.12, skin: "shingles/barn", sides: 10 }));
  }
  kit.fine(() => {
    kit.bar(p, 2.4, 11.6, 3.62, 3.75, 0.2, "plain/barn");
    kit.sign("ENGINE HOUSE No. 2", [-2.6, r[1]], [4.9, r[1]], 3.25, 0.36, { ink: "gold", board: "black", out: 0.16 });
  });
  // The wide window toward Third, under a flat roof that runs into the slope.
  const box = [r[0] - 0.35, 2.6, r[0] + 2.6, 5.8];
  volume(kit, box, 3.6, 6.7, { ...none, storeys: 1, first: 0, left: { ...none, storeys: 1, first: 0, bays: 1, window: "triple" } });
  kit.lean([box[0], box[1], box[2] + 1, box[3]], 6.7, 7.1, { up: "right", over: 0.3, trim: "barn" });
  // The round tower on the corner of the streets.
  const at = [-6, -5.9];
  kit.turret({ at, wide: 2.4, sides: 16, from: 0, high: 8.4, facade: { ...none, storeys: 2, first: 4, bays: 0 }, roof: "none" });
  for (let i = 0; i < 8; i++) kit.post([at[0] + 1.08 * Math.cos((i * Math.PI) / 4), at[1] + 1.08 * Math.sin((i * Math.PI) / 4)], 8.4, 9.9, 0.32, "barn");
  kit.cylinder(at, 8.35, 8.4, 1.2, 1.2, { sides: 16, skin: "plain/black", cap: true });
  kit.spire(at, 1.2, 9.9, 1.7, { sides: 16, over: 0.35, bell: 0, trim: "barn", finial: 0 });
  kit.post(at, 11.5, 15.6, 0.09, "white");
  kit.chimney([0.6, 8.2], 6, 8.8, { wide: 0.9, deep: 0.9 });
  kit.steps([0, 12], [0, 1], { wide: 1.2 });
}));

register("engine-house-3", (raw) => raised(raw, 0.3, [0, -9], [[-5.5, -7.5], [6, -7.5]], (kit) => {
  for (const u of [-2.1, 3.5]) ramp(kit, u, -7.5, 3.4);
  const wall = wood(kit, { paint: "sage" }), none = { ...wall, every: 0, bays: 0 }, r = [-5.5, -7.5, 6, 10], eave = 8;
  volume(kit, r, 0, eave, { all: wall, front: { ...wall, every: 0, bays: 4, ground: "blank", door: 1 } }, { roof: "hip", rise: 4.4, over: 0.6, trim: "cream" });
  const g = [1, -8.1, 6, -7.5], a = [r[0], r[1]], b = [r[2], r[1]];
  volume(kit, g, 4.3, eave, { front: { ...none, storeys: 1, first: 0, bays: 1, window: "pair", scales: true }, left: { ...none, storeys: 1, first: 0 }, right: { ...none, storeys: 1, first: 0 }, back: null });
  kit.wall([g[0], g[1]], [g[2], g[1]], 0.02, { ...none, on: "scales", attic: 1 }, { from: eave, foot: 0, gable: 3 });
  kit.gable([g[0], g[1], g[2], -3], eave, 3, { along: "v", over: 0.45, ends: [0.45, 0], trim: "cream" });
  gate(kit, a, b, 3.4, 3.1, 3.8, { ring: "plain/cream", thick: 0.28, out: 0.1 });
  gate(kit, [r[0], -7.53], [r[2], -7.53], 9, 3.1, 3.8, { ring: "plain/cream", thick: 0.28, out: 0.1 });
  kit.fine(() => {
    kit.box([1, -8.1, 4.15], [6, -7.5, 4.35], "plain/cream", { under: true });
    kit.sign("ENGINE HOUSE No. 3", [-5, r[1]], [0.8, r[1]], 4.5, 0.42, { ink: "gold", board: "black", out: 0.12 });
  });
  volume(kit, [-5.5, 10, 6, 14], 0, 3.4, { all: { ...none, storeys: 1, first: 0, bays: 3, window: "barn", shingled: false }, front: null }, { roof: "flat" });
  kit.lean([-5.5, 10, 6, 14], 3.4, 4.6, { up: "front", trim: "cream" });
  // The hose tower, sixty feet high as the map says.
  const at = [-3.15, 7.85];
  volume(kit, [-4.7, 6.2, -1.6, 9.5], eave - 1, 15, { ...none, storeys: 2, first: 4.4, bays: 1, window: "slit" });
  kit.belfry({ at, wide: 3.1, from: 15, high: 2.4, skin: "cream", roof: "spire", rise: 2.8, posts: 2, finial: 0.9 });
  kit.chimney([3.6, 2], eave + 2, eave + 6);
}));

register("engine-house-4", (raw) => raised(raw, 0.3, [0, -10], [[-8, -9], [7.5, -9]], (kit) => {
  for (const u of [-1.6, 4]) ramp(kit, u, -9, 3.4);
  const wall = wood(kit, { paint: "tan" }), none = { ...wall, every: 0, bays: 0 }, r = [-8, -9, 7.5, 9.2], eave = 8;
  volume(kit, r, 0, eave, { all: wall, front: { ...wall, every: 0, bays: 0 } }, { roof: "hip", rise: 5, over: 0.6, trim: "cream" });
  const a = [r[0], r[1]], b = [r[2], r[1]], p = onto(kit, a, b);
  kit.wall([-5, r[1] - 0.03], [-2, r[1] - 0.03], eave - 4.4, { ...none, storeys: 1, first: 0, bays: 1, window: "sash", corners: false }, { from: 4.4, foot: 0 });
  kit.wall([1.4, r[1] - 0.03], [7.5, r[1] - 0.03], eave - 4.4, { ...none, storeys: 1, first: 0, bays: 2, window: "pair", corners: false }, { from: 4.4, foot: 0 });
  gate(kit, a, b, 6.4, 3.1, 3.8, { ring: "plain/cream", thick: 0.28, out: 0.1 });
  gate(kit, a, b, 12, 3.1, 3.8, { ring: "plain/cream", thick: 0.28, out: 0.1 });
  kit.fine(() => {
    // The open place on the upper floor, with a rail.
    kit.bar(p, 6.1, 9, 4.7, 7.3, 0.03, black);
    kit.arch(a, b, { at: 7.55, foot: 4.7, wide: 2.9, high: 2.7, thick: 0.25, out: 0.12, skin: "plain/cream", sides: 12, head: 0.7 });
    kit.rail([-1.9, r[1] - 0.1], [1, r[1] - 0.1], 4.7, { skin: "cream", pattern: "spindles" });
    kit.sign("ENGINE HOUSE No. 4", [1.5, r[1]], [7.3, r[1]], 4.45, 0.42, { ink: "gold", board: "black", out: 0.12 });
  });
  // The tower at the corner leans in from below to its open top.
  const at = [-6.6, -7.5], h0 = 1.75, h1 = 1.25, top = 13.4, sq = (h) => corners([at[0] - h, at[1] - h, at[0] + h, at[1] + h]), g = Math.min(...sq(h0).map((q) => kit.ground(...q))) - 0.3;
  kit.solid(at[0] - h0, at[1] - h0, at[0] + h0, at[1] + h0);
  sq(h0).forEach((q, i) => {
    const j = (i + 1) % 4;
    kit.quad([...q, g], [...sq(h0)[j], g], [...sq(h1)[j], top], [...sq(h1)[i], top], "shingles/tan");
  });
  kit.fine(() => {
    for (let i = 0; i < 4; i++) {
      kit.beam([...sq(h0)[i], g], [...sq(h1)[i], top], 0.2, 0.2, "plain/cream", { ends: false });
      const m = sq(1.52), q = onto(kit, m[i], m[(i + 1) % 4]);
      for (const y of [5.6, 9.4]) {
        kit.bar(q, 1.52 - 0.42, 1.52 + 0.42, y, y + 1.3, 0.14, "plain/cream");
        kit.bar(q, 1.52 - 0.3, 1.52 + 0.3, y + 0.1, y + 1.2, 0.17, black);
      }
    }
  });
  kit.belfry({ at, wide: 2.6, from: top, high: 2.3, skin: "cream", roof: "spire", rise: 3, posts: 2, finial: 1 });
  const small = { wide: 1.8, high: 1.4, rise: 0.9, deep: 2.4, z: eave + 0.7, facade: { ...none, storeys: 1, first: 0, bays: 1, window: "sash", belts: false } };
  kit.dormer([1.5, r[1] + 1], "front", small);
  for (const v of [-2, 4]) kit.dormer([r[2] - 1, v], "right", small);
  volume(kit, [7.5, 3, 9.7, 7], 0, 3.2, { all: { ...none, storeys: 1, first: 0, bays: 1, window: "sash" }, left: null });
  kit.lean([7.5, 3, 9.7, 7], 3.2, 4, { up: "left", trim: "cream" });
  kit.chimney([2.8, 4], eave + 2.4, eave + 6.8);
}));

// Fremont at the outlet of Lake Union: the Shorey House, the tannery, the saw mill and the
// planing mill of the Fremont Milling Company, the logs before the mill, and the depot. docs/research/fremont.md has the
// pictures and the measures.
//
// The five buildings stand on the plans of the map of 1893. The heights of the works come from
// seattle/fits/fit_fremont.py, which solves four photographs together, and are good to about
// half a metre. The Shorey House follows a portrait of about 1890. Its heights are reckoned from
// the men on its porch. Not seen in any picture: the back of the hotel, the north side of the
// tannery, the west side of the depot and what is inside the mills.
import { register } from "./index.js";
import { corners, grow } from "../build.js";
import { barrels, gap, hall, logway, lumber, onDeck, pipe } from "./works-parts.js";

const { hypot, max, min, round } = Math;

// A roof hipped at both ends over an L whose two wings are equally deep. path runs from the outer
// corner along the front wing: outer corner, end, end, inner corner, end of the side wing, end.
function bentHip(kit, path, z, rise, { over = 0.7, skin = "roof/shingle", trim = "white", deep = 0.2 } = {}) {
  const [a, b, , , , f] = path, unit = (p, q) => { const l = hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l, l]; };
  const e = unit(a, b), s = unit(a, f), n = [-e[1], e[0]], m = [s[1], -s[0]];
  const half = abs2(path) / 2, slope = rise / half, low = z - over * slope;
  // The place at `half` from both outer walls, and the ends of the two ridges.
  const turn = (half - half * (n[0] * m[0] + n[1] * m[1])) / (e[0] * m[0] + e[1] * m[1]);
  const j = [a[0] + e[0] * turn + n[0] * half, a[1] + e[1] * turn + n[1] * half], top = z + rise;
  const r = [a[0] + e[0] * (e[2] - half) + n[0] * half, a[1] + e[1] * (e[2] - half) + n[1] * half];
  const q = [a[0] + s[0] * (s[2] - half) + m[0] * half, a[1] + s[1] * (s[2] - half) + m[1] * half];
  const [A, B, C, G, D, F] = grow(path, over).map((p) => [...p, low]), [J, R, Q] = [j, r, q].map((p) => [...p, top]);
  for (const face of [[A, B, R, J], [B, C, R], [C, G, J, R], [G, D, Q, J], [D, F, Q], [F, A, J, Q]]) kit.plane(face, skin);
  kit.band(path, low - deep, low, over, "plain/" + trim, { top: false });
  return { ridge: [r, j, q], top };
  function abs2(p) {
    // Depth of the front wing.
    return (p[2][0] - p[1][0]) * n[0] + (p[2][1] - p[1][1]) * n[1];
  }
}

register("shorey-house", (kit, record, plan) => {
  const first = 3.75, high = 7.1, trim = "white", dark = "slate", floor = 0;
  // Outer corner, along Ewing Avenue, back, the inner corner, and the wing on Lake Avenue.
  const path = [[-8.13, -4.75], [8.13, -4.75], [8.13, 4.75], [-0.9, 4.75], [-3, 12.35], [-12.17, 9.85]], [a, b, c, g, e, f] = path;
  const front = kit.facade({ on: "clapboard", paint: "white", trim: dark, storeys: 2, first, window: "sash", ground: "door", door: 3, bays: 6, corners: true, foot: "boards", lit: 0.5 });
  const plain = { ...front, ground: "same" };
  // The entrance cuts the corner of the ground floor. The wall above it keeps its corner.
  const cut = 1.5, on = (p, q, x) => kit.onWall(p, q)(x, 0, 0).slice(0, 2), side = hypot(f[0] - a[0], f[1] - a[1]), k = on(a, b, cut), h = on(f, a, side - cut);
  kit.wall(k, b, first, { ...front, storeys: 1 });
  kit.wall(h, k, first, { ...front, storeys: 1, bays: 1, door: 0 });
  kit.wall(f, h, first, { ...front, storeys: 1, bays: 5, door: 2 });
  kit.wall(a, b, high - first, { ...plain, storeys: 1, ground: "same", first: high - first }, { from: first });
  kit.wall(f, a, high - first, { ...plain, storeys: 1, bays: 5, first: high - first }, { from: first });
  kit.wall(b, c, high, { ...plain, bays: 2 });
  kit.wall(c, g, high, { ...plain, bays: 3 });
  kit.wall(g, e, high, { ...plain, bays: 2 });
  kit.wall(e, f, high, { ...plain, bays: 2 });
  bentHip(kit, path, high, 2.15, { trim: dark });
  kit.flat([a, k, h], first, "deck/white");
  // Pairs of brackets under the eaves.
  kit.fine(() => {
    for (const [p, q, n] of [[a, b, 6], [f, a, 5]]) {
      const wall = kit.onWall(p, q), l = hypot(q[0] - p[0], q[1] - p[1]);
      for (let i = 0; i <= n; i++) for (const o of [-0.17, 0.17]) {
        const x = min(l - 0.12, max(0.12, (l * i) / n + (i ? (i < n ? 0 : -0.35) : 0.35) + o));
        kit.beam(wall(x, high - 0.95, 0.06), wall(x, high - 0.52, 0.42), 0.09, 0.16, "plain/" + trim, { ends: false });
        kit.beam(wall(x, high - 0.2, 0), wall(x, high - 0.44, 0.6), 0.09, 0.14, "plain/" + trim);
      }
      kit.bar(wall, 0, l, high - 1.05, high - 0.95, 0.05, "plain/" + dark);
    }
  });
  // The gallery of two floors on both streets. Its outer corner is sharp, but no post stands
  // there: the steps go up between the first two.
  const o = [-9.72, -6.45], r = [8.13, -6.45], deck = [o, r, b, a, f, [-13.95, 9.95]];
  kit.flat(deck, floor, "deck/plank");
  kit.flat(deck, first - 0.32, "deck/white");
  kit.flat(deck, first, "deck/plank");
  const edge = [deck[5], o, r];
  kit.band(edge, first - 0.34, first + 0.02, 0.08, "plain/" + trim, { closed: false });
  for (const [p, q] of [[edge[0], o], [o, r]]) {
    const l = hypot(q[0] - p[0], q[1] - p[1]), wall = kit.onWall(p, q);
    kit.wall(p, q, 0.02, { ...plain, on: "boards", paint: "weathered", trim: "weathered", bays: 0, storeys: 1, corners: false });
    const posts = round(l / 2.9), gapped = p === o ? 0 : posts;
    for (let i = 0; i <= posts; i++) {
      // The first post on either side stands back from the corner.
      const x = i === gapped ? (gapped ? l - 1.75 : 1.75) : i === 0 || i === posts ? (i ? l - 0.1 : 0.1) : (l * i) / posts + (gapped ? -0.35 : 0.35);
      const at = wall(x, 0, -0.14).slice(0, 2);
      kit.post(at, floor, first - 0.34, 0.15, "plain/" + trim);
      kit.fine(() => {
        kit.box([at[0] - 0.13, at[1] - 0.13, first - 0.98], [at[0] + 0.13, at[1] + 0.13, first - 0.9], "plain/" + trim);
        // Sawn brackets on either side of the head.
        for (const s of [-1, 1]) {
          kit.beam(wall(x, first - 0.88, -0.14), wall(x + s * 0.5, first - 0.4, -0.14), 0.05, 0.11, "plain/" + trim, { ends: false });
          kit.beam(wall(x + s * 0.12, first - 0.5, -0.14), wall(x + s * 0.52, first - 0.5, -0.14), 0.05, 0.07, "plain/" + trim, { ends: false });
        }
      });
    }
    kit.fine(() => {
      const high = 0.86, from = p === o ? 4.9 : 0;
      kit.screen(wall(from, first + 0.08, -0.05), wall(l, first + 0.08, -0.05), high - 0.12, "lattice", trim);
      kit.bar(wall, 0, l, first + high - 0.05, first + high + 0.03, 0.05, "plain/" + trim);
    });
  }
  // The name on a board in the place of the first length of the rail.
  const wall = kit.onWall(o, r);
  kit.bar(wall, 0, 4.9, first + 0.06, first + 0.82, 0.02, "boards/white");
  kit.letters("SHOREY HOUSE", wall(0.25, 0, 0).slice(0, 2), wall(4.7, 0, 0).slice(0, 2), first + 0.24, 0.42, { ink: "slate", out: 0.05 });
  // A plank walk a step lower goes round the porch. At the corner wide steps lead down to the
  // street, and along Ewing Avenue a rail stands on its boarded edge.
  const walk = grow(edge, 2.1, false), [far, tip, end] = walk, level = -0.2;
  const back1 = (p, q, x) => { const l = hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) * x) / l, p[1] + ((q[1] - p[1]) * x) / l]; };
  const west = back1(tip, far, 2.6), east = back1(tip, end, 2.6), rim = [far, west, east, end];
  kit.flat([far, west, east, end, r, o, edge[0]], level, "deck/plank");
  for (let i = 0; i < 3; i++) kit.wall(rim[i], rim[i + 1], 0.02, { ...plain, on: "boards", paint: "weathered", trim: "weathered", bays: 0, storeys: 1, corners: false }, { from: level, foot: min(kit.ground(...rim[i]), kit.ground(...rim[i + 1])) - 0.2 - level });
  const out = [east[1] - west[1], west[0] - east[0]], wide = hypot(...out);
  kit.steps([(west[0] + east[0]) / 2, (west[1] + east[1]) / 2], out, { wide: wide - 0.3, top: level, skin: "plank", sides: "weathered" });
  kit.fine(() => {
    const p = kit.onWall(east, end), l = hypot(end[0] - east[0], end[1] - east[1]), n = round(l / 2.2);
    for (let i = 0; i <= n; i++) kit.post(p(min(l - 0.08, max(0.08, (l * i) / n)), 0, 0.02).slice(0, 2), level - 0.6, level + 1.05, 0.13, "plain/weathered");
    for (const z of [0.55, 0.98]) kit.beam(p(0, level + z, 0.02), p(l, level + z, 0.02), 0.06, 0.12, "plain/weathered");
  });
  // Three chimneys, two over the front wing and one over the other.
  kit.chimney([-5.4, 1], high + 1, high + 3.7, { wide: 0.72, deep: 0.72, skin: "brick/brick" });
  kit.chimney([4.4, 0.6], high + 1, high + 3.5, { wide: 0.72, deep: 0.72, skin: "brick/brick" });
  kit.chimney([-7.4, 8.6], high + 0.8, high + 3.3, { wide: 0.72, deep: 0.72, skin: "brick/brick" });
  // The kitchen and the sheds in the angle behind, one floor high.
  const low = kit.facade({ on: "clapboard", paint: "white", trim, window: "cottage", first: 2.9, bays: 2, foot: "boards", lit: 0.4 });
  const yard = [-0.2, 4.75, 5.6, 9.3], back = corners(yard);
  for (const i of [1, 2, 3]) kit.wall(back[i], back[(i + 1) % 4], 2.9, { ...low, bays: i === 2 ? 2 : 1 });
  kit.lean(yard, 2.9, 3.6, { up: "front", over: 0.25, trim });
  kit.chimney([4.6, 7.6], 2.9, 5.2, { wide: 0.5, deep: 0.5, skin: "brick/brick" });
  for (const [l, p, q, s] of [[-9.72, -6.45, 8.13, -4.75], [-12.4, -4.5, -8, 9.5], [-0.2, 4.75, 5.6, 9.3]]) kit.solid(l, p, q, s);
});

register("kellogg-tannery", (kit, record, plan) => {
  onDeck(kit);
  // The three storeys end 3.6 m short of the west end, where the map has the boiler in a strip
  // of one storey. Every opening of the lake side is measured in photograph DH.
  const { w, d } = plan.q, high = 8.6, STRIP = 3.6, W = w / 2, D = d / 2, at = STRIP / 2, long = w - STRIP, x0 = -W + STRIP;
  const f = kit.facade({ on: "boards", paint: "pile", trim: "weathered", storeys: 3, first: 3, window: "barn", foot: "boards", bays: 0, lit: 0.3 });
  const m = hall(kit, { at: [at, 0], size: [long, d], high, rise: 6.9, along: "u", facade: f, end: { ...f, bays: 6, attic: 3 }, over: 0.35, skip: ["back"] });
  const [a, b, c, e] = m.path;
  kit.wall(c, e, high, { ...f, bays: 9 });
  // The strip of the boiler under a roof that leans on the west wall.
  const low = 2.6, top = 4.7, g = { ...f, storeys: 1, first: low };
  kit.wall([x0, D], [-W, D], low, g, { top: [[STRIP, low], [0, top]] });
  kit.wall([-W, D], [-W, -D], low, { ...g, bays: 3 });
  kit.wall([-W, -D], [x0, -D], low, g, { top: [[STRIP, top], [0, low]] });
  kit.lean([-W, -D, x0, D], low, top, { up: "right", over: 0.25, trim: "weathered" });
  const p = kit.onWall(a, b);
  // These count from the other bank, so they belong to the shell.
  {
    for (const [x, z, wide, tall] of [[2.35, 7.45, 0.75, 0.75], [13.05, 7.3, 0.75, 0.7], [31.1, 4.7, 0.65, 0.8], [26.8, 5, 0.6, 0.75], [35.6, 4.6, 0.55, 0.75]]) kit.bar(p, x, x + wide, z, z + tall, 0.03, "plain/black");
    // Shutters and new boards, paler than the wall.
    for (const [x, z, wide, tall] of [[13.05, 8, 0.75, 0.45], [27, 7.1, 0.7, 1], [35.7, 7.1, 0.7, 1], [31, 4.35, 0.85, 0.3], [6.8, 1, 0.6, 1.1], [11.1, 1, 0.6, 1.2], [24.2, 0.9, 0.6, 1.1], [27.3, 0.8, 0.75, 1.2]]) kit.bar(p, x, x + wide, z, z + tall, 0.025, "plain/tan");
  }
  kit.fine(() => {
    // A round opening high in the east gable.
    kit.cylinder([W - 0.05, 0], 0, 0, 0.01, 0.01, { sides: 4, skin: "plain/black", cap: false });
    const q = kit.onWall(b, c), ring = Array.from({ length: 12 }, (_, i) => [0.42 * Math.cos((i * Math.PI) / 6), 0.42 * Math.sin((i * Math.PI) / 6)]);
    kit.plane(ring.map(([x, z]) => q(d / 2 + x, high + 4.7 + z, 0.05)), "plain/canvas");
  });
  // On the lake side a gallery at the second floor with a boarded rail, and on it the privy, which
  // the map draws with two floors.
  const v = -D, out = 2.2, l = x0 + 12, r = x0 + 26.3, floor = 2.9;
  kit.box([l, v - out, floor - 0.18], [r, v, floor], "deck/weathered", { under: true });
  kit.box([l + 2.1, v - 1.8, floor], [l + 6.3, v, 5.4], "boards/weathered");
  kit.lean([l + 2, v - 1.9, l + 6.4, v], 5.4, 6.2, { up: "back", over: 0.12, trim: "weathered" });
  kit.solid(l, v - out, r, v);
  gap(kit, a, b, 19.4, { from: floor, wide: 1.1, high: 2 });
  kit.quad([l + 6.4, v - out, floor], [r, v - out, floor], [r, v - out, floor + 0.95], [l + 6.4, v - out, floor + 0.95], "boards/canvas");
  kit.quad([r, v - out + 0.04, floor], [l + 6.4, v - out + 0.04, floor], [l + 6.4, v - out + 0.04, floor + 0.95], [r, v - out + 0.04, floor + 0.95], "boards/canvas");
  kit.fine(() => {
    for (let i = 0; i <= 5; i++) {
      const u = l + 0.15 + ((r - l - 0.3) * i) / 5;
      kit.beam([u, v, 0.9], [u, v - out + 0.15, floor - 0.2], 0.12, 0.14, "timber/pile", { ends: false });
    }
  });
  // A hut on the corner of the platform, with the stairs to the second floor behind it.
  kit.box([W + 0.05, v + 0.2, 0], [W + 2, v + 2.4, 2.9], "boards/weathered");
  kit.lean([W, v + 0.1, W + 2.1, v + 2.5], 2.9, 3.5, { up: "back", over: 0.2, trim: "weathered" });
  kit.fine(() => {
    for (const u of [W + 0.25, W + 1.25]) kit.beam([u, v + 6.9, 0.1], [u, v + 2.7, 3.1], 0.08, 0.26, "timber/weathered");
    for (let i = 0; i < 15; i++) kit.box([W + 0.25, v + 6.8 - i * 0.285, 0.12 + i * 0.205], [W + 1.25, v + 7.08 - i * 0.285, 0.17 + i * 0.205], "deck/plank", { under: true });
  });
  // The roof was laid in two lengths: a pale strip runs along the joint. Two hatches near the ridge.
  const on = (u, down, up = 0.06) => [u, -D * down, m.top - 6.9 * down + up];
  kit.plane([on(x0 - 0.3, 0.42), on(W + 0.3, 0.42), on(W + 0.3, 0.4, 0.1), on(x0 - 0.3, 0.4, 0.1)], "plain/tan");
  for (const x of [13.9, 24.2]) kit.plane([on(x0 + x - 0.55, 0.2, 0.2), on(x0 + x + 0.55, 0.2, 0.2), on(x0 + x + 0.55, 0.1, 0.12), on(x0 + x - 0.55, 0.1, 0.12)], "plain/iron");
  // A square shaft of boards on the ridge, and the stack of the boiler, 65 feet on the map.
  const s = x0 + 19.1;
  kit.box([s - 0.75, -0.75, m.top - 0.9], [s + 0.75, 0.75, m.top + 3.5], "boards/weathered");
  kit.fine(() => { for (const z of [m.top + 0.3, m.top + 3.2]) kit.band(corners([s - 0.75, -0.75, s + 0.75, 0.75]), z, z + 0.18, 0.06, "plain/weathered"); });
  pipe(kit, [x0 - 0.9, v + 3.8], 3.4, 22, { wide: 0.75, guys: 0 });
});

register("fremont-mill", (kit, record, plan) => {
  // The front looks west to the boilers and the right end south over the lake.
  onDeck(kit);
  const { w, d } = plan.q, high = 5.3, f = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", storeys: 2, first: 3.1, window: "barn", foot: "posts", bays: 0, lit: 0.35 });
  const m = hall(kit, { size: [w, d], high, rise: 5.05, along: "u", facade: { ...f, bays: 13, ground: "blank", door: 1 }, over: 0.55, ends: [0.5, 0.5], skip: ["left", "right"] });
  const [a, b, c, e] = m.path, pale = { ...f, paint: "canvas" };
  // Both ends are open below. The gable over them is closed with upright boards, with a door
  // for the hoist.
  for (const [p, q] of [[b, c], [e, a]]) {
    kit.wall(p, q, 1.5, pale, { from: high - 1.5, gable: 5.05, foot: 0 });
    const on = kit.onWall(p, q);
    for (const [x0, x1] of [[0, 2.3], [d - 1.7, d]]) kit.bar(on, x0, x1, -0.1, high - 1.5, 0.02, "boards/canvas");
    kit.quad(on(2.3, 0, -0.8), on(d - 1.7, 0, -0.8), on(d - 1.7, high - 1.5, -0.8), on(2.3, high - 1.5, -0.8), "plain/black");
    kit.fine(() => {
      kit.bar(on, d / 2 - 0.4, d / 2 + 1.3, high + 0.4, high + 2.7, 0.03, "plain/black");
      for (const x of [d * 0.38, d * 0.62]) kit.bar(on, x - 0.13, x + 0.13, -0.1, high - 1.5, 0.02, "timber/pile");
    });
  }
  // The slide, beside the platform at the end.
  logway(kit, [w / 2, d / 2 - 2.6], [1, 0], { long: 17, wide: 3.2, top: 1.6, end: -2.6 });
  // The boiler house under a roof that carries on the slope of the mill, with two stacks.
  const l = 1.6, r = 14.2, v = -d / 2, out = 8.4, low = 2.7, g = { ...f, storeys: 1, first: low, bays: 4, ground: "same" };
  kit.wall([l, v - out], [r, v - out], low, g);
  for (const [p, q, top] of [[[r, v - out], [r, v], [[out, high - 0.4], [0, low]]], [[l, v], [l, v - out], [[out, low], [0, high - 0.4]]]]) kit.wall(p, q, low, { ...g, bays: 2 }, { top });
  kit.plane([[l - 0.4, v - out - 0.5, low - 0.15], [r + 0.4, v - out - 0.5, low - 0.15], [r + 0.4, v, high - 0.3], [l - 0.4, v, high - 0.3]], "roof/shingle");
  gap(kit, [r, v - out], [r, v], out * 0.55, { wide: 2.4, high: 2.3 });
  for (const y of [v - 0.8, v - 2.8]) pipe(kit, [6.6, y], 3, 19.6, { wide: 0.95, guys: 5, low: 4 });
  kit.solid(l, v - out, r, v);
  // The stair on the west wall.
  kit.fine(() => {
    for (const y of [v - 0.25, v - 1.15]) kit.beam([-3.4, y, 0.1], [-9.4, y, 3.2], 0.08, 0.26, "timber/weathered");
    for (let i = 0; i < 16; i++) kit.box([-3.8 - i * 0.375, v - 1.15, 0.2 + i * 0.194], [-3.5 - i * 0.375, v - 0.25, 0.25 + i * 0.194], "deck/plank", { under: true });
  });
  barrels(kit, -w / 2 + 5, w / 2 - 5, m.top, { along: "u", every: 8 });
});

register("fremont-planing-mill", (kit, record, plan) => {
  // The front looks west. Both ends are open under the gable, as the broken line on the map says.
  const { w, d } = plan.q, high = 4.4, rise = 3.95, f = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", storeys: 1, first: high, window: "barn", foot: "posts", bays: 0, lit: 0.35 });
  const m = hall(kit, { size: [w, d], high, rise, along: "u", facade: { ...f, bays: 5 }, over: 0.5, ends: [0.45, 0.45], skip: ["left", "right"] }), [a, b, c, e] = m.path;
  for (const [p, q] of [[b, c], [e, a]]) {
    kit.wall(p, q, 1.1, { ...f, paint: "canvas" }, { from: high - 1.1, gable: rise, foot: 0 });
    const on = kit.onWall(p, q);
    kit.quad(on(0, 0, -1), on(d, 0, -1), on(d, high - 1.1, -1), on(0, high - 1.1, -1), "plain/black");
    kit.fine(() => { for (const x of [0.13, d / 3, (2 * d) / 3, d - 0.13]) kit.bar(on, x - 0.13, x + 0.13, kit.ground(p[0], p[1]) - 0.2, high - 1.1, 0.02, "timber/pile"); });
  }
  // Seven small vents along the ridge, seen from the lake, where the photograph of 1892 has them.
  for (const k of [0.09, 0.23, 0.35, 0.46, 0.6, 0.775, 0.925]) {
    const u = w / 2 - w * k;
    kit.box([u - 0.28, -0.28, m.top - 0.3], [u + 0.28, 0.28, m.top + 0.7], "boards/weathered", { under: true });
  }
  // The boiler house and its stack, and the bin for shavings at the north.
  const v = -d / 2, out = 6.3, g = { ...f, bays: 3, first: 2.9 };
  for (const [l, r, deep, low, bays] of [[-4.6, 6.1, out, 2.9, 3], [-10.8, -5.2, 5.2, 3.6, 0]]) {
    kit.wall([l, v - deep], [r, v - deep], low, { ...g, first: low, bays });
    for (const [p, q, top] of [[[r, v - deep], [r, v], [[deep, high - 0.3], [0, low]]], [[l, v], [l, v - deep], [[deep, low], [0, high - 0.3]]]]) kit.wall(p, q, low, { ...g, first: low, bays: 0 }, { top });
    kit.plane([[l - 0.3, v - deep - 0.4, low - 0.1], [r + 0.3, v - deep - 0.4, low - 0.1], [r + 0.3, v, high - 0.2], [l - 0.3, v, high - 0.2]], "roof/shingle");
    kit.solid(l, v - deep, r, v);
  }
  gap(kit, [-4.6, v - out], [6.1, v - out], 8.6, { wide: 2.2, high: 2.3 });
  pipe(kit, [-2.2, v - 4.7], 2.6, 20, { wide: 0.95, guys: 6, low: 3 });
  // Lumber as it came from the planers, thrown up in heaps at the lake side, beyond the track.
  for (const [u, y, t] of [[-7, d / 2 + 7.4, 2.4], [6, d / 2 + 7.2, 2.7]]) lumber(kit, [u, y], { high: t });
});

register("fremont-depot", (kit, record, plan) => {
  // A small dark house in the middle of a wide hipped roof that covers the platform round it.
  const { w, d } = plan.q, high = 3.15, trim = "barn", paint = "brown", r = [-w / 2 + 2, -d / 2 + 1.6, w / 2 - 2, d / 2 - 1.6], p = corners(r);
  const f = kit.facade({ on: "clapboard", paint, trim, window: "sash", first: high, bays: 6, foot: "boards", ground: "door", door: 2, corners: true, lit: 0.6 });
  p.forEach((q, i) => kit.wall(q, p[(i + 1) % 4], high, i % 2 ? { ...f, bays: 1, ground: "same" } : f));
  const deck = corners([-w / 2 - 2.2, -d / 2 - 1.4, w / 2 + 2.2, d / 2 + 1.4]), low = min(...deck.map((q) => kit.ground(...q))) - 0.2;
  kit.flat(deck, -0.02, "deck/plank");
  deck.forEach((q, i) => { const s = deck[(i + 1) % 4]; kit.quad([...q, low], [...s, low], [...s, -0.02], [...q, -0.02], "boards/weathered"); });
  kit.hip([-w / 2, -d / 2, w / 2, d / 2], high - 0.45, 2.65, { over: 0.1, skin: "roof/shingle", trim });
  kit.fine(() => {
    // Struts from the wall to the eaves.
    p.forEach((q, i) => {
      const s = p[(i + 1) % 4], l = hypot(s[0] - q[0], s[1] - q[1]), n = max(1, round(l / 3)), on = kit.onWall(q, s), out = (i % 2 ? 2 : 1.6) - 0.1;
      for (let j = 0; j <= n; j++) {
        const x = min(l - 0.1, max(0.1, (l * j) / n));
        kit.beam(on(x, high - 1.6, 0.05), on(x, high - 0.55, out), 0.12, 0.14, "plain/" + trim, { ends: false });
      }
    });
  });
  kit.chimney([-w * 0.06, 0], high + 1.2, high + 3.3, { wide: 0.7, deep: 0.7, skin: "brick/brick" });
  kit.sign("FREMONT", [w / 2 - 0.02, -1.35], [w / 2 - 0.02, 1.35], high - 1.05, 0.5, { board: "white", ink: "black" });
  kit.sign("FREMONT", [-w / 2 + 0.02, 1.35], [-w / 2 + 0.02, -1.35], high - 1.05, 0.5, { board: "white", ink: "black" });
});

// Piles that stand in the lake in the photograph of 1892, and their tops above the water.
const PILES = [[1610.3, 4330.2, 3.4], [1642.8, 4303, 1.8], [1603.2, 4316.7, 1.8]];
// Logs as they lie in the lake before the mill: two rafts, the booms round them, piles to tie up
// to, and the skids on the bank below the railway where trains were unloaded. The edge of the raft
// before the mill follows the photograph of about 1891, the raft in the east and the piles that of
// 1892. Which log lies where is made up. The frame is the scene's own, moved to the record.
register("fremont-booms", (kit, record, plan) => {
  const [X, Y] = record.at, water = 0;
  // A log afloat, eight sided, with a cut face at either end.
  const log = (p, q, r, z, skin = "log/brown") => {
    const l = hypot(q[0] - p[0], q[1] - p[1]) || 1, s = [(p[1] - q[1]) / l, (q[0] - p[0]) / l], sides = 8;
    const ring = (o, k) => Array.from({ length: sides }, (_, i) => { const a = ((i + 0.5) * Math.PI * 2) / sides; return [o[0] - X + s[0] * r * k * Math.cos(a), o[1] - Y + s[1] * r * k * Math.cos(a), o[2] + r * k * Math.sin(a)]; });
    const a = ring([...p, z], 1), b = ring([...q, z], 0.86);
    // What is under water is not drawn.
    for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; if (max(a[i][2], a[j][2]) > water - 0.05) kit.quad(a[i], b[i], b[j], a[j], skin); }
    kit.fine(() => {
      kit.plane(a, "plain/tan");
      kit.plane(b, "plain/tan");
    });
  };
  let seed = 7;
  const chance = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const within = (ring, x, y) => ring.reduce((on, [a, b], i) => { const [c, d] = ring[(i + ring.length - 1) % ring.length]; return b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a ? !on : on; }, false);
  // `loose` is how much water is between the logs.
  const raft = (ring, way, loose = 1) => {
    const across = [-way[1], way[0]], s = ring.map(([x, y]) => x * across[0] + y * across[1]), t = ring.map(([x, y]) => x * way[0] + y * way[1]);
    for (let o = min(...s) + 0.7; o < max(...s); o += 0.72 + (0.33 + 0.75 * chance()) * loose)
      for (let a = min(...t) + 6 * chance(); a < max(...t); ) {
        const long = 9 + 9 * chance(), r = 0.3 + 0.32 * chance() ** 2, turn = (chance() - 0.5) * 0.9 * loose, at = (v, k) => [v * way[0] + (o + turn * k) * across[0], v * way[1] + (o + turn * k) * across[1]];
        const [p, q] = [at(a, 0), at(a + long, 1)];
        if (within(ring, ...p) && within(ring, ...q)) log(p, q, r, water + r * 0.25, chance() < 0.7 ? "log/weathered" : "log/brown");
        a += long + 0.4 + (0.1 + 2.5 * chance()) * loose;
      }
  };
  raft([[1459, 4281], [1486, 4253], [1501, 4239], [1546, 4298], [1530, 4318], [1512, 4330], [1498, 4311], [1476, 4300]], [0.69, -0.724]);
  // In 1892 the logs in the east lie side by side, square to the line of sight, and the raft ends some 35 m out.
  raft([[1622, 4283], [1636, 4263], [1656, 4252], [1672, 4256], [1686, 4274], [1684, 4312], [1672, 4318], [1656, 4307], [1645, 4300], [1628, 4295]], [0.726, 0.687], 0.12);
  raft([[1640, 4309], [1641, 4321], [1662, 4326], [1668, 4319], [1654, 4311]], [0.8, 0.6], 0.3);
  const boom = (line) => line.slice(1).forEach((q, i) => {
    const p = line[i], l = hypot(q[0] - p[0], q[1] - p[1]), n = max(1, round(l / 14)), at = (k) => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n];
    for (let k = 0; k < n; k++) log(at(k + 0.03), at(k + 0.97), 0.3, water + 0.04, "log/weathered");
  });
  boom([[1456, 4284], [1485, 4251], [1501, 4236], [1549, 4299], [1590, 4262]]);
  boom([[1534, 4444], [1548, 4412], [1575, 4394], [1598, 4376], [1617, 4344], [1603, 4312], [1549, 4299]]);
  for (const [x, y, high] of PILES) kit.cylinder([x - X, y - Y], water - 3, water + high, 0.3, 0.26, { sides: 8, skin: "timber/pile" });
  // The skids, from the edge of the railway into the water.
  const [a, b] = [[1609, 4387], [1660, 4334]], l = hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], up = [-e[1], e[0]], top = 3, n = round(l / 2.6);
  for (let i = 0; i <= n; i++) {
    const s = (l * i) / n, o = [a[0] + e[0] * s - X, a[1] + e[1] * s - Y];
    kit.beam([o[0] - up[0] * 3, o[1] - up[1] * 3, water - 0.8], [o[0] + up[0] * 11.5, o[1] + up[1] * 11.5, top], 0.34, 0.34, "log/weathered");
  }
});

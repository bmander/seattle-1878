// Latona, Brooklyn and Ravenna, on the north shore of Portage Bay. What is measured and
// what is a guess is told in docs/research/brooklyn.md.
//
//   latona-bridge-trusses  the span over the deep water. The deck is a street of its own
//   latona-hotel           the house beside the bridge, off a photograph of early 1891
//   latona-school          off two pictures, of about 1891 and of 1900
//   brooklyn-italianate    two houses in the view from Denny Hall of about 1896
//   brooklyn-farmhouse
//   ravenna-mill           off a photograph of Ravenna by Warner
import { register } from "./index.js";
import { corners, onto, raised, volume } from "./public-parts.js";
import { opening } from "./church-parts.js";

const TAU = 2 * Math.PI;
const ring = ([u, v], r, n, turn = 0.5) => Array.from({ length: n }, (_, i) => [u + r * Math.cos(((i + turn) * TAU) / n), v + r * Math.sin(((i + turn) * TAU) / n)]);

// The frame lies on the east truss, v runs north along the deck. The west truss stands across
// the deck. Long inclined ends, a top chord over the three middle panels, braces of timber that
// rise to it and rods of iron between them. The ends and the height are measured, the rest is
// read off the picture.
register("latona-bridge-trusses", (kit, record, plan) => {
  const half = plan.q.d / 2, high = 6.8, across = 15.2, n = 5, bay = (2 * half) / n, wood = "timber/tan", iron = "plain/iron";
  const v = (i) => -half + i * bay;
  for (const u of [0, -across]) {
    const low = (i) => [u, v(i), 0.2], top = (i) => [u, v(i), high];
    kit.beam(low(0), low(n), 0.35, 0.4, wood);
    kit.beam(low(0), top(1), 0.36, 0.36, wood, { ends: false });
    kit.beam(low(n), top(n - 1), 0.36, 0.36, wood, { ends: false });
    kit.beam([u, v(1) - 0.2, high], [u, v(n - 1) + 0.2, high], 0.36, 0.38, wood);
    // Struts lean from the middle outward, and rods hang from the chord.
    for (const [a, b] of [[2, 1], [3, 4]]) kit.beam(low(a), top(b), 0.26, 0.28, wood, { ends: false });
    kit.fine(() => {
      for (let i = 1; i < n; i++) for (const o of [-0.13, 0.13]) kit.cylinder([u + o, v(i)], 0, high + 0.2, 0.03, 0.03, { sides: 6, skin: iron });
      for (const [a, b] of [[2, 3], [3, 2]]) kit.beam(low(a), top(b), 0.12, 0.16, wood, { ends: false });
      for (let i = 1; i < n; i++) kit.box([u - 0.24, v(i) - 0.24, high + 0.19], [u + 0.24, v(i) + 0.24, high + 0.25], iron);
    });
    // The rail of the deck runs on through the span.
    kit.fine(() => {
      for (const z of [0.62, 1.15]) kit.beam([u + (u ? 0.25 : -0.25), -half, z], [u + (u ? 0.25 : -0.25), half, z], 0.07, 0.15, "plain/white");
    });
  }
  // Beams across the top with a crossing of light timbers between them.
  for (let i = 1; i < n; i++) kit.beam([0.3, v(i), high + 0.3], [-across - 0.3, v(i), high + 0.3], 0.24, 0.26, wood);
  kit.fine(() => {
    for (let i = 1; i < n - 1; i++) for (const s of [0, 1]) kit.beam([s ? 0 : -across, v(i), high + 0.22], [s ? -across : 0, v(i + 1), high + 0.22], 0.1, 0.12, wood, { ends: false });
    for (const i of [1, n - 1]) for (const [a, b] of [[0, -1.4], [-across, 1.4 - across]]) kit.beam([a, v(i), high - 1.4], [b, v(i), high + 0.2], 0.14, 0.16, wood, { ends: false });
  });
  kit.solid(-across - 0.6, -half, -across + 0.6, half);
  // Two towers of piles carry the ends of the span. They stand out dark under it in the view
  // from Denny Hall, about 7 m long each. The photograph of 1891 does not show them clearly.
  for (const way of [-1, 1]) for (const u of [0.1, -across / 2, -across - 0.1]) {
    const at = (k) => [u, way * (half - 0.3 - 1.7 * k)], foot = Math.min(...[0, 2, 4].map((k) => kit.ground(...at(k)))) - 0.6;
    for (let k = 0; k < 5; k++) kit.beam([...at(k), -0.4], [...at(k), foot], 0.42, 0.42, "timber/pile", { ends: false });
    for (const z of [-1, -4.5, -8]) kit.beam([...at(0), z], [...at(4), z], 0.3, 0.35, "timber/pile");
    kit.fine(() => {
      for (const [p, q] of [[0, 4], [4, 0]]) for (const z of [-1, -4.5]) kit.beam([...at(p), z], [...at(q), z - 3.5], 0.1, 0.28, "timber/pile", { ends: false });
    });
  }
});

// The south side, to the avenue and the water, is a guess. The other sides are those of the picture.
register("latona-hotel", (raw, record, plan) => {
  const w = plan.q.w / 2, d = plan.q.d / 2;
  return raised(raw, 0.35, [0, -d - 2], corners([-w, -d, w, d]), (kit) => {
    const eave = 6.9, dark = kit.facade({ on: "clapboard", paint: "weathered", trim: "brown", storeys: 2, first: 3.2, bays: 0, foot: "posts", lit: 0.2 }), pale = { ...dark, paint: "white", trim: "white" };
    const main = [-w, -d, w, d], [sw, se, ne, nw] = corners(main);
    volume(kit, main, 0, eave, { front: { ...pale, bays: 6, window: "cottage", ground: "door", door: 2 }, right: { ...pale, bays: 2, window: "cottage" }, back: dark, left: pale }, { roof: "hip", rise: 2.2, over: 0.45, trim: "weathered" });
    // Six windows above on the north side, one of them with a white curtain, none below.
    for (const [i, x] of [2.5, 5.6, 8.5, 11.7, 14.9, 20.4].entries()) opening(kit, ne, nw, { x, y: 4.3, w: 0.8, h: 1.45, trim: i === 5 ? "white" : "brown", bars: [2, 2], ring: 0.1, lit: 0.15 });
    opening(kit, nw, sw, { x: 5.4, y: 4.3, w: 0.55, h: 1.7, trim: "white", bars: [1, 2], ring: 0.08 });
    // The side door and its stair.
    kit.fine(() => kit.bar(onto(kit, nw, sw), 0.7, 1.65, 0, 2.1, 0.05, "plain/brown"));
    kit.steps([-w, d - 1.2], [-1, 0], { wide: 1.1, skin: "plank" });
    kit.cylinder([-w + 4.6, 0], eave + 1.9, eave + 3.6, 0.12, 0.12, { sides: 8, skin: "plain/iron" });
    // A porch before the front, a guess.
    kit.veranda([-w + 1.5, -d - 2.1, w - 1.5, -d], { eave: 2.9, rise: 0.6, trim: "white" });
    // The shed with its gable to the yard, and a lower one beside it.
    const shed = { ...dark, storeys: 1, first: 0, foot: "boards" }, a = [-3.4, d, 1.4, d + 4.6], b = [2.4, d + 0.7, 7.6, d + 3.9];
    volume(kit, a, 0, 2.5, { back: { ...shed, bays: 1, window: "barn" }, left: { ...shed, paint: "white" }, right: shed, front: null }, { roof: "gable", rise: 1.7, over: 0.3, trim: "weathered" });
    volume(kit, b, 0, 1.9, { all: shed, left: { ...shed, paint: "white" } });
    kit.lean(b, 1.9, 2.8, { up: "front", over: 0.3, trim: "weathered" });
    kit.solid(...a), kit.solid(...b);
    // The privy, the walk of boards to it with its rail, and the washing.
    const p = [-w - 5.2, d + 3.4], g = kit.ground(...p);
    kit.solid(p[0] - 0.7, p[1] - 0.7, p[0] + 0.7, p[1] + 0.7);
    kit.box([p[0] - 0.6, p[1] - 0.6, g - 0.2], [p[0] + 0.6, p[1] + 0.6, g + 2.1], "boards/white");
    kit.gable([p[0] - 0.6, p[1] - 0.6, p[0] + 0.6, p[1] + 0.6], g + 2.1, 0.4, { along: "v", over: 0.2, trim: "white" });
    kit.fine(() => {
      const path = [[-4.5, d + 6.2], [-w - 3.4, d + 5.6], [-w - 5.2, d + 1.4], [-w - 8.6, -d]];
      for (let i = 1; i < path.length; i++) {
        const [s, t] = [path[i - 1], path[i]], zs = kit.ground(...s) + 0.14, zt = kit.ground(...t) + 0.14;
        kit.beam([...s, zs], [...t, zt], 1.1, 0.08, "deck/plank");
        if (i > 1) for (const h of [0.55, 0.95]) kit.beam([s[0] - 0.55, s[1], zs + h], [t[0] - 0.55, t[1], zt + h], 0.05, 0.12, "plain/white");
      }
      const l = [-w - 0.6, 1.2], m = [-w - 4.4, 2.2], zl = kit.ground(...l) + 1.8, zm = kit.ground(...m) + 1.8;
      kit.post(m, zm - 2.1, zm + 0.1, 0.09, "timber/weathered");
      for (let i = 0; i < 4; i++) {
        const at = (s, h) => [l[0] + ((m[0] - l[0]) * s) / 4, l[1] + ((m[1] - l[1]) * s) / 4, zl + ((zm - zl) * s) / 4 - h], sheet = [at(i + 0.08, 1.1), at(i + 0.9, 1.1), at(i + 0.9, 0), at(i + 0.08, 0)];
        kit.plane(sheet, "canvas/white"), kit.plane(sheet.slice().reverse(), "canvas/white");
      }
    });
  });
});

// The front has a porch let into it on each side of the middle, each on one turned post with
// two braces. The picture of 1900 shows the front and a long side with four windows on a floor.
register("latona-school", (raw, record, plan) => {
  const w = plan.q.w / 2, d = plan.q.d / 2;
  return raised(raw, 0.7, [0, -d - 3], corners([-w, -d, w, d]), (kit) => {
    const first = 4.1, eave = 8, deep = 1.9, paint = "tan", trim = "brown", line = "plain/" + trim, mid = 1.6, out = 4.1, rise = 5;
    const wall = kit.facade({ on: "clapboard", paint, trim, storeys: 1, first: 0, bays: 0, window: "school", corners: true, foot: "boards", lit: 0.1 }), whole = { ...wall, storeys: 2, first, bays: 4 };
    const [sw, se, ne, nw] = corners([-w, -d, w, d]);
    kit.wall(se, ne, eave, whole), kit.wall(nw, sw, eave, whole);
    kit.wall(ne, nw, eave, { ...whole, ground: "door", door: 1 });
    // The ground floor of the front steps back twice.
    const y = -d, z = -d + deep, path = [[-w, y], [-out, y], [-out, z], [-mid, z], [-mid, y], [mid, y], [mid, z], [out, z], [out, y], [w, y]], plain = { ...wall, corners: false };
    for (let i = 1; i < path.length; i++) kit.wall(path[i - 1], path[i], first, i % 4 === 1 ? { ...plain, corners: true } : plain);
    kit.wall(sw, se, eave - first, wall, { from: first, foot: 0 });
    const glass = { trim, bars: [2, 2], ring: 0.16, lit: 0.1 };
    for (const [x, k] of [[-(w + out) / 2, 1], [0, 2], [(w + out) / 2, 1]]) for (const o of k === 1 ? [0] : [-0.52, 0.52]) for (const h of [1, first + 0.75]) opening(kit, sw, se, { x: x + w + o, y: h, w: k === 1 ? 1 : 0.92, h: 2.25, ...glass });
    for (const s of [-1, 1]) {
      const c = (s * (mid + out)) / 2, l = c - (out - mid) / 2, r = c + (out - mid) / 2;
      opening(kit, sw, se, { x: c + w, y: first + 0.75, w: 0.9, h: 2.25, ...glass });
      kit.flat(corners([l, y, r, z]), 0.03, "deck/plank");
      kit.plane([[l, z, first - 0.35], [r, z, first - 0.35], [r, y, first - 0.35], [l, y, first - 0.35]], "boards/" + paint);
      kit.box([l, y - 0.04, first - 0.4], [r, y + 0.2, first], line, { under: true });
      const post = [s < 0 ? l + 0.12 : r - 0.12, y + 0.1];
      kit.lathe(post, [[0.12, 0.03], [0.12, 0.9], [0.08, 1], [0.11, 1.15], [0.08, 2], [0.12, 2.9], [0.12, first - 0.4]], { sides: 8, skin: line });
      kit.fine(() => {
        for (const [a, b] of [[l + 0.08, 0.85], [r - 0.08, -0.85]]) kit.beam([a, y + 0.08, first - 1.3], [a + b, y + 0.08, first - 0.42], 0.09, 0.13, line, { ends: false });
        kit.bar(onto(kit, [l, z], [r, z]), 0.7, 1.8, 0.03, 2.5, 0.05, line);
      });
      kit.steps([c, y], [0, -1], { wide: 2.3, top: 0.03, skin: "plank" });
    }
    kit.fine(() => kit.band(corners([-w, -d, w, d]), eave - 0.45, eave - 0.05, 0.08, line));
    // A hipped roof, and over each long side a gable that stands on it.
    kit.hip([-w, -d, w, d], eave, rise, { over: 0.8, trim });
    const g = [-w + 1.9, -4.7, w - 1.9, 4.7], up = eave + 1.15, tall = rise - 0.95;
    kit.gable(g, up, tall, { along: "u", over: 0.35, trim });
    for (const [a, b] of [[[g[2], g[1]], [g[2], g[3]]], [[g[0], g[3]], [g[0], g[1]]]]) {
      kit.wall(a, b, 0.02, { ...wall, corners: false }, { from: up, foot: 0, gable: tall });
      const p = onto(kit, a, b, up + 1.35);
      kit.fine(() => kit.plane([p(4.7, -0.5, 0.05), p(5.1, 0, 0.05), p(4.7, 0.5, 0.05), p(4.3, 0, 0.05)], "plain/black"));
    }
    kit.chimney([2.6, 3], eave + 3, eave + 6.4, { wide: 0.9, deep: 0.7, skin: "brick/brick" });
    // The lantern: a square foot on the front slope, eight posts with arches, a dome.
    const c = [0, -d + 3.3], h = 1.75, base = eave + 4.4;
    volume(kit, [c[0] - h, c[1] - h, c[0] + h, c[1] + h], eave - 0.2, base, { ...wall, corners: true });
    const q = onto(kit, [c[0] - h, c[1] - h], [c[0] + h, c[1] - h], eave + 2.4);
    kit.fine(() => kit.plane([q(h, -0.55, 0.05), q(h + 0.35, 0, 0.05), q(h, 0.55, 0.05), q(h - 0.35, 0, 0.05)], "plain/black"));
    kit.band(corners([c[0] - h, c[1] - h, c[0] + h, c[1] + h]), base - 0.05, base + 0.2, 0.2, line);
    kit.flat(corners([c[0] - h, c[1] - h, c[0] + h, c[1] + h]), base + 0.2, "tinroof/tin");
    const posts = ring(c, 1.6, 8), foot = base + 0.2;
    for (const p of posts) kit.post(p, foot, foot + 2.3, 0.2, trim);
    kit.fine(() => posts.forEach((a, i) => {
      const b = posts[(i + 1) % 8];
      kit.rail(a, b, foot, { skin: trim, pattern: "spindles", high: 0.75 });
      kit.arch(a, b, { at: 0.61, foot, wide: 1, high: 2.2, thick: 0.22, out: 0.02, skin: line, sides: 8 });
    }));
    kit.band(ring(c, 1.65, 8), foot + 2.2, foot + 2.5, 0.2, line);
    kit.lathe(c, [[2.25, foot + 2.42], [2.0, foot + 2.75], [1.7, foot + 3.3], [1.15, foot + 3.85], [0.5, foot + 4.15], [0, foot + 4.2]], { sides: 16, skin: "roof/shingle" });
    kit.finial(c, foot + 4.15, 1.3);
  });
});

// Boards of a middle grey with white corners. The upper windows break through the eave under
// round heads. The front is the side to the camera, the south and west sides follow it.
register("brooklyn-italianate", (raw, record, plan) => {
  const w = plan.q.w / 2, d = plan.q.d / 2;
  return raised(raw, 0.5, [0, -d - 2], corners([-w, -d, w, d]), (kit) => {
    const eave = 5.3, trim = "white", line = "plain/white", wall = kit.facade({ on: "clapboard", paint: record.paint ?? "grey", trim, storeys: 2, first: 3, bays: 0, corners: true, foot: "boards" });
    const main = [-w, -d, w, d], path = corners(main);
    volume(kit, main, 0, eave, wall);
    kit.hip(main, eave + 0.1, 1.5, { over: 0.35, trim, deck: 2.6, skin: "roof/shingle" });
    const deck = corners([-w + 2.9, -d + 2.9, w - 2.9, d - 2.9]);
    kit.fine(() => deck.forEach((a, i) => kit.screen([...a, eave + 1.2], [...deck[(i + 1) % 4], eave + 1.2], 0.5, "cresting", "iron")));
    path.forEach((a, i) => {
      const b = path[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b), xs = i % 2 ? [0.32 * l, 0.7 * l] : [0.18 * l, 0.5 * l, 0.8 * l];
      // The cornice stops at each of the dormers.
      [-0.3, ...xs.map((x) => x + 0.78)].forEach((from, k) => {
        const to = k < xs.length ? xs[k] - 0.78 : l + 0.3;
        kit.bar(p, from, to, eave - 0.12, eave + 0.14, 0.36, line);
        kit.bar(p, Math.max(from, 0), Math.min(to, l), eave - 0.5, eave - 0.12, 0.1, line);
        kit.fine(() => {
          const n = Math.max(1, Math.round((to - from) / 0.7));
          for (let j = 0; j <= n; j++) kit.bar(p, from + ((to - from) * j) / n - 0.05, from + ((to - from) * j) / n + 0.05, eave - 0.45, eave - 0.12, 0.28, line);
        });
      });
      xs.forEach((x, k) => {
        const door = !i && k === 0;
        if (!i && k === 1) opening(kit, a, b, { x, y: 1.6, w: 0.6, h: 0.8, trim, bars: [1, 1] });
        else opening(kit, a, b, { x, y: door ? 0.05 : 0.75, w: door ? 1 : 0.85, h: door ? 2.55 : 1.9, head: "round", trim, bars: door ? [1, 1] : [2, 2], ring: 0.2, sill: !door, lit: 0.3 });
        // A dormer with a round head on the line of the wall.
        const h = 0.75, y0 = eave - 0.35, y1 = eave + 0.75, head = Array.from({ length: 9 }, (_, j) => [x + h * Math.cos((j * Math.PI) / 8), y1 + 0.6 * Math.sin((j * Math.PI) / 8)]);
        const shape = [[x - h, y0], [x + h, y0], ...head], back = (q, o) => p(...q, o);
        kit.plane(shape.map((q) => back(q, 0.12)), line);
        head.slice(1).forEach((q, j) => kit.quad(back(head[j], 0.2), back(q, 0.2), back(q, -2.2), back(head[j], -2.2), "tinroof/tin"));
        for (const s of [-1, 1]) kit.quad(...(s > 0 ? [back([x + h, y0], 0.12), back([x + h, y0], -2), back([x + h, y1], -2), back([x + h, y1], 0.12)] : [back([x - h, y0], -2), back([x - h, y0], 0.12), back([x - h, y1], 0.12), back([x - h, y1], -2)]), "clapboard/" + (record.paint ?? "grey"));
        opening(kit, p(0, 0, 0.12), p(l, 0, 0.12), { x, y: eave - 1.55, w: 0.8, h: 2.25, head: "round", trim, bars: [2, 2], ring: 0.12, lit: 0.3 });
      });
    });
    kit.steps([-w + 0.36 * w, -d], [0, -1], { wide: 1.6, skin: "plank" });
    kit.chimney([1.2, 1], eave + 0.8, eave + 3, { skin: "brick/brick" });
  });
});

// The record has the main block, whose east gable, north side and heights are read off the
// picture. The low wing before the gable, its door and window, the lean-to south of it and the
// shed of boards in the yard are there as well. The west side and most of the south are guesses.
register("brooklyn-farmhouse", (raw, record, plan) => {
  const w = plan.q.w / 2, d = plan.q.d / 2;
  return raised(raw, 0.3, [0, -d - 4], corners([-w, -d, w, d]), (kit) => {
    const eave = record.wall ?? 4.2, rise = record.rise ?? 2.5, trim = "white", wall = kit.facade({ on: "clapboard", paint: "white", trim, storeys: 1, first: 0, bays: 0, corners: true, foot: "boards" }), dark = { trim: "brown", ring: 0.08, bars: [2, 2], lit: 0.3 };
    const main = [-w, -d, w, d], wing = [w - 6.3, -d - 3, w, -d], low = 2.4;
    volume(kit, main, 0, eave, wall, { roof: "gable", rise, over: 0.3, trim });
    volume(kit, wing, 0, low, { all: wall, back: null }, { roof: "gable", rise: 2.1, over: 0.3, ends: [0.3, 0], trim });
    kit.solid(...wing);
    const a = [wing[0], wing[1]], b = [wing[2], wing[1]], l = b[0] - a[0];
    opening(kit, a, b, { x: l * 0.5, y: 0.6, w: 0.75, h: 1.55, ...dark });
    kit.fine(() => kit.bar(onto(kit, a, b), l * 0.72, l * 0.72 + 0.9, 0, 2.1, 0.05, "plain/tan"));
    kit.steps([a[0] + l * 0.72 + 0.45, a[1]], [0, -1], { wide: 1.3, skin: "plank" });
    // The side door of the wing, the tall window in the gable, two windows on the north side.
    kit.fine(() => kit.bar(onto(kit, b, [b[0], -d]), 1.2, 2, 0, 2, 0.05, "plain/tan"));
    opening(kit, [-w, -d], [w, -d], { x: w, y: eave + 0.1, w: 0.7, h: 1.6, ...dark });
    for (const x of [0.38, 0.75]) {
      opening(kit, [w, -d], [w, d], { x: x * 2 * d, y: 0.7, w: 0.7, h: 1.75, ...dark });
      opening(kit, [-w, d], [-w, -d], { x: x * 2 * d, y: 0.7, w: 0.7, h: 1.75, ...dark });
    }
    opening(kit, [w, d], [-w, d], { x: w, y: eave + 0.1, w: 0.7, h: 1.6, ...dark });
    kit.fine(() => kit.bar(onto(kit, [w, d], [-w, d]), w - 0.45, w + 0.45, 0, 2.1, 0.05, "plain/tan"));
    kit.steps([0, d], [0, 1], { wide: 1.4, skin: "plank" });
    const s = [wing[0] - 2.6, -d - 2.2, wing[0], -d + 0.8];
    volume(kit, s, 0, 1.8, { front: wall, left: wall, back: wall, right: null });
    kit.lean(s, 1.8, 2.5, { up: "right", over: 0.25, trim });
    kit.solid(...s);
    // The long shed of bare boards under one pale slope.
    const c = [-w - 7.5, -d - 7.4, w - 2, -d - 4.2], g = Math.max(kit.ground(c[0], c[1]), kit.ground(c[2], c[1])), rough = { ...wall, on: "boards", paint: "weathered", corners: false };
    kit.at({ z: g + 0.05 }, () => {
      volume(kit, c, 0, 1.8, rough);
      kit.lean(c, 1.8, 2.3, { up: "back", over: 0.2, trim: "weathered", skin: "tinroof/tin" });
    });
    kit.solid(...c);
    kit.chimney([0.3, 1.5], eave + rise - 0.4, eave + rise + 1, { skin: "brick/brick" });
  });
});

// The front is painted white, the long side is bare boards on posts. The other two sides are guesses.
register("ravenna-mill", (raw, record, plan) => {
  const w = plan.q.w / 2, d = plan.q.d / 2;
  return raised(raw, 0.6, [0, -d - 6], corners([-w, -d, w, d]), (kit) => {
    const eave = 14, bare = kit.facade({ on: "boards", paint: "weathered", trim: "brown", storeys: 4, first: 3.6, bays: 4, window: "old", foot: "posts", lit: 0.1 }), white = { ...bare, on: "clapboard", paint: "white", trim: "white", bays: 0, corners: true };
    const main = [-w, -d, w, d], [a, b] = corners(main);
    volume(kit, main, 0, eave, { front: white, right: bare, left: bare, back: { ...bare, bays: 0 } }, { roof: "gable", rise: 3.4, over: 0.5, trim: "brown" });
    for (const x of [0.27, 0.73]) for (const y of [4.6, 8, 11.3]) opening(kit, a, b, { x: 2 * w * x, y, w: 0.75, h: 1.6, trim: "brown", ring: 0.08, bars: [2, 3], lit: 0.1 });
    const p = onto(kit, a, b, eave + 1.5);
    kit.fine(() => kit.plane(Array.from({ length: 12 }, (_, i) => p(w + 0.42 * Math.cos((i * TAU) / 12), 0.42 * Math.sin((i * TAU) / 12), 0.05)), "plain/black"));
    // The wing behind, one floor lower and without windows to this side.
    const back = [-w + 0.8, d, w - 0.6, d + 8.5];
    kit.solid(...back);
    volume(kit, back, 0, 10.6, { all: { ...bare, storeys: 3, bays: 0 }, back: { ...bare, storeys: 3, bays: 2 }, front: null }, { roof: "gable", rise: 2.8, over: 0.4, ends: [0, 0.4], trim: "brown" });
    // The low shed round the front corner.
    const low = [-w - 3.4, -d - 3.6, w, -d], one = { ...white, storeys: 1, first: 0 };
    kit.solid(...low);
    volume(kit, low, 0, 3.3, { front: one, left: one, right: one, back: one });
    kit.lean(low, 3.3, 4.6, { up: "back", over: 0.3, trim: "white", skin: "roof/weathered" });
    kit.plane([[low[0], low[3], 3.3], [-w, low[3], 3.3], [-w, low[3], 4.6], [low[0], low[3], 4.6]], "clapboard/white");
    kit.fine(() => {
      kit.bar(onto(kit, [low[0], low[1]], [low[2], low[1]]), low[2] - low[0] - 2.6, low[2] - low[0] - 1.5, 0, 2.2, 0.05, "plain/brown");
      kit.bar(onto(kit, [low[2], low[1]], [low[2], low[3]]), 1.5, 2.3, 0.6, 2.3, 0.05, "plain/black");
    });
    kit.steps([w - 2.05, -d - 3.6], [0, -1], { wide: 1.6, skin: "plank" });
  });
});

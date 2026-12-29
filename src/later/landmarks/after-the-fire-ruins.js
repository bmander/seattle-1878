// The burnt business town in June and July of 1889, wall by wall, from photographs EE, BN,
// CV and HK. docs/research/after-the-fire-ruins.md tells how each was measured and what is
// guessed. Places are those of the scene, in metres, and heights are elevations of the scene.
// The frame of a record is turned back to them by site().
import { register } from "./index.js";
import { along, span } from "./burnt-parts.js";
import { broken, sheet } from "./ruin.js";

// at(x, y) is a place of the scene in the frame of the record, up(z) an elevation above its floor.
export function site(kit, record) {
  const [x0, y0] = kit.world(0, 0), [x1, y1] = kit.world(1, 0), c = x1 - x0, s = y1 - y0;
  return { at: (x, y) => [(x - x0) * c + (y - y0) * s, (y - y0) * c - (x - x0) * s], up: (z) => z - record.floor };
}
// A line that starts at a corner and runs along a wall, and a point beside it.
export const from = (p, way) => (s, t = 0) => [p[0] + way[0] * s - way[1] * t, p[1] + way[1] * s + way[0] * t];

// A flat piece of any outline on a wall, [[x, z], …]: stucco, or the stones where it fell off.
// holes are the openings of the wall, as broken() takes them.
export function patch(kit, a, b, ring, out, skin, holes = []) {
  const edges = holes.flatMap((h) => Array.from({ length: 7 }, (_, i) => h.x - h.w / 2 + (h.w * i) / 6));
  const [low, high] = [Math.min(...ring.map((q) => q[0])), Math.max(...ring.map((q) => q[0]))];
  const xs = [...new Set([...ring.map((q) => q[0]), ...edges.filter((x) => x > low && x < high)])].sort((p, q) => p - q), p = (x, z) => [...along(a, b, x, out), z];
  for (let i = 0; i + 1 < xs.length; i++) {
    const [x0, x1] = [xs[i], xs[i + 1]], cuts = [];
    if (x1 - x0 < 0.005) continue;
    ring.forEach((q, j) => {
      const r = ring[(j + 1) % ring.length], [l, h] = q[0] < r[0] ? [q, r] : [r, q];
      if (l[0] > x0 + 1e-6 || h[0] < x1 - 1e-6 || h[0] - l[0] < 1e-6) return;
      const z = (x) => l[1] + ((h[1] - l[1]) * (x - l[0])) / (h[0] - l[0]);
      cuts.push([z(x0), z(x1)]);
    });
    cuts.sort((q, r) => q[0] + q[1] - r[0] - r[1]);
    for (let j = 0; j + 1 < cuts.length; j += 2) {
      const [d, u] = [cuts[j], cuts[j + 1]], m = (x0 + x1) / 2, draw = (d, u) => {
        const at = [[x0, d[0]], [x1, d[1]], [x1, u[1]], [x0, u[0]]];
        if (u[0] - d[0] > 0.01 || u[1] - d[1] > 0.01) sheet(kit, at.map(([x, z]) => p(x, z)), at, skin);
      };
      const h = holes.find((h) => Math.abs(m - h.x) < h.w / 2 && h.z0 < Math.max(...u) && h.z1 > Math.min(...d));
      if (!h) { draw(d, u); continue; }
      const head = (x) => h.z1 + (h.arch ? (h.arch === "low" ? 0.35 : 1) * Math.sqrt(Math.max(0, (h.w / 2) ** 2 - (x - h.x) ** 2)) : 0);
      draw(d, u.map((z) => Math.min(z, h.z0)));
      draw([Math.max(d[0], head(x0)), Math.max(d[1], head(x1))], u);
    }
  }
}

// Dressed stones up the side of an opening or a corner, one long and one short.
export function toothed(kit, a, b, x, z0, z1, { side = 1, long = 0.55, short = 0.32, high = 0.4, out = 0.05, skin = "plain/weathered", gap = 0.03, first = 0 } = {}) {
  const p = kit.onWall(a, b), n = Math.max(1, Math.round((z1 - z0) / high)), h = (z1 - z0) / n;
  for (let i = 0; i < n; i++) {
    const odd = (i + first) % 2, w = odd ? short : long, [l, r] = side > 0 ? [x, x + w] : [x - w, x];
    kit.bar(p, l, r, z0 + i * h + gap / 2, z0 + (i + 1) * h - gap / 2, out, Array.isArray(skin) ? skin[odd ? 1 : 0] : skin);
  }
}

// Loose bricks, whole and broken, on the ground or on a heap: z(x, y) is the surface.
export function bricks(kit, n, place, surface, { skins = ["brick/brick", "plain/pinkbrick", "plain/cream", "brick/darkbrick", "plain/sandstone", "plain/pinkbrick"], size = 1 } = {}) {
  kit.fine(() => {
    for (let i = 0; i < n; i++) {
      const [u, v] = place(), z = surface(u, v), l = 0.115 * size * (0.55 + 0.45 * kit.rand()), w = 0.055 * size, h = 0.032 * size * (kit.chance(0.3) ? 1.8 : 1);
      kit.at({ at: [u, v], z: z + h * 0.4, turn: kit.rand() * 180 }, () => {
        const tip = (kit.rand() - 0.5) * 0.11 * size, q = [[-l, -w], [l, -w], [l, w], [-l, w]], skin = kit.pick(skins);
        // The top and its two long sides. The ends are too small to be missed.
        const up = q.map(([x, y]) => [x, y, h + (x > 0 ? tip : 0)]), low = q.map(([x, y]) => [x, y * 1.2, -h + (x > 0 ? tip : 0)]);
        kit.quad(...up, skin);
        for (const j of [0, 2]) kit.quad(low[j], low[(j + 1) % 4], up[(j + 1) % 4], up[j], skin);
      });
    }
  });
}

// Uneven ground of rubble or earth over a rectangle of its own frame: p(s, t) gives the place,
// z(s, t) the height, by steps of about `step`.
export function rough(kit, p, [s0, s1], [t0, t1], z, skin, step = 1) {
  const n = Math.max(1, Math.round((s1 - s0) / step)), m = Math.max(1, Math.round((t1 - t0) / step)), pick = typeof skin === "function" ? skin : () => skin;
  const g = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const s = s0 + ((s1 - s0) * i) / n, t = t0 + ((t1 - t0) * j) / m;
    g.push([...p(s, t), z(s, t), s, t]);
  }
  const at = (i, j) => g[i * (m + 1) + j];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], k = pick((q[0][3] + q[2][3]) / 2, (q[0][4] + q[2][4]) / 2);
    if (!k) continue;
    sheet(kit, q.map((r) => r.slice(0, 3)), q.map((r) => [r[3] - s0, r[4]]), k);
  }
}

// A plastered chimney with a collar, as the bank had two.
const stackOf = (kit, at, z0, z1, wide, skin = "plain/weathered") => {
  const h = wide / 2, ring = (r) => [[at[0] - r, at[1] - r], [at[0] + r, at[1] + r]];
  const [a, b] = ring(h);
  kit.box([...a, z0], [...b, z1], skin);
  kit.fine(() => {
    for (const [r, l, t] of [[h + 0.1, z0, z0 + 0.32], [h + 0.04, z1 - 0.62, z1 - 0.54], [h + 0.09, z1 - 0.34, z1 - 0.2], [h + 0.05, z1 - 0.2, z1 - 0.06]]) { const [c, d] = ring(r); kit.box([...c, l], [...d, t], skin, { under: true }); }
    kit.flat([[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]].map(([x, y]) => [at[0] + x * h, at[1] + y * h]), z1 + 0.01, "plain/black");
  });
};

// ---- Dexter Horton's bank and the grocery against it.
//
// Measured in BN, and its side on Washington Street in CV as well. s runs along Commercial
// Street from the corner, t into the building. Heights are above the walk at -51.35.
// The corner is not quite square: the side runs 2 degrees off.
const BANK = (s, t = 0) => [-418.22 + 0.553 * s - 0.8142 * t, -654.13 + 0.8332 * s + 0.5806 * t], DEEP = 20.35, WIDE = 16.75, JOIN = 9.28;
const ARCHES = [{ x: 1.96, z0: 1.3 }, { x: 4.69, z0: 0.46 }, { x: 7.36, z0: 1.3 }].map((q) => ({ ...q, w: 1.75, z1: 3.68, arch: 1 }));
const SHOPS = [{ x: 10.5, w: 1.42 }, { x: 12.76, w: 1.42 }, { x: 15.09, w: 1.45 }].map((q) => ({ ...q, z0: 0.72, z1: 4.05 }));
const COURSES = [0.91, 1.28, 1.69, 2.08, 2.48, 2.87, 3.29, 3.68, 4.07, 4.45, 4.87];
// On the side wall x counts from the back corner, as one sees it from the street.
const back = (t) => DEEP - t;
const SIDE = [{ x: back(4.4), w: 1.32, z0: 1.42, z1: 3.75, arch: "low" }, { x: back(9.55), w: 1.32, z0: 1.42, z1: 3.75, arch: "low" }, { x: back(16.05), w: 1.72, z0: 0.6, z1: 3.9, arch: "low" }];
// Where the stucco had fallen off the stones, [t, z].
const BARE = [
  [[10.8, 3.19], [11.42, 3.23], [11.52, 3.77], [11.1, 4.07], [10.87, 4.38], [10.81, 5.17], [10.22, 5.16], [9.89, 4.75], [9.16, 4.74], [9.13, 5.15], [8.57, 5.24], [8.07, 5.13], [7.9, 4.72], [7.5, 4.68], [7.24, 5.06], [6.4, 5.11], [6.24, 5.36], [5.06, 5.41], [4.55, 5.41], [3.36, 5.46], [3.26, 5.13], [2.91, 5.07], [2.85, 5.45], [2.44, 5.48], [2.16, 5.31], [1.88, 4.86], [0.6, 4.98], [0.6, 4.14], [2.21, 3.99], [2.31, 3.44], [1.96, 3.11], [1.85, 2.3], [2.12, 2.14], [2.19, 1.66], [1.94, 1.17], [2.11, 0.4], [6.54, 0.3], [9.21, 0.3], [10.7, 0.5]],
  [[17.75, 5.32], [17.13, 5.38], [16.91, 5.1], [16.91, 3.77], [17.76, 3.85], [17.92, 4.16], [17.69, 4.49]],
  [[13.85, 4.96], [13.4, 5.36], [13.08, 5.2], [13.08, 4.73], [13.31, 4.42], [13.72, 4.59]],
  [[18.14, 3.11], [17.42, 3.25], [17.42, 2.01], [17.61, 1.55], [18.39, 1.94]],
];

register("atf-ruin-bank", (kit, record) => {
  const roofed = record.id === "LK0036", { at } = site(kit, record), w = (s, t) => at(...BANK(s, t));
  const a = w(0), b = w(WIDE), c = w(WIDE, DEEP), d = w(0, DEEP), dark = "plain/weathered", soot = "plain/weathered", stone = "rubble/sandstone", high = 6.2;
  // The front: two buildings, whose stones do not meet. The end wall of the grocery broke off in steps.
  broken(kit, a, b, [[0, high], [WIDE, high]], [...ARCHES, ...SHOPS, { x: 10.5, w: 0.62, z0: 0.02, z1: 0.38 }, { x: 15.1, w: 0.47, z0: 0.05, z1: 0.38 }, { x: 7.4, w: 0.7, z0: 0.02, z1: 0.32 }], { thick: 0.6, rough: 0, step: 4, skin: "plain/iron", inside: stone });
  // The side. Stucco over rough stones, and dressed stones at the corners and openings.
  broken(kit, d, a, [[0, 5.95], [DEEP, 5.95]], SIDE, { thick: 0.55, rough: 0, step: 5, skin: "plain/canvas", inside: stone });
  broken(kit, c, d, roofed ? [[0, 5.95], [WIDE, 5.95]] : [[0, 5.2], [4, 5], [6.4, 5.35], [9, 5.3], [12, 5.7], [WIDE, 5.95]], [{ x: 3.1, w: 1.3, z0: 0.4, z1: 2.9, arch: "low" }], { thick: 0.55, rough: 0.3, skin: stone, inside: stone });
  broken(kit, b, c, roofed ? [[0, 5.95], [DEEP, 5.95]] : [[0, 6.1], [0.6, 5.9], [3, 5.6], [9, 5.75], [14, 5.3], [DEEP, 5.2]], [], { thick: 0.5, rough: 0.25, skin: stone, inside: stone });
  // The wall between bank and grocery, as one sees it through the arches.
  broken(kit, w(JOIN, 0.6), w(JOIN, DEEP - 0.55), roofed ? [[0, 5.8], [19, 5.8]] : [[0, 5.6], [5.6, 4.9], [7, 5.3], [8.4, 4.4], [15, 5.75], [19.2, 5.4]], [], { thick: 0.5, rough: 0.25, skin: stone, inside: stone });
  // The room of the bank ended in a plastered wall with a door case.
  const e = w(0.55, 8), f = w(JOIN - 0.5, 8);
  broken(kit, e, f, roofed ? [[0, 5.6], [8.2, 5.6]] : [[0, 4.3], [2.6, 4.5], [3.2, 3.9], [8.2, 3.85]], [{ x: 5.3, w: 0.85, z0: 0.5, z1: 3.02 }], { thick: 0.35, rough: roofed ? 0 : 0.12, skin: "plain/canvas", inside: "plain/canvas" });

  const p = kit.onWall(a, b), q = kit.onWall(d, a);
  // The cornice of the front turns the corner. The one of the side lies lower.
  const lip = [[0.05, 6.02], [0.12, 6.06], [0.2, 6.18], [0.34, 6.3], [0.4, 6.34], [0.4, 6.44]];
  for (let i = 0; i + 1 < lip.length; i++) {
    const [[o, z], [o2, z2]] = [lip[i], lip[i + 1]];
    kit.quad([...w(-o, -o), z], [...w(WIDE + 0.15, -o), z], [...w(WIDE + 0.15, -o2), z2], [...w(-o2, -o2), z2], soot);
    kit.quad([...w(-o, 0.7), z], [...w(-o, -o), z], [...w(-o2, -o2), z2], [...w(-o2, 0.7), z2], soot);
  }
  kit.plane([[-0.4, 0.7], [-0.4, -0.4], [WIDE + 0.15, -0.4], [WIDE + 0.15, 0.7]].map(([s, t]) => [...w(s, t), 6.44]), soot);
  kit.plane([[-0.4, 0.7], [WIDE + 0.15, 0.7]].flatMap(([s, t], i) => (i ? [[...w(s, t), 6.44], [...w(s, t), 5.9]] : [[...w(s, t), 5.9], [...w(s, t), 6.44]])).reverse(), soot);
  for (const [z0, z1, o] of [[5.88, 5.96, 0.06], [5.96, 6.08, 0.16]]) kit.bar(q, 0, DEEP - 0.7, z0, z1, o, "plain/granite");
  stackOf(kit, w(0.35, 8.6), 5.7, 7.45, 0.46);
  stackOf(kit, w(0.35, 18.4), 5.7, 7.5, 0.46);
  if (roofed) {
    // The new roof of June: light canvas or tarred paper laid on boards, with a hatch, a stub of pipe and a beam left on it.
    kit.flat([w(-0.3, 0.2), w(WIDE + 0.1, 0.2), w(WIDE + 0.1, DEEP + 0.3), w(-0.3, DEEP + 0.3)], 6.1, "plain/white");
    kit.fine(() => {
      stackOf(kit, w(1.2, 20), 6.05, 7.25, 0.5);
      kit.cylinder(w(2, 10.1), 6.1, 6.7, 0.13, 0.13, { sides: 8, skin: "tinroof/iron" });
      kit.beam([...w(4, 6.4), 6.3], [...w(2.2, 1.8), 6.3], 0.35, 0.3, "timber/weathered");
      kit.beam([...w(9, 5.6), 6.3], [...w(4, 6.4), 6.3], 0.3, 0.25, "timber/weathered");
    });
  } else {
    kit.cylinder(w(0.35, 8.6), 7.45, 8.7, 0.16, 0.1, { sides: 10, skin: "plain/granite" });
    kit.fine(() => { kit.cylinder(w(0.35, 8.6), 8.62, 8.74, 0.17, 0.17, { sides: 10, skin: "plain/granite" }); kit.cylinder(w(0.35, 8.6), 8.74, 8.88, 0.1, 0.04, { sides: 8, skin: "plain/granite" }); });
  }

  kit.fine(() => {
    // Stones of the front in courses of 40 cm, with sunk joints, laid round the arches.
    const lay = (x0, x1, y0, y1, k, out = 0.06, wide = 1.15) => {
      const n = Math.max(1, Math.round((x1 - x0) / wide)), odd = k % 2 && n > 1;
      const cuts = Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * i) / n);
      if (odd) for (let i = 1; i < n; i++) cuts[i] += (x1 - x0) / n / 3;
      for (let i = 0; i < n; i++) kit.bar(p, cuts[i] + 0.015, cuts[i + 1] - 0.015, y0 + 0.02, y1 - 0.02, out, kit.chance(0.12) ? "plain/granite" : dark);
    };
    const ring = 1.18, half = (h, z) => (z > h.z1 ? Math.sqrt(Math.max(0, ring * ring - (z - h.z1) ** 2)) : z <= h.z0 + 0.05 ? 0 : h.w / 2 + 0.01);
    COURSES.slice(1).forEach((y1, k) => {
      const y0 = COURSES[k];
      let x = 0, lean = null;
      const upTo = (x1, edge) => {
        const l = lean ? x + 0.32 : x, r = edge ? x1 - 0.32 : x1;
        // The last stone before an arch is cut to its curve.
        if (lean) kit.quad(p(lean(y0 + 0.02) + 0.02, y0 + 0.02, 0.06), p(l - 0.0, y0 + 0.02, 0.06), p(l, y1 - 0.02, 0.06), p(lean(y1 - 0.02) + 0.02, y1 - 0.02, 0.06), dark);
        if (r - l > 0.12) lay(l, r, y0, y1, k);
        if (edge) kit.quad(p(r, y0 + 0.02, 0.06), p(edge(y0 + 0.02) - 0.02, y0 + 0.02, 0.06), p(edge(y1 - 0.02) - 0.02, y1 - 0.02, 0.06), p(r, y1 - 0.02, 0.06), dark);
      };
      for (const h of ARCHES) {
        const low = half(h, y0 + 0.02), high = half(h, y1 - 0.02);
        if (!Math.max(low, high)) continue;
        const curved = y1 > h.z1 + 0.01, inner = Math.min(low, high);
        upTo(h.x - inner - (curved ? 0.0 : 0), curved ? (z) => h.x - half(h, z) : null);
        x = h.x + inner;
        lean = curved ? (z) => h.x + half(h, z) : null;
      }
      upTo(JOIN - 0.02, null);
    });
    lay(0, 3.8, 0.51, 0.91, 1, 0.1, 1.4);
    lay(5.58, JOIN, 0.51, 0.91, 0, 0.1, 1.4);
    // Plain courses above the arches and a string over them.
    for (const [y0, y1, o] of [[4.87, 5.24, 0.05], [5.28, 5.62, 0.05], [5.62, 5.68, 0.13], [5.68, 6, 0.05]]) kit.bar(p, 0, JOIN - 0.02, y0, y1, o, dark);
    for (const [x0, x1] of [[0, 3.75], [5.62, JOIN]]) kit.bar(p, x0, x1, 0.4, 0.51, 0.16, soot);
    // Seven stones to an arch.
    for (const h of ARCHES) {
      const r0 = h.w / 2, n = 7;
      for (let i = 0; i < n; i++) {
        const t = [Math.PI * (1 - i / n) - 0.025, Math.PI * (1 - (i + 1) / n) + 0.025], key = i === 3, r1 = key ? 1.24 : 1.16, o = key ? 0.13 : 0.08, m = (t[0] + t[1]) / 2;
        const arc = (r, o2) => [t[0], m, t[1]].map((g) => p(h.x + r * Math.cos(g), h.z1 + r * Math.sin(g), o2)), [i0, i1, i2] = arc(r0, o), [o0, o1, o2] = arc(r1, o), skin = kit.chance(0.2) ? "plain/granite" : dark;
        kit.quad(i0, i1, o1, o0, skin);
        kit.quad(i1, i2, o2, o1, skin);
        const [f0, f1, f2] = arc(r0, 0);
        kit.quad(f0, f1, i1, i0, skin);
        kit.quad(f1, f2, i2, i1, skin);
      }
    }
    for (const h of [ARCHES[0], ARCHES[2]]) kit.bar(p, h.x - 0.98, h.x + 0.98, 1.18, 1.3, 0.14, "plain/granite");
    // The rough stones that show below the plinth.
    kit.bar(p, 0, JOIN, 0, 0.4, 0.04, "rubble/weathered");
    kit.bar(p, JOIN, WIDE, 0, 0.42, 0.03, "rubble/granite");
    for (const [x, half] of [[10.5, 0.31], [15.1, 0.235], [7.4, 0.35]]) kit.bar(p, x - half, x + half, 0.03, 0.38, 0.06, "plain/black");
    // The grocery: smooth stone over a lintel, narrow stones beside the openings, a ledge below.
    kit.bar(p, JOIN + 0.02, WIDE, 4.07, 6, 0.04, "plain/weathered");
    kit.bar(p, JOIN + 0.05, WIDE - 0.05, 4.74, 5.55, 0.05, "plain/tan");
    kit.bar(p, JOIN + 0.02, WIDE + 0.05, 0.5, 0.62, 0.16, soot);
    const edges = [JOIN + 0.02, ...SHOPS.flatMap((h) => [h.x - h.w / 2, h.x + h.w / 2]), WIDE];
    for (let i = 0; i < edges.length; i += 2) COURSES.forEach((y, k) => {
      const y0 = k ? COURSES[k - 1] : 0.62;
      if (y0 < 4) kit.bar(p, edges[i] + 0.01, edges[i + 1] - 0.01, y0 + 0.02, Math.min(4.05, y) - 0.02, 0.06, dark);
    });
    kit.letters("GROCERIES, PROVISIONS", w(9.42, -0.07), w(15.6, -0.07), 4.95, 0.38, { ink: "iron", board: "tan", out: 0.02 });
    ["FLOUR", "FEED", "HAY", "GRAIN", "&C"].forEach((word, i) => kit.letters(word, w(11.36, -0.075), w(11.94, -0.075), 3.76 - i * 0.405, 0.17, { ink: "tan", board: "weathered", out: 0.02 }));
    // Iron shutters, four leaves of five panels. Those of the third opening are half folded back.
    const shutter = (x0, x1, leaves) => {
      kit.bar(p, x0, x1, 0.74, 4.03, -0.1, "plain/tan");
      for (let i = 0; i <= leaves; i++) kit.bar(p, x0 + ((x1 - x0) * i) / leaves - 0.025, x0 + ((x1 - x0) * i) / leaves + 0.025, 0.74, 4.03, -0.05, "plain/sandstone");
      for (let i = 0; i <= 5; i++) kit.bar(p, x0, x1, 0.74 + i * 0.65, 0.79 + i * 0.65, -0.05, "plain/sandstone");
    };
    shutter(SHOPS[0].x - 0.7, SHOPS[0].x + 0.7, 4);
    shutter(SHOPS[1].x - 0.7, SHOPS[1].x + 0.7, 4);
    shutter(SHOPS[2].x - 0.05, SHOPS[2].x + 0.6, 2);
    kit.quad(p(11.2, 3.4, 0.02), p(11.45, 3.4, 0.02), p(11.3, 4.4, 0.02), p(10.9, 4.4, 0.02), soot);

    // The side on Washington Street.
    for (const ring of BARE) patch(kit, d, a, ring.map(([t, z]) => [back(t), z]), 0.015, stone, SIDE);
    toothed(kit, d, a, DEEP, 0.1, 5.7, { side: -1, long: 0.62, short: 0.34, out: 0.035, skin: ["plain/weathered", "plain/canvas"] });
    toothed(kit, d, a, 0, 0.1, 5.7, { side: 1, long: 0.62, short: 0.34, out: 0.035, skin: [soot, "plain/canvas"] });
    for (const [i, h] of SIDE.entries()) {
      const l = h.x - h.w / 2, r = h.x + h.w / 2, door = i === 2;
      toothed(kit, d, a, l, door ? 0.3 : 1.42, 3.75, { side: -1, long: 0.5, short: 0.26, first: i % 2, out: 0.03, skin: [soot, "plain/canvas"] });
      toothed(kit, d, a, r, door ? 0.3 : 1.42, 3.75, { side: 1, long: 0.5, short: 0.26, first: i % 2, out: 0.03, skin: [soot, "plain/canvas"] });
      // Dressed stones over the low arch.
      for (let k = 0; k < 5; k++) {
        const t0 = l - 0.14 + ((h.w + 0.28) * k) / 5, t1 = l - 0.14 + ((h.w + 0.28) * (k + 1)) / 5, z = (x) => 3.75 + 0.35 * Math.sqrt(Math.max(0, (h.w / 2) ** 2 - (x - h.x) ** 2));
        kit.quad(q(t0 + 0.012, z(t0), 0.06), q(t1 - 0.012, z(t1), 0.06), q(t1 - 0.012, z(t1) + 0.3, 0.06), q(t0 + 0.012, z(t0) + 0.3, 0.06), soot);
      }
      if (!door) kit.bar(q, l - 0.12, r + 0.12, 1.24, 1.42, 0.12, "plain/granite");
      // In July the windows had bars and the door leaves again.
      const behind = roofed ? 0.42 : 0;
      if (behind) kit.quad(q(l, h.z0, -behind), q(r, h.z0, -behind), q(r, 4.2, -behind), q(l, 4.2, -behind), "plain/black");
      if (!door) {
        for (let k = 1; k < 4; k++) kit.bar(q, l + (h.w * k) / 4 - 0.015, l + (h.w * k) / 4 + 0.015, 1.42, 3.95, -0.2, "plain/iron");
        for (let k = 1; k < 5; k++) kit.bar(q, l, r, 1.42 + k * 0.52, 1.46 + k * 0.52, -0.2, "plain/iron");
      } else if (roofed) for (const [x0, x1] of [[l, h.x - 0.05], [h.x + 0.05, r]]) for (const z of [0.62, 1.7, 2.75]) kit.bar(q, x0 + 0.1, x1 - 0.1, z + 0.08, z + 0.95, -0.36, "plain/brown");
    }
    kit.bar(q, back(17.4), back(15.6), 4.62, 4.98, 0.07, soot);
    // The door case at the end of the room, with a round pediment.
    const m = kit.onWall(e, f);
    for (const x of [4.78, 5.82]) kit.bar(m, x - 0.1, x + 0.1, 0.5, 3.05, 0.08, "plain/cream");
    kit.bar(m, 4.6, 6, 3.05, 3.3, 0.14, "plain/cream");
    for (const [r0, r1, o] of [[0.52, 0.66, 0.16], [0.3, 0.4, 0.1]]) for (let i = 0; i < 8; i++) {
      const g = (j) => (Math.PI * j) / 8, v = (r, j) => m(5.3 - r * Math.cos(g(j)), 3.32 + r * 0.85 * Math.sin(g(j)), o);
      kit.quad(v(r0, i), v(r0, i + 1), v(r1, i + 1), v(r1, i), "plain/white");
    }
    kit.bar(m, 0, 8.2, 3.36, 3.44, 0.06, "plain/cream");
  });
  if (!roofed) {
    // What was left inside: earth, stones and a burnt beam at the door.
    rough(kit, w, [0.6, JOIN - 0.5], [0.7, DEEP - 0.6], (s, t) => -0.1 + 0.45 * Math.abs(Math.sin(s * 1.7 + t) * Math.cos(t * 0.8)), "rubble/weathered", 1.6);
    rough(kit, w, [JOIN + 0.1, WIDE - 0.5], [0.7, DEEP - 0.6], (s, t) => -0.05 + 0.5 * Math.abs(Math.sin(s * 1.3 + t * 0.7)), "rubble/weathered", 1.6);
    kit.fine(() => kit.beam([...w(4.6, 1.5), 0.62], [...w(6.4, -2.3), 0.06], 0.3, 0.12, "timber/tan"));
  }
});

// ---- the ruins south of Washington Street in the foreground of CV
//
// Two walls and the brick that fell between them. The photograph was taken from a height on
// the south-west. One wall runs from Commercial Street to the water, still plastered on its
// south side. The other meets it and comes toward the camera, with three arches. u runs along
// Commercial Street to the north-east and v toward the water, both from the middle of the
// block of J. H. Marshall. Heights from here on are elevations.
const MIDDLE = from([-444.6, -666.3], [0.537, 0.843]);
const PLASTERED = -9.15, ARCHED = 5.1;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bumps = (u, v) => 0.16 * Math.sin(u * 1.9 + v * 0.7) + 0.13 * Math.sin(v * 2.3 - u * 1.1) + 0.09 * Math.sin(u * 4.1 + v * 3.7);
// The fallen brick north of the plastered wall, up to the level of the street, and the pit toward the water.
const northHeap = (u, v) => {
  const level = -50.95 + 0.45 * Math.exp(-((u - 7) ** 2 + (v - 2) ** 2) / 14) + 0.3 * Math.exp(-((u - 1) ** 2 + (v - 7) ** 2) / 20);
  return level - 1.7 * smooth(11, 22, v + 0.12 * (9 - u)) + bumps(u, v) * 0.8 - 0.5 * smooth(-6, -9, u) * smooth(14, 11, v);
};
// South of it a cellar, half full.
const southHeap = (u, v) => {
  const west = -52.75 + 0.5 * smooth(6, 12, v) - 0.75 * smooth(17, 23, v) + 0.35 * smooth(-18, -26, u), east = -54.2 + 0.9 * smooth(-1, -9, v) + 0.5 * smooth(-14, -22, u);
  return (v > ARCHED ? west : east) + bumps(u, v) * 0.7;
};

register("atf-ruin-marshall", (kit, record) => {
  const { at, up } = site(kit, record), m = (u, v) => at(...MIDDLE(u, v)), z = (list) => list.map(([x, h]) => [x, up(h)]);
  // The plastered wall. x counts from its end toward the water, seen from the south.
  const a = m(PLASTERED, 15.5), b = m(PLASTERED, -15.5), x = (v) => 15.5 - v;
  const top = [[12.65, -51.07], [12.04, -50.86], [11.52, -50.46], [10.9, -50.32], [9.84, -50.21], [9.12, -50.13], [7.86, -50.03], [7.58, -50.43], [7.21, -50.68], [6.19, -50.86], [5.53, -50.6], [4.11, -50.09], [3.53, -49.49], [2.76, -49.07], [2.18, -48.83], [0.59, -48.85], [0.28, -49.34], [-0.52, -49.32], [-1.02, -48.79], [-2.68, -48.86], [-3.32, -49.36], [-3.74, -49.57], [-4.37, -49.32], [-4.79, -48.96], [-6.74, -48.85], [-8.73, -48.8], [-12, -48.9], [-15.5, -49.6]];
  broken(kit, a, b, z([[0, -52.4], [2.4, -51.6], ...top.map(([v, h]) => [x(v), h])]), [], { thick: 0.42, foot: up(-54.6), rough: 0.12, step: 0.6, skin: "brick/pinkbrick" });
  // The wall with the arches. x counts from the plastered wall toward the camera.
  const c = m(PLASTERED, ARCHED), d = m(-23.4, ARCHED), k = (u) => PLASTERED - u;
  const crest = [[-9.15, -49.75], [-9.7, -49.23], [-10.38, -49.08], [-11.06, -49.52], [-11.5, -50.04], [-12.75, -50.05], [-14.13, -50.03], [-14.42, -49.68], [-16.11, -49.63], [-20.97, -49.6], [-21.51, -49.94], [-22.16, -50.44], [-22.8, -51.05], [-23.4, -52.2]];
  const arch = (u0, u1) => ({ x: (k(u0) + k(u1)) / 2, w: Math.abs(u1 - u0), z0: up(-54.4), z1: up(-51.36), arch: "low" });
  broken(kit, c, d, z(crest.map(([u, h]) => [k(u), h])), [arch(-11.31, -13.1), arch(-14.35, -17.15), arch(-18.35, -20.8)], { thick: 0.62, foot: up(-54.6), rough: 0.12, step: 0.7, skin: "brick/darkbrick", inside: "brick/pinkbrick" });
  // The top of the north wall of the block, level with the walk.
  kit.at({}, () => broken(kit, m(8.2, -8), m(8.2, -19), [[0, up(-51.15)], [11, up(-51.15)]], [], { thick: 0.42, foot: up(-54.2), rough: 0, skin: "brick/brick" }));
  rough(kit, m, [PLASTERED + 0.1, 8.1], [-15.4, 31], (u, v) => up(northHeap(u, v)), "tarroof/sandstone", 1.1);
  rough(kit, m, [-31, PLASTERED - 0.2], [-15.4, ARCHED - 0.5], (u, v) => up(southHeap(u, v)), "tarroof/sandstone", 1.4);
  rough(kit, m, [-34, PLASTERED - 0.2], [ARCHED + 0.1, 33], (u, v) => up(southHeap(u, v)), (u, v) => (v > 18 + 0.25 * (u + 20) * (u > -20) ? "tarroof/plank" : "tarroof/sandstone"), 1.1);

  kit.fine(() => {
    // Plaster on the wall, with a door that was walled up and a round hole.
    const ring = (list) => list.map(([v, h]) => [x(v), up(h)]);
    patch(kit, a, b, ring([[4.6, -50.7], [3.91, -50.46], [3.53, -49.6], [2.76, -49.2], [1.59, -48.95], [0.62, -49.05], [0.58, -49.64], [1.38, -49.69], [1.57, -50.23], [2.25, -50.92], [0.95, -51.64], [-1.5, -52.45], [-3.7, -52.22], [-4.43, -51.79], [-5.61, -51.28], [-5.49, -50.95], [-3.98, -50.75], [-3.76, -50.33], [-4.39, -49.98], [-5.01, -49.4], [-6.54, -49.71], [-8.76, -49.62], [-8.79, -50.59], [-7.26, -51.67], [-6.6, -51.63], [-6.63, -54.4], [4.6, -54.4]]), 0.03, "plain/white");
    patch(kit, a, b, ring([[-8.2, -52.2], [-9.4, -51.4], [-12.6, -51.2], [-15.2, -51.9], [-15.2, -54.3], [-8.2, -54.3]]), 0.03, "plain/cream");
    patch(kit, a, b, ring([[-6.6, -51.63], [-7.81, -51.71], [-7.85, -54.3], [-6.63, -54.3]]), 0.05, "plain/cream");
    patch(kit, a, b, ring([[-5.96, -52.36], [-6.28, -52.04], [-6.55, -52.22], [-6.55, -52.7], [-6.19, -52.8]]), 0.045, "brick/brick");
    // Two chases for pipes in the low part, and rings of brick over the arches.
    const w1 = kit.onWall(a, b), w2 = kit.onWall(c, d);
    for (const [v, z0, z1] of [[7.95, -52.9, -50.2], [6.35, -52.9, -51.1]]) kit.bar(w1, x(v) - 0.14, x(v) + 0.14, up(z0), up(z1), 0.02, "plain/black");
    for (const [u0, u1] of [[-11.31, -13.1], [-14.35, -17.15], [-18.35, -20.8]]) {
      const l = k(u0), r = k(u1), mid = (l + r) / 2, w = (r - l) / 2, n = 14, h = (q) => up(-51.36) + 0.35 * Math.sqrt(Math.max(0, w * w - q * q));
      for (let i = 0; i < n; i++) {
        const q0 = -w + (2 * w * i) / n, q1 = q0 + (2 * w) / n - 0.025, f = 1.13;
        kit.quad(w2(mid + q0, h(q0), 0.03), w2(mid + q1, h(q1), 0.03), w2(mid + q1 * f, h(q1) + 0.36, 0.03), w2(mid + q0 * f, h(q0) + 0.36, 0.03), i % 2 ? "plain/darkbrick" : "plain/brown");
      }
    }
    kit.bar(w2, 0.02, 0.5, up(-54.4), up(-49.85), 0.12, "brick/darkbrick");
    kit.bar(w2, 1.55, 2.1, up(-54.4), up(-50.2), 0.1, "brick/darkbrick");
  });
  const any = (u0, u1, v0, v1) => () => m(kit.between(u0, u1), kit.between(v0, v1));
  const over = (h) => (u, v) => { const [x1, y1] = kit.world(u, v), dx = x1 + 444.6, dy = y1 + 666.3; return up(h(dx * 0.537 + dy * 0.843, dy * 0.537 - dx * 0.843)); };
  const dusty = ["plain/pinkbrick", "plain/cream", "plain/sandstone", "plain/tan", "plain/canvas", "plain/canvas", "plain/sandstone", "plain/granite", "plain/weathered"];
  bricks(kit, 2300, any(-9, 8, -2, 15), over(northHeap), { skins: dusty, size: 1.35 });
  bricks(kit, 1700, any(-24, -9.5, 5.6, 17), over(southHeap), { skins: dusty, size: 1.25 });
  bricks(kit, 800, any(-26, -9.6, -13, 3), over(southHeap), { skins: dusty, size: 1.3 });
  kit.fine(() => {
    const P = (px, py, h) => [...at(px, py), up(h)], log = "timber/plank", old = "timber/pile";
    // Two long timbers from the pit up to the street, the way in for barrows.
    kit.beam(P(-453.6, -653.1, -51.85), P(-441.3, -653.5, -50.35), 0.34, 0.3, "timber/weathered");
    kit.beam(P(-453.7, -654.7, -51.85), P(-442.8, -655.1, -50.35), 0.34, 0.3, "timber/weathered");
    kit.beam(P(-465.1, -659.2, -51.3), P(-457.8, -659.5, -51.2), 0.32, 0.5, "timber/tan");
    kit.beam(P(-463.7, -657, -51.35), P(-460.5, -658.6, -51.3), 0.3, 0.42, "timber/tan");
    kit.beam(P(-460, -655.5, -51.6), P(-453.8, -656.6, -51.5), 0.3, 0.3, log);
    // Four iron pipes across a hole.
    for (const [p0, p1, h] of [[[-465.1, -667.7], [-466.5, -674.2], 0], [[-465.65, -667.9], [-467, -674.1], 0], [[-464.55, -667.6], [-466, -674.2], 0.02], [[-463.6, -667.6], [-465.4, -673.9], 0.25]]) {
      const q0 = P(...p0, -51.75 + h), q1 = P(...p1, -51.85 + h), n = 8, dx = q1[0] - q0[0], dy = q1[1] - q0[1], l = Math.hypot(dx, dy), r = 0.16;
      const o = (q, i) => { const t = (i * 2 * Math.PI) / n; return [q[0] - (dy / l) * r * Math.cos(t), q[1] + (dx / l) * r * Math.cos(t), q[2] + r * Math.sin(t)]; };
      for (let i = 0; i < n; i++) { kit.quad(o(q0, i), o(q1, i), o(q1, i + 1), o(q0, i + 1), "plain/iron"); }
      kit.plane(Array.from({ length: n }, (_, i) => o(q0, i)), "plain/black");
      kit.plane(Array.from({ length: n }, (_, i) => o(q1, n - i)), "plain/black");
    }
    // Sheets of iron, bent by the heat.
    const tin = (list, skin = "plain/iron") => { for (let i = 0; i + 1 < list.length; i++) { const [[x0, y0, l0, h0], [x1, y1, l1, h1]] = [list[i], list[i + 1]]; const q = [P(x0, y0, l0), P(x1, y1, l1), P(x1, y1, h1), P(x0, y0, h0)]; kit.quad(...q, skin); kit.quad(...q.slice().reverse(), skin); } };
    tin([[-461.9, -666.2, -51.9, -50.1], [-461.2, -667, -52, -50.4], [-460.4, -667.9, -52, -50.5]]);
    tin([[-461.9, -666.2, -50.1, -50.02], [-460.6, -666.3, -50.25, -50.2], [-459.9, -667.2, -50.5, -50.4]], "plain/tin");
    tin([[-460.2, -667.8, -52.1, -51.2], [-459.6, -668.6, -52.2, -50.9]]);
    tin([[-457.7, -661.3, -51.3, -49.75], [-457.2, -661.9, -51.3, -49.8]]);
    tin([[-464.9, -664.2, -52, -51.5], [-464, -665, -52, -51.35]], "plain/tin");
    // Burnt sticks and boards over the brick.
    for (let i = 0; i < 150; i++) {
      const south = kit.chance(0.45), u = south ? kit.between(-28, -10) : kit.between(-8, 8), v = south ? kit.between(6, 26) : kit.between(2, 26), f = south ? southHeap : northHeap;
      if (v < 11 && kit.chance(0.6)) continue;
      const t = kit.rand() * 6.28, l = kit.between(0.3, 1.5), h = f(u, v) + 0.12;
      kit.beam([...m(u - l * Math.cos(t), v - l * Math.sin(t)), up(h)], [...m(u + l * Math.cos(t), v + l * Math.sin(t)), up(h + kit.between(-0.1, 0.35))], kit.between(0.05, 0.22), kit.between(0.04, 0.14), kit.pick([log, old, "plain/tar", "timber/tan", "timber/weathered"]));
    }
    // A trestle with planks on it and stacks of sound brick against the plastered wall.
    const T = [-448.4, -678], Q = [-446.9, -679.9], way = [(Q[0] - T[0]) / 2.42, (Q[1] - T[1]) / 2.42];
    for (const s of [0.15, 2.25]) for (const o of [-0.35, 0.35]) kit.post(at(T[0] + way[0] * s - way[1] * o, T[1] + way[1] * s + way[0] * o), up(-54), up(-52.85), 0.14, log);
    for (let i = 0; i < 3; i++) kit.beam(P(T[0], T[1], -52.78 + i * 0.13), P(Q[0], Q[1], -52.78 + i * 0.13), 0.9 - i * 0.1, 0.09, log);
    for (let i = 0; i < 22; i++) {
      const u = kit.between(-21, -11), v = kit.between(-9, -0.5), g = southHeap(u, v), n = 2 + Math.floor(kit.rand() * 4);
      kit.at({ at: m(u, v), z: up(g), turn: kit.rand() * 90 }, () => { for (let j = 0; j < n; j++) kit.box([-0.24 - (j % 2) * 0.03, -0.24, j * 0.075], [0.24, 0.24 - (j % 2) * 0.04, j * 0.075 + 0.066], kit.pick(dusty)); });
    }
  });
});

// Bricks cleaned and stacked in the street. The stack is a wall of bricks laid dry, with an uneven top.
const stacked = (kit, a, b, deep, z0, high, ragged = 0.15) => {
  const l = span(a, b), n = Math.max(2, Math.round(l / 0.55)), p = (x, back, z) => [...along(a, b, x, -back), z], tops = Array.from({ length: n + 1 }, (_, i) => high(i / n) + (kit.rand() - 0.5) * ragged);
  for (let i = 0; i < n; i++) {
    const x0 = (l * i) / n, x1 = (l * (i + 1)) / n, [h0, h1] = [z0 + tops[i], z0 + tops[i + 1]], at = [[x0, 0], [x1, 0], [x1, tops[i + 1]], [x0, tops[i]]];
    sheet(kit, [p(x0, 0, z0), p(x1, 0, z0), p(x1, 0, h1), p(x0, 0, h0)], at, "brick/sandstone");
    sheet(kit, [p(x1, deep, z0), p(x0, deep, z0), p(x0, deep, h0), p(x1, deep, h1)], at, "brick/sandstone");
    kit.quad(p(x0, 0, h0), p(x1, 0, h1), p(x1, deep, h1), p(x0, deep, h0), "tarroof/sandstone");
  }
  kit.quad(p(0, deep, z0), p(0, 0, z0), p(0, 0, z0 + tops[0]), p(0, deep, z0 + tops[0]), "brick/darkbrick");
  kit.quad(p(l, 0, z0), p(l, deep, z0), p(l, deep, z0 + tops[n]), p(l, 0, z0 + tops[n]), "brick/darkbrick");
  kit.fine(() => {
    // The ends of single bricks stand out of the face.
    for (let i = 0; i < l * 34; i++) {
      const x = kit.between(0.1, l - 0.1), h = high(x / l), y = Math.floor((kit.rand() * h) / 0.08) * 0.08, w = kit.chance(0.6) ? 0.055 : 0.1;
      if (y < h - 0.12) kit.bar((q, zz, o) => [...along(a, b, q, o), zz], x - w, x + w, z0 + y, z0 + y + 0.062, kit.between(0.015, 0.05), kit.pick(["plain/pinkbrick", "plain/cream", "plain/canvas", "plain/sandstone", "plain/tan"]));
    }
    for (let i = 0; i < l * 9; i++) {
      const x = kit.between(0, l), y = kit.between(0, deep), h = z0 + high(x / l);
      kit.at({ at: along(a, b, x, -y), z: h, turn: kit.rand() * 180 }, () => kit.box([-0.11, -0.055, -0.06], [0.11, 0.055, 0.05], kit.pick(["plain/pinkbrick", "plain/cream", "plain/sandstone"])));
    }
  });
};

// Washington Street at the corner of Commercial in July: brick stacked for use again, timber,
// a steam hoist, a cart, poles and the heap of stones across the street.
register("atf-ruin-washington-street", (kit, record) => {
  const { at, up } = site(kit, record), G = -50.75, P = (x, y, z) => [...at(x, y), up(z)];
  stacked(kit, at(-438.9, -655), at(-437, -657.3), 1.6, up(G), () => 1.8, 0.1);
  stacked(kit, at(-436.7, -657.6), at(-427.9, -660.3), 1.7, up(G), (t) => (t < 0.1 ? 1.75 : 1.62 - 0.85 * t), 0.24);
  stacked(kit, at(-428, -662.1), at(-424.7, -664.6), 1.3, up(G - 0.1), () => 1.15, 0.12);
  // The heap of stones and brick along the lots east of Commercial Street.
  const heapWay = from([-398.4, -640.8], [0.62, -0.785]);
  rough(kit, (s, t) => at(...heapWay(s, t)), [-6, 9.5], [-2.6, 3], (s, t) => up(-51.6 + (3.1 - 0.16 * Math.max(0, s)) * Math.max(0, 1 - (t / 2.7) ** 2) * smooth(-6, -2, s) * smooth(9.5, 7, s) + bumps(s * 1.4, t * 2) * 0.8), "tarroof/sandstone", 0.8);
  // Poles without wires on the corner.
  for (const [x, y, z, r] of [[-413.7, -654.6, -43.85, 0.13], [-414.3, -656.3, -44.5, 0.14]]) kit.cylinder(at(x, y), up(-51.4), up(z), r, r * 0.8, { sides: 8, skin: "timber/pile" });
  // The dark side of the street where it broke off: a crib of logs and the edge of the planks.
  const edge = [at(-457.8, -637.6), at(-453.7, -644.5), at(-448.1, -653.7)];
  for (let i = 0; i < 2; i++) {
    sheet(kit, [[...edge[i], up(-53.6)], [...edge[i + 1], up(-53.6)], [...edge[i + 1], up(-50.75)], [...edge[i], up(-50.75)]], [[0, 0], [9, 0], [9, 2.9], [0, 2.9]], "crib/pile");
    kit.beam([...edge[i], up(-50.6)], [...edge[i + 1], up(-50.6)], 0.4, 0.22, "timber/plank");
  }
  kit.fine(() => {
    bricks(kit, 420, () => at(...heapWay(kit.between(-5, 9), kit.between(-2.4, 2.4))), (u, v) => {
      const [x, y] = kit.world(u, v), dx = x + 398.4, dy = y + 640.8, s = dx * 0.62 - dy * 0.785, t = dx * 0.785 + dy * 0.62;
      return up(-51.6 + (3.1 - 0.16 * Math.max(0, s)) * Math.max(0, 1 - (t / 2.7) ** 2) * smooth(-6, -2, s) * smooth(9.5, 7, s) + bumps(s * 1.4, t * 2) * 0.8);
    }, { size: 1.7 });
    // The steam hoist: an upright boiler with its smoke box, on skids, a drum beside it.
    const boiler = at(-442.9, -653.3);
    kit.cylinder(boiler, up(G + 0.35), up(G + 2.35), 0.52, 0.52, { sides: 18, skin: "plain/black" });
    kit.cylinder(boiler, up(G + 2.35), up(G + 2.95), 0.54, 0.2, { sides: 18, skin: "plain/iron" });
    for (const h of [0.8, 1.45, 2.1]) kit.cylinder(boiler, up(G + h), up(G + h + 0.05), 0.54, 0.54, { sides: 18, skin: "plain/iron" });
    for (const o of [-0.6, 0.6]) kit.beam(P(-444.2 + o * 0.5, -652.6 + o * 0.8, G + 0.18), P(-440.6 + o * 0.5, -654.9 + o * 0.8, G + 0.18), 0.24, 0.3, "timber/pile");
    const drum = P(-441.4, -654.3, G + 0.85);
    for (const o of [-0.55, 0.55]) for (let i = 0; i < 14; i++) {
      const g = (j) => (Math.PI * 2 * j) / 14, c = (j, r) => [drum[0] + 0.53 * o + 0.84 * r * Math.cos(g(j)), drum[1] + 0.84 * o - 0.54 * r * Math.cos(g(j)), drum[2] + r * Math.sin(g(j))];
      const q = [c(i, 0.34), c(i, 0.5), c(i + 1, 0.5), c(i + 1, 0.34)];
      kit.quad(...q, "plain/iron");
      kit.quad(...q.slice().reverse(), "plain/iron");
    }
    kit.beam([drum[0] - 0.3, drum[1] - 0.46, drum[2]], [drum[0] + 0.3, drum[1] + 0.46, drum[2]], 0.36, 0.36, "plain/tar");
    // A cart with two wheels, and burnt timber beside it.
    const wheel = (x, y, r) => {
      const n = 16, o = P(x, y, G - 0.1 + r), e = [0.842, -0.539], c = (j, q) => { const t = (j * 2 * Math.PI) / n; return [o[0] + e[0] * q * Math.cos(t), o[1] + e[1] * q * Math.cos(t), o[2] + q * Math.sin(t)]; };
      for (let i = 0; i < n; i++) { const q = [c(i, r - 0.09), c(i, r), c(i + 1, r), c(i + 1, r - 0.09)]; kit.quad(...q, "plain/pile"); kit.quad(...q.slice().reverse(), "plain/pile"); }
      for (let i = 0; i < 6; i++) kit.beam(c((i * n) / 12, r - 0.05), c((i * n) / 12 + n / 2, r - 0.05), 0.05, 0.05, "plain/pile");
    };
    wheel(-423.2, -664.2, 0.62); wheel(-422.4, -662.9, 0.62); wheel(-421, -665.6, 0.45); wheel(-420.2, -664.3, 0.45);
    kit.box([...at(-423.9, -665.9), up(G + 0.75)], [...at(-420, -663.3), up(G + 0.95)], "timber/pile", { under: true });
    for (let i = 0; i < 34; i++) {
      const x = kit.between(-429, -421.6), y = -668.2 - (x + 429.2) * 0.72 + kit.between(-0.9, 0.9), l = kit.between(0.8, 2.4), t = -0.6 + kit.between(-0.35, 0.35), h = G + kit.between(0, 0.85);
      kit.beam(P(x - l * Math.cos(t), y - l * Math.sin(t), h), P(x + l * Math.cos(t), y + l * Math.sin(t), h + kit.between(-0.1, 0.25)), kit.between(0.08, 0.3), kit.between(0.06, 0.2), kit.pick(["timber/pile", "plain/tar", "timber/plank", "plain/black"]));
    }
    // Lumber, barrels, a box and rolls of roofing on what was left of the planked street.
    const pale = "timber/canvas", low = -50.68;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) kit.beam(P(-452.9 + i * 0.26, -644.7 + i * 0.16, low + 0.08 + j * 0.13), P(-449.9 + i * 0.26, -648.6 + i * 0.16, low + 0.08 + j * 0.13), 0.27, 0.1, kit.pick([pale, "timber/cream", "timber/tan"]));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) kit.beam(P(-451.7 + i * 0.3, -634.8 + i * 0.4, low + 0.08 + j * 0.13), P(-449 + i * 0.3, -637.2 + i * 0.4, low + 0.08 + j * 0.13), 0.28, 0.1, kit.pick(["timber/weathered", "timber/plank", "timber/tan"]));
    for (const [x, y, h] of [[-449.6, -640.2, 0.2], [-449.2, -639.7, 0.2], [-449.4, -639.9, 0.52]]) kit.beam(P(x - 0.55, y + 0.75, low + h), P(x + 0.55, y - 0.75, low + h), 0.36, 0.34, "plain/canvas");
    for (const [x, y] of [[-447.7, -652.6], [-450.7, -646.3], [-451, -645.7]]) kit.lathe(at(x, y), [[0.22, up(low)], [0.29, up(low + 0.28)], [0.29, up(low + 0.55)], [0.23, up(low + 0.84)]], { sides: 12, skin: "timber/weathered" });
    kit.at({ at: at(-448.3, -651.6), z: up(low), turn: -58 }, () => kit.box([-0.5, -0.35, 0], [0.5, 0.35, 0.92], "boards/tan"));
    for (let i = 0; i < 26; i++) {
      const x = kit.between(-450, -447.4), y = -647.4 - (x + 450) * 1.5 + kit.between(-1, 1.6), t = kit.rand() * 6.3, l = kit.between(0.3, 1);
      kit.beam(P(x - l * Math.cos(t), y - l * Math.sin(t), low + 0.1), P(x + l * Math.cos(t), y + l * Math.sin(t), low + kit.between(0.1, 0.9)), 0.12, 0.04, kit.pick([pale, "timber/weathered"]));
    }
    // Boxes by the bank, sheets and logs at the far curb.
    for (const [x, y, w, h] of [[-412.2, -651.8, 0.5, 0.6], [-411.4, -652.2, 0.4, 0.42], [-412.4, -650.8, 0.35, 0.9], [-410.6, -651.9, 0.45, 0.35]]) kit.at({ at: at(x, y), z: up(-51.3), turn: 20 }, () => kit.box([-w, -w * 0.7, 0], [w, w * 0.7, h], "boards/canvas"));
    for (let i = 0; i < 9; i++) kit.beam(P(-409.4 + i * 0.35, -657.6 - i * 0.25, -51.1), P(-408.3 + i * 0.35, -658.4 - i * 0.25, -51 + kit.between(0.05, 0.4)), 0.7, 0.05, "plain/white");
    kit.beam(P(-409.6, -656.2, -51.1), P(-406.4, -664.6, -51.1), 0.26, 0.24, "timber/tan");
    // Posts of a burnt floor in the low ground east of Commercial Street.
    for (const [x, y, z] of [[-398.7, -650.9, -49.2], [-396.2, -653.6, -49.6], [-394.2, -652.6, -49.4], [-393, -655, -49.8], [-392.3, -650.4, -49.2], [-390.4, -652.4, -49.3], [-388.6, -649.8, -49.4]]) kit.cylinder(at(x, y), up(-52.6), up(z), 0.2, 0.18, { sides: 8, skin: "timber/pile" });
  });
});

// A pile driver: two leads with the hammer between them, two legs to the sides and a ladder that
// slants back. The record gives the place of the leads and which way the ladder goes.
register("atf-ruin-pile-driver", (kit, record) => {
  const H = record.wall ?? 10.8, wood = "timber/pile";
  for (const s of [-1, 1]) {
    kit.beam([s * 0.36, 0, 0.2], [s * 0.36, 0, H], 0.28, 0.3, wood);
    kit.beam([s * 2.3, 0.4, 0], [s * 0.46, 0, H - 0.5], 0.2, 0.2, wood);
    kit.beam([s * 0.78, 3.2, 0.2], [s * 0.42, 0.25, H - 0.7], 0.16, 0.2, wood);
    kit.beam([s * 1, -1.4, 0.05], [s * 1, 4.2, 0.05], 0.32, 0.32, wood);
  }
  kit.beam([-0.95, 0, H - 0.35], [0.95, 0, H - 0.35], 0.34, 0.3, wood);
  kit.beam([-2.8, 0.1, 0.3], [2.8, 0.1, 0.3], 0.3, 0.32, wood);
  kit.box([-0.22, -0.2, H * 0.55], [0.22, 0.2, H * 0.55 + 0.95], "plain/black", { under: true });
  kit.fine(() => {
    kit.beam([-3, 3.3, 0.3], [3, 3.3, 0.3], 0.3, 0.32, wood);
    for (let i = 0; i < 20; i++) {
      const t = (i + 0.7) / 20.5, y = 3.2 + (0.25 - 3.2) * t, z = 0.2 + (H - 0.9) * t, w = 0.78 - 0.36 * t;
      kit.beam([-w, y - 0.1, z], [w, y - 0.1, z], 0.06, 0.1, "timber/weathered");
    }
    for (let i = 1; i < 5; i++) { const z = (H * i) / 5.4, w = 2.3 - (1.84 * z) / (H - 0.5); kit.beam([-w, 0.1, z], [w, 0.1, z], 0.1, 0.16, wood); }
    kit.box([-0.45, -0.18, H - 0.2], [0.45, 0.18, H + 0.42], "plain/black", { under: true });
    kit.beam([-0.16, -0.24, H + 0.12], [0.16, -0.24, H + 0.12], 0.5, 0.5, "plain/iron");
    // Ropes, to the hammer and from the head to the ground.
    kit.beam([0, 0, H * 0.55 + 0.95], [0, 0, H], 0.03, 0.03, "plain/pile", { ends: false });
    kit.beam([0.2, 0.3, H], [0.3, 4.4, 0.5], 0.03, 0.03, "plain/pile", { ends: false });
  });
});

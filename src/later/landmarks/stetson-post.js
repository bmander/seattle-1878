// The Stetson and Post Block at the northeast corner of Second and Marion, five houses in one
// row of 1881, and the New York Kitchen Block that shops before it made of the same row after
// the fire of 1889. Paul Dorpat's page about it has the photographs. Three of them, EF, EG and
// EH of the walk, give the sizes of the houses, and EI those of the shops, see
// seattle/fits/fit_stetson_post.py. Guessed: the colours, the back, the kitchens above their
// plan, how the shops are divided, and what hides behind the trees and vines.
// Record frame: the front looks west to Second, u runs south to Marion, v east to the alley.
// House 0 is the northernmost, house 2 has the tower instead of a bay. One can go into every
// house, and in the middle one up to the room in the roof of its tower, see phonograph/. So its front door, the
// windows of its parlour, its landing and its tower, and the round lights are real openings,
// and nothing of the front or the roof runs through the tower.
import { register } from "./index.js";
import { door, opening } from "./church-parts.js";
import { awning } from "./burnt-parts.js";
import { grow } from "../build.js";
import { gate, oculus, windows } from "../../phonograph/towerPlan.js";

import { backWall as B, pitch as M, offsets, service, serving, thickness, wing } from "../../phonograph/residencePlan.js";
const N = -2.5 * M, S = 2.5 * M, F = -5.33;
const DOOR = M / 2 - 2.06, BAY = M / 2 + 1.19, EAVE = 8.03, DECK = 10.05, INSET = 0.57;
const HOUSES = [0, 1, 2, 3, 4], BAYS = [0, 1, 3, 4];
const TRIM = "white", T = "plain/" + TRIM, PAINT = "cream", TIN = "tinroof/tin", IRON = "plain/iron";
const HIGH = 2; // the house with the tower
const TOWER = 1.12, HALF = 1.57, GAP = [TOWER - HALF + 0.04, TOWER + HALF - 0.04], REAR = F - 1.14 + 3.04;
const doorAt = (i) => N + i * M + DOOR, bayAt = (i) => N + i * M + BAY;
const lerp = (a, b, t) => a + (b - a) * t;
// An outline about the row, begun and ended at the two sides of the tower.
const round = ([a, b, c, d]) => [[GAP[1], a[1]], b, c, d, a, [GAP[0], a[1]]];

// A turned baluster or post between two heights. rows are [radius, share of the height].
const turned = (kit, at, z0, z1, rows, sides = 5, skin = T) => kit.lathe(at, rows.map(([r, t]) => [r, lerp(z0, z1, t)]), { sides, skin });
const BALUSTER = [[0.035, 0], [0.075, 0.28], [0.03, 0.52], [0.06, 0.94], [0.06, 1]];

// Rail, foot and balusters from p to q, both [u, v, z] at the foot.
function balustrade(kit, p, q, { high = 0.68, every = 0.27 } = {}) {
  kit.fine(() => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / every)), up = (a, z) => [a[0], a[1], a[2] + z];
    kit.beam(up(p, high - 0.05), up(q, high - 0.05), 0.17, 0.1, T);
    kit.beam(up(p, 0.05), up(q, 0.05), 0.14, 0.1, T);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, z = lerp(p[2], q[2], t);
      turned(kit, [lerp(p[0], q[0], t), lerp(p[1], q[1], t)], z + 0.1, z + high - 0.1, BALUSTER, 4);
    }
  });
}
// A square pedestal with a cap, and an urn on it.
function pedestal(kit, [u, v], z0, z1, wide = 0.28, urn = true) {
  const h = wide / 2, k = h + 0.05;
  kit.box([u - h, v - h, z0], [u + h, v + h, z1], T);
  kit.fine(() => {
    for (const z of [z1 - 0.07, z0 + (z1 - z0) * 0.42]) kit.box([u - k, v - k, z], [u + k, v + k, z + 0.09], T, { under: true });
    if (urn) kit.lathe([u, v], [[0.05, z1], [0.05, z1 + 0.06], [0.15, z1 + 0.15], [0.13, z1 + 0.21], [0.04, z1 + 0.28], [0.045, z1 + 0.36], [0, z1 + 0.44]], { sides: 8, skin: T });
  });
}
// The iron rings with a spike over each, between two rails, and posts with finials.
function crest(kit, a, b, z, { high = 0.5, every = 0.255, posts = [] } = {}) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b, z), n = Math.max(1, Math.round(l / every)), r = Math.min(every * 0.46, high * 0.27);
  kit.fine(() => {
    for (const [y, t] of [[0.06, 0.05], [high, 0.05]]) kit.beam(p(0, y, 0), p(l, y, 0), t, t, IRON);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * l) / n, y = high * 0.56;
      for (let k = 0; k < 6; k++) {
        const [g, h] = [k, k + 1].map((q) => (q * Math.PI) / 3 + 0.52), at = (w, s) => p(x + s * Math.cos(w), y + s * Math.sin(w) * 1.25, 0);
        kit.quad(at(g, r - 0.032), at(h, r - 0.032), at(h, r), at(g, r), IRON);
      }
      kit.plane([p(x - 0.02, 0.08, 0), p(x + 0.02, 0.08, 0), p(x + 0.045, high * 0.42, 0), p(x - 0.045, high * 0.42, 0)], IRON);
      kit.plane([p(x - 0.045, high, 0), p(x + 0.045, high, 0), p(x + 0.012, high + 0.2, 0), p(x - 0.012, high + 0.2, 0)], IRON);
    }
    for (const x of posts) kit.lathe(p(x, 0, 0).slice(0, 2), [[0.06, z], [0.05, z + high], [0.1, z + high + 0.08], [0.04, z + high + 0.15], [0.09, z + high + 0.25], [0.03, z + high + 0.33], [0, z + high + 0.46]], { sides: 6, skin: IRON });
  });
}
// The frieze of hanging teeth over windows and under the eaves, from height y down to y - high.
function teeth(kit, a, b, y, high = 0.24, every = 0.17) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b), n = Math.max(1, Math.round(l / every)), w = l / n;
  kit.fine(() => {
    kit.bar(p, 0, l, y - 0.03, y + 0.05, 0.07, T, { ends: false });
    for (let i = 0; i < n; i++) {
      const x = i * w;
      kit.plane([p(x + w * 0.5, y - high, 0.05), p(x + w * 0.86, y - high * 0.6, 0.05), p(x + w * 0.86, y - 0.03, 0.05), p(x + w * 0.14, y - 0.03, 0.05), p(x + w * 0.14, y - high * 0.6, 0.05)], T);
    }
  });
}
// A long scrolled bracket under an eave, x along the wall, from y0 up to y1.
function bracket(kit, p, x, y0, y1, out, wide = 0.12) {
  const h = wide / 2, line = [[0, 0.05], [0.1, 0.17], [0.42, 0.13], [0.55, 0.3], [0.8, 0.42], [1, out]];
  for (const s of [-h, h]) kit.plane([p(x + s, y0, 0), ...line.map(([t, o]) => p(x + s, lerp(y0, y1, t), Math.min(o, out))), p(x + s, y1, 0)], T);
  for (let i = 1; i < line.length; i++) {
    const [[t, o], [g, q]] = [line[i - 1], line[i]].map(([a, b]) => [lerp(y0, y1, a), Math.min(b, out)]);
    kit.quad(p(x - h, t, o), p(x + h, t, o), p(x + h, g, q), p(x - h, g, q), T);
  }
}
const small = (kit, p, x, y, out = 0.3) => kit.beam(p(x, y - 0.3, 0.04), p(x, y, out), 0.09, 0.12, T, { ends: false });

// A sloping roof of tin round a bay or over a porch: lip and top are open paths.
function skirt(kit, path, z, high, { over = 0.33, inset = 0.06, crested = false, skin = TIN } = {}) {
  const lip = grow(path, over, false), top = grow(path, -inset, false);
  for (let i = 1; i < path.length; i++) kit.quad([...lip[i - 1], z + 0.1], [...lip[i], z + 0.1], [...top[i], z + high], [...top[i - 1], z + high], skin);
  kit.band(lip, z - 0.03, z + 0.1, 0.02, T, { closed: false, top: false });
  kit.flat([...lip], z - 0.02, "deck/" + TRIM);
  if (crested) kit.fine(() => {
    for (let i = 1; i < top.length; i++) {
      const [a, b] = [top[i - 1], top[i]], p = kit.onWall(a, b, z + high), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 0.2));
      kit.bar(p, 0, l, -0.03, 0.05, 0.03, T, { ends: false });
      for (let k = 0; k < n; k++) { const x = ((k + 0.5) * l) / n; kit.plane([p(x - 0.07, 0.05, 0.01), p(x + 0.07, 0.05, 0.01), p(x + 0.05, 0.13, 0.01), p(x, 0.19, 0.01), p(x - 0.05, 0.13, 0.01)], T); }
    }
  });
  return { lip, top };
}
const sash = { trim: TRIM, ring: 0.1, sill: false, lit: 0.3 };
// A shelf on brackets over a window, with boards that hang down beside it.
function hood(kit, a, b, x, y, wide) {
  const p = kit.onWall(a, b), l = x - wide / 2, r = x + wide / 2;
  kit.fine(() => {
    kit.bar(p, l, r, y, y + 0.1, 0.12, T);
    kit.bar(p, l - 0.06, r + 0.06, y + 0.1, y + 0.18, 0.26, T);
    for (let i = 0; i < 9; i++) kit.bar(p, lerp(l + 0.04, r - 0.1, i / 8), lerp(l + 0.04, r - 0.1, i / 8) + 0.06, y - 0.06, y, 0.1, T);
    for (const s of [l + 0.07, r - 0.07]) kit.bar(p, s - 0.07, s + 0.07, y - 0.5, y, 0.07, T);
  });
}

function bay(kit, i, wall) {
  const c = bayAt(i), f = F - 1.14, path = [[c - 1.39, F], [c - 0.96, f], [c + 0.96, f], [c + 1.39, F]];

  for (let k = 0; k < 3; k++) {
    const [a, b] = [path[k], path[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b), xs = k === 1 ? [0.96 - 0.44, 0.96 + 0.44] : [l / 2];
    holed(kit, a, b, undefined, 6.94, { ...wall, corners:false },
      xs.flatMap(x => [[x-.33,x+.33,.72,2.92],[x-.33,x+.33,4.36,6.28]]));
    for (const x of xs) {
      opening(kit, a, b, { ...sash, clear:true, x, y: 0.72, w: 0.66, h: 2.2, head: "segment", bars: [1, 2] });
      opening(kit, a, b, { ...sash, clear:true, x, y: 4.36, w: 0.66, h: 1.92, head: "segment", bars: [1, 2] });
    }
    teeth(kit, a, b, 3.32, 0.28);
    teeth(kit, a, b, 6.62, 0.26);
    kit.fine(() => {
      kit.bar(p, 0, l, 0.62, 0.72, 0.09, T, { ends: false });
      kit.bar(p, 0, l, 0.1, 0.2, 0.07, T, { ends: false });
      kit.bar(p, 0.14, l - 0.14, 0.28, 0.54, 0.045, T);
      kit.bar(p, 0.2, l - 0.2, 0.33, 0.49, 0.055, "plain/" + PAINT);
      for (const x of [0.05, l - 0.05]) for (const [y0, y1] of [[0.72, 3.3], [4.3, 6.6]]) kit.bar(p, x - 0.05, x + 0.05, y0, y1, 0.05, T, { top: false, under: false });
      for (const x of k === 1 ? [0.1, l / 2, l - 0.1] : [l * 0.35]) for (const y of [3.68, 6.9]) small(kit, p, x, y);
    });
  }
  skirt(kit, path, 3.71, 0.55);
  kit.band(path, 4.2, 4.33, 0.05, T, { closed: false });
  const { top } = skirt(kit, path, 6.94, 0.45, { crested: true });
  kit.flat(top, 7.36, TIN);
}

// The barrel dormer over a bay. Its two windows stand back under the arch.
function dormer(kit, c) {
  const f = F - 0.61, foot = 8.02, R = 1.33, mid = 8.23, sides = 12, at = (r, i) => [c - r * Math.cos((i * Math.PI) / sides), mid + r * Math.sin((i * Math.PI) / sides)];
  const ring = (r) => [[c - r, foot], ...Array.from({ length: sides + 1 }, (_, i) => at(r, i)), [c + r, foot]], outer = ring(R), inner = ring(R - 0.17), back = F - 0.05;
  for (let i = 1; i < outer.length; i++) {
    const [[u, z], [x, y]] = [outer[i - 1], outer[i]], [[g, h], [j, k]] = [inner[i - 1], inner[i]];
    kit.quad([u, f, z], [x, f, y], [x, F + 1.0, y], [u, F + 1.0, z], TIN);
    kit.quad([g, f, h], [j, f, k], [x, f, y], [u, f, z], T);
    kit.quad([g, f, h], [j, f, k], [j, back, k], [g, back, h], "plain/" + PAINT);
  }
  kit.quad([c - R, f, foot], [c + R, f, foot], [c + R, back, foot], [c - R, back, foot], TIN);
  const l = R - 0.17, a = [c - l, back], b = [c + l, back];
  kit.wall(a, b, 1, kit.facade({ on: "plain", paint: PAINT, trim: TRIM, bays: 0 }), { from: foot, foot: 0, relief: false, top: [[2 * l, mid - foot], ...Array.from({ length: 9 }, (_, i) => [l + l * Math.cos((i * Math.PI) / 8), mid - foot + l * Math.sin((i * Math.PI) / 8)]).slice(1, -1), [0, mid - foot]] });
  for (const s of [-0.34, 0.34]) opening(kit, a, b, { ...sash, x: l + s, y: foot + 0.1, w: 0.5, h: 1.12, head: "round", bars: [1, 2], sides: 4, ring: 0.07 });
  kit.fine(() => {
    // Beads along the edge of the arch.
    for (let i = 0; i <= 26; i++) { const w = (i * Math.PI) / 26, r = R - 0.085, u = c - r * Math.cos(w), z = mid + r * Math.sin(w); kit.box([u - 0.032, f - 0.035, z - 0.032], [u + 0.032, f, z + 0.032], T); }
    kit.lathe([c, f + 0.12], [[0.07, mid + R - 0.05], [0.09, mid + R + 0.12], [0.035, mid + R + 0.2], [0.06, mid + R + 0.75], [0.075, mid + R + 0.82], [0.03, mid + R + 0.9], [0, mid + R + 1.5]], { sides: 6, skin: IRON });
  });
}

// The mansard, hollow below and steep above, with a band of scales between plain shingles.
function mansard(kit) {
  const box = [[N, F], [S, F], [S, B], [N, B]], rows = [[0.61, EAVE], [0.2, 8.32], [-0.1, 8.72], [-0.32, 9.2], [-0.46, 9.7], [-INSET, DECK - 0.24]];
  const skins = ["roof/slateroof", "roof/slateroof", "scales/slate", "scales/slate", "roof/slateroof"], ring = rows.map(([o]) => grow(box, o));
  for (let k = 1; k < rows.length; k++) for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, [a, b, c, d] = [ring[k - 1][i], ring[k - 1][j], ring[k][j], ring[k][i]], [low, high] = [rows[k - 1][1], rows[k][1]];
    // On the front the roof is open at the tower, and its foot where the dormers stand.
    const cuts = i ? [] : HOUSES.flatMap((n) => (n === HIGH ? GAP : k < 3 ? [bayAt(n) - 1.2, bayAt(n) + 1.2] : []));
    const foot = [a[0], ...cuts, b[0]], head = [d[0], ...cuts, c[0]];
    if (i) kit.quad([...a, low], [...b, low], [...c, high], [...d, high], skins[k - 1]);
    else for (let n = 0; n < foot.length; n += 2) kit.quad([foot[n], a[1], low], [foot[n + 1], a[1], low], [head[n + 1], d[1], high], [head[n], d[1], high], skins[k - 1]);
  }
  const deck = grow(box, -INSET);
  const [low, inner] = [ring[0], box].map(round), back = REAR - 0.03;
  kit.flat([...round(deck), [GAP[0], back], [GAP[1], back]], DECK, "tarroof/tar");
  kit.band(round(deck), DECK - 0.26, DECK - 0.08, 0.05, "plain/slate", { closed: false });
  kit.band(round(deck), DECK - 0.08, DECK + 0.05, 0.13, "plain/slate", { closed: false });
  kit.band(low, EAVE - 0.14, EAVE, 0.03, T, { closed: false, top: false });
  for (let i = 1; i < low.length; i++) kit.flat([low[i - 1], low[i], inner[i], inner[i - 1]], EAVE - 0.12, "deck/" + TRIM);
  kit.fine(() => {
    // Beads along the gutter, as along the dormers.
    for (let i = 0; i < 4; i++) {
      const a = ring[0][i], b = ring[0][(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 0.3), p = kit.onWall(a, b), free = (x) => i || a[0] + x < GAP[0] || a[0] + x > GAP[1];
      if (i !== 2) for (let k = 0; k < n; k++) if (free(((k + 0.5) * l) / n)) kit.quad(p(((k + 0.35) * l) / n, EAVE - 0.1, 0.045), p(((k + 0.65) * l) / n, EAVE - 0.1, 0.045), p(((k + 0.65) * l) / n, EAVE - 0.03, 0.045), p(((k + 0.35) * l) / n, EAVE - 0.03, 0.045), "plain/slate");
    }
  });
  const edge = grow(deck, -0.04), long = (i) => Math.hypot(edge[(i + 1) % 4][0] - edge[i][0], edge[(i + 1) % 4][1] - edge[i][1]);
  for (let i = 0; i < 4; i++) {
    const l = long(i), n = i % 2 ? 3 : 10, posts = i % 2 ? Array.from({ length: n }, (_, k) => (k * l) / n) : [0, ...Array.from({ length: 9 }, (_, k) => (i ? l - 2.23 - (8 - k) * M / 2 : 2.23 + k * M / 2))].filter((x) => x >= 0 && x < l - 0.3);
    if (i) { crest(kit, edge[i], edge[(i + 1) % 4], DECK + 0.05, { posts }); continue; }
    const v = edge[0][1], [l0, r0] = GAP.map((u) => u - edge[0][0]);
    crest(kit, edge[0], [GAP[0], v], DECK + 0.05, { posts: posts.filter((x) => x < l0) });
    crest(kit, [GAP[1], v], edge[1], DECK + 0.05, { posts: posts.filter((x) => x > r0).map((x) => x - r0) });
  }
}

// A flat face with a round hole in it. q are its corners: the foot from left to right, then the
// head from right to left. at is the middle of the hole along the foot and its height.
function pierced(kit, q, at, r, skin) {
  if (!kit.on) return;
  const k = kit.skin(skin), [p0, p1, , p3] = q, long = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), e = [(p1[0] - p0[0]) / long, (p1[1] - p0[1]) / long];
  const along = (p) => (p[0] - p0[0]) * e[0] + (p[1] - p0[1]) * e[1], rise = p3[2] - p0[2], x3 = along(p3), lean = [p3[0] - p0[0] - e[0] * x3, p3[1] - p0[1] - e[1] * x3], slope = Math.hypot(rise, ...lean) / rise;
  const piece = (points) => kit.fan(points.map(([x, z]) => kit.vertex(p0[0] + e[0] * x + lean[0] * (z / rise), p0[1] + e[1] * x + lean[1] * (z / rise), p0[2] + z, x, z * slope, 0, 0, k))[0], points.length);
  const n = 12, [m, z] = [at[0], at[1] - p0[2]], x = (i) => m - r * Math.cos((i * Math.PI) / n), y = (i) => r * Math.sin((i * Math.PI) / n);
  piece([[0, 0], [m - r, 0], [m - r, rise], [x3, rise]]);
  piece([[m + r, 0], [long, 0], [along(q[2]), rise], [m + r, rise]]);
  for (let i = 0; i < n; i++) {
    piece([[x(i), 0], [x(i + 1), 0], [x(i + 1), z - y(i + 1)], [x(i), z - y(i)]]);
    piece([[x(i), z + y(i)], [x(i + 1), z + y(i + 1)], [x(i + 1), rise], [x(i), rise]]);
  }
}

// A wall with holes in it, [x0, x1, y0, y1] in metres along and up, whose cladding goes on
// from piece to piece. Holes that share an edge of x lie in the same strip.
function holed(kit, a, b, low, high, f, holes) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (x) => [lerp(a[0], b[0], x / l), lerp(a[1], b[1], x / l)], xs = [...new Set([0, l, ...holes.flatMap((h) => h.slice(0, 2))])].sort((p, q) => p - q);
  for (let i = 1; i < xs.length; i++) {
    const [x0, x1] = [xs[i - 1], xs[i]], cuts = holes.filter((h) => h[0] < x1 - 1e-6 && h[1] > x0 + 1e-6).sort((p, q) => p[2] - q[2]);
    let z = low;
    for (const [, , y0, y1] of [...cuts, [0, 0, high, high]]) {
      if (y0 === -Infinity) { z = y1; continue; }
      if (z === undefined) kit.wall(at(x0), at(x1), y0, f, { relief: false });
      else if (y0 > z + 0.004) kit.wall(at(x0), at(x1), y0, f, { foot: z, relief: false });
      z = y1;
    }
  }
}

function tower(kit, wall) {
  const c = TOWER, h = HALF, f = F - 1.14, b = REAR, box = [[c - h, f], [c + h, f], [c + h, b], [c - h, b]], up = 11.95, a = box[0], d = box[1], p = kit.onWall(a, d);
  // Its foot is the bay of the parlour, so its sides go no farther than the front of the house there.
  const deep = b - f, room = b - F;
  holed(kit, box[3], a, undefined, up, wall, [[0, room, -Infinity, 7.05]]);
  holed(kit, d, box[2], undefined, up, wall, [[deep - room, deep, -Infinity, 7.05]]);
  const cut = ({ x, half, z }) => [x - half - a[0], x + half - a[0], ...z], { eye } = windows;
  holed(kit, a, d, undefined, up, { ...wall, corners: false }, [...windows.parlour.map(cut), ...windows.parlour.map(q => cut({...q, z: [4.52,6.26]})), ...windows.tower.map(cut), cut({ x: eye.x, half: 0.24, z: [eye.z - 0.24, eye.z + 0.24] })]);
  kit.wall(box[2], box[3], up - 9.9, wall, { from: 9.9, foot: 0 });
  for (const s of [-0.44, 0.44]) {
    opening(kit, a, d, { ...sash, x: h + s, y: 0.95, w: 0.68, h: 2.1, head: "segment", bars: [1, 2], clear: true });
    opening(kit, a, d, { ...sash, x: h + s, y: 4.52, w: 0.68, h: 1.74, head: "segment", clear: true, bars: [1, 2] });
    opening(kit, a, d, { ...sash, x: h + s * 1.05, y: 7.55, w: 0.6, h: 1.92, head: "round", bars: [1, 2], sides: 5, ring: 0.12, clear: true });
  }
  kit.fine(() => {
    kit.bar(p, 0.25, 2 * h - 0.25, 0.34, 0.76, 0.04, T);
    kit.bar(p, 0.33, 2 * h - 0.33, 0.42, 0.68, 0.05, "plain/" + PAINT);
    kit.bar(p, 0, 2 * h, 0.82, 0.94, 0.09, T, { ends: false });
    kit.bar(p, 0, 2 * h, 0.1, 0.2, 0.07, T);
    kit.bar(p, 0.1, 2 * h - 0.1, 4.38, 4.5, 0.09, T);
    for (const x of [0.08, 2 * h - 0.08]) for (const [y0, y1] of [[0, 3.6], [4.3, 7], [7, up - 0.3]]) kit.bar(p, x - 0.08, x + 0.08, y0, y1, 0.05, T, { top: false, under: false });
    // The round window in its hood above the pair, joined to it by curling boards.
    const y = 10.2, at = (w, r, o) => p(h + r * Math.cos(w), y + r * Math.sin(w), o);
    for (let i = 0; i < 12; i++) { const [g, k] = [i, i + 1].map((q) => (q * Math.PI) / 6); kit.quad(at(g, 0.21, 0.05), at(k, 0.21, 0.05), at(k, 0.32, 0.05), at(g, 0.32, 0.05), T); }
    for (let i = 0; i < 12; i++) {
      const [g, k] = [(i * Math.PI) / 6, ((i + 1) * Math.PI) / 6], on = i < 6 ? 0.2 : 0.09, r = i < 6 ? 0.52 : 0.42;
      kit.quad(at(g, 0.3, on), at(k, 0.3, on), at(k, r, on), at(g, r, on), T);
      kit.quad(at(g, r, on), at(k, r, on), at(k, r, 0), at(g, r, 0), T);
      kit.quad(at(g, 0.3, 0), at(k, 0.3, 0), at(k, 0.3, on), at(g, 0.3, on), T);
    }
    for (const s of [-1, 1]) {
      kit.bar(p, h + s * 0.85 - 0.3, h + s * 0.85 + 0.3, y - 0.02, y + 0.12, 0.2, T);
      kit.bar(p, h + s * 1.02 - 0.06, h + s * 1.02 + 0.06, y - 0.55, y, 0.08, T);
      kit.plane([p(h, y - 0.42, 0.06), p(h + s * 0.95, y - 0.72, 0.06), p(h + s * 0.95, y - 0.5, 0.06), p(h + s * 0.4, y - 0.12, 0.06), p(h, y - 0.3, 0.06)], T);
    }
  });
  teeth(kit, a, d, 3.42, 0.28);
  teeth(kit, a, d, 6.62, 0.24);
  skirt(kit, [[c - h, F], a, d, [c + h, F]], 3.71, 0.55);
  // The balcony on its great brackets.
  const y = 7.02, o = 0.72, q = [[c - h + 0.02, f], [c - h + 0.02, f - o], [c + h - 0.02, f - o], [c + h - 0.02, f]];
  kit.band([[c - h, f], [c + h, f]], y, y + 0.16, o, T, { closed: false });
  kit.fine(() => {
    kit.band([[c - h, f], [c + h, f]], y - 0.12, y, o - 0.12, T, { closed: false });
    for (const x of [0.16, 0.52, 2 * h - 0.52, 2 * h - 0.16]) bracket(kit, p, x, 6.02, y, o - 0.1, 0.13);
    for (const s of [1, 2]) kit.post([q[s][0] + (s === 1 ? 0.07 : -0.07), q[s][1] + 0.07], y + 0.16, y + 0.95, 0.12, T), kit.finial([q[s][0] + (s === 1 ? 0.07 : -0.07), q[s][1] + 0.07], y + 0.95, 0.35, TRIM);
  });
  for (let i = 1; i < 4; i++) balustrade(kit, [q[i - 1][0], q[i - 1][1] + (i === 1 ? -0.05 : 0.07), y + 0.16], [q[i][0], q[i][1] + (i === 3 ? -0.05 : 0.07), y + 0.16], { high: 0.58, every: 0.2 });

  // Its eave and the roof like a bell.
  const mid = [c, (f + b) / 2], k = (x, z) => box.map(([u, v]) => [mid[0] + (u - mid[0]) * (1 + x / h), mid[1] + (v - mid[1]) * (1 + x / (1.52)), z]);
  const rows = [k(0.62, up), k(0.12, up + 0.42), k(-0.22, up + 1.0), k(-0.4, up + 1.75), k(-0.56, up + 2.5), k(-0.76, 15.05)];
  for (let r = 1; r < rows.length; r++) for (let i = 0; i < 4; i++) {
    const q = [rows[r - 1][i], rows[r - 1][(i + 1) % 4], rows[r][(i + 1) % 4], rows[r][i]], skin = r === 2 || r > 3 ? "scales/slate" : "roof/slateroof";
    if (r === 4) pierced(kit, q, [Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) / 2, oculus.z], oculus.r, skin);
    else kit.plane(q, skin);
  }
  const eave = rows[0].map((v) => v.slice(0, 2)), top = k(-0.7, 0).map((v) => v.slice(0, 2));
  for (let i = 0; i < 4; i++) kit.flat([eave[i], eave[(i + 1) % 4], box[(i + 1) % 4], box[i]], up - 0.1, "deck/" + TRIM);
  kit.band(eave, up - 0.12, up, 0.03, T, { top: false });
  kit.flat(top, 15.26, "tarroof/tar");
  kit.band(top, 15.02, 15.26, 0.06, "plain/slate");
  for (let i = 0; i < 4; i++) {
    const [s, e] = [box[i], box[(i + 1) % 4]], l = Math.hypot(e[0] - s[0], e[1] - s[1]), g = kit.onWall(s, e);
    teeth(kit, s, e, up - 0.75, 0.22);
    kit.fine(() => { for (const x of [0.12, 0.42, l - 0.42, l - 0.12]) bracket(kit, g, x, up - 1.25, up - 0.1, 0.5, 0.1); });
    crest(kit, top[i], top[(i + 1) % 4], 15.28, { high: 0.42, every: 0.23, posts: [0] });
    // A small round light in each side of the bell.
    const [m, w] = [[rows[3][i], rows[3][(i + 1) % 4]], [rows[4][i], rows[4][(i + 1) % 4]]].map(([x, z]) => [(x[0] + z[0]) / 2, (x[1] + z[1]) / 2]), out = [(e[1] - s[1]) / l, -(e[0] - s[0]) / l], side = [(e[0] - s[0]) / l, (e[1] - s[1]) / l];
    const at = (a0, r, o) => [w[0] + out[0] * (o + 0.05) + side[0] * r * Math.cos(a0), w[1] + out[1] * (o + 0.05) + side[1] * r * Math.cos(a0), oculus.z + r * Math.sin(a0)];
    kit.fine(() => {
      const near = (m[0] - w[0]) * out[0] + (m[1] - w[1]) * out[1] + 0.06;
      // Its rim ends just under the slates, for behind them is the little room.
      const slope = (near - 0.06) / (rows[4][0][2] - rows[3][0][2]), skin = (a0, r) => at(a0, r, (rows[4][0][2] - oculus.z - r * Math.sin(a0)) * slope - 0.07);
      for (let n = 0; n < 16; n++) {
        const [g0, g1] = [(n * Math.PI) / 8, ((n + 1) * Math.PI) / 8];
        kit.quad(at(g0, oculus.r, near), at(g1, oculus.r, near), skin(g1, oculus.r), skin(g0, oculus.r), "plain/slate");
        kit.quad(at(g0, oculus.r, near), at(g1, oculus.r, near), at(g1, 0.36, near), at(g0, 0.36, near), "plain/slate");
        kit.quad(at(g0, 0.36, near), at(g1, 0.36, near), skin(g1, 0.36), skin(g0, 0.36), "plain/slate");
      }
      const foot = [w[0] + out[0] * near, w[1] + out[1] * near];
      kit.beam([foot[0] - side[0] * 0.36, foot[1] - side[1] * 0.36, up + 1.66], [foot[0] + side[0] * 0.36, foot[1] + side[1] * 0.36, up + 1.66], 0.16, 0.09, "plain/slate");
    });
  }
}

function porch(kit, i) {
  const c = doorAt(i), a = [N, F], b = [S, F], x = c - N;
  {
    // The door that stands open: its casing, and the light over it.
    const [l, r] = gate.x.map((u) => u + offsets[i] - N), g = kit.onWall(a, b);
    opening(kit, a, b, { x, y: gate.head + 0.16, w: 1.26, h: 0.39, head: "segment", ring: 0.16, trim: TRIM, bars: [4, 1], sill: false });
    kit.fine(() => { for (const [e, k] of [[l - 0.16, l], [r, r + 0.16]]) kit.bar(g, e, k, 0, gate.head, 0.06, T); });
  }
  opening(kit, a, b, { ...sash, x, y: 4.48, w: 0.78, h: 1.74, head: "segment", bars: [2, 2], ring: 0.13, clear: true });
  hood(kit, a, b, x, 6.42, 1.34);
  const p = kit.onWall(a, b), path = [[c - 1.03, F], [c - 1.03, F - 0.74], [c + 1.03, F - 0.74], [c + 1.03, F]];
  kit.box([c - 1.05, F - 1.13, -0.2], [c + 1.05, F, 0], "deck/plank", { under: true });
  const { top } = skirt(kit, path, 3.71, 0.52, { over: 0.32, inset: 0.12, crested: true });
  kit.flat(top, 4.21, TIN);
  kit.band(path, 3.42, 3.7, 0.02, T, { closed: false });
  kit.fine(() => {
    kit.bar(p, x - 0.62, x + 0.62, 3.0, 3.42, 0.05, T);
    for (const s of [-0.89, 0.89]) for (const v of [F - 0.66, F - 0.12]) {
      const at = [c + s, v], h = 0.15;
      kit.box([at[0] - h, v - h, 0], [at[0] + h, v + h, 0.62], T);
      kit.box([at[0] - h - 0.04, v - h - 0.04, 0.62], [at[0] + h + 0.04, v + h + 0.04, 0.7], T, { under: true });
      kit.box([at[0] - h * 0.6, v - h - 0.012, 0.12], [at[0] + h * 0.6, v - h, 0.52], "plain/" + PAINT);
      kit.lathe(at, [[0.09, 0.7], [0.1, 0.78], [0.065, 0.86], [0.075, 1.55], [0.13, 1.64], [0.14, 1.74], [0.12, 1.84], [0.06, 1.92], [0.055, 2.5], [0.11, 2.62], [0.11, 2.74], [0.16, 2.78], [0.16, 2.84]], { sides: 8, skin: T });
      kit.box([at[0] - 0.08, v - 0.08, 2.84], [at[0] + 0.08, v + 0.08, 3.44], T);
      small(kit, kit.onWall([c - 1.05, F - 0.74], [c + 1.05, F - 0.74]), s + 1.05, 3.68, 0.26);
    }
    // Curved pierced boards from post to post, and a drop where they meet.
    const spandrel = (g, h, s0) => { for (let k = 0; k < 6; k++) { const [t, u] = [k / 6, (k + 1) / 6], y = (q) => 3.42 - 0.52 * (1 - Math.sin((q * Math.PI) / 2)); kit.quad([...g(t), y(t)], [...g(u), y(u)], [...g(u), y(u) + 0.09], [...g(t), y(t) + 0.09], T); if (s0 && k % 2 === 0) kit.quad([...g(t + 0.05), y(t) + 0.09], [...g(t + 0.12), y(t) + 0.09], [...g(t + 0.12), 3.43], [...g(t + 0.05), 3.43], T); } };
    for (const s of [-1, 1]) {
      spandrel((t) => [c + s * lerp(0.81, 0.02, t), F - 0.66], 0, true);
      spandrel((t) => [c + s * 0.89, lerp(F - 0.58, F - 0.2, t)], 0, false);
    }
    kit.lathe([c, F - 0.66], [[0, 3.16], [0.05, 3.22], [0.025, 3.28], [0.06, 3.36], [0.06, 3.44]], { sides: 6, skin: T });
  });
}

// The front, without the open door and what lies behind the tower.
function front(kit, wall) {
  const a = [N, F], b = [S, F], l = S - N, [g0, g1, t0, t1] = [...gate.x, ...GAP].map((u) => u - N), high = 2, bare = { ...wall, corners: false };
  // Separate holes for the entrance and the sash above it. Clear the backs
  // of the polygonal bays on both levels as well as the foot of the tower.
  const cuts = HOUSES.flatMap(i => {
    const c = offsets[i] - N, { x, half, z } = windows.landing;
    return [[c + gate.x[0], c + gate.x[1], gate.sill, gate.head],
      [c + x - half, c + x + half, ...z],
      i === HIGH ? [t0, t1, 0, EAVE] : [bayAt(i) - N - 1.39, bayAt(i) - N + 1.39, 0, 6.9]];
  });
  holed(kit, a, b, undefined, EAVE, bare, cuts);
  kit.fine(() => {
    const p = kit.onWall(a, b);
    for (const x of [0, l - 0.13]) kit.bar(p, x, x + 0.13, 0, EAVE - 0.04, 0.03, T, { top: false, under: false });
    for (const [x, y] of [[0, g0 - 0.16], [g1 + 0.16, t0], [t1, l]]) kit.bar(p, x, y, -0.02, 0.2, 0.045, T, { ends: false });
  });
}

// What both phases share: the houses down to the ground floor.
function houses(kit, yard = true) {
  const wall = kit.facade({ on: "clapboard", paint: PAINT, trim: TRIM, storeys: 2, first: 3.7, bays: 0, window: "none", corners: true, foot: "boards" });
  const box = [[N, F], [S, F], [S, B], [N, B]], sides = box.map((a, i) => [a, box[(i + 1) % 4]]);
  front(kit, wall);
  for (const k of [1, 3]) kit.wall(...sides[k], EAVE, wall);
  holed(kit, ...sides[2], undefined, EAVE, { ...wall, corners: false },
    offsets.flatMap(x => [service, serving].map(([l, r]) => [S-x-r, S-x-l, 0, 2.2])));
  const [west, south, back, north] = sides;
  // Paired brackets on either side of each bay, the panels between them and the frieze below.
  const starts = [HOUSES.flatMap((i) => [i * M - 0.18, i * M + 2.71]).concat(5 * M - 0.18), [0.85, 3.85, 7.35, 10.3], [], [0.4, 3.6, 7, 10.2]];
  sides.forEach(([a, b], k) => {
    if (k === 2) return;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b);
    const spans = k ? [[0, l]] : [[0, GAP[0] - N], [GAP[1] - N, l]];
    for (const [x, y] of spans) teeth(kit, p(x, 0, 0).slice(0, 2), p(y, 0, 0).slice(0, 2), 7.12, 0.24, 0.2);
    kit.fine(() => {
      for (const x of starts[k]) for (const s of [-0.15, 0.15]) if (x + s > 0 && x + s < l) bracket(kit, p, x + s, 6.69, 7.9, 0.52);
      starts[k].slice(1).forEach((x, i) => { const g = starts[k][i]; if (!spans.some(([c, d]) => g > c && x < d)) return; kit.bar(p, g + 0.32, x - 0.32, 7.22, 7.62, 0.045, T); kit.bar(p, g + 0.4, x - 0.4, 7.28, 7.56, 0.055, "plain/" + PAINT); });
      for (const [x, y] of spans) kit.bar(p, x, y, 7.86, 7.92, 0.16, T);
    });
  });
  kit.fine(() => {
    // The base board, open at the doors.
    const p = kit.onWall(...west), ends = [0, ...HOUSES.flatMap((i) => [doorAt(i) - N - 0.78, doorAt(i) - N + 0.78]), 5 * M];
    // Nor does it go through the foot of the tower.
    const gap = GAP.map((u) => u - N), at = ends.findIndex((x) => x > gap[0]);
    ends.splice(at, 0, ...gap);
    for (let i = 0; i < ends.length; i += 2) kit.bar(p, ends[i], ends[i + 1], 0.1, 0.22, 0.06, T);
    for (const [a,b] of [south,north]) kit.band([a,b], 0.1, 0.22, 0.06, T, { closed: false });
    // Rain pipes, from the roofs of the bays and at the corners.
    for (const i of BAYS) { const x = bayAt(i) - N + 1.62; kit.beam(p(x, -0.4, 0.06), p(x, 6.5, 0.06), 0.07, 0.07, "plain/" + PAINT); kit.beam(p(x, 6.5, 0.06), p(x - 0.25, 6.9, 0.2), 0.07, 0.07, "plain/" + PAINT); }
    const q = kit.onWall(...south);
    for (const x of [0.4, 1.0]) kit.beam(q(x, -0.4, 0.07), q(x, 7.9, 0.07), 0.09, 0.09, "plain/" + PAINT);
  });
  for (const i of BAYS) bay(kit, i, wall), dormer(kit, bayAt(i));
  for (const i of HOUSES) porch(kit, i);
  mansard(kit);
  tower(kit, wall);

  // The side to Marion: a window near the front, and at the back a pair above a shallow bay.
  const [a, b] = south, p = kit.onWall(a, b), k = -F;
  opening(kit, a, b, { ...sash, x: k - 2.7, y: 1.0, w: 0.8, h: 2.05, head: "segment", bars: [2, 2], ring: 0.13, sill: true });
  hood(kit, a, b, k - 2.7, 3.3, 1.4);
  for (const s of [-0.43, 0.43]) opening(kit, a, b, { ...sash, x: k + 3.15 + s, y: 4.52, w: 0.68, h: 1.95, head: "segment", bars: [2, 2] });
  hood(kit, a, b, k + 3.15, 6.7, 2.3);
  const l = 1.95, r = 4.4, ledge = [[S, l], [S + 0.28, l], [S + 0.28, r], [S, r]];
  kit.walls(ledge, 3.4, kit.facade({ on: "plain", paint: PAINT, trim: TRIM, bays: 0 }), { open: true, from: 0.22, foot: 0 });
  for (const s of [-0.43, 0.43]) opening(kit, ledge[1], ledge[2], { ...sash, x: (r - l) / 2 + s, y: 0.9, w: 0.68, h: 2.12, head: "segment", bars: [2, 2] });
  teeth(kit, ledge[1], ledge[2], 3.5, 0.3);
  skirt(kit, ledge, 3.66, 0.6, { over: 0.24, inset: 0 });
  kit.fine(() => {
    const g = kit.onWall(ledge[1], ledge[2]);
    kit.bar(g, 0, r - l, 0.76, 0.88, 0.08, T);
    for (const x of [0.12, (r - l) / 2 + 0.08]) kit.bar(g, x, x + (r - l) / 2 - 0.2, 0.34, 0.66, 0.04, T);
    kit.bar(p, k - 1.88, k - 1.32, -0.62, 0.05, 0.02, "plain/black");
  });
  // The north side, of which EF shows the upper window and the head of the lower.
  opening(kit, ...north, { ...sash, x: B - 1.55, y: 4.48, w: 0.78, h: 1.9, head: "segment", bars: [2, 2], ring: 0.13, sill: true });
  hood(kit, ...north, B - 1.55, 6.6, 1.36);
  opening(kit, ...north, { ...sash, x: B - 4.05, y: 1.0, w: 0.78, h: 2.05, head: "segment", bars: [2, 2], ring: 0.13, sill: true });
  hood(kit, ...north, B - 4.05, 3.3, 1.36);
  // The back is a guess: one window over each kitchen and one beside it, on both floors.
  for (const i of HOUSES) for (const [x, y, h] of [[1.9, 4.5, 1.7], [5.4, 4.5, 1.7], ...(yard ? [[5.75, 0.9, 1.9]] : [])]) opening(kit, ...back, { ...sash, x: 5 * M - i * M - x, y, w: 0.8, h, bars: [2, 2], sill: true });

  // The brick chimney at the south end, wider at its head.
  const at = [S - 1.65, 1.5];
  kit.box([at[0] - 0.36, at[1] - 0.4, 9.6], [at[0] + 0.36, at[1] + 0.4, 12.6], "brick/darkbrick");
  kit.fine(() => {
    kit.lathe(at, [[0.53, 11.5], [0.66, 12.35], [0.66, 12.62], [0.3, 12.62]], { sides: 4, skin: "brick/darkbrick", turn: Math.PI / 4 });
    kit.box([at[0] - 0.3, at[1] - 0.3, 12.6], [at[0] + 0.3, at[1] + 0.3, 12.65], "plain/black");
  });
}

// The five kitchens of one storey behind the houses.
function kitchens(kit, foot = undefined) {
  const wall = kit.facade({ on: "clapboard", paint: PAINT, trim: TRIM, bays: 2, window: "cottage", corners: true, foot: "boards" }), end = { ...wall, bays: 1, ground: "door", door: 0 };
  const w = wing[1] - wing[0] + 2 * thickness, l = wing[3] + thickness - B;
  for (const i of HOUSES) {
    const c = offsets[i] + (wing[0] + wing[1]) / 2;
    const box = [[c - w / 2, B], [c + w / 2, B], [c + w / 2, B + l], [c - w / 2, B + l]];
    for (let k = 1; k < 4; k++) kit.wall(box[k], box[(k + 1) % 4], 2.75, k === 2 ? end : wall, foot === undefined ? {} : { foot });
    kit.hip([c - w / 2, B + 0.35, c + w / 2, B + l], 2.75, 0.95, { over: 0.35, skin: "roof/shingle", trim: TRIM });
    kit.chimney([c + (i % 2 ? 0.9 : -0.9), B + l * 0.62], 2.8, 4.9, { wide: 0.5, deep: 0.5 });
  }
}

const LINE = 7.86, WALL = F - LINE, CAP = -3.17, LANDING = [-9.05, -10.55, -2.1], GATE = 0.77, STEP = F - 1.13;
const END = [N - 0.55, S + 1.41];

// The front of 1881: a wall on Second and on Marion of boards cut like stone, a mown bank and
// a flight of stairs in two parts to each door.
function terrace(kit) {
  const stone = kit.facade({ on: "ashlar", paint: PAINT, trim: TRIM, bays: 0, foot: "wall" }), cuts = HOUSES.map(doorAt), rows = [[F, -0.25], [F - 1.5, -0.42], [-8.7, -1.95], [-9.9, -2.3], [-10.7, -2.45], [WALL + 0.35, -3.12]];
  kit.solid(END[0], WALL, END[1], F);
  const street = (u, v = WALL - 0.5) => Math.min(CAP - 1.2, kit.ground(u, v)) - 0.3;
  // The bank. Below the landing the stairs cut through it.
  for (let k = 1; k < rows.length; k++) {
    const [[v0, z0], [v1, z1]] = [rows[k - 1], rows[k]], open = v1 < LANDING[1] - 0.1 ? cuts : [], us = [END[0], ...open.flatMap((c) => [c - GATE, c + GATE]), END[1] - 0.2];
    for (let i = 0; i < us.length; i += 2) kit.quad([us[i], v1, z1], [us[i + 1], v1, z1], [us[i + 1], v0, z0], [us[i], v0, z0], "tarroof/turf");
  }
  // At the north end it falls to the next lot.
  const low = (v) => [END[0] - 1.7, v, Math.min(-2.5, kit.ground(END[0] - 1.7, v)) - 0.15];
  kit.quad([END[0], F + 2, -1.1], [END[0], F, -0.25], low(F), low(F + 2), "tarroof/turf");
  for (let k = 1; k < rows.length; k++) kit.quad([END[0], ...rows[k - 1]], [END[0], ...rows[k]], low(rows[k][0]), low(rows[k - 1][0]), "tarroof/turf");
  kit.plane([[END[0], WALL + 0.35, -3.12], [END[0], WALL + 0.35, -6.5], low(WALL + 0.35)], "tarroof/turf");
  // The wall on Second between the stairs, and its piers, wider at the foot.
  const spans = [END[0], ...cuts.flatMap((c) => [c - GATE, c + GATE]), END[1]], pier = (u, half = 0.2) => {
    const z = street(u), w = half + 0.09;
    for (const [a, b] of [[[-w, -0.2], [w, -0.2]], [[w, -0.2], [w, 0.4]], [[-w, 0.4], [-w, -0.2]]]) kit.quad([u + a[0], WALL + a[1], z], [u + b[0], WALL + b[1], z], [u + b[0] * 0.8, WALL + (b[1] < 0 ? -0.09 : b[1]), CAP - 0.1], [u + a[0] * 0.8, WALL + (a[1] < 0 ? -0.09 : a[1]), CAP - 0.1], T);
  };
  for (let i = 0; i < spans.length; i += 2) {
    const [l, r] = [spans[i], spans[i + 1]], a = [l, WALL], b = [r, WALL], p = kit.onWall(a, b);
    kit.wall(a, b, 0.05, stone, { from: CAP - 0.1, foot: street((l + r) / 2) - CAP + 0.1 });
    kit.bar(p, -0.06, r - l + 0.06, CAP - 0.14, CAP, 0.13, T);
    kit.box([l, WALL, CAP - 0.05], [r, WALL + 0.4, CAP], T);
    const posts = [l + 0.2, r - 0.2];
    for (const u of posts) pier(u), pedestal(kit, [u, WALL + 0.2], CAP, CAP + 0.86);
    if (r - l > 0.8) balustrade(kit, [l + 0.36, WALL + 0.2, CAP], [r - 0.36, WALL + 0.2, CAP], { high: 0.7 });
    // The cheeks beside the stairs, down to the walk.
    for (const u of [l, r]) if (u > END[0] && u < END[1]) kit.plane([[u, WALL, street(u)], [u, LANDING[1], street(u)], [u, LANDING[1], -2.3], [u, WALL, CAP]], "boards/" + PAINT);
  }
  // Along Marion the cap climbs twice and then runs level to the alley.
  const cap = [[WALL, CAP], [-11.05, -2.4], [-9.4, -2.15], [-8.2, -1.4], [13.2, -1.3]], U = END[1], back = 14.4;
  for (let k = 1; k < cap.length; k++) {
    const [[v0, z0], [v1, z1]] = [cap[k - 1], cap[k]], n = Math.max(1, Math.round((v1 - v0) / 4));
    for (let i = 0; i < n; i++) {
      const [[v, z], [w, y]] = [i / n, (i + 1) / n].map((t) => [lerp(v0, v1, t), lerp(z0, z1, t) - 0.1]), from = Math.min(z, y) - 0.05;
      kit.wall([U, v], [U, w], 0.05, stone, { from, foot: [v, w].map((q) => Math.min(-1.9, kit.ground(U + 0.6, q)) - 0.3 - from), top: [[w - v, y - from], [0, z - from]] });
    }
    kit.beam([U - 0.06, v0, z0 - 0.07], [U - 0.06, v1, z1 - 0.07], 0.36, 0.15, T);
    pedestal(kit, [U - 0.2, v0 + (k === 1 ? 0.2 : 0)], z0, z0 + 0.86, 0.28);
    balustrade(kit, [U - 0.2, v0 + (k === 1 ? 0.36 : 0.16), lerp(z0, z1, k === 1 ? 0.16 : 0)], [U - 0.2, v1 - 0.16, z1], { high: 0.68, every: k === 4 ? 0.3 : 0.27 });
  }
  pedestal(kit, [U - 0.2, 13.2], -1.3, -0.44);
  kit.quad([U, 13.2, -2.8], [U, back, -2.8], [U, back, -0.85], [U, 13.2, -1.3], stone);

  // The stairs. The north side of each has balusters and the south side a plain board, but
  // the first has boards on both.
  for (const i of HOUSES) {
    const c = cuts[i], half = 0.61, low = street(c) + 0.3;
    const flight = (v0, z0, v1, z1) => {
      const n = Math.round((z0 - z1) / 0.185), run = (v0 - v1) / Math.max(1, n - 1), rise = (z0 - z1) / n;
      kit.quad([c - half, v1, z1 - 0.12], [c + half, v1, z1 - 0.12], [c + half, v0, z0 - 0.12], [c - half, v0, z0 - 0.12], "deck/plank");
      kit.fine(() => {
        for (let k = 0; k < n; k++) {
          const v = v0 - k * run, z = z0 - (k + 1) * rise;
          kit.quad([c - half, v, z], [c + half, v, z], [c + half, v, z + rise], [c - half, v, z + rise], T);
          if (k < n - 1) kit.quad([c - half, v - run - 0.03, z], [c + half, v - run - 0.03, z], [c + half, v, z], [c - half, v, z], "deck/plank");
        }
      });
    };
    flight(STEP, 0, LANDING[0], LANDING[2]);
    kit.box([c - half, LANDING[1], LANDING[2] - 0.15], [c + half, LANDING[0], LANDING[2]], "deck/plank");
    // The street of the walk lies up to a metre lower than in the photograph, so the last steps are steeper.
    flight(LANDING[1], LANDING[2], WALL + 0.1, low);
    const line = [[STEP, 0], [LANDING[0], LANDING[2]], [LANDING[1], LANDING[2]], [WALL + 0.3, CAP - 0.28]];
    for (const s of [-1, 1]) {
      const u = c + s * (half + 0.07), boards = s > 0 || !i;
      for (let k = 1; k < line.length; k++) {
        const [[v0, z0], [v1, z1]] = [line[k - 1], line[k]];
        if (boards) {
          kit.beam([u, v0, z0 + 0.36], [u, v1, z1 + 0.36], 0.09, k === 2 ? 0.95 : 1.15, "boards/" + PAINT);
          kit.beam([u, v0, z0 + 0.86], [u, v1, z1 + 0.86], 0.22, 0.09, T);
        } else {
          kit.beam([u, v0, z0 + 0.02], [u, v1, z1 + 0.02], 0.09, 0.4, "boards/" + PAINT);
          balustrade(kit, [u, v0, z0 + 0.2], [u, v1, z1 + 0.2], { high: 0.7 });
        }
      }
      if (!boards) for (const [v, z] of [line[1], line[2]]) pedestal(kit, [u, v], z - 0.1, z + 1.0, 0.2);
      else kit.fine(() => { for (const [v, z] of [line[1], line[2]]) kit.box([u - 0.1, v - 0.1, z - 0.1], [u + 0.1, v + 0.1, z + 0.98], T); });
    }
  }
}

register("stetson-post", (kit) => {
  houses(kit);
  kitchens(kit);
  terrace(kit);
});

const SHOP = F - 4.33, GROUND = -5.85, SIGNS = ["SALOON", "", "", "NEW YORK KITCHEN", "RESTAURANT"];

// The signs say what the map of 1893 has in the shops: a saloon, a store, the kitchen, and the
// restaurant in the two next to Marion. EI is later and has Robeson Bros. at the corner.
// The shops before the houses. Their roof is the terrace on which the doors now open.
function shops(kit) {
  const E = [N, S + 0.3], floor = (i) => Math.max(GROUND - 0.4, Math.min(GROUND + 0.6, kit.ground(N + (i + 0.5) * M, SHOP - 0.8))), dark = "darkbrick", K = "plain/" + dark;
  kit.solid(E[0], SHOP, E[1], F);
  kit.quad([E[0] + 0.1, SHOP, -0.08], [E[1], SHOP, -0.08], [E[1], F, 0], [E[0] + 0.1, F, 0], "deck/plank");
  const brick = kit.facade({ on: "brick", paint: "darkbrick", trim: "granite", bays: 0, foot: "brick" }), low = (u, v) => Math.min(-1.5, kit.ground(u, v)) - 0.3;
  for (const [a, b] of [[[E[1], SHOP], [E[1], F]], [[S + 0.02, F], [S + 0.02, 13.6]], [[N - 0.02, F], [N - 0.02, SHOP]]]) {
    const n = 5;
    for (let i = 0; i < n; i++) { const g = [0, 1].map((k) => [lerp(a[0], b[0], (i + k) / n), lerp(a[1], b[1], (i + k) / n)]); kit.wall(g[0], g[1], 0.05, brick, { from: -0.35, foot: g.map(([u, v]) => low(u + (a[0] > 0 ? 0.7 : -0.7), v) + 0.35) }); }
  }
  // Two small arched windows of the cellar on Marion, and the plank rail beside the walk.
  for (const v of [8.2, 11.6]) opening(kit, [S + 0.02, F], [S + 0.02, 13.6], { x: v - F, y: -1.45, w: 0.7, h: 0.95, head: "round", trim: "granite", ring: 0.1, bars: [2, 1], sill: false, lit: 0, sides: 4 });
  for (const i of HOUSES) {
    const l = N + i * M, r = i === 4 ? E[1] : l + M, a = [l, SHOP], b = [r, SHOP], z = floor(i), p = kit.onWall(a, b), wide = r - l, mid = l + M / 2 - 0.06, high = -0.85 - z;
    const g = [l + 0.5, SHOP + 0.25], h = [r - 0.5, SHOP + 0.25], room = wide - 1, q = kit.onWall(g, h, z), pane = room / 2 - 0.85;
    kit.wall(g, h, high, kit.facade({ on: "plain", paint: dark, trim: "brown", bays: 0, foot: "boards" }), { from: z, foot: 0.4 });
    // Two show windows with a light over each, and the door between them.
    for (const x of [0.15 + pane / 2, room - 0.15 - pane / 2]) {
      opening(kit, g, h, { x, y: z + 0.6, w: pane, h: high - 1.75, trim: "brown", ring: 0.09, bars: [i % 2 ? 2 : 1, 1], sill: false, lit: 0.75 });
      opening(kit, g, h, { x, y: z + high - 1.02, w: pane, h: 0.6, trim: "brown", ring: 0.09, bars: [3, 1], sill: false, lit: 0.75 });
      kit.fine(() => kit.bar(q, x - pane / 2, x + pane / 2, 0.12, 0.48, 0.05, "plain/brown"));
    }
    door(kit, g, h, { x: room / 2, y: z + 0.05, w: 1.15, h: 2.3, paint: "brown", trim: "brown", light: 0.8 });
    // The beam over the shop, and its gable with the boards that cover the roof behind it.
    kit.bar(p, 0, wide, -0.9, -0.38, 0.12, K);
    kit.fine(() => { kit.bar(p, 0, wide, -0.42, -0.3, 0.34, "plain/brown"); kit.bar(p, 0, wide, -0.95, -0.86, 0.2, "plain/brown"); });
    const w = 2.92, y = 0.92, f = SHOP - 0.3;
    kit.plane([[mid - w, f + 0.12, -0.38], [mid + w, f + 0.12, -0.38], [mid, f + 0.12, y - 0.1]], i === 4 || i === 1 ? "scales/brown" : "boards/brown");
    for (const s of [-1, 1]) {
      kit.quad([mid + s * w, f, -0.4], [mid, f, y], [mid, F - 2.4, 0], [mid + s * w, F - 2.4, -0.02], "roof/shingle");
      kit.beam([mid + s * (w + 0.05), f, -0.38], [mid, f, y], 0.16, 0.2, T);
      kit.fine(() => { for (let k = 1; k < 6; k++) { const t = k / 6; kit.beam([mid + s * w * (1 - t), f + 0.08, -0.3], [mid + s * w * (1 - t), f + 0.08, lerp(-0.3, y - 0.2, t)], 0.07, 0.05, K, { ends: false }); } });
    }
    // Drawn up, as in EI.
    awning(kit, a, b, 0.6, wide - 0.6, -1.05, { out: 0.75, drop: 0.45, skin: "plain/canvas" });
    if (SIGNS[i]) kit.letters(SIGNS[i], [l + 1.0, SHOP], [r - 1.0, SHOP], -0.86, 0.4, { ink: "gold", board: "black", out: 0.16 });
  }
  for (let i = 0; i <= 5; i++) {
    const u = i === 0 ? N + 0.4 : i === 5 ? E[1] - 0.55 : N + i * M - 0.1, z = floor(Math.min(4, i)) - 0.4, h = 0.5;
    // Piers of rough stone and dark wood, each under a pedestal of the terrace.
    kit.box([u - h, SHOP - 0.12, z], [u + h, SHOP + 0.5, z + 1.35], "ashlar/granite");
    kit.box([u - h + 0.06, SHOP - 0.06, z + 1.35], [u + h - 0.06, SHOP + 0.5, -0.9], "rustic/" + dark);
    kit.fine(() => { kit.box([u - h, SHOP - 0.14, -1.25], [u + h, SHOP + 0.5, -0.9], "plain/brown", { under: true }); });
    const v = F - 3.95, k = 0.44, x = Math.max(N + k, Math.min(E[1] - k, N + i * M - 0.3 + (i === 5 ? 0.3 : 0)));
    kit.box([x - k, v - k, -0.1], [x + k, v + k, 0.92], T);
    kit.hip([x - k, v - k, x + k, v + k], 0.98, 0.32, { over: 0.13, skin: T, trim: TRIM });
    kit.fine(() => { kit.box([x - k - 0.06, v - k - 0.06, -0.08], [x + k + 0.06, v + k + 0.06, 0.12], T); kit.box([x - k + 0.12, v - k - 0.015, 0.26], [x + k - 0.12, v - k, 0.78], "plain/" + PAINT); });
    if (i < 5) balustrade(kit, [x + k, v, 0], [Math.min(E[1] - k, N + (i + 1) * M - 0.3 + (i === 4 ? 0.3 : 0)) - k, v, 0], { high: 0.78, every: 0.24 });
  }
  // The awning at the corner on Marion.
  awning(kit, [E[1], SHOP], [E[1], F], 0.5, 3.4, -1.3, { out: 1.7, drop: 1.2 });

  // The stair on Marion, from the terrace down along the wall to the walk.
  const o = 18.53, wide = 0.95, high = -0.16, top = [-7.6, -6.1], rest = [-3.05, -2.07, -2.08], foot = [0.55, Math.max(-4.4, kit.ground(o, 0.4))];
  kit.box([S - 0.3, top[0], high - 0.35], [o, top[1], high], "deck/plank", { under: true });
  kit.box([o - wide, rest[0], rest[2] - 0.35], [o, rest[1], rest[2]], "deck/plank", { under: true });
  const flight = ([v0, z0], [v1, z1]) => {
    const n = Math.max(2, Math.round((z0 - z1) / 0.19));
    kit.quad([o - wide, v0, z0 - 0.25], [o, v0, z0 - 0.25], [o, v1, z1 - 0.2], [o - wide, v1, z1 - 0.2], "deck/" + TRIM);
    kit.beam([o - 0.04, v0, z0 - 0.15], [o - 0.04, v1, z1 - 0.05], 0.08, 0.4, T);
    kit.fine(() => { for (let k = 0; k < n; k++) { const t = k / n, v = lerp(v0, v1, t), z = lerp(z0, z1, (k + 1) / n), e = lerp(v0, v1, (k + 1) / n); kit.quad([o - wide, v, z], [o, v, z], [o, e, z], [o - wide, e, z], "deck/plank"); kit.quad([o - wide, v, z], [o, v, z], [o, v, z + (z0 - z1) / n], [o - wide, v, z + (z0 - z1) / n], T); } });
    balustrade(kit, [o - 0.07, v0, z0 + 0.12], [o - 0.07, v1, z1 + 0.12], { high: 0.75 });
  };
  flight([top[1], high], [rest[0], rest[2]]);
  flight([rest[1], rest[2]], foot);
  balustrade(kit, [S + 0.2, top[0] + 0.07, high], [o - 0.07, top[0] + 0.07, high], { high: 0.82 });
  balustrade(kit, [o - 0.07, top[0] + 0.07, high], [o - 0.07, top[1], high], { high: 0.82, every: 0.2 });
  balustrade(kit, [o - 0.07, rest[0], rest[2]], [o - 0.07, rest[1], rest[2]], { high: 0.82, every: 0.2 });
  for (const [v, z] of [[top[0] + 0.07, high], [top[1], high], [rest[0], rest[2]], [rest[1], rest[2]], foot]) kit.box([o - 0.14, v - 0.07, z - 0.4], [o, v + 0.07, z + 0.98], T);
  kit.solid(S, rest[0], o, foot[0]);
  // Brick rooms of one storey between the kitchens, on the map of 1893, and the skylight of the photographer.
  const back = kit.facade({ on: "brick", paint: "darkbrick", trim: "granite", bays: 0, foot: "brick" });
  for (const x of [S, N]) kit.wall([x,B],[x,B+2.2],2.6,back);
  holed(kit,[S,B+2.2],[N,B+2.2],undefined,2.6,back,offsets.map(x => [S-x-wing[1], S-x-wing[0], 0, 2.6]));
  kit.flat([[N, B], [S, B], [S, B + 2.2], [N, B + 2.2]], 2.6, "tarroof/tar");
}

register("new-york-kitchen", (kit) => {
  houses(kit, false);
  kitchens(kit);
  shops(kit);
});

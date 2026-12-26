// The second Occidental Hotel, on the wedge between Mill and James Streets: the building of
// 1884 and the longer one of 1887 to 1889, which reached Second Street. Burnt on 6 June 1889.
//
// From the maps of 1884 and 1888: outlines, three storeys and a basement under a mansard,
// heights of 64 feet in the middle and 75 feet at the west tip. From photographs of 1884 to
// 1888: walls of pale stucco with quoins, round arched windows in pairs, threes and fours,
// flat oriels, dormers with pediments, chimneys between them, columns along Mill Street and
// the arched door of the bank at the tip. CC, from the coal wharf, has the Mill Street front of
// the shorter building: the order of its windows and bays, the few dormers and the chimneys, and
// the heights of the cornice and of the mansard. Guesses: the count of windows on James Street
// and all colours.
import { register } from "./index.js";
import { grow } from "../build.js";
import { along, dormer, mansard, outline, piers, rank, span } from "./burnt-parts.js";

const two = { up: "roundpair" }, three = { up: "roundtriple" }, one = { up: "round" };
const bay = (wide = 6) => ({ wide, oriel: 2 });
const glass = { low: { window: "roundpair" } };

register("occidental", (kit, record, plan) => {
  const ring = outline(plan), n = ring.length, long = n > 6;
  const low = 5.2, each = 5, floors = [low, each, each], top = low + 2 * each;
  const face = kit.facade({ on: "plain", paint: "buff", trim: "cream", window: "round", lit: 0.4 });
  const rear = kit.facade({ on: "brick", paint: "brick", trim: "brick", window: "brick", storeys: 3, first: low, lit: 0.25 });
  const hung = { out: 0.85, slant: 0.7, cresting: false, high: 1.15, brow: 0.6, side: 1 };
  // Each front in turn: Mill Street from the tip, the cut corner, Second Street, James Street.
  const mill = long
    ? [{ wide: 2.2, ...one, low: "blank" }, bay(), { wide: 4.5, ...two, ...glass }, { wide: 6, ...three, ...glass }, bay(), { wide: 6, ...three }, { wide: 4.4, ...two }, bay(), { wide: 2.4, ...one, low: "door" }, { wide: 6, ...three }, bay(), { wide: 4.4, ...two, low: "door" }, { wide: 6, ...three }, bay(), { wide: 2, ...one }]
    : [{ wide: 1.9, ...one, low: "blank" }, bay(4.7), { wide: 4.9, ...two, ...glass }, { wide: 8.6, ...three, ...glass }, bay(5.2), { wide: 7.6, ...three }, { wide: 4.9, ...two, low: "door" }, bay(6), { wide: 4.7, ...two }];
  mill[1].low = { window: "round", bays: 1 };
  const james = [{ wide: 2, ...one }, bay(), { wide: 4.5, ...two }, { wide: 6, ...three }, bay(), { wide: 6, ...three }, { wide: 2.4, ...one, low: "door" }, bay(), { wide: 2.4, ...one, ...glass, low: "blank" }];
  const east = [{ wide: 2.4, ...one }, { wide: 6, ...three, low: "blank" }, bay(6), { wide: 6, ...three, low: "blank" }, { wide: 2.4, ...one, low: "blank" }];
  const fronts = long ? { 0: mill, 1: [{ wide: 1, up: "roundpair" }], 2: east, 8: james, 9: [{ wide: 1, up: "roundpair", low: "blank" }] }
    : { 0: mill, 1: [{ wide: 2.4, ...one }, bay(5.5), { wide: 2.4, ...one }], 4: james, 5: [{ wide: 1, up: "roundpair", low: "blank" }] };
  const tip = n - 1, chimneys = [];

  const deck = mansard(kit, ring, top + 0.75, 4.4, { inset: 1.35, cresting: false, skin: "slateroof/slateroof", trim: "cream" });
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n], l = span(a, b), parts = fronts[i];
    if (!parts) {
      kit.wall(a, b, top + 0.8, { ...rear, bays: Math.max(1, Math.round(l / 3.2)) });
      continue;
    }
    const { mids, edges } = rank(kit, a, b, { floors, parts, face, hung, piers: 0.62, out: 0.2, shop: { paint: "cream", trim: "maroon" } });
    kit.cornice([a, b], top - 0.55, { high: 1.35, out: 0.85, skin: "cream", every: 0.95, closed: false });
    kit.fine(() => {
      const p = kit.onWall(a, b);
      // Pediments between the floors on the oriels, curved ones above the cornice.
      parts.forEach((q, k) => {
        const wide = Math.min(edges[k + 1] - edges[k], 4.6) * 0.42, m = mids[k];
        if (!q.oriel && parts.length > 1) return;
        const o = q.oriel ? hung.out : 0.15;
        kit.pediment(along(a, b, m - wide, o), along(a, b, m + wide, o), low + each - 0.1, 0.75, { skin: "cream", out: 0.28 });
        kit.pediment(along(a, b, m - wide, o + 0.45), along(a, b, m + wide, o + 0.45), top + 0.8, 0.85, { skin: "cream", out: 0.25, curved: true });
      });
      // Columns before the shops, in pairs.
      if (parts.length > 5) parts.forEach((q, k) => {
        if (q.low && q.low !== "shop") return;
        const w = edges[k + 1] - edges[k], c = Math.max(1, Math.round(w / 2.1));
        for (let j = 0; j < c; j++) {
          const x = edges[k] + ((j + 0.5) * w) / c;
          kit.cylinder(p(x, 0, 0.2).slice(0, 2), 0.5, low - 0.75, 0.13, 0.11, { sides: 8, skin: "castiron/cream", cap: false });
          kit.bar(p, x - 0.2, x + 0.2, 0, 0.5, 0.36, "plain/cream");
          kit.bar(p, x - 0.2, x + 0.2, low - 0.75, low - 0.45, 0.36, "plain/cream");
        }
      });
      kit.bar(p, 0, l, low - 0.45, low + 0.16, 0.3, "plain/cream");
      // A low wall before the dormers.
      kit.bar(p, 0, l, top + 0.8, top + 1.15, 0.12, "plain/cream");
      kit.bar(p, 0, l, top + 1.15, top + 1.65, -0.25, "plain/buff");
    });
    // Dormers over the windows, chimneys between them.
    parts.forEach((q, k) => {
      const w = edges[k + 1] - edges[k];
      if (i === tip) return;
      if (!long && i === 0) {
        // Only the two ends have large dormers there. Between them is one small one.
        for (const x of k === 0 ? [4.5] : k === 3 ? [35.7, 40.9, 46.2] : []) dormer(kit, a, b, x, top + 0.8, { wide: 3, n: 1, high: 3.2, deep: 1.7, face: { ...face, window: "roundtriple" }, rise: 0.8, back: 0.4 });
        if (k === 2) dormer(kit, a, b, 13.9, top + 1.6, { wide: 1.5, n: 1, high: 2.1, deep: 1.7, face, rise: 0.4, back: 0.4 });
        for (const x of k === 0 ? [11.5, 18.4, 25.7, 32.9, 37.6, 43.5, l - 0.6] : []) chimneys.push([a, b, x]);
        return;
      }
      if (w > 5.4 && !q.oriel) for (const s of [-0.25, 0.25]) dormer(kit, a, b, mids[k] + s * w, top + 0.8, { wide: 1.65, high: 3.05, deep: 1.7, face, rise: 0.6, back: 0.4 });
      else if (w > 1.9) dormer(kit, a, b, mids[k], top + 0.8, { wide: q.oriel ? 2.3 : 1.65, n: 1, high: 3.05, deep: 1.7, face: q.oriel ? { ...face, window: "roundpair" } : face, rise: q.oriel ? 0.75 : 0.6, back: 0.4 });
      if (k && k % 2 === 0) chimneys.push([a, b, edges[k]]);
    });
  }
  for (const [a, b, x] of chimneys) piers(kit, a, b, [x], top + 0.8, top + 4.7, { wide: 0.85, deep: 0.75, skin: "plain/buff", cap: "plain/cream" });
  kit.fine(() => {
    // A chimney standing in the roof here and there.
    for (const [a, b, x] of chimneys.filter((_, i) => i % 3 === 1)) kit.chimney(along(a, b, x, -3.6), top + 4, top + 7, { wide: 0.9, deep: 0.7 });
  });

  // The tower-like mansard over the west tip.
  const a = ring[0], b = ring[1], j = ring[tip], i = ring[tip - 1], z = top + 0.8;
  const cap = [along(a, b, 0.05), along(a, b, 7.4), along(j, i, 7.4), along(j, i, 0.05)], up = grow(cap, -1.25), head = z + 6.6;
  for (let k = 0; k < 4; k++) kit.plane([[...cap[k], z], [...cap[(k + 1) % 4], z], [...up[(k + 1) % 4], head], [...up[k], head]], "slateroof/slateroof");
  kit.flat(up, head, "tarroof/tar");
  kit.cornice(up, head - 0.3, { high: 0.6, out: 0.4, skin: "cream", style: "dentil", every: 0.4 });
  kit.fine(() => { for (let k = 0; k < 4; k++) kit.rail(up[k], up[(k + 1) % 4], head + 0.3, { high: 0.8, pattern: "cresting", skin: "iron" }); });
  const west = span(j, a);
  dormer(kit, j, a, west / 2, z, { wide: 1.7, high: 3, deep: 1.7, face, rise: 0.8, back: 0.35 });
  piers(kit, j, a, [0.45, west - 0.45], z, z + 4.9, { wide: 0.7, skin: "plain/buff", cap: "plain/cream" });
  kit.post([(up[0][0] + up[2][0]) / 2, (up[0][1] + up[2][1]) / 2], head, head + 9, 0.12, "plain/white");

  // The way into the bank.
  kit.fine(() => {
    const p = kit.onWall(j, a), m = west / 2, r = 1.15, foot = 2.8;
    const arc = Array.from({ length: 9 }, (_, k) => p(m + r * Math.cos((k * Math.PI) / 8), foot + r * Math.sin((k * Math.PI) / 8), 0.04));
    kit.plane([p(m - r, 0.6, 0.04), p(m + r, 0.6, 0.04), ...arc], "glass/black");
    kit.bar(p, m - r, m + r, foot - 0.12, foot + 0.06, 0.12, "plain/cream");
    kit.bar(p, m - 0.05, m + 0.05, 0.6, foot, 0.1, "plain/maroon");
    kit.arch(j, a, { at: m, foot, wide: 2 * r, high: r, thick: 0.35, out: 0.16, skin: "plain/cream" });
    for (const x of [m - r - 0.2, m + r + 0.2]) kit.bar(p, x - 0.18, x + 0.18, 0, foot, 0.2, "plain/cream");
    kit.letters("BANK", along(j, a, m - 0.7, 0.1), along(j, a, m + 0.7, 0.1), foot + 0.15, 0.36, { ink: "gold", board: "black" });
    kit.box([...along(j, a, m - 1.4, 1), 0].map((v, k) => v - (k < 2 ? 0.0 : 0)), [...along(j, a, m + 1.4, 1.02), 0.3], "plain/sandstone");
    if (long) kit.letters("PUGET SOUND NATIONAL BANK", along(a, b, 2.6, 0.12), along(a, b, 7.9, 0.12), low - 0.9, 0.36, { ink: "black", board: "cream" });
    kit.letters("OCCIDENTAL HOTEL", along(a, b, long ? 42 : 24, 0.32), along(a, b, long ? 50 : 32, 0.32), low - 0.42, 0.5, { ink: "cream", board: "black" });
  });
});

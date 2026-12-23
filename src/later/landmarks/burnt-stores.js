// Three smaller brick buildings of the town that burnt on 6 June 1889: the hall of Reinig
// and Voss with the Golden Rule Bazaar, the wing of Schwabacher's store on Mill Street and
// the fire station on Columbia Street.
//
// From the maps of 1884 and 1888: outlines, storeys, heights. The front of the bazaar and
// that of the fire station come from photographs. The front of Schwabacher's wing is a guess
// after what the newspaper of 8 July 1883 says of it: stone below, three floors and a high
// basement, five piers.
import { register } from "./index.js";
import { along, front, outline, piers, span } from "./burnt-parts.js";

function back(kit, ring, top, { storeys, low, bays = 3, skip = [], high = 0.6 }) {
  const rear = kit.facade({ on: "brick", paint: "brick", trim: "brick", window: "brick", storeys, first: low, lit: 0.2 });
  for (let i = 1; i < ring.length; i++) if (!skip.includes(i)) kit.wall(ring[i], ring[(i + 1) % ring.length], top + high, { ...rear, bays: i > 1 && i < ring.length - 1 ? Math.max(1, Math.round(span(ring[i], ring[(i + 1) % ring.length]) / 3.6)) : 0 });
  kit.flat(ring, top + 0.15, "tarroof/tar");
}

register("golden-rule", (kit, record, plan) => {
  const ring = outline(plan), [a, b] = ring, l = span(a, b), low = 4.9, up = 5.3, top = low + up;
  const face = kit.facade({ on: "plain", paint: "cream", trim: "white", window: "lintelpair", lit: 0.35 });
  const { edges } = front(kit, a, b, { floors: [low, up], face, piers: 0.55, out: 0.18, parts: [{ wide: 7.4, up: "lintelpair", n: 2 }, { wide: 3, up: "lintel", low: "door" }, { wide: 7.4, up: "lintelpair", n: 2 }], shop: { paint: "tan", trim: "tan" } });
  back(kit, ring, top, { storeys: 2, low });
  kit.cornice([a, b], top - 0.6, { high: 1.15, out: 0.8, skin: "white", every: 0.85, closed: false });
  kit.parapet([a, b], top + 0.55, 0.9, "plain/cream", { cap: "white", closed: false });
  const m = l / 2, z = top + 0.55;
  kit.pediment(along(a, b, m - 1.7, 0.6), along(a, b, m + 1.7, 0.6), z, 0.95, { skin: "white", out: 0.35 });
  piers(kit, a, b, [0.45, edges[1], edges[2], l - 0.45], z, z + 1.75, { wide: 0.6, skin: "plain/cream", cap: "plain/white" });
  kit.fine(() => {
    const p = kit.onWall(a, b);
    // The name on a board that leans over the cornice.
    kit.letters(record.sign ?? "GOLDEN RULE BAZAAR", along(a, b, edges[2] + 0.4, 0.62), along(a, b, l - 0.2, 0.62), z + 0.1, 1.15, { ink: "white", board: "black", out: 0.08 });
    kit.letters("REINIG & VOSS", along(a, b, 1, 0.2), along(a, b, edges[1] - 1, 0.2), low - 0.55, 0.42, { ink: "black", board: "cream" });
    // Shells over the windows, sunk panels beside them, a crest over the middle.
    const at = [edges[1] * 0.25, edges[1] * 0.75, m, edges[2] + edges[1] * 0.25, edges[2] + edges[1] * 0.75];
    for (const x of at) {
      const w = x === m ? 0.75 : 1.25;
      kit.bar(p, x - w, x + w, low + 3.05, low + 3.25, 0.16, "plain/white");
      for (let i = -2; i <= 2; i++) kit.beam(p(x, low + 3.25, 0.1), p(x + i * 0.13, low + 3.72 - Math.abs(i) * 0.08, 0.12), 0.1, 0.07, "plain/white");
      for (const s of [-1, 1]) {
        const u = x + s * (w + 0.42);
        kit.bar(p, u - 0.26, u + 0.26, low + 1, low + 1.08, 0.07, "plain/white");
        kit.bar(p, u - 0.26, u + 0.26, low + 2.72, low + 2.8, 0.07, "plain/white");
        for (const t of [-0.26, 0.2]) kit.bar(p, u + t, u + t + 0.06, low + 1.08, low + 2.72, 0.07, "plain/white");
      }
    }
    kit.lathe(along(a, b, m, 0), [[0.45, z + 0.9], [0.3, z + 1.2], [0.5, z + 1.6], [0.38, z + 2], [0.1, z + 2.3], [0.02, z + 2.7]], { sides: 8, skin: "plain/white" });
    for (const x of [edges[2] + 2.4, edges[2] + 4.9, 2.4, 4.9]) {
      kit.cylinder(p(x, 0, 0.12).slice(0, 2), 0.7, low - 0.7, 0.12, 0.1, { sides: 8, skin: "castiron/tan", cap: false });
      kit.bar(p, x - 0.2, x + 0.2, 0, 0.7, 0.26, "plain/tan");
    }
    for (const x of [0.3, edges[1], edges[2], l - 0.3]) kit.lathe(p(x, 0, 0.2).slice(0, 2), [[0.16, low + 0.15], [0.3, low + 0.5], [0.14, low + 0.85], [0.03, low + 1.1]], { sides: 7, skin: "plain/white" });
  });
  // The awning along the shop, rolled up.
  kit.box([...along(a, b, l - 0.4, 0.55), low - 0.5], [...along(a, b, edges[2] + 0.3, 0.2), low - 0.25], "canvas/canvas");
});

register("schwabacher-mill", (kit, record, plan) => {
  const ring = outline(plan), [a, b] = ring, l = span(a, b), low = 5.2, each = 4.6, top = low + 2 * each + 0.6;
  const face = kit.facade({ on: "brick", paint: "brick", trim: "sandstone", window: "brickpair", lit: 0.3 });
  front(kit, a, b, { floors: [low, each, each + 0.6], face, piers: 0.85, out: 0.28, pier: "ashlar/sandstone", parts: [1, 1, 1, 1].map(() => ({ wide: 1, up: ["lintelpair", "brickpair"], low: "shop" })), shop: { paint: "bottle", trim: "bottle" } });
  back(kit, ring, top, { storeys: 3, low });
  kit.cornice([a, b], top - 0.6, { high: 1.25, out: 0.75, skin: "sandstone", every: 0.7, closed: false });
  kit.parapet([a, b], top + 0.6, 0.8, "brick/brick", { cap: "sandstone", closed: false });
  kit.pediment(along(a, b, l / 2 - 2.6, 0.1), along(a, b, l / 2 + 2.6, 0.1), top + 1.4, 1.2, { skin: "sandstone", out: 0.35 });
  kit.fine(() => {
    kit.letters("SCHWABACHER BROS. & CO.", along(a, b, 1.6, 0.32), along(a, b, l - 1.6, 0.32), low + each - 0.02, 0.5, { ink: "gold", board: "black", out: 0.04 });
    kit.letters("1883", along(a, b, l / 2 - 0.8, 0.12), along(a, b, l / 2 + 0.8, 0.12), top + 0.75, 0.5, { ink: "black", board: "sandstone" });
  });
});

register("engine-house", (kit, record, plan) => {
  const ring = outline(plan), [a, b] = ring, l = span(a, b), low = 4.9, up = 4.6, top = low + up, stone = "plain/sandstone";
  const face = kit.facade({ on: "brick", paint: "brick", trim: "sandstone", window: "brick", lit: 0.3 });
  const narrow = { wide: 1.35, up: "brick", low: { window: "brick" } };
  const { edges } = front(kit, a, b, { floors: [low, up], face, piers: 0.45, out: 0.16, pier: "brick/brick", parts: [narrow, { wide: 3.4, up: "roundtriple", low: "blank" }, narrow] });
  const side = kit.facade({ ...face, storeys: 2, first: low, bays: 5, top: "brick" });
  kit.wall(b, ring[2], top + 0.4, { ...side, trim: "brick" });
  kit.wall(ring[2], ring[3], top + 0.4, { ...side, bays: 2, trim: "brick" });
  kit.wall(ring[3], a, top + 0.4, { ...side, trim: "brick" });
  kit.flat(ring, top + 0.1, "tarroof/tar");
  kit.cornice([a, b], top - 0.1, { high: 0.6, out: 0.3, skin: "brick/brick", style: "corbel", every: 0.45, closed: false });
  kit.parapet(ring, top + 0.3, 1.1, "brick/brick", { cap: "sandstone" });
  // The date stands on a raised piece of the parapet. The house of 1883 had a bell tower.
  const later = record.id === "LK0009", top2 = top + 2.35, [g, h] = [l / 2 - 1.5, l / 2 + 1.5];
  if (later) kit.box([a[0] + g, a[1] - 0.02, top + 1.4], [a[0] + h, a[1] + 0.32, top2], "brick/brick");
  else {
    kit.walls([[-1.25, a[1] + 2.2], [1.25, a[1] + 2.2], [1.25, a[1] + 4.7], [-1.25, a[1] + 4.7]], 2.6, kit.facade({ on: "clapboard", paint: "brown", trim: "buff", bays: 1, window: "sash" }), { from: top + 0.1 });
    kit.pyramid([0, a[1] + 3.45], 2.5, top + 2.7, 2, { over: 0.35, skin: "roof/shingle" });
  }
  kit.fine(() => {
    const p = kit.onWall(a, b), m = l / 2, r = 1.42;
    // The wide door for the engine, open to the dark.
    kit.plane([p(m - r, 0.05, 0.04), p(m + r, 0.05, 0.04), ...Array.from({ length: 11 }, (_, i) => p(m + r * Math.cos((i * Math.PI) / 10), 2.9 + 0.85 * Math.sin((i * Math.PI) / 10), 0.04))], "plain/black");
    for (const s of [-1, 1]) kit.quad(p(m + s * r, 0.05, 0.08), p(m + s * (r - 0.75), 0.05, 0.08), p(m + s * (r - 0.75), 3, 0.08), p(m + s * r, 2.95, 0.08), "boards/maroon", { twoSided: true });
    kit.arch(a, b, { at: m, foot: 2.9, wide: 2 * r, high: 0.85, thick: 0.4, out: 0.16, skin: "brick/darkbrick" });
    kit.bar(p, m - 0.2, m + 0.2, 3.65, 4.3, 0.26, stone);
    // Blocks of stone at the springing of every arch and a belt of raised brick.
    for (const z of [2.75, low + 2.45]) for (const x of [0.25, edges[1], edges[2], l - 0.25]) kit.bar(p, x - 0.3, x + 0.3, z, z + 0.38, 0.24, stone);
    for (const x of [(edges[0] + edges[1]) / 2, m, (edges[2] + edges[3]) / 2]) kit.bar(p, x - 0.13, x + 0.13, low + 2.85, low + 3.3, 0.2, stone);
    for (let x = 0.2; x < l; x += 0.42) kit.bar(p, x, x + 0.2, low - 0.62, low - 0.36, 0.2, "brick/darkbrick");
    if (later) kit.letters("REBUILT", along(a, b, m - 1.1, 0.06), along(a, b, m + 1.1, 0.06), top + 1.55, 0.42, { ink: "white", board: "brick" });
    if (later) kit.letters("1888", along(a, b, m - 0.75, 0.06), along(a, b, m + 0.75, 0.06), top + 1, 0.42, { ink: "white", board: "brick" });
    const lamp = p(l - 0.3, 0, 0.5).slice(0, 2);
    kit.box([lamp[0] - 0.16, lamp[1] - 0.16, 2.6], [lamp[0] + 0.16, lamp[1] + 0.16, 3.1], "lamp/cream");
  });
});

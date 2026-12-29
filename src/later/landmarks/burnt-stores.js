// Two smaller brick buildings of the town that burnt on 6 June 1889: the hall of Reinig and
// Voss with the Golden Rule Bazaar, and the wing of Schwabacher's store on Mill Street.
//
// From the maps of 1884 and 1888: outlines, storeys, heights. The front of the bazaar
// comes from a photograph. CO shows the front of Schwabacher's wing from far away, with
// five tall windows on a floor, and its white west wall. The rest of that front follows the
// newspaper of 8 July 1883: stone below, three floors and a high basement, five piers.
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
  // The name on a board that leans over the cornice. CD and CF read it from the bay.
  kit.letters(record.sign ?? "GOLDEN RULE BAZAAR", along(a, b, edges[2] + 0.4, 0.62), along(a, b, l - 0.2, 0.62), z + 0.1, 1.15, { ink: "white", board: "black", out: 0.08 });
  kit.fine(() => {
    const p = kit.onWall(a, b);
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
  const ring = outline(plan), [a, b] = ring, l = span(a, b), low = 5.3, each = 5.1, top = low + 2 * each + 0.6;
  const face = kit.facade({ on: "brick", paint: "brick", trim: "sandstone", window: "brickpair", lit: 0.3 });
  front(kit, a, b, { floors: [low, each, each + 0.6], face, piers: 0.85, out: 0.28, pier: "ashlar/sandstone", parts: [1, 1, 1, 1, 1].map(() => ({ wide: 1, up: ["lintel", "brick"], low: "shop" })), shop: { paint: "bottle", trim: "bottle" } });
  back(kit, ring, top, { storeys: 3, low, skip: [1] });
  // The west wall is white and blank, in CO and CP.
  kit.wall(b, ring[2], top + 0.9, kit.facade({ on: "plain", paint: "white", trim: "white", window: "none", bays: 0 }));
  kit.cornice([a, b], top - 0.6, { high: 1.25, out: 0.75, skin: "sandstone", every: 0.7, closed: false });
  kit.parapet([a, b], top + 0.6, 0.8, "brick/brick", { cap: "sandstone", closed: false });
  kit.pediment(along(a, b, l / 2 - 2.6, 0.1), along(a, b, l / 2 + 2.6, 0.1), top + 1.4, 1.2, { skin: "sandstone", out: 0.35 });
  kit.fine(() => {
    kit.letters("SCHWABACHER BROS. & CO.", along(a, b, 1.6, 0.32), along(a, b, l - 1.6, 0.32), low + each - 0.02, 0.5, { ink: "gold", board: "black", out: 0.04 });
    kit.letters("1883", along(a, b, l / 2 - 0.8, 0.12), along(a, b, l / 2 + 0.8, 0.12), top + 0.75, 0.5, { ink: "black", board: "sandstone" });
  });
});

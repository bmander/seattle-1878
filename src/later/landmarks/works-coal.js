// The coal bunkers of the Columbia & Puget Sound Railroad at the foot of King Street.
//
// Each is a pier with the railway on top and pockets of plank along its edges, from which the
// coal ran down chutes into the ships. coal-pier-north and coal-pier-south are those of 1889,
// whose deck of rails stands in data/later/ground. coal-pier-north82 and coal-pier-south82 are the
// first two, which this model draws whole. The winches (a pair of posts under a cap, with iron hand
// wheels) are those of a MOHAI picture taken from the pier itself; the dark walls of plank
// and the broad curb are La Roche's of 1891; the braced bents are from Boyd and Braas and
// from the picture of 1882. The chutes hang in pairs as on the map; their shape is a guess.
import { register } from "./index.js";
import { corners } from "../build.js";

const PIERS = {
  north: { top: 7.6, bins: [0.12, 0.985], sides: ["front", "back"], every: 9.6, winches: true, walls: 1.7, cars: [0.3, 5] },
  south: { top: 7.6, bins: [0.34, 0.985], sides: ["front", "back"], every: 10.4, winches: true, walls: 2.2, cars: [0.55, 3] },
  north82: { top: 6.5, bins: [0.1, 0.97], sides: ["front", "back"], every: 11, walls: 1.9, deck: true, cars: [0.2, 6] },
  south82: { top: 6.5, bins: [0.45, 0.97], sides: ["back"], every: 11, walls: 3.4, deck: true, cars: [0.6, 3] },
};

// One by one, because the record check reads the names from the text of this file.
register("coal-pier-north", (kit, record, plan) => pier(kit, plan.q, PIERS.north));
register("coal-pier-south", (kit, record, plan) => pier(kit, plan.q, PIERS.south));
register("coal-pier-north82", (kit, record, plan) => pier(kit, plan.q, PIERS.north82));
register("coal-pier-south82", (kit, record, plan) => pier(kit, plan.q, PIERS.south82));

function pier(kit, { w, d }, o) {
  const top = o.top, tar = "timber/tar", old = "timber/pile";
  const [a, b, c, e] = corners([-w / 2, -d / 2, w / 2, d / 2]), sides = { front: [a, b, 1], back: [c, e, -1] };
  const span = (u, front) => (front ? u + w / 2 : w / 2 - u);
  if (o.deck) {
    kit.box([-w / 2, -d / 2, top - 0.4], [w / 2, d / 2, top], "deck/plank", { under: true });
    kit.fine(() => {
      for (const v of d > 13 ? [-d * 0.3, 0, d * 0.3] : [-d * 0.22, d * 0.22]) for (const k of [-0.72, 0.72]) kit.box([-w / 2, v + k - 0.04, top], [w / 2, v + k + 0.04, top + 0.13], "plain/iron");
    });
  }
  // Bents of piles with their braces. The deck of 1889 has piles of its own.
  const n = Math.round(w / 4.8);
  for (let i = 0; i <= n; i++) {
    const u = -w / 2 + 0.4 + ((w - 0.8) * i) / n, h = d / 2 - 0.45;
    if (o.deck) for (const v of [-h, -h / 3, h / 3, h]) kit.beam([u, v * 1.06, -14], [u, v, top - 0.4], 0.36, 0.36, old, { ends: false });
    kit.fine(() => {
      for (const k of [-1, 1]) kit.beam([u + 0.2, -h * k, -1.6], [u + 0.2, h * k, top - 0.8], 0.09, 0.3, old, { ends: false });
      kit.beam([u, -h - 0.3, top - 0.6], [u, h + 0.3, top - 0.6], 0.34, 0.36, old);
      if (i) for (const k of [-1, 1]) {
        const p = u - (w - 0.8) / n;
        kit.beam([p, k * (h + 0.2), i % 2 ? -1.2 : top - 1], [u, k * (h + 0.2), i % 2 ? top - 1 : -1.2], 0.09, 0.28, old, { ends: false });
      }
    });
  }
  // The pockets: walls of plank tarred by coal, with a broad curb on top.
  const [b0, b1] = o.bins.map((t) => -w / 2 + w * t);
  for (const side of o.sides) {
    const [p, q, k] = sides[side], on = kit.onWall(p, q), f = side === "front", s = span(b0, f), t = span(b1, f), [x0, x1] = [Math.min(s, t), Math.max(s, t)], deep = Math.min(3.3, d * 0.3);
    const low = o.walls, lip = 0.55;
    // Outer wall, sloping floor and ends.
    kit.quad(on(x0, low + 1.5, lip), on(x1, low + 1.5, lip), on(x1, top + 0.3, lip), on(x0, top + 0.3, lip), "boards/black");
    kit.quad(on(x0, low, -deep), on(x1, low, -deep), on(x1, low + 1.5, lip), on(x0, low + 1.5, lip), "boards/tar");
    kit.quad(on(x1, top - 0.3, -deep), on(x0, top - 0.3, -deep), on(x0, low, -deep), on(x1, low, -deep), "boards/tar");
    kit.plane([on(x0, low, -deep), on(x0, low + 1.5, lip), on(x0, top + 0.3, lip), on(x0, top - 0.3, -deep)].reverse(), "boards/black");
    kit.plane([on(x1, low, -deep), on(x1, low + 1.5, lip), on(x1, top + 0.3, lip), on(x1, top - 0.3, -deep)], "boards/black");
    // The curb is as wide as a man's step.
    kit.bar(on, x0, x1, top + 0.1, top + 0.42, lip + 0.1, "timber/weathered");
    kit.quad(on(x0, top + 0.42, lip + 0.1), on(x1, top + 0.42, lip + 0.1), on(x1, top + 0.42, lip - 0.65), on(x0, top + 0.42, lip - 0.65), "timber/weathered");
    kit.quad(on(x1, top - 0.02, lip - 0.65), on(x0, top - 0.02, lip - 0.65), on(x0, top + 0.42, lip - 0.65), on(x1, top + 0.42, lip - 0.65), "timber/weathered");
    const m = Math.floor((x1 - x0) / o.every);
    for (let i = 0; i < m; i++) {
      const x = x0 + ((x1 - x0) * (i + 0.5)) / m;
      // A chute that hangs folded against the wall, or stands out over the water.
      const out = kit.chance(0.3) ? 3.6 : 1.5, z0 = low + 1.7, z1 = out > 2 ? z0 - 1.5 : z0 - 2.4;
      for (const g of [-1, 1]) kit.quad(on(x + g * 0.8, z0, lip), on(x + g * 0.8, z1, lip + out), on(x + g * 0.8, z1 + 0.6, lip + out), on(x + g * 0.8, z0 + 0.8, lip), "boards/tar", { both: true });
      kit.quad(on(x - 0.8, z1, lip + out), on(x + 0.8, z1, lip + out), on(x + 0.8, z0, lip), on(x - 0.8, z0, lip), "plain/iron");
      kit.quad(on(x + 0.8, z1 - 0.05, lip + out), on(x - 0.8, z1 - 0.05, lip + out), on(x - 0.8, z0 - 0.05, lip), on(x + 0.8, z0 - 0.05, lip), "boards/tar");
      // The gate, and the timbers that hold the wall.
      kit.fine(() => {
        kit.bar(on, x - 0.85, x + 0.85, z0 + 0.1, z0 + 1.3, lip + 0.1, "plain/iron");
        for (const g of [-1, 1]) {
          kit.bar(on, x + g * 1.0 - 0.13, x + g * 1.0 + 0.13, low + 0.9, top + 0.1, lip + 0.16, tar);
          kit.beam(on(x + g * 0.75, z1 + 0.6, lip + out), on(x + g * 0.4, top + 0.5, lip + 0.1), 0.03, 0.03, "plain/iron", { ends: false });
        }
        kit.bar(on, x + o.every / 2 - 0.13, x + o.every / 2 + 0.13, low + 1.4, top + 0.1, lip + 0.16, tar);
      });
      if (!o.winches) continue;
      // Winch: two posts under a cap, three hand wheels and their gears.
      const at = (g, z, y) => on(x + g, z, lip - 0.35 + y);
      for (const g of [-0.33, 0.33]) {
        const [u, v] = at(g, 0, 0);
        kit.box([u - 0.13, v - 0.2, top], [u + 0.13, v + 0.2, top + 2.75], "timber/weathered", { top: false });
      }
      const [u, v] = at(0, 0, 0);
      kit.box([u - 0.62, v - 0.24, top + 2.75], [u + 0.62, v + 0.24, top + 3.05], "timber/weathered", { under: true });
      kit.fine(() => {
        for (const [z, r, g] of [[1.75, 0.42, 0.62], [1.2, 0.3, 0.62], [0.75, 0.46, 0.62], [1.5, 0.3, -0.62]]) {
          const hub = at(g, top + z, 0);
          kit.beam(at(-0.5, top + z, 0), at(g * 1.1, top + z, 0), 0.06, 0.06, "plain/iron");
          for (let j = 0; j < 10; j++) {
            const [t0, t1] = [j, j + 1].map((y) => (y * Math.PI) / 5), at2 = (t) => [hub[0], hub[1] + r * Math.cos(t), hub[2] + r * Math.sin(t)];
            kit.beam(at2(t0), at2(t1), 0.05, 0.05, "plain/iron", { ends: false });
            if (j % 2 === 0) kit.beam(hub, at2(t0), 0.03, 0.03, "plain/iron", { ends: false });
          }
        }
      });
    }
  }
  // Coal in the pockets, and the open cars of the railway on the middle track.
  const v = d > 13 ? 0 : o.deck ? -d * 0.22 : 0, [c0, count] = o.cars;
  for (let i = 0; i < count; i++) {
    const u = -w / 2 + w * c0 + i * 7.6;
    const x = [u - 3.3, u + 3.3], y = [v - 1.15, v + 1.15];
    kit.walls(corners([x[0], y[0], x[1], y[1]]), 1.35, "boards/barn", { from: top + 0.95, foot: 0 });
    kit.box([x[0], y[0], top + 0.72], [x[1], y[1], top + 0.95], tar, { under: true });
    kit.hip([x[0] + 0.12, y[0] + 0.12, x[1] - 0.12, y[1] - 0.12], top + 2.15, 0.5, { over: 0, skin: "coal/black", trim: "black", deep: 0.01 });
    kit.fine(() => {
      for (const g of [-2.4, -1.4, 1.4, 2.4]) for (const j of [-0.72, 0.72]) kit.at({ at: [u + g, v + j - 0.05], z: top + 0.13 }, () => {
        const r = 0.4, ring = Array.from({ length: 10 }, (_, t) => [r * Math.cos((t * Math.PI) / 5), 0, r + r * Math.sin((t * Math.PI) / 5)]);
        kit.plane(ring, "plain/iron");
        kit.plane(ring.map(([p, , z]) => [p, 0.1, z]).reverse(), "plain/iron");
      });
      for (let k = 0; k <= 4; k++) for (const s of [0, 1]) kit.box([x[0] + 0.05 + k * 1.6, s ? y[1] : y[0] - 0.08, top + 0.95], [x[0] + 0.17 + k * 1.6, s ? y[1] + 0.08 : y[0], top + 2.3], "plain/black");
    });
  }
  kit.solid(-w / 2, -d / 2, w / 2, d / 2);
}

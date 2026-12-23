// Two small wooden churches of the Scandinavians that no close photograph shows. The outlines,
// the height of the eaves and, for the first, of the tower are those of the map of 1893. The
// windows, the roofs, the tops of the towers and the colours are guesses after the other
// wooden churches of the town.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { cross, door, opening } from "./church-parts.js";

// p: the nave as l, r, f, b; the tower as [l, f, r, b]; eave, rise, tower (its wall), spire.
function church(kit, record, p) {
  const paint = record.paint ?? "white", trim = record.trim ?? "white", t = "plain/" + trim, roof = "roof/shingle";
  const wall = kit.facade({ on: "clapboard", paint, trim, bays: 0, corners: true, foot: p.foot ?? "wall" });
  const { l, r, f, b, eave, rise, tower: [tl, tf, tr, tb], high, spire } = p;
  kit.body([mass({ at: [(l + r) / 2, (f + b) / 2], size: [r - l, b - f], high: eave, rise, ridge: "in", skin: roof, trim, over: 0.4 }), ...(p.parts ?? []).map(([at, size, h, up, ridge]) => mass({ at, size, high: h, rise: up, ridge, skin: roof, trim, over: 0.3 }))], { dress: () => wall });
  const light = (a, d, x, y, w, h) => opening(kit, a, d, { x, y, w, h, head: "pointed", trim, ring: 0.15, bars: [2, 4], sides: 5, lit: 0.4 });
  const R = [[r, f], [r, b]], L = [[l, b], [l, f]], F = [[l, f], [r, f]], long = b - f, n = p.windows;
  for (let i = 0; i < n; i++) { const x = (long * (i + 0.5)) / n; for (const w of [R, L]) { light(...w, x, 1.1, 0.95, eave - 2); if (p.school) opening(kit, ...w, { x, y: -1.9, w: 0.9, h: 1.1, trim, bars: [2, 2], lit: 0.4 }); } }
  for (const x of p.front) light(...F, x, 1.2, 0.9, 2.9);
  if (p.apse) { kit.walls(p.apse, eave - 1.2, wall, { open: true }); const c = [(p.apse[0][0] + p.apse.at(-1)[0]) / 2, b]; for (let i = 1; i < p.apse.length; i++) { const [a, d] = [p.apse[i - 1], p.apse[i]], w = Math.hypot(d[0] - a[0], d[1] - a[1]); kit.plane([[...a, eave - 1.2], [...d, eave - 1.2], [...c, eave + 0.6]], roof); if (w > 1.2) light(a, d, w / 2, 1.4, 0.7, 2.2); } }
  // The tower with the door in its foot, louvres in the belfry and a pointed roof.
  const box = [[tl, tf], [tr, tf], [tr, tb], [tl, tb]], w = tr - tl, m = [(tl + tr) / 2, (tf + tb) / 2];
  kit.walls(box, high, wall);
  door(kit, box[0], box[1], { x: w / 2, w: Math.min(1.5, w - 1), h: 2.2, light: 1.1, head: "pointed", paint: "brown", trim });
  light(box[0], box[1], w / 2, 4.6, 0.8, 1.9);
  for (let i = 0; i < 4; i++) { const [a, d] = [box[i], box[(i + 1) % 4]], s = Math.hypot(d[0] - a[0], d[1] - a[1]), q = kit.onWall(a, d); kit.fine(() => { kit.bar(q, 0, s, high - 2.7, high - 2.5, 0.1, t); }); opening(kit, a, d, { x: s / 2, y: high - 2.3, w: 0.95, h: 1.8, head: "pointed", trim, ring: 0.14, bars: [1, 7], sides: 5, lit: 0 }); }
  kit.fine(() => kit.cornice(box, high - 0.3, { high: 0.3, out: 0.25, skin: trim }));
  kit.spire(m, w / 2, high, spire, { sides: p.sides ?? 8, over: 0.35, bell: 0.12, skin: roof, trim, finial: 0.3 });
  cross(kit, m, high + spire - 0.1, 1.2, trim);
  const drop = Math.max(0, -kit.ground(m[0], tf - 1));
  if (drop > 0.2) kit.steps([m[0], tf], [0, -1], { wide: Math.max(1.8, w - 0.6), top: 0, skin: "plank", rails: trim });
  kit.chimney([l + 1, b - 2], eave, eave + rise * 0.75, { wide: 0.45, deep: 0.45, skin: "brick/brick" });
}
register("norwegian-danish-lutheran", (kit, record) => church(kit, record, { l: -7, r: 5.2, f: -13.8, b: 9.4, eave: 4.4, rise: 5.6, windows: 6, school: true, front: [2, 10.2], tower: [-2.2, -17.5, 1.5, -13.6], high: 10.6, spire: 6, apse: [[1.7, 9.4], [0.9, 11], [-2.7, 11], [-3.5, 9.4]] }));
register("swedish-lutheran", (kit, record) => church(kit, record, { l: -5, r: 5.5, f: -8, b: 7.2, eave: 4.9, rise: 4.7, windows: 4, front: [5.6, 8.2], tower: [-5.2, -9.8, -2.2, -6.5], high: 9.4, spire: 5 }));

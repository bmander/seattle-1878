// The house of Morgan and Emily Carkeek on the southeast corner of Boren and Madison. The
// outline, the porches and the tower are those of the map of 1893, the west and south sides are
// read off a photograph of 1884 when the forest still stood round it. Heights follow from the
// width of the west gable. The north and east sides and the colours are guesses. Record frame:
// the front looks west to Boren, u runs south.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { door, flared, opening, porch } from "./church-parts.js";

register("carkeek-house", (kit, record) => {
  const paint = record.paint ?? "tan", trim = record.trim ?? "buff", t = "plain/" + trim, roof = "roof/shingle", on = "clapboard/" + paint;
  const first = 3.6, high = 7;
  const wall = kit.facade({ on: "clapboard", paint, trim, bays: 0, storeys: 2, first, corners: true, belts: true, foot: "brick" });
  const part = (at, size, more) => mass({ at, size, high, storeys: 2, first, skin: roof, trim, over: 0.6, roof: "gable", ...more });
  const main = part([3.65, 0.55], [5.3, 17.7], { ridge: "in", rise: 3.5 });
  const north = part([-1.75, -0.75], [6.1, 9.1], { ridge: "across", rise: 3.4 });
  const south = part([5.2, 0.75], [4.4, 4.9], { ridge: "across", rise: 3.2 });
  kit.body([main, north, south], { dress: () => wall });
  const pair = (a, b, x, y, h, n = 2, w = 0.95) => {
    for (let i = 0; i < n; i++) opening(kit, a, b, { x: x + (i - (n - 1) / 2) * (w + 0.12), y, w, h, trim, ring: 0.12, bars: [1, 2], sill: false, lit: 0.35 });
    // Small panes in the upper sash.
    kit.fine(() => { const p = kit.onWall(a, b); for (let i = 0; i < n; i++) for (let k = 1; k < 4; k++) { const u = x + (i - (n - 1) / 2) * (w + 0.12) - w / 2 + (w * k) / 4; kit.bar(p, u - 0.015, u + 0.015, y + h * 0.5, y + h, 0.05, t, { ends: false }); } });
  };
  const W = [[1, -8.3], [6.3, -8.3]], S = [[6.3, -8.3], [6.3, 9.4]], G = [[7.4, -1.7], [7.4, 3.2]], E = [[6.3, 9.4], [1, 9.4]], N = [[-4.8, 3.8], [-4.8, -5.3]];
  for (const [y, h] of [[0.8, 2.1], [4.4, 1.95]]) {
    pair(...W, 2.4, y, h); pair(...S, 3.4, y, h, 1); pair(...S, 14.4, y, h, 2); pair(...E, 2.6, y, h); pair(...N, 6.4, y, h, 2); pair(...N, 2.4, y, h, 1);
    pair([1, 9.4], [1, 3.8], 2.8, y, h, 1);
  }
  pair(...G, 1.5, 4.4, 1.95, 1); pair(...G, 3.4, 4.4, 1.95, 1);
  // Gables: slanting boards, a wavy hem, a small light and a curved board in the peak.
  for (const [a, b, rise] of [[...W, 3.5], [...G, 3.2], [...E, 3.5], [[-4.8, 3.8], [-4.8, -5.3], 3.4]]) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b, high), m = l / 2;
    opening(kit, a, b, { x: m - 0.05, y: high + rise * 0.45, w: 0.6, h: 0.8, trim, ring: 0.1, bars: [2, 2], lit: 0.1 });
    kit.fine(() => {
      const hem = (x) => 0.55 + 0.16 * Math.sin((x / l) * 2 * Math.PI * 1.5);
      for (let i = 0; i < 16; i++) { const x0 = 0.6 + ((l - 1.2) * i) / 16, x1 = 0.6 + ((l - 1.2) * (i + 1)) / 16; kit.beam(p(x0, hem(x0), 0.14), p(x1, hem(x1), 0.14), 0.2, 0.1, t, { ends: false }); }
      for (let x = 0.2; x < l - 0.3; x += 0.32) kit.beam(p(x, -0.75, 0.04), p(x + 0.5, 0.25, 0.04), 0.05, 0.05, on, { ends: false });
      for (const s of [-1, 1]) { const c = (k) => p(m + s * (0.5 + 0.9 * Math.sin(k)), rise * 0.42 + 0.9 - 0.9 * Math.cos(k), 0.1); for (let k = 0; k < 5; k++) kit.beam(c((k * Math.PI) / 10), c(((k + 1) * Math.PI) / 10), 0.09, 0.08, t, { ends: false }); }
      kit.bar(p, 0, l, -0.85, -0.72, 0.08, t);
    });
    kit.finial(p(m, 0, 0.5).slice(0, 2), high + rise, 0.8, trim);
  }

  // The tower with a balcony, a round light and a roof like a bell.
  const box = [[-4.7, -5.7], [-1.8, -5.7], [-1.8, -2.8], [-4.7, -2.8]], c = [-3.25, -4.25], up = 11;
  kit.walls(box, up, wall);
  for (let i = 0; i < 4; i++) {
    const [a, b] = [box[i], box[(i + 1) % 4]], p = kit.onWall(a, b);
    pair(a, b, 1.45, 8.9, 1.6, i % 2 ? 1 : 2, 0.75);
    if (i === 0) {
      opening(kit, a, b, { x: 1.45, y: 7.6, w: 0.6, h: 0.6, head: "round", trim, ring: 0.14, bars: [1, 1], sill: false, lit: 0.1 });
      kit.box([-4.4, -6.5, 8.7], [-2.1, -5.7, 8.82], t, { under: true });
      kit.fine(() => { for (const [q, s] of [[[-4.4, -5.7], [-4.4, -6.45]], [[-4.4, -6.45], [-2.1, -6.45]], [[-2.1, -6.45], [-2.1, -5.7]]]) kit.rail(q, s, 8.82, { high: 0.65, skin: trim }); for (const x of [0.4, 2.5]) kit.beam(p(x, 8, 0.05), p(x, 8.7, 0.7), 0.1, 0.12, t); });
    }
    kit.fine(() => kit.bar(p, 0, 2.9, up - 0.35, up, 0.1, t));
  }
  const h = 1.45, sq = (r, z) => box.map(([u, v]) => [c[0] + Math.sign(u - c[0]) * r, c[1] + Math.sign(v - c[1]) * r, z]);
  const rings = [sq(h + 0.65, up), sq(h + 0.35, up + 0.55), sq(h - 0.05, up + 1.25), sq(0.75, up + 1.9), sq(0.28, up + 2.4), sq(0.02, up + 3.1)];
  for (let k = 1; k < rings.length; k++) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; kit.quad(rings[k - 1][i], rings[k - 1][j], rings[k][j], rings[k][i], "tinroof/tin"); }
  kit.eaves(sq(h + 0.65, up).map((q) => q.slice(0, 2)), up, { trim, over: 0.6, deep: 0.2 });
  kit.finial(c, up + 2.8, 1.5, trim);

  // The porch of two floors in the corner between gable and tower, its door, a hood.
  const o = { trim, skin: roof, every: 2.2, thick: 0.15, foot: "lattice", over: 0.3 };
  porch(kit, [[-3.8, -5.75], [-3.8, -7.8], [0.95, -7.8]], [[-3.8, -5.72], [-3.7, -5.72], [0.95, -5.72]], { ...o, eave: 3.4, rise: 0.12, ways: [[1, 0.55, 1.8]] });
  kit.at({ z: 3.6 }, () => porch(kit, [[-1.8, -5.4], [-1.8, -7.6], [0.95, -7.6]], [[-1.8, -5.32], [-1.8, -5.3], [0.95, -5.3]], { ...o, eave: 2.9, rise: 0.9, skirt: false }));
  kit.fine(() => kit.gable([-2.1, -8.6, 0.6, -7.2], 3, 0.9, { along: "v", over: 0.15, ends: [0.1, 0], skin: roof, trim }));
  door(kit, [-4.7, -5.7], [1, -5.35], { x: 4.4, w: 1.1, h: 2.2, light: 0.5, trim, paint: "brown" });
  // The porch under the south gable and the open one in the northeast corner.
  porch(kit, [[7.4, -0.6], [9.4, -0.6], [9.4, 3.1], [7.4, 3.1]], [[7.42, -0.6], [7.42, -0.5], [7.42, 3], [7.42, 3.1]], { ...o, eave: 2.9, rise: 0.9 });
  porch(kit, [[1, 9.3], [-1.1, 9.4], [-1.1, 7.6], [-3.6, 5.2], [-3.6, 3.85]], [[1, 5], [0.8, 4], [0, 3.85], [-2, 3.85], [-3.4, 3.85]], { ...o, eave: 2.9, rise: 0.7 });
  // The oriel on the southwest corner of the ground floor.
  kit.fine(() => { const p = kit.onWall(...W); kit.beam(p(4.6, 2.9, 0.05), p(4.6, 3.6, 0.55), 0.1, 0.14, t); });
  opening(kit, ...W, { x: 4.55, y: 0.6, w: 0.75, h: 2.6, head: "round", trim, ring: 0.14, bars: [2, 3], sides: 5, lit: 0.5 });
  for (const [q, z] of [[[4.6, -3.2], 12], [[-1.6, 1.4], 11.8]]) {
    kit.chimney(q, high, z, { wide: 0.65, deep: 0.9, skin: "brick/brick" });
    kit.fine(() => kit.box([q[0] - 0.45, q[1] - 0.6, z - 0.9], [q[0] + 0.45, q[1] + 0.6, z - 0.7], "brick/darkbrick", { under: true }));
  }
});

// The house of James McNaught on the southeast corner of Fourth and Spring, later the first
// house of the Rainier Club. The outline and the porches are those of the map of 1893, the west
// and north sides are read off two photographs of about 1890 from the corner of the streets. The
// place, the heights, the tower, the chimneys on the main roof and the one flat deck over the whole
// house are measured by seattle/fits/fit_mcnaught.py. The back, the south side and the colours
// are guesses. Record frame: the front looks west to Fourth, u runs south, v east.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { flared, opening, porch } from "./church-parts.js";

register("mcnaught-mansion", (kit, record) => {
  const paint = record.paint ?? "olive", trim = record.trim ?? "buff", t = "plain/" + trim, roof = "roof/shingle", on = "clapboard/" + paint;
  const first = 4.2, high = 8.7, slope = 1.12;
  // The roofs rise over a run of `run` to a tin deck at one height. The small gables start lower than the eaves.
  const run = 2.1, top = high + run * slope, gable = 7.5;
  const wall = kit.facade({ on: "clapboard", paint, trim, window: "none", bays: 0, storeys: 2, first, corners: true, belts: true, foot: "basement", lit: 0.35 });
  const part = (at, size, more) => mass({ at, size, high, storeys: 2, first, skin: roof, trim, over: 0.75, roof: "hip", ...more });
  const decked = (at, size, half = Math.min(...size) / 2) => part(at, size, { rise: (Math.min(...size) / 2) * slope, deck: 1 - run / half });
  const peak = { roof: "gable", high: gable, over: 0.3, rise: 2.1 };
  const main = decked([2.45, -2.6], [18.1, 13.8]);
  const wing = decked([-7.6, -0.85], [7.2, 6.3]);
  // roofOf() in mass.js draws this hip on into the main one, which leaves it 10 m square.
  const back = decked([1.1, 5], [10, 6.8], 5);
  const right = part([8.6, -8.9], [3, 3.8], { ...peak, ridge: "in" });
  const left = part([-3.15, -8.3], [2.9, 3.6], { ...peak, ridge: "in" });
  const south = part([10.6, -2.3], [3.8, 3.4], { ...peak, ridge: "across" });
  const low = part([1.05, 12], [8.7, 8], { high: 5.6, rise: 4 * 0.8, deck: 0.25 });
  kit.body([main, wing, back, right, left, south, low], { dress: () => wall });
  kit.cornice([[-4.5, -7.4], [9.4, -7.4], [9.4, 2.2], [4, 2.2], [4, 6.3], [-1.8, 6.3], [-1.8, 2.2], [-4.5, 2.2], [-4.5, 0.2], [-9.1, 0.2], [-9.1, -1.9], [-4.5, -1.9]], top - 0.3, { high: 0.35, out: 0.25, skin: trim, every: 0.4 });

  // Windows with straight heads under a hood on brackets, one or more side by side.
  const group = (a, b, x, n, y, h, { w = 0.85, hood = true } = {}) => {
    const p = kit.onWall(a, b), wide = n * w + (n - 1) * 0.22;
    for (let i = 0; i < n; i++) opening(kit, a, b, { x: x - wide / 2 + w / 2 + i * (w + 0.22), y, w, h, head: "flat", trim, ring: 0.13, bars: [1, 2], sill: false, lit: 0.3 });
    kit.fine(() => {
      const l = x - wide / 2 - 0.2, r = x + wide / 2 + 0.2;
      kit.bar(p, l, r, y - 0.14, y, 0.17, t);
      kit.bar(p, l, r, y - 0.72, y - 0.62, 0.08, t);
      if (!hood) return;
      kit.bar(p, l, r, y + h + 0.12, y + h + 0.4, 0.12, t);
      kit.bar(p, l - 0.1, r + 0.1, y + h + 0.4, y + h + 0.52, 0.42, t);
      for (const s of [l + 0.06, r - 0.06]) kit.beam(p(s, y + h - 0.05, 0.05), p(s, y + h + 0.4, 0.34), 0.1, 0.12, t);
    });
  };
  const both = (a, b, x, n, o) => { group(a, b, x, n, 0.9, 2.4, o); group(a, b, x, n, 5, 2.05, o); };
  const F = [[-6.6, -9.5], [11.5, -9.5]], R = [[11.5, -9.5], [11.5, 4.3]], N = [[-6.6, -4], [-6.6, -9.5]], W = [[-11.2, 2.3], [-11.2, -4]], B = [[11.5, 4.3], [6.1, 4.3]];
  both([7.1, -10.8], [10.1, -10.8], 1.5, 2);
  both([-4.6, -10.1], [-1.7, -10.1], 1.45, 2);
  both(...F, 1.05, 1, { w: 0.7 });
  both(...F, 17.4, 1, { w: 0.6 });
  both(...N, 2.7, 2);
  both([-11.2, -4], [-6.6, -4], 2.2, 1);
  both([-3.9, 2.3], [-11.2, 2.3], 4.4, 2);
  both([12.5, -4], [12.5, -0.6], 1.7, 2);
  both(...R, 2.6, 2);
  both(...R, 11.6, 2);
  both(...B, 2.7, 2);
  both([6.1, 4.3], [6.1, 8.4], 2, 1);
  both([-3.9, 8.4], [-3.9, 2.3], 3, 2);
  group([5.4, 8.4], [5.4, 16], 2, 2, 0.9, 2);
  group([5.4, 8.4], [5.4, 16], 5.6, 2, 0.9, 2);
  group([5.4, 16], [-3.3, 16], 4.3, 3, 0.9, 2);
  group([-3.3, 16], [-3.3, 8.4], 4, 2, 0.9, 2);

  // The trusses in the small gables, over three little windows.
  for (const [a, b] of [[[7.1, -10.8], [10.1, -10.8]], [[-4.6, -10.1], [-1.7, -10.1]], [[12.5, -4], [12.5, -0.6]]]) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b, gable), tip = p(l / 2, 0, 0.72).slice(0, 2);
    kit.finial(tip, gable + 2.1, 0.8, trim);
    kit.fine(() => {
      for (const s of [-1, 0, 1]) kit.bar(p, l / 2 + s * 0.42 - 0.17, l / 2 + s * 0.42 + 0.17, 0.15, 0.95 + (s ? 0 : 0.35), 0.06, "plain/slate");
      for (const s of [-0.63, -0.21, 0.21, 0.63]) kit.beam(p(l / 2 + s, 0.05, 0.62), p(l / 2 + s, 1.95 - Math.abs(s) * 1.35, 0.62), 0.07, 0.08, t);
      kit.beam(p(-0.4, 0.02, 0.62), p(l + 0.4, 0.02, 0.62), 0.12, 0.16, t);
      for (const s of [-1, 1]) for (let i = 1; i < 6; i++) kit.beam(p(l / 2 + s * i * 0.32, 2.05 - i * 0.44, 0.66), p(l / 2 + s * i * 0.32, 1.72 - i * 0.44, 0.66), 0.1, 0.1, t);
      for (const s of [0.1, l - 0.1]) kit.beam(p(s, -1.2, 0.05), p(s, -0.1, 0.66), 0.13, 0.16, t);
    });
  }
  // Pairs of brackets under all the eaves.
  kit.fine(() => {
    for (const [a, b] of [F, R, N, W, B, [[-11.2, -4], [-6.6, -4]], [[-3.9, 2.3], [-11.2, 2.3]], [[6.1, 8.4], [-3.9, 8.4]], [[-3.9, 8.4], [-3.9, 2.3]], [[6.1, 4.3], [6.1, 8.4]]]) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b), n = Math.max(1, Math.round(l / 1.15));
      kit.bar(p, 0, l, high - 1.55, high - 1.44, 0.08, t);
      for (let i = 0; i <= n; i++) for (const s of [-0.12, 0.12]) { const x = Math.min(l - 0.1, Math.max(0.1, (i * l) / n + s)); kit.beam(p(x, high - 1.4, 0.05), p(x, high - 0.86, 0.64), 0.09, 0.16, t, { ends: false }); }
    }
  });

  // The round bay on the north side.
  const arc = [-60, -20, 20, 60].map((w) => [-10.65 - 2.1 * Math.cos((w * Math.PI) / 180), -0.85 - 1.95 * Math.sin((w * Math.PI) / 180)]);
  const bay = [[-11.2, 1.3], ...arc, [-11.2, -3]];
  kit.walls(bay, first - 0.3, wall, { open: true });
  for (let i = 1; i < 4; i++) group(bay[i], bay[i + 1], Math.hypot(bay[i + 1][0] - bay[i][0], bay[i + 1][1] - bay[i][1]) / 2, 1, 0.9, 2.2, { w: 0.8, hood: false });
  kit.cornice(bay, first - 0.7, { high: 0.5, out: 0.3, skin: trim, every: 0.6, closed: false });
  kit.flat([...bay].reverse().reverse(), first - 0.18, "tinroof/tin");
  group(...W, 3.15, 3, 5, 2.05);

  // The tower, four floors under a steep roof with dormers, a crown and a flagstaff.
  const l = 0.4, r = 4.8, f = -11.9, b = -7.5, box = [[l, f], [r, f], [r, b], [l, b]], up = 12.25, c = [2.6, -9.7];
  kit.walls(box, up, wall);
  kit.cornice(box, 7.55, { high: 0.7, out: 0.4, skin: trim, every: 1 });
  kit.cornice(box, up - 0.85, { high: 0.85, out: 0.4, skin: trim, every: 0.8 });
  both(box[0], box[1], 2.2, 2, { w: 1 });
  group(box[1], box[2], 1.3, 1, 5, 2.05);
  group(box[3], box[0], 3.1, 1, 5, 2.05);
  for (let i = 0; i < 4; i++) {
    const a = box[i], d = box[(i + 1) % 4], w = Math.hypot(d[0] - a[0], d[1] - a[1]), p = kit.onWall(a, d);
    for (const s of [-1, 1]) opening(kit, a, d, { x: w / 2 + s * 1.05, y: 9, w: 0.7, h: 1.95, trim, ring: 0.14, bars: [1, 2], lit: 0.1, hood: 0.3 });
    opening(kit, a, d, { x: w / 2, y: 9, w: 0.8, h: 2.3, head: "round", trim, ring: 0.16, bars: [1, 2], sides: 4, lit: 0.1 });
    kit.fine(() => {
      for (const s of [0.28, w - 0.28]) kit.bar(p, s - 0.24, s + 0.24, 8.3, 11.4, 0.1, t);
      for (const s of [0.28, w - 0.28]) kit.bar(p, s - 0.12, s + 0.12, 8.8, 10.9, 0.12, on);
      kit.rail(p(0.7, 0, 0.42).slice(0, 2), p(w - 0.7, 0, 0.42).slice(0, 2), 8.25, { high: 0.6, skin: trim });
      kit.bar(p, 0, w, first + 0.05, first + 0.35, 0.16, t);
    });
  }
  flared(kit, box, up, 5, { out: 0.55, lift: 0.75, waist: 0.93, top: 0.31, skin: roof, trim });
  const q = (k) => box.map(([u, v]) => [c[0] + (u - c[0]) * k, c[1] + (v - c[1]) * k]);
  kit.walls(q(0.25), 1, kit.facade({ on: "plain", paint: trim, trim, bays: 0 }), { from: up + 4.95, foot: 0 });
  kit.cornice(q(0.25), up + 5.55, { high: 0.5, out: 0.25, skin: trim, every: 0.35 });
  kit.flat(q(0.36), up + 6.08, "tinroof/tin");
  // The club of 1888 put up the staff. CM, of the winter before, does not have it.
  kit.during(1888.6, 9999, () => kit.post(c, up + 6, up + 12.1, 0.1, "white"));
  const face = kit.facade({ on: "boards", paint: trim, trim, bays: 0 });
  for (const [at, facing, turn] of [[[c[0], f + 0.45], "front", 0], [[r - 0.45, c[1]], "right", 90], [[c[0], b - 0.45], "back", 180], [[l + 0.45, c[1]], "left", 270]]) kit.at({ at, z: up + 0.9, turn }, () => {
    kit.wall([-0.85, 0], [0.85, 0], 1.35, face, { foot: -0.3 });
    for (const s of [-1, 1]) kit.quad([s * 0.85, s > 0 ? 0 : 1.6, -0.3], [s * 0.85, s > 0 ? 1.6 : 0, -0.3], [s * 0.85, s > 0 ? 1.6 : 0, 1.35], [s * 0.85, s > 0 ? 0 : 1.6, 1.35], on);
    for (const s of [-0.5, 0, 0.5]) opening(kit, [-0.85, 0], [0.85, 0], { x: 0.85 + s, y: 0.25, w: 0.34, h: 0.85, trim, ring: 0.05, bars: [1, 1], lit: 0 });
    kit.hip([-0.85, 0, 0.85, 2], 1.35, 0.75, { over: 0.28, skin: roof, trim });
  });

  // The chimneys. That of the low wing is the dark stub at 1037, 435 in U, seen in CE and CM as well.
  for (const [at, z, from = high] of [[[-1.1, -6], 13.5], [[6.5, -2.4], 13.85], [[1, 11.4], 11.9, 5.6]]) {
    kit.chimney(at, from, z, { wide: 0.7, deep: 1.1, skin: "brick/darkbrick" });
  }

  // The porch round the corner of the two streets and the one before the door in the tower.
  const o = { eave: 3.5, rise: 0.3, trim, skin: "tinroof/tin", foot: "lattice", thick: 0.2, over: 0.4, frieze: "braces", every: 2.6 };
  const line = [[-8.4, -4.2], [-8.4, -9.6], [-6.4, -11.8], [-2.2, -11.8], [-0.9, -14], [4.9, -14], [4.9, -11.9]];
  porch(kit, line, [[-6.6, -4.2], [-6.6, -8.8], [-6.5, -9.6], [-2.2, -9.7], [0.3, -11.9], [4.7, -11.9], [4.9, -11.9]], { ...o, ways: [[4, 0.58, 3.4]], stairs: "white" });
  kit.fine(() => {
    for (const [u, v] of line.slice(1, 6)) kit.finial([u, v], 3.75, 0.75, trim);
    for (let i = 1; i < line.length; i++) kit.beam([...line[i - 1], 3.72], [...line[i], 3.72], 0.12, 0.2, t);
    kit.pediment([0.9, -14.35], [4.3, -14.35], 3.55, 0.8, { out: 0.12, skin: trim });
  });
});

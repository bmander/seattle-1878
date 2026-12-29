// The Methodist Protestant church of 1890 on the southeast corner of Third and Pine. The
// outline and the two cross gables are those of the map of 1893, which writes 40 feet to the eave. The
// west front is read off a photograph taken from Second Street, the north side off one from
// Denny Hill. The eaves and the ridge are measured in photograph CY, which shows them from
// near: 9.6 and 20.8 m above the door. In CY, of 1903, the tower has lost its belfry, and the
// crown sits lower on the shaft. The map has 125 feet for the tower. Measured by the width of the tower the
// photograph has about 108 with the spire, and that is what stands here. The windows of the north side,
// the belts and the crown are measured in it too, and the south side repeats them as a guess. The
// back and the colours are guesses. z = 0 is the sill of the west door. Record frame: the
// front looks west to Third, u runs south, v east.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { door, opening, outline, porch } from "./church-parts.js";

register("first-methodist-protestant", (kit, record) => {
  const paint = record.paint ?? "cream", trim = record.trim ?? "buff", t = "plain/" + trim, on = "clapboard/" + paint, roof = "roof/shingle";
  const wall = kit.facade({ on: "clapboard", paint, trim, bays: 0, corners: true, foot: "wall" });
  const front = -14.9, end = 21.5, eave = 9.6, apex = 20.8;
  const nave = mass({ at: [0.1, (front + end) / 2], size: [16.4, end - front], high: eave, rise: apex - eave, roof: "gable", ridge: "in", skin: roof, trim, over: 0.45 });
  const cross = mass({ at: [0.3, 7.6], size: [18.3, 17.6], high: eave, rise: apex - eave - 0.15, roof: "gable", ridge: "across", skin: roof, trim, over: 0.45 });
  kit.body([nave, cross], { dress: () => wall });

  // Tracery: lights with pointed heads and rings above them in a wide pointed window.
  const tracery = (a, b, { x, y, w, h, lights = 6, hood = true, lit = 0.6 }) => {
    const p = kit.onWall(a, b), foot = y + h - w * 0.866 - 0.35;
    opening(kit, a, b, { x, y, w, h, head: "pointed", trim, ring: 0.16, bars: [1, 1], sides: 8, lit, sill: true });
    kit.fine(() => {
      const step = w / lights, bit = (cx, cy, r, n = 10) => { for (let i = 0; i < n; i++) { const g = (i * 2 * Math.PI) / n, k = ((i + 1) * 2 * Math.PI) / n; kit.quad(p(cx + r * Math.cos(k), cy + r * Math.sin(k), 0.08), p(cx + r * Math.cos(g), cy + r * Math.sin(g), 0.08), p(cx + (r + 0.07) * Math.cos(g), cy + (r + 0.07) * Math.sin(g), 0.08), p(cx + (r + 0.07) * Math.cos(k), cy + (r + 0.07) * Math.sin(k), 0.08), t); } };
      for (let i = 1; i < lights; i++) kit.bar(p, x - w / 2 + i * step - 0.05, x - w / 2 + i * step + 0.05, y, foot, 0.09, t, { ends: false });
      kit.bar(p, x - w / 2, x + w / 2, y + (foot - y) * 0.45, y + (foot - y) * 0.45 + 0.06, 0.07, t, { ends: false });
      for (let i = 0; i < lights; i++) kit.arch(a, b, { at: x - w / 2 + (i + 0.5) * step, foot: foot - 0.1, wide: step - 0.08, high: step * 0.6, thick: 0.06, out: 0.08, skin: t, sides: 6, head: 2 });
      const r = w * 0.13;
      for (const [k, n] of [[0, 3], [1, 2], [2, 1]]) for (let i = 0; i < n; i++) if (w > 2.4 || k === 0) bit(x + (i - (n - 1) / 2) * r * 2.25, foot + step * 0.6 + r + k * r * 2, r - 0.04);
      if (!hood) return;
      const s = outline(w + 0.75, h + 0.65, "pointed", 8).slice(2);
      for (let i = 1; i < s.length; i++) kit.beam(p(x + s[i - 1][0], y + s[i - 1][1], 0.08), p(x + s[i][0], y + s[i][1], 0.08), 0.12, 0.14, t, { ends: false });
      kit.bar(p, x - 0.1, x + 0.1, y + h + 0.6, y + h + 0.95, 0.12, t);
    });
  };
  const belt = (a, b, z, x0 = 0, x1, thick = 0.16) => { const p = kit.onWall(a, b); kit.fine(() => kit.bar(p, x0, x1 ?? Math.hypot(b[0] - a[0], b[1] - a[1]), z, z + thick, 0.09, t)); };

  // The west front: the great window, louvres in the gable, and a gabled porch.
  const a = [-8.1, front], b = [8.3, front], mid = 8.2;
  tracery(a, b, { x: mid, y: 5.7, w: 5, h: 7.3 });
  belt(a, b, 5.35); belt(a, b, 9.8, 0, mid - 3.05); belt(a, b, 9.8, mid + 3.05); belt(a, b, 14.4, mid - 4, mid + 4);
  for (const [i, h] of [[-1.5, 1.7], [-0.5, 3.3], [0.5, 2.7], [1.5, 1.7]]) {
    opening(kit, a, b, { x: mid + i * 0.78, y: 14.7, w: 0.46, h, trim, ring: 0.1, bars: [1, 1], lit: 0 });
    kit.fine(() => { const p = kit.onWall(a, b); for (let k = 0; k < h / 0.22 - 1; k++) kit.bar(p, mid + i * 0.78 - 0.22, mid + i * 0.78 + 0.22, 14.78 + k * 0.22, 14.86 + k * 0.22, 0.08, t, { ends: false }); });
  }
  for (const [x, y, h] of [[12.6, 3.9, 1.4], [14.2, 2.9, 2.2]]) opening(kit, a, b, { x, y, w: 0.4, h, trim, ring: 0.09, bars: [1, 2], lit: 0.3 });
  kit.finial([0.1, front - 0.4], apex, 1.1, trim);
  kit.finial([0.1, end + 0.3], apex, 0.9, trim);
  const porchway = (at, turn, wide, deep, high, rise, arch) => kit.at({ at, turn }, () => {
    const h = wide / 2, w = kit.facade({ on: "clapboard", paint, trim, bays: 0, corners: true, foot: "stone" }), q0 = kit.onWall([-h, -deep], [h, -deep]), p = (x, y, o = 0) => q0(x, y, o);
    kit.solid(-h, -deep, h, 0);
    // The wall round the arch: two piers, and what is above, cut to the curve.
    const ring = outline(arch, high + rise * 0.28, "pointed", 6).slice(2);
    kit.wall([-h, -deep], [-arch / 2, -deep], high, w, { relief: false });
    kit.wall([arch / 2, -deep], [h, -deep], high, w, { relief: false });
    const roofline = (u) => high + (1 - Math.abs(u) / h) * rise;
    for (let i = 1; i < ring.length; i++) {
      const [g, k] = [ring[i], ring[i - 1]];
      if (k[0] - g[0] > 1e-4) kit.plane([p(h + g[0], g[1]), p(h + k[0], k[1]), p(h + k[0], roofline(k[0])), p(h + g[0], roofline(g[0]))], on);
      for (const [q, o] of [[0, 0.12], [0.22, 0.2], [0.44, 0.28]]) kit.fine(() => kit.beam(p(h + g[0] * (1 + q / arch * 2), g[1] + q * 0.7, o - 0.08), p(h + k[0] * (1 + q / arch * 2), k[1] + q * 0.7, o - 0.08), 0.16, 0.14, t, { ends: false }));
    }
    kit.plane([p(0, high), p(h - arch / 2, high), p(h - arch / 2, roofline(-arch / 2))], on);
    kit.plane([p(h + arch / 2, high), p(wide, high), p(h + arch / 2, roofline(arch / 2))], on);
    kit.wall([h, -deep], [h, 0], high, w, { relief: false });
    kit.wall([-h, 0], [-h, -deep], high, w, { relief: false });
    kit.gable([-h, -deep, h, 0.2], high, rise, { along: "v", over: 0.3, ends: [0.35, 0], skin: roof, trim });
    kit.flat([[-h, -deep], [h, -deep], [h, 0], [-h, 0]], 0, "deck/plank");
    door(kit, [-h, -0.06], [h, -0.06], { x: h, w: arch * 0.8, h: high - 0.4, light: 0.5, head: "round", paint: "brown", trim });
    kit.steps([0, -deep], [0, -1], { wide: arch + 1.2, top: 0, skin: "plank" });
    kit.fine(() => { for (const x of [0.12, wide - 0.12]) kit.bar(p, x - 0.12, x + 0.12, 0, high, 0.1, t); kit.bar(p, 0, h - arch / 2 - 0.3, high - 0.18, high, 0.14, t); kit.bar(p, h + arch / 2 + 0.3, wide, high - 0.18, high, 0.14, t); });
  });
  porchway([0.1, front], 0, 5.4, 1.5, 2.9, 3.2, 2.5);

  // The tower on the corner of the two streets.
  const l = -9, r = -3.6, f = -15.5, k = -9.1, box = [[l, f], [r, f], [r, k], [l, k]], c = [-6.3, -12.3], full = 23.9, low = 19.6, CUT = 1900;
  const shaft = kit.facade({ on: "clapboard", paint, trim, bays: 0, corners: true, foot: "stone" });
  // By CY, of 1903, the belfry has been taken out and the crown sits 4.3 m lower. The year is a guess.
  kit.walls(box, low, shaft);
  kit.during(0, CUT, () => kit.walls(box, full - low, shaft, { from: low }));
  const belfry = (g, h, p, wide, w) => {
    // One wide belfry window on the west and east, a pair of round ones on the north and south.
    const louvre = (x, span, y, high) => kit.fine(() => { for (let z = y + 0.3; z < y + high; z += 0.36) kit.bar(p, x - span / 2, x + span / 2, z, z + 0.14, 0.08, t, { ends: false }); });
    if (wide) {
      opening(kit, g, h, { x: w / 2, y: 17.4, w: 2, h: 4.5, head: "pointed", trim, ring: 0.28, bars: [1, 1], lit: 0, sash: trim });
      louvre(w / 2, 2, 17.4, 2.7);
      kit.fine(() => {
        kit.bar(p, w / 2 - 0.05, w / 2 + 0.05, 17.4, 20.3, 0.1, t);
        for (let j = 0; j < 5; j++) { const q = (j * 2 * Math.PI) / 5 + Math.PI / 2; kit.beam(p(w / 2 + 0.2 * Math.cos(q), 20.9 + 0.2 * Math.sin(q), 0.08), p(w / 2 + 0.62 * Math.cos(q), 20.9 + 0.62 * Math.sin(q), 0.08), 0.08, 0.06, t); }
      });
    } else for (const x of [w / 2 - 1.15, w / 2 + 1.15]) {
      opening(kit, g, h, { x, y: 17.4, w: 1.6, h: 3.9, head: "round", trim, ring: 0.24, bars: [1, 1], sides: 6, lit: 0 });
      louvre(x, 1.6, 17.4, 2.7);
    }
  };
  for (let i = 0; i < 4; i++) {
    const g = box[i], h = box[(i + 1) % 4], p = kit.onWall(g, h), w = Math.hypot(h[0] - g[0], h[1] - g[1]);
    for (const z of [-0.15, 5.35, 14.5]) belt(g, h, z);
    kit.during(0, CUT, () => { belt(g, h, 17); kit.fine(() => { for (let x = 0.45; x < w - 0.3; x += 0.45) kit.bar(p, x - 0.04, x + 0.04, 14.66, 17, 0.06, t); }); });
    // CY: the shaft is plain above this belt, with one more below the crown.
    kit.during(CUT, 3000, () => belt(g, h, 17.8));
    for (const x of [w / 2 - 1.53, w / 2 + 1.53]) opening(kit, g, h, { x, y: 8.65, w: 0.26, h: 2.45, trim, ring: 0.07, bars: [1, 1], lit: 0.2, sill: false });
    kit.during(0, CUT, () => belfry(g, h, p, i % 2 === 0, w));
  }
  const crown = (top, inset = -0.12, eave = 2.2) => {
    for (let i = 0; i < 4; i++) {
      const g = box[i], h = box[(i + 1) % 4], p = kit.onWall(g, h), w = Math.hypot(h[0] - g[0], h[1] - g[1]);
      // The battlement on small corbels, pierced.
      kit.fine(() => {
        for (let x = 0.6; x < w - 0.5; x += 0.42) kit.bar(p, x - 0.1, x + 0.1, top - 0.45, top, 0.3, t);
        kit.bar(p, 0.4, w - 0.4, top + 0.95, top + 1.12, 0.42, t);
        // Five round holes to a side, by CY.
        for (let j = 0; j < 5; j++) { const x = 0.95 + ((j + 0.5) * (w - 1.9)) / 5, n = 10; for (let i = 0; i < n; i++) { const e = (i * 2 * Math.PI) / n, o = ((i + 1) * 2 * Math.PI) / n; kit.beam(p(x + 0.4 * Math.cos(e), top + 0.5 + 0.38 * Math.sin(e), 0.38), p(x + 0.4 * Math.cos(o), top + 0.5 + 0.38 * Math.sin(o), 0.38), 0.09, 0.08, t, { ends: false }); } kit.plane(Array.from({ length: n }, (_, i) => p(x + 0.36 * Math.cos((i * 2 * Math.PI) / n), top + 0.5 + 0.34 * Math.sin((i * 2 * Math.PI) / n), 0.355)), "plain/slate"); }
      });
      kit.bar(p, 0, w, top, top + 1.05, 0.34, on);
      // Turrets on the corners, hung on cones, with caps.
      const z = kit.onWall(g, h)(0, 0, 0).slice(0, 2), q = [z[0] + Math.sign(c[0] - z[0]) * inset, z[1] + Math.sign(c[1] - z[1]) * inset];
      kit.lathe(q, [[0.08, top - 1.8], [0.52, top - 0.2], [0.52, top + eave], [0.72, top + eave + 0.05], [0.03, top + 4.4]], { sides: 8, skin: on });
      kit.fine(() => kit.lathe(q, [[0.76, top + eave], [0.6, top + eave + 0.4], [0.02, top + 4.45]], { sides: 8, skin: roof }));
      kit.finial(q, top + 4.4, 0.7, trim);
    }
    const inner = [[l + 0.5, f + 0.5], [r - 0.5, f + 0.5], [r - 0.5, k - 0.5], [l + 0.5, k - 0.5]];
    for (let i = 0; i < 4; i++) kit.plane([[...inner[i], top + 0.6], [...inner[(i + 1) % 4], top + 0.6], [...c, top + 8.6]], roof);
    kit.flat(box, top + 0.6, "tarroof/tar");
    kit.finial(c, top + 8.5, 1.1, trim);
  };
  kit.during(0, CUT, () => crown(full));
  kit.during(CUT, 3000, () => crown(low, 0.42, 1.55));
  tracery(box[0], box[1], { x: 2.8, y: 1.4, w: 1.8, h: 2.4, lights: 3, hood: false });
  porchway([l, -12.3], 270, 3.6, 1.1, 2.7, 2.2, 2);

  // The turret on the right of the front.
  const s = [[7, front - 0.62], [9.45, front - 0.62], [9.45, front + 1.83], [7, front + 1.83]], m = [8.225, front + 0.605];
  kit.walls(s, 12.8, shaft);
  for (let i = 0; i < 4; i++) {
    const g = s[i], h = s[(i + 1) % 4], p = kit.onWall(g, h);
    for (const z of [5.35, 9.8]) belt(g, h, z);
    for (const x of [0.5, 0.98, 1.47, 1.95]) opening(kit, g, h, { x, y: 10.2, w: 0.3, h: 2, head: "round", trim, ring: 0.07, bars: [1, 1], sides: 3, lit: 0, sill: false });
  }
  kit.spire(m, 1.225 * Math.SQRT2, 12.8, 3.5, { sides: 4, over: 0.45, bell: 0.12, skin: roof, trim, finial: 0.9 });

  // The cross gables, as CY shows the one to the north: four lights under two rings, with a pair
  // and a single ring over them, between two windows of three lights, and a round louvre above.
  const ring = (p, x, y, r, n = 12) => { for (let i = 0; i < n; i++) { const g = (i * 2 * Math.PI) / n, k = ((i + 1) * 2 * Math.PI) / n; kit.beam(p(x + r * Math.cos(g), y + r * Math.sin(g), 0.07), p(x + r * Math.cos(k), y + r * Math.sin(k), 0.07), 0.1, 0.1, t, { ends: false }); } };
  const pointed = (g, h, { x, y, w, h: tall, lights, rings, spring }) => {
    const p = kit.onWall(g, h);
    opening(kit, g, h, { x, y, w, h: tall, head: "pointed", trim, ring: 0.2, bars: [1, 1], sides: 8, lit: 0.4 });
    kit.fine(() => {
      const step = w / lights;
      for (let i = 1; i < lights; i++) kit.bar(p, x - w / 2 + i * step - 0.07, x - w / 2 + i * step + 0.07, y, y + spring, 0.1, t, { ends: false });
      for (let i = 0; i < lights; i++) kit.arch(g, h, { at: x - w / 2 + (i + 0.5) * step, foot: y + spring - 0.1, wide: step - 0.12, high: step * 0.6, thick: 0.08, out: 0.09, skin: t, sides: 6, head: 2 });
      for (const [u, v, r] of rings) ring(p, x + u, y + v, r);
      const s = outline(w + 0.8, tall + 0.6, "pointed", 8).slice(2);
      for (let i = 1; i < s.length; i++) kit.beam(p(x + s[i - 1][0], y + s[i - 1][1], 0.1), p(x + s[i][0], y + s[i][1], 0.1), 0.14, 0.18, t, { ends: false });
      kit.bar(p, x - 0.08, x + 0.08, y + tall + 0.55, y + tall + 1.1, 0.12, t);
      kit.bar(p, x - 0.22, x + 0.22, y + tall + 0.78, y + tall + 0.9, 0.12, t);
    });
  };
  for (const [g, h, z] of [[[-8.85, 16.4], [-8.85, -1.2], 0], [[9.45, -1.2], [9.45, 16.4], 1]]) {
    const w = 17.6, m = w / 2, p = kit.onWall(g, h);
    pointed(g, h, { x: m, y: 3.7, w: 3.3, h: 9.3, lights: 4, spring: 6.1, rings: [[-0.85, 6.95, 0.46], [0.85, 6.95, 0.46], [-0.5, 8.0, 0.42], [0.5, 8.0, 0.42], [0, 8.75, 0.32]] });
    for (const x of [m - 4.25, m + 4.25]) pointed(g, h, { x, y: 3.8, w: 2.35, h: 6, lights: 3, spring: 4.4, rings: [[0, 5.35, 0.36]] });
    belt(g, h, 10.35, 1.2, m - 2.3); belt(g, h, 10.35, m + 2.3, w - 1.2); belt(g, h, 16.2, m - 2.9, m + 2.9); belt(g, h, 0.4);
    opening(kit, g, h, { x: m, y: 17, w: 1.3, h: 1.3, head: "round", trim, ring: 0.14, bars: [1, 1], lit: 0, sash: trim, sill: false });
    kit.fine(() => { for (let k = 0; k < 7; k++) { const v = -0.5 + k * 0.17, o = Math.sqrt(0.42 - v * v); kit.bar(p, m - o, m + o, 17.65 + v, 17.73 + v, 0.08, t, { ends: false }); } });
    for (const x of [2.4, 5.4, 8.3, 11.2, 14.2]) opening(kit, g, h, { x, y: -2.3, w: 1.2, h: 1.5, trim, bars: [2, 2], lit: 0.4 });
    kit.finial([g[0] + (z ? 0.4 : -0.4), 7.6], apex - 0.15, 0.9, trim);
  }
  // The low wall between tower and cross gable, and the hall behind.
  for (const [g, h] of [[[-8.1, -1.2], [-8.1, -9.1]], [[8.3, -12.4], [8.3, -1.2]], [[8.3, 16.4], [8.3, 21.5]], [[-8.1, 21.5], [-8.1, 16.4]]]) {
    const w = Math.hypot(h[0] - g[0], h[1] - g[1]), p = kit.onWall(g, h);
    // By the tower three windows of two lights under a ring, behind the cross gable one alone.
    for (const x of w > 6 ? (w > 9 ? [2.2, 5.6, 9] : [1.48, 3.98, 6.45]) : [w / 2]) {
      const low = w < 6, y = low ? 2.1 : 5.4, tall = low ? 4.9 : 2.95;
      opening(kit, g, h, { x, y, w: 1.5, h: tall, head: "round", trim, ring: 0.2, bars: low ? [2, 2] : [1, 1], sides: 7, lit: 0.3 });
      kit.fine(() => {
        if (!low) { kit.bar(p, x - 0.07, x + 0.07, y, y + 1.9, 0.1, t, { ends: false }); ring(p, x, y + 2.35, 0.36); }
        for (let i = 0; i < 8; i++) { const q = (e) => p(x + 1.12 * Math.cos(e), y + tall - 0.75 + 1.12 * Math.sin(e), 0.1); kit.beam(q((i * Math.PI) / 8), q(((i + 1) * Math.PI) / 8), 0.1, 0.16, t, { ends: false }); }
      });
    }
    belt(g, h, w < 6 ? 0.4 : 5.05);
  }
  for (const x of [3, 6.4, 10, 13.4]) opening(kit, [8.3, end], [-8.1, end], { x, y: 1.2, w: 1.1, h: 2.2, trim, bars: [2, 2], lit: 0.3 });
  kit.chimney([7.3, 14.2], -5, 20.6, { wide: 0.9, deep: 0.9 });
});

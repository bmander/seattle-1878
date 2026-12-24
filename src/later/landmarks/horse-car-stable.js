// The stable of the Seattle Street Railway at Second and Pike, home of the horse cars from
// 1884 to 1889.
//
// Measured: the plan, off the Sanborn map of 1888, a metre narrower as CI has the west wall. The front follows photograph CJ of the
// walk, which has two cars before it: a broad gable of dark boards with a short tower for
// air on the ridge, a wagon door right of the middle and three windows above. The height of
// the walls is read from that picture and CI, that of the ridge from CI, CK, CO and CP together. The
// roof is pale in CK, where it is new. CI and CJ see the west wall from both ends, and put its
// six small windows and the door at the front at the same places. The two chimneys and the three
// louvred ventilators, a large one between two small ones, are in CJ. The wall is of bare new
// boards, bright in CI, CK, CO and CP and dark only where it lies in the shade. The back and the
// east side are guesses.
import { register } from "./index.js";
import { opening } from "./church-parts.js";
import { corners, onto } from "./public-parts.js";

register("horse-car-stable", (kit, record, plan) => {
  const w = 7.6, d = 11.75, high = 4.4, rise = 5, rect = [-w, -d, w, d], [a, b, c, e] = corners(rect);
  const wood = { on: "clapboard", paint: "tan", trim: "tan", storeys: 1, first: high, foot: "boards", corners: true, lit: 0.15 };
  kit.wall(a, b, high, kit.facade({ ...wood, bays: 0 }), { gable: rise });
  kit.wall(b, c, high, kit.facade({ ...wood, bays: 5, window: "sash" }));
  kit.wall(c, e, high, kit.facade({ ...wood, bays: 0 }), { gable: rise });
  kit.wall(e, a, high, kit.facade({ ...wood, bays: 0 }));
  // Seen from the street, metres run from the back to the front.
  for (const v of [10.8, 7.7, 4.4, 1, -2.3, -5.6]) opening(kit, e, a, { x: d - v, y: 1.95, w: 0.42, h: 1.05, trim: "tan", ring: 0.09, bars: [1, 2], lit: 0.1 });
  opening(kit, e, a, { x: d + 10.1, y: 0.05, w: 0.95, h: 2.55, trim: "tan", ring: 0.1, bars: [2, 4], lit: 0.1 });
  kit.gable(rect, high, rise, { along: "v", over: 0.35, skin: "roof/weathered", trim: "tan" });
  for (const [u, v, low, top] of [[-6.9, -7.1, high + 0.3, 6], [-0.1, -9.5, high + rise - 0.6, high + rise + 1.3]]) {
    kit.chimney([u, v], low, top, { wide: 0.6, deep: 0.6, skin: "brick/brick" });
    kit.fine(() => kit.box([u - 0.36, v - 0.36, top - 0.45], [u + 0.36, v + 0.36, top - 0.15], "brick/brick", { under: true }));
  }
  // Ventilators along the ridge: louvres between light corner boards under a small gable.
  for (const [v, wide, tall] of [[-6.4, 0.7, 0.55], [1.5, 1.25, 0.95], [9.7, 0.7, 0.55]]) {
    const s = wide / 2, z = high + rise, t = "plain/cream", R = [-s, v - s, s, v + s], up = wide * 0.42;
    kit.box([-s, v - s, z - s * 0.7], [s, v + s, z + tall], "boards/weathered");
    const [f, r, g, l] = corners(R).map((q) => [...q, z + tall]), tip = (q) => [0, q, z + tall + up];
    kit.plane([f, r, tip(v - s)], "boards/weathered");
    kit.plane([g, l, tip(v + s)], "boards/weathered");
    kit.gable(R, z + tall, up, { along: "v", over: 0.16, skin: "roof/shingle", trim: "cream", deep: 0.08 });
    kit.fine(() => {
      for (const q of corners(R)) kit.post(q, z - s * 0.6, z + tall, 0.09, t);
      for (const [q, k] of corners(R).map((q, i, all) => [q, all[(i + 1) % 4]])) {
        const face = onto(kit, q, k), n = Math.round(tall / 0.14);
        kit.bar(face, 0, wide, z + 0.02, z + 0.12, 0.06, t);
        for (let i = 1; i < n; i++) kit.bar(face, 0.05, wide - 0.05, z + 0.1 + (i * (tall - 0.1)) / n, z + 0.15 + (i * (tall - 0.1)) / n, 0.04, "plain/weathered");
      }
      for (const e of [-1, 1]) kit.cylinder([0, v + e * (s + 0.12)], z + tall + up, z + tall + up + 0.45, 0.035, 0.01, { sides: 5, skin: t });
    });
  }
  const p = onto(kit, a, b), dark = "plain/black";
  // The wagon door stands open, its leaf pushed to the left.
  kit.bar(p, w + 1.7, w + 5.1, -0.1, 3.3, 0.03, dark);
  kit.fine(() => {
    kit.bar(p, w - 1.8, w + 1.7, -0.1, 3.35, 0.12, "boards/tan");
    kit.bar(p, w - 1.9, w + 5.3, 3.35, 3.5, 0.16, "plain/tan");
    kit.beam(p(w - 1.6, 0.1, 0.16), p(w + 1.5, 3.2, 0.16), 0.05, 0.14, "plain/tan");
    for (const x of [w - 3.4, w + 0.1, w + 3.6]) {
      kit.bar(p, x - 0.62, x + 0.62, 4.55, 6.35, 0.05, "plain/tan");
      for (const s of [-1, 1]) for (const y of [4.7, 5.5]) kit.bar(p, x + s * 0.27 - 0.23, x + s * 0.27 + 0.23, y, y + 0.7, 0.08, "glass/slate");
      kit.bar(p, x - 0.7, x + 0.7, 4.45, 4.55, 0.1, "plain/tan");
    }
    kit.cylinder([0, -d], high + rise, high + rise + 0.9, 0.05, 0.01, { sides: 5, skin: "plain/tan" });
  });
});

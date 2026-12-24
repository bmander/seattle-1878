// The stable of the Seattle Street Railway at Second and Pike, home of the horse cars from
// 1884 to 1889.
//
// Measured: the plan, off the Sanborn map of 1888. The front follows photograph CJ of the
// walk, which has two cars before it: a broad gable of dark boards with a short tower for
// air on the ridge, a wagon door right of the middle and three windows above. The height of
// the walls is read from that picture, that of the ridge from CI, CK, CO and CP together. The
// roof is pale in CK, where it is new. The back and the east side are guesses.
import { register } from "./index.js";
import { corners, onto } from "./public-parts.js";

register("horse-car-stable", (kit, record, plan) => {
  const w = 16.5 / 2, d = 23.5 / 2, high = 3.9, rise = 5.5, rect = [-w, -d, w, d], [a, b, c, e] = corners(rect);
  const wood = { on: "clapboard", paint: "brown", trim: "brown", storeys: 1, first: high, foot: "boards", corners: true, lit: 0.15 };
  kit.wall(a, b, high, kit.facade({ ...wood, bays: 0 }), { gable: rise });
  kit.wall(b, c, high, kit.facade({ ...wood, bays: 5, window: "sash" }));
  kit.wall(c, e, high, kit.facade({ ...wood, bays: 0 }), { gable: rise });
  kit.wall(e, a, high, kit.facade({ ...wood, bays: 6, window: "sash" }));
  kit.gable(rect, high, rise, { along: "v", over: 0.45, skin: "roof/weathered", trim: "brown" });
  kit.chimney([-w + 2.2, -d + 4.5], high + 0.6, high + 2.7, { wide: 0.6, deep: 0.6, skin: "brick/brick" });
  kit.chimney([-0.5, -d + 1.4], high + rise - 0.6, high + rise + 1.3, { wide: 0.6, deep: 0.6, skin: "brick/brick" });
  // Ventilators along the ridge.
  for (const v of [-d + 7, -d + 13, -d + 19]) {
    const s = 0.55, z = high + rise - 0.4;
    kit.box([-s, v - s, z], [s, v + s, z + 1.1], "boards/brown");
    kit.pyramid([0, v], 2 * s, z + 1.1, 0.6, { over: 0.2, skin: "roof/shingle", trim: "brown" });
  }
  const p = onto(kit, a, b), dark = "plain/black";
  // The wagon door stands open, its leaf pushed to the left.
  kit.bar(p, w + 1.7, w + 5.1, -0.1, 3.3, 0.03, dark);
  kit.fine(() => {
    kit.bar(p, w - 1.8, w + 1.7, -0.1, 3.35, 0.12, "boards/brown");
    kit.bar(p, w - 1.9, w + 5.3, 3.35, 3.5, 0.16, "plain/brown");
    kit.beam(p(w - 1.6, 0.1, 0.16), p(w + 1.5, 3.2, 0.16), 0.05, 0.14, "plain/brown");
    for (const x of [w - 3.4, w + 0.1, w + 3.6]) {
      kit.bar(p, x - 0.62, x + 0.62, 4.55, 6.35, 0.05, "plain/brown");
      for (const s of [-1, 1]) for (const y of [4.7, 5.5]) kit.bar(p, x + s * 0.27 - 0.23, x + s * 0.27 + 0.23, y, y + 0.7, 0.08, "glass/slate");
      kit.bar(p, x - 0.7, x + 0.7, 4.45, 4.55, 0.1, "plain/brown");
    }
    kit.cylinder([0, -d], high + rise, high + rise + 0.9, 0.05, 0.01, { sides: 5, skin: "plain/brown" });
  });
});

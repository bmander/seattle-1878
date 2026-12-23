// Hotel Snoqualmie, at the south west corner of Third
// and Pike. Three storeys of wood over shops, built between April 1888 and 1890.
//
// Measured: plan, shops and the round turret on the corner, off the Sanborn map of 1893.
// The Pike Street front follows a photograph of about 1902, the white west wall with its
// lettering and the roof line one by Warner of about 1891. The top of the turret and the
// side to Third are guesses.
import { register } from "./index.js";
import { corners, volume } from "./public-parts.js";

register("hotel-snoqualmie", (kit) => {
  const first = 4.5, top = first + 2 * 3.55, rect = [-18.7, -11.5, 18.7, 11.6], trim = "brown", paint = "tan";
  const side = kit.facade({ on: "clapboard", paint, trim, storeys: 3, first, window: "pair", lit: 0.35, belts: true });
  volume(kit, rect, 0, top, {
    front: { ...side, bays: 9, ground: "shop" }, left: { ...side, bays: 5 },
    right: { ...side, on: "clapboard", paint: "white", window: "sash", every: 3.8, belts: false, corners: true }, back: { ...side, window: "sash", every: 4.6, belts: false },
  }, { roof: "flat" });
  const path = corners(rect), [a, b, c, d] = path;
  kit.parapet(path, top, 0.9, { ...side, bays: 0 }, { cap: trim });
  kit.cornice([d, a, b], top - 0.35, { high: 1.15, out: 0.65, skin: trim, style: "bracket", every: 1.05, closed: false });
  kit.fine(() => {
    // Painted on the west wall, under the roof.
    kit.letters("HOTEL SNOQUALMIE", [b[0], -10.5], [b[0], 10.5], top - 0.6, 1.3, { ink: "black", out: 0.06 });
    kit.sign("SNOQUALMIE HOTEL", [0.5, a[1]], [9.6, a[1]], first - 0.55, 0.5, { ink: "white", board: "black", out: 0.3 });
    kit.sign("DRUGS", [-17, a[1]], [-13, a[1]], first - 0.55, 0.5, { ink: "white", board: "black", out: 0.3 });
    kit.sign("RESTAURANT", [12, a[1]], [18, a[1]], first - 0.55, 0.5, { ink: "white", board: "black", out: 0.3 });
    // Awnings over some of the shops.
    const p = kit.onWall(a, b);
    for (const [x0, x1] of [[2.2, 8], [9.6, 14], [28.6, 36]]) {
      kit.quad(p(x0, 2.5, 1.9), p(x1, 2.5, 1.9), p(x1, 3.7, 0.1), p(x0, 3.7, 0.1), "canvas/canvas");
      kit.screen(p(x0, 2.25, 1.9), p(x1, 2.25, 1.9), 0.26, "fringe", "canvas");
      for (const x of [x0, x1]) kit.beam(p(x, 2.5, 1.9), p(x, 2.5, 0.05), 0.04, 0.04, "plain/iron", { ends: false });
    }
  });
  // The turret hangs over the corner from the second floor.
  const at = [a[0], a[1]];
  kit.turret({ at, wide: 3.1, sides: 16, from: first - 0.3, high: top - first + 1.5, facade: { ...side, storeys: 2, first: 3.7, window: "sash", bays: 8 }, roof: "cone", rise: 4, trim, over: 0.4, finial: 1.2, foot: 0 });
  kit.fine(() => kit.lathe(at, [[0.2, first - 1.5], [0.7, first - 1.1], [1.55, first - 0.3]], { sides: 16, skin: trim }));
  // Light shafts, chimneys and the low kitchens at the back.
  for (const u of [-2.3, 10.5]) kit.box([u - 0.6, 1.5, top], [u + 0.6, 11, top + 0.7], "boards/weathered");
  for (const [u, v] of [[-10.6, -2.6], [2.8, -2.8]]) kit.gable([u - 1.7, v - 0.9, u + 1.7, v + 0.9], top + 0.5, 0.8, { along: "u", over: 0.1, skin: "glass/slate", trim: "tin" });
  for (const [u, v] of [[-14, 4], [-6, 8], [6, 4], [15, 8]]) kit.chimney([u, v], top, top + 2.3);
  const low = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", window: "sash", every: 4, lit: 0.2 });
  volume(kit, [-4, 11.6, 18.7, 14.6], 0, 3.2, { all: low, front: null }, { roof: "flat" });
});

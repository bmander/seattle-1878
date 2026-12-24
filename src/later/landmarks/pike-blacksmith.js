// The barn of the blacksmith at Second and Pike, beside the horse car stable, with a large
// horseshoe above its ridge.
//
// Measured: the ridge, the eave and the west gable, in CK and CI. The four posts, the board
// with its lettering and the horseshoe are in CI from the north and in CJ from the south, at
// the same places along the ridge. The door is tall and stands open in CI. The lettering is
// read as HORSESHOEING SHOP, and is hard to make out. The back and the south side are guesses.
import { register } from "./index.js";
import { corners, onto } from "./public-parts.js";

register("pike-blacksmith", (kit, record) => {
  const [wide, deep] = record.size, w = wide / 2, d = deep / 2, { wall: high, rise } = record, rect = [-w, -d, w, d], [a, b, c, e] = corners(rect);
  const wood = kit.facade({ on: "clapboard", paint: "weathered", trim: "cream", storeys: 1, first: high, bays: 0, foot: "boards", corners: true, lit: 0 });
  kit.wall(a, b, high, wood, { gable: rise });
  kit.wall(b, c, high, wood);
  kit.wall(c, e, high, wood, { gable: rise });
  kit.wall(e, a, high, wood);
  kit.gable(rect, high, rise, { along: "v", over: 0.3, ends: [0.12, 0.35], skin: "roof/weathered", trim: "brown" });
  // The doorway is at the north end of the front, its light leaf slid to the south.
  const p = onto(kit, a, b), dark = "plain/black";
  kit.bar(p, 0.35, 2.35, -0.1, 3.35, 0.03, dark);
  kit.bar(p, 2.4, 4.4, -0.1, 3.45, 0.1, "boards/cream");
  kit.fine(() => kit.bar(p, 0.2, 4.5, 3.45, 3.58, 0.14, "plain/brown"));
  // The sign on the ridge: a sill, four posts, the board, and the horseshoe over its middle.
  const top = high + rise, posts = [-2.5, -3.6, -4.8, -5.9], mid = -4.2, light = "plain/white";
  kit.beam([0, -2.2, top + 0.06], [0, -d - 0.3, top + 0.06], 0.16, 0.12, "plain/cream");
  for (const v of posts) kit.beam([0, v, top], [0, v, top + 0.78], 0.12, 0.12, "plain/brown");
  for (const [f, g] of [[[-0.07, -2.05], [-0.07, -6.25]], [[0.07, -6.25], [0.07, -2.05]]]) kit.letters("HORSESHOEING SHOP", f, g, top + 0.72, 0.32, { ink: "black", board: "cream", out: 0.01, font: 1 });
  kit.box([-0.06, -6.25, top + 0.7], [0.06, -2.05, top + 1.05], "plain/cream", { under: true });
  // Its open side is down, the heels a little drawn in.
  const shoe = Array.from({ length: 13 }, (_, i) => { const t = (-0.32 + (1.64 * i) / 12) * Math.PI; return [0, mid + 0.44 * Math.cos(t), top + 1.72 + 0.47 * Math.sin(t)]; });
  for (let i = 1; i < shoe.length; i++) kit.beam(shoe[i - 1], shoe[i], 0.1, 0.17, light);
  for (const s of [-1, 1]) kit.beam([0, mid + 0.24 * s, top + 1.02], [0, mid + 0.24 * s, top + 1.36], 0.1, 0.17, light);
});

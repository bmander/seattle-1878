// The two wooden saloons at the south-west corner of Mill and South Second, as they stood when
// the horse cars came in 1884. They are S144 and S098 of the walk of 1878, four metres farther
// east and higher, where EB has them.
//
// Measured in EB by seattle/fits/fit_first_street_car.py: the corner, the walk at its foot, the eave
// and the ridge of the saloon, its false front, the posters, the arched board and the two signs, and of
// the house beside it the corner, the eave and the ridge. The widths fit the lots of the map
// of 1884. Both fronts on Mill are those of photograph I, from some years before. Guesses: the depth
// of the posters along the wall, the back walls, the colours, and the words that EB leaves unclear.
import { register } from "./index.js";

register("mill-saloons", (kit, record) => {
  const [wide, deep] = record.size, l = -wide / 2, f = -deep / 2, b = deep / 2, r = l + 6.9, h = wide / 2 - 8.85;
  const wood = { on: "clapboard", paint: "weathered", trim: "cream", foot: "boards", corners: true };
  const plain = kit.facade({ ...wood, storeys: 1, bays: 0, window: "none" }), white = "plain/white", dark = "plain/black";

  // The saloon: one floor under a gable, with a false front.
  const eave = 4.05, ridge = 6.2, brow = 6.1;
  kit.wall([l, b], [l, f], eave, plain);
  kit.wall([r, f], [r, b], eave, plain);
  kit.wall([r, b], [l, b], eave, plain, { gable: ridge - eave });
  kit.gable([l, f + 0.12, r, b], eave, ridge - eave, { along: "v", over: 0.22, ends: [0, 0.25], skin: "roof/shingle", trim: "weathered" });
  kit.wall([l, f], [r, f], brow, kit.facade({ ...wood, storeys: 2, first: 3.7, bays: 3, ground: "shop", door: 1, window: "none", top: "none", lit: 0.5 }));
  kit.wall([r, f + 0.12], [l, f + 0.12], brow, plain, { foot: 3, relief: false });
  kit.box([l, f, brow - 0.02], [r, f + 0.12, brow + 0.02], "plain/weathered");
  kit.box([l - 0.05, f - 0.5, brow + 0.22], [r + 0.05, f + 0.14, brow + 0.62], "plain/weathered", { under: true });
  kit.box([l, f - 0.28, brow], [r, f + 0.12, brow + 0.22], "plain/weathered", { under: true });
  kit.fine(() => {
    const p = kit.onWall([l, b], [l, f]), at = (south) => deep - south;
    const patch = (s0, s1, z0, z1, out, skin) => kit.bar(p, at(s1), at(s0), z0, z1, out, skin);
    // Posters on a frame of boards that is left of an older window.
    patch(0.16, 5.4, 2.97, 3.12, 0.08, "plain/weathered");
    patch(0.16, 0.42, 2.3, 2.95, 0.04, white);
    patch(0.62, 5.4, 1.45, 2.95, 0.04, white);
    for (const s of [1.62, 2.75, 3.9]) patch(s - 0.02, s + 0.02, 1.45, 2.95, 0.05, "plain/weathered");
    for (const s of [2.1, 3.3, 4.5]) for (const z of [1.62, 1.9]) patch(s - 0.35, s + 0.35, z, z + 0.08, 0.05, dark);
    // A doorway with an arched head, boarded up and pasted over.
    const mid = 1.3, half = 0.56, head = Array.from({ length: 9 }, (_, k) => p(at(mid) + half * Math.cos((k * Math.PI) / 8), 2.05 + 0.25 * Math.sin((k * Math.PI) / 8), 0.07));
    kit.plane([p(at(mid) - half, 0, 0.07), p(at(mid) + half, 0, 0.07), ...head], "plain/cream");
    for (const s of [mid - half, mid + half]) patch(s - 0.035, s + 0.035, 0, 2.06, 0.1, dark);
    patch(mid - half, mid + half, 1.98, 2.03, 0.1, dark);
    for (const [s0, s1, z] of [[0.95, 1.65, 1.72], [0.85, 1.3, 1.05], [1.0, 1.7, 0.5]]) patch(s0, s1, z, z + 0.16, 0.08, "plain/weathered");
    patch(1.35, 1.7, 0.95, 1.35, 0.08, white);
    // The board of the beer hall, black with a round head.
    const m = 0.31, w = 0.3, top = Array.from({ length: 9 }, (_, k) => p(at(m) + w * Math.cos((k * Math.PI) / 8), 2.14 + 0.2 * Math.sin((k * Math.PI) / 8), 0.12));
    kit.plane([p(at(m) - w, 1.4, 0.12), p(at(m) + w, 1.4, 0.12), ...top], dark);
    const line = (text, z, high) => kit.letters(text, [l, f + m + w - 0.03], [l, f + m - w + 0.03], z, high, { ink: "cream", board: "black", out: 0.13 });
    line("BEER HALL", 1.92, 0.17);
    line("WINES LIQUORS", 1.76, 0.1);
    line("CIGARS", 1.55, 0.12);
    // The brewer's sign that hangs out over Mill Street.
    const u = l + 0.35;
    kit.box([u - 0.02, f - 0.66, 2.7], [u + 0.02, f - 0.08, 3.55], dark, { under: true });
    // The figure that sits on it with one arm raised.
    const bone = (v0, z0, v1, z1, thick, skin) => kit.beam([u, f - v0, z0], [u, f - v1, z1], thick, thick, skin);
    bone(0.32, 3.62, 0.26, 4.1, 0.2, "plain/cream");
    bone(0.32, 3.6, 0.52, 3.55, 0.12, "plain/cream");
    bone(0.52, 3.55, 0.42, 3.25, 0.1, "plain/cream");
    bone(0.3, 4.02, 0.5, 4.05, 0.08, "plain/cream");
    bone(0.5, 4.05, 0.5, 4.32, 0.08, "plain/cream");
    bone(0.24, 4.14, 0.23, 4.36, 0.17, "plain/tan");
    bone(0.23, 4.36, 0.22, 4.44, 0.2, dark);
    kit.letters("SLORAH'S", [u - 0.03, f - 0.12], [u - 0.03, f - 0.62], 2.98, 0.16, { ink: "cream", board: "black", out: 0.01 });
    kit.letters("BEER", [u - 0.03, f - 0.12], [u - 0.03, f - 0.5], 2.78, 0.16, { ink: "cream", board: "black", out: 0.01 });
    kit.beam([u, f, 3.6], [u, f - 0.66, 3.6], 0.04, 0.04, "plain/iron");
  });

  // The house beside it, two floors with the gable to Mill Street.
  const high = 8.05, rise = 3.1, o = wide / 2, house = kit.facade({ ...wood, storeys: 2, first: 4.1, bays: 3, ground: "shop", door: 1, window: "sash", lit: 0.4 });
  kit.wall([h, f], [o, f], high, house, { gable: rise });
  kit.wall([o, f], [o, b], high, kit.facade({ ...house, ground: "same", bays: 2 }));
  kit.wall([o, b], [h, b], high, kit.facade({ ...house, ground: "door" }), { gable: rise });
  kit.wall([h, b], [h, f], high, plain);
  kit.gable([h, f, o, b], high, rise, { along: "v", over: 0.4, ends: [0.5, 0.4], skin: "roof/shingle", trim: "weathered" });
  for (const v of [f + 4.55, b - 4]) kit.chimney([(h + o) / 2 - 0.5, v], high + 2, high + rise + 0.75, { wide: 0.6, deep: 0.6 });
});

// A big wooden school in the Queen Anne style, as the district built several of them
// between 1889 and 1892: two high floors over a basement of brick, a middle that comes
// forward under a gable, corner pavilions with roofs of their own, an arched porch, and
// a belfry on the ridge. A worked example, not the picture of one certain school.
import { register } from "./index.js";
import { corners } from "../build.js";
import { mass } from "../mass.js";

register("queen-anne-school", (kit, record, plan) => {
  const { w, d } = plan.q, trim = record.trim ?? "cream", paint = record.paint ?? "sage", roof = "roof/shingle";
  const first = 4.3, high = 8.7, white = "plain/" + trim;
  const wall = kit.facade({ on: "clapboard", paint, trim, window: "schoolpair", storeys: 2, first, corners: true, belts: true, shingled: true, foot: "basement", lit: 0.2 });
  const every = (s) => Math.max(1, Math.round(s.long / 3.6));

  // Masses that meet: body() leaves out the walls that another one hides, and lets the
  // roofs run into each other. The front of the building is at v = -d / 2.
  const pavilion = w * 0.2, step = 1.6, front = -d / 2 + step;
  const part = (m) => mass({ high, storeys: 2, first, skin: roof, trim, over: 0.6, ...m });
  const blocks = [
    part({ at: [0, step / 2], size: [w, d - step], roof: "hip", rise: 6.2, deck: 0.3 }),
    part({ at: [0, front], size: [w * 0.27, 2 * step], roof: "gable", ridge: "in", rise: w * 0.13 }),
    ...[-1, 1].map((s) => part({ at: [s * (w / 2 - pavilion / 2), front + 0.2], size: [pavilion, 2 * step], roof: "gable", ridge: "in", rise: pavilion * 0.55 })),
  ];
  kit.body(blocks, { dress: ({ mass: m, side, long }) => {
    const f = { ...wall, bays: long < 2.4 ? 0 : every({ long }) };
    if (m === blocks[0]) return f;
    if (side !== "front") return { ...f, bays: 0 };
    return m === blocks[1] ? { ...f, bays: 3, window: "school", top: "round", attic: 3, scales: true, ground: "door", door: 1 } : { ...f, bays: 1, window: "triple", attic: 2, scales: true };
  } });

  // Sunbursts in the gables of the front: thin boards that spread from the middle.
  kit.fine(() => {
    for (const m of blocks.slice(1)) {
      const wide = m.r - m.l, p = kit.onWall([m.l, m.f], [m.r, m.f], high), rise = m.rise;
      for (let i = 1; i < 8; i++) {
        const a = (i * Math.PI) / 8, r = rise * 0.3, x = wide / 2 + Math.cos(a) * r, y = rise * 0.62 + Math.sin(a) * r * 0.75;
        kit.beam(p(wide / 2, rise * 0.62, 0.04), p(x, y, 0.04), 0.07, 0.05, white, { ends: false });
      }
      kit.bar(p, 0, wide, -0.05, 0.22, 0.14, white);
    }
  });

  // The porch: posts, a wide arch on the front and one on each side, a gable over it.
  const deep = 3.2, half = w * 0.105, y0 = blocks[1].f, y1 = y0 - deep, tall = 3.4;
  kit.solid(-half, y1, half, y0);
  const skirt = kit.facade({ on: "plain", paint: trim, trim, foot: "lattice" });
  kit.walls([[-half, y0], [-half, y1], [half, y1], [half, y0]], 0.02, skirt, { open: true });
  kit.box([-half, y1, -0.1], [half, y0, 0], "deck/plank");
  kit.gable([-half, y1, half, y0], tall, 1.7, { along: "v", ends: [0.4, 0], skin: roof, trim });
  kit.plane([[-half, y1, tall], [half, y1, tall], [0, y1, tall + 1.7]], "scales/" + paint);
  for (const s of [-1, 1]) for (const y of [y1 + 0.2, y0 - 0.2]) kit.post([s * (half - 0.2), y], 0, tall, 0.34, trim);
  kit.fine(() => {
    for (const s of [-1, 1]) kit.post([s * half * 0.52, y1 + 0.2], 0, tall, 0.26, trim);
    const a = [-half, y1], b = [half, y1];
    kit.box([-half, y1, tall - 0.35], [half, y1 + 0.3, tall], white, { under: true });
    kit.arch(a, b, { at: half, foot: 0, wide: half * 0.9, high: tall - 0.15, thick: 0.22, out: 0.06, skin: white, sides: 10 });
    for (const s of [-1, 1]) {
      kit.box([s * half - (s > 0 ? 0.3 : 0), y1, tall - 0.35], [s * half + (s > 0 ? 0 : 0.3), y0, tall], white, { under: true });
      kit.rail([s * (half - 0.15), y1 + 0.2], [s * (half - 0.15), y0], 0, { skin: trim, pattern: "spindles" });
      kit.rail([s * half * 0.52, y1 + 0.2], [s * half * 0.95, y1 + 0.2], 0, { skin: trim, pattern: "spindles" });
    }
    kit.letters("PUBLIC SCHOOL", [-half * 0.7, y1 - 0.01], [half * 0.7, y1 - 0.01], tall + 0.18, 0.42, { board: trim, ink: "black" });
  });
  kit.steps([0, y1], [0, -1], { wide: half, skin: "plank", rails: trim });

  // The belfry on the deck of the roof: a shingled drum, an open lantern, a tall roof.
  const wide = 4.2, up = high + 6.2 * 0.7, at = [0, 0];
  kit.walls(corners([-wide / 2, -wide / 2, wide / 2, wide / 2]), 2.6, kit.facade({ on: "scales", paint, trim, corners: true }), { from: up - 0.4, foot: -0.6 });
  kit.band(corners([-wide / 2, -wide / 2, wide / 2, wide / 2]), up + 2.1, up + 2.45, 0.3, white);
  kit.belfry({ at, wide: wide * 0.88, from: up + 2.3, high: 3.6, skin: trim, roof: "spire", rise: 7.2, roofing: roof, posts: 3, finial: 2 });
  kit.fine(() => {
    for (const x of [-1, 1]) for (const y of [-1, 1]) kit.spire([x * wide * 0.44, y * wide * 0.44], 0.24, up + 5.9, 1.7, { sides: 4, over: 0.06, bell: 0, finial: 0.4, trim });
  });
  for (const [x, y] of [[-w * 0.3, 0.12 * d], [w * 0.3, 0.12 * d], [-w * 0.18, d * 0.36], [w * 0.18, d * 0.36]]) kit.chimney([x, y], high + 1, high + 8.3, { wide: 0.9, deep: 1.2 });
  // Stairs to the doors at the back.
  kit.steps([0, d / 2], [0, 1], { wide: 2, skin: "plank" });
});

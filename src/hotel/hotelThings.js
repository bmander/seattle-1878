import { plate } from "../machinery/workshop.js";
import { chance } from "../power/powerWalls.js";
import { fire, lanterns, things } from "./hotelPlan.js";
import { cos, lining, sin, toned } from "./hotelWood.js";
// What stands about in the empty house: the lanterns of the watchman, his fire, a chair, and
// what the joiners left behind. All of it is a guess, and so is where it stands.
export function lantern(b, [x, y, z]) {
  b.turned("tin", [x, y, z - 0.12], [x, y, z - 0.03], [[0, 0.075], [0.5, 0.078], [0.6, 0.045], [1, 0.05]], 14, 1);
  b.turned("lit", [x, y, z - 0.025], [x, y, z + 0.045], [[0, 0.008], [0.35, 0.016], [1, 0.002]], 8);
  b.turned("tin", [x, y, z + 0.1], [x, y, z + 0.17], [[0, 0.05], [0.4, 0.045], [0.5, 0.03], [1, 0.034]], 14, 1);
  for (const s of [-1, 1]) b.pipe("tin", [[x + s * 0.068, y, z - 0.08], [x + s * 0.075, y, z + 0.04], [x + s * 0.04, y, z + 0.12]], 0.005, { n: 5 });
  b.pipe("tin", [[x - 0.07, y, z + 0.06], [x - 0.07, y, z + 0.24], [x + 0.07, y, z + 0.24], [x + 0.07, y, z + 0.06]], 0.003, { n: 4, bend: 0.05 });
}
export function buildThings(kit) {
  const b = lining(), { group } = kit;
  for (const [x, y, z, , hung] of lanterns) {
    lantern(b, [x, y, z]);
    if (hung) b.pipe("iron", [[x, y, z + 0.24], [x, y, z + 0.3], [x, hung, z + 0.32]], 0.006, { n: 5 });
  }
  // Logs and embers.
  const [fx, fy] = fire;
  for (const [dx, dy, z, turn] of [[0, 0.28, 0.1, 0.1], [0.05, 0.44, 0.11, -0.12], [-0.03, 0.36, 0.23, 0.05]]) b.rod("char", [fx + dx - 0.33 * cos(turn), fy + dy - 0.33 * sin(turn), z], [fx + dx + 0.33 * cos(turn), fy + dy + 0.33 * sin(turn), z + 0.02], 0.065, 0.055, 9);
  for (const s of [-0.24, 0.24]) b.box("iron", [fx + s - 0.015, fx + s + 0.015], [fy + 0.12, fy + 0.6], [0.02, 0.06]);
  // Two trestles with boards on them.
  const [tx, ty] = things.bench;
  for (const s of [-1, 1]) {
    const x = tx + s * 0.85;
    b.box("fir", [x - 0.04, x + 0.04], [ty - 0.45, ty + 0.45], [0.62, 0.7]);
    for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.rod("fir", [x + u * 0.16, ty + v * 0.42, 0], [x + u * 0.03, ty + v * 0.33, 0.64], 0.03, 0.03, 4);
  }
  for (let i = 0; i < 4; i++) toned(b, 0.85 + 0.3 * chance(i, 7), () => b.box("fir", [tx - 1.5 + 0.2 * chance(i), tx + 1.45 + 0.2 * chance(i, 2)], [ty - 0.42 + i * 0.21, ty - 0.225 + i * 0.21], [0.7, 0.728]));
  b.box("walnut", [tx - 0.3, tx - 0.06], [ty - 0.1, ty - 0.03], [0.728, 0.79]);
  // Mouldings that were never put up.
  const [px, py] = things.stack;
  for (let i = 0; i < 9; i++) toned(b, 0.8 + 0.35 * chance(i, 3), () => b.box("oak", [px - 1.9 + 0.35 * chance(i, 5), px + 1.7 + 0.35 * chance(i, 9)], [py - 0.27 + (i % 3) * 0.17, py - 0.12 + (i % 3) * 0.17], [0.04 + ((i / 3) | 0) * 0.055, 0.09 + ((i / 3) | 0) * 0.055]));
  for (const s of [-1.2, 1.2]) b.box("board", [px + s - 0.05, px + s + 0.05], [py - 0.3, py + 0.27], [0, 0.04]);
  // The chair by the fire.
  const [cx, cy] = things.chair;
  toned(b, 0.8, () => {
    b.block("ash", [cx - 0.21, cx + 0.21], [cy - 0.2, cy + 0.2], [0.43, 0.46], 0.012);
    for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.rod("ash", [cx + u * 0.22, cy + v * 0.21, 0], [cx + u * 0.17, cy + v * 0.16, 0.44], 0.015, 0.02, 7);
    for (const z of [0.2, 0.3]) for (const v of [-1, 1]) b.rod("ash", [cx - 0.19, cy + v * 0.18, z], [cx + 0.19, cy + v * 0.18, z], 0.01, 0.01, 6);
    for (let i = 0; i < 6; i++) b.rod("ash", [cx - 0.19, cy - 0.16 + i * 0.064, 0.45], [cx - 0.31, cy - 0.18 + i * 0.072, 0.92], 0.009, 0.008, 6);
    b.block("ash", [cx - 0.335, cx - 0.3], [cy - 0.23, cy + 0.23], [0.86, 0.98], 0.012);
  });
  kit.add(b, "Things");
  // The flames, as sheets that flicker.
  const flames = [[0, 0.36, 0.62, 0.34], [-0.16, 0.3, 0.3, 0.24], [0.17, 0.42, 0.34, 0.26]].map(([x, y, wide, high]) => {
    const mesh = plate(kit.flame, [fx + x, fy + y, 0.16 + high / 2], [1, 0, 0], [0, 0, 1], wide, high);
    mesh.name = "Flames";
    group.add(mesh);
    return mesh;
  });
  return { show: (time) => { kit.flame.uniforms.time.value = time % 1000; }, flames };
}

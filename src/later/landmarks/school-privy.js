// One of the two sheds at the east edge of the yard of the first Central School, probably
// its privies. CL shows both from the south east and CE the southern one from the south.
//
// Measured in CL and CE: the plan, the eave, the ridge, the shaft, the screens and the two
// openings in the south end. Guessed: the west side and the north end, the doors, the gaps
// in the screens.
import { register } from "./index.js";

const W = 2.1, D = 2.95, END = 4.75; // half the shed, east and north, and as far as the screens
const EAVE = 4.2, RISE = 1.1, SCREEN = 2.75, TOP = 8.7;
const white = "plain/white";

register("school-privy", (kit) => {
  const wall = kit.facade({ on: "clapboard", paint: "white", trim: "white", bays: 0, corners: true, foot: "wall" });
  kit.walls([[-W, -D], [W, -D], [W, D], [-W, D]], EAVE, wall);
  kit.hip([-W, -D, W, D], EAVE, RISE, { over: 0.45, skin: "roof/shingle", trim: "white" });
  // The shaft that carried off the air.
  kit.box([-0.36, -0.36, EAVE + 0.5], [0.36, 0.36, TOP], white);
  kit.box([-0.46, -0.46, TOP], [0.46, 0.46, TOP + 0.12], white, { under: true });
  for (const g of [-1, 1]) {
    // Boards round each end, open at the west by the wall.
    const y = (v) => [Math.min(g * D, g * v), Math.max(g * D, g * v)], out = [Math.min(g * END, g * (END - 0.08)), Math.max(g * END, g * (END - 0.08))];
    const low = Math.min(...[-W, W].flatMap((u) => [D, END].map((v) => kit.ground(u, g * v)))) - 0.15;
    kit.box([-W, out[0], low], [W, out[1], SCREEN], "boards/white");
    kit.box([W - 0.08, y(END)[0], low], [W, y(END)[1], SCREEN], "boards/white");
    const gap = [Math.min(g * (D + 0.9), g * END), Math.max(g * (D + 0.9), g * END)];
    kit.box([-W, gap[0], low], [-W + 0.08, gap[1], SCREEN], "boards/white");
    // Two openings above the screen, and the door behind it.
    const p = g < 0 ? kit.onWall([-W, -D], [W, -D]) : kit.onWall([W, D], [-W, D]);
    for (const u of [0.95, 3.25]) kit.bar(p, u - 0.28, u + 0.28, 2.95, 3.5, 0.03, "plain/black", { ends: false, top: false, under: false });
    kit.fine(() => {
      for (const u of [0.95, 3.25]) for (const z of [2.87, 3.5]) kit.bar(p, u - 0.36, u + 0.36, z, z + 0.08, 0.06, white);
      kit.bar(p, 1.65, 2.55, 0, 2.1, 0.05, "plain/brown");
    });
  }
});

// The tents of business that stood on and beside the burnt blocks from June 1889 on, and a
// row of wooden sheds of the same summer.
//
// One model for all. The record gives the size, the roof (gable, hip or lean) and the words
// on the sign: lines are parted by " / ". Photographs of July 1889 show white canvas over a
// frame of scantling, board walls to the waist or the shoulder, a floor of plank on blocks,
// signs of cloth or board over the way in, flags and stove pipes. The sizes, and which tent
// had which walls, are guesses, taken by chance from the id of the record.
import { register } from "./index.js";

const canvas = "plain/white", edge = "plain/cream", raw = "boards/tan", frame = "plain/plank";

register("tent", (kit, record, plan) => {
  const { w, d } = plan.q, u = w / 2, v = d / 2, roof = record.roof ?? "gable";
  if (roof === "lean") return sheds(kit, record, u, v);
  const wall = 2.5 + kit.rand() * 0.5, board = kit.rand() < 0.6 ? 1.05 : 0, rise = Math.min(4.2, w * (0.36 + kit.rand() * 0.08));
  const lines = (record.sign ?? "").split(" / ").filter(Boolean), sag = 0.12, over = 0.35, open = Math.min(3.2, w * 0.42);
  

  // The floor of plank and the posts it stands on where the ground falls away.
  kit.box([-u - 0.15, -v - 1.3, -0.16], [u + 0.15, v + 0.1, 0], "deck/plank", { under: true });
  for (let x = -u; x <= u + 0.01; x += w / Math.max(2, Math.round(w / 2.6))) for (const y of [-v - 1.1, -v / 3, v / 3, v]) {
    const g = kit.ground(x, y);
    if (g < -0.35) kit.post([x, y], g - 0.3, -0.1, 0.16, frame);
  }

  // Walls: boards below, canvas above. The front has a wide way in.
  const side = (a, b, from, to, skin) => kit.quad([...a, from], [...b, from], [...b, to], [...a, to], skin, { twoSided: true });
  const both = (a, b, z0, z1, skin) => { side(a, b, z0, z1, skin); side(b, a, z0, z1, skin); };
  const fl = [-u, -v], fr = [u, -v], br = [u, v], bl = [-u, v], o = open / 2;
  for (const [a, b] of [[fr, br], [br, bl], [bl, fl], [fl, [-o, -v]], [[o, -v], fr]]) {
    if (board) both(a, b, 0, board, raw);
    both(a, b, board, wall, canvas);
  }
  both([-o, -v], [o, -v], wall - 0.35, wall, canvas);
  const p = (x, y, z) => [x, y, z], ridge = wall + rise;
  const sheet = (...q) => { kit.plane(q, canvas); kit.plane([...q].reverse(), canvas); };
  if (roof === "hip") {
    const r = Math.max(0.05, v - u * 0.9), top = [p(0, -r, ridge), p(0, r, ridge)], e = u + over, f = v + over, low = wall - 0.12;
    sheet(p(-e, -f, low), p(e, -f, low), top[0]);
    sheet(p(e, -f, low), p(e, f, low), top[1], top[0]);
    sheet(p(e, f, low), p(-e, f, low), top[1]);
    sheet(p(-e, f, low), p(-e, -f, low), top[0], top[1]);
  } else {
    // Canvas hangs a little between the ridge and the eaves, and between the rafters.
    const n = Math.max(2, Math.round(d / 3)), e = u + over, low = wall - 0.14;
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const y0 = -v - over + ((d + 2 * over) * i) / n, y1 = -v - over + ((d + 2 * over) * (i + 1)) / n, m = (z) => z - sag;
      const mid = [s * u * 0.5, m(wall + rise * 0.5)];
      sheet(p(0, y0, ridge), p(mid[0], y0, mid[1]), p(mid[0], y1, mid[1]), p(0, y1, ridge));
      sheet(p(mid[0], y0, mid[1]), p(s * e, y0, low), p(s * e, y1, low), p(mid[0], y1, mid[1]));
    }
    for (const y of [-v, v]) sheet(p(-u, y, wall), p(u, y, wall), p(u * 0.5, y, wall + rise * 0.5 - sag), p(0, y, ridge), p(-u * 0.5, y, wall + rise * 0.5 - sag));
  }
  kit.quad([-o, -v + 0.6, 0], [o, -v + 0.6, 0], [o, -v + 0.6, wall - 0.35], [-o, -v + 0.6, wall - 0.35], "plain/black");

  kit.fine(() => {
    // The flaps tied back, the frame of the way in, a hem of rope along the eaves.
    for (const s of [-1, 1]) {
      const q = [p(s * o, -v - 0.02, 0.05), p(s * (o - 0.5), -v - 0.05, 0.05), p(s * (o - 0.12), -v - 0.12, wall * 0.5), p(s * (o - 0.55), -v - 0.05, wall - 0.35), p(s * o, -v - 0.02, wall - 0.35)];
      sheet(...q);
      kit.beam([s * o, -v - 0.06, 0], [s * o, -v - 0.06, wall], 0.1, 0.1, frame);
      kit.post([s * u, -v], 0, wall, 0.12, frame);
      kit.beam([s * (u + over), -v - over, wall - 0.14], [s * (u + over), v + over, wall - 0.14], 0.05, 0.05, edge);
      // Guy ropes to pegs.
      const n = Math.max(2, Math.round(d / 3.2));
      for (let i = 0; i <= n; i++) {
        const y = -v + (d * i) / n, x = s * (u + 1.9), g = Math.min(-0.05, kit.ground(x, y));
        kit.beam([s * (u + over), y, wall - 0.16], [x, y, g], 0.025, 0.025, "plain/tan");
        kit.beam([x, y, g - 0.1], [x + s * 0.08, y, g + 0.3], 0.06, 0.06, frame);
      }
    }
    if (roof !== "hip") kit.beam([0, -v - over - 0.1, ridge], [0, v + over + 0.1, ridge], 0.1, 0.12, frame);
    // A stove pipe, a flag, boxes beside the door.
    if (kit.rand() < 0.6) {
      const x = u * 0.55, y = v * 0.4, z = wall + rise * 0.42;
      kit.cylinder([x, y], z - 0.3, z + 1.7, 0.09, 0.09, { sides: 7, skin: "tinroof/iron" });
      kit.cylinder([x, y], z + 1.75, z + 1.9, 0.2, 0.03, { sides: 7, skin: "tinroof/iron" });
    }
    if (kit.rand() < 0.5) {
      const h = ridge + 2.2;
      const y = roof === "hip" ? -Math.max(0.05, v - u * 0.9) : -v - 0.1;
      kit.post([0, y], ridge - 0.2, h, 0.05, frame);
      for (let i = 0; i < 5; i++) for (const q of [[0, 1], [1, 0]]) kit.quad(...[[0.03 + 0, 0], [1.2, 0], [1.2, 1], [0.03, 1]].map(([x, t]) => [q[0] ? 1.23 - x : x, y, h - 0.7 + ((i + t) * 0.7) / 5]), i % 2 ? "plain/white" : "plain/brick");
    }
    for (let i = 0; i < 3; i++) if (kit.rand() < 0.7) {
      const x = (kit.rand() < 0.5 ? -1 : 1) * (o + 0.5 + kit.rand() * Math.max(0.2, u - o - 1)), s = 0.35 + kit.rand() * 0.3;
      kit.box([x - s / 2, -v - 0.75, 0], [x + s / 2, -v - 0.75 + s, s * 0.9], raw);
    }
  });

  // Signs: the first line on a wide board or cloth over the way in, the others below it.
  if (lines.length) {
    const big = lines[0].length > 16 && w > 8, z = big ? wall + 0.5 : wall - 0.05, wide = Math.min(w * 0.92, Math.max(2.4, lines[0].length * 0.42));
    const high = Math.min(0.85, (wide / lines[0].length) * 1.5);
    const y = -v - over - 0.12, tall = high + 0.3 + Math.max(0, lines.length - 1) * 0.55;
    kit.box([-wide / 2, y, z - (lines.length - 1) * 0.55], [wide / 2, y + 0.05, z - (lines.length - 1) * 0.55 + tall], "plain/white", { under: true });
    kit.letters(lines[0], [-wide / 2 + 0.12, y - 0.02], [wide / 2 - 0.12, y - 0.02], z + 0.16, high, { ink: "black", board: "white" });
    kit.fine(() => {
      for (const s of [-1, 1]) kit.post([s * wide * 0.46, y + 0.08], z - 0.9, z + 0.3, 0.07, frame);
      lines.slice(1).forEach((t, i) => kit.letters(t, [-wide / 2 + 0.3, y - 0.02], [wide / 2 - 0.3, y - 0.02], z - 0.42 - i * 0.55, 0.36, { ink: "black", board: "white" }));
    });
  }
});

// A long shed of raw boards on posts, parted into shops, each with its own flight of steps.
function sheds(kit, record, u, v) {
  const n = Math.max(2, Math.round((2 * u) / 4.6)), step = (2 * u) / n, floor = 0, wall = 3.1, lines = (record.sign ?? "").split(" / ");
  const face = kit.facade({ on: "boards", paint: "weathered", trim: "cream", bays: 0 });
  const g = (x, y) => kit.ground(x, y);
  kit.wall([-u, -v], [u, -v], wall, face, { foot: 0, from: floor });
  kit.wall([u, -v], [u, v], wall, { ...face }, { foot: 0 });
  kit.wall([u, v], [-u, v], wall - 0.7, { ...face }, { foot: 0 });
  kit.wall([-u, v], [-u, -v], wall, { ...face }, { foot: 0 });
  kit.lean([-u, -v, u, v], wall - 0.6, wall + 0.05, { up: "front", over: 0.3, skin: "boards/weathered", trim: "weathered" });
  kit.box([-u, -v, -0.2], [u, v, 0], "boards/weathered", { under: true });
  for (let i = 0; i <= n; i++) for (const y of [-v + 0.15, v - 0.15]) kit.post([-u + 0.1 + (i * (2 * u - 0.2)) / n, y], g(-u + i * step, y) - 0.3, -0.15, 0.2, frame);
  for (let i = 0; i < n; i++) {
    const x = -u + (i + 0.5) * step, p = kit.onWall([-u, -v], [u, -v]), t = x + u;
    kit.fine(() => {
      kit.bar(p, t - 0.5, t + 0.5, 0.05, 2.15, 0.04, i % 3 ? "plain/black" : "boards/brown");
      for (const s of [-1.55, 1.05]) {
        kit.bar(p, t + s - 0.08, t + s + 0.68, 0.9, 2.2, 0.03, "plain/cream");
        kit.bar(p, t + s, t + s + 0.6, 0.98, 2.12, 0.05, "glass/black");
      }
      kit.beam([x + step / 2, -v - 0.03, 0], [x + step / 2, -v - 0.03, wall], 0.1, 0.06, frame);
    });
    if (lines[i]) {
      kit.box([x - 1.7, -v - 0.1, 2.3], [x + 1.7, -v - 0.02, 3.05], "plain/white", { under: true });
      kit.letters(lines[i], [x - 1.6, -v - 0.12], [x + 1.6, -v - 0.12], 2.47, 0.42, { ink: "black", board: "white" });
    }
    kit.box([x - 0.8, -v - 1.1, -0.12], [x + 0.8, -v, 0], "deck/plank", { under: true });
    kit.steps([x, -v - 1.1], [0, -1], { wide: 1.3, top: 0, skin: "plank" });
    kit.fine(() => { for (const s of [-0.75, 0.75]) kit.rail([x + s, -v], [x + s, -v - 1.1], 0, { high: 0.95, pattern: "rail", skin: "plank" }); });
  }
}

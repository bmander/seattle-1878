// What BB, the view from the water of about 1881, shows on the shore and the slope below Pike.
//
// Measured in BB: the tops of the bare piles (-48.6 m, the deck of the coal wharf before), where
// they end, the three posts and the timber that are left of the trestle at the height of its old
// track, the logs on the slope, and the outlines of the huts. AC gives a second line to the house
// and to the board building above the beach, AY of 1878 to the board box. Seen from the water
// only: north and east sides are guesses, and so is each single pile within its row.
import { register } from "./index.js";
import { gap, hall } from "./works-parts.js";

const pile = "timber/pile", old = "timber/weathered";
const boards = (kit, paint = "weathered", more = {}) => kit.facade({ on: "boards", paint, trim: paint, bays: 0, foot: "boards", corners: false, lit: 0, ...more });

// A round timber from p to q with five sides.
function log(kit, p, q, r, skin = "timber/cream") {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, side = [(q[1] - p[1]) / l, (p[0] - q[0]) / l];
  const at = (o, i, k) => {
    const a = (i / 5) * 2 * Math.PI;
    return [o[0] + side[0] * Math.cos(a) * r * k, o[1] + side[1] * Math.cos(a) * r * k, o[2] + Math.sin(a) * r * k];
  };
  for (let i = 0; i < 5; i++) kit.quad(at(p, i, 1), at(p, i + 1, 1), at(q, i + 1, 0.75), at(q, i, 0.75), skin);
  for (const [o, k] of [[p, 1], [q, 0.75]]) kit.plane([0, 1, 2, 3, 4].map((i) => at(o, i, k)), "timber/tan");
}

// The coal wharf without its deck. The middle line runs along u, the shore is at +u.
register("pike-coal-piles", (kit, record, plan) => {
  const half = plan.q.w / 2, bay = 6.73 / 2, foot = (u, v) => Math.max(-9.6, kit.ground(u, v)) - 0.5;
  const post = (u, v, top) => kit.cylinder([u, v], foot(u, v), top, 0.2, 0.17, { sides: 5, skin: pile });
  for (let u = half - 0.5, n = 0; u > -half; u -= bay, n++) {
    // The outer rows stood under the bunker, four piles wide. Those at the end are broken lower.
    const outer = u < -half + 8, rows = u < -half + 12 ? [-8.1, -2.7, 2.7, 8.1] : [-4.1, 0, 4.1];
    for (const v of rows) {
      const lean = kit.between(-0.22, 0.22);
      if (kit.chance(0.06)) continue;
      post(u + lean, v + kit.between(-0.15, 0.15), outer ? kit.between(-2.7, -2.2) : kit.between(-0.45, 0));
      // Between two bents BB has more piles than the wharf of 1876 needed: later props.
      if (kit.chance(0.45)) post(u + bay / 2 + lean, v + kit.between(-0.5, 0.5), outer ? -2.6 : kit.between(-1.2, -0.2));
    }
    if (!outer && kit.chance(0.4)) kit.beam([u, rows[0] - 0.3, -0.05], [u, rows.at(-1) + 0.3, -0.05], 0.3, 0.32, pile);
  }
  // Timbers that still lie on the far row.
  for (const [a, b] of [[0.33, 0.44], [0.04, 0.1], [-0.46, -0.33]]) kit.beam([a * 2 * half * 1.0, 4.1, 0.1], [b * 2 * half, 4.1, 0.1], 0.3, 0.3, pile);
  // Three bents of the trestle at the bank, with one length of its stringers.
  for (const u of [half + 2.5, half + 9.2, half + 15.6]) {
    for (const v of [-1.5, 1.5]) kit.beam([u, v * 1.5, Math.min(0, kit.ground(u, v)) - 0.4], [u, v, 6.7], 0.28, 0.28, pile);
    kit.beam([u, -2.1, 6.8], [u, 2.1, 6.8], 0.28, 0.3, pile);
  }
  for (const v of [-1.2, 1.2]) kit.beam([half - 4.5, v, 7.1], [half + 16, v, 7.1], 0.3, 0.3, pile);
  // Three piles with a cap stand alone where the arm to the north had been.
  for (const k of [-3, 0.4, 3]) post(-half - 22 + k * 0.6, 28 - k, -2.3);
  kit.beam([-half - 23.8, 31, -2.2], [-half - 20.2, 25, -2.2], 0.3, 0.3, pile);
});

// Trunks that lay on the slope in BB: x and y of both ends in the scene, the radius, and the height
// of both ends above the datum. The slope of 1881 is a yard of the later ground, which kit.ground
// does not know, so the heights stand here.
const LOGS = [
  [-397.3, 505.6, -393.9, 497.3, 0.48, -30.8, -30.4], [-393.3, 496.0, -390.6, 482.6, 0.57, -30.2, -30.2], [-390.1, 480.3, -388.7, 470.5, 0.5, -30.1, -30.0],
  [-403.8, 607.0, -391.3, 616.8, 0.58, -24.3, -22.4], [-377.4, 630.0, -375.0, 628.3, 0.36, -20.1, -19.7], [-377.7, 604.8, -380.1, 588.9, 0.58, -20.0, -20.7],
  [-397.8, 537.1, -392.5, 541.3, 0.44, -28.3, -26.4], [-383.5, 449.8, -371.8, 456.9, 0.57, -29.2, -25.0], [-384.3, 445.8, -387.7, 430.2, 0.58, -29.9, -30.9],
  [-382.7, 445.8, -377.8, 448.4, 0.41, -29.6, -27.8], [-381.3, 477.7, -385.0, 462.1, 0.58, -27.0, -28.8], [-402.5, 509.3, -401.1, 507.8, 0.34, -32.0, -31.9],
  [-436.4, 498.8, -430.8, 510.7, 0.56, -38.4, -36.6], [-456.5, 380.3, -455.9, 365.5, 0.58, -44.6, -46.2], [-406.7, 611.0, -408.7, 595.1, 0.58, -24.4, -25.3],
  [-451.2, 349.6, -444.7, 345.5, 0.45, -46.8, -45.3], [-444.6, 338.6, -440.4, 334.7, 0.41, -46.7, -45.3], [-437.9, 317.3, -440.7, 301.5, 0.58, -49.0, -48.2],
  [-437.8, 282.9, -432.5, 290.1, 0.48, -50.4, -47.9], [-336.5, 723.5, -331.0, 708.4, 0.58, -7.0, -9.9], [-462.5, 380.2, -458.2, 364.8, 0.58, -48.1, -47.7],
  [-369.9, 642.9, -369.7, 629.8, 0.56, -18.3, -18.5], [-383.3, 509.6, -382.3, 503.0, 0.43, -25.9, -26.0], [-399.1, 510.9, -397.0, 508.2, 0.37, -31.0, -30.6],
  [-487.9, 596.8, -489.0, 580.9, 0.58, -37.3, -40.3], [-478.3, 516.1, -469.6, 509.9, 0.51, -46.8, -45.0], [-437.0, 526.2, -438.1, 510.3, 0.58, -35.9, -37.7],
  [-458.6, 520.6, -458.9, 509.3, 0.53, -40.8, -42.1], [-483.7, 576.3, -480.1, 585.2, 0.49, -38.4, -35.2], [-436.9, 496.8, -431.1, 510.3, 0.58, -38.6, -36.7],
  [-399.7, 364.5, -394.5, 374.4, 0.52, -37.3, -35.5], [-392.4, 376.8, -387.4, 381.4, 0.44, -35.3, -34.3], [-393.6, 364.5, -388.8, 360.7, 0.42, -35.8, -34.7],
  [-393.8, 352.9, -390.4, 345.3, 0.47, -37.2, -36.3], [-383.8, 356.2, -380.1, 358.6, 0.39, -33.4, -32.1], [-429.4, 289.6, -426.5, 286.4, 0.39, -47.2, -46.8],
];
// The huts on the logged slope, each a hall of boards. The first has a doorway to the south and the logs round it.
register("pike-slope-hut", (kit, record, plan) => {
  const { w, d } = plan.q, it = hall(kit, { size: [w, d], high: record.wall, rise: record.rise, along: record.ridge === "across" ? "u" : "v", facade: boards(kit), trim: "weathered", skin: "roof/weathered", over: 0.25 });
  if (record.id !== "VU0005") return;
  gap(kit, it.path[0], it.path[1], 3.6, { wide: 0.9, high: 1.8 });
  const [x, y] = record.at, z = record.floor;
  for (const [x0, y0, x1, y1, r, z0, z1] of LOGS) log(kit, [x0 - x, y0 - y, z0 - z], [x1 - x, y1 - y, z1 - z], r);
});

// The board building above the beach, with the closed chute that passes its west gable.
register("pike-beach-building", (kit, record, plan) => {
  const { w, d } = plan.q, it = hall(kit, { size: [w, d], high: record.wall, rise: record.rise, facade: boards(kit), trim: "weathered", skin: "roof/weathered", over: 0.3 });
  gap(kit, it.path[1], it.path[2], d * 0.72, { wide: 1.3, high: 3.1 });
  const [a, b] = [[44, -10, 3.4], [8, -10, -1.2]];
  for (const s of [-0.7, 0.7]) kit.beam([a[0], a[1] + s, a[2] - 1.15], [b[0], b[1] + s, b[2] - 1.15], 0.08, 2.3, "boards/weathered");
  kit.beam(a, b, 1.6, 0.1, "boards/tan");
  for (let i = 0; i <= 9; i++) {
    const k = i / 9, u = a[0] + (b[0] - a[0]) * k, top = a[2] + (b[2] - a[2]) * k;
    for (const s of [-0.75, 0.75]) kit.post([u, a[1] + s], Math.min(top - 2.4, kit.ground(u, a[1] + s) - 0.3), top - 0.1, 0.16, pile);
  }
});

// The large barn on the bank. Its ridge runs along the shore, and a lean-to closes its south gable.
register("pike-shore-barn", (kit, record, plan) => {
  const { w, d } = plan.q, f = boards(kit), high = record.wall, low = 4.6, deep = 4.2;
  hall(kit, { size: [w, d], high, rise: record.rise, along: "u", facade: f, trim: "weathered", skin: "roof/weathered", over: 0.3 });
  const [u, end, v] = [w / 2, w / 2 + deep, d / 2];
  kit.wall([end, -v], [end, v], low, f, {});
  kit.wall([u, -v], [end, -v], low, f, {});
  kit.wall([end, v], [u, v], low, f, {});
  for (const k of [-1, 1]) {
    const e = [[u, k * v, low], [end, k * v, low], [u, k * v, high - 0.1]];
    kit.plane(k < 0 ? e : e.reverse(), "boards/weathered");
  }
  kit.lean([u, -v, end, v], low, high - 0.1, { up: "left", over: 0.3, skin: "roof/weathered", trim: "weathered" });
  // Two props lean against the corner toward the water.
  for (const q of [0.4, 2]) kit.beam([end - q - 0.7, -v - 2, Math.min(-1.9, kit.ground(end - q, -v - 2))], [end - q, -v - 0.1, 0.5], 0.24, 0.24, old);
});

// The small white house in the brush. The upper half of its south side is dark and open.
register("pike-white-house", (kit, record, plan) => {
  const { w, d } = plan.q, f = kit.facade({ on: "clapboard", paint: "white", trim: "white", bays: 0, corners: true, lit: 0, foot: "boards" });
  const path = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], high = record.wall;
  path.forEach((a, i) => kit.wall(a, path[(i + 1) % 4], high, f, {}));
  kit.hip([-w / 2, -d / 2, w / 2, d / 2], high, record.rise, { over: 0.35, skin: "roof/weathered", trim: "white" });
  const p = kit.onWall(path[1], path[2]), [l, r, lo, hi] = [0.35, d - 0.2, high - 1.75, high - 0.25];
  kit.quad(p(l, lo, 0.04), p(r, lo, 0.04), p(r, hi, 0.04), p(l, hi, 0.04), "plain/black");
  kit.fine(() => {
    for (const x of [l, (l + r) / 2, r]) kit.bar(p, x - 0.06, x + 0.06, lo, hi, 0.1, "plain/white");
    kit.bar(p, l, r, lo - 0.12, lo, 0.12, "plain/white");
  });
});

// A low walk on piles along the beach, already without most of its planks. It climbs along +u.
register("pike-beach-walk", (kit, record, plan) => {
  const half = plan.q.w / 2, low = -2.8, foot = (u, v) => Math.max(-6, kit.ground(u, v)) - 0.5;
  const top = (u) => low * (0.5 - u / (2 * half));
  for (let u = -half + 0.3; u < half; u += 1.72) for (const v of [-0.9, 0.9]) {
    const lean = kit.between(-0.12, 0.12);
    kit.beam([u + lean, v, foot(u, v)], [u, v, top(u) - 0.1], 0.24, 0.24, pile);
  }
  for (const v of [-0.9, 0.9]) kit.beam([-half, v, low], [half, v, 0], 0.26, 0.24, pile);
  kit.fine(() => {
    for (let u = -half + 0.2; u < half; u += 0.34) if (kit.chance(0.45)) kit.beam([u, -1.15, top(u) + 0.16], [u + kit.between(-0.08, 0.08), 1.15, top(u) + 0.16], 0.24, 0.06, old);
  });
  // A shorter and higher row at its seaward end, its piles pushed over.
  for (let u = -half - 4; u < -half + 9; u += 1.5) kit.beam([u + kit.between(0.1, 0.9), 2.6, -3.6], [u, 2.6, -0.1], 0.24, 0.24, pile);
  kit.beam([-half - 4.4, 2.6, 0], [-half + 9, 2.6, 0.05], 0.3, 0.28, old);
});

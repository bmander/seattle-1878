// The log cabins of 1852 and 1853.
//
// "log-cabin" is one builder for all of them. Those who lived in them tell of walls of logs, a
// roof of shakes held down by poles, a chimney of sticks and clay, one room and hardly a window.
// A cabin was about 16 feet square with walls of about eight feet. None was drawn or
// photographed, so where the door and the chimney of each one were is chance.
// "maynard-store" is the one with a measure: 18 by 26 feet, with an attic in its front half.
import { register } from "./index.js";

const log = (kit) => kit.facade({ on: "log", paint: "weathered", trim: "weathered", bays: 0, foot: "boards", lit: 0 });
const pole = "timber/weathered", raw = "boards/tan", clay = "rubble/tan", dark = "plain/black";
const rect = (w, d) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];

// Walls of logs that cross at the corners, under a gable over the first and the third of them.
export function walls(kit, w, d, high, rise) {
  const c = rect(w, d), skin = log(kit);
  c.forEach((a, i) => kit.wall(a, c[(i + 1) % 4], high, skin, { gable: i % 2 ? 0 : rise }));
  kit.fine(() => {
    for (const [u, v] of c) for (let z = Math.min(0, kit.ground(u, v)); z < high - 0.1; z += 0.29) {
      const s = Math.sign(u), t = Math.sign(v);
      kit.beam([u, v - t * 0.1, z + 0.14], [u + s * 0.3, v - t * 0.1, z + 0.14], 0.22, 0.22, pole);
      kit.beam([u - s * 0.1, v, z + 0.28], [u - s * 0.1, v + t * 0.3, z + 0.28], 0.22, 0.22, pole);
    }
  });
}
// Shakes four feet long in courses, with poles on them that keep them down.
export function shakes(kit, w, d, high, rise) {
  kit.gable([-w / 2, -d / 2, w / 2, d / 2], high, rise, { along: "v", over: 0.4, skin: "shingles/grey", trim: "weathered", deep: 0.08 });
  const slope = rise / (w / 2);
  kit.fine(() => {
    for (const s of [-1, 1]) for (const k of [0.12, 0.45, 0.8]) {
      const x = s * (w / 2) * (1 - k), z = high + rise * k + 0.07;
      kit.beam([x, -d / 2 - 0.5, z], [x, d / 2 + 0.5, z], 0.11, 0.11, pole);
    }
    for (const y of [-d / 2 - 0.3, d / 2 + 0.3]) for (const s of [-1, 1]) kit.beam([s * (w / 2 + 0.35), y, high - 0.35 * slope + 0.04], [0, y, high + rise + 0.05], 0.07, 0.07, pole);
  });
}
// A stack of split sticks laid crosswise in clay, wide at the hearth. x is out from the wall.
export function chimney(kit, [u, v], way, top) {
  const g = Math.min(0, kit.ground(u, v)) - 0.2, at = (o, a) => (way[0] ? [u + way[0] * o, v + a] : [u + a, v + way[1] * o]);
  const block = (wide, deep, z0, z1, skin) => { const p = at(0, -wide / 2), q = at(deep, wide / 2); kit.box([Math.min(p[0], q[0]), Math.min(p[1], q[1]), z0], [Math.max(p[0], q[0]), Math.max(p[1], q[1]), z1], skin); };
  block(1.5, 0.75, g, 1.5, clay), block(1.05, 0.66, 1.5, 1.95, clay), block(0.72, 0.62, 1.95, top, "log/tan");
  kit.fine(() => block(0.4, 0.42, top, top + 0.02, dark));
}
export function door(kit, p, x, high = 1.85) {
  kit.bar(p, x - 0.48, x + 0.48, 0, high, 0.04, raw);
  kit.fine(() => {
    // It opens in two halves, on straps of leather.
    kit.bar(p, x - 0.5, x + 0.5, high * 0.55, high * 0.55 + 0.03, 0.07, dark);
    for (const y of [0.2, 0.85, 1.2, high - 0.2]) kit.bar(p, x - 0.45, x + 0.45, y, y + 0.09, 0.075, pole);
    for (const s of [-0.56, 0.48]) kit.bar(p, x + s, x + s + 0.08, 0, high + 0.08, 0.09, pole);
    kit.bar(p, x - 0.62, x + 0.62, high, high + 0.12, 0.1, pole);
  });
}
export function pane(kit, p, x, y, wide = 0.55, high = 0.5) {
  kit.bar(p, x - wide / 2 - 0.07, x + wide / 2 + 0.07, y - 0.07, y + high + 0.07, 0.04, pole);
  kit.fine(() => kit.bar(p, x - wide / 2, x + wide / 2, y, y + high, 0.055, "glass/black"));
}
export const wood = (kit, u0, u1, v) => {
  for (let z = 0; z < 0.75; z += 0.16) for (let u = u0; u < u1; u += 0.17) { const g = kit.ground(u, v) + 0.08 + z; kit.beam([u, v - 0.22, g], [u, v + 0.22, g], 0.15, 0.15, kit.chance(0.35) ? "timber/plank" : pole); }
};
export function barrel(kit, [u, v], z = kit.ground(u, v)) {
  const r = 0.27, h = 0.78;
  kit.lathe([u, v], [[r * 0.86, z], [r, z + h * 0.35], [r, z + h * 0.65], [r * 0.86, z + h], [0, z + h - 0.02]], { sides: 9, skin: "boards/tan" });
  for (const k of [0.16, 0.76]) kit.cylinder([u, v], z + h * k, z + h * k + 0.06, r * 1.01, r * 1.01, { sides: 9, skin: "timber/pile", cap: false });
}

register("log-cabin", (kit, record, { q: { w, d } }) => {
  const high = 2.35, rise = w * 0.27, side = kit.chance(0.5) ? 1 : -1, mid = w / 2;
  walls(kit, w, d, high, rise), shakes(kit, w, d, high, rise);
  chimney(kit, [0, d / 2], [0, 1], high + rise + 0.55);
  const front = kit.onWall([-w / 2, -d / 2], [w / 2, -d / 2]), flank = side > 0 ? kit.onWall([w / 2, -d / 2], [w / 2, d / 2]) : kit.onWall([-w / 2, d / 2], [-w / 2, -d / 2]);
  door(kit, front, mid + side * w * 0.12), pane(kit, front, mid - side * w * 0.27, 1.1), pane(kit, flank, d * 0.55, 1.1);
  kit.fine(() => {
    wood(kit, side * (w / 2 + 0.95) - 0.6, side * (w / 2 + 0.95) + 0.6, d * 0.18);
    // The block with its axe, the wash tub, a bench.
    const b = [-side * (w / 2 + 1.2), -d / 2 - 1.1], g = kit.ground(...b);
    kit.cylinder(b, g - 0.1, g + 0.5, 0.3, 0.28, { sides: 9, skin: "plain/tan" });
    kit.beam([b[0], b[1], g + 0.52], [b[0] + 0.55, b[1] + 0.1, g + 0.95], 0.04, 0.04, "timber/plank");
    kit.beam([b[0] - 0.05, b[1], g + 0.47], [b[0] + 0.1, b[1], g + 0.62], 0.03, 0.14, "plain/iron");
    const s = [mid - side * w * 0.27 - w / 2, -d / 2 - 0.35], z = kit.ground(...s) + 0.45;
    kit.beam([s[0] - 0.6, s[1], z], [s[0] + 0.6, s[1], z], 0.3, 0.06, "timber/plank");
    for (const x of [-0.5, 0.5]) kit.beam([s[0] + x, s[1], z - 0.6], [s[0] + x, s[1], z], 0.1, 0.1, pole);
  });
});

register("maynard-store", (kit, record, { q: { w, d } }) => {
  const high = 2.95, rise = w * 0.3;
  walls(kit, w, d, high, rise), shakes(kit, w, d, high, rise);
  chimney(kit, [0, d / 2], [0, 1], high + rise + 0.5);
  const front = kit.onWall([-w / 2, -d / 2], [w / 2, -d / 2]), right = kit.onWall([w / 2, -d / 2], [w / 2, d / 2]);
  door(kit, front, w / 2, 1.95);
  for (const s of [-1, 1]) pane(kit, front, w / 2 + s * w * 0.31, 0.95, 0.75, 0.8);
  // The attic in the front half has its light in the gable.
  pane(kit, front, w / 2, high + 0.25, 0.6, 0.6), pane(kit, right, d * 0.62, 1.05, 0.6, 0.6);
  kit.fine(() => {
    kit.bar(front, w * 0.12, w * 0.88, 2.25, 2.66, 0.05, raw);
    kit.letters("SEATTLE EXCHANGE", [-w * 0.35, -d / 2 - 0.07], [w * 0.35, -d / 2 - 0.07], 2.33, 0.26, { ink: "black", board: "tan" });
    // Salmon in barrels, on their way to San Francisco.
    for (let i = 0; i < 7; i++) barrel(kit, [w / 2 + 0.55 + 0.6 * (i % 2), -d / 2 + 0.6 + 0.62 * Math.floor(i / 2)]);
    barrel(kit, [-w * 0.36, -d / 2 - 0.45]);
    for (const [x, s] of [[w * 0.3, 0.5], [w * 0.4, 0.36]]) { const g = kit.ground(x, -d / 2 - 0.4); kit.box([x - s / 2, -d / 2 - 0.4 - s / 2, g - 0.05], [x + s / 2, -d / 2 - 0.4 + s / 2, g + s * 0.8], raw); }
    wood(kit, -w / 2 - 1.5, -w / 2 - 0.5, d * 0.2);
  });
});

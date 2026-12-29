// What the houses of Belltown in photographs BE and BU have in common: the frame of the streets,
// openings and pieces placed by elevation, upright boards and courses.
import { mass } from "../mass.js";
import { opening } from "./church-parts.js";

const TURN = 16.3, C = Math.cos((TURN * Math.PI) / 180), D = Math.sin((TURN * Math.PI) / 180);
export const shingle = "roof/shingle";

export function house(draw) {
  return (kit, record, plan) => {
    const [x, y] = [record.at[0] + 301.7, record.at[1] - 508.3], e0 = x * C + y * D, s0 = y * C - x * D;
    const P = (e, s) => [e - e0, s - s0], Z = (z) => z - record.floor, Q = (e, s, z) => [e - e0, s - s0, z - record.floor];
    kit.at({ turn: TURN - (record.turn ?? 0) }, () => {
      const trim = record.trim ?? "white";
      const low = (e, s) => kit.ground(...P(e, s)) + record.floor;
      const part = (e0, s0, e1, s1, eave, ridge, more) => mass({ at: P((e0 + e1) / 2, (s0 + s1) / 2), size: [e1 - e0, s1 - s0], high: Z(eave), rise: ridge - eave, trim, over: 0.35, ...more });
      const white = kit.facade({ on: "clapboard", paint: record.paint ?? "white", trim, bays: 0, corners: true, foot: "boards" });
      const planks = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, foot: "boards" });
      // An opening in a wall to the north, between two places e from the left as one faces it.
      const north = (s, e0, e1, sill, head, more) => opening(kit, P(e0 + 4, s), P(e1 - 4, s), { x: 4 + (e0 - e1) / 2, y: Z(sill), w: e0 - e1, h: head - sill, trim, ring: 0.12, bars: [2, 4], lit: 0.2, ...more });
      const side = (a, b, x, sill, w, h, more) => opening(kit, P(...a), P(...b), { x, y: Z(sill), w, h, trim, ring: 0.12, bars: [2, 4], lit: 0.2, ...more });
      const stick = (a, b, thick, skin, high = thick) => kit.beam(Q(...a), Q(...b), thick, high, skin);
      draw({ kit, record, plan, P, Q, Z, trim, low, part, white, planks, north, side, stick });
    });
  };
}
// Upright boards of uneven tone on a wall, a few of them loose.
export const battens = (kit, a, b, z0, z1, every = 0.32) => kit.fine(() => {
  const p = kit.onWall(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let x = every * 0.6; x < l - 0.05; x += every * (0.8 + 0.5 * kit.rand())) {
    const skin = kit.rand() < 0.35 ? "plain/plank" : kit.rand() < 0.5 ? "plain/weathered" : "plain/pile";
    kit.bar(p, x - 0.02, x + 0.03, z0, z1 - 0.02, 0.03, skin, { ends: false, top: false, under: false });
  }
});
// Rows of shingles or boards that stand out a little on a slope: the ends of its eave and of its ridge.
export const courses = (kit, [a, b, c, d], n, skin) => kit.fine(() => {
  const on = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), up = (p, h) => [p[0], p[1], p[2] + h];
  for (let i = 1; i < n; i++) kit.quad(up(on(a, d, i / n), 0.045), up(on(b, c, i / n), 0.045), up(on(b, c, (i + 0.16) / n), 0.075), up(on(a, d, (i + 0.16) / n), 0.075), skin);
});

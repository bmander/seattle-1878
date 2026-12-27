// What the models of the houses in the photographs from the water tower share: cherry-terry-1891.js
// and marion-terry-1891.js. Places are those of the walk in metres and heights are elevations, as
// they were read from the pictures.
import { mass } from "../mass.js";
import { opening, sides } from "./church-parts.js";

const roof = "roof/shingle";
// Draws in the places of the walk, whichever way the record is turned. y makes an elevation a
// height above the ground floor.
export const inWalk = (draw) => (kit, record) => {
  const [u, v] = record.at, t = ((record.turn ?? 0) * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
  kit.at({ at: [-u * c - v * s, u * s - v * c], turn: -(record.turn ?? 0) }, () => draw(kit, (z) => z - record.floor, record));
};
// A block from west, south, east, north, eave and ridge.
export const part = (y, [l, f, r, b], eave, ridge, more) => mass({ at: [(l + r) / 2, (f + b) / 2], size: [r - l, b - f], high: y(eave), rise: Math.max(0.05, ridge - eave), skin: roof, over: 0.3, ...more });
export const boards = (kit, paint, trim, more) => kit.facade({ on: "clapboard", paint, trim, bays: 0, corners: true, foot: "boards", ...more });
// Windows in a side of a block: middles along it, sill and head as elevations.
export const lights = (kit, y, [l, f, r, b], side, places, sill, head, w, more) => {
  const [S, E, N, W] = sides(l, f, r, b), wall = { south: S, east: E, north: N, west: W }[side];
  for (const p of places) opening(kit, ...wall, { x: { south: p - l, east: p - f, north: r - p, west: b - p }[side], y: y(sill), w, h: head - sill, bars: [1, 2], ...more });
};
export const chimney = (kit, y, at, z0, z1, wide, skin = "brick/darkbrick") => {
  kit.chimney(at, y(z0), y(z1), { wide, deep: wide, skin });
  kit.fine(() => kit.box([at[0] - wide / 2 - 0.08, at[1] - wide / 2 - 0.08, y(z1) - 0.3], [at[0] + wide / 2 + 0.08, at[1] + wide / 2 + 0.08, y(z1) - 0.1], "plain/black", { under: true }));
};
// A narrow box of slats on the kerb, for a young tree or in place of one. It tapers upward.
export const guard = (kit, p, q, high = 2.2) => kit.fine(() => {
  const foot = kit.ground(p, q) - 0.1, k = 0.34, t = 0.2, at = (s, o, z) => { const w = k + ((t - k) * z) / high; return [p + s * w, q + o * w, foot + z]; };
  for (const s of [-1, 1]) for (const o of [-1, 1]) kit.beam(at(s, o, 0), at(s, o, high), 0.08, 0.08, "plain/pile");
  for (const z of [0.5, 1.05, 1.6, high - 0.1]) for (const s of [-1, 1]) {
    kit.beam(at(-1, s, z), at(1, s, z), 0.05, 0.12, "plain/pile", { ends: false });
    kit.beam(at(s, -1, z), at(s, 1, z), 0.05, 0.12, "plain/pile", { ends: false });
  }
});
// Loose things on the ground round a place: sticks of lumber, or stones. The numbers follow from
// the place, so they are the same each time.
export const heap = (kit, [p, q], [w, d], n, { stones = false, turn = 0.3, high = 0.5 } = {}) => kit.fine(() => {
  let s = Math.abs(Math.round(p * 71 + q * 37)) + 1;
  const chance = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const x = p + (chance() - 0.5) * w, y = q + (chance() - 0.5) * d, z = kit.ground(x, y) + chance() * high * (i / n);
    if (stones) { const r = 0.14 + chance() * 0.26; kit.beam([x - r, y, z + r * 0.4], [x + r, y + (chance() - 0.5) * r, z + r * 0.5], r * 1.5, r * 1.1, "plain/" + (chance() < 0.6 ? "canvas" : "granite")); }
    else { const a = turn + (chance() - 0.5) * 0.9, l = 1 + chance() * 1.6; kit.beam([x - l * Math.cos(a), y - l * Math.sin(a), z + 0.05], [x + l * Math.cos(a), y + l * Math.sin(a), z + 0.05 + chance() * 0.15], 0.24, 0.07, chance() < 0.5 ? "plain/canvas" : "plain/plank"); }
  }
});

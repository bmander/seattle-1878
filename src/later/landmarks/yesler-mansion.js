// The house of Henry and Sarah Yesler on the block between Third, Fourth, James and
// Jefferson. The outline, the porches and the place of the tower are those of the map of
// 1893, the elevations are read off three photographs, from the northwest, the southwest
// and the south. Heights follow from storeys of about 3.8 m. The east side and the paint
// are guesses. The west front, the eaves and the roof of the tower follow photograph CC of
// the winter of 1887 to 1888, measured with its camera. Record frame: the front looks west to Third, u runs south, v east.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { bargeTruss, cresting, flared, opening, porch } from "./church-parts.js";

register("yesler-mansion", (kit, record) => {
  const paint = record.paint ?? "brown", trim = record.trim ?? "buff", t = "plain/" + trim, roof = "roof/shingle", on = "clapboard/" + paint;
  const first = 3.95, high = 8.3, crown = 7.1;
  const wall = kit.facade({ on: "clapboard", paint, trim, window: "queen", storeys: 2, first, corners: true, belts: true, foot: "basement", lit: 0.35 });
  const part = (m) => mass({ high, storeys: 2, first, skin: roof, trim, over: 0.75, roof: "gable", ...m });
  const main = part({ at: [-0.25, -4.5], size: [16.5, 15], roof: "hip", rise: crown, deck: 0.2 });
  const back = part({ at: [0.5, 9.3], size: [13, 12.6], roof: "hip", rise: 5.3, deck: 0.35, high: 7.9 });
  const west = part({ at: [-4.7, -9.3], size: [6.4, 6.4], ridge: "in", rise: 3.7 });
  const north = part({ at: [-6.1, -0.6], size: [6.6, 6.6], ridge: "across", rise: 4.2 });
  const south = part({ at: [6.2, -1.4], size: [8.4, 6.4], ridge: "across", rise: 4.2 });
  const small = part({ at: [-4.4, 10.4], size: [4.4, 4.6], ridge: "across", rise: 3.2, high: 7.9 });
  // The hipped part of the front between the middle and the tower.
  const bow = part({ at: [4.3, -11.4], size: [5.2, 3.6], roof: "hip", rise: 2.9 });
  const all = [main, back, west, north, south, small, bow];
  const gables = new Map([[west, "front"], [north, "left"], [south, "right"], [small, "left"]]);
  kit.body(all, { dress: ({ mass: m, side, long }) => {
    if (gables.get(m) === side) return { ...wall, window: "triple", top: "triple", bays: 1, attic: m === small ? 0 : 2, scales: true };
    return { ...wall, bays: long < 2 ? 0 : Math.max(1, Math.round(long / 3.4)) };
  } });
  // Boards that divide the walls, brackets under the eaves, trusses in the gables.
  for (const [m, side] of gables) {
    const [a, b] = side === "front" ? [[m.l, m.f], [m.r, m.f]] : side === "left" ? [[m.l, m.b], [m.l, m.f]] : [[m.r, m.f], [m.r, m.b]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b);
    bargeTruss(kit, a, b, m.high, m.rise, { out: 0.72, trim, share: 0.36, thick: 0.15 });
    const tip = p(l / 2, 0, 0.75).slice(0, 2);
    kit.finial(tip, m.high + m.rise, 1.1, trim);
    kit.fine(() => {
      for (const s of [0.1, l - 0.1]) kit.beam(p(s, m.high - 1.1, 0.05), p(s, m.high - 0.1, 0.72), 0.14, 0.16, t);
      // The wall of the gable stands forward on a little roof, over the bay below.
      if (m !== small) {
        kit.quad(p(0.1, m.high - 0.15, 0.62), p(l - 0.1, m.high - 0.15, 0.62), p(l - 0.1, m.high + 0.35, 0), p(0.1, m.high + 0.35, 0), roof);
        kit.quad(p(0.1, m.high - 0.3, 0.62), p(l - 0.1, m.high - 0.3, 0.62), p(l - 0.1, m.high - 0.15, 0.62), p(0.1, m.high - 0.15, 0.62), t);
      }
      for (const s of [0.24, 0.76]) kit.bar(p, l * s - 0.08, l * s + 0.08, first + 0.2, high - 0.3, 0.07, t);
      kit.bar(p, 0, l, first + 0.55, first + 0.68, 0.08, t);
    });
    const ridge = side === "front" ? [[(m.l + m.r) / 2, m.f - 0.5], [(m.l + m.r) / 2, m.b]] : [[side === "left" ? m.l - 0.5 : m.r + 0.5, (m.f + m.b) / 2], [side === "left" ? m.r - 1.5 : m.l + 2, (m.f + m.b) / 2]];
    cresting(kit, ridge, m.high + m.rise, 0.42, "iron");
  }
  kit.fine(() => {
    for (const [m, sides] of [[main, ["front", "left", "right"]], [back, ["left", "right", "back"]]]) for (const side of sides) {
      const [a, b] = { front: [[m.l, m.f], [m.r, m.f]], right: [[m.r, m.f], [m.r, m.b]], back: [[m.r, m.b], [m.l, m.b]], left: [[m.l, m.b], [m.l, m.f]] }[side];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b), n = Math.round(l / 1.05);
      for (let i = 0; i <= n; i++) kit.beam(p(Math.min(l - 0.1, Math.max(0.1, (i * l) / n)), m.high - 0.62, 0.04), p(Math.min(l - 0.1, Math.max(0.1, (i * l) / n)), m.high - 0.42, 0.62), 0.1, 0.12, t, { ends: false });
      kit.bar(p, 0, l, m.high - 0.75, m.high - 0.62, 0.06, t);
    }
  });

  // The high middle: a little hipped lantern on the deck, and hipped dormers under it.
  const top = high + crown * 0.8, c = [-0.25, -4.5];
  kit.hip([c[0] - 2.2, c[1] - 1.7, c[0] + 2.2, c[1] + 1.7], top + 0.35, 1.5, { over: 0.7, skin: roof, trim, deck: 0.35 });
  kit.box([c[0] - 2.2, c[1] - 1.7, top - 1.4], [c[0] + 2.2, c[1] + 1.7, top + 0.4], on, { top: false });
  cresting(kit, [[c[0] - 1.4, c[1] - 1], [c[0] + 1.4, c[1] - 1], [c[0] + 1.4, c[1] + 1], [c[0] - 1.4, c[1] + 1]], top + 1.32, 0.42, "iron", true);
  const face = kit.facade({ on: "clapboard", paint, trim, window: "barn", bays: 2, corners: true, lit: 0 });
  for (const [at, facing] of [[[c[0] - 4.2, c[1] + 0.3], "left"], [[c[0] + 4.2, c[1] + 0.3], "right"]])
    kit.at({ at, z: top - 2.9, turn: { right: 90, left: 270 }[facing] }, () => {
      kit.wall([-1.3, 0], [1.3, 0], 1.3, { ...face, window: "slit" }, { from: 0, foot: -0.6 });
      for (const s of [-1, 1]) kit.quad([s * 1.3, s > 0 ? 0 : 2.6, -0.6], [s * 1.3, s > 0 ? 2.6 : 0, -0.6], [s * 1.3, s > 0 ? 2.6 : 0, 1.3], [s * 1.3, s > 0 ? 0 : 2.6, 1.3], on);
      kit.hip([-1.3, 0, 1.3, 3.2], 1.3, 1.2, { over: 0.45, skin: roof, trim });
      kit.finial([0, 1.4], 2.5, 0.7, trim);
    });
  // Gabled dormers beside the tower and on the south and north slopes.
  const window = kit.facade({ on: "scales", paint, trim, window: "pair", bays: 1, corners: true, lit: 0.2 });
  for (const [at, facing, wide] of [[[7.1, -7.2], "right", 2.5], [[5.7, 6.2], "right", 2.6], [[5.7, 11.6], "right", 2.4], [[-1, 14.5], "back", 2.6]])
    kit.dormer(at, facing, { wide, high: 1.75, rise: 1.5, deep: 3.6, facade: window, skin: roof, z: high + 0.75 });

  // The wide dormer in the middle of the front, with three windows, and the small gable beside it.
  kit.dormer([-0.1, -11], "front", { wide: 3.4, high: 2.3, rise: 1.8, deep: 4.6, facade: { ...window, window: "triple" }, skin: roof, z: high + 0.75 });
  kit.dormer([4.3, -12.2], "front", { wide: 1.7, high: 0.3, rise: 1.2, deep: 2.4, facade: { ...window, window: "none" }, skin: roof, z: high + 1.3 });

  // The tower, turned to the corner of the streets, with a steep roof that flares.
  const at = [8.4, -13], wide = 3.3, up = 13.3;
  const shaft = kit.facade({ on: "clapboard", paint, trim, window: "lintelpair", top: "lintelpair", storeys: 3, first, bays: 1, corners: true, belts: true, foot: "basement", lit: 0.35 });
  kit.at({ at, turn: -45 }, () => {
    const h = wide / 2, path = [[-h, -h], [h, -h], [h, h], [-h, h]];
    kit.walls(path, up, shaft);
    flared(kit, path, up, 3.7, { out: 0.7, top: 0.2, skin: roof, trim });
    cresting(kit, path.map(([x, y]) => [x * 0.2, y * 0.2]), up + 3.7, 0.55, "iron", true);
    kit.finial([0, 0], up + 3.7, 1.8, "iron");
    kit.fine(() => {
      for (let i = 0; i < 4; i++) {
        const p = kit.onWall(path[i], path[(i + 1) % 4]);
        for (const x of [0.12, wide / 2, wide - 0.12]) kit.beam(p(x, up - 0.9, 0.04), p(x, up - 0.22, 0.6), 0.12, 0.14, t);
        kit.bar(p, 0, wide, up - 3.1, up - 2.9, 0.1, t);
        kit.bar(p, 0, wide, high + 0.6, high + 0.8, 0.14, t);
        kit.quad(p(0, high + 0.2, 0.55), p(wide, high + 0.2, 0.55), p(wide, high + 0.6, 0), p(0, high + 0.6, 0), roof);
      }
    });
  });

  // Tall chimneys with panels, on the north side and on the back wing.
  for (const [q, z] of [[[-8.9, -5.2], high + 5], [[-6.4, 5.8], high + 4.6], [[7.3, 9], high + 4.8], [[4, -2], high + 7]]) {
    kit.chimney(q, q[0] < -8 ? first + 0.6 : 0, z, { wide: 0.65, deep: 1.05, skin: "brick/darkbrick" });
    kit.fine(() => { for (const s of [-0.32, 0.32]) kit.box([q[0] - 0.39, q[1] + s - 0.09, high + 1], [q[0] + 0.39, q[1] + s + 0.09, z - 0.5], "brick/brick", { top: false }); });
  }

  // The veranda round the whole west side, wide and curved at its two corners.
  const o = { eave: 3.15, rise: 0.85, trim, skin: roof, foot: "basement", pairs: true, crest: "iron", over: 0.55, frieze: "braces", every: 3 };
  porch(kit, [[-8.5, -8.6], [-11.4, -8.9], [-12, -11.4], [-11.9, -13.8], [-10.6, -16], [-8.4, -17], [-5.6, -15.9], [-2.6, -15.7], [0.8, -16.7], [4, -15.9], [7, -17], [9.6, -17], [11.4, -15.6], [12, -13], [11.7, -10], [8, -9.9]],
    [[-8.5, -8.7], [-8.5, -9.6], [-8.5, -10.8], [-8.4, -11.8], [-7.8, -12.4], [-6.6, -12.5], [-4.8, -12.5], [-2.4, -12.4], [0.8, -12], [4, -12], [6.6, -13], [8.2, -15], [9.6, -14], [10.4, -12.8], [8.2, -11], [8, -10]], { ...o, ways: [[7, 0.98, 3], [13, 0.5, 2.6]] });
  // The porte cochère on the side of James Street and the porch behind it.
  porch(kit, [[-6, 15.4], [-9, 15.4], [-9.2, 7.2], [-9.2, 3], [-8.6, 2.8]], [[-6, 15.3], [-6, 15.2], [-6, 7.2], [-6, 3.2], [-6, 3]], { ...o, every: 2.8, ways: [[1, 0.75, 1.8]] });
  kit.solid(-14, 2.6, -9.2, 6.6);
  for (const x of [-13.7, -9.6]) for (const y of [2.8, 6.4]) for (const s of [0, 0.4]) kit.fine(() => {
    const q = [x + s, y];
    kit.post(q, kit.ground(...q) - 0.2, 3, 0.2, t);
    kit.box([q[0] - 0.32, y - 0.32, kit.ground(...q) - 0.4], [q[0] + 0.32, y + 0.32, kit.ground(...q) + 0.7], "ashlar/sandstone");
  });
  kit.box([-14, 2.5, 2.8], [-9, 6.7, 3.2], t, { under: true });
  kit.gable([-14, 2.5, -9, 6.7], 3.2, 1.2, { along: "u", over: 0.4, ends: [0.4, 0.2], skin: roof, trim });
  kit.plane([[-14, 6.7, 3.2], [-14, 2.5, 3.2], [-14, 4.6, 4.4]], on);
  // The long porch on the south side.
  porch(kit, [[7, 2.6], [9.5, 2.6], [9.5, 15.4], [7, 15.4]], [[7, 2.7], [7, 2.8], [7, 15.2], [7, 15.3]], { ...o, every: 2.5, ways: [[1, 0.16, 2.6]] });

  // Bays under the north and south gables, and the little oriel on the corner.
  const bay = { ...wall, storeys: 1, window: "sash", top: "sash" };
  kit.bay([-9.4, -0.6], "left", { wide: 5, out: 1.3, high: 3.7, facade: bay, rise: 0.6, trim, skin: roof });
  kit.bay([10.4, -1.4], "right", { wide: 5, out: 1.6, high: 3.7, facade: bay, rise: 0.6, trim, skin: roof });
  kit.bay([-4.9, -12.5], "front", { wide: 3.2, out: 0.9, from: first + 0.7, high: 2.5, facade: bay, rise: 0.7, trim, skin: roof, foot: -0.4 });
  opening(kit, [-8.25, -12], [8.25, -12], { x: 9.4, y: 0, w: 1.9, h: 2.9, trim, bars: [4, 1], sill: false, ring: 0.2 });
});

// The water works of Charles Coppins on First Hill, at Ninth and Columbia: a well, a pump, a
// house with verandas and a tower with the tanks in it. The outline of the parts is that of
// the map of 1893. The north and west sides are read off a photograph of 1890 and a coloured
// slide from the same place, on the corner of the streets. The height of the tower follows from
// its width there, and the 70 feet of the map are those of its upper deck. The south and east
// sides are guesses. Record frame: u runs east, v north, the street is at the back.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { round } from "../build.js";
import { opening, porch } from "./church-parts.js";

register("coppins-water-works", (kit, record) => {
  const paint = record.paint ?? "white", trim = record.trim ?? "barn", t = "plain/white", red = "plain/" + trim, roof = "roof/shingle";
  // The parts are put down as they lie on the map, whose zero is 1 m west and 5 m south.
  kit.at({ at: [-1, -5] }, () => {
    const wall = kit.facade({ on: "clapboard", paint, trim, bays: 0, corners: true, foot: "boards" });
    const dark = kit.facade({ on: "clapboard", paint: trim, trim: "white", bays: 0, foot: "boards" });
    const part = (at, size, more) => mass({ at, size, skin: roof, trim: "white", over: 0.4, roof: "gable", ...more });
    const main = part([1.75, 9.3], [16.5, 8.7], { ridge: "across", high: 4.4, rise: 4.2 });
    const house = part([-4.6, 4.2], [6.6, 6.2], { ridge: "in", high: 5.7, rise: 2.4 });
    const bath = part([2, -1.2], [4, 7.6], { ridge: "in", high: 3.2, rise: 1.6 });
    const store = part([12.55, 4.1], [4.9, 18], { ridge: "in", high: 3.3, rise: 1.7 });
    const engine = part([7.2, 2.7], [5.6, 5], { roof: "lean", high: 3.6, rise: 0.8 });
    kit.body([main, house, bath, store], { dress: ({ mass: m, side }) => (m === main && side === "back" ? dark : wall) });
    kit.box([4.2, 0.6, -0.5], [9.9, 5, 3.8], "clapboard/white");
    const N = [[10, 13.65], [-6.5, 13.65]], W = [[-6.5, 13.65], [-6.5, 7.3]], w2 = [[-7.9, 7.3], [-7.9, 1.1]];
    for (const x of [1.4, 3.6, 7.4, 9.4]) opening(kit, ...N, { x, y: 1, w: 0.9, h: 1.7, trim: "white", bars: [2, 2] });
    for (const [x, y, h] of [[1.3, 0.8, 1.9], [4.6, 0.8, 1.9]]) opening(kit, ...w2, { x, y, w: 0.95, h, trim, bars: [1, 2] });
    for (const x of [1.1, 2.05, 5]) opening(kit, ...w2, { x, y: 3.5, w: 0.8, h: 1.6, trim, bars: [1, 2] });
    // Windows of the south and east sides, a guess.
    const E = [[15, -4.9], [15, 13.1]];
    for (const x of [3, 7, 11, 15]) opening(kit, ...E, { x, y: 1, w: 1, h: 1.5, trim, bars: [3, 2] });
    opening(kit, [0, -5], [4, -5], { x: 2, y: 1, w: 0.9, h: 1.5, trim, bars: [2, 2] });
    for (const [y, h] of [[0.8, 1.9], [3.5, 1.6]]) for (const x of [1.8, 4.8]) opening(kit, [-7.9, 1.1], [-1.3, 1.1], { x, y, w: 0.9, h, trim, bars: [1, 2] });
    // The west gable: a row of small panes over a pent roof.
    opening(kit, ...W, { x: 1.95, y: 5.2, w: 1.7, h: 0.95, trim: "white", bars: [6, 2], lit: 0.3 });
    kit.quad([-7.6, 13.9, 4.1], [-7.6, 4.8, 4.1], [-6.5, 4.8, 4.9], [-6.5, 13.9, 4.9], roof);
    // A small bay with a balcony over it at the corner.
    kit.bay([-6.5, 10.4], "left", { wide: 3.4, out: 1.2, high: 2.9, facade: wall, rise: 0.05, trim: "white", skin: "tinroof/tin" });
    for (const v of [9.6, 11.2]) opening(kit, [-7.7, v + 0.5], [-7.7, v - 0.5], { x: 0.5, y: 0.7, w: 0.75, h: 1.7, trim, bars: [1, 2] });

    // The veranda along Columbia Street and round the corner, and the porch of two floors.
    const o = { eave: 3.7, rise: 0.55, trim: "white", skin: roof, foot: "boards", thick: 0.17, every: 2.9, rails: null, over: 0.35 };
    porch(kit, [[4.6, 13.7], [4.6, 15.6], [-8.9, 15.6], [-8.9, 7.4], [-7.95, 7.4]], [[4.6, 13.68], [4.6, 13.66], [-6.5, 13.65], [-6.5, 7.5], [-6.6, 7.4]], { ...o, ways: [[1, 0.8, 2]] });
    porch(kit, [[10, 13.7], [10, 15.6], [4.6, 15.6], [4.6, 13.7]], [[10, 13.68], [10, 13.66], [4.6, 13.66], [4.6, 13.68]], { ...o, rise: 0.05, every: 2 });
    kit.at({ z: 3.8 }, () => porch(kit, [[10, 12.4], [10, 15.6], [4.6, 15.6], [4.6, 12.4]], [[10, 12.3], [10, 12.2], [4.6, 12.2], [4.6, 12.3]], { ...o, eave: 2.9, rise: 0.6, every: 2, rails: "rail", skirt: false }));
    kit.wall([10, 12.2], [4.6, 12.2], 3.1, dark, { from: 3.8, foot: 3.6 });
    opening(kit, [10, 12.2], [4.6, 12.2], { x: 3.6, y: 3.9, w: 0.9, h: 2, trim: "white", bars: [1, 2], sill: false });

    // The lantern on the ridge with the small wind wheel.
    kit.box([4.6, 8.2, 7], [7.6, 10.4, 9.6], "clapboard/" + trim, { top: false });
    kit.hip([4.6, 8.2, 7.6, 10.4], 9.6, 0.25, { over: 0.45, skin: "tinroof/tin", trim: "white" });
    opening(kit, [7.6, 10.4], [4.6, 10.4], { x: 1.5, y: 8.4, w: 0.95, h: 0.95, trim: "white", bars: [3, 3], lit: 0 });
    opening(kit, [4.6, 10.4], [4.6, 8.2], { x: 1.1, y: 8.4, w: 0.8, h: 0.95, trim: "white", bars: [3, 3], lit: 0 });
    const m = [6.1, 9.3], hub = 13.2;
    kit.fine(() => {
      for (const s of [-1, 1]) for (const q of [-1, 1]) kit.beam([m[0] + s * 0.28, m[1] + q * 0.28, 9.8], [m[0] + s * 0.12, m[1] + q * 0.12, hub], 0.07, 0.07, red);
      for (let z = 10.2; z < hub; z += 0.5) for (const q of [-1, 1]) kit.beam([m[0] - 0.24, m[1] + q * 0.22, z], [m[0] + 0.24, m[1] + q * 0.22, z], 0.05, 0.05, red);
      const c = [m[0] - 0.7, m[1] + 0.35], way = [0.45, 0.89], at = (w, r) => [c[0] + way[0] * r * Math.cos(w), c[1] + way[1] * r * Math.cos(w), hub + r * Math.sin(w)];
      kit.beam([m[0] + 1.6, m[1] - 0.8, hub + 0.1], [c[0], c[1], hub], 0.06, 0.06, "iron");
      // Four fifths of the blades are left on the wheel in the photograph.
      for (let i = 0; i < 16; i++) {
        const g = (i * Math.PI) / 8;
        kit.beam(at(g, 0.05), at(g, 1.35), 0.04, 0.04, "iron", { ends: false });
        kit.beam(at(g, 0.8), at(g + Math.PI / 8, 0.8), 0.04, 0.04, "iron", { ends: false });
        if (i % 8 > 1 && i % 8 < 6) kit.quad(at(g, 0.85), at(g + 0.3, 0.85), at(g + 0.3, 1.5), at(g, 1.5), "tinroof/tin"), kit.quad(at(g + 0.3, 0.85), at(g, 0.85), at(g, 1.5), at(g + 0.3, 1.5), "tinroof/tin");
      }
    });

    // The two smoke pipes on their chimneys, as high as the tower.
    for (const [q, z] of [[[10.4, 2.6], 25], [[8.4, 4.9], 21.5]]) {
      kit.chimney(q, 0, 8, { wide: 0.9, deep: 0.9, skin: "brick/darkbrick" });
      kit.cylinder(q, 7.8, z, 0.24, 0.24, { sides: 8, skin: "iron" });
      kit.solid(q[0] - 0.5, q[1] - 0.5, q[0] + 0.5, q[1] + 0.5);
    }
    kit.fine(() => kit.beam([8.4, 4.9, 21.2], [6.6, -0.5, 20.9], 0.05, 0.05, "iron"));
    kit.chimney([-5.8, 3], 5, 9.4, { wide: 0.6, deep: 0.6, skin: "brick/pinkbrick" });

    // The tower: two square floors for the tanks, a gallery with eight sides on top.
    const c = [6.55, -1.75], h = 2.45, sq = (k) => [[c[0] - k, c[1] - k], [c[0] + k, c[1] - k], [c[0] + k, c[1] + k], [c[0] - k, c[1] + k]];
    kit.walls(sq(h), 20, wall);
    kit.solid(c[0] - h, c[1] - h, c[0] + h, c[1] + h);
    const skirt = (z, out, rise) => { const lo = sq(h + out), hi = sq(h); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; kit.quad([...lo[i], z], [...lo[j], z], [...hi[j], z + rise], [...hi[i], z + rise], roof); kit.quad([...hi[i], z - 0.45], [...hi[j], z - 0.45], [...lo[j], z - 0.05], [...lo[i], z - 0.05], red); } kit.eaves(lo, z, { trim, over: 0.1, deep: 0.25 }); };
    skirt(14.9, 0.85, 0.75);
    for (let i = 0; i < 4; i++) {
      const [g, k] = [sq(h)[i], sq(h)[(i + 1) % 4]], p = kit.onWall(g, k);
      opening(kit, g, k, { x: 2.45, y: 16.7, w: 0.75, h: 1.9, trim, bars: [2, 3], lit: 0.1 });
      kit.fine(() => { for (const x of [0.2, 1.2, 2.45, 3.7, 4.7]) for (const s of [-0.13, 0.13]) kit.beam(p(x + s, 19.2, 0.05), p(x + s, 19.95, 0.9), 0.12, 0.2, red); });
    }
    const lid = sq(h + 1.05);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; kit.quad([...lid[i], 20], [...lid[j], 20], [...sq(1.9)[j], 20.75], [...sq(1.9)[i], 20.75], roof); }
    kit.eaves(lid, 20.02, { trim, over: 1, deep: 0.28 });
    kit.flat(sq(1.95), 20.75, "deck/plank");
    const eight = round(c, 2.25, 8), wide = round(c, 3.25, 8), mid = round(c, 2.05, 8), cap = round(c, 1.55, 8);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      kit.beam([...eight[i], 20.6], [...eight[i], 23.6], 0.16, 0.16, t);
      kit.quad([...wide[i], 23.6], [...wide[j], 23.6], [...mid[j], 24.4], [...mid[i], 24.4], roof);
      kit.quad([...mid[i], 24.4], [...mid[j], 24.4], [...cap[j], 25], [...cap[i], 25], roof);
      kit.quad([...eight[i], 23.1], [...eight[j], 23.1], [...wide[j], 23.5], [...wide[i], 23.5], red);
      kit.fine(() => {
        kit.rail(eight[i], eight[j], 20.7, { high: 0.8, skin: "white" });
        const l = Math.hypot(eight[j][0] - eight[i][0], eight[j][1] - eight[i][1]);
        kit.arch(eight[i], eight[j], { at: l / 2, foot: 20.8, wide: l - 0.4, high: 2.2, thick: 0.1, out: 0.02, skin: t, sides: 10 });
        for (const [g, k] of [[eight[i], eight[j]], [eight[j], eight[i]]]) kit.beam([...g, 22.5], [g[0] + (k[0] - g[0]) * 0.32, g[1] + (k[1] - g[1]) * 0.32, 23.3], 0.08, 0.1, t);
        kit.beam([...cap[i], 25.05], [...cap[j], 25.05], 0.1, 0.12, t);
        kit.beam([...cap[i], 25.35], [...cap[j], 25.35], 0.05, 0.08, t);
        kit.beam([...cap[i], 25], [...cap[i], 25.5], 0.1, 0.1, t);
      });
    }
    kit.eaves(wide, 23.62, { trim: "white", over: 0.5, deep: 0.2 });
    kit.flat(cap, 25, "tinroof/tin");
  });
});

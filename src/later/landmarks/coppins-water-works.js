// The water works of Charles Coppin on First Hill, at Ninth and Columbia: a well, a pump, a
// house round them and a tower with tanks in it. Places are those of the walk, in metres, and
// heights count from the ground floor. The plan is that of the map of 1893. All heights, the
// roofs and the north and west sides are measured in photograph DN, the south and east sides
// of the tower in DQ, with the cameras of seattle/fits/fit_coppins.py. The colours are those
// of the slide DO. See docs/research/coppins-water-works.md for what is a guess.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { round } from "../build.js";
import { opening } from "./church-parts.js";

const FLOOR = 38.9;
// The pipes and the wheel are in DN, and one pipe is on the map of 1893. DR and DS, taken from
// the gallery in about 1891, look past their places and show neither.
const PIPES = 1891.6, EVER = 1915;

register("coppins-water-works", (kit, record) => {
  const paint = record.paint ?? "white", trim = record.trim ?? "barn", t = "plain/white", red = "plain/" + trim, roof = "roof/shingle";
  const wall = kit.facade({ on: "clapboard", paint, trim: "white", bays: 0, corners: true, foot: "boards" });
  const dark = kit.facade({ on: "clapboard", paint: trim, trim: "white", bays: 0, foot: "boards" });
  const [u, v] = record.at;
  kit.at({ at: [-u, -v], z: 0 }, () => {
    const part = (l, f, r, b, eave, ridge, more) => mass({ at: [(l + r) / 2, (f + b) / 2], size: [r - l, b - f], high: eave - FLOOR, rise: ridge - eave, skin: roof, trim: "white", over: 0.4, roof: "gable", ...more });
    // z of the walk to height above the floor.
    const y = (z) => z - FLOOR;
    const window = (a, b, x, sill, w, head, more) => opening(kit, a, b, { x, y: y(sill), w, h: head - sill, trim, sash: "white", bars: [1, 2], ...more });

    // The pump house with its gable to the street, the wing with the long roof, and the dwelling.
    const pump = part(508.9, -442.4, 514.9, -432.5, 47.4, 50.05, { ridge: "in" });
    const wing = part(503.8, -438.6, 508.9, -432.5, 45.9, 48.35, { ridge: "across" });
    const tank = part(499.1, -438.1, 503.8, -432.5, 44.7, 44.7, { roof: "none" });
    const house = part(497.3, -444.5, 503.8, -438.1, 44.9, 47.55, { ridge: "in" });
    const middle = part(503.8, -446, 508.9, -438.6, 42.4, 45.7, { roof: "lean", up: "back" });
    const bath = part(505.2, -451, 508.7, -446, 41.9, 43.2, { ridge: "in" });
    const boiler = part(508.9, -445.4, 514.9, -442.4, 42.3, 43.4, { roof: "lean", up: "back" });
    const strip = part(513.85, -451, 515, -445.4, 41.7, 42.3, { roof: "lean", up: "left", over: 0.15 });
    const store = part(515, -451, 520.1, -432.7, 42.2, 43.9, { ridge: "in" });
    kit.body([pump, wing, tank, house, middle, bath, boiler, strip, store], { dress: ({ mass: m, side }) => (side === "back" && (m === tank || m === wing) ? dark : wall) });
    // Under the roof to the street the walls are dark.
    kit.wall([514.9, -432.46], [508.9, -432.46], 43.95 - FLOOR, dark, { relief: false });

    // The long roof comes down over the walk of Columbia Street, and at the west over the balcony.
    const drop = (45.9 - 43.98) / 2.4, north = (q) => 45.9 - (q + 432.5) * drop, west = (p) => 44.55 + (p - 497.3) * 0.24;
    const edge = -429.75, sill = 496.95, at = (p, q, f) => [p, q, y(f)];
    const meet = (p) => -432.5 + (45.9 - west(p)) / drop, low = [sill, meet(sill)];
    kit.plane([at(509.6, edge, north(edge)), at(sill, edge, north(edge)), at(...low, west(sill)), at(503.8, meet(503.8), west(503.8)), at(503.8, -432.5, 45.9), at(509.6, -432.5, 45.9)], roof);
    kit.plane([at(sill, low[1], west(sill)), at(sill, -438.1, west(sill)), at(503.8, -438.1, west(503.8)), at(503.8, meet(503.8), west(503.8))], roof);
    // The gable over it, with a row of small panes.
    window([503.8, -432.5], [503.8, -438.6], 3.1, 46.72, 1.5, 47.45, { trim: "white", bars: [4, 1], ring: 0.1, lit: 0.1 });
    kit.fine(() => {
      const board = (a, b, za, zb, deep) => kit.quad([...a, y(za) - deep], [...b, y(zb) - deep], [...b, y(zb) + 0.03], [...a, y(za) + 0.03], t);
      board([515.3, edge], [sill, edge], north(edge), north(edge), 0.3);
      board([sill, edge], [sill, low[1]], north(edge), west(sill), 0.3);
      board([sill, low[1]], [sill, -438.1], west(sill), west(sill), 0.24);
      kit.beam(at(...low, west(sill) + 0.03), at(503.8, meet(503.8), west(503.8) + 0.03), 0.14, 0.05, t);
      kit.quad(at(sill, edge, north(edge) - 0.3), at(515.3, edge, north(edge) - 0.3), at(515.3, -430.1, north(edge) - 0.3), at(sill, -430.1, north(edge) - 0.3), "deck/white");
    });

    // The posts of the awning stand on the walk. Two of them stop short under the porch above.
    const street = -430.1, posts = [498.1, 502.2, 505.7, 509.7, 512.3, 514.9], top = north(street) - 0.12;
    const post = (p, q, foot, head, wide = 0.17) => {
      kit.post([p, q], foot, y(head), wide, t);
      kit.fine(() => kit.post([p, q], y(head) - 0.62, y(head) - 0.48, wide * 1.5, t));
    };
    const knee = (p, q, dp, dq, z) => kit.fine(() => kit.beam([p, q, y(z) - 0.75], [p + dp * 0.6, q + dq * 0.6, y(z) - 0.12], 0.07, 0.1, t, { ends: false }));
    posts.forEach((p, i) => {
      post(p, street, kit.ground(p, street) - 0.1, top);
      kit.solid(p - 0.15, street - 0.15, p + 0.15, street + 0.15);
      if (i) knee(p, street, -1, 0, top);
      if (i < posts.length - 1) knee(p, street, 1, 0, top);
    });
    kit.fine(() => {
      kit.beam([posts[0], street, y(top) - 0.08], [posts.at(-1), street, y(top) - 0.08], 0.14, 0.16, t);
      for (const p of [posts[0], posts.at(-1)]) {
        kit.beam([p, street, y(top) - 0.08], [p < 500 ? 497.4 : p, -432.5, y(top) - 0.08], 0.12, 0.16, t);
        kit.screen([p, street, y(top) - 0.66], [p < 500 ? 497.4 : p, -432.5, y(top) - 0.66], 0.5, "spindles", "white");
      }
    });

    // The porch on the upper floor in front of the pump house, open on three sides.
    const box = [[514.95, -432.5], [514.95, street], [509.65, street], [509.65, -432.5]], deck = y(44.1), eave = y(47.72);
    kit.quad([box[3][0], -432.5, deck], [box[2][0], street, deck], [box[1][0], street, deck], [box[0][0], -432.5, deck], "deck/plank");
    for (let i = 0; i < 3; i++) {
      const [a, b] = [box[i], box[i + 1]];
      kit.quad([...a, y(43.72)], [...b, y(43.72)], [...b, deck], [...a, deck], "clapboard/white");
      kit.rail(a, b, deck, { high: 0.7, pattern: "spindles", skin: "white" });
      kit.quad([...a, eave - 0.32], [...b, eave - 0.32], [...b, eave], [...a, eave], t);
      kit.fine(() => kit.screen([...a, eave - 0.78], [...b, eave - 0.78], 0.46, "spindles", "white"));
    }
    for (const p of [509.65, 512.3, 514.95]) {
      post(p, street, deck, 47.45, 0.15);
      if (p > 509.7) knee(p, street, -1, 0, 46.95);
      if (p < 514.9) knee(p, street, 1, 0, 46.95);
    }
    for (const p of [509.65, 514.95]) knee(p, street, 0, -1, 46.95);
    const out = [[515.35, -432.5], [515.35, -429.7], [509.25, -429.7], [509.25, -432.5]], back = [[513.6, -432.5], [510.9, -432.5]], tip = y(48.5);
    kit.plane([[...out[0], eave], [...out[1], eave], [...back[0], tip]], roof);
    kit.plane([[...out[1], eave], [...out[2], eave], [...back[1], tip], [...back[0], tip]], roof);
    kit.plane([[...out[2], eave], [...out[3], eave], [...back[1], tip]], roof);
    kit.eaves(out, eave + 0.02, { trim: "white", over: 0, deep: 0.16, closed: false });
    window([514.9, -432.5], [508.9, -432.5], 4.4, 44.75, 0.8, 46.5, { trim: "white" });
    window([514.9, -432.5], [508.9, -432.5], 2.2, 44.15, 0.9, 46.4, { trim: "white", sill: false, lit: 0 });

    // The balcony on the west side, under the same roof.
    const rim = 497.35, floor = y(42.28), wests = [-432.6, -435.3, -437.95];
    kit.box([rim, -438.1, floor - 0.14], [499.1, -432.5, floor], "deck/white", { under: true });
    wests.forEach((q, i) => {
      post(rim, q, kit.ground(rim, q) - 0.1, 42.2, 0.14);
      post(rim, q, floor, 44.45, 0.14);
      if (i) knee(rim, q, 0, 1, 44.42), knee(rim, q, 0, 1, 42.15);
      if (i < 2) knee(rim, q, 0, -1, 44.42), knee(rim, q, 0, -1, 42.15);
    });
    kit.solid(rim - 0.1, -438.1, 499.1, -432.5);
    for (const [a, b] of [[[rim, -432.45], [rim, -438.05]], [[499.1, -432.45], [rim, -432.45]]]) {
      kit.quad([...a, floor], [...b, floor], [...b, floor + 0.5], [...a, floor + 0.5], "clapboard/white");
      kit.quad([...b, floor], [...a, floor], [...a, floor + 0.5], [...b, floor + 0.5], "clapboard/white");
      kit.rail(a, b, floor, { high: 0.88, pattern: "rail", skin: "white" });
    }
    
    const W = [[499.1, -432.5], [499.1, -438.1]], N = [[514.9, -432.44], [499.1, -432.44]];
    window(...W, 0.75, 39.3, 0.75, 41.75, { trim: "white", bars: [1, 1], sash: trim, lit: 0, sill: false });
    window(...W, 2.25, 40.1, 0.7, 41.9);
    window(...W, 4.3, 40.1, 0.7, 41.9);
    window(...W, 1.6, 42.35, 0.8, 44.3, { sill: false });
    window(...W, 4.1, 42.8, 0.8, 44.3);
    for (const [p, w, more] of [[500.8, 1.5, { bars: [2, 1] }], [509.6, 1.4, { bars: [2, 1] }], [511.9, 0.9, {}]]) window(...N, 514.9 - p, 40.3, w, 41.5, { trim: "white", ring: 0.18, ...more });
    for (const p of [503.6, 506.6]) window(...N, 514.9 - p, 38.95, 0.95, 41.1, { trim: "white", bars: [1, 1], sash: trim, lit: 0, sill: false });

    // The windows of the dwelling, two above the garden. Those below are hidden by shrubs.
    const H = [[497.3, -438.1], [497.3, -444.5]];
    for (const x of [0.86, 4.62]) for (const [s, h] of [[42.8, 44.55], [39.8, 41.6]]) window(...H, x, s, 0.72, h);
    // The south and east sides below the tower are a guess.
    for (const x of [1.7, 4.8]) for (const [s, h] of [[42.8, 44.5], [39.8, 41.6]]) window([497.3, -444.5], [503.8, -444.5], x, s, 0.72, h);
    window([505.2, -451], [508.7, -451], 1.75, 39.9, 0.7, 41.3);
    for (const x of [3, 7.5, 12, 16]) window([520.1, -451], [520.1, -432.7], x, 39.9, 0.95, 41.4, { bars: [2, 2] });

    // The lantern on the ridge.
    const L = [510.7, -436.3, 513.2, -433.2];
    kit.box([L[0], L[1], y(47.6)], [L[2], L[3], y(50.6)], "clapboard/" + trim, { top: false });
    kit.hip(L, y(50.62), 0.22, { over: 0.55, skin: "tinroof/tin", trim: "white", deep: 0.2 });
    kit.fine(() => { for (const p of [L[0], L[2]]) for (const q of [L[1], L[3]]) kit.post([p, q], y(p < 511 || q > -434 ? 48.9 : 49.2), y(50.55), 0.24, t); });
    window([L[0], L[3]], [L[0], L[1]], 0.98, 49.4, 0.75, 50.15, { trim: "white", bars: [2, 2], ring: 0.16, lit: 0 });
    window([L[2], L[3]], [L[0], L[3]], 1.25, 49.5, 0.75, 50.2, { trim: "white", bars: [2, 2], ring: 0.16, lit: 0 });

    // The wind wheel on its ladder. It faces south and has kept the blades at the top and the bottom.
    kit.during(PIPES, EVER, () => {
      const m = [511.4, -434.85], hub = [511.3, -435.9, y(54.35)];
      kit.fine(() => {
        for (const s of [-1, 1]) for (const q of [-1, 1]) kit.beam([m[0] + s * 0.26, m[1] + q * 0.26, y(50.7)], [m[0] + s * 0.16, m[1] + q * 0.16, y(54.4)], 0.07, 0.07, red);
        for (let z = 51.1; z < 54.3; z += 0.42) for (const q of [-1, 1]) kit.beam([m[0] - 0.24, m[1] + q * 0.2, y(z)], [m[0] + 0.24, m[1] + q * 0.2, y(z)], 0.05, 0.05, red);
        const turn = (w, r, off = 0) => [hub[0] + r * Math.cos(w), hub[1] + off, hub[2] + r * Math.sin(w)], step = Math.PI / 10;
        kit.beam([m[0], -433.3, y(54.95)], [hub[0], hub[1] - 0.1, hub[2]], 0.07, 0.07, "iron");
        kit.beam([m[0], m[1], y(54.2)], [m[0], m[1], y(54.95)], 0.1, 0.1, "iron");
        for (let i = 0; i < 20; i++) {
          const g = i * step, h = g + step;
          if (i % 2 === 0) kit.beam(turn(g, 0.05), turn(g, 1.9), 0.04, 0.04, "iron", { ends: false });
          for (const r of [0.95, 1.75]) kit.beam(turn(g, r), turn(h, r), 0.03, 0.03, "iron", { ends: false });
          if (Math.abs(Math.sin(g + step / 2)) < 0.72) continue;
          const blade = [turn(g + 0.03, 1, -0.05), turn(h - 0.03, 1, 0.05), turn(h - 0.03, 1.95, 0.05), turn(g + 0.03, 1.95, -0.05)];
          kit.quad(...blade, "tinroof/tin"), kit.quad(...[...blade].reverse(), "tinroof/tin");
        }
      });
    });

    // Two guards of slats stand on the kerb of Columbia Street, for young trees or in place of them.
    kit.fine(() => {
      for (const p of [491.9, 484]) {
        const q = -430.35, foot = kit.ground(p, q) - 0.1, k = 0.24;
        for (const s of [-k, k]) for (const o of [-k, k]) kit.post([p + s, q + o], foot, foot + 2.1, 0.06, "plain/grey");
        for (const z of [0.75, 1.35, 1.95]) for (const s of [-k, k]) {
          kit.beam([p - k, q + s, foot + z], [p + k, q + s, foot + z], 0.04, 0.09, "plain/grey");
          kit.beam([p + s, q - k, foot + z], [p + s, q + k, foot + z], 0.04, 0.09, "plain/grey");
        }
        for (const s of [-k, k]) for (const o of [-0.08, 0.08]) {
          kit.beam([p + o, q + s, foot + 0.75], [p + o, q + s, foot + 1.95], 0.05, 0.03, "plain/grey");
          kit.beam([p + s, q + o, foot + 0.75], [p + s, q + o, foot + 1.95], 0.03, 0.05, "plain/grey");
        }
      }
    });

    // The two smoke pipes, one on a stack beside the boiler and one on the chimney of the pump house.
    kit.chimney([515.4, -443.5], -0.3, y(46), { wide: 0.95, deep: 0.95, skin: "brick/darkbrick" });
    kit.chimney([511.1, -441.6], y(42), y(51.5), { wide: 0.8, deep: 0.8, skin: "brick/darkbrick" });
    kit.during(PIPES, EVER, () => {
      kit.cylinder([515.4, -443.5], y(45.8), y(64.4), 0.23, 0.23, { sides: 8, skin: "iron" });
      kit.cylinder([511.1, -441.6], y(51.2), y(59.7), 0.23, 0.23, { sides: 8, skin: "iron" });
      kit.fine(() => {
        kit.beam([515.4, -443.5, y(58.9)], [511.1, -441.6, y(58.4)], 0.05, 0.05, "iron");
        kit.beam([511.1, -441.6, y(58.4)], [510.6, -445.3, y(58.1)], 0.05, 0.05, "iron");
      });
    });
    kit.chimney([499.5, -442], y(45), y(47.95), { wide: 0.6, deep: 0.6, skin: "brick/pinkbrick" });
    kit.cylinder([502.6, -438.9], y(45.4), y(49), 0.11, 0.11, { sides: 6, skin: "iron" });

    // The tower: a tank at the 20 feet of the map and one at 70, and a gallery with eight sides on top.
    const c = [511.43, -447.84], h = 2.42, sq = (k) => [[c[0] - k, c[1] - k], [c[0] + k, c[1] - k], [c[0] + k, c[1] + k], [c[0] - k, c[1] + k]];
    const lid = y(57.39), skirt = y(52.77), tower = kit.facade({ on: "clapboard", paint, trim, bays: 0, corners: true, foot: "boards" });
    kit.walls(sq(h), lid, tower);
    kit.solid(c[0] - h, c[1] - h, c[0] + h, c[1] + h);
    const ring = (from, to, low, high, skin) => { for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; kit.quad([...from[i], low], [...from[j], low], [...to[j], high], [...to[i], high], skin); } };
    ring(sq(h + 0.71), sq(h), skirt, skirt + 0.75, roof);
    ring(sq(h), sq(h + 0.71), skirt - 0.42, skirt - 0.12, red);
    kit.eaves(sq(h + 0.71), skirt, { trim, over: 0.1, deep: 0.22 });
    for (let i = 0; i < 4; i++) {
      const [g, k] = [sq(h)[i], sq(h)[(i + 1) % 4]], p = kit.onWall(g, k);
      window(g, k, h, 53.75, 0.75, 56.1, { bars: [2, 3], lit: 0.1 });
      if (i !== 2) window(g, k, h, 47.4, 0.75, 49.75, { bars: [2, 3], lit: 0.1 });
      kit.fine(() => {
        kit.bar(p, 0, 2 * h, lid - 0.95, lid - 0.83, 0.05, red);
        for (const x of [0.2, 1.3, h, 2 * h - 1.3, 2 * h - 0.2]) for (const s of [-0.14, 0.14]) kit.beam(p(x + s, lid - 0.72, 0.05), p(x + s, lid - 0.12, 0.62), 0.11, 0.2, red);
      });
    }
    ring(sq(h + 0.75), sq(1.9), lid, lid + 0.42, roof);
    kit.eaves(sq(h + 0.75), lid + 0.01, { trim, over: 0.75, deep: 0.24 });
    kit.flat(sq(1.95), lid + 0.42, "deck/plank");
    // The gallery. Its eight arches stand on a rail, and a low rail runs round the flat top.
    const foot = lid + 0.2, brim = y(60.99), flat = y(62.27), crest = y(62.79);
    const eight = round(c, 2.25, 8), wide = round(c, 3.26, 8), mid = round(c, 2.65, 8), cap = round(c, 2.25, 8);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8, l = Math.hypot(eight[j][0] - eight[i][0], eight[j][1] - eight[i][1]);
      kit.beam([...eight[i], foot], [...eight[i], brim], 0.16, 0.16, t);
      kit.quad([...wide[i], brim], [...wide[j], brim], [...mid[j], y(61.75)], [...mid[i], y(61.75)], roof);
      kit.quad([...mid[i], y(61.75)], [...mid[j], y(61.75)], [...cap[j], flat], [...cap[i], flat], roof);
      kit.quad([...eight[i], brim - 0.45], [...eight[j], brim - 0.45], [...wide[j], brim - 0.1], [...wide[i], brim - 0.1], red);
      kit.fine(() => {
        kit.rail(eight[i], eight[j], foot, { high: y(58.29) - foot, skin: "white" });
        kit.arch(eight[i], eight[j], { at: l / 2, foot: foot + 0.1, wide: l - 0.4, high: brim - foot - 0.7, thick: 0.1, out: 0.02, skin: t, sides: 10 });
        for (const [g, k] of [[eight[i], eight[j]], [eight[j], eight[i]]]) kit.beam([...g, brim - 1], [g[0] + (k[0] - g[0]) * 0.32, g[1] + (k[1] - g[1]) * 0.32, brim - 0.3], 0.08, 0.1, t);
        kit.screen([...cap[i], flat], [...cap[j], flat], crest - flat - 0.08, "rail", "white");
        kit.beam([...cap[i], crest - 0.08], [...cap[j], crest - 0.08], 0.07, 0.09, t);
        kit.beam([...cap[i], flat], [...cap[i], crest + 0.14], 0.12, 0.12, t);
      });
    }
    kit.eaves(wide, brim + 0.01, { trim: "white", over: 0.4, deep: 0.18 });
    kit.flat(cap, flat, "tinroof/tin");
  });
});

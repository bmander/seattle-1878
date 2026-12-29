// The docks of 1890 that photograph CW shows from the water (docs/research/new-docks-1890.md).
// Widths, heights and openings are measured on it. What faces away from the bay is a guess.
//
// improvement-a: warehouses A and C of the Oregon Improvement Company.
// yesler-warehouse, hatfield-wharf: the sheds on Yesler's and on Hatfield's Wharf.
// harrington-smith: the wooden store with the long black sign.
// yesler-storehouse, hibbard-store: the tall dark storehouse on Yesler's Wharf and the store beside it.
// machinery-supplies: the store with two rows of letters behind Harrington & Smith's.
// commission-house: the long houses of Western Avenue, their side to the bay.
// noyes-block, knipe-building, campbell-block: the backs of three blocks north of Marion Street.
import { register } from "./index.js";
import { corners } from "../build.js";
import { block, warehouse } from "../blocks.js";
import { readWall } from "./business-kit.js";
import { wading } from "./ocean-dock-1882.js";
import { cargo, curved, gap, hall, lumber, onDeck, painted, slider } from "./works-parts.js";

const shed = (kit, paint, more = {}) => kit.facade({ on: "boards", paint, trim: paint, bays: 0, foot: "boards", corners: false, lit: 0.1, ...more });
// A sash window with a white frame, from x0 to x1 along a wall and from y0 to y1 up it.
function sash(kit, a, b, x0, x1, y0, y1, trim = "white") {
  const p = kit.onWall(a, b);
  kit.quad(p(x0, y0, 0.03), p(x1, y0, 0.03), p(x1, y1, 0.03), p(x0, y1, 0.03), "plain/black");
  kit.fine(() => {
    for (const [l, r, s, t] of [[x0 - 0.09, x0, y0, y1], [x1, x1 + 0.09, y0, y1], [x0 - 0.09, x1 + 0.09, y1, y1 + 0.1], [x0 - 0.12, x1 + 0.12, y0 - 0.1, y0]]) kit.bar(p, l, r, s, t, 0.07, "plain/" + trim);
    const m = (x0 + x1) / 2, h = (y0 + y1) / 2;
    kit.bar(p, m - 0.02, m + 0.02, y0, y1, 0.045, "plain/" + trim);
    for (const [y, t] of [[h, 0.03], [(y0 + h) / 2, 0.015], [(y1 + h) / 2, 0.015]]) kit.bar(p, x0, x1, y - t, y + t, 0.05, "plain/" + trim);
  });
}

// A low heap with sloping sides.
function heap(kit, [l, f, r, b], high, skin) {
  const k = Math.min(r - l, b - f) * 0.3, q = corners([l, f, r, b]), t = corners([l + k, f + k, r - k, b - k]);
  q.forEach((c, i) => kit.quad([...c, 0], [...q[(i + 1) % 4], 0], [...t[(i + 1) % 4], high], [...t[i], high], skin));
  kit.quad(...t.map((c) => [...c, high]), skin);
}

// Piles that stand before the edge of a wharf and rise over its deck.
function fenders(kit, points, top, thick = 0.4) {
  wading(kit, () => { for (const [u, v, z = top] of points) kit.post([u, v], -54.65 - kit.oz, z + (kit.chance(0.3) ? 0.25 : 0), thick, "timber/weathered"); });
}

register("improvement-a", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, y = -d / 2, high = 4.7, rise = 5.85, r = 20.7, f = shed(kit, "barn"), [a, b, c, e] = corners([-w / 2, y, w / 2, d / 2]);
  // The arch covers the southern 28.8 m. A low flat part lies north of it.
  const from = -10.07, mid = (from + w / 2) / 2, half = w / 2 - mid, sides = 22;
  const arc = (u) => high + Math.sqrt(r * r - (u - mid) ** 2) - (r - rise), us = Array.from({ length: sides + 1 }, (_, i) => from + ((w / 2 - from) * i) / sides);
  const m = [from, y], n = [from, d / 2], len = w / 2 - from, eave = arc(from);
  kit.wall(m, b, high, f, { top: us.map((u) => [u - from, arc(u)]).reverse() });
  kit.wall(b, c, high, f);
  kit.wall(c, n, high, f, { top: us.map((u) => [u - from, arc(u)]).reverse() });
  kit.wall(n, m, high, f);
  const g = [y - 0.4, d / 2 + 0.4];
  for (let i = 0; i < sides; i++) {
    const end = i === sides - 1, first = i === 0, u0 = us[i] - (first ? 0.55 : 0), u1 = us[i + 1] + (end ? 0.35 : 0), s = first ? eave - 0.55 : arc(us[i]) + 0.06, t = end ? eave - 0.35 : arc(us[i + 1]) + 0.06;
    kit.plane([[u0, g[0], s], [u1, g[0], t], [u1, g[1], t], [u0, g[1], s]], "tarroof/weathered");
    // The broad black board along the edge of the roof.
    for (const v of g) kit.quad([u0, v, s - 0.8], [u1, v, t - 0.8], [u1, v, t + 0.03], [u0, v, s + 0.03], "plain/black");
  }
  // OREGON IMPROVEMENT CO. follows the arch, and a tall A stands under it.
  const text = "OREGON IMPROVEMENT CO.", q = kit.onWall(m, b), R = r - 2.3, z = high + rise - r, [t0, t1] = [-0.575, 0.66];
  curved(kit, text, m, b, (t) => { const k = t0 + (t1 - t0) * t; return [mid - from + R * Math.sin(k), z + R * Math.cos(k)]; }, 1.45);
  const p = (x, h) => q(5.3 - from + x, h, 0.09), stroke = (x0, y0, x1, y1, t) => {
    const l = Math.hypot(x1 - x0, y1 - y0), [s, k] = [((y1 - y0) / l) * t, ((x1 - x0) / l) * t];
    kit.quad(p(x0 + s, y0 - k), p(x1 + s, y1 - k), p(x1 - s, y1 + k), p(x0 - s, y0 + k), "plain/white");
  };
  stroke(-1.15, 4.4, 0, 7.45, 0.2);
  stroke(0, 7.45, 1.15, 4.4, 0.27);
  stroke(-0.75, 5.5, 0.75, 5.5, 0.17);
  for (const x of [-1.1, 1.1]) stroke(x - 0.55, 4.45, x + 0.55, 4.45, 0.2);
  // Doors of upright boards in the front, a shutter, a narrow window and a black board with a sign.
  const at = (u) => u - from;
  slider(kit, m, b, at(-2.15), { wide: 3, high: 3, trim: "barn", brace: "" });
  slider(kit, m, b, at(15.75), { wide: 5.6, high: 3.25, trim: "barn", brace: "" });
  kit.fine(() => {
    kit.bar(q, at(2.8), at(4.2), 2.7, 4.05, 0.06, "boards/barn");
    kit.bar(q, at(16.5), at(18.6), 3.55, 4.15, 0.1, "plain/black");
  });
  sash(kit, m, b, at(13), at(13.45), 2.25, 4, "barn");
  // The open door of the south side, and doors behind.
  gap(kit, b, c, 10.85, { wide: 2.55, high: 3.15, trim: "barn" });
  slider(kit, b, c, 8.7, { wide: 1.6, high: 3.15, trim: "barn", brace: "" });
  for (const x of [8, 21]) slider(kit, c, n, x, { wide: 4, high: 4, trim: "barn" });
  // The low part on the north side.
  const low = 4.5, o = [a[0], y + 0.05], k = [e[0], d / 2 - 0.05];
  kit.wall(o, m, low, f);
  kit.wall(n, k, low, f);
  kit.wall(k, o, low, f);
  kit.quad([o[0] - 0.25, y - 0.2, low + 0.05], [from, y - 0.2, low + 0.05], [from, d / 2 + 0.2, low + 0.05], [o[0] - 0.25, d / 2 + 0.2, low + 0.05], "tarroof/tar");
  gap(kit, o, m, -13.35 - o[0], { wide: 1.65, high: 3, trim: "barn" });
  for (const x of [10, 24, 36]) slider(kit, k, o, x, { wide: 3.6, high: 3.6, trim: "barn" });
  // Warehouse C on the south side: offices and baggage under a gable roof.
  const [l, s, v0, v1] = [w / 2, w / 2 + 9.52, y + 14.45, d / 2 + 1.35], cw = shed(kit, "barn");
  hall(kit, { at: [(l + s) / 2, (v0 + v1) / 2], size: [s - l, v1 - v0], high: 3.95, rise: 2.3, facade: cw, trim: "barn", over: 0.5, skin: "tarroof/weathered" });
  const F = [[l, v0], [s, v0]], S = [[s, v0], [s, v1]];
  for (const x of [1.75, 7.85]) sash(kit, ...F, x, x + 0.85, 0.9, 2.65);
  slider(kit, ...F, 4.6, { wide: 0.9, high: 2.05, trim: "barn", brace: "" });
  slider(kit, ...F, 5.85, { wide: 0.9, high: 2.2, trim: "barn", brace: "" });
  kit.fine(() => kit.bar(kit.onWall(...F), 3.9, 5.1, 2.65, 3.05, 0.08, "plain/black"));
  for (const x of [2.3, 6.9, 10.2, 20.9, 22.7, 24.7, 28.5]) sash(kit, ...S, x - 0.45, x + 0.45, 0.95, 2.6);
  slider(kit, ...S, 15.45, { wide: 2.6, high: 2.85, skin: "weathered", trim: "weathered", brace: "" });
  gap(kit, ...S, 26.6, { wide: 0.8, high: 2.45, trim: "barn" });
  // The white ventilator on the slope to the south.
  const v = [(l + s) / 2 + 1.1, v0 + 8.4];
  kit.cylinder(v, 5, 6.2, 0.35, 0.35, { sides: 10, skin: "tinroof/white" });
  kit.cylinder(v, 6.3, 6.75, 0.5, 0.3, { sides: 10, skin: "tinroof/white" });
  // A ladder on the slope of the great roof, at its landward end.
  kit.fine(() => kit.beam([15, 19.95, arc(15) + 0.12], [17.7, 20.05, arc(17.7) + 0.12], 0.12, 0.08, "plain/white"));
  // What lay on the planks, each where CW has it: a long low heap of pale sacks behind the fender piles
  // with a barrel at either end, a darker heap behind it, a tall dark stack and a white board.
  heap(kit, [35.6, -12.2, 37.2, -1.8], 0.55, "plain/canvas");
  heap(kit, [30.4, -5.6, 32.6, 2.2], 0.6, "timber/weathered");
  for (const v of [-12.8, -1.3]) kit.cylinder([36.6, v], 0, 0.85, 0.32, 0.3, { sides: 9, skin: "plain/white" });
  kit.box([35.8, -0.4, 0], [37.2, 1.3, 1.5], "boards/weathered", { under: true });
  kit.box([30.2, 8, 0.1], [30.3, 9, 1.15], "plain/white", { under: true });
  kit.box([18.95, -13.2, 0], [20.4, -11.9, 0.8], "boards/weathered", { under: true });
  heap(kit, [28.4, -24.4, 35, -21.6], 0.45, "timber/weathered");
  kit.fine(() => {
    for (const v of [-14.55, -14.15]) kit.beam([19.7, v, 0], [18.95, v, 2.4], 0.08, 0.08, "timber/canvas");
    for (let h = 0.3; h < 2.3; h += 0.35) kit.beam([19.68 - h * 0.31, -14.55, h], [19.68 - h * 0.31, -14.15, h], 0.05, 0.05, "timber/canvas");
  });
  // The piles along the two edges of the deck, each where the photograph has it, a cluster at the corner.
  fenders(kit, [-21.5, -20.7, -19.8, -18.8, -16.65, -15.4, -14.5, -13.7, -12.7, -12.1, -11.3, -10.5, -9.85, -9.25, -8.65, -7.8, -6.6, -5.7, -4.9, -4, -3.2, -2.3, -1.3, -0.2, 0.8, 1.75, 3.2, 4, 5.1, 5.9].map((v) => [37.8, v]), 0.35);
  fenders(kit, [[26.6, -25.3], [27.6, -25.3], [31.9, -25.3], [33.7, -25.3], [35.2, -25.3], [35.9, -25.3], [37.9, -25.2], [38.4, -24.6], [38.7, -25.5], [39.3, -24.9], [38, -23.6]], 0.6);
  kit.fine(() => { for (const z of [-0.55, -1.7]) kit.beam([26, -25.6, z], [36.4, -25.6, z], 0.16, 0.3, "timber/weathered"); });
  kit.solid(l, v0, s, v1);
});

register("yesler-warehouse", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, high = 3.75, rise = 5.1, f = shed(kit, "maroon"), h = hall(kit, { size: [w, d], high, rise, facade: f, trim: "black", over: 0.7, skin: "roof/weathered" }), [a, b, c, e] = h.path;
  painted(kit, "YESLER WHARF", [-5, -d / 2 - 0.02], [8.3, -d / 2 - 0.02], high + 0.05, 1.1);
  // Doors of the front: light boards, and a dark opening at the north corner.
  const x = (u) => u + w / 2;
  slider(kit, a, b, x(-3.2), { wide: 3.6, high: 3, skin: "weathered", trim: "weathered", brace: "" });
  slider(kit, a, b, x(6), { wide: 5.6, high: 3, skin: "weathered", trim: "weathered", brace: "" });
  gap(kit, a, b, x(-10.6), { wide: 2.4, high: 3.1, trim: "maroon" });
  // Two broad white doors under the eaves of the south side.
  const p = kit.onWall(b, c);
  for (const [x0, x1] of [[0.45, 6], [11.85, 17.3]]) {
    kit.bar(p, x0, x1, 0.4, 3.05, 0.1, "boards/white");
    kit.fine(() => kit.bar(p, (x0 + x1) / 2 - 0.05, (x0 + x1) / 2 + 0.05, 0.4, 3.05, 0.14, "plain/white"));
  }
  for (const t of [8, 20, 31]) slider(kit, e, a, t, { wide: 3.4, high: 3.2, skin: "maroon", trim: "maroon" });
  // The dark gable of a hatch that looks over the ridge.
  kit.gable([-1.9, -5.3, 1.9, -1.7], high + rise - 0.9, 1.3, { along: "u", over: 0.1, skin: "roof/weathered", trim: "black" });
  kit.fine(() => { for (const v of [-5.32, -1.68]) kit.quad([-1.9, v, high + rise - 0.9], [1.9, v, high + rise - 0.9], [1.9, v, high + rise - 0.75], [-1.9, v, high + rise - 0.75], "plain/black"); });
  // Office and baggage room at the back.
  gap(kit, c, e, w * 0.2, { wide: 3, high: 3.2, trim: "maroon" });
  const o = kit.facade({ on: "boards", paint: "maroon", trim: "white", bays: 2, window: "sash", foot: "boards", ground: "door" });
  kit.wall([w / 2 - 1, d / 2 + 0.06], [w / 2 - 11, d / 2 + 0.06], 3.5, o);
  cargo(kit, [w / 2 + 2, -d / 2, w / 2 + 6, d / 2], 16);
  cargo(kit, [-w / 2, -d / 2 - 7, w / 2, -d / 2 - 3], 9);
  // Piles along the outer edge, and a row of tall ones close together off the north corner.
  fenders(kit, Array.from({ length: 17 }, (_, i) => [-22.4 + 2.65 * i, -33.2]), 0.4, 0.4);
  fenders(kit, Array.from({ length: 20 }, (_, i) => [-33 + 0.1 * i, -33 + i]), 1.2, 0.45);
});

register("hatfield-wharf", (kit, record, plan) => {
  // A long low shed. Its first bay is open: posts, a tie beam and the frame of the roof.
  onDeck(kit);
  const { w, d } = plan.q, open = record.frame ?? 0, high = 3.95, rise = 3.5, y = -d / 2, v = y + open, g = shed(kit, "brown"), n = Math.round(d / 9.5);
  const [a, b, c, e] = corners([-w / 2, v, w / 2, d / 2]), z = high + rise;
  // The end wall under the open bay lies in black shade in CW.
  kit.wall(a, b, high, open ? shed(kit, "black") : g, { gable: rise });
  kit.wall(b, c, high, g);
  kit.wall(c, e, high, g, { gable: rise });
  kit.wall(e, a, high, g);
  kit.gable([-w / 2, y, w / 2, d / 2], high, rise, { along: "v", over: 0.45, skin: "roof/weathered", trim: "brown" });
  if (open) {
    const l = -w / 2 + 0.15, r = w / 2 - 0.15, t = y + 0.1, k = "timber/canvas";
    for (const u of [l, r]) kit.post([u, t], 0, high, 0.24, k);
    kit.beam([l - 0.15, t, high - 0.12], [r + 0.15, t, high - 0.12], 0.2, 0.26, k);
    kit.fine(() => {
      kit.beam([-1.75, t, high + rise * 0.6], [1.75, t, high + rise * 0.6], 0.14, 0.18, k);
      for (const s of [-1, 1]) {
        kit.beam([s * 1.6, t, high + rise * 0.6], [s * 0.9, t, high], 0.14, 0.16, k, { ends: false });
        kit.beam([s * (w / 2 - 0.2), t, high - 1.6], [s * (w / 2 - 1.5), t, high - 0.2], 0.13, 0.16, k, { ends: false });
        kit.beam([s * (w / 2 + 0.1), t, high], [0, t, z - 0.12], 0.14, 0.2, k, { ends: false });
      }
    });
  }
  if (open) {
    // A tall board beside the porch, its upper half white with writing that cannot be read, on a dark post.
    kit.box([-10, y + 0.3, 0], [-6.6, y + 0.45, 7.2], "boards/weathered", { under: true });
    kit.box([-9.85, y + 0.24, 3.6], [-6.6, y + 0.3, 7.1], "plain/white", { under: true });
    kit.post([-10.15, y + 0.35], 0, 7.7, 0.32, "timber/black");
    // Goods at the end of the wharf: a long pale row, a stack of dark boxes, a boat on its side, a lower row.
    heap(kit, [1, -53.4, 3.2, -45.6], 1.35, "plain/canvas");
    kit.box([4.4, -46.4, 0], [6.2, -41.2, 1.65], "boards/weathered", { under: true });
    heap(kit, [7.2, -42.3, 8.8, -38.5], 0.6, "plain/canvas");
    heap(kit, [1.6, -36.6, 5.4, -34.6], 0.9, "plain/canvas");
  }
  slider(kit, a, b, w / 2, { wide: 3.4, high: 3.3, skin: open ? "black" : "brown", trim: "brown" });
  for (let i = 0; i < n; i++) for (const [p, q] of [[b, c], [e, a]]) (kit.chance(0.2) ? gap : slider)(kit, p, q, ((i + 0.5) * (d - open)) / n, { wide: 3.1, high: 3.2, skin: "brown", trim: "brown" });
  gap(kit, c, e, w / 2, { wide: 3, high: 3.2, trim: "brown" });
  cargo(kit, [w / 2 + 1, y, w / 2 + 3, d / 2], 10);
});

register("harrington-smith", (kit, record, plan) => {
  // Two floors, dark boards and white trim. The south side of the ground floor is an open drive.
  onDeck(kit);
  const { w, d } = plan.q, floor = 3.95, high = 10.1, side = w / 2, y = d / 2, drive = 5.4, f = shed(kit, "black"), path = corners([-side, -y, side, y]), [a, b, c, e] = path;
  const g = kit.facade({ on: "boards", paint: "black", trim: "white", window: "sash", first: floor, foot: "boards", bays: 3, ground: "door" });
  kit.walls(corners([-side + drive, -y, side, y]), floor, g);
  // The front to the avenue is not seen. Its windows follow the side.
  const up = kit.facade({ on: "boards", paint: "black", trim: "white", bays: 4, window: "sash", corners: false });
  kit.wall(a, b, high - floor, up, { from: floor });
  kit.wall(b, c, high - floor, f, { from: floor });
  kit.wall(c, e, high - floor, up, { from: floor });
  kit.wall(e, a, high - floor, f, { from: floor });
  kit.quad([-side, y, floor], [-side + drive, y, floor], [-side + drive, -y, floor], [-side, -y, floor], "deck/brown");
  kit.flat(path, high, "tarroof/tar");
  kit.band(path, high - 0.05, high + 0.2, 0.18, "plain/white");
  const p = kit.onWall(e, a), at = (v) => y - v;
  // Three rows of white letters on the black band.
  kit.bar(p, 0, d, 7.52, 9.75, 0.05, "plain/black");
  const row = (text, v0, v1, z, tall) => painted(kit, text, [-side - 0.04, v0], [-side - 0.04, v1], z, tall);
  row("HARRINGTON & SMITH", 10.6, -10.6, 8.35, 1.25);
  row("WHOLESALE DEALERS IN GROCERIES & HARNESS", 10.6, -18, 7.62, 0.62);
  row("HARDWARE", -12, -17.8, 8.6, 0.8);
  kit.bar(p, 0, d, 7.4, 7.58, 0.14, "plain/white");
  kit.bar(p, 0, d, floor - 0.12, floor + 0.1, 0.14, "plain/white");
  for (const v of [-y + 0.1, y - 0.1]) kit.bar(p, at(v) - 0.1, at(v) + 0.1, 0, high, 0.1, "plain/white");
  // Tall windows, 3.75 m from one to the next, each between two white boards.
  for (let k = 0; k < 10; k++) {
    const x = at(-16.5 + 3.75 * k);
    kit.quad(p(x - 0.45, 5.4, 0.03), p(x + 0.45, 5.4, 0.03), p(x + 0.45, 7.4, 0.03), p(x - 0.45, 7.4, 0.03), "glass/black");
    for (const s of [-1, 1]) kit.bar(p, x + s * 0.55 - 0.12, x + s * 0.55 + 0.12, 5.35, 7.42, 0.1, "plain/white");
  }
  // Posts with two arms under the upper floor.
  for (let k = 0; k <= 10; k++) {
    const v = Math.min(y - 0.12, -y + 0.12 + 3.75 * k), n = [-side + 0.12, v];
    kit.post(n, 0, k && k < 10 ? 2.3 : floor, 0.26, "plain/white");
    if (k && k < 10) for (const s of [-1, 1]) kit.beam([n[0], v, 2.2], [n[0], v + s * 1.3, floor - 0.1], 0.18, 0.2, "plain/white", { ends: false });
  }
  kit.bar(p, 0, d, 0, 0.16, 0.06, "plain/white");
  cargo(kit, [-side - 4, -y + 4, -side - 1.5, y - 3], 10);
});

register("yesler-storehouse", (kit, record, plan) => {
  // Two tall floors of dark boards. The wall to the south stands over the roof, which falls to the north.
  onDeck(kit);
  const { w, d } = plan.q, u = w / 2, v = d / 2, high = 13, low = 8.8, f = shed(kit, "maroon"), [a, b, c, e] = corners([-u, -v, u, v]), S = [e, a];
  kit.wall(...S, high, f);
  kit.wall(a, b, low, f, { top: [[w, low], [5, high], [0, high]] });
  kit.wall(b, c, low, f);
  kit.wall(c, e, low, f, { top: [[w, high], [w - 5, high], [0, low]] });
  kit.plane([[-u, -v, high - 0.05], [-u + 5, -v, high - 0.05], [-u + 5, v, high - 0.05], [-u, v, high - 0.05]], "tarroof/weathered");
  kit.plane([[-u + 5, -v, high], [u + 0.3, -v, low], [u + 0.3, v, low], [-u + 5, v, high]], "tarroof/weathered");
  for (const z of [11.05, 7.67, 4.63, 1.56, -1.34, -4.47, -7.43, -10.21]) sash(kit, ...S, v - z - 0.55, v - z + 0.55, 6.85, 8.85);
  // Two square shutters under the eaves.
  const p = kit.onWall(...S);
  for (const z of [6.1, -5.9]) {
    kit.bar(p, v - z - 0.85, v - z + 0.85, 9.9, 11.4, 0.05, "boards/weathered");
    kit.fine(() => { for (const [l, r, y0, y1] of [[-0.95, 0.95, 9.8, 9.95], [-0.95, 0.95, 11.35, 11.5], [-0.95, -0.8, 9.8, 11.5], [0.8, 0.95, 9.8, 11.5]]) kit.bar(p, v - z + l, v - z + r, y0, y1, 0.08, "plain/white"); });
  }
  for (const x of [5, 12, 18.5]) slider(kit, ...S, x, { wide: 3, high: 3.2, skin: "maroon", trim: "maroon" });
  gap(kit, a, b, w / 2, { wide: 3, high: 3.2, trim: "maroon" });
});

register("hibbard-store", (kit, record, plan) => {
  // The lower store beside it. The wall with the name is seen, the rest is a guess.
  onDeck(kit);
  const { w, d } = plan.q, high = 9.6, f = shed(kit, "maroon"), path = corners([-w / 2, -d / 2, w / 2, d / 2]), [a, , , e] = path;
  kit.walls(path, high, f);
  kit.flat(path, high, "tarroof/tar");
  painted(kit, "C. L. HIBBARD", [-w / 2 - 0.03, 3.3], [-w / 2 - 0.03, -3.8], 7.5, 0.85);
  slider(kit, e, a, d / 2, { wide: 3, high: 3.2, skin: "maroon", trim: "maroon" });
});

register("machinery-supplies", (kit, record, plan) => {
  // Two rows of white letters with upright boards between them, along the side to the south.
  warehouse(kit, plan);
  const { w, d } = plan.q, a = [w / 2 + 0.12, -d / 2], b = [w / 2 + 0.12, d / 2], p = kit.onWall(a, b), at = (v) => v + d / 2;
  kit.quad(p(0, 0, 0), p(d, 0, 0), p(d, 10.1, 0), p(0, 10.1, 0), "boards/black");
  painted(kit, "ENGINEERS SUPPLIES", [a[0] + 0.02, -0.4], [a[0] + 0.02, d / 2 - 0.3], 9.1, 0.85);
  kit.fine(() => { for (let x = at(-4); x < d - 0.2; x += 0.95) kit.bar(p, x, x + 0.3, 6.5, 8.7, 0.06, "boards/weathered"); });
});

register("commission-house", (kit, record, plan) => {
  // Two floors under a flat roof. The upper floor has a round-headed window every 1.7 metres.
  block(kit, plan);
  const { w, d } = plan.q, [, , c, e] = corners([-w / 2, -d / 2, w / 2, d / 2]), p = kit.onWall(c, e), high = plan.high, out = 0.07;
  kit.quad(p(0, 0, out), p(w, 0, out), p(w, high + 1.05, out), p(0, high + 1.05, out), "boards/grey");
  kit.bar(p, 0, w, high + 0.75, high + 1.1, 0.35, "plain/cream");
  const [from, to] = record.lights ?? [0, 1], n = Math.floor(((to - from) * w - 1) / 1.7);
  for (let i = 0; i < n; i++) {
    const x = from * w + ((i + 0.5) * (to - from) * w) / n, y0 = 6.2, y1 = 7.9, arc = Array.from({ length: 7 }, (_, k) => [x + 0.36 * Math.cos((k * Math.PI) / 6), y1 + 0.36 * Math.sin((k * Math.PI) / 6)]);
    kit.quad(p(x - 0.36, y0, 0.1), p(x + 0.36, y0, 0.1), p(x + 0.36, y1, 0.1), p(x - 0.36, y1, 0.1), "glass/black");
    kit.plane(arc.map(([s, y]) => p(s, y, 0.1)), "glass/black");
    kit.fine(() => {
      for (const s of [-0.45, 0.45]) kit.bar(p, x + s - 0.1, x + s + 0.1, y0, y1, 0.16, "plain/cream");
      kit.arch(c, e, { at: x, foot: y1, wide: 0.9, high: 0.45, thick: 0.2, out: 0.16, skin: "plain/cream" });
    });
  }
});

register("douthitt-rising", (kit, record, plan) => {
  // Its lower floors stand, with two pairs of lights to the west. The front is a guess.
  const { w, d } = plan.q, high = 9.6, path = corners([-w / 2, -d / 2, w / 2, d / 2]), [a, b, c, e] = path, bare = kit.facade({ on: "brick", paint: "brick", trim: "brick", bays: 0, foot: "wall" });
  kit.wall(a, b, high, kit.facade({ on: "brick", paint: "brick", trim: "sandstone", bays: 5, storeys: 2, first: 4.7, window: "brick", foot: "wall", lit: 0 }));
  kit.wall(b, c, high, bare);
  kit.wall(e, a, high, bare);
  readWall(kit, c, e, high, { skin: "brick/buff", cols: [[7.6, 5.8, 2], [4, 2.2, 2], [-0.6, -2.4, 2], [-4.2, -6, 2]], rows: [[18.4, 20.7], [22.3, 25.2]], lit: 0 });
  kit.flat(path, 8.6, "deck/plank");
  // Poles of a scaffold.
  kit.fine(() => { for (const u of [-w / 2 + 0.5, -3, 3, w / 2 - 0.5]) kit.post([u, -d / 2 - 0.9], 0, high + 1.6, 0.16, "timber/weathered"); });
});

// The west walls of three blocks on First Avenue: broad lights between piers, light bands below them.
const backs = {
  "noyes-block": { skin: "brick/tan", cols: [[16.9, 13, 3], [12, 0.2, 7], [-1, -11.6, 6], [-14, -18, 3]], rows: [[7.4, 9.9], [11.4, 13.9], [15.7, 17.8], [19.4, 21.8]] },
  "knipe-building": { skin: "brick/tan", cols: [[3, -0.4, 2], [-0.9, -4.3, 2]], rows: [[7.4, 9.7], [11.5, 13.6], [15.4, 17.5], [19.6, 21.7]] },
  "campbell-block": { skin: "brick/buff", cols: [[0.5, -2.6, 2]], rows: [[7.2, 10.2], [11.3, 14.3], [15.6, 18.4], [19.8, 22.3]] },
};
const backed = (name) => (kit, record, plan) => {
  const look = backs[name];
  block(kit, plan);
  const { w, d } = plan.q, top = plan.high + 1.1, [, , c, e] = corners([-w / 2, -d / 2, w / 2, d / 2]);
  readWall(kit, c, e, top, { ...look, trim: "cream", out: 0.12 });
  const p = kit.onWall(c, e);
  kit.bar(p, 0, w, top - 0.5, top + 0.05, 0.4, "plain/cream");
  if (name === "noyes-block") for (const u of [17.6, 12.5, -0.4, -12.8]) kit.bar(p, w / 2 - u - 0.4, w / 2 - u + 0.4, 0, top - 0.5, 0.3, "brick/tan");
};
register("noyes-block", backed("noyes-block"));
register("knipe-building", backed("knipe-building"));
register("campbell-block", backed("campbell-block"));

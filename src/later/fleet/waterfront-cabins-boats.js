// The boats at the wharf below the hillside of cabins, as photograph DD has them:
// four open boats with something heaped in them under canvas, and a small sloop
// with her sails off. s runs along the wharf to the south, metres from the first boat.
import { boat, hull, mix, rope, spar } from "./kit.js";

const { PI, abs, cos, sin } = Math;

// Canvas over a heap, from s0 to s1. tops are its heights above the water from end to end.
function heap(b, [s0, s1], l, half, foot, tops, paint, fine) {
  const n = fine ? 10 : 5, m = fine ? 8 : 4, last = tops.length - 1;
  b.surface(paint, Array.from({ length: n + 1 }, (_, i) => {
    const x = i / n, k = Math.min(last - 1, Math.floor(x * last)), top = mix(tops[k], tops[k + 1], x * last - k), end = (1 - abs(2 * x - 1) ** 6) ** 0.5;
    return Array.from({ length: m + 1 }, (_, j) => {
      const a = (PI * j) / m, fold = 1 + 0.05 * sin(7 * x + 5 * j) * (j % m ? 1 : 0);
      return [mix(s0, s1, x), l + half * cos(a) * (0.55 + 0.45 * end) * fold, foot + (top - foot) * sin(a) ** 0.8 * fold * (0.15 + 0.85 * end)];
    });
  }));
}
function wharfBoats(b, spec, fine) {
  for (const { at: [s0, s1], l = 0, paint, load, tops, canvas } of spec.covered) {
    const long = s1 - s0, mid = (s0 + s1) / 2;
    boat(b, mid, l, -0.16, long, { paint, cover: null, beam: 1.7, deep: 0.72 }, fine);
    heap(b, load, l, 0.86, 0.4, tops, canvas, fine);
  }
  for (const [s0, s1, l] of spec.rafts) for (let k = 0; k < 3; k++) b.box("board", [s0, s1], [l + k * 0.62, l + k * 0.62 + 0.55], [-0.2, 0.28]);
  const { at: [s0, s1], l, mast, high, boom, gaff } = spec.sloop, long = s1 - s0;
  const move = (p) => [p[0] + s0, p[1] + l, p[2]], own = Object.create(b);
  for (const name of ["surface", "face"]) own[name] = (paint, ...rest) => b[name](paint, ...(name === "surface" ? [rest[0].map((row) => row.map(move)), ...rest.slice(1)] : rest.map((p) => (Array.isArray(p) ? move(p) : p))));
  own.turned = (paint, a, c, ...rest) => b.turned(paint, move(a), move(c), ...rest);
  own.box = (paint, s, w, z) => b.box(paint, s.map((v) => v + s0), w.map((v) => v + l), z);
  hull(own, { long, beam: 2.1, free: [0.62, 0.5, 0.85], bulwark: 0.12, rake: 0.15, over: 0.1, stern: "square", flat: 0.7, bands: [["black", 0.1], ["white", 1]] }, fine);
  // The low cuddy before the well.
  own.box("white", [long * 0.5, long * 0.8], [-0.7, 0.7], [0.45, 1.08]);
  own.box("board", [long * 0.49, long * 0.81], [-0.76, 0.76], [1.08, 1.14]);
  const step = [mast - s0, 0, 0.6], top = [mast - s0 - 0.1, 0, high];
  spar(own, "ash", step, top, 0.075, 0.045, fine ? 7 : 4);
  for (const [[s, z], [t, y], r] of [[...boom, 0.06], [...gaff, 0.05]]) spar(own, "ash", [s - s0, 0.1, z], [t - s0, -0.1, y], r, r * 0.7, fine ? 6 : 4);
  rope(own, top, [long, 0, 0.9], 0.012);
  for (const side of [-1, 1]) rope(own, [top[0], 0, high * 0.85], [step[0] - 0.4, side * 0.95, 0.6], 0.012);
  rope(own, [boom[1][0] - s0, 0, boom[1][1]], [top[0], 0, high * 0.95], 0.012);
}

// Read off the photograph along the front of the wharf, where a metre is 76 pixels of the scan.
export const wharfBoatsDD = {
  "boats-dd": {
    draw: wharfBoats, look: "photograph DD", floats: true, long: 0, beam: 0,
    covered: [
      { at: [0.0, 4.67], l: -1.2, paint: "black", load: [0.38, 3.22], tops: [1.55, 1.5, 0.95, 0.8], canvas: "board" },
      { at: [13.67, 17.73], paint: "black", load: [13.77, 17.44], tops: [1.5, 2.0, 1.6, 1.1], canvas: "walnut" },
      { at: [20.94, 25.12], paint: "black", load: [21.23, 23.8], tops: [1.05, 1.3, 1.65, 1.2], canvas: "cream" },
      { at: [25.0, 30.0], l: -0.9, paint: "white", load: [25.18, 28.28], tops: [1.2, 1.75, 1.7, 1.5], canvas: "black" },
    ],
    rafts: [[9.95, 13.51, 0.3], [17.47, 20.9, 0.3]],
    sloop: { at: [3.22, 9.85], l: 0.2, mast: 8.89, high: 8.85, boom: [[8.89, 1.35], [2.69, 2.7]], gaff: [[8.76, 1.5], [1.11, 2.6]] },
  },
};

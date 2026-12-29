// Two halls of wood.
//
// armory-hall: the armory of the National Guard on Union Street between Third and Fourth,
// built in 1888 and used for every great meeting after the fire of 1889. The map of 1893
// gives the plan, 24 feet to the eaves and the open roof. The front follows two
// photographs (Seattle Photograph Collection 1562 and 146), the long side the same.
// Guessed: the back.
//
// turner-hall: the hall of the German gymnasts on Jefferson Street, built in 1886. Plan off
// the map of 1893. The front is measured in GY, up Jefferson Street from Third: five bays, a deep
// cornice, and a hood that curves up to a point with nine balls along it. ET has the same line
// from behind, and EP the height of its top. The words under the cornice cannot be read.
import { register } from "./index.js";
import { corners, onto, raised, volume } from "./public-parts.js";
import { opening } from "./church-parts.js";

// A wall of pieces with a round opening left out, for deep arches.
function arched(kit, p, x0, x1, y0, y1, c, r, spring, skin) {
  for (let k = 0; k < 12; k++) {
    const a = c - r + (k * r) / 6, b = a + r / 6, y = (x) => spring + Math.sqrt(Math.max(0, r * r - (x - c) ** 2));
    kit.plane([p(a, y(a)), p(b, y(b)), p(b, y1), p(a, y1)], skin);
  }
  for (const [a, b] of [[x0, c - r], [c + r, x1]]) if (b - a > 0.02) kit.quad(p(a, y0), p(b, y0), p(b, y1), p(a, y1), skin);
}

register("armory-hall", (raw) => raised(raw, 0.5, [0, -28.5], [[-12, -27.5], [12, -27.5], [12, 27.5], [-12, 27.5]], (kit) => {
  const eave = 7.6, rise = 5.6, trim = "sage", line = "plain/sage", w = 24, x0 = -12, f = -27.5, tw = 3.6;
  const side = kit.facade({ on: "clapboard", paint: "grey", trim, storeys: 2, first: 3.8, window: "sash", every: 5, corners: true, belts: true, foot: "boards", lit: 0.2 }), none = { ...side, every: 0, bays: 0 };
  volume(kit, [-12, f, 12, 27.5], 0, eave, { all: side, front: null, back: { ...side, every: 0, bays: 5 } }, { roof: "gable", rise, over: 0.3, ends: [-0.1, 0.4], trim });
  const a = [x0, f], b = [12, f], p = onto(kit, a, b);
  // Left open in the middle, where the arches are.
  kit.wall(a, [-3, f], eave, none, { top: [[9, eave + rise * 0.75], [0, eave]] });
  kit.wall([3, f], b, eave, none, { top: [[9, eave], [0, eave + rise * 0.75]] });
  // The two halves of the front between towers and middle: two windows to each floor.
  for (const u of [-8.4, 3]) kit.wall([u, f - 0.05], [u + 5.4, f - 0.05], eave, { ...side, every: 0, bays: 2, window: "lintel", top: "round", corners: false });
  kit.fine(() => {
    kit.bar(p, 0, w, eave - 0.3, eave + 0.35, 0.3, line);
    for (let x = tw; x < w - tw; x += 0.42) if (Math.abs(x - 12) > 3.2) kit.bar(p, x, x + 0.2, eave + 0.35, eave + 0.55, 0.3, line);
    // Blocks along the slope of the gable.
    for (const s of [-1, 1]) {
      kit.beam(p(12 + s * 12, eave + 0.1, 0.2), p(12, eave + rise + 0.1, 0.2), 0.4, 0.45, line);
      for (let i = 2; i < 17; i++) kit.box([...p(12 + s * (12 - i * 0.62) - 0.12, 0, 0.42).slice(0, 2), eave + (i * 0.62 * rise) / 12 - 0.55], [...p(12 + s * (12 - i * 0.62) + 0.12, 0, 0).slice(0, 2), eave + (i * 0.62 * rise) / 12 - 0.2], line, { under: true });
    }
  });
  // The corner towers: a round window high up, a heavy cap with a small gable.
  const top = eave + 3.7;
  for (const u of [-12.2, 12.2 - tw]) {
    const r = [u, f - 0.35, u + tw, f + tw - 0.35], path = corners(r), q = onto(kit, path[0], path[1]);
    const tower = (high) => volume(kit, r, 0, high, { all: none, front: { ...side, every: 0, bays: 1, window: "sash", top: "tall", ground: u > 0 ? "door" : "same", door: 0 } });
    // In photograph CY of 1903 the towers no longer rise over the eave.
    kit.during(1901, 3000, () => { tower(eave + 0.3); kit.flat(path, eave + 0.3, "tinroof/tin"); });
    kit.during(0, 1901, () => {
      tower(top);
      kit.flat(path, top, "tinroof/tin");
      kit.cornice(path, top - 1, { high: 1, out: 0.6, skin: trim, style: "bracket", every: 0.6 });
      kit.fine(() => {
        kit.band(path, top - 1.7, top - 1.5, 0.12, line);
        kit.band(path, 3.7, 3.95, 0.12, line);
        const c = tw / 2;
        kit.arch(path[0], path[1], { at: c, foot: 4.4, wide: 1.7, high: 3.1, thick: 0.4, out: 0.2, skin: line, sides: 14 });
        kit.plane([q(c - 1.1, top, 0.4), q(c + 1.1, top, 0.4), q(c, top + 1.1, 0.4)], line);
        for (const [x, y] of path) kit.box([x - 0.25, y - 0.25, top], [x + 0.25, y + 0.25, top + 0.75], line);
      });
      kit.cylinder([u + c0(tw), f + 1.4], top, top + 3.6, 0.05, 0.03, { sides: 6, skin: "white" });
    });
  }
  // The middle: a carriage way below, a balcony, a niche two floors high under an arch and
  // a stepped top with a gable and a flagstaff.
  const m = [-3, f - 0.8, 3, f + 1.6], mp = corners(m), q = onto(kit, mp[0], mp[1]), cap = eave + 5.9, skin = "clapboard/grey";
  for (const [i, j] of [[1, 2], [3, 0]]) kit.wall(mp[i], mp[j], cap, none);
  kit.wall(mp[2], mp[3], cap - eave, none, { from: eave, foot: 0 });
  arched(kit, q, 0, 6, kit.ground(0, f - 1) - 0.2, 3.7, 3, 1.75, 1.35, skin);
  kit.quad(q(1.25, -0.5, -1.4), q(4.75, -0.5, -1.4), q(4.75, 3.3, -1.4), q(1.25, 3.3, -1.4), "plain/black");
  kit.wall([m[0], m[1]], [m[2], m[1]], 3.3, { ...none, storeys: 1, first: 0, bays: 3, window: "tall", belts: false, corners: false }, { from: 3.7, foot: 0 });
  arched(kit, q, 0, 6, 7, cap, 3, 1.85, eave + 2.3, skin);
  kit.quad(q(1.1, 7, -1.2), q(4.9, 7, -1.2), q(4.9, eave + 4.3, -1.2), q(1.1, eave + 4.3, -1.2), "clapboard/slate");
  kit.quad(q(1.1, 7, 0), q(4.9, 7, 0), q(4.9, 7, -1.2), q(1.1, 7, -1.2), "deck/plank");
  kit.quad(q(1.15, 7, 0), q(1.15, 7, -1.2), q(1.15, eave + 2.4, -1.2), q(1.15, eave + 2.4, 0), skin);
  kit.quad(q(4.85, 7, -1.2), q(4.85, 7, 0), q(4.85, eave + 2.4, 0), q(4.85, eave + 2.4, -1.2), skin);
  kit.box([m[0] + 0.6, m[1] - 1, 6.8], [m[2] - 0.6, m[1], 7.05], line, { under: true });
  kit.flat(mp, cap, "tinroof/tin");
  kit.cornice(mp, cap - 0.9, { high: 0.95, out: 0.6, skin: trim, style: "bracket", every: 0.65 });
  kit.box([-1.7, m[1] + 0.2, cap], [1.7, m[1] + 1.4, cap + 1.7], skin);
  kit.plane([q(1, cap + 1.7, 0), q(5, cap + 1.7, 0), q(3, cap + 3, 0)], line);
  kit.plane([q(5, cap + 1.7, -1.2), q(1, cap + 1.7, -1.2), q(3, cap + 3, -1.2)], line);
  for (const s of [-1, 1]) kit.plane(s < 0 ? [q(1, cap + 1.7, 0), q(3, cap + 3, 0), q(3, cap + 3, -1.2), q(1, cap + 1.7, -1.2)] : [q(3, cap + 3, 0), q(5, cap + 1.7, 0), q(5, cap + 1.7, -1.2), q(3, cap + 3, -1.2)], "roof/shingle");
  kit.cylinder([0, m[1] + 0.8], cap + 2.4, cap + 9, 0.09, 0.04, { sides: 6, skin: "white" });
  kit.fine(() => {
    kit.arch(mp[0], mp[1], { at: 3, foot: 7, wide: 3.7, high: eave - 4.7 + 1.85, thick: 0.45, out: 0.18, skin: line, sides: 16 });
    kit.arch(mp[0], mp[1], { at: 3, foot: -0.4, wide: 3.5, high: 3.5, thick: 0.35, out: 0.12, skin: line, sides: 16 });
    for (const x of [0.4, 5.6]) kit.bar(q, x - 0.35, x + 0.35, 0, cap - 1, 0.16, line);
    kit.rail([m[0] + 0.65, m[1] - 0.95], [m[2] - 0.65, m[1] - 0.95], 7.05, { skin: trim, pattern: "spindles" });
    for (const x of [1, 3, 5]) kit.beam(q(x, 5.9, 0.05), q(x, 6.8, 0.9), 0.16, 0.2, line);
    kit.sign("ARMORY HALL", [m[0] + 1.2, m[1] - 0.02], [m[2] - 1.2, m[1] - 0.02], 3.85, 0.5, { ink: "white", board: "black", out: 0.1 });
    for (const u of [-1.7, 1.45]) kit.box([u, m[1] + 0.1, cap], [u + 0.25, m[1] + 0.4, cap + 1.7], line);
  });
  kit.fine(() => kit.box([-1.75, m[1] - 1.6, kit.ground(0, m[1] - 1) - 0.1], [1.75, m[1] + 1.4, kit.ground(0, m[1] - 1) + 0.05], "deck/plank"));
  // Ventilators on the ridge, chimneys of the stoves, the annex on the east side.
  for (const v of [-12, 0, 12]) kit.gable([-0.9, v - 1.4, 0.9, v + 1.4], eave + rise, 0.8, { along: "v", over: 0.2, trim });
  for (const v of [-6, 8, 20]) kit.chimney([11.2, v], eave, eave + 3);
  volume(kit, [-14.5, -22, -12, -17], 0, 6.8, { ...none, bays: 1, window: "sash" }, { roof: "lean", trim });
  kit.lean([-14.5, -22, -12, -17], 6.8, 7.5, { up: "right", trim });
}));
function c0(w) { return w / 2; }

register("turner-hall", (kit) => {
  const eave = 9.4, rise = 4.15, trim = "tan", line = "plain/tan", rect = [-8.5, -16.7, 10.3, 16.3], w = 18.8, base = 10.5;
  const wall = kit.facade({ on: "clapboard", paint: "buff", trim, storeys: 2, first: 4.4, window: "tall", every: 4.6, corners: true, foot: "stone", lit: 0.3 }), none = { ...wall, every: 0, bays: 0 };
  volume(kit, rect, 0, eave, { all: wall, front: null, right: { ...none, paint: "weathered" }, back: { ...wall, every: 0, bays: 3 } }, { roof: "gable", rise, over: 0.4, ends: [-0.2, 0.4], trim });
  // The west wall is dark and has a single window, in photographs EP and ET.
  opening(kit, [10.3, -16.7], [10.3, 16.3], { x: 19.6, y: 0.7, w: 0.95, h: 3.1, trim: "white", ring: 0.1, bars: [2, 2] });
  const a = [rect[0] - 0.2, rect[1] - 0.15], b = [rect[2] + 0.2, rect[1] - 0.15], l = w + 0.4, p = onto(kit, a, b), c = l / 2;
  kit.wall(a, b, base, none);
  // One side of the gable from its lip down to the cornice, with the clapboards behind it.
  const curve = [[2.85, 12.95], [2.6, 12.65], [2.95, 12.4], [3.45, 12], [4.2, 11.35], [4.75, 11.05], [5.5, 10.85], [5.5, base]];
  const shape = [[5.5, base], ...curve.slice(0, -1).reverse(), [0, 13.65], ...curve.slice(0, -1).map(([x, y]) => [-x, y]), [-5.5, base]];
  kit.plane(shape.map(([x, y]) => p(c + x, y)), "clapboard/buff");
  kit.plane(shape.map(([x, y]) => p(c + x, y, -0.3)).reverse(), "boards/weathered");
  for (let i = 1; i < shape.length; i++) {
    const [g, h] = [shape[i - 1], shape[i]], at = (q, o, d = 0) => p(c + q[0], q[1] - d, o);
    kit.quad(at(g, 0.6), at(h, 0.6), at(h, -0.32), at(g, -0.32), "tinroof/tin");
    kit.quad(at(h, 0.6, 0.16), at(g, 0.6, 0.16), at(g, 0, 0.16), at(h, 0, 0.16), "plain/brown");
    kit.quad(at(g, 0.6, 0.16), at(h, 0.6, 0.16), at(h, 0.6), at(g, 0.6), line);
  }
  // The cornice, dark below, and the blocks at its corners and at the feet of the gable.
  kit.cornice([a, b], base - 0.75, { high: 0.75, out: 0.65, skin: trim, style: "bracket", every: 0.9, closed: false });
  const block = (x, y0, y1, h) => { const [q, r] = [p(c + x - h, 0, 0.3), p(c + x + h, 0, -0.35)]; kit.box([q[0], q[1], y0], [r[0], r[1], y1], line); };
  for (const s of [-1, 1]) { block(s * 6.1, base, 11.15, 0.45); block(s * 9.35, base - 0.1, 10.75, 0.3); }
  block(0, 13.3, 13.85, 0.4);
  kit.fine(() => {
    // Balls that come to a point, each with a small one on top.
    const ball = (x, y, r = 0.3) => kit.lathe(p(c + x, 0, 0).slice(0, 2), [[r * 0.35, y - 0.1], [r * 0.45, y + r * 0.5], [r, y + r * 1.4], [r * 0.95, y + r * 1.9], [r * 0.2, y + r * 2.6], [r * 0.15, y + r * 3.2], [r * 0.4, y + r * 3.6], [0.02, y + r * 4.2]], { sides: 8, skin: "tan" });
    ball(0, 13.85);
    for (const s of [-1, 1]) { ball(s * 2.6, 13.05); ball(s * 6.1, 11.15); ball(s * 9.35, 10.75); }
    kit.cylinder(p(c - 0.15, 0, -0.1).slice(0, 2), 13.5, 18.5, 0.05, 0.03, { sides: 5, skin: "plain/white" });
    // A small pointed hood on the middle of the cornice.
    kit.plane([p(c - 1.1, base, 0.3), p(c + 1.1, base, 0.3), p(c, 11.25, 0.3)], line);
    for (const s of [-1, 1]) { const q = [p(c + s * 1.25, base, 0.42), p(c, 11.35, 0.42), p(c, 11.35, 0), p(c + s * 1.25, base, 0)]; kit.plane(s < 0 ? q.reverse() : q, "tinroof/tin"); }
    // Two bays of tall windows at each side, the upper ones over a panel, and plain boards in the middle.
    for (const x of [-7.1, -4.5, 4.5, 7.1]) {
      opening(kit, a, b, { x: c + x, y: 6.3, w: 0.95, h: 1.7, trim, ring: 0.12, bars: [1, 2] });
      opening(kit, a, b, { x: c + x, y: 2.6, w: 0.95, h: 2.6, trim, ring: 0.12, bars: [1, 2] });
      kit.bar(p, c + x - 0.6, c + x + 0.6, 5.2, 5.34, 0.12, line); kit.bar(p, c + x - 0.5, c + x + 0.5, 5.4, 6.15, 0.04, line);
    }
    for (const x of [-2.35, 2.15]) kit.bar(p, c + x, c + x + 0.2, 0, base - 0.8, 0.1, line);
    // Jefferson Street climbs along the front, to the height of the sill of the door.
    kit.bar(p, 0, l, 1.45, 1.6, 0.1, line);
    // The way in, tall and dark with round shoulders, under a flat hood.
    kit.bar(p, c - 2.4, c + 2.4, 5.4, 5.65, 0.45, line);
    kit.plane([[-1.6, 1.8], [1.6, 1.8], [1.6, 4.5], [1.45, 4.9], [1.05, 5.2], [-1.05, 5.2], [-1.45, 4.9], [-1.6, 4.5]].map(([x, y]) => p(c + x, y, 0.03)), "plain/black");
    for (const x of [-1.75, 1.6]) kit.bar(p, c + x, c + x + 0.15, 1.6, 5.35, 0.12, line);
    kit.bar(p, c - 8.2, c - 5.3, 5.3, 6.1, 0.5, "plain/black"); kit.letters("LODGING", p(c - 8.05, 0, 0.5).slice(0, 2), p(c - 5.45, 0, 0.5).slice(0, 2), 5.68, 0.32, { ink: "white", out: 0.03, font: 0 });
  });
  kit.box([-0.9, a[1] - 1, 0.4], [2.7, a[1], 1.7], "deck/plank");
  volume(kit, [-8.5, 16.3, 10.3, 17.9], 0, 3.4, { all: { ...none, storeys: 1, first: 0 }, front: null }, { roof: "flat" });
  for (const v of [-6, 7]) kit.chimney([-7.6, v], eave, eave + 3.4);
});

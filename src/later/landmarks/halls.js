// Two halls of wood.
//
// armory-hall: the armory of the National Guard on Union Street between Third and Fourth,
// built in 1888 and used for every great meeting after the fire of 1889. The map of 1893
// gives the plan, 24 feet to the eaves and the open roof. The front follows two
// photographs (Seattle Photograph Collection 1562 and 146), the long side the same.
// Guessed: the back.
//
// turner-hall: the hall of the German gymnasts on Jefferson Street, built in 1886. Plan off
// the map of 1893. One later photograph, taken from below on the street, shows the front at
// a sharp angle. Its curves and its windows are drawn after that as well as one can.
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

register("turner-hall", (raw) => raised(raw, 0.9, [0, -18], [[-8.5, -16.7], [10.3, -16.7], [10.3, 17.6], [-8.5, 17.6]], (kit) => {
  const first = 4.4, eave = 9.4, rise = 4.15, trim = "tan", line = "plain/tan", rect = [-8.5, -16.7, 10.3, 17.6], w = 18.8;
  const wall = kit.facade({ on: "clapboard", paint: "buff", trim, storeys: 2, first, window: "tall", every: 4.6, corners: true, foot: "stone", lit: 0.3 }), none = { ...wall, every: 0, bays: 0 };
  volume(kit, rect, 0, eave, { all: wall, front: null, right: { ...none, paint: "weathered" }, back: { ...wall, every: 0, bays: 3 } }, { roof: "gable", rise, over: 0.4, ends: [-0.2, 0.4], trim });
  // The west wall is dark and has a single window, in photographs EP and ET.
  opening(kit, [10.3, -16.7], [10.3, 17.6], { x: 21.6, y: 0.7, w: 0.95, h: 3.1, trim: "white", ring: 0.1, bars: [2, 2] });
  // The false front: five bays with pilasters, above them steps and a round top.
  const a = [rect[0] - 0.2, rect[1] - 0.15], b = [rect[2] + 0.2, rect[1] - 0.15], l = w + 0.4, p = onto(kit, a, b), c = l / 2, sill = 10.3;
  kit.wall(a, b, sill, { ...none, bays: 5, window: "tall", top: "round", ground: "same" });
  const half = [[c, 0], [c, 0.4], [c - 1.7, 0.4], [c - 2, 1.9], [c - 3.6, 2.4], [c - 4, 3.5], ...Array.from({ length: 6 }, (_, i) => [4.3 * Math.cos(((i + 1) * Math.PI) / 14), 3.5 + 2.7 * Math.sin(((i + 1) * Math.PI) / 14)])];
  const shape = [...half, [0, 6.2], ...half.map(([x, y]) => [-x, y]).reverse()];
  kit.plane(shape.map(([x, y]) => p(c + x, sill + y)), "clapboard/buff");
  kit.plane(shape.map(([x, y]) => p(c + x, sill + y, -0.3)).reverse(), "boards/weathered");
  for (let i = 1; i < shape.length; i++) {
    const [g, h] = [shape[i - 1], shape[i]];
    kit.quad(p(c + g[0], sill + g[1], 0.18), p(c + h[0], sill + h[1], 0.18), p(c + h[0], sill + h[1], -0.32), p(c + g[0], sill + g[1], -0.32), "tinroof/tin");
    kit.fine(() => kit.beam(p(c + g[0], sill + g[1] - 0.12, 0.1), p(c + h[0], sill + h[1] - 0.12, 0.1), 0.2, 0.25, line));
  }
  kit.cornice([a, b], sill - 0.5, { high: 0.8, out: 0.6, skin: trim, style: "bracket", every: 0.7, closed: false });
  const ball = (x, y, r) => {
    const [u, v] = p(x, 0, -0.1), z = sill + y;
    kit.box([u - r * 0.9, v - r * 0.9, z], [u + r * 0.9, v + r * 0.9, z + r * 1.4], line);
    kit.lathe([u, v], [[r * 0.4, z + r * 1.4], [r * 0.95, z + r * 2], [r * 0.95, z + r * 2.7], [r * 0.3, z + r * 3.3], [0.02, z + r * 4.2]], { sides: 10, skin: "tan" });
  };
  kit.fine(() => {
    for (const s of [-1, 1]) {
      ball(c + s * (c - 0.5), 0.4, 0.32);
      ball(c + s * (c - 2.6), 2.2, 0.3);
      ball(c + s * 4.6, 3.6, 0.34);
    }
    ball(c, 6.2, 0.38);
    for (let i = 0; i <= 5; i++) {
      const x = Math.min(l - 0.35, Math.max(0.35, (i * l) / 5));
      kit.bar(p, x - 0.28, x + 0.28, 0, sill - 0.5, 0.16, line);
      kit.bar(p, x - 0.4, x + 0.4, sill - 1, sill - 0.6, 0.24, line);
    }
    kit.bar(p, 0, l, first - 0.1, first + 0.25, 0.2, line);
    kit.letters("TURN HALLE", [a[0] + 5, a[1]], [b[0] - 5, b[1]], sill + 1, 1.05, { ink: "brown", out: 0.08 });
    kit.arch(a, b, { at: c, foot: sill + 2.9, wide: 1.5, high: 1.9, thick: 0.3, out: 0.12, skin: line });
    kit.bar(p, c - 0.6, c + 0.6, sill + 3, sill + 4.2, 0.05, "plain/black");
    // The great door in the middle.
    kit.bar(p, c - 1.45, c + 1.45, 0, 2.6, 0.18, "plain/brown");
    kit.plane(Array.from({ length: 11 }, (_, i) => p(c + 1.45 * Math.cos((i * Math.PI) / 10), 2.6 + 1.3 * Math.sin((i * Math.PI) / 10), 0.18)), "plain/black");
    kit.arch(a, b, { at: c, foot: 0, wide: 2.9, high: 4, thick: 0.4, out: 0.3, skin: line, sides: 14 });
  });
  kit.steps([a[0] + c, a[1]], [0, -1], { wide: 3.6, skin: "plank" });
  volume(kit, [-8.5, 17.6, 10.3, 19.2], 0, 3.4, { all: { ...none, storeys: 1, first: 0 }, front: null }, { roof: "flat" });
  for (const v of [-4, 9]) kit.chimney([-7.6, v], eave, eave + 3.4);
}));

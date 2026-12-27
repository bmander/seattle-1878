// The King County Court House on First Hill, Seventh to Eighth between Terrace and Alder,
// architect Willis A. Ritchie, opened in June 1891. Its tower was the highest thing in the
// view. Taken down in 1930 and 1931.
//
// Measured: the plan with its three pavilions, the portico and the side entrances, off the
// Sanborn map of 1893. The heights, the columns and the tower come out of two photographs
// solved together, CR and one from the south-west in the Museum of History and Industry (imlsmohai
// 5859), see docs/research/yesler-mansion.md. They give the tower 158 feet where the map
// prints 150. The front and the south side also follow Warner 109 and 15. Guessed: the
// back, the colour of the stone.
import { register } from "./index.js";
import { clock, corners, onto, raised, volume } from "./public-parts.js";

const RECTS = { south: [-28, -17, -14.8, 11], north: [14.8, -17, 28.5, 11], middle: [-14.8, -17, 14.8, 8], rear: [-7, 7, 6.5, 18] };

register("king-county-court-house", (raw) => raised(raw, 0.3, [0, -21], [...corners(RECTS.south), ...corners(RECTS.north), ...corners(RECTS.rear)], (kit) => {
  // z = 0 is the floor of the basement storey. The hall lies one floor up.
  const hall = 4.2, each = 5.2, eave = hall + 2 * each, stone = "canvas", ashlar = "ashlar/canvas", plain = "plain/canvas";
  const low = kit.facade({ on: "rustic", paint: stone, trim: stone, window: "lintelpair", every: 4.2, lit: 0.15, foot: "stone" });
  const main = kit.facade({ on: "ashlar", paint: stone, trim: stone, storeys: 2, first: each, window: "lintelpair", top: "roundpair", every: 4.2, lit: 0.2 });
  const all = Object.values(RECTS);
  for (const [name, rect] of Object.entries(RECTS)) {
    const hide = name === "middle" ? { left: null, right: null } : name === "rear" ? { front: null } : {};
    volume(kit, rect, 0, hall, { all: low, ...hide });
    volume(kit, rect, hall, eave, { all: main, ...hide }, { roof: name === "middle" ? "gable" : name === "rear" ? "gable" : "hip", ridge: name === "rear" ? "in" : "across", rise: name === "rear" ? 2.6 : 3, over: 0.5, skin: "slateroof/slateroof", trim: stone, deck: 0.35, ends: [0.3, name === "rear" ? 0.4 : 0.3] });
    // Pilasters through both floors, on the sides that are seen.
    const path = corners(rect);
    kit.fine(() => {
      path.forEach((a, i) => {
        const side = ["front", "right", "back", "left"][i], b = path[(i + 1) % 4];
        if (hide[side] === null) return;
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 4.2)), p = kit.onWall(a, b);
        for (let k = 0; k <= n; k++) {
          const x = Math.min(l - 0.35, Math.max(0.35, (k * l) / n));
          kit.bar(p, x - 0.33, x + 0.33, hall + 0.3, eave - 1.2, 0.2, plain, { top: false, under: false });
          for (const [y, h, w] of [[hall + 0.3, 0.35, 0.44], [eave - 1.5, 0.4, 0.46]]) kit.bar(p, x - w, x + w, y, y + h, 0.3, plain);
        }
        // Panels between the windows of the two floors.
        for (let k = 0; k < n; k++) kit.bar(p, ((k + 0.5) * l) / n - 1.2, ((k + 0.5) * l) / n + 1.2, hall + each - 1.5, hall + each - 0.5, 0.06, plain);
      });
    });
  }
  // The end pavilions step forward and have pediments of their own.
  const ends = [[-28, -18.2, -20.6, -17], [21.1, -18.2, 28.5, -17]];
  for (const rect of ends) {
    volume(kit, rect, 0, hall, { all: { ...low, bays: 0, every: 0 }, front: { ...low, bays: 2, every: 0, window: "lintel" }, back: null });
    volume(kit, rect, hall, eave, { all: { ...main, bays: 0, every: 0 }, front: { ...main, bays: 2, every: 0, window: "lintel", top: "round" }, back: null }, { roof: "flat" });
    kit.fine(() => {
      const p = kit.onWall([rect[0], rect[1]], [rect[2], rect[1]]);
      for (const x of [0.5, 3.7, 6.9]) for (const [y0, y1, w, o] of [[hall + 0.3, eave - 1.2, 0.36, 0.25], [hall + 0.3, hall + 0.7, 0.48, 0.34], [eave - 1.6, eave - 1.1, 0.5, 0.36]]) kit.bar(p, x - w, x + w, y0, y1, o, plain);
    });
  }
  // One outline round everything for the courses and the main cornice.
  const ring = [[-28, -18.2], [-20.6, -18.2], [-20.6, -17], [21.1, -17], [21.1, -18.2], [28.5, -18.2], [28.5, 11], [14.8, 11], [14.8, 8], [6.5, 8], [6.5, 18], [-7, 18], [-7, 8], [-14.8, 8], [-14.8, 11], [-28, 11]];
  kit.band(ring, hall - 0.25, hall + 0.3, 0.25, plain);
  kit.cornice(ring, eave - 0.35, { high: 1.1, out: 0.75, skin: stone, style: "dentil", every: 0.6 });
  kit.parapet(ring, eave + 0.7, 0.7, plain, { cap: stone });
  kit.fine(() => kit.band(ring, eave - 1.2, eave - 1, 0.12, plain));

  // The portico: six columns two floors high on the basement, a pediment with a round
  // window, a figure on top.
  const door = [-9.2, -21, 9.5, -17], base = corners(door), mid = (door[0] + door[2]) / 2;
  kit.solid(...door);
  kit.walls(base, hall, (i) => (i === 2 ? null : { ...low, window: "none", bays: 0 }));
  kit.flat(base, hall, "deck/plank");
  const column = (at, z0, z1, r) => {
    kit.cylinder(at, z0 + 0.4, z1 - 0.6, r, r * 0.84, { sides: 12, skin: plain, cap: false });
    kit.box([at[0] - r * 1.3, at[1] - r * 1.3, z0], [at[0] + r * 1.3, at[1] + r * 1.3, z0 + 0.4], plain);
    kit.box([at[0] - r * 1.35, at[1] - r * 1.35, z1 - 0.3], [at[0] + r * 1.35, at[1] + r * 1.35, z1], plain, { under: true });
    kit.fine(() => kit.lathe(at, [[r * 0.86, z1 - 1], [r * 1.02, z1 - 0.75], [r * 1.3, z1 - 0.3]], { sides: 12, skin: stone }));
  };
  const order = (list, v, z1) => list.forEach((u) => column([u, v], hall, z1, 0.52));
  order([-8.4, -6.6, -2.1, 2.35, 6.85, 8.7], -20.2, eave - 1);
  order([-8.4, 8.7], -17.8, eave - 1);
  kit.box([door[0], door[1], eave - 1], [door[2], door[3], eave + 0.7], ashlar, { under: true });
  kit.cornice([[door[0], -17], [door[0], door[1]], [door[2], door[1]], [door[2], -17]], eave - 0.1, { high: 0.8, out: 0.6, skin: stone, style: "dentil", every: 0.6, closed: false });
  const gable = (a, b, back, rise, r) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), z = eave + 0.7, p = onto(kit, a, b, z);
    kit.plane([p(0, 0), p(l, 0), p(l / 2, rise)], ashlar);
    kit.plane([p(0, 0, 0.45), p(l / 2, rise + 0.1, 0.45), p(l / 2, rise + 0.1, -back), p(0, 0, -back)].reverse(), "slateroof/slateroof");
    kit.plane([p(l, 0, 0.45), p(l / 2, rise + 0.1, 0.45), p(l / 2, rise + 0.1, -back), p(l, 0, -back)], "slateroof/slateroof");
    for (const x of [0, l]) kit.beam(p(x, -0.1, 0.25), p(l / 2, rise - 0.1, 0.25), 0.5, 0.42, plain);
    kit.fine(() => {
      kit.arch(a, b, { at: l / 2, foot: z + rise * 0.18, wide: 2 * r, high: 2 * r, thick: 0.3, out: 0.12, skin: ashlar, sides: 16 });
      kit.plane(Array.from({ length: 16 }, (_, i) => p(l / 2 - r * Math.cos((i * Math.PI) / 8), rise * 0.18 + r - r * Math.sin((i * Math.PI) / 8), 0.05)), "glass/slate");
      // The figure.
      const [u, v] = p(l / 2, 0, -0.2);
      kit.box([u - 0.45, v - 0.45, z + rise - 0.2], [u + 0.45, v + 0.45, z + rise + 0.7], plain);
      kit.lathe([u, v], [[0.42, z + rise + 0.7], [0.3, z + rise + 1.6], [0.36, z + rise + 2.1], [0.14, z + rise + 2.35], [0.2, z + rise + 2.55], [0.03, z + rise + 2.8]], { sides: 8, skin: stone });
    });
  };
  gable([door[0], door[1]], [door[2], door[1]], 8, 3.7, 0.95);

  for (const q of ends) gable([q[0], q[1]], [q[2], q[1]], 7, 2, 0.45);

  // The side entrances with two columns each.
  for (const s of [-1, 1]) {
    const wall = s < 0 ? -28 : 28.5, out = wall + s * 2.4, [l, r] = s < 0 ? [out, wall] : [wall, out];
    kit.solid(l, -6.6, r, -0.4);
    volume(kit, [l, -6.6, r, -0.4], 0, hall, { all: { ...low, bays: 0, window: "none" }, [s < 0 ? "right" : "left"]: null });
    kit.flat(corners([l, -6.6, r, -0.4]), hall, "deck/plank");
    for (const v of [-5.9, -1.1]) column([out - s * 0.7, v], hall, eave - 1, 0.46);
    kit.box([l, -6.6, eave - 1], [r, -0.4, eave + 0.7], ashlar, { under: true });
    const a = s < 0 ? [out, -0.4] : [out, -6.6], b = s < 0 ? [out, -6.6] : [out, -0.4];
    gable(a, b, 6, 2, 0.5);
    kit.steps([out, -3.5], [s, 0], { wide: 3, top: 0.4, skin: stone, solid: true });
  }

  // The tower: a base of eight sides with a round window in each, an open gallery of columns,
  // a cornice and a parapet, a ribbed dome with the four clocks before it, and a lantern.
  const at = [0.4, -3.4], g0 = 23.2, g1 = 30.05, c0 = 33.2, top = 40.2;
  const eight = (r, turn = 0.5) => Array.from({ length: 8 }, (_, i) => [at[0] + r * Math.cos(((i + turn) * Math.PI) / 4), at[1] + r * Math.sin(((i + turn) * Math.PI) / 4)]);
  const blank = { ...main, storeys: 1, bays: 0 }, stand = eight(5.75);
  kit.walls(stand, g0 - eave, blank, { from: eave, foot: 0 });
  kit.fine(() => stand.forEach((a, i) => {
    const b = stand[(i + 1) % 8], l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b), r = 0.75;
    kit.arch(a, b, { at: l / 2, foot: 21.5 - r, wide: 2 * r, high: 2 * r, thick: 0.3, out: 0.12, skin: ashlar, sides: 14 });
    kit.plane(Array.from({ length: 14 }, (_, k) => p(l / 2 - r * Math.cos((k * Math.PI) / 7), 21.5 - r * Math.sin((k * Math.PI) / 7), 0.05)), "glass/slate");
    kit.post(a, eave, g0, 1.3, ashlar);
  }));
  kit.band(stand, g0 - 0.35, g0 + 0.05, 0.35, plain);
  kit.walls(eight(1.5), g1 - g0, blank, { from: g0, foot: 0 });
  // Pedestals and rails under the columns.
  kit.walls(eight(5.9), 1.1, blank, { from: g0, foot: 0 });
  kit.flat(eight(5.9), g0 + 1.1, ashlar);
  for (let i = 0; i < 8; i++) {
    column(eight(5.4)[i], g0 + 1.1, g1, 0.55);
    kit.fine(() => {
      kit.post(eight(4.1)[i], g0 + 1.1, g1, 0.5, stone);
      kit.rail(eight(5.25)[i], eight(5.25)[(i + 1) % 8], g0 + 1.1, { skin: stone, pattern: "spindles", high: 0.95 });
    });
  }
  const drum = eight(6);
  kit.flat(drum, g1 - 0.02, ashlar);
  kit.flat(drum.slice().reverse(), g1 - 0.02, ashlar);
  kit.walls(drum, c0 - g1, blank, { from: g1, foot: 0 });
  kit.flat(drum, c0, "tinroof/tin");
  kit.cornice(drum, g1 + 1.4, { high: 0.9, out: 0.6, skin: stone, style: "dentil", every: 0.55 });
  kit.band(drum, c0 - 0.2, c0 + 0.05, 0.15, plain);
  const rows = [[5.5, c0], [5.35, 35.3], [4.9, 37], [4.05, 38.4], [2.95, 39.7], [2.5, top]];
  kit.lathe(at, rows, { sides: 16, skin: "tinroof/tin" });
  kit.fine(() => {
    for (let i = 0; i < 8; i++) {
      const w = ((i + 0.5) * Math.PI) / 4;
      for (let k = 1; k < rows.length; k++) kit.beam([at[0] + rows[k - 1][0] * Math.cos(w), at[1] + rows[k - 1][0] * Math.sin(w), rows[k - 1][1]], [at[0] + rows[k][0] * Math.cos(w), at[1] + rows[k][0] * Math.sin(w), rows[k][1]], 0.24, 0.24, plain, { ends: false });
    }
  });
  // The clocks look along the four streets, each on a front of stone with a round top that
  // runs back into the dome.
  for (let i = 0; i < 8; i += 2) {
    const a = drum[(i + 7) % 8], b = drum[i], p = kit.onWall(a, b, c0), l = Math.hypot(b[0] - a[0], b[1] - a[1]), half = l / 2 - 0.15, foot = 3.3, rise = 1.7;
    const arch = Array.from({ length: 11 }, (_, k) => [l / 2 + half * Math.cos((k * Math.PI) / 10), foot + rise * Math.sin((k * Math.PI) / 10)]), edge = [[l / 2 - half, 0], [l / 2 + half, 0], ...arch];
    kit.plane(edge.map(([x, y]) => p(x, y, 0)), ashlar);
    for (let k = 1; k < edge.length; k++) {
      const [q, r] = [edge[k], edge[(k + 1) % edge.length]];
      kit.quad(p(...r, 0), p(...q, 0), p(...q, -3.2), p(...r, -3.2), k > 1 && k < edge.length - 1 ? "tinroof/tin" : ashlar);
    }
    kit.arch(a, b, { at: l / 2, foot: c0 + foot, wide: 2 * half - 0.5, high: rise - 0.1, thick: 0.35, out: 0.3, skin: plain, sides: 12, head: 1 });
    kit.bar(p, l / 2 - half - 0.1, l / 2 + half + 0.1, foot - 0.3, foot, 0.2, plain);
    clock(kit, a, b, c0 + 2, 1.35, { out: 0.12 });
  }
  // The lantern.
  const l0 = 41.85;
  kit.walls(eight(2.4), l0 - top, blank, { from: top, foot: 0 });
  kit.flat(eight(2.4), l0, "tinroof/tin");
  kit.band(eight(2.4), l0 - 0.35, l0, 0.2, plain);
  kit.walls(eight(0.8), 1.6, blank, { from: l0, foot: 0 });
  for (const [u, v] of eight(1.5)) kit.post([u, v], l0, 43.4, 0.34, stone);
  kit.lathe(at, [[1.55, 43.4], [2, 43.7], [2, 44.1], [1.8, 44.9], [1.35, 45.7], [0.6, 46.4], [0.18, 46.8], [0.45, 47.2], [0.3, 47.6], [0.04, 48.2]], { sides: 12, skin: "tinroof/tin" });

  // The way in goes under the portico, between its pedestals, up a low flight from the lawn.
  kit.fine(() => {
    const [a, b] = [[door[0], door[1]], [door[2], door[1]]], p = kit.onWall(a, b), l = door[2] - door[0], floor = kit.ground(mid, door[1]) + 0.1;
    for (const x of [l / 2 - 4.4, l / 2, l / 2 + 4.4]) {
      kit.bar(p, x - 1.35, x + 1.35, floor, 3.1, 0.03, "plain/black");
      kit.bar(p, x - 1.6, x + 1.6, 3.1, 3.55, 0.2, plain);
      kit.rail([mid + x - l / 2 - 1.6, door[1] + 0.2], [mid + x - l / 2 + 1.6, door[1] + 0.2], hall, { skin: stone, pattern: "spindles", high: 1 });
    }
    const q = kit.onWall([-14.8, -17], [14.8, -17], hall), x = mid + 14.8;
    kit.bar(q, x - 1.3, x + 1.3, 0, 3.4, 0.25, "plain/brown");
    for (const u of [-8.4, -6.6, -2.1, 2.35, 6.85, 8.7]) kit.box([u - 0.75, door[1] - 0.12, floor], [u + 0.75, door[1] + 0.4, hall - 0.3], "rustic/canvas");
  });
  // The steps in the bank down to Seventh.
  kit.fine(() => {
    for (let i = 0; i < 10; i++) kit.box([mid - 2.6, -28 + i * 0.7, kit.ground(mid, -28 + i * 0.7) - 0.3], [mid + 2.6, -27.3 + i * 0.7, kit.ground(mid, -28 + i * 0.7) + 0.12], plain);
  });
  kit.chimney([-23, 7], eave, 25.3, { wide: 1.4, deep: 1.4, skin: "brick/brick" });
  kit.chimney([20, 4], eave, eave + 4.6, { wide: 1.2, deep: 0.9, skin: "brick/brick" });
  kit.steps([0, 18], [0, 1], { wide: 2.4, top: 0.1, skin: stone });
}));

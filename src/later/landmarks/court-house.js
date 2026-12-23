// The King County Court House on First Hill, Seventh to Eighth between Terrace and Alder,
// architect Willis A. Ritchie, opened in June 1891. Its tower was the highest thing in the
// view. Taken down in 1930 and 1931.
//
// Measured: the plan with its three pavilions, the portico, the side entrances and the
// foot of the tower, off the Sanborn map of 1893, which gives the tower 150 feet. The
// front, the south side and the tower follow three photographs (Warner 109 and 15, and one
// in the Museum of History and Industry). Guessed: the back, the colour of the stone.
import { register } from "./index.js";
import { clock, corners, onto, raised, volume } from "./public-parts.js";

const RECTS = { south: [-28, -17, -14.8, 11], north: [14.8, -17, 28.5, 11], middle: [-14.8, -17, 14.8, 8], rear: [-7, 7, 6.5, 18] };

register("king-county-court-house", (raw) => raised(raw, 1.6, [0, -21], [...corners(RECTS.south), ...corners(RECTS.north), ...corners(RECTS.rear)], (kit) => {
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
  const door = [-10.5, -21, 9.4, -17], base = corners(door), mid = (door[0] + door[2]) / 2;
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
  order([-9.7, -8, -3.6, 2.5, 6.9, 8.6], -20.2, eave - 1);
  order([-9.7, 8.6], -17.8, eave - 1);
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

  // The tower: a square base, an open gallery of columns, a storey with the four clocks
  // under round gables, a ribbed dome and a lantern.
  const at = [mid, -3.4], b0 = eave + 1, half = 5.7, sq = (h) => corners([at[0] - h, at[1] - h, at[0] + h, at[1] + h]);
  const eight = (r) => Array.from({ length: 8 }, (_, i) => [at[0] + r * Math.cos(((i + 0.5) * Math.PI) / 4), at[1] + r * Math.sin(((i + 0.5) * Math.PI) / 4)]);
  kit.walls(sq(half), b0 + 3.8 - eave, { ...main, storeys: 1, bays: 0 }, { from: eave, foot: 0 });
  kit.flat(sq(half), b0 + 3.8, "tinroof/tin");
  kit.band(sq(half), b0 + 3.4, b0 + 3.9, 0.35, plain);
  const g0 = b0 + 3.8, g1 = g0 + 7.8;
  kit.walls(eight(1.3), g1 - g0, { ...main, storeys: 1, bays: 0 }, { from: g0, foot: 0 });
  // Pedestals and rails under the columns.
  kit.walls(eight(5.3), 1.1, { ...main, storeys: 1, bays: 0 }, { from: g0, foot: 0 });
  kit.flat(eight(5.3), g0 + 1.1, ashlar);
  for (let i = 0; i < 8; i++) {
    const [u, v] = eight(4.75)[i];
    column([u, v], g0 + 1.1, g1, 0.5);
    kit.fine(() => {
      const [x, y] = eight(3.7)[i];
      kit.post([x, y], g0 + 1.1, g1, 0.42, stone);
      kit.rail(eight(4.6)[i], eight(4.6)[(i + 1) % 8], g0 + 1.1, { skin: stone, pattern: "spindles", high: 0.95 });
    });
  }
  kit.flat(eight(5.4), g1 - 0.02, ashlar);
  kit.flat(eight(5.4).reverse(), g1 - 0.02, ashlar);
  kit.walls(eight(5.4), 1.1, { ...main, bays: 0, storeys: 1 }, { from: g1, foot: 0 });
  kit.cornice(eight(5.4), g1 + 0.6, { high: 0.7, out: 0.55, skin: stone, style: "dentil", every: 0.55 });
  const c0 = g1 + 1.2, c1 = c0 + 4.2, drum = eight(5);
  kit.walls(drum, c1 - c0, { ...main, storeys: 1, window: "roundpair", top: "roundpair", bays: 1, lit: 0 }, { from: c0, foot: 0 });
  // The clocks look along the four streets, on flat panels with a round top.
  for (let i = 0; i < 8; i += 2) {
    const a = drum[(i + 7) % 8], b = drum[i], p = kit.onWall(a, b, c0), l = Math.hypot(b[0] - a[0], b[1] - a[1]), r = l / 2;
    const top = Array.from({ length: 9 }, (_, k) => p(r + r * 1.05 * Math.cos((k * Math.PI) / 8), c1 - c0 - 0.6 + r * 1.0 * Math.sin((k * Math.PI) / 8), 0.35));
    kit.plane([p(-0.05 * r, 0, 0.35), p(l + 0.05 * r, 0, 0.35), ...top], ashlar);
    for (let k = 0; k < 8; k++) {
      const q = (w) => [w[0] + (at[0] - w[0]) * 0.3, w[1] + (at[1] - w[1]) * 0.3, w[2]];
      kit.quad(top[k], top[k + 1], q(top[k + 1]), q(top[k]), "tinroof/tin");
    }
    kit.arch(a, b, { at: r, foot: c0, wide: l - 0.5, high: c1 - c0 - 0.75 + r * 1.0, thick: 0.4, out: 0.55, skin: plain, sides: 14, head: 1 });
    clock(kit, a, b, c1 - 0.35, 1.6, { out: 0.45 });
  }
  kit.cornice(drum, c1 - 0.3, { high: 0.6, out: 0.4, skin: stone, style: "plain" });
  const rows = Array.from({ length: 7 }, (_, i) => [0.95 + 4 * Math.cos((i / 6) * 1.5) ** 0.75, c1 + 0.3 + 6 * Math.sin((i / 6) * (Math.PI / 2))]);
  kit.lathe(at, rows, { sides: 16, skin: "tinroof/tin" });
  kit.fine(() => {
    for (let i = 0; i < 8; i++) {
      const w = ((i + 0.5) * Math.PI) / 4;
      for (let k = 1; k < rows.length; k++) kit.beam([at[0] + rows[k - 1][0] * Math.cos(w), at[1] + rows[k - 1][0] * Math.sin(w), rows[k - 1][1]], [at[0] + rows[k][0] * Math.cos(w), at[1] + rows[k][0] * Math.sin(w), rows[k][1]], 0.24, 0.24, plain, { ends: false });
    }
  });
  const l0 = c1 + 6.1;
  kit.turret({ at, wide: 2.5, sides: 8, from: l0, high: 2.5, facade: { ...main, storeys: 1, window: "tall", bays: 1, lit: 0 }, roof: "none", foot: 0 });
  kit.band(Array.from({ length: 8 }, (_, i) => [at[0] + 1.3 * Math.cos((i + 0.5) * Math.PI / 4), at[1] + 1.3 * Math.sin((i + 0.5) * Math.PI / 4)]), l0 + 2.3, l0 + 2.6, 0.3, plain);
  kit.lathe(at, [[1.5, l0 + 2.6], [1.62, l0 + 3.2], [1.3, l0 + 4], [0.6, l0 + 4.7], [0.2, l0 + 5.4], [0.05, l0 + 7]], { sides: 12, skin: "tinroof/tin" });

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
    for (const u of [-9.7, -8, -3.6, 2.5, 6.9, 8.6]) kit.box([u - 0.75, door[1] - 0.12, floor], [u + 0.75, door[1] + 0.4, hall - 0.3], "rustic/canvas");
  });
  // The steps in the bank down to Seventh.
  kit.fine(() => {
    for (let i = 0; i < 10; i++) kit.box([mid - 2.6, -28 + i * 0.7, kit.ground(mid, -28 + i * 0.7) - 0.3], [mid + 2.6, -27.3 + i * 0.7, kit.ground(mid, -28 + i * 0.7) + 0.12], plain);
  });
  kit.chimney([-11, 5.4], eave, eave + 7.5, { wide: 1.6, deep: 1.6, skin: "brick/brick" });
  kit.chimney([20, 4], eave, eave + 4.6, { wide: 1.2, deep: 0.9, skin: "brick/brick" });
  kit.steps([0, 18], [0, 1], { wide: 2.4, top: 0.1, skin: stone });
}));

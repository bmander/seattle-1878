// The first Central School, of wood, between Madison and Marion, Sixth and Seventh. Opened on
// May 7, 1883, burnt in April 1888.
//
// A block with a gabled wing on each of its four sides, a roof that breaks at a railed deck
// line, and a clock tower over the middle. The plan and the heights are solved from seven
// photographs together: Peiser's close view of 1883 from the south west (seattle/1627), and
// U, CC, CE, CF, CL and CM of the walk, whose cameras are known. See
// docs/research/central-school-1883.md for the numbers and their errors.
//
// Measured: the block, the depth and width of the wings, eaves, ridges, the break of the
// roof, the tower and its clocks, every window that shows, porch, ventilators and chimney.
// Guessed: the window at the east side of the north wing, the flagpole's height, and the
// boards in the gables, which follow Peiser's picture only in outline.
//
// u runs east and v north, so the front of the record is the one on Marion Street, where
// the pupils were photographed. z is 0 at the ground floor, the board over the basement.
import { register } from "./index.js";
import { clock, corners, cresting, onto, raised } from "./public-parts.js";

const A = 13.15, B = 16.55; // half the block, east and north
const FIRST = 4.55, BELT = 8.95, SOFFIT = 10, EAVE = 10.175, OVER = 0.92, VERGE = 0.98;
const RIDGE = 12.49, BREAK = 12.98, INSET = 2.44; // ridges of the wings, the deck line and how far in it lies
const FOOT = 15.57, HALF = 2.84; // the tower where it leaves the roof
// Each wing: the middle of its end, half its width, its depth, and its windows as [middle, room].
const triple = [-1.47, 0, 1.47].map((x) => [x, 1.47]);
const WINGS = {
  front: { half: 4.95, deep: 3.35, upper: triple, door: true, sides: [true, true] },
  right: { half: 5.45, deep: 3.4, both: [-3.5, -1, 1, 3.5].map((x) => [x, 1.9]), sides: [false, false] },
  back: { half: 4.95, deep: 3.35, upper: triple, door: true, sides: [true, true] },
  // The side to the south has a window and that to the north has none.
  left: { half: 5.5, deep: 4.15, both: [-4.3, -2.58, -0.86, 0.86, 2.58, 4.3].map((x) => [x, 1.72]), low: [-4.3, -0.86, 0.86, 4.3], sides: [false, true] },
};
const white = "plain/white", SHINGLE = "roof/shingle";
const TURN = { front: 0, right: 90, back: 180, left: 270 };

register("central-school-1883", (raw, record) => {
  const draw = (kit) => school(kit);
  // On its own ground the photographs give the floor. Elsewhere it stands as high as here.
  if (Number.isFinite(record?.floor)) draw(raw);
  else raised(raw, 1.4, [0, -B - 5], corners([-A - 4, -B - 3, A + 3, B + 3]), draw);
});

function school(kit) {
  // Pipes from the gutters down the corners of the block, bent in under the eave.
  kit.fine(() => {
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const u = x * (A - 0.36), v = y * (B + 0.08), low = Math.max(kit.ground(u, v), -2.5);
      kit.beam([u, y * (B + OVER - 0.1), EAVE - 0.16], [u, v, 9.3], 0.1, 0.1, white, { ends: false });
      kit.box([u - 0.05, v - 0.05, low], [u + 0.05, v + 0.05, 9.34], white);
      // And one in the corner between block and wing.
      const { half } = WINGS[y < 0 ? "front" : "back"], c = x * (half + 0.08);
      kit.box([c - 0.05, v - 0.05, low], [c + 0.05, v + 0.05, SOFFIT], white);
    }
  });
  const wall = kit.facade({ on: "clapboard", paint: "white", trim: "white", window: "classroom", foot: "wall", lit: 0.12 });
  const bare = { ...wall, window: "none", top: "none" };
  // A wall with windows at given places. `list` has their middles from the middle of the wall
  // and the room of each. blank: no windows on the ground floor.
  const row = (a, b, high, list, { blank = false, hoods = true, low = blank ? [] : list.map(([m]) => m) } = {}) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (x) => [a[0] + ((b[0] - a[0]) * x) / l, a[1] + ((b[1] - a[1]) * x) / l];
    let x = 0;
    for (const [mid, room] of list) {
      const from = l / 2 + mid - room / 2, to = from + room;
      if (from > x + 0.05) kit.wall(at(x), at(from), high, bare);
      kit.wall(at(Math.max(x, from)), at(to), high, { ...wall, storeys: 2, first: FIRST, bays: 1, ...(blank && { ground: "blank", door: 1 }) });
      x = to;
    }
    if (l > x + 0.05) kit.wall(at(x), b, high, bare);
    // A cap over each window, or one over three that stand close together.
    kit.fine(() => {
      const p = kit.onWall(a, b), caps = blank ? [[list[0][0], list.at(-1)[0]]] : hoods ? list.map(([m]) => [m, m]) : [];
      for (const [m, n] of caps) for (const z of blank ? [8.7] : [4.15, 8.7]) kit.bar(p, l / 2 + m - 0.72, l / 2 + n + 0.72, z + 0.13, z + 0.24, 0.13, white);
    });
    // Low windows of the basement.
    if (low.length) kit.fine(() => {
      const p = kit.onWall(a, b);
      for (const mid of low) {
        const m = l / 2 + mid;
        if (kit.ground(...at(m)) > -0.6) continue;
        kit.bar(p, m - 0.54, m + 0.54, -1.33, -0.28, 0.03, white, { under: false });
        kit.bar(p, m - 0.42, m + 0.42, -1.22, -0.38, 0.035, "plain/black", { ends: false, top: false, under: false });
        kit.bar(p, m - 0.03, m + 0.03, -1.22, -0.38, 0.045, white, { ends: false, top: false, under: false });
      }
    });
  };

  // ---- the block, a quarter of whose wall lies on each side of a wing
  const each = { front: [A, B, [-2.75, 0, 2.75].map((x) => [x + 8.6, 2.75])], right: [B, A, [-4.2, -1.4, 1.4, 4.2].map((x) => [x + 10.95, 2.8])] };
  each.back = each.front, each.left = each.right;
  for (const side of Object.keys(WINGS)) kit.at({ turn: TURN[side] }, () => {
    const [w, d, flank] = each[side], { half, deep, upper, both, low, door, sides } = WINGS[side], end = -d - deep;
    for (const g of [-1, 1]) {
      const a = g < 0 ? [-w, -d] : [half, -d], b = g < 0 ? [-half, -d] : [w, -d], mid = (g * (w + half)) / 2, l = w - half;
      row(a, b, SOFFIT, flank.map(([x, room]) => [g * x - mid, Math.min(room, 2 * (l / 2 - Math.abs(g * x - mid)))]).sort((p, q) => p[0] - q[0]));
      frieze(kit, a, b, g < 0 ? [true, false] : [false, true]);
      // Side of the wing.
      const [s, t] = g < 0 ? [[-half, -d], [-half, end]] : [[half, end], [half, -d]];
      row(s, t, SOFFIT, sides[g < 0 ? 0 : 1] ? [[0, 2.4]] : [], { low: [] });
      frieze(kit, s, t, g < 0 ? [false, true] : [true, false]);
    }
    const a = [-half, end], b = [half, end];
    row(a, b, BELT, both ?? upper, { blank: !both, hoods: false, ...(low && { low }) });
    // The gable over the end, of upright boards.
    const pitch = (RIDGE - EAVE) / (half + OVER), rise = half * pitch, top = RIDGE - rise;
    kit.wall(a, b, top - BELT, { ...bare, on: "boards" }, { from: BELT, foot: 0, gable: rise });
    kit.gable([-half, end, half, -d + 1.9], top, rise, { along: "v", over: OVER, ends: [VERGE, 0], skin: SHINGLE, trim: "white", deep: 0.17 });
    gableEnd(kit, a, b, top, rise, both);
    // No fine detail: it is all that BY, taken from the tower, shows of the school.
    crest(kit, [0, end - VERGE + 0.05], RIDGE);
    if (door) porch(kit, end);
  });

  // ---- the roof: steep to the deck line, then nearly flat up to the tower
  const eave = corners([-A - OVER, -B - OVER, A + OVER, B + OVER]), deck = corners([-A + INSET, -B + INSET, A - INSET, B - INSET]), foot = corners([-HALF, -HALF, HALF, HALF]);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    kit.plane([[...eave[i], EAVE], [...eave[j], EAVE], [...deck[j], BREAK], [...deck[i], BREAK]], SHINGLE);
    kit.plane([[...deck[i], BREAK], [...deck[j], BREAK], [...foot[j], FOOT], [...foot[i], FOOT]], SHINGLE);
  }
  kit.eaves(eave, EAVE, { trim: "white", over: OVER });
  kit.fine(() => {
    kit.band(deck, BREAK - 0.12, BREAK + 0.05, 0.1, white, { lift: 0 });
    deck.forEach((q, i) => kit.beam([...eave[i], EAVE + 0.03], [...q, BREAK + 0.03], 0.16, 0.06, white, { ends: false }));
    // Five posts on the short sides, seven on the long ones. On the north BY, taken from the
    // tower over this railing, shows the tip of one between the wing and the corner, and no
    // other. Its lower edge passes 0.85 m over the deck line and has nothing of the ironwork.
    deck.forEach((a, i) => {
      const b = deck[(i + 1) % 4], n = i % 2 ? 6 : 4;
      const along = i === 2 ? [0, 0.16] : Array.from({ length: n }, (_, k) => k / n);
      for (const t of along) spike(kit, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], BREAK, 1.25);
    });
  });
  cresting(kit, deck, BREAK + 0.05, 0.75);
  // Dormers over the middle of each flank.
  const face = { ...bare, trim: "white" };
  for (const side of Object.keys(WINGS)) kit.at({ turn: TURN[side] }, () => {
    const [w, d] = each[side], m = w === A ? 8.6 : 10.7;
    for (const u of [-m, m]) {
      kit.dormer([u, -d + 0.2], "front", { wide: 1.05, high: 0.98, rise: 0.27, deep: 1.9, over: 0.5, out: 0.4, z: EAVE + (OVER + 0.2) * ((BREAK - EAVE) / (INSET + OVER)), facade: face, skin: SHINGLE });
      const p = kit.onWall([u - 0.5, -d + 0.2], [u + 0.5, -d + 0.2], 11.1);
      kit.bar(p, 0.22, 0.78, 0.12, 0.9, 0.02, "plain/black", { ends: false, top: false, under: false });
    }
  });

  // ---- what stands on the roof beside the tower
  for (const v of [-5.55, 5.3]) {
    const h = 0.52, top = 19.15;
    kit.box([-h, v - h, 14.6], [h, v + h, top], "boards/white");
    kit.box([-h - 0.09, v - h - 0.09, top - 0.02], [h + 0.09, v + h + 0.09, top + 0.12], "tinroof/tin", { under: true });
    kit.fine(() => corners([-h, v - h, h, v + h]).forEach((a, i, path) => {
      const p = kit.onWall(a, path[(i + 1) % 4]);
      for (const z of [17.35, 18.65]) for (const x of [0.3, 0.74]) kit.bar(p, x - 0.1, x + 0.1, z - 0.07, z + 0.07, 0.01, "plain/black", { ends: false, top: false, under: false });
      kit.bar(p, 0, 2 * h, 17.72, 17.82, 0.05, white);
    }));
  }
  // The chimney widens toward its top in three courses.
  for (const [h, z0, z1] of [[0.48, 14.4, 17.75], [0.54, 17.75, 17.95], [0.6, 17.95, 18.2], [0.53, 18.2, 18.35]]) kit.box([2.6 - h, -6 - h, z0], [2.6 + h, -6 + h, z1], "brick/brick", { under: h > 0.5 });
  kit.fine(() => kit.box([2.3, -6.3, 18.35], [2.9, -5.7, 18.37], "plain/black"));

  tower(kit, bare);
}

// The board over the windows, the brackets of the eave and the slanting boards between them.
function frieze(kit, a, b, [start, end]) {
  kit.fine(() => {
    const p = kit.onWall(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2.75)), step = l / n;
    kit.bar(p, 0, l, BELT - 0.02, BELT + 0.1, 0.06, white, { ends: false });
    kit.bar(p, 0, l, -0.24, 0, 0.07, white, { ends: false });
    if (start) kit.bar(p, -0.03, 0.24, 0, BELT, 0.035, white, { top: false, under: false });
    if (end) kit.bar(p, l - 0.24, l + 0.03, 0, BELT, 0.035, white, { top: false, under: false });
    for (let i = 0; i < n; i++) {
      const x = i * step;
      for (const [g, h] of [[x + 0.15, x + 0.75], [x + step - 0.15, x + step - 0.75]]) kit.beam(p(g, BELT + 0.12, 0.03), p(h, SOFFIT - 0.12, 0.03), 0.05, 0.11, white, { ends: false });
      kit.bar(p, x + 0.75, x + step - 0.75, SOFFIT - 0.2, SOFFIT - 0.09, 0.05, white, { ends: false });
    }
    for (let i = 0; i <= n; i++) {
      const x = Math.min(l - 0.09, Math.max(0.09, i * step));
      kit.bar(p, x - 0.06, x + 0.06, BELT + 0.1, SOFFIT, 0.07, white, { top: false });
      kit.beam(p(x, SOFFIT - 0.62, 0.05), p(x, SOFFIT - 0.06, 0.66), 0.1, 0.12, white, { ends: false });
    }
  });
}

// Boards in the gable, lookouts under its verge, and boards at the corners.
function gableEnd(kit, a, b, top, rise, both) {
  kit.fine(() => {
    const p = kit.onWall(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = l / 2, line = (x) => top + rise * (1 - Math.abs(x - c) / c);
    for (const [x0, x1] of [[-0.03, 0.24], [l - 0.24, l + 0.03]]) kit.bar(p, x0, x1, 0, BELT, 0.035, white, { top: false, under: false });
    kit.bar(p, 0, l, BELT - 0.05, BELT + 0.12, 0.08, white, { ends: false });
    kit.bar(p, 0, l, -0.24, 0, 0.07, white, { ends: false });
    // One hood runs over all the windows of a classroom.
    if (both) kit.bar(p, 0.24, l - 0.24, 4.28, 4.42, 0.09, white, { ends: false });
    const board = (x0, z0, x1, z1) => kit.beam(p(x0, z0, 0.04), p(x1, z1, 0.04), 0.06, 0.12, white, { ends: false });
    for (const g of [-1, 1]) {
      board(c + g * (c - 0.7), BELT + 0.35, c + g * (c - 0.7), line(c + g * (c - 0.7)) - 0.35);
      board(c + g * (c - 0.7), line(c + g * (c - 0.7)) - 0.35, c, line(c) - 0.35);
      board(c + g * 1.5, BELT + 1.35, c, BELT + 2.05);
      board(c + g * 1.5, BELT + 1.35, c, BELT + 0.65);
      for (const s of [0.18, 0.42, 0.66, 0.9]) {
        const x = c + g * c * s, z = line(x) - 0.22;
        kit.beam(p(x, z - 0.62, 0.04), p(x, z, 0.74), 0.1, 0.11, white, { ends: false });
        kit.beam(p(x, z, 0), p(x, z, VERGE - 0.04), 0.1, 0.12, white);
      }
    }
  });
}

// The ornament on the peak of a gable, sawn from boards: a post with a diamond on it and two
// scrolls that run down the slopes. Measured in BY, where the one on the north gable stands
// at the lower left, 19 m from the camera.
function crest(kit, [u, v], z) {
  // A convex board, seen from both sides, with its edge.
  const board = (list, thick = 0.05) => {
    const [a, b] = [v - thick / 2, v + thick / 2], n = list.length;
    kit.plane(list.map(([x, y]) => [u + x, a, z + y]), white);
    kit.plane(list.map(([x, y]) => [u + x, b, z + y]).reverse(), white);
    list.forEach(([x, y], i) => { const [p, q] = list[(i + 1) % n]; kit.plane([[u + p, a, z + q], [u + x, a, z + y], [u + x, b, z + y], [u + p, b, z + q]], white); });
  };
  const disc = (x, y, r) => board(Array.from({ length: 12 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 6), y + r * Math.sin((i * Math.PI) / 6)]));
  board([[-0.072, -0.1], [0.072, -0.1], [0.068, 1.12], [-0.068, 1.12]], 0.07);
  board([[-0.1, 0.93], [0.1, 0.93], [0.068, 0.98], [-0.068, 0.98]], 0.07);
  board([[0, 1.1], [0.145, 1.24], [0, 1.44], [-0.145, 1.24]], 0.07);
  for (const g of [-1, 1]) {
    const strip = (path, wide) => path.slice(1).forEach(([x, y], i) => {
      const [p, q] = path[i], l = Math.hypot(x - p, y - q), n = [(-(y - q) / l) * wide / 2, ((x - p) / l) * wide / 2];
      const four = [[g * (p - n[0]), q - n[1]], [g * (x - n[0]), y - n[1]], [g * (x + n[0]), y + n[1]], [g * (p + n[0]), q + n[1]]];
      board(g > 0 ? four : four.reverse());
    });
    disc(g * 0.155, 0.66, 0.09);
    strip([[0.11, 0.6], [0.17, 0.5], [0.28, 0.41], [0.36, 0.31], [0.42, 0.18], [0.5, -0.05]], 0.12);
    disc(g * 0.5, 0.33, 0.08);
    strip([[0.5, 0.27], [0.66, 0.16], [0.84, 0.06], [1.02, 0.02], [1.16, -0.08], [1.22, -0.36]], 0.12);
    // The barb on the inner side.
    strip([[0.13, 0.33], [0.24, 0.27], [0.36, 0.24]], 0.1);
    disc(g * 0.28, 0.22, 0.05);
  }
}

const spike = (kit, [u, v], z, high) => {
  kit.box([u - 0.08, v - 0.08, z - 0.05], [u + 0.08, v + 0.08, z + high - 0.2], "plain/iron");
  kit.lathe([u, v], [[0.04, z + high - 0.2], [0.09, z + high - 0.1], [0.02, z + high]], { sides: 6, skin: "plain/iron" });
};

// The porch with its balcony, and the broad steps between two sloping cheeks.
function porch(kit, end) {
  const w = 1.7, d = 1.8, f = end - d, p = kit.onWall([-w, end], [w, end]);
  // The double door and its light.
  kit.bar(p, w - 1.2, w + 1.2, 0, 4.02, 0.05, white);
  kit.bar(p, w - 1.02, w + 1.02, 0, 3.86, 0.06, "plain/black", { ends: false, top: false, under: false });
  kit.fine(() => {
    for (const g of [-1, 1]) {
      const x = w + g * 0.51;
      kit.bar(p, x - 0.47, x + 0.47, 0.03, 2.95, 0.08, "plain/brown");
      for (const [z0, z1] of [[0.2, 1.05], [1.25, 2.75]]) kit.bar(p, x - 0.32, x + 0.32, z0, z1, 0.1, z0 > 1 ? "plain/black" : "plain/brown");
    }
    kit.bar(p, w - 1.02, w + 1.02, 2.95, 3.1, 0.1, white);
  });
  kit.box([-w, f, -0.25], [w, end, 0], "deck/plank");
  // Its roof, which is the balcony.
  kit.box([-w - 0.1, f - 0.1, 3.95], [w + 0.1, end, 4.4], white, { under: true });
  kit.box([-w - 0.4, f - 0.4, 4.4], [w + 0.4, end, 4.58], white, { under: true });
  const rim = [[-w, end], [-w, f], [w, f], [w, end]];
  kit.fine(() => {
    for (let i = 1; i < 4; i++) {
      kit.screen([...rim[i - 1], 4.62], [...rim[i], 4.62], 0.84, "lattice", "white");
      for (const z of [4.62, 5.46]) kit.beam([...rim[i - 1], z], [...rim[i], z], 0.12, 0.09, white);
    }
    for (const g of [-1, 1]) kit.box([g * w - 0.09, f - 0.09, 4.58], [g * w + 0.09, f + 0.09, 5.58], white);
  });
  const run = kit.steps([0, f], [0, -1], { wide: 2 * w - 0.4, top: 0, skin: "plank", sides: "weathered" }), low = -0.18 * (run / 0.28 + 1);
  for (const g of [-1, 1]) {
    // The cheek falls as the steps do and runs on until it meets the ground.
    const u = g * w, fall = 0.18 / 0.28;
    let long = run;
    while (long < run + 1.6 && 1 - fall * long > kit.ground(u, f - long) + 0.12) long += 0.1;
    const out = f - long, up = 1 - fall * long, foot = Math.min(low, up, kit.ground(u, out)) - 0.2, sill = Math.min(foot, kit.ground(u, end) - 0.2);
    const post = { sides: 8, skin: white };
    kit.lathe([u, f + 0.12], [[0.19, 1], [0.19, 1.16], [0.13, 1.24], [0.11, 3.2], [0.17, 3.3], [0.21, 3.42], [0.21, 3.5], [0.12, 3.52], [0.12, 3.95]], post);
    kit.fine(() => {
      kit.box([u - 0.14, end - 0.16, 1], [u + 0.14, end, 3.95], white);
      // Curved brackets from the post to the beam.
      for (const [x, y] of [[-g, 0], [0, 1]]) {
        const arc = [[0.05, 3.3], [0.22, 3.55], [0.46, 3.76], [0.8, 3.9]];
        for (let i = 1; i < arc.length; i++) kit.beam([u + x * arc[i - 1][0], f + 0.12 + y * arc[i - 1][0], arc[i - 1][1]], [u + x * arc[i][0], f + 0.12 + y * arc[i][0], arc[i][1]], 0.07, 0.1, white, { ends: false });
      }
      // The cap of the cheek.
      kit.beam([u, end, 1], [u, f - 0.05, 1], 0.34, 0.09, white);
      kit.beam([u, f - 0.05, 1], [u, out, up], 0.34, 0.09, white);
    });
    // Two faces of boards, level beside the porch and sloping beside the steps.
    for (const s of [-1, 1]) {
      const x = u + s * 0.12, near = [[x, f, sill], [x, end, sill], [x, end, 1], [x, f, 1]], far = [[x, out, foot], [x, f, sill], [x, f, 1], [x, out, up]];
      for (const face of [near, far]) kit.plane(s < 0 ? [face[1], face[0], face[3], face[2]] : face, white);
    }
  }
  for (const g of [-1, 1]) kit.solid(g * w - 0.15, f - run - 0.6, g * w + 0.15, end);
}

// Louvres, a skirt with a small gable on each side, leaning walls with the clocks, a railed top.
function tower(kit, bare) {
  const square = (k) => corners([-k, -k, k, k]), body = square(HALF), skirt = 21.22, top = 25.7;
  kit.walls(body, skirt - FOOT, bare, { from: FOOT, foot: -0.6 });
  const rows = [[HALF + 0.58, skirt], [2.86, 21.8], [2.62, 22.7], [2.1, top]].map(([k, z]) => [square(k), z]);
  for (let k = 1; k < rows.length; k++) for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, [p, y] = rows[k - 1], [q, z] = rows[k];
    kit.plane([[...p[i], y], [...p[j], y], [...q[j], z], [...q[i], z]], k === 1 ? SHINGLE : "boards/white");
  }
  kit.eaves(rows[0][0], skirt, { trim: "white", over: 0.58, deep: 0.14 });
  kit.band(square(2.1), top - 0.02, 26, 0.18, white);
  kit.flat(square(2.2), 26.02, "tinroof/tin");
  body.forEach((a, i) => {
    const b = body[(i + 1) % 4], p = onto(kit, a, b);
    for (const x of [-1.53, 0, 1.53]) kit.bar(p, HALF + x - 0.55, HALF + x + 0.55, 16.85, 20.02, 0.02, "clapboard/weathered", { ends: false, top: false, under: false });
    // The gable over the skirt.
    const e = HALF + 0.44, peak = 22.36, q = kit.onWall([a[0], a[1]], [b[0], b[1]]), at = (x, z, out) => q(HALF + x, z, out);
    kit.plane([at(-1.5, 21.3, e - HALF), at(1.5, 21.3, e - HALF), at(0, peak, e - HALF)], "boards/white");
    kit.plane([at(-1.62, 21.3, e - HALF + 0.12), at(0, peak + 0.08, e - HALF + 0.12), at(0, peak + 0.08, -0.25), at(-1.62, 21.3, -0.25)].reverse(), SHINGLE);
    kit.plane([at(1.62, 21.3, e - HALF + 0.12), at(1.62, 21.3, -0.25), at(0, peak + 0.08, -0.25), at(0, peak + 0.08, e - HALF + 0.12)].reverse(), SHINGLE);
    // The clocks stand upright on the leaning wall, each in a drum.
    clock(kit, a, b, 23.9, 1.03, { out: -0.14 });
    kit.fine(() => {
      for (let k = 0; k < 16; k++) {
        const [g, h] = [k, k + 1].map((n) => (n * Math.PI) / 8), r = 1.2, s = (w, out) => at(r * Math.sin(w), 23.9 + r * Math.cos(w), out);
        kit.quad(s(h, -0.75), s(g, -0.75), s(g, -0.15), s(h, -0.15), white);
      }
      for (const x of [0.02, 2 * HALF - 0.5]) kit.bar(p, x, x + 0.48, FOOT - 0.3, 20.4, 0.07, white, { top: false });
      for (const x of [-0.765, 0.765]) kit.bar(p, HALF + x - 0.2, HALF + x + 0.2, 16.7, 20.2, 0.06, white, { top: false, under: false });
      kit.bar(p, 0, 2 * HALF, 16.55, 16.82, 0.11, white, { ends: false });
      kit.bar(p, 0, 2 * HALF, 20.05, 20.4, 0.09, white, { ends: false });
      for (const x of [0.2, HALF, 2 * HALF - 0.2]) kit.beam(p(x, 20.6, 0.05), p(x, skirt - 0.14, 0.42), 0.1, 0.11, white, { ends: false });
      for (const g of [-1, 1]) kit.beam(at(g * 1.62, 21.3, e - HALF + 0.08), at(0, peak + 0.06, e - HALF + 0.08), 0.1, 0.13, white, { ends: false });
      spike(kit, square(2.1)[i], 26, 1.3);
    });
  });
  cresting(kit, square(2.1), 26.02, 0.85);
  kit.fine(() => kit.cylinder([0, 0], 26, 31, 0.06, 0.03, { sides: 6, skin: "plain/weathered" }));
}

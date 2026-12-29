// The houses of the hillside between Pike and Stewart, from Railroad Avenue up to Front
// Street, as photograph DD of about 1894 shows them from the bay.
//
// "hillside" draws a house from the list of its parts in waterfront-cabins-sizes.js, which
// seattle/fits/fit_waterfront_cabins_houses.py writes. Each wall, roof, window, door, porch
// and sign there was read from the photograph as a pixel and turned into metres with the
// solved camera. The sides away from the bay are not in the picture. They have plain walls
// or the windows of the common houses, and are a guess, as is what lies inside a dark porch.
//
// The parts lie in a frame of their own: u along the front that faces the bay, from left to
// right for somebody on the water, v into the hill, and z the height in the world, not above
// the floor. sides: front to the bay, left to the north, right to the south, back to the hill.
import { register } from "./index.js";
import { SIZES } from "./waterfront-cabins-sizes.js";
import { york } from "./waterfront-cabins-york.js";

const plain = (paint) => (paint.includes("/") ? paint : "plain/" + paint);

// The two ends of a wall on one side of the frame, at the depth `on`, and the way from its
// first end to a place `t` along it.
const SIDES = {
  front: (on, t0, t1) => [[t0, on], [t1, on]],
  back: (on, t0, t1) => [[t1, on], [t0, on]],
  left: (on, t0, t1) => [[on, t1], [on, t0]],
  right: (on, t0, t1) => [[on, t0], [on, t1]],
};

// Letters as lines in a square of one, for those that the photograph shows.
const ROUND = [0.2, 0, 0, 0.2, 0, 0.8, 0.2, 1, 0.8, 1, 1, 0.8, 1, 0.2, 0.8, 0, 0.2, 0];
const STROKES = {
  A: [[0, 0, 0.5, 1, 1, 0], [0.2, 0.32, 0.8, 0.32]], C: [[1, 0.75, 0.8, 1, 0.2, 1, 0, 0.8, 0, 0.2, 0.2, 0, 0.8, 0, 1, 0.25]], D: [[0, 0, 0, 1, 0.7, 1, 1, 0.75, 1, 0.25, 0.7, 0, 0, 0]],
  E: [[1, 0, 0, 0, 0, 1, 1, 1], [0, 0.5, 0.75, 0.5]], F: [[0, 0, 0, 1, 1, 1], [0, 0.5, 0.75, 0.5]], G: [[1, 0.78, 0.8, 1, 0.2, 1, 0, 0.8, 0, 0.2, 0.2, 0, 1, 0, 1, 0.42, 0.6, 0.42]],
  H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]], I: [[0.5, 0, 0.5, 1]], K: [[0, 0, 0, 1], [1, 1, 0.05, 0.4], [0.35, 0.6, 1, 0]], L: [[0, 1, 0, 0, 1, 0]],
  N: [[0, 0, 0, 1, 1, 0, 1, 1]], O: [ROUND], P: [[0, 0, 0, 1, 0.8, 1, 1, 0.85, 1, 0.6, 0.8, 0.45, 0, 0.45]], R: [[0, 0, 0, 1, 0.8, 1, 1, 0.85, 1, 0.6, 0.8, 0.47, 0, 0.47], [0.55, 0.47, 1, 0]],
  S: [[1, 0.8, 0.8, 1, 0.2, 1, 0, 0.82, 0, 0.65, 0.2, 0.52, 0.8, 0.48, 1, 0.35, 1, 0.18, 0.8, 0, 0.2, 0, 0, 0.2]], T: [[0.5, 0, 0.5, 1], [0, 1, 1, 1]], U: [[0, 1, 0, 0.2, 0.2, 0, 0.8, 0, 1, 0.2, 1, 1]],
  V: [[0, 1, 0.5, 0, 1, 1]], Y: [[0, 1, 0.5, 0.48, 1, 1], [0.5, 0.48, 0.5, 0]], 1: [[0.2, 0.8, 0.55, 1, 0.55, 0], [0.2, 0, 0.9, 0]],
  8: [[0.2, 0.52, 0.05, 0.68, 0.05, 0.85, 0.22, 1, 0.78, 1, 0.95, 0.85, 0.95, 0.68, 0.8, 0.52, 0.2, 0.52, 0, 0.35, 0, 0.17, 0.2, 0, 0.8, 0, 1, 0.17, 1, 0.35, 0.8, 0.52]],
  "&": [[1, 0, 0.2, 0.75, 0.25, 0.95, 0.5, 1, 0.68, 0.85, 0.6, 0.65, 0.08, 0.35, 0.05, 0.15, 0.25, 0, 0.6, 0, 1, 0.42]], ",": [[0.6, 0.1, 0.6, 0, 0.3, -0.16]], ".": [[0.35, 0, 0.65, 0]],
};
const FEET = { H: [[0, 0], [0, 1], [1, 0], [1, 1]], T: [[0.5, 0]], E: [[0, 0], [0, 1]], L: [[0, 1]], Y: [[0, 1], [1, 1], [0.5, 0]], R: [[0, 0], [1, 0]], K: [[0, 0], [0, 1], [1, 0], [1, 1]], F: [[0, 0]], I: [[0.5, 0], [0.5, 1]], A: [[0, 0], [1, 0]] };

const DRAW = {
  york,
  // Four walls and a roof. They go down into the ground unless `foot` says where they end. `spin` turns the frame of
  // this one box: u and v of its new middle, and how far, in degrees.
  box(kit, { spin, ...more }) {
    if (spin) kit.at({ at: spin.slice(0, 2), turn: spin[2] }, () => DRAW.body(kit, more));
    else DRAW.body(kit, more);
  },
  body(kit, { r, z: [z0, z1], on, paint, trim = "weathered", roof = "none", along = "u", rise = 0, up = "back", over = 0.3, roofing = "roof/shingle", foot, sides = {}, high, lip, cut }) {
    const [u0, v0, u1, v1] = r, tall = z1 - z0;
    kit.at({ z: z0 }, () => {
      const look = (side) => kit.facade({ on, paint, trim, bays: 0, window: "sash", foot: "wall", ...sides[side] });
      const gable = roof === "gable" ? rise : 0, lean = roof === "lean" ? rise : 0, base = foot === undefined ? {} : { foot: foot - z0 };
      const wall = (side, a, b, l, m, peak) => {
        const wide = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l === m) kit.wall(a, b, tall + l, look(side), { ...base, gable: peak });
        else kit.wall(a, b, tall, look(side), { ...base, top: [[wide, tall + m], [0, tall + l]] });
      };
      const [f, b, l, q] = [up === "front", up === "back", up === "left", up === "right"].map((yes) => (yes ? lean : 0));
      wall("front", [u0, v0], [u1, v0], f + l, f + q, along === "v" ? gable : 0);
      // With a cut corner the walls on the two streets are drawn on their own.
      if (!cut) wall("right", [u1, v0], [u1, v1], q + f, q + b, along === "u" ? gable : 0);
      if (!cut) wall("back", [u1, v1], [u0, v1], b + q, b + l, along === "v" ? gable : 0);
      wall("left", [u0, v1], [u0, v0], l + b, l + f, along === "u" ? gable : 0);
      if (roof === "gable") kit.gable(r, tall, rise, { along, over, skin: roofing, trim });
      else if (roof === "lean") kit.lean(r, tall, tall + rise, { up, over, skin: roofing, trim });
      else if (roof === "hip") kit.hip(r, tall, rise, { over, skin: roofing, trim });
      else if (roof === "flat") {
        const path = [[u0, v0], [u1, v0], ...(cut ? [[u1, v1 - cut], [u1 - cut, v1]] : [[u1, v1]]), [u0, v1]];
        kit.flat(path, tall - (high ?? 0.3), "tarroof/tar");
        if (lip) kit.cornice(path, tall - lip.high, { skin: "plain/" + trim, style: "plain", every: 1.2, ...lip });
      }
      if (foot !== undefined) kit.flat([[u0, v1], [u1, v1], [u1, v0], [u0, v0]].reverse(), foot - z0 + 0.01, "plain/weathered");
    });
  },
  // A window or a dark opening. The boards round it and its glass can be seen from afar.
  hole(kit, { side = "front", on, t: [t0, t1], z: [z0, z1], trim = "white", ring = 0.12, bars = [1, 2], sash = trim, lit = 0, open, head, sill = true, out = 0 }) {
    const [a, b] = SIDES[side](on, t0, t1), p = kit.onWall(a, b, z0), w = Math.abs(t1 - t0), h = z1 - z0, t = plain(trim), s = plain(sash);
    const bow = head ? Math.min(0.24 * w, 0.3 * h) : 0, arc = (g, o) => {
      const all = [p(-g, -g, o), p(w + g, -g, o), p(w + g, h - bow, o)];
      if (bow) for (const [x, y] of [[0.8, 0.62], [0.5, 1], [0.2, 0.62]]) all.push(p(w * x + g * (2 * x - 1), h - bow + (bow + g) * y, o));
      else all[2] = p(w + g, h + g, o), all.push(p(-g, h + g, o));
      if (bow) all.push(p(-g, h - bow, o));
      return all;
    };
    if (ring) kit.plane(arc(ring, out + 0.02), t);
    kit.plane(arc(0, out + 0.055), open ? "plain/black" : { on: "glass", paint: "slate", trim: "white", bays: 0, storeys: 1, window: "none", top: "none", ground: "same", door: 15, first: 0, lit });
    kit.fine(() => {
      if (ring) {
        const top = h - bow;
        kit.bar(p, -ring, 0, -ring, top, out + 0.09, t);
        kit.bar(p, w, w + ring, -ring, top, out + 0.09, t);
        if (!bow) kit.bar(p, -ring, w + ring, h, h + ring, out + 0.1, t);
        if (sill) kit.bar(p, -ring - 0.05, w + ring + 0.05, -ring - 0.04, -0.01, out + 0.14, t);
      }
      if (open) return;
      for (let i = 1; i < bars[0]; i++) kit.bar(p, (w * i) / bars[0] - 0.02, (w * i) / bars[0] + 0.02, 0, h - bow, out + 0.075, s, { ends: false, top: false, under: false });
      for (let i = 1; i < bars[1]; i++) kit.bar(p, 0, w, (h * i) / bars[1] - 0.025, (h * i) / bars[1] + 0.025, out + 0.075, s, { ends: false, top: false, under: false });
    });
  },
  door(kit, { side = "front", on, t: [t0, t1], z: [z0, z1], paint = "brown", trim = "white", ring = 0.1, panels = 2, out = 0 }) {
    const [a, b] = SIDES[side](on, t0, t1), p = kit.onWall(a, b, z0), w = Math.abs(t1 - t0), h = z1 - z0, t = plain(trim), s = plain(paint);
    if (ring) kit.plane([p(-ring, 0, out + 0.02), p(w + ring, 0, out + 0.02), p(w + ring, h + ring, out + 0.02), p(-ring, h + ring, out + 0.02)], t);
    kit.plane([p(0, 0, out + 0.055), p(w, 0, out + 0.055), p(w, h, out + 0.055), p(0, h, out + 0.055)], s);
    kit.fine(() => {
      if (ring) kit.bar(p, -ring, 0, 0, h, out + 0.09, t), kit.bar(p, w, w + ring, 0, h, out + 0.09, t), kit.bar(p, -ring, w + ring, h, h + ring, out + 0.1, t);
      if (panels) for (const [y0, y1] of [[0.08, 0.42], [0.5, 0.94]]) for (let i = 0; i < panels; i++) kit.bar(p, (w * (i + 0.14)) / panels, (w * (i + 0.86)) / panels, h * y0, h * y1, out + 0.075, s);
      else for (const y of [0.18, 0.8]) kit.bar(p, 0.04, w - 0.04, h * y - 0.06, h * y + 0.06, out + 0.09, s);
      kit.bar(p, w - 0.16, w - 0.11, h * 0.45, h * 0.45 + 0.05, out + 0.1, "plain/iron");
    });
  },
  // Boards, a painted patch or a course on a wall.
  patch(kit, { side = "front", on, t: [t0, t1], z: [z0, z1], skin, out = 0.05 }) {
    const [a, b] = SIDES[side](on, t0, t1);
    kit.bar(kit.onWall(a, b, z0), 0, Math.abs(t1 - t0), 0, z1 - z0, out, plain(skin));
  },
  sign(kit, { side = "front", on, t: [t0, t1], z: [z0, z1], text, ink = "white", board, font = 0, out = 0.08, fill = 0.92, edge }) {
    const [a, b] = SIDES[side](on, t0, t1);
    if (edge) kit.bar(kit.onWall(a, b, z0), -0.14, Math.abs(t1 - t0) + 0.14, -0.14, z1 - z0 + 0.14, out - 0.02, plain(edge));
    kit.letters(text, a, b, z0, z1 - z0, { ink, board, font, out, fill });
  },
  // Letters that were read one by one, each [left, right, foot, height, letter], in strokes as thick as in the photograph. feet gives them their blocks.
  painted(kit, { on, list, ink = "white", thick = 0.2, feet = false, out = 0.07 }) {
    for (const [t0, t1, z, high, letter] of list) {
      const t = thick * high, wide = t1 - t0, X = (x) => t0 + t / 2 + x * (wide - t), Z = (y) => z + t / 2 + y * (high - t);
      const bar = (x0, z0, x1, z1) => {
        const l = Math.hypot(x1 - x0, z1 - z0) || 1, a = ((x1 - x0) / l) * (t / 2), b = ((z1 - z0) / l) * (t / 2);
        const p = (x, y, i, j) => [x + i * a - j * b, on - out, y + i * b + j * a];
        kit.quad(p(x0, z0, -1, -1), p(x1, z1, 1, -1), p(x1, z1, 1, 1), p(x0, z0, -1, 1), plain(ink));
      };
      for (const line of STROKES[letter] ?? []) for (let i = 2; i < line.length; i += 2) bar(X(line[i - 2]), Z(line[i - 1]), X(line[i]), Z(line[i + 1]));
      if (feet) for (const [x, y] of FEET[letter] ?? []) kit.quad([X(x) - t * 0.95, on - out, Z(y) - t * 0.3], [X(x) + t * 0.95, on - out, Z(y) - t * 0.3], [X(x) + t * 0.95, on - out, Z(y) + t * 0.3], [X(x) - t * 0.95, on - out, Z(y) + t * 0.3], plain(ink));
    }
  },
  // A line painted on a wall, through places [u, z].
  stroke(kit, { on, path, wide = 0.12, skin = "white", out = 0.06 }) {
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1], path[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(-(b[1] - a[1]) / l) * (wide / 2), ((b[0] - a[0]) / l) * (wide / 2)];
      const p = (q, k) => [q[0] + n[0] * k, on - out, q[1] + n[1] * k];
      kit.quad(p(a, -1), p(b, -1), p(b, 1), p(a, 1), plain(skin));
    }
  },
  // Letters on a curve, each on its own, as over the door of a warehouse.
  arch(kit, { on, t: [t0, t1], z: [z0, z1], high, text, ink = "white", board }) {
    const n = text.length, w = (t1 - t0) / n;
    for (let i = 0; i < n; i++) {
      if (text[i] === " ") continue;
      const s = ((i + 0.5) / n) * 2 - 1, z = z0 + (z1 - z0) * (1 - s * s);
      kit.letters(text[i], [t0 + i * w, on], [t0 + (i + 1) * w, on], z, high, { ink, board, out: 0.06, fill: 1 });
    }
  },
  // A floor of planks, with its rail and the posts that carry it.
  deck(kit, { r: [u0, v0, u1, v1], z, thick = 0.16, skin = "weathered", rail, open = ["front"], posts, post = 0.14, foot, brace }) {
    kit.box([u0, v0, z - thick], [u1, v1, z], "deck/" + skin, { under: true });
    const line = { front: [[u0, v0], [u1, v0]], left: [[u0, v1], [u0, v0]], right: [[u1, v0], [u1, v1]] };
    if (rail) for (const side of open) {
      const [a, b] = line[side], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.6));
      kit.beam([...a, z + rail.high], [...b, z + rail.high], 0.07, 0.09, plain(rail.skin));
      for (let i = 0; i <= n; i++) kit.post([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n], z, z + rail.high, 0.08, plain(rail.skin));
      if (rail.boards) kit.beam([...a, z + rail.high * 0.5], [...b, z + rail.high * 0.5], 0.05, rail.high * 0.8, "boards/" + rail.skin);
      else kit.rail(a, b, z, { high: rail.high, pattern: rail.pattern ?? "rail", skin: rail.skin });
    }
    if (!posts) return;
    const at = Array.isArray(posts) ? posts : Array.from({ length: posts + 1 }, (_, i) => u0 + 0.1 + ((u1 - u0 - 0.2) * i) / posts);
    const rows = v1 - v0 > 2.6 ? [v0 + 0.1, v1 - 0.1] : [v0 + 0.1];
    for (const v of rows) at.forEach((u, i) => {
      const low = foot ?? Math.min(z - 0.2, kit.ground(u, v)) - 0.3;
      kit.post([u, v], low, z - thick, post, plain(skin));
      if (brace && i && low < z - 1) kit.beam([at[i - 1], v, Math.max(low, z - 3.2) + 0.3], [u, v, z - thick - 0.1], 0.05, 0.14, plain(skin));
    });
  },
  beam(kit, { p, q, wide = 0.1, high = 0.1, skin = "weathered" }) {
    kit.beam(p, q, wide, high, plain(skin));
  },
  post(kit, { at, z: [z0, z1], thick = 0.14, skin = "weathered" }) {
    kit.post(at, z0, z1, thick, plain(skin));
  },
  // A flight of steps between two places [u, v, z].
  stair(kit, { p, q, wide = 1, skin = "weathered", rail = true }) {
    const run = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...run) || 1, s = [(-run[1] / l) * (wide / 2), (run[0] / l) * (wide / 2)], n = Math.max(2, Math.round(Math.abs(q[2] - p[2]) / 0.19));
    for (const k of [-1, 1]) {
      kit.beam([p[0] + s[0] * k, p[1] + s[1] * k, p[2] - 0.12], [q[0] + s[0] * k, q[1] + s[1] * k, q[2] - 0.12], 0.06, 0.28, plain(skin));
      if (rail) kit.beam([p[0] + s[0] * k, p[1] + s[1] * k, p[2] + 0.85], [q[0] + s[0] * k, q[1] + s[1] * k, q[2] + 0.85], 0.06, 0.08, plain(skin));
    }
    const tread = (i, m, h) => {
      const at = (t, k) => [p[0] + run[0] * t + s[0] * k, p[1] + run[1] * t + s[1] * k, p[2] + (q[2] - p[2]) * ((i + 0.5) / m) + h];
      kit.quad(at(i / m, -1), at(i / m, 1), at((i + 1) / m, 1), at((i + 1) / m, -1), "deck/" + skin);
    };
    kit.fine(() => {
      for (let i = 0; i < n; i++) tread(i, n, 0);
      if (rail) for (let i = 0; i <= 4; i++) for (const k of [-1, 1]) {
        const t = i / 4, z = p[2] + (q[2] - p[2]) * t;
        kit.post([p[0] + run[0] * t + s[0] * k, p[1] + run[1] * t + s[1] * k], z - 0.1, z + 0.85, 0.07, plain(skin));
      }
    });
  },
  // A roof of boards or shingles that hangs out from a wall, over a door or a porch.
  awning(kit, { u: [u0, u1], v: [v0, v1], z: [z0, z1], skin, trim, thick }) {
    kit.plane([[u0, v0, z0], [u1, v0, z0], [u1, v1, z1], [u0, v1, z1]], skin);
    kit.plane([[u0, v1, z1 - thick], [u1, v1, z1 - thick], [u1, v0, z0 - thick], [u0, v0, z0 - thick]], "plain/weathered");
    kit.quad([u0, v0, z0 - thick], [u1, v0, z0 - thick], [u1, v0, z0], [u0, v0, z0], plain(trim));
    kit.quad([u0, v1, z1 - thick], [u0, v0, z0 - thick], [u0, v0, z0], [u0, v1, z1], plain(trim));
    kit.quad([u1, v0, z0 - thick], [u1, v1, z1 - thick], [u1, v1, z1], [u1, v0, z0], plain(trim));
  },
  chimney(kit, { at, z: [z0, z1], wide = 0.6, deep = wide, skin = "brick/darkbrick" }) {
    if (skin === "pipe") kit.cylinder(at, z0, z1, 0.09, 0.09, { sides: 6, skin: "plain/iron" });
    else kit.chimney(at, z0, z1, { wide, deep, skin });
  },
  // Washing on a line: the pieces hang from z, each [where along it, wide, long].
  wash(kit, { p, q, pieces, skin = "plain/white" }) {
    kit.fine(() => kit.beam(p, q, 0.015, 0.015, "plain/weathered"));
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), at = (x, down) => [p[0] + ((q[0] - p[0]) * x) / l, p[1] + ((q[1] - p[1]) * x) / l, p[2] + ((q[2] - p[2]) * x) / l - down];
    for (const [x, w, h, tone] of pieces) {
      const cloth = tone ?? skin;
      kit.quad(at(x, h), at(x + w, h), at(x + w, 0.02), at(x, 0.02), cloth);
      kit.quad(at(x + w, h), at(x, h), at(x, 0.02), at(x + w, 0.02), cloth);
    }
  },
  crate(kit, { r: [u0, v0, u1, v1], z: [z0, z1], skin }) {
    kit.box([u0, v0, z0], [u1, v1, z1], skin);
  },
  // The steep roof that leans back all round a flat deck.
  skirt(kit, { r: [u0, v0, u1, v1], z: [z0, z1], inset, skin }) {
    const o = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], q = [[u0 + inset, v0 + inset], [u1 - inset, v0 + inset], [u1 - inset, v1 - inset], [u0 + inset, v1 - inset]];
    o.forEach((a, i) => kit.plane([[...a, z0], [...o[(i + 1) % 4], z0], [...q[(i + 1) % 4], z1], [...q[i], z1]], skin));
    kit.flat(q, z1, "tarroof/tar");
  },
  cone(kit, { at, r, z: [z0, z1], sides = 8, skin = "roof/shingle", trim = "weathered" }) {
    kit.spire(at, r, z0, z1 - z0, { sides, skin, trim, bell: 0, finial: 0.6 });
  },
  // A bay or a turret: a ring of walls from z0 to z1.
  prism(kit, { path, z: [z0, z1], on, paint, trim = "weathered" }) {
    kit.at({ z: z0 }, () => {
      for (let i = 0; i < path.length - 1; i++) kit.wall(path[i], path[i + 1], z1 - z0, kit.facade({ on, paint, trim, bays: 0, foot: "wall" }), { foot: 0 });
      kit.flat(path, z1 - z0, "tarroof/tar");
      kit.flat([...path].reverse(), 0, plain(paint));
    });
  },
};

register("hillside", (kit, record) => {
  const size = SIZES[record.id];
  if (!size) throw Error("waterfront-cabins-sizes.js has no " + record.id);
  const { x, y, z } = kit.base, dx = size.at[0] - x, dy = size.at[1] - y, { c, s } = kit.turned;
  // The frame of the list lies in the world, whatever way the record itself is turned.
  kit.at({ at: [dx * c + dy * s, dy * c - dx * s], z: -z, turn: size.turn - (Math.atan2(s, c) * 180) / Math.PI }, () => {
    const draw = () => { for (const { k, ...part } of size.parts) DRAW[k](kit, part); };
    // What lies on the water goes up and down with it.
    if (size.floats) kit.afloat(draw);
    else draw();
  });
});

// Parts that the works, wharves, depots and pavilions of the works-*.js files share.
// Nothing here is a landmark of its own.
import { corners } from "../build.js";

// What stands on a wharf meets the planks and does not go down to the sea bed.
export function onDeck(kit, below = 0.12) {
  const z = kit.oz - below;
  kit.terrain = () => z;
}
export const rectOf = (u, v, w, d) => [u - w / 2, v - d / 2, u + w / 2, v + d / 2];
export const pathOf = (u, v, w, d) => corners(rectOf(u, v, w, d));

// A gable roof with its four walls. along is the way of the ridge.
export function hall(kit, { at = [0, 0], size, from = 0, high, rise, along = "v", facade, end = facade, side = facade, skin = "roof/shingle", trim = "weathered", over = 0.35, skip = [], ends, foot }) {
  const rect = rectOf(...at, ...size), [a, b, c, d] = corners(rect), o = { from, foot };
  const wall = (name, p, q, gabled) => !skip.includes(name) && kit.wall(p, q, high, gabled ? end : side, { ...o, gable: gabled ? rise : 0 });
  wall("front", a, b, along === "v");
  wall("right", b, c, along === "u");
  wall("back", c, d, along === "v");
  wall("left", d, a, along === "u");
  kit.gable(rect, from + high, rise, { along, over, ends, skin, trim });
  return { rect, path: [a, b, c, d], eave: from + high, top: from + high + rise };
}

// A roof on bowed trusses: the ends of the hall are closed up to the curve.
export function bowed(kit, { at = [0, 0], size, high, rise, facade, side = facade, skin = "tarroof/tar", trim = "barn", sides = 14, over = 0.35 }) {
  const [u, v] = at, [w, d] = size, h = w / 2, r = (h * h + rise * rise) / (2 * rise), arc = (x) => high + Math.sqrt(r * r - x * x) - (r - rise);
  const [a, b, c, e] = pathOf(u, v, w, d), xs = Array.from({ length: sides + 1 }, (_, i) => -h + (w * i) / sides);
  const top = xs.map((x) => [x + h, arc(x)]).reverse();
  kit.wall(a, b, high, facade, { top });
  kit.wall(b, c, high, side);
  kit.wall(c, e, high, facade, { top });
  kit.wall(e, a, high, side);
  const [f, g] = [v - d / 2 - over, v + d / 2 + over];
  for (let i = 0; i < sides; i++) {
    const [p, q] = [xs[i] - (i ? 0 : over), xs[i + 1] + (i === sides - 1 ? over : 0)], z = (k, x) => (k ? arc(Math.max(-h, Math.min(h, x))) : high - 0.15) + 0.06;
    const [s, t] = [z(i, p), z(i < sides - 1, q)];
    kit.plane([[u + p, g, s], [u + p, f, s], [u + q, f, t], [u + q, g, t]].reverse(), skin);
    kit.fine(() => {
      for (const y of [f, g]) kit.quad([u + p, y, s - 0.3], [u + q, y, t - 0.3], [u + q, y, t + 0.03], [u + p, y, s + 0.03], "plain/" + trim);
    });
  }
  return arc;
}

// Doors that slide on a rail, with braces across them.
export function slider(kit, a, b, x, { wide = 3.2, high = 3.4, from = 0, skin = "barn", trim = "weathered", brace = "x" } = {}) {
  const p = kit.onWall(a, b, from), [l, r] = [x - wide / 2, x + wide / 2];
  kit.bar(p, l, r, 0.03, high, 0.07, "boards/" + skin);
  kit.fine(() => {
    const t = "plain/" + trim, m = 0.17;
    kit.bar(p, l - wide * 0.55, r + 0.1, high + 0.02, high + 0.14, 0.15, "plain/iron");
    for (const [s, e] of [[l, l + m], [r - m, r]]) kit.bar(p, s, e, 0.03, high, 0.12, t);
    for (const y of [0.03, high / 2 - m / 2, high - m]) kit.bar(p, l, r, y, y + m, 0.115, t);
    if (brace === "x") for (const [y0, y1] of [[0.1, high / 2], [high / 2, high - 0.1]]) kit.beam(p(l + m, y0, 0.09), p(r - m, y1, 0.09), 0.05, 0.13, t, { ends: false });
  });
}

// An open door or a dark opening in a wall.
export function gap(kit, a, b, x, { wide = 3, high = 3.2, from = 0, trim = "weathered" } = {}) {
  const p = kit.onWall(a, b, from), [l, r] = [x - wide / 2, x + wide / 2];
  kit.quad(p(l, 0.02, 0.03), p(r, 0.02, 0.03), p(r, high, 0.03), p(l, high, 0.03), "plain/black");
  kit.fine(() => {
    kit.bar(p, l - 0.16, l, 0, high + 0.16, 0.09, "plain/" + trim);
    kit.bar(p, r, r + 0.16, 0, high + 0.16, 0.09, "plain/" + trim);
    kit.bar(p, l, r, high, high + 0.16, 0.09, "plain/" + trim);
  });
}

// A flag on its pole.
export function flag(kit, at, z, high, { wide = 1.9, skin = "canvas/barn", pole = "plain/white", turn = 0.5 } = {}) {
  kit.fine(() => {
    kit.cylinder(at, z, z + high, 0.055, 0.03, { sides: 6, skin: pole });
    const c = Math.cos(turn), s = Math.sin(turn), t = wide * 0.55;
    for (const k of [1, -1]) {
      const q = [[...at, z + high - t], [at[0] + c * wide * 0.5, at[1] + s * wide * 0.5 + 0.1, z + high - t - 0.12], [at[0] + c * wide, at[1] + s * wide, z + high - t - 0.05], [at[0] + c * wide, at[1] + s * wide, z + high - 0.1], [at[0] + c * wide * 0.5, at[1] + s * wide * 0.5 + 0.1, z + high - 0.12], [...at, z + high]];
      for (const [i, j, m, n] of [[0, 1, 4, 5], [1, 2, 3, 4]]) kit.plane(k > 0 ? [q[i], q[j], q[m], q[n]] : [q[n], q[m], q[j], q[i]], skin);
    }
  });
}

// Letters painted on a wall by a brush, one after the other along a curve.
// place(t) gives [along the wall, height] for t from 0 to 1.
export function curved(kit, text, a, b, place, high, { ink = "white", out = 0.06 } = {}) {
  const p = kit.onWall(a, b), n = text.length;
  for (let i = 0; i < n; i++) {
    if (text[i] === " ") continue;
    const [x0, y0] = place(i / n), [x1, y1] = place((i + 1) / n), l = Math.hypot(x1 - x0, y1 - y0), up = [x0 - (y1 - y0) / l, y0 + (x1 - x0) / l];
    onRoof(kit, text[i], p(x0, y0, out), p(x1, y1, out), p(...up, out), high, { ink });
  }
}
// The same on a straight line. a and b are the ends of the line on the wall.
export function painted(kit, text, a, b, z, high, { ink = "white" } = {}) {
  onRoof(kit, text, [...a, z], [...b, z], [...a, z + 1], high, { ink });
}

// Lettering painted on the slope of a roof, as if on boards that lie on it. a and b are
// points [u, v, z] on the lower edge of the line, up is a third point above a.
export function onRoof(kit, text, a, b, up, high, { ink = "white" } = {}) {
  // Every letter is a few strokes of a brush.
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = text.length, cell = l / n;
  const e = [0, 1, 2].map((i) => (b[i] - a[i]) / l), m = Math.hypot(...up.map((x, i) => x - a[i])), g = up.map((x, i) => (x - a[i]) / m);
  const h = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]];
  const p = (x, y, o = 0.05) => [0, 1, 2].map((i) => a[i] + e[i] * x + g[i] * y + h[i] * o);
  const bar = (x0, y0, x1, y1, t) => {
    const d = Math.hypot(x1 - x0, y1 - y0) || 1, [s, c] = [((y1 - y0) / d) * (t / 2), ((x1 - x0) / d) * (t / 2)];
    kit.quad(p(x0 + s, y0 - c), p(x1 + s, y1 - c), p(x1 - s, y1 + c), p(x0 - s, y0 + c), "plain/" + ink);
  };
  for (let i = 0; i < n; i++) for (const [x0, y0, x1, y1] of STROKES[text[i]] ?? []) bar((i + 0.14 + 0.72 * x0) * cell, y0 * high, (i + 0.14 + 0.72 * x1) * cell, y1 * high, high * 0.17);
}
const STROKES = {
  F: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.8, 0.5]], V: [[0, 1, 0.5, 0], [0.5, 0, 1, 1]], Z: [[0, 1, 1, 1], [1, 1, 0, 0], [0, 0, 1, 0]], J: [[1, 1, 1, 0.2], [1, 0.2, 0.8, 0], [0.8, 0, 0.2, 0], [0.2, 0, 0, 0.25]],
  ".": [[0.4, 0.06, 0.6, 0.06]], ",": [[0.5, 0.12, 0.35, -0.16]], "'": [[0.5, 1, 0.42, 0.72]], "-": [[0.15, 0.5, 0.85, 0.5]], "1": [[0.5, 0, 0.5, 1], [0.5, 1, 0.3, 0.8]],
  A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.2, 0.36, 0.8, 0.36]], B: [[0, 0, 0, 1], [0, 1, 0.8, 1], [0, 0.5, 0.9, 0.5], [0, 0, 0.9, 0], [0.9, 0, 0.9, 0.5], [0.8, 0.5, 0.8, 1]],
  C: [[1, 0.85, 0.7, 1], [0.7, 1, 0.2, 1], [0.2, 1, 0, 0.75], [0, 0.75, 0, 0.25], [0, 0.25, 0.2, 0], [0.2, 0, 0.7, 0], [0.7, 0, 1, 0.15]], D: [[0, 0, 0, 1], [0, 1, 0.6, 1], [0.6, 1, 1, 0.7], [1, 0.7, 1, 0.3], [1, 0.3, 0.6, 0], [0.6, 0, 0, 0]],
  E: [[0, 0, 0, 1], [0, 1, 1, 1], [0, 0.5, 0.8, 0.5], [0, 0, 1, 0]], G: [[1, 0.85, 0.7, 1], [0.7, 1, 0.2, 1], [0.2, 1, 0, 0.75], [0, 0.75, 0, 0.25], [0, 0.25, 0.2, 0], [0.2, 0, 1, 0], [1, 0, 1, 0.45], [1, 0.45, 0.6, 0.45]],
  I: [[0.5, 0, 0.5, 1]], K: [[0, 0, 0, 1], [0, 0.4, 1, 1], [0.35, 0.6, 1, 0]], L: [[0, 0, 0, 1], [0, 0, 1, 0]], M: [[0, 0, 0, 1], [0, 1, 0.5, 0.3], [0.5, 0.3, 1, 1], [1, 1, 1, 0]], N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]],
  O: [[0.2, 0, 0.8, 0], [0.8, 0, 1, 0.25], [1, 0.25, 1, 0.75], [1, 0.75, 0.8, 1], [0.8, 1, 0.2, 1], [0.2, 1, 0, 0.75], [0, 0.75, 0, 0.25], [0, 0.25, 0.2, 0]], P: [[0, 0, 0, 1], [0, 1, 0.9, 1], [0.9, 1, 0.9, 0.5], [0.9, 0.5, 0, 0.5]],
  R: [[0, 0, 0, 1], [0, 1, 0.9, 1], [0.9, 1, 0.9, 0.5], [0.9, 0.5, 0, 0.5], [0.4, 0.5, 1, 0]], S: [[1, 0.85, 0.2, 1], [0.2, 1, 0, 0.75], [0, 0.75, 1, 0.3], [1, 0.3, 0.8, 0], [0.8, 0, 0, 0.12]], T: [[0.5, 0, 0.5, 1], [0, 1, 1, 1]], U: [[0, 1, 0, 0.2], [0, 0.2, 0.2, 0], [0.2, 0, 0.8, 0], [0.8, 0, 1, 0.2], [1, 0.2, 1, 1]],
  Y: [[0, 1, 0.5, 0.5], [1, 1, 0.5, 0.5], [0.5, 0.5, 0.5, 0]], W: [[0, 1, 0.25, 0], [0.25, 0, 0.5, 0.7], [0.5, 0.7, 0.75, 0], [0.75, 0, 1, 1]], H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]], "&": [[0.1, 0, 0.8, 0.8], [0.8, 0.8, 0.5, 1], [0.5, 1, 0.3, 0.8], [0.3, 0.8, 1, 0], [0.1, 0, 0, 0.3], [0, 0.3, 0.9, 0.4]],
};

// A raised part along the ridge with louvres or glass, to let out steam.
export function lantern(kit, { from, to, v, u, wide = 2.4, z, high = 1.2, rise = 0.6, paint = "weathered", skin = "roof/shingle", along = "v" }) {
  const rect = along === "v" ? [u - wide / 2, from, u + wide / 2, to] : [from, v - wide / 2, to, v + wide / 2];
  kit.walls(corners(rect), high, "boards/" + paint, { from: z });
  kit.fine(() => {
    const [a, b, c, d] = corners(rect);
    for (const [p, q] of along === "v" ? [[b, c], [d, a]] : [[a, b], [c, d]]) {
      const on = kit.onWall(p, q, z), l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      kit.quad(on(0.2, high - 0.85, 0.02), on(l - 0.2, high - 0.85, 0.02), on(l - 0.2, high - 0.12, 0.02), on(0.2, high - 0.12, 0.02), "plain/black");
      for (let y = high - 0.8; y < high - 0.15; y += 0.22) kit.quad(on(0.2, y, 0.14), on(l - 0.2, y, 0.14), on(l - 0.2, y + 0.16, 0.03), on(0.2, y + 0.16, 0.03), "plain/" + paint);
    }
  });
  kit.gable(rect, z + high, rise, { along, over: 0.3, skin, trim: paint, deep: 0.1 });
}

// Water barrels on the ridge of a mill, against sparks, with a walk between them.
export function barrels(kit, from, to, z, { along = "v", at = 0, every = 7 } = {}) {
  kit.fine(() => {
    const n = Math.max(1, Math.round((to - from) / every));
    for (let i = 0; i <= n; i++) {
      const s = from + ((to - from) * i) / n, p = along === "v" ? [at, s] : [s, at];
      kit.box([p[0] - 0.45, p[1] - 0.45, z - 0.35], [p[0] + 0.45, p[1] + 0.45, z + 0.1], "boards/weathered");
      kit.lathe(p, [[0.25, z + 0.1], [0.31, z + 0.48], [0.25, z + 0.86], [0.2, z + 0.84]], { sides: 9, skin: "boards/plank" });
    }
  });
}

// A round wooden tank on a frame of posts.
export function tank(kit, at, { base = 6, wide = 3.6, high = 3, skin = "boards/barn", roof = true, foot = -0.2 } = {}) {
  const h = wide * 0.42;
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) kit.beam([at[0] + i * h * 1.2, at[1] + j * h * 1.2, foot], [at[0] + i * h, at[1] + j * h, base], 0.26, 0.26, "timber/pile", { ends: false });
  kit.box([at[0] - wide * 0.55, at[1] - wide * 0.55, base], [at[0] + wide * 0.55, at[1] + wide * 0.55, base + 0.22], "deck/plank", { under: true });
  kit.cylinder(at, base + 0.22, base + 0.22 + high, wide / 2, wide / 2 - 0.12, { sides: 14, skin });
  if (roof) kit.spire(at, wide / 2, base + 0.22 + high, wide * 0.3, { sides: 14, over: 0.2, bell: 0, skin: "roof/shingle", finial: 0.5, trim: "weathered" });
  kit.fine(() => {
    for (let i = 0; i < 4; i++) kit.lathe(at, [[wide / 2 + 0.01 - i * 0.03, base + 0.5 + i * high * 0.25], [wide / 2 + 0.05 - i * 0.03, base + 0.52 + i * high * 0.25], [wide / 2 + 0.05 - i * 0.03, base + 0.6 + i * high * 0.25], [wide / 2 - i * 0.03, base + 0.62 + i * high * 0.25]], { sides: 14, skin: "plain/iron" });
    const s = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) {
      const [a, b] = [s[i], s[(i + 1) % 4]], low = h * 1.17, up = h * 1.04;
      kit.beam([at[0] + a[0] * low, at[1] + a[1] * low, 0.6], [at[0] + b[0] * up, at[1] + b[1] * up, base - 0.4], 0.07, 0.18, "timber/pile", { ends: false });
      kit.beam([at[0] + b[0] * low, at[1] + b[1] * low, 0.6], [at[0] + a[0] * up, at[1] + a[1] * up, base - 0.4], 0.07, 0.18, "timber/pile", { ends: false });
    }
  });
}

// A roof on posts beside a wall, as over a platform.
export function shelter(kit, a, b, { z = 4, out = 3, drop = 0.6, every = 4, skin = "roof/shingle", trim = "brown", posts = true, floor = 0 } = {}) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b);
  kit.plane([p(0, z - drop, out), p(l, z - drop, out), p(l, z, 0), p(0, z, 0)], skin);
  kit.quad(p(0, z - drop - 0.18, out), p(l, z - drop - 0.18, out), p(l, z - drop, out), p(0, z - drop, out), "plain/" + trim);
  kit.fine(() => {
    kit.plane([p(0, z - 0.14, 0), p(l, z - 0.14, 0), p(l, z - drop - 0.14, out), p(0, z - drop - 0.14, out)], "deck/" + trim);
    const n = Math.max(1, Math.round(l / every));
    for (let i = 0; i <= n; i++) {
      const x = 0.12 + ((l - 0.24) * i) / n;
      if (posts) {
        const q = p(x, 0, out - 0.3);
        kit.post(q, floor, z - drop - 0.05, 0.17, "plain/" + trim);
        kit.beam(p(x, z - drop - 0.9, out - 0.3), p(x, z - drop * 0.7 - 0.15, out - 1.3), 0.1, 0.12, "plain/" + trim, { ends: false });
      } else kit.beam(p(x, z - out * 0.72 - 0.3, 0.05), p(x, z - drop - 0.15, out - 0.35), 0.11, 0.14, "plain/" + trim, { ends: false });
    }
  });
}

// Boxes, bales and barrels that wait on a wharf.
export function cargo(kit, [u0, v0, u1, v1], count = 8) {
  kit.fine(() => {
    for (let i = 0; i < count; i++) {
      const u = u0 + (u1 - u0) * kit.rand(), v = v0 + (v1 - v0) * kit.rand(), s = 0.5 + 0.5 * kit.rand();
      if (kit.chance(0.45)) for (let k = 0; k < 3; k++) kit.lathe([u + k * 0.66, v], [[0.23, 0], [0.31, 0.42], [0.24, 0.84], [0.2, 0.82]], { sides: 8, skin: "boards/plank" });
      else kit.box([u - s, v - s * 0.7, 0], [u + s, v + s * 0.7, s * 1.3], kit.pick(["boards/plank", "boards/weathered", "boards/plank"]));
    }
  });
}

// An iron chimney: a tube with collars, guyed to four points. base is a block of brick under it.
export function pipe(kit, at, z0, z1, { wide = 1.2, base, skin = "brick/brick", guys = 7, low = z0 } = {}) {
  if (base) kit.box([at[0] - wide * 0.9, at[1] - wide * 0.9, base], [at[0] + wide * 0.9, at[1] + wide * 0.9, z0], skin);
  kit.cylinder(at, z0, z1, wide / 2, wide / 2 - 0.06, { sides: 12, skin: "plain/iron" });
  kit.fine(() => {
    const r = wide / 2 + 0.03, ring = (z, t = 0.12, o = 0.05) => kit.lathe(at, [[r - 0.05, z], [r + o, z], [r + o, z + t], [r - 0.08, z + t]], { sides: 12, skin: "plain/iron" });
    for (let z = z0 + 2.4; z < z1 - 1; z += 2.4) ring(z, 0.08, 0.01);
    ring(z1 - 0.15, 0.15, 0.09);
    if (guys) for (const [i, j] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) kit.beam([at[0] + i * r * 0.7, at[1] + j * r * 0.7, z0 + (z1 - z0) * 0.72], [at[0] + i * guys, at[1] + j * guys, low], 0.035, 0.035, "plain/iron", { ends: false });
  });
}

// The slide on which logs are drawn from the water into a mill: trough, posts and one log.
export function logway(kit, at, way, { long = 26, wide = 2.6, top = 3.2, end = -3.6 } = {}) {
  const [x, y] = way, side = [-y, x], p = (s, o, z) => [at[0] + x * s + side[0] * o, at[1] + y * s + side[1] * o, z], h = wide / 2;
  kit.quad(p(0, h, top), p(0, -h, top), p(long, -h, end), p(long, h, end), "deck/weathered", { both: true });
  kit.fine(() => {
    for (const o of [-h, h]) kit.beam(p(0, o, top + 0.2), p(long, o, end + 0.2), 0.25, 0.4, "timber/weathered");
    const n = Math.round(long / 4);
    for (let i = 1; i < n; i++) for (const o of [-h, h]) kit.post(p(i * 4, o).slice(0, 2), end - 1.5, top + ((end - top) * i * 4) / long, 0.26, "timber/pile");
    const slope = (end - top) / long, z = (s) => top + slope * s + 0.45;
    for (const s of [long * 0.25, long * 0.62]) kit.beam(p(s, 0, z(s)), p(s + long * 0.24, 0.1, z(s + long * 0.24)), 0.75, 0.75, "log/brown");
  });
}

// Planks piled to dry, crosswise, layer on layer.
export function lumber(kit, at, { long = 5, wide = 2.4, high = 3, along = "u" } = {}) {
  const s = along === "u" ? [long / 2, wide / 2] : [wide / 2, long / 2];
  kit.box([at[0] - s[0], at[1] - s[1], 0.25], [at[0] + s[0], at[1] + s[1], high], "boards/plank");
  kit.fine(() => {
    for (let z = 0.6; z < high; z += 0.55) kit.box([at[0] - s[0] - 0.06, at[1] - s[1] - 0.06, z], [at[0] + s[0] + 0.06, at[1] + s[1] + 0.06, z + 0.05], "timber/weathered");
    kit.box([at[0] - s[0] - 0.25, at[1] - s[1] - 0.25, high], [at[0] + s[0] + 0.25, at[1] + s[1] + 0.25, high + 0.09], "deck/plank", { under: true });
  });
}

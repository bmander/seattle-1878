// Pieces shared by the business blocks of First and Second avenues (business-*.js).
//
// A street front is a grid: storeys from below, bays from left to right. front() takes the
// heights of the storeys and a list of columns, and every cell says what is in it:
//
//     front(kit, a, b, { z: [0, 5, 9, 13], skin: "brick/brick", cols: [
//       [1.2, shop(), sash("lintel", 2), arch({ … })],      share of the width, then cells from below
//       [2.0, shop(), pier(), { up: 2, … }],                 up: a cell of two storeys
//     ]})
//
// The kinds of cell: null, wall alone · sash(style, n), windows that the shader draws ·
// open({…}), openings with a real depth, flat or arched, with glass or with a wall of
// windows inside · shop({…}), a shop front.
// front() returns the frame p(x, y, out) of the wall and the edges of its columns in metres.
import { corners, grow } from "../build.js";
export { corners, grow };

// Any convex piece of the wall plane. The courses of brick run through.
export function piece(kit, p, points, skin, out = 0) {
  if (!kit.on) return;
  const k = kit.skin(skin);
  let first = -1;
  for (const [x, y] of points) {
    const i = kit.vertex(...p(x, y, out), x, y, 0, 0, k);
    if (first < 0) first = i;
  }
  kit.fan(first, points.length);
}
export const slab4 = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// A piece with thickness: a gable or a finial board that stands on a parapet.
export function slab(kit, p, points, skin, { front = 0.02, back = -0.35, edge = skin } = {}) {
  piece(kit, p, points, skin, front);
  const n = points.length;
  if (kit.on) {
    for (let i = 0; i < n; i++) {
      const [x0, y0] = points[i], [x1, y1] = points[(i + 1) % n];
      kit.quad(p(x0, y0, front), p(x0, y0, back), p(x1, y1, back), p(x1, y1, front), edge);
    }
    piece(kit, (x, y, o) => p(x, y, o), [...points].reverse(), skin, back);
  }
}
// The arc over an opening, from left to right.
export function arcOf(l, r, spring, top, sides = 10) {
  const h = (r - l) / 2, rise = top - spring, mid = (l + r) / 2;
  if (rise <= 0.01) return [[l, top], [r, top]];
  const R = (h * h + rise * rise) / (2 * rise), y = top - R, half = rise > h * 0.98 ? Math.PI / 2 : Math.asin(Math.min(1, h / R));
  return Array.from({ length: sides + 1 }, (_, i) => {
    const w = -half + (2 * half * i) / sides;
    return [mid + R * Math.sin(w), y + R * Math.cos(w)];
  });
}
const flatOf = (p, x) => p(x, 0, 0).slice(0, 2);
export const glass = (trim = "bottle", bays = 1, storeys = 2, lit = 0.4) => ({ on: "glass", paint: trim, trim, bays, storeys, window: "none", lit: lit * 0.85 });

// ---- cells
export const sash = (window, n = 1, more = {}) => ({ kind: "sash", window, n, ...more });
export const shop = (more = {}) => ({ kind: "shop", ...more });
// n openings side by side. wide: share of the cell that is open, low and top: metres left
// below and above, head: flat, round or low, deep: how far the glass or wall lies back,
// inside: a facade in place of glass, ring: skin of a ring of stones, thick: its width,
// sill, lintel: skin of a stone, posts: [skin, width] between openings in place of wall
export const open = (more = {}) => ({ kind: "open", n: 1, wide: 0.8, low: 0.7, top: 0.6, head: "flat", deep: 0.3, panes: [1, 2], trim: "bottle", lit: 0.4, ...more });
export const arch = (more = {}) => open({ head: "round", panes: [3, 2], ...more });

function opening(kit, a, b, p, x0, x1, y0, y1, c, skin, out) {
  const cell = x1 - x0, w = c.metres ?? cell * c.wide, l = (x0 + x1) / 2 - w / 2, r = l + w, s = y0 + c.low, t = y1 - c.top;
  const rise = c.head === "round" ? Math.min(w / 2, t - s) : c.head === "low" ? w * 0.16 : 0, spring = t - rise;
  const arc = arcOf(l, r, spring, t, c.head === "round" ? (w > 2.4 ? 12 : 8) : 5), q = (x, y, o) => p(x, y, out + o), deep = c.deep;
  const on = c.skin ?? skin;
  if (s > y0 + 0.01) piece(kit, q, slab4(x0, y0, x1, s), on);
  if (l > x0 + 0.01) piece(kit, q, slab4(x0, s, l, y1), on), piece(kit, q, slab4(r, s, x1, y1), on);
  for (let i = 1; i < arc.length; i++) {
    const [g, h] = [arc[i - 1], arc[i]];
    piece(kit, q, [g, h, [h[0], y1], [g[0], y1]], on);
    kit.quad(q(h[0], h[1], 0), q(g[0], g[1], 0), q(g[0], g[1], -deep), q(h[0], h[1], -deep), c.reveal ?? on);
  }
  kit.quad(q(l, s, 0), q(l, s, -deep), q(l, spring, -deep), q(l, spring, 0), c.reveal ?? on);
  kit.quad(q(r, s, -deep), q(r, s, 0), q(r, spring, 0), q(r, spring, -deep), c.reveal ?? on);
  kit.quad(q(l, s, 0), q(r, s, 0), q(r, s, -deep), q(l, s, -deep), c.sill ?? on);
  const A = q(l, 0, -deep).slice(0, 2), B = q(r, 0, -deep).slice(0, 2);
  if (c.inside) kit.wall(A, B, t - s, c.inside, { from: s, foot: 0 });
  else if (c.panes) kit.wall(A, B, t - s, { ...PLAIN, ...glass(c.trim, c.panes[0], 1, c.lit) }, { from: s, foot: 0, relief: false });
  kit.fine(() => {
    // The rails where the sashes meet. The panes of one window share their light.
    if (!c.inside && c.panes) for (let i = 1; i < c.panes[1]; i++) {
      const y = s + ((rise > 1 && !c.bars ? spring - s : t - s) * i) / c.panes[1];
      if (y < t - 0.1) kit.quad(q(l, y - 0.035, 0.03 - deep), q(r, y - 0.035, 0.03 - deep), q(r, y + 0.035, 0.03 - deep), q(l, y + 0.035, 0.03 - deep), "plain/" + c.trim);
    }
    if (c.sill) kit.bar(q, l - 0.12, r + 0.12, s - 0.18, s, 0.12, c.sill);
    if (c.lintel) kit.bar(q, l - 0.18, r + 0.18, t, t + (c.lintelHigh ?? 0.32), 0.06, c.lintel);
    if (c.ring) ring(kit, q, arc, c.thick ?? 0.35, c.ring, c.proud ?? 0.09);
    if (c.key) kit.bar(q, (l + r) / 2 - 0.14, (l + r) / 2 + 0.14, t - 0.02, t + (c.thick ?? 0.35) + 0.12, 0.17, c.key);
    if (c.bars) {
      // Mullions and transoms of wood or stone in front of the glass.
      const skin2 = c.bars, back = (x, y, o) => q(x, y, o - deep), up = (x) => { for (let i = 1; i < arc.length; i++) if (x <= arc[i][0]) { const [g, h] = [arc[i - 1], arc[i]]; return g[1] + ((x - g[0]) / (h[0] - g[0] || 1)) * (h[1] - g[1]); } return spring; };
      for (let i = 1; i < c.panes[0]; i++) { const x = l + (i * w) / c.panes[0]; kit.bar(back, x - 0.07, x + 0.07, s, up(x), 0.12, skin2, { top: false, under: false }); }
      for (const y of c.transoms ?? (rise > 1 ? [spring - 0.05] : [])) kit.bar(back, l, r, s + (y - s), y + 0.12, 0.14, skin2, { ends: false });
    }
    c.more?.(q, { l, r, s, t, spring, deep, mid: (l + r) / 2 });
  });
}
const PLAIN = { on: "plain", paint: "white", trim: "white", bays: 0, storeys: 1, window: "none", top: "none", ground: "same", door: 15, first: 0, lit: 0 };
// Stones round an arc.
export function ring(kit, q, arc, thick, skin, out = 0.09) {
  const n = arc.length, mid = (arc[0][0] + arc[n - 1][0]) / 2;
  if (n < 3) return kit.bar(q, arc[0][0] - thick / 2, arc[1][0] + thick / 2, arc[0][1], arc[0][1] + thick, out, skin);
  // The centre from three points of the arc.
  const t = arc[(n - 1) >> 1], h = (arc[n - 1][0] - arc[0][0]) / 2, rise = Math.max(0.05, t[1] - arc[0][1]), R = (h * h + rise * rise) / (2 * rise), y = t[1] - R;
  const far = ([a, b]) => [mid + ((a - mid) * (R + thick)) / R, y + ((b - y) * (R + thick)) / R];
  for (let i = 1; i < n; i++) {
    const [a, b] = [arc[i - 1], arc[i]], [c, d] = [far(a), far(b)];
    kit.quad(q(...a, out), q(...b, out), q(...d, out), q(...c, out), skin);
    kit.quad(q(...c, out), q(...d, out), q(...d, 0), q(...c, 0), skin);
    kit.quad(q(...b, 0), q(...a, 0), q(...a, out), q(...b, out), skin);
  }
}
// A front of columns and storeys. out: how far each column stands before the line of the
// lot, given as the first element of a column in the form [share, out].
export function front(kit, a, b, { z, cols, skin, trim = "sandstone", lit = 0.36, foot = "wall", base = skin, iron = "bottle", ground }) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b), sum = cols.reduce((s, c) => s + (c[0][0] ?? c[0]), 0);
  const [on, paint] = skin.split("/"), [under, tint] = base.split("/"), edges = [0];
  // Below the floor the wall goes down to the ground.
  kit.wall(a, b, 0.03, kit.facade({ on: under, paint: tint, trim, window: "none", foot, bays: Math.max(1, Math.round(long / 3)) }), { relief: false });
  if (ground) ground(p, long);
  let x = 0, before = 0;
  for (const [size, ...cells] of cols) {
    const x1 = x + ((size[0] ?? size) * long) / sum, out = size[1] ?? 0;
    if (out !== before) {
      const [l, h] = [Math.min(out, before), Math.max(out, before)], from = out > before;
      kit.quad(...(from ? [p(x, 0, l), p(x, 0, h), p(x, z.at(-1), h), p(x, z.at(-1), l)] : [p(x, 0, h), p(x, 0, l), p(x, z.at(-1), l), p(x, z.at(-1), h)]), skin);
    }
    let k = 0;
    for (const c of cells) {
      const up = c?.up ?? 1, y0 = z[k], y1 = z[k + up];
      k += up;
      if (c?.kind === "skip") continue;
      const mat = c?.skin ?? skin;
      if (!c || !c.kind) piece(kit, p, slab4(x, y0, x1, y1), mat, out);
      else {
        const A = p(x, 0, out).slice(0, 2), B = p(x1, 0, out).slice(0, 2);
        if (c.kind === "shop") kit.wall(A, B, y1 - y0, kit.facade({ on, paint, trim: c.trim ?? iron, ground: "shop", first: y1 - y0, door: c.door ?? Math.floor(Math.floor((x1 - x) / 4.6 + 0.5) / 2), lit: c.lit ?? 0.6 }), { from: y0, foot: 0 });
        else if (c.kind === "sash") {
          const [o, h] = mat.split("/");
          kit.wall(A, B, y1 - y0, kit.facade({ on: o, paint: h, trim: c.trim ?? trim, window: c.window, bays: c.n, storeys: up, first: (y1 - y0) / up, lit: c.lit ?? lit, belts: c.belts }), { from: y0, foot: 0 });
        } else for (let i = 0; i < c.n; i++) opening(kit, a, b, p, x + ((x1 - x) * i) / c.n, x + ((x1 - x) * (i + 1)) / c.n, y0, y1, c, mat, out);
      }
    }
    if (k < z.length - 1) piece(kit, p, slab4(x, z[k], x1, z.at(-1)), skin, out);
    edges.push(x1);
    before = out;
    x = x1;
  }
  if (before) kit.quad(p(x, 0, before), p(x, 0, 0), p(x, z.at(-1), 0), p(x, z.at(-1), before), skin);
  return { p, x: edges, long };
}
// Piers at given places from y0 to y1, with a foot and a head of stone if asked.
export function piers(kit, p, places, y0, y1, { wide = 0.7, out = 0.18, skin = "brick/brick", head, foot, high = 0.35 } = {}) {
  kit.fine(() => {
    for (const x of places) {
      kit.bar(p, x - wide / 2, x + wide / 2, y0, y1, out, skin);
      if (head) kit.bar(p, x - wide / 2 - 0.06, x + wide / 2 + 0.06, y1 - high, y1, out + 0.08, head);
      if (foot) kit.bar(p, x - wide / 2 - 0.06, x + wide / 2 + 0.06, y0, y0 + high, out + 0.08, foot);
    }
  });
}
// A course along a path.
export const course = (kit, path, z, high, out, skin) => kit.band(path, z, z + high, out, skin, { closed: false });
// Rows of small sunk or raised squares, as the terracotta panels of the time are seen from the street.
export function panels(kit, p, x0, x1, y0, y1, { every = 0.8, skin = "plain/terracotta", out = 0.06 } = {}) {
  kit.fine(() => {
    const n = Math.max(1, Math.round((x1 - x0) / every)), w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) kit.bar(p, x0 + i * w + 0.07, x0 + (i + 1) * w - 0.07, y0, y1, out, skin);
  });
}
// Side and rear walls of common brick. sides: { right: bays, back: bays, left: 0 }.
export function plainWalls(kit, path, edges, high, { storeys, first, skin = "brick/brick", lit = 0.22 }) {
  const [on, paint] = skin.split("/");
  for (const [i, bays, to = high] of edges) kit.wall(path[i], path[(i + 1) % path.length], to, kit.facade({ on, paint, trim: paint, window: "brick", storeys, first, bays, lit, foot: "wall" }));
}
// A wall whose windows are read off a photograph, from a to b as seen from outside.
// cols: [left, right, lights] in metres from the middle, left positive. rows: [sill, head]
// in metres above the decks of the wharves, so that a new height of the street moves nothing.
export function readWall(kit, a, b, high, { skin = "brick/brick", trim = "sandstone", cols, rows, top = high, out = 0, lit = 0.12 }) {
  const [on, paint] = skin.split("/"), p = kit.onWall(a, b), mid = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
  if (!out) kit.wall(a, b, high, kit.facade({ on, paint, trim: paint, bays: 0, foot: "wall" }));
  else kit.quad(p(0, 0, out), p(2 * mid, 0, out), p(2 * mid, high, out), p(0, high, out), skin);
  // The parapet has the paint of the wall.
  if (top > high) kit.quad(p(0, high, 0.02), p(2 * mid, high, 0.02), p(2 * mid, top, 0.02), p(0, top, 0.02), skin);
  const up = (z) => (z - 51.6 - kit.oz) / kit.tall;
  for (const [low, head] of rows) for (const [l, r, n = 1] of cols) {
    const [y0, y1] = [up(low), up(head)], [x0, x1] = [mid - l, mid - r];
    if (y0 < 0.2 || y1 > top) continue;
    kit.quad(p(x0, y0, out + 0.03), p(x1, y0, out + 0.03), p(x1, y1, out + 0.03), p(x0, y1, out + 0.03), kit.chance(lit) ? "glass/bottle" : "glass/black");
    kit.fine(() => {
      const w = (x1 - x0) / n, y = (y0 + y1) / 2;
      for (let i = 0; i < n; i++) {
        kit.bar(p, x0 + i * w, x0 + (i + 1) * w, y - 0.04, y + 0.04, out + 0.07, "plain/" + trim);
        if (i) kit.bar(p, x0 + i * w - 0.09, x0 + i * w + 0.09, y0, y1, out + 0.09, "plain/" + trim);
      }
      kit.bar(p, x0 - 0.12, x1 + 0.12, y0 - 0.16, y0, out + 0.12, "plain/" + trim);
      for (const x of [x0, x1]) kit.bar(p, x - 0.05, x + 0.05, y0, y1, out + 0.07, "plain/" + trim);
    });
  }
}
// Roof with its parapet, seen from above and from the back, chimneys, skylights, stair hut.
export function roofs(kit, path, z, high, { skin = "brick/brick", cap = "sandstone", chimneys = [], lights = [], hut } = {}) {
  kit.flat(path, z, "tarroof/tar");
  const n = path.length, inner = grow(path, -0.35);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    kit.quad([...path[i], z], [...path[j], z], [...path[j], z + high], [...path[i], z + high], skin);
    kit.quad([...path[i], z + high], [...path[j], z + high], [...inner[j], z + high], [...inner[i], z + high], "plain/" + cap);
    kit.quad([...inner[j], z], [...inner[i], z], [...inner[i], z + high], [...inner[j], z + high], skin);
  }
  for (const [u, v, h = 1.6] of chimneys) kit.chimney([u, v], z, z + high + h, { wide: 0.7, deep: 1.1 });
  for (const [u, v, w = 2, d = 3.4] of lights) {
    kit.box([u - w / 2, v - d / 2, z], [u + w / 2, v + d / 2, z + 0.6], "boards/weathered", { top: false });
    kit.gable([u - w / 2, v - d / 2, u + w / 2, v + d / 2], z + 0.6, w * 0.28, { along: "v", over: 0.05, skin: "glass/slate", trim: "tin", deep: 0.05 });
  }
  if (hut) kit.box([hut[0] - 1.3, hut[1] - 1.8, z], [hut[0] + 1.3, hut[1] + 1.8, z + 2.4], "boards/weathered");
}
// A quarter circle from the end of one wall to the start of the next.
export function bend(corner, r, from, sides) {
  // corner [u, v], from: angle in degrees of the outward normal at its start.
  return Array.from({ length: sides + 1 }, (_, i) => {
    const t = ((from + (90 * i) / sides) * Math.PI) / 180;
    return [corner[0] + r * Math.cos(t), corner[1] + r * Math.sin(t)];
  });
}
// Ball, urn or cap on a pier.
export const ball = (kit, [u, v], z, r, skin = "plain/sandstone") => kit.lathe([u, v], [[r * 0.45, z], [r * 0.35, z + r * 0.35], [r * 0.8, z + r * 0.7], [r, z + r * 1.35], [r * 0.8, z + r * 2], [0.02, z + r * 2.35]], { sides: 10, skin });
export const urn = (kit, [u, v], z, h, skin = "plain/sandstone") => kit.lathe([u, v], [[h * 0.22, z], [h * 0.1, z + h * 0.2], [h * 0.24, z + h * 0.5], [h * 0.2, z + h * 0.62], [h * 0.07, z + h * 0.72], [0.01, z + h]], { sides: 8, skin });
// Capital of leaves, seen as a block that widens.
export function capital(kit, p, x, y, wide, high, out, skin) {
  kit.bar(p, x - wide / 2, x + wide / 2, y, y + high * 0.55, out * 0.75, skin);
  kit.bar(p, x - wide / 2 - 0.08, x + wide / 2 + 0.08, y + high * 0.55, y + high, out + 0.08, skin);
}
export const awning = (kit, p, x0, x1, z, { drop = 1.1, reach = 2 } = {}) => kit.fine(() => {
  kit.quad(p(x0, z - drop, reach), p(x1, z - drop, reach), p(x1, z, 0.1), p(x0, z, 0.1), "canvas/canvas");
  kit.quad(p(x0, z - drop - 0.25, reach), p(x1, z - drop - 0.25, reach), p(x1, z - drop, reach), p(x0, z - drop, reach), "canvas/canvas");
});

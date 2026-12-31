// Parts that the public buildings share: hotel-denny.js, rainier-hotel.js, the schools,
// the hospitals, the engine houses. Registers no model.
//
// Their frame is that of the map: a record gives the middle of the main block, and the
// lengths in the files are read off the Sanborn map of 1893, turned to the front.
import { corners } from "../build.js";
import { SIDES } from "../mass.js";

export { corners };

// Lift the whole building so that its ground floor lies `high` above the ground before the
// door, or over the highest ground under the points of the footprint. draw(kit) then builds
// with z = 0 on that floor.
export function raised(kit, high, front, points, draw) {
  const top = Math.max(...points.map((p) => kit.ground(...p))) + 0.25;
  kit.at({ z: Math.max(kit.ground(...front) + high, top) }, () => draw(kit));
}
export const cornersOf = ([l, f, r, b]) => corners([l, f, r, b]);

// Four walls from z0 to z1 over the rectangle [l, f, r, b], and a roof. A facade may carry
// `every`, metres for one bay, in place of bays. dress is one facade or {front, right, back,
// left, all}, null for a side that something else hides.
export function volume(kit, rect, z0, z1, dress, { roof = "none", rise = 0, ridge = "in", over = 0.4, ends, skin = "roof/shingle", trim, deck, inset, deep, verge } = {}) {
  const path = corners(rect), whole = dress && dress.on;
  SIDES.forEach((side, i) => {
    let f = whole ? dress : dress[side] === undefined ? dress.all : dress[side];
    if (!f) return;
    const a = path[i], b = path[(i + 1) % 4], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (f.every) f = { ...f, bays: Math.max(1, Math.round(long / f.every)) };
    const end = roof === "gable" && (ridge === "in" ? !(i % 2) : i % 2);
    kit.wall(a, b, z1 - z0, end ? f : { ...f, attic: 0 }, { ...(z0 ? { from: z0, foot: 0 } : {}), gable: end ? rise : 0 });
  });
  const t = trim ?? (whole ? dress.trim : (dress.all ?? dress.front ?? dress.left)?.trim) ?? "white";
  if (roof === "gable") kit.gable(rect, z1, rise, { along: ridge === "in" ? "v" : "u", over, ends: ends ?? [over, over], skin, trim: t, deep, verge });
  else if (roof === "hip") kit.hip(rect, z1, rise, { over, skin, trim: t, deck, deep });
  else if (roof === "mansard") kit.mansard(rect, z1, rise, { over, skin, trim: t, inset });
  else if (roof === "flat") kit.flat(path, z1, skin === "roof/shingle" ? "tarroof/tar" : skin);
}

// A roof that breaks: steep below, flat above, its ridge along v. Returns the top line of
// the wall under its end for kit.wall({top}).
export function gambrel(kit, [l, f, r, b], z, { rise, knee = 0.62, step = 0.34, over = 0.35, ends = [over, over], skin = "roof/shingle", trim = "white" } = {}) {
  const mid = (l + r) / 2, half = (r - l) / 2, x = half * step, y = rise * knee, k = y / x;
  const [s, e] = [f - ends[0], b + ends[1]];
  for (const g of [-1, 1]) {
    const at = (u, h, v) => [mid + g * u, v, z + h];
    const row = [[half + over * 0.5, -over * 0.5 * k], [half - x, y], [0, rise]];
    for (let i = 1; i < 3; i++) {
      const [p, q] = [row[i - 1], row[i]], face = [at(...p, s), at(...p, e), at(...q, e), at(...q, s)];
      kit.plane(g < 0 ? face : [face[1], face[0], face[3], face[2]], skin);
      kit.fine(() => {
        for (const v of [s, e]) if (v === s ? ends[0] : ends[1]) kit.beam(at(p[0], p[1] - 0.12, v), at(q[0], q[1] - 0.12, v), 0.1, 0.3, "plain/" + trim);
      });
    }
  }
  return [[2 * half, z], [2 * half - x, z + y], [half, z + rise], [x, z + y], [0, z]];
}

// Brackets of iron along a ridge or round a deck.
export const cresting = (kit, path, z, high = 0.6, { closed = true, skin = "iron" } = {}) => kit.fine(() => {
  for (let i = 0; i < path.length - (closed ? 0 : 1); i++) {
    const a = path[i], b = path[(i + 1) % path.length];
    kit.screen([...a, z], [...b, z], high, "cresting", skin);
  }
});

// A row of dormers along one side of a roof. at(x) gives the middle of the foot.
export function dormers(kit, list, facing, options) {
  for (const at of list) kit.dormer(at, facing, options);
}

// Open steps with cheeks that go down in a half circle.
export function roundSteps(kit, [u, v], r, top, { skin = "deck/plank", tread = 0.3 } = {}) {
  const n = Math.max(1, Math.min(9, Math.ceil((top - kit.ground(u, v - r)) / 0.17)));
  const half = (k) => Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI + (i * Math.PI) / 12, q = r + k * tread;
    return [u + q * Math.cos(a), v + q * Math.sin(a)];
  });
  kit.solid(u - r, v - r, u + r, v);
  const draw = (k) => {
    const z = top - k * 0.17, ring = half(k);
    kit.flat(ring, z, skin);
    for (let i = 1; i < ring.length; i++) kit.quad([...ring[i - 1], z - 0.2], [...ring[i], z - 0.2], [...ring[i], z], [...ring[i - 1], z], "plain/weathered");
  };
  draw(0);
  kit.fine(() => {
    for (let k = 1; k <= n; k++) draw(k);
  });
}

// A clock face on a wall that looks along the normal of the edge a, b.
export function clock(kit, a, b, z, r, { face = "white", ring = "black", hour = 7.4, out = 0.08, hands = "black" } = {}) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b, z), at = (w, s, o = out) => p(l / 2 + s * Math.sin(w), s * Math.cos(w), o);
  const disc = (s, o, skin) => kit.plane(Array.from({ length: 16 }, (_, i) => at((-i * Math.PI) / 8, s, o)), "plain/" + skin);
  disc(r * 1.16, out - 0.03, ring);
  disc(r, out, face);
  kit.fine(() => {
    for (let i = 0; i < 12; i++) kit.beam(at((i * Math.PI) / 6, r * 0.8, out + 0.01), at((i * Math.PI) / 6, r * 0.94, out + 0.01), 0.05, 0.02, "plain/" + hands, { ends: false });
    kit.beam(p(l / 2, 0, out + 0.03), at((hour * Math.PI) / 6, r * 0.5, out + 0.03), 0.09, 0.02, "plain/" + hands, { ends: false });
    kit.beam(p(l / 2, 0, out + 0.04), at((hour % 1) * 2 * Math.PI, r * 0.78, out + 0.04), 0.06, 0.02, "plain/" + hands, { ends: false });
  });
}

// Boards of a half timbered wall, over the rectangle x0..x1, y0..y1 of the edge a, b.
export function timbers(kit, a, b, x0, x1, y0, y1, { every = 0.9, skin = "brown", brace = true } = {}) {
  kit.fine(() => {
    const p = kit.onWall(a, b), n = Math.max(1, Math.round((x1 - x0) / every)), t = "plain/" + skin;
    for (const y of [y0, y1 - 0.18]) kit.bar(p, x0, x1, y, y + 0.18, 0.05, t, { ends: false });
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      kit.bar(p, x - 0.07, x + 0.07, y0, y1, 0.045, t, { top: false, under: false });
    }
    if (brace) for (const [g, h] of [[x0, x0 + every], [x1, x1 - every]]) kit.beam(p(g, y0 + 0.2, 0.03), p(h, y1 - 0.2, 0.03), 0.05, 0.14, t, { ends: false });
  });
}
// The same in the triangle of a gable: posts and two slanting boards.
export function gableTimbers(kit, a, b, z, rise, { every = 0.8, skin = "brown" } = {}) {
  kit.fine(() => {
    const p = kit.onWall(a, b, z), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / every), t = "plain/" + skin;
    kit.bar(p, 0, l, -0.12, 0.12, 0.07, t, { ends: false });
    for (let i = 1; i < n; i++) {
      const x = (l * i) / n, top = rise * (1 - Math.abs((2 * x) / l - 1)) - 0.25;
      if (top > 0.3) kit.bar(p, x - 0.07, x + 0.07, 0.1, top, 0.045, t, { top: false, under: false });
    }
  });
}

// Points on a wall, as kit.onWall gives them, with 0 for the last length when it is left out.
export const onto = (kit, a, b, z = 0) => {
  const p = kit.onWall(a, b, z);
  return (x, y, out = 0) => p(x, y, out);
};

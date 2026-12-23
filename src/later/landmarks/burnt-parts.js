// Parts that the models of the business town of 1880 to 1889 share: fronts of brick with
// bays of unlike width, oriels, mansard roofs over any outline and the dormers on them.
import { grow } from "../build.js";

export const span = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
// A place on the line from a to b, x metres along it and out of the wall.
export const along = (a, b, x, out = 0) => {
  const l = span(a, b) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  return [a[0] + d[0] * x + d[1] * out, a[1] + d[1] * x - d[0] * out];
};
export const angle = (a, b) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;

// A front, divided along its length. floors: heights from below. parts: { wide, up, low, n },
// wide a share of the length, up the window of each upper floor (or one for all), n how
// many of them stand side by side, low what the ground floor has: "shop", "arch", "door",
// "blank" or a facade. piers: width of the pilasters between the parts, 0 for none.
export function front(kit, a, b, { floors, parts, face, shop = {}, piers = 0.55, out = 0.16, pier, trim, sills = true, string = true, from = 0 }) {
  const l = span(a, b), sum = parts.reduce((s, q) => s + q.wide, 0), p = kit.onWall(a, b), edges = [0];
  const top = from + floors.reduce((s, h) => s + h, 0), stone = trim ?? "plain/" + face.trim, post = pier ?? "plain/" + face.trim;
  let x = 0;
  for (const q of parts) {
    const x1 = x + (q.wide * l) / sum, [c, d] = [along(a, b, x), along(a, b, x1)], wide = x1 - x;
    let z = from;
    floors.forEach((h, k) => {
      const style = Array.isArray(q.up) ? q.up[k - 1] : q.up;
      const low = !k && !from;
      let f = { ...face, storeys: 1, first: h, bays: q.n ?? 1, window: style ?? "none", top: style ?? "none", belts: false };
      if (low) {
        const what = q.low ?? "shop";
        f = typeof what === "object" ? { ...f, ...what }
          : what === "shop" ? { ...f, ground: "shop", bays: Math.max(1, Math.round(wide / 4)), door: wide > 2.6 ? 0 : 15, paint: shop.paint ?? face.trim, trim: shop.trim ?? face.trim, on: "plain", lit: 0.6 }
            : what === "arch" ? { ...f, window: "arch", top: "arch", bays: 1, lit: 0.5 }
              : what === "door" ? { ...f, ground: "door", door: Math.floor((q.n ?? 1) / 2), window: "none", top: "none" }
                : { ...f, bays: 0 };
      }
      if (q.skip !== k) kit.wall(c, d, h, kit.facade(f), { from: z });
      z += h;
    });
    edges.push(x1);
    x = x1;
  }
  kit.fine(() => {
    let z = from;
    floors.forEach((h, k) => {
      z += h;
      // A string course over the heads of the windows, which fills the high rooms.
      if (string && (k || from)) kit.bar(p, 0, l, z - 1.18, z - 1.04, out * 0.6, stone, { ends: false });
      if (k === floors.length - 1) return;
      kit.bar(p, 0, l, z - 0.12, z + 0.16, out + 0.12, stone);
      if (sills) kit.bar(p, 0, l, z + 0.46, z + 0.6, out * 0.7, stone, { ends: false });
    });
    if (piers) for (const [i, e] of edges.entries()) {
      const w = piers / 2, x0 = i ? (i === parts.length ? l - 2 * w : e - w) : 0, x1 = x0 + 2 * w;
      let y = from;
      floors.forEach((h) => {
        kit.bar(p, x0, x1, y, y + h, out, post, { top: false, under: false });
        kit.bar(p, x0 - 0.06, x1 + 0.06, y + 0.02, y + 0.6, out + 0.07, stone);
        kit.bar(p, x0 - 0.07, x1 + 0.07, y + h * 0.66, y + h * 0.66 + 0.2, out + 0.08, stone);
        kit.bar(p, x0 - 0.07, x1 + 0.07, y + h - 0.5, y + h - 0.12, out + 0.1, stone);
        y += h;
      });
    }
  });
  return { top, edges, p, l };
}

// A bay window that hangs on a wall, three sided, over several floors.
export function oriel(kit, a, b, { at, wide, out = 1.1, slant = out, from, floors, face, mid = 1, side = 1, skin, crown = "tinroof/tin", cresting = true, high = 0.9, brow = 0.5, window = face.window }) {
  const h = wide / 2, trim = skin ?? "plain/" + face.trim;
  const ring = [along(a, b, at - h), along(a, b, at - h + slant, out), along(a, b, at + h - slant, out), along(a, b, at + h)];
  let z = from;
  floors.forEach((f, k) => {
    kit.walls(ring, f, (i) => kit.facade({ ...face, storeys: 1, bays: i === 1 ? mid : side, ...(i === 1 ? { window, top: window } : {}) }), { from: z, open: true });
    z += f;
    if (k < floors.length - 1) kit.fine(() => {
      kit.band(ring, z - 0.3, z + 0.14, 0.2, trim, { closed: false });
      kit.band(ring, z + 0.45, z + 0.58, 0.08, trim, { closed: false });
    });
  });
  // The corbel below, in two steps, and the cornice.
  const inner = [along(a, b, at - h * 0.72), along(a, b, at - h * 0.6, out * 0.5), along(a, b, at + h * 0.6, out * 0.5), along(a, b, at + h * 0.72)];
  for (let i = 0; i < 3; i++) kit.quad([...inner[i], from - 0.55], [...inner[i + 1], from - 0.55], [...ring[i + 1], from], [...ring[i], from], trim);
  kit.cornice(ring, z - 0.15, { high, out: brow, skin: trim, style: "bracket", every: 0.7, closed: false });
  const eave = [...grow(ring, brow, false)], top = z - 0.15 + high;
  kit.flat(eave, top, crown);
  // A low hipped cap with its iron cresting.
  const peak = [along(a, b, at - h * 0.45, 0), along(a, b, at - h * 0.4, out * 0.45), along(a, b, at + h * 0.4, out * 0.45), along(a, b, at + h * 0.45, 0)];
  for (let i = 0; i < 3; i++) kit.quad([...ring[i], top], [...ring[i + 1], top], [...peak[i + 1], top + 0.95], [...peak[i], top + 0.95], crown);
  kit.flat(peak, top + 0.95, crown);
  if (cresting) for (let i = 0; i < 3; i++) kit.rail(peak[i], peak[i + 1], top + 0.95, { high: 0.55, pattern: "cresting", skin: "iron" });
  return { ring, top };
}

// A steep roof all round an outline, with a flat deck. keep: edges that are party walls.
export function mansard(kit, path, z, high, { inset = 1.5, skin = "slateroof/slateroof", trim = "white", cresting = true, keep = [] } = {}) {
  const up = grow(path, -inset), n = path.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    kit.plane([[...path[i], z], [...path[j], z], [...up[j], z + high], [...up[i], z + high]], skin);
    if (cresting && !keep.includes(i)) kit.rail(up[i], up[j], z + high + 0.25, { high: 0.55, pattern: "cresting", skin: "iron" });
  }
  kit.flat(up, z + high, "tarroof/tar");
  kit.band(up, z + high - 0.18, z + high + 0.25, 0.22, "plain/" + trim);
  return up;
}

// A dormer that stands on the eave of a wall, x metres along it.
export function dormer(kit, a, b, x, z, { wide = 1.6, high = 2.5, deep = 1.5, face, rise = 0.65, back = 0.25, skin = "tinroof/tin", n = 1 }) {
  kit.at({ at: along(a, b, x, -back), z, turn: angle(a, b) }, () => {
    const h = wide / 2, plain = kit.facade({ ...face, bays: 0 }), trim = "plain/" + face.trim;
    kit.wall([-h, 0], [h, 0], high, kit.facade({ ...face, storeys: 1, bays: n }), { gable: rise, foot: 0 });
    kit.wall([h, 0], [h, deep], high, plain, { foot: 0, relief: false });
    kit.wall([-h, deep], [-h, 0], high, plain, { foot: 0, relief: false });
    kit.gable([-h, 0, h, deep], high, rise, { along: "v", over: 0.16, ends: [0.28, 0.5], skin, trim: face.trim, deep: 0.12 });
    kit.fine(() => {
      const p = kit.onWall([-h, 0], [h, 0]);
      kit.bar(p, -0.12, wide + 0.12, high - 0.14, high + 0.04, 0.24, trim);
      for (const s of [0, wide]) kit.bar(p, s - 0.09, s + 0.09, 0, high - 0.14, 0.09, trim, { top: false });
    });
  });
}

// Square brick piers above a parapet, with a stone cap.
export function piers(kit, a, b, list, z0, z1, { wide = 0.7, deep = 0.7, skin = "brick/brick", cap = "plain/sandstone" } = {}) {
  for (const x of list) {
    const [u, v] = along(a, b, x, -deep / 2 + 0.12);
    kit.at({ at: [u, v], turn: angle(a, b) }, () => {
      kit.box([-wide / 2, -deep / 2, z0], [wide / 2, deep / 2, z1], skin);
      kit.box([-wide / 2 - 0.1, -deep / 2 - 0.1, z1], [wide / 2 + 0.1, deep / 2 + 0.1, z1 + 0.22], cap, { under: true });
      kit.fine(() => kit.hip([-wide / 2, -deep / 2, wide / 2, deep / 2], z1 + 0.22, 0.3, { over: 0, skin: cap }));
    });
  }
}

// An awning of striped canvas that hangs from the front over the walk.
export function awning(kit, a, b, x0, x1, z, { out = 2.4, drop = 1.3, skin = "canvas/canvas" } = {}) {
  const p = kit.onWall(a, b), low = z - drop;
  kit.quad(p(x0, low, out), p(x1, low, out), p(x1, z, 0.1), p(x0, z, 0.1), skin);
  kit.fine(() => {
    kit.quad(p(x0, low - 0.3, out), p(x1, low - 0.3, out), p(x1, low, out), p(x0, low, out), skin);
    for (const x of [x0, x1]) kit.beam(p(x, low, out), p(x, low + 0.1, 0), 0.04, 0.04, "plain/iron");
  });
}

// The outline in the frame of the building, from a record with or without one.
export const outline = (plan) => {
  const { ring, w, d } = plan.q, u = w / 2, v = d / 2;
  return ring ?? [[-u, -v], [u, -v], [u, v], [-u, v]];
};

// A front with oriels: as front(), but a part with oriel: n has a bay window with n groups
// of windows over its ground floor. hung: what all oriels share. Gives the middles of the parts.
export function rank(kit, a, b, { parts, hung = {}, floors, face, ...more }) {
  const made = front(kit, a, b, { floors, face, parts: parts.map((q) => (q.oriel ? { ...q, up: "none" } : q)), ...more });
  const mids = parts.map((_, i) => (made.edges[i] + made.edges[i + 1]) / 2);
  parts.forEach((q, i) => {
    const wide = made.edges[i + 1] - made.edges[i];
    if (q.oriel) oriel(kit, a, b, { at: mids[i], wide: wide - 0.5, from: floors[0] + 0.15, floors: [floors[1] - 0.15, ...floors.slice(2)], face, mid: q.oriel, ...hung });
  });
  return { ...made, mids, parts };
}

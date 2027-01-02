// The geometry kit of the later town. houses.js, blocks.js and works.js build with it,
// and so do the hand-made models in landmarks/.
//
// THE FRAME. All lengths are metres. u runs along the front from left to right, v into
// the building, both from the middle of the main block, and z up from the ground floor.
// The front wall is at v = -d/2. A path or a polygon runs counterclockwise seen from
// above, which is from left to right for somebody who faces the wall from outside.
//
// TWO LEVELS. A builder runs once for the shell, which is seen from everywhere and has
// to be sparing, and again for the detail that is only there within 200 m of the eye.
// Whatever is called inside kit.fine(() => { … }) belongs to the detail. wall() adds the
// casings, sills and arches of its windows to the detail by itself. So a builder has no
// need to know which run it is in, but it must do the same thing both times: take chance
// from kit.rand(), never from Math.random().
//
// SKINS. Where a call takes a skin, give "paint" or "surface/paint", as in "white",
// "ashlar/sandstone", "boards/barn", "roof/shingle", "tinroof/tin", or a facade.
// styles.js lists the paints, surfaces and windows.
//
// FACADES. An object that says what a wall looks like. Windows, doors and shop fronts
// are drawn by the shader from it, so a wall with sixty windows is two triangles.
//     kit.facade({
//       on: "brick", paint: "brick", trim: "sandstone",   surface, paint, and that of casings and stone
//       storeys: 4, first: 4.6,        floors in the height of the wall, height of the ground floor
//       bays: 5,                       windows (or groups of them) side by side. 0 for none
//       window: "lintelpair", top: "round",   from WINDOWS, and those of the uppermost floor
//       ground: "shop", door: 2,       ground floor: same, shop, blank, door, wagon, arcade.
//                                      door is the bay it stands in, from 0. With blank, door is the
//                                      number of floors without windows, from below
//       belts: true, piers: true,      courses at each floor, piers between the bays
//       corners: true,                 corner boards and frieze of a wooden wall
//       shingled: true, scales: true,  shingles above the first floor, fish scales in the gable
//       attic: 2,                      windows in the gable, 0 to 3
//       porch: true,                   the ground floor lies in the shade of a porch
//       foot: "stone",                 below the floor: stone, brick, boards, lattice, posts, crib,
//                                      basement (brick with low windows) or wall
//       lit: 0.4,                      share of the windows with a lamp behind them
//     })
//
// CALLS. a, b are [u, v]. A point in space is [u, v, z].
//   wall(a, b, high, facade, {from, foot, gable, peak, relief})
//                             a wall from a to b, `high` metres up from the height `from`. It goes
//                             down into the ground by itself when it starts at 0, or to `foot`.
//                             gable: rise of a gable on top, its peak at the share `peak` (0.5)
//   walls(path, high, facade or (edge) => facade, {open, …})   all walls of a polygon
//   block({at, size, high, facade, facades: {front, right, back, left}, roof, …})  four walls and a roof
//   body([mass, …], options)  several of them that meet in valleys, see mass.js
//   plane(points, skin)       any flat polygon, its texture along the first edge
//   gable(rect, z, rise, {along: "u" or "v", over, skin, trim})    rect is [u0, v0, u1, v1]
//   hip(rect, z, rise, {over, skin, trim})      mansard(rect, z, high, {inset, skin, top})
//   lean(rect, z0, z1, {high: "back", …})       flat(path, z, skin)
//   pyramid(at, wide, z, rise, …)  spire(at, r, z, rise, {sides, bell, over, skin, finial})
//   dome(at, r, z, rise, {sides, skin})         lathe(at, [[r, z], …], {sides, skin})
//   turret({at, wide, sides, from, high, facade, roof, rise, skin, finial})  4, 8 or 24 sides
//   belfry({at, wide, from, high, skin, roof, rise})  an open lantern with arches and posts
//   box([u0, v0, z0], [u1, v1, z1], skin)       cylinder(at, z0, z1, r0, r1, {sides, skin, cap})
//   beam(p, q, wide, high, skin)                post(at, z0, z1, thick, skin)
//   band(path, z0, z1, out, skin, {closed})     a course round a building
//   cornice(path, z, {high, out, skin, style: "bracket", "dentil", "corbel" or "plain", every, closed})
//   parapet(path, z, high, skin, {closed})
//   arch(a, b, {at, foot, wide, high, thick, out, skin})  a ring of stones in relief, at metres from a
//   pediment(a, b, z, rise, {out, skin})        dormer(rect of its floor, z, high, rise, facing, …)
//   steps(at, way, {wide, top, skin})           from the height top down to the ground, way is [du, dv]
//   rail(a, b, z, {high, pattern, skin})        screens: rail, spindles, cresting, lattice, braces,
//                                               pickets, ironrail, fringe, truss
//   veranda(rect, {open, floor, eave, rise, …}) posts, rail, brackets, roof and steps of a porch
//   trestle([[u, v, z], …], {wide, every, skin})  a decked trestle down to the ground or the sea bed
//   piles(path or rect, z, {foot})              the piles under a deck
//   chimney(at, z0, z1, {wide, deep, skin})     stack(at, z0, z1, {wide, skin: "brick" or "iron"})
//   letters("TEXT", a, b, z, high, {ink, board, font, out})  painted or raised lettering on a wall
//   at({at: [u, v], z, turn}, () => { … })      a frame of its own inside this one, turn in degrees
//   fine(() => { … })                           detail that is only there near the eye
//   during(from, to, () => { … })               what stands only for some years of the building
//   ground(u, v)                                height of the ground, below the floor negative
//   rand(), pick(list), chance(p)               the same for a record in every run
import { FOOTINGS, GROUNDS, SCREENS, openings, paint, surface, windowStyle } from "./styles.js";
import { packLife } from "./days.js";
import { glyph, plainText } from "./glyphs.js";
import { packService, serviceOf } from "./wiring.js";

// What a corner has, as the attributes of facade.js want it: in which array, and how many numbers.
export const CORNER = { position: [Float32Array, 3], face: [Int16Array, 4], look: [Uint32Array, 1], bays: [Uint32Array, 1], rest: [Uint32Array, 1], life: [Uint32Array, 1] };
// Triangles in growing arrays.
export class Sink {
  constructor(room = 4096) {
    this.count = 0;
    this.indices = 0;
    this.room = 0;
    this.indexRoom = 0;
    this.grow(room);
    this.growIndex(room * 2);
  }
  reset() {
    this.count = this.indices = 0;
  }
  grow(room) {
    for (const [name, [Type, n]] of Object.entries(CORNER)) {
      const a = new Type(room * n);
      if (this[name]) a.set(this[name]);
      this[name] = a;
    }
    this.room = room;
  }
  growIndex(room) {
    const a = new Uint32Array(room);
    if (this.index) a.set(this.index);
    this.index = a;
    this.indexRoom = room;
  }
}

const byte = (v) => Math.max(0, Math.min(255, Math.round(v)));
const PLAIN = { bays: 0, storeys: 1, window: "none", top: "none", ground: "same", door: 15, first: 0, lit: 0 };
const TAU = 2 * Math.PI;

// Small, quick and the same everywhere.
export function chanceFrom(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The outline moved outward by a distance, with mitred corners.
export function grow(path, out, closed = true) {
  const n = path.length;
  return path.map(([u, v], i) => {
    const p = closed || i ? path[(i + n - 1) % n] : null, q = closed || i < n - 1 ? path[(i + 1) % n] : null;
    const way = (a, b) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
    };
    const m = p && way(p, [u, v]), k = q && way([u, v], q);
    if (!m || !k) return [u + (m ?? k)[0] * out, v + (m ?? k)[1] * out];
    const d = Math.max(0.35, 1 + m[0] * k[0] + m[1] * k[1]);
    return [u + ((m[0] + k[0]) / d) * out, v + ((m[1] + k[1]) / d) * out];
  });
}
export const corners = ([a, b, c, d]) => [[a, b], [c, b], [c, d], [a, d]];
export const round = (at, r, sides, turn = Math.PI / sides) =>
  Array.from({ length: sides }, (_, i) => {
    const a = -Math.PI / 2 - turn + (i * TAU) / sides;
    return [at[0] + r * Math.cos(a), at[1] + r * Math.sin(a)];
  });

export class Kit {
  constructor(sink) {
    this.sink = sink;
    this.near = false;
    this.deep = 0;
    this.skins = new Map();
    this.frames = [];
  }
  // What draw adds stands only from one year to another within the life of the building.
  during(from, to, draw) {
    const whole = this.life, a = packLife(from), b = packLife(to);
    this.life = (Math.max(whole & 0xffff, a) | (Math.min(whole >>> 16, b) << 16)) >>> 0;
    draw();
    this.life = whole;
  }
  // Begin a building. x, y, z is the middle of its main block on the ground floor.
  begin({ id, x, y, z, turn = 0, life = [1850, 1915], ground, seed = id, wired }) {
    Object.assign(this, { ox: x, oy: y, oz: z, c: Math.cos(turn), s: Math.sin(turn), deep: 0 });
    this.base = { x, y, z };
    this.tall = 1;
    this.turned = { c: this.c, s: this.s };
    this.rand = chanceFrom(seed);
    this.seed = Math.floor(this.rand() * 32);
    this.count = 0;
    this.service = packService(serviceOf(wired));
    this.life = (packLife(life[0]) | (packLife(life[1]) << 16)) >>> 0;
    this.terrain = ground;
    this.skins.clear();
    this.frames.length = 0;
    this.solids = [];
    this.smokes = [];
    return this;
  }
  get on() {
    return this.near === this.deep > 0;
  }
  pick(list) {
    return list[Math.floor(this.rand() * list.length)];
  }
  chance(p) {
    return this.rand() < p;
  }
  between(a, b) {
    return a + (b - a) * this.rand();
  }
  fine(draw) {
    if (!this.near) return;
    this.deep++;
    draw(this);
    this.deep--;
  }
  // What draw() makes lies on the water and goes up and down with the tide. share(z) tells how much of it a
  // place at a height goes along, for a gangway with one end on the land.
  afloat(draw, share = true) {
    const was = this.floats;
    this.floats = share;
    draw(this);
    this.floats = was;
  }
  at({ at: [u, v] = [0, 0], z = 0, turn = 0 }, draw) {
    const { ox, oy, oz, c, s } = this, t = (turn * Math.PI) / 180;
    this.ox = ox + u * c - v * s;
    this.oy = oy + u * s + v * c;
    this.oz = oz + z;
    this.c = c * Math.cos(t) - s * Math.sin(t);
    this.s = s * Math.cos(t) + c * Math.sin(t);
    draw(this);
    Object.assign(this, { ox, oy, oz, c, s });
  }
  world(u, v) {
    return [this.ox + u * this.c - v * this.s, this.oy + u * this.s + v * this.c];
  }
  ground(u, v) {
    const z = this.terrain?.(...this.world(u, v));
    return Number.isFinite(z) ? z - this.oz : -0.4;
  }

  // ---- skins
  facade(f) {
    return { on: "clapboard", paint: "white", trim: "white", storeys: 1, bays: 0, window: "sash", ground: "same", door: 15, lit: 0.4, foot: "stone", first: 0, attic: 0, ...f, top: f.top ?? f.window ?? "sash" };
  }
  skin(f) {
    if (f === undefined) f = "white";
    let words = this.skins.get(f);
    if (words) return words;
    let q = f;
    if (typeof f === "string") {
      const [on, name] = f.includes("/") ? f.split("/") : ["plain", f];
      q = { ...PLAIN, on, paint: name, trim: f.split("/")[2] ?? "white" };
    }
    const flags = (q.corners ? 1 : 0) | (q.porch ? 2 : 0) | (q.scales ? 4 : 0) | (q.shingled ? 8 : 0) | (q.belts ? 16 : 0) | (q.piers ? 32 : 0) | ((q.attic ?? 0) << 6);
    const foot = Math.max(0, FOOTINGS.indexOf(q.foot ?? "stone"));
    const screen = q.pattern ? SCREENS.indexOf(q.pattern) : -1;
    words = {
      look: (surface(q.on) | (paint(q.paint) << 8) | ((paint(q.trim ?? "white") | (foot << 5)) << 16) | (this.seed << 27) | this.service) >>> 0,
      bays: screen >= 0 ? screen : (byte(q.bays ?? 0) | (byte(q.storeys ?? 1) << 8) | (windowStyle(q.window ?? "none") << 16) | (windowStyle(q.top ?? q.window ?? "none") << 24)) >>> 0,
      rest: (byte((q.first ?? 0) * 20) | ((GROUNDS.indexOf(q.ground ?? "same") | (Math.min(15, Math.max(0, q.door ?? 15)) << 4)) << 8) | (flags << 16) | (byte((q.lit ?? 0) * 255) << 24)) >>> 0,
    };
    this.skins.set(f, words);
    return words;
  }

  // ---- triangles
  vertex(u, v, z, a, b, wide, high, k) {
    const s = this.sink, i = s.count++;
    if (i >= s.room) s.grow(s.room * 2);
    s.position[3 * i] = this.ox + u * this.c - v * this.s;
    s.position[3 * i + 1] = this.oz + (z > 0 ? z * this.tall : z);
    s.position[3 * i + 2] = -(this.oy + u * this.s + v * this.c);
    s.face[4 * i] = a * 100;
    s.face[4 * i + 1] = b * 100;
    // What floats has its width less than zero, and its height too where only a share of it goes with the
    // water, see letDown() in facade.js. Nothing else asks a gangway for its height.
    const share = this.floats === true ? 1 : this.floats?.(z) ?? 0;
    s.face[4 * i + 2] = share ? -(wide + 1) * 100 : wide * 100;
    s.face[4 * i + 3] = share && share < 1 ? (share - 1) * 100 : high * 100;
    s.look[i] = k.look;
    s.bays[i] = k.bays;
    s.rest[i] = k.rest;
    s.life[i] = this.life;
    return i;
  }
  fan(first, n) {
    const s = this.sink;
    if (s.indices + 3 * n > s.indexRoom) s.growIndex(s.indexRoom * 2);
    for (let i = 2; i < n; i++) {
      s.index[s.indices++] = first;
      s.index[s.indices++] = first + i - 1;
      s.index[s.indices++] = first + i;
    }
  }
  // A place where one cannot walk, beside the footprint of the record: a porch or a stack.
  solid(l, f, r, b) {
    const [x, y] = this.world((l + r) / 2, (f + b) / 2), { x: X, y: Y } = this.base, { c, s } = this.turned;
    const d = [x - X, y - Y], t = this.c * c + this.s * s, square = Math.abs(t) > 0.707;
    this.solids.push([d[0] * c + d[1] * s, d[1] * c - d[0] * s, square ? r - l : b - f, square ? b - f : r - l]);
  }
  // The smoke of an open fire rises from here, as high as size says: 1 is 21 m. That of coal
  // under boilers is dark, and one sees it from far off.
  smoke(u, v, z, size = 0.3, { coal = false } = {}) {
    if (!this.near) this.smokes.push([...this.world(u, v), this.oz + z, size, coal]);
  }
  // Four corners with their places on the texture given by size: along, then up.
  quad(p, q, r, t, skin, wide = 0, high = 0) {
    if (!this.on) return;
    const k = this.skin(skin);
    const l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), h = Math.hypot(t[0] - p[0], t[1] - p[1], t[2] - p[2]);
    const i = this.vertex(p[0], p[1], p[2], 0, 0, wide, high, k);
    this.vertex(q[0], q[1], q[2], l, 0, wide, high, k);
    this.vertex(r[0], r[1], r[2], l, h, wide, high, k);
    this.vertex(t[0], t[1], t[2], 0, h, wide, high, k);
    this.fan(i, 4);
  }
  plane(points, skin) {
    if (!this.on || points.length < 3) return;
    const k = this.skin(skin), [p, q] = points, last = points[points.length - 1];
    let e = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    const l = Math.hypot(...e) || 1;
    e = [e[0] / l, e[1] / l, e[2] / l];
    const across = (last[0] - p[0]) * e[0] + (last[1] - p[1]) * e[1] + (last[2] - p[2]) * e[2];
    let t = [last[0] - p[0] - across * e[0], last[1] - p[1] - across * e[1], last[2] - p[2] - across * e[2]];
    const m = Math.hypot(...t) || 1;
    t = [t[0] / m, t[1] / m, t[2] / m];
    let first = -1;
    for (const a of points) {
      const x = a[0] - p[0], y = a[1] - p[1], z = a[2] - p[2];
      const i = this.vertex(a[0], a[1], a[2], x * e[0] + y * e[1] + z * e[2], x * t[0] + y * t[1] + z * t[2], 0, 0, k);
      if (first < 0) first = i;
    }
    this.fan(first, points.length);
  }
  // A flat polygon of any shape.
  flat(path, z, skin) {
    if (!this.on) return;
    const k = this.skin(skin), first = this.sink.count;
    for (const [u, v] of path) this.vertex(u, v, z, u % 300, v % 300, 0, 0, k);
    this.cut(first, path);
  }
  // Triangles for the points of a polygon that may be hollow.
  cut(first, path) {
    const s = this.sink;
    for (const [a, b, c] of ears(path)) {
      if (s.indices + 3 > s.indexRoom) s.growIndex(s.indexRoom * 2);
      s.index[s.indices++] = first + a;
      s.index[s.indices++] = first + b;
      s.index[s.indices++] = first + c;
    }
  }

  // ---- walls
  wall(a, b, high, f, { from = 0, foot, gable = 0, peak = 0.5, relief = true, top } = {}) {
    const wide = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (wide < 0.05) return;
    let low = 0, lowB = 0;
    if (foot !== undefined) [low, lowB] = Array.isArray(foot) ? foot : [foot, foot];
    else if (from === 0) {
      const mid = this.ground((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      low = Math.min(-0.15, Math.min(this.ground(...a), mid) - 0.25);
      lowB = Math.min(-0.15, Math.min(this.ground(...b), mid) - 0.25);
    }
    if (this.on) {
      // Each wall has lamps of its own behind its windows.
      const plain = this.skin(f), k = { ...plain, look: (plain.look | ((this.count++ & 7) << 24)) >>> 0 }, p = (x, y) => this.vertex(a[0] + ((b[0] - a[0]) * x) / wide, a[1] + ((b[1] - a[1]) * x) / wide, from + y, x, y, wide, high, k);
      const first = p(0, low);
      p(wide, lowB);
      if (top) for (const [x, y] of top) p(x, y);
      else {
        p(wide, high);
        if (gable) p(wide * peak, high + gable);
        p(0, high);
      }
      if (top?.length > 3) this.cut(first, [[0, low], [wide, lowB], ...top]);
      else this.fan(first, top ? 2 + top.length : gable ? 5 : 4);
    }
    if (relief && this.near && typeof f === "object") this.fine(() => this.relief(a, b, wide, high, f, { from, gable }));
  }
  // A frame on a wall: x along it, y up, out of it.
  onWall(a, b, from = 0) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    return (x, y, out) => [a[0] + d[0] * x + d[1] * out, a[1] + d[1] * x - d[0] * out, from + y];
  }
  // A bar that stands out of a wall: front, ends, top and underside.
  bar(p, x0, x1, y0, y1, out, skin, { ends = true, top = true, under = true } = {}) {
    if (!this.on) return;
    this.quad(p(x0, y0, out), p(x1, y0, out), p(x1, y1, out), p(x0, y1, out), skin);
    if (top) this.quad(p(x0, y1, out), p(x1, y1, out), p(x1, y1, 0), p(x0, y1, 0), skin);
    if (under) this.quad(p(x0, y0, 0), p(x1, y0, 0), p(x1, y0, out), p(x0, y0, out), skin);
    if (ends) {
      this.quad(p(x0, y0, 0), p(x0, y0, out), p(x0, y1, out), p(x0, y1, 0), skin);
      this.quad(p(x1, y0, out), p(x1, y0, 0), p(x1, y1, 0), p(x1, y1, out), skin);
    }
  }
  // What stands out round the windows, and the boards at the corners.
  relief(a, b, wide, high, f, { from, gable }) {
    const p = this.onWall(a, b, from), masonry = ["brick", "ashlar", "rustic"].includes(f.on);
    const trim = "plain/" + f.trim, stone = (masonry && f.trim !== f.paint ? "ashlar/" : "plain/") + f.trim;
    const holes = openings(f, wide, high);
    if (gable && f.attic) {
      const n = f.attic;
      for (let j = 0; j < n; j++) holes.push({ x: wide / 2 + (j - (n - 1) / 2) * 1.02, y: high + 0.5, w: 0.74, h: n === 3 && j !== 1 ? 1.05 : 1.25, head: 0, casing: 0.11, hood: 1, first: true, last: true });
    }
    for (const o of holes) {
      const l = o.x - o.w / 2, r = o.x + o.w / 2, t = o.y + o.h, c = o.casing;
      if (c) {
        this.bar(p, l - c, l, o.y, t + (o.head ? 0 : c), 0.03, trim, { top: false, under: false });
        this.bar(p, r, r + c, o.y, t + (o.head ? 0 : c), 0.03, trim, { top: false, under: false });
        if (!o.head) this.bar(p, l, r, t, t + c, 0.03, trim, { ends: false, top: false });
        if (o.hood) this.bar(p, l - c - 0.05, r + c + 0.05, t + c, t + c + 0.06, 0.1, trim);
        if (!o.door) this.bar(p, l - c - 0.04, r + c + 0.04, o.y - 0.08, o.y, 0.09, trim);
      } else {
        if (o.hood === 2) this.bar(p, l - 0.17, r + 0.17, t, t + 0.3, 0.05, stone);
        else if (o.head && o.head < 4) {
          const mid = (o.x * 1), R = o.head > 1.5 ? o.w / 2 : ((o.w / 2) * (1 + 0.0676)) / 0.52, half = Math.asin(Math.min(1, o.w / 2 / R));
          const thick = f.on === "rustic" ? 0.4 : 0.24, middle = t - R, n = o.head > 1.5 ? 8 : 4;
          for (let i = 0; i < n; i++) {
            const [g, h] = [i, i + 1].map((q) => -half + (2 * half * q) / n);
            const q = (w, s, out) => p(mid + s * Math.sin(w), middle + s * Math.cos(w), out);
            const skin = f.belts || f.on === "rustic" ? stone : "plain/" + f.paint;
            this.quad(q(g, R, 0.05), q(h, R, 0.05), q(h, R + thick, 0.05), q(g, R + thick, 0.05), skin);
            this.quad(q(g, R + thick, 0.05), q(h, R + thick, 0.05), q(h, R + thick, 0), q(g, R + thick, 0), skin);
          }
        }
        if (!o.door) this.bar(p, l - 0.12, r + 0.12, o.y - 0.16, o.y, 0.09, stone);
      }
    }
    if (f.corners) {
      const low = Math.max(-0.02, 0);
      this.bar(p, 0, 0.13, low, high - 0.04, 0.03, trim, { top: false, under: false });
      this.bar(p, wide - 0.13, wide, low, high - 0.04, 0.03, trim, { top: false, under: false });
      this.bar(p, 0, wide, -0.02, 0.2, 0.045, trim, { ends: false });
    }
    if (f.belts && f.storeys > 1) {
      const each = (high - f.first) / (f.storeys - 1);
      for (let k = 1; k < f.storeys && f.first < high; k++) this.bar(p, 0, wide, f.first + (k - 1) * each - 0.03, f.first + (k - 1) * each + (masonry ? 0.2 : 0.17), masonry ? 0.1 : 0.05, masonry ? stone : trim, { ends: false });
    }
    if (f.ground === "shop") {
      const n = Math.max(1, Math.floor(wide / 4.6 + 0.5)), c = wide / n, g = f.storeys > 1 ? f.first : high;
      for (let i = 0; i <= n; i++) {
        const x = Math.min(wide - 0.14, Math.max(0.14, i * c));
        this.bar(p, x - 0.14, x + 0.14, 0, g - 0.6, 0.09, trim, { top: false, under: false });
        this.bar(p, x - 0.19, x + 0.19, 0, 0.42, 0.13, trim);
        this.bar(p, x - 0.19, x + 0.19, g - 0.86, g - 0.6, 0.15, trim);
      }
      this.bar(p, 0, wide, g - 0.6, g - 0.52, 0.12, trim, { ends: false });
      this.bar(p, 0, wide, g - 0.12, g + 0.02, 0.26, trim);
    }
    if (f.ground === "arcade") {
      const cell = wide / f.bays, g = f.storeys > 1 ? f.first : high, span = Math.min(4.4, cell - 0.95);
      for (let i = 0; i < f.bays; i++) this.arch(a, b, { at: (i + 0.5) * cell, wide: span, high: g - 0.62, foot: from, thick: Math.min(0.62, (cell - span) / 2), out: 0.07, skin: masonry ? f.on + "/" + f.trim : stone });
    }
  }
  arch(a, b, { at, foot = 0, wide, high, thick = 0.4, out = 0.08, skin = "ashlar/sandstone", sides = 12, head }) {
    const p = this.onWall(a, b, foot), h = wide / 2;
    const flat = head === undefined ? h >= high - 1.4 : head === 1;
    const R = flat ? (h * (1 + 0.0676)) / 0.52 : h, half = Math.asin(Math.min(1, h / R)), mid = high - R;
    for (let i = 0; i < sides; i++) {
      const [g, k] = [i, i + 1].map((q) => -half + (2 * half * q) / sides);
      const q = (w, s, o) => p(at + s * Math.sin(w), mid + s * Math.cos(w), o);
      this.quad(q(g, R, out), q(k, R, out), q(k, R + thick, out), q(g, R + thick, out), skin);
      this.quad(q(g, R + thick, out), q(k, R + thick, out), q(k, R + thick, 0), q(g, R + thick, 0), skin);
      this.quad(q(g, R, 0), q(k, R, 0), q(k, R, out), q(g, R, out), skin);
    }
  }
  walls(path, high, f, options = {}) {
    const n = path.length;
    for (let i = 0; i < (options.open ? n - 1 : n); i++) {
      const g = typeof f === "function" ? f(i) : f;
      if (g) this.wall(path[i], path[(i + 1) % n], high, g, options);
    }
  }

  // ---- roofs
  eaves(path, z, { trim = "white", deep = 0.17, over = 0.35, closed = true } = {}) {
    if (!this.near) return;
    this.fine(() => {
      const n = path.length;
      for (let i = 0; i < (closed ? n : n - 1); i++) {
        const [a, b] = [path[i], path[(i + 1) % n]], y = (k) => (Array.isArray(z) ? z[k % n] : z);
        const [g, h] = [y(i), y(i + 1)];
        this.quad([...a, g - deep], [...b, h - deep], [...b, h], [...a, g], "plain/" + trim);
      }
      if (over > 0.05 && !Array.isArray(z)) {
        const inner = grow(path, -over, closed);
        for (let i = 0; i < (closed ? n : n - 1); i++) {
          const j = (i + 1) % n;
          this.quad([...path[i], z - deep], [...path[j], z - deep], [...inner[j], z - deep], [...inner[i], z - deep], "deck/" + trim);
        }
      }
    });
  }
  gable([u0, v0, u1, v1], z, rise, { along = "v", over = 0.35, ends = [over, over], skin = "roof/shingle", trim = "white", deep = 0.17, verge = "plain", clip = 0 } = {}) {
    const turn = along === "u";
    // In a frame where the ridge runs along the second axis.
    const [l, r, f, b] = turn ? [v0, v1, u0, u1] : [u0, u1, v0, v1];
    const p = turn ? (x, y, h) => [y, x, h] : (x, y, h) => [x, y, h];
    const mid = (l + r) / 2, pitch = rise / ((r - l) / 2), drop = over * pitch;
    const [s, e] = [f - ends[0], b + ends[1]];
    // Where the top of the gable is cut back the ridge begins further in, behind a small slope as steep as the others.
    const cut = clip / pitch, top = z + rise - clip, [s1, e1] = [s + cut, e - cut];
    if (clip) {
      this.plane([p(l - over, s, z - drop), p(l - over, e, z - drop), p(mid - cut, e, top), p(mid, e1, z + rise), p(mid, s1, z + rise), p(mid - cut, s, top)], skin);
      this.plane([p(r + over, e, z - drop), p(r + over, s, z - drop), p(mid + cut, s, top), p(mid, s1, z + rise), p(mid, e1, z + rise), p(mid + cut, e, top)], skin);
      this.plane([p(mid - cut, s, top), p(mid + cut, s, top), p(mid, s1, z + rise)], skin);
      this.plane([p(mid + cut, e, top), p(mid - cut, e, top), p(mid, e1, z + rise)], skin);
    } else {
      this.plane([p(l - over, s, z - drop), p(l - over, e, z - drop), p(mid, e, z + rise), p(mid, s, z + rise)], skin);
      this.plane([p(r + over, e, z - drop), p(r + over, s, z - drop), p(mid, s, z + rise), p(mid, e, z + rise)], skin);
    }
    this.fine(() => {
      const t = "plain/" + trim;
      for (const x of [l - over, r + over]) {
        const q = x < mid ? x + over : x - over;
        this.quad(p(x, s, z - drop - deep), p(x, e, z - drop - deep), p(x, e, z - drop), p(x, s, z - drop), t);
        this.quad(p(x, s, z - drop - deep), p(x, e, z - drop - deep), p(q, e, z - drop - deep), p(q, s, z - drop - deep), "deck/" + trim);
      }
      for (const [y, on] of [[s, ends[0]], [e, ends[1]]]) {
        if (!on) continue;
        const h = deep + 0.06, y2 = y + (y === s ? 0.06 : -0.06);
        for (const x of [l - over, r + over]) {
          const m = x < mid ? mid - cut : mid + cut;
          this.quad(p(x, y, z - drop - h), p(m, y, top - h), p(m, y, top + 0.03), p(x, y, z - drop + 0.03), t);
          this.quad(p(x, y, z - drop - h), p(m, y, top - h), p(m, y2, top - h), p(x, y2, z - drop - h), t);
          if (verge === "fringe") this.screen(p(x + (mid - x) * 0.04, y + (y === s ? 0.01 : -0.01), z - drop - h - 0.13 + rise * 0.04), p(mid, y + (y === s ? 0.01 : -0.01), z + rise - h - 0.17), 0.2, "fringe", trim);
        }
      }
      if (clip) for (const y of [s, e]) this.quad(p(mid - cut, y, top - deep), p(mid + cut, y, top - deep), p(mid + cut, y, top + 0.03), p(mid - cut, y, top + 0.03), t);
      // Boards along the ridge.
      this.quad(p(mid - 0.13, s1, z + rise - 0.09), p(mid - 0.13, e1, z + rise - 0.09), p(mid, e1, z + rise + 0.035), p(mid, s1, z + rise + 0.035), "plain/weathered");
      this.quad(p(mid + 0.13, s1, z + rise - 0.09), p(mid + 0.13, e1, z + rise - 0.09), p(mid, e1, z + rise + 0.035), p(mid, s1, z + rise + 0.035), "plain/weathered");
    });
  }
  hip([u0, v0, u1, v1], z, rise, { over = 0.35, skin = "roof/shingle", trim = "white", deep = 0.17, ridge, deck } = {}) {
    const w = u1 - u0, d = v1 - v0, half = Math.min(w, d) / 2, slope = rise / half, low = z - over * slope;
    const [a, b, c, e] = [u0 - over, v0 - over, u1 + over, v1 + over];
    // A deck on the top cuts the hip off below its ridge.
    const cut = deck ? Math.min(0.8, deck) : ridge ? 0 : 0, inset = half * (1 - cut), top = z + rise * (1 - cut);
    const q = cut || Math.abs(w - d) < 0.05
      ? [[u0 + inset, v0 + inset], [u1 - inset, v0 + inset], [u1 - inset, v1 - inset], [u0 + inset, v1 - inset]]
      : w > d ? [[u0 + half, v0 + half], [u1 - half, v0 + half], [u1 - half, v0 + half], [u0 + half, v0 + half]]
        : [[u0 + half, v0 + half], [u0 + half, v0 + half], [u0 + half, v1 - half], [u0 + half, v1 - half]];
    const o = [[a, b], [c, b], [c, e], [a, e]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, same = Math.hypot(q[i][0] - q[j][0], q[i][1] - q[j][1]) < 0.05;
      const face = [[...o[i], low], [...o[j], low], [...q[j], top]];
      if (!same) face.push([...q[i], top]);
      this.plane(face, skin);
    }
    if (cut) this.flat(q, top, "tinroof/tin");
    this.eaves(o, low, { trim, deep, over });
  }
  lean([u0, v0, u1, v1], low, high, { up = "back", over = 0.3, skin = "roof/shingle", trim = "white", deep = 0.14 } = {}) {
    const deepWay = up === "back" || up === "front";
    const run = deepWay ? v1 - v0 : u1 - u0, k = (high - low) / Math.max(0.3, run);
    const [a, b, c, e] = [u0 - (up === "left" ? 0 : over), v0 - (up === "front" ? 0 : over), u1 + (up === "right" ? 0 : over), v1 + (up === "back" ? 0 : over)];
    const z = (u, v) => low + k * ({ back: v - v0, front: v1 - v, right: u - u0, left: u1 - u }[up]);
    const order = { back: [[a, b], [c, b], [c, e], [a, e]], front: [[c, e], [a, e], [a, b], [c, b]], right: [[a, e], [a, b], [c, b], [c, e]], left: [[c, b], [c, e], [a, e], [a, b]] }[up];
    this.plane(order.map((p) => [...p, z(...p)]), skin);
    this.eaves(order, order.map((p) => z(...p)), { trim, deep, over: 0 });
  }
  mansard(rect, z, high, { inset = 0.9, over = 0.3, skin = "slateroof/slateroof", top = "tarroof/tar", trim = "white", rise = 0.5 } = {}) {
    const o = grow(corners(rect), over), q = grow(corners(rect), -inset);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      this.plane([[...o[i], z], [...o[j], z], [...q[j], z + high], [...q[i], z + high]], skin);
    }
    const r = [rect[0] + inset, rect[1] + inset, rect[2] - inset, rect[3] - inset];
    this.hip(r, z + high, rise, { over: 0.15, skin: top, trim, deep: 0.12 });
    this.eaves(o, z, { trim, over });
  }
  pyramid(at, wide, z, rise, options = {}) {
    const [w, d] = Array.isArray(wide) ? wide : [wide, wide];
    this.hip([at[0] - w / 2, at[1] - d / 2, at[0] + w / 2, at[1] + d / 2], z, rise, options);
  }
  // A pointed roof over a round, an eight or a four sided tower. bell flares its foot.
  spire(at, r, z, rise, { sides = 8, over = 0.3, bell = 0.12, skin = "roof/shingle", trim = "white", finial = 0.9, turn } = {}) {
    const rows = [[r + over, 0], ...(bell ? [[r * 0.62, rise * (0.38 - bell)]] : []), [0, rise]];
    const rings = rows.map(([w, h]) => [round(at, Math.max(0.001, w), sides, turn), z + h]);
    for (let k = 1; k < rings.length; k++)
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides, [p, y] = rings[k - 1], [q, t] = rings[k];
        const face = [[...p[i], y], [...p[j], y], [...q[j], t]];
        if (k < rings.length - 1) face.push([...q[i], t]);
        this.plane(face, skin);
      }
    this.eaves(rings[0][0], z, { trim, over, deep: 0.15 });
    if (finial) this.finial(at, z + rise, finial, trim);
  }
  finial(at, z, high, trim = "white") {
    this.fine(() => {
      this.lathe(at, [[0.06, z - 0.25], [0.05, z + high * 0.3], [0.13, z + high * 0.4], [0.13, z + high * 0.5], [0.04, z + high * 0.6], [0.015, z + high]], { sides: 6, skin: "plain/" + trim });
    });
  }
  dome(at, r, z, rise, { sides = 12, skin = "tinroof/tin", rows = 5, over = 0 } = {}) {
    this.lathe(at, Array.from({ length: rows + 1 }, (_, i) => [(r + (i ? 0 : over)) * Math.cos(((i / rows) * Math.PI) / 2), z + rise * Math.sin(((i / rows) * Math.PI) / 2)]), { sides, skin });
  }
  barrel([u0, v0, u1, v1], z, rise, { along = "v", over = 0.2, skin = "tinroof/tin", sides = 8 } = {}) {
    const turn = along === "u", [l, r, f, b] = turn ? [v0, v1, u0, u1] : [u0, u1, v0, v1];
    const p = (x, y, h) => (turn ? [y, x, h] : [x, y, h]);
    const at = (i) => {
      const a = Math.PI * (1 - i / sides);
      return [(l + r) / 2 + ((r - l) / 2 + over) * Math.cos(a), z + rise * Math.sin(a)];
    };
    for (let i = 0; i < sides; i++) {
      const [g, h] = [at(i), at(i + 1)];
      this.plane([p(g[0], f - over, g[1]), p(g[0], b + over, g[1]), p(h[0], b + over, h[1]), p(h[0], f - over, h[1])], skin);
    }
    return Array.from({ length: sides + 1 }, (_, i) => at(i));
  }

  // ---- solids
  box([a, b, z0], [c, d, z1], skin, { under = false, top = true } = {}) {
    if (!this.on) return;
    const q = [[a, b], [c, b], [c, d], [a, d]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      this.quad([...q[i], z0], [...q[j], z0], [...q[j], z1], [...q[i], z1], skin);
    }
    if (top) this.quad([a, b, z1], [c, b, z1], [c, d, z1], [a, d, z1], skin);
    if (under) this.quad([a, b, z0], [c, b, z0], [c, d, z0], [a, d, z0], skin);
  }
  post(at, z0, z1, thick, skin = "white") {
    const h = thick / 2;
    this.box([at[0] - h, at[1] - h, z0], [at[0] + h, at[1] + h, z1], skin, { top: false });
  }
  beam(p, q, wide, high, skin, { ends = true } = {}) {
    if (!this.on) return;
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1, flat = Math.hypot(d[0], d[1]);
    const side = flat > 1e-4 ? [d[1] / flat, -d[0] / flat, 0] : [1, 0, 0];
    const e = d.map((x) => x / l);
    const up = [side[1] * e[2] - side[2] * e[1], side[2] * e[0] - side[0] * e[2], side[0] * e[1] - side[1] * e[0]];
    const at = (o, s, t) => [0, 1, 2].map((i) => o[i] + (side[i] * s * wide) / 2 + (up[i] * t * high) / 2);
    const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let i = 0; i < 4; i++) {
      const [s, t] = ring[i], [g, h] = ring[(i + 1) % 4];
      this.quad(at(p, s, t), at(q, s, t), at(q, g, h), at(p, g, h), skin);
    }
    if (ends) for (const [o, s] of [[p, 1], [q, -1]]) this.quad(at(o, -s, -1), at(o, s, -1), at(o, s, 1), at(o, -s, 1), skin);
  }
  lathe(at, rows, { sides = 12, skin = "white", turn } = {}) {
    if (!this.on) return;
    const k = this.skin(skin), rings = [], girth = TAU * Math.max(0.2, ...rows.map(([r]) => r));
    for (const [r, z] of rows) {
      const row = [], ring = round(at, Math.max(r, 0.001), sides, turn);
      for (let i = 0; i <= sides; i++) row.push(this.vertex(...ring[i % sides], z, (i / sides) * girth, z - rows[0][1], 0, 0, k));
      rings.push(row);
    }
    const s = this.sink;
    for (let j = 1; j < rings.length; j++)
      for (let i = 0; i < sides; i++) {
        if (s.indices + 6 > s.indexRoom) s.growIndex(s.indexRoom * 2);
        const [a, b, c, d] = [rings[j - 1][i], rings[j - 1][i + 1], rings[j][i + 1], rings[j][i]];
        if (rows[j - 1][0] > 0.002) s.index.set([a, b, c], s.indices), (s.indices += 3);
        if (rows[j][0] > 0.002) s.index.set([a, c, d], s.indices), (s.indices += 3);
      }
  }
  cylinder(at, z0, z1, r0, r1 = r0, { sides = 12, skin = "white", cap = true } = {}) {
    this.lathe(at, [[r0, z0], [r1, z1], ...(cap ? [[0, z1]] : [])], { sides, skin });
  }

  // ---- courses and cornices
  band(path, z0, z1, out, skin, { closed = true, top = true, under = true, lift = 0 } = {}) {
    if (!this.on) return;
    const o = grow(path, out, closed), n = path.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n;
      this.quad([...o[i], z0], [...o[j], z0], [...o[j], z1], [...o[i], z1], skin);
      if (top) this.quad([...o[i], z1], [...o[j], z1], [...path[j], z1 + lift], [...path[i], z1 + lift], skin);
      if (under) this.quad([...path[i], z0], [...path[j], z0], [...o[j], z0], [...o[i], z0], skin);
    }
    if (!closed)
      for (const [g, h] of [[path[0], o[0]], [o[n - 1], path[n - 1]]]) this.quad([...g, z0], [...h, z0], [...h, z1], [...g, z1], skin);
  }
  cornice(path, z, { high = 0.9, out = 0.55, skin = "white", style = "bracket", every = 0.9, closed = true } = {}) {
    const mat = skin.includes("/") ? skin : "plain/" + skin;
    // A frieze, and a crown that leans out over it.
    this.band(path, z + high * 0.62, z + high, out, mat, { closed });
    this.band(path, z + high * 0.44, z + high * 0.62, out * 0.55, mat, { closed, top: false });
    this.band(path, z, z + high * 0.44, 0.06, mat, { closed, top: false });
    this.fine(() => {
      const n = path.length;
      this.band(path, z + high * 0.9, z + high + 0.04, out + 0.07, mat, { closed });
      if (style === "plain") return;
      for (let i = 0; i < (closed ? n : n - 1); i++) {
        const a = path[i], b = path[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const step = style === "bracket" ? every : style === "corbel" ? 0.48 : 0.3, m = Math.max(1, Math.round(l / step)), p = this.onWall(a, b, z);
        for (let k = 0; k <= m; k++) {
          const x = Math.min(l - 0.1, Math.max(0.1, (k * l) / m));
          if (style === "bracket") {
            const w = k % 2 && m > 4 ? 0.07 : 0.1;
            this.quad(p(x - w, high * 0.05, 0.08), p(x + w, high * 0.05, 0.08), p(x + w, high * 0.62, out * 0.95), p(x - w, high * 0.62, out * 0.95), mat);
            for (const s of [-w, w]) this.quad(p(x + s, high * 0.05, 0), p(x + s, high * 0.05, 0.08), p(x + s, high * 0.62, out * 0.95), p(x + s, high * 0.62, 0), mat);
          } else if (style === "corbel") {
            this.bar(p, x - 0.12, x + 0.12, high * 0.08, high * 0.44, out * 0.5, mat, { top: false });
            this.bar(p, x - 0.12, x + 0.12, -high * 0.14, high * 0.08, out * 0.25, mat, { top: false });
          } else this.bar(p, x - 0.08, x + 0.08, high * 0.3, high * 0.44, out * 0.42, mat, { top: false });
        }
      }
    });
  }
  parapet(path, z, high, skin, { closed = true, cap = "sandstone", thick = 0.35 } = {}) {
    const n = path.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n;
      this.quad([...path[i], z], [...path[j], z], [...path[j], z + high], [...path[i], z + high], skin);
    }
    const inner = grow(path, -thick, closed);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n;
      this.quad([...path[i], z + high], [...path[j], z + high], [...inner[j], z + high], [...inner[i], z + high], "plain/" + cap);
      this.quad([...inner[j], z], [...inner[i], z], [...inner[i], z + high], [...inner[j], z + high], skin);
    }
    if (cap) this.fine(() => this.band(path, z + high - 0.02, z + high + 0.12, 0.09, "plain/" + cap, { closed }));
  }
  pediment(a, b, z, rise, { out = 0.3, skin = "white", trim = skin, share = 1, curved = false } = {}) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = this.onWall(a, b, z), x0 = (l * (1 - share)) / 2, x1 = l - x0, mid = l / 2;
    const top = curved
      ? Array.from({ length: 9 }, (_, i) => [mid - ((x1 - x0) / 2) * Math.cos((i * Math.PI) / 8), rise * Math.sin((i * Math.PI) / 8)])
      : [[x0, 0], [mid, rise], [x1, 0]];
    const mat = skin.includes("/") ? skin : "plain/" + skin, edge = trim.includes("/") ? trim : "plain/" + trim;
    this.plane([p(x0, 0, 0.02), p(x1, 0, 0.02), ...top.slice(1, -1).reverse().map(([x, y]) => p(x, y, 0.02))], mat);
    for (let i = 1; i < top.length; i++) {
      const [g, h] = [top[i - 1], top[i]];
      this.quad(p(g[0], g[1], out), p(h[0], h[1], out), p(h[0], h[1] + 0.2, out), p(g[0], g[1] + 0.2, out), edge);
      this.quad(p(g[0], g[1] + 0.2, out), p(h[0], h[1] + 0.2, out), p(h[0], h[1] + 0.2, -0.3), p(g[0], g[1] + 0.2, -0.3), edge);
      this.quad(p(g[0], g[1], 0), p(h[0], h[1], 0), p(h[0], h[1], out), p(g[0], g[1], out), edge);
    }
  }

  // ---- towers
  turret({ at, wide, sides = 8, from = 0, high, facade, roof = "cone", rise = wide * 1.2, skin = "roof/shingle", trim, over = 0.3, finial = 0.9, turn, bell, foot, face }) {
    if (from < 1.5) this.solid(at[0] - wide / 2, at[1] - wide / 2, at[0] + wide / 2, at[1] + wide / 2);
    const four = sides === 4, r = four ? wide / Math.SQRT2 : wide / 2 / Math.cos(Math.PI / sides);
    const path = round(at, r, sides, turn), n = sides > 12 ? facade.bays : 1;
    const paint = trim ?? facade.trim;
    path.forEach((p, i) => {
      // On a round tower only some of the narrow faces have a window.
      const g = face?.(i) ?? (sides > 12 && n && i % Math.max(1, Math.round(sides / n)) ? { ...facade, bays: 0 } : { ...facade, bays: sides > 12 ? 1 : facade.bays });
      this.wall(p, path[(i + 1) % sides], high, g, { from, foot, relief: sides <= 12 });
    });
    const z = from + high;
    if (from !== 0 || foot !== undefined) this.flat(path, from + (foot ?? 0), "deck/" + paint);
    if (roof === "dome") this.dome(at, r, z, rise, { sides: Math.max(8, sides), over, skin });
    else if (roof === "flat") this.flat(path, z, "tarroof/tar");
    else if (roof === "mansard" && four) this.mansard([at[0] - wide / 2, at[1] - wide / 2, at[0] + wide / 2, at[1] + wide / 2], z, rise, { skin, trim: paint });
    else if (roof !== "none") this.spire(at, r, z, rise, { sides, over: four ? over * 1.4 : over, bell, skin, trim: paint, finial, turn });
    return { path, top: z };
  }
  belfry({ at, wide, from, high = 2.6, skin = "white", roof = "spire", rise = wide * 1.6, roofing = "roof/shingle", posts = 2, base = 0.9, finial = 1, sides = 4, bell = true }) {
    const mat = skin.includes("/") ? skin : "plain/" + skin, r = sides === 4 ? wide / Math.SQRT2 : wide / 2 / Math.cos(Math.PI / sides);
    const path = round(at, r, sides), t = Math.min(0.32, wide * 0.12);
    this.band(path, from, from + base, 0.001, mat, { under: false, top: false });
    this.flat(path, from + base - 0.06, "deck/plank");
    this.band(path, from + high - 0.55, from + high, 0.001, mat, { top: false });
    for (const p of grow(path, -t / 2)) this.post(p, from, from + high, t, mat);
    this.fine(() => {
      path.forEach((p, i) => {
        const q = path[(i + 1) % path.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, posts - 1);
        this.screen([...p, from + base], [...q, from + base], 0.75, "rail", skin.split("/").at(-1));
        for (let k = 0; k < n; k++) this.arch(p, q, { at: ((k + 0.5) * l) / n, foot: from, wide: l / n - 0.3, high: high - 0.5, thick: 0.12, out: 0.05, skin: mat, sides: 8, head: 2 });
      });
      this.band(path, from + base - 0.1, from + base + 0.05, 0.12, mat);
      this.band(path, from + high - 0.1, from + high + 0.1, 0.2, mat);
      if (bell) this.lathe(at, [[0.42, from + base + 0.55], [0.36, from + base + 0.62], [0.26, from + base + 0.95], [0.16, from + base + 1.12], [0, from + base + 1.16]], { sides: 10, skin: "plain/iron" });
    });
    if (roof === "dome") this.dome(at, r, from + high, rise, { sides: 12, over: 0.3, skin: roofing });
    else this.spire(at, r, from + high, rise, { sides, over: Math.min(0.45, wide * 0.16), bell: sides === 4 ? 0.1 : 0.14, skin: roofing, trim: skin.split("/").at(-1), finial });
    return from + high + rise;
  }
  dormer(at, facing, { wide = 1.7, high = 1.5, rise = 0.9, deep = 2.4, over = 0.2, out = 0.25, facade, skin = "roof/shingle", z }) {
    // at is the middle of its foot on the roof, facing the side it looks to.
    this.at({ at, z, turn: { front: 0, right: 90, back: 180, left: 270 }[facing] }, () => {
      const h = wide / 2;
      this.wall([-h, 0], [h, 0], high, facade, { gable: rise, foot: -0.3 });
      this.quad([h, 0, -0.3], [h, deep, -0.3], [h, deep, high], [h, 0, high], { ...facade, bays: 0, corners: false, attic: 0 });
      this.quad([-h, deep, -0.3], [-h, 0, -0.3], [-h, 0, high], [-h, deep, high], { ...facade, bays: 0, corners: false, attic: 0 });
      this.gable([-h, 0, h, deep], high, rise, { along: "v", over, ends: [out, rise], skin, trim: facade.trim, deep: 0.1 });
    });
  }

  // ---- outdoors
  // A face with holes, which is there only near by.
  screen(p, q, high, pattern, name = "white") {
    if (!this.near) return;
    if (!this.deep) return this.fine(() => this.screen(p, q, high, pattern, name));
    const l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    const key = "screen " + pattern + " " + name;
    let f = this.skins.get(key);
    if (!f) this.skins.set(key, (f = this.skin({ on: "screen", paint: name, trim: name, pattern })));
    const i = this.vertex(...p, 0, 0, l, high, f);
    this.vertex(...q, l, 0, l, high, f);
    this.vertex(q[0], q[1], q[2] + high, l, high, l, high, f);
    this.vertex(p[0], p[1], p[2] + high, 0, high, l, high, f);
    this.fan(i, 4);
  }
  rail(a, b, z, { high = 0.9, pattern = "rail", skin = "white" } = {}) {
    this.fine(() => {
      this.screen([...a, z], [...b, z], high, pattern, skin);
      if (pattern === "rail") this.beam([...a, z + high], [...b, z + high], 0.09, 0.06, "plain/" + skin);
    });
  }
  steps(at, way, { wide = 1.3, top = 0, skin = "plank", sides = skin, rails = false, tread = 0.28, solid = false } = {}) {
    const l = Math.hypot(...way) || 1, d = [way[0] / l, way[1] / l], s = [-d[1], d[0]];
    // Go down until the ground is met, on the slope as well as on the flat.
    let n = 0;
    while (n < 60 && top - 0.18 * (n + 1) > this.ground(at[0] + d[0] * tread * (n + 1), at[1] + d[1] * tread * (n + 1)) + 0.05) n++;
    if (!n) return 0;
    const p = (run, side, z) => [at[0] + d[0] * run + s[0] * side, at[1] + d[1] * run + s[1] * side, z];
    const h = wide / 2, end = n * tread, low = top - (n + 1) * 0.18;
    // A bare paint is wood. With its surface, as ashlar/granite, it is used as given.
    const on = (kind, name) => (name.includes("/") ? name : kind + "/" + name), board = on("deck", skin);
    const draw = () => {
      for (let i = 0; i < n; i++) {
        const z = top - (i + 1) * 0.18, x = i * tread;
        this.quad(p(x, h, z), p(x, -h, z), p(x + tread + 0.03, -h, z), p(x + tread + 0.03, h, z), board);
        this.quad(p(x, -h, z), p(x, h, z), p(x, h, z + 0.18), p(x, -h, z + 0.18), on("plain", sides));
      }
      this.quad(p(end, -h, low), p(end, h, low), p(end, h, low + 0.18), p(end, -h, low + 0.18), on("plain", sides));
    };
    const flank = () => {
      for (const q of [-h, h]) {
        const side = [p(0, q, solid ? this.ground(...at) - 0.2 : top - 0.55), p(end, q, low - 0.1), p(end, q, low + 0.18), p(0, q, top)];
        this.plane(q < 0 ? side : [side[1], side[0], side[3], side[2]], on(solid ? "ashlar" : "boards", sides));
      }
    };
    this.fine(draw);
    this.fine(flank);
    // From afar a high flight is one slope.
    if (n > 7) this.quad(p(0, h, top - 0.2), p(0, -h, top - 0.2), p(end, -h, low - 0.02), p(end, h, low - 0.02), board);
    if (rails || n > 5)
      this.fine(() => {
        for (const q of [-h, h]) {
          this.beam(p(0, q, top + 0.88), p(end, q, low + 1.02), 0.07, 0.07, "plain/" + (rails || "weathered"));
          for (const x of [0, end]) this.post(p(x, q, 0), x ? low : top - 0.2, (x ? low + 0.1 : top) + 0.95, 0.09, "plain/" + (rails || "weathered"));
        }
      });
    return end;
  }
  chimney(at, z0, z1, { wide = 0.62, deep = 0.62, skin = "brick/darkbrick", pots = 0 } = {}) {
    const a = [at[0] - wide / 2, at[1] - deep / 2], b = [at[0] + wide / 2, at[1] + deep / 2];
    this.box([...a, z0], [...b, z1], skin);
    this.fine(() => {
      const path = corners([...a, ...b]);
      this.band(path, z1 - 0.42, z1 - 0.3, 0.045, skin);
      this.band(path, z1 - 0.2, z1 + 0.02, 0.085, skin);
      this.box([a[0] + 0.14, a[1] + 0.14, z1], [b[0] - 0.14, b[1] - 0.14, z1 + 0.02], "plain/black");
      for (let i = 0; i < pots; i++) this.cylinder([at[0] + (i - (pots - 1) / 2) * 0.3, at[1]], z1, z1 + 0.35, 0.11, 0.09, { sides: 8, skin: "plain/terracotta" });
    });
  }
  stack(at, z0, z1, { wide = 1.6, skin = "brick" } = {}) {
    if (z0 < 1) this.solid(at[0] - wide / 2, at[1] - wide / 2, at[0] + wide / 2, at[1] + wide / 2);
    if (skin === "iron") {
      this.lathe(at, [[wide / 2, z0], [wide / 2, z1 - 0.4], [wide / 2 + 0.06, z1 - 0.3], [wide / 2 + 0.06, z1], [wide / 2 - 0.08, z1], [wide / 2 - 0.1, z1 - 1]], { sides: 14, skin: "plain/iron" });
      this.fine(() => {
        for (let i = 0; i < 3; i++) {
          const a = i * 2.094 + 0.4, r = (z1 - z0) * 0.55;
          this.beam([...at, z0 + (z1 - z0) * 0.72], [at[0] + r * Math.cos(a), at[1] + r * Math.sin(a), z0], 0.03, 0.03, "plain/iron", { ends: false });
        }
      });
      return;
    }
    const mat = skin.includes("/") ? skin : "brick/" + skin, h = z1 - z0, r = wide / 2;
    this.lathe(at, [[r * 1.18, z0], [r * 1.14, z0 + h * 0.12], [r * 0.82, z1 - h * 0.09], [r * 1.02, z1 - h * 0.055], [r * 1.02, z1 - h * 0.02], [r * 0.86, z1], [r * 0.6, z1], [r * 0.6, z1 - 1]], { sides: 14, skin: mat });
  }
  piles(where, z, { foot, thick = 0.32, every = 2.6, skin = "timber/pile", braces = true } = {}) {
    const path = Array.isArray(where[0]) ? where : corners(where);
    const low = (u, v) => foot ?? Math.max(-14, this.ground(u, v) - 0.6);
    // The dark under the deck, set back a little, and the outer piles before it.
    const inner = grow(path, -0.9), n = path.length;
    for (let i = 0; i < n; i++) {
      const a = inner[i], b = inner[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = this.on && this.skin("piles/" + skin.split("/").at(-1));
      if (this.on && l > 0.3) {
        const at = (p, y, x) => this.vertex(p[0], p[1], z + y, x, y, l, 1, k);
        const first = at(a, low(...a) - z, 0);
        at(b, low(...b) - z, l), at(b, 0, l), at(a, 0, 0);
        this.fan(first, 4);
      }
    }
    this.fine(() => {
      const outer = grow(path, -0.25);
      for (let i = 0; i < n; i++) {
        const a = outer[i], b = outer[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / every));
        for (let j = 0; j < m; j++) {
          const p = [a[0] + ((b[0] - a[0]) * j) / m, a[1] + ((b[1] - a[1]) * j) / m];
          this.cylinder(p, low(...p), z - 0.25, thick * 0.42, thick / 2, { sides: 6, skin, cap: false });
          if (braces && j < m - 1 && j % 3 === 0 && z - low(...p) > 2.4) {
            const q = [a[0] + ((b[0] - a[0]) * (j + 1)) / m, a[1] + ((b[1] - a[1]) * (j + 1)) / m];
            this.beam([...p, z - 0.6], [...q, Math.max(low(...q) + 0.5, z - 3.6)], 0.08, 0.2, skin, { ends: false });
          }
        }
        this.beam([...a, z - 0.15], [...b, z - 0.15], 0.3, 0.3, skin);
      }
    });
  }
  trestle(line, { wide = 4, every = 5, skin = "timber/pile", deck = "deck/plank", rails = false, foot } = {}) {
    for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], s = [-d[1], d[0]], h = wide / 2;
      const at = (x, o, z = 0) => [p[0] + d[0] * x + s[0] * o, p[1] + d[1] * x + s[1] * o, p[2] + ((q[2] - p[2]) * x) / l + z];
      this.quad(at(0, h), at(0, -h), at(l, -h), at(l, h), deck);
      for (const o of [-h, h]) this.quad(at(0, o, -0.45), at(l, o, -0.45), at(l, o), at(0, o), skin);
      const n = Math.max(1, Math.round(l / every));
      for (let k = 0; k <= n; k++) {
        if (k === n && i < line.length - 1) continue;
        const x = (k * l) / n, c = at(x, 0), low = foot ?? this.ground(c[0], c[1]) - 0.5, tall = c[2] - low;
        if (tall < 0.7) continue;
        const spread = Math.min(2.2, tall * 0.12);
        for (const o of [-h * 0.8, h * 0.8]) {
          const t = at(x, o, -0.45), g = at(x, o + Math.sign(o) * spread);
          this.beam(t, [g[0], g[1], low], 0.3, 0.3, skin, { ends: false });
        }
        this.beam(at(x, -h - 0.2, -0.6), at(x, h + 0.2, -0.6), 0.3, 0.3, skin);
        this.fine(() => {
          this.beam(at(x, 0, -0.45), [c[0], c[1], low], 0.3, 0.3, skin, { ends: false });
          for (let z = 0; z < tall - 2; z += 4) {
            const w0 = h * 0.8 + spread * (z / tall), w1 = h * 0.8 + spread * (Math.min(tall, z + 4) / tall);
            for (const o of [-1, 1]) this.beam(at(x + 0.17, o * w0, -0.7 - z), at(x + 0.17, -o * w1, -0.7 - Math.min(tall - 0.8, z + 4)), 0.06, 0.2, skin, { ends: false });
          }
        });
      }
      if (rails) for (const o of [-h, h]) this.fine(() => this.screen(at(0, o), at(l, o), 1, "rail", "weathered"));
    }
  }
  letters(text, a, b, z, high, { ink = "black", board, font = 0, out = 0.05, fill = 0.94, down } = {}) {
    if (!this.on) return;
    // down: the line runs down the wall for so many metres from z, heads towards b.
    const chars = plainText(text), l = down ?? Math.hypot(b[0] - a[0], b[1] - a[1]);
    const cells = chars.map((c) => glyph(c, font)), whole = cells.reduce((s, c) => s + c.wide, 0) * high;
    const squeeze = Math.min(1, (l * fill) / whole), q = this.onWall(a, b, z), p = down ? (x, y, o) => q(y, -x, o) : q;
    const k = this.skin({ ...PLAIN, on: "letters", paint: board ?? "cream", trim: ink });
    const cell = (x0, x1, [l0, l1, m0, m1]) => {
      const i = this.sink.count;
      for (const [x, y, s, t] of [[x0, 0, l0, m0], [x1, 0, l1, m0], [x1, high, l1, m1], [x0, high, l0, m1]]) {
        const v = this.vertex(...p(x, y, out), 0, 0, 0, 0, k);
        this.sink.face[4 * v] = s;
        this.sink.face[4 * v + 1] = t;
      }
      this.fan(i, 4);
    };
    let x = (l - whole * squeeze) / 2;
    if (board !== undefined) {
      const blank = glyph(" ").box;
      cell(0, x, blank);
      cell(l - x, l, blank);
    }
    for (const c of cells) {
      cell(x, x + c.wide * high * squeeze, c.box);
      x += c.wide * high * squeeze;
    }
  }
  // A board with lettering on it, with an edge.
  sign(text, a, b, z, high, { ink = "gold", board = "black", out = 0.12, font } = {}) {
    this.fine(() => {
      const p = this.onWall(a, b, z), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      this.bar(p, -0.06, l + 0.06, -0.06, high + 0.06, out - 0.03, "plain/" + (board === "black" ? "gold" : "brown"));
      this.letters(text, a, b, z, high, { ink, board, out, font });
    });
  }
}

// Triangles of a simple polygon, by cutting ears.
export function ears(path) {
  const left = path.map((_, i) => i), found = [];
  const cross = (a, b, c) => (path[b][0] - path[a][0]) * (path[c][1] - path[a][1]) - (path[b][1] - path[a][1]) * (path[c][0] - path[a][0]);
  if (path.length === 4 && [0, 1, 2, 3].every((i) => cross(i, (i + 1) % 4, (i + 2) % 4) >= 0)) return [[0, 1, 2], [0, 2, 3]];
  let area = 0;
  for (let i = 0; i < path.length; i++) area += path[i][0] * path[(i + 1) % path.length][1] - path[i][1] * path[(i + 1) % path.length][0];
  if (area < 0) left.reverse();
  for (let guard = 0; left.length > 3 && guard < 2000; guard++) {
    let cut = -1;
    for (let i = 0; i < left.length && cut < 0; i++) {
      const [a, b, c] = [left[(i + left.length - 1) % left.length], left[i], left[(i + 1) % left.length]];
      if (cross(a, b, c) <= 1e-9) continue;
      if (!left.some((p) => p !== a && p !== b && p !== c && cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0)) cut = i;
    }
    if (cut < 0) cut = 0;
    found.push([left[(cut + left.length - 1) % left.length], left[cut], left[(cut + 1) % left.length]]);
    left.splice(cut, 1);
  }
  found.push(left);
  return found;
}

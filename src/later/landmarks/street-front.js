// Street fronts drawn window by window, for the business blocks round Pioneer Place.
//
// The facades of the kit put windows of fixed sizes on a wall. The large blocks built after
// the fire of 1889 change their windows from floor to floor and join floors under big
// arches, so here a front is divided by hand: levels are the heights of the floors, bays the
// widths side by side, and each bay has one cell per floor. Openings are real holes with
// the glass behind them, and what stands out of the wall is only there near the eye.
//
//   const f = new Front(kit, a, b, { levels: [0, 5, 9], skin: "brick/brick", stone: "ashlar/sandstone" })
//   f.bays([[1, [shop(), wins(3)]], [0.3, [pier(), pier()]], …])   shares of the width, then the cells from below
//                  flush: true puts small windows on the wall instead of into it, for very long fronts
//   f.x            the edges of the bays, in metres from a
//   f.p(x, y, out) a point on the front
//
// Cells: wins(n, { w, h, sill, head, … }), shop({ … }), entry({ … }), blank(skin), and
// span(floors, cell) for one that reaches over several floors.
// Heads are 0 flat, 1 a segment, 2 round.
import { grow } from "../build.js";

export const wins = (n, o = {}) => ({ n, w: 1.05, h: 2.3, sill: 0.75, head: 0, up: 2, ...o });
export const blank = (skin) => ({ n: 0, skin });
export const pier = blank;
export const shop = (o = {}) => ({ shop: true, n: 1, sill: 0, head: 0, ...o });
export const entry = (o = {}) => ({ entry: true, n: 1, sill: 0, head: 2, w: 2.4, h: 3.8, ...o });
export const span = (floors, cell) => ({ ...cell, floors });

const plain = (skin) => "plain/" + skin.split("/").at(-1);
// The arc over an opening, from left to right, as kit.arch draws it.
function arc(x, y, w, h, head, n) {
  const half = w / 2, R = head === 1 ? (half * 1.0676) / 0.52 : half, turn = Math.asin(Math.min(1, half / R)), mid = y + h - R;
  return Array.from({ length: n + 1 }, (_, i) => {
    const g = -turn + (2 * turn * i) / n;
    return [x + R * Math.sin(g), mid + R * Math.cos(g)];
  });
}

export class Front {
  constructor(kit, a, b, { levels, skin = "brick/brick", stone = "ashlar/sandstone", wood = "brown", lit = 0.22, foot = stone, high, deep = 0.24, flush = false }) {
    Object.assign(this, { kit, a, b, levels, wallSkin: skin, stone, wood, lit, footSkin: foot, deep, flush });
    this.l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    this.high = high ?? levels.at(-1);
    this.p = kit.onWall(a, b);
    // The wall goes on below the floor, down to the street.
    if (levels[0] === 0) kit.wall(a, b, 0.01, kit.facade({ on: foot.split("/")[0], paint: foot.split("/")[1], foot: "wall" }), { relief: false });
  }
  at(x, out = 0) {
    return this.p(x, 0, out).slice(0, 2);
  }
  // A polygon in the wall. The stones or bricks run on from one to the next.
  poly(points, skin = this.wallSkin, out = 0) {
    const { kit } = this;
    if (!kit.on) return;
    const k = kit.skin(skin);
    let first = -1;
    for (const [x, y] of points) {
      const i = kit.vertex(...this.p(x, y, out), x, y, this.l, this.high, k);
      if (first < 0) first = i;
    }
    kit.fan(first, points.length);
  }
  rect(x0, x1, y0, y1, skin, out) {
    if (x1 - x0 > 0.005 && y1 - y0 > 0.005) this.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], skin, out);
  }
  bar(x0, x1, y0, y1, out, skin = this.stone, o) {
    this.kit.bar(this.p, x0, x1, y0, y1, out, skin, o);
  }
  // A pane or a glazed screen behind the wall. across and up count the panes.
  glass(x, y, w, h, { head = 0, across = 1, up = 2, out = -this.deep, wood = this.wood, lit = this.lit, arcs = 6 } = {}) {
    const f = this.kit.facade({ on: "glass", trim: wood, bays: across, storeys: up, lit });
    const top = head ? arc(w / 2, 0, w, h, head, arcs).reverse() : undefined;
    this.kit.wall(this.at(x - w / 2, out), this.at(x + w / 2, out), h, f, { from: y, foot: 0, relief: false, top });
  }
  // An opening with its sides, and what stands in it.
  hole(x, y, w, h, o, skin) {
    const { kit, p } = this, deep = o.deep ?? this.deep, arcs = o.arcs ?? (w > 1.5 ? 8 : 4), l = x - w / 2, r = x + w / 2, side = o.jamb ?? skin;
    const line = o.head ? arc(x, y, w, h, o.head, arcs) : [[l, y + h], [r, y + h]], s = line[0][1];
    kit.quad(p(l, y, 0), p(l, y, -deep), p(l, s, -deep), p(l, s, 0), side);
    kit.quad(p(r, y, -deep), p(r, y, 0), p(r, s, 0), p(r, s, -deep), side);
    if (y > 0.05) kit.quad(p(l, y, 0), p(r, y, 0), p(r, y, -deep), p(l, y, -deep), plain(this.stone));
    for (let i = 1; i < line.length; i++) kit.quad(p(...line[i - 1], -deep), p(...line[i], -deep), p(...line[i], 0), p(...line[i - 1], 0), side);
    return line;
  }
  bays(list) {
    const sum = list.reduce((s, [w]) => s + w, 0);
    let x = 0;
    this.x = [0];
    for (const [share, cells] of list) {
      const x1 = x + (share * this.l) / sum;
      let k = 0;
      for (const c of cells) {
        const n = c?.floors ?? 1;
        if (c) this.cell(x, x1, this.levels[k], this.levels[k + n], c);
        k += n;
      }
      this.x.push((x = x1));
    }
    return this;
  }
  cell(x0, x1, y0, y1, c) {
    const { kit, p } = this, skin = c.skin ?? this.wallSkin, wide = x1 - x0;
    if (!c.n) return this.rect(x0, x1, y0, y1, skin);
    const w = Math.min(c.shop ? (c.w ?? wide - 0.5) : c.w, wide / c.n - 0.12), y = y0 + c.sill, h = Math.min(c.h ?? y1 - y0 - 0.75, y1 - y - 0.12);
    const pitch = c.pitch ?? wide / c.n, at = Array.from({ length: c.n }, (_, i) => (x0 + x1) / 2 + (i - (c.n - 1) / 2) * pitch);
    if (this.flush && !c.shop && !c.entry && !c.panels) {
      this.rect(x0, x1, y0, y1, skin);
      for (const x of at) this.glass(x, y, w, h, { head: c.head, across: c.across, up: c.up, wood: c.wood, arcs: w > 1.3 ? 6 : 4, out: 0.03 });
      kit.fine(() => {
        for (const x of at) for (const s of [-1, 1]) this.bar(...(s < 0 ? [x - w / 2 - 0.13, x - w / 2] : [x + w / 2, x + w / 2 + 0.13]), y, y + h - (c.head === 2 ? w / 2 : c.head ? 0.13 * w : 0), 0.15, skin, { top: false, under: false });
      });
      return this.trims(at, x0, x1, y, w, h, pitch, c);
    }
    let left = x0;
    for (const x of at) {
      const l = x - w / 2, r = x + w / 2, line = this.hole(x, y, w, h, c, skin);
      this.rect(left, l, y0, y1, skin);
      this.rect(l, r, y0, y, skin);
      if (c.head) {
        for (let i = 1; i < line.length; i++) this.poly([line[i - 1], line[i], [line[i][0], y1], [line[i - 1][0], y1]], skin);
      } else this.rect(l, r, y + h, y1, skin);
      if (c.shop) this.shopFront(x, y, w, h, c);
      else if (c.entry) this.doorway(x, y, w, h, c);
      else this.glass(x, y, w, h, { head: c.head, across: c.across, up: c.up, wood: c.wood, arcs: w > 1.5 ? 8 : 4, out: -(c.deep ?? this.deep) });
      // Panels between the floors under one arch, and posts between its windows.
      for (const [f0, f1, s] of c.panels ?? []) this.kit.bar((u, v, o) => p(u, v, o - (c.deep ?? this.deep)), l, r, y + f0, y + f1, 0.18, s ?? skin, { ends: false });
      if (c.posts) kit.fine(() => {
        for (let i = 1; i < c.posts; i++) kit.bar((u, v, o) => p(u, v, o - (c.deep ?? this.deep)), l + (i * w) / c.posts - 0.08, l + (i * w) / c.posts + 0.08, y, y + h - (c.head === 2 ? w / 2 : 0.1), 0.14, c.postSkin ?? "plain/" + this.wood, { top: false, under: false });
      });
      left = r;
    }
    this.rect(left, x1, y0, y1, skin);
    this.trims(at, x0, x1, y, w, h, pitch, c);
  }
  // The sills, lintels, arches and small columns.
  trims(at, x0, x1, y, w, h, pitch, c) {
    const { kit } = this;
    kit.fine(() => {
      const stone = c.stone ?? this.stone, flat = plain(stone);
      if (c.course) this.bar(x0, x1, y - 0.18, y, 0.1, flat, { ends: false });
      else if (!c.shop && !c.entry && c.ledge !== false) for (const x of at) this.bar(x - w / 2 - 0.1, x + w / 2 + 0.1, y - 0.16, y, 0.1, flat);
      if (c.lintel) {
        if (c.lintel === "long") this.bar(at[0] - w / 2 - 0.15, at.at(-1) + w / 2 + 0.15, y + h, y + h + 0.36, 0.07, stone);
        else for (const x of at) this.bar(x - w / 2 - 0.15, x + w / 2 + 0.15, y + h, y + h + 0.34, 0.07, stone);
      }
      if (c.ring && c.head) for (const x of at) kit.arch(this.a, this.b, { at: x, foot: y, wide: w, high: h, thick: c.ring, out: c.ringOut ?? 0.09, skin: c.ringSkin ?? stone, sides: w > 2 ? 12 : 8, head: c.head });
      if (c.label && c.head) for (const x of at) kit.arch(this.a, this.b, { at: x, foot: y, wide: w + 2 * (c.ring ?? 0), high: h + (c.ring ?? 0), thick: 0.12, out: (c.ringOut ?? 0.09) + 0.08, skin: c.labelSkin ?? flat, sides: w > 2 ? 12 : 8, head: c.head });
      if (c.columns) {
        const spring = c.head === 2 ? y + h - w / 2 : y + h, r = Math.min(0.15, (pitch - w) * 0.36);
        const places = [...at.slice(1).map((x) => x - pitch / 2), ...(c.columns === "all" ? [at[0] - w / 2 - r - 0.05, at.at(-1) + w / 2 + r + 0.05] : [])];
        for (const x of places) this.column(x, y, spring, r, 0.02, c.columnSkin ?? flat);
      }
    });
  }
  // A small column with foot and capital, standing before the wall.
  column(x, y0, y1, r, out = 0.05, skin = plain(this.stone), sides = 8) {
    const q = this.at(x, out + r);
    this.kit.cylinder(q, y0 + 0.14, y1 - 0.2, r, r * 0.92, { sides, skin, cap: false });
    this.bar(x - r * 1.35, x + r * 1.35, y0, y0 + 0.14, out + r * 2.2, skin);
    this.bar(x - r * 1.45, x + r * 1.45, y1 - 0.2, y1, out + r * 2.4, skin);
  }
  // Plate glass over a stall board, a row of small lights above it, a door set back.
  shopFront(x, y, w, h, c) {
    const { kit } = this, deep = c.deep ?? this.deep, l = x - w / 2, paint = c.wood ?? this.wood, wood = "plain/" + paint, up = Math.min(h - 0.9, 2.75);
    const door = c.door === undefined ? 0.5 : c.door, dw = 1.5, q = (u, v, o) => this.p(u, v, o - deep);
    const dx = l + dw / 2 + 0.1 + door * (w - dw - 0.2), closed = c.door === null || w < 2.6;
    const pane = (u0, u1, y0, y1, across, back = 0, rows = 1) => u1 - u0 > 0.2 && this.glass((u0 + u1) / 2, y0, u1 - u0, y1 - y0, { across, up: rows, out: -deep - back, wood: paint, lit: c.lit ?? 0.55 });
    pane(l, l + w, y + up + 0.12, y + h, Math.max(2, Math.round(w / 0.6)));
    if (closed) pane(l, l + w, y + 0.5, y + up, Math.max(1, Math.round(w / 1.6)));
    else {
      pane(l, dx - dw / 2, y + 0.5, y + up, Math.max(1, Math.round((dx - dw / 2 - l) / 1.7)));
      pane(dx + dw / 2, l + w, y + 0.5, y + up, Math.max(1, Math.round((l + w - dx - dw / 2) / 1.7)));
      pane(dx - dw / 2, dx + dw / 2, y + 0.02, y + up, 2, 0.75, 1);
      for (const s of [-1, 1]) {
        const e = dx + (s * dw) / 2, f = [q(e, y, 0), q(e, y, -0.75), q(e, y + up, -0.75), q(e, y + up, 0)];
        kit.quad(...(s < 0 ? f : [f[1], f[0], f[3], f[2]]), wood);
      }
      kit.quad(q(dx - dw / 2, y + 0.02, 0), q(dx + dw / 2, y + 0.02, 0), q(dx + dw / 2, y + 0.02, -0.75), q(dx - dw / 2, y + 0.02, -0.75), "deck/plank");
      kit.quad(q(dx - dw / 2, y + up, -0.75), q(dx + dw / 2, y + up, -0.75), q(dx + dw / 2, y + up, 0), q(dx - dw / 2, y + up, 0), wood);
    }
    for (const [u0, u1] of closed ? [[l, l + w]] : [[l, dx - dw / 2], [dx + dw / 2, l + w]]) if (u1 - u0 > 0.1) kit.bar(q, u0, u1, y - 0.02, y + 0.5, 0.06, wood);
    kit.bar(q, l, l + w, y + up, y + up + 0.14, 0.08, wood, { ends: false });
    kit.fine(() => {
      if (!closed) {
        // The two leaves of the door.
        for (const s of [-1, 1]) kit.bar(q, dx + (s < 0 ? -dw / 2 : 0.02), dx + (s < 0 ? -0.02 : dw / 2), y + 0.02, y + 0.85, -0.7, wood, { ends: false });
        for (const s of [-1, 1]) kit.bar(q, dx + (s * dw) / 2 - 0.06, dx + (s * dw) / 2 + 0.06, y, y + up, 0.06, wood, { top: false, under: false });
      }
      if (c.sign) kit.letters(c.sign, this.at(l + 0.05), this.at(l + w - 0.05), y + h + 0.05, c.signHigh ?? 0.5, { ink: c.ink ?? "gold", board: c.board ?? "black", out: 0.06, font: 1 });
    });
  }
  // A deep porch with double doors under a glazed head.
  doorway(x, y, w, h, c) {
    const { kit } = this, back = c.back ?? 1.2, deep = c.deep ?? this.deep, l = x - w / 2, r = x + w / 2, spring = c.head === 2 ? h - w / 2 : c.head ? h - 0.13 * w : h, q = (u, v, o) => this.p(u, v, o - deep);
    const line = c.head ? arc(x, y, w, h, c.head, w > 1.5 ? 8 : 4) : [[l, y + h], [r, y + h]], skin = c.inside ?? plain(this.stone), dh = Math.min(2.7, spring - 0.1);
    for (const [e, s] of [[l, 1], [r, -1]]) {
      const f = [q(e, y, 0), q(e, y, -back), q(e, y + spring, -back), q(e, y + spring, 0)];
      kit.quad(...(s > 0 ? f : [f[1], f[0], f[3], f[2]]), skin);
    }
    for (let i = 1; i < line.length; i++) kit.quad(q(...line[i - 1], -back), q(...line[i], -back), q(...line[i], 0), q(...line[i - 1], 0), skin);
    kit.quad(q(l, y + 0.01, 0), q(r, y + 0.01, 0), q(r, y + 0.01, -back), q(l, y + 0.01, -back), plain(this.stone));
    this.glass(x, y, w, h, { head: c.head, across: w > 1.9 ? 4 : 2, up: 1, out: -deep - back, lit: 0.8, arcs: w > 1.5 ? 8 : 4 });
    const wood = "plain/" + (c.wood ?? this.wood), d = (u, v, o) => q(u, v, o - back);
    kit.bar(d, l, r, y + dh, y + dh + 0.16, 0.12, wood, { ends: false });
    kit.fine(() => {
      const n = w > 1.9 ? 4 : 2;
      for (let i = 0; i < n; i++) kit.bar(d, l + (i * w) / n + 0.03, l + ((i + 1) * w) / n - 0.03, y, y + 0.9, 0.07, wood);
      for (let i = 0; i <= n; i++) kit.bar(d, l + (i * w) / n - 0.06, l + (i * w) / n + 0.06, y, y + dh, 0.1, wood, { top: false, under: false });
    });
  }
  // A canvas over the windows of a shop, let down.
  awning(x0, x1, z = 3.6, reach = 1.9, skin = "canvas/canvas") {
    const { kit, p } = this;
    kit.fine(() => {
      const low = z - reach * 0.5;
      kit.quad(p(x0, low, reach), p(x1, low, reach), p(x1, z, 0.08), p(x0, z, 0.08), skin);
      kit.quad(p(x1, low, reach), p(x0, low, reach), p(x0, z - 0.02, 0.08), p(x1, z - 0.02, 0.08), skin);
      kit.quad(p(x0, low - 0.25, reach), p(x1, low - 0.25, reach), p(x1, low, reach), p(x0, low, reach), skin);
      kit.quad(p(x1, low - 0.25, reach), p(x0, low - 0.25, reach), p(x0, low, reach), p(x1, low, reach), skin);
      for (const x of [x0, x1]) kit.beam(p(x, low, 0.05), p(x, low, reach), 0.03, 0.03, "plain/iron", { ends: false });
    });
  }
  // A course along the whole front.
  course(y0, y1, out = 0.12, skin = this.stone) {
    this.bar(0, this.l, y0, y1, out, skin);
  }
  // A strip of masonry standing out from the wall, with courses of capital and foot.
  pilaster(x0, x1, y0, y1, out = 0.15, skin = this.wallSkin, { cap = 0.3, foot = 0.3, stone = this.stone } = {}) {
    this.bar(x0, x1, y0, y1, out, skin, { under: false });
    if (cap) this.kit.fine(() => this.bar(x0 - 0.05, x1 + 0.05, y1 - cap, y1, out + 0.08, plain(stone)));
    if (foot) this.kit.fine(() => this.bar(x0 - 0.05, x1 + 0.05, y0, y0 + foot, out + 0.07, plain(stone)));
  }
  // A row of small blocks, for the friezes of moulded brick.
  row(x0, x1, y, size, out, skin = this.wallSkin, { every = size * 2, high = size } = {}) {
    const n = Math.max(1, Math.round((x1 - x0) / every)), c = (x1 - x0) / n;
    for (let i = 0; i < n; i++) this.bar(x0 + (i + 0.5) * c - size / 2, x0 + (i + 0.5) * c + size / 2, y, y + high, out, skin, { top: false });
  }
  // A row of blind arches.
  arcade(x0, x1, y, high, out, skin = this.wallSkin, every = 0.8) {
    const n = Math.max(1, Math.round((x1 - x0) / every)), c = (x1 - x0) / n;
    for (let i = 0; i < n; i++) this.kit.arch(this.a, this.b, { at: x0 + (i + 0.5) * c, foot: y, wide: c * 0.68, high, thick: c * 0.16, out, skin, sides: 5, head: 2 });
  }
}

// A stone ball on a small foot.
export function ball(kit, at, z, r = 0.4, skin = "plain/sandstone") {
  kit.lathe(at, [[r * 0.75, z], [r * 0.75, z + r * 0.35], [r * 0.45, z + r * 0.5], [r * 0.72, z + r * 0.85], [r, z + r * 1.45], [r * 0.88, z + r * 2], [r * 0.5, z + r * 2.4], [0, z + r * 2.5]], { sides: 10, skin });
}
// Plain walls at the back and to the neighbours, with the low arched windows of the time.
export function rear(kit, a, b, high, { paint = "brick", storeys = 4, first = 4.6, bays, lit = 0.2, on = "brick", cap = 0.6 } = {}) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  kit.wall(a, b, high, kit.facade({ on, paint, trim: paint, window: "brick", storeys, first, bays: bays ?? Math.max(1, Math.round(l / 3.6)), lit, foot: "stone" }), { top: cap ? [[l, high + cap], [0, high + cap]] : undefined });
}
// The roof behind its parapet: tar, skylights, a hut over the stairs.
export function roofOver(kit, ring, z, { skin = "tarroof/tar", wall = "brick/brick", parapet = 0.7, thick = 0.35, lights = [], huts = [], chimneys = [] } = {}) {
  kit.flat(ring, z, skin);
  const inner = grow(ring, -thick), n = ring.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    kit.quad([...inner[j], z], [...inner[i], z], [...inner[i], z + parapet], [...inner[j], z + parapet], wall);
    kit.quad([...ring[i], z + parapet], [...ring[j], z + parapet], [...inner[j], z + parapet], [...inner[i], z + parapet], plain(wall));
  }
  for (const [u, v, w, d] of lights) {
    kit.box([u - w / 2, v - d / 2, z], [u + w / 2, v + d / 2, z + 0.7], "tinroof/tin", { top: false });
    kit.gable([u - w / 2, v - d / 2, u + w / 2, v + d / 2], z + 0.7, 0.9, { along: d > w ? "v" : "u", over: 0.08, skin: "glass/slate", trim: "tin" });
  }
  for (const [u, v, w, d, h = 2.4] of huts) kit.box([u - w / 2, v - d / 2, z], [u + w / 2, v + d / 2, z + h], "tinroof/tin");
  for (const [u, v, h = 2, w = 0.6, d = 1.1] of chimneys) kit.chimney([u, v], z, z + h, { wide: w, deep: d });
}
// The corners of the plan, from the first of the front on, whether the record is a rectangle or an outline.
export function ringOf(q) {
  const u = q.w / 2, v = q.d / 2;
  return q.ring ?? [[-u, -v], [u, -v], [u, v], [-u, v]];
}
// The point at a share of the way, or at metres from the first when the last is true.
export const along = (a, b, s, metres) => {
  const l = metres ? s / Math.hypot(b[0] - a[0], b[1] - a[1]) : s;
  return [a[0] + (b[0] - a[0]) * l, a[1] + (b[1] - a[1]) * l];
};
// The points of an arc round m, from angle g to h in degrees, for corners and oriels.
export const bow = (m, r, g, h, n) => Array.from({ length: n + 1 }, (_, i) => {
  const w = ((g + ((h - g) * i) / n) * Math.PI) / 180;
  return [m[0] + r * Math.cos(w), m[1] + r * Math.sin(w)];
});

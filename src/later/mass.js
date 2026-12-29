// A building of several blocks that meet: which walls are hidden by which block, how the
// roofs run into each other, and the porches along them. Adds body, block, veranda and
// bay to the kit.
//
// A mass is {at: [u, v], size: [w, d], high, storeys, first, roof, ridge, rise, …}. high
// is the wall from the floor to the eave. roof is one of gable, hip, flat, mansard, lean,
// cross, pyramid, monitor, sawtooth, barrel, cone, none. ridge is "in" (gable to the
// front) or "across", else it follows the longer side. Also over (eaves), skin (roofing),
// trim, parapet (metres above a flat roof), up (for a lean roof the side where it is
// high), flush (a side without an overhang), deck (share of a hip that is cut off flat), verge ("fringe" for a carved one),
// clip (metres cut off the tops of the gables, where the roof slopes back).
import { Kit, corners } from "./build.js";

export const SIDES = ["front", "right", "back", "left"];
const NEXT = { front: "back", back: "front", left: "right", right: "left" };

export function mass(m) {
  const [u, v] = m.at ?? [0, 0], [w, d] = m.size;
  return { roof: "gable", storeys: 1, over: 0.38, skin: "roof/shingle", trim: "white", rise: Math.min(w, d) * 0.4, ...m, ridge: m.ridge ?? (d >= w ? "in" : "across"), l: u - w / 2, r: u + w / 2, f: v - d / 2, b: v + d / 2 };
}
const edge = (m, side) => ({
  front: [[m.l, m.f], [m.r, m.f]],
  right: [[m.r, m.f], [m.r, m.b]],
  back: [[m.r, m.b], [m.l, m.b]],
  left: [[m.l, m.b], [m.l, m.f]],
})[side];

// Height of the roof over a place, and the wall below its edge.
export function roofAt(m, u, v) {
  const w = m.r - m.l, d = m.b - m.f, x = (u - m.l) / w, y = (v - m.f) / d;
  const across = 1 - Math.abs(2 * x - 1), along = 1 - Math.abs(2 * y - 1);
  switch (m.roof) {
    case "gable": case "monitor": {
      const up = m.rise * Math.max(0, m.ridge === "in" ? across : along);
      if (!m.clip) return m.high + up;
      const run = m.ridge === "in" ? Math.min(v - m.f, m.b - v) : Math.min(u - m.l, m.r - u), pitch = m.rise / ((m.ridge === "in" ? w : d) / 2);
      return m.high + Math.min(up, m.rise - m.clip + Math.max(0, run) * pitch);
    }
    case "cross": return m.high + m.rise * Math.max(0, across, along);
    case "hip": case "pyramid": {
      const half = Math.min(w, d) / 2, e = Math.min(u - m.l, m.r - u, v - m.f, m.b - v);
      return m.high + m.rise * Math.max(0, Math.min(1 - (m.deck ?? 0), e / half));
    }
    case "lean": return m.high + m.rise * Math.max(0, Math.min(1, { back: y, front: 1 - y, right: x, left: 1 - x }[m.up ?? "back"]));
    case "barrel": return m.high + m.rise * Math.sqrt(Math.max(0, 1 - (1 - (m.ridge === "in" ? across : along)) ** 2));
    case "mansard": return m.high + m.rise;
    default: return m.high + (m.parapet ?? 0);
  }
}
// The upper line of one wall, as [x, y] from left to right for somebody who faces it.
function crest(m, side, wide) {
  const end = m.ridge === "in" ? ["front", "back"] : ["left", "right"], par = m.parapet ?? 0;
  if (m.roof === "gable" && m.clip && end.includes(side)) {
    const part = m.clip / m.rise, top = m.high + m.rise - m.clip;
    return [[0, m.high], [(wide / 2) * (1 - part), top], [(wide / 2) * (1 + part), top], [wide, m.high]];
  }
  if ((m.roof === "gable" || m.roof === "monitor") && end.includes(side) || m.roof === "cross")
    return [[0, m.high], [wide / 2, m.high + m.rise], [wide, m.high]];
  if (m.roof === "barrel" && end.includes(side))
    return Array.from({ length: 9 }, (_, i) => [(wide * (1 - Math.cos((i * Math.PI) / 8))) / 2, m.high + m.rise * Math.sin((i * Math.PI) / 8)]);
  if (m.roof === "sawtooth" && end.includes(side)) {
    const n = Math.max(1, Math.round(wide / 7)), line = [];
    for (let i = 0; i < n; i++) line.push([(i * wide) / n, m.high], [(i * wide) / n + 0.05, m.high + m.rise]);
    return [...line, [wide, m.high]];
  }
  if (m.roof === "lean") {
    const up = m.up ?? "back";
    if (side === up) return [[0, m.high + m.rise], [wide, m.high + m.rise]];
    if (side === NEXT[up]) return [[0, m.high], [wide, m.high]];
    // Which end of this wall touches the high side.
    const right = SIDES[(SIDES.indexOf(side) + 1) % 4] === up;
    return [[0, m.high + (right ? 0 : m.rise)], [wide, m.high + (right ? m.rise : 0)]];
  }
  return [[0, m.high + par], [wide, m.high + par]];
}
const level = (line, x) => {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1], [c, d] = line[i];
    if (x <= c + 1e-6) return b + ((d - b) * (x - a)) / Math.max(1e-6, c - a);
  }
  return line.at(-1)[1];
};

// The walls that show, each a stretch of one side of one mass. base is the height where
// it comes out of the roof of a lower neighbour, 0 at the ground.
export function stretches(masses) {
  const found = [];
  for (const m of masses) {
    for (const side of SIDES) {
      const [a, b] = edge(m, side), wide = Math.hypot(b[0] - a[0], b[1] - a[1]), line = crest(m, side, wide);
      const flat = side === "front" || side === "back", at = side === "front" ? m.f - 0.12 : side === "back" ? m.b + 0.12 : side === "right" ? m.r + 0.12 : m.l - 0.12;
      const covers = [];
      for (const o of masses) {
        if (o === m) continue;
        const [lo, hi, s, e] = flat ? [o.f, o.b, o.l, o.r] : [o.l, o.r, o.f, o.b];
        if (at < lo - 0.25 || at > hi + 0.25) continue;
        let x0 = side === "front" ? s - m.l : side === "back" ? m.r - e : side === "right" ? s - m.f : m.b - e;
        let x1 = side === "front" ? e - m.l : side === "back" ? m.r - s : side === "right" ? e - m.f : m.b - s;
        x0 = Math.max(0, x0 < 0.3 ? 0 : x0);
        x1 = Math.min(wide, x1 > wide - 0.3 ? wide : x1);
        if (x1 - x0 > 0.05) covers.push([x0, x1, o.high]);
      }
      const cuts = [0, wide, ...covers.flatMap(([p, q]) => [p, q])].sort((p, q) => p - q);
      let last = null;
      for (let i = 1; i < cuts.length; i++) {
        const [p, q] = [cuts[i - 1], cuts[i]];
        if (q - p < 0.05) continue;
        const mid = (p + q) / 2, base = Math.max(0, ...covers.filter(([x, y]) => mid > x && mid < y).map((c) => c[2]));
        if (last && last.base === base && Math.abs(last.x1 - p) < 0.06) last.x1 = q;
        else found.push((last = { mass: m, side, x0: p, x1: q, base, wide, line, a, b }));
      }
    }
  }
  return found.filter((s) => Math.max(...s.line.map((p) => p[1])) > s.base + 0.1);
}

function wallOf(kit, s, f) {
  const { a, b, x0, x1, base, wide, line, mass: m } = s;
  const at = (x) => [a[0] + ((b[0] - a[0]) * x) / wide, a[1] + ((b[1] - a[1]) * x) / wide];
  const high = m.high, y = (x) => level(line, x);
  // From the right end back to the left, never below the base.
  const top = [[x1 - x0, y(x1)]];
  for (let i = line.length - 1; i >= 0; i--) if (line[i][0] > x0 + 0.03 && line[i][0] < x1 - 0.03) top.push([line[i][0] - x0, line[i][1]]);
  top.push([0, y(x0)]);
  if (base > 0 && top.every((p) => p[1] <= base + 0.05)) return;
  const whole = x0 === 0 && x1 === wide;
  const gable = whole && (line.length === 3 || (m.roof === "gable" && m.clip && line.length === 4)) ? line[1][1] - high : 0;
  if (!whole && f.attic) f = { ...f, attic: 0 };
  if (base > 0) {
    const n = f.storeys, each = n > 1 ? (high - f.first) / (n - 1) : high;
    let skip = 0;
    for (let k = 0; k < n; k++) if ((k ? f.first + (k - 1) * each : 0) + 0.6 < base) skip++;
    f = { ...f, ground: "blank", door: skip, porch: false };
    kit.wall(at(x0), at(x1), high, f, { foot: base, top: top.map(([x, z]) => [x, Math.max(z, base)]), relief: false });
    kit.fine(() => kit.relief(at(x0), at(x1), x1 - x0, high, { ...f, belts: false, corners: false }, { from: 0, gable }));
  } else kit.wall(at(x0), at(x1), high, f, { top, gable });
}

function roofOf(kit, m, masses, alone) {
  const rect = [m.l, m.f, m.r, m.b], { high: z, rise, over, skin, trim } = m;
  const touching = (side) => {
    if (alone) return null;
    const mid = { front: [(m.l + m.r) / 2, m.f - 0.3], back: [(m.l + m.r) / 2, m.b + 0.3], left: [m.l - 0.3, (m.f + m.b) / 2], right: [m.r + 0.3, (m.f + m.b) / 2] }[side];
    return masses.find((o) => o !== m && mid[0] > o.l && mid[0] < o.r && mid[1] > o.f && mid[1] < o.b && o.high + (o.roof === "flat" ? (o.parapet ?? 0) : o.rise) > z + 0.05);
  };
  const run = m.ridge === "in", along = run ? "v" : "u";
  if (m.roof === "gable" || m.roof === "monitor") {
    const ends = [];
    for (const side of run ? ["front", "back"] : ["left", "right"]) {
      const o = touching(side);
      if (!o) {
        ends.push(m.flush === side ? 0 : over);
        continue;
      }
      // Run the ridge on until the other roof closes over it.
      let e = 0;
      const far = run ? (side === "front" ? m.f - o.f : o.b - m.b) : side === "left" ? m.l - o.l : o.r - m.r;
      const at = (x) => (run ? [(m.l + m.r) / 2, side === "front" ? m.f - x : m.b + x] : [side === "left" ? m.l - x : m.r + x, (m.f + m.b) / 2]);
      while (e < far && o.roof !== "flat" && roofAt(o, ...at(e + 0.02)) < z + rise - 0.02) e += 0.2;
      // One that never does so is lower all along, so this roof ends at its own wall.
      ends.push(e < far ? e : m.flush === side ? 0 : over);
    }
    kit.gable(rect, z, rise, { along, over, ends, skin, trim, verge: m.clip ? undefined : m.verge, clip: m.clip });
    if (m.roof === "monitor") {
      // A strip along the ridge is raised on a row of windows.
      const w = run ? m.r - m.l : m.b - m.f, share = 0.3, lift = z + rise * (1 - share), h = Math.max(1.2, rise * 0.5) + rise * share;
      const [cu, cv] = [(m.l + m.r) / 2, (m.f + m.b) / 2], half = (w * share) / 2, up = (half * rise) / (w / 2);
      const inner = run ? [cu - half, m.f + 1.2, cu + half, m.b - 1.2] : [m.l + 1.2, cv - half, m.r - 1.2, cv + half];
      const long = run ? inner[3] - inner[1] : inner[2] - inner[0];
      const pane = kit.facade({ on: "boards", paint: "weathered", ...m.lantern, trim, bays: Math.max(1, Math.round(long / 2.6)), window: "barn", lit: 0.1 });
      const blind = { ...pane, bays: 0 }, q = corners(inner);
      q.forEach((p, i) => {
        const side = run ? i % 2 : !(i % 2);
        kit.wall(p, q[(i + 1) % 4], h, side ? pane : blind, { from: lift, foot: -0.4, gable: side ? 0 : up, relief: false });
      });
      kit.gable(inner, lift + h, up, { along, over: 0.3, skin, trim });
    }
  } else if (m.roof === "cross") {
    kit.gable(rect, z, rise, { along: "v", over, skin, trim, verge: m.verge });
    kit.gable(rect, z, rise, { along: "u", over, skin, trim, verge: m.verge });
  } else if (m.roof === "hip" || m.roof === "pyramid") {
    const r = [...rect], half = Math.min(m.r - m.l, m.b - m.f) / 2, pitch = rise / half;
    if (masses[0] !== m) ["left", "front", "right", "back"].forEach((side, i) => {
      const o = touching(side);
      if (o) r[i] += (i < 2 ? -1 : 1) * Math.max(0, Math.min(half, side === "front" ? m.f - o.f : side === "back" ? o.b - m.b : side === "left" ? m.l - o.l : o.r - m.r));
    });
    if (m.flush === "front") r[1] += over;
    // Keep the pitch when the hip has been drawn on into its neighbour.
    kit.hip(r, z, (pitch * Math.min(r[2] - r[0], r[3] - r[1])) / 2, { over, skin, trim, deck: m.deck });
  } else if (m.roof === "mansard") kit.mansard(rect, z, rise, { inset: Math.min(1, rise * 0.32), over, skin: skin === "roof/shingle" ? "slateroof/slateroof" : skin, trim, rise: 0.35 });
  else if (m.roof === "lean") kit.lean(rect, z, z + rise, { up: m.up ?? "back", over, skin, trim });
  else if (m.roof === "barrel") kit.barrel(rect, z, rise, { along, skin: skin === "roof/shingle" ? "tinroof/tin" : skin });
  else if (m.roof === "sawtooth") {
    const w = run ? m.r - m.l : m.b - m.f, n = Math.max(1, Math.round(w / 7)), each = w / n;
    const glass = kit.facade({ on: "boards", paint: "weathered", trim, bays: Math.max(1, Math.round((run ? m.b - m.f : m.r - m.l) / 2.6)), window: "barn", lit: 0.2 });
    for (let i = 0; i < n; i++) {
      const [s, e] = [i * each, (i + 1) * each];
      if (run) {
        kit.plane([[m.l + e, m.f, z], [m.l + e, m.b, z], [m.l + s, m.b, z + rise], [m.l + s, m.f, z + rise]], skin);
        kit.wall([m.l + s + 0.02, m.b], [m.l + s + 0.02, m.f], rise, glass, { from: z, foot: 0, relief: false });
      } else {
        kit.plane([[m.l, m.b - e, z], [m.r, m.b - e, z], [m.r, m.b - s, z + rise], [m.l, m.b - s, z + rise]], skin);
        kit.wall([m.r, m.b - s - 0.02], [m.l, m.b - s - 0.02], rise, glass, { from: z, foot: 0, relief: false });
      }
    }
  } else if (m.roof === "cone") {
    kit.spire([(m.l + m.r) / 2, (m.f + m.b) / 2], Math.min(m.r - m.l, m.b - m.f) / 2, z, rise, { sides: 12, skin, trim, over });
  } else {
    const par = m.parapet ?? 0;
    kit.quad([m.l, m.f, z + 0.02], [m.r, m.f, z + 0.02], [m.r, m.b, z + 0.02], [m.l, m.b, z + 0.02], skin === "roof/shingle" ? "tarroof/tar" : skin);
    if (!par) kit.eaves(corners(rect), z + 0.12, { trim, deep: 0.3, over: 0 });
    else kit.fine(() => kit.band(corners(rect), z + par - 0.02, z + par + 0.1, 0.07, "plain/" + trim));
  }
}

Object.assign(Kit.prototype, {
  // Several blocks. facade is one for all walls, or dress(stretch) gives one for each:
  // {mass, side, base, long, main}. main marks the widest front of the first mass.
  body(list, { facade, dress = () => facade, roofs = true } = {}) {
    const masses = list.map((m) => (m.l === undefined ? mass(m) : m)), parts = stretches(masses);
    let main = null;
    for (const s of parts) {
      s.long = s.x1 - s.x0;
      if (s.side === "front" && !s.base && s.mass === masses[0] && (!main || s.long > main.long)) main = s;
    }
    main ??= parts.find((s) => s.side === "front" && !s.base) ?? parts[0];
    if (main) main.main = true;
    for (const s of parts) {
      const f = dress(s);
      if (f) wallOf(this, s, { ...f, storeys: f.storeys ?? s.mass.storeys });
    }
    if (roofs) for (const m of masses) if (m.roof !== "none") roofOf(this, m, masses, masses.length === 1);
    return { masses, parts, main };
  },
  block({ facades = {}, facade, ...m }) {
    return this.body([m], { dress: (s) => (facades[s.side] === null ? null : facades[s.side] ?? facade) });
  },
  // A porch. open says which sides are free, steps which of them has the way down, and
  // gap the middle of that way, along u or v. deck is the height of its floor.
  veranda([l, f, r, b], { open = { front: true, left: true, right: true }, storeys = 1, eave = 2.65, each = 2.85, rise = 0.55, trim = "white", skin = "roof/shingle", style = "plain", steps = "front", gap, foot = "lattice", rails = true, floor = "deck/plank", posts, roof = true, deck = 0 } = {}) {
    const w = r - l, d = b - f, path = corners([l, f, r, b]), sides = SIDES.filter((s) => open[s]);
    if (!sides.length) return null;
    this.solid(l, f, r, b);
    const line = { front: [path[0], path[1]], right: [path[1], path[2]], back: [path[2], path[3]], left: [path[3], path[0]] };
    const skirt = this.facade({ on: "plain", paint: trim, trim, bays: 0, foot, lit: 0 });
    const lift = deck - 0.06;
    this.quad([l, f, lift], [r, f, lift], [r, b, lift], [l, b, lift], floor);
    for (const s of sides) this.wall(...line[s], 0.02, skirt, { from: lift, foot: Math.min(-0.1, Math.min(this.ground(...line[s][0]), this.ground(...line[s][1])) - 0.2 - lift) });
    // The roof leans on the walls it touches and slopes to every open side.
    const deepWay = !open.front || !open.back, wideWay = !open.left || !open.right;
    const reach = deepWay && wideWay ? Math.min(w, d) : deepWay ? d : wideWay ? w : Math.min(w, d) / 2;
    const cut = (s, whole) => (open[s] ? Math.min(reach, open[NEXT[s]] ? whole * 0.46 : whole) : 0);
    const top = deck + (storeys - 1) * each + eave;
    const o = 0.24, out = [l - (open.left ? o : 0), f - (open.front ? o : 0), r + (open.right ? o : 0), b + (open.back ? o : 0)];
    if (roof) {
      const inner = [l + cut("left", w), f + cut("front", d), r - cut("right", w), b - cut("back", d)];
      const p = corners(out), q = corners(inner), low = top + 0.02;
      SIDES.forEach((s, i) => {
        if (!open[s]) return;
        const j = (i + 1) % 4, face = [[...p[i], low], [...p[j], low], [...q[j], low + rise]];
        if (Math.hypot(q[i][0] - q[j][0], q[i][1] - q[j][1]) > 0.05) face.push([...q[i], low + rise]);
        this.plane(face, skin);
      });
      if (inner[2] - inner[0] > 0.1 && inner[3] - inner[1] > 0.1) this.flat(q, low + rise, "tinroof/tin");
    }
    for (let k = 0; k < storeys; k++) {
      const z = k === storeys - 1 ? top : deck + (k + 1) * each - 0.06;
      // The beam that the posts carry.
      for (const s of sides) this.quad([...line[s][0], z - 0.24], [...line[s][1], z - 0.24], [...line[s][1], z + 0.03], [...line[s][0], z + 0.03], "plain/" + trim);
      if (k) this.quad([l, f, deck + k * each - 0.06], [r, f, deck + k * each - 0.06], [r, b, deck + k * each - 0.06], [l, b, deck + k * each - 0.06], floor);
    }
    const way = open[steps] ? steps : sides[0];
    const [sa, sb] = line[way], sl = Math.hypot(sb[0] - sa[0], sb[1] - sa[1]), dir = [(sb[0] - sa[0]) / sl, (sb[1] - sa[1]) / sl];
    const wide = Math.min(1.7, sl - 0.3);
    let mid = gap === undefined ? sl / 2 : { front: gap - l, back: r - gap, right: gap - f, left: b - gap }[way];
    mid = Math.max(wide / 2 + 0.1, Math.min(sl - wide / 2 - 0.1, mid));
    this.fine(() => {
      if (roof) this.eaves(corners(out), top + 0.02, { trim, deep: 0.13, over: 0 });
      const turned = style === "queen" || style === "stick", thick = turned ? 0.12 : 0.13;
      for (const s of sides) {
        const [a, c] = line[s], long = Math.hypot(c[0] - a[0], c[1] - a[1]), n = posts && s === "front" ? posts - 1 : Math.max(1, Math.round(long / 2.3));
        const x = [(c[0] - a[0]) / long, (c[1] - a[1]) / long], nrm = [x[1], -x[0]];
        const spots = Array.from({ length: n + 1 }, (_, i) => Math.min(long - 0.09, Math.max(0.09, (i * long) / n)));
        if (s === way) for (let i = 1; i < n; i++) if (Math.abs(spots[i] - mid) < wide / 2) spots[i] = spots[i] < mid ? mid - wide / 2 : mid + wide / 2;
        const at = (y, q = 0) => [a[0] + x[0] * y - nrm[0] * (0.09 + q), a[1] + x[1] * y - nrm[1] * (0.09 + q)];
        for (let k = 0; k < storeys; k++) {
          const z0 = deck + k * each - 0.06, z1 = k === storeys - 1 ? top : z0 + each;
          for (const y of spots) {
            const p = at(y);
            if (turned) {
              this.post(p, z0, z0 + 0.95, thick, trim);
              this.lathe(p, [[0.045, z0 + 0.95], [0.065, z0 + 1.15], [0.04, z0 + 1.3], [0.055, z1 - 0.7], [0.065, z1 - 0.62], [0.045, z1 - 0.55]], { sides: 6, skin: trim });
              this.post(p, z1 - 0.55, z1 - 0.2, thick, trim);
            } else {
              this.post(p, z0, z1 - 0.2, thick, trim);
              this.post(p, z1 - 0.36, z1 - 0.24, thick + 0.07, trim);
              this.post(p, z0, z0 + 0.14, thick + 0.05, trim);
            }
            // Brackets under the beam.
            for (const q of [-1, 1]) {
              const far = turned ? 0.48 : 0.32, y2 = y + q * far;
              if (y2 < 0 || y2 > long) continue;
              const g = at(y + (q * thick) / 2), h = at(y2);
              if (style === "queen") {
                const m = at(y + q * far * 0.42);
                this.plane([[...g, z1 - 0.24], [...g, z1 - 0.24 - far], [...m, z1 - 0.24 - far * 0.38], [...h, z1 - 0.24]], "plain/" + trim);
              } else if (style !== "bare") this.beam([...g, z1 - 0.24 - far], [...h, z1 - 0.24], 0.06, 0.07, "plain/" + trim, { ends: false });
            }
          }
          if (turned) this.screen([...at(0, -0.02), z1 - 0.56], [...at(long, -0.02), z1 - 0.56], 0.33, style === "queen" ? "spindles" : "braces", trim);
          if (rails || k)
            for (let i = 1; i < spots.length; i++) {
              if (!k && s === way && Math.abs((spots[i - 1] + spots[i]) / 2 - mid) < wide * 0.55) continue;
              this.rail(at(spots[i - 1]), at(spots[i]), z0 + 0.02, { high: 0.82, skin: trim });
            }
        }
      }
    });
    const foot1 = [sa[0] + dir[0] * mid, sa[1] + dir[1] * mid];
    this.steps(foot1, [dir[1], -dir[0]], { wide, top: lift, skin: "plank", sides: "weathered" });
    return { way, mid: foot1 };
  },
  // A bay window. at is the middle of its foot on the wall that faces `facing`.
  bay(at, facing, { wide = 2.5, out = 0.8, from = 0, high, facade, storeys = 1, roof = "hip", rise = 0.7, skin = "roof/shingle", trim = facade.trim, foot = from ? 0 : undefined, slant = 0.62 } = {}) {
    this.at({ at, z: from, turn: { front: 0, right: 90, back: 180, left: 270 }[facing] }, () => {
      const h = wide / 2, i = h - out * slant;
      const path = [[-h, 0], [-i, -out], [i, -out], [h, 0]];
      const f = { ...facade, storeys, corners: false, belts: storeys > 1, attic: 0, ground: "same", porch: false, piers: false };
      const middle = { ...f, bays: Math.max(1, Math.round((2 * i) / 1.35)) }, flank = { ...f, bays: 1, window: facade.window === "pair" ? "sash" : facade.window };
      this.wall(path[0], path[1], high, flank, { foot });
      this.wall(path[1], path[2], high, middle, { foot });
      this.wall(path[2], path[3], high, flank, { foot });
      if (from !== 0) this.plane(path.map((p) => [...p, foot ?? 0]), "deck/" + trim);
      const o = 0.2, e = [[-h - o, 0], [-i - o * 0.6, -out - o], [i + o * 0.6, -out - o], [h + o, 0]];
      if (roof === "hip") {
        const t = [[-i * 0.8, 0], [i * 0.8, 0]];
        this.plane([[...e[0], high], [...e[1], high], [...t[0], high + rise]], skin);
        this.plane([[...e[1], high], [...e[2], high], [...t[1], high + rise], [...t[0], high + rise]], skin);
        this.plane([[...e[2], high], [...e[3], high], [...t[1], high + rise]], skin);
        this.eaves(e, high, { trim, deep: 0.16, over: 0, closed: false });
      } else if (roof === "flat") this.plane(e.map((p) => [...p, high]), "tinroof/tin");
      this.fine(() => {
        const t = "plain/" + trim;
        for (const p of path.slice(1, 3)) this.post(p, 0.02, high - 0.03, 0.13, trim);
        this.band(path, high - 0.24, high, 0.07, t, { closed: false, top: false });
        for (let k = 0; k < storeys; k++) this.band(path, (k * high) / storeys - 0.02, (k * high) / storeys + 0.16, 0.05, t, { closed: false });
      });
    });
  },
});

// Parts that the churches and mansions of this folder share: single windows with pointed,
// round or flat heads, rose windows, pinnacles, crosses, buttresses, cresting and doors.
// They are functions on a kit, beside the kit of ../build.js. This file registers nothing.

const TAU = 2 * Math.PI;

// The outline of an opening, from its lower left corner round to the upper left, as [x, y]
// from the middle of its foot. head: flat, segment, round, pointed.
export function outline(w, h, head = "flat", sides = 6) {
  const a = w / 2, p = [[-a, 0], [a, 0]];
  if (head === "round") for (let i = 0; i <= 2 * sides; i++) p.push([a * Math.cos((i * Math.PI) / (2 * sides)), h - a + a * Math.sin((i * Math.PI) / (2 * sides))]);
  else if (head === "pointed") {
    const y = h - a * 1.732;
    for (let i = 0; i <= sides; i++) p.push([-a + 2 * a * Math.cos((i * Math.PI) / (3 * sides)), y + 2 * a * Math.sin((i * Math.PI) / (3 * sides))]);
    for (let i = sides - 1; i >= 0; i--) p.push([a - 2 * a * Math.cos((i * Math.PI) / (3 * sides)), y + 2 * a * Math.sin((i * Math.PI) / (3 * sides))]);
  } else if (head === "segment") {
    const r = 0.26 * a, R = (a * a + r * r) / (2 * r), half = Math.asin(a / R);
    for (let i = 0; i <= sides; i++) {
      const t = half - (2 * half * i) / sides;
      p.push([R * Math.sin(t), h - R + R * Math.cos(t)]);
    }
  } else p.push([a, h], [-a, h]);
  return p;
}
const blown = (path, by) => path.map(([x, y], i) => {
  const [p, q] = [path[(i + path.length - 1) % path.length], path[(i + 1) % path.length]];
  const n = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return l < 1e-6 ? null : [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  const m = n(p, [x, y]) ?? n([x, y], q), k = n([x, y], q) ?? m, d = Math.max(0.4, 1 + m[0] * k[0] + m[1] * k[1]);
  return [x + ((m[0] + k[0]) / d) * by, y + ((m[1] + k[1]) / d) * by];
});

// Glass of any shape: points [x, y] in the frame p of a wall. A share of the panes has a lamp.
function pane(kit, p, shape, out, share, trim) {
  const lit = kit.rand() < share ? 1 : 0;
  if (!kit.on) return;
  const xs = shape.map((q) => q[0]), ys = shape.map((q) => q[1]), l = Math.min(...xs), b = Math.min(...ys), w = Math.max(...xs) - l, h = Math.max(...ys) - b;
  const key = "pane " + lit + trim;
  let k = kit.skins.get(key);
  if (!k) kit.skins.set(key, (k = kit.skin({ on: "glass", paint: "slate", trim, bays: 0, storeys: 1, window: "none", top: "none", ground: "same", door: 15, first: 0, lit })));
  const first = shape.map(([x, y]) => kit.vertex(...p(x, y, out), x - l, y - b, w, h, k))[0];
  kit.fan(first, shape.length);
}

// One window in the wall from a to b: x metres from a to its middle, y the height of its sill.
// ring is the width of the boards round it, bars the panes across and up, lit a lamp behind it.
// clear: there is no pane, for one can look through a hole in the wall.
export function opening(kit, a, b, { x, y, w, h, head = "flat", ring = 0.14, trim = "white", out = 0.06, bars = [2, 4], sash = trim, sill = true, lit = 0.25, sides = 6, hood = 0, clear = false }) {
  const p = kit.onWall(a, b), shape = outline(w, h, head, sides), t = "plain/" + trim, at = ([u, z], o) => p(x + u, y + z, o);
  if (clear) kit.rand();
  else pane(kit, (u, z, o) => at([u, z], o), shape, 0.03, lit, trim);
  kit.fine(() => {
    const outer = blown(shape, ring);
    if (ring) shape.forEach((q, i) => {
      const j = (i + 1) % shape.length;
      if (i === 0 && sill) return;
      if (Math.hypot(shape[j][0] - q[0], shape[j][1] - q[1]) < 1e-6) return;
      kit.quad(at(q, out), at(shape[j], out), at(outer[j], out), at(outer[i], out), t);
      kit.quad(at(outer[j], out), at(outer[i], out), at(outer[i], 0), at(outer[j], 0), t);
      kit.quad(at(q, 0.02), at(shape[j], 0.02), at(shape[j], out), at(q, out), t);
    });
    if (sill) kit.bar(p, x - w / 2 - ring - 0.05, x + w / 2 + ring + 0.05, y - 0.12, y, out + 0.07, t);
    if (hood) kit.bar(p, x - w / 2 - ring - 0.06, x + w / 2 + ring + 0.06, y + h + ring, y + h + ring + 0.1, hood, t);
    const top = (u) => {
      let best = 0;
      for (let i = 1; i < shape.length; i++) {
        const [g, k] = [shape[i], shape[(i + 1) % shape.length]];
        if ((g[0] - u) * (k[0] - u) <= 0 && Math.abs(g[0] - k[0]) > 1e-6) best = Math.max(best, g[1] + ((k[1] - g[1]) * (u - g[0])) / (k[0] - g[0]));
      }
      return best;
    };
    const [n, m] = bars, s = "plain/" + sash;
    for (let i = 1; i < n; i++) {
      const u = -w / 2 + (w * i) / n;
      kit.bar(p, x + u - 0.025, x + u + 0.025, y, y + top(u), 0.05, s, { ends: false, top: false, under: false });
    }
    const straight = head === "pointed" ? h - w * 0.866 : head === "round" ? h - w / 2 : h;
    for (let k = 1; k < m; k++) if ((h * k) / m <= straight + 0.02) kit.bar(p, x - w / 2, x + w / 2, y + (h * k) / m - 0.025, y + (h * k) / m + 0.025, 0.05, s, { ends: false, top: false, under: false });
  });
}

// A round window with petals. r is the radius of its glass.
export function rose(kit, a, b, { x, y, r, ring = 0.22, petals = 10, hub = 0.26, trim = "white", out = 0.12, lit = 0.25, sides = 20 }) {
  const p = kit.onWall(a, b), t = "plain/" + trim, at = (w, s, o) => p(x + s * Math.cos(w), y + s * Math.sin(w), o);
  pane(kit, (u, z, o) => p(x + u, y + z, o), Array.from({ length: sides }, (_, i) => [r * Math.cos((i * TAU) / sides), r * Math.sin((i * TAU) / sides)]), 0.03, lit, trim);
  kit.fine(() => {
    for (let i = 0; i < sides; i++) {
      const [g, h] = [(i * TAU) / sides, ((i + 1) * TAU) / sides];
      kit.quad(at(h, r, out), at(g, r, out), at(g, r + ring, out), at(h, r + ring, out), t);
      kit.quad(at(h, r + ring, out), at(g, r + ring, out), at(g, r + ring, 0), at(h, r + ring, 0), t);
      kit.quad(at(g, r, 0.02), at(h, r, 0.02), at(h, r, out), at(g, r, out), t);
      if (petals && i % 2 === 0) kit.quad(at(h + 0.16, r * hub * 0.72, 0.08), at(g, r * hub * 0.72, 0.08), at(g, r * hub, 0.08), at(h + 0.16, r * hub, 0.08), t);
    }
    for (let i = 0; i < petals; i++) {
      // A spoke, and the round end of the petal between two of them.
      const w = (i * TAU) / petals, mid = w + Math.PI / petals, R = r * 0.76, wide = R * Math.sin(Math.PI / petals) * 0.92;
      kit.beam(at(w, r * hub, 0.05), at(w, R, 0.05), 0.07, 0.05, t, { ends: false });
      const c = [Math.cos(mid) * R, Math.sin(mid) * R], q = (v, s) => p(x + c[0] + s * Math.cos(v), y + c[1] + s * Math.sin(v), 0.07);
      for (let k = 0; k < 5; k++) {
        const v0 = mid - Math.PI / 2 + (k * Math.PI) / 5, v1 = v0 + Math.PI / 5;
        kit.quad(q(v1, wide - 0.05), q(v0, wide - 0.05), q(v0, wide + 0.04), q(v1, wide + 0.04), t);
      }
    }
  });
}

// A latin cross with ends that widen.
export function cross(kit, at, z, high, trim = "white", along = "u") {
  kit.fine(() => {
    const t = "plain/" + trim, w = high * 0.09, arm = high * 0.3, mid = z + high * 0.66;
    const d = along === "u" ? [1, 0] : [0, 1], q = (s, y) => [at[0] + d[0] * s, at[1] + d[1] * s, y];
    kit.beam(q(0, z), q(0, z + high), w, w, t);
    kit.beam(q(-arm, mid), q(arm, mid), w, w, t);
    for (const [s, y] of [[-arm, mid], [arm, mid], [0, z + high]]) kit.beam(q(s - (y === mid ? 0 : w), y), q(s + (y === mid ? 0.001 : w), y), w * 1.1, y === mid ? w * 2.1 : w, t);
  });
}

// A square shaft with a spirelet and four small gables at its foot.
export function pinnacle(kit, at, z0, z1, wide, rise, { skin = "plain/white", roof = skin, trim = "white", gablets = true } = {}) {
  const h = wide / 2;
  kit.box([at[0] - h, at[1] - h, z0], [at[0] + h, at[1] + h, z1], skin, { top: false });
  kit.spire(at, wide / Math.SQRT2 - 0.03, z1, rise, { sides: 4, over: 0.05, bell: 0, skin: roof, trim, finial: rise * 0.16 });
  kit.fine(() => {
    kit.box([at[0] - h - 0.07, at[1] - h - 0.07, z1 - 0.12], [at[0] + h + 0.07, at[1] + h + 0.07, z1], "plain/" + trim, { under: true });
    if (gablets) for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) {
      const p = kit.onWall([at[0] + a[0] * h, at[1] + a[1] * h], [at[0] + b[0] * h, at[1] + b[1] * h], z1);
      kit.plane([p(-0.06, 0, 0.07), p(wide + 0.06, 0, 0.07), p(h, wide * 0.95, 0.07)], skin);
      for (const s of [-0.06, wide + 0.06]) kit.beam(p(s, 0, 0.08), p(h, wide * 0.98, 0.08), 0.06, 0.08, "plain/" + trim, { ends: false });
    }
  });
}

// A pier on a wall that steps back once or twice, with sloping tops.
export function buttress(kit, a, b, x, wide, steps, skin, cap = skin) {
  const p = kit.onWall(a, b);
  let z = Math.min(0, kit.ground(...p(x, 0, 0.2).slice(0, 2)) - 0.3);
  steps.forEach(([top, out], i) => {
    const next = steps[i + 1]?.[1] ?? 0;
    kit.bar(p, x - wide / 2, x + wide / 2, z, top, out, skin, { top: false, under: false });
    const up = (out - next) * 1.5;
    kit.quad(p(x - wide / 2, top, out), p(x + wide / 2, top, out), p(x + wide / 2, top + up, next), p(x - wide / 2, top + up, next), cap);
    kit.fine(() => {
      for (const s of [-wide / 2, wide / 2]) kit.plane([p(x + s, top, 0), p(x + s, top, out), p(x + s, top + up, next), p(x + s, top + up, 0)], skin);
    });
    z = top;
  });
}

// An iron cresting along a line of the roof.
export function cresting(kit, points, z, high = 0.45, skin = "iron", closed = false) {
  kit.fine(() => {
    const n = points.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) kit.screen([...points[i], z], [...points[(i + 1) % n], z], high, "cresting", skin);
  });
}

// A panelled double door with a head like that of an opening.
export function door(kit, a, b, { x, y = 0, w = 1.8, h = 2.6, head = "flat", paint = "brown", trim = "white", ring = 0.16, light = 0.6 }) {
  const p = kit.onWall(a, b);
  opening(kit, a, b, { x, y, w, h: h + light, head, ring, trim, bars: [4, 1], sill: false });
  kit.plane([p(x - w / 2, y, 0.045), p(x + w / 2, y, 0.045), p(x + w / 2, y + h, 0.045), p(x - w / 2, y + h, 0.045)], "plain/" + paint);
  kit.fine(() => {
    kit.bar(p, x - w / 2, x + w / 2, y + h - 0.06, y + h + 0.06, 0.09, "plain/" + trim);
    kit.bar(p, x - 0.03, x + 0.03, y, y + h, 0.08, "plain/" + paint);
    for (const s of [-1, 1]) for (const [g, k] of [[0.25, 1.05], [1.25, h - 0.25]]) kit.bar(p, x + s * w * 0.25 - w * 0.16, x + s * w * 0.25 + w * 0.16, y + g, y + k, 0.065, "plain/" + paint);
  });
}

// Straight boards over a gable: a truss, a king post and a collar.
export function bargeTruss(kit, a, b, z, rise, { share = 0.42, out = 0.3, trim = "white", thick = 0.12, king = true } = {}) {
  kit.fine(() => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b, z), t = "plain/" + trim, y = rise * (1 - share), h = (l / 2) * share;
    kit.beam(p(l / 2 - h, y, out), p(l / 2 + h, y, out), thick, thick, t);
    if (king) kit.beam(p(l / 2, y - 0.35, out), p(l / 2, rise, out), thick, thick, t);
    for (const s of [-1, 1]) kit.beam(p(l / 2, y, out), p(l / 2 + s * h * 0.55, rise - share * rise * 0.55, out), thick * 0.8, thick * 0.8, t, { ends: false });
  });
}

// An open line moved sideways, to the right of somebody who walks along it.
const beside = (path, by) => path.map(([x, y], i) => {
  const n = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  const m = n(path[Math.max(0, i - 1)], path[Math.max(1, i)]), k = n(path[Math.min(path.length - 2, i)], path[Math.min(path.length - 1, i + 1)]), d = Math.max(0.5, 1 + m[0] * k[0] + m[1] * k[1]);
  return [x + ((m[0] + k[0]) / d) * by, y + ((m[1] + k[1]) / d) * by];
});

// A short sloped roof along an open line, with cresting where it ends below something flat.
// It hangs out metres over the line and is lean metres deep. Returns its upper edge.
export function apron(kit, path, z, { out = 0.45, lean = 1, rise = 0.8, skin = "tinroof/tin", trim = "white", crest, flat = false } = {}) {
  const low = beside(path, out), high = beside(path, out - lean), t = "plain/" + trim;
  for (let i = 1; i < path.length; i++) {
    kit.quad([...low[i - 1], z], [...low[i], z], [...high[i], z + rise], [...high[i - 1], z + rise], skin);
    kit.quad([...low[i - 1], z - 0.2], [...low[i], z - 0.2], [...low[i], z], [...low[i - 1], z], t);
    kit.quad([...low[i - 1], z - 0.2], [...low[i], z - 0.2], [...path[i], z - 0.32], [...path[i - 1], z - 0.32], t);
  }
  if (flat) kit.flat(high, z + rise, "tinroof/tin");
  if (crest) cresting(kit, high, z + rise, 0.4, crest);
  return high;
}

// A porch of any shape. outer is its open edge from wall to wall, counterclockwise seen from
// above, and inner has for each of its points the one where the roof meets the house. Posts
// stand in pairs when pairs is set. Without skirt nothing goes down to the ground. ways are the edges with a stair: [edge, share, wide].
// With lean the roof slopes only so many metres in from its edge, and is flat behind. under is the paint below the floor.
export function porch(kit, outer, inner, { deck = 0, eave = 3, rise = 0.8, trim = "white", skin = "roof/shingle", foot = "lattice", every = 2.4, pairs = false, thick = 0.15, over = 0.35, ways = [], crest, frieze = "spindles", rails = "rail", round = false, brackets = true, stairs = "plank", arches = false, skirt = true, lean = 0, under = trim } = {}) {
  const n = outer.length, t = "plain/" + trim, z = deck + eave, xs = outer.map((p) => p[0]), ys = outer.map((p) => p[1]);
  const out = outer.map((p, i) => {
    const q = inner[i], l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
    return [p[0] + ((p[0] - q[0]) / l) * over, p[1] + ((p[1] - q[1]) / l) * over];
  });
  const base = kit.facade({ on: "boards", paint: under, trim, foot }), high = lean && apron(kit, outer, z, { out: over, lean, rise, skin, trim, crest });
  for (let i = 1; i < n; i++) {
    const [a, b, c, d] = [outer[i - 1], outer[i], inner[i], inner[i - 1]];
    kit.plane([[...a, deck - 0.03], [...b, deck - 0.03], [...c, deck - 0.03], [...d, deck - 0.03]].filter((p, k, l) => k === 0 || Math.hypot(p[0] - l[k - 1][0], p[1] - l[k - 1][1]) > 0.01), "deck/plank");
    if (skirt) kit.wall(a, b, 0.02, base, { from: deck - 0.05, foot: [a, b].map((p) => Math.min(-0.1, kit.ground(...p) - 0.3 - deck)) });
    if (lean) kit.plane([[...high[i - 1], z + rise], [...high[i], z + rise], [...c, z + rise], [...d, z + rise]].filter((p, k, l) => k === 0 || Math.hypot(p[0] - l[k - 1][0], p[1] - l[k - 1][1]) > 0.01), "tinroof/tin");
    else {
      kit.quad([...out[i - 1], z], [...out[i], z], [...c, z + rise], [...d, z + rise], skin);
      kit.quad([...a, z - 0.32], [...b, z - 0.32], [...out[i], z + 0.02], [...out[i - 1], z + 0.02], t);
    }
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], k = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2];
    kit.solid(Math.min(m[0], k[0]) - 0.4, Math.min(m[1], k[1]) - 0.4, Math.max(m[0], k[0]) + 0.4, Math.max(m[1], k[1]) + 0.4);
  }
  if (crest && !lean) cresting(kit, inner.map((p, i) => [p[0] + (outer[i][0] - p[0]) * 0.55, p[1] + (outer[i][1] - p[1]) * 0.55]), z + rise * 0.45, 0.4, crest);
  kit.fine(() => {
    const post = (p) => {
      if (round) kit.lathe(p, [[thick * 0.75, deck], [thick * 0.75, deck + 0.2], [thick * 0.5, deck + 0.3], [thick * 0.42, z - 0.6], [thick * 0.7, z - 0.45], [thick * 0.7, z - 0.3]], { sides: 8, skin: t });
      else {
        kit.post(p, deck, z - 0.3, thick, t);
        kit.post(p, deck, deck + 0.95, thick * 1.35, t);
        kit.post(p, z - 0.75, z - 0.62, thick * 1.5, t);
      }
    };
    for (let i = 1; i < n; i++) {
      const [a, b] = [outer[i - 1], outer[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / every)), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      const at = (x) => [a[0] + d[0] * x - d[1] * 0.12, a[1] + d[1] * x + d[0] * 0.12], gaps = ways.filter((w) => w[0] === i - 1).map(([, s, w]) => [s * l - w / 2, s * l + w / 2]);
      for (let k = i === 1 ? 0 : 1; k <= m; k++) {
        const x = (k * l) / m;
        if (gaps.some(([g, h]) => x > g + 0.1 && x < h - 0.1)) continue;
        post(at(x));
        if (pairs) post(at(x + (k === m ? -1 : 1) * thick * 2.6));
      }
      for (const g of gaps.flat()) if (g > 0.3 && g < l - 0.3) post(at(g));
      const cuts = [0, ...gaps.flat(), l];
      if (rails) for (let k = 0; k < cuts.length; k += 2) if (cuts[k + 1] - cuts[k] > 0.25) kit.rail(at(cuts[k]), at(cuts[k + 1]), deck, { high: 0.88, skin: trim, pattern: rails });
      if (frieze) kit.screen([...at(0), z - 0.68], [...at(l), z - 0.68], 0.38, frieze, trim);
      if (brackets) for (let k = 0; k < m; k++) for (const [x, s] of [[(k * l) / m, 1], [((k + 1) * l) / m, -1]]) kit.beam([...at(x + s * 0.08), z - 1.15], [...at(x + s * 0.62), z - 0.62], 0.07, 0.09, t, { ends: false });
      if (arches) for (let k = 0; k < m; k++) kit.arch(a, b, { at: ((k + 0.5) * l) / m, foot: deck, wide: l / m - 0.5, high: eave - 0.45, thick: 0.14, out: -0.02, skin: t, sides: 8, head: 1 });
    }
  });
  for (const [e, share, wide] of ways) {
    const [a, b] = [outer[e], outer[e + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    kit.steps([a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share], [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], { wide, top: deck - 0.03, skin: stairs, rails: trim });
  }
  return { xs, ys, top: z + rise };
}

// A steep roof on four sides whose foot flares out over the wall. path is the wall, inset the
// share that is left at the top (0 for a point).
export function flared(kit, path, z, rise, { out = 0.6, lift = 1, waist = 1.06, top = 0, skin = "roof/shingle", trim = "white" } = {}) {
  const n = path.length, c = path.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]);
  const ring = (k, h) => path.map((p) => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k, h]);
  const r = Math.hypot(path[0][0] - c[0], path[0][1] - c[1]) / (n === 4 ? Math.SQRT2 : 1), low = ring(1 + out / r, z), mid = ring(waist, z + lift), end = ring(Math.max(top, 0.002), z + rise);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    kit.plane([low[i], low[j], mid[j], mid[i]], skin);
    kit.plane(top ? [mid[i], mid[j], end[j], end[i]] : [mid[i], mid[j], end[j]], skin);
  }
  if (top) kit.flat(end.map((p) => p.slice(0, 2)), z + rise, "tinroof/tin");
  kit.eaves(low.map((p) => p.slice(0, 2)), z, { trim, over: out, deep: 0.2 });
}

// A concave mansard over a wall of any shape: the outline shrinks towards the middle c by the
// share keep, and from there a low roof goes to the rectangle deck, rise higher.
export function mansardOver(kit, path, c, z, high, { keep = 0.84, over = 0.5, deck, rise = 0.8, skin = "slateroof/slateroof", top = "tinroof/tin", trim = "white" } = {}) {
  const near = (s, h) => path.map(([u, v]) => [c[0] + (u - c[0]) * s, c[1] + (v - c[1]) * s, z + h]), k = 1 - keep;
  const rings = [near(1 + over / Math.hypot(path[0][0] - c[0], path[0][1] - c[1]) , 0), near(1 - k * 0.45, high * 0.28), near(1 - k * 0.8, high * 0.62), near(keep, high)];
  if (deck) rings.push(path.map(([u, v]) => [Math.min(deck[2], Math.max(deck[0], u)), Math.min(deck[3], Math.max(deck[1], v)), z + high + rise]));
  for (let r = 1; r < rings.length; r++) for (let i = 0; i < path.length; i++) {
    const j = (i + 1) % path.length, q = [rings[r - 1][i], rings[r - 1][j], rings[r][j], rings[r][i]].filter((p, n, l) => Math.hypot(...p.map((x, m) => x - l[(n + 3) % 4][m])) > 0.01);
    if (q.length > 2) kit.plane(q, r === 4 ? top : skin);
  }
  if (deck) kit.flat([[deck[0], deck[1]], [deck[2], deck[1]], [deck[2], deck[3]], [deck[0], deck[3]]], z + high + rise, top);
  kit.fine(() => kit.band(near(keep + 0.004, 0).map((p) => p.slice(0, 2)), z + high - 0.1, z + high + 0.12, 0.12, "plain/" + trim));
}

// A cornice that rises in an arch in the middle of a wall from a to b, z the height of its ends.
export function archedCornice(kit, a, b, z, { rise = 0.9, wide = 0.7, out = 0.6, thick = 0.28, trim = "white", skin = "plain/" + trim, sides = 8 } = {}) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b, z), h = (l * wide) / 2, t = "plain/" + trim;
  const line = Array.from({ length: sides + 1 }, (_, i) => [l / 2 - h * Math.cos((i * Math.PI) / sides), rise * Math.sin((i * Math.PI) / sides)]);
  kit.plane([...line].reverse().map(([x, y]) => p(x, y, 0.03)), skin);
  for (let i = 1; i <= sides; i++) {
    const [g, k] = [line[i - 1], line[i]];
    kit.quad(p(...g, out), p(...k, out), p(k[0], k[1] + thick, out), p(g[0], g[1] + thick, out), t);
    kit.quad(p(g[0], g[1] + thick, out), p(k[0], k[1] + thick, out), p(k[0], k[1] + thick, -0.6), p(g[0], g[1] + thick, -0.6), t);
    kit.quad(p(...k, out), p(...g, out), p(...g, 0), p(...k, 0), t);
  }
}

// Straight windows side by side under one hood on small brackets, with a panel below. x is the
// middle of the group along the wall from a to b.
export function hooded(kit, a, b, x, n, y, h, { w = 0.85, gap = 0.2, hood = true, trim = "white", lit = 0.3, bars = [1, 2] } = {}) {
  const p = kit.onWall(a, b), wide = n * w + (n - 1) * gap, t = "plain/" + trim;
  for (let i = 0; i < n; i++) opening(kit, a, b, { x: x - wide / 2 + w / 2 + i * (w + gap), y, w, h, trim, ring: 0.12, bars, sill: false, lit });
  kit.fine(() => {
    const l = x - wide / 2 - 0.18, r = x + wide / 2 + 0.18;
    kit.bar(p, l, r, y - 0.13, y, 0.15, t);
    if (!hood) return;
    kit.bar(p, l, r, y + h + 0.11, y + h + 0.32, 0.1, t);
    kit.bar(p, l - 0.08, r + 0.08, y + h + 0.32, y + h + 0.42, 0.32, t);
    for (const s of [l + 0.06, r - 0.06]) kit.beam(p(s, y + h, 0.05), p(s, y + h + 0.32, 0.26), 0.09, 0.1, t, { ends: false });
  });
}

// A frieze board and brackets under an eave, along walls given as [a, b]. high is the eave.
export function brackets(kit, walls, high, { every = 1.2, out = 0.6, drop = 0.12, pairs = true, trim = "white", tall = 0.65 } = {}) {
  kit.fine(() => {
    const t = "plain/" + trim;
    for (const [a, b] of walls) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b), n = Math.max(1, Math.round(l / every));
      kit.bar(p, 0, l, high - tall - 0.22, high - tall - 0.1, 0.07, t);
      for (let i = 0; i <= n; i++) for (const s of pairs ? [-0.12, 0.12] : [0]) {
        const x = Math.min(l - 0.08, Math.max(0.08, (i * l) / n + s));
        kit.beam(p(x, high - tall, 0.05), p(x, high - drop - 0.08, out), 0.09, 0.16, t, { ends: false });
      }
    }
  });
}

// The four walls of a box, counterclockwise from the front.
export const sides = (l, f, r, b) => [[[l, f], [r, f]], [[r, f], [r, b]], [[r, b], [l, b]], [[l, b], [l, f]]];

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
export function opening(kit, a, b, { x, y, w, h, head = "flat", ring = 0.14, trim = "white", out = 0.06, bars = [2, 4], sash = trim, sill = true, lit = 0.25, sides = 6, hood = 0 }) {
  const p = kit.onWall(a, b), shape = outline(w, h, head, sides), t = "plain/" + trim, at = ([u, z], o) => p(x + u, y + z, o);
  pane(kit, (u, z, o) => at([u, z], o), shape, 0.03, lit, trim);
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

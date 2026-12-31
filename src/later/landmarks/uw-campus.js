// The campus of the State University beside Denny Hall, 1895 to 1902.
//
//   uw-lewis-hall   the dormitory of the men, 1899
//   uw-clark-hall   that of the women, 1899
//   uw-observatory  the observatory of 1895, of the sandstone left over from Denny Hall
//   uw-gymnasium    the gymnasium and armory
//   uw-tank         the first water tower, of timber
//   uw-assay        the assay laboratory
//   uw-science      Science Hall, now Parrington Hall, 1902
//
// Lengths come from seattle/fits/fit_campus_uw.py, which solves the cameras of the photographs over the outlines of the
// buildings that stand today. The sides that no photograph shows are guesses. See docs/research/university-campus.md.
import { register } from "./index.js";
import { corners, cresting, raised, volume } from "./public-parts.js";
import { opening } from "./church-parts.js";

const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const long = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const bare = (kit, on, paint, trim, more = {}) => kit.facade({ on, paint, trim, storeys: 1, bays: 0, window: "none", top: "none", foot: "stone", ...more });
// A pointed or flat roof from the edge of a wall up to one point.
const peak = (kit, path, z, tip, skin) => path.slice(1).forEach((p, i) => kit.plane([[...path[i], z], [...p, z], tip], skin));
// A post that is turned: a base, a shaft that narrows and a head.
const column = (kit, at, z0, z1, r, skin) => {
  kit.cylinder(at, z0, z1, r, r * 0.86, { sides: 10, skin, cap: false });
  kit.fine(() => {
    for (const [a, b] of [[z0, z0 + 0.16], [z1 - 0.2, z1]]) kit.box([at[0] - r * 1.4, at[1] - r * 1.4, a], [at[0] + r * 1.4, at[1] + r * 1.4, b], skin);
  });
};

// ---- the dormitories
// Metres from the middle of the front range: half of its length, of the porch and of the gable, the depth of the rear wing, and
// the middles of the windows to the right of the axis. rows are the sills and heads of the three floors.
const HALLS = {
  lewis: { half: 19.7, eave: 9.95, bay: 7.35, out: 2.15, tip: 14.4, porch: [2.45, 3.35], wing: [5.25, 15.7], rows: [[0.25, 2.1], [3.3, 5.35], [7, 8.95]], wide: 1.08, at: [3.65, 11.35, 14.55, 16.4], end: 13.9 },
  clark: { half: 23.7, eave: 10.3, bay: 7.35, out: 2.8, tip: 15.3, porch: [3.1, 3.85], wing: [5.3, 19.8], rows: [[0.05, 2.15], [3.6, 5.6], [7.3, 9.15]], wide: 1.08, at: [3.95, 11.2, 12.9, 16.3, 18.05, 21.7], end: 13.7 },
};
const STONE = "ashlar/sandstone", SLATE = "slateroof/slateroof";

register("uw-lewis-hall", (kit, record) => dormitory(kit, record, "lewis"));
register("uw-clark-hall", (kit, record) => dormitory(kit, record, "clark"));
function dormitory(raw, record, name) {
  const h = HALLS[name], clark = name === "clark", { half: W, eave: E } = h, D = 5.8, F = -D, paint = record.paint ?? "tan", brick = "brick/" + paint;
  const [pw, po] = h.porch, box = corners([-W, F, W, D]);
  return raised(raw, 1.05, [0, F - 6], box, (kit) => {
    const wall = bare(kit, "brick", paint, "sandstone"), glass = { ring: 0, trim: "sandstone", sash: "white", bars: [1, 2], lit: 0.3 };
    const set = (a, b, xs, { rows = h.rows, wide = h.wide, ...more } = {}) => {
      for (const x of xs) for (const [y, top] of rows) opening(kit, a, b, { x, y, w: wide, h: top - y, ...glass, ...more });
      // A lintel of stone over each.
      kit.fine(() => { for (const x of xs) for (const [, top] of rows) kit.bar(kit.onWall(a, b), x - wide / 2 - 0.12, x + wide / 2 + 0.12, top, top + 0.24, 0.05, STONE); });
    };
    const belt = (path) => {
      kit.band(path, -2.2, 0, 0.12, STONE, { closed: false });
      kit.band(path, E - 0.75, E - 0.12, 0.07, STONE, { closed: false });
      kit.band(path, E - 0.12, E + 0.12, 0.4, "tinroof/tin", { closed: false });
    };
    kit.solid(-W, F, W, D);
    // The bays with three sides and pointed roofs.
    const bay = (g) => [[-2.6, 0], [-1.35, -h.out], [1.35, -h.out], [2.6, 0]].map(([u, v]) => [g * h.bay + u, F + v]);
    for (const g of [-1, 1]) {
      const path = bay(g);
      path.slice(1).forEach((b, i) => {
        const a = path[i], x = long(a, b) / 2;
        kit.wall(a, b, E, wall);
        set(a, b, [x], { wide: i === 1 ? h.wide : 0.75 });
      });
      belt(path);
      peak(kit, path.map(([u, v], i) => [u + (i < 2 ? -0.35 : 0.35), v - (i % 3 ? 0.35 : 0)]), E + 0.12, [g * h.bay, F + 0.25, h.tip], SLATE);
      kit.fine(() => kit.cylinder([g * h.bay, F + 0.25], h.tip - 0.1, h.tip + 0.6, 0.06, 0.02, { sides: 6, skin: "tin" }));
    }
    // The front between them, then the ends and the back.
    const x0 = h.bay + 2.6, x1 = h.bay - 2.6;
    for (const g of [-1, 1]) {
      const [a, b] = g < 0 ? [[-W, F], [-x0, F]] : [[x0, F], [W, F]], from = g < 0 ? W : -x0;
      kit.wall(a, b, E, wall);
      belt([a, b]);
      set(a, b, h.at.filter((x) => x > x0).map((x) => g * x + from));
    }
    kit.wall([-x1, F], [x1, F], E, wall);
    belt([[-x1, F], [x1, F]]);
    set([-x1, F], [x1, F], [x1 - h.at[0], x1 + h.at[0]]);
    // Each end has a narrow gable with a coping of stone, one metre before the wall.
    const [ew, wd] = [2.1, h.wing[1]], eg = h.end - E;
    for (const g of [-1, 1]) {
      const [a, b] = g < 0 ? [[-W, D], [-W, F]] : [[W, F], [W, D]], o = g * (W + 0.95);
      kit.wall(a, b, E, wall);
      belt([a, b]);
      set(a, b, [1.75, 2 * D - 1.75]);
      const [p, q] = g < 0 ? [[o, ew], [o, -ew]] : [[o, -ew], [o, ew]], [p0, q0] = [[g * W, p[1]], [g * W, q[1]]];
      kit.wall(p, q, E, wall, { gable: clark ? eg - 0.05 : eg + 0.35 });
      kit.wall(p0, p, E, wall);
      kit.wall(q, q0, E, wall);
      kit.band([p0, p, q, q0], -2.2, 0, 0.1, STONE, { closed: false });
      set(p, q, [ew - 0.65, ew + 0.65], { rows: h.rows.slice(1), wide: 0.8 });
      set(p, q, [ew], { rows: [[E + 0.6, E + 2]], wide: 0.7 });
      kit.fine(() => {
        if (!clark) for (const s of [-1, 1]) kit.beam([o, s * (ew + 0.12), E - 0.1], [o, 0, h.end + 0.42], 0.4, 0.16, STONE);
        kit.bar(kit.onWall(p, q), ew - 0.5, ew + 0.5, -0.9, 1.35, 0.14, "plain/brown");
      });
      const r = g < 0 ? [o, -ew, -W + 3.2, ew] : [W - 3.2, -ew, o, ew];
      kit.gable(r, E, eg, { along: "u", over: clark ? 0.15 : 0, skin: SLATE, trim: "sandstone" });
    }
    const ww = h.wing[0], back = [[W, D], [ww, D]], other = [[-ww, D], [-W, D]];
    for (const [a, b] of [back, other]) {
      kit.wall(a, b, E, wall);
      belt([a, b]);
      const l = long(a, b), n = clark ? 5 : 4;
      set(a, b, range(n, (i) => ((i + 0.5) * l) / n));
    }
    kit.solid(-ww, D, ww, wd);
    const wing = [[ww, D], [ww, wd], [-ww, wd], [-ww, D]];
    wing.slice(1).forEach((b, i) => {
      const a = wing[i], l = long(a, b), n = i === 1 ? 3 : Math.round(l / 3.2);
      kit.wall(a, b, E, wall);
      set(a, b, range(n, (k) => ((k + 0.5) * l) / n));
    });
    belt(wing);
    // The roofs of slate, with a crest along the ridge.
    const rise = D + 0.1, top = E + 0.12;
    kit.hip([-W, F, W, D], top, rise, { over: 0.4, skin: SLATE, trim: "tin" });
    cresting(kit, [[-W + D, 0], [W - D, 0]], top + rise - 0.05, 0.3, { closed: false });
    if (clark) {
      // A steep hipped roof stands over the middle, and before it a dormer of brick with three windows, twice.
      kit.hip([-ww, F, ww, F + 2 * ww + 0.8], top, 8, { over: 0.35, skin: SLATE, trim: "tin" });
      kit.hip([-ww, 0, ww, wd], top, ww + 0.1, { over: 0.4, skin: SLATE, trim: "tin" });
      const w = 2.25, v = F - 0.5, high = 12.75, a = [-w, v], b = [w, v], xs = [0.9, w, 2 * w - 0.9];
      kit.wall(a, b, high, wall, { gable: 2.1 });
      kit.wall([-w, F + 5], a, high, wall);
      kit.wall(b, [w, F + 5], high, wall);
      kit.gable([-w, v, w, F + 6.5], high, 2, { along: "v", over: 0.12, skin: SLATE, trim: "brown", verge: "plain" });
      set(a, b, xs, { rows: [[6.3, 8.8], [10.3, 11.7]], wide: 0.86, bars: [2, 3] });
      kit.fine(() => {
        kit.arch(a, b, { at: w, foot: 11.95, wide: 1.9, high: 0.95, thick: 0.22, out: 0.09, skin: "brick/brick" });
        kit.band([a, b], 9.85, 10.15, 0.1, STONE, { closed: false });
        for (const g of [-1, 1]) kit.cylinder([g * w, v], 5.9, high + 0.5, 0.2, 0.2, { sides: 8, skin: brick });
      });
    } else {
      // The front runs up to a gable of brick, with three windows on both upper floors.
      const w = 5.05, rise2 = 4.75, a = [-w, F - 0.02], b = [w, F - 0.02];
      kit.wall(a, b, 11.05 - E, wall, { from: E, foot: 0, gable: rise2 });
      for (const g of [-1, 1]) kit.wall(...(g < 0 ? [[-w, F + 1.2], a] : [b, [w, F + 1.2]]), 11.05 - E, wall, { from: E, foot: 0 });
      kit.gable([-w, F, w, wd], 11.05, rise2, { along: "v", over: 0.12, ends: [0.12, 0.3], skin: SLATE, trim: "sandstone" });
      kit.wall([w, wd], [-w, wd], 11.05 - E, wall, { from: E, foot: 0, gable: rise2 });
      set(a, b, [w - 1.45, w, w + 1.45], { rows: [[7.1, 9], [10.3, 11.9]], wide: 0.86 });
      kit.fine(() => kit.bar(kit.onWall(a, b), w - 0.95, w + 0.95, 12.45, 12.65, 0.15, STONE));
    }
    // LI shows no chimney on the roof of Clark Hall. The one on its wing is a guess, as are the two of Lewis Hall.
    for (const at of clark ? [[2.2, wd - 6]] : [[-W / 2 - 3, 1.8], [W / 2 + 3, 1.8]]) kit.chimney(at, top + 1.5, top + (clark ? 5.2 : rise + 1), { wide: 0.7, deep: 1.1, skin: brick });
    // The porch: four columns under a heavy beam, and a flight of steps between the inner two. Those of Clark Hall are slender and
    // pale in LI, under a smooth beam with a pale cornice. In the picture of Lewis Hall they look like stone.
    const v = F - po, deck = 0.35, beam = 4.55, inner = pw * 0.62, foot = corners([-pw, v, pw, F]);
    const [thick, post, frieze, edge] = clark ? [0.15, "plain/cream", "plain/sandstone", "plain/cream"] : [0.24, "plain/sandstone", STONE, STONE];
    foot.forEach((a, i) => i !== 2 && kit.wall(a, foot[(i + 1) % 4], deck, bare(kit, "ashlar", "sandstone", "sandstone"), {}));
    kit.solid(-pw, v, pw, F);
    kit.flat(foot, deck, "deck/plank");
    kit.band(foot, -2.2, deck - 0.02, 0.08, STONE);
    kit.box([-pw - 0.25, v - 0.25, beam], [pw + 0.25, F, 5.75], frieze, { under: true });
    kit.box([-pw - 0.05, v - 0.05, 5.75], [pw + 0.05, F, 6.2], edge);
    kit.fine(() => kit.band(corners([-pw - 0.25, v - 0.25, pw + 0.25, F]), 5.5, 5.75, 0.28, edge));
    for (const u of [-pw + 0.25, -inner, inner, pw - 0.25]) column(kit, [u, v + 0.3], deck, beam, thick, post);
    for (const g of [-1, 1]) column(kit, [g * (pw - 0.25), F - 0.35], deck, beam, thick, post);
    kit.steps([0, v], [0, -1], { wide: 2 * inner - 0.3, top: deck, skin: "ashlar/sandstone", tread: 0.32, solid: true });
    for (const g of [-1, 1]) {
      const [l, r] = [g * inner - 0.3, g * inner + 0.3];
      kit.box([l, v - 1.1, -1.6], [r, v, deck + 0.1], STONE);
      kit.box([l, v - 2.2, -1.6], [r, v - 1.1, -0.35], STONE);
      kit.fine(() => kit.rail(...(g < 0 ? [[-pw + 0.25, v + 0.3], [-inner, v + 0.3]] : [[inner, v + 0.3], [pw - 0.25, v + 0.3]]), deck, { high: 0.85, pattern: "ironrail", skin: "iron" }));
    }
    opening(kit, [-pw, F - 0.03], [pw, F - 0.03], { x: pw, y: deck, w: 1.5, h: 2.7, ...glass, trim: "brown", sash: "brown", ring: 0.12, bars: [2, 2], sill: false });
  });
}

// ---- the observatory
// u and v from the middle of the round tower, front to the east.
register("uw-observatory", (raw, record, plan) => {
  const R = 2.85, S = -10.6, FRONT = -1.25, BACK = 4.75, C = 4.05, TOP = 5.35;
  return raw.at({ at: [3.85, -3.3] }, () => raised(raw, 1.4, [-4, -4], corners([S, FRONT, 2, BACK]), (kit) => {
    const wall = bare(kit, "ashlar", "sandstone", "sandstone", { foot: "wall" }), glass = { ring: 0, trim: "sandstone", sash: "brown", bars: [1, 2], lit: 0.1 }, stone = "ashlar/sandstone", dark = "plain/brown";
    const flat = (path, z0, z1) => path.slice(1).forEach((b, i) => kit.wall(path[i], b, z1 - z0, wall, z0 ? { from: z0, foot: 0 } : {}));
    const eave = (path, z, out = 0.34) => kit.band(path, z - 0.24, z + 0.08, out, dark, { closed: false });
    const arched = (a, b, x, y, w, h) => {
      opening(kit, a, b, { x, y, w, h, head: "round", ...glass });
      kit.arch(a, b, { at: x, foot: y + h - w / 2, wide: w, high: w / 2, thick: 0.2, out: 0.05, skin: stone });
    };
    // Eight sides, of which the wall takes in those behind.
    const e = R * Math.tan(Math.PI / 8), oct = [[-R, -e], [-e, -R], [e, -R], [R, -e], [R, e], [e, R]];
    // The room to the south.
    const u0 = -R, a = [S, FRONT], b = [u0, FRONT], room = [[u0, BACK], [S, BACK], a, b];
    flat(room, 0, TOP);
    flat([b, oct[0], ...oct.slice(1), [e, BACK], [u0, BACK]], 0, C + 0.1);
    kit.flat(corners([S, FRONT, u0, BACK]), TOP - 0.35, "tarroof/tar");
    kit.solid(S, FRONT, u0, BACK), kit.solid(-R, -R, R, R);
    eave(room, C);
    kit.band(room, TOP - 0.02, TOP + 0.08, 0.06, dark, { closed: false });
    kit.fine(() => kit.band([...room, ...oct, [e, BACK]], -0.12, 0.02, 0.1, stone, { closed: false }));
    arched([S, BACK], a, 3, 0.25, 1.35, 2.65);
    arched(a, b, 2.9, 0.3, 1.3, 2.6);
    arched(oct[2], oct[3], long(oct[2], oct[3]) / 2, 0.05, 0.62, 2.45);
    arched(oct[0], oct[1], long(oct[0], oct[1]) / 2, 0.05, 0.62, 2.45);
    // The door is deep in an arch, and its sill lies below the course of the windows.
    opening(kit, a, b, { x: S * -1 + u0 - 1.05, y: -0.75, w: 1.15, h: 3.4, head: "round", ...glass, sill: false, bars: [1, 1], lit: 0 });
    kit.arch(a, b, { at: S * -1 + u0 - 1.05, foot: 2.08, wide: 1.15, high: 0.575, thick: 0.3, out: 0.07, skin: stone });
    kit.steps([-R - 1.05, FRONT], [0, -1], { wide: 1.3, top: -0.75, skin: "ashlar/sandstone" });
    // The balcony over the octagon on brackets, with white balusters.
    const out = (k) => oct.map(([u, v]) => [u * k, v * k]), rim = out(1.24).slice(0, 5);
    kit.plane([...rim, [0, R]].map(([u, v]) => [u, v, C + 0.08]), "deck/plank");
    kit.fine(() => kit.plane([...rim, [0, R]].reverse().map(([u, v]) => [u, v, C - 0.2]), "plain/sandstone"));
    kit.band(rim, C - 0.2, C + 0.08, 0.02, dark, { closed: false });
    rim.slice(1).forEach((q, i) => kit.rail(rim[i], q, C + 0.08, { high: 1.05, pattern: "spindles", skin: "white" }));
    kit.fine(() => {
      rim.forEach(([u, v]) => kit.post([u * 0.98, v * 0.98], C + 0.08, C + 1.25, 0.14, "white"));
      for (const [u, v] of oct.slice(1, 5)) range(4, (i) => {
        const [s, t] = [1 + 0.2 * (i / 4) ** 1.5, 1 + 0.2 * ((i + 1) / 4) ** 1.5], z = (k) => C - 1.7 + 1.5 * k;
        kit.beam([u * s, v * s, z(i / 4)], [u * t, v * t, z((i + 1) / 4)], 0.24, 0.34, "plain/sandstone");
      });
    });
    // The drum, its windows and the dome with its slit.
    const r = 2.75, n = 24, ring = range(n + 1, (i) => [r * Math.sin((2 * Math.PI * (i - 0.5)) / n), -r * Math.cos((2 * Math.PI * (i - 0.5)) / n)]), DRUM = 8.1;
    flat(ring, C, DRUM);
    for (const i of [2, 8, 14, 20]) opening(kit, ring[i], ring[i + 1], { x: long(ring[0], ring[1]) / 2, y: 5.45, w: 0.7, h: 1.95, head: "round", ...glass });
    kit.lathe([0, 0], [[r, DRUM - 0.1], [r + 0.38, DRUM + 0.05], [r + 0.38, DRUM + 0.3], [r, DRUM + 0.36]], { sides: 24, skin: dark });
    kit.dome([0, 0], r, DRUM + 0.3, 2.8, { sides: 24, rows: 7, skin: "tinroof/canvas" });
    kit.fine(() => range(8, (i) => {
      const p = (t) => { const k = (t * Math.PI) / 2; return [-r * 1.015 * Math.cos(k), 0, DRUM + 0.3 + 2.85 * Math.sin(k)]; };
      kit.beam(p(i / 8), p((i + 1) / 8), 0.75, 0.1, "plain/grey");
    }));
    // Behind, a room for the transit with a higher flat roof, and a low wing beyond it.
    const high = [-5.6, 2.2, 0.6, 7.4], low = [-7.6, 7.4, -0.6, 10.2], H = 6.5, L = 3.1;
    flat([...corners(high), [high[0], high[1]]], 0, H);
    kit.flat(corners(high), H, "tarroof/tar");
    kit.band(corners(high), H - 0.2, H + 0.12, 0.35, dark);
    flat([...corners(low), [low[0], low[1]]], 0, L);
    kit.flat(corners(low), L, "tarroof/tar");
    kit.band(corners(low), L - 0.2, L + 0.12, 0.35, dark);
    kit.solid(...high), kit.solid(...low);
    arched([low[2], low[3]], [low[0], low[3]], 3.5, 0.2, 0.65, 2.3);
    arched([S, BACK].map((x, i) => (i ? x : u0 - 2.9)), [S, BACK], 2, 0.2, 0.65, 2.3);
  }));
});

// ---- the gymnasium and armory
register("uw-gymnasium", (raw, record, plan) => {
  const B = plan.q.w / 2, D = plan.q.d / 2, A = 10.65, N = 10.2, EAVE = 7.95;
  return raised(raw, 0.5, [0, -D - 3], corners([-B, -D, B, D]), (kit) => {
    const paint = record.paint ?? "cream", wall = bare(kit, "clapboard", paint, "white", { corners: true, foot: "boards" }), glass = { ring: 0.16, trim: "white", lit: 0.2 };
    const front = [[-A, -D], [A, -D]], [a, b] = front, at = (u) => u + A, tar = "tarroof/tar";
    // The nave between the aisles. Its two ends are higher than the roof, with a flat step on the slopes.
    const step = 3.9, shape = [[2 * A, N], [A + step, 13.7], [A + step, 14.8], [A - step, 14.8], [A - step, 13.7], [0, N]];
    for (const [p, q] of [front, [[A, D], [-A, D]]]) {
      const w = kit.onWall(p, q);
      kit.wall(p, q, N, wall);
      const face = (points, o) => { const f = points.map(([x, y]) => w(x, y, o)); kit.plane(f, "clapboard/" + paint); };
      face([[0, N], [2 * A, N], [A + step, 13.7], [A - step, 13.7]], 0);
      face([[A - step, 13.7], [A + step, 13.7], [A + step, 14.8], [A - step, 14.8]], 0);
      const behind = [...shape].reverse().map(([x, y]) => w(x, y, -0.25)).reverse();
      kit.plane([behind[0], behind[5], behind[4], behind[1]].reverse(), "boards/" + paint);
      kit.plane([behind[1], behind[4], behind[3], behind[2]].reverse(), "boards/" + paint);
      kit.fine(() => shape.slice(1).forEach(([x, y], i) => kit.beam(w(shape[i][0], shape[i][1], -0.1), w(x, y, -0.1), 0.4, 0.16, "plain/white")));
    }
    kit.solid(-A, -D, A, D);
    for (const g of [-1, 1]) {
      const [p, q] = g < 0 ? [[-A, D], [-A, -D]] : [[A, -D], [A, D]], l = 2 * D;
      kit.wall(p, q, EAVE, wall);
      range(15, (i) => { for (const s of [-0.55, 0.55]) opening(kit, p, q, { x: 2.6 + (i * (l - 5.2)) / 14 + s, y: 5.95, w: 0.62, h: 1.35, ring: 0.1, trim: "white", bars: [1, 2], lit: 0.15 }); });
    }
    kit.gable([-A, -D + 0.25, A, D - 0.25], EAVE, 5.6, { along: "v", over: 0.35, ends: [0, 0], skin: "roof/shingle", trim: "white" });
    // The great arched window with a tall one at each side.
    opening(kit, a, b, { x: at(0.2), y: 2.65, w: 6.3, h: 8.8, head: "round", sides: 14, ...glass, bars: [6, 8] });
    kit.fine(() => {
      const w = kit.onWall(a, b);
      for (const u of [-1.05, 1.45]) kit.bar(w, at(u) - 0.13, at(u) + 0.13, 2.65, 10.9, 0.1, "plain/white");
      for (const y of [4.1, 7.75]) kit.bar(w, at(-2.95), at(3.35), y, y + 0.24, 0.12, "plain/white");
    });
    for (const u of [-6.8, 7.15]) {
      opening(kit, a, b, { x: at(u), y: 2.6, w: 1.75, h: 5.2, ...glass, bars: [2, 6] });
      kit.fine(() => kit.bar(kit.onWall(a, b), at(u) - 0.87, at(u) + 0.87, 4.15, 4.35, 0.1, "plain/white"));
    }
    // The aisles are low, with flat roofs. At both ends they are a little higher, behind a board wall.
    for (const g of [-1, 1]) {
      const [l, r] = g < 0 ? [-B, -A] : [A, B], ends = [[-D, -D + 8.2, 4.05, 5.2], [-D + 8.2, D - 8.2, 3.7, 3.95], [D - 8.2, D, 4.05, 5.2]];
      ends.forEach(([v0, v1, z, top], i) => {
        const [p, q] = g < 0 ? [[l, v1], [l, v0]] : [[r, v0], [r, v1]], n = v1 - v0;
        kit.wall(p, q, top, wall);
        if (i !== 1) {
          kit.wall([l, v0], [r, v0], top, wall);
          kit.wall([r, v1], [l, v1], top, wall);
          kit.band(corners([l, v0, r, v1]), z - 0.18, z + 0.06, 0.32, "plain/white");
          const [s, t] = i ? [[r, v1], [l, v1]] : [[l, v0], [r, v0]];
          for (const x of [1.95, 4.15]) opening(kit, s, t, { x, y: 1.85, w: 0.75, h: 1.95, ring: 0.12, trim: "white", bars: [1, 2], lit: 0.2 });
        } else {
          kit.band([p, q], z - 0.05, z + 0.25, 0.4, "plain/white", { closed: false });
          for (const k of range(28, (j) => j)) if (k !== 13 && k !== 14) opening(kit, p, q, { x: 1.6 + (k * (n - 3.2)) / 27, y: 2.2, w: 0.7, h: 1.05, ring: 0.09, trim: "white", bars: [1, 2], lit: 0.15 });
          // The big door in the long side.
          kit.bar(kit.onWall(p, q), n / 2 - 1.7, n / 2 + 1.7, 0, 3.3, 0.06, "boards/brown");
        }
        kit.flat(corners([l, v0, r, v1]), top - (i === 1 ? 0 : 0.5), tar);
        kit.solid(l, v0, r, v1);
      });
    }
    // A door in the end of the right aisle, and the pipe of the stove.
    kit.fine(() => {
      kit.bar(kit.onWall([B, -D], [B, D]), 3.3, 4.3, 0, 2.6, 0.06, "plain/white");
      kit.steps([B, -D + 3.8], [1, 0], { wide: 2, skin: "plank" });
    });
    kit.stack([A - 2.2, -D + 26], 11, 15.4, { wide: 0.75, skin: "iron" });
    // The way in under the great window.
    kit.bar(kit.onWall(a, b), at(-0.9), at(1.3), 0, 2.45, 0.07, "boards/brown");
    kit.steps([0.2, -D], [0, -1], { wide: 3, skin: "plank" });
  });
});

// ---- the first water tower
register("uw-tank", (kit, record) => {
  const z = 17.6, w = [3.3, 2.05], side = (k) => w[0] + (w[1] - w[0]) * k, timber = "timber/weathered", n = 5;
  const leg = (i, k) => { const s = side(k); return [[-s, -s], [s, -s], [s, s], [-s, s]][i % 4].concat(z * k); };
  range(4, (i) => {
    const foot = leg(i, 0);
    foot[2] = kit.ground(foot[0], foot[1]) - 0.3;
    kit.beam(foot, leg(i, 1), 0.34, 0.34, timber);
    range(n, (j) => {
      const [a, b] = [(j + 0.15) / n, Math.min(1, (j + 1.15) / n)];
      kit.beam(leg(i, a), leg(i + 1, a), 0.16, 0.26, timber);
      kit.fine(() => {
        const mid = (k) => leg(i, k).map((x, c) => (x + leg(i + 1, k)[c]) / 2);
        kit.beam(leg(i, a), leg(i + 1, b), 0.1, 0.22, timber);
        kit.beam(leg(i + 1, a), leg(i, b), 0.1, 0.22, timber);
        if (!j) kit.beam([...mid(0).slice(0, 2), kit.ground(...mid(0).slice(0, 2)) - 0.3], mid(1), 0.24, 0.24, timber);
      });
    });
  });
  kit.box([-2.5, -2.5, z], [2.5, 2.5, z + 0.9], "boards/weathered", { under: true });
  kit.box([-2.9, -2.9, z + 0.9], [2.9, 2.9, z + 1.1], "deck/plank", { under: true });
  const e = corners([-2.85, -2.85, 2.85, 2.85]);
  e.forEach((p, i) => kit.rail(p, e[(i + 1) % 4], z + 1.1, { high: 1, pattern: "rail", skin: "weathered" }));
  kit.cylinder([0, 0], z + 1.1, z + 5.2, 2.15, 1.95, { sides: 20, skin: "boards/weathered" });
  kit.fine(() => range(7, (i) => kit.cylinder([0, 0], z + 1.35 + i * 0.55, z + 1.42 + i * 0.55, 2.17 - i * 0.027, 2.17 - i * 0.027, { sides: 20, skin: "iron", cap: false })));
});

// ---- the assay laboratory
register("uw-assay", (raw, record, plan) => {
  const w = plan.q.w / 2, d = plan.q.d / 2;
  return raised(raw, 0.4, [0, -d - 2], corners([-w, -d, w, d]), (kit) => {
    const wall = bare(kit, "clapboard", "white", "white", { corners: true, foot: "boards" }), glass = { ring: 0.12, trim: "white", bars: [2, 2], lit: 0.2 };
    const small = [-w, -d + 1.6, -w + 6, d], big = [w - 9, -d, w, d - 1], link = [small[2], d - 4.5, big[0], d - 1];
    volume(kit, small, 0, 3.05, wall, { roof: "gable", ridge: "in", rise: 2.7, over: 0.3 });
    volume(kit, big, 0, 4.2, wall, { roof: "gable", ridge: "in", rise: 3.2, over: 0.35 });
    volume(kit, link, 0, 2.5, { all: wall, left: null, right: null }, { roof: "flat" });
    for (const r of [small, big, link]) kit.solid(...r);
    const [, s1, s2] = corners(small), [, b1, b2] = corners(big), sl = long(s1, s2), bl = long(b1, b2);
    for (const x of [1.9, 4.8]) opening(kit, s1, s2, { x, y: 1, w: 0.8, h: 1.15, ...glass });
    kit.fine(() => kit.bar(kit.onWall(s1, s2), 6.3, 7.2, 0, 2.2, 0.05, "plain/white"));
    range(4, (i) => opening(kit, b1, b2, { x: ((i + 0.6) * bl) / 4.2, y: 0.95, w: 0.95, h: 2.7, ...glass, bars: [2, 4] }));
    const [b0, , , b3] = corners(big);
    range(3, (i) => opening(kit, b2, b3, { x: 1.6 + i * 2.9, y: 0.95, w: 0.95, h: 2.7, ...glass, bars: [2, 4] }));
    kit.fine(() => { for (const x of [5, 6.6]) kit.bar(kit.onWall(b0, b1), x - 0.09, x + 0.09, 4.6, 5.1, 0.02, "plain/black"); });
    kit.chimney([small[2] - 1.6, small[1] + 4], 4, 7.4, { wide: 1.1, deep: 0.8, skin: "brick/brick" });
    kit.stack([big[0] + 2.6, big[1] + 5], 5, 8.7, { wide: 0.4, skin: "iron" });
  });
});

// ---- Science Hall
register("uw-science", (raw) => {
  const H = 13.3, F = -16.7, R = 7.9, CV = -6, CU = 19.2, BACK = 6.8, E = 12.8, WW = 8.9, END = 28;
  return raised(raw, 1.75, [0, F - 6], corners([-H, F, H, BACK]), (kit) => {
    const paint = "brick", wall = bare(kit, "brick", paint, "sandstone"), glass = { ring: 0, trim: "sandstone", sash: "white", bars: [1, 2], lit: 0.25 }, slate = "slateroof/slateroof";
    const rows = [[0.9, 3.8], [5.2, 8.1], [9.7, 11.75]], cellar = [-1.15, -0.25];
    const belt = (path) => {
      kit.band(path, -2.6, 0.12, 0.1, STONE, { closed: false });
      for (const z of [4.7, 9.25]) kit.band(path, z, z + 0.16, 0.06, STONE, { closed: false });
      kit.band(path, E - 0.55, E - 0.1, 0.18, "plain/brown", { closed: false });
      kit.band(path, E - 0.1, E + 0.2, 0.75, "plain/brown", { closed: false });
    };
    const set = (a, b, xs, w = 1.45) => {
      for (const x of xs) rows.forEach(([y, t], i) => opening(kit, a, b, { x, y, w, h: t - y, head: i === 1 ? "round" : "flat", ...glass, lit: 0.25 }));
      kit.fine(() => { for (const x of xs) kit.bar(kit.onWall(a, b), x - w / 2, x + w / 2, ...cellar, 0.13, "plain/black"); });
    };
    const side = (path, spec) => path.slice(1).forEach((b, i) => {
      const a = path[i], l = long(a, b), n = spec(l, i);
      kit.wall(a, b, E, wall);
      if (n) set(a, b, range(n, (k) => ((k + 0.5) * l) / n), l < 4 ? 1.55 : 1.3);
    });
    // Round ends, each of eight sides of a circle, with a low cone and a lantern.
    const N = 8;
    for (const g of [-1, 1]) {
      const arc = range(N + 1, (i) => { const t = -Math.PI / 2 + (Math.PI * i) / N; return [g * (CU + R * Math.cos(t)), CV + R * Math.sin(t)]; });
      let path = [[g * H, CV - R], ...arc, [g * H, CV + R]];
      if (g < 0) path = path.reverse();
      side(path, (l) => (l < 3.5 ? 1 : 2));
      belt(path);
      kit.solid(...(g < 0 ? [-CU - R * 0.9, CV - R, -H, CV + R] : [H, CV - R, CU + R * 0.9, CV + R]));
      const c = [g * CU, CV], tip = [...c, E + 2.6];
      peak(kit, path, E + 0.15, tip, slate);
      kit.plane(g < 0 ? [[...path[0], E + 0.15], tip, [...path.at(-1), E + 0.15]].reverse() : [[...path[0], E + 0.15], tip, [...path.at(-1), E + 0.15]].reverse(), slate);
      kit.cylinder(c, E + 1.9, E + 3.5, 1.35, 1.35, { sides: 16, skin: "plain/white" });
      kit.fine(() => {
        kit.lathe(c, [[1.35, E + 3.5], [1.75, E + 3.7], [1.75, E + 4], [0.1, E + 4.25]], { sides: 16, skin: "tinroof/tin" });
        path.forEach((p, i) => { if (i && i < path.length - 1) kit.post(lerp(p, c, 0.02), E + 0.2, E + 1.3, 0.5, "white"); });
        path.slice(1).forEach((p, i) => kit.rail(path[i], p, E + 0.2, { high: 0.75, pattern: "rail", skin: "white" }));
      });
    }
    // The middle, whose front runs up to a gable.
    const G = 5.4;
    side([[-H, CV - R], [-H, F]], () => 1);
    side([[H, F], [H, CV - R]], () => 1);
    side([[-H, F], [-G, F]], () => 3);
    side([[G, F], [H, F]], () => 3);
    kit.wall([-G, F], [G, F], E, wall, { gable: 8.2 });
    side([[H, CV + R], [H, BACK], [WW, BACK]], () => 1);
    side([[-WW, BACK], [-H, BACK], [-H, CV + R]], () => 1);
    side([[WW, BACK], [WW, END], [-WW, END], [-WW, BACK]], (l) => Math.round(l / 3));
    belt([[-H, CV - R], [-H, F], [-G, F]]), belt([[G, F], [H, F], [H, CV - R]]);
    belt([[H, CV + R], [H, BACK], [WW, BACK], [WW, END], [-WW, END], [-WW, BACK], [-H, BACK], [-H, CV + R]]);
    kit.solid(-H, F, H, BACK), kit.solid(-WW, BACK, WW, END);
    const a = [-G, F], b = [G, F], put = (xs, y, w, h, head) => { for (const x of xs) opening(kit, a, b, { x: G + x, y, w, h, head, ...glass }); };
    put([-3.7, -2.5, -1, 0, 1, 2.5, 3.7], 9.6, 0.8, 2.6, "flat");
    put([-3.7, -2.5, -1, 0, 1, 2.5, 3.7], 5.6, 0.8, 2.3, "round");
    put([-1.65, -0.55, 0.55, 1.65], 13.4, 0.75, 2.7, "round");
    kit.fine(() => {
      for (const z of [12.95, 16.6, 18.4]) { const x = G * (1 - (z - E) / 8.2); kit.bar(kit.onWall(a, b), G - x, G + x, z, z + 0.14, 0.06, STONE); }
      for (const g of [-1, 1]) kit.beam([g * (G + 0.1), F, E - 0.1], [0, F, E + 8.4], 0.5, 0.25, STONE);
      kit.bar(kit.onWall(a, b), G - 0.08, G + 0.08, 17, 18.3, 0.06, "plain/sandstone");
    });
    kit.hip([-H, F, H, BACK], E + 0.15, 6.4, { over: 0.75, skin: slate, trim: "brown", ridge: "u" });
    kit.gable([-G, F, G, CV + 2], E, 8.2, { along: "v", over: 0.1, ends: [0.1, 0], skin: slate, trim: "sandstone" });
    kit.hip([-WW, BACK - 6, WW, END], E + 0.15, 5, { over: 0.6, skin: slate, trim: "brown" });
    const pale = { ...wall };
    for (const u of [-9.4, 9.4]) kit.dormer([u - 1.2, F + 2.3, u + 1.2, F + 5.4], "front", { z: E + 1.4, wide: 2.4, high: 1.6, rise: 1.5, deep: 3.4, facade: { ...pale, on: "shingles", paint: "shingle", bays: 1, window: "sash" } });
    // The porch: arches on heavy piers, a balustrade over them and wide steps.
    const pw = 5.2, v = F - 3.6, top = 5, box = [[-pw, F], [-pw, v], [pw, v], [pw, F]], stone = "ashlar/sandstone", n = 3;
    kit.solid(-pw, v, pw, F);
    kit.flat(corners([-pw, v, pw, F]), 0.05, "deck/plank");
    kit.flat(corners([-pw, v, pw, F]), top, "tinroof/tin");
    box.slice(1).forEach((q, i) => {
      const p = box[i], l = long(p, q), k = i === 1 ? n : 1, c = l / k, w = kit.onWall(p, q);
      kit.wall(p, q, 0.05, bare(kit, "ashlar", "sandstone", "sandstone"));
      kit.band([p, q], -2.6, 0, 0.06, stone, { closed: false });
      range(k, (j) => {
        const mid = (j + 0.5) * c, r = c / 2 - 0.5, turnz = 2.7, arc = range(9, (m) => [mid - r * Math.cos((Math.PI * m) / 8), turnz + r * Math.sin((Math.PI * m) / 8)]);
        for (const g of [-1, 1]) kit.quad(w(mid + (g < 0 ? -c / 2 : r), 0.05, 0), w(mid + (g < 0 ? -r : c / 2), 0.05, 0), w(mid + (g < 0 ? -r : c / 2), top, 0), w(mid + (g < 0 ? -c / 2 : r), top, 0), stone);
        arc.slice(1).forEach((m, h) => kit.quad(w(...arc[h], 0), w(...m, 0), w(m[0], top, 0), w(arc[h][0], top, 0), stone));
        kit.fine(() => kit.arch(p, q, { at: mid, foot: turnz, wide: 2 * r, high: r, thick: 0.3, out: 0.08, skin: stone, sides: 12 }));
      });
      kit.fine(() => range(k + 1, (j) => { const m = lerp(p, q, j / k); kit.post(m, 0, 2.7, 0.75, stone); kit.post(m, top, top + 1.25, 0.6, "white"); }));
      kit.rail(p, q, top, { high: 1.05, pattern: "spindles", skin: "white" });
    });
    kit.steps([0, v], [0, -1], { wide: 5.6, top: 0.05, skin: "ashlar/sandstone", tread: 0.34, solid: true });
    opening(kit, a, b, { x: G, y: 0.05, w: 1.9, h: 3.3, ...glass, trim: "brown", sash: "brown", ring: 0.14, bars: [2, 2], sill: false });
  });
});

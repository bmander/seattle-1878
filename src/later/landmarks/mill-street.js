// The shops round the crossing of Mill, Front and James in the last years before the fire of 6 June 1889,
// where the photographs DU to EC look at them.
//
// Measured with seattle/fits/fit_mill_street.py, from DV, DW and DY: the three wooden stores on the east side of
// Front Street, 602 to 606, with their corners, cornices, eaves, windows and boards, and the poles before them.
// docs/research/mill-street.md has the errors. Guesses: every colour, the backs, the ground floors in the shade
// of the awnings, and the words that the pictures leave unclear.
import { register } from "./index.js";
import { along, awning, front, outline, piers, span } from "./burnt-parts.js";

// Places of the scene in the frame of a record.
export function scene(record) {
  const t = ((record.turn ?? 0) * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), [x0, y0] = record.at ?? [0, 0];
  return { at: (x, y) => [(x - x0) * c + (y - y0) * s, (y - y0) * c - (x - x0) * s], up: (z) => z - record.floor };
}

// The deep cornice of a false front, with its ends closed by white boards. at: where the brackets stand, in metres from a.
function crown(kit, a, b, top, { out = 0.68, high = 1.05, at = [], skin = "plain/brown", ends = "plain/white", tip = true, wide = 0.16 } = {}) {
  const p = kit.onWall(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  kit.bar(p, 0, l, top - 0.17, top, out, skin);
  kit.fine(() => {
    kit.bar(p, 0.03, l - 0.03, top - 0.34, top - 0.17, out * 0.86, skin);
    kit.bar(p, 0.03, l - 0.03, top - 0.5, top - 0.34, out * 0.42, skin);
    kit.bar(p, 0, l, top - high, top - high + 0.09, 0.09, skin);
    for (const x of at) {
      const bar = (z0, z1, o, w = wide) => kit.bar(p, x - w / 2, x + w / 2, z0, z1, o, skin);
      bar(top - 0.62, top - 0.3, out * 0.8);
      bar(top - 0.8, top - 0.6, out * 0.52);
      bar(top - high, top - 0.78, out * 0.3);
      bar(top - high - 0.3, top - high, 0.13, wide * 0.7);
    }
    // The end of the moulding is a sawn board.
    for (const [x, w] of [[-0.02, 1], [l + 0.02, -1]]) {
      const cut = [[0, 0], [out, 0], [out, -0.17], [out * 0.84, -0.3], [out * 0.8, -0.44], [out * 0.55, -0.5], [out * 0.5, -0.68], [out * 0.28, -0.74], [out * 0.2, -0.95], [0, -high]];
      const q = cut.map(([o, z]) => p(x, top + z, o));
      kit.plane(w > 0 ? q : q.reverse(), ends);
    }
    if (tip) kit.bar((u, z, o) => p(u, z, o + out - 0.1), 0.02, 0.1, top, top + 0.3, 0.08, skin);
  });
}

// The return of a false front where it stands above the roof behind it.
function wing(kit, a, b, z0, z1, deep, skin, side) {
  const p = kit.onWall(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const c = [p(0, 0, -deep), p(l, 0, -deep)].map((q) => q.slice(0, 2));
  kit.wall(c[1], c[0], z1 - z0, skin, { from: z0, relief: false });
  for (const [q, r] of [[c[0], a], [b, c[1]]]) kit.quad([...q, z0], [...r, z0], [...r, z1], [...q, z1], side);
  kit.quad([...a, z1], [...b, z1], [...c[1], z1], [...c[0], z1], "tinroof/tin");
}

// A sash window with its cap on two brackets. x is its middle, z the sill.
function sash(kit, p, x, z, wide, high, { trim = "plain/brown", cap = 0.24, lights = 1, out = 0.05 } = {}) {
  const h = wide / 2, m = z + high / 2;
  kit.bar(p, x - h - 0.12, x + h + 0.12, z - 0.08, z + high + 0.1, out, trim);
  for (const [z0, z1] of [[z, m - 0.02], [m + 0.03, z + high]]) kit.plane([p(x - h, z0, out + 0.01), p(x + h, z0, out + 0.01), p(x + h, z1, out + 0.01), p(x - h, z1, out + 0.01)], "glass/black");
  for (let i = 1; i < lights; i++) kit.bar(p, x - h + (wide * i) / lights - 0.02, x - h + (wide * i) / lights + 0.02, z, z + high, out + 0.03, trim);
  kit.bar(p, x - h - 0.16, x + h + 0.16, z - 0.14, z - 0.05, out + 0.07, trim);
  if (cap) {
    kit.bar(p, x - h - 0.22, x + h + 0.22, z + high + 0.16, z + high + 0.16 + cap * 0.45, cap + 0.12, trim);
    kit.bar(p, x - h - 0.14, x + h + 0.14, z + high + 0.06, z + high + 0.16, cap * 0.5 + 0.06, trim);
    for (const s of [-1, 1]) kit.bar(p, x + s * (h + 0.09) - 0.05, x + s * (h + 0.09) + 0.05, z + high - 0.22, z + high + 0.16, cap * 0.62 + 0.05, trim);
  }
}

// A square chimney of brick with a collar.
function stackOf(kit, [u, v], z0, z1, wide, skin = "brick/darkbrick") {
  const h = wide / 2;
  kit.box([u - h, v - h, z0], [u + h, v + h, z1], skin);
  kit.fine(() => {
    kit.box([u - h - 0.05, v - h - 0.05, z1 - 0.34], [u + h + 0.05, v + h + 0.05, z1 - 0.05], skin, { under: true });
    kit.box([u - h * 0.75, v - h * 0.75, z1], [u + h * 0.75, v + h * 0.75, z1 + 0.05], "plain/black");
  });
}

// A telegraph pole, its arms at metres from the top, each half as long as `half` says.
export function pole(kit, at, foot, top, { thick = 0.3, arms = [], way = [1, 0], half = 0.95, skin = "timber/pile", slant = [0, 0], pins = 3 } = {}) {
  const high = top - foot, on = (z) => [at[0] - slant[0] * (top - z), at[1] - slant[1] * (top - z), z];
  kit.beam(on(foot), on(foot + high * 0.5), thick, thick, skin, { ends: false });
  kit.beam(on(foot + high * 0.5), on(top), thick * 0.78, thick * 0.78, skin);
  kit.fine(() => {
    for (const a of arms) {
      const d = typeof a === "number" ? { down: a } : a, w = d.way ?? way, h = d.half ?? half, c = on(top - d.down);
      kit.beam([c[0] - w[0] * h, c[1] - w[1] * h, c[2]], [c[0] + w[0] * h, c[1] + w[1] * h, c[2]], 0.1, 0.12, skin);
      for (let i = 0; i < 2 * pins; i++) {
        const s = (i + 0.5) / pins - 1;
        kit.beam([c[0] + w[0] * h * s, c[1] + w[1] * h * s, c[2] + 0.05], [c[0] + w[0] * h * s, c[1] + w[1] * h * s, c[2] + 0.2], 0.05, 0.05, "plain/bottle");
      }
    }
  });
}

// A flat roof over the walk, on thin posts at the curb.
function shelter(kit, a, b, z, { out = 3, drop = 0.35, skin = "plain/tan", posts = [], thick = 0.13, post = "plain/white" } = {}) {
  const p = kit.onWall(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  kit.quad(p(0, z, out), p(l, z, out), p(l, z + drop, 0), p(0, z + drop, 0), "tinroof/tin");
  kit.quad(p(l, z - 0.06, out), p(0, z - 0.06, out), p(0, z + drop - 0.06, 0), p(l, z + drop - 0.06, 0), "boards/weathered");
  kit.fine(() => {
    kit.bar((x, y, o) => p(x, y, o + out - 0.06), 0, l, z - 0.24, z + 0.03, 0.06, skin);
    for (const x of posts) {
      const q = p(x, 0, out - 0.12), g = kit.ground(q[0], q[1]);
      kit.post(q.slice(0, 2), Math.max(g, -0.6), z - 0.05, thick, post);
    }
  });
  return p;
}

const storefront = (kit, a, b, high, paint, trim, bays, door) => kit.wall(a, b, high, kit.facade({ on: "plain", paint, trim, storeys: 1, first: high, bays, ground: "shop", door, window: "none", top: "none", lit: 0.35, foot: "boards" }));

// 602 Front, at the corner of James.
register("mill-street-corner-store", (kit, record) => {
  const { at, up } = scene(record), [w, d] = record.size, h = w / 2, f = -d / 2, b = d / 2;
  const eave = up(-43.05), ridge = up(-41.05), brow = up(-41.02), floor = up(-46.3), wood = { on: "clapboard", paint: "tan", trim: "white", foot: "boards" };
  const plain = kit.facade({ ...wood, storeys: 1, bays: 0, window: "none", corners: false });
  kit.wall([h, f], [h, b], eave, plain);
  kit.wall([h, b], [-h, b], eave, kit.facade({ ...wood, storeys: 2, bays: 2, window: "sash", ground: "door" }), { gable: ridge - eave });
  kit.wall([-h, b], [-h, f], eave, plain);
  kit.gable([-h, f + 0.3, h, b], eave, ridge - eave, { along: "v", over: 0.18, ends: [0, 0.25], skin: "roof/shingle", trim: "weathered" });
  kit.wall([-h, f], [h, f], brow - floor, plain, { from: floor });
  storefront(kit, [-h, f], [h, f], floor, "tan", "brown", 3, 1);
  wing(kit, [-h, f], [h, f], eave - 0.3, brow, 0.25, plain, "clapboard/white");
  const north = (y) => at(0, y)[0] + h;
  crown(kit, [-h, f], [h, f], brow, { at: [0.12, north(-582.7), north(-585.2), w - 0.12] });
  stackOf(kit, at(-301.35, -584.3), ridge - 0.5, up(-40.4), 0.48);
  kit.fine(() => {
    const p = kit.onWall([-h, f], [h, f]), s = kit.onWall([h, f], [h, b]), e = (x) => at(x, 0)[1] + d / 2;
    for (const y of [-581.45, -583.95, -586.35]) sash(kit, p, north(y), up(-45.3), 0.8, 1.95, { cap: 0.36, trim: "plain/brown" });
    kit.bar(p, 0, w, up(-45.5), up(-45.42), 0.06, "plain/brown");
    // The board over the shop leans out, with a cap that ends white.
    const [z0, z1] = [up(-46.42), up(-45.5)], l = 0.15, r = w - 0.1;
    kit.quad(p(l, z0, 0.3), p(r, z0, 0.3), p(r, z1, 0.75), p(l, z1, 0.75), "plain/black");
    kit.bar(p, l - 0.05, r + 0.05, z1, z1 + 0.08, 0.8, "plain/brown");
    kit.quad(p(r, z0, 0), p(r, z0, 0.3), p(r, z1, 0.75), p(r, z1, 0), "plain/brown");
    kit.bar(p, r - 0.02, r + 0.1, up(-46.2), up(-45.95), 0.66, "plain/white");
    kit.bar(p, l, r, z0 - 0.14, z0, 0.5, "plain/brown");
    // A rolled awning with a fringe that hangs down at the corner.
    kit.bar(p, 0.4, r - 0.1, z0 - 0.36, z0 - 0.14, 0.62, "canvas/canvas");
    for (const [o, l1] of [[0.62, 1.5], [0.5, 1.9], [0.4, 1.3]]) kit.quad(p(r - 0.24, z0 - l1, o - 0.05), p(r - 0.1, z0 - l1 + 0.1, o + 0.08), p(r - 0.1, z0 - 0.2, o + 0.1), p(r - 0.3, z0 - 0.2, o - 0.05), "canvas/canvas");
    // The south wall: corner board, frieze, gutter, windows.
    kit.bar(s, 0, 0.15, -0.2, eave, 0.03, "plain/white");
    kit.bar(s, 0, d, eave - 0.24, eave - 0.02, 0.05, "plain/weathered");
    kit.bar(s, 0.1, d, eave - 0.03, eave + 0.09, 0.26, "plain/weathered");
    for (const x of [4.31, 7.6, 10.9]) sash(kit, s, x - 0.6, up(-45.36), 0.72, 1.56, { cap: 0, trim: "plain/cream", lights: 2 });
    // A sill board where a third window was closed, as DW has it.
    kit.bar(s, 6.5, 7.6, up(-46), up(-45.8), 0.05, "plain/cream");
    const sign = (text, x0, x1, z, high, more) => kit.letters(text, [h, f + x0], [h, f + x1], up(z), high, more);
    sign("JAMES ST", 0.32, 0.74, -47.02, 0.09, { ink: "black", board: "white", out: 0.04 });
    sign("G.C.PHINNEY & CO.", 0.2, 0.95, -47.27, 0.12, { ink: "white", board: "black", out: 0.04 });
    sign("REAL ESTATE", 0.2, 0.95, -47.4, 0.12, { ink: "white", board: "black", out: 0.04 });
    // The bill board along James: a frame of boards, a strip of letters and the pictures under it.
    const end = 11.8, z = (v) => up(v);
    kit.bar(s, 0.16, end, z(-50), z(-47.58), 0.04, "plain/weathered");
    const sheet = (x0, x1, a0, a1, skin, out = 0.05) => kit.plane([s(x0, z(a0), out), s(x1, z(a0), out), s(x1, z(a1), out), s(x0, z(a1), out)], skin);
    const line = (text, x0, x1, v, high, ink, board, font = 0) => kit.letters(text, [h, f + x0], [h, f + x1], z(v), high, { ink, board, out: 0.07, font });
    const show = record.bills ?? {};
    // Baird's minstrels, in DV.
    kit.during(1800, show.nellie ?? 1887.1, () => {
      sheet(0.18, 3.9, -48.3, -47.72, "plain/cream");
      line("I.W.BAIRD'S", 0.25, 3.85, -48.27, 0.52, "maroon", undefined, 1);
      sheet(0.18, 2.72, -49.95, -48.36, "plain/tan");
      sheet(2.85, 5.3, -50, -48.36, "plain/olive");
      sheet(5.4, 8, -50, -48.36, "plain/tan");
      // Two pictures of players on a stage. DV shows figures, no more can be read.
      for (const [x, tall, skin] of [[0.7, 1.05, "white"], [1.05, 0.9, "maroon"], [1.55, 1.1, "white"], [1.95, 1, "black"], [2.3, 0.95, "white"], [3.3, 1.1, "maroon"], [3.75, 1.2, "tan"], [4.3, 1.15, "white"], [4.75, 1, "black"], [5.9, 1.1, "white"], [6.5, 1, "maroon"], [7.2, 1.1, "black"]]) {
        kit.plane([s(x - 0.13, z(-49.9), 0.055), s(x + 0.13, z(-49.9), 0.055), s(x + 0.15, z(-49.9) + tall * 0.72, 0.055), s(x - 0.15, z(-49.9) + tall * 0.72, 0.055)], "plain/" + skin);
        kit.plane(Array.from({ length: 8 }, (_, i) => s(x + 0.085 * Math.cos((i * Math.PI) / 4), z(-49.9) + tall * 0.84 + 0.1 * Math.sin((i * Math.PI) / 4), 0.055)), "plain/buff");
      }
      sheet(0.2, 2.7, -48.75, -48.4, "plain/sage", 0.053);
    });
    // Nellie Boyd, in DW.
    kit.during(show.nellie ?? 1887.1, 1900, () => {
      sheet(0.02, 0.98, -47.92, -47.6, "plain/cream");
      sheet(1.5, 8.6, -48.2, -47.62, "plain/buff");
      line("NELLIE BOYD IN PASSION'S", 3.1, 8.5, -48.17, 0.52, "black", undefined, 1);
      sheet(0.02, 0.98, -49.92, -48.22, "plain/cream");
      for (const [text, v, high] of [["CROWDED HOUSES", -48.5, 0.13], ["AND THE FOUR", -48.68, 0.11], ["NELLIE", -48.93, 0.23], ["BOYD", -49.27, 0.32], ["STRONG COMPANY", -49.43, 0.12]]) line(text, 0.06, 0.95, v, high, "black");
      // The rest of the bill is too small to read.
      for (const v of [-49.58, -49.7, -49.82]) kit.bar(s, 0.2, 0.8, up(v), up(v) + 0.05, 0.055, "plain/black");
      sheet(1.02, 1.5, -49.9, -48.25, "plain/brown");
      sheet(1.62, 5.3, -50, -48.25, "plain/grey");
      sheet(5.4, 7.4, -50, -48.25, "plain/brown");
      sheet(7.5, 9.4, -50, -48.25, "plain/weathered");
      for (const [x, v, skin] of [[1.25, -48.8, "white"], [3.1, -49.1, "buff"], [3.7, -49, "white"], [4.85, -48.7, "cream"], [6.8, -48.95, "cream"], [7.8, -48.9, "white"], [8.5, -49, "buff"]]) {
        kit.plane([s(x - 0.2, z(-49.95), 0.055), s(x + 0.2, z(-49.95), 0.055), s(x + 0.12, z(v - 0.12), 0.055), s(x - 0.12, z(v - 0.12), 0.055)], "plain/" + (skin === "white" ? "tan" : "maroon"));
        kit.plane(Array.from({ length: 8 }, (_, i) => s(x + 0.1 * Math.cos((i * Math.PI) / 4), z(v) + 0.13 * Math.sin((i * Math.PI) / 4), 0.056)), "plain/" + skin);
      }
    });
  });
});

// 604 Front, a plain front with two narrow windows over the dress maker.
register("mill-street-604", (kit, record) => {
  const { at, up } = scene(record), [w, d] = record.size, h = w / 2, f = -d / 2, b = d / 2;
  const top = up(-41.6), floor = up(-46.1), wood = { on: "clapboard", paint: "grey", trim: "white", foot: "boards" };
  const plain = kit.facade({ ...wood, storeys: 1, bays: 0, window: "none", corners: false });
  storefront(kit, [-h, f], [h, f], floor, "grey", "brown", 3, 1);
  kit.wall([-h, f], [h, f], top - floor, plain, { from: floor });
  kit.wall([h, f], [h, b], top - 0.5, plain, { top: [[d, top - 0.9], [0, top]] });
  kit.wall([h, b], [-h, b], top - 0.9, kit.facade({ ...wood, storeys: 2, bays: 2, window: "sash", ground: "door" }));
  kit.wall([-h, b], [-h, f], top - 0.5, plain, { top: [[d, top], [0, top - 0.9]] });
  kit.quad([-h, f, top - 0.02], [h, f, top - 0.02], [h, b, top - 0.9], [-h, b, top - 0.9], "tarroof/tar");
  const p = kit.onWall([-h, f], [h, f]), n = (y) => at(0, y)[0] + h;
  kit.bar(p, 0, w, top - 0.02, top + 0.12, 0.42, "plain/weathered");
  kit.fine(() => {
    kit.bar(p, 0, w, top - 0.2, top - 0.02, 0.16, "plain/weathered");
    kit.bar(p, w - 0.2, w, floor, top - 0.2, 0.04, "plain/white");
    kit.bar(kit.onWall([h, f], [h, b]), 0, 0.2, 0, top - 0.2, 0.04, "plain/white");
    for (const y of [-572.6, -576.65]) sash(kit, p, n(y), up(-45.55), 0.66, 1.75, { cap: 0.14, trim: "plain/weathered" });
    kit.bar(p, 0.5, w - 0.4, up(-47.35), up(-47.05), 0.1, "plain/brown");
  });
  // The roof over the walk starts north of the corner store and runs on to 606.
  const q = shelter(kit, [-h, f], [h - 0.35, f], up(-46.28), { posts: [0.3, w - 1.2], out: 3.1, post: "plain/weathered" });
  kit.fine(() => {
    const l = w - 0.35, x0 = l - 3.6, x1 = l - 0.25, z = up(-46.95);
    kit.bar((x, y, o) => q(x, y, o + 2.95), x0, x1, z, z + 0.36, 0.08, "plain/black");
    kit.letters("DRESS MAKING", q(x0 + 0.05, 0, 3.05).slice(0, 2), q(x1 - 0.05, 0, 3.05).slice(0, 2), z + 0.06, 0.25, { ink: "white", board: "black", out: 0.02 });
  });
});

// 606 Front, with a raised middle over its cornice.
register("mill-street-606", (kit, record) => {
  const { at, up } = scene(record), [w, d] = record.size, h = w / 2, f = -d / 2, b = d / 2;
  const eave = up(-42.6), ridge = up(-40.25), brow = up(-40.42), floor = up(-46.1), wood = { on: "clapboard", paint: "buff", trim: "white", foot: "boards" };
  const plain = kit.facade({ ...wood, storeys: 1, bays: 0, window: "none", corners: false });
  storefront(kit, [-h, f], [h, f], floor, "buff", "brown", 3, 1);
  kit.wall([-h, f], [h, f], brow - floor, plain, { from: floor });
  kit.wall([h, f], [h, b], eave, plain);
  kit.wall([h, b], [-h, b], eave, kit.facade({ ...wood, storeys: 2, bays: 2, window: "sash", ground: "door" }), { gable: ridge - eave });
  kit.wall([-h, b], [-h, f], eave, plain);
  kit.gable([-h, f + 0.3, h, b], eave, ridge - eave, { along: "v", over: 0.2, ends: [0, 0.25], skin: "roof/shingle", trim: "weathered" });
  wing(kit, [-h, f], [h, f], eave - 0.3, brow, 0.25, plain, "clapboard/white");
  crown(kit, [-h, f], [h, f], brow, { at: [0.14, w * 0.27, w * 0.5, w * 0.73, w - 0.14], out: 0.75 });
  // The raised part stands on the cornice, from the south end nearly to the north one.
  const [x0, x1] = [1.1, w - 0.02], p = kit.onWall([-h, f], [h, f]), hat = up(-39.62);
  kit.box([-h + x0, f - 0.4, brow], [-h + x1, f + 0.12, hat], "clapboard/buff");
  kit.fine(() => {
    kit.bar(p, x0 - 0.06, x1 + 0.06, hat, hat + 0.09, 0.5, "plain/weathered");
    kit.bar(kit.onWall([-h + x1, f - 0.4], [-h + x1, f + 0.12]), 0, 0.52, brow, hat, 0.03, "plain/white");
    for (const x of [w * 0.3, w * 0.7]) for (const s of [-0.43, 0.43]) sash(kit, p, x + s, up(-45.3), 0.6, 1.9, { cap: 0.3, trim: "plain/brown" });
    kit.bar(p, w - 3.9, w - 0.5, up(-46.05), up(-45.35), 0.12, "plain/white");
    kit.letters("MERCHANT", p(w - 3.8, 0, 0).slice(0, 2), p(w - 0.6, 0, 0).slice(0, 2), up(-45.68), 0.26, { ink: "black", board: "white", out: 0.14 });
    kit.letters("TAILOR", p(w - 3.8, 0, 0).slice(0, 2), p(w - 0.6, 0, 0).slice(0, 2), up(-46.02), 0.3, { ink: "black", board: "white", out: 0.14 });
  });
  shelter(kit, [-h, f], [h, f], up(-46.28), { posts: [0.25], out: 3.1, post: "plain/weathered" });
});

// 608 and 610 Front, two low shops with stepped fronts.
register("mill-street-low-shops", (kit, record) => {
  const { at, up } = scene(record), [w, d] = record.size, h = w / 2, f = -d / 2, b = d / 2, floor = up(-46);
  const m = at(0, -555.95)[0], wood = { on: "clapboard", trim: "white", foot: "boards", storeys: 1, bays: 0, window: "none" };
  for (const [l, r, paint, top, step] of [[-h, m, "tan", up(-44.05), 0.55], [m, h, "weathered", up(-44.95), 0.45]]) {
    const plain = kit.facade({ ...wood, paint }), back = top - 0.9, wide = r - l;
    storefront(kit, [l, f], [r, f], floor, paint, "brown", 2, 1);
    kit.wall([l, f], [r, f], top - floor, plain, { from: floor, relief: false });
    kit.wall([r, f], [r, b], back, plain, { top: [[d, back - 0.6], [0.3, back], [0.3, top], [0, top]] });
    kit.wall([r, b], [l, b], back - 0.6, kit.facade({ ...wood, paint, bays: 1, window: "sash", ground: "door" }));
    kit.wall([l, b], [l, f], back, plain, { top: [[d, top], [d - 0.3, top], [d - 0.3, back], [0, back - 0.6]] });
    kit.quad([l, f + 0.2, back], [r, f + 0.2, back], [r, b, back - 0.6], [l, b, back - 0.6], "roof/shingle");
    kit.quad([r, f + 0.3, back], [l, f + 0.3, back], [l, f + 0.3, top], [r, f + 0.3, top], "boards/weathered");
    kit.box([l + wide * 0.28, f - 0.02, top - 0.05], [r - wide * 0.28, f + 0.2, top + step], "clapboard/" + paint);
    kit.fine(() => {
      const p = kit.onWall([l, f], [r, f]);
      for (const [x0, x1, z] of [[0, wide * 0.28, top], [wide * 0.28 - 0.05, wide * 0.72 + 0.05, top + step], [wide * 0.72, wide, top]]) kit.bar(p, x0, x1, z - 0.04, z + 0.08, 0.2, "plain/weathered");
    });
  }
  shelter(kit, [-h, f], [h, f], up(-46.2), { posts: [0.4, w * 0.45, w - 0.5], out: 2.9, skin: "plain/weathered" });
  kit.fine(() => {
    // A board hangs under the roof with BATHS on it, in DV and DW.
    const p = kit.onWall([-h, f], [h, f]), x = w * 0.45;
    kit.box([-h + x - 0.03, f - 2.7, up(-46.9)], [-h + x + 0.03, f - 1.2, up(-46.45)], "plain/white", { under: true });
    kit.letters("BATHS", [-h + x + 0.03, f - 2.65], [-h + x + 0.03, f - 1.25], up(-46.82), 0.3, { ink: "black", board: "white", out: 0.02 });
  });
});

// The hall of the Masons with the front that it had by then: a false one with two cornices and a pediment.
register("mill-street-masonic-hall", (kit, record) => {
  const { up } = scene(record), [w, d] = record.size, h = w / 2, f = -d / 2, b = d / 2;
  const eave = up(-42.05), ridge = up(-39.62), brow = up(-39.45), floor = up(-45.4), wood = { on: "clapboard", paint: "buff", trim: "white", foot: "boards" };
  const plain = kit.facade({ ...wood, storeys: 1, bays: 0, window: "none" }), side = kit.facade({ ...wood, paint: "weathered", storeys: 2, bays: 4, window: "old", ground: "blank", door: 1 });
  storefront(kit, [-h, f], [h, f], floor, "buff", "brown", 3, 1);
  kit.wall([-h, f], [h, f], brow - floor, plain, { from: floor });
  kit.wall([h, f], [h, b], eave, side);
  kit.wall([h, b], [-h, b], eave, kit.facade({ ...wood, paint: "weathered", storeys: 2, bays: 3, window: "old", ground: "door" }), { gable: ridge - eave });
  kit.wall([-h, b], [-h, f], eave, side);
  kit.gable([-h, f + 0.4, h, b], eave, ridge - eave, { along: "v", over: 0.35, ends: [0, 0.3], skin: "roof/shingle", trim: "white" });
  wing(kit, [-h, f], [h, f], floor, brow, 0.55, plain, "plain/white");
  const at = [0.15, w * 0.24, w * 0.5, w * 0.76, w - 0.15], p = kit.onWall([-h, f], [h, f]);
  crown(kit, [-h, f], [h, f], brow, { at, out: 0.85, high: 1.1 });
  crown(kit, [-h, f], [h, f], brow - 1.1, { at, out: 0.75, high: 0.7, tip: false, wide: 0.12 });
  kit.pediment(p(w * 0.18, 0, 0.55).slice(0, 2), p(w * 0.82, 0, 0.55).slice(0, 2), brow, 0.62, { out: 0.3, skin: "buff", trim: "white" });
  kit.fine(() => {
    // The knob on the pediment, and three narrow windows.
    kit.box([-0.2, f - 0.75, brow + 0.55], [0.2, f - 0.4, brow + 0.9], "plain/tan");
    kit.box([-0.12, f - 0.72, brow + 0.9], [0.12, f - 0.43, brow + 1.05], "plain/tan");
    for (const x of [0.22, 0.5, 0.78]) sash(kit, p, w * x, up(-44.95), 0.8, 2.1, { cap: 0.2, trim: "plain/brown" });
  });
  stackOf(kit, [0.2, f + 11.8], ridge - 0.4, ridge + 0.8, 0.5);
  shelter(kit, [-h, f], [h, f], up(-45.4), { posts: [0.3, w - 0.3], out: 2.9, skin: "plain/white" });
  kit.fine(() => {
    // The sign of a gun maker: a rifle some 4 m long on a wire, and the pole of a barber at the curb.
    const a = [h - 1.6, f - 3.5, up(-46.1)], c = [h + 3.2, f - 3.6, up(-49.1)], on = (s) => a.map((x, i) => x + (c[i] - x) * s);
    kit.beam(on(0), on(0.68), 0.07, 0.07, "plain/iron");
    kit.beam(on(0.6), on(0.8), 0.13, 0.17, "plain/brown");
    kit.beam(on(0.8), on(1), 0.12, 0.34, "plain/tan");
    kit.beam(on(0.5), [on(0.5)[0], on(0.5)[1], up(-45.4)], 0.02, 0.02, "plain/iron");
    const q = [h - 5.2, f - 2.7], foot = kit.ground(...q);
    for (let i = 0; i < 9; i++) kit.box([q[0] - 0.09, q[1] - 0.09, foot + 0.6 + i * 0.22], [q[0] + 0.09, q[1] + 0.09, foot + 0.82 + i * 0.22], i % 2 ? "plain/white" : "plain/maroon");
    kit.box([q[0] - 0.28, q[1] - 0.28, foot], [q[0] + 0.28, q[1] + 0.28, foot + 0.6], "plain/white");
    kit.lathe(q, [[0.05, foot + 2.58], [0.13, foot + 2.68], [0.02, foot + 2.82]], { sides: 8, skin: "plain/gold" });
  });
});

// The low shops between the Masonic Hall and Yesler Hall, with one stepped front of boards and a cover over the walk.
register("mill-street-stepped-shops", (kit, record) => {
  const { up } = scene(record), [w, d] = record.size, h = w / 2, f = -d / 2, b = d / 2, step = h - 9.6, floor = up(-45.3);
  const wood = { on: "clapboard", paint: "tan", trim: "brown", foot: "boards" }, plain = kit.facade({ ...wood, storeys: 1, bays: 0, window: "none" });
  const back = kit.facade({ ...wood, paint: "weathered", storeys: 1, bays: 3, window: "old", ground: "door" });
  // From the hall north: the wide part, then the higher one.
  for (const [l, r, top, n] of [[step, h, up(-42.35), 3], [-h, step, up(-41.7), 2]]) {
    const p = kit.onWall([l, f], [r, f]), eave = top - 1.5;
    storefront(kit, [l, f], [r, f], floor, "buff", "brown", n, 1);
    kit.wall([l, f], [r, f], top - floor, plain, { from: floor });
    kit.wall([r, f], [r, b], eave, plain, { relief: false });
    kit.wall([r, b], [l, b], eave, back);
    kit.wall([l, b], [l, f], eave, plain, { relief: false });
    kit.quad([l, f + 0.1, top], [r, f + 0.1, top], [r, f + 0.1, eave - 0.1], [l, f + 0.1, eave - 0.1], "boards/weathered");
    kit.quad([r, f + 0.1, eave - 0.1], [l, f + 0.1, eave - 0.1], [l, f + 0.1, top], [r, f + 0.1, top], "boards/weathered");
    kit.flat([[l, f + 0.1], [r, f + 0.1], [r, b], [l, b]], eave - 0.1, "tarroof/tar");
    kit.fine(() => {
      kit.bar(p, 0, r - l, top - 0.02, top + 0.1, 0.16, "plain/brown");
      kit.bar(p, 0, 0.14, floor, top, 0.06, "plain/tan");
      for (const [x, o] of [[0.27, -0.45], [0.27, 0.45], [0.73, -0.45], [0.73, 0.45]]) sash(kit, p, (r - l) * x + o, up(-44.75), 0.55, 1.35, { cap: 0.12, trim: "plain/brown" });
    });
  }
  kit.fine(() => kit.lathe([step - 6.2, f + 0.3], [[0.16, up(-41.7)], [0.08, up(-41.45)], [0.2, up(-41.25)], [0.07, up(-41)], [0.02, up(-40.6)]], { sides: 7, skin: "plain/brown" }));
  shelter(kit, [-h, f], [h, f], up(-45.05), { posts: [0.3, 9, w - 0.3], out: 3, skin: "plain/white" });
  // IQ looks down on the roofs behind the front. The one beside the hall falls to the south from the hall, and
  // ends 11 m from the street. Its chimneys and the pipe are those of IQ.
  const at = scene(record).at, slope = (y0, z0, y1, z1, x1) => {
    const [a, b, c, e] = [at(-307.9, y0), at(x1, y0), at(x1, y1), at(-307.9, y1)];
    kit.plane([[...a, up(z0)], [...b, up(z0)], [...c, up(z1)], [...e, up(z1)]], "roof/shingle");
  };
  slope(-531.6, -42.95, -523.2, -42.15, -297.4);
  slope(-541, -43.75, -531.6, -42.95, -297.4);
  stackOf(kit, at(-303.4, -528.6), up(-43.4), up(-41.5), 0.8);
  stackOf(kit, at(-297.8, -527), up(-43.4), up(-40.4), 0.5);
  // In 1885 a gallery with a railing stood before the higher part at the height of its roof, with a tall flagpole.
  kit.during(1884, 1886.2, () => {
    const g = up(-43), [x0, x1, x2, y0, y1] = [-311.6, -309.7, -308.3, -531.2, -525.3], rect = (a, b, c, e) => { const p = at(a, b), q = at(c, e); return [[Math.min(p[0], q[0]), Math.min(p[1], q[1]), g - 0.14], [Math.max(p[0], q[0]), Math.max(p[1], q[1]), g]]; };
    kit.box(...rect(x0, y0, x1, y1), "boards/weathered", { under: true });
    kit.box(...rect(x1, y1 - 1, x2, y1), "boards/weathered", { under: true });
    for (const y of [y0, y1]) kit.post(at(x0 + 0.1, y), Math.max(-0.6, kit.ground(...at(x0 + 0.1, y))), g, 0.14, "plain/white");
    kit.rail(at(x0, y0), at(x0, y1), g, { high: 0.95, skin: "white" });
    kit.rail(at(x0, y1), at(x1, y1), g, { high: 0.95, skin: "white" });
    kit.rail(at(x1, y0), at(x0, y0), g, { high: 0.95, skin: "white" });
    kit.fine(() => kit.lathe(at(-309.6, -525.6), [[0.11, g], [0.09, g + 6], [0.05, up(-31.4)], [0.12, up(-31.3)], [0.02, up(-31.1)]], { sides: 7, skin: "plain/white" }));
  });
});

// The false front that Yesler Hall got on Front Street, with one deep cornice on brackets.
register("mill-street-hall-front", (kit, record) => {
  const { up } = scene(record), [w, d] = record.size, h = w / 2, f = -d / 2, b = d / 2, brow = up(-37.6), eave = up(-41), ridge = up(-38.75), floor = up(-45.2);
  const wood = { on: "clapboard", paint: "tan", trim: "white", foot: "boards" }, plain = kit.facade({ ...wood, storeys: 1, bays: 0, window: "none" }), side = kit.facade({ ...wood, paint: "weathered", storeys: 2, bays: 3, window: "old" });
  storefront(kit, [-h, f], [h, f], floor, "buff", "brown", 3, 1);
  kit.wall([-h, f], [h, f], brow - floor, plain, { from: floor });
  kit.wall([h, f], [h, b], eave, side);
  kit.wall([h, b], [-h, b], eave, side, { gable: ridge - eave });
  kit.wall([-h, b], [-h, f], eave, side);
  kit.gable([-h, f + 0.4, h, b], eave, ridge - eave, { along: "v", over: 0.3, ends: [0, 0.2], skin: "roof/shingle", trim: "white" });
  wing(kit, [-h, f], [h, f], floor, brow, 0.5, plain, "plain/white");
  crown(kit, [-h, f], [h, f], brow, { at: [0.15, w * 0.25, w * 0.5, w * 0.75, w - 0.15], out: 0.85, high: 1.1 });
  kit.fine(() => {
    const p = kit.onWall([-h, f], [h, f]);
    for (const x of [0.2, 0.5, 0.8]) sash(kit, p, w * x, up(-44.4), 0.85, 2.3, { cap: 0.2, trim: "plain/brown" });
  });
  shelter(kit, [-h, f], [h, f], up(-45), { posts: [0.3, w - 0.3], out: 2.8, skin: "plain/white" });
});

// What stands at the curb before the corner store: three poles, a lamp, the ramp down to the crossing, a bare tree.
register("mill-street-corner-curb", (kit, record) => {
  const { at, up } = scene(record);
  const ew = at(record.at[0] + 1, record.at[1]); const ns = at(record.at[0], record.at[1] + 1);
  // The tall dark pole, white near its foot for bills, and the pale one with six arms.
  pole(kit, at(-310.62, -580.85), up(-51.3), up(-34.35), { thick: 0.34, skin: "timber/pile", arms: [{ down: 0.35, half: 0.95, way: ew }] });
  pole(kit, at(-311.1, -572.6), up(-51.3), up(-35.95), { thick: 0.27, skin: "plain/tan", arms: [0.12, 0.51, 0.9, 1.29, 1.68].map((down) => ({ down, half: 1.22, way: ew })), pins: 4 });
  // The pole at the crossing has arms both ways. In DV its foot is white with black stripes, for the Mill Street cars or for a barber.
  pole(kit, at(-307.2, -591.15), up(-51.4), up(-41.2), { thick: 0.3, skin: "timber/pile", arms: [{ down: 0.25, half: 0.75, way: ns }, { down: 0.75, half: 0.95, way: ew }, { down: 1.15, half: 0.75, way: ns }, { down: 1.6, half: 1.1, way: ew }], pins: 2 });
  kit.fine(() => {
    const paper = at(-310.62, -580.85);
    kit.during(1800, record.bills?.nellie ?? 1887.1, () => {
      const [u, v] = at(-307.2, -591.15), t = 0.185, z0 = up(-50.35), z1 = up(-47.75);
      kit.box([u - t, v - t, z0], [u + t, v + t, z1], "plain/white");
      for (let i = 0; i < 5; i++) for (const [a, b] of [[[u - t, v - t], [u + t, v - t]], [[u + t, v - t], [u + t, v + t]], [[u + t, v + t], [u - t, v + t]], [[u - t, v + t], [u - t, v - t]]]) {
        const p = kit.onWall(a, b), z = z1 - 0.35 - i * 0.46;
        kit.plane([p(0, z - 0.03, 0.01), p(2 * t, z - 0.33, 0.01), p(2 * t, z - 0.1, 0.01), p(0, z + 0.2, 0.01)], "plain/black");
      }
      kit.box([paper[0] - 0.23, paper[1] - 0.23, up(-50.2)], [paper[0] + 0.23, paper[1] + 0.23, up(-47.7)], "plain/cream");
    });
    kit.during(record.bills?.nellie ?? 1887.1, 1900, () => kit.box([paper[0] - 0.24, paper[1] - 0.24, up(-48.9)], [paper[0] + 0.24, paper[1] + 0.24, up(-48.15)], "plain/cream"));
    // The lamp on its base of brick, with a white post.
    const [u, v] = at(-310.2, -589.9), low = up(-51.25), top = up(-50.55);
    kit.box([u - 0.55, v - 0.55, low], [u + 0.55, v + 0.55, top], "brick/brick");
    kit.cylinder([u, v], top, top + 1.95, 0.075, 0.06, { sides: 8, skin: "plain/white" });
    kit.cylinder([u, v], top + 1.95, top + 2.95, 0.035, 0.035, { sides: 6, skin: "plain/iron" });
    kit.lathe([u, v], [[0.05, top + 2.9], [0.11, top + 2.95], [0.16, top + 3.25], [0.25, top + 3.28], [0.08, top + 3.42], [0.02, top + 3.52]], { sides: 8, skin: "plain/canvas" });
    // Two rails and the ramp of planks to the crossing.
    const r0 = at(-309.4, -589.9), r1 = at(-308.6, -593.1), wide = 1.9, dx = r1[0] - r0[0], dv = r1[1] - r0[1], l = Math.hypot(dx, dv), n = [-dv / l, dx / l];
    const s = n[0] * ew[0] + n[1] * ew[1] > 0 ? 1 : -1, q = (p, k, z) => [p[0] + n[0] * s * k, p[1] + n[1] * s * k, z];
    kit.quad(q(r0, 0, top), q(r1, 0, up(-51.2)), q(r1, wide, up(-51.2)), q(r0, wide, top), "deck/plank");
    for (const k of [0, wide]) kit.beam(q(r0, k, top - 0.12), q(r1, k, up(-51.3)), 0.08, 0.2, "plain/weathered");
    const half = [(r0[0] + r1[0]) / 2, (r0[1] + r1[1]) / 2], mid = (top + up(-51.2)) / 2;
    kit.beam(q(r0, 0, top + 0.95), q(half, 0, mid + 0.95), 0.08, 0.1, "plain/weathered");
    kit.post(q(r0, 0, 0).slice(0, 2), low, top + 0.98, 0.1, "plain/weathered");
    kit.post(q(half, 0, 0).slice(0, 2), low, mid + 0.95, 0.1, "plain/weathered");
    for (const px of [-310.75, -309.7]) kit.post(at(px, -590.45), low, top + 0.95, 0.1, "plain/weathered");
    kit.beam([...at(-311.2, -590.2), top + 0.95], [...at(-309.7, -590.4), top + 0.95], 0.09, 0.09, "plain/weathered");
    kit.beam([...at(-311.1, -590), top + 0.9], [...at(-313.1, -588), up(-51.2)], 0.12, 0.14, "plain/cream");
    // The tree is cut back to two stems.
    const limb = (a, b, t0) => kit.beam([...at(a[0], a[1]), up(a[2])], [...at(b[0], b[1]), up(b[2])], t0, t0, "plain/weathered");
    limb([-305.65, -591, -51.2], [-305.6, -591, -47.4], 0.24);
    limb([-305.6, -591, -47.5], [-305.75, -590.9, -44.8], 0.15);
    limb([-305.6, -591, -47.6], [-305.25, -591.05, -45.4], 0.16);
    limb([-305.25, -591.05, -45.4], [-305.45, -591, -42.7], 0.14);
    for (const [a, b] of [[[-305.7, -590.9, -45.9], [-306.9, -590.8, -44.9]], [[-305.6, -591, -47], [-306.7, -591.1, -45.6]], [[-305.25, -591, -45.6], [-304.6, -591.1, -44.3]], [[-305.4, -591, -44.3], [-306.2, -591, -43.6]], [[-305.4, -591, -43.9], [-304.9, -590.8, -43]], [[-305.3, -591, -46.6], [-304.3, -591, -46]], [[-306.3, -590.9, -45.4], [-306.7, -590.7, -44.1]]]) limb(a, b, 0.05);
    // The boulder and the keg beside it, in DW.
    kit.lathe(at(-306.1, -591.9), [[0.1, up(-51.3)], [0.55, up(-51.15)], [0.62, up(-50.85)], [0.42, up(-50.55)], [0.05, up(-50.47)]], { sides: 9, skin: "rubble/granite" });
    kit.lathe(at(-305.6, -590.4), [[0.24, up(-51.2)], [0.29, up(-50.8)], [0.24, up(-50.4)], [0.02, up(-50.4)]], { sides: 10, skin: "boards/weathered" });
  });
});

// An arched window with an eared hood, as on the bank at Commercial and Mill. x is its middle, z the sill.
function eared(kit, p, x, z, wide, high, { trim = "plain/tan", glass = "glass/black", hood = 0.3 } = {}) {
  const h = wide / 2, spring = z + high - h * 0.8, ring = (r, o, k) => Array.from({ length: k + 1 }, (_, i) => [x - Math.cos((Math.PI * i) / k) * r, spring + Math.sin((Math.PI * i) / k) * r * 0.8, o]);
  // A casing, the glass in it with one bar, a sill, and the moulding that rises to a point.
  for (const s of [-1, 1]) {
    kit.bar(p, x + s * (h + 0.13) - 0.13, x + s * (h + 0.13) + 0.13, z - 0.1, spring, 0.12, trim);
    kit.bar(p, x + s * (h + 0.36) - 0.07, x + s * (h + 0.36) + 0.07, z - 0.1, spring + 0.1, 0.07, trim);
  }
  const inner = ring(h, 0.12, 8), outer = ring(h + 0.26, 0.12, 8);
  for (let i = 0; i < 8; i++) kit.plane([p(...inner[i]), p(...inner[i + 1]), p(...outer[i + 1]), p(...outer[i])].reverse(), trim);
  kit.plane([p(x - h, z, 0.03), p(x + h, z, 0.03), ...ring(h, 0.03, 8).reverse().map((q) => p(...q))], glass);
  kit.bar(p, x - h, x + h, z + high * 0.47, z + high * 0.47 + 0.07, 0.08, trim);
  kit.bar(p, x - h - 0.5, x + h + 0.5, z - 0.24, z - 0.1, 0.24, trim);
  const top = z + high, path = [[-h - 0.75, top - 0.32], [-h - 0.35, top - 0.12], [-0.2, top + 0.42], [0.2, top + 0.42], [h + 0.35, top - 0.12], [h + 0.75, top - 0.32]].map(([a, b]) => [x + a, b]);
  for (let i = 0; i < 5; i++) {
    const [a, b] = [path[i], path[i + 1]], q = (c, dz, o) => p(c[0], c[1] + dz, o);
    kit.plane([q(a, 0, hood), q(b, 0, hood), q(b, 0.2, hood), q(a, 0.2, hood)], trim);
    kit.plane([q(a, 0.2, hood), q(b, 0.2, hood), q(b, 0.2, 0), q(a, 0.2, 0)], trim);
    kit.plane([q(b, 0, hood), q(a, 0, hood), q(a, 0, 0), q(b, 0, 0)], trim);
  }
}

// An urn, or vase, z0 its foot.
function urn(kit, [u, v], z0, high, skin = "plain/tan") {
  const s = high / 0.95, r = (a, b) => [a * s, z0 + b * s];
  kit.lathe([u, v], [r(0.16, 0), r(0.07, 0.12), r(0.1, 0.2), r(0.27, 0.4), r(0.3, 0.55), r(0.25, 0.63), r(0.13, 0.68), r(0.15, 0.74), r(0.05, 0.85), r(0.02, 0.95)], { sides: 10, skin });
}

// The bank and shops at Commercial and Mill with a cut corner, where the Union Ticket Office was in DX.
register("mill-street-ticket-office", (kit, record) => {
  const { at, up } = scene(record), [w, d] = record.size, h = w / 2, f = -d / 2, b = d / 2;
  const wall = "plain/tan", trim = "plain/weathered", A = [-h, f], B = [h - 2.25, f], C = [h, f + 1.55], D = [h, b], E = [-h, b];
  const roof = up(-40.75), eave = up(-40.3), top = up(-39.5), belt = up(-46.1), low = up(-46.7);
  const faces = [[A, B, 5, 4], [B, C, 1, 1], [C, D, 5, 4]];
  const plain = kit.facade({ on: "plain", paint: "tan", trim: "weathered", foot: "stone", storeys: 2, bays: 0, window: "none" });
  const back = kit.facade({ on: "brick", paint: "brick", foot: "stone", storeys: 2, bays: 4, window: "sash", ground: "same" });
  const shop = kit.facade({ on: "plain", paint: "brown", trim: "weathered", foot: "stone", storeys: 1, first: low, bays: 4, ground: "shop", door: 1, window: "none" });
  for (const [a, c, bays] of faces) {
    kit.wall(a, c, eave - (bays === 1 ? 0 : low), plain, { from: bays === 1 ? 0 : low, relief: false });
    if (bays > 1) kit.wall(a, c, low, shop);
  }
  kit.wall(D, E, eave, back);
  kit.wall(E, A, eave, back);
  kit.flat([A, B, C, D, E], roof, "tarroof/tar");
  const path = [A, B, C, D];
  kit.band(path, eave, top, 0, wall, { closed: false });
  // The parapet, seen from the roof, and its cap.
  for (const [a, c] of faces) {
    const p = kit.onWall(a, c), l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    kit.plane([p(l, eave - 0.5, -0.3), p(0, eave - 0.5, -0.3), p(0, top, -0.3), p(l, top, -0.3)], wall);
    kit.plane([p(0, top, 0), p(l, top, 0), p(l, top, -0.3), p(0, top, -0.3)], trim);
  }
  kit.band(path, eave - 0.18, eave, 0.95, trim, { closed: false });
  kit.fine(() => {
    kit.band(path, top - 0.12, top, 0.1, trim, { closed: false });
    kit.band(path, eave - 0.36, eave - 0.18, 0.72, trim, { closed: false });
    kit.band(path, eave - 1.02, eave - 0.9, 0.2, trim, { closed: false });
    kit.band(path, belt - 0.18, belt, 0.42, trim, { closed: false });
    kit.band(path, low, belt - 0.18, 0.16, trim, { closed: false });
    for (const [a, c, bays] of faces) {
      const p = kit.onWall(a, c), l = Math.hypot(c[0] - a[0], c[1] - a[1]);
      // Pairs of brackets under the cornice, and a row of small arches below the frieze.
      const n = bays === 1 ? 2 : bays * 2;
      for (let i = 0; i <= n; i++) for (const o of [-0.13, 0.13]) {
        const x = 0.3 + ((l - 0.6) * i) / n + o;
        kit.bar(p, x - 0.07, x + 0.07, eave - 0.62, eave - 0.36, 0.66, trim);
        kit.bar(p, x - 0.07, x + 0.07, eave - 0.9, eave - 0.62, 0.36, trim);
      }
      const m = Math.round(l / 0.27);
      for (let i = 0; i < m; i++) kit.bar(p, ((i + 0.2) * l) / m, ((i + 0.65) * l) / m, eave - 1.34, eave - 1.02, 0.12, trim);
      for (let i = 0; i < bays; i++) eared(kit, p, (l * (i + 0.5)) / bays, up(-45.4), bays === 1 ? 0.92 : 1, 2.75, { trim });
      if (bays > 1) for (let i = 0; i <= bays; i++) kit.bar(p, Math.max(0, (l * i) / bays - 0.22), Math.min(l, (l * i) / bays + 0.22), 0, eave - 1.4, 0.1, i % bays ? wall : trim);
    }
    // The door at the corner with the sign over it.
    const p = kit.onWall(B, C), l = Math.hypot(C[0] - B[0], C[1] - B[1]), pane = (x0, x1, z0, z1, o, skin) => kit.plane([p(x0, z0, o), p(x1, z0, o), p(x1, z1, o), p(x0, z1, o)], skin);
    for (const x of [0.17, l - 0.17]) {
      kit.bar(p, x - 0.15, x + 0.15, 0, low, 0.2, trim);
      kit.bar(p, x - 0.22, x + 0.22, low - 0.45, low - 0.25, 0.3, trim);
    }
    kit.bar(p, 0.4, l - 0.4, 0, low - 0.25, 0.05, "plain/buff");
    pane(0.58, l - 0.58, up(-47.9), up(-46.98), 0.07, "plain/black");
    kit.letters("UNION", p(0.62, 0, 0.07).slice(0, 2), p(l - 0.62, 0, 0.07).slice(0, 2), up(-47.42), 0.3, { ink: "gold", board: "black", out: 0.03 });
    kit.letters("TICKET OFFICE", p(0.62, 0, 0.07).slice(0, 2), p(l - 0.62, 0, 0.07).slice(0, 2), up(-47.78), 0.22, { ink: "gold", board: "black", out: 0.03 });
    kit.bar(p, 0.42, l - 0.42, up(-48.1), up(-47.96), 0.14, trim);
    for (const [x0, x1] of [[0.62, l / 2 - 0.08], [l / 2 + 0.08, l - 0.62]]) pane(x0, x1, 0.55, up(-48.2), 0.07, "glass/black");
    const m = l / 2;
    ["PETERSON", "& FADEN", "LAW OFFICE", "NOTARY"].forEach((word, i) => kit.letters(word, p(m - 0.4, 0, 0.04).slice(0, 2), p(m + 0.4, 0, 0.04).slice(0, 2), up(-44.35 - i * 0.24), 0.14, { ink: "gold", board: "black", out: 0.02 }));
  });
  for (const q of [B, C]) urn(kit, [q[0] - 0.12, q[1] + 0.15], top, 0.68);
  // A tall board on two struts stands out from the parapet over Mill. What it said, its back does not tell.
  const post = at(-352.4, -599.45);
  kit.box([post[0] - 0.75, post[1] - 0.09, up(-41.2)], [post[0] + 0.75, post[1] + 0.09, up(-37.2)], "boards/tan", { under: true });
  kit.fine(() => { for (const z of [-39.9, -39.4, -38.9, -38.4]) kit.beam([post[0] - 0.6, post[1], up(z)], [post[0] - 0.6, f + 0.4, up(z)], 0.06, 0.06, "plain/iron"); });
  // The iron flue, the staff for a flag, and the back of a board that stands on the roof toward Mill.
  const flue = at(-349.78, -602.47);
  kit.cylinder(flue, roof, up(-35.6), 0.17, 0.17, { sides: 8, skin: "plain/iron" });
  kit.fine(() => {
    kit.cylinder(flue, up(-36.3), up(-35.65), 0.27, 0.27, { sides: 8, skin: "plain/iron" });
    kit.cylinder([h - 2.2, f + 2.4], roof, up(-34.6), 0.045, 0.03, { sides: 6, skin: "plain/tan" });
  });
});

// The wing of the Schwabacher store on Mill Street, as EA has it from beside: a dark front of thin pilasters
// between a shop front of light stone and a deep cornice, and a blank wall of dark brick to the west.
register("mill-street-schwabacher", (kit, record, plan) => {
  const { up } = scene(record), ring = outline(plan), [a, b, c, d] = ring, l = span(a, b), p = kit.onWall(a, b);
  const low = up(-46.75), belt = up(-46), brow = up(-37.75), eave = up(-36.75), top = up(-34.3), wall = "brick/darkbrick", stone = "plain/weathered", iron = "plain/buff";
  const plain = kit.facade({ on: "brick", paint: "darkbrick", trim: "weathered", foot: "stone", storeys: 2, bays: 0, window: "none" });
  kit.wall(a, b, low, kit.facade({ on: "plain", paint: "brown", trim: "buff", foot: "stone", storeys: 1, first: low, bays: 3, ground: "shop", door: 2, window: "none" }));
  kit.wall(a, b, eave - low, plain, { from: low, relief: false });
  kit.wall(b, c, top - 0.5, plain, { relief: false });
  kit.wall(c, d, eave, kit.facade({ on: "brick", paint: "brick", foot: "stone", storeys: 3, bays: 5, window: "brick", ground: "same" }));
  kit.wall(d, a, top - 0.5, plain, { relief: false });
  kit.flat(ring, eave - 0.3, "tarroof/tar");
  kit.wall(a, b, top - eave, plain, { from: eave, relief: false });
  const q = [p(l, 0, -0.35), p(0, 0, -0.35)].map((v) => v.slice(0, 2));
  kit.wall(q[0], q[1], top - eave + 0.3, plain, { from: eave - 0.3, relief: false });
  kit.quad([...a, top], [...b, top], [...q[0], top], [...q[1], top], stone);
  kit.bar(p, 0, l, eave - 0.2, eave, 0.8, stone);
  kit.bar(p, 0, l, belt - 0.15, belt, 0.5, iron);
  kit.fine(() => {
    kit.bar(p, 0, l, top - 0.2, top, 0.4, stone);
    kit.bar(p, 0, l, eave - 0.42, eave - 0.2, 0.62, stone);
    kit.bar(p, 0, l, brow - 0.12, brow, 0.14, stone);
    for (let i = 0; i <= 14; i++) {
      const x = 0.2 + ((l - 0.4) * i) / 14;
      kit.bar(p, x - 0.11, x + 0.11, eave - 0.85, eave - 0.42, 0.55, stone);
      kit.bar(p, x - 0.11, x + 0.11, brow, eave - 0.85, 0.24, stone);
    }
    // The shop front: a frieze, and stone posts with a scroll at each end.
    kit.bar(p, 0, l, belt - 0.32, belt - 0.15, 0.34, iron);
    kit.bar(p, 0, l, low, belt - 0.32, 0.1, iron);
    for (const x of [0.3, l / 3, (2 * l) / 3, l - 0.3]) {
      kit.bar(p, x - 0.28, x + 0.28, 0, low, 0.16, iron);
      kit.bar(p, x - 0.2, x + 0.2, belt - 0.95, belt - 0.15, 0.42, iron);
      kit.bar(p, x - 0.2, x + 0.2, belt - 1.35, belt - 0.95, 0.26, iron);
    }
    // Two floors of tall windows, two, one and two, between thin pilasters. The outer pairs have a pediment.
    const at = [0.12, 0.29, 0.5, 0.71, 0.88].map((s) => s * l), floors = [[up(-45.5), up(-42.95)], [up(-41.4), up(-38.6)]];
    for (const x of [0.16, ...at.flatMap((x) => [x - 0.82, x + 0.82]), l - 0.16]) kit.bar(p, x - 0.13, x + 0.13, belt, brow, 0.17, stone);
    floors.forEach(([z0, z1], i) => {
      for (const x of at) {
        kit.bar(p, x - 0.64, x + 0.64, z0 - 0.12, z1 + 0.12, 0.05, stone);
        for (const s of [-1, 1]) for (const [g0, g1] of [[z0, (z0 + z1) / 2 - 0.04], [(z0 + z1) / 2 + 0.04, z1]]) kit.plane([p(x + s * 0.29 - 0.25, g0, 0.06), p(x + s * 0.29 + 0.25, g0, 0.06), p(x + s * 0.29 + 0.25, g1, 0.06), p(x + s * 0.29 - 0.25, g1, 0.06)], "glass/black");
        kit.bar(p, x - 0.72, x + 0.72, z0 - 0.26, z0 - 0.12, 0.22, stone);
        if (i) kit.bar(p, x - 0.72, x + 0.72, z1 + 0.12, z1 + 0.3, 0.2, stone);
      }
      if (!i) for (const [m, n] of [[at[0], at[1]], [at[3], at[4]]]) kit.pediment(p(m - 0.95, 0, 0).slice(0, 2), p(n + 0.95, 0, 0).slice(0, 2), z1 + 0.15, 0.75, { out: 0.32, skin: "weathered", trim: "weathered" });
    });
    kit.letters("SCHWABACHER BROS. & CO.", p(l * 0.18, 0, 0.1).slice(0, 2), p(l * 0.82, 0, 0.1).slice(0, 2), low + 0.06, 0.32, { ink: "black", out: 0.02, board: "buff" });
  });
});

// The low drug store between that wing and Commercial Street. EA has the end of its two cornices.
register("mill-street-drug-store", (kit, record) => {
  const { up } = scene(record), [w, d] = record.size, h = w / 2, f = -d / 2, b = d / 2, m = h - 6.2;
  const wood = { on: "clapboard", paint: "buff", trim: "white", foot: "boards", storeys: 1, bays: 0, window: "none" }, plain = kit.facade(wood), floor = up(-47);
  // To the right of the front as one looks at it is the wing, to the left Commercial Street.
  for (const [l, r, top, out, n] of [[-h, m, up(-45.5), 0.6, 4], [m, h, up(-45.1), 0.3, 2]]) {
    storefront(kit, [l, f], [r, f], floor, "buff", "brown", n, 1);
    kit.wall([l, f], [r, f], top - floor, plain, { from: floor, relief: false });
    kit.wall([r, f], [r, b], top - 0.3, plain, { relief: false });
    kit.wall([r, b], [l, b], top - 0.3, kit.facade({ ...wood, bays: 3, window: "sash", ground: "door" }));
    if (l === m) kit.wall([l, b], [l, f], top - 0.3, plain, { relief: false });
    else kit.wall([l, b], [l, f], top, kit.facade({ ...wood, first: top, bays: 2, ground: "shop", door: 1 }));
    kit.flat([[l, f], [r, f], [r, b], [l, b]], top - 0.4, "tarroof/tar");
    const p = kit.onWall([l, f], [r, f]);
    kit.bar(p, 0, r - l, top - 0.14, top, out, "plain/white");
    kit.fine(() => {
      kit.bar(p, 0, r - l, top - 0.32, top - 0.14, out * 0.7, "plain/buff");
      const k = Math.round((r - l) / 0.9);
      for (let i = 0; i <= k; i++) kit.bar(p, ((r - l - 0.14) * i) / k, ((r - l - 0.14) * i) / k + 0.14, top - 0.62, top - 0.32, out * 0.5, "plain/buff");
    });
  }
  kit.fine(() => awning(kit, [-h, f], [h, f], 1, w - 7, up(-47.2), { out: 2.2, drop: 0.7 }));
});

// The low wooden house west of the wing in EA, with bills pasted on its boards.
register("mill-street-bill-house", (kit, record) => {
  const { up } = scene(record), [w, d] = record.size, h = w / 2, f = -d / 2, b = d / 2, eave = up(-46.05);
  const wood = { on: "clapboard", paint: "weathered", trim: "weathered", foot: "boards", storeys: 1, bays: 0, window: "none" };
  kit.walls([[-h, f], [h, f], [h, b], [-h, b]], eave, kit.facade(wood));
  kit.lean([-h, f, h, b], eave - 0.5, eave + 0.1, { up: "front", over: 0.2, skin: "roof/shingle", trim: "weathered" });
  const p = kit.onWall([-h, f], [h, f]);
  kit.bar(p, 0, w, eave + 0.02, eave + 0.28, 0.5, "plain/brown");
  kit.fine(() => {
    kit.bar(p, 0, w, eave - 0.08, eave + 0.02, 0.4, "plain/tan");
    kit.bar(p, 9, 9.2, 0, eave, 0.06, "plain/brown");
    const sheet = (x0, x1, z0, z1, skin, o = 0.09) => kit.plane([p(x0, z0, o), p(x1, z0, o), p(x1, z1, o), p(x0, z1, o)], skin);
    sheet(4, 8.9, up(-49.3), eave - 0.12, "plain/cream", 0.05);
    // The pictures and the lines on the bills. Their words are too faint to read.
    sheet(4.3, 6, up(-47.2), up(-46.4), "plain/tan");
    sheet(6.3, 8.6, up(-47.3), up(-46.8), "plain/grey");
    sheet(6.6, 8.2, up(-46.7), up(-46.45), "plain/tan");
    for (const [x0, x1, z] of [[4.3, 6.1, -47.5], [6.4, 8.6, -47.55], [4.4, 8.5, -47.9], [4.4, 8.5, -48.2], [4.8, 8, -48.5], [4.4, 8.5, -48.85]]) sheet(x0, x1, up(z), up(z + 0.12), "plain/grey");
  });
});

// Two sashes under one flat arch of stone, with a stone on each side, as on the Korn Building.
function arched(kit, p, x, z0, z1, { wide = 1.4, trim = "plain/cream", stone = "plain/canvas", keys = true } = {}) {
  const h = wide / 2, bar = z1 - 1, r = h + 0.02, n = 6;
  const curve = (w, base, rise, o) => Array.from({ length: n + 1 }, (_, i) => { const t = (2 * i) / n - 1; return [x + t * w, base + rise * (1 - t * t), o]; });
  kit.plane([p(x - h, z0, 0.02), p(x + h, z0, 0.02), ...curve(h, z1 - 0.4, 0.4, 0.02).reverse().map((q) => p(...q))], "glass/black");
  for (const [a, b] of [[x - h, x - h + 0.08], [x - 0.07, x + 0.07], [x + h - 0.08, x + h]]) kit.bar(p, a, b, z0, a === x - 0.07 ? bar : z1 - 0.38, 0.07, trim);
  kit.bar(p, x - h, x + h, bar - 0.06, bar + 0.06, 0.08, trim);
  kit.bar(p, x - h, x + h, z1 - 0.46, z1 - 0.38, 0.07, trim);
  const low = curve(r, z1 - 0.4, 0.4, 0.22), top = curve(h + 0.36, z1 - 0.12, 0.46, 0.22), flat = (q) => p(q[0], q[1], 0);
  for (let i = 0; i < n; i++) {
    kit.plane([p(...low[i]), p(...low[i + 1]), p(...top[i + 1]), p(...top[i])], stone);
    kit.plane([p(...top[i]), p(...top[i + 1]), flat(top[i + 1]), flat(top[i])], stone);
    kit.plane([p(...low[i + 1]), p(...low[i]), flat(low[i]), flat(low[i + 1])], stone);
  }
  for (const s of [-1, 1]) {
    const mid = x + s * (h + 0.19);
    kit.bar(p, mid - 0.18, mid + 0.18, z1 - 0.52, z1 - 0.1, 0.22, stone);
    if (keys) kit.bar(p, mid - 0.18, mid + 0.18, z1 - 1.14, z1 - 0.78, 0.2, stone);
  }
}

// The first Korn Building at Mill and South Second, three months old when it burnt. DZ looks at its cut corner.
register("mill-street-korn", (kit, record) => {
  const { up } = scene(record), [w, d] = record.size, h = w / 2, f = -d / 2, b = d / 2, cut = 2.81;
  const A = [-h, f + cut], B = [-h + cut, f], C = [h, f], D = [h, b], E = [-h, b];
  const low = up(-43.95), belt0 = up(-39.4), belt1 = up(-38.98), brow = up(-34.9), top = up(-33.6), brick = "brick/darkbrick", stone = "plain/canvas", white = "plain/cream";
  const plain = kit.facade({ on: "brick", paint: "darkbrick", trim: "canvas", foot: "stone", storeys: 3, bays: 0, window: "none" });
  const shop = (bays, door) => kit.facade({ on: "plain", paint: "cream", trim: "cream", foot: "stone", storeys: 1, first: low, bays, ground: "shop", door, window: "none" });
  for (const [a, c, n] of [[E, A, 3], [A, B, 0], [B, C, 5]]) {
    if (n) {
      kit.wall(a, c, low, shop(n, 1));
      kit.wall(a, c, top - low, plain, { from: low, relief: false });
    } else kit.wall(a, c, top, plain, { relief: false });
  }
  const back = kit.facade({ on: "brick", paint: "brick", foot: "stone", storeys: 3, bays: 4, window: "brick", ground: "same" });
  kit.wall(C, D, top - 0.4, plain, { relief: false });
  kit.wall(D, E, top - 0.4, back);
  kit.flat([A, B, C, D, E], top - 0.7, "tarroof/tar");
  const path = [E, A, B, C];
  kit.band(path, brow, brow + 0.3, 0.6, stone, { closed: false });
  kit.fine(() => {
    kit.band(path, brow - 0.4, brow, 0.25, stone, { closed: false });
    kit.band(path, top - 0.15, top, 0.12, stone, { closed: false });
    kit.band(path, belt0 + 0.06, belt1, 0.12, stone, { closed: false });
    const block = (p, x0, x1) => {
      // Brick piers with a block of cut stone at the belt.
      kit.bar(p, x0, x1, low, brow - 0.4, 0.13, brick);
      kit.bar(p, x0 - 0.03, x1 + 0.03, belt0 - 0.16, belt1 + 0.1, 0.3, stone);
      kit.bar(p, x0 + 0.14, x1 - 0.14, belt1 - 0.24, belt1 - 0.06, 0.33, white);
      kit.bar(p, x0, x1, belt0 - 0.28, belt0 - 0.16, 0.22, stone);
    };
    for (const [a, c, n] of [[E, A, 3], [B, C, 5]]) {
      const l = span(a, c), p = kit.onWall(a, c), cell = (l - 0.9) / n;
      for (let i = 0; i <= n; i++) block(p, 0.04 + i * cell, 0.86 + i * cell);
      for (let i = 0; i < n; i++) {
        const x = 0.9 + (i + 0.5) * cell - 0.02;
        arched(kit, p, x, up(-43.2), up(-40.17), { wide: Math.min(1.6, cell - 1.7) });
        arched(kit, p, x, belt1, up(-35.75), { wide: Math.min(1.6, cell - 1.7) });
      }
      // The white shop fronts: a cornice with a pedestal over each post, and fluted posts.
      kit.bar(p, 0, l, low - 0.2, low, 0.42, white);
      kit.bar(p, 0, l, low - 0.75, low - 0.2, 0.16, white);
      for (let i = 0; i <= n; i++) {
        const x = 0.45 + i * cell;
        kit.bar(p, x - 0.42, x + 0.42, low, low + 0.62, 0.36, white);
        kit.bar(p, x - 0.36, x + 0.36, low + 0.62, low + 0.85, 0.24, white);
        kit.bar(p, x - 0.36, x + 0.36, 0, low - 0.75, 0.24, white);
        kit.bar(p, x - 0.44, x + 0.44, low - 1.7, low - 1.5, 0.32, white);
        for (const o of [-0.18, 0, 0.18]) kit.bar(p, x + o - 0.035, x + o + 0.035, low - 1.45, low - 0.8, 0.27, "plain/tan");
      }
    }
    // The cut corner.
    const p = kit.onWall(A, B), l = span(A, B);
    block(p, 0.13, 0.93);
    block(p, l - 0.93, l - 0.1);
    arched(kit, p, 1.86, up(-43.9), up(-40.17), { wide: 1.34 });
    arched(kit, p, 1.86, belt1, up(-35.75), { wide: 1.44 });
    for (const [x, words] of [[1.53, ["LEWIS", "& GILMAN", "LAW", "OFFICES"]], [2.19, ["LEWIS", "& GILMAN", "LAW", "OFFICE"]]]) words.forEach((word, i) => kit.letters(word, p(x - 0.25, 0, 0.03).slice(0, 2), p(x + 0.25, 0, 0.03).slice(0, 2), up(-41.8 - i * 0.24), 0.13, { ink: "gold", board: "black", out: 0.02 }));
    // The porch: two posts, a flat arch on scrolls, a frieze, a cornice, and a balcony of rings between two pedestals.
    const o = 0.8, x0 = 0.2, x1 = 3.7, mid = 1.95, bar = (a, c, z0, z1, out, skin = white) => kit.bar(p, a, c, up(z0), up(z1), out, skin);
    bar(x0, x1, -44.9, -44.24, o);
    bar(x0 - 0.05, x1 + 0.05, -45, -44.9, o + 0.06);
    bar(x0 - 0.38, x1 + 0.38, -44.13, -44.03, o + 0.42);
    bar(x0 - 0.22, x1 + 0.22, -44.24, -44.13, o + 0.24);
    bar(1.05, 2.9, -44.72, -44.42, o + 0.02, "plain/canvas");
    const spring = up(-45.45), crown = up(-45.18), n = 8;
    for (let i = 0; i < n; i++) {
      const at = (j) => { const t = (2 * j) / n - 1; return [mid + t * 0.95, spring + (crown - spring) * (1 - t * t)]; }, [a, za] = at(i), [c, zc] = at(i + 1);
      kit.plane([p(a, za, o), p(c, zc, o), p(c, up(-45), o), p(a, up(-45), o)], white);
      kit.plane([p(c, zc, o), p(a, za, o), p(a, za, 0), p(c, zc, 0)], white);
    }
    for (const s of [-1, 1]) {
      const q = (a, c, z0, z1, out, skin) => (s < 0 ? bar(mid + a, mid + c, z0, z1, out, skin) : bar(mid - c, mid - a, z0, z1, out, skin));
      q(-1.75, -0.95, -45.9, -45, o);
      q(-1.75, -0.92, -45.98, -45.86, o + 0.05);
      q(-1.7, -1.05, -46.4, -45.98, o - 0.1);
      q(-1.7, -1.2, -46.75, -46.4, o - 0.15);
      q(-1.75, -1.02, -46.95, -46.75, o - 0.06);
      q(-1.7, -1.1, -50.1, -46.95, o - 0.15);
      // A flower on the spandrel, and the pedestal with its roll that ends in a shell.
      const c = mid - s * 1.33, ring = (r, z, out, skin) => kit.plane(Array.from({ length: 10 }, (_, i) => p(c + Math.cos((i * Math.PI) / 5) * r, z + Math.sin((i * Math.PI) / 5) * r, out)), skin);
      ring(0.15, up(-45.42), o + 0.02, "plain/tan");
      ring(0.05, up(-45.42), o + 0.03, white);
      const m = mid + s * 1.4;
      bar(m - 0.35, m + 0.35, -44.03, -43.3, o);
      bar(m - 0.27, m + 0.27, -43.75, -43.48, o + 0.02, "plain/canvas");
      bar(m - 0.42, m + 0.42, -43.3, -43.16, o + 0.08);
      bar(m - 0.32, m + 0.32, -43.16, -42.98, o - 0.04);
      const roll = Array.from({ length: 9 }, (_, i) => [m - Math.cos((i * Math.PI) / 8) * 0.27, up(-42.98) + Math.sin((i * Math.PI) / 8) * 0.34]);
      for (let i = 0; i < 8; i++) kit.plane([p(...roll[i], o - 0.08), p(...roll[i + 1], o - 0.08), p(...roll[i + 1], 0.1), p(...roll[i], 0.1)], white);
      kit.plane(roll.slice().reverse().map((v) => p(...v, o - 0.08)), white);
      for (let i = 1; i < 8; i += 1) kit.plane([p(m - 0.02, up(-42.97), o - 0.06), p(m + 0.02, up(-42.97), o - 0.06), p(m - (roll[i][0] - m) * 0.85 + 0.012, up(-42.98) + (roll[i][1] - up(-42.98)) * 0.85, o - 0.06), p(m - (roll[i][0] - m) * 0.85 - 0.012, up(-42.98) + (roll[i][1] - up(-42.98)) * 0.85, o - 0.06)], "plain/tan");
    }
    bar(0.9, 3, -43.98, -43.76, o - 0.08);
    bar(0.9, 3, -43.44, -43.2, o - 0.02);
    for (let i = 0; i < 7; i++) {
      const c = 1.07 + i * 0.3, z = up(-43.6), ring = (r, k = 10) => Array.from({ length: k }, (_, j) => [c + Math.cos((j * 2 * Math.PI) / k) * r, z + Math.sin((j * 2 * Math.PI) / k) * r]);
      const outer = ring(0.16), inner = ring(0.1);
      for (let j = 0; j < 10; j++) { const k = (j + 1) % 10; kit.plane([p(...outer[j], o - 0.08), p(...outer[k], o - 0.08), p(...inner[k], o - 0.08), p(...inner[j], o - 0.08)], white); }
    }
    // The door behind it, and its step.
    kit.plane([p(0.3, 0, 0.14), p(3.6, 0, 0.14), p(3.6, up(-45.1), 0.14), p(0.3, up(-45.1), 0.14)], "plain/black");
    kit.bar(p, 2.75, 3.05, 0, up(-45.2), 0.3, white);
    kit.plane([p(1, 0.1, 0.16), p(2.9, 0.1, 0.16), p(2.9, up(-46.2), 0.16), p(1, up(-46.2), 0.16)], "glass/black");
    kit.bar(p, 0.95, 1.03, 0, up(-46.2), 0.19, "plain/brown");
    kit.bar(p, 1.9, 2, 0, up(-46.2), 0.19, "plain/brown");
    kit.bar(p, 2.87, 2.95, 0, up(-46.2), 0.19, "plain/brown");
    // On Mill, a corbel of stone near the corner at the third floor, and a hanging sign. DZ has only their outer edge.
    const m = kit.onWall(B, C);
    for (const [z0, z1, out] of [[-38.6, -38.2, 0.3], [-38.2, -37.6, 0.55], [-37.6, -36.4, 0.8]]) kit.bar(m, 0.1, 0.8, up(z0), up(z1), out, stone);
    kit.box([m(0.6, 0, 0)[0] - 0.05, f - 0.4, up(-43.1)], [m(0.6, 0, 0)[0] + 0.05, f - 0.12, up(-41.5)], "plain/black", { under: true });
  });
});

// The wooden block between the bank corner and the alley, with one long cornice over two floors, in ED and DX.
register("mill-street-frame-block", (kit, record) => {
  const { up } = scene(record), [w, d] = record.size, h = w / 2, f = -d / 2, b = d / 2;
  const top = up(-42.2), eave = up(-42.75), floor = up(-47.3), wood = { on: "clapboard", paint: "white", trim: "white", foot: "boards", storeys: 1, window: "none", bays: 0 };
  const plain = kit.facade(wood), side = kit.facade({ ...wood, paint: "grey", storeys: 2, bays: 3, window: "old", ground: "same" });
  storefront(kit, [-h, f], [h, f], floor, "white", "brown", 5, 1);
  kit.wall([-h, f], [h, f], top - floor, plain, { from: floor, relief: false });
  kit.wall([h, f], [h, b], eave - 0.4, side);
  kit.wall([h, b], [-h, b], eave - 0.4, kit.facade({ ...wood, paint: "grey", storeys: 2, bays: 5, window: "old", ground: "door" }));
  kit.wall([-h, b], [-h, f], eave - 0.4, side);
  kit.quad([-h, f, top - 0.1], [h, f, top - 0.1], [h, b + 0.2, eave - 0.4], [-h, b + 0.2, eave - 0.4], "roof/shingle");
  const p = kit.onWall([-h, f], [h, f]), n = 14, bays = 7;
  kit.bar(p, 0, w, top - 0.14, top, 0.6, "plain/white");
  kit.fine(() => {
    kit.bar(p, 0, w, top - 0.32, top - 0.14, 0.42, "plain/white");
    kit.bar(p, 0, w, top - 1.05, top - 0.95, 0.08, "plain/white");
    for (let i = 0; i <= n; i++) {
      const x = 0.12 + ((w - 0.24) * i) / n;
      kit.bar(p, x - 0.08, x + 0.08, top - 0.72, top - 0.32, 0.38, "plain/white");
      kit.bar(p, x - 0.08, x + 0.08, top - 0.95, top - 0.72, 0.2, "plain/white");
    }
    for (let i = 0; i < bays; i++) sash(kit, p, (w * (i + 0.5)) / bays, up(-46.35), 0.86, 1.95, { trim: "plain/white", cap: 0.2 });
  });
  shelter(kit, [-h, f], [h, f], up(-47.6), { posts: [0.2, w / 3, (2 * w) / 3, w - 0.2], out: 2.6, post: "plain/weathered" });
});

// The furniture store at 7 Mill, two and a half floors clad in iron, with the sign that EA reads from the west.
register("mill-street-furniture", (kit, record) => {
  const { up } = scene(record), [w, d] = record.size, h = w / 2, f = -d / 2, b = d / 2, eave = up(-43), rise = 3.1, floor = up(-46.2);
  const iron = { on: "corrugated", paint: "tin", trim: "weathered", foot: "boards" };
  storefront(kit, [-h, f], [h, f], floor, "tin", "brown", 3, 1);
  kit.wall([-h, f], [h, f], eave - floor, kit.facade({ ...iron, storeys: 1, bays: 4, window: "sash" }), { from: floor, gable: rise });
  const side = kit.facade({ ...iron, storeys: 2, bays: 6, window: "sash", ground: "same" });
  kit.wall([h, f], [h, b], eave, side);
  kit.wall([h, b], [-h, b], eave, kit.facade({ ...iron, storeys: 2, bays: 3, window: "sash", ground: "wagon" }), { gable: rise });
  kit.wall([-h, b], [-h, f], eave, side);
  kit.gable([-h, f, h, b], eave, rise, { over: 0.12, skin: "roof/shingle", trim: "weathered" });
  kit.fine(() => {
    sash(kit, kit.onWall([-h, f], [h, f]), h, eave + 0.55, 0.9, 1.4, { trim: "plain/weathered" });
    // The board stands out over the walk from the west corner. It hangs in EA. DZ, taken from here, has nothing of it in view.
    const u = h - 0.25, a = [u, f - 0.05], c = [u, f - 2.8];
    kit.during(1885, 1889.3, () => {
          kit.box([u - 0.06, f - 2.85, up(-45.35)], [u + 0.06, f, up(-44.2)], "plain/black", { under: true });
    kit.letters("FURNITURE", [u + 0.06, c[1]], [u + 0.06, a[1]], up(-45.2), 0.8, { ink: "white", board: "black", out: 0.02 });
    kit.letters("FURNITURE", [u - 0.06, a[1]], [u - 0.06, c[1]], up(-45.2), 0.8, { ink: "white", board: "black", out: 0.02 });
    kit.beam([u, f - 2.7, up(-44.2)], [u, f, up(-43.2)], 0.04, 0.04, "plain/iron");
    });
  });
});

// A window with a pointed head and a small knot of leaves on it, as the Post Building has them.
function lancet(kit, p, x, z0, z1, wide, { trim = "plain/cream", stone = "plain/tan" } = {}) {
  const h = wide / 2, spring = z1 - 0.62, arc = (r, o) => [[-r, spring], [-r * 0.9, spring + 0.27 * (r / h)], [-r * 0.55, spring + 0.5 * (r / h)], [0, spring + 0.62 * (r / h)], [r * 0.55, spring + 0.5 * (r / h)], [r * 0.9, spring + 0.27 * (r / h)], [r, spring]].map(([u, z]) => p(x + u, z, o));
  kit.plane([p(x - h, z0, 0.02), p(x + h, z0, 0.02), ...arc(h, 0.02).reverse()], "glass/black");
  for (const s of [-1, 1]) kit.bar(p, x + s * h - 0.05, x + s * h + 0.05, z0, spring, 0.07, trim);
  kit.bar(p, x - h, x + h, z0 + (spring - z0) * 0.55, z0 + (spring - z0) * 0.55 + 0.07, 0.06, trim);
  const low = arc(h, 0.1), top = arc(h + 0.13, 0.1);
  for (let i = 0; i < low.length - 1; i++) kit.plane([low[i], low[i + 1], top[i + 1], top[i]], stone);
  kit.bar(p, x - 0.12, x + 0.12, z1 + 0.1, z1 + 0.32, 0.22, "plain/brown");
}

// The Post Building, measured in EA: two floors of a light front between walls of brick, a hood over the middle of the cornice.
register("mill-street-post", (kit, record, plan) => {
  const ring = outline(plan), { up } = scene(record), [a, b, c, e] = ring, l = span(a, b), p = kit.onWall(a, b);
  const belt = up(-45.1), fillet = up(-40.5), top = up(-39.35);
  const brick = { on: "brick", paint: "darkbrick", trim: "brick", foot: "stone", storeys: 2, first: belt, bays: 0, window: "none" };
  kit.wall(a, b, belt, kit.facade({ on: "plain", paint: "tan", trim: "tan", foot: "stone", storeys: 1, bays: 0, window: "none" }), { relief: false });
  kit.wall(a, b, top - belt, kit.facade({ on: "plain", paint: "cream", trim: "tan", storeys: 1, bays: 0, window: "none" }), { from: belt, relief: false });
  kit.wall(b, c, up(-39.2), kit.facade(brick), { relief: false });
  kit.wall(c, e, up(-39.7), kit.facade({ ...brick, bays: 3, window: "brick" }));
  kit.wall(e, a, up(-39.7), kit.facade(brick), { relief: false });
  kit.flat(ring, up(-40.3), "tarroof/tar");
  piers(kit, b, c, [8.8], up(-40.3), up(-38), { wide: 0.9, deep: 0.8, skin: "brick/brick", cap: "brick/darkbrick" });
  // The parapet of the west wall steps up in a curve towards the street and carries a painted board.
  const q = kit.onWall(e, a), m = span(e, a);
  kit.plane([q(m - 11.5, up(-41.5), 0.04), q(m - 0.1, up(-41.5), 0.04), q(m - 0.1, up(-39.23), 0.04), q(m - 0.6, up(-39.23), 0.04), q(m - 1.5, up(-39.6), 0.04), q(m - 11.5, up(-39.65), 0.04)], "plain/canvas");
  kit.quad(q(m - 1, up(-39.72), 0), q(m, up(-39.72), 0), q(m, up(-39.23), 0), q(m - 0.6, up(-39.23), 0), "plain/canvas", { twoSided: true });
  // The cornice on its cove, and the round hood.
  const mid = 4.85, r = 1.42, z = top - 0.05;
  kit.bar(p, 0, mid - r, top - 0.2, top, 0.95, "plain/brown");
  kit.bar(p, mid + r, l, top - 0.2, top, 0.95, "plain/brown");
  for (const [x0, x1] of [[0, mid - r], [mid + r, l]]) kit.quad(p(x0, fillet + 0.15, 0.06), p(x1, fillet + 0.15, 0.06), p(x1, top - 0.2, 0.8), p(x0, top - 0.2, 0.8), "plain/tan");
  const arc = (k) => Array.from({ length: 11 }, (_, i) => [mid - k * r * Math.cos((i * Math.PI) / 10), z + k * r * Math.sin((i * Math.PI) / 10)]), low = arc(1), high = arc(1.17);
  kit.plane(low.slice().reverse().map(([x, y]) => p(x, y, 0.02)), "plain/canvas");
  for (let i = 0; i < 10; i++) {
    kit.quad(p(...low[i + 1], 0.95), p(...low[i], 0.95), p(...high[i], 0.95), p(...high[i + 1], 0.95), "plain/brown");
    kit.quad(p(...high[i], 0.95), p(...high[i], -1.4), p(...high[i + 1], -1.4), p(...high[i + 1], 0.95), "tinroof/tin", { twoSided: true });
    kit.quad(p(...low[i], 0), p(...low[i + 1], 0), p(...low[i + 1], 0.95), p(...low[i], 0.95), "plain/brown", { twoSided: true });
  }
  kit.plane(high.map(([x, y]) => p(x, y, -1.4)), "boards/weathered");
  kit.fine(() => {
    const posts = [0.14, 3.25, 5.76, l - 0.14];
    for (const x of posts) {
      kit.bar(p, x - 0.13, x + 0.13, belt, fillet, 0.12, "plain/tan");
      kit.bar(p, x - 0.17, x + 0.17, fillet - 0.62, fillet - 0.4, 0.17, "plain/tan");
      const bend = [[0.1, fillet], [0.22, fillet + 0.4], [0.5, fillet + 0.7], [0.85, top - 0.15]];
      for (let i = 1; i < bend.length; i++) kit.beam(p(x, bend[i - 1][1], bend[i - 1][0]), p(x, bend[i][1], bend[i][0]), 0.14, 0.14, "plain/brown");
    }
    for (let x = 0.4; x < l - 0.2; x += 0.27) if (Math.abs(x - mid) > r + 0.1) kit.beam(p(x, fillet + 0.2, 0.1), p(x, top - 0.25, 0.78), 0.07, 0.07, "plain/brown");
    kit.bar(p, 0, l, fillet - 0.05, fillet + 0.1, 0.16, "plain/tan");
    kit.letters("POST", p(mid - 0.75, 0, 0.03).slice(0, 2), p(mid + 0.75, 0, 0.03).slice(0, 2), z + 0.5, 0.36, { ink: "black", board: "canvas" });
    kit.letters("BUILDING", p(mid - 0.95, 0, 0.03).slice(0, 2), p(mid + 0.95, 0, 0.03).slice(0, 2), z + 0.08, 0.34, { ink: "black", board: "canvas" });
    for (const x of [1.02, 2.3, 4.0, 4.9, 6.6, 7.78]) lancet(kit, p, x, up(-44.2), up(-41.35), 0.78);
    // Balusters under the windows, and a row of small brackets under the belt.
    for (let i = 0; i < 3; i++) {
      const [x0, x1] = [posts[i] + 0.3, posts[i + 1] - 0.3], n = Math.round((x1 - x0) / 0.16);
      kit.bar(p, x0, x1, up(-44.32), up(-44.2), 0.16, "plain/tan");
      kit.bar(p, x0, x1, up(-44.98), up(-44.88), 0.16, "plain/tan");
      kit.bar(p, x0, x1, up(-44.88), up(-44.32), 0.02, "plain/brown");
      for (let k = 0; k < n; k++) kit.beam(p(x0 + ((k + 0.5) * (x1 - x0)) / n, up(-44.88), 0.09), p(x0 + ((k + 0.5) * (x1 - x0)) / n, up(-44.32), 0.09), 0.06, 0.06, "plain/cream");
    }
    kit.bar(p, 0, l, belt - 0.14, belt + 0.06, 0.42, "plain/tan");
    kit.bar(p, 0, l, belt - 0.75, belt - 0.65, 0.1, "plain/tan");
    for (let x = 0.2; x < l; x += 0.42) kit.bar(p, x - 0.07, x + 0.07, belt - 0.36, belt - 0.14, 0.32, "plain/tan");
    // Iron columns on the ground floor, with round heads between them.
    const cols = [0.16, 1.55, 3.1, 4.5, 5.85, 7.2, 8.45, l - 0.16], foot = up(-51.3), head = up(-46.2);
    cols.forEach((x, i) => {
      kit.bar(p, x - 0.13, x + 0.13, 0, head, 0.18, "plain/brown");
      kit.bar(p, x - 0.2, x + 0.2, head - 0.12, head + 0.14, 0.26, "plain/tan");
      if (i) arched(kit, p, (cols[i - 1] + x) / 2, foot + (i % 3 === 2 ? 0 : 0.8), belt - 0.95, { wide: x - cols[i - 1] - 0.36, trim: "plain/brown", stone: "plain/tan", keys: false });
    });
    awning(kit, a, b, 0.5, 2.9, up(-45.66), { out: 2.3, drop: 2.5, skin: "plain/canvas" });
    // The west wall: the board and the arched windows under it.
    for (let i = 0; i < 7; i++) arched(kit, q, m - 2.24 - i * 3.6, up(-44.15), up(-41.6), { wide: 1.3, trim: "plain/tan", stone: "brick/darkbrick", keys: false });
    const say = (text, s0, s1, y, size) => kit.letters(text, q(m - s0, 0, 0.05).slice(0, 2), q(m - s1, 0, 0.05).slice(0, 2), up(y), size, { ink: "black", board: "canvas" });
    say("BROOK LUMBER CO.", 5.6, 0.35, -40.25, 0.5);
    say("SHINGLES, FLOORING &C.", 6.2, 0.75, -40.85, 0.48);
    say("ORDERS FILLED.", 4.6, 1.4, -41.38, 0.36);
  });
});

// The store of Miles, or Yesler Building, measured in EA: three floors of brick, with stone and iron below.
register("mill-street-miles", (kit, record, plan) => {
  const ring = outline(plan), { up } = scene(record), [a, b] = ring, l = span(a, b), low = up(-45.4), mid = up(-39.9), eave = up(-34.95), top = up(-34.5);
  const face = kit.facade({ on: "brick", paint: "brick", trim: "tan", window: "storepair", lit: 0.35 });
  const cuts = [0, 3.06, 7.95, 13.1, 17.95, 22.7, l], parts = cuts.slice(1).map((x, i) => ({ wide: x - cuts[i], up: i && i < 5 ? ["storepair", "storearches"] : ["storeone", "storearch"], low: { on: "plain", paint: "brown", trim: "brown", window: "none", bays: 0 } }));
  const { edges, p } = front(kit, a, b, { floors: [low, mid - low, eave - mid], face, parts, piers: 0.5, pier: "brick/brick", string: false, sills: false });
  const rear = kit.facade({ on: "brick", paint: "brick", trim: "brick", window: "brick", storeys: 3, first: low, lit: 0.2 });
  for (let i = 1; i < ring.length; i++) kit.wall(ring[i], ring[(i + 1) % ring.length], i === ring.length - 1 ? top : eave - 0.4, { ...rear, bays: i === 2 ? 7 : 0 });
  kit.flat(ring, eave - 0.6, "tarroof/tar");
  kit.cornice([a, b], up(-35.85), { high: 1.1, out: 0.75, skin: "tan", closed: false, every: 0.6 });
  const [c, d] = [along(a, b, 0, -1.8), along(a, b, l, -1.8)];
  kit.quad([...a, up(-34.75)], [...b, up(-34.75)], [...d, up(-34.4)], [...c, up(-34.4)], "tinroof/tin");
  kit.quad([...d, eave - 0.6], [...c, eave - 0.6], [...c, up(-34.4)], [...d, up(-34.4)], "boards/weathered");
  piers(kit, along(a, b, 0, -0.6), along(a, b, l, -0.6), [0.32, 3.5, 8.75, 13.9, 19.4, 24.6], up(-34.7), up(-33.6), { wide: 0.6, deep: 0.7, skin: "brick/brick", cap: "brick/darkbrick" });
  const e = ring[ring.length - 1], m = span(e, a);
  piers(kit, e, a, [m - 7.9, m - 4], up(-35), up(-34.1), { wide: 0.75, deep: 0.5, skin: "brick/brick", cap: "brick/darkbrick" });
  kit.fine(() => {
    for (const x of [0.2, edges[1], edges[5], l - 0.2]) {
      const line = [[0.12, -37], [0.24, -36.2], [0.5, -35.9], [0.68, -35.4], [0.8, -34.85]];
      for (let i = 1; i < line.length; i++) kit.beam(p(x, up(line[i - 1][1]), line[i - 1][0]), p(x, up(line[i][1]), line[i][0]), 0.24, 0.24, "plain/tan");
    }
    for (let i = 0; i < 6; i++) kit.bar(p, edges[i] + 0.6, edges[i + 1] - 0.6, up(-36.4), up(-36.2), 0.06, "brick/darkbrick");
    kit.bar(p, 0, l, up(-44.8), up(-44.65), 0.14, "plain/tan");
    // Stone piers stand at both ends of the first division, in the middle and at the corner, thin iron ones between them.
    const stone = [0.28, 3.6, 13, l - 0.3], iron = [5.95, 8, 10.6, 15.4, 17.95, 20.3, 22.7];
    for (const x of stone) kit.bar(p, x - 0.28, x + 0.28, 0, low - 0.15, 0.2, "ashlar/granite");
    for (const x of iron) kit.bar(p, x - 0.13, x + 0.13, 0, low - 0.15, 0.14, "plain/brown");
    kit.bar(p, 0, l, low - 0.15, low, 0.2, "plain/tan");
    const all = [...stone, ...iron].sort((x, y) => x - y);
    for (let i = 1; i < all.length; i++) {
      const [x0, x1] = [all[i - 1] + 0.32, all[i] - 0.32], door = i === 2 || i === 4 || i === 7 || i === 9, half = up(-48.2);
      kit.plane([p(x0, half + 0.45, 0.02), p(x1, half + 0.45, 0.02), p(x1, low - 0.3, 0.02), p(x0, low - 0.3, 0.02)], "glass/black");
      kit.plane([p(x0, door ? 0.1 : 0.75, 0.02), p(x1, door ? 0.1 : 0.75, 0.02), p(x1, half, 0.02), p(x0, half, 0.02)], door ? "plain/black" : "glass/black");
      kit.bar(p, x0 - 0.1, x1 + 0.1, half, half + 0.4, 0.12, "plain/tan");
      for (let k = 1; k < 3; k++) kit.bar(p, x0 + ((x1 - x0) * k) / 3 - 0.03, x0 + ((x1 - x0) * k) / 3 + 0.03, half + 0.45, low - 0.3, 0.05, "plain/tan");
    }
    // Boards of the brokers, on the front and upright beside a door.
    kit.letters("REAL ESTATE", p(0.4, 0, 0.32).slice(0, 2), p(2.9, 0, 0.32).slice(0, 2), up(-44.85), 0.5, { ink: "black", board: "tan" });
    kit.letters("REAL ESTATE", p(6.2, 0, 0.2).slice(0, 2), p(6.42, 0, 0.2).slice(0, 2), up(-49.4), 0.22, { ink: "white", board: "black" });
    // The painted wall over the roof of the Post Building.
    const at = (x) => along(e, a, m - x, 0.02);
    kit.plane([[...at(7.5), up(-36.72)], [...at(0.38), up(-36.72)], [...at(0.38), up(-34.75)], [...at(7.5), up(-34.75)]], "plain/black");
    ["Z.C.MILES,", "STOVES, RANGES", "& TIN-WARE."].forEach((t, i) => kit.letters(t, at([7.3, 7.35, 6.8][i]), at([0.8, 0.55, 0.7][i]), up([-35.4, -36.02, -36.6][i]), [0.72, 0.58, 0.46][i], { ink: "cream", board: "black" }));
  });
});

// What stands on the walk of the north side of Mill in EA and DX: the steps at its west end, the clock, the signs.
// s runs east along the front from the corner of the Post Office, o out of it to the street.
register("mill-street-north-walk", (kit, record) => {
  const { at, up } = scene(record), D = [0.85514, -0.5184], N = [-0.5184, -0.85514], F = [-385.3, -555];
  const g = (s, o) => at(F[0] + D[0] * s + N[0] * o, F[1] + D[1] * s + N[1] * o), P = (s, o, z) => [...g(s, o), up(z)];
  const slab = (s0, s1, o0, o1, z0, z1, skin) => {
    const c = [[s0, o1], [s1, o1], [s1, o0], [s0, o0]];
    for (let i = 0; i < 4; i++) kit.quad(P(...c[i], z0), P(...c[(i + 1) % 4], z0), P(...c[(i + 1) % 4], z1), P(...c[i], z1), skin);
    kit.quad(...c.map((q) => P(...q, z1)), skin);
    kit.quad(...c.slice().reverse().map((q) => P(...q, z0)), skin);
  };
  const west = (s, o0, o1) => [g(s, o0), g(s, o1)];
  // The clock of the jeweller hangs from a mast at the curb, with a lamp over it.
  const face = (z, r) => { for (const [k, w] of [[-0.12, 1], [0.12, -1]]) kit.plane(Array.from({ length: 16 }, (_, i) => { const t = (w * i * Math.PI) / 8; return P(45.2 + k, 6.2 + r * Math.cos(t), z + r * Math.sin(t)); }), "plain/cream"); };
  slab(45, 45.18, 6.95, 7.13, -51.4, -45.4, "timber/pile");
  for (let i = 0; i < 12; i++) {
    const [t0, t1] = [i, i + 1].map((k) => (k * Math.PI) / 6), q = (s, r, t) => P(s, 6.2 + r * Math.cos(t), -47.18 + r * Math.sin(t));
    kit.quad(q(45.08, 0.56, t0), q(45.08, 0.56, t1), q(45.32, 0.56, t1), q(45.32, 0.56, t0), "plain/iron", { twoSided: true });
    for (const s of [45.09, 45.31]) kit.quad(q(s, 0.46, t0), q(s, 0.46, t1), q(s, 0.56, t1), q(s, 0.56, t0), "plain/iron", { twoSided: true });
  }
  face(-47.18, 0.47);
  kit.fine(() => {
    kit.beam(P(45.1, 7, -46.2), P(45.2, 6.2, -46.25), 0.06, 0.06, "plain/iron");
    kit.beam(P(45.2, 6.2, -47.18), P(45.2, 5.95, -47.1), 0.03, 0.05, "plain/black");
    kit.beam(P(45.2, 6.2, -47.18), P(45.2, 6.3, -46.85), 0.03, 0.05, "plain/black");
  });
  kit.during(1887.45, 1887.7, () => kit.fine(() => {
    // The barrels and the heap of earth in the street when the Miles store was begun.
    const keg = ([u, v], z) => kit.lathe([u, v], [[0.24, z], [0.31, z + 0.3], [0.32, z + 0.45], [0.31, z + 0.6], [0.24, z + 0.9], [0.02, z + 0.9]], { sides: 10, skin: "boards/weathered" });
    for (const [x, y, z] of [[-360.8, -579.2, -52.6], [-361.4, -580, -52.6], [-361.5, -580.65, -52.6], [-361.1, -581.3, -52.6], [-360.8, -581.9, -52.6], [-360.4, -582.5, -52.6], [-361.6, -580.3, -51.7], [-361.1, -581.2, -51.7]]) keg(at(x, y), up(z));
    kit.lathe(at(-351.5, -583.5), [[2.9, up(-52.1)], [1.8, up(-51)], [0.8, up(-50.2)], [0.02, up(-49.95)]], { sides: 9, skin: "plain/brown" });
    kit.lathe(at(-360, -577.4), [[1.7, up(-52.6)], [1.1, up(-51.9)], [0.02, up(-51.6)]], { sides: 9, skin: "plain/weathered" });
  }));
  kit.during(1887.72, 1900, () => {
    // Seven steps between the walk and the street.
    for (let i = 0; i < 7; i++) slab(9.3 - 0.33 * (i + 1), 9.3 - 0.33 * i, 2.5, 6.1, -52.45, -50.95 - 0.165 * (i + 1), "deck/plank");
    kit.fine(() => {
      // The box and the long board of the telegraph office on a pole at the edge.
      slab(12, 12.2, 6.75, 6.95, -52.4, -46.1, "plain/brown");
      slab(11.8, 12.6, 5.98, 7.16, -46.05, -45.28, "plain/brown");
      slab(11.92, 12.48, 6.1, 7.04, -45.28, -44.95, "plain/canvas");
      slab(11.85, 11.95, 6.48, 6.76, -51, -46.3, "plain/white");
      [..."TELEGRAPH"].forEach((t, i) => kit.letters(t, ...west(11.84, 6.5, 6.74), up(-46.8 - i * 0.49), 0.33, { ink: "white", board: "black" }));
      kit.letters("TELEGRAPH", ...west(11.79, 6.05, 7.1), up(-45.78), 0.22, { ink: "white", board: "black" });
      // The board of the railway at the corner of the walk.
      slab(9.5, 9.6, 1.2, 2.45, -50.74, -49.32, "plain/black");
      ["CANADIAN", "PACIFIC", "TICKET", "OFFICE"].forEach((t, i) => kit.letters(t, ...west(9.49, 1.27, 2.38), up(-49.62 - i * 0.26), 0.19, { ink: "tan", board: "black" }));
      for (const o of [1.2, 2.45]) slab(9.5, 9.62, o - 0.05, o + 0.05, -52.3, -49.2, "plain/brown");
      // The lists of a land broker on a post before the steps, a newspaper's board beside it, a box and a lamp.
      slab(6, 6.1, 6.2, 6.3, -52.6, -48.6, "plain/brown");
      slab(5.95, 6, 5.42, 7.2, -49.82, -48.62, "plain/black");
      ["FOR SALE", "TIMBER,", "COAL"].forEach((t, i) => kit.letters(t, ...west(5.94, 5.47, 6.27), up(-48.84 - i * 0.25), 0.17, { ink: "white", board: "black" }));
      ["FOR SALE", "CITY LOTS", "ACRE TRACTS", "& FARMS."].forEach((t, i) => kit.letters(t, ...west(5.94, 6.35, 7.15), up(-48.84 - i * 0.25), 0.17, { ink: "white", board: "black" }));
      slab(5.85, 5.9, 5.12, 5.98, -50.3, -49.35, "plain/canvas");
      kit.letters("MONARCH", ...west(5.84, 5.17, 5.93), up(-49.6), 0.17, { ink: "black", board: "canvas" });
      kit.letters("EXAMINER", ...west(5.84, 5.17, 5.93), up(-50.24), 0.17, { ink: "black", board: "canvas" });
      slab(5.8, 6.2, 4.75, 5.3, -52.3, -50.98, "plain/weathered");
      kit.cylinder(g(6, 2.6), up(-52.3), up(-49.5), 0.09, 0.06, { sides: 8, skin: "plain/iron" });
      kit.lathe(g(6, 2.6), [[0.08, up(-49.5)], [0.2, up(-49.4)], [0.2, up(-49.12)], [0.03, up(-49)]], { sides: 8, skin: "plain/canvas" });
    });
  });
});

// What stood on the walk of the bank corner on its side to Front Street: a pole with six arms, the board of the Daily Times,
// a clock on an arm, the signs of a music store and of the searchers of records, a white lamp, a booth and three steps.
// Measured in DU, DV and DW.
register("mill-street-bank-walk", (kit, record) => {
  const { at, up } = scene(record), [x0, y0] = record.at, ns = at(x0, y0 + 1), bill = record.bills?.nellie ?? 1887.1;
  // EC and DZ are without this pole.
  kit.during(1885, 1888.3, () => pole(kit, at(-325.4, -591.2), up(-51.5), up(-42.3), { thick: 0.24, skin: "plain/tan", arms: [0.15, 0.5, 0.85, 1.2, 1.55, 1.9].map((down) => ({ down, half: 0.75, way: ns })), pins: 3 }));
  const board = (a, b, z0, z1, skin, thick = 0.05) => {
    const p = kit.onWall(at(...a), at(...b)), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    kit.box([...p(0, 0, -thick).slice(0, 2), up(z0)], [...p(l, 0, 0).slice(0, 2), up(z1)], skin);
    return p;
  };
  const flat = (a, b, z0, z1, skin, thick = 0.05) => {
    const p = kit.onWall(at(...a), at(...b)), q = kit.onWall(at(...b), at(...a)), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    kit.bar(p, 0, l, up(z0), up(z1), thick, skin);
    kit.plane([q(0, up(z0), 0), q(l, up(z0), 0), q(l, up(z1), 0), q(0, up(z1), 0)], skin);
  };
  kit.fine(() => {
    // The white band on the pole of the corner.
    const [u, v] = at(-325.4, -591.2);
    kit.during(1885, 1888.3, () => kit.box([u - 0.15, v - 0.15, up(-48.75)], [u + 0.15, v + 0.15, up(-48.4)], "plain/white"));
    // The bulletin board hangs from the second pole. It is gone in DW.
    kit.during(1886.34, bill, () => {
      flat([-324.92, -581.6], [-324.05, -581.6], -48.05, -46.6, "plain/black", 0.04);
      [["DAILY TIMES", -46.85], ["BULLETIN", -46.99], ["BOARD.", -47.13]].forEach(([text, z], i) => kit.letters(text, [...at(-324.88 + i * 0.05, -581.65)], [...at(-324.09 - i * 0.05, -581.65)], up(z), 0.13, { ink: "white", board: "black" }));
    });
    // The post of the clock: a dark board on it, stripes below, and the dial at the end of the arm.
    const w = [-324.35, -564.2], [cu, cv] = at(...w);
    kit.post([cu, cv], up(-50.2), up(-45.5), 0.13, "plain/white");
    for (let i = 0; i < 5; i++) kit.box([cu - 0.075, cv - 0.075, up(-49.9 + i * 0.46)], [cu + 0.075, cv + 0.075, up(-49.67 + i * 0.46)], "plain/black");
    flat([-324.66, -564.28], [-324.05, -564.28], -47.58, -46.3, "plain/black", 0.05);
    kit.beam([...at(-324.5, -564.2), up(-45.6)], [...at(-323.3, -564.2), up(-45.6)], 0.1, 0.16, "plain/weathered");
    kit.beam([...at(-323.75, -564.2), up(-45.6)], [...at(-323.75, -564.2), up(-45.95)], 0.05, 0.05, "plain/iron");
    for (const [y, dir] of [[-564.32, 1], [-564.08, -1]]) {
      const p = dir > 0 ? kit.onWall(at(-324.75, y), at(-322.75, y)) : kit.onWall(at(-322.75, y), at(-324.75, y)), disc = (r, out, skin) => kit.plane(Array.from({ length: 16 }, (_, i) => p(1 + r * Math.cos((i * Math.PI) / 8), up(-46.25) + r * Math.sin((i * Math.PI) / 8), out)), skin);
      disc(0.34, 0, "plain/black");
      disc(0.28, 0.02, "plain/white");
      kit.beam(p(1, up(-46.25), 0.04), p(1.12, up(-46.08), 0.04), 0.03, 0.03, "plain/black");
      kit.beam(p(1, up(-46.25), 0.04), p(0.98, up(-46.03), 0.04), 0.02, 0.02, "plain/black");
    }
    kit.beam([...at(-323.75, -564.32), up(-45.95)], [...at(-323.75, -564.08), up(-45.95)], 0.1, 0.08, "plain/black");
    // The sign of a music store across the walk. The name over PIANOS cannot be read.
    flat([-329.75, -565.4], [-328.35, -565.4], -47.14, -46.5, "plain/black", 0.05);
    kit.letters("PIANOS", [...at(-329.65, -565.46)], [...at(-328.45, -565.46)], up(-47.08), 0.32, { ink: "gold", board: "black" });
    flat([-329.6, -565.2], [-327.95, -565.2], -47.4, -47.28, "plain/brown", 0.04);
    // BOOTH stands behind the corner of the oriel. Its first letter is a guess.
    flat([-329.15, -572.74], [-327.75, -570.85], -44.75, -44.18, "plain/black", 0.05);
    kit.letters("BOOTH & BRISCOE,", [...at(-329.08, -572.71)], [...at(-327.74, -570.9)], up(-44.44), 0.2, { ink: "black", board: "white", out: 0.03 });
    kit.letters("SEARCHERS OF RECORDS", [...at(-329.08, -572.71)], [...at(-327.74, -570.9)], up(-44.71), 0.2, { ink: "white", board: "black", out: 0.03 });
    const g = at(-328.8, -570.1);
    kit.lathe(g, [[0.03, up(-47.65)], [0.17, up(-47.55)], [0.23, up(-47.38)], [0.17, up(-47.2)], [0.03, up(-47.12)]], { sides: 10, skin: "plain/white" });
    kit.beam([...g, up(-47.1)], [...at(-329.8, -570.1), up(-46.95)], 0.04, 0.04, "plain/iron");
    // The booth against the wall, with a small gabled roof.
    kit.during(1885, bill, () => {
      const [a, b] = [at(-329.55, -580), at(-328.45, -578.4)], lo = [Math.min(a[0], b[0]), Math.min(a[1], b[1])], hi = [Math.max(a[0], b[0]), Math.max(a[1], b[1])], z = up(-47.75);
      kit.box([...lo, up(-50.3)], [...hi, z], "boards/brown");
      const m = (lo[0] + hi[0]) / 2, o = 0.12, r = z + 0.55;
      kit.quad([lo[0] - o, lo[1] - o, z - 0.05], [lo[0] - o, hi[1] + o, z - 0.05], [m, hi[1] + o, r], [m, lo[1] - o, r], "roof/shingle");
      kit.quad([hi[0] + o, hi[1] + o, z - 0.05], [hi[0] + o, lo[1] - o, z - 0.05], [m, lo[1] - o, r], [m, hi[1] + o, r], "roof/shingle");
      kit.plane([[lo[0], lo[1], z], [hi[0], lo[1], z], [m, lo[1], r - 0.08]], "boards/brown");
      kit.plane([[hi[0], hi[1], z], [lo[0], hi[1], z], [m, hi[1], r - 0.08]], "boards/brown");
    });
    // An eight-sided white sign with a dark ring, and a post with the names of the streets. Both are in EC and DZ.
    kit.during(1888.3, 1890, () => {
      const [u, v] = at(-327.7, -589.2), dir = [0.78, -0.62], back = kit.onWall([u + dir[0], v - dir[1]], [u - dir[0], v + dir[1]]), front = kit.onWall([u - dir[0], v + dir[1]], [u + dir[0], v - dir[1]]);
      kit.post([u, v], up(-50.2), up(-47.7), 0.12, "plain/weathered");
      for (const p of [front, back]) {
        const ring = (rx, rz, out, skin) => kit.plane(Array.from({ length: 8 }, (_, k) => p(1 + rx * Math.cos(((k + 0.5) * Math.PI) / 4), up(-47.7) + rz * Math.sin(((k + 0.5) * Math.PI) / 4), out)), skin);
        ring(0.58, 0.78, 0.07, "plain/white"); ring(0.24, 0.27, 0.085, "plain/black"); ring(0.13, 0.15, 0.1, "plain/white");
      }
      const post = at(-323, -587.9);
      kit.post(post, up(-50.6), up(-46.45), 0.14, "plain/white");
      kit.box([post[0] + 0.05, post[1] - 0.03, up(-46.8)], [post[0] + 1.05, post[1] + 0.03, up(-46.47)], "plain/white", { under: true });
      kit.box([post[0] - 0.03, post[1] - 1.05, up(-46.8)], [post[0] + 0.03, post[1] - 0.05, up(-46.47)], "plain/white", { under: true });
    });
    // The steps down to the crossing of Front Street.
    [[-324.3, -50.43], [-323.85, -50.6], [-323.45, -50.75]].forEach(([x, z], i) => board([x, -582.6], [x + 0.45, -582.6], -51.3, z, i % 2 ? "plain/tan" : "plain/weathered", 1.7));
  });
});

// Squared timbers and a barrel on Mill Street the day before the fire, in DZ alone.
register("mill-street-timbers", (kit, record) => {
  const { at } = scene(record), g = (x, y) => { const [u, v] = at(x, y); return [u, v, kit.ground(u, v)]; };
  const lay = (a, b, up = 0, s = 0.36) => { const [p, q] = [g(...a), g(...b)]; kit.beam([p[0], p[1], p[2] + s / 2 + up], [q[0], q[1], q[2] + s / 2 + up], s, s, "plain/tan"); };
  lay([-304.4, -616.1], [-297.5, -621]);
  lay([-304.6, -615.3], [-296.9, -620.7]);
  lay([-304.9, -614.6], [-297.1, -620]);
  lay([-304.2, -614.4], [-297.3, -619.2]);
  lay([-302.6, -615.6], [-297.2, -619.4], 0.36, 0.3);
  const [u, v, z] = g(-301.5, -615.1);
  kit.beam([u - 0.4, v - 0.2, z + 0.55], [u + 0.4, v + 0.2, z + 0.55], 0.5, 0.5, "boards/weathered");
});

// Roofs over the walk at Front and Cherry, from the outlines of the maps.
register("mill-street-cherry-shelters", (kit, record) => {
  const { at, up } = scene(record);
  shelter(kit, at(-308.2, -498.4), at(-308.2, -483), up(-45.6), { out: 3, posts: [0.3, 5.2, 10.2, 15.1] });
  shelter(kit, at(-302, -496), at(-308.2, -496), up(-45.6), { out: 2.6, posts: [0.3, 5.9] });
  // The board of the hardware store at 704 Front, across the walk on two posts. IQ shows its first four letters.
  // Whether it hung there longer than IQ is not known.
  kit.during(1884.6, 1887, () => kit.fine(() => {
    const a = at(-312.1, -482), b = at(-308.6, -482);
    kit.letters("HARDWARE", a, b, up(-42.95), 1.1, { ink: "black", board: "white", out: 0.08 });
    kit.letters("HARDWARE", b, a, up(-42.95), 1.1, { ink: "black", board: "white", out: 0.08 });
    for (const q of [a, b]) kit.post(q, Math.max(-0.6, kit.ground(...q)), up(-41.8), 0.14, "plain/white");
  }));
  shelter(kit, at(-332, -505), at(-332, -512.4), up(-45.4), { out: 3.2, posts: [0.3, 3.7, 7.1] });
});

// The three wooden stores on the ground of Front Street 56 to 58 before its brick row, from IQ. The first has
// brackets and hoods, the others plain boards. Walls, tops, windows, roofs and awnings are measured in IQ.
register("mill-street-chicago-boot-store", (kit, record) => {
  const { at, up } = scene(record), X = -329.7, floor = up(-45.5), wood = { on: "clapboard", paint: "white", trim: "white", foot: "boards" };
  const plain = kit.facade({ ...wood, storeys: 1, bays: 0, window: "none" }), side = kit.facade({ ...wood, paint: "weathered", storeys: 2, bays: 0, window: "none" });
  const back = kit.facade({ ...wood, paint: "weathered", storeys: 2, bays: 2, window: "old", ground: "door" });
  const houses = [
    { y0: -544.7, y1: -536.05, top: -39.65, eave: -41.75, ridge: -39.9, west: -341, paint: "cream" },
    { y0: -535.8, y1: -529.1, top: -39.9, eave: -41.7, ridge: -39.95, west: -342, paint: "white", windows: [-534.85, -530.85] },
    { y0: -528.7, y1: -522.55, top: -39.7, eave: -41.4, ridge: -39.3, west: -342.6, paint: "white", windows: [-526.95, -523.75] },
  ];
  for (const { y0, y1, top, eave, ridge, west, paint, windows } of houses) {
    const a = at(X, y0), b = at(X, y1), c = at(west, y1), e = at(west, y0), brow = up(top), l = y1 - y0, p = kit.onWall(a, b);
    storefront(kit, a, b, floor, paint, "brown", 3, 1);
    kit.wall(a, b, brow - floor, kit.facade({ ...plain, paint }), { from: floor });
    kit.wall(b, c, up(eave), side);
    kit.wall(c, e, up(eave), back, { gable: up(ridge) - up(eave) });
    kit.wall(e, a, up(eave), side);
    kit.gable([a[0], a[1] + 0.4, c[0], c[1]], up(eave), up(ridge) - up(eave), { along: "v", over: 0.3, ends: [0, 0.3], skin: "roof/shingle", trim: "weathered" });
    wing(kit, a, b, floor, brow, 0.5, kit.facade({ ...plain, paint: "weathered" }), "plain/weathered");
    if (windows) {
      kit.bar(p, -0.05, l + 0.05, brow - 0.12, brow + 0.05, 0.3, "plain/cream");
      kit.fine(() => { for (const y of windows) sash(kit, p, y - y0, up(-44.05), 0.8, 1.62, { cap: 0.1, trim: "plain/cream", lights: 2 }); });
      // The awning hangs on two poles.
      shelter(kit, a, b, up(-45), { posts: windows[0] < -530 ? [] : [0.4, l - 0.4], out: 3.3, drop: 0.52, skin: "plain/cream" });
      kit.fine(() => { for (const x of [0.12, l - 0.12]) kit.beam(p(x, up(-42.9), 0.05), p(x, up(-44.95), 3.2), 0.13, 0.13, "timber/pile"); });
    } else {
      crown(kit, a, b, brow, { at: [0.3, 2.95, 5.7, l - 0.3], out: 0.8, high: 1.35, skin: "plain/cream", ends: "plain/cream" });
      kit.fine(() => {
        for (const x of [1.35, 4.05, 6]) sash(kit, p, x + 0.35, up(-44.05), 0.92, 1.75, { cap: 0.3, trim: "plain/cream" });
        const z = up(-41.35), q = 0.17;
        kit.plane(Array.from({ length: 10 }, (_, i) => p(2.05 + q * Math.cos((i * Math.PI) / 5), z + q * Math.sin((i * Math.PI) / 5), 0.04)), "plain/black");
        kit.letters("CHICAGO BOOT & SHOE STORE", along(a, b, 0.2), along(a, b, l - 0.2), up(-44.72), 0.42, { ink: "white", board: "black", out: 0.1 });
      });
      awning(kit, a, b, 0.4, l - 0.4, up(-45.1), { out: 2.6, drop: 1.4, skin: "plain/canvas" });
    }
  }
  for (const [x, y, z] of [[-341.2, -526, -39.1], [-333, -526, -39.45], [-333, -532.4, -40.1], [-341.4, -532.4, -40.2]]) stackOf(kit, at(x, y), up(z) - 0.9, up(z) + 1, 0.55);
  // The staffs: one on the roof with two props, one at the curb.
  kit.post(at(-332.3, -535.9), up(-41), up(-33.1), 0.13, "plain/white");
  kit.fine(() => { for (const y of [-538.4, -533.6]) kit.beam([...at(-332.3, -535.9), up(-38.1)], [...at(-332.3, y), up(-40.6)], 0.09, 0.09, "timber/pile"); });
  kit.post(at(-325.7, -526.8), up(-49.6), up(-33.6), 0.16, "plain/white");
  // The booth of canvas before nos 59 and 60, with a sheet hung along the shop beside it.
  kit.during(1885.4, 1885.6, () => {
    const [x0, x1, y0, y1] = [-331.7, -328.75, -511.5, -502.3], g = up(-49), hi = up(-42.35), lo = up(-43.2), c = "plain/canvas";
    const quad = (...q) => { kit.quad(...q, c); kit.quad(...[...q].reverse(), c); };
    quad([...at(x1, y0), lo], [...at(x1, y1), lo], [...at(x0, y1), hi], [...at(x0, y0), hi]);
    quad([...at(x0, y0), g], [...at(x1, y0), g], [...at(x1, y0), lo], [...at(x0, y0), hi]);
    quad([...at(x1, y0), g], [...at(x1, -506.2), g], [...at(x1, -506.2), lo], [...at(x1, y0), lo]);
    quad([...at(-330.9, -516.6), g], [...at(-331.3, y0), g], [...at(-331.3, y0), hi], [...at(-330.9, -516.6), hi]);
  });
  // The street on the Fourth of July: banners, strings of flags and cut firs at the curb.
  kit.during(1885.49, 1885.53, () => kit.fine(() => {
    const line = (p, q, sag, n, each) => { for (let i = 0; i < n; i++) { const s = [i / n, (i + 1) / n].map((k) => p.map((v, j) => v + (q[j] - v) * k - (j === 2 ? 4 * sag * k * (1 - k) : 0))); each(s[0], s[1], i); } };
    const banner = (p, q, high, texts) => {
      const [a, b] = [at(p[0], p[1]), at(q[0], q[1])];
      for (const [text, z, size] of texts) for (const [s, t] of [[a, b], [b, a]]) kit.letters(text, s, t, up(p[2]) + z, size, { ink: "black", board: "white", out: 0.02 });
      kit.box([Math.min(a[0], b[0]), Math.min(a[1], b[1]), up(p[2])], [Math.max(a[0], b[0]) + 0.02, Math.max(a[1], b[1]) + 0.02, up(p[2]) + high], "plain/white", { under: true });
    };
    banner([-325.8, -535, -46.3], [-316, -535, -46.3], 0.95, [["THE CHICAGO BOOT AND SHOE STORE", 0.18, 0.6]]);
    banner([-327.4, -499, -43.3], [-317.1, -499, -43.3], 1, [["PORTLANDS VS. SEATTLES.", 0.64, 0.3], ["BASE BALL MATCHES", 0.31, 0.3], ["SATURDAY & MONDAY AFTERNOONS AT RACE TRACK", 0.06, 0.2]]);
    for (const [y, z] of [[-516, -44], [-488, -44], [-459, -43.8], [-440, -43.5], [-420, -43.2]]) line([...at(-325.6, y), up(z)], [...at(-311, y + 1), up(z)], 1, 14, (s, t, i) => {
      kit.beam(s, t, 0.03, 0.03, "plain/weathered");
      if (i % 2) for (const [f, g] of [[s, t], [t, s]]) kit.quad([f[0], f[1], f[2] - 0.62], [g[0], g[1], g[2] - 0.62], g, f, i % 4 === 1 ? "plain/white" : "plain/cream");
    });
    for (const [x, y, high] of [[-327.2, -506.2, 4], [-327.2, -503.5, 4.8], [-327.1, -499.3, 4.2], [-327.3, -491.3, 4.6], [-327.5, -485.3, 4], [-324.9, -470, 4], [-324.8, -462, 4.4], [-311.3, -503.6, 3.8]]) {
      const c = at(x, y), g = kit.ground(...c), f = Math.max(g, up(y > -500 ? -48.6 : -49.1));
      kit.lathe(c, [[0.06, f], [0.06, f + 0.5], [1.15, f + 0.55], [0.5, f + high * 0.45], [0.85, f + high * 0.45], [0.35, f + high * 0.75], [0.5, f + high * 0.75], [0.02, f + high]], { sides: 9, skin: "plain/olive" });
    }
  }));
});

// The false front of the saloon, the grocery and the barber on the ground of the Union Block, and the low store
// at its south side. The ends, the windows, the boards and the cornice are measured in IQ.
register("mill-street-odd-row", (kit, record) => {
  const { at, up } = scene(record), X = -327.6, S = -463.1, M = -449.5, N = -442.9, B = -349, floor = 0;
  const wood = { on: "clapboard", paint: "white", trim: "white", foot: "boards", storeys: 2 }, plain = kit.facade({ ...wood, storeys: 1, bays: 0, window: "none" });
  const side = kit.facade({ ...wood, paint: "weathered", bays: 0, window: "none" }), back = kit.facade({ ...wood, paint: "weathered", bays: 2, window: "old", ground: "door" });
  const a = at(X, S), b = at(X, N), top = up(-38.5), eave = up(-40.2), p = kit.onWall(a, b), l = N - S, low = 3.4;
  storefront(kit, a, b, low, "white", "brown", 6, 2);
  kit.wall(a, b, top - low, plain, { from: low });
  wing(kit, a, b, low, top, 0.5, plain, "plain/weathered");
  for (const [y0, y1, rise] of [[S, M, 1.5], [M, N, 1.1]]) {
    const [c, d, e, f] = [at(X, y0), at(X, y1), at(B, y1), at(B, y0)];
    kit.wall(d, e, eave, side);
    kit.wall(e, f, eave, back, { gable: rise });
    kit.wall(f, c, eave, side);
    kit.gable([c[0], c[1] + 0.4, e[0], e[1]], eave, rise, { along: "v", over: 0.15, ends: [0, 0.3], skin: "roof/shingle", trim: "weathered" });
  }
  // The cornice with a plain parapet of four posts on it.
  crown(kit, a, b, top, { at: [0.3, l - 0.3], out: 0.75, high: 0.9, skin: "plain/cream", ends: "plain/cream" });
  const q = kit.onWall(at(X - 0.1, S), at(X - 0.1, N));
  kit.bar(q, 0.1, l - 0.1, top, top + 0.95, 0.1, "plain/white");
  kit.quad([...at(X - 0.12, N), top], [...at(X - 0.12, S), top], [...at(X - 0.12, S), top + 0.95], [...at(X - 0.12, N), top + 0.95], "plain/weathered");
  kit.fine(() => {
    for (const x of [0.25, l * 0.36, l * 0.66, l - 0.25]) kit.bar(q, x - 0.16, x + 0.16, top, top + 1.1, 0.22, "plain/cream");
    kit.bar(q, 0, l, top + 0.92, top + 1.02, 0.18, "plain/cream");
    for (const y of [-460.95, -455.65, -450.6]) sash(kit, p, y - S, up(-42.6), 1.25, 2.05, { cap: 0.34, trim: "plain/cream", lights: 2 });
    for (const [y0, y1] of [[-458.35, -452.2], [S + 0.3, -460.4]]) kit.bar(p, y0 - S, y1 - S, up(-39.95), up(-39.45), 0.08, "plain/black");
    kit.bar(p, 0.2, l - 0.2, up(-42.95), up(-42.8), 0.14, "plain/cream");
    kit.bar(p, 4.5, 8, up(-43.45), up(-43.05), 0.08, "plain/black");
  });
  stackOf(kit, at(-334, M), eave, eave + 2.6, 0.6);
  shelter(kit, at(X, S), at(X, N), up(-44.55), { out: 3.2, drop: 0.45, skin: "plain/cream", posts: [0.3, 5, 9.8, 14.8, l - 0.3] });
  // The narrow store at the south side, a tall blank front 1.4 m behind the other.
  const W = -329, c = at(W, -469.1), d = at(W, S), e = at(B + 3, S), f = at(B + 3, -469.1), h = up(-42.4), high = up(-38.7), wide = S + 469.1, r = kit.onWall(c, d);
  storefront(kit, c, d, 3.2, "white", "brown", 2, 1);
  kit.wall(c, d, high - 3.2, plain, { from: 3.2 });
  wing(kit, c, d, h, high, 0.4, plain, "plain/weathered");
  kit.wall(e, f, h, back);
  kit.wall(f, c, h, side);
  kit.quad([...c, h + 0.3], [...d, h + 0.3], [...e, h], [...f, h], "tarroof/tar");
  kit.bar(r, -0.05, wide, high - 0.14, high + 0.06, 0.35, "plain/cream");
  // Its porch has a rail on the roof.
  shelter(kit, c, d, up(-45.3), { out: 4.2, drop: 0.3, skin: "plain/cream", posts: [0.3, wide - 0.4] });
  kit.fine(() => kit.rail(r(0.2, 0, 4).slice(0, 2), r(wide - 0.2, 0, 4).slice(0, 2), up(-45.25), { high: 0.8, pattern: "cross", skin: "white" }));
  // The board on end at its post.
  kit.fine(() => { for (const s of [1, -1]) kit.box([...at(-324.6, -466), up(-48.2)].map((v, i) => v - (i < 2 ? 0.16 : 0)), [...at(-324.6, -466), up(-45.3)].map((v, i) => v + (i < 2 ? 0.16 : 0)), s > 0 ? "plain/white" : "plain/white", { under: true }); });
});

// The plumber and the saloon at the corner of Columbia Street: a low false front, a roof over the walk that turns
// the corner, and the house behind with its hipped end to the street. Measured in IQ.
register("mill-street-columbia-corner", (kit, record) => {
  const { at, up } = scene(record), X = -327.6, S = -442.9, N = -426, E = -419.2, B = -346, wood = { on: "clapboard", paint: "white", trim: "white", foot: "boards" };
  const plain = kit.facade({ ...wood, storeys: 1, bays: 0, window: "none" }), side = kit.facade({ ...wood, paint: "weathered", storeys: 1, bays: 0, window: "none" });
  const back = kit.facade({ ...wood, paint: "weathered", storeys: 1, bays: 3, window: "old", ground: "door" });
  const a = at(X, S), b = at(X, N), top = up(-41.65), roof = up(-42.9), shop = 3.5;
  storefront(kit, a, b, shop, "white", "brown", 5, 1);
  kit.wall(a, b, top - shop, plain, { from: shop });
  wing(kit, a, b, shop, top, 0.4, plain, "plain/weathered");
  kit.wall(b, at(B, N), roof, side);
  kit.wall(at(B, N), at(B, S), roof, back);
  kit.wall(at(B, S), a, roof, side);
  kit.quad([...a, roof + 0.3], [...b, roof + 0.3], [...at(B, N), roof], [...at(B, S), roof], "tarroof/tar");
  const p = kit.onWall(a, b);
  kit.fine(() => kit.bar(p, 0, N - S, top - 0.2, top + 0.04, 0.3, "plain/brown"));
  // The house at the corner, its long side on Columbia Street.
  const c = at(X + 0.3, N + 0.05), d = at(X + 0.3, E), e = at(-352, E), f = at(-352, N + 0.05), eave = up(-41.9);
  storefront(kit, c, d, shop, "white", "brown", 2, 1);
  kit.wall(c, d, eave - shop, plain, { from: shop });
  kit.wall(d, e, eave, kit.facade({ ...wood, storeys: 2, first: 3.4, bays: 6, window: "old", ground: "old" }));
  kit.wall(e, f, eave, back);
  kit.wall(f, c, eave, side);
  kit.hip([Math.min(c[0], e[0]), Math.min(c[1], e[1]), Math.max(c[0], e[0]), Math.max(c[1], e[1])], eave, 1.9, { over: 0.35, skin: "roof/shingle", trim: "weathered" });
  stackOf(kit, at(-330.2, -424.2), eave + 0.3, eave + 2.2, 0.6);
  // Its sign on the south wall, over the low roof.
  kit.fine(() => kit.bar(kit.onWall(f, c), 20.2, 23.7, eave - 0.78, eave - 0.1, 0.08, "plain/black"));
  shelter(kit, a, d, up(-44.4), { out: 3, drop: 1.1, skin: "plain/cream", posts: [0.3, 4.2, 8, 12, 16, 20, 23.2] });
});

// The long row between Columbia and Marion Street: one low front, one flat roof and a roof of planks over the
// walk. IQ has the top of the front level from end to end.
register("mill-street-colman-row", (kit, record) => {
  const { at, up } = scene(record), S = -400, N = -335.8, B = -343.5, X = (y) => -328.7 + (0.7 * (y - S)) / (N - S), wood = { on: "clapboard", paint: "white", trim: "white", foot: "boards" };
  const plain = kit.facade({ ...wood, storeys: 1, bays: 0, window: "none" }), side = kit.facade({ ...wood, paint: "weathered", storeys: 1, bays: 0, window: "none" });
  const a = at(X(S), S), b = at(X(N), N), c = at(B, N), d = at(B, S), top = up(-41.15), roof = up(-42.3), low = 3.4, l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b);
  storefront(kit, a, b, low, "white", "brown", 18, 3);
  kit.wall(a, b, top - low, plain, { from: low });
  wing(kit, a, b, low, top, 0.35, plain, "plain/weathered");
  kit.wall(b, c, roof, side);
  kit.wall(c, d, roof, kit.facade({ ...wood, paint: "weathered", storeys: 1, bays: 14, window: "old", ground: "old" }));
  kit.wall(d, a, roof, side);
  kit.quad([...a, roof + 0.25], [...b, roof + 0.25], [...c, roof], [...d, roof], "tarroof/tar");
  kit.fine(() => kit.bar(p, 0, l, top - 0.16, top + 0.05, 0.32, "plain/brown"));
  shelter(kit, a, b, up(-44.95), { out: 3.2, drop: 1.05, skin: "plain/cream", posts: Array.from({ length: 17 }, (_, i) => 0.4 + ((l - 0.8) * i) / 16) });
});

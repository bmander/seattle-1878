// Commercial Street between Washington and Main as Sammis photographed it about 1865
// (AV), and as Robinson did a few years later (AG and AH).
//
// Places and heights come from AV and AG together, with their cameras tied to the livery
// stable, the San Francisco Store and the shops S405, which stood in both times. Openings
// are read from the two photographs. What the photographs do not show is plain wall.
import { register } from "./index.js";

const rect = (w, d) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];

// A sash window in relief: a casing, dark glass and thin bars.
export function sash(kit, p, x0, x1, y0, y1, { across = 2, up = 4, trim = "plain/white", out = 0 } = {}) {
  const c = 0.1, t = 0.035;
  kit.bar(p, x0 - c, x1 + c, y0 - c, y1 + c, out + 0.04, trim);
  kit.bar(p, x0, x1, y0, y1, out + 0.065, "plain/black", { ends: false, top: false, under: false });
  for (let i = 1; i < across; i++) { const x = x0 + ((x1 - x0) * i) / across; kit.bar(p, x - t / 2, x + t / 2, y0, y1, out + 0.09, trim, { top: false, under: false }); }
  for (let i = 1; i < up; i++) { const y = y0 + ((y1 - y0) * i) / up, h = i * 2 === up ? t : t / 2; kit.bar(p, x0, x1, y - h, y + h, out + 0.09, trim, { ends: false }); }
  kit.bar(p, x0 - c, x1 + c, y0 - c - 0.05, y0 - c, out + 0.1, trim);
}
// A door: glass in the upper part if it has any, a panel below.
export function door(kit, p, x0, x1, high, { glass = 0, leaf = "plain/white", trim = "plain/white" } = {}) {
  const c = 0.1;
  kit.bar(p, x0 - c, x1 + c, 0, high + c, 0.04, trim, { under: false });
  kit.bar(p, x0, x1, 0.04, high, 0.065, leaf, { ends: false, top: false, under: false });
  if (glass) sash(kit, p, x0 + 0.12, x1 - 0.12, high - glass, high - 0.12, { trim: leaf, out: 0.045 });
}
// A false front, whose back shows over a lower roof behind it.
export function falseFront(kit, a, b, high, face, { cap, out = 0.3, thick = 0.14 }) {
  kit.wall(a, b, high, face);
  const back = "boards/weathered";
  kit.quad([b[0], b[1] + thick, 0], [a[0], a[1] + thick, 0], [a[0], a[1] + thick, high], [b[0], b[1] + thick, high], back);
  for (const [q, s] of [[a, 1], [b, -1]]) {
    const front = [q[0], q[1], 0], rear = [q[0], q[1] + thick, 0], ring = s > 0 ? [rear, front] : [front, rear];
    kit.quad(ring[0], ring[1], [ring[1][0], ring[1][1], high], [ring[0][0], ring[0][1], high], "plain/" + face.trim);
  }
  kit.box([a[0] - 0.12, a[1] - out, high - 0.02], [b[0] + 0.12, b[1] + thick + 0.05, high + 0.1], "plain/" + cap, { under: true });
  kit.fine(() => kit.box([a[0] - 0.06, a[1] - out * 0.55, high - 0.2], [b[0] + 0.06, b[1], high - 0.02], "plain/" + cap, { under: true }));
}
export const wood = (kit, paint, more = {}) => kit.facade({ on: "clapboard", paint, trim: paint, bays: 0, corners: true, foot: "boards", lit: 0, ...more });

register("wagon-shop-1865", (kit, record, { q: { w, d } }) => {
  const [a, b, c, e] = rect(w, d), high = 2.9, rise = 1.4, wall = wood(kit, "weathered");
  kit.wall(a, b, high, wall, { gable: rise });
  kit.wall(b, c, high, wall);
  kit.wall(c, e, high, wall, { gable: rise });
  kit.wall(e, a, high, wall);
  kit.gable([a[0], a[1], c[0], c[1]], high, rise, { over: 0.15, ends: [0.1, 0.1], trim: "weathered" });
  kit.fine(() => {
    const p = kit.onWall(a, b);
    // Two light openings in a dark front.
    door(kit, p, 0.75, 1.55, 2.0, { leaf: "boards/canvas", trim: "plain/canvas" });
    kit.bar(p, 2.45, 3.25, 0.35, 1.95, 0.05, "boards/canvas");
  });
});

register("mercer-house-1865", (kit, record, { q: { w, d } }) => {
  const [a, b, c, e] = rect(w, d), high = 2.85, rise = 1.5, side = wood(kit, "weathered");
  kit.wall(a, b, high, wood(kit, "white"), { gable: rise });
  kit.wall(b, c, high, side);
  kit.wall(c, e, high, side, { gable: rise });
  kit.wall(e, a, high, side);
  kit.gable([a[0], a[1], c[0], c[1]], high, rise, { over: 0.35, ends: [0.45, 0.2], trim: "white" });
  kit.fine(() => {
    const p = kit.onWall(a, b);
    sash(kit, p, 0.65, 1.35, 1.0, 2.1);
    door(kit, p, 1.9, 2.7, 2.1, { glass: 1.1 });
    sash(kit, p, 3.5, 4.2, 1.0, 2.1);
    kit.letters("STORE", [a[0] + 1.55, a[1] - 0.05], [a[0] + 3.2, a[1] - 0.05], 2.42, 0.38, { ink: "white", board: "black" });
    // The end of the board fence that closed the yard to the south.
    kit.box([b[0], b[1] + 0.2, kit.ground(b[0] + 0.5, b[1]) - 0.2], [b[0] + 1.7, b[1] + 0.28, 1.0], "boards/weathered");
  });
});

register("false-front-1869", (kit, record, { q: { w, d } }) => {
  const [a, b, c, e] = rect(w, d), top = 4.75, high = 3.3, low = 2.7, side = wood(kit, "weathered", { on: "boards" });
  falseFront(kit, a, b, top, wood(kit, "buff", { trim: "white" }), { cap: "white" });
  kit.wall(b, c, low, side);
  kit.wall(c, e, low, side);
  kit.wall(e, a, low, side);
  for (const [q, r] of [[b, c], [e, a]]) {
    const pts = q === b ? [[...q, low], [...r, low], [...q, high]] : [[...q, low], [...r, low], [...r, high]];
    kit.plane(pts, "boards/weathered");
  }
  kit.lean([a[0], a[1] + 0.14, c[0], c[1]], low, high, { up: "front", over: 0.15, trim: "weathered" });
  // The shed that joined it to the store of Williamson, with pickets along the walk.
  const s0 = b[0] + 0.05, s1 = b[0] + 4.65, f = b[1] + 3, r = b[1] + 6.6;
  for (const [q, t] of [[[s0, f], [s1, f]], [[s1, f], [s1, r]], [[s1, r], [s0, r]], [[s0, r], [s0, f]]]) kit.wall(q, t, 2.6, side);
  kit.gable([s0, f, s1, r], 2.6, 1.2, { along: "u", over: 0.15, ends: [0, 0], trim: "weathered" });
  for (const x of [s0, s1]) { const g = [[x, f, 2.6], [x, r, 2.6], [x, (f + r) / 2, 3.8]]; kit.plane(x === s0 ? g.toReversed() : g, "boards/weathered"); }
  kit.rail([b[0], b[1] + 0.05], [b[0] + 4.7, b[1] + 0.05], 0, { high: 1.15, pattern: "pickets", skin: "white" });
  kit.fine(() => {
    const p = kit.onWall(a, b);
    door(kit, p, 0.6, 1.4, 2.35, { leaf: "plain/grey" });
    sash(kit, p, 2.4, 3.2, 0.75, 2.85, { up: 6 });
  });
});

register("williamson-1865", (kit, record, { q: { w, d } }) => {
  const [a, b, c, e] = rect(w, d), top = 4.95, high = 3.9, low = 2.9, side = wood(kit, "weathered");
  falseFront(kit, a, b, top, wood(kit, "white"), { cap: "white", out: 0.42 });
  kit.wall(b, c, low, side);
  kit.wall(c, e, low, side);
  kit.wall(e, a, low, side);
  kit.plane([[...b, low], [...c, low], [...b, high]], "clapboard/weathered");
  kit.plane([[...e, low], [...a, low], [...a, high]], "clapboard/weathered");
  kit.lean([a[0], a[1] + 0.14, c[0], c[1]], low, high, { up: "front", over: 0.1, trim: "weathered" });
  // The four rails that closed the yard towards the house of Mercer.
  kit.fine(() => {
    const y = a[1] + 0.35, x = a[0] - 9.7;
    for (let i = 0; i <= 4; i++) kit.post([x + (i * 9.7) / 4, y], kit.ground(x + (i * 9.7) / 4, y) - 0.2, 0.95, 0.12, "boards/weathered");
    for (const z of [0.2, 0.42, 0.64, 0.86]) kit.box([x, y - 0.09, z - 0.07], [a[0], y - 0.06, z + 0.07], "plain/canvas", { under: true });
    const p = kit.onWall(a, b);
    for (const x0 of [0.45, 1.95, 3.55, 5.15]) door(kit, p, x0, x0 + 0.95, 2.6, { glass: 1.6 });
    kit.bar(p, 0.25, 6.3, 2.78, 2.88, 0.14, "plain/white");
    kit.letters("WILLIAMSON", [a[0] + 1.4, a[1] - 0.06], [a[0] + 3.8, a[1] - 0.06], 3.1, 0.42, { ink: "black", board: "cream" });
  });
});

register("welch-greenfield-1865", (kit, record, { q: { w, d } }) => {
  const [a, b, c, e] = rect(w, d), high = 4.5, rise = 1.45, side = wood(kit, "weathered");
  kit.wall(a, b, high, wood(kit, "white"));
  kit.wall(b, c, high, side, { gable: rise });
  kit.wall(c, e, high, side);
  kit.wall(e, a, high, side, { gable: rise });
  kit.gable([a[0], a[1], c[0], c[1]], high, rise, { along: "u", over: 0.12, ends: [0.08, 0.05], trim: "white" });
  kit.chimney([b[0] - 1.1, 0.5], high + 0.8, high + rise + 1.1, { wide: 0.7, deep: 0.55 });
  kit.fine(() => {
    const p = kit.onWall(a, b);
    sash(kit, p, 0.7, 1.4, 1.05, 2.55, { across: 3 });
    door(kit, p, 2.2, 3.0, 2.5);
    door(kit, p, 4.05, 4.85, 2.5, { glass: 1.4 });
    sash(kit, p, 6.05, 6.75, 1.05, 2.55, { across: 3 });
    // The ring over the second door.
    const m = [a[0] + 3.95, a[1] - 0.1], ring = Array.from({ length: 13 }, (_, i) => [m[0] + 0.27 * Math.cos((i * Math.PI) / 6), m[1], 3.2 + 0.27 * Math.sin((i * Math.PI) / 6)]);
    for (let i = 1; i < 13; i++) kit.beam(ring[i - 1], ring[i], 0.09, 0.09, "plain/black", { ends: false });
  });
});

register("house-behind-shops-1865", (kit, record, { q: { w, d } }) => {
  const [a, b, c, e] = rect(w, d), high = 3.4, rise = 1.5, wall = wood(kit, "weathered");
  kit.wall(a, b, high, wall, { gable: rise });
  kit.wall(b, c, high, wall);
  kit.wall(c, e, high, wall, { gable: rise });
  kit.wall(e, a, high, wall);
  kit.gable([a[0], a[1], c[0], c[1]], high, rise, { over: 0.25, ends: [0.2, 0.2], trim: "weathered" });
  kit.chimney([0, a[1] + 1.9], high + rise - 0.4, high + rise + 0.9, { wide: 0.6 });
});

// The shed on the south side of the store of Hinds, which is the San Francisco Store (S139)
// of later years, and what else of its first form was gone by 1880: the end of the front, a
// balcony over the walk, a chimney, the ladder on the roof and the fences of the yard.
register("hinds-side-1865", (kit, record, { q: { w, d } }) => {
  const [a, b, c, e] = rect(w, d), low = 2.4, high = 3.3, step = 4.75, dark = wood(kit, "weathered", { on: "boards" });
  const s = [a[0] + 1, a[1]], store = b[0] + 8.7;
  kit.wall(a, s, low + 0.2, dark);
  falseFront(kit, s, b, step, wood(kit, "white"), { cap: "white", out: 0.2 });
  kit.wall(b, c, low, dark);
  kit.wall(c, e, low, dark);
  kit.wall(e, a, low, dark);
  kit.plane([[...c, low], [...e, low], [...c, high]], "boards/weathered");
  kit.plane([[...b, low], [...c, low], [...c, high], [...b, high]], "boards/weathered");
  kit.lean([a[0], a[1] + 0.14, c[0], c[1]], low, high, { up: "right", over: 0.12, skin: "roof/weathered", trim: "weathered" });
  // The balcony, with crossed rails.
  const out = a[1] - 2.7, z = 4.35;
  kit.box([s[0], out, z - 0.16], [store, a[1], z], "deck/plank", { under: true });
  for (let i = 0; i <= 4; i++) kit.post([s[0] + 0.1 + ((store - s[0] - 0.2) * i) / 4, out + 0.1], kit.ground(s[0] + ((store - s[0]) * i) / 4, out) - 0.1, z + 1.05, 0.13, "plain/white");
  kit.rail([s[0] + 0.1, out + 0.1], [store - 0.1, out + 0.1], z, { high: 0.95, pattern: "braces", skin: "white" });
  for (const x of [s[0] + 0.1, store - 0.1]) kit.rail([x, a[1]], [x, out + 0.1], z, { high: 0.95, pattern: "braces", skin: "white" });
  // On the roof of the store: its ridge runs 4.35 m to the north of this shed.
  const ridge = b[0] + 4.4, top = 7.9, eave = 3.28;
  kit.chimney([ridge - 0.5, a[1] + 13.6], top - 0.6, top + 1.1, { wide: 0.6, deep: 0.8 });
  kit.fine(() => {
    const p = kit.onWall(s, b), y = a[1] + 7.9;
    door(kit, p, 1.5, 2.3, 2.1, { leaf: "plain/black" });
    for (const v of [y, y + 0.45]) kit.beam([b[0] + 0.05, v, eave + 0.1], [ridge, v, top + 0.1], 0.06, 0.08, "plain/canvas");
    for (let i = 0; i < 13; i++) { const t = (i + 0.5) / 13, x = b[0] + 0.05 + (ridge - b[0]) * t, h = eave + 0.12 + (top - eave) * t; kit.beam([x, y, h], [x, y + 0.45, h], 0.05, 0.05, "plain/canvas"); }
    // Pickets round the yard, which lies lower than the walk.
    const line = (q, r, skin) => {
      const n = Math.ceil(Math.hypot(r[0] - q[0], r[1] - q[1]) / 2.4), at = (i) => [q[0] + ((r[0] - q[0]) * i) / n, q[1] + ((r[1] - q[1]) * i) / n];
      for (let i = 0; i < n; i++) {
        const g = at(i), h = at(i + 1), zg = kit.ground(...g), zh = kit.ground(...h);
        kit.screen([...g, zg], [...h, zh], 1.1, "pickets", skin);
        kit.beam([...g, zg + 0.85], [...h, zh + 0.85], 0.07, 0.07, "plain/" + skin);
      }
    };
    const y0 = a[1] - 0.1, near = a[0] - 11, mid = a[0] - 3;
    line([near, y0], [a[0], y0], "white");
    line([mid, y0], [mid, y0 + 8], "weathered");
    line([near, y0], [near, y0 + 12], "white");
  });
});

// Behind the store of Hinds: a dark house of two floors with a lower part towards the street.
register("sires-hotel-1865", (kit, record, { q: { w, d } }) => {
  const [a, b, c, e] = rect(w, d), x = a[0] + 6.3, high = 7.7, rise = 2.9, back = a[1] + 2.4, low = 6.6, join = 7.35;
  const dark = wood(kit, "brown", { trim: "white" }), light = wood(kit, "canvas", { on: "boards", trim: "white" });
  // The part of two floors.
  const m = [x, a[1]], n = [x, e[1]];
  kit.wall(a, m, high, dark);
  kit.wall(m, n, high, dark, { gable: rise });
  kit.wall(n, e, high, dark);
  kit.wall(e, a, high, dark, { gable: rise });
  kit.gable([a[0], a[1], x, e[1]], high, rise, { along: "u", over: 0.3, ends: [0.2, 0.15], skin: "roof/weathered", trim: "white" });
  // The part to the east, with a lean-to in front.
  const up = high + rise - join - 0.05, f = [x, back], g = [b[0], back];
  kit.wall(f, g, join, light);
  kit.wall(g, c, join, dark, { gable: up });
  kit.wall(c, n, join, dark);
  kit.gable([x, back, c[0], c[1]], join, up, { along: "u", over: 0.05, ends: [0, 0.2], trim: "white" });
  kit.wall(m, b, low, light);
  kit.wall(b, g, low, light);
  kit.plane([[...b, low], [...g, low], [...g, join]], "boards/canvas");
  kit.lean([x, a[1], b[0], back], low, join, { up: "back", over: 0.12, trim: "white" });
  kit.fine(() => {
    const p = kit.onWall(a, m), q = kit.onWall(m, b);
    for (const at of [2.1, 4.2]) for (const z of [1.55, 4.7]) sash(kit, p, at, at + 0.95, z, z + 1.65, { across: 3 });
    door(kit, q, 3.1, 4.1, 2.3, { leaf: "plain/black" });
  });
});

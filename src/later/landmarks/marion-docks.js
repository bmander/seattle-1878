// The buildings on the docks between Marion and Columbia Street in 1885 and 1886.
//
// Moore's panorama CF and the picture CD, both of about 1886, show them from the water.
// seattle/fits/fit_docks.py solves the hay warehouse, the long shed, Budlong's boathouse and
// the coal bunkers together with the cameras. The smaller sheds are read off CF and CD with
// those cameras. All fronts look west to the bay but the shops on Columbia Street and the
// scow. What one cannot see from the bay, the north and east sides, is a guess.
import { register } from "./index.js";
import { corners } from "../build.js";
import { sash } from "./commercial-1865.js";
import { gap, hall, lumber, onDeck, onRoof, painted, pathOf, rectOf, slider } from "./works-parts.js";

const boards = (kit, paint, more = {}) => kit.facade({ on: "boards", paint, trim: paint, bays: 0, foot: "boards", corners: false, lit: 0, ...more });
const pile = "timber/pile", old = "timber/weathered";

// An open boat, bow towards +v. at is its middle, z the keel.
function boat(kit, [u, v], z, { long = 4.6, wide = 1.4, high = 0.55, skin = "boards/white" } = {}) {
  const ring = [-1, -0.6, 0, 0.55, 1].map((s) => [v + (s * long) / 2, (wide / 2) * [0.62, 0.95, 1, 0.72, 0.03][Math.round((s + 1) * 2)], high * (1 + 0.35 * s * s)]);
  for (let i = 0; i < 4; i++) for (const k of [-1, 1]) {
    const [a, b] = [ring[i], ring[i + 1]], q = [[u + k * a[1] * 0.45, a[0], z], [u + k * b[1] * 0.45, b[0], z], [u + k * b[1], b[0], z + b[2]], [u + k * a[1], a[0], z + a[2]]];
    kit.quad(...q, skin, 0, 0);
    kit.quad(...q.slice().reverse(), "boards/brown");
  }
  const [s] = ring;
  kit.quad([u - s[1] * 0.45, s[0], z], [u + s[1] * 0.45, s[0], z], [u + s[1], s[0], z + s[2]], [u - s[1], s[0], z + s[2]], skin);
  for (const t of [-0.25, 0.2]) kit.box([u - wide * 0.45, v + t * long - 0.12, z + high * 0.6], [u + wide * 0.45, v + t * long + 0.12, z + high * 0.68], "plain/brown", { under: true });
}
// The buildings are drawn over the sea, so what floats must end at the water.
const water = (kit) => -54.65 - kit.oz;
// Planks on logs, that lie in the water.
function float(kit, [l, f, r, b], top, skin = "deck/weathered") {
  kit.box([l, f, top - 0.12], [r, b, top], skin, { under: true });
  kit.box([l + 0.1, f + 0.1, water(kit)], [r - 0.1, b - 0.1, top - 0.12], pile);
}

// A shed with a sliding door in its west gable, shut or open.
function gabled(kit, plan, { high, rise, over, eaves, door, wide, tall, shut, paint = "weathered" }) {
  onDeck(kit);
  const { w, d } = plan.q, f = boards(kit, paint);
  const it = hall(kit, { size: [w, d], high, rise, facade: f, trim: "weathered", over: eaves, ends: [over, over], skin: "roof/weathered" }), [a, b] = it.path;
  if (shut) slider(kit, a, b, door + w / 2, { wide, high: tall, skin: paint, trim: paint, brace: "none" });
  else gap(kit, a, b, door + w / 2, { wide, high: tall });
  // Strips over the joints of the boards.
  kit.fine(() => {
    const p = kit.onWall(a, b);
    for (let x = 0.3; x < w; x += 0.42) if (Math.abs(x - door - w / 2) > wide / 2 + 0.15) kit.bar(p, x - 0.025, x + 0.025, 0, high + rise * (1 - Math.abs(x - w / 2) / (w / 2)) - 0.08, 0.03, "plain/" + paint, { top: false, under: false });
  });
  return it;
}

register("colman-hay-warehouse", (kit, record, plan) => {
  const { w } = plan.q, it = gabled(kit, plan, { high: record.wall, rise: record.rise, over: 0.45, eaves: 0.27, door: 0, wide: 3.6, tall: 3.5, shut: true });
  slider(kit, it.path[2], it.path[3], w / 2, { wide: 3.6, high: 3.5, skin: "weathered" });
});

register("marion-long-shed", (kit, record, plan) => {
  const { w, d } = plan.q, high = record.wall, rise = record.rise;
  gabled(kit, plan, { high, rise, over: 0.4, eaves: 0.35, door: 1.35, wide: 3.4, tall: 3.5 });
  // Two skylights in the south slope.
  const on = (u, v, o = 0.05) => [u, v, high + rise * (1 - u / (w / 2)) + o];
  for (const v of [9.4, 22.4]) {
    const [n, s] = [1.8, 3.5], x = v - d / 2;
    kit.quad(on(s, x - 1.1, 0.12), on(s, x + 1.1, 0.12), on(n, x + 1.1, 0.12), on(n, x - 1.1, 0.12), "plain/slate");
    kit.fine(() => {
      for (const [p, q] of [[[n, x - 1.1], [n, x + 1.1]], [[s, x - 1.1], [s, x + 1.1]], [[n, x - 1.1], [s, x - 1.1]], [[n, x + 1.1], [s, x + 1.1]], [[n, x], [s, x]]]) kit.beam(on(...p, 0.1), on(...q, 0.1), 0.1, 0.12, "plain/weathered", { ends: false });
    });
  }
});

// What lay on the dock between the two sheds. at the middle of the record is the tallest pile.
register("marion-lumber", (kit) => {
  onDeck(kit);
  const piles = [[0, 0, 6, 2.6], [-0.6, 3.6, 6.4, 2.1], [0.8, -3.8, 6, 2.4], [1.2, -7.6, 5.6, 2.2], [-6.4, 1.4, 5, 1.9], [-6.2, 5.4, 5.4, 1.6], [0.6, 8.6, 6, 1.3], [3.4, 12.4, 3.4, 1.5], [-5, 11.6, 5, 1.2]];
  for (const [u, v, long, high] of piles) {
    lumber(kit, [u, v], { long, wide: 2.6, high });
    if (u || v) kit.solid(u - long / 2, v - 1.3, u + long / 2, v + 1.3);
  }
});

// White above, with a gallery all round, and a float below. open: the lower storey is only
// posts, with the boats between them.
const budlong = (open) => (kit, record, plan) => {
  const { w, d } = plan.q, high = record.wall, sea = water(kit), top = -54.4 - kit.oz;
  onDeck(kit, 3);
  const [a, b, c, e] = pathOf(0, 0, w, d), white = kit.facade({ on: "clapboard", paint: "white", trim: "white", bays: 0, corners: true, foot: "boards", lit: 0 });
  const side = { ...white, bays: 8, storeys: 1, first: high, window: "barn" };
  kit.wall(a, b, high, white, { foot: 0 });
  kit.wall(b, c, high, side, { foot: 0 });
  kit.wall(c, e, high, { ...side, bays: 2 }, { foot: 0 });
  kit.wall(e, a, high, side, { foot: 0 });
  // The gallery and its rails. It is wider on the west.
  const out = [-w / 2 - 0.87, -d / 2 - 1.48, w / 2 + 0.87, d / 2 + 0.9], [l, f, r, k] = out;
  kit.box([l, f, -0.24], [r, k, 0], "deck/white", { under: true });
  kit.hip(out, 2.9, 2.0, { over: 0.1, skin: "roof/shingle", trim: "white", deep: 0.14 });
  kit.fine(() => {
    const p = kit.onWall(a, b), ring = corners([l + 0.08, f + 0.08, r - 0.08, k - 0.08]), black = "plain/black";
    // Two windows and a door in the west wall.
    for (const [x0, x1] of [[-3.4, -2.4], [1.2, 2.3]]) sash(kit, p, x0 + w / 2, x1 + w / 2, 1.4, 2.4, { trim: "plain/white" });
    kit.bar(p, w / 2 - 1.2, w / 2 - 0.2, 0.02, 2.4, 0.03, black);
    ring.forEach((s, i) => {
      const t = ring[(i + 1) % 4], long = Math.hypot(t[0] - s[0], t[1] - s[1]), n = Math.round(long / 2.9), at = (x, z) => [s[0] + ((t[0] - s[0]) * x) / n, s[1] + ((t[1] - s[1]) * x) / n, z];
      for (let j = 0; j < n; j++) {
        kit.post(at(j, 0).slice(0, 2), 0, 2.9, 0.1, "plain/white");
        for (const z of [0.5, 0.95]) kit.beam(at(j, z), at(j + 1, z), 0.05, 0.07, "plain/white", { ends: false });
        for (const m of [1 / 3, 2 / 3]) kit.post(at(j + m, 0).slice(0, 2), 0, 0.95, 0.05, "plain/white");
      }
    });
    kit.cylinder([0, -d / 2 + 3.4], 4.7, 9.6, 0.06, 0.03, { sides: 6, skin: "plain/white" });
  });
  // The lettering of the roof. The slope is 2 m high on 5.2 m, or a little steeper in the ends.
  const h = Math.min(r - l, k - f) / 2, up = (t) => 2.9 + 2.0 * t + 0.03;
  const west = (u, t) => [u, f + h * t, up(t)], south = (v, t) => [r - h * t, v, up(t)];
  onRoof(kit, "BOATS TO LET", west(-3.6, 0.13), west(3.6, 0.13), west(-3.6, 0.5), 0.95);
  onRoof(kit, "BOAT HOUSE", south(-9.2, 0.12), south(9.6, 0.12), south(-9.2, 0.6), 2.0);
  onRoof(kit, "BUDLONG'S", south(-7.2, 0.56), south(6.4, 0.56), south(-7.2, 0.9), 1.6);
  if (open) {
    kit.quad([-w / 2 + 0.4, d / 2 - 1, top], [w / 2 - 0.4, d / 2 - 1, top], [w / 2 - 0.4, d / 2 - 1, -0.24], [-w / 2 + 0.4, d / 2 - 1, -0.24], "plain/black");
    for (const u of [-w / 2 + 0.2, 0, w / 2 - 0.2]) for (let v = -d / 2 + 0.2; v < d / 2; v += 4.4) kit.post([u, v], top, -0.24, 0.26, pile);
    float(kit, [-w / 2 - 0.4, -d / 2 - 0.6, w / 2 + 0.4, d / 2], top);
    kit.fine(() => {
      for (const [u, v] of [[-2.4, -10.4], [2.2, -10], [-2.2, -4.6], [2.4, -3.8], [0.1, 2]]) boat(kit, [u, v], top + 0.12);
      for (const [v, n] of [[-9, 5.2], [-2.5, 4.6], [3.4, 5]]) boat(kit, [w / 2 + 2.2, v], sea - 0.02, { long: n, wide: 1.6, high: 0.62 });
    });
  } else {
    kit.walls([a, b, c, e], -0.24 - top, "boards/slate", { from: top, foot: 0 });
    float(kit, [-w / 2 - 0.6, -d / 2 - 4.4, w / 2 + 0.6, d / 2 + 0.6], top);
    kit.fine(() => { for (const [v, n] of [[-3, 4.8], [2.6, 4.4]]) boat(kit, [w / 2 + 2.4, v], sea - 0.02, { long: n, wide: 1.6, high: 0.62 }); });
  }
  // Four piles that hold the float.
  for (const [u, v] of [[l - 0.3, -d * 0.32], [r + 0.3, -d * 0.36], [l - 0.3, d * 0.3], [r + 0.3, d * 0.3]]) kit.cylinder([u, v], sea, -0.4, 0.17, 0.15, { sides: 7, skin: pile });
};
register("budlong-boathouse-open", budlong(true));
register("budlong-boathouse", budlong(false));

register("marion-coal-bunkers", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, high = record.wall, rise = record.rise, h = w / 2, bays = 6, step = d / bays;
  const rail = 3.7, mid = 3.05, low = 1.45, wood = "boards/weathered";
  // The hopper: a boarded box whose floor falls from the middle to both long sides.
  for (const [v, flip] of [[-d / 2, false], [d / 2, true]]) {
    const face = [[-h, v, low], [0, v, mid], [h, v, low], [h, v, rail], [-h, v, rail]];
    kit.plane([face[0], face[1], [0, v, rail], face[4]][flip ? "reverse" : "slice"](), wood);
    kit.plane([face[1], face[2], face[3], [0, v, rail]][flip ? "reverse" : "slice"](), wood);
  }
  kit.quad([h, -d / 2, low], [h, d / 2, low], [h, d / 2, rail], [h, -d / 2, rail], wood);
  kit.quad([-h, d / 2, low], [-h, -d / 2, low], [-h, -d / 2, rail], [-h, d / 2, rail], wood);
  for (const s of [-1, 1]) kit.quad(...[[s * h, -d / 2, low], [0, -d / 2, mid], [0, d / 2, mid], [s * h, d / 2, low]], "boards/pile", 0, 0), kit.quad(...[[s * h, d / 2, low], [0, d / 2, mid], [0, -d / 2, mid], [s * h, -d / 2, low]], "boards/pile");
  kit.flat(corners([-h + 0.1, -d / 2 + 0.1, h - 0.1, d / 2 - 0.1]), rail - 0.35, "plain/black");
  // The frame.
  for (let i = 0; i <= bays; i++) {
    const v = -d / 2 + i * step + (i ? (i === bays ? -0.12 : 0) : 0.12);
    for (const u of [-h + 0.12, h - 0.12]) kit.post([u, v], 0, high, 0.24, old);
    kit.post([0, v], 0, mid, 0.22, old);
    kit.beam([-h, v, high - 0.1], [h, v, high - 0.1], 0.2, 0.22, old);
    if (i === 0 || i === bays) kit.beam([-h, v, 0.4], [h, v, 0.4], 0.22, 0.24, old);
    kit.fine(() => {
      // Struts carry the wide eaves.
      for (const s of [-1, 1]) {
        kit.beam([s * h, v, high - 1.35], [s * (h + 1.25), v, high - 0.72], 0.1, 0.14, old);
        kit.beam([s * (h - 0.1), v, 4.4], [s * 0.7, v, high - 0.15], 0.1, 0.14, old);
        kit.beam([s * h, v, low], [0, v - 0.02, mid], 0.14, 0.18, old, { ends: false });
      }
      kit.beam([-1.6, v, high + 0.75], [1.6, v, high + 0.75], 0.12, 0.16, old);
    });
  }
  for (const s of [-1, 1]) {
    kit.beam([s * (h - 0.12), -d / 2, high - 0.1], [s * (h - 0.12), d / 2, high - 0.1], 0.2, 0.24, old);
    kit.fine(() => {
      for (const z of [rail + 0.1, rail + 0.85]) kit.beam([s * (h - 0.1), -d / 2, z], [s * (h - 0.1), d / 2, z], 0.1, 0.16, old);
      for (let i = 0; i < bays; i++) {
        // Chutes with their gates, let down on the south side.
        const v = -d / 2 + (i + 0.5) * step;
        if (s > 0) kit.quad([h, v - 0.55, low + 0.75], [h + 1.7, v - 0.45, low + (i % 2 ? 1.5 : 0.1)], [h + 1.7, v + 0.45, low + (i % 2 ? 1.5 : 0.1)], [h, v + 0.55, low + 0.75], "boards/weathered", 0, 0);
        if (s > 0) kit.beam([h, v, high - 0.9], [h + 1.6, v, low + (i % 2 ? 1.5 : 0.1)], 0.04, 0.04, "plain/iron", { ends: false });
        kit.beam([s * (h - 0.12), v - step / 2, rail + 0.9], [s * (h - 0.12), v + step / 2, high - 0.2], 0.08, 0.14, old, { ends: false });
      }
    });
  }
  kit.fine(() => {
    const v = -d / 2 + 0.05;
    for (const z of [rail + 0.12, rail + 0.8]) kit.beam([-h, v, z], [h, v, z], 0.1, 0.16, old);
    for (let u = -h + 0.6; u < h; u += 0.75) kit.post([u, v], rail, rail + 0.85, 0.07, old);
    // The box of the hoist hangs under the roof.
    const [l, r, b, t] = [0.3, 2.3, high - 1.5, high + 0.05];
    for (const y of [v + 0.5, v + 2.2]) {
      for (const [p, q] of [[[l, b], [r, b]], [[l, t], [r, t]], [[l, b], [l, t]], [[r, b], [r, t]], [[l, b], [r, t]], [[r, b], [l, t]]]) kit.beam([p[0], y, p[1]], [q[0], y, q[1]], 0.09, 0.12, old);
    }
  });
  kit.gable(rectOf(0, 0, w, d), high, rise, { along: "v", over: 1.39, ends: [0.98, 0.98], skin: "roof/weathered", trim: "weathered", deep: 0.14 });
  // The underside, dark from the water.
  for (const s of [-1, 1]) {
    const o = h + 1.36, z = high - (1.36 * rise) / h - 0.06, q = [[s * o, -d / 2 - 0.9, z], [s * o, d / 2 + 0.9, z], [0, d / 2 + 0.9, high + rise - 0.06], [0, -d / 2 - 0.9, high + rise - 0.06]];
    kit.plane(s > 0 ? q.reverse() : q, "deck/weathered");
  }
});

register("marion-boat-shed", (kit, record, plan) => {
  const { w, d } = plan.q, high = record.wall, rise = record.rise, f = boards(kit, "weathered");
  onDeck(kit, 0.1);
  const [a, , , e] = pathOf(0, 0, w, d);
  hall(kit, { size: [w, d], high, rise, facade: f, trim: "weathered", over: 0.25, ends: [0.3, 0.2], skin: "roof/weathered", skip: ["front"] });
  // The open end: dark within, with posts and a boat on the sill.
  kit.wall(a, [w / 2, -d / 2], high, "plain/black", { gable: rise - 0.12, foot: 0 });
  float(kit, [-w / 2 - 0.3, -d / 2 - 1, w / 2 + 0.3, d / 2], 0);
  kit.fine(() => {
    for (const u of [-w / 2 + 0.08, w / 2 - 0.08]) kit.post([u, -d / 2 - 0.05], 0, high, 0.16, old);
    kit.beam([-w / 2, -d / 2 - 0.05, high], [w / 2, -d / 2 - 0.05, high], 0.14, 0.16, old);
    boat(kit, [0.1, -d / 2 - 0.5], 0.08, { long: 2.6, wide: 1.1, high: 0.5 });
  });
  // A leaf of boards beside it, on the north.
  kit.wall([-w / 2 - 1.5, -d / 2 + 0.3], [-w / 2, -d / 2], 1.75, f, { foot: 0 });
  kit.wall([-w / 2, -d / 2 + 0.05], [-w / 2 - 1.5, -d / 2 + 0.35], 1.75, f, { foot: 0 });
  // The gangway from the dock.
  const deck = -51.6 - kit.oz, foot = [e[0] - 1, -d / 2 + 1.4], land = [-w / 2 - 9.2, d / 2 + 1.6], z = (t) => 0.15 + (deck - 0.15) * t, way = (t, o) => { const x = land[0] - foot[0], y = land[1] - foot[1], l = Math.hypot(x, y); return [foot[0] + x * t - (y / l) * o, foot[1] + y * t + (x / l) * o]; };
  kit.quad([...way(0, 0.6), z(0)], [...way(0, -0.6), z(0)], [...way(1, -0.6), z(1)], [...way(1, 0.6), z(1)], "deck/weathered", 0, 0);
  kit.quad([...way(1, 0.6), z(1) - 0.1], [...way(1, -0.6), z(1) - 0.1], [...way(0, -0.6), z(0) - 0.1], [...way(0, 0.6), z(0) - 0.1], "deck/weathered");
  kit.fine(() => {
    for (const o of [-0.6, 0.6]) for (const h of [-0.05, 0.85]) kit.beam([...way(0, o), z(0) + h], [...way(1, o), z(1) + h], 0.07, 0.12, old);
    for (let t = 0; t <= 1; t += 0.125) for (const o of [-0.6, 0.6]) kit.post(way(t, o), z(t), z(t) + 0.85, 0.07, old);
  });
});

register("columbia-gabled-shed", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, it = hall(kit, { size: [w, d], high: record.wall, rise: record.rise, facade: boards(kit, "weathered"), trim: "weathered", over: 0.3, ends: [0.35, 0.05], skin: "roof/weathered" }), [a, b] = it.path;
  // Two openings high in the west wall.
  const p = kit.onWall(a, b);
  for (const [x0, x1] of [[2, 3.45], [5.2, 6.7]]) {
    kit.quad(p(x0, 1.9, 0.03), p(x1, 1.9, 0.03), p(x1, 3.15, 0.03), p(x0, 3.15, 0.03), "plain/black");
    kit.fine(() => { for (const [l, r, s, t] of [[x0 - 0.12, x0, 1.8, 3.25], [x1, x1 + 0.12, 1.8, 3.25], [x0, x1, 3.15, 3.25], [x0, x1, 1.8, 1.9]]) kit.bar(p, l, r, s, t, 0.08, "plain/weathered"); });
  }
});

register("columbia-coal-office", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, high = record.wall, [a, b, c, e] = pathOf(0, 0, w, d), f = boards(kit, "brown");
  kit.wall(a, b, high, kit.facade({ on: "clapboard", paint: "grey", trim: "white", bays: 4, storeys: 1, first: high, ground: "shop", foot: "boards", lit: 0.3 }));
  for (const [p, q] of [[b, c], [c, e], [e, a]]) kit.wall(p, q, high, f);
  kit.flat([a, b, c, e], high - 0.3, "tarroof/tar");
  kit.cornice([a, b], high, { high: 0.35, out: 0.25, skin: "white", style: "plain", every: 1, closed: false });
  // What can be read of the letters on the west wall. North is at the left.
  const x = -w / 2 - 0.05, on = (y) => [x, y - record.at[1]];
  painted(kit, "WAR", on(-388.6), on(-390.8), 4.35, 0.55);
  painted(kit, "TER", on(-393.8), on(-395.7), 4.35, 0.55);
  painted(kit, "& COAL CO.", on(-396.6), on(-398.5), 4.2, 0.45);
});

register("pile-driver-scow", (kit, record, plan) => {
  onDeck(kit, 0.5);
  const { w, d } = plan.q, sea = water(kit), h = d / 2;
  // The hull has raking ends.
  const [l, r] = [-w / 2, w / 2], low = sea, side = (v, s) => { const q = [[l + 1.4, v, low], [r - 1.4, v, low], [r, v, 0], [l, v, 0]]; kit.plane(s ? q : q.reverse(), "boards/weathered"); };
  side(-h, true), side(h, false);
  kit.quad([l, h, 0], [l, -h, 0], [l + 1.4, -h, low], [l + 1.4, h, low], "boards/weathered", 0, 0), kit.quad([l + 1.4, h, low], [l + 1.4, -h, low], [l, -h, 0], [l, h, 0], "boards/weathered");
  kit.quad([r - 1.4, -h, low], [r - 1.4, h, low], [r, h, 0], [r, -h, 0], "boards/weathered");
  kit.flat(corners([l, -h, r, h]), 0, "deck/weathered");
  kit.fine(() => { for (const v of [-h, h]) kit.beam([l, v, -0.06], [r, v, -0.06], 0.16, 0.18, old); });
  // The cabin.
  const c = [l + 2.5, -h + 0.35, l + 9.3, h - 0.45], path = corners(c), high = record.wall;
  kit.walls(path, high, boards(kit, "grey", { on: "clapboard" }), { foot: 0 });
  kit.box([c[0] - 0.15, c[1] - 0.15, high], [c[2] + 0.15, c[3] + 0.15, high + 0.12], "tarroof/tar", { under: true });
  kit.fine(() => {
    const p = kit.onWall(path[0], path[1]);
    for (const [x0, x1, y0, y1] of [[2.3, 3.05, 0.05, 1.85], [3.2, 3.65, 1.15, 1.6], [4.9, 6.1, 1.05, 1.45]]) kit.bar(p, x0, x1, y0, y1, 0.02, "plain/black");
  });
  // The leads, two uprights between which the hammer falls, and the raking legs behind.
  const m = r - 0.35, top = 14;
  for (const v of [-0.35, 0.35]) kit.beam([m, v, 0], [m, v, top], 0.26, 0.26, "timber/plank");
  for (const v of [-0.9, 0.9]) kit.beam([m - 6, v * 1.4, 0.05], [m - 0.25, v * 0.4, top - 0.4], 0.2, 0.24, "timber/plank");
  kit.beam([m - 5, 0, 0.05], [m - 0.2, 0, top * 0.52], 0.2, 0.22, "timber/plank");
  kit.box([m - 0.35, -0.6, top], [m + 0.35, 0.6, top + 0.35], "timber/plank", { under: true });
  kit.fine(() => {
    for (const [z, x] of [[3.1, 4.7], [8.3, 2.5], [10.8, 1.4]]) for (const v of [-0.5, 0.5]) kit.beam([m - x, v, z], [m, v * 0.7, z], 0.1, 0.18, "timber/plank");
    kit.box([m - 0.3, -0.24, 4.2], [m + 0.12, 0.24, 5.3], "plain/iron", { under: true });
    kit.beam([m, 0, 5.3], [m, 0, top], 0.03, 0.03, "plain/iron", { ends: false });
    // A boiler and the drum of the winch.
    kit.cylinder([m - 2.4, 0.4], 0, 1.7, 0.5, 0.5, { sides: 10, skin: "plain/iron" });
    kit.cylinder([m - 2.4, 0.4], 1.7, 3.4, 0.12, 0.12, { sides: 7, skin: "plain/iron" });
    kit.box([m - 4.2, -0.6, 0], [m - 3.3, 0.9, 0.8], "plain/iron");
  });
});

register("columbia-float-shed", (kit, record, plan) => {
  onDeck(kit, 0.1);
  const { w, d } = plan.q, it = hall(kit, { size: [w, d], high: record.wall, rise: record.rise, facade: boards(kit, "weathered"), trim: "weathered", over: 0.5, ends: [0.35, 0.35], skin: "roof/weathered" }), [a, b] = it.path;
  hall(kit, { at: [-w / 2 - 1.1, -d / 2 + 3.2], size: [2.1, 4], high: 1.95, rise: 0.55, facade: boards(kit, "weathered"), trim: "weathered", over: 0.2, ends: [0.2, 0.2], skin: "roof/weathered" });
  float(kit, [-w / 2 - 2.6, -d / 2 - 1.3, w / 2 + 0.6, d / 2 + 0.5], 0);
  kit.solid(-w / 2 - 2.6, -d / 2 - 1.3, w / 2 + 0.6, d / 2 + 0.5);
  kit.fine(() => {
    sash(kit, kit.onWall(a, b), w / 2 - 0.05, w / 2 + 0.6, 0.95, 2.35, { trim: "plain/white" });
    boat(kit, [w / 2 + 1.8, 0], water(kit));
  });
});

register("columbia-landing-float", (kit, record, plan) => {
  onDeck(kit, 0.1);
  const { w, d } = plan.q, sea = water(kit);
  float(kit, [-w / 2, -d / 2, w / 2, d / 2], 0);
  // Two low sheds with flat roofs at the south end, white towards the bay.
  for (const [u0, u1, high, paint] of [[-1, 1.3, 1.35, "white"], [1.7, 3.7, record.wall, "white"]]) {
    const r = [u0, -0.4, u1, 1.7];
    kit.walls(corners(r), high, boards(kit, paint), { foot: 0 });
    kit.box([u0 - 0.15, -0.6, high], [u1 + 0.15, 1.85, high + 0.08], "tarroof/tar", { under: true });
  }
  // The pile it is made fast to.
  kit.cylinder([1, -d / 2 - 0.45], sea, -48.2 - kit.oz, 0.36, 0.3, { sides: 10, skin: pile });
  kit.fine(() => {
    for (const u of [-w / 2 + 0.2, -w / 2 + 2.2]) kit.post([u, d / 2 - 0.3], 0, 2.1, 0.09, old);
    kit.beam([-w / 2 + 0.2, d / 2 - 0.3, 2.1], [-0.6, d / 2 - 0.3, 2.1], 0.08, 0.1, old);
    boat(kit, [-2.6, 0.3], 0.05, { long: 3.2, wide: 1.2 });
  });
});

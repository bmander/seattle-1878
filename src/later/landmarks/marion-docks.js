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
const pile = "timber/pile", old = "timber/weathered", pale = "timber/tan";

// An open boat, bow towards +v. at is its middle, z the keel.
function boat(kit, [u, v], z, { long = 4.6, wide = 1.4, high = 0.55, skin = "plain/white" } = {}) {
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
// A sail, or any other sheet that is seen from both sides.
function sail(kit, points, skin = "plain/white") {
  kit.plane(points, skin);
  kit.plane(points.slice().reverse(), skin);
}
// The buildings are drawn over the sea, so what floats must end at the water.
const water = (kit) => -54.65 - kit.oz;
// The whole of a thing that lies on the water.
const swims = (draw) => (kit, record, plan) => kit.afloat(() => draw(kit, record, plan));
// What stands in the ground beside it, or hangs from there.
const fixed = (kit, draw, share = null) => kit.afloat(draw, share);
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
const budlong = (open) => swims((kit, record, plan) => {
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
    kit.fine(() => {
      for (const [u, v, n] of [[12.41, -22.06, 4.6], [14.13, -21.3, 4.6], [w / 2 + 2.4, 3.4, 4.4]]) boat(kit, [u, v], sea - 0.02, { long: n, wide: 1.5, high: 0.62 });
      // One has its sail up to dry.
      kit.cylinder([13.02, -21.81], sea, sea + 4.56, 0.05, 0.03, { sides: 6, skin: "plain/tan" });
      sail(kit, [[13.02, -21.81, sea + 0.91], [14.57, -21.15, sea + 1.67], [13.55, -21.67, sea + 4.36]]);
    });
  }
  // Four piles that hold the float.
  fixed(kit, () => { for (const [u, v] of [[l - 0.3, -d * 0.32], [r + 0.3, -d * 0.36], [l - 0.3, d * 0.3], [r + 0.3, d * 0.3]]) kit.cylinder([u, v], sea, -0.4, 0.17, 0.15, { sides: 7, skin: pile }); });
});
register("budlong-boathouse-open", budlong(true));
register("budlong-boathouse", budlong(false));

register("marion-coal-bunkers", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, high = record.wall, rise = record.rise, h = w / 2, bays = 6, step = d / bays;
  const rail = 3.7, mid = 3.05, low = 1.45, wood = "boards/weathered";
  // The hopper: a boarded box whose floor falls from the middle to both long sides.
  for (const [v, k] of [[-d / 2, 1], [d / 2, -1]]) {
    kit.wall([-h * k, v], [0, v], rail, wood, { foot: [low, mid] });
    kit.wall([0, v], [h * k, v], rail, wood, { foot: [mid, low] });
  }
  kit.wall([h, -d / 2], [h, d / 2], rail, wood, { foot: low });
  kit.wall([-h, d / 2], [-h, -d / 2], rail, wood, { foot: low });
  for (const s of [-1, 1]) kit.quad(...[[s * h, -d / 2, low], [0, -d / 2, mid], [0, d / 2, mid], [s * h, d / 2, low]], "boards/pile", 0, 0), kit.quad(...[[s * h, d / 2, low], [0, d / 2, mid], [0, -d / 2, mid], [s * h, -d / 2, low]], "boards/pile");
  kit.flat(corners([-h + 0.1, -d / 2 + 0.1, h - 0.1, d / 2 - 0.1]), rail - 0.35, "plain/black");
  // The frame.
  for (let i = 0; i <= bays; i++) {
    const v = -d / 2 + i * step + (i ? (i === bays ? -0.12 : 0) : 0.12);
    for (const u of [-h + 0.12, h - 0.12]) kit.post([u, v], 0, high, 0.24, old);
    kit.post([0, v], 0, mid, 0.22, old);
    kit.beam([-h, v, high - 0.1], [h, v, high - 0.1], 0.2, 0.22, old);
    // The timbers of the ends stand before the boards, with the fall of the floor and a sill.
    if (i === 0 || i === bays) {
      const o = v + (i ? 0.1 : -0.1);
      kit.beam([-h, o, 0.3], [h, o, 0.3], 0.2, 0.26, pale);
      kit.beam([-h, o, rail], [h, o, rail], 0.16, 0.2, pale);
      for (const s of [-1, 1]) kit.beam([s * h, o, low - 0.05], [0, o, mid - 0.05], 0.16, 0.24, pale, { ends: false }), kit.post([s * (h - 0.12), o], 0, high, 0.2, pale);
      kit.post([0, o], 0, mid, 0.2, pale);
    }
    kit.fine(() => {
      // Struts carry the wide eaves.
      for (const s of [-1, 1]) {
        kit.beam([s * h, v, high - 1.35], [s * (h + 1.25), v, high - 0.72], 0.1, 0.14, old);
        kit.beam([s * (h - 0.1), v, 4.4], [s * 0.7, v, high - 0.15], 0.1, 0.14, old);
      }
      kit.beam([-1.6, v, high + 0.75], [1.6, v, high + 0.75], 0.12, 0.16, old);
    });
  }
  for (const s of [-1, 1]) {
    kit.beam([s * (h - 0.12), -d / 2, high - 0.1], [s * (h - 0.12), d / 2, high - 0.1], 0.2, 0.24, old);
    kit.fine(() => {
      for (const z of [rail + 0.1, rail + 0.85]) kit.beam([s * (h - 0.1), -d / 2, z], [s * (h - 0.1), d / 2, z], 0.1, 0.16, old);
      for (let i = 0; i < bays; i++) {
        // Chutes on the south side. All but the first are swung up, as in CF and CD.
        const v = -d / 2 + (i + 0.5) * step, z = i ? rail + 0.55 - (i % 2) * 0.5 : 0.6, o = i ? 2.4 : 0.35;
        if (s > 0) {
          const q = [[h, v - 0.4, low + 1.5], [h + o, v - 0.3, z], [h + o, v + 0.3, z], [h, v + 0.4, low + 1.5]];
          kit.quad(...q, "boards/weathered", 0, 0), kit.quad(...q.slice().reverse(), "boards/weathered");
          for (const k of [-0.4, 0.4]) kit.beam([h, v + k, low + 1.55], [h + o, v + k * 0.75, z + 0.05], 0.08, 0.18, k < 0 ? pale : old);
        }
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

register("marion-boat-shed", swims((kit, record, plan) => {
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
  // Its upper end stays on the dock, and it gets steeper as the float goes down.
  fixed(kit, () => {
    kit.quad([...way(0, 0.6), z(0)], [...way(0, -0.6), z(0)], [...way(1, -0.6), z(1)], [...way(1, 0.6), z(1)], "deck/weathered", 0, 0);
    kit.quad([...way(1, 0.6), z(1) - 0.1], [...way(1, -0.6), z(1) - 0.1], [...way(0, -0.6), z(0) - 0.1], [...way(0, 0.6), z(0) - 0.1], "deck/weathered");
    kit.fine(() => {
      for (const o of [-0.6, 0.6]) for (const h of [-0.05, 0.85]) kit.beam([...way(0, o), z(0) + h], [...way(1, o), z(1) + h], 0.07, 0.12, old);
      for (let t = 0; t <= 1; t += 0.125) for (const o of [-0.6, 0.6]) kit.post(way(t, o), z(t), z(t) + 0.85, 0.07, old);
    });
  }, (h) => Math.max(0, Math.min(1, (deck - h) / (deck - 0.15))));
}));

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
  painted(kit, "& COAL CO.", on(-396.9), on(-399.7), 4.15, 0.55);
});

register("pile-driver-scow", swims((kit, record, plan) => {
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
  const c = [-5.95, -h + 0.35, 2.0, h - 0.45], path = corners(c), high = record.wall;
  kit.walls(path, high, boards(kit, "grey", { on: "clapboard" }), { foot: 0 });
  kit.box([c[0] - 0.15, c[1] - 0.15, high], [c[2] + 0.15, c[3] + 0.15, high + 0.12], "tarroof/tar", { under: true });
  kit.fine(() => {
    const p = kit.onWall(path[0], path[1]);
    for (const [x0, x1, y0, y1] of [[2.6, 3.5, 0.05, 1.8], [3.7, 4.15, 1.1, 1.55], [5.6, 6.95, 1.1, 1.45]]) kit.bar(p, x0, x1, y0, y1, 0.02, "plain/black");
  });
  // The leads at the end of the hull, two uprights between which the hammer falls. One raking
  // leg goes to their top and one to the middle.
  const m = 7.65, near = -1.9, top = 14, wood = "timber/tan", foot = 3.1;
  kit.beam([m, near, 0], [m, near, top], 0.24, 0.24, wood);
  kit.beam([m + 0.35, near + 0.5, 0], [m + 0.35, near + 0.5, top], 0.24, 0.24, old);
  kit.beam([foot, -1.6, 0.05], [m - 0.1, near, top - 0.2], 0.2, 0.24, wood);
  kit.beam([foot + 0.65, -1.4, 0.05], [m - 0.1, near, 7.2], 0.2, 0.22, wood);
  kit.box([m - 0.25, near - 0.2, top], [m + 0.6, near + 0.75, top + 0.35], wood, { under: true });
  kit.fine(() => {
    for (const z of [3.1, 7.8, 9.9]) kit.beam([foot + ((m - foot) * z) / top, -1.6 - (0.3 * z) / top, z], [m, near, z], 0.1, 0.18, wood);
    kit.box([m + 0.02, near + 0.1, 4.2], [m + 0.36, near + 0.42, 5.3], "plain/iron", { under: true });
    kit.beam([m + 0.18, near + 0.26, 5.3], [m + 0.18, near + 0.26, top], 0.03, 0.03, "plain/iron", { ends: false });
    // A heap of rope and tackle at its foot, and the drum of the winch.
    kit.lathe([6.6, -1.2], [[0.85, 0], [0.8, 0.45], [0.5, 0.8], [0, 0.95]], { sides: 11, skin: "plain/pile" });
    kit.beam([4.4, 0.2, 0.55], [4.4, 1.7, 0.55], 0.6, 0.6, "timber/plank");
    for (const v of [0.1, 1.8]) kit.beam([4, v, 0], [4.4, v, 0.9], 0.14, 0.14, old), kit.beam([4.8, v, 0], [4.4, v, 0.9], 0.14, 0.14, old);
  });
}));

register("columbia-float-shed", swims((kit, record, plan) => {
  onDeck(kit, 0.1);
  const { w, d } = plan.q, it = hall(kit, { size: [w, d], high: record.wall, rise: record.rise, facade: boards(kit, "weathered"), trim: "weathered", over: 0.5, ends: [0.35, 0.35], skin: "roof/weathered" }), [a, b] = it.path;
  hall(kit, { at: [-w / 2 - 1.1, -d / 2 + 3.2], size: [2.1, 4], high: 1.95, rise: 0.55, facade: boards(kit, "weathered"), trim: "weathered", over: 0.2, ends: [0.2, 0.2], skin: "roof/weathered" });
  float(kit, [-w / 2 - 2.6, -d / 2 - 1.3, w / 2 + 0.6, d / 2 + 0.5], 0);
  kit.solid(-w / 2 - 2.6, -d / 2 - 1.3, w / 2 + 0.6, d / 2 + 0.5);
  kit.fine(() => {
    sash(kit, kit.onWall(a, b), w / 2 - 0.05, w / 2 + 0.6, 0.95, 2.35, { trim: "plain/white" });
    boat(kit, [w / 2 + 1.8, 0], water(kit));
  });
}));

register("columbia-landing-float", swims((kit, record, plan) => {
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
  fixed(kit, () => {
    kit.cylinder([1, -d / 2 - 0.45], sea, -48.2 - kit.oz, 0.34, 0.3, { sides: 10, skin: old });
    kit.cylinder([1.75, -d / 2 - 0.1], sea, -49 - kit.oz, 0.27, 0.24, { sides: 9, skin: pile });
  });
  kit.fine(() => {
    for (const u of [-w / 2 + 0.2, -w / 2 + 2.2]) kit.post([u, d / 2 - 0.3], 0, 2.1, 0.09, old);
    kit.beam([-w / 2 + 0.2, d / 2 - 0.3, 2.1], [-0.6, d / 2 - 0.3, 2.1], 0.08, 0.1, old);
    boat(kit, [-2.6, 0.3], 0.05, { long: 3.2, wide: 1.2 });
  });
}));

// The tall piles that kept ships off the dock before the hay warehouse. They stand 0.9 m above
// the planks. at gives each as metres east and north of the first.
register("marion-fenders", (kit) => {
  const sea = water(kit), west = [326.9, 327.6, 329.3, 329.9, 331.8, 333.4, 336.5, 338.4, 338.9, 340.6, 342.3, 343.1], south = [486.4, 483.9, 480.7, 477.5, 474.5, 471.4, 467.9, 465];
  const x = kit.ox, y = kit.oy;
  const stand = (u, v, k) => kit.cylinder([u, v], sea, (k % 3 ? 0.9 : 1.05) + (k % 2) * 0.08, 0.2, 0.17, { sides: 7, skin: old });
  west.forEach((v, k) => stand(-488.25 - x, -v - y, k));
  south.forEach((u, k) => stand(-u - x, -343.75 - y, k));
  // A beam behind them on the west, with a step in it where the bay shows below the planks.
  kit.fine(() => { for (const z of [-0.35, -1.6]) kit.beam([-488.15 - x, -326 - y, z], [-488.15 - x, -343.6 - y, z], 0.16, 0.26, old); });
});

register("columbia-hull", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q;
  boat(kit, [0, 0], 0.3, { long: d, wide: w, high: 0.85, skin: "boards/weathered" });
  kit.fine(() => {
    for (const v of [-0.3, 0, 0.3]) kit.beam([-w / 2, v * d, 0.15], [w / 2, v * d, 0.15], 0.25, 0.3, old);
    // Barrels in a row behind it, on a low stand.
    kit.box([w / 2 + 0.6, -4.8, 0], [w / 2 + 1.4, -0.4, 0.75], "deck/weathered", { under: false });
    for (let i = 0; i < 6; i++) kit.lathe([w / 2 + 1, -4.4 + i * 0.72], [[0.27, 0.75], [0.34, 1.25], [0.27, 1.75], [0.2, 1.73]], { sides: 9, skin: "boards/plank" });
  });
  kit.solid(w / 2 + 0.6, -4.8, w / 2 + 1.4, -0.4);
});

// The two boats that sail past the boathouse in CD, a catboat and a sloop.
register("budlong-sailboats", swims((kit, record) => {
  const rig = (sloop) => {
    boat(kit, [0, 0], 0, { long: 6.4, wide: 1.9, high: 0.6 });
    const mast = sloop ? 0.4 : 2.5, top = sloop ? 8.6 : 8.2;
    kit.cylinder([0, mast], 0.1, top, 0.07, 0.04, { sides: 6, skin: "plain/tan" });
    sail(kit, sloop ? [[0.1, mast - 0.1, 1], [0.9, mast - 5, 1.7], [0.3, mast - 1.7, 8.3], [0.1, mast - 0.1, 6]] : [[0.1, mast - 0.1, 1.1], [0.9, mast - 5.4, 1.8], [0.3, mast - 1.8, 7.9], [0.1, mast - 0.1, 5.6]]);
    if (sloop) sail(kit, [[0, mast + 0.3, 1.2], [0, mast + 2.8, 0.8], [0, mast + 0.1, 6.2]]);
  };
  rig(false);
  // The sloop, on the other course, 13 m to the east and 20 to the south.
  const [e, n] = [-428.3 - record.at[0], -375.5 - record.at[1]], { c, s: q } = kit;
  kit.at({ at: [e * c + n * q, n * c - e * q], turn: 180 }, () => rig(true));
}));

// What is left of older docks south of the Columbia Street dock, and a low white shed on a float.
register("columbia-old-piles", swims((kit, record, plan) => {
  onDeck(kit, 0.1);
  const { w, d } = plan.q, sea = water(kit), [x, y] = record.at;
  float(kit, [-w / 2 - 0.5, -d / 2 - 0.4, w / 2 + 0.6, d / 2 + 0.4], 0);
  kit.walls(pathOf(0, 0, w, d), record.wall, boards(kit, "white"), { foot: 0 });
  kit.box([-w / 2 - 0.15, -d / 2 - 0.15, record.wall], [w / 2 + 0.15, d / 2 + 0.15, record.wall + 0.08], "tarroof/tar", { under: true });
  for (const [a, b, z] of [[-432, -405.9, -51.2], [-438, -405.8, -51.5], [-429, -407.2, -51.9], [-444, -406.5, -51.1], [-441, -407.7, -49.8], [-435, -409.8, -50.7], [-446, -409.1, -52], [-437, -411.6, -51.7], [-440, -412.3, -52.2], [-430, -409.4, -52.4], [-434, -407.2, -52]]) {
    // From the scene into the frame of the shed.
    const [e, n] = [a - x, b - y], { c, s: q } = kit;
    fixed(kit, () => kit.cylinder([e * c + n * q, n * c - e * q], sea, z - kit.oz, 0.2, 0.17, { sides: 7, skin: pile }));
  }
}));

// The walk on posts along the back of the shops on Front Street, at the height of the street,
// one storey above the dock. "Platf." on the map of 1888.
register("front-street-back-walk", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, l = -w / 2, r = w / 2, low = -52 - kit.oz;
  kit.box([l, -d / 2, -0.12], [r, d / 2, 0], "deck/weathered", { under: true });
  for (const u of [l + 0.1, r - 0.3]) kit.beam([u, -d / 2, -0.24], [u, d / 2, -0.24], 0.2, 0.26, old);
  // The posts at -370.3, -373.7, -376.3 and -379.3 are in CF and CD. The others keep their distance.
  for (let y = -335.4; y - record.at[1] > -d / 2; y -= 2.93) {
    const v = y - record.at[1];
    kit.beam([l + 0.1, v, low], [l + 0.1, v, 0.85], 0.17, 0.17, old);
    kit.fine(() => { kit.post([r - 0.3, v], low, -0.12, 0.17, old), kit.beam([l, v, -0.3], [r, v, -0.3], 0.14, 0.2, old); });
  }
  kit.fine(() => { for (const z of [0.45, 0.85]) kit.beam([l + 0.1, -d / 2, z], [l + 0.1, d / 2, z], 0.07, 0.12, old); });
  // The sign on the wall behind it, while that part of the walk stood. A second line cannot be read.
  if (d < 40) return;
  const x = r + 0.02, n = -367.3 - record.at[1], s = -374.1 - record.at[1];
  kit.box([x - 0.1, s, 2.55], [x, n, 3.4], "plain/white", { under: true });
  painted(kit, "THE BERLIN", [x - 0.12, n - 0.7], [x - 0.12, s + 0.7], 2.9, 0.38, { ink: "black" });
});

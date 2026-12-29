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
    const [out, within] = k > 0 ? [q, q.slice().reverse()] : [q.slice().reverse(), q];
    kit.quad(...out, skin, 0, 0);
    kit.quad(...within, "boards/brown");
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
const fixed = (kit, draw) => kit.afloat(draw, null);
// Piles near the eye, whose heads stand still while their feet stay at the water. One would see them through it.
const wading = (kit, draw) => kit.afloat(draw, (z) => (z < water(kit) + 0.15 ? 1 : 0));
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
  // CF shows two plain leaves in the west gable, not quite shut at the north end.
  const { w } = plan.q, it = gabled(kit, plan, { high: record.wall, rise: record.rise, over: 0.45, eaves: 0.27, door: 0, wide: 3.5, tall: 3.5 });
  const p = kit.onWall(it.path[0], it.path[1]), m = w / 2;
  for (const [l, r] of [[m - 1.42, m + 0.16], [m + 0.19, m + 1.78]]) kit.bar(p, l, r, 0, 3.48, 0.07, "boards/weathered");
  kit.bar(p, m - 1.75, m + 1.8, 3.5, 3.6, 0.12, "plain/black");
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
  const piles = [[-5, -12, 6, 2.4], [1.4, -12, 6, 2.3], [7.2, -12.2, 4.8, 1.6], [-5, -6, 6, 2.1], [1.5, -6, 6, 1.8], [-5, 0, 6.4, 2], [1.6, 0.2, 5.4, 1.6], [-5, 6.4, 5, 1.5], [0.8, 7, 5, 1.3]];
  for (const [u, v, long, high] of piles) {
    lumber(kit, [u, v], { long, wide: 2.6, high });
    if (u || v) kit.solid(u - long / 2, v - 1.3, u + long / 2, v + 1.3);
  }
  // Loose planks lie askew over the nearest piles and slope to the south, the first of them pale.
  for (let i = 0; i < 9; i++) kit.beam([-8 + i * 1.1, -13 + kit.between(-0.6, 0.6), 2.6 - i * 0.05], [-2.4 + i * 1.1, -12.6 + kit.between(-1, 1), 2.5 - i * 0.09], 0.3, 0.07, pale);
  kit.fine(() => { for (let i = 0; i < 16; i++) { const u = -8 + i * 1.05, z = i < 12 ? 2.45 : 1.75; kit.beam([u, -13.2 + kit.between(-0.5, 0.5), z + kit.between(-0.15, 0.2)], [u + kit.between(1.5, 4), -12 + kit.between(-1.2, 1.4), z + kit.between(-0.1, 0.45)], 0.24, 0.06, old); } });
  // A low dark heap behind a pale beam before the open door of the next shed, and a crate east of it.
  const q = corners([12.6, -13, 19.6, -9]), t = corners([14.2, -12.4, 18.6, -9.8]);
  q.forEach((c, i) => kit.quad([...c, 0], [...q[(i + 1) % 4], 0], [...t[(i + 1) % 4], 1.35], [...t[i], 1.35], "timber/pile"));
  kit.quad(...t.map((c) => [...c, 1.35]), "timber/pile");
  kit.box([14.4, -13.7, 0], [19.9, -13.3, 0.3], "plain/cream", { under: true });
  kit.box([20.6, -12.6, 0], [22.5, -11, 1.25], "boards/weathered", { under: true });
});

// The flag of the United States on a pole, out to the south-east. top is the head of the hoist.
function stars(kit, [u, v], top) {
  kit.fine(() => {
    const long = 3.4, high = 2.3, n = 6, on = (t, h) => [u + 0.93 * long * t, v + 0.3 * long * t + 0.16 * Math.sin(t * 7), top - high * h - 1.2 * t * t + 0.1 * Math.sin(t * 6)];
    const both = (t0, t1, h0, h1, skin) => { const q = [on(t0, h1), on(t1, h1), on(t1, h0), on(t0, h0)]; kit.quad(...q, skin, 0, 0); kit.quad(...q.reverse(), skin, 0, 0); };
    for (let i = 0; i < n; i++) for (let k = 0; k < 13; k++) {
      const [t0, t1] = [i / n, (i + 1) / n], blue = i < 0.4 * n && k < 7;
      both(t0, t1, k / 13, (k + 1) / 13, blue ? "plain/blue" : k % 2 ? "plain/white" : "plain/barn");
    }
  });
}

// White above, with a gallery all round, and a float below. open: the lower storey is only
// posts, with the boats between them.
const budlong = (open) => swims((kit, record, plan) => {
  const { w, d } = plan.q, high = record.wall, sea = water(kit), top = -54.4 - kit.oz;
  onDeck(kit, 3);
  const [a, b, c, e] = pathOf(0, 0, w, d), white = kit.facade({ on: "clapboard", paint: "white", trim: "white", bays: 0, corners: true, foot: "boards", lit: 0 });
  for (const [p, q] of [[a, b], [b, c], [c, e], [e, a]]) kit.wall(p, q, high, white, { foot: 0 });
  // Tall dark openings high in the south wall, one of them a door. CD has them at these places.
  const south0 = kit.onWall(b, c);
  for (const [v, wide, foot] of [[-12.7, 0.95, 1.3], [-9.2, 0.95, 1.3], [-6.2, 0.7, 1.3], [-1.8, 0.8, 1.3], [0.6, 0.9, 0.02], [5.2, 1, 1.3], [9.1, 1, 1.3], [12.6, 1, 1.3]]) kit.bar(south0, v + d / 2 - wide / 2, v + d / 2 + wide / 2, foot, 2.5, 0.03, "plain/black", { ends: false });
  // The gallery and its rails. It is wider on the west.
  const out = [-w / 2 - 0.87, -d / 2 - 1.48, w / 2 + 0.87, d / 2 + 0.9], [l, f, r, k] = out;
  kit.box([l, f, -0.24], [r, k, 0], "deck/white", { under: true });
  kit.hip(out, 2.9, 2.0, { over: 0.1, skin: "roof/shingle", trim: "white", deep: 0.14 });
  kit.fine(() => {
    const p = kit.onWall(a, b), ring = corners([l + 0.08, f + 0.08, r - 0.08, k - 0.08]), black = "plain/black";
    // Two windows in the west wall, and a door between them that is in CF alone.
    for (const [x0, x1] of [[-3.45, -2.6], [1.3, 2.3]]) sash(kit, p, x0 + w / 2, x1 + w / 2, 1.35, 2.5, { trim: "plain/white", across: 3 });
    if (!open) kit.bar(p, w / 2 - 0.9, w / 2 + 0.05, 0.02, 2.5, 0.03, black);
    ring.forEach((s, i) => {
      const t = ring[(i + 1) % 4], long = Math.hypot(t[0] - s[0], t[1] - s[1]), n = Math.round(long / 3.85), at = (x, z) => [s[0] + ((t[0] - s[0]) * x) / n, s[1] + ((t[1] - s[1]) * x) / n, z];
      for (let j = 0; j < n; j++) {
        kit.post(at(j, 0).slice(0, 2), 0, 2.9, 0.1, "plain/white");
        for (const z of [0.5, 0.95]) kit.beam(at(j, z), at(j + 1, z), 0.05, 0.07, "plain/white", { ends: false });
        kit.post(at(j + 0.5, 0).slice(0, 2), 0, 0.95, 0.08, "plain/white");
      }
    });
    kit.cylinder([-1.5, -d / 2 - 0.3], 2.9, -41.4 - kit.oz, 0.06, 0.03, { sides: 6, skin: "plain/white" });
  });
  // The lettering of the roof. The slope is 2 m high on 5.2 m, or a little steeper in the ends.
  const h = Math.min(r - l, k - f) / 2, up = (t) => 2.9 + 2.0 * t + 0.03;
  const west = (u, t) => [u, f + h * t, up(t)], south = (v, t) => [r - h * t, v, up(t)];
  onRoof(kit, "BOATS", west(-3.6, 0.13), west(0.45, 0.13), west(-3.6, 0.5), 0.95);
  onRoof(kit, "TO", west(0.55, 0.2), west(1.15, 0.2), west(0.55, 0.5), 0.42);
  onRoof(kit, "LET.", west(1.25, 0.13), west(4.1, 0.13), west(1.25, 0.5), 0.95);
  if (open) stars(kit, [-1.5, -d / 2 - 0.3], -41.6 - kit.oz);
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

const bunkers = (roofed) => (kit, record, plan) => {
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
        if (roofed) kit.beam([s * h, v, high - 1.35], [s * (h + 1.25), v, high - 0.72], 0.1, 0.14, old);
        kit.beam([s * (h - 0.1), v, 4.4], [s * 0.7, v, high - 0.15], 0.1, 0.14, old);
      }
      if (roofed) kit.beam([-1.6, v, high + 0.75], [1.6, v, high + 0.75], 0.12, 0.16, old);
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
  if (!roofed) return;
  kit.gable(rectOf(0, 0, w, d), high, rise, { along: "v", over: 1.39, ends: [0.98, 0.98], skin: "roof/weathered", trim: "weathered", deep: 0.14 });
  // The underside, dark from the water.
  for (const s of [-1, 1]) {
    const o = h + 1.36, z = high - (1.36 * rise) / h - 0.06, q = [[s * o, -d / 2 - 0.9, z], [s * o, d / 2 + 0.9, z], [0, d / 2 + 0.9, high + rise - 0.06], [0, -d / 2 - 0.9, high + rise - 0.06]];
    kit.plane(s > 0 ? q.reverse() : q, "deck/weathered");
  }
};
register("marion-coal-bunkers", bunkers(true));
// CD shows the same frame before it had its roof.
register("marion-coal-bunkers-bare", bunkers(false));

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
  kit.afloat(() => {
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
  const { w, d } = plan.q, high = record.wall, [a, b, c, e] = pathOf(0, 0, w, d), f = boards(kit, "weathered");
  kit.wall(a, b, high, kit.facade({ on: "clapboard", paint: "grey", trim: "white", bays: 4, storeys: 1, first: high, ground: "shop", foot: "boards", lit: 0.3 }));
  for (const [p, q] of [[b, c], [c, e], [e, a]]) kit.wall(p, q, high, f);
  kit.flat([a, b, c, e], high - 0.3, "tarroof/tar");
  kit.cornice([a, b], high, { high: 0.35, out: 0.25, skin: "white", style: "plain", every: 1, closed: false });
  // What can be read of the letters on the west wall. North is at the left.
  const x = -w / 2 - 0.05, on = (y) => [x, y - record.at[1]];
  // The south end is paler, with a door and a dark band under the letters.
  const p = kit.onWall([-w / 2, 0], [-w / 2, -1]), span = (n, s) => [record.at[1] - n, record.at[1] - s];
  kit.bar(p, ...span(-396.7, -399.75), 0, 2.4, 0.03, "boards/tan", { ends: false });
  kit.bar(p, ...span(-396.7, -399.75), 2.4, 3.85, 0.04, "boards/pile", { ends: false });
  kit.bar(p, ...span(-397.3, -398.1), 0.02, 2.05, 0.06, "boards/weathered");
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
  const c = [-5.95, -h + 0.35, -0.6, h - 0.45], path = corners(c), high = record.wall;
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
    // Two dark openings under the gable of the small one.
    const small = kit.onWall([-w / 2 - 2.15, -d / 2 + 1.2], [-w / 2 - 0.05, -d / 2 + 1.2]);
    for (const x of [0.62, 1.25]) kit.bar(small, x, x + 0.45, 1.45, 2, 0.03, "plain/black", { ends: false });
    // A long dark boat with a pale edge before the shed, its bow to the north.
    kit.at({ at: [-0.3, -d / 2 - 3.4], turn: 58 }, () => boat(kit, [0, 0], water(kit), { long: 5.7, wide: 1.5, high: 0.5, skin: "boards/pile" }));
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

// The tall piles that kept ships off the dock before the hay warehouse, each measured in CF with its
// lean: metres north at the head and at the water, and the height of the head. All of it goes
// under the water, so it is drawn with the fine parts, which the water covers.
const WEST = [[-326.65, -326.45, -50.8], [-327.0, -327.1, -50.7], [-327.5, -327.6, -50.9], [-329.15, -328.85, -50.75], [-329.45, -329.35, -50.7], [-331.8, -331.4, -50.7], [-336.55, -336.45, -50.7], [-338.35, -338.45, -50.75], [-339.0, -338.7, -50.85], [-340.5, -340.05, -51.35], [-340.85, -340.65, -50.75], [-342.25, -342.0, -50.85], [-342.85, -342.7, -50.5], [-343.25, -343.3, -50.45]];
// The same on the south side, metres east.
const SOUTH = [[-486.4, -486.4, -50.75], [-483.9, -483.9, -50.6], [-480.7, -480.7, -50.7], [-477.5, -477.4, -50.55], [-474.5, -474.5, -50.7], [-471.5, -471.5, -50.8], [-468.3, -468.15, -50.75], [-467.7, -467.5, -50.75], [-464.8, -464.55, -50.65], [-461.3, -461.25, -50.9], [-455.7, -455.4, -50.7], [-455.1, -455.0, -50.7], [-452.5, -452.4, -50.8]];
register("marion-fenders", (kit) => {
  onDeck(kit);
  const sea = water(kit) - 0.02, X = -488.25 - kit.ox, Y = -343.75 - kit.oy, at = (y) => y - kit.oy, up = (z) => z - kit.oz, e = (x) => x - kit.ox;
  kit.fine(() => wading(kit, () => {
    WEST.forEach(([top, foot, z], i) => kit.beam([X, at(foot), sea], [X, at(top), up(z)], 0.36 - 0.05 * (i % 3), 0.34, old));
    SOUTH.forEach(([top, foot, z], i) => kit.beam([e(foot), Y, sea], [e(top), Y, up(z)], 0.38 - 0.05 * (i % 3), 0.34, old));
    // The beam at the edge of the planks, one below it, and those along the south side.
    kit.beam([X + 0.3, at(-326), up(-51.75)], [X + 0.3, at(-343.6), up(-51.75)], 0.18, 0.46, old);
    for (const z of [-51.55, -52.2]) kit.beam([X + 0.2, Y + 0.25, up(z)], [e(-451), Y + 0.25, up(z)], 0.16, 0.26, old);
    // A landing near the water in the bay before the door: two posts, a ledge, and a slope that goes up behind it.
    for (const y of [-333.3, -335.9]) kit.beam([X + 0.1, at(y), up(-54.3)], [X + 0.1, at(y), up(-51.7)], 0.2, 0.2, old);
    kit.beam([X, at(-331.7), up(-54.28)], [X, at(-336.2), up(-54.28)], 0.5, 0.35, old);
    const p = [[X + 0.3, at(-333.3), up(-54)], [X + 0.3, at(-335.9), up(-52.85)], [X + 2.6, at(-335.9), up(-52.85)], [X + 2.6, at(-333.3), up(-54)]];
    kit.quad(...p, "deck/weathered"); kit.quad(...p.slice().reverse(), "deck/weathered");
    kit.quad([X + 0.3, at(-335.9), up(-54.1)], [X + 0.3, at(-333.3), up(-54.1)], [X + 0.3, at(-333.3), up(-54)], [X + 0.3, at(-335.9), up(-52.85)], "boards/weathered");
    // A white pole north of the warehouse.
    kit.beam([e(-480), at(-320.6), 0.02], [e(-480), at(-320.6), up(-49.2)], 0.22, 0.22, "plain/white");
  }));
  // A pale heap on the planks south of the door. What it was cannot be told.
  const heap = (l, f, r, b, h, d, skin) => {
    const q = corners([l, f, r, b]), t = corners([l + d, f + d, r - d, b - d]);
    q.forEach((c, i) => kit.quad([...c, 0], [...q[(i + 1) % 4], 0], [...t[(i + 1) % 4], h], [...t[i], h], skin));
    kit.quad(...t.map((c) => [...c, h]), skin);
  };
  heap(X + 0.5, at(-343.2), X + 2.9, at(-337.3), 1.1, 0.55, "plain/canvas");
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

// The two boats that sail past the boathouse in CD, a catboat and a sloop. Their sails are
// measured in the plane of the hull, whose ends rest on the waterline: metres from the stern
// and above the water.
register("budlong-sailboats", swims((kit, record) => {
  const rig = (long, wide, sheets, spars) => {
    const at = ([x, z], o = 0) => [o, x - long / 2, z];
    boat(kit, [0, 0], 0, { long, wide, high: 0.62 });
    for (const [p, q, r = 0.05] of spars) kit.beam(at(p), at(q), r * 2, r * 2, "timber/tan");
    for (const [o, ...ring] of sheets) sail(kit, ring.map((p, i) => at(p, i === 1 || i === 2 ? o : 0)));
  };
  rig(8.2, 1.95, [[0.35, [7.2, 1.15], [6.95, 6], [4.4, 8.25], [1.6, 4.6], [-0.9, 2.1]]], [[[7.35, 0.1], [6.7, 8.8], 0.06], [[7.2, 1.1], [-0.9, 2.05]], [[6.95, 5.95], [4.4, 8.3], 0.035]]);
  // The sloop, on the other course.
  const [e, n] = [-421.2 - record.at[0], -372.9 - record.at[1]], { c, s: q } = kit;
  kit.at({ at: [e * c + n * q, n * c - e * q], turn: 149.3 - 90 - record.turn }, () => rig(8.8, 2, [
    [-0.3, [6.35, 1.05], [6.05, 7.3], [3.7, 9.15], [0.9, 5.4], [-2.5, 2.5]],
    [-0.2, [11.2, 1.65], [7.4, 1.65], [6.95, 7.2]],
  ], [[[6.15, 0.1], [6.1, 9.5], 0.07], [[6.35, 1], [-2.6, 2.45]], [[6.05, 7.25], [3.7, 9.2], 0.035], [[8.4, 0.75], [11.3, 1.1], 0.05]]));
}));

// White boats made fast before the boathouse, and the old piles in the water there. CD gives them,
// each at the distance of its waterline. The big one stands with two logs at its foot.
register("budlong-moorings", swims((kit, record) => {
  const sea = water(kit), at = (x, y) => { const [e, n] = [x - record.at[0], y - record.at[1]]; return [e * kit.c + n * kit.s, n * kit.c - e * kit.s]; };
  for (const [x, y, u, v] of [[-435.9, -361.4, -434.7, -354.6], [-433, -363.2, -424.8, -363.7], [-422.8, -362.6, -414.6, -362.2]]) {
    // From the stern to the bow.
    const [p, q] = [at(x, y), at(u, v)], long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    kit.at({ at: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], turn: (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI - 90 }, () => {
      boat(kit, [0, 0], sea - 0.02, { long, wide: 1.8, high: 0.66 });
      if (x > -435) kit.fine(() => {
        // The mast near the stern in the picture, with a furled sail that slopes up to the shore.
        kit.cylinder([0, -long / 2 + 0.5], sea + 0.1, sea + 6.6, 0.05, 0.03, { sides: 6, skin: "plain/pile" });
        kit.beam([0, -long / 2 + 0.6, sea + 0.95], [0, long / 2 - 1, sea + 1.75], 0.16, 0.16, "timber/tan");
      });
    });
  }
  const stand = (x, y, top, r, lean = [0, 0]) => { const [u, v] = at(x, y); kit.lathe([u, v], [[r * 1.05, sea + 0.02], [r, top - kit.oz], [0, top - kit.oz + 0.02]], { sides: 9, skin: old }); };
  wading(kit, () => {
    for (const q of [[-457.8, -373.2, -51.7, 0.21], [-457.6, -375.3, -51.65, 0.22], [-454, -379.5, -52.05, 0.24], [-454.8, -381.9, -51.65, 0.22], [-451.6, -389.8, -51.85, 0.36], [-445.3, -385.9, -51.9, 0.2]]) stand(...q);
    // One leans against the first.
    const [u, v] = at(-457.9, -372.9), [p, q] = at(-457.85, -372.3);
    kit.beam([u, v, sea + 0.02], [p, q, -53 - kit.oz], 0.4, 0.4, old);
  });
  const [u, v] = at(-452.4, -390.4), [p, q] = at(-450.6, -393.6);
  kit.beam([u, v, sea + 0.05], [p, q, sea + 0.05], 0.5, 0.4, pile);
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
    wading(kit, () => kit.cylinder([e * c + n * q, n * c - e * q], sea + 0.02, z - kit.oz, 0.2, 0.17, { sides: 7, skin: pile }));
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
  const x = r + 0.02, n = -365.45 - record.at[1], s = -371.5 - record.at[1];
  kit.box([x - 0.1, s, 2.98], [x, n, 3.95], "plain/white", { under: true });
  painted(kit, "THE BERLIN", [x - 0.12, n - 0.6], [x - 0.12, s + 0.6], 3.47, 0.36, { ink: "black" });
  // A low room under the walk with a row of windows in light frames.
  const m = 0.2, [v0, v1] = [-367.4, -361.9].map((y) => y - record.at[1]), room = [m, v0, r - 0.4, v1];
  kit.walls(corners(room), -0.45 - low, boards(kit, "weathered"), { from: low, foot: 0 });
  const p = kit.onWall([m, v1], [m, v0], -kit.oz);
  for (const [y0, y1] of [[-362.85, -363.65], [-363.75, -364.55], [-364.8, -365.55], [-365.95, -366.95]]) sash(kit, p, -361.9 - y0, -361.9 - y1, -49.5, -48.3, { across: 2, up: 2 });
});

// The board on the dock north of Marion Street that shows the way to Budlong's. In CD alone.
register("budlong-board", (kit, record) => {
  const [w] = record.size, foot = -51.7 - kit.oz;
  for (const u of [-w / 2 + 0.3, w / 2 - 0.3]) kit.post([u, 0.12], foot, 0.7, 0.14, old);
  kit.box([-w / 2, -0.03, 0], [w / 2, 0.05, 0.75], "plain/white", { under: true });
  painted(kit, "BOAT HOUSE", [-w / 2 + 0.25, -0.05], [w / 2 - 0.25, -0.05], 0.36, 0.42, { ink: "black" });
});

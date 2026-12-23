// Warehouses on the wharves between Jackson and Pike Street. All stand on decks of
// data/later/ground, so their walls end at the planks.
//
// ocean-dock, city-dock: the two docks of the Columbia & Puget Sound Railroad, 1882 to 1889,
// from a picture at MOHAI taken from the town (roofs with their letters, the square ventilator)
// and the maps of 1884 and 1888.
// improvement-a, improvement-b: the warehouses of the Oregon Improvement Company built on the
// same ground after the fire, with roofs on bowed trusses, from pictures of 1891 and 1895.
// yesler-warehouse: the building of 1889 with YESLER WHARF on its gable and white doors, from
// pictures of about 1891. yesler-freight and yesler-store: before the fire, plans from the map of
// 1888; their looks are guesses.
// hatfield-wharf: the long sheds that Koch numbers 80. hay-warehouse: Harrington & Smith, 1888.
// colman-dock, west-seattle-ferry: map of 1893 and Koch. schwabacher-warehouse: a picture
// taken after the fire, from the railway.
import { register } from "./index.js";
import { corners } from "../build.js";
import { bowed, cargo, curved, gap, hall, onDeck, onRoof, painted, shelter, slider } from "./works-parts.js";

const shed = (kit, paint, more = {}) => kit.facade({ on: "boards", paint, trim: paint, bays: 0, foot: "boards", corners: false, lit: 0.1, ...more });

register("ocean-dock", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, high = 5, rise = 6.2, f = shed(kit, "barn"), [a, b, c, e] = corners([-w / 2, -d / 2, w / 2, d / 2]);
  kit.walls([a, b, c, e], high, f);
  kit.hip([a[0], a[1], c[0], c[1]], high, rise, { over: 0.5, skin: "roof/shingle", trim: "weathered" });
  // The ventilator at the south end of the ridge.
  const r = w / 2 - d / 2;
  kit.walls(corners([r - 1.6, -1.3, r + 1.6, 1.3]), 2.3, "boards/barn", { from: high + rise - 0.7 });
  kit.flat(corners([r - 1.8, -1.5, r + 1.8, 1.5]), high + rise + 1.62, "roof/weathered");
  kit.band(corners([r - 1.6, -1.3, r + 1.6, 1.3]), high + rise + 1.4, high + rise + 1.62, 0.2, "plain/weathered");
  const on = (u, t) => [u, d / 2 - (d / 2) * t, high + rise * t + 0.12];
  onRoof(kit, "C.&P.S.R.R.CO'S OCEAN DOCK", on(15.5, 0.74), on(-15.5, 0.74), on(15.5, 0.9), 1.9);
  for (const x of [w * 0.2, w * 0.5, w * 0.8]) for (const [p, q] of [[a, b], [c, e]]) slider(kit, p, q, x, { wide: 3.6, high: 3.9, trim: "barn" });
  for (const [p, q] of [[b, c], [e, a]]) slider(kit, p, q, d / 2, { wide: 3.6, high: 3.9, trim: "barn" });
  cargo(kit, [-w / 2, d / 2 + 2, w / 2, d / 2 + 6], 14);
});

register("city-dock", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, high = 5, rise = 3.9, f = shed(kit, "barn"), [a, b, c, e] = corners([-w / 2, -d / 2, w / 2, d / 2]);
  kit.walls([a, b, c, e], high, f);
  kit.hip([a[0], a[1], c[0], c[1]], high, rise, { over: 0.5, skin: "roof/shingle", trim: "weathered" });
  for (const x of [w * 0.15, w * 0.38, w * 0.62, w * 0.85]) slider(kit, a, b, x, { wide: 3.6, high: 3.9, trim: "barn" });
  // The two ells towards the town, with a yard of rails between them.
  for (const [u0, u1] of [[-w / 2, -w / 2 + 12.4], [w / 2 - 12.2, w / 2]]) {
    const deep = 30.7, r = [u0, 0, u1, d / 2 + deep], p = corners(r), low = 4.6;
    kit.wall([u1, d / 2], p[2], low, f);
    kit.wall(p[2], p[3], low, f, { gable: 2.9 });
    kit.wall(p[3], [u0, d / 2], low, f);
    kit.gable(r, low, 2.9, { along: "v", over: 0.4, skin: "roof/shingle", trim: "weathered" });
    slider(kit, [u1, d / 2], p[2], deep * 0.3, { wide: 3.4, high: 3.6, trim: "barn" });
    slider(kit, p[3], [u0, d / 2], deep * 0.6, { wide: 3.4, high: 3.6, trim: "barn" });
    slider(kit, p[2], p[3], (u1 - u0) / 2, { wide: 3.4, high: 3.6, trim: "barn" });
  }
  // Offices of two floors at the end of the north ell.
  const g = kit.facade({ on: "clapboard", paint: "brown", trim: "white", storeys: 2, first: 3, window: "sash", foot: "boards", bays: 3 });
  hall(kit, { at: [-w / 2 + 8.4, d / 2 + 26], size: [17, 10], high: 6, rise: 2.4, along: "u", facade: g, trim: "white" });
  const on = (u, t) => [u, d / 2 - (d / 2) * t, high + rise * t + 0.12];
  onRoof(kit, "C.&P.S.R.R.CO'S", on(13, 0.6), on(-13, 0.6), on(13, 0.9), 2.2);
  onRoof(kit, "CITY DOCK", on(4, 0.32), on(-13, 0.32), on(4, 0.5), 1.5);
  cargo(kit, [-w / 2 + 16, d / 2 + 2, w / 2 - 16, d / 2 + 7], 10);
});

register("improvement-a", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, high = 5.6, rise = 7.4, f = shed(kit, "barn"), arc = bowed(kit, { size: [w, d], high, rise, facade: f, trim: "black", sides: 18 });
  const [a, b, c, e] = corners([-w / 2, -d / 2, w / 2, d / 2]);
  // OREGON IMPROVEMENT CO. follows the arch, and a tall A stands under it.
  const text = "OREGON IMPROVEMENT CO.", half = w * 0.41;
  curved(kit, text, a, b, (t) => { const x = -half + 2 * half * t; return [x + w / 2, arc(x) - 2.35]; }, 1.45);
  const p = kit.onWall(a, b), q = (x, y) => p(w / 2 + x, y, 0.09), stroke = (x0, y0, x1, y1, t) => {
    const l = Math.hypot(x1 - x0, y1 - y0), [s, k] = [((y1 - y0) / l) * t, ((x1 - x0) / l) * t];
    kit.quad(q(x0 + s, y0 - k), q(x1 + s, y1 - k), q(x1 - s, y1 + k), q(x0 - s, y0 + k), "plain/white");
  };
  stroke(-1.25, 4, 0, 7.6, 0.24);
  stroke(0, 7.6, 1.25, 4, 0.34);
  stroke(-0.8, 5.1, 0.8, 5.1, 0.18);
  for (const x of [w * 0.12, w * 0.33, w * 0.72]) slider(kit, a, b, x, { wide: 3.8, high: 3.6, trim: "barn" });
  for (const x of [0.2, 0.5, 0.8]) for (const [s, t, l] of [[b, c, d], [c, e, w], [e, a, d]]) slider(kit, s, t, l * x, { wide: 4, high: 4.1, trim: "barn" });
  // Warehouse C on the south side: baggage and offices under a gable roof.
  const g = kit.facade({ on: "boards", paint: "barn", trim: "barn", bays: 6, window: "sash", first: 4, foot: "boards" });
  const h = hall(kit, { at: [w / 2 + 5.2, 7.2], size: [10.3, 32.7], high: 4.1, rise: 2.7, along: "v", facade: { ...g, bays: 2 }, side: { ...g, bays: 0 }, trim: "weathered", over: 0.5 });
  for (const x of [5, 13, 27]) slider(kit, h.path[1], h.path[2], x, { wide: 3, high: 3.1, trim: "barn" });
  cargo(kit, [w / 2 + 1, -d / 2, w / 2 + 9, -d / 2 + 11], 6);
  cargo(kit, [-w / 2, -d / 2 - 7, w / 2, -d / 2 - 2.5], 8);
});

register("improvement-b", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, high = 5.4, rise = 5.9, f = shed(kit, "barn"), arc = bowed(kit, { size: [w, d], high, rise, facade: f, skin: "tarroof/redroof", trim: "black", sides: 14 });
  const [a, b, c, e] = corners([-w / 2, -d / 2, w / 2, d / 2]), half = w * 0.4;
  curved(kit, "OREGON IMPROVEMENT CO.", a, b, (t) => { const x = -half + 2 * half * t; return [x + w / 2, arc(x) - 1.75]; }, 1.05);
  painted(kit, "B", [-1.4, -d / 2 - 0.03], [1.4, -d / 2 - 0.03], 4.1, 2.8);
  for (const x of [0.22, 0.78]) for (const [s, t, l] of [[a, b, w], [b, c, d], [c, e, w]]) slider(kit, s, t, l * x, { wide: 3.8, high: 3.7, trim: "barn" });
  // Waiting rooms, offices and baggage on the north side.
  const g = kit.facade({ on: "clapboard", paint: "barn", trim: "white", bays: 5, window: "sash", first: 3.8, foot: "boards" });
  const n = [-w / 2 - 7.1, -6, -w / 2, 14.6], m = corners(n);
  kit.wall(m[0], m[1], 3.7, { ...g, bays: 2 }, { peak: 1, gable: 1.3 });
  kit.wall(m[2], m[3], 3.7, { ...g, bays: 1 }, { peak: 0, gable: 1.3 });
  kit.wall(m[3], m[0], 3.7, { ...g, ground: "door" });
  kit.lean(n, 3.7, 1.3, { up: "right", skin: "roof/shingle", trim: "white" });
  // A low shed along the track on the south side.
  const s = [w / 2, -4.2, w / 2 + 12.6, 15], k = corners(s);
  kit.wall(k[0], k[1], 3.5, f, { peak: 0, gable: 1.4 });
  kit.wall(k[1], k[2], 3.5, f);
  kit.wall(k[2], k[3], 3.5, f, { peak: 1, gable: 1.4 });
  kit.lean(s, 3.5, 1.4, { up: "left", skin: "tarroof/redroof", trim: "barn" });
  for (const x of [4.5, 14]) slider(kit, k[1], k[2], x, { wide: 3.4, high: 3, trim: "barn" });
  cargo(kit, [-w / 2, d / 2 + 2, w / 2, d / 2 + 6], 8);
});

register("yesler-warehouse", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, high = 4.6, rise = 7.2, f = shed(kit, "maroon"), h = hall(kit, { size: [w, d], high, rise, facade: { ...f, attic: 1, window: "loft" }, side: f, trim: "maroon", over: 0.7 }), [a, b, c, e] = h.path;
  painted(kit, "YESLER WHARF", [-6.6, -d / 2 - 0.05], [6.6, -d / 2 - 0.05], high + 0.35, 1.3);
  gap(kit, a, b, w * 0.3, { wide: 3.4, high: 3.7, trim: "maroon" });
  slider(kit, a, b, w * 0.68, { wide: 3.4, high: 3.7, skin: "maroon", trim: "maroon" });
  // The long white doors under the eaves of the south side.
  const p = kit.onWall(b, c);
  for (const [x0, x1] of [[2, 11], [14.5, 21], [25, 31]]) {
    kit.bar(p, x0, x1, 0.05, 3.8, 0.1, "boards/white");
    kit.fine(() => { for (let x = x0; x <= x1 + 0.1; x += (x1 - x0) / 3) kit.bar(p, x - 0.07, x + 0.07, 0.05, 3.8, 0.15, "plain/white"); });
  }
  for (const x of [8, 20, 31]) slider(kit, e, a, x, { wide: 3.4, high: 3.7, skin: "maroon", trim: "maroon" });
  // Office and baggage room at the back.
  gap(kit, c, e, w * 0.2, { wide: 3, high: 3.4, trim: "maroon" });
  const o = kit.facade({ on: "boards", paint: "maroon", trim: "white", bays: 2, window: "sash", foot: "boards", ground: "door" });
  kit.wall([w / 2 - 1, d / 2 + 0.06], [w / 2 - 11, d / 2 + 0.06], 3.6, o);
  kit.fine(() => kit.cylinder([0, -d * 0.2], h.top - 0.2, h.top + 2.4, 0.12, 0.12, { sides: 8, skin: "plain/iron" }));
  // Doors for hoisting under a small roof, as on a gable in the picture.
  cargo(kit, [w / 2 + 2, -d / 2, w / 2 + 6, d / 2], 16);
  cargo(kit, [-w / 2, -d / 2 - 7, w / 2, -d / 2 - 3], 9);
});

register("yesler-freight", (kit, record, plan) => {
  // An L of two hipped sheds at the corner of the wharf.
  onDeck(kit);
  const { w } = plan.q, f = shed(kit, "weathered"), n = [-w / 2, -plan.q.d / 2, w / 2, -plan.q.d / 2 + 11], s = [w / 2 - 12.4, n[1], w / 2, n[1] + 25.5], high = 4.4;
  const path = [[n[0], n[1]], [n[2], n[1]], [s[2], s[3]], [s[0], s[3]], [s[0], n[3]], [n[0], n[3]]];
  path.forEach((a, i) => kit.wall(a, path[(i + 1) % 6], high, f));
  kit.hip(n, high, 3.1, { over: 0.45, skin: "roof/shingle", trim: "weathered" });
  kit.hip(s, high, 3.3, { over: 0.45, skin: "roof/shingle", trim: "weathered" });
  for (const x of [w * 0.16, w * 0.42, w * 0.84]) slider(kit, path[0], path[1], x, { wide: 3.2, high: 3.4, skin: "weathered", trim: "weathered" });
  for (const x of [6, 18]) slider(kit, path[1], path[2], x, { wide: 3.2, high: 3.4, skin: "weathered", trim: "weathered" });
  for (const x of [8, 20]) slider(kit, path[4], path[5], x, { wide: 3.2, high: 3.4, skin: "weathered", trim: "weathered" });
  cargo(kit, [n[0] + 3, n[3] + 1.5, s[0] - 2, n[3] + 9], 12);
});

register("yesler-store", (kit, record, plan) => {
  // The freight warehouse of two floors at the end of the north arm, with a sign painter's shop.
  onDeck(kit);
  const { w, d } = plan.q, f = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", storeys: 2, first: 3.8, window: "sash", foot: "boards", lit: 0.25 });
  const h = hall(kit, { size: [w, d], high: 6.8, rise: 2.7, facade: { ...f, bays: 2 }, side: { ...f, bays: 6 }, trim: "weathered" }), [a, b, c, e] = h.path;
  kit.sign("YESLER'S FREIGHT WAREHOUSE", b, c, 3.7, 0.75, { board: "white", ink: "black" });
  slider(kit, a, b, w / 2, { wide: 3, high: 3.2, skin: "weathered", trim: "weathered" });
  for (const x of [5.5, 16, 26]) for (const [p, q] of [[b, c], [e, a]]) slider(kit, p, q, x, { wide: 3, high: 3.2, skin: "weathered", trim: "weathered" });
  cargo(kit, [w / 2 + 1, -d / 2, w / 2 + 3, d / 2], 8);
});

register("hatfield-wharf", (kit, record, plan) => {
  // Koch: a long low shed, red at the end towards the water, brown along the sides.
  onDeck(kit);
  const { w, d } = plan.q, f = shed(kit, "barn"), g = shed(kit, "brown"), n = Math.round(d / 9.5);
  const h = hall(kit, { size: [w, d], high: 4.4, rise: 2.6, facade: { ...f, attic: 1, window: "loft" }, side: g, trim: "brown", over: 0.45 }), [a, b, c, e] = h.path;
  slider(kit, a, b, w / 2, { wide: 3.4, high: 3.5, trim: "white" });
  for (let i = 0; i < n; i++) for (const [p, q] of [[b, c], [e, a]]) (kit.chance(0.2) ? gap : slider)(kit, p, q, ((i + 0.5) * d) / n, { wide: 3.1, high: 3.4, skin: "brown", trim: "brown" });
  gap(kit, c, e, w / 2, { wide: 3, high: 3.4, trim: "brown" });
  // White boards along the edge of the front gable, as on a picture of 1895.
  kit.fine(() => {
    for (const k of [-1, 1]) kit.beam([k * (w / 2 + 0.3), -d / 2 - 0.5, 4.2], [0, -d / 2 - 0.5, 7.05], 0.08, 0.36, "plain/white", { ends: false });
  });
  cargo(kit, [w / 2 + 1, -d / 2, w / 2 + 3, d / 2], 10);
});

register("hay-warehouse", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, f = shed(kit, "weathered"), h = hall(kit, { size: [w, d], high: 4.4, rise: 2.5, along: "u", facade: { ...f, attic: 1, window: "loft" }, side: f, trim: "weathered" }), [a, b, c, e] = h.path;
  kit.sign("HAY & GRAIN", [-5, a[1]], [5, a[1]], 3.45, 0.62, { board: "white", ink: "black" });
  for (const x of [0.12, 0.5, 0.88]) for (const [p, q] of [[a, b], [c, e]]) slider(kit, p, q, w * x, { wide: 3, high: 3.2, skin: "weathered", trim: "weathered" });
  gap(kit, b, c, d / 2, { wide: 2.8, high: 3.1 });
  // Bales of hay beside the door.
  kit.fine(() => { for (let i = 0; i < 9; i++) kit.box([w * 0.22 + (i % 5) * 1.25, -d / 2 - 1.5, 0.02 + (i > 4 ? 0.62 : 0)], [w * 0.22 + (i % 5) * 1.25 + 1.15, -d / 2 - 0.7, 0.62 + (i > 4 ? 0.62 : 0)], "boards/plank"); });
});

register("colman-dock", (kit, record, plan) => {
  // From the avenue to the water: hay and feed with an office, the dock warehouse, the waiting room.
  onDeck(kit);
  const { w, d } = plan.q, y = -d / 2, f = kit.facade({ on: "clapboard", paint: "grey", trim: "white", window: "sash", first: 4.2, foot: "boards", bays: 3, ground: "shop" });
  const wide = 15.5, deep = 22;
  hall(kit, { at: [0, y + deep / 2], size: [wide, deep], high: 5, rise: 3.4, facade: f, side: { ...f, bays: 0, ground: "same" }, skip: ["back"], trim: "white" });
  kit.wall([wide / 2, y + deep], [-wide / 2, y + deep], 5, { ...f, bays: 0, ground: "same" }, { gable: 3.4 });
  kit.sign("HAY, GRAIN & FEED", [-wide / 2, y], [wide / 2, y], 4.2, 0.75, { board: "white", ink: "black" });
  const u = wide / 2 - 4.2, s = shed(kit, "grey");
  hall(kit, { at: [u, y + deep + 10.7], size: [8.3, 21.4], high: 4.3, rise: 2.4, facade: s, trim: "white", skip: ["front"] });
  const p = [[u + 4.15, y + deep], [u + 4.15, y + deep + 21.4]], q = [[u - 4.15, y + deep + 21.4], [u - 4.15, y + deep]];
  for (const x of [5, 15]) for (const [a, b] of [p, q]) slider(kit, a, b, x, { wide: 3, high: 3.2, skin: "grey", trim: "white" });
  kit.sign("COLMAN DOCK", ...q, 3.5, 0.75, { board: "white", ink: "black" });
  // The waiting room looks over the water.
  const g = kit.facade({ on: "clapboard", paint: "white", trim: "brown", window: "sash", first: 3.4, foot: "boards", bays: 3, ground: "door" });
  const v = y + deep + 21.4 + 5.3;
  hall(kit, { at: [u + 0.3, v], size: [7.7, 10.6], high: 3.5, rise: 2, facade: { ...g, bays: 2 }, side: g, trim: "brown", skip: ["front"], over: 0.6 });
  shelter(kit, [u + 4.15, v + 5.3], [u - 3.55, v + 5.3], { z: 3.3, out: 2, drop: 0.5, every: 2.6 });
  cargo(kit, [u - 9, y + deep + 3, u - 5.5, y + deep + 18], 6);
});

register("west-seattle-ferry", (kit, record, plan) => {
  // Koch: two gabled houses and between them a gable with a wide arch over the way to the boat.
  onDeck(kit);
  const { w, d } = plan.q, f = kit.facade({ on: "clapboard", paint: "pinkbrick", trim: "white", window: "sash", first: 3.6, foot: "boards", ground: "door", lit: 0.5 });
  const way = 5.4, mid = w * 0.02, n = [-w / 2, mid - way / 2], s = [mid + way / 2, w / 2], y = -d / 2;
  for (const [[u0, u1], deep] of [[n, d], [s, d * 0.86]]) hall(kit, { at: [(u0 + u1) / 2, y + deep / 2], size: [u1 - u0, deep], high: 3.9, rise: 2.6, facade: { ...f, bays: 2 }, side: { ...f, bays: 3, ground: "same" }, trim: "white" });
  // The gate: a wall with an arch in front, a roof behind.
  const a = [mid - way / 2, y - 0.25], b = [mid + way / 2, y - 0.25], high = 4.3, rise = 2.9, r = 2.05, spring = 2.3, p = kit.onWall(a, b), depth = 8;
  for (const [k, o] of [[1, 0], [-1, -0.25]]) {
    const arch = Array.from({ length: 13 }, (_, i) => [way / 2 - r * Math.cos((i * Math.PI) / 12), spring + r * Math.sin((i * Math.PI) / 12)]);
    const tri = (pts) => kit.plane((k > 0 ? pts : [...pts].reverse()).map(([x, z]) => p(x, z, o)), "clapboard/pinkbrick");
    tri([[0, 0], [way / 2 - r, 0], [way / 2 - r, spring], [0, high]]);
    tri([[way / 2 + r, 0], [way, 0], [way, high], [way / 2 + r, spring]]);
    for (let i = 0; i < 6; i++) {
      tri([[0, high], arch[i], arch[i + 1]]);
      tri([[way, high], arch[12 - i - 1], arch[12 - i]]);
    }
    tri([[0, high], arch[6], [way, high], [way / 2, high + rise]]);
  }
  kit.arch(a, b, { at: way / 2, wide: 2 * r, high: spring + r, thick: 0.28, out: 0.12, skin: "plain/white", sides: 14 });
  kit.fine(() => { for (const x of [way / 2 - r - 0.28, way / 2 + r]) kit.bar(p, x, x + 0.28, 0, spring, 0.12, "plain/white"); });
  kit.gable([a[0], a[1], b[0], a[1] + depth], high, rise, { along: "v", over: 0.4, skin: "roof/shingle", trim: "white" });
  kit.sign("WEST SEATTLE FERRY", a, b, high - 0.15, 0.62, { board: "white", ink: "black" });
  kit.solid(-w / 2, y, mid - way / 2 - 0.1, d / 2);
  kit.solid(mid + way / 2 + 0.1, y, w / 2, d / 2);
});

register("schwabacher-warehouse", (kit, record, plan) => {
  // The picture shows a long house of boards with a gable roof and a second gable behind it.
  onDeck(kit);
  const { w, d } = plan.q, f = shed(kit, "weathered"), half = w / 2;
  const one = hall(kit, { at: [-half / 2, 0], size: [half, d], high: 4.7, rise: 3.3, facade: f, side: f, trim: "weathered", skip: ["right"] });
  const two = hall(kit, { at: [half / 2, 1.2], size: [half, d - 2.4], high: 4.7, rise: 3.3, facade: f, side: f, trim: "weathered", skip: ["left"] });
  for (const x of [0.14, 0.4, 0.62, 0.86]) {
    (kit.chance(0.5) ? gap : slider)(kit, one.path[3], one.path[0], d * x, { wide: 3.4, high: 3.4, skin: "weathered", trim: "weathered" });
    slider(kit, two.path[1], two.path[2], (d - 2.4) * x, { wide: 3.4, high: 3.4, skin: "weathered", trim: "weathered" });
  }
  slider(kit, one.path[0], one.path[1], half / 2, { wide: 3.4, high: 3.5, skin: "weathered", trim: "weathered" });
  slider(kit, two.path[0], two.path[1], half / 2, { wide: 3.4, high: 3.5, skin: "weathered", trim: "weathered" });
  slider(kit, one.path[2], one.path[3], half / 2, { wide: 3.4, high: 3.5, skin: "weathered", trim: "weathered" });
  kit.sign("SCHWABACHER BROS. & CO.", [-half + 0.6, -d / 2], [-0.6, -d / 2], 4.4, 0.8, { board: "white", ink: "black" });
  cargo(kit, [-half - 5, -d / 2, -half - 1.5, d / 2], 14);
});

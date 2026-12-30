// Railway depots.
//
// lakeshore-depot-1887: Seattle, Lake Shore & Eastern, foot of Columbia Street, from the picture
// of the great fire that shows it a few minutes before it burnt (MOHAI) and the map of 1888:
// a low house under a wide hipped roof with two chimneys.
// lakeshore-depot-1889: the one that Koch numbers 13. After him alone: a house of two
// floors with a roof over the platform at half its height, a low wing, and a shed.
// columbia-street-depot: the long depot of the map of 1893 on the same ground, called Northern
// Pacific there. The roof on curved brackets is from a picture of 1899.
// northern-pacific-passenger, northern-pacific-freight: Koch 14 and 16, map of 1893.
import { register } from "./index.js";
import { corners } from "../build.js";
import { cargo, gap, hall, onDeck, shelter, slider } from "./works-parts.js";

// Brackets under wide eaves along a wall.
function brackets(kit, a, b, z, out, { every = 2.8, trim = "brown" } = {}) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / every)), p = kit.onWall(a, b);
  kit.fine(() => {
    for (let i = 0; i <= n; i++) {
      const x = Math.min(l - 0.08, Math.max(0.08, (l * i) / n));
      kit.beam(p(x, z - 1.5, 0.08), p(x, z - 0.05, 0.08), 0.15, 0.16, "plain/" + trim);
      kit.beam(p(x, z - 0.12, 0), p(x, z - 0.12, out - 0.15), 0.12, 0.16, "plain/" + trim);
      const arc = [0, 1, 2, 3, 4].map((k) => (k * Math.PI) / 8).map((t) => p(x, z - 0.2 - 1.2 * (1 - Math.sin(t)), 0.12 + (out - 0.45) * (1 - Math.cos(t))));
      for (let k = 0; k < 4; k++) kit.beam(arc[k], arc[k + 1], 0.1, 0.13, "plain/" + trim, { ends: false });
    }
  });
}
const bench = (kit, a, b, x) => kit.fine(() => {
  const p = kit.onWall(a, b);
  kit.bar(p, x - 1.1, x + 1.1, 0.4, 0.46, 0.55, "timber/plank");
  for (const o of [-1, 0.9]) kit.bar(p, x + o, x + o + 0.1, 0, 0.4, 0.5, "plain/brown");
});

register("lakeshore-depot-1887", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, out = 2.25, r = [-w / 2 + out, -d / 2 + out, w / 2 - out, d / 2 - out], p = corners(r), high = 3.9, paint = "brown", trim = "barn";
  const f = kit.facade({ on: "clapboard", paint, trim, window: "tall", first: high, bays: 7, foot: "boards", corners: true, lit: 0.6, ground: "door" });
  kit.walls(p, high, (i) => ({ ...f, bays: i % 2 ? 3 : 7 }));
  const eave = high - 0.35;
  kit.hip([-w / 2, -d / 2, w / 2, d / 2], eave, 4.3, { over: 0.05, skin: "roof/shingle", trim });
  p.forEach((a, i) => brackets(kit, a, p[(i + 1) % 4], eave - 0.02, out, { trim }));
  // The bay of the telegraph clerk towards the track.
  kit.wall([-2.1, r[1] - 0.95], [2.1, r[1] - 0.95], high - 0.3, { ...f, bays: 3, ground: "same" });
  kit.wall([2.1, r[1] - 0.95], [2.1, r[1]], high - 0.3, { ...f, bays: 0, ground: "same" });
  kit.wall([-2.1, r[1]], [-2.1, r[1] - 0.95], high - 0.3, { ...f, bays: 0, ground: "same" });
  for (const x of [-w * 0.24, w * 0.2]) kit.chimney([x, 0], eave + 2.5, eave + 5.3, { wide: 0.75, deep: 0.75, skin: "brick/barn" });
  kit.sign("SEATTLE", ...[[-2.6, -d / 2 - 0.02], [2.6, -d / 2 - 0.02]], eave - 0.62, 0.5, { board: "white", ink: "black" });
  // Steps with a rail down to the street, at the south end.
  kit.fine(() => { for (const v of [-2, 2]) kit.screen([w / 2, v, 0], [w / 2 + 3.5, v, 0], 1, "rail", "brown"); });
  bench(kit, p[0], p[1], 3.4);
  bench(kit, p[2], p[3], 4);
  cargo(kit, [-w / 2 - 4, -d / 2, -w / 2 - 1, d / 2], 5);
});

register("lakeshore-depot-1889", (kit, record, plan) => {
  // Koch looks at the long side. The house of two floors is at his left, the wing at his right.
  onDeck(kit);
  const { w, d } = plan.q, wide = w * 0.52, x = -w / 2 + wide, first = 3.7, high = 6.9, paint = "white", trim = "barn";
  const f = kit.facade({ on: "clapboard", paint, trim, storeys: 2, first, window: "sash", foot: "boards", bays: 5, ground: "door", lit: 0.6 });
  const r = [-w / 2, -d / 2, x, d / 2], p = corners(r);
  kit.walls(p, high, (i) => ({ ...f, bays: i % 2 ? 2 : 5 }));
  kit.hip(r, high, 2.7, { over: 0.8, skin: "roof/shingle", trim });
  for (const [a, b] of [[p[0], p[1]], [p[2], p[3]]]) {
    shelter(kit, a, b, { z: first + 0.35, out: 2.6, drop: 0.75, every: 4, trim, posts: false });
    bench(kit, a, b, wide * 0.32);
  }
  shelter(kit, p[3], p[0], { z: first + 0.35, out: 2.6, drop: 0.75, every: 3, trim, posts: false });
  kit.chimney([r[0] + wide * 0.62, 0.6], high + 1.4, high + 4, { wide: 0.7, deep: 0.7 });
  const wing = [x, -d / 2 + 0.5, w / 2, d / 2 - 0.5], q = corners(wing), g = { ...f, storeys: 1, bays: 4 };
  kit.wall(q[0], q[1], 3.7, g);
  kit.wall(q[1], q[2], 3.7, { ...g, bays: 1, attic: 1 }, { gable: 2.5 });
  kit.wall(q[2], q[3], 3.7, g);
  kit.gable(wing, 3.7, 2.5, { along: "u", over: 0.5, ends: [0, 0.5], skin: "roof/shingle", trim });
  slider(kit, q[1], q[2], 2.4, { wide: 2.6, high: 2.9, skin: "barn", trim: "white" });
  kit.sign("SEATTLE", [r[0] + wide / 2 - 2.4, -d / 2], [r[0] + wide / 2 + 2.4, -d / 2], first + 0.55, 0.55, { board: "white", ink: "black" });
  // The small shed at the end.
  hall(kit, { at: [w / 2 + 6.5, 0.6], size: [4, 6], high: 2.7, rise: 1.5, facade: { ...g, bays: 1, ground: "same" }, trim });
  cargo(kit, [w / 2 + 0.8, -d / 2, w / 2 + 3.6, d / 2], 4);
});

register("columbia-street-depot", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, high = 4.1, trim = "brown", f = kit.facade({ on: "clapboard", paint: "buff", trim, window: "sash", first: high, foot: "boards", bays: 18, ground: "door", lit: 0.55 });
  const [a, b, c, e] = corners([-w / 2, -d / 2, w / 2, d / 2]), out = 3.1;
  // From the north: waiting rooms, ticket office, baggage room, office and the freight room.
  const cut = [0, w * 0.52, w], front = kit.onWall(a, b), at = (x) => front(x, 0, 0).slice(0, 2), back = kit.onWall(c, e), on = (x) => back(x, 0, 0).slice(0, 2);
  const public_ = [w * 0.48, w];
  kit.wall(at(0), at(public_[0]), high, { ...f, bays: 3, ground: "wagon" });
  kit.wall(at(public_[0]), at(w), high, { ...f, bays: 11 });
  kit.wall(on(0), on(w - public_[0]), high, { ...f, bays: 11 });
  kit.wall(on(w - public_[0]), on(w), high, { ...f, bays: 3, ground: "wagon" });
  for (const [p, q] of [[b, c], [e, a]]) kit.wall(p, q, high, { ...f, bays: 2 }, { gable: 1.6 });
  // One broad roof over the house and both platforms, on curved brackets.
  kit.gable([-w / 2, -d / 2 - out, w / 2, d / 2 + out], high - 0.55, 2.4, { along: "u", over: 0.05, ends: [1.4, 1.4], skin: "roof/shingle", trim });
  brackets(kit, a, b, high - 0.58, out, { every: 4.2, trim });
  brackets(kit, c, e, high - 0.58, out, { every: 4.2, trim });
  for (const x of [-w * 0.08, w * 0.2, w * 0.4]) kit.chimney([x, 0.4], high + 0.6, high + 3.1, { wide: 0.6, deep: 0.6 });
  kit.sign("NORTHERN PACIFIC R.R.", [w * 0.12, -d / 2], [w * 0.36, -d / 2], high - 0.95, 0.5, { board: "white", ink: "black", out: 0.2 });
  for (const x of [w * 0.62, w * 0.75, w * 0.88]) bench(kit, a, b, x);
  cargo(kit, [-w / 2 + 4, -d / 2 - 2.6, -w / 2 + 24, -d / 2 - 1.2], 7);
});

register("northern-pacific-passenger", (kit, record, plan) => {
  // Two halls that meet at an angle, as the map has them. The first looks to the street.
  onDeck(kit);
  const paint = "buff", trim = "brown", f = kit.facade({ on: "clapboard", paint, trim, window: "tall", first: 4.4, foot: "boards", bays: 6, ground: "same", lit: 0.35 });
  const one = hall(kit, { size: [18, 11.3], high: 4.4, rise: 4, along: "u", facade: f, end: { ...f, bays: 3, attic: 2 }, trim, over: 0.7 });
  // The second hall runs off along the track, turned from the first by its angle on the map.
  kit.at({ at: [-4.6, 2.3], turn: -36.5 }, () => {
    const r = [-5.5, 0, 5.5, 32], [a, b, c, e] = corners(r);
    kit.wall(b, c, 4.2, { ...f, bays: 8, ground: "door" });
    kit.wall(c, e, 4.2, { ...f, bays: 3, attic: 1 }, { gable: 3.4 });
    kit.wall(e, a, 4.2, { ...f, bays: 8, ground: "door" });
    kit.gable(r, 4.2, 3.4, { along: "v", over: 0.7, ends: [0, 0.7], skin: "roof/shingle", trim });
    shelter(kit, e, a, { z: 3.7, out: 3, drop: 0.7, every: 4.5, trim });
    kit.chimney([0.3, 14], 6.2, 9, { wide: 0.7, deep: 0.7 });
    kit.sign("SEATTLE", [c[0], c[1]], [e[0], e[1]], 4.3, 0.6, { board: "white", ink: "black" });
    bench(kit, e, a, 12);
    bench(kit, e, a, 20);
  });
  gap(kit, one.path[0], one.path[1], 9, { wide: 1.7, high: 2.9, trim });
  kit.chimney([4, 0.4], 7, 9.8, { wide: 0.7, deep: 0.7 });
  kit.sign("NORTHERN PACIFIC R.R.", [-5, one.path[0][1]], [5, one.path[0][1]], 3.35, 0.6, { board: "white", ink: "black" });
});

register("northern-pacific-freight", (kit, record, plan) => {
  // Koch: a red shed with doors all along it, and at the north end the offices, which come
  // to a point like the bow of a ship. FG of May 1896 has the long side from the west: the ridge
  // 5.3 m over the eave, eight low ventilators on it, and a ladder on the roof.
  onDeck(kit);
  const { w, d } = plan.q, high = 5.4, rise = 5.3, f = kit.facade({ on: "boards", paint: "barn", trim: "barn", bays: 0, foot: "boards", lit: 0.1 });
  const h = hall(kit, { size: [w, d], high, rise, facade: { ...f, attic: 2, window: "loft" }, side: f, trim: "barn", over: 0.9 }), [a, b, c, e] = h.path, n = 13;
  for (const [p, q] of [[b, c], [e, a]]) for (let i = 0; i < n; i++) (kit.chance(0.15) ? gap : slider)(kit, p, q, ((i + 0.5) * d) / n, { wide: 3.3, high: 3.8, from: 0, skin: "barn", trim: "brown" });
  for (const x of [w * 0.3, w * 0.7]) slider(kit, a, b, x, { wide: 3.4, high: 3.8, trim: "brown" });
  gap(kit, c, e, w * 0.78, { wide: 3.4, high: 3.9, trim: "brown" });
  for (const v of [57, 44.5, 31.5, 16.5, -11, -26.5, -42, -56.5]) {
    kit.box([-0.45, v - 0.55, high + rise - 0.2], [0.45, v + 0.55, high + rise + 0.62], "boards/brown");
    kit.fine(() => kit.gable([-0.5, v - 0.65, 0.5, v + 0.65], high + rise + 0.62, 0.22, { along: "v", over: 0.06, skin: "tarroof/tar", trim: "brown" }));
  }
  const slope = (u) => high + rise * (1 + u / (w / 2)) + 0.12;
  for (const v of [30.6, 31.3]) kit.beam([-0.4, v, slope(-0.4)], [-5.2, v - 0.6, slope(-5.2)], 0.1, 0.14, "plain/iron");
  kit.fine(() => { for (let u = -0.8; u > -5; u -= 0.45) kit.beam([u, 30.6 + (u + 0.4) * 0.125, slope(u)], [u, 31.3 + (u + 0.4) * 0.125, slope(u)], 0.06, 0.06, "plain/iron"); });
  // Platforms along the tracks.
  for (const k of [-1, 1]) kit.box([k < 0 ? -w / 2 - 2.6 : w / 2, -d / 2, -0.35], [k < 0 ? -w / 2 : w / 2 + 2.6, d / 2, -0.02], "deck/plank");
  const ring = [[1.6, d / 2], [12.4, d / 2], [12.4, 81.3], [9.2, 81.0], [0.5, 72.8]], g = kit.facade({ on: "clapboard", paint: "pinkbrick", trim: "white", window: "tall", first: 4, foot: "boards", bays: 2, ground: "same", lit: 0.6 });
  [[1, 2, 5, "door"], [2, 3, 1, "door"], [3, 4, 4, "same"], [4, 0, 3, "same"]].forEach(([i, j, k, ground]) => kit.wall(ring[i], ring[j], 4, { ...g, bays: k, ground }));
  const top = [6.8, d / 2 + 0.05, 7.1], tip = [6.8, 72.5, 7.1], z = (q) => [...q, 4.05];
  const grow = [[1, d / 2], [12.9, d / 2], [12.9, 81.9], [9, 81.6], [-0.1, 73]];
  kit.plane([z(grow[1]), z(grow[2]), tip, top], "roof/shingle");
  kit.plane([z(grow[2]), z(grow[3]), tip], "roof/shingle");
  kit.plane([z(grow[3]), z(grow[4]), tip], "roof/shingle");
  kit.plane([z(grow[4]), z(grow[0]), top, tip], "roof/shingle");
  kit.band(grow, 3.85, 4.06, 0.02, "plain/white", { closed: false });
  kit.chimney([7, 70], 6.2, 9, { wide: 0.7, deep: 0.7 });
  // Goods wait only at the north end. Farther south the main line comes too close.
  cargo(kit, [-w / 2 - 1.1, 24, -w / 2 - 0.5, d / 2 - 6], 7);
});

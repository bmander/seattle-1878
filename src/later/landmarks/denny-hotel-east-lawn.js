// The mansion on the lawn at Ninth and University and its tank house, about 1892.
// The plan is that of the map of 1893. The west side and the heights were read in photograph CT by
// seattle/fits/fit_denny_hotel_east_lawn.py, described in docs/research/denny-hotel-east.md.
// Frame of the mansion: the front looks west to Ninth, u runs south, v east, and 0 is the floor of the porch.
import data from "../../../data/later/denny-hotel-east/lawn.json" with { type: "json" };
import { mass } from "../mass.js";
import { opening } from "./church-parts.js";
import { register } from "./index.js";
import { SHINGLE, course, hole, long } from "./denny-hotel-east-parts.js";

register("hotel-east-lawn-mansion", (kit, record) => {
  const paint = record.paint ?? "white", trim = record.trim ?? "white", t = "plain/" + trim, z = (k) => data.mansion[k] - record.floor;
  const second = z("second"), high = z("eave"), stone = "ashlar/granite";
  const skin = kit.facade({ on: "clapboard", paint, trim, bays: 0, storeys: 2, first: second, corners: true, belts: true, lit: 0.3 });
  const guess = (s) => ({ ...skin, bays: Math.max(1, Math.round(s.long / 3)), window: "cottage" });
  const part = (at, size, more) => mass({ at, size, high, storeys: 2, first: second, skin: SHINGLE, trim, over: 0.5, ...more });
  const main = part([0.4, 0], [10.4, 10.3], { roof: "hip", rise: 4.2 }), north = part([-5.3, -0.2], [1.2, 4], { roof: "gable", ridge: "across", rise: 1.7 });
  const south = part([6.4, 0], [1.7, 4.4], { roof: "gable", ridge: "across", rise: 1.7 }), kitchen = part([2.3, 6.5], [6.6, 2.7], { high: second, storeys: 1, roof: "lean", rise: 1 });
  kit.body([main, north, south, kitchen], { dress: (s) => (s.side === "front" && s.mass === main ? skin : guess(s)) });
  const front = [[-4.8, -5.15], [5.6, -5.15]];
  // Upstairs a window and a door to the balcony over the porch. The gallery hides what is behind it.
  hole(kit, front, [2.3, second + 0.75, 1.2, 2.1], { trim });
  hole(kit, front, [4.3, second + 0.02, 1.3, 2.75, "g"], { trim });
  hole(kit, front, [2.3, 0.7, 1.2, 1.9], { trim });
  hole(kit, front, [4.1, 0.02, 1.5, 2.7, "g"], { trim });
  for (const y of [0.02, second + 0.02]) hole(kit, front, [7.1, y, 1.5, 2.6, "g"], { trim });

  // The round tower at the corner, under a dome that flares out over the wall and ends in a point.
  const c = [-4.9, -5.5], r = 1.6, dome = z("dome"), spring = z("spring");
  kit.lathe(c, [[r, -1.4], [r, spring - 0.1]], { sides: 16, skin: "clapboard/" + paint });
  kit.lathe(c, [[r, second - 0.05], [r + 0.12, second], [r + 0.12, second + 0.25], [r, second + 0.3]], { sides: 16, skin: t });
  kit.lathe(c, [[r, spring - 0.55], [r + 0.35, spring - 0.2], [r + 0.62, spring - 0.12], [r + 0.62, spring]], { sides: 16, skin: t });
  const up = dome - spring;
  kit.lathe(c, [[r + 0.62, spring], [r + 0.1, spring + up * 0.12], [r - 0.08, spring + up * 0.3], [r - 0.35, spring + up * 0.52], [r - 0.85, spring + up * 0.75], [0.25, spring + up * 0.92], [0, dome]], { sides: 16, skin: SHINGLE });
  kit.finial(c, dome - 0.1, 0.9, trim);
  for (const way of [175, 235, 295]) {
    const a = (way * Math.PI) / 180, m = [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)], s = [-Math.sin(a) * 0.6, Math.cos(a) * 0.6];
    for (const [y, h] of [[0.8, 1.8], [second + 0.8, 1.9]]) opening(kit, [m[0] - s[0], m[1] - s[1]], [m[0] + s[0], m[1] + s[1]], { x: 0.6, y, w: 0.75, h, trim, ring: 0.1, out: 0.1, bars: [1, 2], lit: 0.3 });
  }

  // The porch goes round the tower and ends at the gallery. A balcony lies on its roof.
  const o = [-4, -4.8], R = 2.9, arc = Array.from({ length: 8 }, (_, i) => ((195 + (i * 75) / 7) * Math.PI) / 180).map((a) => [o[0] + R * Math.cos(a) * 1.02, o[1] + R * Math.sin(a)]);
  const edge = [[-6.8, -2.2], ...arc, [-0.1, -7.7]], ring = [...edge, [-0.1, -5.15], [-4.8, -5.15], [-4.8, -2.2]];
  const skirt = kit.facade({ on: "boards", paint, trim, bays: 0, corners: false, foot: "boards" });
  kit.walls(edge, -0.02, skirt, { open: true });
  kit.flat(ring, 0, "deck/plank");
  kit.flat(ring, second, "deck/plank");
  const beams = (path, top) => { for (let i = 1; i < path.length; i++) kit.beam([...path[i - 1], top], [...path[i], top], 0.22, 0.42, t); };
  beams(edge, second - 0.2);
  for (const [i, p] of edge.entries()) if (i % 2 === 0 || i === edge.length - 1) {
    kit.post(p, 0, second - 0.3, 0.17, t);
    kit.fine(() => kit.post(p, second, second + 1.05, 0.13, t));
  }
  const gate = edge.length - 2;
  for (let i = 1; i < edge.length; i++) {
    if (i !== gate + 1) kit.rail(edge[i - 1], edge[i], 0.05, { high: 0.8, skin: trim });
    kit.rail(edge[i - 1], edge[i], second + 0.05, { high: 0.85, skin: trim });
  }

  // The open gallery, two floors under a gable of its own, with two openings to the front on each.
  const [l, k, f, b] = [-0.1, 4.6, -7.7, -5.15], gable = z("gable");
  kit.walls([[l, b], [l, f], [k, f], [k, b]], -0.02, skirt, { open: true });
  for (const y of [0, second]) kit.flat([[l, f], [k, f], [k, b], [l, b]], y, "deck/plank");
  for (const u of [l + 0.15, (l + k) / 2, k - 0.15]) kit.post([u, f + 0.15], 0, high, 0.34, t);
  kit.post([k - 0.15, b - 0.15], 0, high, 0.28, t);
  for (const y of [second, high]) {
    beams([[l + 0.1, b], [l + 0.1, f + 0.1], [k - 0.1, f + 0.1], [k - 0.1, b]], y - 0.3);
    if (y === second) for (const [p, q] of [[[l, f + 0.1], [k, f + 0.1]], [[k - 0.1, f], [k - 0.1, b]]]) kit.beam([...p, second + 0.45], [...q, second + 0.45], 0.08, 0.9, "boards/" + paint);
  }
  kit.rail([(l + k) / 2, f + 0.1], [k, f + 0.1], 0.05, { high: 0.8, skin: trim });
  kit.rail([k - 0.1, f], [k - 0.1, b], 0.05, { high: 0.8, skin: trim });
  // Its gable is light at both sides of a round dark opening.
  const m = (l + k) / 2, eave = high - 0.05;
  kit.plane([[l - 0.2, f - 0.02, eave], [k + 0.2, f - 0.02, eave], [m, f - 0.02, gable]], "clapboard/" + paint);
  for (const s of [-1, 1]) {
    const e = s < 0 ? l - 0.5 : k + 0.5, low = eave - 0.18, slope = [[e, f - 0.4, low], [m, f - 0.4, gable + 0.12], [m, 0, gable + 0.12], [e, 0, low]];
    kit.plane(s < 0 ? [...slope].reverse() : slope, SHINGLE);
    kit.beam([e, f - 0.4, low - 0.05], [m, f - 0.4, gable + 0.05], 0.1, 0.26, t);
  }
  kit.fine(() => {
    const p = kit.onWall([l, f - 0.03], [k, f - 0.03]);
    kit.plane(Array.from({ length: 10 }, (_, i) => p((k - l) / 2 + 0.36 * Math.cos((i * Math.PI) / 5), eave + 0.62 + 0.36 * Math.sin((i * Math.PI) / 5), 0.03)), "plain/black");
  });

  // The flight comes down along the front in a bend to the south, off a round landing.
  const landing = Array.from({ length: 7 }, (_, i) => [-1.6 + 1.4 * Math.cos(Math.PI + (i * Math.PI) / 6), -7.7 + 1.5 * Math.sin(Math.PI + (i * Math.PI) / 6)]);
  kit.flat(landing, -0.05, "deck/plank");
  kit.walls(landing, -0.06, skirt, { open: true });
  const n = 9, step = (i) => { const a = (i / n) * 0.55; return [[-0.3 + 4.1 * Math.sin(a * 1.3), -7.85 - i * 0.02], [-0.55 + 4.5 * Math.sin(a * 1.3) - i * 0.03, -9.3 - i * 0.09]]; };
  for (let i = 0; i < n; i++) {
    const [p, q] = step(i), [g, h] = step(i + 1), y = -0.05 - (i + 1) * 0.17;
    kit.quad([...q, y], [...h, y], [...g, y], [...p, y], "deck/plank");
    kit.fine(() => kit.quad([...p, y], [...q, y], [...q, y + 0.17], [...p, y + 0.17], t));
    kit.fine(() => { kit.quad([...q, y - 0.6], [...h, y - 0.77], [...h, y + 0.02], [...q, y + 0.19], stone); });
  }
  kit.fine(() => {
    for (const s of [0, 1]) {
      const [a, e] = [step(0)[s], step(n)[s]];
      kit.beam([...a, 0.85], [...e, 0.85 - n * 0.17], 0.09, 0.09, t);
      for (const [p, y] of [[a, 0], [e, -n * 0.17]]) kit.post(p, y - 0.4, y + 1.1, 0.26, t);
    }
  });
  const top = z("chimney");
  kit.chimney([3.6, -2.2], high, top - 0.4, { wide: 1.1, deep: 0.7 });
  kit.chimney([-3.3, -3.0], high, top, { wide: 1.1, deep: 0.7 });
  kit.chimney([1.5, 2.6], high, top - 0.2, { wide: 0.9, deep: 0.7 });
});

// Four storeys of boards that draw in towards the top, with the tank of the windmill on a platform. The front looks north.
register("hotel-east-lawn-tank", (kit, record) => {
  const { tank } = data, paint = record.paint ?? "white", t = "plain/white", z = (k) => tank[k] - record.floor, [w, d] = record.size, high = z("top");
  const draw = (tank.face[0][0] - tank.face[0][1] - tank.face[1][0] + tank.face[1][1]) / 2 / high;
  const at = (h) => { const s = draw * h; return [[-w / 2 + s, -d / 2 + s], [w / 2 - s, -d / 2 + s], [w / 2 - s, d / 2 - s], [-w / 2 + s, d / 2 - s]]; };
  const low = at(-1), top = at(high);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    // A storey at a time, so that the boards stay level.
    for (let s = 0; s < 4; s++) {
      const [a, b] = [s ? (high * s) / 4 : -1, (high * (s + 1)) / 4], [p, q] = [at(a), at(b)];
      kit.plane([[...p[i], a], [...p[j], a], [...q[j], b], [...q[i], b]], "clapboard/" + paint);
    }
    kit.fine(() => kit.beam([...low[i], -1], [...top[i], high], 0.16, 0.16, t));
  }
  // The windows of the west side, which is the right one.
  for (const [y, sill, wide, tall] of tank.windows) {
    const h = sill - record.floor, q = at(h + tall / 2), wall = [q[1], q[2]];
    hole(kit, wall, [Math.min(long(wall) - 0.6, Math.max(0.6, record.at[1] + d / 2 - draw * h - y)), h, Math.min(wide, 1), tall], { trim: "white" });
  }
  hole(kit, [at(1)[1], at(1)[2]], [d - 1.6, 0.05, 0.95, 2.1, "d"], { trim: "white" });
  const deck = top.map(([u, v]) => [u * 1.3, v * 1.3]), roof = z("platform") - 0.15;
  kit.band(deck, high, roof, 0.02, "boards/brown");
  kit.flat([...deck].reverse(), high, "plain/brown");
  kit.flat(deck, roof, "deck/plank");
  course(kit, [deck[1], deck[2]], roof - 0.12, 0.12, 0.08, t);
  const tip = z("tank");
  kit.cylinder([0, 0], roof, tip, 1.2, 1.15, { sides: 14, skin: "boards/weathered", cap: false });
  kit.lathe([0, 0], [[1.35, tip - 0.05], [0, tip + 0.7]], { sides: 14, skin: SHINGLE });
  for (const h of [0.35, 1.1, 1.9]) kit.fine(() => kit.lathe([0, 0], [[1.22, roof + h], [1.24, roof + h + 0.07]], { sides: 14, skin: "plain/black" }));
});

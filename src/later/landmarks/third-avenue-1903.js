// What photograph CY of 1903 shows and the map of 1893, the last of the whole town, has not.
//
//   new-post-station   the steam plant between Western and Post, 1902. Its plan is that of the
//                      map of 1908. The front follows photographs of 1906 and about 1910 in a
//                      report to the Pioneer Square board of August 2022, which also has the
//                      heights: 178 feet for the stack, 95 for the wall on Western and 82 for
//                      that on Post. CY itself gives the stack its place, the width of its
//                      foot, 6.9 m, and of its shaft, 4.4 m.
//   lumber-exchange    Second and Seneca, 1903. The north side and the cornice are from CY.
//   hotel-federal      Third and Pine. The turret, the cornice and the oriel on Pine are from CY.
//   third-avenue-brick the business blocks of 1893 to 1903, see below.
import { register } from "./index.js";
import { opening } from "./church-parts.js";
import { corners } from "./public-parts.js";

register("new-post-station", (kit) => {
  // u runs south along Western, v east to Post.
  const [w, d] = [15.4, 14.4], front = 28.6, rear = 25, step = -14.4 + 9.6, brick = "brick/brick", stone = "sandstone";
  const plain = kit.facade({ on: "brick", paint: "brick", trim: stone, bays: 0, foot: "stone" });
  const a = [-w, -d], b = [w, -d];
  kit.wall(a, b, front, plain);
  for (const [p, q, high] of [[b, [w, step], front], [[w, step], [w, d], rear], [[w, d], [-w, d], rear], [[-w, d], [-w, step], rear], [[-w, step], a, front]]) kit.wall(p, q, high, plain);
  kit.wall([w, step], [-w, step], front - rear + 1, plain, { from: rear - 1 });
  kit.flat([a, b, [w, step], [-w, step]], front - 0.8, "tarroof/tar");
  kit.flat([[-w, step], [w, step], [w, d], [-w, d]], rear - 0.6, "tarroof/tar");
  // Five bays under tall arches, and a narrow piece at the north end that has none.
  const bay = 5.3, first = 2 * w - 5 * bay, mids = [0, 1, 2, 3, 4].map((i) => first + (i + 0.5) * bay), hole = (x, y, wide, high, head = "flat") => opening(kit, a, b, { x, y, w: wide, h: high, head, ring: head === "flat" ? 0.12 : 0.24, trim: "brick", sash: "brown", bars: wide > 1 ? [3, 4] : [1, 2], lit: 0.3 });
  for (const x of mids) {
    hole(x, 9, 2.7, 6, "round");
    hole(x, 4.1, 2.7, 3.1);
    for (const s of [-1.15, 0, 1.15]) hole(x + s, 16.5, 0.75, 2.1, "round"), hole(x + s, 23.6, 0.75, 2);
  }
  hole(first / 2 + 0.3, 16.5, 0.75, 2.1, "round");
  hole(first / 2 + 0.3, 23.6, 0.75, 2);
  kit.cornice([a, b], 20.6, { high: 1.1, out: 0.8, skin: "brick", style: "dentil", closed: false });
  kit.fine(() => {
    const p = kit.onWall(a, b);
    for (const [y, out] of [[2, 0.25], [8.2, 0.12], [15.9, 0.12], [27.9, 0.2]]) kit.bar(p, 0, 2 * w, y, y + 0.32, out, "plain/" + (y < 3 ? stone : "brick"));
    for (let i = 0; i <= 5; i++) kit.bar(p, first + i * bay - 0.45, first + i * bay + (i === 5 ? 0 : 0.45), 2, 15.9, 0.14, brick);
  });
  // The stack at the north end: a square foot with a stepped cap, and a round shaft that
  // spreads below, with a ring and a lip on top.
  const at = [-10.9, -5.6], h = 3.4, cap = 35.2, top = 54.3, square = (r) => corners([at[0] - r, at[1] - r, at[0] + r, at[1] + r]);
  kit.box([at[0] - h, at[1] - h, rear - 2], [at[0] + h, at[1] + h, cap - 1.4], brick);
  kit.cornice(square(h), cap - 3.2, { high: 0.8, out: 0.45, skin: "brick", style: "corbel", every: 0.8 });
  kit.box([at[0] - h - 0.25, at[1] - h - 0.25, cap - 1.4], [at[0] + h + 0.25, at[1] + h + 0.25, cap - 0.5], brick);
  kit.box([at[0] - h + 0.2, at[1] - h + 0.2, cap - 0.5], [at[0] + h - 0.2, at[1] + h - 0.2, cap], brick);
  kit.lathe(at, [[2.75, cap], [2.45, cap + 1.6], [2.25, cap + 4], [2.05, top - 2.4], [2.05, top - 1.8], [2.4, top - 1.1], [2.4, top - 0.4], [2.2, top], [1.6, top], [1.6, top - 1.5]], { sides: 20, skin: brick });
  kit.smoke(at[0], at[1], top - 1, 3.2, { coal: true });
  // Vents on the roof.
  for (const [u, v] of [[-3.5, -9], [12, -9.5]]) kit.cylinder([u, v], front - 0.8, front + 2, 0.75, 0.75, { sides: 12, skin: "plain/iron", cap: true });
});

register("lumber-exchange", (kit) => {
  // u runs north along Second, v west down Seneca.
  const [w, d] = [18.8, 15.2], high = 25, eave = 23.8, paint = "white";
  const wall = kit.facade({ on: "brick", paint, trim: "white", storeys: 7, first: 4.4, window: "office", foot: "stone", lit: 0.35, piers: true });
  const [a, b, c, e] = corners([-w, -d, w, d]);
  kit.wall(a, b, eave, { ...wall, bays: 7, ground: "shop" });
  kit.wall(b, c, eave, { ...wall, bays: 6 });
  kit.wall(c, e, eave, { ...wall, bays: 7 });
  kit.wall(e, a, eave, { ...wall, bays: 0, paint: "brick" });
  kit.parapet([a, b, c, e], eave, high - eave, "brick/white");
  kit.flat([a, b, c, e], high - 0.5, "tarroof/tar");
  kit.cornice([a, b, c], high - 1.2, { high: 1.2, out: 1, skin: "slate", style: "bracket", every: 1.6, closed: false });
  kit.box([4.5, -4, high - 0.5], [9, 1.5, high + 2.2], "brick/brick");
  kit.chimney([12, 9], high - 0.5, high + 2.4, { wide: 1.2, deep: 1.2 });
});

register("hotel-federal", (kit) => {
  // u runs west along Pine, v south along Third.
  const path = [[-16.5, -17.7], [16.5, -17.7], [16.5, -0.3], [-1.5, -0.3], [-1.5, 17.7], [-16.5, 17.7]], high = 11, first = 5.3, paint = "tan", trim = "cream";
  const wall = kit.facade({ on: "clapboard", paint, trim, storeys: 2, first, window: "pair", foot: "stone", lit: 0.35, belts: true });
  const looks = [{ bays: 7, ground: "shop" }, { bays: 0 }, { bays: 4, window: "sash" }, { bays: 4, window: "sash" }, { bays: 3, window: "sash" }, { bays: 7, ground: "shop" }];
  path.forEach((p, i) => kit.wall(p, path[(i + 1) % 6], high, { ...wall, ...looks[i] }));
  kit.flat(path, high - 0.35, "tinroof/tin");
  kit.cornice([path[5], path[0], path[1]], high - 0.9, { high: 0.95, out: 0.6, skin: trim, style: "bracket", every: 0.9, closed: false });
  // The turret over the corner, with an open top under a bell of shingles and a tall pole.
  const at = [path[0][0] + 0.2, path[0][1] + 0.2];
  kit.turret({ at, wide: 3, sides: 8, from: 0, high: 12.6, facade: { ...wall, storeys: 3, first, bays: 1, window: "sash", ground: "same" }, roof: "none" });
  kit.lathe(at, [[2.1, 12.5], [1.85, 13], [1.5, 14.1], [0.95, 15.1], [0.25, 15.6], [0.05, 15.8]], { sides: 12, skin: "roof/shingle" });
  kit.post(at, 15.6, 22, 0.12, "white");
  // The oriel on Pine under its own small gable.
  const u = -8.9, v = path[0][1];
  kit.box([u - 1.5, v - 0.9, first + 0.3], [u + 1.5, v, high - 0.6], "clapboard/" + paint, { under: true });
  for (const s of [-0.7, 0.7]) opening(kit, [u - 1.5, v - 0.9], [u + 1.5, v - 0.9], { x: 1.5 + s, y: first + 1.4, w: 0.85, h: 2.3, trim, bars: [1, 2] });
  kit.gable([u - 1.7, v - 1.1, u + 1.7, v + 2], high - 0.6, 1.5, { along: "v", over: 0.2, trim });
  kit.wall([u - 1.5, v - 0.9], [u + 1.5, v - 0.9], 0.02, { ...wall, bays: 0, storeys: 1 }, { from: high - 0.6, gable: 1.4 });
  kit.chimney([8, -9], high - 0.4, high + 1.8);
  kit.chimney([-9, 6], high - 0.4, high + 1.8);
});

// The brick blocks that went up round Third between 1893 and 1903. Their plans, storeys and
// light wells are those of the map of 1904 and 1905. What CY shows of them is measured in it: the
// tops, the openings of the walls that look north, the roofs and what stands on them. The fronts
// that look away from it follow the map alone, storeys and shops, and are otherwise plain.
//
//   walls    what kit.facade gets for each side, over the common dress
//   holes    side: [[from the left end, above the floor, wide, high, head], ...]
//   wells    [l, f, r, b] in the frame of the record, open to the sky
//   huts     [l, f, r, b, high, skin] on the roof
//   party    [l, f, r, b] walls that rise through the roof, with a white cap
const FRONT = { window: "lintel", ground: "shop" }, BLIND = { bays: 0 };
const BRICKS = {
  // Acme. Dark brick, with an arched pair and a square one on its Pike side near the alley.
  VY0001: { paint: "darkbrick", trim: "brick", roof: "tarroof/tar", walls: { front: { ...FRONT, bays: 10 }, left: { ground: "shop", bays: 0 }, right: BLIND, back: { bays: 9 } }, huts: [[7, 5, 11, 10, 0.5, "plain/tin"], [-6, -3, -3.6, 1.6, 0.6, "glass/slate"]],
    holes: { left: [[0.75, 6.8, 0.75, 3.2], [2.6, 6.75, 0.95, 2.1, "round"], [3.75, 6.75, 0.95, 2.1, "round"], [3.9, 3.8, 1.1, 2]], } },
  VY0002: { paint: "darkbrick", trim: "brick", roof: "tarroof/tar", walls: { front: { ...FRONT, bays: 5 }, back: { bays: 4 } }, huts: [[-2, 4, 1, 8, 0.6, "glass/slate"], [2, -8, 4, -5, 0.6, "glass/slate"]] },
  // A. W. Denny. Long light side, a white cap on the wall between its halves, two huts by it.
  VY0003: { paint: "buff", trim: "sandstone", roof: "tarroof/weathered", walls: { front: { ...FRONT, bays: 12, window: "lintelpair" }, back: { bays: 9 } }, wells: [[-16.6, -7.1, -13.5, 7.9], [-2.9, -7.6, 3.7, 6.6], [14.4, -7.6, 17, 9.1]], party: [[-0.1, -16, 0.3, 15.8]], huts: [[4.2, 0, 7, 4, 1.6, "boards/weathered"], [-13, 0.5, -10.4, 4, 1.5, "boards/weathered"], [8, -12, 11, -8, 0.7, "glass/slate"]] },
  VY0004: { paint: "brick", trim: "sandstone", roof: "tarroof/tar", walls: { front: { ...FRONT, bays: 6, window: "lintelpair" }, right: { ...FRONT, bays: 10, window: "lintelpair" }, back: { bays: 4 } }, huts: [[-4, -4, -1, 0, 1.6, "boards/weathered"], [2, 5, 5, 9, 0.7, "glass/slate"]] },
  // The Manhattan. Light side wall with narrow windows in pairs, white cornice on Third.
  VY0005: { paint: "buff", trim: "white", roof: "tarroof/weathered", walls: { front: { ...FRONT, bays: 6, window: "lintelpair" }, left: { bays: 9, window: "lintel" }, back: { bays: 4 } }, wells: [[-0.1, -6.5, 4, 10.8]], crown: true,
    holes: { right: [5.6, 7.7, 9.2, 13, 18.1, 19.4, 21.5, 26.4, 31].flatMap((x) => [[x, 11.1, 0.75, 1.9], [x, 7.4, 0.75, 1.9]]) } },
  VY0006: { paint: "brick", trim: "sandstone", roof: "tarroof/tar", walls: { front: { ...FRONT, bays: 5, window: "lintelpair" }, back: { bays: 5 }, right: BLIND, left: { bays: 4 } }, wells: [[-0.7, 0.6, 2.3, 8]], huts: [[-6, -4, -3, 0, 0.7, "glass/slate"]] },
  // The Sterling. A blind light wall to the north under a white cap.
  VY0007: { paint: "buff", trim: "white", roof: "tarroof/canvas", walls: { front: { ...FRONT, bays: 5, window: "lintelpair" }, back: { bays: 5 } }, wells: [[-2.2, -9.3, 2.9, 10.4]], crown: true },
  // Antlers Hotel. Light common brick to the north with a few openings, a white rear with flat piers.
  VY0008: { paint: "cream", trim: "white", roof: "tarroof/canvas", walls: { front: { ...FRONT, bays: 9 }, left: { ...FRONT, bays: 10, window: "lintelpair" }, back: { bays: 9, piers: true } }, wells: [[7.3, -11.3, 10.9, 11.8], [-7.5, -11.3, -3.4, 11.5]], crown: true, party: [[2.6, -17.8, 3, 18]],
    holes: { right: [[12.9, 6.3, 0.95, 2.1], [19.9, 6.3, 0.95, 2.1], [26.4, 6.3, 0.95, 2.1], [26.4, 3.3, 0.95, 2]] } },
  VY0009: { paint: "brick", trim: "sandstone", roof: "tarroof/tar", walls: { front: { ...FRONT, bays: 5, window: "lintelpair" }, back: { bays: 4 } }, wells: [[5, 1.1, 8, 7.2], [5.5, -10.2, 8, -0.7], [-8, 1.4, -5.2, 9.3], [-8, -6.6, -5.2, -0.7]] },
  VY0010: { paint: "brick", trim: "sandstone", roof: "tarroof/weathered", walls: { front: { ...FRONT, bays: 5 }, back: { bays: 5 } }, huts: [[-4, -2, 2, 4, 1.4, "glass/slate"]] },
  // Walker Building. White roof, light brick, round heads in the top floor of its north wall and
  // a court open to the south.
  VY0011: { paint: "cream", trim: "white", roof: "plain/canvas", walls: { front: { ...FRONT, bays: 8, window: "lintelpair" }, right: { ...FRONT, bays: 8, window: "lintelpair" }, back: { bays: 8 } }, wells: [[8, -4.4, 17, 2.8]], crown: true, huts: [[-14.2, -7, -11, -4.4, 2.2, "brick/buff"]],
    holes: { left: [[12.1, 8.6, 1.3, 2.3, "round"], [15.8, 8.6, 1.3, 2.3, "round"], [19.3, 8.7, 1.3, 2.3, "round"], [22.9, 8.8, 1.3, 2.3, "round"], [26.4, 8.9, 1.3, 2.3, "round"], [29.6, 8.9, 1.3, 2.3, "round"]] } },
  // The Arcade Building of 1903. Of its long front CY shows the upper part, dark, with piers.
  // The Burke Building of 1890, then the Plaza House, with the round oriel at the corner and a long
  // board on posts over the north edge of its roof.
  PK0648: { paint: "brick", trim: "sandstone", roof: "tarroof/tar", walls: { front: { ...FRONT, bays: 6, window: "roundpair" }, left: { ...FRONT, bays: 6, window: "roundpair" }, back: { bays: 4 } }, oriel: true, huts: [[2, 0, 5, 3, 1.4, "boards/weathered"]],
    signs: [{ side: "right", from: 0.4, to: 18.7, z: 12, high: 1.6, text: "PLAZA HOUSE. FURNISHED ROOMS", board: "black", ink: "white", posts: true }] },
  // The Abbott, whose board stands over its cornice on Pike near the corner of Third.
  UN0001: { paint: "brick", trim: "brick", roof: "tarroof/tar", walls: { front: { ...FRONT, bays: 15 }, right: { bays: 6, window: "lintel" }, back: { bays: 9 } }, huts: [[-13, -3, -9, 0, 1.2, "glass/slate"], [-3, -3, 1, 0, 1.2, "glass/slate"], [7, -3, 11, 0, 1.2, "glass/slate"]],
    signs: [{ side: "front", from: 30.4, to: 37.2, z: 12.4, high: 1.4, text: "ABBOTT", board: "black", ink: "white", posts: true }] },
  VY0012: { paint: "darkbrick", trim: "sandstone", roof: "tarroof/tar", walls: { front: { ...FRONT, bays: 22, window: "triple", piers: true }, right: { bays: 5 }, left: { bays: 5 }, back: { bays: 20 } }, crown: true, huts: [[-30, -2, -14, 4, 1.8, "glass/slate"], [10, -2, 26, 4, 1.8, "glass/slate"]] },
};
register("third-avenue-brick", (kit, r) => {
  const s = BRICKS[r.id], [w, d] = [r.size[0] / 2, r.size[1] / 2], high = r.wall, top = high + 1.15;
  const c = corners([-w, -d, w, d]), sides = ["front", "right", "back", "left"], on = "brick/" + s.paint;
  const dress = kit.facade({ on: "brick", paint: s.paint, trim: s.trim, storeys: r.storeys, first: high / r.storeys + 0.35, window: "brick", foot: "wall", lit: 0.3, bays: 0 });
  sides.forEach((side, i) => {
    const [a, b] = [c[i], c[(i + 1) % 4]], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    kit.wall(a, b, high, { ...dress, ...s.walls[side] }, { top: [[long, top], [0, top]] });
    for (const [x, y, wide, tall, head = "flat"] of s.holes?.[side] ?? []) opening(kit, a, b, { x, y, w: wide, h: tall, head, ring: 0.08, trim: s.trim, bars: [1, 2], sash: "white", lit: 0.2 });
  });
  // The roof, cut up along the edges of the wells, and the walls of these.
  const wells = s.wells ?? [], cuts = (i, e) => [...new Set([-e, e, ...wells.flatMap((q) => [q[i], q[i + 2]])])].filter((x) => Math.abs(x) <= e).sort((p, q) => p - q), us = cuts(0, w), vs = cuts(1, d);
  for (let j = 1; j < vs.length; j++) {
    let from = null;
    for (let i = 1; i <= us.length; i++) {
      const [x, y] = [(us[i - 1] + us[i]) / 2, (vs[j - 1] + vs[j]) / 2], open = i === us.length || wells.some((q) => x > q[0] && x < q[2] && y > q[1] && y < q[3]);
      if (open && from !== null) kit.flat([[from, vs[j - 1]], [us[i - 1], vs[j - 1]], [us[i - 1], vs[j]], [from, vs[j]]], high, s.roof), (from = null);
      if (!open && from === null) from = us[i - 1];
    }
  }
  const deep = Math.max(3.4, high - high / r.storeys - 0.6);
  for (const q of wells) {
    const p = corners(q);
    p.forEach((a, i) => kit.quad([...p[(i + 1) % 4], high - deep], [...a, high - deep], [...a, high + 0.5], [...p[(i + 1) % 4], high + 0.5], "corrugated/grey"));
    kit.flat(p, high - deep, "tarroof/tar");
    kit.fine(() => p.forEach((a, i) => kit.beam([...a, high + 0.5], [...p[(i + 1) % 4], high + 0.5], 0.2, 0.12, "plain/tin")));
  }
  // The back of the parapet and its cap.
  const inner = corners([-w + 0.35, -d + 0.35, w - 0.35, d - 0.35]), cap = "plain/" + (s.crown ? "white" : "granite");
  c.forEach((a, i) => {
    const j = (i + 1) % 4;
    kit.quad([...inner[j], high], [...inner[i], high], [...inner[i], top], [...inner[j], top], on);
    kit.quad([...a, top], [...c[j], top], [...inner[j], top], [...inner[i], top], cap);
  });
  for (const [l, f, e, b] of s.party ?? []) kit.box([l, f, high], [e, b, high + 0.75], on), kit.box([l - 0.06, f, high + 0.75], [e + 0.06, b, high + 0.85], "plain/white");
  for (const [l, f, e, b, tall, skin] of s.huts ?? []) kit.box([l, f, high], [e, b, high + tall], skin);
  const streets = sides.filter((x) => s.walls[x]?.ground === "shop");
  for (const x of streets) {
    const i = sides.indexOf(x);
    kit.cornice([c[i], c[(i + 1) % 4]], top - 1.25, { high: 1.1, out: s.crown ? 0.7 : 0.4, skin: s.crown ? s.trim : on, style: s.crown ? "bracket" : "corbel", closed: false, every: 1.1 });
    kit.cornice([c[i], c[(i + 1) % 4]], high / r.storeys + 0.1, { high: 0.45, out: 0.3, skin: s.trim, style: "plain", closed: false });
  }
  for (const q of s.signs ?? []) {
    const i = sides.indexOf(q.side), at = kit.onWall(c[i], c[(i + 1) % 4]), a = at(q.from, 0, 0).slice(0, 2), b = at(q.to, 0, 0).slice(0, 2), p = kit.onWall(a, b, q.z);
    kit.quad(p(0, 0, 0.14), p(q.to - q.from, 0, 0.14), p(q.to - q.from, q.high, 0.14), p(0, q.high, 0.14), "plain/" + q.board);
    kit.quad(p(q.to - q.from, 0, 0.02), p(0, 0, 0.02), p(0, q.high, 0.02), p(q.to - q.from, q.high, 0.02), "boards/weathered");
    kit.letters(q.text, a, b, q.z + q.high * 0.13, q.high * 0.76, { font: 1, ink: q.ink, board: q.board, out: 0.17 });
    for (const [x0, x1, y0, y1] of [[0, q.to - q.from, 0, 0.12], [0, q.to - q.from, q.high - 0.12, q.high], [0, 0.12, 0, q.high], [q.to - q.from - 0.12, q.to - q.from, 0, q.high]]) kit.bar(p, x0, x1, y0, y1, 0.2, "plain/white");
    for (let x = 0.3; x < q.to - q.from; x += 2.4) kit.beam(p(x, high - q.z, -0.05), p(x, q.high * 0.8, -0.05), 0.1, 0.1, "plain/weathered"), kit.beam(p(x, high - q.z, -1.6), p(x, q.high * 0.7, -0.05), 0.08, 0.08, "plain/weathered");
  }
  if (s.oriel) kit.turret({ at: [-w + 0.2, -d + 0.2], wide: 2.8, sides: 16, from: high / r.storeys + 0.7, high: top - high / r.storeys - 0.4, facade: { ...dress, on: "plain", paint: s.trim, storeys: 2, first: high / r.storeys, bays: 1, window: "sash" }, roof: "cone", rise: 2.6, trim: s.trim });
  for (const [u, v] of [[w - 0.7, d * 0.45], [-w + 0.7, d * 0.6]]) kit.chimney([u, v], high, top + 1.1, { wide: 0.65, deep: 0.95 });
});

// Engine House No. 2 as CY shows it from behind: a long gable roof now runs north from the hip of
// 1890, with a wide dormer over the wall on Third. Measured are the ridge, 9.9 m above the floor,
// the eave at 5.9, the north end and its openings, and the tower. The front is that of 1890.
register("engine-house-2-1903", (kit) => {
  const l = -6, r = 6.1, f = -13.2, b = 13.2, eave = 5.9, ridge = 9.9, m = 0.1, paint = "tan", trim = "cream", o = 0.55, rf = "roof/shingle";
  const wall = kit.facade({ on: "clapboard", paint, trim, storeys: 2, first: 3.3, window: "sash", foot: "boards", lit: 0.25, corners: true, bays: 0 });
  const [p, q, s, t] = corners([l, f, r, b]);
  kit.wall(p, q, eave, wall);
  kit.wall(q, s, eave, { ...wall, bays: 6 });
  kit.wall(s, t, eave, wall, { gable: ridge - eave - 0.2 });
  kit.wall(t, p, eave, { ...wall, bays: 7 });
  // The hip in front and the gable behind.
  const low = eave - (o * (ridge - eave)) / 6, at = f + 4.6, c = [[l - o, f - o, low], [r + o, f - o, low], [r + o, b + o, low], [l - o, b + o, low]], a = [m, at, ridge], e = [m, b + o, ridge];
  kit.plane([c[0], c[1], a], rf); kit.plane([c[1], c[2], e, a], rf); kit.plane([c[3], c[0], a, e], rf);
  kit.eaves([c[3], c[0], c[1], c[2]].map((x) => x.slice(0, 2)), low, { trim, over: o, closed: false });
  kit.fine(() => { for (const x of [c[3], c[2]]) kit.beam([x[0], x[1], x[2] - 0.12], [e[0], e[1], e[2] - 0.12], 0.12, 0.3, "plain/" + trim, { ends: false }); });
  // North end, seen from left to right: the wall falls off with the ground.
  opening(kit, s, t, { x: 6.55, y: 6.5, w: 0.85, h: 1.85, trim, bars: [1, 2], lit: 0.2 });
  opening(kit, s, t, { x: 5.5, y: 3.2, w: 1.0, h: 1.75, trim, bars: [1, 2], lit: 0.2 });
  opening(kit, s, t, { x: 10.8, y: 3.1, w: 0.95, h: 1.75, trim, bars: [1, 2], lit: 0.2 });
  // The dormer on Third: windows in a row under a roof that leaves the slope low.
  const d = [-1, 6.6], front = l - 0.05, back = l + 3.7, top = eave + 0.9;
  kit.wall([front, d[1]], [front, d[0]], 2.6, { ...wall, storeys: 1, first: 0, corners: true, bays: 4 }, { from: eave - 1.7, foot: 0 });
  for (const v of d) kit.plane(v > 0 ? [[back, v, top + 1.35], [front, v, top], [front, v, eave - 0.5]] : [[front, v, eave - 0.5], [front, v, top], [back, v, top + 1.35]], "clapboard/" + paint);
  kit.quad([front - 0.4, d[1] + 0.3, top - 0.1], [front - 0.4, d[0] - 0.3, top - 0.1], [back + 0.4, d[0] - 0.3, top + 1.5], [back + 0.4, d[1] + 0.3, top + 1.5], rf);
  kit.quad([front - 0.4, d[0] - 0.3, top - 0.12], [front - 0.4, d[1] + 0.3, top - 0.12], [back + 0.4, d[1] + 0.3, top + 1.4], [back + 0.4, d[0] - 0.3, top + 1.4], "plain/" + trim);
  // The front of 1890: two doors for the engines and the open arches over them.
  const x = kit.onWall(p, q);
  for (const w of [4.7, 9.3]) kit.bar(x, w - 1.55, w + 1.55, -0.2, 3.1, 0.05, "plain/maroon"), kit.fine(() => kit.arch(p, q, { at: w, foot: -0.2, wide: 3.1, high: 3.3, thick: 0.28, out: 0.12, skin: "plain/" + trim, sides: 10, head: 0.2 }));
  for (const w of [4.2, 7, 9.8]) opening(kit, p, q, { x: w, y: 3.75, w: 1.9, h: 1.45, head: "round", trim, bars: [1, 1], lit: 0 });
  // The hose tower, white in the sun, with its open lantern under a cone and the pole.
  const h = [-5.7, -12.7];
  kit.turret({ at: h, wide: 2.5, sides: 16, from: 0, high: 8.3, facade: { ...wall, on: "shingles", paint: "white", bays: 0, corners: false }, roof: "none" });
  for (let i = 0; i < 8; i++) kit.post([h[0] + 1.1 * Math.cos((i * Math.PI) / 4), h[1] + 1.1 * Math.sin((i * Math.PI) / 4)], 8.3, 9.8, 0.34, "white");
  kit.cylinder(h, 8.2, 8.3, 1.25, 1.25, { sides: 16, skin: "plain/black", cap: true });
  kit.spire(h, 1.25, 9.8, 1.75, { sides: 16, over: 0.4, bell: 0, trim, finial: 0 });
  kit.post(h, 11.4, 15.6, 0.09, "white");
  kit.box([-2.2, -5.2, 8], [-1.5, -4.2, 8.9], "plain/tin");
});

// The white cottage behind the engine house. Its north side, the west gable and the roof are
// measured, the rest is a guess.
register("third-avenue-cottage", (kit, rec) => {
  const [w, d] = [rec.size[0] / 2, rec.size[1] / 2], high = rec.wall, rise = rec.rise, trim = "white", c = corners([-w, -d, w, d]);
  const wall = kit.facade({ on: "clapboard", paint: "white", trim, storeys: 1, first: 0, window: "sash", foot: "boards", lit: 0.3, corners: true, bays: 0 });
  kit.wall(c[0], c[1], high, { ...wall, bays: 4 });
  kit.wall(c[1], c[2], high, { ...wall, bays: 1 }, { gable: rise });
  kit.wall(c[2], c[3], high, wall);
  kit.wall(c[3], c[0], high, wall, { gable: rise });
  kit.gable([-w, -d, w, d], high, rise, { along: "u", over: 0.55, ends: [0.55, 0.55], trim });
  for (const x of [1.4, 3.65]) opening(kit, c[2], c[3], { x, y: 0.35, w: 0.75, h: 1.85, trim, bars: [1, 2], lit: 0.3 });
  opening(kit, c[3], c[0], { x: 1.3, y: 0.1, w: 0.95, h: 2.3, trim, bars: [1, 2], lit: 0.2, sill: false });
  for (const x of [3, 5.6]) opening(kit, c[3], c[0], { x, y: 0.4, w: 0.85, h: 2.1, trim, bars: [1, 2], lit: 0.2 });
  // The lean-to at its east end.
  const s = [w, -1.2, w + 6.2, d + 0.2];
  kit.solid(...s);
  corners(s).forEach((p, i, l) => i < 3 && kit.wall(p, l[(i + 1) % 4], 0.9, { ...wall, on: "boards", paint: "weathered", corners: false }, i === 0 ? { top: [[6.2, 2.5], [0, 2.5]] } : i === 1 ? { top: [[Math.hypot(0, s[3] - s[1]), 0.9], [0, 2.5]] } : {}));
  kit.lean(s, 0.9, 2.5, { up: "front", over: 0.3, trim: "weathered" });
});

// The white house on the bank above Pine. Its north side has one window with small panes and two low
// ones behind the bank.
register("third-avenue-bank-house", (kit, rec) => {
  const [w, d] = [rec.size[0] / 2, rec.size[1] / 2], high = rec.wall, trim = "white", c = corners([-w, -d, w, d]);
  const wall = kit.facade({ on: "clapboard", paint: "white", trim, storeys: 2, first: 3.3, window: "sash", foot: "boards", lit: 0.3, corners: true, bays: 0 });
  c.forEach((p, i) => kit.wall(p, c[(i + 1) % 4], high, { ...wall, bays: [3, 0, 3, 3][i] }));
  kit.hip([-w, -d, w, d], high, rec.rise, { over: 0.5, trim });
  opening(kit, c[1], c[2], { x: 5, y: 3.75, w: 0.95, h: 2.45, trim, bars: [2, 4], lit: 0.2 });
  opening(kit, c[1], c[2], { x: 5, y: 0.75, w: 0.9, h: 1.5, trim, bars: [2, 2], lit: 0 });
  opening(kit, c[1], c[2], { x: 10, y: 1.2, w: 1, h: 0.8, trim, bars: [2, 1], lit: 0 });
  kit.fine(() => kit.gable([-1, -0.9, 1, 1.4], high + rec.rise - 1.3, 1, { along: "v", over: 0.15, trim }));
  // The porch toward Third.
  kit.box([-3.4, -d - 1.7, -0.25], [1.6, -d, 0], "deck/plank");
  kit.solid(-3.4, -d - 1.7, 1.6, -d);
  kit.lean([-3.4, -d - 1.8, 1.6, -d], 2.7, 3.3, { up: "back", trim });
  for (const u of [-3.2, -0.9, 1.4]) kit.post([u, -d - 1.55], 0, 2.7, 0.14, trim);
  kit.chimney([1.9, 1.4], high + 0.8, high + rec.rise + 0.7);
});

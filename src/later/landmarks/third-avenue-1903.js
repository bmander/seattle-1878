// What photograph CY of 1903 shows and the map of 1893, the last of the whole town, has not.
//
//   new-post-station   the steam plant between Western and Post, 1902. Its plan is that of the
//                      map of 1908. The front follows photographs of 1906 and about 1910 in a
//                      report to the Pioneer Square board of August 2022, which also has the
//                      heights: 178 feet for the stack, 95 for the wall on Western and 82 for
//                      that on Post. CY itself gives the stack its place, the width of its
//                      foot, 6.9 m, and of its shaft, 4.4 m.
//   lumber-exchange    Second and Seneca, 1903. The north side and the cornice are from CY.
//   third-avenue-row   the saloon, the lodgings and the low front south of Pike on Fourth.
//   hotel-federal      Third and Pine. The upper floor on Pine, dark timber and light panels, the
//                      oriel, the turret and the roof are measured in CY. The rest of both streets
//                      follows two photographs of about 1903, MOHAI 1972.5346.28 and UW SEA1176.
//   third-avenue-germania the hall of the German clubs at Second and Seneca, see below.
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
  // u runs west along Pine, v south along Third. The corner is cut off.
  const [l, f, r, b] = [-16.5, -17.7, 16.5, 17.7], cut = 1.9, high = 11.2, belt = 5.15, dark = "plain/brown", light = "clapboard/cream";
  const path = [[l + cut, f], [r, f], [r, -0.3], [-1.5, -0.3], [-1.5, b], [l, b], [l, f + cut]];
  const wall = kit.facade({ on: "clapboard", paint: "cream", trim: "brown", storeys: 2, first: belt, window: "sash", foot: "boards", lit: 0.35, bays: 0 });
  const looks = [{}, {}, { bays: 4 }, { bays: 4 }, { bays: 3 }, {}, {}];
  path.forEach((p, i) => kit.wall(p, path[(i + 1) % 7], high, { ...wall, ...looks[i] }));
  kit.flat(path, high - 0.05, "tinroof/tin");
  const hole = (p, q, x, y, h, w = 0.72, bars = [1, 2]) => opening(kit, p, q, { x, y, w, h, trim: "brown", ring: 0.1, bars, sash: "brown", lit: 0.35 });
  const pair = (p, q, x, y, h, bars, e = 0.46) => (hole(p, q, x - e, y, h, 0.72, bars), hole(p, q, x + e, y, h, 0.72, bars));
  // Belts, brackets and the skirt of shingles below the edge of the roof.
  const dress = (p, long) => {
    kit.quad(p(0, 10.35, 0.75), p(long, 10.35, 0.75), p(long, high, 0), p(0, high, 0), "roof/shingle");
    kit.quad(p(long, 10.35, 0.75), p(0, 10.35, 0.75), p(0, 10.3, 0), p(long, 10.3, 0), dark);
    kit.fine(() => {
      for (const [y0, y1, out, skin] of [[10.05, 10.35, 0.3, dark], [9.55, 9.68, 0.28, "plain/white"], [9.2, 9.33, 0.28, "plain/white"], [9.33, 9.55, 0.1, dark], [6, 6.16, 0.12, dark], [belt - 0.2, belt, 0.2, dark], [0.75, 0.95, 0.14, dark]]) kit.bar(p, 0, long, y0, y1, out, skin);
      for (let x = 0.4; x < long; x += 1.15) kit.bar(p, x - 0.12, x + 0.12, 9.68, 10.1, 0.5, dark);
    });
  };
  // Bays of two floors that rise through the skirt under gables of their own. Pairs of windows between.
  const deep = 0.9, half = 1.3, out = deep + 0.35;
  const street = (a, c, bays, pairs) => {
    const p = kit.onWall(a, c), long = Math.hypot(c[0] - a[0], c[1] - a[1]);
    dress(p, long);
    for (const x of pairs) pair(a, c, x, 1.35, 3, [1, 3]), pair(a, c, x, 6.2, 2.95, [1, 2]);
    for (const x of bays) {
      const [g, h] = [x - half, x + half], at = (k, o) => p(k, 0, o).slice(0, 2), sides = [[at(g, 0), at(g, deep)], [at(g, deep), at(h, deep)], [at(h, deep), at(h, 0)]];
      sides.forEach(([m, n], i) => {
        const w = kit.onWall(m, n), wide = i === 1 ? 2 * half : deep;
        kit.quad(w(0, 0.6, 0), w(wide, 0.6, 0), w(wide, 10.35, 0), w(0, 10.35, 0), light);
        if (i === 1) pair(m, n, half, 1.35, 3, [1, 3], 0.5), pair(m, n, half, 6.2, 2.95, [1, 2], 0.5);
        else hole(m, n, deep / 2, 1.35, 3, 0.42, [1, 3]), hole(m, n, deep / 2, 6.2, 2.95, 0.42);
        kit.fine(() => {
          for (const [y0, y1, o] of [[0.6, 0.95, 0.1], [belt - 0.2, belt, 0.14], [6, 6.16, 0.1], [9.33, 9.6, 0.1], [10, 10.35, 0.25]]) kit.bar(w, 0, wide, y0, y1, o, dark);
          if (i === 1) for (const e of [0.12, 2 * half - 0.12]) kit.bar(w, e - 0.12, e + 0.12, 0.95, 10, 0.08, dark);
        });
      });
      kit.quad(p(g, 0.6, 0), p(h, 0.6, 0), p(h, 0.6, deep), p(g, 0.6, deep), dark);
      // The gable: its face, a dark arch in it, and two slopes back to the roof.
      const e = half + 0.3, y = 10.35, peak = y + 1.75;
      kit.plane([p(x - e, y, deep), p(x + e, y, deep), p(x, peak, deep)], "plain/cream");
      kit.plane([p(x - e, y, out), p(x, peak, out), p(x, peak, -2.2), p(x - e, y, -2.2)].reverse(), "roof/shingle");
      kit.plane([p(x + e, y, -2.2), p(x, peak, -2.2), p(x, peak, out), p(x + e, y, out)].reverse(), "roof/shingle");
      kit.fine(() => {
        for (const k of [-1, 1]) kit.beam(p(x + k * e, y, out), p(x, peak, out), 0.12, 0.24, dark, { ends: false });
        kit.bar(p, x - e, x + e, y - 0.12, y + 0.08, out, dark);
        opening(kit, at(x - e, deep), at(x + e, deep), { x: e, y: y + 0.3, w: 0.9, h: 0.75, head: "round", trim: "brown", ring: 0.08, bars: [1, 1], lit: 0 });
      });
    }
  };
  const from = ([l0, long], xs) => xs.map((x) => long - x + l0);
  street(path[0], path[1], [7, 16.3, 25.7].map((x) => x - cut), [2.9, 9.7, 12, 19, 21.3, 30].map((x) => x - cut));
  street(path[5], path[6], from([0, 35.4], [8.9, 19.9, 33]), from([0, 35.4], [3, 5.6, 12.4, 15.6, 22.7, 25.2, 29.3]));
  // Shops in the basement, where Third falls away to the south.
  const third = kit.onWall(path[5], path[6]);
  kit.fine(() => { for (const x of [1.6, 5, 8.4, 11.8]) kit.bar(third, x - 1.3, x + 1.3, -2.4, 0.2, 0.05, "glass/slate"), kit.bar(third, x + 1.6, x + 1.8, -2.4, 0.6, 0.12, dark); });
  // The cut corner, with a small pediment over the parlour window.
  const [g, h] = [path[6], path[0]], face = kit.onWall(g, h), wide = Math.hypot(cut, cut);
  dress(face, wide);
  pair(g, h, wide / 2, 1.35, 3.1, [1, 3]);
  pair(g, h, wide / 2, 6.2, 2.95, [1, 2]);
  kit.plane([face(0.1, belt, 0.22), face(wide - 0.1, belt, 0.22), face(wide / 2, belt + 0.85, 0.22)], "plain/cream");
  kit.fine(() => {
    for (const k of [0.1, wide - 0.1]) kit.beam(face(k, belt, 0.25), face(wide / 2, belt + 0.85, 0.25), 0.14, 0.14, dark, { ends: false });
    for (const x of [0.22, wide - 0.22]) kit.bar(face, x - 0.2, x + 0.2, 6.16, 9.33, 0.14, dark);
  });
  // Over it a square turret with two shutters to each side, under a flared bell of shingles.
  const mid = [l + cut / 2 + 0.75, f + cut / 2 + 0.75], ring = (q) => [[0, -q], [q, 0], [0, q], [-q, 0]].map(([x, y]) => [mid[0] + x, mid[1] + y]), base = ring(1.95), top = 13.1;
  base.forEach((m, i) => {
    const n = base[(i + 1) % 4], w = Math.hypot(n[0] - m[0], n[1] - m[1]), q = kit.onWall(m, n);
    kit.quad(q(0, 10.4, 0), q(w, 10.4, 0), q(w, top, 0), q(0, top, 0), "clapboard/cream");
    kit.fine(() => {
      for (const x of [w / 2 - 0.5, w / 2 + 0.5]) kit.bar(q, x - 0.28, x + 0.28, 11.95, 12.6, 0.03, "plain/black");
      kit.bar(q, 0, w, top - 0.25, top, 0.12, dark);
    });
  });
  const bell = [[2.75, 12.95], [2.25, 13.35], [1.75, 14.1], [1.45, 14.9], [0.95, 15.7], [0.05, 16.4]];
  kit.plane(ring(bell[0][0]).map((q) => [...q, bell[0][1]]).reverse(), dark);
  for (let k = 1; k < bell.length; k++) {
    const [low, up] = [bell[k - 1], bell[k]].map(([q, z]) => ring(q).map((c) => [...c, z]));
    for (let i = 0; i < 4; i++) kit.quad(low[i], low[(i + 1) % 4], up[(i + 1) % 4], up[i], "roof/shingle");
  }
  kit.post(mid, 16.2, 20.5, 0.12, "white");
  // What stands on the roof: a stack, skylights with raised lids and hatches.
  for (const [l, f, r, b, tall, skin] of [[-10.2, 8.4, -8.4, 10, 0.8, "plain/tin"], [-9.8, 3.5, -7.5, 4.7, 0.45, "glass/slate"], [-9.9, -13.6, -8.3, -12, 0.9, "boards/weathered"], [-5.8, -5.2, -4.6, -4.2, 1.3, "brick/brick"], [-9, 0.4, -8.2, 1.1, 0.9, "plain/tin"]]) kit.box([l, f, high - 0.05], [r, b, high + tall], skin);
  kit.lean([-9.8, 3.3, -7.4, 4.9], high + 0.4, high + 0.85, { up: "back", over: 0.1, trim: "weathered" });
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
// Three lights in the width of a shop, the middle one the widest.
const WIDE = (xs) => xs.flatMap((x) => [[x - 2.2, 6.1, 1.2, 2.9], [x, 6.1, 2.6, 2.9], [x + 2.2, 6.1, 1.2, 2.9]]);
const BRICKS = {
  // Acme. Dark brick, with an arched pair and a square one on its Pike side near the alley. Toward the
  // corner wide windows between dark posts fill the upper floor, in a photograph of 1903 to 1905 (UW SEA0762).
  VY0001: { paint: "darkbrick", trim: "brick", roof: "tarroof/tar", walls: { front: { ...FRONT, bays: 0 }, left: { ground: "shop", bays: 0 }, right: BLIND, back: { bays: 9 } }, crown: true, huts: [[7, 5, 11, 10, 0.5, "plain/tin"], [-6, -3, -3.6, 1.6, 0.6, "glass/slate"]],
    holes: { left: [[0.75, 6.8, 0.75, 3.2], [2.6, 6.75, 0.95, 2.1, "round"], [3.75, 6.75, 0.95, 2.1, "round"], [3.9, 3.8, 1.1, 2], ...WIDE([14.8, 22, 29.2])], front: WIDE([3.6, 10.8, 18, 25.3, 32.5]) } },
  VY0002: { paint: "darkbrick", trim: "brick", roof: "tarroof/tar", walls: { front: { ...FRONT, bays: 5 }, back: { bays: 4 } }, huts: [[-2, 4, 1, 8, 0.6, "glass/slate"], [2, -8, 4, -5, 0.6, "glass/slate"]] },
  // A. W. Denny. Long light side, a white cap on the wall between its halves, two huts by it.
  VY0003: { paint: "buff", trim: "sandstone", roof: "tarroof/weathered", walls: { front: { ...FRONT, bays: 12, window: "lintelpair" }, back: { bays: 9 } }, wells: [[-16.6, -7.1, -13.5, 7.9], [-2.9, -7.6, 3.7, 6.6], [14.4, -7.6, 17, 9.1]], party: [[-0.1, -16, 0.3, 15.8]], huts: [[4.2, 0, 7, 4, 1.6, "boards/weathered"], [-13, 0.5, -10.4, 4, 1.5, "boards/weathered"], [8, -12, 11, -8, 0.7, "glass/slate"]] },
  // The Times stood on the corner of Union. Light brick like its neighbour, by a photograph of about 1903, MOHAI 1972.5346.17.
  VY0004: { paint: "buff", trim: "buff", roof: "tarroof/tar", walls: { front: { ...FRONT, bays: 6, window: "lintelpair" }, right: { ...FRONT, bays: 10, window: "lintelpair" }, back: { bays: 4 } }, huts: [[-4, -4, -1, 0, 1.6, "boards/weathered"], [2, 5, 5, 9, 0.7, "glass/slate"]] },
  // The Manhattan. Light side wall with narrow windows in pairs, white cornice on Third.
  VY0005: { paint: "buff", trim: "white", roof: "tarroof/weathered", walls: { front: { ...FRONT, bays: 6, window: "lintelpair" }, left: { bays: 9, window: "lintel" }, back: { bays: 4 } }, wells: [[-0.1, -6.5, 4, 10.8]], crown: true,
    holes: { right: [5.6, 7.7, 9.2, 13, 18.1, 19.4, 21.5, 26.4, 31].flatMap((x) => [[x, 11.1, 0.75, 1.9], [x, 7.4, 0.75, 1.9]]) } },
  VY0006: { paint: "brick", trim: "sandstone", roof: "tarroof/tar", walls: { front: { ...FRONT, bays: 5, window: "lintelpair" }, back: { bays: 5 }, right: BLIND, left: { bays: 4 } }, wells: [[-0.7, 0.6, 2.3, 8]], huts: [[-6, -4, -3, 0, 0.7, "glass/slate"]] },
  // The Sterling. A blind light wall to the north under a white cap. Its front, with single windows under stone
  // lintels and a balustrade, is that of a photograph of about 1906, MOHAI 1972.5346.15.
  VY0007: { paint: "buff", trim: "white", roof: "tarroof/canvas", walls: { front: { ...FRONT, bays: 5, window: "lintel" }, back: { bays: 5 } }, wells: [[-2.2, -9.3, 2.9, 10.4]], crown: true },
  // Antlers Hotel. Light common brick to the north with a few openings, a white rear with flat piers.
  VY0008: { paint: "cream", trim: "white", roof: "tarroof/canvas", walls: { front: { ...FRONT, bays: 9 }, left: { ...FRONT, bays: 10, window: "lintelpair" }, back: { bays: 9, piers: true } }, wells: [[7.3, -11.3, 10.9, 11.8], [-7.5, -11.3, -3.4, 11.5]], crown: true, party: [[2.6, -17.8, 3, 18]],
    holes: { right: [[12.9, 6.3, 0.95, 2.1], [19.9, 6.3, 0.95, 2.1], [26.4, 6.3, 0.95, 2.1], [26.4, 3.3, 0.95, 2]] } },
  VY0009: { paint: "brick", trim: "sandstone", roof: "tarroof/tar", walls: { front: { ...FRONT, bays: 5, window: "lintelpair" }, back: { bays: 4 } }, wells: [[5, 1.1, 8, 7.2], [5.5, -10.2, 8, -0.7], [-8, 1.4, -5.2, 9.3], [-8, -6.6, -5.2, -0.7]] },
  VY0010: { paint: "brick", trim: "sandstone", roof: "tarroof/weathered", walls: { front: { ...FRONT, bays: 5 }, back: { bays: 5 } }, huts: [[-4, -2, 2, 4, 1.4, "glass/slate"]] },
  // Walker Building. White roof, light brick, round heads in the top floor of its north wall and
  // a court open to the south.
  VY0011: { paint: "cream", trim: "white", roof: "plain/canvas", walls: { front: { ...FRONT, bays: 8, window: "lintelpair" }, right: { ...FRONT, bays: 8, window: "lintelpair" }, back: { bays: 8 } }, wells: [[8, -4.4, 17, 2.8]], crown: true, huts: [[-14.2, -7, -11, -4.4, 2.2, "brick/buff"]],
    holes: { left: [[12.1, 8.6, 1.3, 2.3, "round"], [15.8, 8.6, 1.3, 2.3, "round"], [19.3, 8.7, 1.3, 2.3, "round"], [22.9, 8.8, 1.3, 2.3, "round"], [26.4, 8.9, 1.3, 2.3, "round"], [29.6, 8.9, 1.3, 2.3, "round"]] } },
  // The Burke Building of 1890, then the Plaza House, with threes of windows between piers, round heads on top,
  // in a photograph of about 1903, MOHAI 1972.5346.4, and with the round oriel at the corner and a long
  // board on posts over the north edge of its roof.
  PK0648: { paint: "brick", trim: "sandstone", roof: "tarroof/tar", walls: { front: { ...FRONT, bays: 3, window: "triple", top: "roundtriple" }, left: { ...FRONT, bays: 3, window: "triple", top: "roundtriple" }, back: { bays: 4 } }, oriel: true, crown: true, huts: [[2, 0, 5, 3, 1.4, "boards/weathered"]],
    signs: [{ side: "right", from: 0.4, to: 18.7, z: 12, high: 1.6, text: "PLAZA HOUSE. FURNISHED ROOMS", board: "black", ink: "white", posts: true }] },
  // The Abbott, whose board stands over its cornice on Pike near the corner of Third.
  UN0001: { paint: "brick", trim: "brick", roof: "tarroof/tar", walls: { front: { ...FRONT, bays: 15 }, right: { bays: 6, window: "lintel" }, back: { bays: 9 } }, huts: [[-13, -3, -9, 0, 1.2, "glass/slate"], [-3, -3, 1, 0, 1.2, "glass/slate"], [7, -3, 11, 0, 1.2, "glass/slate"]],
    chimneys: [[5, 8]], signs: [{ side: "front", from: 30.4, to: 37.2, z: 12.4, high: 1.4, text: "ABBOTT", apart: true, board: "black", ink: "white" }] },
  // The Lincoln Hotel, seven floors with light wells and a garden on the roof by the map. CY has its north and west sides.
  VY0020: { paint: "tan", trim: "white", roof: "tarroof/tar", walls: { front: { bays: 9, window: "lintelpair" }, right: { bays: 9, window: "lintelpair" }, back: { bays: 4 }, left: { bays: 9 } }, crown: true, wells: [[-12.9, -13.7, -8, -7.5], [9, -4.9, 13.4, -0.4], [9, -14.5, 13.4, -10]], huts: [[-3.6, -9, 3.6, 9.5, 2.4, "glass/slate"]] },
  // Rooms over shops below Seneca. CY has its plain light north wall, and the map a tiled front.
  VY0027: { paint: "tan", trim: "white", roof: "tarroof/tar", walls: { front: { ...FRONT, bays: 6, window: "lintelpair" }, back: { bays: 6 } }, huts: [[-1.5, -6, 1.5, 13, 0.8, "glass/slate"]] },
  // The Arcade Building of 1903. Of its long front CY shows the upper part, dark, with piers.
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
    if (q.apart) [...q.text].forEach((c, i, l) => {
      const at = (n) => p(0.25 + ((q.to - q.from - 0.5) * n) / l.length, 0, 0).slice(0, 2);
      kit.letters(c, at(i), at(i + 1), q.z + q.high * 0.08, q.high * 0.86, { font: 1, ink: q.ink, board: q.board, out: 0.17, fill: 1 });
    });
    else kit.letters(q.text, a, b, q.z + q.high * 0.13, q.high * 0.76, { font: 1, ink: q.ink, board: q.board, out: 0.17 });
    for (const [x0, x1, y0, y1] of [[0, q.to - q.from, 0, 0.12], [0, q.to - q.from, q.high - 0.12, q.high], [0, 0.12, 0, q.high], [q.to - q.from - 0.12, q.to - q.from, 0, q.high]]) kit.bar(p, x0, x1, y0, y1, 0.2, "plain/white");
    for (let x = 0.3; x < q.to - q.from; x += 2.4) kit.beam(p(x, high - q.z, -0.05), p(x, q.high * 0.8, -0.05), 0.1, 0.1, "plain/weathered"), kit.beam(p(x, high - q.z, -1.6), p(x, q.high * 0.7, -0.05), 0.08, 0.08, "plain/weathered");
  }
  if (s.oriel) kit.turret({ at: [-w + 0.2, -d + 0.2], wide: 2.8, sides: 16, from: high / r.storeys + 0.7, high: top - high / r.storeys - 0.4, facade: { ...dress, on: "plain", paint: s.trim, storeys: 2, first: high / r.storeys, bays: 1, window: "sash" }, roof: "cone", rise: 2.6, trim: s.trim });
  for (const [u, v] of s.chimneys ?? [[w - 0.7, d * 0.45], [-w + 0.7, d * 0.6]]) kit.chimney([u, v], high, top + 1.1, { wide: 0.65, deep: 0.95 });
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
  const d = [-1, 9.6], front = l - 0.05, back = m - 0.9, top = eave + 1.9;
  kit.wall([front, d[1]], [front, d[0]], 3.6, { ...wall, storeys: 1, first: 0, corners: true, bays: 4 }, { from: eave - 1.7, foot: 0 });
  for (const v of d) kit.plane(v > 0 ? [[back, v, top + 1.45], [front, v, top], [front, v, eave - 0.5]] : [[front, v, eave - 0.5], [front, v, top], [back, v, top + 1.45]], "clapboard/" + paint);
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
// The white wooden row on Fourth south of Pike: walls to the flat top, with the windows of CY.
const ROW = {
  UN0836: { holes: { front: [[2.15, 2.9, 0.8, 1.85], [3.75, 2.9, 0.75, 1.85]], right: [[2.2, 3, 0.9, 2.1], [8.5, 3, 0.8, 1.8], [11.2, 3, 0.8, 1.9]] }, shop: 2.35 },
  UN0050: { holes: { front: [[2.45, 2.75, 0.85, 1.95], [7.2, 2.6, 0.85, 2.1], [0.7, 0.4, 0.8, 1.7], [2.3, 0.5, 0.8, 1.8]] }, step: [2.9, 6.1, 0.85] },
  UN0837: { low: true },
};
register("third-avenue-row", (kit, r) => {
  const s = ROW[r.id], [w, d] = [r.size[0] / 2, r.size[1] / 2], high = r.wall, trim = "white", c = corners([-w, -d, w, d]);
  const wall = kit.facade({ on: "clapboard", paint: r.paint, trim, storeys: 2, first: high / 2, window: "sash", foot: "boards", lit: 0.3, bays: 0, corners: true });
  if (s.low) {
    // Open below a wide white fascia, with a roof that rises to the middle of the lot.
    ["front", "right", "back", "left"].forEach((side, i) => i && kit.wall(c[i], c[(i + 1) % 4], high, { ...wall, storeys: 1, on: "boards", paint: "weathered" }));
    kit.wall([c[0][0], c[0][1] + 0.9], [c[1][0], c[1][1] + 0.9], high, { ...wall, storeys: 1, on: "boards", paint: "brown" });
    kit.gable([-w, -d, w, d], high, 1.5, { along: "u", over: 0.3, trim, ends: [0.1, 0.1] });
    for (const x of [-w, w]) kit.quad(...(x < 0 ? [[x, d, high], [x, -d, high], [x, 0, high + 1.5], [x, 0, high + 1.5]] : [[x, -d, high], [x, d, high], [x, 0, high + 1.5], [x, 0, high + 1.5]]), "boards/weathered");
    kit.box([-w, -d - 0.05, high - 0.85], [w, -d + 0.1, high], "plain/white", { under: true });
    for (let x = -w + 0.12; x <= w; x += (2 * w - 0.24) / 5) kit.beam([x, -d + 0.05, 0], [x, -d + 0.05, high - 0.8], 0.18, 0.18, "plain/white");
    return;
  }
  ["front", "right", "back", "left"].forEach((side, i) => {
    const [a, b] = [c[i], c[(i + 1) % 4]], shop = side === "front" && s.shop;
    kit.wall(a, b, high, shop ? { ...wall, ground: "shop", first: s.shop } : wall);
    for (const [x, y, wide, tall] of s.holes[side] ?? []) opening(kit, a, b, { x, y, w: wide, h: tall, trim, bars: [1, 2], lit: 0.3 });
  });
  kit.flat(c, high - 0.45, "tarroof/tar");
  c.forEach((a, i) => kit.quad([...c[(i + 1) % 4], high - 0.45], [...a, high - 0.45], [...a, high], [...c[(i + 1) % 4], high], "boards/weathered"));
  kit.cornice(c, high - 0.2, { high: 0.2, out: 0.12, skin: trim, style: "plain", closed: true });
  if (s.step) kit.box([-w + s.step[0], -d - 0.02, high - 0.02], [-w + s.step[1], -d + 0.2, high + s.step[2]], "clapboard/white");
  if (s.shop) kit.box([-w, -d - 1.1, s.shop], [w, -d, s.shop + 0.12], "plain/weathered", { under: true });
  kit.chimney([0.4, d * 0.4], high - 0.45, high + 1);
});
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

// The First Presbyterian Church on Fourth and Spring. The map of 1893 has its plan while it was
// being built, that of 1905 40 feet to the eave. The north side, the ridge with its vent and the
// gable walls at both ends are measured in CY, where it has no tower. The rest is a guess.
register("first-presbyterian", (kit, rec) => {
  const [w, d] = [rec.size[0] / 2, rec.size[1] / 2], eave = 12.2, ridge = 24.9, paint = "buff", trim = "sandstone", on = "brick/" + paint, stone = "plain/" + trim, c = corners([-w, -d, w, d]);
  const wall = kit.facade({ on: "brick", paint, trim, bays: 0, foot: "stone" }), slope = (ridge - eave) / w;
  c.forEach((a, i) => kit.wall(a, c[(i + 1) % 4], eave, wall, i % 2 ? {} : { gable: ridge - eave + 0.5 }));
  for (const s of [-1, 1]) {
    const q = [[s * (w + 0.4), -d + 0.4, eave - 0.4 * slope], [s * (w + 0.4), d - 0.4, eave - 0.4 * slope], [0, d - 0.4, ridge], [0, -d + 0.4, ridge]];
    kit.plane(s > 0 ? q : q.reverse(), "slateroof/slateroof");
    kit.eaves([[s * w, -s * d], [s * w, s * d]], eave - 0.3, { trim, over: 0.35, deep: 0.25, closed: false });
    // Pairs of windows under light hoods, with a row in the basement storey below.
    const [a, b] = s > 0 ? [c[1], c[2]] : [c[3], c[0]], p = kit.onWall(a, b);
    for (const v of [-13.7, -8, -1.4, 5.2, 11]) for (const e of [-0.65, 0.65]) {
      const x = s > 0 ? v + e + d : d - v - e;
      opening(kit, a, b, { x, y: 8.2, w: 0.85, h: 2.4, trim, ring: 0.1, bars: [1, 2], lit: 0.2 });
      kit.fine(() => kit.bar(p, x - 0.55, x + 0.55, 10.6, 10.95, 0.12, "plain/white"));
      opening(kit, a, b, { x, y: 2.2, w: 0.85, h: 2.6, trim, ring: 0.1, bars: [1, 2], lit: 0.3 });
    }
    kit.fine(() => { kit.bar(p, 0, 2 * d, 7.2, 7.45, 0.1, stone); kit.bar(p, 0, 2 * d, 1.2, 1.5, 0.12, stone); });
  }
  // The gable walls stand over the roof under a coping.
  for (const [a, b, s] of [[c[0], c[1], -1], [c[2], c[3], 1]]) {
    const p = kit.onWall(a, b);
    for (const e of [-1, 1]) kit.beam(p(w + e * (w + 0.1), eave + 0.2, -0.15), p(w, ridge + 0.55, -0.15), 0.5, 0.25, stone);
    kit.plane([[-w, s * (d - 0.35), eave], [0, s * (d - 0.35), ridge + 0.45], [w, s * (d - 0.35), eave]], on);
    for (const [x, y, wide, high] of [[w, 9, 3.4, 7.5], [w - 5, 9, 1.4, 4], [w + 5, 9, 1.4, 4], [w - 5.5, 2.4, 1.4, 3], [w + 5.5, 2.4, 1.4, 3]]) opening(kit, a, b, { x, y, w: wide, h: high, head: "round", trim, ring: 0.2, bars: [Math.round(wide), 4], sides: 8, lit: 0.3 });
  }
  // The entry on Fourth's far side, toward the alley, as both maps have it.
  kit.box([-3.2, -d - 3.6, -0.3], [3.2, -d, 4.2], on);
  kit.solid(-3.2, -d - 3.6, 3.2, -d);
  opening(kit, [-3.2, -d - 3.6], [3.2, -d - 3.6], { x: 3.2, y: 0, w: 2.2, h: 3, head: "round", trim, ring: 0.2, bars: [2, 1], sides: 7, sill: false, lit: 0.6 });
  // A long vent on the ridge, the chimney of the east end and a pier on the north side.
  kit.box([-0.5, -0.1, ridge - 0.4], [0.5, 2.6, ridge + 1.1], "plain/tin");
  kit.box([-3, d - 3.6, ridge - 5], [-1.4, d - 1.6, ridge + 1.6], on);
  kit.box([-w - 0.5, 7, -0.3], [-w + 0.6, 9.2, 15], on);
});

// 319 Seneca, the old Christian church. By 1903 it was a house with two floors of windows and a round one.
register("third-avenue-church-house", (kit, rec) => {
  const [w, d] = [rec.size[0] / 2, rec.size[1] / 2], high = rec.wall, trim = "white", c = corners([-w, -d, w, d]);
  const wall = kit.facade({ on: "clapboard", paint: "grey", trim, storeys: 2, first: 2.7, window: "sash", foot: "boards", lit: 0.3, corners: true, bays: 0 });
  c.forEach((a, i) => kit.wall(a, c[(i + 1) % 4], high, { ...wall, bays: i % 2 ? 5 : 0 }, i % 2 ? {} : { gable: rec.rise }));
  kit.gable([-w, -d, w, d], high, rec.rise, { along: "v", over: 0.45, ends: [0.4, 0.4], trim });
  for (const x of [w - 0.9, w + 1.6]) for (const y of [0.6, 3.3]) opening(kit, c[0], c[1], { x, y, w: 0.85, h: 1.9, trim, bars: [1, 2], lit: 0.3 });
  opening(kit, c[0], c[1], { x: w - 1, y: 7.1, w: 1.1, h: 1.1, head: "round", trim, ring: 0.12, bars: [2, 2], sill: false, lit: 0 });
  opening(kit, c[0], c[1], { x: 0.95, y: 0, w: 0.95, h: 2.2, trim, bars: [1, 1], sill: false, lit: 0.3 });
});

// Germania Hall, Second and Seneca. The eave along Seneca, the small pediment over its middle and the
// roof behind are measured in CY. The fronts follow a photograph of about 1903, UW SEA0770.
register("third-avenue-germania", (kit, rec) => {
  // u runs south along Second, v east up Seneca. The corner is cut off.
  const [w, d] = [rec.size[0] / 2, rec.size[1] / 2], high = rec.wall, rise = 4, cut = 1.7, peak = 18.8, trim = "brick", stone = "plain/sandstone";
  const path = [[-w + cut, -d], [w, -d], [w, d], [-w, d], [-w, -d + cut]];
  const wall = kit.facade({ on: "brick", paint: "brick", trim: "sandstone", storeys: 3, first: 6.5, window: "sash", foot: "stone", lit: 0.35, bays: 0 });
  const looks = [{ ground: "shop" }, { bays: 0 }, { bays: 7 }, {}, { ground: "shop" }];
  path.forEach((a, i) => kit.wall(a, path[(i + 1) % 5], high, { ...wall, ...looks[i] }));
  const [front, north, corner] = [[0, 1], [3, 4], [4, 0]].map(([i, j]) => ({ a: path[i], b: path[j], p: kit.onWall(path[i], path[j]), long: Math.hypot(path[j][0] - path[i][0], path[j][1] - path[i][1]) }));
  const hole = ({ a, b }, x, y, h, wide = 1.05) => opening(kit, a, b, { x, y, w: wide, h, trim: "sandstone", ring: 0.05, bars: [1, 2], sash: "white", lit: 0.35 });
  // Second: five windows between flat piers and a narrow one at the south end.
  const step = 2.95, first = 1.75, lines = [0, 1, 2, 3, 4].map((i) => first + i * step);
  for (const y of [6.9, 11.6]) { for (const x of lines) hole(front, x, y, y < 7 ? 2.9 : 2.35, 1.15); hole(front, front.long - 1, y, y < 7 ? 2.9 : 2.35, 0.7); hole(corner, corner.long / 2, y, y < 7 ? 2.9 : 2.35, 1.3); }
  // Seneca: pairs, three of them between piers under the pediment. x counts from the uphill end.
  const mid = north.long - peak + cut, pairs = [mid - 3.7, mid, mid + 3.7, mid + 8.4, north.long - 2.6];
  for (const x of pairs) for (const e of [-0.62, 0.62]) hole(north, x + e, 6.9, 2.9, 0.95), hole(north, x + e, 11.6, 2.35, 0.95);
  for (const x of [1.7, 5]) for (const e of [-0.55, 0.55]) hole(north, x + e, 9.1, 2.2, 0.8), hole(north, x + e, 12.3, 1.9, 0.8);
  opening(kit, north.a, north.b, { x: mid - 7.3, y: 7, w: 1.5, h: 2.9, trim: "brown", bars: [2, 1], sill: false, lit: 0.3 });
  kit.fine(() => {
    for (const side of [front, corner, north]) {
      for (const [y0, y1, out, skin] of [[6.5, 6.75, 0.16, stone], [11.05, 11.3, 0.12, stone], [14.75, 14.95, 0.2, stone], [high - 0.5, high - 0.3, 0.2, stone], [high - 0.3, high, 0.6, "plain/" + trim]]) kit.bar(side.p, 0, side.long, y0, y1, out, skin);
    }
    const pier = (side, x) => { kit.bar(side.p, x - 0.3, x + 0.3, 6.75, 14.3, 0.14, "brick/brick"); kit.bar(side.p, x - 0.4, x + 0.4, 14.3, 14.75, 0.24, stone); };
    for (let i = 0; i <= 5; i++) pier(front, first + (i - 0.5) * step);
    for (const x of [mid - 5.6, mid - 1.85, mid + 1.85, mid + 5.6]) pier(north, x);
    // The painted band over the shops, and awnings.
    for (const [side, x0, x1, text] of [[front, 0.3, 10.2, "GERMANIA CAFE"], [front, 10.4, front.long - 0.2, "GRILL ROOM"], [corner, 0.1, corner.long - 0.1, "WILLIAM BLOCH"], [north, north.long - 17.5, north.long - 0.3, "GERMANIA CAFE AND GRILL ROOM"]])
      kit.letters(text, side.p(x0, 0, 0.1).slice(0, 2), side.p(x1, 0, 0.1).slice(0, 2), 5.15, text === "WILLIAM BLOCH" ? 0.6 : 1.2, { ink: "white", board: "black" });
    for (const x of [2.6, 7.6, 12.8]) kit.quad(front.p(x - 2.1, 3.7, 1.4), front.p(x + 2.1, 3.7, 1.4), front.p(x + 2.1, 4.6, 0.05), front.p(x - 2.1, 4.6, 0.05), "canvas/cream");
  });
  // A gabled roof the length of the lot, with a pediment to Second and a smaller one to Seneca.
  const over = 0.6, ridge = high + rise, f = -d - over, b = d;
  kit.plane([[-w - over, f + cut, high], [-w - over, b, high], [0, b, ridge], [0, f, ridge], [-w + cut, f, high + rise * cut / (w + over)]].reverse(), "roof/shingle");
  kit.plane([[w + over, b, high], [w + over, f, high], [0, f, ridge], [0, b, ridge]].reverse(), "roof/shingle");
  kit.plane([[-w + cut, -d, high], [w, -d, high], [0, -d, ridge - 0.25], [-w + cut, -d, high + rise * cut / (w + over)]], "brick/brick");
  kit.plane([[w, d, high], [-w, d, high], [0, d, ridge - 0.25]], "brick/brick");
  const half = 6.2, top = 3.2, m = peak - d, back = -w + (top * (w + over)) / rise;
  kit.plane([[-w - 0.02, m + half, high], [-w - 0.02, m - half, high], [-w - 0.02, m, high + top]], "brick/brick");
  kit.plane([[-w - over, m - half - 0.4, high], [-w - over, m, high + top], [back, m, high + top], [-w - over, m - half - 0.4, high]].slice(0, 3), "roof/shingle");
  kit.plane([[-w - over, m, high + top], [-w - over, m + half + 0.4, high], [back, m, high + top]], "roof/shingle");
  kit.fine(() => {
    for (const [p, q] of [[[-w + cut, f, high + rise * cut / (w + over)], [0, f, ridge]], [[w + over, f, high], [0, f, ridge]], [[-w - over, m - half - 0.4, high], [-w - over, m, high + top]], [[-w - over, m + half + 0.4, high], [-w - over, m, high + top]]]) kit.beam(p, q, 0.2, 0.42, "plain/" + trim, { ends: false });
    kit.letters("GERMANIA HALL", [-3.4, -d - 0.03], [3.4, -d - 0.03], high + 0.95, 0.85, { ink: "white", board: "brick" });
    opening(kit, [-w - 0.03, m + 1], [-w - 0.03, m - 1], { x: 1, y: high + 0.9, w: 0.9, h: 1.2, head: "round", trim: "sandstone", sill: false, bars: [1, 1], lit: 0 });
  });
  // The ventilator with its ball on the ridge, and the flagstaff on the peak toward Second.
  kit.cylinder([0, -5.5], ridge - 0.5, ridge + 1.1, 0.75, 0.75, { sides: 10, skin: "plain/tin", cap: true });
  kit.lathe([0, -5.5], [[0.85, ridge + 1.1], [0.35, ridge + 1.6], [0.25, ridge + 1.8], [0.45, ridge + 2.15], [0.3, ridge + 2.5], [0.02, ridge + 2.7]], { sides: 10, skin: "plain/tin" });
  kit.post([0, -d + 0.3], ridge - 0.2, ridge + 4, 0.08, "white");
});

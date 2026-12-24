import { chance } from "../power/powerWalls.js";
import { arch, back, breast, desk, levels, low, north, rear, riser, stairs, tread, upstairs, well } from "./hotelPlan.js";
import { level } from "./hotelRooms.js";
import { DARK, PI, WOOD, balustrade, cornice, cos, door, hypot, lining, max, min, newel, panelled, piece, plaster, raised, round, side, sin, toned } from "./hotelWood.js";
// The stairs of the lobby: up the west wall, along the back to a balcony over the fireplace,
// on to a second landing, and back over one's head to the floor above. All of it is drawn
// after the photographs but the hall upstairs, of which they show only a rail.
const [L1, L2, L3, L4] = levels, { west: W, rail: R, first: F, second: S2, third: S3, east: E, line: Y, last: X4, posts, newel: big, balcony } = stairs;
const TREAD = 0.032;

export function buildStairs(kit) {
  const b = lining();
  // One flight. at(run, across, z) makes a point; run follows the way up. The floor it
  // leads to is its last tread, unless it has one of its own.
  const flight = (at, n, [c0, c1], z0, treads = n - 1) => {
    for (let k = 0; k < n; k++) {
      const x = k * tread, z = z0 + k * riser;
      toned(b, 0.62 + 0.1 * chance(k, z0), () => piece(b, WOOD, at, [x, x + 0.02], [c0, c1], [z, z + riser - TREAD]));
      if (k < treads) toned(b, 0.8 + 0.2 * chance(z0, k), () => piece(b, "fir", at, [x - 0.03, x + tread + 0.02], [c0, c1], [z + riser - TREAD, z + riser]));
    }
  };
  const north1 = (x, c, z) => [c, F + x, z], east2 = (x, c, z) => [S2 + x, c, z], east3 = (x, c, z) => [S3 + x, c, z], south4 = (x, c, z) => [c, Y - x, z];
  // The three lowest steps reach out around the big post.
  flight(north1, 3, [W, 0.56], 0, 3);
  flight((x, c, z) => north1(x + 3 * tread, c, z), 8, [W, R], 3 * riser);
  flight(east2, 3, [Y, back], L1);
  flight(east3, 4, [Y, back], L2);
  flight(south4, 10, [X4, E], L3);
  // Landings.
  const land = (x, y, z) => { toned(b, 0.95, () => { for (let i = y[0]; i < y[1] - 0.01; i += 0.14) { b.shade = 0.8 + 0.25 * chance(i, z); b.box("fir", x, [i, min(y[1], i + 0.138)], [z - TREAD, z]); } }); level(b, "white", x, y, z - 0.18); };
  const y1 = F + 10 * tread, x3 = S3 + 3 * tread;
  land([W, S2 + 0.02], [y1 - 0.03, back], L1);
  land([x3 - 0.03, E], [Y, back], L3);
  // The balcony has the form of a bow.
  const bow = balcony, inner = [[S2 + 2 * tread - 0.03, back], [S2 + 2 * tread - 0.03, Y], ...bow, [S3 + 0.02, Y], [S3 + 0.02, back]];
  b.along = "s";
  b.face("fir", ...inner.map(([x, y]) => [x, y, L2]));
  b.along = null;

  // --- The wall beside the first flight, and what closes the flights below. ---
  const slope = riser / tread, high = 1.62;
  // Panelling that climbs with a flight: put as in side(), k its slope.
  const climbing = (wall, x0, x1, z0, k, tall, more = {}) => {
    const n = max(1, round((x1 - x0) / 0.5)), w = (x1 - x0) / n, put = (x, y, z) => wall.put(x, y, z0 + (x - x0) * k + z), was = b.along;
    panelled(b, put, [x0, x1], [0, tall], { tone: DARK, wide: w, ...more });
    b.along = was;
  };
  const left = side([W, back], [W, north]);
  climbing(left, 0, back - y1, L1, 0, high);
  climbing(left, back - y1, back - F, L1, -slope, high, { rows: 1 });
  b.face("lime", ...[[0, L1 + high], [back - y1, L1 + high], [back - north, L1 + high - (y1 - north) * slope], [back - north, low], [0, low]].map(([x, z]) => left.put(x, 0, z)));
  cornice(b, left.put, [0, back - north], low);
  // The open side of the first flight, down to the floor.
  const open = side([R, Y], [R, F]), run = Y - F;
  toned(b, DARK * 0.8, () => b.face(WOOD, ...[[0, 0], [run, 0], [run, 0.05], [Y - y1, L1], [0, L1]].map(([x, z]) => open.put(x, 0.0, z))));
  toned(b, DARK, () => {
    const bars = 6, w = (run - 0.5) / bars, top = (x) => min(L1, (run - x) * slope) - 0.16;
    for (let i = 0; i < bars; i++) {
      const x = 0.03 + i * w, h = top(x + w);
      if (h < 0.3) continue;
      raised(b, open.put, [x + 0.04, x + w - 0.04], [0.24, min(h, 0.95)], { y: 0.012 });
      if (h > 1.25) raised(b, open.put, [x + 0.04, x + w - 0.04], [1.02, h], { y: 0.012 });
      piece(b, WOOD, open.put, [x - 0.03, x + 0.03], [0, 0.03], [0, top(x + 0.03)]);
    }
    piece(b, WOOD, open.put, [0, run - 0.25], [0, 0.045], [0, 0.2]);
    piece(b, WOOD, (x, y, z) => open.put(x, y, z + L1 + min(0, (Y - y1 - x) * slope)), [Y - y1, run], [-0.03, 0.05], [-0.14, 0.04]);
    piece(b, WOOD, open.put, [0, Y - y1], [-0.03, 0.05], [L1 - 0.16, L1 + 0.02]);
  });
  // The big post at the foot, its panels like those of the columns, and the rail.
  const [nx, ny, nh, nt] = big, body = nt - 0.12;
  toned(b, 0.78, () => {
    b.block(WOOD, [nx - nh - 0.03, nx + nh + 0.03], [ny - nh - 0.03, ny + nh + 0.03], [0, 0.18], 0.01);
    b.box(WOOD, [nx - nh, nx + nh], [ny - nh, ny + nh], [0.18, body]);
    b.block(WOOD, [nx - nh - 0.05, nx + nh + 0.05], [ny - nh - 0.05, ny + nh + 0.05], [body, nt], 0.02);
    for (let k = 0; k < 4; k++) {
      const c = [1, 0, -1, 0][k], s = [0, 1, 0, -1][k], put = (u, o, z) => [nx + c * (nh + o) - s * u, ny + s * (nh + o) + c * u, z];
      for (const [z0, z1] of [[0.24, 0.62], [0.68, 1.06]]) raised(b, put, [-nh + 0.05, nh - 0.05], [z0, z1], { y: 0, high: 0.022 });
      for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) raised(b, put, [-nh + 0.05 + i * 0.09, -nh + 0.05 + i * 0.09 + 0.075], [1.13 + j * 0.095, 1.21 + j * 0.095], { y: 0, high: 0.02, edge: 0.016 });
    }
  });
  const nose = (y) => (y - F) * slope + riser;
  balustrade(b, [nx - nh, ny + 0.02, 3 * riser + 0.02], [R, F + 3 * tread, 3 * riser + 0.02], { high: 0.86 });
  balustrade(b, [R, F + 3 * tread, nose(F + 3 * tread) - 0.02], [R, y1, L1 + 0.0], { high: 0.88 });
  balustrade(b, [R, y1, L1], [R, Y - 0.04, L1], { high: 0.9 });
  posts.forEach(([x, y, tip], i) => newel(b, [x, y], [L1 - 0.2, L2 - 0.5, L2 - 0.5, L3 - 0.35][i], tip));
  balustrade(b, [posts[0][0], Y - 0.04, L1 + 0.1], [posts[1][0], Y - 0.04, L2 + 0.02], { high: 0.86 });
  balustrade(b, [posts[2][0], Y, L2 + 0.05], [posts[3][0], Y + 0.03, L3 + 0.05], { high: 0.86 });
  balustrade(b, [X4, Y, L3 + riser], [X4, Y - 9 * tread, L4], { high: 0.88 });
  // The strings under the short flights.
  for (const [p, q] of [[[S2, Y - 0.045, L1], [bow[0][0], Y - 0.045, L2]], [[bow[5][0], Y - 0.02, L2], [X4, Y - 0.02, L3]]]) {
    const w = side(p, q), k = (q[2] - p[2]) / w.long;
    toned(b, DARK, () => { piece(b, WOOD, (x, y, z) => w.put(x, y, z + p[2] + k * x), [0, w.long], [-0.03, 0.03], [-0.34, 0.1]); piece(b, WOOD, (x, y, z) => w.put(x, y, z + p[2] + k * x), [0, w.long], [-0.05, 0.03], [-0.36, -0.3]); });
  }

  // --- The balcony: a moulded bow with a carved panel, on a corbel that runs to a point. ---
  const mid = [2.52, 6.5], around = [bow[0], ...bow.slice(1, 5), bow[5]].flatMap((p, i, a) => { const q = a[i + 1]; return q ? [0, 1, 2, 3].map((k) => [p[0] + ((q[0] - p[0]) * k) / 4, p[1] + ((q[1] - p[1]) * k) / 4]) : [p]; });
  const hoop = (k, z, drop = 0) => around.map(([x, y]) => [mid[0] + (x - mid[0]) * k, mid[1] + (y - mid[1]) * k + drop, z]);
  toned(b, 0.6, () => {
    // Each step of the moulding has its own light, so the skin is laid in bands.
    const skin = [[2.8, 1.03], [2.75, 1.05], [2.7, 1.05], [2.67, 1.01], [2.5, 1.01], [2.47, 1.05], [2.4, 1.05], [2.36, 1.0], [2.26, 0.97], [2.23, 0.99], [2.18, 0.98], [2.08, 0.84], [2.05, 0.86], [2.01, 0.84], [1.93, 0.62], [1.9, 0.64], [1.87, 0.6], [1.8, 0.34], [1.75, 0.2], [1.7, 0.13]];
    for (let i = 1; i < skin.length; i++) b.surface(WOOD, [hoop(skin[i][1], skin[i][0]), hoop(skin[i - 1][1], skin[i - 1][0])]);
    b.surface(WOOD, [hoop(0.97, 2.8), hoop(1.03, 2.8)]);
    b.surface(WOOD, [hoop(0.97, L2), hoop(0.97, 2.8)]);
    b.turned(WOOD, [mid[0], 6.36, 1.76], [mid[0], 6.36, 1.5], [[0, 0.12], [0.3, 0.12], [0.4, 0.07], [0.6, 0.1], [0.85, 0.07], [1, 0]], 12);
    // Leaves on the corbel.
    for (let i = 1; i < around.length - 1; i += 2) { const p = hoop(1, 2.13)[i], c = [mid[0] + (p[0] - mid[0]) * 0.93, mid[1] + (p[1] - mid[1]) * 0.93]; b.ball(WOOD, [c[0], c[1], 2.13], 0.055, 6); }
  });
  for (let i = 0; i < 5; i++) {
    const p = bow[i], q = bow[i + 1], w = side(q, p);
    if (i !== 2) balustrade(b, [...p, 2.72], [...q, 2.72], { high: 0.72, foot: 0.06, every: 0.1, tone: 0.66 });
    else toned(b, 0.62, () => {
      piece(b, WOOD, w.put, [0, w.long], [-0.035, 0.03], [2.75, 3.4]);
      piece(b, WOOD, w.put, [0, w.long], [-0.05, 0.05], [3.41, 3.46]);
      for (const y of [1, -1]) {
        const put = (x, o, z) => w.put(x, y > 0 ? 0.03 + o : -0.035 - o, z);
        for (const [a, c, e, f] of [[0, w.long, 2.75, 2.82], [0, w.long, 3.33, 3.4], [0, 0.07, 2.75, 3.4], [w.long - 0.07, w.long, 2.75, 3.4]]) piece(b, WOOD, put, [a, c], [0, 0.022], [e, f]);
        // A scroll of leaves, both ways from the middle.
        for (const s of [-1, 1]) for (const [x, z, r] of [[0.13, 3.08, 0.12], [0.31, 3.03, 0.09], [0.24, 3.23, 0.06], [0.37, 3.2, 0.05], [0.2, 2.9, 0.05], [0.37, 2.9, 0.045]]) {
          const c = put(w.long / 2 + s * x, 0.004, z), d = put(0, 1, 0).map((v, j) => v - put(0, 0, 0)[j]);
          for (const [share, t] of [[1, 0.014], [0.5, 0.012]]) b.ring(WOOD, c, d, r * share, t, 14, 5);
        }
        b.ball(WOOD, put(w.long / 2, 0.006, 3.08), 0.045, 8);
      }
    });
    if (i) newel(b, p, 2.7, 3.5, 0.04, 0.62, 0.0001);
  }

  // --- The last flight: a plaster soffit, the hall upstairs with its rail, and boards across. ---
  const under = (x) => L3 + x * slope - 0.1, foot = [X4, E];
  b.face("lime", [foot[0], Y, under(0) - 0.1], [foot[1], Y, under(0) - 0.1], [foot[1], Y - 9 * tread, under(9 * tread) - 0.1], [foot[0], Y - 9 * tread, under(9 * tread) - 0.1]);
  toned(b, DARK, () => { const w = side([X4, Y], [X4, Y - 9 * tread - 0.1]); for (const y of [-0.03]) piece(b, WOOD, (x, o, z) => w.put(x, o, z + L3 + riser + x * slope), [0, w.long], [y, 0.03], [-0.4, 0.06]); });
  // The edge of the well.
  const [wx0, wx1] = well.x, wy = well.y[0], edges = [side([wx0, wy], [wx0, back]), side([X4, wy], [wx0, wy])];
  toned(b, DARK, () => { for (const w of edges) { piece(b, WOOD, w.put, [0, w.long], [-0.05, 0.03], [low - 0.08, L4 + 0.03]); piece(b, WOOD, w.put, [0, w.long], [-0.06, 0.06], [low - 0.1, low - 0.05]); } });
  for (const [x, y] of [[wx0, wy], [wx0, Y], [X4, wy]]) { newel(b, [x, y], low - 0.18, L4 + 1.1, 0.07); toned(b, DARK, () => b.turned(WOOD, [x, y, low - 0.18], [x, y, low - 0.42], [[0, 0.07], [0.3, 0.08], [0.45, 0.04], [0.7, 0.07], [1, 0]], 10)); }
  balustrade(b, [wx0, wy, L4], [wx0, back, L4], { high: 0.9 });
  balustrade(b, [X4, wy, L4], [wx0, wy, L4], { high: 0.9 });
  // Upstairs only bare walls and a floor.
  const up = upstairs;
  for (const [x, y] of [[[W, wx1], [up.south, wy]], [[W, wx0], [wy, back]], [[X4, E], [wy, Y - 9 * tread + 0.01]]]) level(b, "fir", x, y, L4);
  level(b, "white", [W, wx1], [up.south, back], up.ceiling);
  for (const w of [side([W, back], [W, up.south]), side([W, up.south], [E, up.south]), side([E, up.south], [E, desk.side[1] + 0.3])]) { plaster(b, w.put, [0, w.long], [L4, up.ceiling]); panelled(b, w.put, [0, w.long], [L4, L4 + 1.2], { tone: DARK, squares: 0 }); }
  plaster(b, side([E, F], [E, desk.side[1] + 0.3]).put, [0, desk.side[1] + 0.3 - F], [low - 0.05, L4]);

  // --- The back wall, with the arch over the landing and the door to the dining hall. ---
  const B = side([E, back], [W, back]), at = (x) => E - x;
  const doorway = [at(rear.x[1]), at(rear.x[0])], light = [at(arch.x + arch.half), at(arch.x - arch.half)], frameZ = [2.4, 6];
  const block = [light[0] - 0.4, light[1] + 0.4, ...frameZ];
  plaster(b, B.put, [0, at(wx0)], [0, up.ceiling], [[...doorway, 0, rear.high], block]);
  plaster(b, B.put, [at(wx0), at(W)], [0, low], []);
  plaster(b, B.put, [at(wx0), at(W)], [L4, up.ceiling], []);
  const ring = (r, from, to, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const w = from + ((to - from) * i) / n; return [arch.x + r * cos(w), arch.bar + r * sin(w)]; });
  const hole = [[arch.x - arch.half, arch.sill], [arch.x + arch.half, arch.sill], ...ring(arch.half, 0, PI)];
  b.cut("lime", "l", [back + 0.16, back], [[at(block[1]), frameZ[0]], [at(block[0]), frameZ[0]], [at(block[0]), frameZ[1]], [at(block[1]), frameZ[1]]], { holes: [hole] });
  toned(b, 0.66, () => {
    for (const [r0, r1, out] of [[arch.half, arch.half + 0.15, 0.05], [arch.half + 0.09, arch.half + 0.17, 0.085]]) b.cut(WOOD, "l", [back, back - out], [...ring(r1, 0, PI), ...ring(r0, PI, 0)], { bevel: 0.008 });
    for (const s of [-1, 1]) piece(b, WOOD, (x, y, z) => [arch.x + s * (arch.half + x), back - y, z], [0, 0.15], [0, 0.05], [arch.sill - 0.05, arch.bar]);
    piece(b, WOOD, (x, y, z) => [x, back - y, z], [arch.x - arch.half - 0.2, arch.x + arch.half + 0.2], [-0.12, 0.09], [arch.bar - 0.09, arch.bar + 0.04]);
    piece(b, WOOD, (x, y, z) => [x, back - y, z], [arch.x - arch.half - 0.2, arch.x + arch.half + 0.2], [-0.12, 0.11], [arch.sill - 0.07, arch.sill]);
    piece(b, WOOD, (x, y, z) => [x, back - y, z], [arch.x - 0.03, arch.x + 0.03], [-0.1, -0.05], [arch.sill, arch.bar]);
  });
  // The dining hall behind it is not built. A dull sheet stands for its dusk.
  // Behind the plaster all is dark, so that no crack between its pieces shows the sky.
  const [d0, d1] = [arch.x - 1.4, arch.x + 1.4];
  for (const [x0, x1, z0, z1] of [[W, d0, 0, up.ceiling], [d1, E, 0, up.ceiling], [d0, d1, 0, 3], [d0, d1, 5.9, up.ceiling]])
    b.face("walnut", ...[[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => [x, back + 0.22, z]));
  b.open = 2;
  b.face("grey", [arch.x - 1.4, back + 0.15, 3], [arch.x + 1.4, back + 0.15, 3], [arch.x + 1.4, back + 0.15, 5.9], [arch.x - 1.4, back + 0.15, 5.9]);
  b.open = 5;
  // Panelling along the landings.
  const dressing = (x0, x1, z, tall, k = 0) => climbing(B, at(x1), at(x0), z + (k ? (x1 - x0) * k : 0), -k, tall);
  dressing(W, S2, L1, high);
  dressing(S2, S2 + 2 * tread, L1 + riser, high - 0.2, slope);
  dressing(S2 + 2 * tread, arch.x - arch.half - 0.22, L2, 1.12);
  dressing(arch.x - arch.half - 0.22, arch.x + arch.half + 0.22, L2, arch.sill - 0.07 - L2);
  dressing(arch.x + arch.half + 0.22, S3, L2, 1.12);
  dressing(S3, x3, L2 + riser, 1.12, slope);
  dressing(x3, E, L3, 1.3);
  const right = side([E, Y - 9 * tread], [E, back]);
  climbing(right, 0, 9 * tread, L4, -slope, 1.12);
  climbing(right, 9 * tread, right.long, L3, 0, 1.3);
  plaster(b, side([E, desk.side[1] + 0.3], [E, back]).put, [0, back - desk.side[1] - 0.3], [low - 0.05, up.ceiling]);
  // Below the second landing.
  door(b, B.put, doorway, [0, rear.high]);
  panelled(b, B.put, [0, doorway[0] - 0.14], [0, 1.82], { tone: DARK });
  level(b, "white", [breast.pier[1], E], [Y, back], L3 - 0.2);
  toned(b, DARK, () => b.box(WOOD, [breast.pier[1] - 0.1, E], [Y - 0.02, Y + 0.06], [L3 - 0.36, L3 - 0.02]));
  // Boards across the last flight. Nothing is known of the rooms above.
  for (const [k, z] of [0.35, 0.72, 1.08].entries()) toned(b, 0.9 + 0.1 * k, () => piece(b, "board", (x, y, h) => [x, Y - y, h + (x - X4) * (k - 1) * 0.045], [X4 - 0.08, E - 0.01], [-0.075, -0.05], [L3 + z, L3 + z + 0.15]));

  // --- The fireplace under the balcony. ---
  const { x: [b0, b1], brick, pier, radius, spring, mid: bm } = breast, throat = (r, n = 18) => [[bm - r, 0], ...Array.from({ length: n + 1 }, (_, i) => { const w = PI - (PI * i) / n; return [bm + r * cos(w), spring + r * sin(w)]; }), [bm + r, 0]];
  b.cut("brick", "l", [Y + 0.4, Y], [[b0, 0], ...throat(radius), [b1, 0], [b1, brick], [b0, brick]], {});
  for (const [r0, r1, out, shade] of [[radius, radius + 0.13, 0.05, 0.8], [radius + 0.13, radius + 0.26, 0.09, 1.15], [radius + 0.26, radius + 0.36, 0.05, 0.7]])
    toned(b, shade, () => { const o = throat(r1), i = throat(r0).reverse(); b.cut("brick", "l", [Y, Y - out], [...o, ...i], { bevel: 0.008 }); });
  // Joints, so that the breast reads as brick from near.
  toned(b, 0.55, () => { for (let k = 1; k < 25; k++) { const z = k * 0.0775, q = z < spring ? radius + 0.36 : z < spring + radius + 0.36 ? hypot(0, Math.sqrt(max(0, (radius + 0.36) ** 2 - (z - spring) ** 2))) : 0; for (const [p, e] of q ? [[b0, bm - q], [bm + q, b1]] : [[b0, b1]]) if (e - p > 0.05) piece(b, "mortar", (x, y, h) => [x, Y - y, h], [p, e], [0, 0.002], [z - 0.004, z + 0.004], 2); } });
  b.face("char", [b0, Y + 0.9, 0], [b1, Y + 0.9, 0], [b1, Y + 0.9, 1.5], [b0, Y + 0.9, 1.5]);
  for (const x of [bm - radius, bm + radius]) b.face("char", [x, Y + 0.05, 0], [x, Y + 0.9, 0], [x, Y + 0.9, 1.5], [x, Y + 0.05, 1.5]);
  b.face("char", [b0, Y + 0.38, 1.3], [b1, Y + 0.38, 1.3], [b1, Y + 0.9, 1.3], [b0, Y + 0.9, 1.3]);
  b.box("slate", [b0 - 0.05, b1 + 0.05], [Y - 0.6, Y + 0.9], [0, 0.02]);
  toned(b, 0.66, () => { b.block(WOOD, [b0 - 0.08, b1 + 0.05], [Y - 0.16, Y + 0.05], [brick, brick + 0.07], 0.012); b.block(WOOD, [b0 - 0.04, b1 + 0.02], [Y - 0.1, Y + 0.05], [brick - 0.06, brick], 0.012); });
  // Pale squares fill the wall over the shelf and beside the brick.
  const face = side([S3 + 0.4, Y], [R, Y]), ex = (x) => S3 + 0.4 - x;
  const squares = (x0, x1, z0, z1, s = 0.15) => {
    toned(b, 0.85, () => piece(b, "oak", face.put, [ex(x1), ex(x0)], [-0.02, 0.005], [z0, z1], 2));
    const n = round((x1 - x0) / s), m = max(1, round((z1 - z0) / s));
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) raised(b, face.put, [ex(x1) + ((x1 - x0) * (i + 0.13)) / n, ex(x1) + ((x1 - x0) * (i + 0.87)) / n], [z0 + ((z1 - z0) * (j + 0.13)) / m, z0 + ((z1 - z0) * (j + 0.87)) / m], { y: 0.005, high: 0.018, paint: "cream", edge: 0.02 });
  };
  squares(b0, b1, brick + 0.07, L2 + 0.02);
  squares(R, b0 - 0.05, 1.0, 1.95);
  panelled(b, face.put, [ex(b0 - 0.05), ex(R)], [0, 1.0], { tone: DARK, squares: 0 });
  toned(b, 0.8, () => { b.box(WOOD, [pier[0], pier[1]], [Y - 0.02, Y + 0.3], [0, 2.5]); });
  panelled(b, side([pier[1], Y - 0.02], [pier[0], Y - 0.02]).put, [0, pier[1] - pier[0]], [0, 2.3], { tone: 0.95, rows: 3, wide: 0.5 });
  toned(b, 0.8, () => panelled(b, side([pier[1], Y], [pier[1], back]).put, [0, back - Y], [0, 1.82], { tone: DARK }));
  plaster(b, side([pier[1], Y], [pier[1], back]).put, [0, back - Y], [1.8, L3 - 0.2]);
  kit.add(b, "Stairs");
  return {};
}

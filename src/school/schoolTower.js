import { flight, lamp } from "../courthouse/courtParts.js";
import { lining, piece, side, toned, WOOD } from "../hotel/hotelWood.js";
import { onFlight } from "../machinery/storeys.js";
import { plate } from "../machinery/workshop.js";
import { across, lip } from "./schoolHalls.js";
import { dial, eyes, flights, hatch, holes, lamps, landings, levels, north, rails, slab as thick, spire, tower, V } from "./schoolPlan.js";
// The clock tower over the third floor: the stair along two of its walls, the room behind the dials, the
// loft in the spire and the hatch in the platform on its top. All of it is a guess: the map of 1893
// only gives the tower four floors, and the photographs show its low windows, the dials and the railing.
const { clock, loft, lookout } = levels, [tx, ty] = tower, { cos, sin, PI } = Math;
const plank = { riser: "fir", tread: "boards", string: "fir", under: "fir" };
const board = (b, path, [z0, z1], holes = [], paint = "boards") => b.cut(paint, "z", [z0, z1], path, { holes, back: "fir", edge: "fir" });
const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// A plain rail of two bars between posts.
function bars(b, p, q, { high = 0.96, n = 1 } = {}) {
  const at = (t, h) => [0, 1, 2].map((i) => p[i] + (q[i] - p[i]) * t + (i === 2 ? h : 0));
  toned(b, 0.85, () => { for (const [h, r] of [[high, 0.03], [high * 0.52, 0.022]]) b.pipe("fir", [at(0, h), at(1, h)], r, { n: 7 }); for (let i = 0; i <= n; i++) b.rod("fir", at(i / n, -0.05), at(i / n, high), 0.026, 0.026, 6); });
}
const along = (b, f, way, n = 3) => bars(b, onFlight(f, 0, way * f.half, f.rise), onFlight(f, f.run, way * f.half, f.top - f.z), { n });

export function buildClimb(kit) {
  const b = lining(), { wall, over } = flights, [z, path] = landings.corner;
  flight(b, wall, plank), flight(b, over, plank);
  along(b, wall, -1, 5), along(b, over, -1, 5);
  board(b, path, [z - 0.1, z]);
  // The landing hangs in the corner on two struts.
  for (const [x, y, e, g] of [[-17.35, 2.3, -16.55, 2.3], [-17.35, 3.12, -16.55, 3.12]]) b.pipe("fir", [[x, y, z - 0.1], [e, g, z - 0.95]], 0.05, { n: 6 });
  for (const [p, q, h] of rails) if (h === z) bars(b, [...p, h], [...q, h]);
  // The sides of the hole in the ceiling.
  const [[x0, y0], , [x1, y1]] = holes.clock;
  for (const [p, q] of [[[x0, y0], [x0, y1]], [[x0, y0], [x1, y0]], [[x0, y1], [x1, y1]], [[x1 - 0.002, y0], [x1 - 0.002, y1]]]) lip(b, p, q, [clock - thick, clock], "fir");
  kit.add(b, "Stair in the tower");
}

export function* buildClockRoom(kit) {
  const b = lining(), [x0, x1] = north.x, [y0, y1] = V, top = spire.foot, deep = 0.42, brick = 17;
  board(b, rect(x0, x1, y0, y1), [clock - 0.06, clock], [[[-17.4, -2.3], [-16.502, -2.3], [-16.502, 1], [-17.4, 1]]]);
  for (const w of [side([x0, y1], [x0, y0]), side([x1, y0], [x1, y1]), side([x0, y0], [x1, y0]), side([x1, y1], [x0, y1])]) {
    const c = w.long / 2, [e0, e1] = eyes.z, cuts = eyes.at.map((d) => [c + d - eyes.half, c + d + eyes.half]), { put } = w;
    const face = (paint, [a, e], [f, g]) => b.face(paint, put(a, 0, f), put(e, 0, f), put(e, 0, g), put(a, 0, g));
    // Brick up to the stage of the clocks, which is a frame of timber under boards and metal.
    face("bricks", [0, w.long], [clock, brick]);
    face("planks", [0, w.long], [brick, e0]), face("planks", [0, w.long], [e1, top]);
    for (const [a, e] of [[0, cuts[0][0]], [cuts[0][1], cuts[1][0]], [cuts[1][1], w.long]]) face("planks", [a, e], [e0, e1]);
    toned(b, 0.9, () => {
      piece(b, "fir", put, [0, w.long], [0, 0.12], [brick - 0.14, brick]);
      for (const z of [18.9, top - 0.16]) piece(b, "fir", put, [0, w.long], [0, 0.1], [z, z + 0.16]);
      for (const x of [0.08, 0.78, c, w.long - 0.78, w.long - 0.08]) piece(b, "fir", put, [x - 0.06, x + 0.06], [0, 0.1], [brick, x === c ? 18.9 : top]);
      for (const s of [-1, 1]) { piece(b, "fir", put, [c + s * 1.56 - 0.06, c + s * 1.56 + 0.06], [0, 0.1], [brick, top]); b.pipe("fir", [put(c + s * 1.56, 0.06, 19.1), put(c + s * 2.5, 0.06, 18.95)], 0.04, { n: 5 }); }
    });
    for (const [a, e] of cuts) {
      toned(b, 0.85, () => {
        for (const x of [a, e]) b.face("fir", put(x, 0, e0), put(x, -deep, e0), put(x, -deep, e1), put(x, 0, e1));
        for (const z of [e0, e1]) b.face("fir", put(a, 0, z), put(e, 0, z), put(e, -deep, z), put(a, -deep, z));
        for (const x of [[a, a + 0.04], [(a + e) / 2 - 0.015, (a + e) / 2 + 0.015], [e - 0.04, e]]) piece(b, WOOD, put, x, [-0.3, -0.26], [e0, e1]);
        for (const z of [[e0, e0 + 0.04], [e1 - 0.04, e1]]) piece(b, WOOD, put, [a, e], [-0.3, -0.26], z);
      });
      kit.hang(plate(kit.glass, put((a + e) / 2, -0.28, (e0 + e1) / 2), across(put), [0, 0, 1], e - a, e1 - e0));
    }
    // The back of a dial: a round of boards in a hoop, with an iron strap over it. No works stand behind, for the
    // photographs of about 1893 show dials without hands.
    const ring = (r, y) => Array.from({ length: 29 }, (_, i) => put(c - r * cos((i * PI) / 14), y, dial.z + r * sin((i * PI) / 14)));
    b.surface("matched", [ring(0.01, 0.03), ring(dial.r, 0.03)]);
    for (const [r, y, s, u] of [[dial.r + 0.1, 0, dial.r + 0.1, 0.07], [dial.r + 0.1, 0.07, dial.r, 0.07], [dial.r, 0.07, dial.r, 0.03]]) b.surface("fir", [ring(r, y), ring(s, u)]);
    piece(b, "castGreen", put, [c - dial.r - 0.05, c + dial.r + 0.05], [0.07, 0.085], [dial.z - 0.05, dial.z + 0.05]);
    b.turned("castGreen", put(c, 0.03, dial.z), put(c, 0.12, dial.z), [[0, 0.09], [0.5, 0.09], [0.6, 0.04], [1, 0.03]], 12, 1);
    yield;
  }
  // The stair in the middle, between four posts.
  for (let i = 1; i <= 4; i++) { const f = flights[`turn${i}`]; flight(b, f, plank); for (const way of [1, -1]) along(b, f, way, 2); }
  for (const [z, path] of landings.turns) board(b, path, [z - 0.09, z]);
  for (const [p, q, z] of rails) if (z > clock - 0.1 && z < loft - 0.1) bars(b, [...p, z], [...q, z], { n: Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.5 ? 2 : 1 });
  for (const x of [-1.9, 1.9]) for (const y of [-0.9, 0.9]) b.box("fir", [tx + x - 0.06, tx + x + 0.06], [ty + y - 0.06, ty + y + 0.06], [clock, loft - 0.1]);
  { const [x, y, z] = lamps.tower[0]; lamp(b, [x, y, z], [x, V[0], z - 0.2]); }
  kit.add(b, "Room behind the clocks");
}

export function* buildSpire(kit) {
  const b = lining(), { foot, top, x: wide, y: deep, neck } = spire;
  // Boards on rafters, from the plate on the walls to the neck, and then the sides of the neck.
  const rows = [[foot, 3.24, 3.185], ...[foot, 25, 27.5, top].map((z) => [z, wide(z), deep(z)]), ...neck], at = ([z, u, v], i) => [tx + (i === 0 || i === 3 ? -u : u), ty + (i < 2 ? -v : v), z];
  for (let k = 1; k < rows.length; k++) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, [p, q] = [rows[k - 1], rows[k]]; toned(b, 0.9 + 0.06 * ((i + k) % 3), () => b.face("planks", at(p, i), at(p, j), at(q, j), at(q, i))); }
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    for (const t of [0, 0.25, 0.5, 0.75]) {
      // Each rafter leans in by a hand, toward the middle.
      const on = (row) => { const [p, q] = [at(row, i), at(row, j)], g = t ? p.map((v, k) => v + (q[k] - v) * t) : p, d = [tx - g[0], ty - g[1]], l = Math.hypot(...d); return [g[0] + (d[0] / l) * 0.07, g[1] + (d[1] / l) * 0.07, g[2]]; };
      b.rod("fir", on([foot, wide(foot), deep(foot)]), on([top, wide(top), deep(top)]), 0.06, 0.045, 4);
    }
  }
  yield;
  // The floor of the loft, its rails, and the ladder.
  const [u, v] = [wide(loft), deep(loft)];
  board(b, rect(tx - u, tx + u, ty - v, ty + v), [loft - 0.1, loft], [holes.loft]);
  for (const [p, q, z] of rails) if (z === loft) bars(b, [...p, z], [...q, z], { n: 1 });
  const l = flights.ladder, slope = l.rise / l.tread, half = 0.25;
  for (let k = 0; k < l.n - 1; k++) piece(b, "fir", (s, c, h) => onFlight(l, s, c, h), [k * l.tread - 0.06, (k + 1) * l.tread + 0.03], [-half, half], [(k + 1) * l.rise - 0.035, (k + 1) * l.rise]);
  for (const s of [-1, 1]) {
    piece(b, "fir", (x, c, h) => onFlight(l, x, c, h + x * slope), [-0.1, l.run], [s * half - 0.018, s * half + 0.018], [-0.1, 0.4]);
    // A rope to hold on to, up to where the spire gets narrow.
    b.pipe("rope", [onFlight(l, 0.1, s * (half + 0.02), 1.1), onFlight(l, 1.45, s * (half + 0.02), 1.1 + 1.35 * slope)], 0.014, { n: 6 });
  }
  // The board on which one stands in the hatch, the sides of the hatch, and its lid, laid back on the platform.
  board(b, rect(tx - half, tx + half, ty - 0.86, l.from[1] - l.run + 0.03), [lookout - 0.04, lookout]);
  const [[a, c], [d, e]] = [hatch.x, hatch.y];
  for (const [p, q] of [[[a, d], [c, d]], [[c, d], [c, e]], [[c, e], [a, e]], [[a, e], [a, d]]]) lip(b, p, q, [31.9, hatch.z + 0.01], "fir");
  b.box("tin", [a - 0.02, c + 0.02], [e + 0.04, ty + 0.9], [hatch.z + 0.012, hatch.z + 0.045]);
  { const [x, y, z] = lamps.tower[1]; lamp(b, [x, y, z], 27.2, { globe: false }); b.rod("fir", [x - 0.6, y, 27.2], [x + 2.6, y, 27.2], 0.04, 0.04, 5); }
  kit.add(b, "Spire");
}

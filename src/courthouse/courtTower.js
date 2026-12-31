import { banister, flight, IRON, lamp, railing, slab } from "./courtParts.js";
import { circle, corners, dial, dome, domeAt, drum, eight, flights, gangway, gateSide, hatch, holes, lamps, lantern, ledge, levels, nooks, onFlight, rails, slab as thick, stairHouse, tower, works } from "./courtPlan.js";
import { cos, lining, PI, piece, side, sin, sqrt, toned, WOOD } from "../hotel/hotelWood.js";
import { plate } from "../machinery/workshop.js";
// The tower of the court house from within: the room at its foot with the round windows and the
// stair along its walls, the stair house in the gallery, the room behind the four clocks under
// the dome, and the lantern. Only the map speaks of it, which has brick walls and piers with a
// cap of wood under tin. How one got up is a guess.
const { tower: foot, bridge, gallery, clock, shelf, lookout } = levels, [tx, ty] = tower, FLUSH = 24.2; // the deck of the gallery is a hand thick over the vault

// The sides of a ring as walls with the room on their left.
const walls = (apothem) => eight(apothem).map((a, i, all) => side(a, all[(i + 1) % 8]));
const across = (put) => put(1, 0, 0).map((v, i) => v - put(0, 0, 0)[i]);
// A pane that one sees through.
const glass = (kit, put, x, z, w, h, y) => kit.hang(plate(kit.glass, put(x, y, z), across(put), [0, 0, 1], w, h));

export function buildShaft(kit) {
  const b = lining(), { eye } = drum, deep = drum.out - drum.in, n = 24;
  const [arms, middle] = holes.tower, [t0, t1] = [arms[0][0], arms[1][0]], [m0, m1] = [middle[0][0], middle[1][0]], [a0, a1, m] = [arms[0][1], arms[2][1], middle[0][1]];
  slab(b, eight(drum.in + 0.05), [foot - thick + 0.02, foot], [[[t0, a0], [m0, a0], [m0, m], [m1, m], [m1, a0], [t1, a0], [t1, a1], [t0, a1]]]);
  slab(b, eight(drum.in + 0.1), [gallery - thick, FLUSH], [holes.gallery[0]]);
  for (const w of walls(drum.in)) {
    const c = w.long / 2, ring = Array.from({ length: n + 1 }, (_, i) => [c - eye.r * cos((i * 2 * PI) / n), eye.z + eye.r * sin((i * 2 * PI) / n)]), face = (...q) => b.face("bricks", ...q.map(([x, z]) => w.put(x, 0, z)));
    face([0, foot], [c - eye.r, foot], [c - eye.r, gallery], [0, gallery]), face([c + eye.r, foot], [w.long, foot], [w.long, gallery], [c + eye.r, gallery]);
    for (let i = 1; i <= n / 2; i++) { const [p, q] = [ring[i - 1], ring[i]], [r, s] = [ring[(n - i + 1) % n], ring[n - i]]; face(p, q, [q[0], gallery], [p[0], gallery]); face([r[0], foot], [s[0], foot], s, r); }
    b.surface("bricks", [0.0, -deep].map((y) => ring.map(([x, z]) => w.put(x, y, z))));
    toned(b, 0.8, () => {
      const hoop = (r, y) => ring.map(([x, z]) => w.put(c + ((x - c) * r) / eye.r, y, eye.z + ((z - eye.z) * r) / eye.r));
      for (const [r0, y0, r1, y1] of [[eye.r, -0.24, eye.r - 0.08, -0.24], [eye.r - 0.08, -0.24, eye.r - 0.08, -0.31], [eye.r - 0.08, -0.31, eye.r, -0.31]]) b.surface(WOOD, [hoop(r0, y0), hoop(r1, y1)]);
      for (const q of [[[c - 0.02, c + 0.02], [eye.z - eye.r, eye.z + eye.r]], [[c - eye.r, c + eye.r], [eye.z - 0.02, eye.z + 0.02]]]) piece(b, WOOD, w.put, q[0], [-0.3, -0.25], q[1]);
    });
    glass(kit, w.put, c, eye.z, 2 * eye.r, 2 * eye.r, -0.28);
    // A course of stone under the windows, and piers in the corners up to the deck.
    piece(b, "cream", w.put, [0, w.long], [0, 0.07], [gallery - thick - 0.22, gallery - thick], 1 + 2 + 32);
    piece(b, "cement", w.put, [0, w.long], [0, 0.05], [foot, foot + 0.3], 1 + 2 + 16);
  }
  // The posts of the tower stand in its corners.
  for (const [x, y] of eight(drum.in)) { const d = [(x - tx) / 5.25, (y - ty) / 5.25], put = (u, v, z) => [x - d[0] * v - d[1] * u, y - d[1] * v + d[0] * u, z]; piece(b, "bricks", put, [-0.26, 0.26], [-0.2, 0.3], [foot, gallery - thick], 1 + 2 + 4 + 8); }
  // The stair along the walls, on brackets.
  for (const name of ["west", "south", "east"]) { const f = flights[name]; flight(b, f); banister(b, f, 1); }
  for (const { z, path } of corners) { slab(b, path, [z - 0.09, z], [], { top: "slate", under: "cream" }); }
  for (const [i, { z }] of corners.entries()) { const u = [[1, -1], [1, 1], [-1, 1]][i]; for (const [p, q] of [[1.6, 3.72], [3.72, 1.6], [3.0, 3.0]]) b.pipe(IRON, [[tx + u[0] * p, ty + u[1] * q, z - 0.09], [tx + u[0] * (p + 0.4), ty + u[1] * (q + 0.4), z - 0.8]], 0.035, { n: 6 }); }
  slab(b, gangway, [bridge - 0.09, bridge], [], { top: "slate", under: "cream" });
  flight(b, flights.bridge);
  for (const way of [1, -1]) banister(b, flights.bridge, way);
  for (const [p, q] of [[gangway[2], gangway[0]], [gangway[2], gangway[1]]]) piece(b, IRON, side(p, q).put, [0, side(p, q).long], [-0.03, 0.03], [bridge - 0.22, bridge + 0.01]);
  for (const [p, q, z] of rails) if (z > foot - 0.1 && z < gallery - 0.1) railing(b, [...p, z], [...q, z], { posts: 3 });
  // Two girders under the stair house.
  for (const s of [-1, 1]) piece(b, IRON, side([tx - 4.8, ty + s * 1.75], [tx + 4.8, ty + s * 1.75]).put, [0, 9.6], [-0.12, 0.12], [gallery - thick - 0.34, gallery - thick]);
  lamp(b, lamps.tower[0], gallery - thick);
  { const [x, y, z] = lamps.tower[1]; lamp(b, [x, y, z], [x - 0.33, y, z - 0.2]); }
  kit.add(b, "Foot of the tower");
}

export function* buildStairHouse(kit) {
  const b = lining(), { door, windows } = stairHouse, deep = stairHouse.out - stairHouse.in, top = clock - thick;
  slab(b, eight(3.1), [FLUSH, gallery], [holes.gallery[0]], { top: "cement", under: "cement" });
  for (const [i, w] of walls(stairHouse.in).entries()) {
    const c = w.long / 2, open = i === gateSide, cut = open ? [c - door.half, c + door.half, gallery, door.head] : [c - windows.half, c + windows.half, ...windows.z];
    for (const [x0, x1, z0, z1] of [[0, cut[0], gallery, top], [cut[1], w.long, gallery, top], [cut[0], cut[1], gallery, cut[2]], [cut[0], cut[1], cut[3], top]]) if (z1 > z0 + 0.01) b.face("beads", w.put(x0, 0, z0), w.put(x1, 0, z0), w.put(x1, 0, z1), w.put(x0, 0, z1));
    toned(b, 0.85, () => {
      piece(b, WOOD, w.put, [0, open ? cut[0] : w.long], [0, 0.03], [gallery, gallery + 0.16]);
      if (open) piece(b, WOOD, w.put, [cut[1], w.long], [0, 0.03], [gallery, gallery + 0.16]);
      for (const x of [[cut[0] - 0.08, cut[0]], [cut[1], cut[1] + 0.08]]) piece(b, WOOD, w.put, x, [0, 0.03], [cut[2] - (open ? 0 : 0.06), cut[3] + 0.08]);
      piece(b, WOOD, w.put, [cut[0], cut[1]], [0, 0.03], [cut[3], cut[3] + 0.08]);
      for (const x of [cut[0], cut[1]]) b.face(WOOD, w.put(x, 0, cut[2]), w.put(x, -deep, cut[2]), w.put(x, -deep, cut[3]), w.put(x, 0, cut[3]));
      b.face(WOOD, w.put(cut[0], 0, cut[3]), w.put(cut[1], 0, cut[3]), w.put(cut[1], -deep, cut[3]), w.put(cut[0], -deep, cut[3]));
      b.face(WOOD, w.put(cut[0], 0, cut[2]), w.put(cut[1], 0, cut[2]), w.put(cut[1], -deep, cut[2]), w.put(cut[0], -deep, cut[2]));
      if (open) return;
      piece(b, WOOD, w.put, [cut[0] - 0.12, cut[1] + 0.12], [0, 0.07], [cut[2] - 0.05, cut[2]]);
      for (const x of [cut[0] + 0.025, c, cut[1] - 0.025]) piece(b, WOOD, w.put, [x - 0.02, x + 0.02], [-0.17, -0.12], [cut[2], cut[3]]);
      for (const z of [cut[2] + 0.03, (cut[2] + cut[3]) / 2, cut[3] - 0.03]) piece(b, WOOD, w.put, [cut[0], cut[1]], [-0.17, -0.12], [z - 0.025, z + 0.025]);
    });
    if (!open) glass(kit, w.put, c, (cut[2] + cut[3]) / 2, 2 * windows.half, cut[3] - cut[2], -0.145);
  }
  yield;
  for (let i = 1; i <= 5; i++) { flight(b, flights[`turn${i}`], { soffit: true }); banister(b, flights[`turn${i}`], -1); }
  for (const { z, path } of nooks) slab(b, path, [z - 0.08, z], [], { top: "slate", under: "cream" });
  for (const [p, q, z] of rails) if (z > gallery - 0.1 && z < clock - 0.1) railing(b, [...p, z], [...q, z]);
  { const [x, y, z] = lamps.tower[2]; lamp(b, [x, y, z], [x, ty + stairHouse.in, z - 0.2]); }
  { const [x, y, z] = lamps.tower[3]; lamp(b, [x, y, z], [tx - stairHouse.in, y, z - 0.2]); }
  kit.add(b, "Stair house");
}

export function* buildDome(kit) {
  const b = lining(), n = 32, [h0, h1] = holes.clock;
  // One hole for the last flight and the landing at its head.
  slab(b, circle(5.32, 32), [clock - thick, clock], [[h0[0], h0[1], h1[3], h1[2], h1[1], h1[0], h1[6], h1[5]]], { top: "boards" });
  for (let i = 1; i < dome.length; i++) {
    const [[r, z], [s, t]] = [dome[i - 1], dome[i]];
    for (let k = 0; k < n; k++) { const at = (q, h, a) => [tx + q * cos(((k + a) * 2 * PI) / n), ty + q * sin(((k + a) * 2 * PI) / n), h]; toned(b, 0.85 + 0.12 * ((k * 7 + i * 3) % 3) / 2, () => b.face("matched", at(r, z, 0), at(r, z, 1), at(s, t, 1), at(s, t, 0))); }
  }
  // The ribs, and rings that hold them together.
  for (let k = 0; k < 16; k++) {
    const a = ((k + 0.5) * PI) / 8, put = (p, u, z) => [tx + cos(a) * p - sin(a) * u, ty + sin(a) * p + cos(a) * u, z];
    for (let i = 1; i < dome.length; i++) { const [[r, z], [s, t]] = [dome[i - 1], dome[i]]; piece(b, "fir", (x, y, h) => put(r + (s - r) * h - y, x, z + (t - z) * h), [-0.05, 0.05], [0.0, 0.2], [0, 1], 1 + 2 + 4 + 8); }
  }
  for (const z of [clock + 0.02, 37.3, 39.6]) { const r = domeAt(z) - 0.2, m = 16, ring = (q, h) => Array.from({ length: m + 1 }, (_, i) => [tx + q * cos(((i + 0.5) * 2 * PI) / m), ty + q * sin(((i + 0.5) * 2 * PI) / m), h]); for (const [p, q] of [[ring(r, z), ring(r, z + 0.16)], [ring(r, z + 0.16), ring(r + 0.2, z + 0.16)], [ring(r + 0.2, z), ring(r, z)]]) for (let i = 0; i < m; i++) b.face("fir", p[i], p[i + 1], q[i + 1], q[i]); }
  yield;
  // The backs of the four clocks: a front of boards with the dial in it, and its sides.
  for (const [i, w] of walls(dial.at).entries()) {
    if (i % 2 === 0) continue;
    const c = w.long / 2, { half, r, z } = dial, high = 36.85, m = 20, ring = Array.from({ length: m + 1 }, (_, k) => [c - r * cos((k * PI) / m), r * sin((k * PI) / m)]), face = (...q) => b.face("matched", ...q.map(([x, h]) => w.put(x, 0, h)));
    face([c - half, clock], [c - r, clock], [c - r, high], [c - half, high]), face([c + r, clock], [c + half, clock], [c + half, high], [c + r, high]);
    for (let k = 1; k <= m; k++) { const [p, q] = [ring[k - 1], ring[k]]; face([p[0], z + p[1]], [q[0], z + q[1]], [q[0], high], [p[0], high]); face([p[0], clock], [q[0], clock], [q[0], z - q[1]], [p[0], z - p[1]]); }
    for (const s of [-1, 1]) { const deep = (h) => sqrt(domeAt(h) ** 2 - half ** 2) - dial.at; b.face("matched", w.put(c + s * half, 0, clock), w.put(c + s * half, -deep(clock), clock), w.put(c + s * half, -deep(clock + 2.1), clock + 2.1), w.put(c + s * half, 0, high)); }
    const hoop = (q, y) => Array.from({ length: 2 * m + 1 }, (_, k) => w.put(c - q * cos((k * PI) / m), y, z + q * sin((k * PI) / m)));
    for (const [p, y0, q, y1] of [[r + 0.09, 0, r + 0.07, 0.05], [r + 0.07, 0.05, r, 0.05], [r, 0.05, r, -0.08]]) b.surface("castGreen", [hoop(p, y0), hoop(q, y1)]);
    for (const s of [-1, 1]) piece(b, "fir", w.put, [c + s * half - 0.05, c + s * half + 0.05], [0, 0.1], [clock, high]);
    piece(b, "fir", w.put, [c - half, c + half], [0, 0.1], [high - 0.1, high]);
    // Behind each dial a pipe with burners, for the hours of the dark, and the gear at the end of its rod.
    b.pipe("brass", [w.put(c - 0.95, 0.16, clock + 0.02), w.put(c - 0.95, 0.16, z - 0.55), w.put(c + 0.75, 0.16, z - 0.55)], 0.012, { bend: 0.08, n: 6 });
    for (const x of [-0.6, 0, 0.6]) { b.turned("brass", w.put(c + x, 0.16, z - 0.55), w.put(c + x, 0.16, z - 0.42), [[0, 0.012], [0.4, 0.026], [0.6, 0.014], [1, 0.03]], 8); b.turned("porcelain", w.put(c + x, 0.16, z - 0.43), w.put(c + x, 0.16, z - 0.24), [[0, 0.03], [0.4, 0.055], [1, 0.035]], 10); }
    b.rod("bright", w.put(c, -0.04, z), w.put(c, 0.24, z), 0.02, 0.02, 8), b.turned("brass", w.put(c, 0.17, z), w.put(c, 0.23, z), [[0, 0.12], [1, 0.05]], 16, 1);
    b.rod("bright", w.put(c, 0.24, z), w.put(c, 0.24, works.rods), 0.014, 0.014, 6);
    b.turned("brass", w.put(c, 0.24, works.rods - 0.06), w.put(c, 0.24, works.rods), [[0, 0.03], [1, 0.08]], 14, 1);
    b.rod("bright", w.put(c, 0.24, works.rods), [...works.at, works.rods], 0.014, 0.014, 6);
    kit.dial(w.put(c, -0.05, z), across(w.put), [0, 0, 1], 2 * r, 2 * r);
  }
  {
    // The works: two frames of iron with the wheels between them, a drum with the cord of its weight, and the pendulum.
    const { at: [x, y], half: [u, v], rods } = works, z = clock, p = (a, c, h) => [x + a, y + c, z + h];
    b.block("fir", [x - u, x + u], [y - v, y + v], [z, z + 0.12], 0.01);
    for (const c of [-v + 0.06, v - 0.06]) {
      for (const s of [-1, 1]) b.pipe("castGreen", [p(s * (u - 0.06), c, 0.12), p(s * (u - 0.1), c, 0.55), p(s * (u - 0.2), c, 1.02), p(0, c, 1.3)], 0.026, { bend: 0.16, n: 8 });
      for (const h of [0.52, 0.9]) b.rod("castGreen", p(-u + 0.12, c, h), p(u - 0.12, c, h), 0.02, 0.02, 7);
      b.ball("brass", p(0, c, 1.33), 0.035, 8);
    }
    for (const [a, h, r, c, n] of [[-0.16, 0.6, 0.24, 0.1, 30], [0.17, 0.66, 0.17, 0.02, 24], [0.02, 0.98, 0.13, -0.08, 20]]) {
      b.rod("bright", p(a, -v + 0.02, h), p(a, v - 0.02, h), 0.014, 0.014, 8);
      b.ring("brass", p(a, c, h), [0, 1, 0], r, 0.016, n, 5);
      for (let k = 0; k < 5; k++) { const w = (k * 2 * PI) / 5; b.rod("brass", p(a, c, h), p(a + r * cos(w), c, h + r * sin(w)), 0.011, 0.009, 5); }
    }
    b.turned("fir", p(-0.16, -0.2, 0.6), p(-0.16, 0.04, 0.6), [[0, 0.13], [0.06, 0.13], [0.08, 0.1], [0.92, 0.1], [0.94, 0.13], [1, 0.13]], 16, 1);
    b.rod("rope", p(-0.26, -0.08, 0.6), p(-0.26, -0.08, 0), 0.008, 0.008, 5);
    b.rod("fir", p(0.3, -v - 0.02, 0.98), p(0.34, -v - 0.02, 0.2), 0.012, 0.012, 6), b.turned("brass", p(0.34, -v - 0.05, 0.24), p(0.34, -v + 0.01, 0.24), [[0, 0.05], [0.4, 0.11], [0.6, 0.11], [1, 0.05]], 18, 1);
    b.rod("bright", p(0.02, -0.08, 1.1), [x, y, rods], 0.016, 0.016, 7), b.turned("brass", [x, y, rods - 0.1], [x, y, rods + 0.06], [[0, 0.04], [0.3, 0.13], [0.45, 0.13], [0.5, 0.06], [1, 0.09]], 18, 1);
  }
  // The stair along the north side, the shelf, and the steep steps from there.
  flight(b, flights.dome, { riser: "fir", tread: "boards", string: "fir", under: "fir" });
  slab(b, ledge, [shelf - 0.1, shelf], [], { top: "boards", under: "fir", edge: "fir" });
  const l = flights.ladder, slope = l.rise / l.tread;
  for (let k = 0; k < l.n - 1; k++) piece(b, "fir", (s, c, h) => onFlight(l, s, c, h), [k * l.tread - 0.05, (k + 1) * l.tread + 0.02], [-0.31, 0.31], [(k + 1) * l.rise - 0.035, (k + 1) * l.rise]);
  for (const s of [-1, 1]) piece(b, "fir", (x, c, h) => onFlight(l, x, c, h + x * slope), [-0.12, l.run], [s * 0.33 - 0.02, s * 0.33 + 0.02], [-0.06, 0.42]);
  for (const [name, high] of [["dome", 0.95], ["ladder", 1]]) for (const way of [1, -1]) {
    const f = flights[name], at = (s, h) => onFlight(f, s, way * f.half, h);
    toned(b, 0.8, () => { b.pipe(WOOD, [at(0, f.rise + high), at(f.run, f.rise * f.n + high)], 0.028, { n: 8 }); for (let i = 0; i <= 4; i++) { const s = (f.run * i) / 4, h = f.rise + (s * f.rise) / f.tread; b.rod(WOOD, at(s, h - 0.1), at(s, h + high), 0.022, 0.022, 6); } });
  }
  const strut = (x, y, z) => b.box("fir", [x - 0.06, x + 0.06], [y - 0.06, y + 0.06], [clock, z]);
  strut(ledge[0][0] + 0.12, ledge[0][1] + 0.15, shelf - 0.1), strut(ledge[2][0] - 0.1, ledge[2][1] + 0.12, shelf - 0.1), strut(ledge[3][0] - 0.1, ledge[3][1] - 0.1, shelf - 0.1), strut(ledge[4][0] + 0.1, ledge[4][1] - 0.1, shelf - 0.1);
  for (const [p, q, z] of rails) if (z > clock - 0.1 && z < lookout - 0.1) (z < clock + 0.1 ? railing(b, [...p, z], [...q, z]) : toned(b, 0.8, () => { b.pipe(WOOD, [[...p, z + 0.98], [...q, z + 0.98]], 0.028, { n: 8 }); b.pipe(WOOD, [[...p, z + 0.5], [...q, z + 0.5]], 0.02, { n: 6 }); for (const a of [p, q]) b.rod(WOOD, [...a, z], [...a, z + 1], 0.024, 0.024, 6); }));
  lamp(b, lamps.tower[4], 39.9);
  kit.add(b, "Dome");
}

export function buildLantern(kit) {
  const b = lining(), a = lantern.r * cos(PI / 8);
  slab(b, eight(a + 0.03), [lookout - 0.1, lookout], [hatch], { top: "boards", under: "fir", edge: "fir" });
  slab(b, circle(2.12, 24), [40.76, lookout - 0.1], [hatch], { top: "fir", under: "matched", edge: "fir" });
  // The breast of the lantern, with a ledge to lean on.
  for (const w of walls(a - 0.02)) { b.face("beads", w.put(0, 0, lookout), w.put(w.long, 0, lookout), w.put(w.long, 0, lantern.sill), w.put(0, 0, lantern.sill)); toned(b, 0.9, () => piece(b, WOOD, w.put, [0, w.long], [-0.1, 0.07], [lantern.sill - 0.02, lantern.sill + 0.02])); }
  for (const [p, q, z] of rails) if (z > lookout - 0.1) railing(b, [...p, z], [...q, z], { high: 0.8, posts: 0 });
  kit.add(b, "Lantern");
}

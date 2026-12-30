import { backDoor, crossDoor, largeDoors, rooms, service, thickness } from "./residencePlan.js";
import { plate } from "../machinery/workshop.js";
import { chance } from "../power/powerWalls.js";
import { balustrade, frame, leaf, lining, newel, piece, plaster, side, toned, WOOD, without } from "../hotel/hotelWood.js";
import { bracketed, clockHands, cradle, crate, cushion, dial, drawers, framed, hatBox, hats, mirror, oilLamp, set, spyglass, vase, wheel } from "./furnish.js";
import { boarded, corners, curtains, deck, flight, fronted, pane, papered, sash, skirting, spandrel } from "./joinery.js";
import { sheets } from "./surfaces.js";
import { arch, attic, bellAt, bench, boards, chest, flights, front, gate, hall, hatch, hatStand, high, lamps, landing, levels, oculus, parlour, rows, tower, upper, windows } from "./towerPlan.js";
import { ABOVE, pivot } from "./sighting.js";
import { when } from "../time.js";
// The rooms on the way up: the hall behind the front door, the landing over it, the attic, the
// inside of the tower and the little room under its bell. The parlour is in parlour.js. All of
// it is a guess, in the joinery that the mill of the owners sold.
const { p: P, q: Q, mid: [cx, cy] } = tower, X = (p) => cx + p, Y = (q) => cy + q;
const { first, second, third, fourth, ladder } = flights;
// A wall as one sees it who stands before it, with x from the place c along it to the right.
export const seen = ({ put }, c) => (x, y, z) => put(c - x, y, z);

// --- The hall and the landing over it. ---
export function buildHouse(kit) {
  const b = lining(), g = lining(), sheet = sheets(kit), [x0, x1] = hall.x, [y0, y1] = hall.y, top = upper.high, U = levels.upper;
  const W = side([x0, y0], [x1, y0]), S = side([x1, y0], [x1, y1]), E = side([x1, y1], [x0, y1]), N = side([x0, y1], [x0, y0]), long = y1 - y0, broad = x1 - x0;
  const dress = (wall, x, z, cuts, more) => papered(b, sheet, wall.put, x, z, cuts, more);
  const gx = gate.x.map((x) => x - x0), over = [gate.head + 0.1, gate.head + 0.5], open = parlour.door.map((y) => y - y0), back = backDoor.map(y=>y-y0), rear = service.map(x=>x1-x).reverse(), head = parlour.head;
  dress(W, [0, broad], [0, hall.high], [[gx[0] - 0.02, gx[1] + 0.02, 0, over[1]]]);
  dress(S, [0, long], [0, hall.high], [open, back].map((q) => [...q, 0, head]));
  dress(E, [0, broad], [0, hall.high], [[...rear, 0, 2.2]]);
  // The wall beside the stairs goes on through the well: the paper without a border, and boards
  // that climb with the steps.
  toned(b, 0.8, () => plaster(b, N.put, [0, long], [0, top], [], "plaster", -0.02));
  sheet.wall("hall", N.put, [0, long], [0, top - 0.49], { y: -0.005 });
  dress(N, [0, y1 - first.to], [0, hall.high], []), dress(N, [y1 - first.from, long], [0, hall.high], []);
  for (const f of [first, second]) {
    const run = (f.n - 1) * f.tread, at = (x, y, h) => [f.side[0] + y, f.from + x, f.z + f.rise + (x * f.rise) / f.tread + h];
    toned(b, 0.72, () => b.face("beads", at(0, 0.006, -0.3), at(run, 0.006, -0.3), at(run, 0.006, 0.95), at(0, 0.006, 0.95)));
    toned(b, 0.7, () => { piece(b, WOOD, at, [0, run], [0, 0.03], [0.94, 0.99]); piece(b, WOOD, at, [0, run], [0, 0.047], [0.99, 1.01]); piece(b, WOOD, at, [-0.04, 0.02], [0, 0.034], [-f.rise, 1.02]); });
  }
  papered(b, sheet, N.put, [0, long], [top - 0.49, top], [], { dado: 0, skirt: 0 });
  for (const x of [[0, y1 - first.to], [y1 - second.from, long]]) dress(N, x, [U, top], []);
  // Doors: that of the parlour stands open, see parlour.js.
  toned(b, 0.7, () => frame(b, S.put, open, [0, head], 0.12, true, false, 0.1));
  frame(b, S.put, back, [0, head], 0.1, true, false, thickness);
  frame(b, E.put, rear, [0, 2.2], 0.1, true, false, thickness);

  // The front door, both leaves open, and the light over it.
  toned(b, 0.8, () => {
    const deep = front - y0;
    for (const [a, c] of [[gx[0] - 0.12, gx[0]], [gx[1], gx[1] + 0.12]]) piece(b, WOOD, W.put, [a, c], [0, 0.04], [0, over[1] + 0.12]);
    piece(b, WOOD, W.put, [gx[0] - 0.12, gx[1] + 0.12], [0, 0.04], [over[1], over[1] + 0.12]);
    piece(b, WOOD, W.put, gx, [deep, 0.03], [gate.head, over[0]]);
    for (const x of [[gx[0] - 0.02, gx[0]], [gx[1], gx[1] + 0.02]]) piece(b, WOOD, W.put, x, [deep, 0.02], [0, over[1]]);
    piece(b, WOOD, W.put, gx, [deep, 0.0], [over[1] - 0.02, over[1]]);
    piece(b, "stone", W.put, gx, [deep - 0.02, 0.03], [-0.03, 0.012]);
  });
  sky(kit, W.put, gx, [over[0], over[1]], -0.06);
  const wide = (gx[1] - gx[0]) / 2, leaves = { rows: [0.3, 0.2, 0.5], glass: 0.5, knob: wide - 0.07 };
  toned(b, 0.72, () => {
    for (const put of [(x, d, z) => [gate.x[0] - 0.01 - x, y0 + 0.045 + d, z], (x, d, z) => [gate.x[1] + d, y0 + x, z]]) { leaf(b, put, wide, [0.015, gate.head - 0.01], leaves); pane(kit, put, [0.1, wide - 0.1], [1.2, gate.head - 0.12], 0); }
  });

  // Floors and ceilings.
  deck(b, [x0, x1, y0, y1], 0, { deep: 0.06 });
  deck(b, [x0, x1, front, y0], 0.005, { deep: 0.04, along: "x" });
  boards.upper.forEach((r) => deck(b, r, U, { deep: U - hall.high }));
  // The wall goes on up past the floor of the attic.
  toned(b, 0.95, () => plaster(b, N.put, [y1 - second.to - 0.02, y1 - 0.25], [top, levels.attic], [], "plaster"));
  toned(b, 0.95, () => { for (const [a, c, e, f] of without([x0, x1, y0, y1], [[...second.side, 0.27, second.to]])) b.face("plaster", [a, e, top], [a, f, top], [c, f, top], [c, e, top]); });
  // The edges of both wells.
  const lip = (x, y, z) => toned(b, 0.85, () => b.box("cream", x, y, z));
  lip([first.side[1] - 0.02, first.side[1]], [-0.62, first.to], [hall.high, U - 0.03]);
  lip([first.side[0], first.side[1]], [first.to - 0.02, first.to], [hall.high, U - 0.03]);

  // The stairs, with a carpet and a post at the foot of each.
  flight(b, first, { sheet }), flight(b, second, { sheet });
  const ws = first.side[1] - first.side[0], under = (x, y, z) => [first.side[1] + 0.006 + y, first.from + x, z];
  spandrel(b, first, ws + 0.005, 0);
  // A cupboard under them.
  toned(b, 0.66, () => { leaf(b, (x, d, z) => under(3.95 + x, 0.008 + d * 0.8, z), 0.68, [0.12, 1.92], { rows: [0.42, 0.58], knob: 0.6 }); frame(b, under, [3.95, 4.63], [0.12, 1.92], 0.09, false, false, 0.01); });
  dress(side([x1, first.to + 0.02], [x0, first.to + 0.02]), [broad - ws, broad], [0, hall.high], []);
  const post = (x, y, z, h = 1.08) => newel(b, [x, y], z, z + h, 0.055, 0.66, 0.05), e = first.side[1] - 0.02;
  post(e, first.from - 0.06, 0, 1.2);
  post(e, second.from - 0.06, U, 1.15);
  const rail = (p, q, more) => balustrade(b, p, q, { tone: 0.66, foot: 0.07, ...more });
  // The rail of the first flight ends where the ceiling comes down to it.
  rail([e, first.from, first.rise], [e, first.from + 9 * first.tread, 10 * first.rise], { high: 0.84 });
  rail([e, second.from, U + second.rise], [e, second.from + 10 * second.tread, U + 11 * second.rise], { high: 0.84 });

  // The landing returns under the head of the second flight.
  post(e, first.to, U);
  rail([e, second.from + 10 * second.tread, U + 11 * second.rise], [e, second.to, second.top], {high:0.84});

  // The small chamber has the window over the porch. Both large rooms open off the landing.
  const { x: lx, half, z: lz } = windows.landing, wx = [lx - half - x0, lx + half - x0], openings = largeDoors.map(run => run.map(y=>y-y0));
  dress(W, [0, broad], [U, top], [[...wx, ...lz]]);
  sash(kit, b, W.put, wx, lz, { bars: 1 });
  curtains(b, sheet, W.put, wx, lz, { drapes: "moss", floor: U + 0.02, y: 0.085 });
  dress(S, [0, long], [U, top], openings.map((q) => [...q, U, 6.2]));
  for (const q of openings) frame(b, S.put, q, [U, 6.2], 0.1, true, false, thickness);
  const bathWindow = [0.34,1.12,4.98,6.36];
  dress(E, [0, broad], [U, top], [bathWindow]);
  sash(kit,b,E.put,bathWindow.slice(0,2),bathWindow.slice(2));
  sky(kit,E.put,bathWindow.slice(0,2),bathWindow.slice(2));
  // The small bedroom is over the entrance. The bathroom sits at the
  // opposite end. Both borrow the original landing walls and floor.
  for (const [y, dir] of [[rooms.small[3],1], [rooms.bath[2],-1]]) {
    for (const [depth,sign] of [[0,-dir],[dir*thickness,dir]]) {
      const put = (x,d,z) => [x, y+depth+sign*d, z];
      papered(b,sheet,put,[x0,x1],[U,top],[[...crossDoor,U,6.2]]);
      frame(b,put,crossDoor,[U,6.2],0.082,true,false,depth ? 0.01 : thickness);
    }
  }
  // Runners of carpet.
  for (const [y, z] of [[[-4.95, 5.83], 0.006], [[-1.65, 3.48], U + 0.006]]) sheet.face("runner", [[-2.13, y[0], z], [-1.51, y[0], z], [-1.51, y[1], z], [-2.13, y[1], z]], [[0, 0], [0.62, 0], [0.62, y[1] - y[0]], [0, y[1] - y[0]]]);

  // --- What stands and hangs there. ---
  hats(kit, b, g, set([x1 - 0.13 - 0.004, (hatStand[2] + hatStand[3]) / 2, 0], 1));
  const south = (y) => seen(S, y - y0), north = (y) => seen(N, y1 - y);
  framed(kit, b, g, south(-1.93), 0, 1.72, 0.5, 0.331, "harbor-1869"), framed(kit, b, g, south(-0.5), 0, 1.72, 0.5, 0.309, "snow-1880");
  const step = (y) => ((y - first.from) / first.tread) * first.rise;
  for (const [y, name, h] of [[-2.35, "hotel", 0.361], [-1.35, "panorama-1878", 0.291]]) framed(kit, b, g, north(y), 0, step(y) + 1.88, 0.5, h, name);
  for (const i of [0, 1]) bracketed(b, g, lamps[i].slice(0, 3), x1 - lamps[i][0]);
  // A chest on the landing, with a glass over it, a ewer and books.
  const box = set([(chest[0] + chest[1]) / 2, (chest[2] + chest[3]) / 2, U], 1), glass = south((chest[2] + chest[3]) / 2);
  toned(b, 0.95, () => drawers(b, box, 0.88, 0.42, 0.86));
  mirror(kit, b, g, glass, [-0.22, 0.22], [U + 1.22, U + 1.9], 0.02);
  for (const [x, z] of [[[-0.27, 0.27], [1.9, 1.95]], [[-0.27, 0.27], [1.17, 1.22]], [[-0.27, -0.22], [1.22, 1.9]], [[0.22, 0.27], [1.22, 1.9]]]) piece(b, "walnut", glass, x, [0, 0.045], z.map((v) => v + U));
  toned(b, 1, () => piece(b, "linen", box, [-0.3, 0.3], [-0.15, 0.17], [0.86, 0.863]));
  vase(b, box, [-0.12, 0], 0.863, 0.27), b.turned("porcelain", box(0.1, 0.02, 0.863), box(0.1, 0.02, 0.95), [[0, 0.07], [0.1, 0.07], [0.5, 0.13], [1, 0.17], [0.96, 0.16], [0.3, 0.06]], 24);
  // The clock over the door at the back keeps the hour of the walk.
  const moves = kit.moving(), c = (rear[0] + rear[1]) / 2, clock = seen(E, c), z = 2.86;
  b.turned("walnut", clock(0, 0, z), clock(0, 0.06, z), [[0, 0.27], [0.4, 0.27], [0.7, 0.245], [1, 0.235], [0.9, 0.205]], 36);
  b.ring("brass", clock(0, 0.056, z), [0, 1, 0], 0.206, 0.007, 36, 6);
  piece(b, "walnut", clock, [-0.13, 0.13], [0, 0.05], [z - 0.46, z - 0.2]), piece(b, "gilt", clock, [-0.08, 0.08], [0.05, 0.053], [z - 0.4, z - 0.29]);
  kit.hang(plate(kit.paper(dial()), clock(0, 0.05, z), [-E.put(1, 0, 0)[0] + E.put(0, 0, 0)[0], 0, 0], [0, 0, 1], 0.41, 0.41));
  const tell = clockHands(kit, moves, clock, [0, 0.053, z], 0.18);
  kit.add(b, "Hall and landing"), kit.clear(g, "Glass of the hall"), sheet.done("Hall");
  return { show: () => tell(when.hour) };
}
// The evening over the front door, where the shell of the house has a painted light.
export function sky(kit, put, [x0, x1], [z0, z1], y = -0.075) {
  const o = put(0, 0, 0), r = put(1, 0, 0).map((v, i) => v - o[i]);
  kit.hang(plate(kit.sky, put((x0 + x1) / 2, y, (z0 + z1) / 2), r, [0, 0, 1], x1 - x0, z1 - z0));
}

// --- The attic, a long room under the flat of the roof. ---
export function buildAttic(kit) {
  const b = lining(), g = lining(), sheet = sheets(kit), [x0, x1] = attic.x, [y0, y1] = attic.y, z = levels.attic, top = attic.high;
  boards.attic.forEach((r) => deck(b, r, z, { deep: 0.1, tone: 0.85 }));
  const W = side([x0, y0], [x1, y0]), S = side([x1, y0], [x1, y1]), E = side([x1, y1], [x0, y1]), N = side([x0, y1], [x0, y0]);
  const ax = arch.x.map((x) => x - x0), gap = [...ax, z, arch.head];
  for (const [wall, long, cuts] of [[W, x1 - x0, [gap]], [S, y1 - y0, []], [E, x1 - x0, []], [N, y1 - y0, []]]) {
    boarded(b, wall.put, [0, long], [z, top], cuts, { paint: "planks", tone: 1 });
    for (const [a, c] of without([0, long, z, z + 0.1], cuts)) toned(b, 0.75, () => piece(b, "matched", wall.put, [a, c], [0, 0.02], [z, z + 0.14]));
    // Studs show at the corners, and a rail with pegs.
    for (const x of [0.05, long - 0.05]) toned(b, 0.8, () => piece(b, "fir", wall.put, [x - 0.05, x + 0.05], [0, 0.07], [z, top]));
  }
  toned(b, 0.75, () => b.face("planks", [x0, y0, top], [x0, y1, top], [x1, y1, top], [x1, y0, top]));
  for (let x = x0 + 0.35; x < x1; x += 0.61) toned(b, 0.75 + 0.15 * chance(x, 3), () => { for (let i = 0; i < 4; i++) b.box("fir", [x - 0.028, x + 0.028], [i, i + 1].map((k) => y0 + ((y1 - y0) * k) / 4), [top - 0.14, top]); });
  // The way into the tower, cased on this side.
  toned(b, 0.8, () => { frame(b, W.put, ax, [z, arch.head], 0.11, true, false, 0.085); });
  // The rail round the stairs.
  const e = second.side[1] + 0.03, rail = (p, q) => balustrade(b, p, q, { tone: 0.62, foot: 0.07, high: 0.9 });
  newel(b, [e, second.to - 0.06], z, z + 1.05, 0.05, 0.62, 0.045);
  newel(b, [e, 0.25], z, z + 1.05, 0.05, 0.62, 0.045);
  rail([e, second.to - 0.1, z], [e, 0.29, z]);
  rail([e, 0.25, z], [x0, 0.25, z]);
  toned(b, 0.6, () => { b.box("cream", [second.side[1], second.side[1] + 0.02], [0.27, second.to], [upper.high, z - 0.03]); b.box("cream", second.side, [0.25, 0.27], [upper.high, z - 0.03]); });

  // --- What a house puts under its roof. ---
  // The chimney of the parlour comes through, in rough brick.
  toned(b, 0.72, () => b.box("bricks", [2.95, x1], [-0.1, 1.3], [z, top]));
  toned(b, 0.8, () => { b.box("fir", [2.9, x1], [-0.17, -0.1], [top - 0.14, top]); b.box("fir", [2.9, x1], [1.3, 1.37], [top - 0.14, top]); });
  const trunk = (put, w, d, h, paint) => {
    toned(b, 0.9, () => {
      piece(b, paint, put, [-w / 2, w / 2], [-d / 2, d / 2], [0.02, h * 0.68]);
      const lid = Array.from({ length: 11 }, (_, i) => { const t = (i * Math.PI) / 10; return [-Math.cos(t) * (d / 2), h * 0.69 + Math.sin(t) * h * 0.31]; });
      b.surface(paint, lid.map(([y, q]) => [put(-w / 2, y, q), put(w / 2, y, q)]));
      for (const s of [-1, 1]) for (let i = 1; i < lid.length; i++) b.face(paint, put((s * w) / 2, 0, h * 0.69), put((s * w) / 2, ...lid[i - 1]), put((s * w) / 2, ...lid[i]));
      for (const x of [-0.36, 0, 0.36]) { for (let i = 1; i < lid.length; i++) { const at = (q, o) => put(x * w + q, lid[i - o][0] * 1.02, lid[i - o][1] + 0.006); b.face("ash", at(-0.022, 0), at(0.022, 0), at(0.022, 1), at(-0.022, 1)); } piece(b, "ash", put, [x * w - 0.022, x * w + 0.022], [d / 2, d / 2 + 0.008], [0.02, h * 0.68]); }
      for (const [a, c] of [[0, 0.05], [h * 0.62, h * 0.72]]) piece(b, "bronze", put, [-w / 2 - 0.004, w / 2 + 0.004], [d / 2, d / 2 + 0.006], [a + 0.01, c]);
      piece(b, "brass", put, [-0.045, 0.045], [d / 2 + 0.006, d / 2 + 0.013], [h * 0.52, h * 0.78]);
      for (const s of [-1, 1]) b.pipe("leather", [put(s * (w / 2 + 0.003), -0.1, h * 0.45), put(s * (w / 2 + 0.03), -0.05, h * 0.42), put(s * (w / 2 + 0.03), 0.05, h * 0.42), put(s * (w / 2 + 0.003), 0.1, h * 0.45)], 0.009, { bend: 0.03, n: 6 });
    });
  };
  const at = (x, y, turn = 3, h = 0) => { const put = set([x, y > 2 ? y + 2.14 : y, z + h], turn), k = 0.08 * (chance(x, y) - 0.5), c = Math.cos(k), s = Math.sin(k); return (u, v, w) => put(u * c - v * s, u * s + v * c, w); };
  trunk(at(2.72, 2.55), 0.95, 0.52, 0.66, "leather"), trunk(at(2.7, 2.62, 3, 0.665), 0.62, 0.36, 0.33, "claret");
  crate(kit, b, at(1.45, 2.6), 0.86, 0.5, 0.52, ["STETSON & POST", "SEATTLE, W. T."]), crate(kit, b, at(1.32, 2.66, 3, 0.525), 0.56, 0.36, 0.36, ["CRACKERS"], { tone: 0.95 });
  crate(kit, b, at(-0.25, 2.66), 0.7, 0.52, 0.46, ["SAN FRANCISCO", "THIS SIDE UP"], { tone: 0.62 });
  hatBox(b, at(-0.35, 2.66, 3, 0.47), [0, 0], 0, 0.17, 0.2, "slate"), hatBox(b, at(-0.33, 2.67, 3, 0.68), [0, 0], 0, 0.14, 0.15, "wine");
  cradle(b, at(-1.45, 2.65)), wheel(b, at(-2.75, 2.72));
  // A carpet that somebody has rolled up, and pictures that nobody hangs up again.
  toned(b, 0.9, () => { b.turned("claret", [3.08, -2.6, z + 0.14], [3.08, -0.45, z + 0.14], [[0, 0], [0, 0.125], [0.02, 0.135], [0.98, 0.135], [1, 0.125], [1, 0]], 20); for (const r of [0.1, 0.07, 0.04]) b.ring("cream", [3.08, -0.447, z + 0.14], [0, 1, 0], r, 0.003, 18, 4); for (const y of [-2.1, -0.9]) b.ring("rope", [3.08, y, z + 0.14], [0, 1, 0], 0.137, 0.008, 20, 5); });
  for (const [i, h] of [[0, 0.75], [1, 0.6], [2, 0.45]]) { const lean = (x, o, u) => [2.9 - i * 0.05 - o - 0.0 + u * 0.09, -0.82 + x, z + u]; for (const q of [[[-0.3, -0.25], [0, h]], [[0.25, 0.3], [0, h]], [[-0.25, 0.25], [0, 0.05]], [[-0.25, 0.25], [h - 0.05, h]]]) piece(b, i % 2 ? "gilt" : "walnut", lean, q[0], [0, 0.025], q[1]); piece(b, "drab", lean, [-0.26, 0.26], [0, 0.006], [0.03, h - 0.03]); }
  // Hops and herbs that dry under the joists.
  [[1.85, -1.4], [2.45, -1.2], [2.15, -2.4]].forEach(([x, y], i) => { const h = top - 0.16; b.rod("rope", [x, y, h], [x, y, h + 0.1], 0.003, 0.003, 4); for (let k = 0; k < 26; k++) { const w = k * 2.4, r = 0.035 + 0.075 * chance(k, i), l = 0.22 + 0.16 * chance(i, k); toned(b, 0.8 + chance(k, 4), () => { b.rod("fern", [x, y, h], [x + r * Math.cos(w), y + r * Math.sin(w), h - l], 0.002, 0.005, 4); b.ball(i === 1 ? "olive" : "fern", [x + r * Math.cos(w), y + r * Math.sin(w), h - l], 0.017, 4); }); } });
  // The table with the lamp, a mending basket and a book.
  const table = set([0.875, 1.125, z], 1), T = 0.735;
  toned(b, 0.9, () => { piece(b, "walnut", table, [-0.29, 0.29], [-0.44, 0.44], [T - 0.03, T]); for (const x of [-0.23, 0.23]) for (const y of [-0.38, 0.38]) b.turned("walnut", table(x, y, 0), table(x, y, T - 0.03), [[0, 0.018], [0.1, 0.028], [0.4, 0.02], [0.75, 0.03], [1, 0.03]], 10); piece(b, "walnut", table, [-0.25, 0.25], [-0.4, 0.4], [T - 0.13, T - 0.03]); });
  const [ax_, ay, az] = lamps[2];
  oilLamp(b, g, [ax_, ay, az], { foot: az - 0.17 - z - T, shade: true });
  b.turned("rope", [0.62, 1.2, z + T], [0.62, 1.2, z + T + 0.12], [[0, 0.09], [0.5, 0.12], [1, 0.125], [0.95, 0.115], [0.4, 0.1]], 20); for (const [x, y, p] of [[0.6, 1.23, "claret"], [0.66, 1.17, "cream"], [0.6, 1.14, "slate"]]) b.ball(p, [x, y, z + T + 0.12], 0.042, 7);
  toned(b, 1, () => { b.block("green", [1.1, 1.24], [0.92, 1.12], [z + T, z + T + 0.03], 0.003); });
  sheet.face("rug", [[-0.35, -1.9, z + 0.005], [1.05, -1.9, z + 0.005], [1.05, 0.1, z + 0.005], [-0.35, 0.1, z + 0.005]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  kit.add(b, "Attic"), kit.clear(g, "Glass of the attic"), sheet.done("Attic");
}

// --- Within the tower: a turning stair to the gallery, and the ladder from there. ---
export function buildTower(kit) {
  const b = lining(), sheet = sheets(kit), o = lining(), z = levels.attic, g = levels.gallery, top = levels.bell - 0.16;
  const corner = [[-P, -Q], [P, -Q], [P, Q], [-P, Q]].map(([p, q]) => [X(p), Y(q)]), walls = corner.map((c, i) => side(c, corner[(i + 1) % 4]));
  const [W, S, E, N] = walls, w = 2 * P, way = arch.x.map((x) => X(P) - x).sort((p, q) => p - q), at = (x) => x - X(-P);
  const lights = windows.tower.map((q) => [at(q.x - q.half), at(q.x + q.half), ...q.z]), ex = at(windows.eye.x), eh = 0.24, ez = windows.eye.z, gap = [...way, z, arch.head];
  boarded(b, W.put, [0, w], [z, top], [...lights, [ex - eh, ex + eh, ez - eh, ez + eh]]);
  boarded(b, S.put, [0, 2 * Q], [z, top]), boarded(b, E.put, [0, w], [z, top], [gap]), boarded(b, N.put, [0, 2 * Q], [z, top]);
  for (const q of lights) { sash(kit, b, W.put, q.slice(0, 2), q.slice(2), { wide: 0.08, head: "round", cap: false, foot: false }); curtains(b, sheet, W.put, q.slice(0, 2), q.slice(2), { lace: 0.62 }); }
  // The round light by the gallery.
  const r = 0.215;
  toned(b, 0.8, () => { corners(b, W.put, ex, ez, r, eh + 0.004, eh + 0.004, -0.004, -Math.PI / 2); for (let i = 0; i < 32; i++) { const [p, q] = [i, i + 1].map((k) => (k * Math.PI) / 16), f = (v, k, y) => W.put(ex + k * Math.cos(v), y, ez + k * Math.sin(v)); b.face(WOOD, f(p, r, 0.03), f(q, r, 0.03), f(q, r + 0.075, 0.03), f(p, r + 0.075, 0.03)); b.face(WOOD, f(p, r, 0.03), f(q, r, 0.03), f(q, r, -0.02), f(p, r, -0.02)); b.face(WOOD, f(p, r + 0.075, 0.03), f(q, r + 0.075, 0.03), f(q, r + 0.075, 0), f(p, r + 0.075, 0)); } });
  pane(kit, W.put, [ex - r * 0.72, ex + r * 0.72], [ez - r * 0.72, ez + r * 0.72], -0.05);
  // The ceiling of the gallery reaches farther than the floor above it.
  const rim = [X(-rows[0][0]), X(rows[0][0]), Y(-rows[0][1]), Y(rows[0][1])];
  toned(b, 0.8, () => { for (const [a, c, e, f] of without([X(-P), X(P), Y(-Q), Y(Q)], [rim])) b.box("planks", [a, c], [e, f], [top, top + 0.03]); });
  // The passage through the wall of the tower.
  toned(b, 0.8, () => { frame(b, E.put, way, [z, arch.head], 0.09, false, false, 0.085); });
  skirting(b, S.put, [0, 2 * Q], z), skirting(b, N.put, [0, 2 * Q], z), skirting(b, W.put, [0, w], z);
  toned(b, 0.8, () => { for (const { put, long } of [W, S, E, N]) { piece(b, WOOD, put, [0, long], [0, 0.05], [top - 0.05, top]); piece(b, WOOD, put, [0, long], [0, 0.03], [top - 0.09, top - 0.05]); } });

  deck(b, [X(-P), X(P), Y(-Q), Y(Q)], z, { deep: 0.1 });
  deck(b, [...arch.x, ...arch.y], z + 0.003, { along: "x", deep: 0.05 });
  boards.gallery.forEach((q) => deck(b, q, g, { deep: 0.16, under: "planks" }));
  // The first flight up the north wall, the landing in the corner, the second along the east.
  const w3 = third.side[1] - third.side[0], rail = (p, q, more) => balustrade(b, p, q, { tone: 0.66, foot: 0.07, high: 0.82, ...more }), e = third.side[1] - 0.02;
  flight(b, third), flight(b, fourth), spandrel(b, third, w3 + 0.005, z);
  deck(b, [landing.x[0], landing.x[1] + 0.02, ...landing.y], landing.z, { deep: 0.12 });
  // What is under the landing and the second flight is closed off.
  spandrel(b, fourth, -0.006, z, -1);
  toned(b, 0.72, () => b.face("beads", [fourth.to, Y(0.72), z], [fourth.to, Y(Q), z], [fourth.to, Y(Q), g - 0.16], [fourth.to, Y(0.72), g - 0.16]));
  newel(b, [e, third.from - 0.05], z, z + 1.12, 0.05, 0.66, 0.045);
  newel(b, [e, Y(0.74)], landing.z - 0.1, landing.z + 1.1, 0.045, 0.66, 0.045);
  rail([e, third.from, z + third.rise], [e, Y(0.7), landing.z]);
  rail([X(-0.7), Y(0.74), landing.z + fourth.rise], [X(-0.7) + 4 * 0.21, Y(0.74), landing.z + 5 * fourth.rise]);
  // The rails of the gallery round the well.
  const post = (x, y) => newel(b, [x, y], g, g + 0.98, 0.04, 0.66, 0.04), y0 = Y(-0.115), x0 = X(-0.715), y1 = Y(0.7), x1 = fourth.to - 0.08;
  for (const [x, y] of [[x0, y0], [x0, y1], [x1, y1]]) post(x, y);
  rail([X(-P), y0, g], [x0, y0, g]), rail([x0, y0, g], [x0, y1, g]), rail([x0, y1, g], [x1, y1, g]);
  toned(b, 0.7, () => { b.box("cream", [X(-P), X(-0.73)], [Y(-0.12), Y(-0.1)], [g - 0.16, g - 0.03]); b.box("cream", [X(-0.75), X(-0.73)], [Y(-0.1), Y(0.72)], [g - 0.16, g - 0.03]); b.box("cream", [X(-0.73), fourth.to], [Y(0.7), Y(0.72)], [g - 0.16, g - 0.03]); });

  // The ladder: steep, with open steps and a rope for the hand.
  const { lean, run } = flight(b, ladder, { closed: false, tone: 0.9 });
  for (const y of [-0.02, ladder.side[1] - ladder.side[0] + 0.02]) {
    b.rod("steel", lean(0, y, -0.16), lean(0, y, 0.78), 0.011, 0.011, 8), b.rod("steel", lean(run * 0.72, y, -0.16), lean(run * 0.72, y, 0.78), 0.011, 0.011, 8);
    b.pipe("rope", [lean(-0.02, y, 0.5), lean(0, y, 0.78), lean(run * 0.36, y, 0.7), lean(run * 0.72, y, 0.78)], 0.014, { bend: 0.1, n: 7 });
  }
  // A bench under the windows with its cushions, and a glass to look at the harbour.
  const [s0, s1, t0, t1] = bench, seat = side([s0, t0], [s1, t0]), sw = s1 - s0;
  fronted(b, seat.put, [0, sw], [z, z + 0.32], t1 - t0 - 0.03, 4);
  toned(b, 0.8, () => piece(b, WOOD, seat.put, [0, sw], [0, t1 - t0], [z + 0.32, z + 0.35]));
  for (let i = 0; i < 2; i++) cushion(b, "plush", seat.put, [0.02 + (i * sw) / 2, (i + 1) * (sw / 2) - 0.01], [0.02, t1 - t0 - 0.01], [z + 0.345, z + 0.43], { square: 0.16 });
  cushion(b, "moss", (x, y, h) => seat.put(x, y + (h - z) * -0.3, h), [sw - 0.42, sw - 0.05], [0.18, 0.29], [z + 0.42, z + 0.75], { square: 0.3 });
  // stargazing.js turns its tube.
  const tube = lining(), node = kit.pivot(...pivot, kit.moving());
  spyglass(b, tube, set([pivot[0], pivot[1], z], 2), pivot[2] - z, ABOVE);
  kit.add(tube, "Telescope", node);
  sheet.face("rug", [[X(-0.55), Y(-0.95), z + 0.005], [X(1.3), Y(-0.95), z + 0.005], [X(1.3), Y(0.4), z + 0.005], [X(-0.55), Y(0.4), z + 0.005]], [[0, 0], [0, 1], [1, 1], [1, 0]]);
  for (const i of [3, 5]) bracketed(b, o, lamps[i].slice(0, 3), X(P) - lamps[i][0]);
  kit.add(b, "Tower"), kit.clear(o, "Glass of the tower"), sheet.done("Tower");
  return { telescope: node };
}

// --- The little room under the bell. ---
export function buildBell(kit) {
  const b = lining(), z0 = levels.bell, [hw, hd] = rows[0], floor = [X(-hw), X(hw), Y(-hd), Y(hd)];
  for (const r of without(floor, [[...hatch.x, ...hatch.y]])) deck(b, r, z0, { deep: 0.16, under: "planks" });
  toned(b, 0.7, () => { for (const x of [[hatch.x[0] - 0.02, hatch.x[0]], [hatch.x[1], hatch.x[1] + 0.02]]) b.box(WOOD, x, hatch.y, [z0 - 0.17, z0 + 0.004]); b.box(WOOD, hatch.x, [hatch.y[1], hatch.y[1] + 0.02], [z0 - 0.17, z0 + 0.004]); b.box(WOOD, hatch.x, [hatch.y[0] - 0.02, hatch.y[0]], [z0 - 0.17, z0 + 0.004]); });
  // The walls in level boards that follow the bell. s is the side: the way out and the way along it.
  const sides = [[0, -1, 1, 0], [1, 0, 0, 1], [0, 1, -1, 0], [-1, 0, 0, -1]], { r, z: ez } = oculus, rim = r + 0.015;
  const across = (u, z) => { const [p, q] = bellAt(z); return u ? [p, q] : [q, p]; }; // how far out, and half the way along
  for (const [ox, oy, ax, ay] of sides) {
    const at = (s, z, back = 0) => { const [out] = across(ox, z); return [X(ox * (out - back) + ax * s), Y(oy * (out - back) + ay * s), z]; };
    const wide = (z) => across(ox, z)[1];
    // One face from bend to bend, and round the light thin slices that follow it.
    const wall = (e, g) => {
      const hole = (z) => (Math.abs(z - ez) < rim ? Math.sqrt(rim * rim - (z - ez) ** 2) : 0);
      if (g <= ez - rim + 1e-6 || e >= ez + rim - 1e-6) return b.face("planks", at(-wide(e), e), at(wide(e), e), at(wide(g), g), at(-wide(g), g));
      const m = hole(e), l = hole(g);
      for (const s of [-1, 1]) b.face("planks", at(s * wide(e), e), at(s * m, e), at(s * l, g), at(s * wide(g), g));
    };
    const cuts = [...rows.map((row) => row[2]), ...Array.from({ length: 25 }, (_, i) => ez - rim * Math.cos((i * Math.PI) / 24))].sort((p, q) => p - q);
    toned(b, 1.15, () => { for (let i = 1; i < cuts.length; i++) if (cuts[i] - cuts[i - 1] > 1e-4) wall(cuts[i - 1], cuts[i]); });
    // The light: a deep round frame, and a brass one with the pane, which is turned open a little.
    const ring = (i, rr, back) => { const w = (i * Math.PI) / 12, z = ez + rr * Math.sin(w); return at(rr * Math.cos(w), z, back); };
    const plane = across(ox, ez)[0];
    const flat = (i, rr, out) => { const w = (i * Math.PI) / 12; return [X(ox * out + ax * rr * Math.cos(w)), Y(oy * out + ay * rr * Math.cos(w)), ez + rr * Math.sin(w)]; };
    toned(b, 0.8, () => {
      for (let i = 0; i < 24; i++) {
        b.face(WOOD, ring(i, r, 0.03), ring(i + 1, r, 0.03), ring(i + 1, r + 0.07, 0.03), ring(i, r + 0.07, 0.03));
        b.face(WOOD, ring(i, r + 0.07, 0.03), ring(i + 1, r + 0.07, 0.03), ring(i + 1, r + 0.07, 0), ring(i, r + 0.07, 0));
        b.face(WOOD, ring(i, r, 0.03), ring(i + 1, r, 0.03), ring(i + 1, r, -0.11), ring(i, r, -0.11));
      }
    });
    toned(b, 0.8, () => { const line = Array.from({ length: 24 }, (_, i) => flat(i, r - 0.008, plane + 0.12)); b.pipe("brass", line, 0.008, { closed: true, n: 6, bend: 0.01 }); });
    const o = [X(ox * (plane + 0.12)), Y(oy * (plane + 0.12)), ez];
    kit.hang(plate(kit.glass, o, [ax, ay, 0], [0, 0, 1], 2 * r * 0.72, 2 * r * 0.72));
    // The rafters at the corners.
    toned(b, 0.7, () => { for (let k = 1; k < rows.length; k++) { const c = (row) => [X((ox + ax) * (row[0] - 0.012)), Y((oy + ay) * (row[1] - 0.012)), row[2]]; b.rod(WOOD, c(rows[k - 1]), c(rows[k]), 0.03, 0.03, 8, 0); } });
    toned(b, 0.7, () => piece(b, WOOD, (x, y, z) => at(x, z, y), [-wide(z0), wide(z0)], [0, 0.02], [z0, z0 + 0.11]));
  }
  const [tw, td] = rows.at(-1);
  toned(b, 1, () => b.face("planks", [X(-tw), Y(-td), high], [X(-tw), Y(td), high], [X(tw), Y(td), high], [X(tw), Y(-td), high]));
  // The rail of the hatch.
  const rail = (p, q) => balustrade(b, p, q, { tone: 0.7, foot: 0.07, high: 0.72, every: 0.1 }), h = [hatch.x[0] - 0.02, hatch.x[1]], y = [hatch.y[0] + 0.34, hatch.y[1] + 0.015];
  for (const [x, v] of [[h[0], y[0]], [h[0], y[1]]]) newel(b, [x, v], z0, z0 + 0.88, 0.032, 0.7, 0.034);
  rail([h[0], y[0], z0], [h[0], y[1], z0]), rail([h[0], y[1], z0], [h[1], y[1], z0]);
  kit.add(b, "Room under the bell");
}

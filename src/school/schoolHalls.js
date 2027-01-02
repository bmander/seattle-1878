import { archway, flight, lamp, radiator, rose, twoTone } from "../courthouse/courtParts.js";
import { balustrade, door, frame, leaf, lining, newel, piece, side, toned, without, WOOD } from "../hotel/hotelWood.js";
import { onFlight } from "../machinery/storeys.js";
import { plate } from "../machinery/workshop.js";
import { arches, bench, benches, ceilings, doors, flights, gate, gates, hall, holes, hose, lamps, mid, north, passage, radiators, slab as thick, south, stair, storeyAt, V, wells, windows } from "./schoolPlan.js";
// The three halls of the school with the rooms in both towers, and the stairs between them. The plan is
// measured. How it was finished is a guess after schools of that time: floors of boards, walls of
// plaster over a wainscot of matched boards, doors with a light over them, and stairs of wood.
const level = (b, paint, [x0, x1, y0, y1], z) => b.face(paint, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
export const lip = (b, [x0, y0], [x1, y1], [z0, z1], paint = "cream") => b.face(paint, [x0, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y0, z1]);
const box = ([[x0, y0], , [x1, y1]]) => [x0, x1, y0, y1];
export const across = (put) => put(1, 0, 0).map((v, i) => v - put(0, 0, 0)[i]);

// Plaster over a wainscot, around openings [x0, x1, z0, z1, trim], where trim is how wide the frame at their sides is.
const SCOT = 1.2;
function walled(b, wall, [z0, z1], cuts = [], rail = z0 + 3.35) {
  const { put, long } = wall;
  twoTone(b, put, [0, long], [z0, z1], cuts, rail);
  const open = cuts.map(([a, c, e, f, trim = 0]) => [a - trim, c + trim, e, f]);
  toned(b, 0.8, () => { for (const [a, c, e, f] of without([0, long, z0, z0 + SCOT], open)) piece(b, "beads", put, [a, c], [0, 0.018], [e, f], 2); });
  toned(b, 0.7, () => {
    for (const [a, c] of without([0, long, z0, z0 + 0.1], open)) { piece(b, WOOD, put, [a, c], [0, 0.036], [z0, z0 + 0.19], 1 + 4 + 8 + 16); }
    for (const [a, c] of without([0, long, z0 + SCOT - 0.01, z0 + SCOT], open)) { piece(b, WOOD, put, [a, c], [0, 0.05], [z0 + SCOT, z0 + SCOT + 0.04]); piece(b, WOOD, put, [a, c], [0, 0.03], [z0 + SCOT - 0.07, z0 + SCOT]); }
  });
}
// A window with two sashes that one sees through, as deep as the wall.
const TRIM = 0.13;
function sash(kit, b, { put }, [x0, x1, z0, z1]) {
  const c = (x0 + x1) / 2, m = (z0 + z1) / 2;
  toned(b, 0.72, () => {
    frame(b, put, [x0, x1], [z0, z1], TRIM, true, true, 0.4);
    piece(b, WOOD, put, [x0, x1], [-0.4, 0.02], [z0 - 0.02, z0 + 0.008]);
    for (const [y, a, e] of [[-0.3, z0, m + 0.025], [-0.26, m - 0.025, z1]]) {
      for (const x of [[x0, x0 + 0.05], [c - 0.016, c + 0.016], [x1 - 0.05, x1]]) piece(b, WOOD, put, x, [y - 0.035, y], [a, e]);
      for (const z of [[a, a + 0.05], [e - 0.05, e]]) piece(b, WOOD, put, [x0, x1], [y - 0.035, y], z);
    }
  });
  kit.hang(plate(kit.glass, put(c, -0.3, m), across(put), [0, 0, 1], x1 - x0, z1 - z0));
}

// The door of a room, shut, with ground glass over it.
function room(kit, b, { put }, [a, c, z]) {
  const e = z + doors.high;
  door(b, put, [a, c], [z, e], { leaves: 1, casing: 0, tone: 0.72 });
  toned(b, 0.72, () => { frame(b, put, [a, c], [z, e + doors.light], TRIM); piece(b, WOOD, put, [a, c], [-0.1, 0.03], [e, e + 0.1]); });
  kit.pane(put((a + c) / 2, -0.09, e + 0.36), across(put), [0, 0, 1], c - a, 0.52);
}
// The double door of a porch, which stands open against the walls, with a light over it.
function porch(kit, b, { put, a }, { x, wall, in: v }) {
  const [p, q] = x.map((c) => Math.abs(c - a[0])).sort((g, h) => g - h), deep = Math.abs(wall - v), { head, light, leaf: wide } = gate, c = (p + q) / 2;
  toned(b, 0.72, () => {
    frame(b, put, [p, q], [0, light[1]], 0.15, true, false, deep);
    piece(b, WOOD, put, [p, q], [-0.24, 0.02], [head, light[0]]);
    for (const g of [p + 0.03, c, q - 0.03]) piece(b, WOOD, put, [g - 0.03, g + 0.03], [-0.2, -0.14], [light[0], light[1]]);
    for (const z of [light[0] + 0.03, light[1] - 0.03]) piece(b, WOOD, put, [p, q], [-0.2, -0.14], [z - 0.03, z + 0.03]);
    for (const s of [-1, 1]) leaf(b, (u, d, z) => put((s < 0 ? p : q) + s * (0.03 + u), 0.1 + d, z), wide, [0, head - 0.03], { rows: [0.34, 0.2, 0.46], knob: wide - 0.09 });
  });
  kit.hang(plate(kit.glass, put(c, -0.17, (light[0] + light[1]) / 2), across(put), [0, 0, 1], q - p, light[1] - light[0]));
  b.face("slate", put(p, -deep, 0.003), put(q, -deep, 0.003), put(q, 0, 0.003), put(p, 0, 0.003));
}

export const buildStorey = (i) => function* (kit) {
  const b = lining(), z = storeyAt[i], flat = z + (i ? 4.38 : 4.28), tops = i < 2 ? [flat, flat, flat].map(() => storeyAt[i + 1] - thick) : [ceilings.tower, ceilings.third, ceilings.south];
  const [n0, n1] = north.x, [h0, h1] = hall.x, [s0, s1] = south.x, { half, rows } = windows, [lowest, highest] = rows[i];
  const pane = (at) => [at - half, at + half, lowest, highest, TRIM];
  // The floor, and the ceiling under it.
  const cuts = wells.map(box), all = [n0, s1, ...V];
  for (const q of i ? without(all, cuts) : [all]) level(b, "across", q, z);
  if (i < 2) for (const q of without(all, cuts)) level(b, "plaster", q, tops[0]);
  else { for (const q of without([n0, n1, ...V], [box(holes.clock)])) level(b, "plaster", q, tops[0]); level(b, "plaster", [h0 - 0.1, h1 + 0.1, ...V], tops[1]); level(b, "plaster", [s0, s1, ...V], tops[2]); }
  if (i) for (const [x0, x1, y0, y1] of cuts) { for (const y of [y0, y1]) lip(b, [x0, y], [x1, y], [z - thick, z + 0.003]); for (const x of [x0, x1]) lip(b, [x, y0], [x, y1], [z - thick, z + 0.003]); }
  // The long walls: that of the west side with the room on its left runs south, that of the east side north.
  for (const [k, v] of V.entries()) {
    const wall = (x0, x1) => (k ? side([x1, v], [x0, v]) : side([x0, v], [x1, v])), at = (w, x) => Math.abs(x - w.a[0]), list = k ? doors.east : doors.west;
    const w = wall(h0, h1), here = list.map((x) => [at(w, x) - doors.half, at(w, x) + doors.half, z, z + doors.high + doors.light, TRIM]);
    walled(b, w, [z, tops[1]], here);
    for (const q of here) room(kit, b, w, [q[0], q[1], z]);
    for (const [[x0, x1], top, own] of [[north.x, tops[0], windows.flanks[i]], [south.x, tops[2], windows.southFlanks[i]]]) {
      const t = wall(x0, x1), cuts = own.map((x) => pane(at(t, x))), open = i ? null : gates.find((g) => g.in === v && g.x[0] > x0 && g.x[1] < x1);
      if (open) cuts.push([...open.x.map((x) => at(t, x)).sort((g, h) => g - h), 0, gate.light[1], 0.15]);
      walled(b, t, [z, top], cuts);
      for (const x of own) sash(kit, b, t, pane(at(t, x)));
      if (open) porch(kit, b, t, open);
    }
    yield;
  }
  // The ends of the house with their three windows.
  for (const [a, e, list, top] of [[[n0, V[1]], [n0, V[0]], windows.north[i][0], tops[0]], [[s1, V[0]], [s1, V[1]], windows.south[i][0], tops[2]]]) {
    const w = side(a, e), cuts = list.map((y) => pane(Math.abs(y - a[1])));
    walled(b, w, [z, top], cuts);
    for (const q of cuts) sash(kit, b, w, q);
  }
  // The walls across, with an opening in the middle, and the arches where the pavilions begin.
  for (const [x0, x1, top] of [[n1, h0, tops[0]], [h1, s0, tops[2]]]) {
    const high = passage.high;
    for (const s of [-1, 1]) {
      const [y0, y1] = [mid + s * passage.half, s < 0 ? V[0] : V[1]].sort((g, h) => g - h);
      for (const w of [side([x0, y0], [x0, y1]), side([x1, y1], [x1, y0])]) walled(b, w, [z, top]);
      lip(b, [x0, mid + s * passage.half], [x1, mid + s * passage.half], [z, z + high], "plaster");
      toned(b, 0.72, () => b.box(WOOD, [x0 - 0.03, x1 + 0.03], [mid + s * passage.half - 0.025, mid + s * passage.half + 0.025], [z, z + SCOT + 0.04]));
    }
    archway(b, [(x0 + x1) / 2, V[0]], [(x0 + x1) / 2, V[1]], top, { rise: 0.75, thick: x1 - x0, foot: mid - passage.half - V[0], over: top - z - high, stone: false });
  }
  yield;
  for (const x of arches.x) {
    archway(b, [x, V[0]], [x, V[1]], tops[1], { rise: 1.05, thick: arches.thick, foot: arches.foot, over: 0.34, stone: false });
    for (const [k, v] of V.entries()) {
      const y = [v, v + (k ? -1 : 1) * arches.foot].sort((g, h) => g - h), t = arches.thick / 2;
      b.box("plaster", [x - t, x + t], y, [z, tops[1]]);
      toned(b, 0.72, () => { b.box(WOOD, [x - t - 0.02, x + t + 0.02], [y[0] - 0.02, y[1] + 0.02], [z, z + SCOT]); b.box(WOOD, [x - t - 0.05, x + t + 0.05], [y[0] - 0.05, y[1] + 0.05], [z + SCOT, z + SCOT + 0.04]); });
      b.box("cream", [x - t - 0.04, x + t + 0.04], [y[0] - 0.04, y[1] + 0.04], [tops[1] - 1.44, tops[1] - 1.36]);
    }
  }
  for (const l of lamps.halls.slice(i * 5, i * 5 + 5)) { const top = l[0] < n1 ? tops[0] : l[0] > s0 ? tops[2] : tops[1]; lamp(b, l, top), rose(b, l, top); }
  furnish(b, z);
  kit.add(b, ["First", "Second", "Third"][i] + " floor");
};

function furnish(b, z) {
  for (const r of radiators) if (r.z === z) radiator(b, r);
  for (const [x, y, s] of benches) {
    const { half, deep } = bench, put = (u, d, h) => [x + u, y + s * (0.05 + d), z + h];
    toned(b, 0.9, () => {
      for (let k = 0; k < 4; k++) piece(b, WOOD, put, [-half, half], [0.02 + k * 0.09, 0.1 + k * 0.09], [0.4, 0.43]);
      for (const u of [-half + 0.1, 0, half - 0.16]) { piece(b, WOOD, put, [u, u + 0.05], [0.02, deep - 0.06], [0.34, 0.4]); for (const d of [0.02, deep - 0.11]) piece(b, WOOD, put, [u, u + 0.05], [d, d + 0.05], [0, 0.34]); }
    });
    // A board with hooks for hats and coats over each.
    const on = (u, d, h) => [x + u, y + s * d, z + h];
    toned(b, 0.72, () => piece(b, WOOD, on, [-1.3, 1.3], [0, 0.026], [1.52, 1.64]));
    for (let k = 0; k < 12; k++) { const u = -1.2 + (k * 2.4) / 11; b.pipe("castGreen", [on(u, 0.02, 1.6), on(u, 0.09, 1.6), on(u, 0.1, 1.67)], 0.007, { bend: 0.03, n: 5 }); b.pipe("castGreen", [on(u, 0.02, 1.56), on(u, 0.05, 1.53), on(u, 0.06, 1.57)], 0.006, { bend: 0.02, n: 4 }); }
  }
  // The pipe with its valve, and the hose of the map, fifty feet of it, folded on a rack.
  const { x, y } = hose, put = (u, d, h) => [x + u, y - d, z + h];
  b.rod("castRed", put(-0.24, 0.07, 0), put(-0.24, 0.07, 1.55), 0.03, 0.03, 10);
  b.turned("brass", put(-0.24, 0.07, 1.42), put(-0.24, 0.07, 1.62), [[0, 0.035], [0.3, 0.05], [0.6, 0.05], [1, 0.03]], 12);
  b.ring("castRed", put(-0.24, 0.17, 1.52), [0, 1, 0], 0.06, 0.009, 16, 5), b.rod("brass", put(-0.24, 0.07, 1.52), put(-0.24, 0.17, 1.52), 0.012, 0.012, 6);
  piece(b, "castRed", put, [-0.12, 0.34], [0.02, 0.05], [1.44, 1.5]);
  for (let k = 0; k < 9; k++) { const u = -0.08 + k * 0.045; b.pipe("duck", [put(u, 0.1, 1.5), put(u, 0.1, 0.78), put(u + 0.0225, 0.1, 0.72), put(u + 0.045, 0.1, 0.78), put(u + 0.045, 0.1, 1.5)], 0.019, { bend: 0.02, n: 5 }); }
  b.pipe("duck", [put(-0.24, 0.1, 1.44), put(-0.16, 0.13, 1.2), put(-0.08, 0.1, 1.5)], 0.019, { bend: 0.05, n: 6 });
  b.turned("brass", put(0.34, 0.1, 0.8), put(0.34, 0.1, 0.5), [[0, 0.024], [0.2, 0.028], [1, 0.012]], 10);
}

// A rail of wood beside a flight, with a post at its foot and its head.
function grip(b, f, way) {
  const p = onFlight(f, 0, way * f.half, f.rise), q = onFlight(f, f.run, way * f.half, f.top - f.z);
  balustrade(b, p, q, { high: 0.86, foot: 0.06, every: 0.15 });
  newel(b, p, f.z, f.z + 1.34, 0.07), newel(b, q, f.top - 0.3, f.top + 1.22, 0.06);
}
export function* buildStairs(kit) {
  const b = lining(), wood = { riser: WOOD, tread: "boards", string: WOOD };
  for (const name of ["north1", "north2", "south1", "south2"]) {
    flight(b, flights[name], wood), grip(b, flights[name], 1);
    // A rail along the wall.
    const f = flights[name], [p, q] = [[0, f.rise], [f.run, f.top - f.z]].map(([s, h]) => onFlight(f, s, -f.half + 0.07, h + 0.9));
    toned(b, 0.72, () => b.pipe(WOOD, [p, q], 0.026, { n: 8 }));
    yield;
  }
  // Round the wells, where no flight goes on.
  for (const [[x0, x1], y, foot, far] of [[stair.x, V[0] + stair.wide, stair.x[0], V[0]], [stair.south, V[1] - stair.wide, stair.south[1], V[1]]]) for (const z of storeyAt.slice(1)) {
    const own = z === storeyAt[1], n = 2;
    for (let k = 0; k < n; k++) balustrade(b, [x0 + ((x1 - x0) * k) / n, y, z], [x0 + ((x1 - x0) * (k + 1)) / n, y, z], { high: 0.9, every: 0.15 });
    if (own) continue;
    newel(b, [(x0 + x1) / 2, y], z, z + 1.2, 0.05);
    balustrade(b, [foot, y, z], [foot, far, z], { high: 0.9, every: 0.15 }), newel(b, [foot, y], z, z + 1.25, 0.07);
  }
  kit.add(b, "Stairs");
}

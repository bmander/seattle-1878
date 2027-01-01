import { randomSeries } from "../evening.js";
import { arched, disc, rect, shop } from "../machinery/workshop.js";
import { airPump, cappedStack, plainDome } from "./fittings.js";
// What does not move on an engine, seen from outside: frame, boiler, tanks, cab.
// s forward from the rear coupler, l to the left, z up from the rail. The first
// function draws what shows from the next street, the others what one sees near by.
const { PI, cos, sin, min, max, sqrt, abs, hypot } = Math;
const both = [-1, 1];
const order = (a, b) => (a < b ? [a, b] : [b, a]);

// The measures that several parts share.
export function measures(spec) {
  const { look } = spec, { floor: F, back: bh, half: W } = look, [C, R, front] = look.boiler;
  // low is how much lower the cab is than usual, wagon how much wider the boiler is over the firebox, from where to where.
  const low = look.tall ? 2.02 - look.tall : 0, [more, from, to] = look.wagon ?? [0.05, look.waist ?? bh + 0.95];
  const [cabBack, cabFront] = look.cab, deck = look.deck ?? F - 0.06, eaves = F + 2.02 - low, ridge = look.rise ? eaves + look.rise : F + 2.02 - low + (look.crown ?? 0.24), over = look.eave ?? 0.13;
  const e = {
    spec, look, F, W, C, R, bh, front, cabBack, cabFront, deck, eaves, ridge, over, low,
    L: spec.length, r: spec.drivers, Rb: R + more, waist: look.waist ?? bh + 0.95,
    // A road engine is one of the eighties: a stiff frame, a beam and a pilot of its own, and guiding wheels before it.
    main: look.main, bogie: !!look.truck && !look.road, road: !!look.road, crown: {}, wood: look.cab_paint,
    // The roof over a point across the cab, and how high the boiler stands there.
    roof: (l) => eaves - 0.03 + (ridge - eaves + 0.03) * (1 - (l / (W + over)) ** 2),
    shell: (l, r = R) => C + sqrt(max(0, r * r - l * l)),
    // How wide the boiler is at a place along it.
    hull: (s) => (!look.wagon ? (s < e.waist ? e.Rb : R) : s < from ? e.Rb : s > to ? R : e.Rb + ((R - e.Rb) * (s - from)) / (to - from)),
  };
  e.taper = [from, to ?? from + 0.2];
  e.beam = look.pilot ? e.L - 0.78 : e.L - 0.2;
  // An engine without a bunker has her coal behind her, and beams of her own. gauge is how many times as
  // wide as on the narrow gauge the wheels stand, and board how high the running boards lie.
  e.k = look.gauge ?? 1;
  e.board = look.board ?? deck;
  e.boards = look.boards ?? e.L - 0.36;
  e.windows = look.windows.map(([a, b]) => (look.square ? rect(a, b, F + 1.0, F + 1.9 - low, 0.012) : arched(a, b, F + 1.0, F + (look.sash ?? 1.9) - low, look.sash ? 0.003 : 0.07)));
  // Whoever has a tender behind her has no door. One comes in from the back.
  e.door = look.door ? arched(...look.door, deck + 0.001, F + 1.9 - low, 0.09) : null;
  e.spans = look.door ? [[cabBack + 0.05, look.door[0] - 0.09], [look.door[1] + 0.09, cabFront - 0.05]] : [[cabBack + 0.05, cabFront - 0.05]];
  // panes is into how many panels the wall of a cab without doors is parted.
  if (look.panes) e.spans = Array.from({ length: look.panes }, (_, i) => { const [a, c] = e.spans[0], wide = (c - a + 0.06) / look.panes; return [a + i * wide, a + (i + 1) * wide - 0.06]; });
  e.way = look.door ?? look.step;
  const [inner, sill] = look.peep ?? [0.17, 1.26];
  e.frontWindows = look.lights ? both.flatMap((side) => look.lights.map(([a, b, z]) => arched(...order(side * a, side * b), F + z, F + look.sash, 0.003))) : both.map((side) => arched(...order(side * inner, side * (W - 0.14)), F + sill, F + 1.86 - low, look.sash ? 0.003 : 0.06));
  const [lampS, lampLong, lampHalf, lampHigh] = look.lamp ?? [];
  e.lamp = look.lamp ? { s: lampS, long: lampLong, half: lampHalf, z: C + R + 0.06 + (look.lamp_up ?? 0), high: lampHigh } : null;
  // Where the levers at the walls stand, from the wall.
  e.near = look.near ?? 0.17;
  return e;
}

// Where things are in the cab.
export function cabLines(e) {
  // On a wide boiler the gauge stands higher, and the sand is worked from the backhead.
  const { F, W, C, bh, Rb, look, road } = e, top = F + 0.84, dials = look.dials;
  return {
    doorZ: C - 0.24, doorW: 0.19, doorH: 0.145,
    gauge: [bh - 0.05, 0, F + (dials ?? 1.44)], G: 0.115,
    lamp: [bh - 0.12, 0.235, dials ? F + dials - 0.04 : F + 1.4],
    sand: road ? [bh + 0.07, -0.78 * Rb, C - 0.96] : [e.cabFront, -0.36, F], low: Math.max(look.low ?? 0, Rb + 0.13),
    glassL: -0.3, glassZ: [C - 0.06, C + 0.2],
    feedL: (i) => (i ? 1 : -1) * (Rb + 0.09), feedZ: C - 0.1,
    throttleZ: C + Rb * 0.62, hinge: 0.24,
    bar: [bh - 0.16, -(W - e.near), F + 0.02], reach: 0.36,
    brake: [bh - 0.16, W - e.near],
    top, table: look.table?.slice(0, 2) ?? [bh - 1.02, bh - 0.52], tableL: [look.table?.[2] ?? W - 0.52, W - 0.05],
  };
}

// A dome or a stack stands on the round of the boiler with a flared skirt.
// r and mid are the round it stands on, if that is not the boiler.
function skirt(b, paint, e, s, inner, outer, top, r = e.R, mid = e.C) {
  const n = 32, rows = [];
  for (let k = 0; k <= 6; k++) {
    const t = k / 6, q = inner + (outer - inner) * (1 - t) ** 2.4;
    rows.push(Array.from({ length: n + 1 }, (_, i) => {
      const w = (i * 2 * PI) / n, foot = e.shell(outer * sin(w), r + 0.006) - e.C + mid;
      return [s + q * cos(w), q * sin(w), foot + (top - foot) * t];
    }));
  }
  b.surface(paint, rows);
}
function dome(b, e, s, w, high, paint, r, mid = e.C, low = false, plain = false) {
  if (e.look.plain_domes) return plainDome(b, s, e.C, r, w, high, paint, 40);
  const trim = e.look.bands ?? "brass";
  if (e.look.plain) {
    // A plain drum in a polished casing: the base and the round top are bright, and a lid sits on that.
    const z = mid + r + 0.03, bright = "jacket";
    skirt(b, bright, e, s, w * 1.04, w * 1.3, z, r, mid);
    b.turned(bright, [s, 0, z - 0.01], [s, 0, z + 0.05], [[0, w * 1.08], [0.5, w * 1.12], [1, w]], 36);
    b.turned(paint, [s, 0, z], [s, 0, z + high], [[0.04, w], [0.6, w]], 36);
    b.turned(bright, [s, 0, z], [s, 0, z + high], [[0.6, w], [0.605, w * 1.05], [0.63, w * 1.05], [0.65, w * 1.01], [0.71, w * 0.98], [0.77, w * 0.89], [0.82, w * 0.74], [0.86, w * 0.55], [0.88, w * 0.42], [0.93, w * 0.42], [0.935, w * 0.6], [0.965, w * 0.6], [1, w * 0.4], [1, 0]], 36);
    return z + high;
  }
  const z = mid + r + 0.05;
  if (plain) {
    // A straight drum of riveted plate with a lid that is hardly arched.
    b.turned(paint, [s, 0, z - 0.1], [s, 0, z + high], [[0, w], [0.93, w], [0.965, w * 0.95], [0.985, w * 0.8], [1, w * 0.4], [1, 0]], 40);
    for (const q of [0.08, high - 0.035]) b.circle(paint, [s, 0, z + q], [0, 0, 1], w + 0.002, 34, 0.007, 0.6);
    for (const side of both) b.studs(paint, Array.from({ length: 10 }, (_, i) => [s, side * (w + 0.001), z + 0.1 + (i * (high - 0.16)) / 9]), [0, side, 0], 0.007, 0.6);
    return z + high;
  }
  skirt(b, paint, e, s, w * 1.04, w * 1.34, z, r, mid);
  b.turned(trim, [s, 0, z - 0.012], [s, 0, z + 0.034], [[0, w * 1.02], [0.15, w * 1.09], [0.5, w * 1.12], [0.85, w * 1.09], [1, w]], 36);
  b.turned(paint, [s, 0, z], [s, 0, z + high], [[0, w], [0.6, w], [0.63, w * 1.03]], 36);
  // The cornice, then an ogee cap that ends in a flat crown.
  b.turned(trim, [s, 0, z], [s, 0, z + high], [[0.62, w * 1.02], [0.64, w * 1.07], [0.67, w * 1.17], [0.695, w * 1.2], [0.72, w * 1.18], [0.735, w * 1.08]], 36);
  if (low) {
    // A plain round lid.
    b.turned(trim, [s, 0, z], [s, 0, z + high], [[0.735, w * 1.08], [0.76, w * 1.0], [0.84, w * 0.84], [0.92, w * 0.58], [0.98, w * 0.26], [1, 0]], 36);
    return z + high;
  }
  b.turned(paint, [s, 0, z], [s, 0, z + high], [[0.735, w * 1.08], [0.76, w * 1.05], [0.8, w * 0.94], [0.84, w * 0.78], [0.88, w * 0.64], [0.92, w * 0.56], [0.95, w * 0.54]], 36);
  b.turned(trim, [s, 0, z], [s, 0, z + high], [[0.95, w * 0.54], [0.96, w * 0.6], [0.985, w * 0.6], [1, w * 0.54], [1, 0]], 30);
  return z + high;
}

// The round of the saddle tank, from the right edge over the top to the left one.
const tankRound = ({ look: { saddle } }, grow = 0, low = saddle.low) => {
  const wide = saddle.r + grow, n = 26;
  return [[wide, low], ...Array.from({ length: n + 1 }, (_, i) => { const a = (i * PI) / n; return [wide * cos(a), saddle.z + wide * sin(a)]; }), [-wide, low]];
};
export const tankFace = (e) => (e.look.saddle ? e.look.saddle.r : e.look.side ? e.W - 0.08 : e.W - 0.04);

export function* body(e) {
  const { look, F, W, C, R, bh, front, cabBack, cabFront, deck, eaves, L, r, Rb, waist, bogie, wood, k, board, boards } = e, b = shop();

  // --- Frame, deck and beams. ---
  b.open = 5;
  if (bogie) {
    // A deep girder from the coupler to the firebox, its belly drawn down between the trucks.
    const girder = [[0.24, deck - 0.02], [0.24, deck - 0.24], [look.truck[0] + 0.55, deck - 0.26], [look.truck[0] + 1.0, 0.52], [waist - 0.02, 0.52], [waist - 0.02, deck - 0.02]];
    for (const side of both) b.cut("frame", "l", order(side * 0.36, side * 0.44), girder, { bevel: 0.006 });
    b.box("frame", [look.truck[0] + 1.0, waist - 0.05], [-0.36, 0.36], [0.54, 0.6]);
  } else
    for (const side of both) {
      // Bar frames: an upper and a lower rail, and pedestals for the axle boxes.
      const [s0, s1] = [look.frame ?? 0.36, look.cylinder + (look.slope ? 0.3 : 0.5)], [z0, z1] = look.rails ?? [r - 0.2, r + 0.16], ends = [...look.axles].sort((x, y) => x - y);
      const open = [];
      [s0 + 0.02, ...ends, s1 - 0.02].forEach((s, i, all) => {
        if (i) open.push(rect(all[i - 1] + (i === 1 ? 0.06 : 0.17), s - (i === all.length - 1 ? 0.06 : 0.17), z0 + 0.075, z1 - 0.085, 0.03));
      });
      b.cut("frame", "l", order(side * 0.32 * k, side * 0.4 * k), rect(s0, s1, z0, z1, 0.03), { holes: open.filter((q) => q[0][0] - q[8][0] > 0.08), bevel: 0.007 });
      if (z1 < deck - 0.02 && !look.sunk) b.box("frame", [look.tail ?? 0.32, cabFront], order(side * 0.34 * k, side * 0.4 * k), [look.trail ?? z1, deck - 0.02]);
    }
  b.open = 8;
  const deckFrom = bogie ? 0.04 : look.tail ?? 0.26;
  // hem is where the sides of the cab end on boards that run on under it. Her floor lies lower, close over the wheels.
  if (look.sunk) sunkFloor(b, e, deckFrom);
  else {
    b.block("frame", [deckFrom, cabFront + (bogie ? 0.12 : 0)], [-W + 0.012, W - 0.012], [deck - (look.hem ? 0.03 : 0.1), deck - 0.02], 0.008);
    b.box("floor", [deckFrom, cabFront + (bogie ? 0.12 : 0)], [-W - 0.02, W + 0.02], [deck - 0.02, deck]);
  }
  for (const side of both) b.block("worn", [deckFrom - 0.01, cabFront + (bogie ? 0.14 : 0)], order(side * (W + 0.02), side * (W + 0.034)), [deck - 0.045, deck + 0.004], 0.005);
  // Running boards along the boiler, over the wheels. The bogie engine has none.
  const boardFrom = cabFront - (e.road ? 0.02 : 0.05);
  if (!bogie && boards) for (const side of both) {
    if (look.hem) b.block("cream", [cabBack, boardFrom + 0.02], order(side * (W - 0.02), side * (W + 0.012)), [board - 0.05, board + 0.004], 0.005);
    b.box("frame", [boardFrom, boards], order(side * (R - 0.04), side * (W - 0.1)), [board - (look.saddle ? 0.012 : 0.05), board], look.saddle ? "black" : "floor");
    b.block(look.saddle ? "worn" : look.board_edge ?? "brass", [boardFrom, boards + 0.01], order(side * (W - 0.1), side * (W - 0.086)), look.saddle ? [board - 0.012, board + 0.006] : [board - 0.06, board + 0.008], 0.005);
    for (let s = cabFront + 0.35; s < boards - 0.14; s += 0.75) b.cut("iron", "s", [s, s + 0.03], [[side * 0.4, board - 0.05], [side * (W - 0.14), board - 0.05], [side * 0.4, board - 0.3]]);
  }
  // Beams. The front one of the bogie engine turns with the wheels: see engineGear.js.
  const beams = bogie ? [[0.0, 1]] : e.road ? [] : look.bunker ? [[0.2, 1], [L - 0.2, -1]] : [];
  for (const [s, way] of beams) {
    b.block(bogie ? "frame" : "red", order(s + way * 0.02, s + way * 0.17), [-0.94, 0.94], bogie ? [deck - 0.36, deck - 0.09] : [0.5, 0.8], 0.012);
  }

  if (e.road) frontEnd(b, e);
  if (look.sunk) plainBeams(b, e);

  yield;
  // --- Boiler. Its jacket is of planished iron, in sheets under brass bands. ---
  const long = front - bh;
  b.turned("jacket", [bh, 0, C], [front, 0, C], [[0, Rb], [(e.taper[0] - bh) / long, Rb], [(e.taper[1] - bh) / long, R], [1, R]], 44);
  const sheets = Math.max(2, Math.round((front - waist - 0.25) / 1.15));
  if (!look.saddle) for (const s of [cabFront + 0.05, waist - 0.02, ...Array.from({ length: sheets + 1 }, (_, i) => waist + 0.24 + ((front - 0.05 - waist - 0.24) * i) / sheets)]) {
    const q = e.hull(s);
    b.turned(look.bands ?? "brass", [s - 0.025, 0, C], [s + 0.025, 0, C], [[0, q - 0.004], [0.12, q + 0.007], [0.88, q + 0.007], [1, q - 0.004]], 44);
  }
  b.turned("black", [front, 0, C], [look.smoke, 0, C], [[0, R + 0.004], [0, R + 0.02], [0.985, R + 0.02], [1, R + 0.012]], 44);
  // The front plate and a dished door on it.
  b.turned("black", [look.smoke, 0, C], [look.smoke + 0.1, 0, C], [[-0.2, R + 0.024], [-0.2, R + 0.045], [0.18, R + 0.045], [0.24, R + 0.035], [0.24, R * 0.79], [0.42, R * 0.77], [0.5, R * 0.73], [0.62, R * 0.58], [0.76, R * 0.3], [0.8, 0]], 44);
  // Firebox, ashpan, and the saddle under the smokebox.
  b.open = 4;
  const fire = bogie ? 0.5 : 0.31 * k;
  b.block("black", [bh + 0.02, waist], [-fire, fire], [bogie ? 0.42 : 0.5, C], 0.03);
  b.cut("soot", "l", [-fire + 0.03, fire - 0.03], [[bh + 0.06, 0.5], [bh + 0.2, bogie ? 0.2 : 0.27], [waist - 0.2, bogie ? 0.2 : 0.27], [waist - 0.06, 0.5]]);
  if (!bogie) b.cut("black", "s", [look.cylinder - 0.24, look.cylinder + 0.24], [[-0.42 * k, r + 0.1], [0.42 * k, r + 0.1], [0.42 * k, r + 0.2], [0.2, C - R * 0.98], [0.3, C - R * 0.72], [-0.3, C - R * 0.72], [-0.2, C - R * 0.98], [-0.42 * k, r + 0.2]], { bevel: 0.015 });
  else b.cut("black", "s", [look.cylinder - 0.2, look.cylinder + 0.2], [[-0.26, C - R * 1.12], [0.26, C - R * 1.12], [0.34, C - R * 0.7], [-0.34, C - R * 0.7]], { bevel: 0.012 });
  b.open = 8;

  yield;
  // --- Domes and stack. ---
  const { saddle } = look, under = saddle ? [saddle.r, saddle.z] : [e.road ? e.hull(look.dome[0]) : R, C], [domeS, domeW, domeH] = look.dome;
  e.crown.dome = dome(b, e, domeS, domeW, domeH, look.dome_paint, ...under, !!look.tower || look.low_dome, look.plain_dome);
  if (look.tower) {
    // A thick pipe stands on it and carries the whistle over the roof of the cab.
    const [q, high] = look.tower, z = e.crown.dome;
    b.turned("black", [domeS, 0, z - 0.04], [domeS, 0, high], [[0, q * 1.5], [0.08, q * 1.25], [0.14, q * 0.9], [0.8, q * 0.9], [0.84, q * 1.15], [0.97, q * 1.15], [1, q], [1, 0]], 24);
    e.crown.dome = high;
  }
  if (look.pump) airPump(b, ...look.pump, 28);
  if (look.sand) dome(b, e, look.sand[0], look.sand[1], look.sand[2], look.sand_paint ?? look.dome_paint, ...(saddle ? under : [R]));
  const [kind, at, top, pipe, wide, lip, [neck, brim] = [0.47, 0.71], slim] = look.stack, foot = C + R + 0.02;
  skirt(b, "black", e, at, pipe * 1.03, pipe * 1.65, foot + 0.09);
  b.turned(bogie ? "black" : look.bands ?? "brass", [at, 0, foot + 0.07], [at, 0, foot + 0.12], [[0, pipe], [0.2, pipe + 0.02], [0.8, pipe + 0.02], [1, pipe]], 32);
  const inside = [[1, lip * 0.88], [0.93, lip * 0.76], [0.8, lip * 0.62], [0.8, 0]];
  const profile = kind === "straight"
    ? [[0, pipe], [0.84, pipe * 1.16], [0.845, wide * 0.93], [0.87, wide], [0.93, wide], [0.95, wide * 0.93], [1, wide * 0.93]]
    : kind === "cap"
    // A plain pipe under a cast cap, which flares out from a ring to a flat rim.
    ? [[0, pipe], [0.9, pipe * 1.06], [0.902, pipe * 1.2], [0.915, pipe * 1.2], [0.92, pipe * 1.08], [0.935, pipe * 1.12], [0.965, wide * 0.92], [0.97, wide], [1, wide]]
    : kind === "balloon"
    ? [[0, pipe], [0.3, pipe], [0.33, pipe * 1.12], [0.345, pipe * 1.02], [0.44, pipe * 1.5], [0.56, wide * 0.68], [0.68, wide * 0.9], [0.76, wide * 0.985], [0.8, wide], [0.835, wide * 0.985], [0.89, wide * 0.86], [0.95, lip * 1.04], [0.97, lip * 1.07], [1, lip * 1.05]]
    : kind === "funnel"
    // A pipe that narrows as it rises to slim, and on it two cones that meet in a thin edge.
    ? [[0, pipe], [neck, slim], [brim - 0.01, wide * 0.94], [brim - 0.008, wide], [brim + 0.002, wide], [brim + 0.006, wide * 0.94], [1, lip]]
    : [[0, pipe], [neck - 0.03, pipe], [neck - 0.025, pipe * 1.05], [neck, pipe * 1.05], [brim, wide * 0.985], [brim + 0.005, wide], [brim + 0.025, wide], [brim + 0.03, wide * 0.985], [0.95, lip], [0.955, lip * 1.07], [0.99, lip * 1.07], [1, lip]];
  if (kind === "capped") cappedStack(b, at, foot, top, pipe, wide, lip, 40);
  else b.turned("soot", [at, 0, foot], [at, 0, top], [...profile, ...inside], 40);

  yield;
  // --- Headlamp, on a shelf with scrolls under it. ---
  if (e.lamp) headlamp(b, e);
  // The stand of the bell. The bell itself swings.
  const bs = look.bell, bz = saddle ? saddle.z + saddle.r : C + (e.road ? e.hull(bs) : R), size = look.bell_size ?? 1;
  e.bell = { s: bs, z: look.bell_high ? bz + look.bell_high : bz + 0.42 * size + 0.02, size };
  b.turned("iron", [bs, 0, bz - 0.03], [bs, 0, bz + 0.06], [[0, 0.17 * size], [0.5, 0.15 * size], [0.7, 0.07], [1, 0.05]], 20, 3);
  b.pipe("iron", [[bs, -0.19 * size, e.bell.z], [bs, -0.2 * size, bz + 0.12], [bs, 0, bz + 0.05], [bs, 0.2 * size, bz + 0.12], [bs, 0.19 * size, e.bell.z]], 0.02 * size, { bend: 0.12 });
  for (const side of both) b.turned("brass", [bs, side * 0.19 * size, e.bell.z - 0.03], [bs, side * 0.19 * size, e.bell.z + 0.13], [[0, 0.02], [0.1, 0.03], [0.3, 0.03], [0.42, 0.014], [0.6, 0.02], [0.72, 0.024], [0.86, 0.014], [1, 0]], 12);

  yield;
  // --- Water. ---
  if (look.saddle) {
    const { r: wide, z, low, from, to, fill, line: [g0, g1, g2] } = saddle, band = (paint, s0, s1, grow, end) => b.cut(paint, "s", [s0, s1], [...tankRound(e, grow, end), ...tankRound(e, -0.004, end).reverse()]);
    const inner = Array.from({ length: 13 }, (_, i) => { const a = PI - (i * PI) / 12; return [(R + 0.03) * cos(a), C + (R + 0.03) * sin(a)]; });
    b.cut(look.tank_paint, "s", [from, to], [...tankRound(e), [-R - 0.03, low], ...inner, [R + 0.03, low]], { bevel: 0.012 });
    // A gold line runs all round each side and over the top, and the front sheet behind it is bare iron.
    band("black", g1 + 0.035, to - 0.004, 0.004);
    b.cut("black", "s", [to - 0.004, to + 0.006], [...tankRound(e, 0.004), [-R - 0.03, low], ...inner, [R + 0.03, low]]);
    for (const s of [g0, g1]) band("gold", s - 0.007, s + 0.007, 0.003, g2);
    for (const side of both) b.box("gold", [g0, g1], order(side * (wide - 0.004), side * (wide + 0.003)), [g2 - 0.007, g2 + 0.007]);
    b.turned("black", [fill, 0, z + wide - 0.05], [fill, 0, z + wide + 0.2], [[0, 0.2], [0.3, 0.185], [0.35, 0.16], [0.52, 0.16], [0.54, 0.18], [0.7, 0.18], [0.8, 0.13], [1, 0.05]], 28, 3);
  }
  if (look.side_low) hungTanks(b, e);
  else if (look.side) for (const side of both) {
    const l = order(side * (R + 0.03), side * (W - 0.08)), z = [deck, deck + (look.side_high ?? 0.8)];
    b.block(look.tank_paint, look.side, l, z, 0.03);
    b.block("black", [look.side[0] - 0.01, look.side[1] + 0.012], [l[0] - 0.012, l[1] + 0.012], [z[1] - 0.03, z[1] + 0.012], 0.012);
    b.turned("black", [look.side[1] - 0.28, side * (W - 0.31), z[1]], [look.side[1] - 0.28, side * (W - 0.31), z[1] + 0.09], [[0, 0.14], [0.65, 0.14], [0.67, 0.152], [0.84, 0.152], [1, 0.11]], 20, 3);
  }
  yield;
  if (look.bunker) bunker(b, e);
  if (look.woodbox) woodbox(b, e);
  yield;
  // --- The cab. ---
  for (const side of both) b.cut(wood, "l", [side * (W - 0.045), side * W], rect(cabBack, cabFront, look.hem ?? deck, eaves), { holes: [...(e.door ? [e.door] : []), ...e.windows], back: "ash" });
  if (look.hem) for (const side of both) b.cut("black", "l", [side * (W - 0.045), side * (W - 0.008)], rect(cabBack, cabFront, deck, look.hem - 0.04), { back: "ash" });
  // Its sides may hang down over the edge of the deck.
  if (look.skirt) for (const side of both) b.cut(wood, "l", [side * (W - 0.045), side * W], rect(cabBack, cabFront, deck - look.skirt, deck - 0.02), { back: "ash" });
  const gable = Array.from({ length: 13 }, (_, i) => { const l = W - (i * 2 * W) / 12; return [l, e.roof(l)]; });
  b.cut(wood, "s", [cabFront - 0.045, cabFront], [[-W, deck], [W, deck], ...gable], { holes: [...e.frontWindows, disc(0, C, Rb + 0.012, 36)], back: "ash" });
  b.cut(wood, "s", [cabBack, cabBack + 0.045], [[-W, F + 1.9 - e.low], ...arched(-W + 0.1, W - 0.1, F + 1.8 - e.low, F + 1.98 - e.low, 0.08).slice(2).reverse(), [W, F + 1.9 - e.low], ...gable], { edge: wood });
  for (const side of both) b.block(wood, [cabBack, cabBack + 0.07], order(side * W, side * (W - 0.09)), [deck, eaves], 0.008);
  // A low gate of iron holds the coal back from the footplate.
  if (look.bunker) b.cut("iron", "s", [cabBack - 0.02, cabBack], rect(-W + 0.05, W - 0.05, deck, F + 0.95), { holes: [arched(-0.3, 0.3, F + 0.02, F + 0.55, 0.12)], bevel: 0.004 });
  const n = 18, [r0, r1] = [cabBack - look.hood, cabFront + (look.brow ?? 0.24)];
  const arch = (lift) => Array.from({ length: n + 1 }, (_, i) => { const l = (W + e.over) * (1 - (2 * i) / n); return [l, e.roof(l) + lift]; });
  b.cut("roof", "s", [r0, r1], [...arch(0.05), ...arch(0.012).reverse()], { bevel: 0.006 });
  b.open = 3;
  b.cut("ash", "s", [r0 + 0.03, r1 - 0.03], [...arch(0.012), ...arch(0).reverse()]);
  b.open = 8;
  for (const [s, way] of [[r0, 1], [r1, -1]]) b.cut(wood, "s", order(s + way * 0.002, s + way * 0.035), [...arch(0.014), ...arch(-(look.lip ?? 0.05)).reverse()], { bevel: 0.006 });
  if (look.vent) {
    // A small square box on the roof, as the photograph of the Ant shows it. What it was for is not known.
    const [s, l, half, high] = look.vent, z = e.roof(l) + 0.03;
    b.block(wood, [s - half, s + half], [l - half, l + half], [z, z + high], 0.006).block("roof", [s - half - 0.012, s + half + 0.012], [l - half - 0.012, l + half + 0.012], [z + high, z + high + 0.016], 0.004);
  }
  if (look.frieze) {
    // A deep board under the eaves all round. From the side it hides the little that the roof is arched.
    const z = eaves - look.frieze, out = W + e.over - 0.006;
    for (const side of both) b.block(wood, [r0 + 0.01, r1 - 0.01], order(side * W, side * out), [z, eaves - 0.005], 0.006).box("gold", [r0 + 0.01, r1 - 0.01], order(side * W, side * (out + 0.004)), [z - 0.012, z]);
    b.block(wood, [cabFront, r1 - 0.01], [-out, out], [z, eaves + 0.01], 0.006).box("gold", [cabFront, r1 - 0.006], [-out, out], [z - 0.012, z]);
    b.block(wood, [r0 + 0.01, cabBack], [-out, out], [z, eaves + 0.01], 0.006);
  } else for (const side of both) {
    b.block(wood, [r0, r1], order(side * (W + 0.04), side * (W + e.over - 0.004)), [eaves - 0.06, eaves - 0.012], 0.012);
    b.block(wood, [cabBack, cabFront], order(side * W, side * (W + 0.05)), [eaves - 0.09, eaves - 0.03], 0.014);
    if (look.hood > 0.4 && !look.sash) {
      // The roof reaches back over the coal on curved brackets.
      const reach = look.hood - 0.08, drop = look.bracket ?? 0.62, curve = Array.from({ length: 9 }, (_, i) => { const a = (i * PI) / 16; return [cabBack - reach * (1 - cos(a)) * 1.0, eaves - drop + (drop - 0.1) * sin(a)]; });
      b.cut(wood, "l", order(side * (W - 0.05), side * (W - 0.005)), [[cabBack + 0.01, eaves - 0.03], [cabBack - reach, eaves - 0.03], ...curve.reverse(), [cabBack + 0.01, eaves - drop]], { bevel: 0.006 });
    }
    // The door in the front of the cab stands open, along the boiler.
    if (look.leaf) b.cut(wood, "l", order(side * (W - 0.05), side * (W - 0.015)), rect(cabFront, cabFront + look.leaf, F + 0.36, F + 1.9 - e.low), { holes: [rect(cabFront + 0.05, cabFront + look.leaf - 0.05, F + 1.0, F + 1.82 - e.low)], bevel: 0.005 });
  }
  return b;
}

function headlamp(b, e) {
  const { look, bogie } = e, { s: ls, long: ll, half: lh, z: lz, high } = e.lamp;
  b.block("walnut", [ls - ll / 2 - 0.05, ls + ll / 2 + 0.05], [-lh - 0.05, lh + 0.05], [lz - 0.045, lz], 0.014);
  b.block(look.lamp_paint, [ls - ll / 2, ls + ll / 2], [-lh, lh], [lz, lz + high], 0.012);
  b.block("brass", [ls - ll / 2 - 0.015, ls + ll / 2 + 0.015], [-lh - 0.015, lh + 0.015], [lz + high - 0.005, lz + high + 0.018], 0.008);
  b.turned("black", [ls, 0, lz + high], [ls, 0, lz + high + 0.3], [[0, lh * 0.72], [0.1, lh * 0.66], [0.22, lh * 0.42], [0.5, lh * 0.4], [0.52, lh * 0.58], [0.6, lh * 0.58], [0.64, lh * 0.42], [0.86, lh * 0.42], [0.88, lh * 0.55], [0.95, lh * 0.45], [1, 0]], 20);
  const lens = min(lh, high / 2) * 0.94;
  e.lamp.r = lens * 0.9;
  e.lamp.mid = lz + high / 2;
  b.turned("brass", [ls + ll / 2, 0, e.lamp.mid], [ls + ll / 2 + 0.06, 0, e.lamp.mid], [[0, lens * 1.03], [0.5, lens * 1.03], [0.7, lens * 1.1], [1, lens * 1.04], [1, lens * 0.92], [0.6, lens * 0.9]], 32);
  if (bogie || look.hung) for (const side of both) {
    // It hangs out before the smokebox on two scrolls, as in the photograph.
    const l = side * (lh - 0.04), s0 = look.smoke + 0.02;
    b.pipe("iron", [[s0, l, lz - 0.55], [s0 + 0.02, l, lz - 0.36], [s0 + 0.2, l, lz - 0.25], [ls + ll / 2 - 0.02, l, lz - 0.2], [ls + ll / 2 + 0.02, l, lz - 0.05]], 0.026, { bend: 0.16 });
    b.ring("iron", [s0 + 0.13, l, lz - 0.14], [0, 1, 0], 0.075, 0.018, 24, 6);
    b.rod("iron", [s0 - 0.03, l, lz - 0.055], [ls + ll / 2, l, lz - 0.055], 0.02);
  } else for (const side of both) {
    const l = side * lh * 0.8, z = e.shell(l) - 0.02;
    for (const way of both) b.pipe("iron", [[ls + way * ll * 0.45, l, z], [ls + way * ll * 0.12, l, (z + lz) / 2], [ls + way * ll * 0.42, l, lz - 0.04]], 0.015, { bend: 0.08 });
  }
}

// Where the wheels leave room behind the boiler the floor of the cab lies lower than the deck round it, in
// a box of iron that hangs there. The photograph of the Bode shows the box, and the floor in it is a guess.
function sunkFloor(b, e, tail) {
  const { look, F, W, deck, cabBack, cabFront } = e, [s0, s1, s2, s3 = cabFront] = look.sunk, w = W - 0.03, z0 = 0.39, z1 = 0.3; // it ends at s3, before a wheel that stands under the cab
  for (const side of both) {
    b.block("frame", [tail, cabFront], order(side * (W - 0.045), side * (W + 0.02)), [deck - 0.045, deck], 0.004);
    b.cut("black", "l", order(side * (W - 0.045), side * w), [[s0, z0], [s1, z0], [s1, z1], [s2, z1], [s2, z0], [s3, z0], [s3, deck - 0.04], [s0, deck - 0.04]]);
  }
  b.block("frame", [tail, cabBack + 0.045], [-W - 0.02, W + 0.02], [deck - 0.045, deck], 0.004);
  b.box("black", [s0, s0 + 0.015], [-w, w], [z0, deck - 0.04]).box("black", [s3 - 0.015, s3], [-w, w], [z0, s3 < cabFront ? F - 0.05 : deck]);
  b.box("black", [s0, s3], [-w, w], [z0, z0 + 0.015]).box("black", [s1, s2], [-w + 0.016, w - 0.016], [z1, z0]);
}
// Tanks that hang high at the boiler, of riveted plate with rounded lower edges, and the steam pipes outside, as the later
// photograph of the Ant shows them. look.side_low is the height of their bottom above the rail.
function hungTanks(b, e) {
  const { look, W, R, C, r } = e, [s0, s1] = look.side, z0 = look.side_low, z1 = z0 + look.side_high, out = W - 0.06, paint = look.tank_paint, q = 0.07;
  const seam = s0 + (s1 - s0) * 0.31, valve = look.dome[0] + 0.36, top = C + R + 0.22;
  for (const side of both) {
    const round = Array.from({ length: 7 }, (_, i) => { const a = (i * PI) / 12; return [side * (out - q + q * cos(a)), z0 + q - q * sin(a)]; });
    b.cut(paint, "s", [s0, s1], [[side * (R - 0.02), z1], [side * out, z1], ...round, [side * (R - 0.02), z0]], { bevel: 0.008 });
    for (const s of [s0 + 0.03, seam, seam + 0.035, s1 - 0.03]) b.studs(paint, Array.from({ length: 12 }, (_, i) => [s, side * out, z0 + 0.06 + (i * (z1 - z0 - 0.09)) / 11]), [0, side, 0], 0.008, 0.6);
    for (const s of [s0 + 0.22, seam + 0.1]) b.studs("worn", [[s, side * out, z0 + 0.085]], [0, side, 0], 0.014, 0.8);
    // Flat straps stand on the frame and carry them.
    for (const s of [s0 + 0.28, s0 + 0.96]) b.block("iron", [s - 0.025, s + 0.025], order(side * (out - 0.14), side * (out - 0.12)), [look.rails[1] - 0.06, z0 + 0.01], 0.004).block("iron", [s - 0.025, s + 0.025], order(side * 0.33, side * (out - 0.12)), [look.rails[1] - 0.06, look.rails[1] - 0.04], 0.004);
    // Live steam goes outside, from the valve before the dome round the boiler and down into the chest.
    const [x, z] = look.chest;
    b.pipe("iron", [[valve, side * 0.05, top], [valve + 0.16, side * 0.3, top - 0.02], [x - 0.06, side * 0.62, top], [x, side * 0.74, z + 0.1], [x + 0.02, side * 0.75, z]], 0.032, { bend: 0.06 });
    b.pipe("copper", [[s0 + 0.9, side * (out - 0.2), z0 + 0.02], [s0 + 0.9, side * (out - 0.2), z0 - 0.18], [s0 + 0.9, 0, z0 - 0.22]], 0.03, { bend: 0.07 });
  }
  b.turned("iron", [valve, 0, C + R - 0.02], [valve, 0, top + 0.07], [[0, 0.1], [0.3, 0.07], [0.55, 0.07], [0.6, 0.095], [0.9, 0.095], [0.93, 0.05], [1, 0.04], [1, 0]], 20, 3);
  b.pipe("iron", [[look.dome[0] + look.dome[1] - 0.02, 0, top - 0.01], [valve, 0, top - 0.01]], 0.045);
  // A thin pipe from the dome blows up the fire through the foot of the stack.
  b.pipe("worn", [[look.dome[0], -look.dome[1] - 0.01, top + 0.12], [look.stack[1] - 0.3, -0.19, top + 0.03], [look.stack[1], -0.13, top - 0.02]], 0.012, { bend: 0.05 });
  // The water goes in behind the dome.
  const fill = look.dome[0] - look.dome[1] - 0.2;
  for (const side of both) b.turned("black", [fill, side * (out - 0.16), z1 - 0.004], [fill, side * (out - 0.16), z1 + 0.06], [[0, 0.12], [0.6, 0.12], [0.62, 0.13], [0.85, 0.13], [1, 0.09], [1, 0]], 20, 3);
}
// Beams, and the step and the big block of the draw gear before the smokebox.
function plainBeams(b, e) {
  const { look, L } = e, s = L - 0.2;
  b.block("black", [s - 0.17, s], [-0.755, 0.755], [0.31, 0.485], 0.01);
  b.block("steel", [look.smoke + 0.02, s - 0.01], [-0.52, 0.52], [0.484, 0.497], 0.004);
  b.block("frame", [look.cylinder + 0.3, s - 0.1], [-0.34, 0.34], [0.34, 0.484], 0.01);
  b.block("black", [s - 0.02, s + 0.075], [-0.17, 0.17], [0.3, 0.56], 0.02);
  for (const side of both) b.stripe("gold", "l", side * 0.756, side, rect(s - 0.155, s - 0.015, 0.325, 0.47, 0.012), 0.008);
  for (const side of both) b.stripe("gold", "s", s + 0.001, 1, rect(...order(side * 0.2, side * 0.735), 0.325, 0.47, 0.012), 0.008);
}
// Cordwood in the back of the cab, behind the seat. The other half of the back is the way in.
function woodbox(b, e) {
  const { look, F, W, cabBack, deck, wood, eaves } = e, [s0, s1, l0, l1] = look.woodbox, random = randomSeries(11), n = 5, thick = (l1 - l0) / n;
  b.cut(wood, "s", [cabBack, cabBack + 0.03], rect(-W, l1 + 0.03, deck, F + 1.0), { back: "ash" });
  b.block(wood, [cabBack, cabBack + 0.045], [l1 - 0.01, l1 + 0.05], [deck, eaves - 0.06], 0.006);
  b.block("walnut", [s1 - 0.022, s1], [l0, l1 + 0.025], [F, F + 0.5], 0.006).block("walnut", [s0, s1], [l1, l1 + 0.025], [F, F + 0.6], 0.006);
  b.open = 5;
  for (let row = 0; row < 8; row++) for (let i = 0; i < n; i++) {
    b.shade = 0.75 + 0.5 * random();
    b.billet([(s0 + s1) / 2 - 0.012 + (random() - 0.5) * 0.02, l0 + thick * (i + 0.5) + (row % 2 ? 0.012 : -0.012), F + 0.055 + row * 0.1], s1 - s0 - 0.06, 0.054 + random() * 0.007, 5 + (random() * 2 | 0));
  }
  b.shade = 1;
  b.open = 8;
}

// The iron box behind the crew, and what is in it.
function bunker(b, e) {
  const { look, F, W, deck, bogie } = e, [f0, f1] = look.bunker, walls = F + (bogie ? 1.02 : 0.92);
  for (const side of both) b.cut(look.bunker_paint, "l", order(side * (W - 0.075), side * (W - 0.04)), rect(f0, f1, deck, walls), { bevel: 0.006 });
  b.cut(look.bunker_paint, "s", [f0, f0 + 0.035], rect(-W + 0.045, W - 0.045, deck, walls), { bevel: 0.006 });
  // The coping flares, and keeps the coal off the road.
  for (const side of both) {
    b.surface(look.bunker_paint, [0, 0.33, 0.66, 1].map((t) => [f0 - 0.09 * t * t, f1].map((s) => [s, side * (W - 0.04 + 0.075 * t * t), walls - 0.01 + 0.13 * t])));
    b.rod("worn", [f0 - 0.09, side * (W + 0.035), walls + 0.12], [f1, side * (W + 0.035), walls + 0.12], 0.012);
  }
  b.surface(look.bunker_paint, [0, 0.33, 0.66, 1].map((t) => both.map((side) => [f0 - 0.09 * t * t, side * (W - 0.04 + 0.075 * t * t), walls - 0.01 + 0.13 * t])));
  b.rod("worn", [f0 - 0.09, -W - 0.035, walls + 0.12], [f0 - 0.09, W + 0.035, walls + 0.12], 0.012);
  fuel(b, e, walls);
  if (!look.well) return;
  // Behind the coal the box is a tank for water, with a lid to fill it by.
  const s1 = f0 + look.well;
  b.box(look.bunker_paint, [f0 + 0.03, s1], [-W + 0.06, W - 0.06], [walls - 0.05, walls]).box(look.bunker_paint, [s1 - 0.03, s1], [-W + 0.06, W - 0.06], [walls, walls + 0.12]);
  b.turned("black", [f0 + look.well / 2, 0, walls], [f0 + look.well / 2, 0, walls + 0.16], [[0, 0.22], [0.7, 0.22], [0.72, 0.24], [0.88, 0.24], [1, 0.18]], 24, 3);
}

// The front of a road engine: the frames run on to a beam, with a deck over them, and under it either a
// pilot of slats, whose toe is the foremost part of her, or a board on which a switchman stands.
function frontEnd(b, e) {
  const { look, W, k, r, L } = e, s = look.beam, half = W - 0.12, [z0, z1] = [0.8, 1.08], paint = look.pilot_paint ?? "red";
  b.open = 8;
  const slat = look.slats?.[1] ?? 0.03, beam = look.beam_paint ?? paint;
  b.block(beam, [s - 0.12, s + 0.08], [-half, half], [z0, z1], 0.014);
  for (const side of both) b.block("frame", [look.cylinder + 0.3, s - 0.1], order(side * 0.32 * k, side * 0.4 * k), [min(r + 0.02, z0), z1 - 0.12], 0.01);
  b.block("frame", [look.smoke + 0.04, s - 0.1], [-half * 0.62, half * 0.62], [z1 - 0.03, z1], 0.006);
  if (!look.pilot) {
    b.block("oak", [s + 0.1, L], [-1.1, 1.1], [0.3, 0.35], 0.008);
    for (const l of [-0.85, 0.85]) b.pipe("iron", [[s + 0.09, l, z0 + 0.1], [s + 0.09, l, 0.29], [L - 0.04, l, 0.29]], 0.022, { bend: 0.06 });
  } else {
    // Where look.slats is given the slats end at the top of the beam, and their number on either side is its first figure.
    const [n, , out, high] = look.slats ? [look.slats[0], 0, 0.1, z1 - 0.02] : [11, 0, 0.2, z0 + 0.05], wide = half - 0.08;
    const toe = (t) => [s + out + (L - s - (out + 0.03)) * (1 - abs(t)), wide * t, 0.14], up = (t) => [s + 0.1, wide * 0.9 * t, high];
    for (let i = -n; i <= n; i++) {
      const t = i / n, [p, q] = [toe(t), up(t)], w = slat;
      b.shade = i % 2 ? 0.85 : 1.05;
      b.along = "s";
      // A slat is a board that lies in the slope of the pilot.
      const at = (o, x, d) => [o[0] + d * 0.6, o[1] + x, o[2] + d], c = [[-w, 0.02], [w, 0.02], [w, -0.02], [-w, -0.02]];
      c.forEach(([x, d], j) => { const [y, f] = c[(j + 1) % 4]; b.face(paint, at(p, x, d), at(p, y, f), at(q, y, f), at(q, x, d)); });
      b.face(paint, ...c.map(([x, d]) => at(p, x, d)));
    }
    b.shade = 1;
    b.along = null;
    b.pipe("iron", Array.from({ length: 5 }, (_, i) => toe(-1 + i / 2)), 0.03, { bend: 0.03 });
    b.block(beam, [s + 0.08, s + 0.15], [-wide * 0.94, wide * 0.94], [z0 - 0.02, z0 + 0.1], 0.012);
  }
  // A beam behind, where cars couple to her tank.
  if (look.bunker) b.block("frame", [look.tail - 0.08, look.tail + 0.06], [-W + 0.1, W - 0.1], [0.74, 1.02], 0.012).block("frame", [look.tail, look.bunker[1]], [-0.3, 0.3], [look.trail, e.deck - 0.1], 0.01);
}

// Coal or cordwood behind the crew.
function fuel(b, e, walls) {
  const { spec, look, F, W, cabBack, deck } = e, f0 = look.bunker[0] + (look.well ?? 0), random = randomSeries(spec.key.length * 97 + 5);
  b.open = 7;
  if (spec.fuel.name !== "coal") {
    for (let row = 0; row < 10; row++)
      for (let i = 0; i < 13; i++) {
        b.shade = 0.75 + 0.5 * random();
        b.billet([(f0 + cabBack) / 2 + (random() - 0.5) * 0.05, -W + 0.19 + i * 0.137 + (row % 2) * 0.05, deck + 0.07 + row * 0.106 + random() * 0.012], cabBack - f0 - 0.09, 0.058 + random() * 0.013, 5 + (random() * 2 | 0));
      }
    b.shade = 1;
    b.open = 8;
    return;
  }
  const high = (s, l) => walls - 0.16 + 0.34 * (1 - (l / W) ** 2) * (0.55 + 0.45 * (s - f0) / (cabBack - f0));
  const grid = Array.from({ length: 9 }, (_, i) => Array.from({ length: 11 }, (_, j) => { const s = f0 + 0.03 + ((cabBack - f0 - 0.05) * i) / 8, l = (W - 0.08) * (-1 + j / 5); return [s, l, high(s, l) - 0.03]; }));
  b.surface("coal", grid);
  // The near face of the heap, behind the gate.
  if (e.road) b.surface("coal", [grid.at(-1), grid.at(-1).map(([s, l]) => [s, l, deck])]);
  const count = Math.round((cabBack - f0) * 260);
  for (let i = 0; i < count; i++) {
    const s = f0 + 0.09 + random() * (cabBack - f0 - 0.16), l = (random() * 2 - 1) * (W - 0.15);
    b.lump("coal", [s, l, high(s, l) + random() * 0.02], 0.035 + 0.075 * random() ** 2, random);
  }
  for (let i = 0; i < 30; i++) b.lump("coal", [cabBack + random() ** 2 * 0.35, (random() * 2 - 1) * 0.3, F + 0.02], 0.018 + random() * 0.03, random);
  b.open = 8;
}

// Couplers, steps, handrails, pipes, bolts: what one sees from the platform.
export function trim(e) {
  const { spec, look, F, W, C, R, bh, front, cabBack, cabFront, deck, L, r, waist, bogie, Rb } = e, b = shop();
  const ends = look.bunker && !e.road ? [[0.2, -1], [L - 0.2, 1]] : [], couplers = bogie ? [[0.0, -1, deck - 0.22]] : ends.map(([s, way]) => [s, way, 0.64]);
  for (const [s, way, z] of couplers) coupler(b, s, way, z, 0.2);
  if (!bogie) for (const [s, way] of ends) {
    b.studs("worn", [-0.78, -0.62, -0.4, 0.4, 0.62, 0.78].flatMap((l) => [[s - way * 0.02, l, 0.58], [s - way * 0.02, l, 0.72]]), [way, 0, 0], 0.017, 0.8);
    for (const side of both) {
      // Flag staffs with a brass knob, and footboards for the switchman.
      const q = [s - way * 0.07, side * 0.84];
      b.turned("steel", [...q, 0.8], [...q, 1.38], [[0, 0.03], [0.05, 0.03], [0.07, 0.014], [0.9, 0.011]]).turned("brass", [...q, 1.31], [...q, 1.42], [[0, 0.012], [0.2, 0.02], [0.4, 0.013], [0.65, 0.026], [0.9, 0.012], [1, 0]], 10);
      b.block("oak", order(s, s + way * 0.17), order(side * 0.3, side * 0.88), [0.2, 0.235], 0.006);
      for (const l of [0.36, 0.82]) b.pipe("iron", [[s - way * 0.05, side * l, 0.52], [s - way * 0.03, side * l, 0.21], [s + way * 0.16, side * l, 0.19]], 0.013, { bend: 0.04 });
    }
  }
  if (e.road) frontTrim(b, e);
  if (look.sunk) plainTrim(b, e);
  if (bogie) {
    b.studs("worn", [-0.78, -0.5, -0.25, 0.25, 0.5, 0.78].map((l) => [0.02, l, deck - 0.22]), [-1, 0, 0], 0.018, 0.8);
    for (const l of [-0.84, 0.84]) b.pipe("worn", [[0.02, l, deck - 0.14], [-0.05, l, deck - 0.16], [-0.05, l, deck - 0.6], [0.02, l, deck - 0.62]], 0.012, { bend: 0.03 });
  }
  // Steps under the door, and grab irons beside it.
  const [d0, d1] = e.way, mid = (d0 + d1) / 2;
  if (!look.sunk) for (const side of both) {
    const l = side * (W - 0.02);
    for (const s of [mid - 0.17, mid + 0.17]) b.cut("iron", "s", [s - 0.006, s + 0.006], [[l - 0.025, deck - 0.05], [l + 0.025, deck - 0.05], [l + side * 0.03 + 0.025, 0.4], [l + side * 0.03 - 0.025, 0.4]]);
    b.block("worn", [mid - 0.2, mid + 0.2], order(l - side * 0.07, l + side * 0.12), [0.4, 0.425], 0.006);
    if (deck > 1) b.block("worn", [mid - 0.18, mid + 0.18], order(l - side * 0.05, l + side * 0.09), [0.72, 0.742], 0.006);
    for (const s of look.door ? [d0 - 0.045, d1 + 0.045] : [cabBack + 0.02]) rail(b, "brass", [[s, side * (W + 0.05), F + 0.1], [s, side * (W + 0.05), F + 1.0]], [0, side, 0], 0.013, 0.05);
  }
  sides(b, e);
  roofing(b, e);

  // --- On the boiler. ---
  const around = (paint, s, q, n, size) => { // rivets that point outward
    for (let i = 0; i < n; i++) { const a = (i * 2 * PI) / n; b.studs(paint, [[s, q * cos(a), C + q * sin(a)]], [0, cos(a), sin(a)], size, 0.55); }
  };
  around("black", front + 0.035, R + 0.02, 44, 0.012);
  around("black", look.smoke - 0.05, R + 0.02, 44, 0.012);
  // A long smokebox is of two sheets, with a seam between them.
  if (look.seam) for (const x of [-0.05, 0.05]) around("black", look.seam + x, R + 0.02, 44, 0.012);
  b.circle("worn", [look.smoke + 0.024, 0, C], [1, 0, 0], R * 0.9, 20, 0.016, 0.8);
  // Hinges and handles of the smokebox door, with a number plate in the middle.
  for (const z of [-0.45, 0.45]) {
    const half = sqrt(max(0, 0.72 ** 2 - z * z)) * R;
    b.cut("black", "s", [look.smoke + 0.04, look.smoke + 0.075], [[-half, C + z * R - 0.012], [half + 0.14, C + z * R - 0.02], [half + 0.14, C + z * R + 0.02], [-half, C + z * R + 0.012]], { bevel: 0.006 });
    b.rod("worn", [look.smoke + 0.055, half + 0.13, C + z * R - 0.05], [look.smoke + 0.055, half + 0.13, C + z * R + 0.05], 0.018);
  }
  if (!look.saddle) b.turned("brass", [look.smoke + 0.07, 0, C], [look.smoke + 0.11, 0, C], [[0, R * 0.33], [0.5, R * 0.33], [0.7, R * 0.31], [0.7, R * 0.27], [0.5, R * 0.265], [0.5, 0]], 30);
  for (const a of [0.6, 2.54, 4.5]) b.block("worn", [look.smoke + 0.03, look.smoke + 0.07], [R * 0.79 * cos(a) - 0.02, R * 0.79 * cos(a) + 0.02], [C + R * 0.79 * sin(a) - 0.032, C + R * 0.79 * sin(a) + 0.032], 0.006);
  const plateS = look.maker ?? front + (look.smoke - front) * 0.42;
  if (look.number) for (const side of both) b.turned("brass", [plateS, side * (R + 0.012), C], [plateS, side * (R + 0.03), C], [[0, 0.135], [0.7, 0.135], [1, 0.12], [0.8, 0.11], [0.8, 0]], 30);
  // Handrails on knobs.
  const big = look.wagon ? Rb : R, [railUp, railL] = look.rail ?? [big * 0.72, big * 0.74 + 0.05], railZ = C + railUp;
  // look.handrail is its place, its height above the rail and where it ends, for one that does not follow the boiler.
  if (!look.saddle) for (const side of both) {
    if (look.handrail) { const [l, z, to] = look.handrail, q = hypot(l, z - C); rail(b, "brass", [[cabFront, side * l, z], [to, side * l, z]], [0, (side * l) / q, (z - C) / q], 0.016, q - R); }
    else if (look.rail) rail(b, "steel", [[cabFront, side * railL, railZ], [look.smoke, side * railL, railZ]], [0, 0, 1], 0.014, railZ - e.shell(railL));
    else rail(b, "brass", [[cabFront, side * railL, railZ], [look.smoke - 0.06, side * railL, railZ]], [0, side * 0.72, 0.7], 0.013, 0.05 + big - R);
  }
  // Rivets up the stack.
  const [, stackS, top, pipe, wide, lip, [neck, brim] = [0.47, 0.71]] = look.stack, foot = C + R + 0.02, tall = top - foot;
  if (look.stack[0] === "diamond") {
    b.studs("soot", Array.from({ length: 11 }, (_, i) => [stackS, -pipe - 0.001, foot + 0.15 + i * tall * 0.026 * (neck / 0.47)]), [0, -1, 0], 0.008, 0.6);
    for (let i = 0; i < 30; i++) {
      const a = (i * 2 * PI) / 30, d = [cos(a), sin(a)], q = wide * 0.93;
      b.studs("soot", [[stackS + d[0] * q, d[1] * q, foot + tall * (brim - 0.03)]], [d[0], d[1], -0.7], 0.008, 0.6).studs("soot", [[stackS + d[0] * (lip + 0.02), d[1] * (lip + 0.02), foot + tall * 0.93]], [d[0], d[1], 0.7], 0.008, 0.6);
    }
  }
  b.circle("worn", [stackS, 0, foot + 0.1], [0, 0, 1], pipe * 1.18, 10, 0.014, 0.8);
  // Whistle and safety valve on the crown of the dome.
  const { whistle, valve } = fittings(e), k = bogie ? 1.35 : look.tower || look.low_dome ? 0.78 : 1;
  b.rod("brass", whistle, [whistle[0], whistle[1], whistle[2] + 0.09 * k], 0.017 * k);
  b.turned("brass", [whistle[0], whistle[1], whistle[2] + 0.08 * k], [whistle[0], whistle[1], whistle[2] + 0.36 * k], [[0, 0.03 * k], [0.08, 0.044 * k], [0.16, 0.044 * k], [0.18, 0.014 * k], [0.28, 0.014 * k], [0.29, 0.04 * k], [0.88, 0.04 * k], [0.92, 0.03 * k], [0.94, 0.012], [0.97, 0.016], [1, 0]], 18);
  if (look.tower) {
    // One long lever on the pipe, with a rod through the roof to the hand in the cab, and the cord of the bell.
    const [q, high] = look.tower, s0 = whistle[0], s1 = cabFront - 0.32, z = high - 0.035;
    b.block("black", [s1 - 0.02, s0 - q * 0.8], [-0.016, 0.016], [z - 0.02, z + 0.02], 0.005).rod("worn", [s1, 0, z], [s1, 0, e.roof(0)], 0.007);
    b.pipe("rope", [[look.bell, 0.245 * e.bell.size, e.bell.z + 0.08 * e.bell.size], [(look.bell + cabFront) / 2, 0.36, e.bell.z + 0.04], [cabFront, 0.4, F + 1.9]], 0.005);
  } else {
    b.turned("brass", valve, [valve[0], valve[1], valve[2] + 0.2], [[0, 0.036], [0.12, 0.036], [0.14, 0.024], [0.34, 0.022], [0.5, 0.036], [0.88, 0.036], [0.92, 0.028], [1, 0.02]], 14, 3);
    b.pipe("steel", [[valve[0] + 0.05, valve[1], valve[2] + 0.16], [cabFront, valve[1], min(valve[2] + 0.1, e.roof(0) - 0.12)]], 0.008);
    b.pipe("steel", [[whistle[0], whistle[1], whistle[2] + 0.05], [whistle[0] - 0.12, whistle[1], whistle[2] + 0.05], [cabFront, -0.12, e.roof(0.12) - 0.09]], 0.007);
  }

  // --- Feed water: a check valve on each side, and its pipe. ---
  const checkS = front - (bogie ? 0.28 : 0.5);
  for (const [i, f] of spec.feeds.entries()) {
    const side = i ? 1 : -1;
    if (look.saddle) {
      // From the cab a pipe runs over the board and goes down between two wheels, to a pump inside the frames.
      const [, mid, last] = look.axles, down = (mid + last) / 2, l = side * 0.57, z = e.board + 0.03;
      b.pipe("brass", [[cabFront - 0.02, l, z], [down - 0.1, l, z], [down, l, z - 0.13], [down, side * 0.55, r + 0.12]], 0.014, { bend: 0.07 });
      b.turned("brass", [cabFront + 0.2, l, z], [cabFront + 0.2, l, z + 0.17], [[0, 0.026], [0.2, 0.03], [0.4, 0.018], [0.6, 0.032], [0.8, 0.02], [1, 0.012]], 12);
      continue;
    }
    const z = C - 0.1, l = side * sqrt(R * R - (C - z) ** 2);
    const s = look.side ? look.side[1] + 0.09 : checkS; // clear of a side tank
    b.turned("brass", [s, l, z], [s, l + side * 0.12, z], [[0, 0.075], [0.12, 0.075], [0.16, 0.05], [0.4, 0.052], [0.62, 0.066], [0.85, 0.05], [1, 0]], 18);
    b.turned("brass", [s, l + side * 0.065, z + 0.02], [s, l + side * 0.065, z - 0.13], [[0, 0.03], [0.6, 0.026], [0.65, 0.04], [1, 0.04]], 6);
    const drop = [s, l + side * 0.065, z - 0.12];
    if (bogie) b.pipe("copper", [drop, [s, drop[1], C - 0.38], [cabFront - 0.1, drop[1] + side * 0.02, C - 0.38], [cabFront - 0.1, drop[1] + side * 0.02, deck]], 0.027, { bend: 0.1 });
    else if (look.slope) b.pipe("copper", [drop, [s, side * 0.64, z - 0.2], [s + 0.06, side * 0.65, z - 0.3]], 0.02, { bend: 0.06 });
    else if (f.kind === "pump") b.pipe("copper", [drop, [s, side * 0.62, deck + 0.04], [s - 0.05, side * 0.62, deck - 0.2], [look.cylinder - 0.62, side * 0.62, r + 0.1]], 0.02, { bend: 0.08 });
    else { const low = e.road ? e.board - 0.14 : deck + 0.06; b.pipe("copper", [drop, [s, drop[1], low], [cabFront - 0.05, drop[1], low]], 0.02, { bend: 0.06 }); }
  }
  if (bogie) for (const side of both) {
    // The blast pipe of the blower, a long thin line under the rail.
    b.pipe("worn", [[cabFront - 0.05, side * (R + 0.015), C + 0.18], [front + 0.2, side * (R + 0.03), C + 0.16], [front + 0.2, side * (R + 0.03), C + 0.02]], 0.01, { bend: 0.04 });
    b.pipe("worn", [[cabFront - 0.05, side * 0.53, deck + 0.05], [waist + 0.2, side * 0.53, deck + 0.05], [waist + 0.45, side * 0.5, C - 0.52], [front - 0.3, side * 0.48, C - 0.52]], 0.018, { bend: 0.12 });
  }
  // Sand runs down in front of the first drivers.
  if (look.sand && !look.saddle) for (const side of both) {
    const [s, w] = look.sand, first = look.axles[0];
    b.turned("brass", [s, side * (w * 1.25), e.shell(w * 1.25) + 0.03], [s, side * (w * 1.25 + 0.07), e.shell(w * 1.25) - 0.02], [[0, 0.03], [1, 0.024]], 10, 1);
    b.pipe("worn", [[s, side * (w * 1.25 + 0.05), e.shell(w * 1.25)], [s + 0.02, side * (R + 0.02), C + 0.05], [s + 0.15, side * (R + 0.03), C - 0.25], [first + r + 0.06, side * 0.5 * e.k, r + 0.55], [first + r + 0.05, side * 0.5 * e.k, 0.1]], 0.016, { bend: 0.12 });
  }
  // The rod from the reversing lever. On the bogie engine it goes over the boiler: engineGear.js.
  if (!bogie && !look.slope) b.pipe("worn", [[cabFront - 0.02, -(R + 0.08), F + 0.12], [look.axles[0] + 0.1, -(R + 0.08), F + 0.12]], 0.014);
  // Bolts of the firebox, where it shows.
  if (bogie) for (const side of both) for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) b.studs("black", [[bh + 0.42 + i * 0.1, side * 0.5, 0.52 + j * 0.105]], [0, side, 0], 0.013, 0.5);
  // On the tanks.
  if (look.saddle) {
    const { r: wide, z, to, fill, low, line } = look.saddle;
    // Two rows of rivets round the front sheet, and a knob on the lid.
    for (const s of [line[1] + 0.065, to - 0.03]) for (let i = 0; i <= 30; i++) { const a = -0.12 + (i * (PI + 0.24)) / 30; b.studs("black", [[s, (wide + 0.004) * cos(a), z + (wide + 0.004) * sin(a)]], [0, cos(a), sin(a)], 0.011, 0.6); }
    b.turned("brass", [fill, 0, z + wide + 0.19], [fill, 0, z + wide + 0.27], [[0, 0.03], [0.3, 0.014], [0.5, 0.026], [0.8, 0.026], [1, 0]], 14);
    // Pipes come down over the tank from the foot of the front dome, and run back to the cab along its lower edge.
    const [ps, w] = look.sand, q = wide + 0.022, from = w * 1.2;
    for (const side of both) {
      const a0 = Math.acos(from / q), arc = Array.from({ length: 9 }, (_, i) => { const a = a0 * (1 - i / 8); return [ps, side * q * cos(a), z + q * sin(a)]; });
      b.pipe("brass", [...arc, [ps, side * q, low + 0.05], [ps - 0.09, side * (q + 0.012), low + 0.045], [cabFront - 0.02, side * (q + 0.012), low + 0.11]], 0.017, { bend: 0.06 });
      b.pipe("worn", [[look.axles[0] + r + 0.03, side * 0.44, low], [look.axles[0] + r + 0.05, side * 0.5, r + 0.3], [look.axles[0] + r + 0.05, side * 0.5, 0.1]], 0.016, { bend: 0.1 });
    }
  }
  if (look.side && !look.side_low) for (const side of both) {
    const [s0, s1] = look.side, l = side * (W - 0.08), z = [deck, deck + (look.side_high ?? 0.8)];
    b.moulding(look.tank_paint, "l", l, side, rect(s0 + 0.06, s1 - 0.06, z[0] + 0.08, z[1] - 0.1, 0.05), 0.024, 0.01);
    b.stripe("gold", "l", l + side * 0.003, side, rect(s0 + 0.12, s1 - 0.12, z[0] + 0.14, z[1] - 0.16, 0.035), 0.01);
    b.stripe("gold", "l", l + side * 0.003, side, rect(s0 + 0.03, s1 - 0.03, z[0] + 0.045, z[1] - 0.055, 0.03), 0.006);
    b.studs(look.tank_paint, Array.from({ length: 28 }, (_, i) => [s0 + 0.05 + (i * (s1 - s0 - 0.1)) / 27, l, z[0] + 0.022]), [0, side, 0], 0.009, 0.5);
    b.rod("iron", [s1 - 0.28, side * (W - 0.48), z[1] + 0.07], [s1 - 0.28, side * (W - 0.14), z[1] + 0.07], 0.011);
    b.pipe("copper", [[s1 - 0.1, side * (R + 0.12), z[0] + 0.04], [s1 - 0.1, side * (R + 0.12), z[0] - 0.2], [s1 - 0.1, 0, z[0] - 0.22]], 0.03, { bend: 0.09 });
  }
  if (!look.bunker) return b;
  const [f0, f1] = look.bunker, walls = F + (bogie ? 1.02 : 0.92);
  for (const side of both) {
    const l = side * (W - 0.04), n = Math.round((f1 - f0) / 0.055);
    // Rows of rivets, as they stand out in the photograph of the Denny.
    for (const z of bogie ? [deck + 0.05, deck + 0.46, walls - 0.2] : [deck + 0.05, walls - 0.05]) b.studs(look.bunker_paint, Array.from({ length: n }, (_, i) => [f0 + 0.03 + ((f1 - f0 - 0.06) * i) / (n - 1), l, z]), [0, side, 0], 0.009, 0.55);
    if (!bogie && f1 - f0 > 0.3) b.stripe("gold", "l", l + side * 0.003, side, rect(f0 + 0.06, f1 - 0.05, deck + 0.13, walls - 0.12, 0.03), 0.008);
  }
  b.studs(look.bunker_paint, Array.from({ length: 34 }, (_, i) => [f0, -W + 0.09 + (i * (2 * W - 0.18)) / 33, deck + 0.05]), [-1, 0, 0], 0.009, 0.55);
  b.studs(look.bunker_paint, Array.from({ length: 34 }, (_, i) => [f0, -W + 0.09 + (i * (2 * W - 0.18)) / 33, walls - 0.05]), [-1, 0, 0], 0.009, 0.55);
  return b;
}

// Couplers, and an iron step under the open half of the back of the cab.
function plainTrim(b, e) {
  const { look, L, W, cabBack, deck, eaves } = e, s = look.tail;
  coupler(b, look.sunk[0], -1, 0.51, 0.36);
  coupler(b, L - 0.125, 1, 0.43, 0.12);
  for (const l of [0.18, W - 0.16]) b.pipe("iron", [[s + 0.01, l, 0.46], [s - 0.03, l, 0.26], [s - 0.16, l, 0.25]], 0.013, { bend: 0.04 });
  b.block("oak", [s - 0.17, s - 0.02], [0.14, W - 0.12], [0.255, 0.285], 0.006);
  rail(b, "brass", [[cabBack - 0.05, W - 0.045, deck + 0.35], [cabBack - 0.05, W - 0.045, eaves - 0.5]], [-1, 0, 0], 0.013, 0.05);
}
// What one sees near by at the front of a road engine, and at the back of her tank.
function frontTrim(b, e) {
  const { look, W, C, R, L } = e, s = look.beam, half = W - 0.12;
  coupler(b, s + 0.08, 1, 0.94, look.pilot ? 0.28 : 0.3);
  b.studs("worn", [-0.92, -0.7, -0.4, 0.4, 0.7, 0.92].flatMap((q) => [[s + 0.08, q * half, 0.86], [s + 0.08, q * half, 1.02]]), [1, 0, 0], 0.02, 0.7);
  for (const side of both) {
    // Long braces from the side of the smokebox to the deck.
    if (look.brace) { const [[s0, z0], [s1, z1]] = look.brace, l = Math.sqrt(max(0, (R + 0.02) ** 2 - (z0 - C) ** 2)); b.rod("steel", [s0, side * l, z0], [s1, side * half * 0.6, z1], 0.02, 0.02, 8).ball("steel", [s0, side * l, z0], 0.04, 8); }
    // Stays from the smokebox down to the beam, and a flag staff on either end of it.
    if (look.stays) { const [[a, c], [d, f]] = look.stays; b.rod("steel", [a, side * sqrt(R * R - (c - C) ** 2), c], [d, side * half * 0.62, f], 0.024, 0.024, 8); }
    else b.rod("worn", [look.smoke + 0.03, side * R * 0.62, C - R * 0.66], [s - 0.02, side * half * 0.5, 1.07], 0.02, 0.02, 8);
    if (look.staff === false) b.turned("steel", [s - 0.06, side * half * 0.8, 1.08], [s - 0.06, side * half * 0.8, 1.3], [[0, 0.07], [0.12, 0.07], [0.16, 0.035], [0.8, 0.04], [0.82, 0.055], [1, 0.05], [1, 0]], 12);
    else b.turned("steel", [s - 0.02, side * (half - 0.09), 1.08], [s - 0.02, side * (half - 0.09), 1.62], [[0, 0.03], [0.06, 0.03], [0.08, 0.013], [0.93, 0.011]], 10).ball("brass", [s - 0.02, side * (half - 0.09), 1.63], 0.024, 6);
    if (look.pilot) b.rod("iron", [s, side * half * 0.4, 0.82], [s + 0.2 + (L - s - 0.23) * 0.6, side * half * 0.36, 0.17], 0.02, 0.02, 8);
  }
  // The bar to couple with lies on the slope of the pilot until it is wanted.
  if (look.pilot) b.pipe("iron", [[s + 0.2, 0, 0.94], [s + 0.42, 0, 0.86], [L - 0.14, 0, 0.27]], 0.035, { bend: 0.1 }).ring("iron", [L - 0.12, 0, 0.27], [0, 1, 0], 0.06, 0.02, 16, 6);
  if (!look.bunker) return;
  const t = look.tail - 0.08;
  coupler(b, t, -1, 0.88, t - 0.02);
  b.studs("worn", [-0.92, -0.6, -0.3, 0.3, 0.6, 0.92].map((q) => [t, q * (W - 0.1), 0.88]), [-1, 0, 0], 0.02, 0.7);
  for (const side of both) for (const x of [0.36, 0.78]) b.pipe("iron", [[t + 0.02, side * x * W, 0.76], [t - 0.02, side * x * W, 0.32], [t - 0.22, side * x * W, 0.32]], 0.014, { bend: 0.04 });
  for (const side of both) b.block("oak", [t - 0.24, t - 0.02], order(side * 0.3, side * (W - 0.12)), [0.33, 0.365], 0.006);
}

// Where the whistle and the safety valve stand.
export function fittings(e) {
  const [s, w] = e.look.dome, z = e.crown.dome - 0.004;
  if (e.look.tower) return { whistle: [s - 0.02, 0, z], valve: [s, -e.look.tower[0], z - 0.1] };
  return { whistle: [s - 0.02, e.bogie ? 0 : -w * 0.26, z], valve: [s + (e.bogie ? -0.12 : 0.03), w * 0.3, z - (e.bogie ? 0.02 : 0)] };
}

// A rail on turned knobs, that stand on what lies the other way from out.
function rail(b, paint, points, out, r, off) {
  const [p, q] = points, long = hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), n = max(1, Math.round(long / 0.95));
  b.pipe(paint, points, r);
  for (let i = 0; i <= n; i++) {
    const k = (0.03 + (i / n) * (long - 0.06)) / long, at = p.map((x, j) => x + (q[j] - x) * k);
    b.ball(paint, at, r * 1.75, 6).turned(paint, at.map((x, j) => x - out[j] * off * 1.15), at, [[0, r * 1.9], [0.2, r * 1.7], [0.35, r * 0.8], [1, r * 0.9]], 8);
  }
}

// Link and pin: a cast pocket, its pin on a chain, and a link.
export function coupler(b, s, way, z, reach) {
  b.block("iron", order(s - way * 0.02, s + way * 0.03), [-0.15, 0.15], [z - 0.13, z + 0.13], 0.012);
  const mouth = Array.from({ length: 13 }, (_, i) => { const a = PI / 2 - (i * PI) / 12; return [s + way * (reach - 0.05 + 0.05 * cos(a)), 0.125 * sin(a)]; });
  for (const [z0, z1] of [[z + 0.035, z + 0.09], [z - 0.09, z - 0.035]]) b.cut("iron", "z", [z0, z1], [[s, 0.075], [s + way * 0.07, 0.085], ...mouth, [s + way * 0.07, -0.085], [s, -0.075]], { bevel: 0.01 });
  for (const side of both) b.block("iron", order(s, s + way * (reach - 0.06)), order(side * 0.066, side * 0.1), [z - 0.05, z + 0.05], 0.008);
  const pin = s + way * (reach - 0.075);
  b.rod("worn", [pin, 0, z - 0.15], [pin, 0, z + 0.12], 0.017).turned("worn", [pin, 0, z + 0.115], [pin, 0, z + 0.145], [[0, 0.03], [0.6, 0.032], [1, 0.022]], 10, 1);
  b.ring("worn", [pin, 0, z + 0.165], [0, 1, 0], 0.022, 0.006, 12, 5);
  b.pipe("worn", [[pin, 0.02, z + 0.17], [pin - way * 0.05, 0.07, z + 0.1], [s + way * 0.03, 0.13, z + 0.14]], 0.006, { bend: 0.05 });
}

// Mouldings, panels and stripes on the sides of the cab.
function sides(b, e) {
  const { look, F, W, deck, cabBack, cabFront, eaves, wood, bogie } = e, trimmed = look.trim ?? wood;
  // The spans of wall on both sides of the door carry a panel each.
  const spans = e.spans.filter(([a, c]) => c - a > 0.2);
  e.panels = spans;
  for (const side of both) {
    const l = side * W;
    for (const w of e.windows) b.moulding(trimmed, "l", l, side, grow(w, 0.032), 0.032, 0.015);
    if (e.door) b.moulding(trimmed, "l", l, side, grow(e.door, 0.032), 0.032, 0.013);
    for (const s of [cabBack, cabFront]) b.block(trimmed, order(s, s + (s === cabBack ? 0.045 : -0.045)), order(l, l + side * 0.014), [deck, eaves - 0.09], 0.006);
    if (look.frieze) {
      // One sill along the whole side and two long panels with round ends under it, as in the photograph.
      b.block(trimmed, [cabBack, cabFront], order(l, l + side * 0.03), [F + 0.955, F + 0.99], 0.008);
      for (const z of [F + 0.415, F + 0.77]) for (const [grow, w] of [[0, 0.012], [-0.028, 0.005]]) b.stripe("gold", "l", l + side * 0.003, side, rect(cabBack + 0.075 - grow, cabFront - 0.1 + grow, z - 0.137 - grow, z + 0.137 + grow, 0.136 + grow), w);
      b.rod("gold", [cabFront - 0.012, l + side * 0.006, deck + 0.09], [cabFront - 0.012, l + side * 0.006, eaves - look.frieze - 0.03], 0.008);
      for (const s of [cabBack + 0.1, (look.windows[0][1] + look.windows[1][0]) / 2]) b.rod("gold", [s, l + side * 0.002, F + 1.02], [s, l + side * 0.002, eaves - look.frieze - 0.03], 0.004);
    } else for (const [a, c] of spans) {
      if (look.panes) {
        // One tall panel in each part of the wall, with a line round it.
        b.moulding(trimmed, "l", l, side, rect(a + 0.03, c - 0.03, F + 0.1, F + 0.78), 0.026, 0.014).stripe("gold", "l", l + side * 0.003, side, rect(a + 0.07, c - 0.07, F + 0.14, F + 0.74, 0.02), 0.012);
        continue;
      }
      b.block(trimmed, [a - 0.02, c + 0.02], order(l, l + side * 0.04), [F + 0.93, F + 0.965], 0.01);
      b.moulding(trimmed, "l", l, side, rect(a + 0.03, c - 0.03, F + 0.27, F + 0.72), 0.026, 0.014);
      b.stripe("gold", "l", l + side * 0.003, side, rect(a + 0.075, c - 0.075, F + 0.315, F + 0.675, 0.022), 0.006);
      if (look.hem) continue;
      b.stripe("gold", "l", l + side * 0.003, side, rect(a + 0.03, c - 0.03, F + 0.0, F + 0.225, 0.025), 0.006);
      b.stripe("gold", "l", l + side * 0.003, side, rect(a + 0.03, c - 0.03, F + 0.765, F + 0.9, 0.025), 0.006);
    }
    // Sashes: the last window is glazed, the one beside the seat stands open.
    for (const [i, [a, c]] of look.windows.entries()) {
      const m = side * (W - 0.03);
      b.moulding("walnut", "l", m, side, e.windows[i], i === look.open ? 0.014 : 0.03, 0.02);
      if (i === look.open) b.block("leather", [a, c], order(side * (W - 0.09), side * (W + 0.06)), [F + 1.0, F + 1.035], 0.014);
      else if (!bogie && !look.frieze) b.box("walnut", [a, c], order(m, m + side * 0.016), [F + 1.42, F + 1.445]);
    }
  }
  for (const w of e.frontWindows) b.moulding(trimmed, "s", cabFront, 1, grow(w, 0.028), 0.028, 0.013).moulding("walnut", "s", cabFront - 0.03, 1, w, 0.024, 0.018);
  b.moulding("brass", "s", cabFront, 1, disc(0, e.C, e.Rb + 0.05, 40), 0.045, 0.012);
}
// The same outline, a little larger.
const grow = (ring, d) => {
  const x = ring.map((p) => p[0]), y = ring.map((p) => p[1]), [x0, x1, y0, y1] = [min(...x), max(...x), min(...y), max(...y)], mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  return ring.map(([a, c]) => [mx + (a - mx) * (1 + (2 * d) / (x1 - x0)), my + (c - my) * (1 + (2 * d) / (y1 - y0))]);
};
function roofing(b, e) {
  const { look, W, cabBack, cabFront, eaves } = e, [r0, r1] = [cabBack - look.hood, cabFront + (look.brow ?? 0.24)];
  if (look.frieze) return;
  // Seams of the tin, a hatch that slides, and a gutter over the door.
  for (let s = r0 + 0.42; s < r1 - 0.2; s += 0.5) {
    const n = 14, arch = (lift) => Array.from({ length: n + 1 }, (_, i) => { const l = (W + e.over - 0.01) * (1 - (2 * i) / n); return [l, e.roof(l) + lift]; });
    b.cut("roof", "s", [s - 0.008, s + 0.008], [...arch(0.062), ...arch(0.045).reverse()]);
  }
  if (look.vent) return;
  const m = (cabBack + cabFront) / 2 - 0.2, z = e.roof(0.3) + 0.04;
  if (!look.square) b.block(e.wood, [m - 0.3, m + 0.3], [-0.34, 0.34], [z, z + 0.09], 0.01).block("roof", [m - 0.36, m + 0.26], [-0.39, 0.39], [z + 0.09, z + 0.115], 0.01);
  for (const side of both) {
    const [d0, d1] = look.door ?? [look.windows[0][0], look.windows.at(-1)[1]];
    b.pipe("roof", [[d0 - 0.12, side * (W + e.over + 0.005), eaves + 0.005], [(d0 + d1) / 2, side * (W + e.over + 0.005), eaves + 0.045], [d1 + 0.12, side * (W + e.over + 0.005), eaves + 0.005]], 0.012, { bend: 0.1 });
  }
}

// Glass in the sashes. It only adds what it mirrors.
export function glass(e) {
  const { look, W, cabFront } = e, g = shop();
  for (const side of both) for (const [i, w] of e.windows.entries()) if (i !== look.open) g.cut("water", "l", order(side * (W - 0.024), side * (W - 0.023)), w);
  for (const w of e.frontWindows) g.cut("water", "s", [cabFront - 0.022, cabFront - 0.021], w);
  return g;
}

import * as T from "three";
import { boilerHouse } from "./millBoiler.js";
import { elbow, engine, lagged, stopValve } from "./millIron.js";
import { feeds, onCountershaft } from "./millFeed.js";
import { DECK, boiler, counter, drives, line, main, plan, saw, sense, small } from "./millPlan.js";
import { about, arms, belt, bench, both, coupling, fitter, flange, nuts, order, pedestal, pulley, rounded, roundOf, skirt, stander, three, timber, wider } from "./millParts.js";
import { bar, rect } from "../machinery/workshop.js";
// Everything that makes power in the mill and carries it to the saws: the boiler
// (millBoiler.js), the two engines (millIron.js), and here the shafts, belts and steam
// pipes between them. All that turns is set from the angles of the simulation. For the
// signs see sense in millPlan.js. No drawing of the plant of 1878 is known.
const { PI, cos, sin, min, max, abs, floor, exp } = Math;
const roof = (l) => plan.peak - 0.436 * abs(l), leanTo = (l) => 3.87 + 0.274 * (l + 6.4);
const CLEARANCE = 0.55; // from the shaft under the roof up to its timbers
const LUGS = 40; // for the barring lever, round the rim of the band wheel

export function* buildPower(kit) {
  const f = fitter(kit), { put, grab, later } = f, house = yield* boilerHouse(kit);
  yield;
  // --- The big engine. ---
  const rimAt = main.wheel.l - main.wheel.wide / 2, steam = { s: 41.52, z: 1.56 };
  const big = yield* engine(f, kit, {
    id: "main", s0: main.crank, l0: main.axis, z: main.z, side: 1, k: 1, bore: main.bore, stroke: main.stroke, rod: main.rod, cyl: main.cylinder, bed: 0.42, round: 80, arms: 8, paint: "castGreen", trim: "castRed", ball: "brass",
    chest: { s: main.chest.s, y: main.chest.l.map((l) => l - main.axis), z: main.chest.z }, ecc: main.eccentric - main.axis, bearings: main.bearings.map((l) => l - main.axis),
    wheel: { y: main.wheel.l - main.axis, r: main.wheel.r, wide: main.wheel.wide }, lugs: { n: LUGS },
    // The belt fell on its way between the rails, and hangs down to the countershaft.
    debris: { s: 36.52, way: -1, y: main.wheel.l - main.axis },
    fallen: (c, ribbon) => {
      ribbon(c, "s", from.l + 0.02, 0.3, [[29.9, -1.3], [30.45, -0.55, 0.02], [30.72, -0.03], [30.95, 0.035, 0.03], [31.6, 0.02, 0.05], [32.3, 0.3, 0.03], [32.65, 0.42], [32.95, 0.25, -0.05], [33.1, 0.03, -0.08], [32.7, 0.025, -0.1], [32.4, 0.06, -0.1], [32.9, 0.05, -0.12], [33.8, 0.03, -0.05], [35.2, 0.025, 0.04], [36.3, 0.02, 0.06], [36.72, -0.1, 0.05], [36.86, -0.6, 0.02], [36.95, -1.2]]);
      ribbon(c, "s", from.l - 0.02, 0.3, [[28.7, -1.72, 0.05], [29.3, -1.7], [29.9, -1.45, -0.03], [30.4, -1.7, -0.05], [31.3, -1.72, -0.02], [32, -1.6], [32.5, -1.71, 0.04]]);
    },
    gov: { s: main.governor[0], y: main.governor[1] - main.axis, z: main.governor[2], k: 1, pulley: { y: 0.655, r: 0.15, to: 0.065 } },
    valve: { s: steam.s, y: 0.42, z: steam.z, reach: 0.62, wheel: 0.14, out: true }, cocks: { y: -0.4, lever: [41.2, -5.16], high: 0.92 }, names: { throttle: "throttle", governor: "governor", cocks: "cocks" },
    steamMore: (c, { Y, lag }) => {
      // The exhaust leaves at the back of the cylinder and goes up through the roof.
      const [s, l] = up1, r = 0.075;
      const from = main.cylinder[1] - 0.3;
const low = main.z - 0.1, bend = 0.24;
      c.turned("castGreen", [from, Y(-lag + 0.09), low], [from, Y(-lag - 0.03), low], [[0, 0.16], [0.35, 0.128], [0.6, 0.115], [0.74, 0.12], [0.75, 0.15], [1, 0.15]], 26, 3);
      nuts(c, roundOf(c, [from, Y(-lag - 0.03), low], [0, -1, 0], 0.128, 6), [0, -1, 0], 0.013, { washer: false });
      // Cast pipe with flanges: one elbow at the wall, one at the foot of the riser.
      c.pipe("cast", [[from, Y(-lag + 0.05), low], [from, l, low], [from + 0.16, l, low]], r * 1.14, { bend: 0.09, n: 20 });
      c.turned("cast", [from + 0.1, l, low], [s - bend, l, low], [[0, r * 1.14], [0.02, r * 1.2], [0.04, r], [1, r]], 20);
      elbow(c, "cast", [s, l, low], [-1, 0, 0], [0, 0, 1], r, bend);
      c.turned("cast", [s, l, low + bend], [s, l, up1[2] - 0.02], [[0, r], [1, r]], 20);
      for (const z of [2.6]) flange(c, "cast", [s, l, z], [0, 0, 1], r);
      // A foot takes the weight of the riser, a strap ties it to the wall.
      c.turned("cast", [s, l, 0], [s, l, low - r * 0.9], [[0, 0.13], [0.03, 0.13], [0.04, 0.12], [0.08, 0.06], [0.4, 0.045], [0.85, 0.045], [1, 0.07]], 20).circle("worn", [s, l, 0.017], [0, 0, 1], 0.1, 4, 0.012);
      for (const x of [2.3]) { c.turned("iron", [s, l, x - 0.02], [s, l, x + 0.02], [[0, r], [0, r + 0.007], [1, r + 0.007], [1, r]], 20); for (const w of both) c.block("iron", about(s, 0.02), order(l - r * w, l - w * (r + 0.05)), about(x, 0.02), 0.003).rod("worn", [s, l - w * (r + 0.03), x - 0.026], [s, l - w * (r + 0.03), x + 0.026], 0.008, 0.008, 6); }
      // A stay for the spindle of the valve, on the cover of the cylinder.
      const back = main.cylinder[0] - 0.05, stay = main.z + 0.16;
      c.pipe("iron", [[back - 0.005, Y(-0.15), stay], [steam.s, Y(-0.15), stay], [steam.s, Y(-0.12), stay + 0.12], [steam.s, Y(-0.12), steam.z - 0.02]], 0.013, { bend: 0.05, n: 10 }).turned("cast", [back + 0.004, Y(-0.15), stay], [back - 0.02, Y(-0.15), stay], [[0, 0.034], [0.55, 0.032], [0.6, 0.02], [1, 0.018]], 14, 3).turned("brass", [steam.s, Y(-0.15), steam.z], [steam.s, Y(-0.09), steam.z], [[0, 0.028], [1, 0.028]], 14, 1);
      c.turned("tin", [s, l, roof(l) - 0.16], [s, l, roof(l) + 0.24], [[0, 0.24], [0.4, 0.22], [1, r + 0.01]], 20);
    },
  });
  yield;
  // --- The finishing engine lies across the hall. In its frame s runs from the crank to
  // the cylinder, which is south, and l east. ---
  const across = kit.pivot(small.axis, small.crank, 0);
  across.rotation.y = -PI / 2;
  const f2 = fitter(kit, across), local = (l) => small.crank - l;
  const little = yield* engine(f2, kit, {
    id: "small", small: true, s0: 0, l0: 0, z: small.z, side: -1, k: 0.6, bore: small.bore, stroke: small.stroke, rod: small.rod, cyl: small.cylinder.map(local).sort((a, b) => a - b), bed: 0.36, round: 64, edge: 0.33, arms: 6, paint: "castGreen", trim: "castRed", ball: "iron",
    chest: { s: [1.78, 2.27], y: [0.19, 0.47], z: [0.45, 0.79] }, ecc: 0.4, bearings: small.bearings.map((s) => small.axis - s),
    wheel: { y: small.axis - small.wheel.s, r: small.wheel.r, wide: small.wheel.wide },
    headOff: [2.02, 0.405], debris: { s: 0.79, way: 1, y: small.axis - small.wheel.s + 0.02 },
    fallen: (c, ribbon) => {
      ribbon(c, "s", small.wheel.s - small.axis, 0.2, [[-0.55, -0.7], [-0.68, -0.2, 0.01], [-0.8, 0.09, 0.02], [-1.05, 0.05, 0.03], [-1.7, 0.02, 0.06], [-2.05, 0.03, 0.02], [-2.12, 0.1], [-1.95, 0.13, -0.03], [-1.5, 0.045, -0.08], [-1.15, 0.05, -0.1], [-1.02, 0.12, -0.08], [-1.2, 0.17, -0.02], [-1.45, 0.08, 0.05], [-1.85, 0.07, 0.12]]);
    },
    gov: { s: 2.02, y: 0.33, z: 0.98, k: 0.75, pulley: { y: 0.52, r: 0.1, to: 0.05 } },
    valve: { s: 1.5, y: 0.33, z: 1.2, reach: 0.78, wheel: 0.115, out: true }, cocks: { y: -0.4, lever: [1.42, 0.72], high: 0.86 }, names: { throttle: "throttle2", governor: "governor2", cocks: "cocks2" },
    steamMore: (c, { Y }) => {
      const s = local(up2[1]), l = up2[0] - small.axis, r = 0.05;
      const y = Y(0.33), low = 0.2, far = 0.16;
      c.turned("castGreen", [2.02, y, 0.47], [2.02, y, 0.36], [[0, 0.09], [0.4, 0.075], [0.6, 0.075], [0.61, 0.095], [1, 0.095]], 20, 3);
      c.pipe("cast", [[2.02, y, 0.42], [2.02, y, low], [2.14, y, low]], r * 1.16, { bend: 0.08, n: 18 });
      c.turned("cast", [2.1, y, low], [s - far, y, low], [[0, r * 1.16], [0.1, r * 1.2], [0.12, r], [1, r]], 18);
      elbow(c, "cast", [s, y, low], [-1, 0, 0], [0, 0, 1], r, far);
      c.turned("cast", [s, y, low + far], [s, l, up2[2] - 0.02], [[0, r], [1, r]], 18);
      c.turned("cast", [s, y, 0], [s, y, low - r * 0.9], [[0, 0.1], [0.09, 0.1], [0.1, 0.08], [0.4, 0.045], [1, 0.05]], 18);
      for (const z of [2.6]) flange(c, "cast", [s, l, z], [0, 0, 1], r);
      c.turned("tin", [s, l, roof(up2[1]) - 0.1], [s, l, roof(up2[1]) + 0.2], [[0, 0.18], [0.4, 0.16], [1, r + 0.01]], 18);
      // A post for the long spindle of the valve.
      c.rod("iron", [1.5, 0.3, 0.02], [1.5, 0.3, 1.17], 0.014, 0.014, 10).turned("cast", [1.5, 0.3, 0], [1.5, 0.3, 0.07], [[0, 0.055], [0.2, 0.055], [0.3, 0.05], [0.4, 0.026], [1, 0.02]], 16, 3).circle("worn", [1.5, 0.3, 0.018], [0, 0, 1], 0.04, 3, 0.008).turned("brass", [1.5, 0.27, 1.2], [1.5, 0.33, 1.2], [[0, 0.026], [1, 0.026]], 14, 1);
    },
  });
  // One pulls at the rim. The rim lights up, and the place to pull stays where it is.
  const pullAt = [0.3, small.wheel.s + 0.02 - small.axis, small.z + 0.72], tug = f2.grab("bar2", little.nodes.rim, pullAt, [1.0, 0.42, 0.5]);

  yield;
  // --- Under the floor: the countershaft, a fast and a loose pulley, and one for the saw. ---
  const { from, loose, to } = counter, cAt = (l) => [counter.s, l, counter.z], cs = 0.065, L = [0, 1, 0];
  let b = bench(cAt(0));
  b.rod("steel", cAt(counter.l[0]), cAt(counter.l[1]), cs, cs, 20);
  pulley(b, "iron", cAt(from.l), L, from.r, 0.335, { shaft: cs }).turned("iron", cAt(from.l + 0.17), cAt(from.l + 0.25), [[0, 0.13], [1, 0.13], [1, cs]], 18);
  pulley(b, "iron", cAt(to.l), L, to.r, 0.34, { shaft: cs });
  for (const l of [-2.4, 0.4]) coupling(b, cAt(l), L, cs);
  onCountershaft(b);
  const under = put(b, "countershaft"), feed = feeds(f);
  b = bench(cAt(loose.l));
  pulley(b, "iron", cAt(loose.l), L, loose.r, 0.335, { shaft: cs, sweep: -0.22 });
  const idle = put(b, "loosePulley");
  later("counterStand", () => {
    const c = bench([0, 0, 0], 4), foot = counter.z - 0.3;
    for (const l of [-3.9, -2.86, -0.9, 2.1]) {
      timber(c, about(counter.s, 0.62), about(l, 0.09), [foot - 0.2, foot], "board");
      for (const w of both) timber(c, about(counter.s + w * 0.45, 0.1), about(l, 0.085), [DECK, foot - 0.2], "floor");
      pedestal(c, "iron", cAt(l), cs, 0.13, foot);
    }
    return c;
  });

  yield;
  // --- Belts. ---
  const wide = 0.3, mainBelt = belt(f, "mainBelt", { plane: "s", at: from.l, wide, a: [main.crank, main.z, main.wheel.r], b: [counter.s, counter.z, from.r], turn: -sense.main, sag: 0.16, thick: 0.01, joints: 6 });
  const sawBelt = belt(f, "sawBelt", { plane: "s", at: to.l, wide: 0.29, a: [counter.s, counter.z, to.r], b: [saw.s, saw.lower.z, saw.mandrel.pulley.r], turn: -sense.counter, sag: 0.12, thick: 0.009, joints: 6 });
  const up = belt(f, "lineBelt", { plane: "l", at: line.from.s, wide: 0.2, a: [small.crank, small.z, small.wheel.r], b: [line.l, line.z, line.from.r], turn: sense.small, sag: 0.05, joints: 4 });
  const down = Object.entries(line.to).map(([name, r]) => {
    const d = drives[name], level = abs(d.z - line.z) < 0.5;
    return { r, belt: belt(f, name + "Belt", { plane: "l", at: d.s, wide: 0.13, a: [line.l, line.z, r], b: [d.l, d.z, d.r], turn: sense.line, sag: level ? 0.07 : 0.04, thick: 0.006, joints: 3 }) };
  });

  yield;
  // --- The line shaft in its hangers. ---
  const lAt = (s) => [s, line.l, line.z], S = [1, 0, 0], ls = 0.036;
  b = bench(lAt(0));
  b.rod("steel", lAt(line.s[0]), lAt(line.s[1]), ls, ls, 14);
  pulley(b, "iron", lAt(line.from.s), S, line.from.r, 0.24, { shaft: ls });
  for (const [name, r] of Object.entries(line.to)) pulley(b, "iron", lAt(drives[name].s), S, r, 0.16, { shaft: ls, n: r < 0.2 ? 4 : 6 });
  for (const s of [39.2, 48.6]) coupling(b, lAt(s), S, ls);
  // Collars against the hangers, so that the shaft cannot walk.
  for (const s of [32.8 + 0.12, 52.4 - 0.12]) b.turned("cast", lAt(s - 0.022), lAt(s + 0.022), [[0, ls], [0, 0.06], [0.1, 0.063], [0.9, 0.063], [1, 0.06], [1, ls]], 18).studs("worn", [[s, line.l, line.z + 0.062]], [0, 0, 1], 0.009, 1.4);
  const overhead = put(b, "lineShaft"), beam = line.z + CLEARANCE;
  b = bench([0, 0, 0], 4);
  // Two timbers carry the hangers. They lie across the ties of the roof.
  for (const w of both) timber(b, [line.s[0] - 0.5, line.s[1] + 0.5], about(line.l + w * 0.13, 0.07), [beam, beam + 0.2]);
  put(b, "lineTimbers");
  later("hangers", () => {
    const c = bench([0, 0, 0], 4);
    for (const s of [32.8, 34.4, 36.9, 40.6, 43.2, 45.9, 47.0, 50.2, 52.4]) {
      const at = (w, z) => [line.l + w, z];
      skirt(c, "cast", "z", beam, -1, rounded([[s - 0.055, line.l - 0.205], [s + 0.055, line.l - 0.205], [s + 0.055, line.l + 0.205], [s - 0.055, line.l + 0.205]], 0.02, 2), [[0, 0], [0, 0.016], [-0.005, 0.021], [-0.02, 0.023]]);
      nuts(c, both.map((w) => [s, line.l + w * 0.176, beam - 0.023]), [0, 0, -1], 0.014, { end: 0.9, washer: false });
      // A drop hanger: a web that runs from the plate down one side, under the box and up
      // the other, with a rib round both its edges. A bridge across holds the upper screw.
      const outer = rounded([at(-0.16, beam - 0.018), at(-0.118, line.z + 0.03), at(-0.092, line.z - 0.115), at(0.092, line.z - 0.115), at(0.118, line.z + 0.03), at(0.16, beam - 0.018)], 0.05, 2), up = line.z + 0.155, yoke = line.z + 0.108;
      const lower = rounded([at(-0.088, yoke), at(-0.082, line.z), at(-0.062, line.z - 0.08), at(0.062, line.z - 0.08), at(0.082, line.z), at(0.088, yoke)], 0.035, 2), upper = rounded([at(-0.095, up), at(0.095, up), at(0.115, beam - 0.055), at(-0.115, beam - 0.055)], 0.035, 2);
      c.cut("cast", "s", about(s, 0.0075), wider(outer, -0.003), { holes: [wider(lower, 0), wider(upper, 0)] });
      for (const [ring, a0, a1] of [[outer, 0, -0.012], [lower, 0.011, 0]]) c.cut("cast", "s", about(s, 0.024), wider(ring, a0), { holes: [wider(ring, a1)] });
      // The box hangs between two screws with lock nuts, so that it finds the line of the shaft.
      c.turned("cast", lAt(s - 0.085), lAt(s + 0.085), [[0, ls + 0.001], [0, 0.05], [0.36, 0.053], [0.4, 0.062], [0.6, 0.062], [0.64, 0.053], [1, 0.05], [1, ls + 0.001]], 12);
      for (const x of both) c.box("soot", [s + x * 0.02, s + x * 0.084].sort((a, b) => a - b), about(line.l, 0.0535), about(line.z, 0.0012));
      for (const w of both) {
        const seat = w > 0 ? yoke : line.z - 0.08, out = w > 0 ? up : line.z - 0.115;
        c.turned("worn", [s, line.l, line.z + w * 0.058], [s, line.l, out + w * 0.03], [[0, 0.0115], [1, 0.0115]], 8, 3);
        c.turned("cast", [s, line.l, seat], [s, line.l, out], [[0, 0.024], [1, 0.024]], 8, 1);
        nuts(c, [[s, line.l, out]], [0, 0, w], 0.02, { washer: false, end: 0 });
      }
      for (const x of both) c.turned("bronze", [s + x * 0.055, line.l, line.z + 0.045], [s + x * 0.055, line.l, line.z + 0.072], [[0, 0.01], [1, 0.015]], 8, 3);
      // Under it a cup of tin on wires for the oil that drips.
      c.turned("tin", [s, line.l, line.z - 0.215], [s, line.l, line.z - 0.18], [[0, 0], [0, 0.038], [1, 0.052], [1, 0.047]], 12);
      for (const w of both) c.rod("worn", [s, line.l + w * 0.05, line.z - 0.185], [s, line.l + w * 0.095, line.z - 0.095], 0.0022, 0.0022, 5);
    }
    return c;
  });

  yield;
  // --- The belt shifter: a lever beside the engineer, a rod under the floor, a fork. ---
  const lever = [40.72, -5.16, -0.3], rodL = -2.88, rodZ = -0.58, forkS = counter.s + 1.05, shift = from.l - loose.l;
  b = bench(lever);
  stander(b, lever, 1.42, "l", { paint: "iron", thick: 0.011, wide: 0.032, knob: "grip" });
  b.rod("iron", [lever[0], lever[1], lever[2]], [lever[0], rodL, lever[2]], 0.02, 0.02, 12).cut("iron", "l", about(rodL, 0.011), bar([lever[0], lever[2]], [lever[0], rodZ], 0.032, 0.022), { bevel: 0.003 });
  const shifter = put(b, "beltLever");
  grab("belt", shifter, [lever[0], lever[1], 0.68], [0.17, 0.17, 0.9]);
  b = bench([lever[0], rodL, rodZ]);
  b.rod("iron", [lever[0], rodL, rodZ], [forkS + 0.32, rodL, rodZ], 0.014, 0.014, 8);
  const reach = put(b, "beltRod"), fz = counter.z + from.r + 0.4;
  b = bench([forkS, from.l, 0]);
  for (const w of both) b.rod("worn", [forkS, from.l + w * (wide / 2 + 0.02), -0.62], [forkS, from.l + w * (wide / 2 + 0.02), fz], 0.014, 0.014, 10);
  b.block("iron", about(forkS, 0.022), [from.l - wide / 2 - 0.04, rodL + 0.1], [-0.66, -0.6], 0.005);
  const fork = put(b, "beltFork");
  later("beltStand", () => {
    const c = bench([0, 0, 0], 4);
    for (const l of [lever[1] + 0.12, rodL - 0.12]) timber(c, about(lever[0], 0.09), about(l, 0.05), [lever[2] - 0.12, -0.03]);
    // It comes up through a slot with an iron plate round it, and rests in a notch at each end.
    c.cut("iron", "z", [0, 0.012], rect(...about(lever[0], 0.24), ...about(lever[1], 0.075)), { holes: [rect(...about(lever[0], 0.17), ...about(lever[1], 0.022))], bevel: 0.003 }).box("soot", about(lever[0], 0.17), about(lever[1], 0.022), [0.001, 0.003]).studs("worn", both.flatMap((x) => both.map((y) => [lever[0] + x * 0.21, lever[1] + y * 0.05, 0.012])), [0, 0, 1], 0.01);
    // The bell crank that makes the pull of the rod a push across, and the slide of the fork.
    c.block("board", about(forkS, 0.05), [-4.0, rodL + 0.16], [-0.76, -0.67], 0.008);
    c.cut("iron", "z", [-0.3, -0.28], bar([forkS + 0.32, rodL], [forkS + 0.32, rodL + 0.3], 0.03), { bevel: 0.003 }).cut("iron", "z", [-0.3, -0.28], bar([forkS + 0.32, rodL + 0.3], [forkS + 0.02, rodL + 0.3], 0.03), { bevel: 0.003 }).rod("iron", [forkS + 0.32, rodL + 0.3, -0.76], [forkS + 0.32, rodL + 0.3, -0.26], 0.018, 0.018, 10);
    return c;
  });

  yield;
  // --- The barring lever: it lies on its block beside the rim, and works on the lugs. ---
  const block = [main.crank + 2.03, rimAt - 0.022, 0.55], ratio = 2 * PI / LUGS, barLong = 1.62;
  b = bench([0, 0, 0]);
  b.turned("worn", [-0.34, 0, 0], [barLong - 0.34, 0, 0], [[0, 0.011], [0.03, 0.017], [0.55, 0.019], [0.94, 0.016], [1, 0.012]], 12, 1).block("worn", [-0.37, -0.3], about(0, 0.012), about(0.006, 0.012), 0.004);
  const crow = put(b, "bar"), rest = [block[0] + 0.09, block[1] - 0.012, block[2] - 0.002], restTurn = new T.Quaternion(), workTurn = new T.Quaternion(), axis = new T.Vector3(0, 0, 1);
  restTurn.setFromAxisAngle(axis, 0.6);
  const restAt = three(rest), workAt = three(block);
  grab("bar", crow, [0.72, 0, 0], [1.05, 0.16, 0.17]);
  const rail = -2.5;
  later("guards", () => {
    const plank = (axis, from, outline, bevel) => { c.along = "s"; c.cut("board", axis, from, outline, { bevel }); c.along = null; };
    const c = bench([0, 0, 0], 5), [p0, p1, q0, q1] = plan.holes[0].box, [m0, m1, n0, n1] = plan.holes[1].box, [w0, w1, x0, x1] = plan.holes[2].box;
    // Curbs round the pit of the wheel, broken where bearing and shaft stand.
    timber(c, [p0 - 0.12, p1 + 0.12], order(q0 - 0.1, q0), [0, 0.1], "floor");
    timber(c, [p0 - 0.12, p1 + 0.12], order(q1, q1 + 0.1), [0, 0.1], "floor");
    for (const s of [[p0 - 0.12, p0], [p1, p1 + 0.12]]) timber(c, s, [q0, q1], [0, 0.1], "floor");
    // The block on which the barring lever turns.
    timber(c, about(block[0], 0.075), about(block[1], 0.09), [0, block[2] - 0.045], "floor").block("worn", about(block[0], 0.05), about(block[1], 0.06), [block[2] - 0.045, block[2] - 0.02], 0.006);
    // A rail on the side where people pass.
    const posts = [p0 - 0.05, 38.05, 38.95, p1 + 0.2];
    for (const s of posts) {
      timber(c, about(s, 0.045), about(rail, 0.045), [0, 0.98]);
      // Coach bolts through rail and post, and a cleat spiked down at the foot.
      nuts(c, [0.5, 0.93].map((z) => [s + 0.012, rail + 0.045, z]), [0, 1, 0], 0.013, { end: 0.8 });
      for (const z of [0.5, 0.93]) c.ball("worn", [s + 0.012, rail - 0.091, z], 0.0125, 5);
      for (const w of both) timber(c, about(s + w * 0.068, 0.023), about(rail, 0.05), [0, 0.11], "grey").studs("worn", [[s + w * 0.091, rail + 0.018, 0.045], [s + w * 0.091, rail - 0.02, 0.075]], [w, 0, 0], 0.0055, 0.4);
    }
    // The upper rail is rounded by the hands that slide along it.
    for (const z of [0.5, 0.93]) plank("s", [posts[0] - 0.1, posts[3] + 0.1], rect(rail - 0.09, rail - 0.047, z - 0.05, z + 0.05, z > 0.9 ? 0.017 : 0.007), 0.01);
    // The main belt goes down through a box of boards. On its way it runs between rails.
    for (const l of [n0 - 0.03, n1 + 0.03]) { c.box("board", [m0, m1], about(l, 0.016), [0.33, 0.62]).box("board", [m0, m1], about(l, 0.016), [0, 0.32]); for (const s of [m0 + 0.05, m1 - 0.05]) timber(c, about(s, 0.04), about(l + Math.sign(l - n0 - 0.3) * 0.05, 0.04), [0, 0.64]).studs("worn", [0.08, 0.24, 0.41, 0.55].map((z) => [s, l - Math.sign(l - n0 - 0.3) * 0.016, z]), [0, -Math.sign(l - n0 - 0.3), 0], 0.0055, 0.4); }
    for (const z of [0, 0.33]) c.box("board", about(m0 - 0.016, 0.016), [n0 - 0.03, n1 + 0.03], [z, z + 0.3]);
    timber(c, [m0, m0 + 0.95], [n0 - 0.05, n1 + 0.05], [0.62, 0.65]);
    for (const l of [n0 - 0.06, n1 + 0.06]) {
      const w = Math.sign(l - (n0 + n1) / 2);
      for (const s of [32.6, 34.6]) { timber(c, about(s, 0.04), about(l + w * 0.05, 0.04), [0, 0.98]); nuts(c, [[s, l + w * 0.09, 0.925]], [0, w, 0], 0.012, { end: 0.7 }); timber(c, about(s, 0.032), order(l + w * 0.09, l + w * 0.135), [0, 0.1], "grey"); }
      plank("s", [m1 - 0.1, p0], rect(l - 0.02, l + 0.012, 0.88, 0.97, 0.012), 0.008);
    }
    // Over the belt of the saw, which comes up through the floor beside the rolls, a sloping lid.
    const high = (s) => 0.1 + max(0, (29.7 - s) * 0.093), a = 21.75;
    for (const l of [x0 - 0.02, x1 + 0.02]) c.cut("board", "l", about(l, 0.015), [[a, 0], [w1, 0], [w1, high(w1)], [a, high(a)]]);
    for (let l = x0 - 0.02, i = 0; i < 3; i++, l += 0.156) { c.shade = 0.85 + 0.15 * i; c.cut("board", "l", [l, l + 0.15], [[a, high(a)], [w1, high(w1)], [w1, high(w1) + 0.028], [a, high(a) + 0.028]]); }
    c.shade = 1;
    for (const s of [22.6, 25.2, 28]) timber(c, about(s, 0.05), [x0 - 0.05, x1 + 0.05], [high(s) + 0.026, high(s) + 0.055]);
    // Two boards beside the little wheel.
    const [i0, i1, j0, j1] = plan.holes[3].box;
    for (const s of [[i0 - 0.07, i0], [i1, i1 + 0.07]]) timber(c, s, [j0 - 0.07, j1 + 0.07], [0, 0.08], "floor");
    for (const l of [[j0 - 0.07, j0], [j1, j1 + 0.07]]) timber(c, [i0, i1], l, [0, 0.08], "floor");
    return c;
  });

  yield;
  // --- Steam from the dome to both engines, wrapped where nobody is to burn a hand. ---
  const up1 = [43.28, -5.02, roof(-5.02) + 1.0], up2 = [46.88, -5.78, roof(-5.78) + 0.75], ds = boiler.dome.s, wall = -6.12, high = 2.62;
  later("steamPipes", () => {
    const c = bench([0, 0, 0], 5), r = 0.062, r2 = 0.045, vy = main.axis + 0.42, start = boiler.dome.z - 0.02, vl = small.crank - 1.5, vs = small.axis - 0.33;
const b0 = boiler.shell.l, wheelAt = [ds + 0.34, b0, start + 0.3];
    // On the dome a stop valve, then wrapped pipe with a flange wherever it was put together.
    c.turned("cast", [ds, b0, start - 0.03], [ds, b0, start + 0.14], [[0, 0.13], [0.2, 0.13], [0.22, 0.12], [0.45, r * 1.3], [1, r * 1.05]], 24).circle("worn", [ds, b0, start + 0.004], [0, 0, 1], 0.108, 8, 0.011, 1.1);
    stopValve(c, [ds, b0, start + 0.3], [0, 0, 1], [1, 0, 0], 0.055, 0.34);
    c.ring("castRed", wheelAt, [1, 0, 0], 0.12, 0.013, 30, 8).turned("castRed", [ds + 0.32, b0, wheelAt[2]], [ds + 0.36, b0, wheelAt[2]], [[0, 0.02], [0.5, 0.028], [1, 0.02]], 12, 1);
    for (let i = 0; i < 4; i++) c.rod("castRed", wheelAt, [wheelAt[0], b0 + 0.12 * cos(i * PI / 2), wheelAt[2] + 0.12 * sin(i * PI / 2)], 0.009, 0.007);
    const rise = [ds, b0, 2.42], turn = [ds, wall, high], over = [steam.s, vy, high], back = 0.17, dl = [0, (wall - b0), high - 2.42].map((x) => x / Math.hypot(wall - b0, high - 2.42)), away = (p, d, x) => p.map((y, i) => y + d[i] * x);
    lagged(c, [[ds, b0, start + 0.5], away(rise, [0, 0, -1], back)], r);
    elbow(c, "cast", rise, [0, 0, -1], dl, 0.052, back);
    lagged(c, [away(rise, dl, back + 0.03), away(turn, dl, -back - 0.03)], r, { seam: [0.5, 0, -0.9] });
    elbow(c, "cast", turn, dl.map((x) => -x), [-1, 0, 0], 0.052, back);
    lagged(c, [away(turn, [-1, 0, 0], back + 0.17), [44.64, wall, high]], r, { seam: [0, 0.9, -0.5] });
    lagged(c, [[44.56, wall, high], [steam.s, wall, high], [steam.s, vy, high], [steam.s, vy, 2.24]], r, { bend: 0.18, seam: [0.35, 0.9, -0.5] });
    lagged(c, [[steam.s, vy, 2.16], [steam.s, vy, steam.z + 0.19]], r, { seam: [0.3, -0.95, 0] });
    flange(c, "cast", [44.6, wall, high], S, r * 0.95);
    flange(c, "cast", [steam.s, vy, 2.2], [0, 0, 1], r * 0.95);
    // Clevis hangers: a strap under the pipe, a rod with a nut up to the timber.
    const hanger = ([s, l, z], d, to, q = r) => {
      const sx = Math.abs(d[0]), h = q + 0.005, spot = (y, x, k) => [s + (sx ? k : x), l + (sx ? x : k), z + y];
      const line = [[0.075, -0.012], [0.05, -h], ...Array.from({ length: 7 }, (_, i) => { const a = PI + (i * PI) / 6; return [h * sin(a), h * cos(a)]; }), [0.05, h], [0.075, 0.012]];
      c.surface("iron", line.map(([y, x]) => both.map((k) => spot(y, x, k * 0.014))));
      c.surface("iron", line.map(([y, x]) => both.map((k) => spot(y * 1.03 - 0.002, x * 1.05, k * 0.014))));
      c.rod("worn", spot(0.07, 0, 0), [s, l, to], 0.0065, 0.0065, 8);
      c.block("worn", about(s, 0.013), about(l, 0.013), [z + 0.066, z + 0.084], 0.003);
    };
    for (const l of [-9.2, -7.3]) hanger([ds, l, 2.42 + ((l - b0) * (high - 2.42)) / (wall - b0)], L, leanTo(l));
    for (const s of [42.6, 45.6]) hanger([s, wall, high], S, roof(wall));
    hanger([steam.s, -5.2, high], L, roof(-5.2));
    // The branch to the finishing engine: a tee, a nipple, and unions of brass.
    c.turned("cast", [ds - 0.36, wall, high], [ds - 0.15, wall, high], [[0, r], [0.04, r + 0.016], [0.16, r + 0.018], [0.2, r + 0.008], [0.8, r + 0.008], [0.84, r + 0.018], [0.96, r + 0.016], [1, r]], 22);
    const down2 = [ds - 0.235, wall, 2.3];
    c.turned("cast", [ds - 0.235, wall, high - r * 0.7], [ds - 0.235, wall, high - 0.13], [[0, r2 + 0.012], [0.6, r2 + 0.012], [0.65, r2 + 0.02], [1, r2 + 0.02]], 20, 3);
    lagged(c, [[ds - 0.235, wall, high - 0.12], down2, [vs, wall + 0.35, 2.2], [vs, vl, 2.2], [vs, vl, 1.68]], r2, { bend: 0.14, seam: [-0.3, 0.2, -0.95] });
    lagged(c, [[vs, vl, 1.56], [vs, vl, 1.32]], r2, { seam: [0.9, 0.3, 0] });
    c.turned("brass", [vs, vl, 1.55], [vs, vl, 1.69], [[0, r2 * 0.9], [0.02, r2 * 1.12], [0.26, r2 * 1.12], [0.3, r2 * 1.5], [0.68, r2 * 1.5], [0.72, r2 * 1.2], [0.98, r2 * 1.12], [1, r2 * 0.9]], 8);
    hanger([vs, -5.1, 2.2], L, roof(-5.1), r2);
    return c;
  });

  yield;
  // --- The cord of the whistle comes down beside the engineer. ---
  const cord = [41.05, -5.3, 1.68];
  b = bench(cord, 6);
  b.rod("rope", [cord[0], cord[1], cord[2] + 0.1], [cord[0], cord[1], cord[2] + 0.62], 0.0065, 0.0065, 7).ball("rope", [cord[0], cord[1], cord[2] + 0.13], 0.014, 6).turned("ash", [cord[0], cord[1], cord[2] - 0.03], [cord[0], cord[1], cord[2] + 0.1], [[0, 0.013], [0.15, 0.02], [0.5, 0.022], [0.85, 0.018], [1, 0.01]], 14, 1);
  const handle = put(b, "whistlePullMain");
  grab("whistle", handle, [cord[0], cord[1], cord[2] + 0.12], [0.15, 0.15, 0.46]);
  later("cordMain", () => {
    const c = bench([0, 0, 0], 6), [ws, wl, wz] = boiler.whistle, z = 2.95;
    c.pipe("rope", [[ws + 0.24, wl, wz + 0.55], [ws + 0.1, -6.3, 3.05], [cord[0] + 0.03, cord[1], z + 0.02], [cord[0], cord[1], z - 0.02], [cord[0], cord[1], cord[2] + 0.58]], 0.0055, { bend: 0.03, n: 6 });
    for (const [s, l, h, t] of [[ws + 0.1, -6.3, 3.05, 3.88], [cord[0], cord[1], z, roof(cord[1])]]) c.ring("iron", [s, l, h], [0, 1, 0], 0.024, 0.006, 12, 5).rod("iron", [s, l, h + 0.024], [s, l, t], 0.005, 0.005, 6);
    return c;
  });

  yield;
  // --- The oil can on the bed. When it is taken it goes round the engine by itself. ---
  const stand = [main.crank + 1.02, main.axis - 0.23, 0.425], place = [main.cylinder[0] - 0.62, main.axis - 0.235, 0.42];
  b = bench(place, 6);
  const [ps, pl, pz] = place;
  b.turned("copper", place, [ps, pl, pz + 0.17], [[0, 0.055], [0.04, 0.06], [0.36, 0.058], [0.56, 0.03], [0.68, 0.014], [0.7, 0.02], [0.78, 0.02], [0.8, 0.012], [1, 0.009]], 22, 1);
  b.pipe("copper", [[ps - 0.02, pl, pz + 0.075], [ps - 0.1, pl, pz + 0.16], [ps - 0.27, pl, pz + 0.24]], 0.0055, { bend: 0.06, n: 8 }).pipe("copper", [[ps + 0.045, pl, pz + 0.03], [ps + 0.11, pl, pz + 0.05], [ps + 0.1, pl, pz + 0.14], [ps + 0.018, pl, pz + 0.15]], 0.006, { bend: 0.04, n: 8 });
  const can = put(b, "oilCan");
  grab("oil", can, [ps - 0.03, pl, pz + 0.11], [0.32, 0.17, 0.3]);
  // Rags and a box of tallow on the bed.
  later("oddments", () => {
    const c = bench([0, 0, 0], 6), [s, l] = stand;
    c.turned("steel", [s + 0.02, l, 0.42], [s + 0.02, l, 0.5], [[0, 0], [0, 0.045], [0.9, 0.047], [1, 0.047], [1, 0.043], [0.7, 0.043], [0.7, 0]], 18).turned("cream", [s + 0.02, l, 0.473], [s + 0.02, l, 0.477], [[0, 0.043], [1, 0.043], [1, 0]], 16);
    c.surface("duck", Array.from({ length: 7 }, (_, i) => Array.from({ length: 9 }, (_, j) => { const x = i / 6, y = j / 8; return [s + 0.12 + 0.17 * x + 0.02 * sin(y * 7), l - 0.08 + 0.15 * y + 0.02 * sin(x * 9), 0.425 + 0.03 * abs(sin(x * 6 + y * 5)) * (1 - abs(2 * y - 1) * 0.6)]; })));
    return c;
  });
  const round = [[0, 0, 0], [-0.22, 0, 0.62], [main.crank - ps + 0.3, main.bearings[0] - pl, 0.66], [main.crank - ps + 0.62, 0, 0.72], [-0.3, 0, 0.72], [0, 0, 0]];

  yield;
  // --- What is seen when, and how it moves. ---
  // From the other shore one sees the large parts only.
  const large = /^(boiler|(main|small)(Bed|Lagging|Wheel|Rim|Head|Rod|Crosshead)|lineTimbers|(main|line)Belt)$/, fine = [];
  kit.group.traverse((m) => { if (m.userData.at && !large.test(m.name)) fine.push(m); });
  const jobs = [...f.jobs.splice(0), ...f2.jobs.splice(0), ...house.f.jobs.splice(0)], sets = [f, f2, house.f, { fine }];
  let near = null, off = 1, freeAngle = 0, lastMain = null, work = 0, oiling = 1, oil = null;
  // The large parts first, then what is behind the corner.
  const detail = (on) => {
    if (near !== on) for (const set of sets) for (const mesh of set.fine) mesh.visible = on;
    near = on;
    if (!on || !jobs.length) return false;
    jobs.shift()();
    kit.group.updateMatrixWorld(true);
    return true;
  };
  detail(false);
  const at = (p) => three(p), mean = (a, k) => (a[0] + a[1]) / 2, crankTurn = -sense.main;
  return {
    grabs: [...f.grabs, ...f2.grabs, ...house.f.grabs], detail, moving: { ...big.nodes, belt: mainBelt.node },
    places: {
      ...house.places,
      exhaust: at(up1), exhaust2: at(up2), cylinder: at([mean(main.cylinder), main.axis, main.z]), cylinder2: at([small.axis, mean(small.cylinder), small.z]),
      cocks: big.spotAt.cocks.map(at), cocks2: little.spotAt.cocks.map((p) => f2.place(p)), wheel: at([main.crank, main.wheel.l, main.z]), wheel2: at([small.wheel.s, small.crank, small.z]),
      governor: at(big.spotAt.governor), counter: at(cAt(from.l)), belt: at([(main.crank + counter.s) / 2, from.l, 0.9]), stack: at([boiler.chimney.s, boiler.chimney.l, 14.23]),
    },
    show(mill, time, dt) {
      const ease = 1 - exp(-dt * 14), { ctl } = mill, a = mill.main.theta;
      house.show(mill, time, dt, ease);
      const broke = (where) => (mill.wrecked?.where === where ? mill.wrecked.what : null), burst = broke("main") === "wheel", burst2 = broke("small") === "wheel";
      big.show(mill.main, ctl, ease, broke("main"));
      little.show(mill.small, ctl, ease, broke("small"));
      // The belt of a broken wheel lies on the floor.
      mainBelt.node.visible = !burst;
      up.node.visible = !burst2;
      const turned = mill.small.theta;
      tug.position.set(pullAt[0] * cos(turned) + (pullAt[2] - small.z) * sin(turned), (pullAt[2] - small.z) * cos(turned) - pullAt[0] * sin(turned), -pullAt[1]);
      tug.rotation.z = -turned;
      feed.show(mill, ease);
      // The belt lies on the loose pulley or on the fast one.
      off += ((ctl.belt ? 0 : 1) - off) * min(1, dt * 3.2);
      if (abs(off - (ctl.belt ? 0 : 1)) < 1e-3) off = ctl.belt ? 0 : 1;
      const run = a * main.wheel.r;
      mainBelt.show(run, -shift * off);
      fork.position.z = -from.l + shift * off;
      shifter.rotation.z = 0.22 - 0.44 * off;
      reach.position.x = lever[0] + (lever[2] - rodZ) * sin(shifter.rotation.z);
      under.rotation.z = -sense.counter * mill.shaft.theta;
      // The loose pulley only goes with the belt while it lies there.
      if (lastMain !== null && off > 0.4) freeAngle = (freeAngle + (a - lastMain) * main.wheel.r / loose.r) % (2 * PI);
      lastMain = a;
      idle.rotation.z = -sense.counter * freeAngle;
      sawBelt.show(mill.shaft.theta * to.r);
      overhead.rotation.x = sense.line * mill.line.theta;
      up.show(mill.small.theta * small.wheel.r);
      for (const d of down) d.belt.show(mill.line.theta * d.r);
      // The bar follows one lug up, and drops back while the next goes by.
      work += ((ctl.bar ? 1 : 0) - work) * min(1, dt * 7);
      const t = (((a / ratio / 2) % 1) + 1) % 1, stroke = t < 0.43 ? t / 0.43 : 0.5 + 0.5 * cos((PI * (t - 0.43)) / 0.57);
      workTurn.setFromAxisAngle(axis, 0.42 - 0.72 * stroke);
      crow.position.lerpVectors(restAt, workAt, work);
      crow.quaternion.slerpQuaternions(restTurn, workTurn, work);
      if (oil !== null && mill.main.oil > oil + 0.015 && oiling >= 1) oiling = 0;
      oil = mill.main.oil;
      if (oiling < 1) oiling = min(1, oiling + dt / 3.2);
      const x = oiling * (round.length - 1), i = min(round.length - 2, floor(x)), q = x - i, s = q * q * (3 - 2 * q), g = round[i], h = round[i + 1];
      can.position.set(ps + g[0] + (h[0] - g[0]) * s, pz + g[2] + (h[2] - g[2]) * s, -pl - g[1] - (h[1] - g[1]) * s);
      can.rotation.z = 0.5 * sin(PI * oiling) ** 0.5;
      const pullDown = cord[2] - 0.07 * (ctl.whistle ? 1 : 0);
      handle.position.y += (pullDown - handle.position.y) * ease;
    },
  };
}

import * as T from "three";
import { DECK } from "./millPlan.js";
import { about, arms, band, belt, bench, both, flange, globe, handWheel, oilCup, order, pedestal, ribbon, sector, stander, staves, timber } from "./millParts.js";
import { bar, disc, rect } from "./workshop.js";
// A horizontal engine with a side crank, as mills had them in the 1870s. The big one and
// the finishing engine are of one pattern in two sizes. Everything is laid out from the
// crankshaft, s0 along the engine and l0 the line of the cylinder. y runs from there
// toward the fly wheel and the valve chest, whichever side they are on.
const { PI, cos, sin, max, abs, atan2, sqrt } = Math;
const LEAD = (112 * PI) / 180; // how far the eccentric runs ahead of the crank

export function engine(f, kit, q) {
  const { s0, l0, z, side, k, bore, stroke, rod, cyl: [c0, c1], chest, ecc, bearings, wheel, floor = 0, bed, gov, valve, paint, trim } = q;
  const arm = stroke / 2, Y = (y) => l0 + side * y, YY = (a, b) => order(Y(a), Y(b)), lag = bore / 2 + 0.085 * k, mid = (c0 + c1) / 2, shaft = 0.085 * k, R = arm + 0.13 * k;
  const out = [0, -side, 0], into = [0, side, 0], slide = 0.165 * k, throwE = 0.055 * k, sheave = shaft + throwE + 0.03 * k, stemAt = c0 - 0.62 * k - 0.05, reach = stemAt - s0;
  const pinBack = s0 + rod - arm, pinAhead = s0 + rod + arm;

  // --- What stands still and shows from afar. ---
  let b = bench();
  // Bed of cast iron on two sleepers, open where the crank goes round.
  const plan = [[s0 - 0.45 * k, 0.17 * k], [s0 + arm + 0.2 * k, 0.17 * k], [s0 + arm + 0.2 * k, -0.32 * k], [c1 + 0.1 * k, -0.32 * k], [c1 + 0.1 * k, 0.44 * k], [s0 - 0.45 * k, 0.44 * k]].map(([s, y]) => [s, Y(y)]);
  b.cut(paint, "z", [bed - 0.2 * k, bed], plan, { bevel: 0.012 * k });
  b.cut(paint, "z", [bed - 0.215 * k, bed - 0.17 * k], plan.map(([s, l]) => [s + Math.sign(s - mid + 0.6 * k) * 0.03 * k, l + Math.sign(l - Y(0.1 * k)) * 0.03 * k]), { bevel: 0.01 * k });
  for (const y of [-0.17, 0.3]) timber(b, [s0 - 0.6 * k, c1 + 0.25 * k], YY((y - 0.17) * k, (y + 0.17) * k), [floor - 0.02, bed - 0.21 * k], "floor");
  // The timbers go down through the floor to the wharf.
  b.shade = 0.8;
  for (const s of [s0 - 0.2 * k, s0 + 1.5 * k, c0 + 0.1 * k, c1 - 0.1 * k]) for (const y of [-0.17, 0.3]) timber(b, about(s, 0.15), about(Y(y * k), 0.15), [DECK, floor - 0.02], "bark");
  for (const s of [s0 - 0.2 * k, c1 - 0.1 * k]) timber(b, about(s, 0.12), YY(-0.5 * k, 0.62 * k), [DECK + 0.02, DECK + 0.3], "bark");
  b.shade = 1;
  // Cylinder: covers, feet, the chest beside it.
  b.turned("iron", [c0, l0, z], [c1, l0, z], [[0.03, lag - 0.02], [0.97, lag - 0.02]], 36);
  for (const [s, w] of [[c0, -1], [c1, 1]]) {
    // At the back only a flange, with the cover on it.
    b.turned(paint, [s + (w < 0 ? w * 0.045 * k : 0), l0, z], [s - w * 0.06 * k, l0, z], [[0, w < 0 ? 0 : bore / 2 + 0.003], [0, lag - (w < 0 ? 0.03 * k : 0)], [0.12, lag + 0.012 * k], [0.88, lag + 0.012 * k], [1, lag - 0.02 * k]], 40);
    b.cut(paint, "s", order(s - w * 0.02 * k, s - w * 0.13 * k), [[Y(-0.22 * k), bed - 0.01], [Y(0.22 * k), bed - 0.01], [Y(0.2 * k), z - lag * 0.75], [Y(-0.2 * k), z - lag * 0.75]], { bevel: 0.01 * k });
  }
  b.block(paint, chest.s, YY(...chest.y), chest.z, 0.014 * k);
  b.block(paint, about((chest.s[0] + chest.s[1]) / 2, 0.13 * k), YY(lag - 0.075 * k, chest.y[0] + 0.02), about(z, 0.15 * k), 0.01);
  f.put(b, q.id + "Bed");
  // Stuffing box, guides and what carries them.
  b = bench();
  b.turned("brass", [c0 - 0.03 * k, l0, z], [c0 - 0.17 * k, l0, z], [[0, 0.1 * k], [0.45, 0.1 * k], [0.46, 0.085 * k], [0.7, 0.085 * k], [0.71, 0.11 * k], [0.9, 0.11 * k], [1, 0.05 * k]], 24, 3);
  const g0 = pinBack - 0.17 * k, g1 = c0 - 0.03 * k;
  for (const w of both) b.block("steel", [g0, g1], about(l0, 0.062 * k), order(z + w * slide, z + w * (slide + 0.05 * k)), 0.006 * k);
  for (const s of [g0 + 0.03 * k, (g0 + g1) / 2 + 0.02 * k]) {
    // Arched frames, through which crosshead and rod pass.
    const h = slide + 0.05 * k, x = 0.155 * k;
    b.cut(paint, "s", about(s, 0.026 * k), [[Y(-0.24 * k), bed - 0.01], [Y(0.24 * k), bed - 0.01], [Y(x + 0.045 * k), z - h], [Y(x + 0.04 * k), z + h - 0.04 * k], [Y(x - 0.02 * k), z + h + 0.055 * k], [Y(-x + 0.02 * k), z + h + 0.055 * k], [Y(-x - 0.04 * k), z + h - 0.04 * k], [Y(-x - 0.045 * k), z - h]], { holes: [rect(...YY(-x, x), z - h + 0.002, z + h - 0.002, 0.05 * k)], bevel: 0.007 * k });
    for (const w of both) b.block(paint, about(s, 0.03 * k), about(l0, 0.07 * k), order(z + w * (slide + 0.049 * k), z + w * (h + 0.02 * k)), 0.004 * k);
  }
  pedestal(b, paint, [s0, Y(bearings[0]), z], shaft, 0.2 * k, bed - 0.01);
  timber(b, about(s0, 0.36 * k), about(Y(bearings[1]), 0.16 * k), [floor - 0.02, z - 0.34 * k], "floor");
  b.shade = 0.8;
  for (const w of both) timber(b, about(s0 + w * 0.2 * k, 0.13), about(Y(bearings[1]), 0.14), [DECK, floor], "bark");
  b.shade = 1;
  pedestal(b, paint, [s0, Y(bearings[1]), z], shaft, 0.18 * k, z - 0.35 * k);
  f.put(b, q.id + "Guides");

  const lid = (c) => c.turned(paint, [c1 + 0.045 * k, l0, z], [c1, l0, z], [[0, 0], [0, lag - 0.03 * k], [0.3, lag + 0.01 * k], [1, lag + 0.01 * k], [1, 0]], 28);
  const dome = (c) => c.turned("steel", [c1 + 0.044 * k, l0, z], [c1 + 0.085 * k, l0, z], [[0, lag * 0.62], [0.5, lag * 0.56], [0.9, lag * 0.3], [1, 0]], 36);
  const cover = f.put(lid(bench()), q.id + "Head");
  f.later(q.id + "HeadBolts", () => dome(bench()).circle("worn", [c1 + 0.045 * k, l0, z], [1, 0, 0], lag - 0.045 * k, 12, 0.015 * k, 0.95, 0.26), cover);
  // Wood and brass around the cylinder.
  b = bench();
  staves(b, "walnut", [c0 + 0.055 * k, c1 - 0.055 * k], [l0, z], lag - 0.012, lag, Math.round(26 * k ** 0.3));
  for (const t of [0.16, 0.5, 0.84]) band(b, "brass", c0 + (c1 - c0) * t, [l0, z], lag, 0.036 * k + 0.004, 0.004);
  f.put(b, q.id + "Lagging");

  // --- What turns: shaft, crank disc and the great wheel. ---
  b = bench([s0, l0, z]);
  b.rod("steel", [s0, Y(0.08 * k), z], [s0, Y(bearings[1] + 0.2 * k), z], shaft, shaft, 28);
  // The disc: turned on the face, with a weight opposite the pin.
  const d0 = 0.065 * k, d1 = 0.155 * k;
  b.turned(paint, [s0, Y(d1), z], [s0, Y(d0), z], [[0, 0], [0, R - 0.02 * k], [0.12, R - 0.004], [0.13, R], [0.88, R], [0.9, R - 0.004], [1, R - 0.014 * k], [1, R - 0.075 * k], [0.86, R - 0.085 * k], [0.86, 0.15 * k], [1, 0.14 * k], [1, 0]], 44);
  b.turned("steel", [s0, Y(d0 + 0.001), z], [s0, Y(d0 - 0.001), z], [[0, R - 0.075 * k], [1, R - 0.075 * k], [1, R - 0.014 * k], [0, R - 0.014 * k]], 56);
  b.turned("worn", [s0, Y(d1), z], [s0, Y(d0), z], [[0.14, R + 0.001], [0.86, R + 0.001]], 56);
  b.turned("steel", [s0, Y(d0), z], [s0, Y(d0 - 0.012 * k), z], [[0, shaft], [0.6, shaft], [1, shaft * 0.9]], 28, 3);
  const crescent = [];
  for (let i = 0; i <= 14; i++) { const w = PI - 0.85 + (1.7 * i) / 14; crescent.push([s0 + (R - 0.085 * k) * cos(w), z + (R - 0.085 * k) * sin(w)]); }
  for (let i = 14; i >= 0; i--) { const x = -1 + i / 7, w = PI + 0.85 * x, r = (R - 0.09 * k) * (1 - 0.42 * (1 - x * x)); crescent.push([s0 + r * cos(w), z + r * sin(w)]); }
  b.cut(paint, "l", order(Y(d0 + 0.02 * k), Y(d0 - 0.004)), crescent, { bevel: 0.006 * k });
  b.cut(paint, "l", order(Y(d0 + 0.02 * k), Y(d0 - 0.004)), bar([s0 + 0.12 * k, z], [s0 + arm, z], 0.115 * k, 0.095 * k, 10), { bevel: 0.006 * k });
  b.rod("steel", [s0 + arm, Y(d0), z], [s0 + arm, Y(-0.075 * k), z], 0.045 * k, 0.045 * k, 20);
  b.turned("worn", [s0 + arm, Y(-0.062 * k), z], [s0 + arm, Y(-0.09 * k), z], [[0, 0.07 * k], [0.3, 0.075 * k], [0.8, 0.07 * k], [1, 0.05 * k]], 20, 1);
  // The eccentric, and a small pulley for the governor.
  const ea = [s0 + throwE * cos(LEAD), z + throwE * sin(LEAD)];
  b.turned("iron", [ea[0], Y(ecc - 0.045 * k), ea[1]], [ea[0], Y(ecc + 0.045 * k), ea[1]], [[0, 0], [0, sheave + 0.008 * k], [0.15, sheave + 0.008 * k], [0.16, sheave], [0.84, sheave], [0.85, sheave + 0.008 * k], [1, sheave + 0.008 * k], [1, 0]], 32);
  b.turned("iron", [s0, Y(ecc + 0.045 * k), z], [s0, Y(ecc + 0.085 * k), z], [[0, shaft * 1.6], [1, shaft * 1.6], [1, shaft]], 20);
  const gp = gov.pulley;
  b.turned("iron", [s0, Y(gp.y - 0.042 * k), z], [s0, Y(gp.y + 0.042 * k), z], [[0, shaft], [0, gp.r * 0.9], [0.05, gp.r - 0.002], [0.5, gp.r], [0.95, gp.r - 0.002], [1, gp.r * 0.9], [1, shaft]], 30);
  b.circle("worn", [s0, Y(d0 - 0.004), z], out, 0.115 * k, 6, 0.011 * k, 0.9).studs("worn", [[s0 + arm, Y(-0.09 * k), z]], out, 0.022 * k, 0.9);
  const turning = f.put(b, q.id + "Wheel");
  // The wheel itself is a piece of its own, which can break.
  const onShaft = (c, name, parent) => { const mesh = f.put(c, name); parent.add(mesh); mesh.position.set(0, 0, 0); return mesh; };
  b = bench([s0, l0, z]);
  const w0 = wheel.y - wheel.wide / 2, w1 = wheel.y + wheel.wide / 2, wr = wheel.r, at = (y) => [s0, Y(y), z], tk = 0.05 * (wr / 1.8);
  b.turned("worn", at(w0), at(w1), [[0, wr - tk], [0, wr - 0.004], [0.5, wr], [1, wr - 0.004], [1, wr - tk]], q.round);
  b.turned(trim, at(w0), at(w1), [[0, wr - tk], [0.02, wr - tk * 2.1], [0.05, wr - tk * 2.1], [0.07, wr - tk * 1.1], [0.42, wr - tk * 1.5], [0.44, wr - tk * 3.3], [0.56, wr - tk * 3.3], [0.58, wr - tk * 1.5], [0.93, wr - tk * 1.1], [0.95, wr - tk * 2.1], [0.98, wr - tk * 2.1], [1, wr - tk]], q.round);
  arms(b, trim, at(wheel.y), [0, 1, 0], [shaft * 1.9, wr - tk * 3], q.arms, [wr * 0.052, wr * 0.036], [wr * 0.03, wr * 0.021], 0, 12);
  const hub = shaft * 2.35;
  b.turned(trim, at(wheel.y - 0.16 * wr / 1.8), at(wheel.y + 0.16 * wr / 1.8), [[0, shaft], [0, hub * 0.8], [0.1, hub * 0.92], [0.24, hub], [0.76, hub], [0.9, hub * 0.92], [1, hub * 0.8], [1, shaft]], 30);
  const rim = onShaft(b, q.id + "Rim", turning);

  // Bolts, keys and lugs of the wheel, for who comes near.
  f.jobs.push(() => {
    const c = bench([s0, l0, z]), spot = (r, w, y) => [s0 + r * cos(w), Y(y), z + r * sin(w)];
    // Two halves, joined at hub and rim.
    for (const w of [0, PI]) {
      const u = [cos(w), 0, sin(w)], v = [-sin(w), 0, cos(w)], box = (r0, r1, half, y0, y1) => {
        const p = (r, h, y) => { const o = spot(r, w, y); return [o[0] + v[0] * h, o[1], o[2] + v[2] * h]; };
        const e = [[r0, -half], [r1, -half], [r1, half], [r0, half]];
        for (const y of [y0, y1]) c.face(trim, ...e.map(([r, h]) => p(r, h, y)));
        for (let i = 0; i < 4; i++) { const [r, h] = e[i], [r2, h2] = e[(i + 1) % 4]; c.face(trim, p(r, h, y0), p(r2, h2, y0), p(r2, h2, y1), p(r, h, y1)); }
      };
      const half = 0.05 * wr / 1.8;
      box(wr - tk * 4.6, wr - tk * 1.05, half, wheel.y - wheel.wide * 0.4, wheel.y + wheel.wide * 0.4);
      box(hub * 0.9, hub * 1.45, half * 1.1, wheel.y - 0.14 * wr / 1.8, wheel.y + 0.14 * wr / 1.8);
      for (const h of both) {
        const face = v.map((x) => x * h);
        c.studs("worn", [-0.3, -0.12, 0.12, 0.3].map((y) => spot(wr - tk * 3.3, w, wheel.y + y * wheel.wide).map((x, i) => x + face[i] * half)), face, 0.017 * wr / 1.8, 1);
        c.studs("worn", both.map((y) => spot(hub * 1.24, w, wheel.y + y * 0.085 * wr / 1.8).map((x, i) => x + face[i] * half * 1.1)), face, 0.02 * wr / 1.8, 1);
      }
    }
    c.block("steel", about(s0, shaft * 0.28), YY(wheel.y - 0.21 * wr / 1.8, wheel.y + 0.19 * wr / 1.8), [z + shaft * 0.9, z + shaft * 1.28], 0.003);
    if (q.lugs) {
      // Cast into the edge of the rim, for the bar that turns it by hand.
      const edge = Y(q.lugs.far ? w1 : w0), way = q.lugs.far ? side : -side;
      for (let i = 0; i < q.lugs.n; i++) {
        const w = (i * 2 * PI) / q.lugs.n, p = (r, dw, y) => [s0 + r * cos(w + dw), edge + way * y, z + r * sin(w + dw)], r0 = wr - tk * 2.1, r1 = wr - tk * 0.4, h = 0.011;
        c.face("worn", p(r0, -h, 0.026), p(r1, -h, 0.03), p(r1, h, 0.03), p(r0, h, 0.026));
        for (const s of both) c.face(trim, p(r0, s * h * 1.3, 0), p(r1, s * h * 1.3, 0), p(r1, s * h, 0.03), p(r0, s * h, 0.026));
        c.face(trim, p(r0, -h * 1.3, 0), p(r0, h * 1.3, 0), p(r0, h, 0.026), p(r0, -h, 0.026)).face(trim, p(r1, -h * 1.3, 0), p(r1, h * 1.3, 0), p(r1, h, 0.03), p(r1, -h, 0.03));
      }
    }
    f.fine.push(onShaft(c, q.id + "RimBolts", rim));
  });

  // --- Connecting rod, crosshead and piston rod. ---
  b = bench([s0, l0, z]);
  b.turned("steel", [s0 + 0.15 * k, l0, z], [s0 + rod - 0.1 * k, l0, z], [[0, 0.043 * k], [0.05, 0.046 * k], [0.5, 0.06 * k], [0.95, 0.038 * k], [1, 0.036 * k]], 20, 1);
  for (const [s, w, h, x] of [[s0, 0.1 * k, 0.088 * k, 1], [s0 + rod, 0.075 * k, 0.062 * k, -1]]) {
    b.block("steel", order(s - x * w * 0.78, s + x * (w + 0.11 * k)), about(l0, 0.045 * k), [z - h, z + h], 0.012 * k);
    b.turned("steel", [s - x * w * 0.76, l0 - 0.045 * k, z], [s - x * w * 0.76, l0 + 0.045 * k, z], [[0, 0], [0, h * 0.94], [0.12, h], [0.88, h], [1, h * 0.94], [1, 0]], 24);
    b.rod("brass", [s, l0 - 0.052 * k, z], [s, l0 + 0.052 * k, z], h * 0.8, h * 0.8, 24);
    // Gib and cotter, which draw the brasses together.
    b.block("worn", about(s + x * (w + 0.022 * k), 0.011 * k), about(l0, 0.013 * k), [z - h - 0.035 * k, z + h + 0.055 * k], 0.003 * k);
    b.block("worn", about(s + x * (w + 0.046 * k), 0.011 * k), about(l0, 0.013 * k), [z - h - 0.022 * k, z + h + 0.03 * k], 0.003 * k);
    b.studs("worn", both.map((y) => [s + x * (w + 0.085 * k), l0 - side * 0.045 * k, z + y * h * 0.5]), out, 0.012 * k, 0.9);
  }
  oilCup(b, [s0, l0, z + 0.085 * k], 0.024 * k);
  oilCup(b, [s0 + rod, l0, z + 0.06 * k], 0.02 * k);
  const rodMesh = f.put(b, q.id + "Rod");
  const pin = s0 + rod;
  b = bench([pin, l0, z]);
  for (const w of both) b.cut("steel", "l", about(l0 + w * 0.066 * k, 0.017 * k), [[pin - 0.08 * k, z - 0.075 * k], [pin + 0.1 * k, z - 0.12 * k], [pin + 0.15 * k, z - 0.05 * k], [pin + 0.15 * k, z + 0.05 * k], [pin + 0.1 * k, z + 0.12 * k], [pin - 0.08 * k, z + 0.075 * k]], { bevel: 0.006 * k });
  for (const w of both) b.block("steel", [pin - 0.15 * k, pin + 0.15 * k], about(l0, 0.084 * k), order(z + w * 0.105 * k, z + w * 0.142 * k), 0.006 * k).block("brass", [pin - 0.165 * k, pin + 0.165 * k], about(l0, 0.078 * k), order(z + w * 0.14 * k, z + w * (slide - 0.001)), 0.003 * k);
  b.rod("worn", [pin, l0 - 0.1 * k, z], [pin, l0 + 0.1 * k, z], 0.034 * k, 0.034 * k, 18).circle("steel", [pin, Y(-0.083 * k), z], out, 0.055 * k, 6, 0.009 * k);
  b.turned("steel", [pin + 0.12 * k, l0, z], [pin + 0.25 * k, l0, z], [[0, 0.08 * k], [0.4, 0.075 * k], [0.6, 0.058 * k], [1, 0.05 * k]], 20, 1);
  b.rod("steel", [pin + 0.2 * k, l0, z], [pin + (c0 - s0) - (rod - arm) + 0.08 * k, l0, z], 0.033 * k, 0.033 * k, 18);
  const head = f.put(b, q.id + "Crosshead");

  // --- Valve gear: strap and rod of the eccentric, and the valve rod in its guide. ---
  b = bench([s0, l0, z]);
  const ye = Y(ecc);
  for (const w of both) b.cut("iron", "l", about(ye, 0.036 * k), [...Array.from({ length: 13 }, (_, i) => { const a = -PI / 2 + (i * PI) / 12; return [s0 + w * (0.004 + (sheave + 0.036 * k) * cos(a)), z + (sheave + 0.036 * k) * sin(a)]; }), ...Array.from({ length: 13 }, (_, i) => { const a = PI / 2 - (i * PI) / 12; return [s0 + w * (0.004 + sheave * cos(a)), z + sheave * sin(a)]; })], { bevel: 0.005 * k });
  for (const w of both) b.block("iron", about(s0, 0.042 * k), about(ye, 0.028 * k), order(z + w * (sheave + 0.008 * k), z + w * (sheave + 0.075 * k)), 0.005 * k).rod("worn", [s0 - 0.062 * k, ye, z + w * (sheave + 0.054 * k)], [s0 + 0.062 * k, ye, z + w * (sheave + 0.054 * k)], 0.011 * k, 0.011 * k, 6);
  b.cut("steel", "l", about(ye, 0.013 * k), [[s0 + sheave + 0.02 * k, z - 0.07 * k], [s0 + sheave + 0.16 * k, z - 0.034 * k], [s0 + reach - 0.05 * k, z - 0.018 * k], [s0 + reach - 0.05 * k, z + 0.018 * k], [s0 + sheave + 0.16 * k, z + 0.034 * k], [s0 + sheave + 0.02 * k, z + 0.07 * k]], { bevel: 0.004 * k });
  b.cut("steel", "l", about(ye, 0.02 * k), disc(s0 + reach, z, 0.036 * k, 16), { bevel: 0.004 * k });
  oilCup(b, [s0, ye, z + sheave + 0.07 * k], 0.018 * k);
  const strap = f.put(b, q.id + "Eccentric"), sp = s0 + reach;
  b = bench([sp, l0, z]);
  for (const w of both) b.cut("steel", "l", about(ye + w * 0.031 * k, 0.009 * k), bar([sp, z], [sp + 0.11 * k, z], 0.032 * k, 0.03 * k), { bevel: 0.003 * k });
  b.block("steel", [sp + 0.085 * k, sp + 0.15 * k], about(ye, 0.04 * k), about(z, 0.03 * k), 0.005 * k).rod("worn", [sp, ye - 0.05 * k, z], [sp, ye + 0.05 * k, z], 0.015 * k, 0.015 * k, 12);
  b.rod("steel", [sp + 0.14 * k, ye, z], [chest.s[0] + 0.1 * k, ye, z], 0.017 * k, 0.017 * k, 14);
  const stem = f.put(b, q.id + "ValveRod");
  f.later(q.id + "Guide", () => {
    const c = bench(), s = sp + 0.32 * k;
    // The guide of the valve rod stands on the edge of the bed.
    c.cut(paint, "s", about(s, 0.03 * k), [[Y(0.3 * k), bed - 0.004], [Y(0.43 * k), bed - 0.004], [Y(ecc + 0.05 * k), z - 0.06 * k], [Y(ecc + 0.05 * k), z + 0.055 * k], [Y(ecc - 0.05 * k), z + 0.055 * k], [Y(ecc - 0.05 * k), z - 0.03 * k]], { bevel: 0.006 * k });
    c.rod("brass", [s - 0.04 * k, ye, z], [s + 0.04 * k, ye, z], 0.032 * k, 0.032 * k, 16);
    c.turned("brass", [chest.s[0], ye, z], [chest.s[0] - 0.085 * k, ye, z], [[0, 0.056 * k], [0.5, 0.056 * k], [0.52, 0.042 * k], [0.7, 0.042 * k], [0.72, 0.058 * k], [0.95, 0.058 * k], [1, 0.03 * k]], 18, 3);
    for (const w of both) c.rod("worn", [chest.s[0], ye + w * 0.043 * k, z], [chest.s[0] - 0.1 * k, ye + w * 0.043 * k, z], 0.007 * k, 0.007 * k, 6);
    // Covers, flanges and all their bolts.
    c.circle("worn", [c0 - 0.045 * k, l0, z], [-1, 0, 0], lag - 0.045 * k, 12, 0.015 * k, 0.95, 0.26);
    for (const w of both) c.rod("worn", [c0 - 0.04 * k, l0, z + w * 0.095 * k], [c0 - 0.2 * k, l0, z + w * 0.095 * k], 0.01 * k, 0.01 * k, 8).studs("worn", [[c0 - 0.165 * k, l0, z + w * 0.095 * k]], [-1, 0, 0], 0.019 * k, 0.8);
    const [a0, a1] = chest.s, [h0, h1] = chest.z, face = Y(chest.y[1]), e = 0.034 * k, n = Math.round(5 + 2 * k);
    c.block(paint, [a0 - 0.012 * k, a1 + 0.012 * k], order(face, face + side * 0.026 * k), [h0 - 0.012 * k, h1 + 0.012 * k], 0.008 * k);
    c.moulding(paint, "l", face + side * 0.026 * k, side, rect(a0 + 0.09 * k, a1 - 0.09 * k, h0 + 0.09 * k, h1 - 0.09 * k), 0.022 * k, 0.012 * k);
    const pts = [];
    for (let i = 0; i <= n; i++) for (const x of [h0 + e, h1 - e]) pts.push([a0 + e + ((a1 - a0 - 2 * e) * i) / n, face + side * 0.026 * k, x]);
    for (let i = 1; i < 4; i++) for (const x of [a0 + e, a1 - e]) pts.push([x, face + side * 0.026 * k, h0 + e + ((h1 - h0 - 2 * e) * i) / 4]);
    c.studs("worn", pts, into, 0.013 * k, 0.95);
    // Bolts that hold the bed down, and those of guides and feet.
    c.studs("worn", [s0 - 0.36 * k, s0 + 0.36 * k, c1 + 0.02 * k].map((x) => [x, Y(0.4 * k), bed]), [0, 0, 1], 0.021 * k, 0.9);
    c.studs("worn", [s0 + arm + 0.3 * k, mid - 0.7 * k, c0 - 0.1 * k, c1 + 0.03 * k].map((x) => [x, Y(-0.275 * k), bed]), [0, 0, 1], 0.021 * k, 0.9);
    for (const x of [g0 + 0.03 * k, (g0 + g1) / 2 + 0.02 * k]) c.studs("worn", both.map((w) => [x, l0 + w * 0.04 * k, z + slide + 0.07 * k]), [0, 0, 1], 0.014 * k, 0.9);
    for (const x of [g0 + 0.09 * k, g1 - 0.1 * k]) oilCup(c, [x, l0, z + slide + 0.05 * k], 0.021 * k);
    oilCup(c, [s, ye, z + 0.05 * k], 0.013 * k);
    // A tray of zinc under the crank, and oil that got away from it.
    const tray = [s0 - R - 0.05, s0 + R + 0.02], tl = YY(-0.22 * k, 0.14 * k);
    c.shade = 0.7;
    c.box("jacket", tray, tl, [floor + 0.005, floor + 0.014]);
    for (const x of tray) c.box("jacket", about(x, 0.004), tl, [floor, floor + 0.05]);
    for (const y of tl) c.box("jacket", tray, about(y, 0.004), [floor, floor + 0.05]);
    c.shade = 1;
    // Drains from the cylinder ends, out over the edge of the bed.
    return c;
  });

  // --- Steam: governor, stop valve, oiler, drains, exhaust. ---
  const gy = Y(gov.y), top = chest.z[1], [gs, gz] = [gov.s, gov.z], sk = gov.k;
  f.later(q.id + "Steam", () => {
    const c = bench(), r = 0.052 * k + 0.006, vy = Y(valve.y), low = top + 0.115 * sk;
    c.turned(paint, [gs, gy, top - 0.004], [gs, gy, top + 0.25 * sk], [[0, 0.1 * sk], [0.1, 0.1 * sk], [0.11, 0.06 * sk], [0.24, 0.07 * sk], [0.34, 0.092 * sk], [0.6, 0.092 * sk], [0.72, 0.066 * sk], [0.84, 0.06 * sk], [0.85, 0.09 * sk], [1, 0.09 * sk]], 24, 3);
    c.circle("worn", [gs, gy, top + 0.021 * sk], [0, 0, 1], 0.083 * sk, 6, 0.011 * sk).circle("worn", [gs, gy, top + 0.25 * sk], [0, 0, 1], 0.073 * sk, 6, 0.01 * sk);
    c.pipe("iron", [[gs, gy, low], [valve.s, vy, low], [valve.s, vy, valve.z - 0.1 * k]], r, { bend: 0.1 * k, n: 16 });
    flange(c, "iron", [(gs + valve.s) / 2 - 0.02, gy, low], [1, 0, 0], r).turned("iron", [gs - 0.085 * sk, gy, low], [gs - 0.125 * sk, gy, low], [[0, r * 1.1], [0.1, r * 1.8], [1, r * 1.8], [1, r]], 20);
    globe(c, [valve.s, vy, valve.z], [0, 0, 1], valve.out ? out : into, r * 0.95, valve.reach);
    // Displacement oiler on the pipe above the valve.
    const o = [valve.s + 0.1 * k + 0.03, vy, valve.z + 0.3 * k];
    c.rod("brass", [valve.s, vy, o[2]], o, 0.009, 0.009, 10);
    c.turned("brass", [o[0], vy, o[2] - 0.085], [o[0], vy, o[2] + 0.1], [[0, 0.008], [0.1, 0.012], [0.16, 0.012], [0.22, 0.026], [0.4, 0.036], [0.58, 0.036], [0.76, 0.024], [0.8, 0.014], [0.9, 0.014], [0.91, 0.02], [1, 0.016]], 18, 3);
    c.rod("steel", [o[0] - 0.026, vy, o[2] + 0.105], [o[0] + 0.026, vy, o[2] + 0.105], 0.005, 0.005, 8);
    // Drain pipes from both ends of the cylinder.
    const cy = q.cocks.y;
    for (const x of [c0 + 0.09 * k, c1 - 0.09 * k]) {
      c.turned("brass", [x, l0, z - lag + 0.03 * k], [x, l0, z - lag - 0.045 * k], [[0, 0.022 * k], [0.5, 0.024 * k], [0.6, 0.034 * k], [1, 0.034 * k]], 14, 3);
      c.pipe("copper", [[x, l0, z - lag - 0.03 * k], [x, Y(Math.sign(cy) * 0.12 * k), z - lag - 0.035 * k], [x, Y(cy), bed + 0.035 * k], [x, Y(cy + Math.sign(cy) * 0.1 * k), floor + 0.1]], 0.012 * k + 0.002, { bend: 0.05 * k, n: 10 });
      c.turned("brass", [x, Y(cy - Math.sign(cy) * 0.09 * k), bed + 0.045 * k], [x, Y(cy + Math.sign(cy) * 0.02 * k), bed + 0.028 * k], [[0, 0.018 * k], [0.2, 0.028 * k], [0.8, 0.028 * k], [1, 0.018 * k]], 12, 1);
    }
    q.steamMore?.(c, { Y, lag, r });
    return c;
  });

  // The governor itself: a frame, and two balls on hinged arms that fly out.
  b = bench();
  const g = (x) => x * sk, sz = gz + g(0.06), tip = gz + g(0.52), column = [gs, gy];
  b.turned(paint, [...column, top + 0.248 * sk], [...column, sz + g(0.06)], [[0, g(0.05)], [0.2, g(0.034)], [0.7, g(0.034)], [0.72, g(0.05)], [1, g(0.046)]], 18, 3);
  b.rod("iron", [gs, Y(gov.y - 0.02), sz], [gs, Y(gp.y + 0.13 * k), sz], g(0.014), g(0.014), 12);
  b.turned("iron", [gs, Y(gov.y + g(0.06)), sz], [gs, Y(gov.y + g(0.1)), sz], [[0, g(0.025)], [0.4, g(0.04)], [1, g(0.018)]], 16, 1);
  b.rod("steel", [...column, sz], [...column, tip + g(0.05)], g(0.011), g(0.011), 10);
  const stand = f.put(b, q.id + "GovernorFrame");
  b = bench([gs, Y(gp.y), sz]);
  for (const dy of [0, 0.095 * k]) b.turned(dy ? "iron" : "worn", [gs, Y(gp.y + dy - 0.04 * k), sz], [gs, Y(gp.y + dy + 0.04 * k), sz], [[0, g(0.014)], [0, gp.to - 0.004], [0.5, gp.to], [1, gp.to - 0.004], [1, g(0.014)]], 22);
  for (let i = 0; i < 4; i++) b.studs("soot", [[gs + gp.to * 0.6 * cos((i * PI) / 2), Y(gp.y + 0.136 * k), sz + gp.to * 0.6 * sin((i * PI) / 2)]], into, gp.to * 0.17, 0.05);
  const spindle = f.put(b, q.id + "GovernorPulley");
  const spin = new T.Group();
  spin.position.set(gs, tip, -gy);
  f.frame.add(spin);
  const L = g(0.24), ballR = g(0.052);
  b = bench([gs, gy, tip]);
  b.turned("brass", [...column, tip - g(0.02)], [...column, tip + g(0.085)], [[0, g(0.02)], [0.1, g(0.03)], [0.4, g(0.03)], [0.45, g(0.016)], [0.7, g(0.024)], [0.88, g(0.016)], [1, g(0.004)]], 18, 1);
  b.block("steel", about(gs, g(0.042)), about(gy, g(0.01)), about(tip, g(0.01)), 0.002);
  const cap = f.put(b, q.id + "GovernorCap");
  spin.add(cap);
  cap.position.set(0, 0, 0);
  const armsOut = both.map((w) => {
    const c = bench([0, 0, 0]);
    c.rod("steel", [0, 0, 0], [0, 0, -L], g(0.009), g(0.009), 8).ball(q.ball, [0, 0, -L], ballR, 14).turned("brass", [0, 0, -L - ballR * 0.9], [0, 0, -L - ballR * 1.25], [[0, g(0.016)], [1, g(0.01)]], 10, 1);
    const upper = f.put(c, q.id + "GovernorArm" + w);
    spin.add(upper);
    upper.position.set(w * g(0.035), 0, 0);
    const l = bench([0, 0, 0]);
    l.rod("steel", [0, 0, 0], [0, 0, L * 0.86], g(0.007), g(0.007), 7);
    const lower = f.put(l, q.id + "GovernorLink" + w);
    spin.add(lower);
    return { w, upper, lower };
  });
  b = bench([0, 0, 0]);
  b.turned("brass", [0, 0, -g(0.045)], [0, 0, g(0.03)], [[0, g(0.03)], [0.25, g(0.03)], [0.3, g(0.018)], [0.6, g(0.018)], [0.65, g(0.028)], [1, g(0.028)]], 18, 1).block("steel", about(0, g(0.036)), about(0, g(0.008)), about(0, g(0.008)), 0.002);
  const sleeve = f.put(b, q.id + "GovernorSleeve");
  spin.add(sleeve);
  const govBelt = belt(f, q.id + "GovernorBelt", { plane: "s", at: Y(gp.y), wide: 0.062 * k, a: [s0, z, gp.r], b: [gs, sz, gp.to], turn: 1, sag: 0.035, thick: 0.004, joints: 2, shade: 1.2 });

  // Shop around the valve: its hand wheel turns three times from shut to open.
  const vw = [valve.s, Y(valve.y + (valve.out ? -1 : 1) * valve.reach), valve.z], look = valve.out ? out : into;
  b = bench(vw);
  handWheel(b, "red", vw, look, valve.wheel, 5);
  const tap = f.put(b, q.id + "Stop");
  f.grab(q.names.throttle, tap, vw, [valve.wheel * 2.3, 0.14, valve.wheel * 2.3]);
  // The small governor looks after itself.
  if (!q.small) f.grab(q.names.governor, stand, [gs, gy, tip - g(0.16)], [g(0.4), g(0.4), g(0.52)]);

  // Cylinder cocks: a lever on the floor, a rod to both.
  const [ls, ll] = q.cocks.lever, lz = floor + 0.09;
  b = bench([ls, ll, lz]);
  stander(b, [ls, ll, lz], q.cocks.high, "l", { thick: 0.007, wide: 0.022 });
  const lever = f.put(b, q.id + "Cocks");
  f.grab(q.names.cocks, lever, [ls, ll, lz + q.cocks.high * 0.62], [0.13, 0.13, q.cocks.high * 0.86]);
  f.later(q.id + "CocksStand", () => {
    const c = bench();
    c.block("iron", about(ls, 0.09), about(ll, 0.035), [floor, floor + 0.022], 0.005).studs("worn", both.map((w) => [ls + w * 0.07, ll, floor + 0.022]), [0, 0, 1], 0.009);
    for (const w of both) c.cut("iron", "l", about(ll + w * 0.019, 0.004), [[ls - 0.03, floor + 0.02], [ls + 0.03, floor + 0.02], [ls + 0.014, lz + 0.012], [ls - 0.014, lz + 0.012]]);
    return c;
  });
  const link = bench([ls, ll, lz + 0.2]), cy = Y(q.cocks.y - Math.sign(q.cocks.y) * 0.035 * k), cz = bed + 0.07 * k;
  link.pipe("steel", [[ls, ll, lz + 0.2], [ls + (c0 - ls) * 0.4, ll, lz + 0.2], [c0 + 0.02 * k, cy, cz], [c1 - 0.05 * k, cy, cz]], 0.008, { bend: 0.06, n: 8 });
  for (const x of [c0 + 0.09 * k, c1 - 0.09 * k]) link.block("worn", about(x, 0.009), about(cy, 0.012), [cz - 0.035 * k, cz + 0.012], 0.002);
  const pull = f.put(link, q.id + "CocksRod");

  // --- What is left after a wreck. Made when it happens. ---
  const ruins = {};
  let piston = null;
  const wreck = (what) => {
    const node = new T.Group(), keep = (mesh) => { node.add(mesh); f.fine.push(mesh); return mesh; }, c = bench();
    f.frame.add(node);
    if (what === "head") {
      // The open bore, the studs that held the cover, and the piston inside.
      const B = bore / 2, flat = [c1 + 0.2 * k + 0.12, l0, floor];
      c.open = 3;
      // Darker the deeper one looks.
      const deep = (x) => [c0 + 0.06 * k + (c1 + 0.001 - c0 - 0.06 * k) * x, l0, z];
      for (const [x0, x1, light] of [[0, 0.4, 0.3], [0.4, 0.75, 0.45], [0.75, 1, 0.65]]) { c.shade = light; c.turned("worn", deep(x0), deep(x1), x0 ? [[0, B], [1, B]] : [[0, 0], [0, B], [1, B]], 36); }
      c.shade = 1;
      c.turned("worn", deep(1), [c1 + 0.003, l0, z], [[0, B], [1, B], [1, B + 0.02 * k]], 36);
      c.open = 5;
      for (let i = 0; i < 12; i++) { const a = 0.26 + (i * PI) / 6, y = l0 + (lag - 0.045 * k) * cos(a), h = z + (lag - 0.045 * k) * sin(a), long = 0.012 + 0.055 * k * abs(sin(i * 5.3)); c.rod("steel", [c1 - 0.01, y, h], [c1 + long, y + 0.012 * sin(i * 3), h], 0.0085 * k + 0.002, 0.007 * k, 7); }
      keep(f.put(c, q.id + "Bore"));
      // The cover on the floor, one edge on the sleepers.
      const l = keep(f.put(dome(lid(bench([c1, l0, z]))), q.id + "HeadOff")), up = lag * 0.36;
      l.position.set(flat[0] + lag * 0.92, floor + up + 0.03 * k, -l0);
      l.rotation.set(0, 0, PI / 2 - 0.36);
      const d = bench();
      for (let i = 0; i < 9; i++) { const a = i * 2.4, r = lag * (0.75 + 0.5 * abs(sin(i * 7))), s = flat[0] + lag * 0.9 + r * cos(a), y = Y(r * 1.2 * sin(a)); if (s < c1 + 0.27 * k) continue; d.rod("steel", [s, y, floor + 0.012], [s + 0.05 * k * sin(i * 9), y + 0.06 * k * cos(i * 5), floor + 0.014], 0.009 * k + 0.002, 0.009 * k + 0.002, 7).studs("worn", [[s, y, floor + 0.012]], [sin(i * 9), cos(i * 5), 0.1], 0.016 * k, 1); }
      keep(f.put(d, q.id + "Studs"));
      const p = bench([s0 + rod + (c0 - s0) - (rod - arm) + 0.08 * k, l0, z]), [ps] = p.at;
      p.open = 4;
      p.turned("iron", [ps - 0.07 * k, l0, z], [ps + 0.05 * k, l0, z], [[0, 0], [0, B - 0.004], [0.25, B - 0.002], [0.28, B - 0.01], [0.36, B - 0.01], [0.39, B - 0.002], [0.62, B - 0.002], [0.65, B - 0.01], [0.73, B - 0.01], [0.76, B - 0.002], [1, B - 0.004], [1, 0]], 36).turned("worn", [ps + 0.049 * k, l0, z], [ps + 0.1 * k, l0, z], [[0, 0.07 * k], [0.9, 0.065 * k], [1, 0.055 * k], [1, 0]], 6, 3).circle("worn", [ps + 0.05 * k, l0, z], [1, 0, 0], B * 0.68, 6, 0.013 * k, 0.8);
      piston = keep(f.put(p, q.id + "Piston"));
      piston.userData.from = ps - pin;
    } else if (what === "wheel") {
      // A third of the rim is gone, and two of the spokes with it.
      const T0 = (2 * PI) / 3, T1 = (4 * PI) / 3, y0 = w0, y1 = w1, section = [[y0, wr], [y1, wr], [y1, wr - tk * 2.1], [wheel.y + wheel.wide * 0.06, wr - tk * 1.5], [wheel.y + wheel.wide * 0.05, wr - tk * 3.3], [wheel.y - wheel.wide * 0.05, wr - tk * 3.3], [wheel.y - wheel.wide * 0.06, wr - tk * 1.5], [y0, wr - tk * 2.1]];
      const lost = (i) => { const a = ((i + 0.5) * 2 * PI) / q.arms; return a > T0 && a < T1; }, r = bench([s0, l0, z]);
      sector(r, trim, section, [T1 + 0.05, 2 * PI + T0 - 0.08], Math.round(q.round * 0.66), (x, y, h) => [s0 + x, Y(y), z + h]);
      arms(r, trim, at(wheel.y), [0, 1, 0], [shaft * 1.9, wr - tk * 3], q.arms, [wr * 0.052, wr * 0.036], [wr * 0.03, wr * 0.021], 0, 12, (i) => (lost(i) ? 0.24 + 0.2 * (i % 2) : 1));
      r.turned(trim, at(wheel.y - 0.16 * wr / 1.8), at(wheel.y + 0.16 * wr / 1.8), [[0, shaft], [0, hub * 0.8], [0.1, hub * 0.92], [0.24, hub], [0.76, hub], [0.9, hub * 0.92], [1, hub * 0.8], [1, shaft]], 30);
      const broken = onShaft(r, q.id + "RimBroken", turning);
      node.userData.broken = broken;
      // The pieces lie beside the pit, where nobody walks. Arcs rest on both ends.
      const { s: ds, way, y: dy = wheel.y } = q.debris, g = floor + 0.012;
      for (const [far, half, lean, off] of [[0.95 * wr, 0.36, 0, 0], [1.72 * wr, 0.2, 0.32, 0.02]]) {
        const c2 = wr * cos(half), m = ds + way * far, cl = cos(lean), sl = sin(lean);
        sector(c, trim, section, [PI / 2 - half, PI / 2 + half], 10, (x, y, h) => { const e = h - c2 + tk * 2; return [m + way * (x * cl - e * sl), Y(dy + off + (y - wheel.y) * 0.96), g + e * cl + x * sl + wr * sin(half) * sl]; });
      }
      // One spoke in two, crumbs of iron, and planks that split when it all came down.
      const spokes = [[0.35, -0.3, 0.42, 0.4], [1.3, 0.1, 0.62, -0.5]];
      for (const [far, across, long, turn] of spokes) c.turned(trim, [ds + way * far * wr, Y(dy + across * wheel.wide), g + 0.03 * wr], [ds + way * (far * wr + long * wr * cos(turn)), Y(dy + across * wheel.wide + long * wheel.wide * 0.7 * sin(turn)), g + 0.03 * wr], [[0, 0.01], [0.02, wr * 0.03], [0.5, wr * 0.028], [0.97, wr * 0.024], [1, 0.008]], 10, 1);
      let seed = 11;
      const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 26; i++) c.lump(i % 3 ? "steel" : "iron", [ds + way * wr * (0.05 + 1.9 * chance()), Y(dy + (chance() - 0.5) * wheel.wide * 1.05), g + 0.01], 0.012 + 0.03 * chance() * wr / 1.8, chance);
      const hole = [], edge = ds + way * 0.02;
      for (let i = 0; i < 9; i++) hole.push([edge + way * (i % 8 ? (0.12 + 0.17 * chance()) * wr / 1.2 : 0), Y(dy + wheel.wide * (-0.42 + 0.105 * i)), floor + 0.01]);
      c.open = 1;
      c.face("soot", ...hole);
      c.open = 5;
      for (let i = 0; i < 15; i++) {
        const y = Y(dy + wheel.wide * (chance() - 0.5) * 0.95), a = edge + way * (0.05 + 0.32 * chance()) * wr / 1.2, long = 0.12 + 0.24 * chance(), w = 0.012 + 0.025 * chance(), high = 0.04 + 0.18 * chance(), tip = [a - way * long, y + (chance() - 0.5) * 0.09, floor + high];
        for (const h of [0, 0.02]) c.face(i % 3 ? "split" : "oak", [a, y - w, floor + h], [a, y + w, floor + h], [tip[0], tip[1], tip[2] + h * 0.5]);
        for (const e of both) c.face("split", [a, y + e * w, floor], [a, y + e * w, floor + 0.02], [tip[0], tip[1], tip[2] + 0.01], tip);
      }
      q.fallen(c, ribbon);
      keep(f.put(c, q.id + "Pieces"));
    }
    f.frame.updateMatrixWorld(true);
    return node;
  };
  const ruined = (what) => {
    if (what) ruins[what] ??= wreck(what);
    for (const key in ruins) { const node = ruins[key]; node.visible = key === what; if (node.userData.broken) node.userData.broken.visible = key === what; }
    cover.visible = what !== "head";
    rim.visible = what !== "wheel";
  };

  let was = null, mine = 0; // where the belt of the governor lies: 0 on its pulley, 1 beside it
  const cosE = cos(LEAD), sinE = sin(LEAD), fall = L * 0.86;
  const nodes = { turning, rim, rodMesh, head, strap, stem, tap, lever };
  return {
    nodes, Y, lag, R, spotAt: { cylinder: [c0, l0, z], wheel: [s0, Y(wheel.y), z], cocks: [c0 + 0.09 * k, c1 - 0.09 * k].map((x) => [x, Y(q.cocks.y + Math.sign(q.cocks.y) * 0.1 * k), floor + 0.12]), governor: [gs, gy, tip] },
    show(state, ctl, ease, what = null) {
      if (what !== was) ruined((was = what));
      const a = state.theta, u = arm * cos(a), v = arm * sin(a);
      turning.rotation.z = a;
      rodMesh.position.set(s0 + u, z + v, -l0);
      const ahead = sqrt(rod * rod - v * v);
      rodMesh.rotation.z = atan2(-v, ahead);
      head.position.x = s0 + u + ahead;
      if (what === "head") piston.position.x = head.position.x + piston.userData.from;
      const eu = throwE * (cos(a) * cosE - sin(a) * sinE), ev = throwE * (sin(a) * cosE + cos(a) * sinE), er = sqrt(reach * reach - ev * ev);
      strap.position.set(s0 + eu, z + ev, -l0);
      strap.rotation.z = atan2(-ev, er);
      stem.position.x = s0 + eu + er;
      // The balls fly out with the speed and draw the sleeve up.
      const on = ctl[q.names.governor] ?? 1, lift = state.governor?.lift ?? 0, w = 0.36 + 0.6 * lift, x = g(0.035) + L * sin(w), low = L * cos(w);
      mine += ((on ? 0 : 1) - mine) * ease * 0.4;
      spin.rotation.y = state.governor?.theta ?? 0;
      const drop = sqrt(max(0, fall * fall - (x - g(0.03)) ** 2));
      for (const o of armsOut) {
        o.upper.rotation.z = o.w * w;
        o.lower.position.set(o.w * g(0.03), -low - drop + g(0.0), 0);
        o.lower.rotation.z = -o.w * atan2(x - g(0.03), drop);
      }
      sleeve.position.y = -low - drop;
      spindle.rotation.z = (a * gp.r) / gp.to;
      govBelt.show(a * gp.r, side * 0.095 * k * mine);
      const t = ctl[q.names.throttle] ?? 0;
      tap.rotation.z += (t * 14 * (valve.out ? side : -side) - tap.rotation.z) * ease;
      lever.rotation.z += ((ctl[q.names.cocks] ? -0.3 : 0.22) - lever.rotation.z) * ease;
      pull.position.x = ls - 0.2 * sin(lever.rotation.z);
    },
  };
}

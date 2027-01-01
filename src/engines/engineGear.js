import { coupler } from "./engineBody.js";
import { arched, bar, disc, rect, shop } from "../machinery/workshop.js";
// Wheels, trucks, cylinders, rods and valve gear, and how they go round. Trucks
// have a group of their own, so that they can turn under the engine. body() and gear() are made in
// steps, since no picture may wait for a whole engine.
const { PI, cos, sin, min, max, atan2, asin, sqrt } = Math;
const both = [-1, 1];
const order = (a, b) => (a < b ? [a, b] : [b, a]);
const OUT = 0.75, COUPLE = 0.625, ROD = 0.72; // the lines of the cylinders, side rods and main rods
const TRUCK = 0.33; // radius of the wheels of a truck
const quarter = (side) => (side > 0 ? 0 : -PI / 2); // the right crank leads the left by a quarter

export function gearLines(e) {
  const { spec, look, r } = e, stroke = spec.stroke, bore = spec.bore / 2 + 0.045, cyl = look.cylinder;
<<<<<<< HEAD
  const back = cyl - stroke / 2 - 0.09, pin = look.axles[e.main], long = back - stroke / 2 - 0.12 - pin;
  // lift is how much higher the cylinders lie than the axles.
  const mid = r + (look.lift ?? 0), stemZ = mid + bore + 0.12, combo = pin + long + 0.02, link = look.walschaerts ? look.walschaerts : 0;
  return { stroke, arm: stroke / 2, bore, cyl, back, front: cyl + stroke / 2 + 0.09, pin, long, mid, stemZ, combo, link };
=======
  const back = cyl - stroke / 2 - 0.09, pin = look.axles[e.main], long = look.rod ?? back - stroke / 2 - 0.12 - pin;
  const stemZ = r + bore + 0.12, combo = look.combo ?? pin + long + 0.02, link = look.walschaerts ? look.walschaerts : 0;
  return { stroke, arm: stroke / 2, bore, cyl, back, front: cyl + stroke / 2 + 0.09, pin, long, stemZ, combo, link };
>>>>>>> origin/main
}

export function* gear(e, add, drive, trail, guide) {
  const { spec, look, r } = e, g = gearLines(e), { stroke, arm, bore, cyl, pin, long, mid: cz, stemZ, combo } = g;
  const wheelsets = [], follow = [];
  for (const [i, s] of look.axles.entries()) {
    const w = shop([s, 0, r]);
    w.open = 6;
    for (const side of both) {
      const crank = quarter(side), at = [s + arm * cos(crank), r + arm * sin(crank)], out = i === e.main ? 0.76 : 0.665;
      w.wheel(look.rim, [s, side * 0.5, r], r, side, { arms: look.arms ?? 11, weight: i === e.main ? 0.72 : 0.5, crank, throw: arm });
      if (look.tyre) w.turned(look.tyre, [s, side * 0.552, r], [s, side * 0.556, r], [[0, r * 0.975], [1, r * 0.975], [1, r * 0.89], [0, r * 0.89]], 44);
      w.rod("steel", [at[0], side * 0.55, at[1]], [at[0], side * out, at[1]], 0.032);
      w.turned("worn", [at[0], side * (out - 0.005), at[1]], [at[0], side * (out + 0.02), at[1]], [[0, 0.046], [0.7, 0.046], [1, 0.036]], 6, 1);
      if (look.walschaerts && i === e.main) {
        // The return crank, from the main pin back to a quarter behind it.
        const a = crank - PI / 2, eye = [s + arm * 0.42 * cos(a), r + arm * 0.42 * sin(a)];
        w.cut("steel", "l", order(side * 0.775, side * 0.8), bar(at, eye, 0.05, 0.036), { bevel: 0.005 });
        w.rod("steel", [eye[0], side * 0.8, eye[1]], [eye[0], side * 0.85, eye[1]], 0.02).turned("worn", [eye[0], side * 0.85, eye[1]], [eye[0], side * 0.865, eye[1]], [[0, 0.03], [1, 0.026]], 6, 1);
      }
    }
    w.rod("iron", [s, -0.46, r], [s, 0.46, r], 0.052);
    wheelsets.push(add(w, "axle" + i, drive));
    yield;
  }
  const small = look.small ?? TRUCK;
  const roller = (s, name, parent) => {
    const w = shop([s, 0, small]);
    w.open = 6;
    for (const side of both) w.wheel(look.rim, [s, side * 0.5, small], small, side, { arms: 0 });
    w.rod("iron", [s, -0.46, small], [s, 0.46, small], 0.046);
    follow.push(add(w, name + s, parent));
  };
  for (const s of look.truck ?? []) roller(s, "trailer", trail);
  if (e.road && trail) add(rearTruck(e), "trailing", trail);
  if (guide) {
    look.guides.forEach((s) => roller(s, "leader", guide));
    add(guideTruck(e), "guide", guide);
  }
  if (e.bogie) {
    add(bogieFrame(e), "truck", drive);
    add(rearTruck(e), "trailing", trail);
  }
  yield;
  add(cylinders(e, g), "cylinders", drive);

  yield;
  // Pins at rest: the left crank points ahead, the right one leads it by a quarter.
  const ways = both.map((side) => {
    const a = side * COUPLE, c = side * ROD, o = side * OUT;
    // Side rods, with a strap, a brass and an oil cup at every pin.
    const couple = shop([pin, 0, r]);
    couple.open = 7;
    const pins = [...look.axles].sort((x, y) => x - y);
    pins.forEach((s, i) => {
      couple.cut("steel", "l", order(a - side * 0.024, a + side * 0.024), disc(s, r, 0.075, 18), { bevel: 0.006 });
      couple.rod("brass", [s, a - 0.029, r], [s, a + 0.029, r], 0.046);
      couple.turned("brass", [s, a, r + 0.07], [s, a, r + 0.125], [[0, 0.012], [0.3, 0.02], [0.8, 0.02], [1, 0.008]], 10, 3);
      if (!i) return;
      const p = pins[i - 1], mid = (p + s) / 2;
      couple.cut("steel", "l", order(a - side * 0.017, a + side * 0.017), [[p + 0.06, r - 0.03], [mid, r - 0.036], [s - 0.06, r - 0.03], [s - 0.06, r + 0.03], [mid, r + 0.036], [p + 0.06, r + 0.03]], { bevel: 0.004 });
      couple.box("worn", [p + 0.14, s - 0.14], order(a + side * 0.0165, a + side * 0.0178), [r - 0.016, r + 0.016]);
    });
    // The main rod tapers toward the crosshead. Keys draw its brasses up.
    const rod = shop([pin, 0, r]);
    rod.open = 7;
    rod.cut("steel", "l", order(c - side * 0.017, c + side * 0.017), [[pin + 0.1, r - 0.047], [pin + long - 0.06, r - 0.028], [pin + long - 0.06, r + 0.028], [pin + 0.1, r + 0.047]], { bevel: 0.005 });
    rod.box("worn", [pin + 0.24, pin + long - 0.2], order(c + side * 0.0165, c + side * 0.0178), [r - 0.017, r + 0.017]);
    for (const [s, w, h, f] of [[pin, 0.095, 0.075, 1], [pin + long, 0.062, 0.05, -1]]) {
      rod.block("steel", [s - w, s + w + (f > 0 ? 0.09 : 0)].map((x) => (f > 0 ? x : 2 * s - x)).sort((x, y) => x - y), order(c - side * 0.027, c + side * 0.027), [r - h, r + h], 0.012);
      rod.rod("brass", [s, c - 0.034, r], [s, c + 0.034, r], h * 0.78);
      rod.block("worn", [s + f * w * 1.05 - 0.011, s + f * w * 1.05 + 0.011], order(c - side * 0.012, c + side * 0.012), [r - h - 0.045, r + h + 0.03], 0.004);
      rod.studs("worn", [-1, 1].map((k) => [s + f * (w + 0.055), c + side * 0.028, r + k * h * 0.55]), [0, side, 0], 0.013, 0.9);
      rod.turned("brass", [s, c, r + h - 0.004], [s, c, r + h + 0.06], [[0, 0.014], [0.25, 0.024], [0.8, 0.024], [1, 0.01]], 10, 3);
    }
    const s = pin + long, head = shop([s, 0, cz]);
    head.open = 7;
    // The crosshead runs between two bars on brass gibs.
<<<<<<< HEAD
    head.cut("steel", "l", order(o - side * 0.03, o + side * 0.03), [[s - 0.1, cz - 0.07], [s + 0.06, cz - 0.07], [s + 0.12, cz - 0.03], [s + 0.12, cz + 0.03], [s + 0.06, cz + 0.07], [s - 0.1, cz + 0.07]], { bevel: 0.008 });
    for (const k of both) head.block("brass", [s - 0.12, s + 0.1], order(o - side * 0.038, o + side * 0.038), order(cz + k * 0.066, cz + k * 0.084), 0.004);
    head.turned("worn", [s, o + side * 0.028, cz], [s, o + side * 0.052, cz], [[0, 0.036], [0.8, 0.036], [1, 0.028]], 6, 3);
    head.rod("steel", [s + 0.1, o, cz], [cyl, o, cz], 0.021).turned("steel", [s + 0.1, o, cz], [s + 0.17, o, cz], [[0, 0.038], [0.8, 0.034], [1, 0.022]], 14);
=======
    head.cut("steel", "l", order(o - side * 0.03, o + side * 0.03), [[s - 0.1, r - 0.07], [s + 0.06, r - 0.07], [s + 0.12, r - 0.03], [s + 0.12, r + 0.03], [s + 0.06, r + 0.07], [s - 0.1, r + 0.07]], { bevel: 0.008 });
    if (look.guide) head.block("steel", [s - 0.075, s + 0.075], order(o - side * 0.05, o + side * 0.05), [r - 0.05, r + 0.21], 0.012);
    else for (const k of both) head.block("brass", [s - 0.12, s + 0.1], order(o - side * 0.038, o + side * 0.038), order(r + k * 0.066, r + k * 0.084), 0.004);
    head.turned("worn", [s, o + side * 0.028, r], [s, o + side * 0.052, r], [[0, 0.036], [0.8, 0.036], [1, 0.028]], 6, 3);
    head.rod("steel", [s + 0.1, o, r], [cyl, o, r], 0.021).turned("steel", [s + 0.1, o, r], [s + 0.17, o, r], [[0, 0.038], [0.8, 0.034], [1, 0.022]], 14);
>>>>>>> origin/main
    spec.feeds.forEach((f, i) => {
      if (f.kind !== "pump" || look.saddle || (i ? 1 : -1) !== side) return;
      const l = side * (OUT - 0.1);
      head.block("steel", [s - 0.03, s + 0.03], order(l - side * 0.02, o - side * 0.02), [cz - 0.055, cz - 0.005], 0.006).rod("steel", [s, l, cz - 0.03], [g.back - 0.3, l, cz - 0.03], 0.016);
    });
    if (look.walschaerts) head.cut("steel", "l", order(o + side * 0.03, o + side * 0.055), [[s - 0.03, cz + 0.03], [s - 0.03, cz - 0.05], [s + 0.0, cz - 0.13], [s + 0.04, cz - 0.13], [s + 0.05, cz - 0.05], [s + 0.05, cz + 0.03]], { bevel: 0.004 });
    const parts = { side, couple: add(couple, "coupling" + side, drive), rod: add(rod, "main" + side, drive), head: add(head, "crosshead" + side, drive) };
    const stem = shop([combo, 0, stemZ]);
    stem.open = 7;
    stem.rod("steel", [combo - 0.03, o, stemZ], [cyl - 0.1, o, stemZ], 0.014);
    if (look.walschaerts) stem.block("steel", [combo - 0.06, combo + 0.08], order(o - side * 0.028, o + side * 0.028), [stemZ - 0.026, stemZ + 0.026], 0.006);
    else stem.cut("steel", "l", order(o - side * 0.02, o + side * 0.02), disc(combo, stemZ, 0.036, 14), { bevel: 0.004 });
    parts.stem = add(stem, "stem" + side, drive);
    if (look.walschaerts) walschaerts(e, g, side, parts, add, drive);
    else {
      // The eccentrics are out of sight between the frames. A rocker brings their motion out.
      // Where a wheel stands in its way it hangs from above.
      const drop = look.over ? -0.15 : stemZ - cz - 0.1, rocker = shop([combo, 0, stemZ - drop]);
      rocker.open = 7;
      rocker.cut("steel", "l", order(o - side * 0.05, o - side * 0.026), bar([combo, stemZ - drop], [combo, stemZ], 0.042, 0.032), { bevel: 0.004 });
      rocker.rod("iron", [combo, side * 0.36, stemZ - drop], [combo, o - side * 0.02, stemZ - drop], 0.03);
      parts.rocker = add(rocker, "rocker" + side, drive);
      parts.drop = drop;
    }
    return parts;
  });
  yield;
  const lift = look.walschaerts ? overBoiler(e, g, add, drive) : null;

  const base = e.bogie ? drive.position.x : 0;
  return (loco) => {
    const { theta, ctl } = loco;
    for (const w of wheelsets) w.rotation.z = -theta;
    for (const w of follow) w.rotation.z = -loco.s / (e.road ? small * e.k : TRUCK);
    for (const p of ways) {
      const a = -theta + quarter(p.side), u = arm * cos(a), v = arm * sin(a);
      p.couple.position.set(pin - base + u, r + v, 0);
      p.rod.position.set(pin - base + u, r + v, 0);
      const up = cz - r - v, ahead = sqrt(long * long - up * up);
      p.rod.rotation.z = atan2(up, ahead);
      p.head.position.x = pin - base + u + ahead;
      // The valve runs a quarter turn from its piston, less as the lever comes up.
      const rock = cos(a - PI / 2), slide = rock * 0.055 * ctl.reverse + 0.012 * cos(a);
      p.stem.position.x = combo - base + slide;
      if (p.rocker) p.rocker.rotation.z = -slide / p.drop;
      if (!p.link) continue;
      const swing = (rock * arm * 0.42) / p.foot;
      p.link.rotation.z = swing;
      const foot = [g.link + p.foot * sin(swing), p.linkZ - p.foot * cos(swing)], eye = [pin + arm * 0.42 * cos(a - PI / 2), r + arm * 0.42 * sin(a - PI / 2)];
      p.ecc.position.set(foot[0] - base, foot[1], 0);
      p.ecc.rotation.z = atan2(foot[1] - eye[1], foot[0] - eye[0]);
      const tilt = asin((0.13 * ctl.reverse) / p.reach);
      p.radius.position.set(combo - base + slide, stemZ, 0);
      p.radius.rotation.z = tilt;
      // The lever that joins crosshead and valve hangs from the stem.
      p.combo.position.x = combo - base + slide;
      p.combo.rotation.z = atan2(p.head.position.x + 0.02 - p.combo.position.x, p.fall);
    }
    if (lift) lift(asin((0.13 * ctl.reverse) / ways[0].reach));
  };
}

// Walschaerts' gear, as on the Denny: an eccentric rod from the return crank rocks a
// slotted link, and a block in the link drives the valve through the radius rod.
function walschaerts(e, g, side, parts, add, drive) {
  const { r } = e, { link: ls, combo, stemZ, pin } = g, l = side * (OUT + 0.065), linkZ = stemZ, foot = 0.27;
  const link = shop([ls, 0, linkZ]);
  link.open = 7;
  const curve = (q, z0, z1) => Array.from({ length: 9 }, (_, i) => { const z = z0 + ((z1 - z0) * i) / 8; return [ls + q - 0.09 * (z - linkZ) ** 2 / 0.05 * 0.4, z]; });
  const slot = [...curve(0.016, linkZ - 0.155, linkZ + 0.155), ...curve(-0.016, linkZ - 0.155, linkZ + 0.155).reverse()];
  link.cut("steel", "l", order(l - side * 0.017, l + side * 0.017), [...curve(0.042, linkZ - 0.19, linkZ + 0.19), ...curve(-0.042, linkZ - 0.19, linkZ + 0.19).reverse()], { holes: [slot], bevel: 0.004 });
  link.cut("steel", "l", order(l - side * 0.012, l + side * 0.012), bar([ls - 0.02, linkZ - 0.18], [ls, linkZ - foot], 0.024, 0.026), { bevel: 0.003 });
  link.turned("brass", [ls, l + side * 0.016, linkZ], [ls, l + side * 0.06, linkZ], [[0, 0.03], [0.6, 0.03], [1, 0.02]], 14, 3);
  parts.link = add(link, "link" + side, drive);
  Object.assign(parts, { linkZ, foot });
  const out = l + side * 0.026, back = ls - pin, ecc = shop([ls, 0, linkZ - foot]);
  ecc.open = 7;
  ecc.cut("steel", "l", order(out - side * 0.01, out + side * 0.01), bar([ls - back, linkZ - foot], [ls, linkZ - foot], 0.034, 0.03), { bevel: 0.004 });
  for (const s of [ls - back, ls]) ecc.rod("brass", [s, out - 0.016, linkZ - foot], [s, out + 0.016, linkZ - foot], 0.02);
  parts.ecc = add(ecc, "eccentric" + side, drive);
  const reach = combo - ls, radius = shop([combo, 0, stemZ]);
  radius.open = 7;
  const lr = side * (OUT + 0.03);
  radius.cut("steel", "l", order(lr - side * 0.009, lr + side * 0.009), bar([ls, stemZ], [combo, stemZ], 0.022, 0.026), { bevel: 0.003 });
  radius.block("brass", [ls - 0.015, ls + 0.015], order(lr, l + side * 0.02), [stemZ - 0.03, stemZ + 0.03], 0.004);
  parts.radius = add(radius, "radius" + side, drive);
  parts.reach = reach;
  const fall = stemZ - r + 0.11, hang = shop([combo, 0, stemZ]), lc = side * (OUT + 0.075);
  hang.open = 7;
  hang.cut("steel", "l", order(lc - side * 0.01, lc + side * 0.01), bar([combo, stemZ], [combo, stemZ - fall], 0.028, 0.022), { bevel: 0.004 });
  for (const z of [stemZ, stemZ - fall]) hang.rod("steel", [combo, side * OUT, z], [combo, lc + side * 0.02, z], 0.016);
  parts.combo = add(hang, "combination" + side, drive);
  parts.fall = fall;
}

// The Denny is reversed by a shaft that lies across the top of the boiler. Seen on
// her right side, a rod comes from the cab to a long arm, and links go down to the gear.
function overBoiler(e, g, add, drive) {
  const { C, R, look, cabFront } = e, s = look.bell - 0.02, z = C + R + 0.05, out = R + 0.13, arm = 0.62, short = 0.36, liftS = s - short;
  const shaft = shop([s, 0, z]);
  shaft.rod("worn", [s, -out - 0.02, z], [s, out + 0.02, z], 0.03);
  shaft.cut("steel", "l", [-out - 0.03, -out], bar([s, z], [s, z - arm], 0.05, 0.032), { bevel: 0.006 });
  for (const side of both) {
    shaft.cut("steel", "l", order(side * out, side * (out + 0.026)), bar([s, z], [liftS, z], 0.048, 0.032), { bevel: 0.006 });
    shaft.rod("brass", [liftS, side * (out - 0.01), z], [liftS, side * (out + 0.045), z], 0.02);
  }
  const node = add(shaft, "reversing");
  const pull = shop([s, 0, z - arm]);
  pull.rod("steel", [s, -out - 0.045, z - arm], [cabFront - 0.1, -out - 0.045, z - arm], 0.018).ball("steel", [s, -out - 0.045, z - arm], 0.034, 8);
  const rod = add(pull, "reach"), fall = z - g.stemZ, down = both.map((side) => {
    const link = shop([liftS, 0, z]);
    link.cut("steel", "l", order(side * (out + 0.03), side * (out + 0.046)), bar([liftS, z], [liftS, z - fall], 0.022, 0.022), { bevel: 0.003 });
    // It belongs to the truck below, that turns with the curve.
    return add(link, "lifter" + side, drive);
  });
  // tilt is the slope of the radius rods. The arms swing as far as those need.
  return (tilt) => {
    const drop = (g.combo - liftS) * sin(tilt), turn = asin(drop / short);
    node.rotation.z = turn;
    rod.position.x = s + arm * sin(turn);
    rod.position.y = z - arm * cos(turn);
    for (const link of down) link.position.y = z - drop;
  };
}

function cylinders(e, g) {
  const { spec, look, L } = e, { stroke, bore, cyl, back, front, mid: r } = g, k = shop();
  k.open = 7;
  for (const side of both) {
    const l = side * OUT, inner = side * 0.34, ring = (s) => [s, l, r];
    k.turned(look.cylinder_paint, ring(back), ring(front), [[0, bore], [1, bore]], 36);
    for (const s of [back + 0.05, front - 0.05]) k.turned(look.heads ? "steel" : "brass", ring(s - 0.014), ring(s + 0.014), [[0, bore], [0.2, bore + 0.006], [0.8, bore + 0.006], [1, bore]], 36);
    // Heads, with a ring of nuts, a stuffing box behind and a dished cover before.
    k.turned("iron", ring(back), ring(back - 0.05), [[0, bore + 0.014], [0.45, bore + 0.014], [0.5, bore * 0.94], [0.55, bore * 0.42], [1, bore * 0.4], [1, 0]], 36);
    k.turned(look.heads ?? "brass", ring(front), ring(front + 0.055), [[0, bore + 0.014], [0.4, bore + 0.014], [0.46, bore * 0.95], [0.5, bore * 0.7], [0.85, bore * 0.5], [1, bore * 0.2], [1, 0]], 36);
    k.circle("worn", ring(back - 0.024), [-1, 0, 0], bore * 0.86, 10, 0.013, 0.9).circle("worn", ring(front + 0.024), [1, 0, 0], bore * 0.86, 10, 0.013, 0.9);
    k.turned("brass", ring(back - 0.05), ring(back - 0.105), [[0, 0.048], [0.4, 0.048], [0.45, 0.034], [1, 0.032]], 16, 3);
    // Steam chest, its cover bolted down, an oil cup on top.
    const z0 = r + bore - 0.03, z1 = z0 + 0.25, half = 0.13;
    k.block("black", [cyl - 0.2, cyl + 0.2], order(l - side * half, l + side * half), [z0, z1 - 0.03], 0.012);
    k.block(look.chest_paint ?? look.cylinder_paint, [cyl - 0.175, cyl + 0.175], order(l, l + side * (half + 0.007)), [z0 + 0.05, z1 - 0.055], 0.005);
    k.block(look.chest_lid ?? "brass", [cyl - 0.225, cyl + 0.225], order(l - side * (half + 0.024), l + side * (half + 0.024)), [z1 - 0.03, z1], 0.01);
    k.studs("worn", [-0.18, -0.09, 0, 0.09, 0.18].flatMap((s) => both.map((q) => [cyl + s, l + q * (half - 0.012), z1])), [0, 0, 1], 0.014, 1);
    k.turned("brass", [cyl, l, z1], [cyl, l, z1 + 0.17], [[0, 0.02], [0.15, 0.012], [0.3, 0.012], [0.34, 0.03], [0.62, 0.032], [0.68, 0.016], [0.8, 0.02], [0.9, 0.01], [1, 0]], 14);
    k.turned("brass", [cyl - 0.2, l, g.stemZ], [cyl - 0.26, l, g.stemZ], [[0, 0.036], [0.5, 0.036], [0.55, 0.026], [1, 0.024]], 14, 3);
    // The steam pipe bends up from the chest into the smokebox. The cylinders of the
    // bogie get theirs through the pivot of the truck, and none shows on the photograph of the Bode.
    const top = 2 * e.C - e.shell(0.4);
    if (!e.bogie && !look.saddle) k.pipe("black", [[cyl, l - side * 0.06, z1 - 0.05], [cyl, side * 0.47, z1 + 0.05], [cyl, side * 0.36, max(top, z1 + 0.1)]], 0.07, { bend: 0.12 });
    k.block("black", [cyl - 0.17, cyl + 0.17], order(inner, l), [r - 0.08, r + bore * 0.8], 0.02);
    // Two bars guide the crosshead, held by a yoke that hangs from the frame.
    // A single one lies over it, and hangs at its end from the board.
    const s0 = look.guide ? g.pin + g.long - g.arm - 0.08 : back - stroke - 0.26;
    if (look.guide) {
      k.block("steel", [s0, back - 0.02], order(l - side * 0.034, l + side * 0.034), [r + 0.135, r + 0.185], 0.006);
      k.block("iron", [back - 0.09, back - 0.02], order(l - side * 0.036, l + side * 0.036), [r + 0.02, r + 0.15], 0.008);
      k.pipe("iron", [[s0 + 0.03, l, r + 0.18], [s0 + 0.03, l, r + 0.4], [s0 + 0.03, side * 0.6, e.board - 0.03]], 0.017, { bend: 0.08 });
      k.turned("brass", [s0 + 0.3, l, r + 0.18], [s0 + 0.3, l, r + 0.24], [[0, 0.012], [0.3, 0.02], [0.85, 0.02], [1, 0.008]], 10, 3);
    } else for (const z of [0.1, -0.1]) {
      k.block("steel", [s0, back - 0.03], order(l - side * 0.032, l + side * 0.032), order(r + z - 0.016, r + z + 0.016), 0.005);
      for (const s of [s0 + 0.03, back - 0.07]) k.studs("worn", [[s, l, r + z + (z > 0 ? 0.016 : -0.016)]], [0, 0, z > 0 ? 1 : -1], 0.015, 0.9);
      k.turned("brass", [s0 + 0.2, l, r + 0.115], [s0 + 0.2, l, r + 0.17], [[0, 0.012], [0.3, 0.02], [0.85, 0.02], [1, 0.008]], 10, 3);
    }
    if (!look.guide) k.cut("frame", "s", [s0 - 0.03, s0 + 0.012], [[inner, r - 0.05], [l + side * 0.05, r - 0.15], [l + side * 0.06, r - 0.13], [l + side * 0.06, r + 0.15], [l - side * 0.05, r + 0.2], [inner, r + 0.24]], { bevel: 0.006, holes: [rect(...order(l - side * 0.036, l + side * 0.036), r - 0.08, r + 0.08)] });
    // Cylinder cocks with their rod.
    for (const s of [back + 0.05, front - 0.05]) k.turned("brass", [s, l, r - bore + 0.005], [s, l, r - bore - 0.07], [[0, 0.02], [0.3, 0.02], [0.35, 0.013], [0.6, 0.02], [0.75, 0.011], [1, 0.013]], 10, 1);
    k.rod("worn", [back - 0.25, l + side * 0.02, r - bore - 0.04], [front - 0.03, l + side * 0.02, r - bore - 0.04], 0.006);
    for (const [i, f] of spec.feeds.entries()) if (f.kind === "pump" && !look.saddle && (i ? 1 : -1) === side) {
      // A feed pump worked by the crosshead, with its valve chambers.
      const p = side * (OUT - 0.1), a = back - 0.52, c = back - 0.18;
      k.turned("brass", [a, p, r - 0.03], [c, p, r - 0.03], [[0, 0.026], [0.06, 0.044], [0.12, 0.036], [0.85, 0.036], [0.9, 0.048], [1, 0.048]], 16, 1);
      k.turned("brass", [c - 0.04, p, r - 0.17], [c - 0.04, p, r + 0.12], [[0, 0.02], [0.1, 0.036], [0.3, 0.036], [0.36, 0.026], [0.6, 0.026], [0.66, 0.038], [0.9, 0.038], [1, 0.02]], 16, 1);
    }
  }
  if (look.pilot && e.bogie) pilot(k, e, front);
  // Round guards over the wheels, that meet between them.
  if (look.guards) for (const s of look.axles) for (const side of both) {
    const q = look.guards, arch = (x) => Array.from({ length: 17 }, (_, i) => { const a = PI * 0.13 + (i * PI * 0.74) / 16; return [s + x * cos(a), r + x * sin(a)]; });
    k.cut("black", "l", order(side * 0.43, side * 0.6), [...arch(q), ...arch(q - 0.01).reverse()]);
    k.cut("brass", "l", order(side * 0.598, side * 0.612), [...arch(q + 0.01), ...arch(q - 0.012).reverse()], { bevel: 0.003 });
  }
  return k;
}

// Slats fanned out from a deck to a toe near the rail. It is bolted to the truck.
function pilot(k, e, from) {
  const { L } = e, s = e.beam, top = 0.68, toe = 0.13, n = 9;
  k.open = 8;
  k.block("frame", [s - 0.14, s + 0.02], [-0.98, 0.98], [0.52, 0.8], 0.014);
  k.studs("worn", [-0.85, -0.6, -0.3, 0.3, 0.6, 0.85].map((l) => [s + 0.02, l, 0.74]), [1, 0, 0], 0.018, 0.8);
  k.block("oak", [from + 0.02, s - 0.13], [-0.55, 0.55], [0.76, 0.8], 0.006);
  for (const side of both) {
    k.block("frame", [from - 0.4, s - 0.1], order(side * 0.38, side * 0.46), [0.56, 0.72], 0.01);
    k.pipe("iron", [[from - 0.05, side * 0.42, 0.5], [s + 0.02, side * 0.42, toe + 0.05], [s + 0.3, side * 0.3, toe]], 0.018);
    k.turned("steel", [s - 0.06, side * 0.88, 0.8], [s - 0.06, side * 0.88, 1.35], [[0, 0.03], [0.05, 0.03], [0.07, 0.014], [0.92, 0.012], [0.93, 0.024], [1, 0]], 10);
  }
  // The toe draws a blunt arrow. Slats stand on it, light and dark in turn as painted.
  const line = (t) => [s + 0.1 + (L - s - 0.12) * (1 - Math.abs(t) ** 1.25), t * 0.98];
  k.pipe("iron", Array.from({ length: 13 }, (_, i) => [...line(-1 + i / 6), toe]), 0.022, { bend: 0.03 });
  k.block("oak", [s + 0.01, s + 0.09], [-0.99, 0.99], [top - 0.03, top + 0.03], 0.012);
  for (let i = -n; i <= n; i++) {
    const t = i / n, [a, c] = line(t), up = [s + 0.05, t * 0.93, top + 0.01], down = [a, c, toe - 0.01], w = 0.026;
    // Each slat is a flat board on edge, square to the line of the toe.
    k.along = "z";
    const paint = i % 2 ? "red" : "cream", d = 0.03;
    const q = (p, x, y) => [p[0] + y, p[1] + x, p[2]];
    k.face(paint, q(down, -w, d), q(down, w, d), q(up, w, d), q(up, -w, d));
    k.face(paint, q(down, -w, -d), q(down, w, -d), q(up, w, -d), q(up, -w, -d));
    for (const x of [-w, w]) k.face(paint, q(down, x, -d), q(down, x, d), q(up, x, d), q(up, x, -d));
    k.studs("worn", [[up[0] + d, up[1], up[2] - 0.04]], [1, 0, 0], 0.012, 0.8);
  }
  k.along = null;
  coupler(k, s, 1, 0.92, 0.24);
  for (const side of both) k.cut("iron", "l", order(side * 0.13, side * 0.17), [[s - 0.13, 0.8], [s + 0.05, 0.8], [s + 0.02, 1.04], [s - 0.02, 1.04]], { bevel: 0.006 });
}

// The frame that carries the drivers and cylinders of the Mason bogie.
function bogieFrame(e) {
  const { look, r } = e, f = shop(), ends = [...look.axles].sort((a, b) => a - b), s0 = ends[0] - 0.62, s1 = look.cylinder + 0.35;
  f.open = 5;
  const holes = [s0 + 0.06, ...ends, s1 - 0.06].flatMap((s, i, all) => {
    if (!i) return [];
    const a = all[i - 1] + (i === 1 ? 0 : 0.16), c = s - (i === all.length - 1 ? 0 : 0.16);
    return c - a > 0.12 ? [rect(a, c, r - 0.13, r + 0.07, 0.03)] : [];
  });
  for (const side of both) f.cut("frame", "l", order(side * 0.31, side * 0.39), rect(s0, s1, r - 0.21, r + 0.17, 0.03), { holes, bevel: 0.007 });
  f.block("frame", [ends[1] - 0.24, ends[1] + 0.24], [-0.36, 0.36], [r + 0.0, r + 0.22], 0.02);
  f.turned("frame", [ends[1], 0, r + 0.2], [ends[1], 0, e.C - e.R * 0.96], [[0, 0.24], [0.2, 0.2], [0.8, 0.2], [1, 0.27]], 24);
  // Iron guards arch over the wheels.
  f.open = 7;
  for (const s of look.axles) for (const side of both) {
    const arch = (q) => Array.from({ length: 17 }, (_, i) => { const a = PI * 0.06 + (i * PI * 0.88) / 16; return [s + q * cos(a), r + q * sin(a)]; });
    f.cut(look.rim, "l", order(side * 0.43, side * 0.6), [...arch(r + 0.062), ...arch(r + 0.05).reverse()]);
    f.cut("brass", "l", order(side * 0.598, side * 0.612), [...arch(r + 0.07), ...arch(r + 0.048).reverse()], { bevel: 0.003 });
  }
  return f;
}

// The truck under the coal: two axles in a frame of bars, with a spring between.
function rearTruck(e) {
  const { look } = e, t = shop(), [a, c] = look.truck, mid = (a + c) / 2;
  t.open = 6;
  sideFrames(t, c, a, 0.66, look.small);
  const top = e.road ? look.small + 0.2 : 0.58;
  t.block("frame", [mid - 0.16, mid + 0.16], [-0.62, 0.62], [e.road ? look.small + 0.07 : 0.4, top], 0.014);
  t.turned("iron", [mid, 0, top], [mid, 0, e.road ? look.trail : e.deck - 0.24], [[0, 0.24], [0.4, 0.2], [1, 0.2]], 20, 3);
  return t;
}
// The wheels before the drivers, that lead her into a curve. One pair swings on a long fork from a pin
// behind it, two pairs turn about a pin between them.
function guideTruck(e) {
  const { look, r } = e, { guides, small: q } = look, t = shop(), [a] = guides, c = guides.at(-1), mid = (a + c) / 2, two = guides.length > 1;
  t.open = 5;
  for (const side of both) {
    const l = side * 0.4, at = order(l - 0.024, l + 0.024);
    for (const s of guides) t.block("iron", [s - 0.075, s + 0.075], order(l - 0.045, l + 0.045), [q - 0.09, q + 0.08], 0.012);
    if (two) {
      // A bar rests on both boxes, with a spring under it.
      t.cut("frame", "l", at, [[c - 0.13, q + 0.06], [c + 0.17, q + 0.06], [mid - 0.13, q - 0.06], [mid + 0.13, q - 0.06], [a - 0.17, q + 0.06], [a + 0.13, q + 0.06], [a + 0.13, q + 0.14], [c - 0.13, q + 0.14]], { bevel: 0.006 });
      t.spring("worn", [mid, l, q + 0.2], 0.55, { sag: 0.05, leaves: 5 });
    } else {
      t.cut("frame", "l", at, rect(a - 0.16, a + 0.16, q + 0.06, q + 0.13), { bevel: 0.006 });
      // Down the fork to its pin, which sits on a cross bar of the frame.
      t.pipe("frame", [[a - 0.12, l, q + 0.08], [a - 0.42, l * 0.75, q + 0.02], [a - look.fork, side * 0.05, q + 0.02]], 0.03, { bend: 0.1 });
    }
  }
  t.block("frame", [mid - 0.11, mid + 0.11], [-0.42, 0.42], [q + 0.06, q + 0.17], 0.012);
  t.turned("iron", [mid, 0, q + 0.16], [mid, 0, max(r + 0.12, q + 0.26)], [[0, 0.14], [0.5, 0.11], [1, 0.16]], 18, 3);
  if (!two) t.turned("iron", [a - look.fork, 0, q - 0.05], [a - look.fork, 0, q + 0.09], [[0, 0.06], [0.7, 0.06], [1, 0.045]], 14, 1);
  return t;
}
// Arch bars and journal boxes on both sides of a truck. Coaches have the same.
export function sideFrames(t, s0, s1, l, wheel = TRUCK) {
  const mid = (s0 + s1) / 2, h = (s1 - s0) / 2;
  for (const side of both) {
    const at = (x) => order(side * (l - 0.032 + x), side * (l + 0.032 + x));
    for (const [z0, z1] of [[wheel + 0.11, wheel + 0.29], [wheel + 0.08, wheel - 0.13]]) {
      const top = [[s0 - 0.11, z0], [s0 + 0.13, z0], [mid - h * 0.3, z1], [mid + h * 0.3, z1], [s1 - 0.13, z0], [s1 + 0.11, z0]];
      t.cut("frame", "l", at(0), [...top.map(([s, z]) => [s, z]), ...top.map(([s, z]) => [s, z + 0.022]).reverse()]);
    }
    t.box("frame", [s0 - 0.11, s1 + 0.11], at(0), [wheel - 0.16, wheel - 0.142]);
    for (const s of [mid - h * 0.28, mid + h * 0.28]) t.rod("iron", [s, side * l, wheel - 0.18], [s, side * l, wheel + 0.33], 0.016).studs("worn", [[s, side * l, wheel + 0.312]], [0, 0, 1], 0.024, 0.8);
    for (const s of [s0, s1]) {
      // A journal box with a lid, held by two bolts.
      t.block("iron", [s - 0.075, s + 0.075], order(side * (l - 0.07), side * (l + 0.07)), [wheel - 0.14, wheel + 0.08], 0.016);
      t.cut("iron", "l", order(side * (l + 0.065), side * (l + 0.09)), arched(s - 0.058, s + 0.058, wheel - 0.1, wheel + 0.06, 0.03), { bevel: 0.007 });
      t.rod("worn", [s - 0.05, side * (l + 0.08), wheel + 0.055], [s + 0.05, side * (l + 0.08), wheel + 0.055], 0.01);
      for (const x of [-0.092, 0.092]) t.rod("worn", [s + x, side * l, wheel - 0.18], [s + x, side * l, wheel + 0.15], 0.011);
    }
    // Coils under the bolster.
    for (const s of [mid - 0.075, mid + 0.075]) for (let i = 0; i < 5; i++) t.ring("iron", [s, side * l, wheel - 0.1 + i * 0.036], [0, 0, 1], 0.045, 0.013, 12, 5);
  }
  return t;
}

// Springs, axle boxes and brakes, seen from near by.
export function gearTrim(e) {
  const { look, r, bogie } = e, f = shop(), z = r + (bogie ? 0.36 : 0.34);
  f.open = 5;
  for (const s of look.axles) for (const side of both) {
    f.block("iron", [s - 0.1, s + 0.1], order(side * 0.29, side * 0.425), [r - 0.14, r + 0.12], 0.012);
    f.block("brass", [s - 0.07, s + 0.07], order(side * 0.42, side * 0.432), [r - 0.05, r + 0.09], 0.004);
    for (const x of [-0.13, 0.13]) f.cut("frame", "l", order(side * 0.3, side * 0.41), [[s + x - 0.035, r - 0.2], [s + x + 0.035, r - 0.2], [s + x * 0.92 + 0.02, r + 0.14], [s + x * 0.92 - 0.02, r + 0.14]], { bevel: 0.005 });
    f.block("worn", [s - 0.16, s + 0.16], order(side * 0.31, side * 0.4), [r - 0.24, r - 0.205], 0.006);
    // A leaf spring rides on the box, its ends tied down to the frame.
    f.spring("worn", [s, side * 0.355, z + 0.02], min(0.78, 0.86 * spacing(look.axles)), { sag: 0.07, leaves: 6 });
    f.rod("iron", [s, side * 0.355, r + 0.1], [s, side * 0.355, z - 0.05], 0.022);
    const half = min(0.78, 0.86 * spacing(look.axles)) / 2;
    for (const x of both) f.rod("iron", [s + x * (half - 0.015), side * 0.355, r + 0.14], [s + x * (half - 0.015), side * 0.355, z + 0.1], 0.012);
  }
  // Brake blocks hang behind the wheels on straps, joined by a beam.
  const braked = bogie || look.unbraked ? [] : look.braked ?? look.axles;
  for (const s of braked) {
    shoe(f, s, r, -1, r + 0.42);
    f.rod("worn", [s - 0.5 * r, 0, r - 0.12], [Math.max(e.cabBack + 0.4, s - r - 0.5), 0, r - 0.12], 0.012);
  }
  for (const side of both) f.rod("iron", [look.axles.at(-1) - 0.3, side * 0.25, r - 0.23], [look.axles[0] + 0.3, side * 0.25, r - 0.23], 0.013);
  return f;
}
export function trailTrim(e) {
  const f = shop();
  f.open = 5;
  const q = e.look.small ?? TRUCK;
  for (const [s, way] of [[e.look.truck[1], 1], [e.look.truck[0], -1]]) shoe(f, s, q, way, q + (e.road ? 0.14 : 0.3));
  return f;
}
const spacing = (axles) => (axles[0] - axles.at(-1)) / (axles.length - 1);
// One pair of brake blocks against the treads at that side of an axle.
export function shoe(f, s, r, way, high) {
  const arc = (q) => Array.from({ length: 9 }, (_, i) => { const a = -0.42 + (i * 0.76) / 8; return [s + way * q * cos(a), r + q * sin(a)]; });
  for (const side of both) {
    f.cut("iron", "l", [side * 0.51 - 0.045, side * 0.51 + 0.045], [...arc(r + 0.012), ...arc(r + 0.062).reverse()], { bevel: 0.005 });
    f.cut("worn", "l", [side * 0.51 - 0.014, side * 0.51 + 0.014], bar([s + way * (r + 0.075), r], [s + way * (r + 0.03), high], 0.03, 0.022), { bevel: 0.003 });
  }
  f.rod("iron", [s + way * (r + 0.075), -0.56, r - 0.02], [s + way * (r + 0.075), 0.56, r - 0.02], 0.02);
}

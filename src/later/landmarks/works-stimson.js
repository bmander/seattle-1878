// The two saw mills of the Stimson Mill Company in Ballard, and what burnt their refuse.
//
// stimson-south, stimson-north, stimson-burner: plans of 1893. Heights, the open gables over the
// slides, the windows, the chimneys and the hood of the burner from Warner & Randolph 118 (UW,
// WAR0253), whose camera seattle/fits/fit_ballard.py solves. Eaves and ridges are good to about a
// metre at the south mill and two at the north mill. The map writes "1B" on both, one floor over a
// basement: the saws stand on the upper floor, which meets the bank at the end of the railways.
// The sides that the print does not show, and the lower part of the burner, are guesses.
// cedar-burner, west-coast-burner: "brick refuse burner 36 feet high, wire netting enclosure" and
// "25 feet in diameter and 36 feet high" on the map. The iron hoops are a guess.
import { register } from "./index.js";
import { barrels, gap, hall, logway, lumber, pipe, tank } from "./works-parts.js";

const boards = (kit, more = {}) => kit.facade({ on: "boards", paint: "weathered", trim: "weathered", storeys: 2, first: 3.4, window: "barn", foot: "posts", bays: 0, lit: 0.25, ...more });

// A row of small square windows, as they were cut where a man needed light.
function lights(kit, a, b, z, places, { wide = 0.9, high = 0.8, trim = "weathered" } = {}) {
  const p = kit.onWall(a, b, z);
  for (const x of places) {
    kit.quad(p(x, 0, 0.03), p(x + wide, 0, 0.03), p(x + wide, high, 0.03), p(x, high, 0.03), "plain/black");
    kit.fine(() => { for (const [l, r, y0, y1] of [[-0.1, wide + 0.1, -0.1, 0], [-0.1, wide + 0.1, high, high + 0.1], [-0.1, 0, 0, high], [wide, wide + 0.1, 0, high]]) kit.bar(p, x + l, x + r, y0, y1, 0.06, "plain/" + trim); });
  }
}

// The end over the bay: a boarded gable, under it the open saw floor with the slide, and
// below that boards. It closes the hall of width w at v = end.
function mouth(kit, w, end, { floor, eave, rise, skin }) {
  const h = w / 2, a = [h, end], b = [-h, end], head = eave - 0.7;
  kit.wall(a, b, floor - 0.1, skin);
  kit.wall(a, b, eave - head, { ...skin, storeys: 1, first: 9 }, { from: head, gable: rise });
  for (const s of [1, -1]) kit.wall([s * h, end], [s * (h - 0.9), end].map((x, i) => (i ? x : s > 0 ? h - 0.9 : -h)), head - floor + 0.1, { ...skin, storeys: 1, first: 9 }, { from: floor - 0.1 });
  // The floor behind it, the dark of the mill, and the back of its walls.
  const deep = end - 7;
  kit.quad([-h, deep, floor], [h, deep, floor], [h, end, floor], [-h, end, floor], "deck/weathered", { both: true });
  kit.plane([[h, deep, floor], [-h, deep, floor], [-h, deep, eave - 0.15], [0, deep, eave + rise - 0.2], [h, deep, eave - 0.15]], "plain/black");
  for (const s of [1, -1]) kit.quad(...(s > 0 ? [[h - 0.1, deep, floor], [h - 0.1, end, floor], [h - 0.1, end, eave], [h - 0.1, deep, eave]].reverse() : [[-h + 0.1, deep, floor], [-h + 0.1, end, floor], [-h + 0.1, end, eave], [-h + 0.1, deep, eave]].reverse()), "boards/weathered");
  kit.fine(() => {
    for (const s of [1, -1]) kit.beam([s * (h - 0.9), end - 0.1, head - 1.5], [s * (h - 2.6), end - 0.1, head], 0.2, 0.25, "timber/weathered");
    for (const u of [-1.9, 1.9]) kit.post([u, end - 0.4], floor, eave, 0.25, "timber/weathered");
  });
}

// The bents that carry a slide, higher than its trough, with their braces.
function bents(kit, u, from, to, z0, z1, foot) {
  kit.fine(() => {
    for (let i = 0; i < 4; i++) {
      const k = (i + 0.5) / 4.6, v = from + (to - from) * k, z = z0 + (z1 - z0) * k;
      for (const s of [-1, 1]) kit.beam([u + s * 2.5, v, foot], [u + s * 1.75, v, z + 1.1], 0.26, 0.26, "timber/pile");
      kit.beam([u - 2.1, v, z - 0.35], [u + 2.1, v, z - 0.35], 0.24, 0.28, "timber/pile");
      if (z - foot > 3.4) kit.beam([u - 2.3, v + 0.15, foot + 0.6], [u + 1.9, v + 0.15, z - 0.8], 0.08, 0.22, "timber/pile");
    }
  });
}

// A covered way for boards, dust or bark, on bents. p and q are [u, v, z] of its floor.
function chute(kit, p, q, { wide = 1.4, high = 1.5, every = 7, foot } = {}) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / every));
  kit.beam([p[0], p[1], p[2] + high / 2], [q[0], q[1], q[2] + high / 2], wide, high, "boards/weathered");
  for (let i = 1; i < n; i++) {
    const [u, v, z] = p.map((x, k) => x + ((q[k] - x) * i) / n), low = foot ?? kit.ground(u, v) - 0.4, s = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
    if (z - low > 0.8) for (const o of [-1, 1]) kit.beam([u + s[0] * o * wide * 0.45, v + s[1] * o * wide * 0.45, z], [u + s[0] * o * (wide * 0.45 + (z - low) * 0.1), v + s[1] * o * (wide * 0.45 + (z - low) * 0.1), low], 0.24, 0.24, "timber/pile", { ends: false });
  }
}

register("stimson-south", (kit, record, plan) => {
  const { w, d } = plan.q, h = w / 2, b = d / 2, f = boards(kit), eave = 6.2, rise = 2.9, floor = 3.5;
  const m = hall(kit, { size: [w, d], high: eave, rise, facade: f, skip: ["back"], over: 0.5 });
  mouth(kit, w, b, { floor, eave, rise, skin: f });
  // The bay end has a roof of iron without sheathing.
  for (const s of [1, -1]) kit.quad(...(s > 0 ? [[h + 0.52, b - 9, eave - 0.12], [h + 0.52, b + 0.42, eave - 0.12], [0, b + 0.42, m.top + 0.13], [0, b - 9, m.top + 0.13]] : [[-h - 0.52, b + 0.42, eave - 0.12], [-h - 0.52, b - 9, eave - 0.12], [0, b - 9, m.top + 0.13], [0, b + 0.42, m.top + 0.13]]), "tinroof/iron");
  const [front, right, back, left] = m.path;
  lights(kit, left, front, eave - 1.6, [1.6, 4.6, 10, 12.6, 18.5, 24, 30, 36, 58, 66], { wide: 0.95, high: 0.75 });
  lights(kit, left, front, 1, [1.8, 14, 27], { wide: 1, high: 1 });
  lights(kit, right, back, eave - 1.6, [2.5, 66, 70]);
  gap(kit, front, right, h, { from: floor, wide: 5.2, high: 2.3 });
  // Logs come up the slide, boards leave at the other end on a floor of the same height.
  logway(kit, [0, b - 1], [0, 1], { long: 19, wide: 3, top: floor + 0.7, end: -4.3 });
  bents(kit, 0, b, b + 15, floor + 0.7, -3.5, -6);
  // Machine shop below, filing room above, and the smith behind it.
  const shop = hall(kit, { at: [h + 9.3, b - 14], size: [18.6, 11.6], high: 5, rise: 2.5, along: "u", facade: { ...f, first: 2.7 }, skip: ["left"], over: 0.4 });
  lights(kit, shop.path[2], shop.path[3], 1, [2.5, 6, 11, 14.5], { wide: 1, high: 1 });
  lights(kit, shop.path[0], shop.path[1], 3.4, [2, 6, 10, 14], { wide: 1.1, high: 1 });
  lights(kit, shop.path[1], shop.path[2], 3.4, [2.5, 7.8], { wide: 1.1, high: 1 });
  gap(kit, shop.path[2], shop.path[3], 8.6, { wide: 2.4, high: 2.3 });
  // Boilers and engine in a house of iron, the water tank beside it.
  const boil = hall(kit, { at: [h + 5, -0.2], size: [10, 19.6], high: 4.9, rise: 2.4, facade: { ...f, on: "corrugated", paint: "tin", trim: "tin", storeys: 1, first: 5 }, skin: "tarroof/tin", trim: "tin", over: 0.3 });
  gap(kit, boil.path[1], boil.path[2], 5, { from: 0, wide: 3, high: 2.7, trim: "tin" });
  lights(kit, boil.path[1], boil.path[2], 2.6, [9.5, 13, 16.5], { wide: 1.1, high: 1.1 });
  pipe(kit, [9.1, -2.8], 4.5, 25.9, { wide: 1.45, guys: 11, low: 6.5 });
  tank(kit, [h + 12.4, -4.6], { base: 4.4, wide: 4.2, high: 2.6, foot: kit.ground(h + 12.4, -4.6) - 0.3 });
  // Dynamo and lath mill.
  const lath = hall(kit, { at: [h + 3.6, -22.8], size: [7.2, 20.8], high: 5.9, rise: 1.7, facade: { ...f, storeys: 1, first: 5.9 }, skip: ["left"] });
  lights(kit, lath.path[1], lath.path[2], 3.9, [2, 6, 10, 14, 18], { wide: 1.1, high: 1 });
  // The open side of the trimmers.
  kit.plane([[-h - 6.9, -28, 5], [-h, -28, 6.15], [-h, -9, 6.15], [-h - 6.9, -9, 5]], "roof/shingle");
  kit.plane([[-h - 6.9, -9, 4.9], [-h, -9, 6.05], [-h, -28, 6.05], [-h - 6.9, -28, 4.9]], "deck/weathered");
  for (let v = -28; v <= -9; v += 4.75) kit.post([-h - 6.7, v], Math.min(-0.2, kit.ground(-h - 6.7, v) - 0.3), 4.95, 0.28, "timber/weathered");
  barrels(kit, -b + 6, b - 12, m.top, { every: 9 });
  // The yard: three blocks of lumber fifteen and eighteen feet high, with a drive between them.
  const high = [4.6, 5.5, 5.5];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 8; j++) for (const k of [0, 1]) {
    const u = -25.2 - i * 20 - k * 6.4, v = 27.5 + i * 2.5 - j * 6.3, z = high[i] - kit.rand() * 1.6;
    if (kit.chance(0.12) || kit.ground(u, v) > 0.8) continue;
    lumber(kit, [u, v], { long: 5.2, wide: 4.6, high: z });
    kit.solid(u - 2.6, v - 2.3, u + 2.6, v + 2.3);
  }
});

register("stimson-north", (kit, record, plan) => {
  // The boards were painted, and darker below the saw floor at the bay.
  const { w, d } = plan.q, h = w / 2, b = d / 2, dark = boards(kit), f = boards(kit, { paint: "grey" }), pale = { ...f, paint: "canvas" }, eave = 7.5, rise = 1.4, floor = 3.5;
  const m = hall(kit, { size: [w, d], high: eave, rise, facade: pale, skip: ["back"], over: 0.7, trim: "weathered" });
  mouth(kit, w, b, { floor, eave, rise, skin: dark });
  const [front, right, back, left] = m.path;
  lights(kit, left, front, eave - 2.1, [2.6, 7, 11, 15, 19.4], { wide: 1.2, high: 0.75 });
  lights(kit, left, front, eave - 1.2, [24.5, 31, 58, 64], { wide: 1.1, high: 0.75 });
  lights(kit, left, front, 1, [3.6, 9], { wide: 1, high: 0.9 });
  lights(kit, right, back, eave - 2.1, [3, 9, 15, 21, 27, 33, 39, 45, 51, 57, 63, 69], { wide: 1.2, high: 0.75 });
  gap(kit, front, right, h, { from: floor, wide: 6, high: 2.7 });
  // A line of battens where the two rows of boards meet.
  kit.fine(() => { const p = kit.onWall(left, front, 0); kit.bar(p, 0, d, 3.55, 3.75, 0.05, "plain/weathered"); });
  logway(kit, [-1.2, b - 1], [0, 1], { long: 21, wide: 3, top: floor + 0.5, end: -4.3 });
  bents(kit, -1.2, b, b + 16, floor + 0.5, -3.5, -6);
  // Boilers, engine and the lower of the two chimneys.
  const boil = hall(kit, { at: [-h - 8.2, 13.9], size: [15.6, 12.2], high: 5, rise: 2, along: "u", facade: { ...dark, storeys: 1, first: 5 }, skip: ["right"] });
  gap(kit, boil.path[3], boil.path[0], 6, { wide: 3.2, high: 2.8 });
  lights(kit, boil.path[2], boil.path[3], 2.4, [3, 7, 11], { wide: 1.1, high: 1 });
  pipe(kit, [-15.1, 15.9], 5, 21.9, { wide: 1.55, guys: 9, low: 5 });
  tank(kit, [-h - 9.5, 5.6], { base: 4.6, wide: 3.6, high: 2.4, foot: kit.ground(-h - 9.5, 5.6) - 0.3 });
  // The shingle mill across the south side, with the filing room on its yard side.
  const mill = hall(kit, { at: [-h - 12.7, -5.1], size: [25, 17], high: 6.6, rise: 2.7, along: "u", facade: { ...f, first: 3.4 }, skip: ["right"], over: 0.5 });
  for (const z of [1, 4.4]) {
    lights(kit, mill.path[3], mill.path[0], z, [2, 5.6, 10.4, 14], { wide: 1.3, high: 1.1 });
    lights(kit, mill.path[2], mill.path[3], z, [3, 8, 13, 18], { wide: 1.3, high: 1.1 });
    lights(kit, mill.path[0], mill.path[1], z, [2, 7, 12], { wide: 1.3, high: 1.1 });
  }
  const a = [-h - 24, -13.6], c = [-h - 9, -13.6];
  kit.wall([a[0], a[1] - 2.6], [c[0], c[1] - 2.6], 3.2, { ...f, storeys: 1, first: 3.2 });
  kit.plane([[a[0] - 0.3, a[1] - 3, 3.1], [c[0] + 0.3, c[1] - 3, 3.1], [c[0] + 0.3, c[1], 4.1], [a[0] - 0.3, a[1], 4.1]], "roof/shingle");
  for (const [p, q, top] of [[[a[0], a[1]], [a[0], a[1] - 2.6], [[2.6, 3.2], [0, 4.1]]], [[c[0], c[1] - 2.6], [c[0], c[1]], [[2.6, 4.1], [0, 3.2]]]]) kit.wall(p, q, 3.2, { ...f, storeys: 1, first: 3.2 }, { top });
  // To the south mill: a walk on a trestle, and dust for the fires in a chute.
  kit.trestle([[-h, 27.4, floor], [-18.6, 26.9, floor], [-54.4, 32.4, floor]], { wide: 1.5, every: 5, rails: true });
  chute(kit, [-h, 22.7, floor + 0.4], [-61, 22.5, floor + 1.2], { wide: 1.2, high: 1.2 });
  barrels(kit, -b + 6, b - 6, m.top, { every: 9 });
});

register("stimson-burner", (kit) => {
  // Iron outside, brick within, a crown of wire, and the hood that shows over the roofs. The sixty
  // feet of the map reach to the top of the hood, which is where the photograph has it.
  const foot = kit.ground(0, 0) - 0.5, girth = (z) => 5.5 - z * 0.035;
  kit.lathe([0, 0], [[5.5, foot], [5.5, 0], [5.2, 8.6], [3.4, 10.4], [3.4, 10.9], [3, 10.9], [3, 10]], { sides: 24, skin: "plain/iron" });
  kit.lathe([0, 0], [[4.3, 15.3], [2.25, 18.2], [0, 18.4]], { sides: 18, skin: "plain/iron" });
  kit.lathe([0, 0], [[0.01, 15.25], [4.25, 15.2], [4.3, 15.3]], { sides: 18, skin: "plain/black" });
  for (let i = 0; i < 9; i++) {
    const t = (i * 2 * Math.PI) / 9, [c, s] = [Math.cos(t), Math.sin(t)];
    kit.beam([c * 3.3, s * 3.3, 10.7], [c * 3.6, s * 3.6, 15.5], 0.14, 0.14, "plain/iron", { ends: false });
  }
  kit.fine(() => {
    for (let z = 1.4; z < 8.4; z += 1.4) kit.lathe([0, 0], [[girth(z) - 0.02, z], [girth(z) + 0.07, z + 0.03], [girth(z) + 0.07, z + 0.13], [girth(z) - 0.02, z + 0.16]], { sides: 24, skin: "plain/iron" });
    for (let z = 11.2; z < 15.3; z += 0.45) for (let i = 0; i < 18; i++) {
      const p = (k) => { const t = (k * 2 * Math.PI) / 18, r = 3.32 + (z - 10.9) * 0.055; return [r * Math.cos(t), r * Math.sin(t), z]; };
      kit.beam(p(i), p(i + 1), 0.03, 0.03, "plain/iron", { ends: false });
    }
    for (const t of [0.6, 2.7, 4.8]) kit.quad(...[[-0.12, 0.1], [0.12, 0.1], [0.12, 1.6], [-0.12, 1.6]].map(([o, z]) => [5.53 * Math.cos(t + o), 5.53 * Math.sin(t + o), z]), "plain/black", { both: true });
  });
  // Bark and slabs from the lath mill and from the shingle mill.
  chute(kit, [-15.2, 0.6, 1.6], [-4.8, 0.2, 7.2], { wide: 1.6, high: 1.7, every: 5 });
  chute(kit, [15.2, 1.4, 1.6], [4.8, 0.4, 7.2], { wide: 1.6, high: 1.7, every: 5 });
});

// A tapering tower of brick on piles over the water, with a cage of wire netting on its top.
function brickBurner(kit, r, { way, long, rise = 6 }) {
  const low = kit.ground(0, 0) - 0.6, high = 11;
  kit.lathe([0, 0], [[r, 0], [r, 0.6], [r * 0.93, 0.7], [r * 0.8, high - 0.5], [r * 0.86, high - 0.4], [r * 0.86, high], [r * 0.7, high], [r * 0.7, high - 1]], { sides: 18, skin: "brick/brick" });
  kit.cylinder([0, 0], low, 0, r + 0.7, r + 0.7, { sides: 14, skin: "timber/pile" });
  const cage = r * 0.8;
  for (let i = 0; i < 6; i++) {
    const t = (i * Math.PI) / 3, [c, s] = [Math.cos(t) * cage, Math.sin(t) * cage];
    kit.beam([c, s, high - 0.2], [c, s, high + 2.4], 0.09, 0.09, "plain/iron", { ends: false });
    kit.beam([c, s, high + 2.4], [0, 0, high + 3.2], 0.07, 0.07, "plain/iron", { ends: false });
  }
  kit.fine(() => {
    for (const z of [2.6, 5, 7.4]) kit.lathe([0, 0], [[r * (0.95 - z * 0.013), z], [r * (0.965 - z * 0.013), z + 0.02], [r * (0.965 - z * 0.013), z + 0.14], [r * (0.95 - z * 0.013), z + 0.16]], { sides: 18, skin: "plain/iron" });
    for (let z = high + 0.2; z < high + 2.5; z += 0.4) for (let i = 0; i < 12; i++) {
      const p = (k) => [cage * Math.cos((k * Math.PI) / 6), cage * Math.sin((k * Math.PI) / 6), z];
      kit.beam(p(i), p(i + 1), 0.03, 0.03, "plain/iron", { ends: false });
    }
  });
  const [x, y] = way;
  chute(kit, [x * long, y * long, 1.2], [x * r * 0.75, y * r * 0.75, 1.2 + rise], { wide: 1.4, high: 1.4, every: 6 });
}
register("cedar-burner", (kit) => brickBurner(kit, 3.3, { way: [0, -1], long: 63 }));
register("west-coast-burner", (kit) => brickBurner(kit, 3.8, { way: [0, -1], long: 82, rise: 6.5 }));

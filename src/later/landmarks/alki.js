// Alki Point, from the first cabin of 1851 to the hotel of logs of 1901.
//
// Nobody drew the cabins. Arthur Denny tells that Low's had walls of logs and no roof when the
// party landed on 13 November 1851, and that the houses of Bell and Boren were of split cedar.
// "hanson-olson" is the house that David Maynard built in 1858 and that still stands. Its front is
// measured on the photograph that Paul Dorpat printed in 2020, with the people before the wall as a
// scale. How deep it was, and its other sides, are guesses. The tent on its piles stands before it in
// a picture of about 1900. The Stockade Hotel is measured on a
// photograph of about 1905. docs/research/alki.md has the sources.
import { barrel, chimney, door, fit, logFrame, pane, shakes, walls, wood } from "./first-cabins.js";
import { register } from "./index.js";

const pole = "timber/weathered", raw = "boards/tan", grey = "boards/weathered", dark = "plain/black", white = "plain/white";

// The cabin as David Denny and Lee Terry had it when the ship came: walls, and nothing over them.
register("cabin-begun", (kit, record, { q: { w, d } }) => {
  const high = 2.35, u = w / 2, v = d / 2, skin = kit.facade({ on: "log", paint: "tan", trim: "tan", bays: 0, foot: "boards", lit: 0 });
  const c = [[-u, -v], [u, -v], [u, v], [-u, v]], way = 0.5;
  c.forEach((a, i) => {
    const b = c[(i + 1) % 4], sides = i ? [[a, b, 0]] : [[a, [-way, -v], 0], [[way, -v], b, 0]];
    for (const [p, q] of sides) kit.wall(p, q, high, skin), kit.wall(q, p, high, skin);
  });
  kit.wall([-way, -v], [way, -v], high - 1.85, skin, { from: 1.85 }), kit.wall([way, -v], [-way, -v], high - 1.85, skin, { from: 1.85 });
  for (const [a, b] of [[c[0], [-way, -v]], [[way, -v], c[1]], [c[1], c[2]], [c[2], c[3]], [c[3], c[0]]]) kit.solid(Math.min(a[0], b[0]) - 0.12, Math.min(a[1], b[1]) - 0.12, Math.max(a[0], b[0]) + 0.12, Math.max(a[1], b[1]) + 0.12);
  // The top logs show from above, and the ends cross at the corners.
  for (const s of [-1, 1]) kit.beam([s * u, -v - 0.35, high], [s * u, v + 0.35, high], 0.26, 0.24, "timber/plank"), kit.beam([-u - 0.35, s * v, high - 0.12], [u + 0.35, s * v, high - 0.12], 0.26, 0.24, "timber/plank");
  // One pair of rafters is up, poles with the bark on.
  for (const s of [-1, 1]) kit.beam([s * u, v, high], [0, v, high + w * 0.27], 0.12, 0.12, pole);
  kit.fine(() => {
    for (const [x, y] of c) for (let z = 0; z < high - 0.1; z += 0.29) {
      const s = Math.sign(x), t = Math.sign(y);
      kit.beam([x, y - t * 0.1, z + 0.14], [x + s * 0.32, y - t * 0.1, z + 0.14], 0.22, 0.22, "timber/plank"), kit.beam([x - s * 0.1, y, z + 0.28], [x - s * 0.1, y + t * 0.32, z + 0.28], 0.22, 0.22, "timber/plank");
    }
    // Logs that wait their turn, skids to roll them up, chips and split shakes.
    for (let i = 0; i < 6; i++) { const y = v + 1.4 + 0.42 * (i % 4), g = kit.ground(0, y) + 0.17 + (i > 3 ? 0.32 : 0); kit.beam([-u * 0.9, y, g], [u * 0.95, y + 0.05, g], 0.3, 0.3, pole); }
    for (const x of [-u * 0.5, u * 0.5]) kit.beam([x, v + 0.12, high], [x, v + 2.2, kit.ground(x, v + 2.2)], 0.15, 0.15, pole);
    for (let i = 0; i < 34; i++) { const x = u + kit.between(0.5, 2.6), y = kit.between(-v, v), a = kit.between(0, 3.1), g = kit.ground(x, y) + 0.03; kit.beam([x, y, g], [x + 0.3 * Math.cos(a), y + 0.3 * Math.sin(a), g + 0.02], 0.1, 0.03, "plain/tan"); }
    for (let k = 0; k < 9; k++) { const g = kit.ground(-u - 1.2, 0) + 0.03 + 0.035 * k; kit.box([-u - 1.8, -0.5, g], [-u - 0.6, 0.45, g + 0.03], "shingles/grey"); }
  });
});

// "Houses of split cedar", quite fancy but not so strong as those of logs, by Arthur Denny.
register("split-cedar-house", (kit, record, { q: { w, d } }) => {
  const high = 2.3, rise = w * 0.32, side = kit.chance(0.5) ? 1 : -1;
  const c = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], skin = kit.facade({ on: "boards", paint: "tan", trim: "tan", bays: 0, foot: "boards", lit: 0 });
  c.forEach((a, i) => kit.wall(a, c[(i + 1) % 4], high, skin, { gable: i % 2 ? 0 : rise }));
  shakes(kit, w, d, high, rise), chimney(kit, [0, d / 2], [0, 1], high + rise + 0.5);
  const front = kit.onWall(c[0], c[1]), flank = side > 0 ? kit.onWall(c[1], c[2]) : kit.onWall(c[3], c[0]);
  door(kit, front, w / 2 + side * w * 0.16, 1.85, 0.07), pane(kit, front, w / 2 - side * w * 0.24, 1.05, 0.55, 0.5, { out: 0.07 }), pane(kit, flank, d * 0.5, 1.05, 0.55, 0.5, { out: 0.07 });
  kit.fine(() => {
    // Boards rived with a froe have no two edges alike.
    c.forEach((a, i) => { const b = c[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b); for (let x = 0.2; x < l; x += kit.between(0.24, 0.4)) kit.bar(p, x, x + 0.05, 0, high - 0.02, 0.025, kit.chance(0.4) ? "plain/plank" : "plain/tan", { ends: false }); });
    wood(kit, -side * (w / 2 + 0.9) - 0.5, -side * (w / 2 + 0.9) + 0.5, d * 0.15);
  });
});

// A store of logs like Maynard's, with the words of its own record over the door.
register("log-store", (kit, record, { q: { w, d } }) => {
  const high = 2.6, rise = w * 0.29;
  const light = (x, y, wide = 0.6) => ({ x, y, w: wide, h: wide });
  const holes = [[{ x: w / 2, y: 0, w: 0.95, h: 1.9, door: true }, light(w * 0.19, 0.95), light(w * 0.81, 0.95)], [light(d * 0.6, 1.05, 0.55)], [], []];
  walls(kit, w, d, high, rise, holes), shakes(kit, w, d, high, rise), chimney(kit, [0, d / 2], [0, 1], high + rise + 0.5);
  const front = kit.onWall([-w / 2, -d / 2], [w / 2, -d / 2]);
  fit(kit, logFrame(kit, w, d, high, rise, holes), 0.13);
  kit.fine(() => {
    if (record.sign) { kit.bar(front, w * 0.1, w * 0.9, 2.08, 2.44, 0.15, raw); kit.letters(record.sign, [-w * 0.37, -d / 2 - 0.17], [w * 0.37, -d / 2 - 0.17], 2.15, 0.22, { ink: "black", board: "tan" }); }
    for (let i = 0; i < 4; i++) barrel(kit, [w / 2 + 0.55 + 0.6 * (i % 2), -d / 2 + 0.5 + 0.62 * Math.floor(i / 2)]);
    barrel(kit, [-w * 0.38, -d / 2 - 0.45]), wood(kit, -w / 2 - 1.4, -w / 2 - 0.5, d * 0.2);
  });
});

// A house or a store of the town of 1853, of boards set on end, without paint. The door is on the
// side to the beach. How they looked is a guess, for the survey has only their blocks.
register("town-of-boards", (kit, record, { q: { w, d } }) => {
  const flat = { out: 0.07 }, long = w > d, high = 2.7, span = Math.min(w, d), rise = span * 0.36, u = w / 2, v = d / 2, paint = record.paint ?? "tan";
  const c = [[-u, -v], [u, -v], [u, v], [-u, v]], skin = kit.facade({ on: "boards", paint, trim: "tan", bays: 0, foot: "boards", lit: 0 });
  c.forEach((a, i) => kit.wall(a, c[(i + 1) % 4], high, skin, { gable: (i % 2 === 1) === long ? rise : 0 }));
  kit.gable([-u, -v, u, v], high, rise, { along: long ? "u" : "v", over: 0.3, skin: "shingles/grey", trim: "weathered", deep: 0.08 });
  const on = c.map((a, i) => kit.onWall(a, c[(i + 1) % 4])), n = Math.max(1, Math.round(w / 5.5)), way = Math.floor(n / 2);
  // Doors and panes along the front, panes along the other sides.
  for (let i = 0; i < n; i++) { const x = ((i + 0.5) * w) / n; if (i === way || (n > 2 && i === 0)) door(kit, on[0], x, 1.95, 0.07), n < 3 && pane(kit, on[0], x + w * 0.29, 1, 0.65, 0.85, flat), n < 3 && pane(kit, on[0], x - w * 0.29, 1, 0.65, 0.85, flat); else pane(kit, on[0], x, 1, 0.65, 0.85, flat); }
  for (const s of [1, 3]) { const m = Math.max(1, Math.round(d / 4)); for (let i = 0; i < m; i++) pane(kit, on[s], ((i + 0.5) * d) / m, 1, 0.65, 0.85, flat); }
  pane(kit, on[2], w * 0.3, 1, 0.65, 0.85, flat), door(kit, on[2], w * 0.68, 1.9, 0.07);
  // An iron pipe through the roof.
  const at = long ? [u * 0.55, 0.5] : [0.5, v * 0.45];
  kit.cylinder(at, high, high + rise + 0.9, 0.09, 0.09, { sides: 8, skin: "plain/iron" });
  kit.fine(() => {
    c.forEach((a, i) => { const b = c[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let x = 0.3; x < l; x += 0.31) kit.bar(on[i], x, x + 0.05, 0, high - 0.02, 0.022, "plain/" + (kit.chance(0.3) ? "plank" : paint), { ends: false }); });
    wood(kit, -u - 1.4, -u - 0.5, v * 0.2), barrel(kit, [u + 0.5, -v + 0.6]);
  });
});

// The mill of Renton and Terry: an open shed over the saw, and the boiler under a lean-to beside it.
register("alki-mill", (kit, record, { q: { w, d } }) => {
  const u = w / 2, v = d / 2, high = 3.4, rise = w * 0.26, n = Math.max(3, Math.round(d / 4));
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const y = -v + (i * d) / n; kit.post([s * u, y], kit.ground(s * u, y) - 0.3, high, 0.26, pole); }
  for (const s of [-1, 1]) kit.beam([s * u, -v - 0.2, high], [s * u, v + 0.2, high], 0.24, 0.24, pole);
  kit.gable([-u, -v, u, v], high + 0.1, rise, { along: "v", over: 0.6, skin: "shingles/grey", trim: "weathered", deep: 0.1 });
  kit.box([-u, -v, -0.2], [u, v, 0], "deck/plank", { under: true });
  // The boiler house, and a stack of sheet iron with its guys.
  const l = u, r = u + 4.4, b = v * 0.75, f = -v * 0.15;
  const skin = kit.facade({ on: "boards", paint: "tan", trim: "tan", bays: 0, foot: "boards", lit: 0 });
  kit.wall([l, f], [r, f], 2.4, skin, { top: [[r - l, 2.4], [0, 3.1]] }), kit.wall([r, f], [r, b], 2.4, skin), kit.wall([r, b], [l, b], 2.4, skin, { top: [[r - l, 3.1], [0, 2.4]] });
  kit.lean([l, f, r, b], 2.4, 3.1, { up: "left", over: 0.35, skin: "shingles/grey", trim: "weathered" });
  kit.solid(l, f, r, b);
  const at = [r - 1.3, (f + b) / 2];
  kit.stack(at, 2.2, 12.5, { wide: 0.62, skin: "iron" }), kit.smoke(at[0], at[1], 12.7, 0.9);
  // The log on its carriage, the saw and the way for the boards.
  kit.beam([-0.9, -v * 0.8, 0.95], [-0.9, v * 0.3, 0.95], 0.85, 0.8, pole), kit.solid(-1.4, -v * 0.8, -0.4, v * 0.3);
  kit.fine(() => {
    for (const x of [-1.35, -0.45]) kit.beam([x, -v, 0.1], [x, v, 0.1], 0.1, 0.14, "plain/iron");
    kit.box([-1.5, -v * 0.8, 0.2], [-0.3, v * 0.3, 0.5], "timber/plank");
    kit.at({ at: [-0.32, v * 0.36], z: 1 }, () => { for (const s of [0, 1]) kit.plane(Array.from({ length: 20 }, (_, i) => { const a = (s ? -1 : 1) * (i / 20) * 2 * Math.PI; return [0.01 * s, 0.75 * Math.cos(a), 0.75 * Math.sin(a)]; }), "tinroof/iron"); });
    kit.box([-0.7, v * 0.3, 0.2], [0.05, v * 0.42, 0.75], "timber/plank");
    for (const s of [[1, 1], [1, -1], [-1, 0]]) kit.beam([at[0], at[1], 10], [at[0] + s[0] * 5, at[1] + s[1] * 5, kit.ground(at[0] + s[0] * 5, at[1] + s[1] * 5)], 0.03, 0.03, "plain/iron");
    for (let k = 0; k < 8; k++) for (let i = 0; i < 6; i++) { const g = kit.ground(-u - 2.4, -v * 0.3) + 0.12 + k * 0.09; kit.beam([-u - 3.2 + i * 0.32, -v * 0.6, g], [-u - 3.2 + i * 0.32, v * 0.25, g], 0.28, 0.06, kit.chance(0.3) ? "timber/plank" : "plain/tan"); }
  });
  // The logs wait before it.
  for (let i = 0; i < 7; i++) { const x = -u + 0.6 + (i % 5) * 1.25, y = -v - 1.2, g = kit.ground(x, y - 4) + 0.35 + (i > 4 ? 0.65 : 0); kit.beam([x + (i > 4 ? 0.6 : 0), y, g], [x + (i > 4 ? 0.7 : 0.1), y - 8, g], 0.72, 0.68, pole); }
});

// The front of the Maynard house by the photograph: where the line of the roof bends, from the left corner.
const LINE = [[0, 2.65], [1.55, 3.9], [4.35, 7.25], [7.25, 4.7], [11.7, 2.45]], FRONT = 11.7;
register("hanson-olson", (kit, record, { q: { w, d } }) => {
  const k = w / FRONT, u = w / 2, v = d / 2, line = LINE.map(([x, z]) => [x * k, z]), paint = record.paint ?? "white";
  const skin = kit.facade({ on: "clapboard", paint, trim: "white", bays: 0, corners: true, foot: "boards", lit: 0.3 });
  const c = [[-u, -v], [u, -v], [u, v], [-u, v]], front = kit.onWall(c[0], c[1]), back = kit.onWall(c[2], c[3]), right = kit.onWall(c[1], c[2]), left = kit.onWall(c[3], c[0]);
  kit.wall(c[0], c[1], 3, skin, { top: line.toReversed() }), kit.wall(c[2], c[3], 3, skin, { top: line.map(([x, z]) => [w - x, z]) });
  kit.wall(c[1], c[2], line[4][1], skin), kit.wall(c[3], c[0], line[0][1], skin);
  // The roof runs over the walls, steep above and flat below on both sides.
  const over = 0.45, out = line.map(([x, z]) => [x - u, z]);
  const less = (a, b, e) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] - ((b[0] - a[0]) / l) * e, a[1] - ((b[1] - a[1]) / l) * e]; };
  const edge = [less(out[0], out[1], 0.4), out[1], out[2], out[3], less(out[4], out[3], 0.4)], f = -v - over, b = v + over;
  for (let i = 0; i < 4; i++) {
    const [p, q] = [edge[i], edge[i + 1]], t = 0.12;
    kit.plane(i < 2 ? [[p[0], b, p[1] + t], [p[0], f, p[1] + t], [q[0], f, q[1] + t], [q[0], b, q[1] + t]] : [[q[0], f, q[1] + t], [q[0], b, q[1] + t], [p[0], b, p[1] + t], [p[0], f, p[1] + t]], "roof/shingle");
    kit.plane(i < 2 ? [[p[0], f, p[1]], [p[0], b, p[1]], [q[0], b, q[1]], [q[0], f, q[1]]] : [[q[0], b, q[1]], [q[0], f, q[1]], [p[0], f, p[1]], [p[0], b, p[1]]], "plain/" + paint);
    // The boards along the gables, with their row of keyholes.
    for (const y of [f, b]) kit.beam([p[0], y, p[1] - 0.02], [q[0], y, q[1] - 0.02], 0.05, 0.27, white);
  }
  for (const [x, z] of [edge[0], edge[4]]) kit.beam([x, f, z], [x, b, z], 0.05, 0.2, white);
  kit.fine(() => {
    for (let i = 0; i < 4; i++) {
      const [p, q] = [edge[i], edge[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 0.3), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], y = f - 0.03;
      for (let j = 0; j < n; j++) {
        const m = ((j + 0.5) * l) / n, at = (a, o) => [p[0] + e[0] * a + e[1] * o, y, p[1] + e[1] * a - e[0] * o];
        // A tongue with a round end hangs between two holes.
        kit.plane([at(m - 0.045, 0.1), at(m - 0.045, 0.2), at(m - 0.1, 0.27), at(m - 0.07, 0.36), at(m + 0.07, 0.36), at(m + 0.1, 0.27), at(m + 0.045, 0.2), at(m + 0.045, 0.1)], white);
      }
    }
  });
  const sash = (p, x, y, wide, high, across = 3) => {
    kit.bar(p, x - wide / 2 - 0.13, x + wide / 2 + 0.13, y - 0.08, y + high + 0.15, 0.04, white);
    kit.bar(p, x - wide / 2, x + wide / 2, y, y + high, 0.08, "glass/black");
    kit.fine(() => {
      kit.bar(p, x - wide / 2 - 0.2, x + wide / 2 + 0.2, y + high + 0.15, y + high + 0.21, 0.13, white), kit.bar(p, x - wide / 2 - 0.17, x + wide / 2 + 0.17, y - 0.13, y - 0.08, 0.13, white);
      for (let i = 1; i < across; i++) kit.bar(p, x - wide / 2 + (i * wide) / across - 0.012, x - wide / 2 + (i * wide) / across + 0.012, y, y + high, 0.095, white);
      for (const [t, o] of [[0.25, 0.012], [0.5, 0.03], [0.75, 0.012]]) kit.bar(p, x - wide / 2, x + wide / 2, y + high * t - o, y + high * t + o, 0.098, white);
    });
  };
  sash(front, 1.47 * k, 1.1, 0.62, 1.12), sash(front, 3.67 * k, 1.12, 0.8, 1.6), sash(front, 5.13 * k, 1.12, 0.8, 1.6), sash(front, 9.55 * k, 1, 0.95, 1.5);
  sash(front, 3.6 * k, 4, 0.62, 1.32), sash(front, 5.2 * k, 4, 0.62, 1.32);
  for (const x of [0.28, 0.7]) sash(right, d * x, 0.95, 0.7, 1.15), sash(left, d * x, 1, 0.7, 1.2);
  sash(back, w * 0.63, 4, 0.62, 1.32), sash(back, w * 0.25, 1, 0.8, 1.5), sash(back, w * 0.75, 1, 0.8, 1.5);
  const x = 6.65 * k;
  kit.bar(front, x - 0.62, x + 0.62, 0, 2.95, 0.05, white), kit.bar(front, x - 0.44, x + 0.44, 0.03, 2.3, 0.07, "plain/grey"), kit.bar(front, x - 0.44, x + 0.44, 2.42, 2.76, 0.06, "glass/black");
  kit.fine(() => {
    for (const s of [-0.21, 0.21]) for (const [y, h] of [[0.2, 0.75], [1.12, 1]]) kit.bar(front, x + s - 0.14, x + s + 0.14, y, y + h, 0.085, "plain/weathered");
    kit.bar(front, x - 0.7, x + 0.7, 2.95, 3.02, 0.12, white);
    // A rose or a currant by the step.
    for (let i = 0; i < 16; i++) { const a = [x - u - 2.2 + kit.between(-0.45, 0.45), -v - 0.45 + kit.between(-0.2, 0.2)], g = kit.ground(...a); kit.beam([...a, g], [a[0] + kit.between(-0.25, 0.25), a[1] + kit.between(-0.15, 0.15), g + kit.between(0.45, 0.8)], 0.07, 0.07, "plain/bottle"); }
  });
  kit.box([x - u - 0.8, -v - 0.9, -0.08], [x - u + 0.8, -v, -0.02], "deck/plank", { under: true }), kit.steps([x - u, -v - 0.9], [0, -1], { wide: 1.5, top: -0.02 });
  kit.chimney([LINE[2][0] * k - u + 0.35, v * 0.25], 6.4, 8.35, { wide: 0.62, deep: 0.62, skin: "brick/darkbrick" });
  // The shed at the back of the right side, of upright boards, with the chimney of the kitchen.
  const l = u, r = u + 2.1, s0 = v * 0.1, board = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, foot: "boards", lit: 0 });
  kit.wall([l, s0], [r, s0], 1.95, board, { top: [[r - l, 1.95], [0, 2.35]] }), kit.wall([r, s0], [r, v], 1.95, board), kit.wall([r, v], [l, v], 1.95, board, { top: [[r - l, 2.35], [0, 1.95]] });
  kit.lean([l, s0, r, v], 1.95, 2.35, { up: "left", over: 0.25, skin: "roof/shingle", trim: "weathered" }), kit.solid(l, s0, r, v);
  kit.chimney([u + 0.35, v * 0.55], 0, 5.2, { wide: 0.55, deep: 0.55, skin: "brick/darkbrick" });
});

// The barn behind the house, of which the photograph shows the roof and its cupola with louvres.
register("alki-barn", (kit, record, { q: { w, d } }) => {
  const u = w / 2, v = d / 2, high = 3.9, rise = w * 0.42, skin = kit.facade({ on: "boards", paint: record.paint ?? "weathered", trim: "weathered", bays: 0, foot: "boards", lit: 0 });
  const c = [[-u, -v], [u, -v], [u, v], [-u, v]], front = kit.onWall(c[0], c[1]);
  c.forEach((a, i) => kit.wall(a, c[(i + 1) % 4], high, skin, { gable: i % 2 ? 0 : rise }));
  kit.gable([-u, -v, u, v], high, rise, { along: "v", over: 0.4, skin: "roof/shingle", trim: "weathered" });
  kit.bar(front, u - 1.5, u + 1.5, 0, 3, 0.06, "boards/tan"), kit.bar(front, u - 0.6, u + 0.6, high + 0.2, high + 1.5, 0.06, dark);
  const top = high + rise, a = 0.65;
  kit.box([-a, -a, top - 0.7], [a, a, top + 1.1], "boards/weathered"), kit.pyramid([0, 0], 2 * a + 0.5, top + 1.1, 0.95, { skin: "roof/shingle" });
  kit.fine(() => {
    for (const [p, q] of [[[-a, -a], [a, -a]], [[a, -a], [a, a]], [[a, a], [-a, a]], [[-a, a], [-a, -a]]]) { const f = kit.onWall(p, q); for (let z = top + 0.12; z < top + 1; z += 0.14) kit.bar(f, 0.15, 2 * a - 0.15, z, z + 0.05, 0.05, "plain/grey"); }
    for (const s of [-1.5, 0, 1.5]) kit.bar(front, u + s - 0.05, u + s + 0.05, 0, 3, 0.09, pole);
    kit.beam([-1.7, -v - 0.1, 3.08], [1.7, -v - 0.1, 3.08], 0.1, 0.12, pole);
  });
});

// Tents on a platform of planks over the beach, with its stair, as before the house about 1900.
register("beach-tent", (kit, record, { q: { w, d } }) => {
  const u = w / 2, v = d / 2, sheet = (...q) => (kit.plane(q, "plain/canvas"), kit.plane(q.toReversed(), "plain/canvas")), low = 1.05, eave = 1.6;
  kit.box([-u, -v, -0.16], [u, v, 0], "deck/plank", { under: true });
  const n = Math.max(1, Math.round(w / 3.2));
  for (let i = 0; i <= n; i++) for (const y of [-v + 0.25, v - 0.25]) { const x = -u + 0.25 + (i * (w - 0.5)) / n; kit.post([x, y], kit.ground(x, y) - 0.6, -0.1, 0.32, "timber/plank"); }
  // Boards to the height of a table along the water, then the canvas.
  const boards = kit.facade({ on: "boards", paint: "tan", trim: "tan", bays: 0, lit: 0 });
  for (const [a, b] of [[[-u + 1.3, -v + 0.1], [u, -v + 0.1]], [[u, -v + 0.1], [u, v]], [[u, v], [-u, v]], [[-u, v], [-u, -v + 1.4]]]) kit.wall(a, b, low, boards, { foot: 0 }), kit.wall(b, a, low, boards, { foot: 0 });
  const tent = (x0, x1, y0, y1, up) => {
    const m = (x0 + x1) / 2, r = eave + up;
    sheet([x0, y0, eave], [m, y0, r], [m, y1, r], [x0, y1, eave]), sheet([m, y0, r], [x1, y0, eave], [x1, y1, eave], [m, y1, r]);
    sheet([x0, y1, 0], [x1, y1, 0], [x1, y1, eave], [m, y1, r], [x0, y1, eave]);
    for (const x of [x0, x1]) sheet([x, y0, low - 0.1], [x, y1, low - 0.1], [x, y1, eave], [x, y0, eave]);
    // Half of the front hangs, the other is tied back.
    sheet([x0, y0, 0.1], [m - 0.25, y0, 0.1], [m, y0, r], [x0, y0, eave]), sheet([m, y0, r], [m + (x1 - m) * 0.55, y0 - 0.05, eave * 0.8], [x1, y0, 0.6], [x1, y0, eave]);
    kit.fine(() => { for (const y of [y0, y1]) kit.beam([m, y, 0], [m, y, r + 0.15], 0.07, 0.07, pole); });
  };
  const mid = -u + w * 0.54;
  tent(-u + 0.5, mid - 0.15, -v + 1, v - 0.25, 1.7), tent(mid + 0.2, u - 0.2, -v + 1.6, v - 0.25, 1.5);
  // A fly before the second one.
  sheet([mid, -v + 0.05, 1.85], [u + 0.2, -v + 0.05, 1.75], [u - 0.1, -v + 1.8, 2.6], [mid + 0.4, -v + 1.8, 2.7]);
  for (const x of [mid + 0.05, u + 0.1]) kit.post([x, -v + 0.1], 0, 1.8, 0.08, pole);
  kit.steps([-u + 0.65, -v], [0, -1], { wide: 0.95, top: 0, rails: "weathered" });
  kit.fine(() => { kit.rail([-u, -v], [-u, -v + 1.4], 0, { high: 1, pattern: "braces", skin: "weathered" }); kit.box([mid - 0.7, -v + 0.3, 0], [mid - 0.1, -v + 0.8, 0.45], raw); });
});

// The Stockade Hotel by a photograph of about 1905, taken at its front corner. A gallery of two storeys
// runs round it on logs with the stumps of their boughs. Above the flared roof the ends of two gables
// stand out, with shingles. The bays and heights are measured on the picture, the back is a guess.
register("stockade-hotel", (kit, record, { q: { w, d } }) => {
  const u = w / 2, v = d / 2, g = 2.9, deck = 2.85, eave = 5.5, iu = u - g, iv = v - g, log = "timber/pile";
  const c = [[-u, -v], [u, -v], [u, v], [-u, v]], inner = [[-iu, -iv], [iu, -iv], [iu, iv], [-iu, iv]];
  const skin = (n, open) => kit.facade({ on: "boards", paint: "brown", trim: "brown", storeys: 2, first: deck, bays: n, window: "cottage", top: "cottage", ground: open ? "door" : "same", door: open, foot: "boards", lit: 0.4 });
  inner.forEach((a, i) => kit.wall(a, inner[(i + 1) % 4], eave + 0.9, skin(i % 2 ? 5 : 7, i % 2 ? undefined : 3)));
  // Both floors of the gallery, on logs laid along its edge.
  for (const [z, thick] of [[0, 0.14], [deck, 0.1]]) for (const [p, q] of [[[-u, -v], [u, -iv]], [[-u, iv], [u, v]], [[-u, -iv], [-iu, iv]], [[iu, -iv], [u, iv]]]) kit.box([...p, z - thick], [...q, z], "deck/plank", { under: true });
  c.forEach((a, i) => {
    const b = c[(i + 1) % 4], n = 5, at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (const [z, r] of [[-0.32, 0.34], [deck - 0.24, 0.24], [eave - 0.2, 0.26]]) kit.beam([...a, z], [...b, z], r, r, log);
    kit.beam([...a, deck + 0.86], [...b, deck + 0.86], 0.13, 0.13, "timber/weathered");
    for (let k = 0; k < n; k++) {
      const p = at(k / n), foot = kit.ground(...p) - 0.3, r = k ? 0.2 : 0.29;
      kit.cylinder(p, foot, eave - 0.1, r, r * 0.86, { sides: 9, skin: log });
      // Where the boughs were cut.
      kit.fine(() => { for (let j = 0; j < 11; j++) { const z = 0.2 + j * 0.47 + kit.between(-0.12, 0.12), t = kit.between(0, 6.28), e = r + kit.between(0.05, 0.13); kit.beam([p[0], p[1], z], [p[0] + e * Math.cos(t), p[1] + e * Math.sin(t), z + 0.06], 0.09, 0.09, log); } });
    }
    kit.fine(() => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.round(l / 0.9), w0 = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; for (let k = 1; k < m; k++) { const p = at(k / m); kit.beam([p[0] + w0[0] * 0.22, p[1] + w0[1] * 0.22, deck - 0.2], [p[0] - w0[0] * 0.5, p[1] - w0[1] * 0.5, deck - 0.2], 0.16, 0.14, log); } });
  });
  kit.fine(() => {
    // The logs of the walls stand on end, side by side.
    inner.forEach((a, i) => { const b = inner[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b), n = i % 2 ? 5 : 7, cell = l / n; for (let x = 0.12; x < l; x += 0.25) if (Math.abs((x / cell) % 1 - 0.5) * cell > 0.68) kit.bar(p, x - 0.02, x + 0.03, 0, eave, 0.03, "plain/black", { ends: false }); });
  });
  // The roof: flat over the gallery, steeper above it, to a small square where the gables cross.
  const rings = [[-0.45, 5.35], [g, 7], [Math.min(u, v) - 1.6, 10.9]];
  for (let k = 0; k < 2; k++) {
    const [s, z] = rings[k], [t, y] = rings[k + 1], q = (e) => [[-u + e, -v + e], [u - e, -v + e], [u - e, v - e], [-u + e, v - e]], lo = q(s), hi = q(t);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; kit.plane([[...lo[i], z], [...lo[j], z], [...hi[j], y], [...hi[i], y]], "roof/shingle"); if (!k) kit.plane([[...lo[j], z - 0.08], [...lo[i], z - 0.08], [...hi[i], y - 0.12], [...hi[j], y - 0.12]], "boards/brown"), kit.beam([...lo[i], z - 0.04], [...lo[j], z - 0.04], 0.06, 0.16, "plain/brown"); }
  }
  const front = 5.4, side = 4.5, low = 8.9, rise = 3.1, face = kit.facade({ on: "shingles", paint: "brown", trim: "brown", bays: 2, window: "pair", foot: "boards", lit: 0.3 });
  for (const s of [-1, 1]) {
    // Each end with its cheeks.
    const y = s * iv, x = s * iu;
    kit.wall([s * front, y], [-s * front, y], low - 6.7, face, { from: 6.7, foot: 0, gable: rise });
    kit.wall([x, -s * side], [x, s * side], low - 6.7, face, { from: 6.7, foot: 0, gable: rise });
  }
  const cheek = kit.facade({ on: "shingles", paint: "brown", trim: "brown", bays: 0, foot: "boards", lit: 0 });
  kit.wall([-front, iv], [-front, -iv], low - 6.7, cheek, { from: 6.7, foot: 0 }), kit.wall([front, -iv], [front, iv], low - 6.7, cheek, { from: 6.7, foot: 0 });
  kit.wall([-iu, -side], [iu, -side], low - 6.7, cheek, { from: 6.7, foot: 0 }), kit.wall([iu, side], [-iu, side], low - 6.7, cheek, { from: 6.7, foot: 0 });
  kit.gable([-front, -iv, front, iv], low, rise, { along: "v", over: 0.6, skin: "roof/shingle", trim: "brown" });
  kit.gable([-iu, -side, iu, side], low, rise, { along: "u", over: 0.6, skin: "roof/shingle", trim: "brown" });
  // The great chimney stands in the corner between two gables.
  kit.chimney([-front - 0.9, -side - 0.9], 7, 13.1, { wide: 1.35, deep: 1, skin: "brick/brick" });
  kit.steps([w * 0.1, -v], [0, -1], { wide: 3, top: 0 });
  if (record.sign) kit.fine(() => { kit.letters("THE", [-w * 0.045, -v - 0.12], [w * 0.045, -v - 0.12], 4.7, 0.55, { ink: "white", board: "brown" }), kit.letters(record.sign, [-w * 0.09, -v - 0.3], [w * 0.09, -v - 0.3], deck + 0.1, 0.62, { ink: "white", board: "brown" }); });
});

// A lantern for the ships: at first a lamp of the farm on a post, from 1887 the lens of the government.
register("post-light", (kit, record) => {
  const high = record.wall ?? 3.6, g = kit.ground(0, 0), lens = (record.start ?? 0) > 1885;
  kit.post([0, 0], g - 0.6, high, 0.2, lens ? white : pole), kit.solid(-0.3, -0.3, 0.3, 0.3);
  kit.box([-0.3, -0.3, high], [0.3, 0.3, high + 0.06], lens ? white : pole, { under: true });
  const r = lens ? 0.19 : 0.12, tall = lens ? 0.5 : 0.36, z = high + 0.06;
  kit.cylinder([0, 0], z, z + 0.1, r, r, { sides: 10, skin: "plain/iron" }), kit.cylinder([0, 0], z + 0.1, z + tall, r * 0.92, r * 0.92, { sides: 10, skin: "lamp/gold" }), kit.cylinder([0, 0], z + tall, z + tall + 0.16, r * 1.15, r * 0.35, { sides: 10, skin: "plain/iron" });
  kit.fine(() => {
    // Cleats or a ladder to fill it by, and braces.
    for (let y = g + 0.35; y < high - 0.7; y += 0.36) kit.beam([-0.24, -0.13, y], [0.24, -0.13, y], 0.05, 0.06, pole);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1]]) kit.beam([a * 0.95, b * 0.95, kit.ground(a, b) - 0.1], [a * 0.08, b * 0.08, g + 1.25], 0.09, 0.09, lens ? white : pole);
    if (lens) kit.box([0.5, 0.35, g], [1.15, 0.9, g + 0.75], "boards/white");
  });
});

// Fir Lodge in the summer of 1903: a floor, walls of logs that are part of the way up, and what builds them.
register("fir-lodge-begun", (kit, record, { q: { w, d } }) => {
  const u = w / 2, v = d / 2, up = 2.1, c = [[-u, -v], [u, -v], [u, v], [-u, v]], skin = kit.facade({ on: "log", paint: "tan", trim: "tan", bays: 0, foot: "stone", lit: 0 });
  c.forEach((a, i) => { const b = c[(i + 1) % 4], h = up - 0.35 * (i % 3); kit.wall(a, b, h, skin), kit.wall(b, a, h, skin); kit.beam([...a, h], [...b, h], 0.3, 0.26, "timber/plank"); });
  kit.box([-u, -v, -0.2], [u, v, 0], "deck/plank", { under: true });
  // The great chimney goes up first.
  kit.box([-u - 0.5, -1.2, kit.ground(-u, 0) - 0.3], [-u + 0.6, 1.2, 3.4], "rubble/granite"), kit.solid(-u, -v, u, v);
  kit.fine(() => {
    for (const [x, y] of c) for (let z = 0.1; z < up - 0.3; z += 0.3) { const s = Math.sign(x), t = Math.sign(y); kit.beam([x, y, z], [x + s * 0.45, y, z], 0.26, 0.26, "timber/plank"), kit.beam([x, y, z + 0.15], [x, y + t * 0.45, z + 0.15], 0.26, 0.26, "timber/plank"); }
    for (let x = -u + 1; x <= u; x += 3.2) { kit.post([x, -v - 1.4], kit.ground(x, -v - 1.4) - 0.2, 4.2, 0.12, pole), kit.beam([x, -v - 1.4, 1.7], [x, -v, 1.7], 0.08, 0.1, pole); }
    kit.box([-u, -v - 1.5, 1.75], [u, -v - 0.3, 1.8], "deck/plank", { under: true });
    for (let i = 0; i < 9; i++) { const y = v + 2 + 0.4 * (i % 6), g = kit.ground(0, y) + 0.2 + (i > 5 ? 0.36 : 0); kit.beam([-u * 0.7, y, g], [u * 0.7, y + 0.1, g], 0.36, 0.36, "timber/pile"); }
    for (let i = 0; i < 14; i++) { const p = [-u - 2 + kit.between(-0.9, 0.9), 2.6 + kit.between(-0.9, 0.9)], g = kit.ground(...p), s = kit.between(0.12, 0.24); kit.lathe(p, [[s, g - 0.05], [s * 1.1, g + s], [0, g + s * 1.7]], { sides: 6, skin: "plain/granite" }); }
  });
});

// The draw of 1902 in the trestle of Spokane Avenue. It turned on a table, and its deck was of planks.
// The frame over it is a guess: a timber post in the middle with rods to both ends.
register("swing-draw", (kit, record, { q: { w, d } }) => {
  // Its deck is the record D-spokane-draw of the ground, for one walks on it.
  const u = w / 2, v = d / 2, high = 5.2, side = v - 0.25, wood = "timber/weathered", low = -6.5;
  for (const s of [-1, 1]) {
    kit.beam([-u, s * side, -0.45], [u, s * side, -0.45], 0.32, 0.5, wood);
    for (const x of [-1, 1]) kit.post([x * 0.9, s * side], 0, high, 0.3, wood);
    kit.beam([-0.9, s * side, high], [0.9, s * side, high], 0.3, 0.3, wood), kit.beam([-0.9, s * side, 0.4], [0.9, s * side, high - 0.4], 0.12, 0.12, wood);
    for (const x of [-1, 1]) for (const [far, thick] of [[u - 0.4, 0.07], [u * 0.52, 0.05]]) kit.beam([x * 0.9, s * side, high - 0.1], [x * far, s * side, 0.1], thick, thick, "plain/iron");
    kit.fine(() => { for (const x of [-1, 1]) kit.rail([x * 1.1, s * side], [x * (u - 0.1), s * side], 0, { high: 1.05, pattern: "rail", skin: "weathered" }); });
  }
  kit.beam([-0.9, -side, high], [-0.9, side, high], 0.26, 0.26, wood), kit.beam([0.9, -side, high], [0.9, side, high], 0.26, 0.26, wood);
  // The table with its ring of iron, on a round of piles.
  kit.cylinder([0, 0], -1.1, -0.7, 2.7, 2.7, { sides: 20, skin: "plain/iron" }), kit.cylinder([0, 0], -1.7, -1.1, 3, 3, { sides: 20, skin: "timber/plank" });
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; kit.cylinder([2.7 * Math.cos(a), 2.7 * Math.sin(a)], low, -1.7, 0.17, 0.17, { sides: 6, skin: "timber/pile", cap: false }); }
  // Piles with a walk on them guard the draw when it lies open, up and down the channel.
  for (const s of [-1, 1]) for (const x of [-3.2, 3.2]) {
    for (let y = v + 1; y < u + 2; y += 3.4) kit.cylinder([x * (y > u - 2 ? 0.5 : 1), s * y], low, -0.9, 0.17, 0.16, { sides: 6, skin: "timber/pile" });
    kit.beam([x, s * (v + 1), -1.1], [x, s * (u - 2.4), -1.1], 0.3, 0.3, wood), kit.beam([x, s * (u - 2.4), -1.1], [x * 0.5, s * (u + 1.6), -1.1], 0.3, 0.3, wood);
  }
  // The capstan on which one walks round to turn it.
  kit.fine(() => { kit.cylinder([0, 0], 0, 0.9, 0.16, 0.12, { sides: 8, skin: "plain/iron" }); });
});

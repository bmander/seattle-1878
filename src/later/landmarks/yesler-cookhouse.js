// Yesler's cookhouse of 1852-53 and its neighbours on Commercial Street, as the only
// photograph of it shows them (DE). seattle/fits/fit_cookhouse.py finds the camera and the
// sizes. From the photograph: the fronts, the north side and the roof of the cookhouse, the
// upper floor, the cornice and the porch of the house beside it, the wall of the low house
// beyond, the awning, the stage and its posts at the north. What it does not show is plain
// wall. The shed behind the cookhouse is in the Puget Sound Weekly of 30 July 1866, without
// its size. The store behind the awning is a guess, but for the corner of its wall.
import { register } from "./index.js";

const rect = (w, d) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
const dark = "plain/black", old = "timber/weathered", grey = "plain/weathered";
const wood = (kit, paint, more = {}) => kit.facade({ on: "clapboard", paint, trim: paint, bays: 0, foot: "boards", lit: 0, ...more });

// How far down a floor or a post goes. Along the street the ground under foot is the plank walk
// of 1878, which lies higher and is not there yet.
const foot = (kit, u, v) => Math.min(-0.1, Math.max(-0.8, kit.ground(u, v))) - 0.2;

// A window in relief: a casing, dark glass and thin bars, and a sill if it has one.
function sash(kit, p, x0, x1, y0, y1, { across = 1, up = 2, trim = "plain/white", sill = false } = {}) {
  const c = 0.12, t = 0.035;
  kit.bar(p, x0 - c, x1 + c, y0 - c, y1 + c, 0.04, trim);
  kit.bar(p, x0, x1, y0, y1, 0.05, dark, { ends: false, top: false, under: false });
  for (let i = 1; i < across; i++) { const x = x0 + ((x1 - x0) * i) / across; kit.bar(p, x - t / 2, x + t / 2, y0, y1, 0.07, trim, { top: false, under: false }); }
  for (let i = 1; i < up; i++) { const y = y0 + ((y1 - y0) * i) / up; kit.bar(p, x0, x1, y - t / 2, y + t / 2, 0.07, trim, { ends: false }); }
  if (sill) kit.bar(p, x0 - c - 0.08, x1 + c + 0.08, y0 - c - 0.07, y0 - c, 0.14, trim);
}
// A hewn timber along a wall, with the grain along it.
function balk(kit, p, x0, x1, y0, y1, out, skin) {
  kit.bar(p, x0, x1, y0, y1, out - 0.004, skin);
  kit.quad(p(x1, y0, out), p(x1, y1, out), p(x0, y1, out), p(x0, y0, out), skin);
}
function bench(kit, u0, u1, v) {
  kit.box([u0, v, 0.4], [u1, v + 0.34, 0.46], "deck/weathered", { under: true });
  for (const u of [u0 + 0.12, u1 - 0.12]) kit.box([u - 0.03, v + 0.03, 0.1], [u + 0.03, v + 0.31, 0.4], old, { top: false });
}

register("yesler-cookhouse", (kit, record, { q: { w, d } }) => {
  const [a, b, c, e] = rect(w, d), high = 3.86, rise = 2.06, pitch = (rise * 2) / d, side = wood(kit, "weathered"), log = kit.facade({ on: "log", paint: "weathered", trim: "weathered", bays: 0, foot: "boards", lit: 0 });
  const south = a[0] - 0.25, north = b[0] + 0.11, over = 0.15;
  // Behind the timbers of the front, which stand out in the detail.
  kit.wall(a, b, high, log);
  kit.wall(b, c, high, side, { gable: rise });
  kit.wall(c, e, high, log);
  kit.wall(e, a, high, log, { gable: rise });
  // Split boards in four courses, each lying on the one below.
  const courses = [0, 0.22, 0.47, 0.72, 1], half = d / 2 + over;
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const at = (k) => [s * half * (1 - k), high + rise - half * (1 - k) * pitch], [v0, z0] = at(courses[i]), [v1, z1] = at(courses[i + 1]), lift = 0.06;
    const p = [[south, v0, z0 + lift], [north, v0, z0 + lift], [north, v1, z1 + 0.02], [south, v1, z1 + 0.02]];
    const edge = [[south, v0, z0 - 0.02], [north, v0, z0 - 0.02], [north, v0, z0 + lift], [south, v0, z0 + lift]], under = [[south, v0, z0 - 0.02], [south, v1, z1 - 0.02], [north, v1, z1 - 0.02], [north, v0, z0 - 0.02]];
    kit.plane(s < 0 ? p : p.reverse(), "boards/grey");
    kit.plane(s < 0 ? edge : edge.reverse(), grey);
    kit.plane(s < 0 ? under : under.reverse(), "boards/pile");
  }
  // The shed behind.
  const s0 = a[0] + 0.6, s1 = b[0] - 0.6, back = c[1] + 2.6, shed = wood(kit, "weathered", { on: "boards" }), low = 2.0, top = 2.9;
  kit.wall([s1, c[1]], [s1, back], low, shed);
  kit.wall([s1, back], [s0, back], low, shed);
  kit.wall([s0, back], [s0, c[1]], low, shed);
  kit.plane([[s1, c[1], low], [s1, back, low], [s1, c[1], top]], "boards/weathered");
  kit.plane([[s0, back, low], [s0, c[1], low], [s0, c[1], top]], "boards/weathered");
  kit.lean([s0, c[1], s1, back], low, top, { up: "front", over: 0.15, skin: "boards/weathered", trim: "weathered" });
  kit.solid(s0, c[1], s1, back);

  kit.fine(() => {
    // The hewn timbers of the front, as the joints lie in the photograph, cut for the window and the door.
    const p = kit.onWall(a, b), joints = [-0.65, -0.25, 0.3, 0.66, 1.24, 1.68, 2.19, 2.61, 3.14, 3.45], holes = [[1.39, 2.1, 0.94, 1.94], [3.31, 4.35, -0.3, 1.9]];
    kit.bar(p, 0, w, -0.65, 3.5, 0.03, "plain/pile", { ends: false, under: false });
    for (let i = 0; i + 1 < joints.length; i++) {
      const y0 = joints[i] + 0.035, y1 = joints[i + 1] - 0.02, cuts = [-0.03];
      for (const [x0, x1, z0, z1] of holes) if (y0 < z1 - 0.08 && y1 > z0 + 0.08) cuts.push(x0 - 0.03, x1 + 0.03);
      // The south end runs into the next house, the north end past the corner by the notch.
      cuts.push(w + (i % 2 ? 0.02 : 0.2));
      for (let j = 0; j < cuts.length; j += 2) balk(kit, p, cuts[j], cuts[j + 1], y0, y1, kit.between(0.09, 0.14), "timber/canvas");
    }
    // A sawn plank under the eave.
    balk(kit, p, 0, w + 0.02, 3.46, 3.84, 0.15, "timber/canvas");
    sash(kit, p, 1.45, 2.04, 1.0, 1.88, { across: 2, up: 2, trim: "plain/canvas" });
    for (const [x0, x1, z] of [[3.31, 4.35, 0]]) {
      kit.bar(p, x0, x1, z - 0.1, 1.9, 0.045, dark, { ends: false, top: false, under: false });
      kit.bar(p, x0 - 0.05, x0 + 0.05, -0.1, 1.95, 0.13, old);
      kit.bar(p, x1 - 0.05, x1 + 0.05, -0.1, 1.95, 0.13, old);
    }
    // The ends of the timbers of the north wall show at the corner. The rest of it is boarded over.
    const r = kit.onWall(b, c);
    for (let i = 0; i + 1 < joints.length; i++) kit.bar(r, 0.02, 0.4, joints[i] + 0.06, joints[i + 1] - 0.05, i % 2 ? 0.2 : 0.08, kit.pick(["timber/canvas", old]));
    let x = 0.44;
    while (x < d - 0.06) {
      const wide = Math.min(kit.between(0.2, 0.34), d - x);
      kit.bar(r, x, x + wide - 0.015, -0.4, 3.43, kit.between(0.04, 0.065), kit.pick([old, "timber/plank", old]), { under: false });
      x += wide;
    }
    balk(kit, r, 0.05, d, 3.42, 3.74, 0.1, "timber/plank");
    kit.bar(r, 0, d, 3.74, 3.8, 0.14, old);
    // A door of boards with four panes in its upper part.
    kit.bar(r, 2.7, 2.76, 0, 2.05, 0.09, old);
    kit.bar(r, 3.8, 3.86, 0, 2.05, 0.09, old);
    kit.bar(r, 2.76, 3.8, 1.98, 2.05, 0.09, old);
    kit.bar(r, 2.76, 3.8, 0.02, 1.98, 0.075, "boards/plank");
    kit.bar(r, 2.84, 3.72, 1.28, 1.96, 0.085, dark);
    kit.bar(r, 3.26, 3.3, 1.28, 1.96, 0.095, "plain/canvas");
    kit.bar(r, 2.84, 3.72, 1.6, 1.64, 0.095, "plain/canvas");
    sash(kit, r, 2.84, 3.88, 4.04, 4.72, { across: 3, up: 2, trim: "plain/canvas" });
    // Boards along both gables.
    for (const [u, turn] of [[north, 1], [south, -1]]) for (const s of [-1, 1]) kit.beam([u + turn * 0.015, s * half, high - over * pitch - 0.06], [u + turn * 0.015, 0, high + rise - 0.06], 0.03, 0.12, grey);
    // The seams of the roof boards.
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (let u = south + 0.1; u < north; u += kit.between(0.18, 0.34)) {
      const k0 = courses[i], k1 = k0 + (courses[i + 1] - k0) * kit.between(0.5, 0.96), at = (k, up) => [u, s * half * (1 - k), high + rise - half * (1 - k) * pitch + up];
      kit.beam(at(k0, 0.066), at(k1, 0.03), 0.022, 0.012, grey, { ends: false });
    }
    // The sill before the north wall, bright in the photograph.
    kit.box([b[0], a[1] - 0.25, foot(kit, b[0] + 1, a[1])], [b[0] + 1.1, a[1] + 3.2, 0.03], "deck/canvas");
  });
});

// The house of E. A. Clark, the first photographer of the town, says Dorpat. Two floors and
// a flat roof with a wide cornice, and a porch with a roof of its own along the whole front.
register("clark-house-1860", (kit, record, { q: { w, d } }) => {
  const [a, b, c, e] = rect(w, d), high = 5.86, white = wood(kit, "white", { corners: true }), f = a[1] - 2.45, p0 = a[0] + 0.2, p1 = b[0] - 0.15;
  kit.walls([a, b, c, e], high, white);
  kit.box([a[0] - 0.4, a[1] - 0.82, high], [b[0] + 0.3, c[1] + 0.3, high + 0.19], "plain/white", { under: true, top: false });
  kit.flat([[a[0] - 0.4, a[1] - 0.82], [b[0] + 0.3, a[1] - 0.82], [b[0] + 0.3, c[1] + 0.3], [a[0] - 0.4, c[1] + 0.3]], high + 0.19, "roof/weathered");
  // The porch: a floor of planks, a roof that falls to the street, and a deep board before it.
  kit.box([p0, f, foot(kit, 0, f)], [p1, a[1], 0.1], "deck/weathered");
  kit.plane([[p0, f, 3.25], [p1, f, 3.25], [p1, a[1], 3.55], [p0, a[1], 3.55]], "boards/weathered");
  kit.plane([[p0, a[1], 3.4], [p1, a[1], 3.4], [p1, f, 2.95], [p0, f, 2.95]], "boards/weathered");
  kit.box([p0, f - 0.03, 2.8], [p1, f + 0.03, 3.27], "plain/white", { under: true });
  for (const [u, s] of [[p1, 1], [p0, -1]]) {
    const q = [[u, f, 2.8], [u, a[1], 3.18], [u, a[1], 3.55], [u, f, 3.26]];
    kit.plane(q, "clapboard/weathered");
    kit.plane(q.map(([x, y, z]) => [x - s * 0.04, y, z]).reverse(), "clapboard/weathered");
  }
  kit.solid(p0, f, p0 + 0.1, f + 0.1);
  kit.fine(() => {
    const p = kit.onWall(a, b), x = (at) => at + 8.95;
    // From the ground of the cookhouse: feet of the posts at these places along the front.
    for (const at of [-8.4, -6.55, -4.49, -2.34, -0.5]) kit.post([a[0] + x(at), f + 0.12], 0.1, 2.85, 0.13, at < -0.5 && at > -8 ? "plain/pile" : "plain/canvas");
    for (const at of [1.28, 4.45, 7.47]) sash(kit, p, at - 0.4, at + 0.4, 4.1, 5.42, { sill: true });
    sash(kit, p, x(-8.65), x(-8.1), 1.1, 2.15, { across: 2, up: 4 });
    sash(kit, p, x(-6.3), x(-5.85), 1.1, 2.4, { across: 1, up: 4 });
    sash(kit, p, x(-5.05), x(-4.36), 1.0, 1.9, { across: 3, up: 3 });
    // An open door.
    kit.bar(p, x(-7.8), x(-6.95), 0.1, 2.6, 0.04, "plain/white", { under: false });
    kit.bar(p, x(-7.7), x(-7.05), 0.1, 2.5, 0.05, dark, { ends: false, top: false, under: false });
    // The north end under the porch is boarded and dark.
    kit.bar(p, x(-3.3), x(-1.45), 0.1, 3.0, 0.05, "boards/plank", { under: false });
    kit.bar(p, x(-3.45), x(-3.3), 0.1, 3.0, 0.07, "plain/white", { under: false });
    bench(kit, a[0] + x(-5.2), a[0] + x(-3.6), a[1] - 0.5);
    bench(kit, a[0] + x(-2.9), a[0] + x(-1.3), a[1] - 0.5);
    bench(kit, a[0] + x(-8.8), a[0] + x(-8.0), a[1] - 0.5);
  });
});

// The low house south of it. The wall is seen between the posts of the porch.
register("low-house-1860", (kit, record, { q: { w, d } }) => {
  const [a, b, c, e] = rect(w, d), high = 3.25, rise = 1.45, wall = wood(kit, "white"), back = wood(kit, "weathered");
  kit.wall(a, b, high, wall);
  kit.wall(b, c, high, back, { gable: rise });
  kit.wall(c, e, high, back);
  kit.wall(e, a, high, back, { gable: rise });
  kit.gable([a[0], a[1], c[0], c[1]], high, rise, { along: "u", over: 0.2, ends: [0.2, 0], skin: "roof/weathered", trim: "weathered" });
  kit.fine(() => {
    const p = kit.onWall(a, b);
    sash(kit, p, 0.4, 1.2, 0.85, 2.2, { across: 3, up: 3 });
    kit.bar(p, 1.75, 2.35, 0, 2.35, 0.05, "plain/white", { under: false });
    kit.bar(p, 1.82, 2.28, 0, 2.27, 0.06, dark, { ends: false, top: false, under: false });
    kit.bar(p, 2.6, w, -0.1, high - 0.1, 0.05, "boards/canvas", { under: false });
  });
});

// North of the gap. The photograph has the end of a high awning, a stage and two thick posts,
// an engraving after it or after another like it the corner of a clapboard wall and a brace.
register("awning-store-1860", (kit, record, { q: { w, d } }) => {
  const [a, b, c, e] = rect(w, d), front = 5.6, high = 4.5, rise = 1.0, f = a[1] - 2.6, side = wood(kit, "weathered");
  kit.wall(a, b, front, wood(kit, "white", { corners: true }));
  kit.plane([[b[0], b[1] + 0.12, 0], [a[0], a[1] + 0.12, 0], [a[0], a[1] + 0.12, front], [b[0], b[1] + 0.12, front]], "boards/weathered");
  for (const [u, s] of [[a[0], -1], [b[0], 1]]) { const q = [[u, a[1], 0], [u, a[1] + 0.12, 0], [u, a[1] + 0.12, front], [u, a[1], front]]; kit.plane(s > 0 ? q : q.reverse(), "plain/white"); }
  kit.box([a[0] - 0.08, a[1] - 0.12, front], [b[0] + 0.08, a[1] + 0.16, front + 0.1], "plain/white", { under: true });
  kit.wall(b, c, high, side);
  kit.wall(c, e, high, side, { gable: rise });
  kit.wall(e, a, high, side);
  kit.gable([a[0], a[1] + 0.12, c[0], c[1]], high, rise, { over: 0.15, ends: [0, 0.2], trim: "weathered" });
  // The awning and the stage under it.
  kit.plane([[a[0], f, 4.18], [b[0], f, 4.18], [b[0], a[1], 4.45], [a[0], a[1], 4.45]], "boards/weathered");
  kit.plane([[a[0], a[1], 4.4], [b[0], a[1], 4.4], [b[0], f, 4.1], [a[0], f, 4.1]], "boards/weathered");
  kit.box([a[0], f - 0.04, 3.82], [b[0], f + 0.02, 4.16], "plain/white", { under: true });
  kit.box([a[0] - 0.4, a[1] - 2.0, foot(kit, a[0], a[1] - 2)], [a[0] + 3.6, a[1], -0.07], "deck/weathered");
  kit.fine(() => {
    for (const u of [a[0] + 0.1, 0, b[0] - 0.1]) {
      // A curved brace from the wall to the edge of the awning.
      const arc = [0, 1, 2, 3, 4, 5].map((i) => { const t = (i * Math.PI) / 10; return [u, a[1] - 2.4 * (1 - Math.cos(t)), 2.2 + 1.85 * Math.sin(t)]; });
      for (let i = 1; i < arc.length; i++) kit.beam(arc[i - 1], arc[i], 0.09, 0.09, "plain/weathered", { ends: false });
    }
    for (const u of [a[0] + 0.45, a[0] + 1.25]) kit.cylinder([u, a[1] - 1.85], foot(kit, u, a[1] - 1.85), 0.87, 0.15, 0.14, { sides: 10, skin: "timber/canvas" });
    const p = kit.onWall(a, b);
    kit.bar(p, w / 2 - 0.65, w / 2 + 0.65, 0, 2.5, 0.05, "boards/weathered");
    for (const x of [1.6, w - 1.6]) sash(kit, p, x - 0.6, x + 0.6, 1.2, 2.9, { across: 3, up: 4 });
  });
});

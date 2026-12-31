// What photograph AB shows on the slope between the university and Third, about 1872, and the model
// of 1878 has otherwise or not at all. docs/research/from-the-cupola.md has the numbers.
//
// AB looks down from the cupola, so it gives a thing a place where its foot stands on the ground.
// It sees the north and the east sides. Places are written in metres of the scene, x, y and height,
// and turned into the frame of the record by placed(). The sides away from the camera are plain.
import { register } from "./index.js";
import { door, sash, wood } from "./commercial-1865.js";
import { hall } from "./works-parts.js";

const DARK = "plain/black", OLD = "boards/weathered";
function placed(record, plan) {
  const { x, y, c, s } = plan.q, z = record.floor;
  return (a, b, h) => {
    const p = [(a - x) * c + (b - y) * s, (b - y) * c - (a - x) * s];
    return h === undefined ? p : [...p, h - z];
  };
}
// All these records are turned by half, so the north side is the front and u goes west.
const rect = (at, e, n, w, s) => [...at(e, n), ...at(w, s)];
const ring = ([a, b, c, d]) => [[a, b], [c, b], [c, d], [a, d]];
function sheet(kit, a, b, c, d, skin) {
  kit.quad(a, b, c, d, skin);
  kit.quad(b, a, d, c, skin);
}

// The small white house on Third, before the hipped roof and the porch that F has in 1878.
register("cupola-cottage-1872", (kit, record, plan) => {
  const { w, d } = plan.q, it = hall(kit, { size: [w, d], high: record.wall, rise: record.rise, along: "u", facade: wood(kit, "white", { corners: false }), skin: "roof/weathered", trim: "white", over: 0.2 }), [a, b] = it.path;
  // A dark stub stands behind the ridge, perhaps a flue.
  kit.box([-0.5, 0.1, it.top - 0.4], [-0.1, 0.5, it.top + 0.4], "brick/darkbrick");
  kit.fine(() => {
    const north = kit.onWall(a, b);
    sash(kit, north, 0.65, 1.4, 1.05, 2.6, { trim: "plain/white" });
    door(kit, north, 2.6, 3.4, 2.1);
    sash(kit, north, 4.3, 5.1, 0.95, 2.5, { trim: "plain/white" });
  });
});

// S378 as the photographs have it: the roadend cottage with its long shingled roof, the open porch on its east side and a low room
// across its south end. AB cuts the north end off. BP, X and V have that.
register("roadend-cottage-1872", (kit, record, plan) => {
  const at = placed(record, plan), z = -record.floor, wall = wood(kit, "weathered", { corners: false }), pale = wood(kit, "white", { corners: false });
  const main = rect(at, -59.9, -50, -64.5, -58.7), [a, b, c, d] = ring(main), eave = -7.3 + z, rise = 2.6;
  kit.wall(a, b, eave, pale, { gable: rise });
  kit.wall(b, c, eave, pale);
  kit.wall(c, d, eave, wall, { gable: rise });
  kit.wall(d, a, eave, wall);
  kit.gable(main, eave, rise, { along: "v", over: 0.3, ends: [0.25, 0.25], skin: "roof/weathered", trim: "weathered" });
  // The room at the south end reaches out as far as the porch.
  const room = rect(at, -57.5, -57.6, -59.9, -61.05), [e, f, g, h] = ring(room), [m, n] = [-7.55 + z, -7.3 + z];
  kit.wall(e, f, n, wall);
  kit.wall(g, h, m, wall, { top: [[2.4, m], [0, n]] });
  kit.wall(h, e, m, wall);
  kit.lean(room, m, n, { up: "right", over: 0.15, skin: "roof/canvas", trim: "weathered" });
  const back = rect(at, -59.9, -58.7, -64.5, -61.05), [, j, k, l] = ring(back);
  kit.wall(j, k, m, wall);
  kit.wall(k, l, m, wall);
  kit.lean(back, m, n, { up: "front", over: 0.12, skin: "roof/canvas", trim: "weathered" });
  // The porch under a pale roof, open to the east.
  const porch = rect(at, -57.5, -50, -59.9, -57.6);
  kit.lean(porch, m, n, { up: "right", over: 0.15, skin: "roof/canvas", trim: "weathered" });
  for (const y of [-50.1, -53.8]) kit.post(at(-57.6, y), kit.ground(...at(-57.6, y)) - 0.2, m, 0.12, "timber/weathered");
  kit.solid(...porch);
  kit.solid(...room);
  kit.solid(...back);
  const flue = at(-62.2, -57.8);
  kit.box([flue[0] - 0.25, flue[1] - 0.25, eave + rise - 0.6], [flue[0] + 0.25, flue[1] + 0.25, -3.75 + z], "brick/darkbrick");
  kit.fine(() => {
    const east = kit.onWall(h, e), north = kit.onWall(a, b);
    kit.bar(east, 1.65, 2.5, 0.05, 1.4, 0.05, DARK, { under: false });
    // The window in the gable, as BP and X have it.
    sash(kit, north, 1.95, 2.65, 2.7, 3.9, { trim: "plain/white" });
  });
});

// Two sheds wall to wall behind the cottage. The nearer to the camera has an open door to the north.
register("roadend-sheds-1872", (kit, record, plan) => {
  const at = placed(record, plan), z = -record.floor, old = wood(kit, "weathered", { on: "boards", corners: false });
  for (const [e, n, w, s, low, high] of [[-59.9, -64.1, -61.9, -66.1, -7.25, -6.95], [-59.4, -66.15, -61.2, -67.3, -7.3, -7.1]]) {
    const r = rect(at, e, n, w, s), [a, b, c, d] = ring(r), [m, h] = [low + z, high + z], deep = n - s;
    kit.wall(a, b, m, old);
    kit.wall(b, c, m, old, { top: [[deep, h], [0, m]] });
    kit.wall(c, d, h, old);
    kit.wall(d, a, m, old, { top: [[deep, m], [0, h]] });
    kit.lean(r, m, h, { up: "back", over: 0.15, skin: "roof/canvas", trim: "weathered" });
  }
  const [a, b] = ring(rect(at, -59.9, -64.1, -61.9, -66.1));
  kit.fine(() => kit.bar(kit.onWall(a, b), 0.5, 1.4, 0, 1.75, 0.03, DARK, { under: false }));
});

// A long low roof of boards that comes down the slope. Its east end is dark, its north side pale.
register("field-shed-1872", (kit, record, plan) => {
  const at = placed(record, plan), [e, w, n, s] = [-48.45, -54.4, -65.3, -68.4];
  const g = (x, y) => kit.ground(...at(x, y)) - 0.25, P = (x, y, h) => at(x, y, h);
  // The heights of the north and of the south edge at both ends.
  const [E, W] = [[-5.0, -4.5], [-7.0, -6.6]], foot = (x, y) => [...at(x, y), g(x, y)];
  sheet(kit, foot(e, n), foot(w, n), P(w, n, W[0]), P(e, n, E[0]), "boards/grey");
  sheet(kit, foot(e, s), foot(w, s), P(w, s, W[1]), P(e, s, E[1]), OLD);
  for (const [x, [low, high]] of [[e, E], [w, W]]) {
    const end = [foot(x, n), foot(x, s), P(x, s, high), P(x, n, low)];
    kit.plane(end, OLD);
    kit.plane(end.toReversed(), OLD);
  }
  const o = 0.15;
  sheet(kit, P(e + o, n + o, E[0] - 0.02), P(w - o, n + o, W[0] - 0.02), P(w - o, s - o, W[1] + 0.06), P(e + o, s - o, E[1] + 0.06), "boards/canvas");
});

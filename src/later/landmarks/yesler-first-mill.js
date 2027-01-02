// Yesler's first mill, of 1853: a long shed of its own rough boards on posts over the beach, with the town at one end
// and the bay at the other.
//
// Known are its place and size, from the survey of 1854, that the saw ran before there was a roof, that the
// sides were open, and that the logs came in from the water. No picture or plan of it was found. The
// openings, the gangway, the slip and the trough are guesses, see docs/first-mill.md. The machines are in
// src/firstmill/, where one can work them, and the sizes here are those of its plan.
import { register } from "./index.js";
import { corners } from "../build.js";
import { rectOf } from "./works-parts.js";
import { barrel, door, engine, gangway, house, open, slip, stack } from "../../firstmill/firstPlan.js";

register("yesler-first-mill", (kit, record, plan) => {
  // u runs to the right of whoever comes from the bay, so it is the l of the plan the other way round, and v is its s.
  const { w, d } = plan.q, h = w / 2, f = -d / 2, b = d / 2, { eave: EAVE, rise: RISE } = house, LOW = -0.3, both = [-1, 1];
  const wall = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", foot: "boards", storeys: 1, bays: 0, lit: 0 }), rect = rectOf(0, 0, w, d), [p, q, r, s] = corners(rect), o = { foot: LOW };
  // Toward the town: a true opening without a leaf.
  kit.wall(p, [-door.half, f], door.high, wall, o);
  kit.wall([door.half, f], q, door.high, wall, o);
  kit.wall(p, q, EAVE - door.high, wall, { from: door.high, foot: 0, gable: RISE });
  kit.wall(q, r, EAVE, wall, o);
  // Toward the bay the logs and the lumber go out and in.
  const [b0, b1] = [-open.bay[1], -open.bay[0]];
  kit.wall(r, [b1, b], open.high, wall, o);
  kit.wall([b0, b], s, open.high, wall, o);
  kit.wall(r, s, EAVE - open.high, wall, { from: open.high, foot: 0, gable: RISE });
  // The south side is open over a breast of boards, from post to post.
  kit.wall(s, p, open.sill, wall, o);
  kit.wall(s, p, EAVE - open.head, wall, { from: open.head, foot: 0 });
  const posts = [[f, open.bays[0][0]], ...open.bays.slice(1).map(([a], i) => [open.bays[i][1], a]), [open.bays.at(-1)[1], b]];
  for (const [v0, v1] of posts) kit.box([-h, v0, open.sill], [-h + 0.06, v1, open.head], "plain/weathered", { top: false });
  kit.gable(rect, EAVE, RISE, { over: 0.4, skin: "roof/shingle", trim: "weathered" });
  for (const [x0, x1, v] of [[-door.half, door.half, f], [b0, b1, b]]) kit.quad([x0, v, LOW], [x1, v, LOW], [x1, v, 0], [x0, v, 0], "boards/weathered", 0, 0);
  kit.piles(rect, LOW + 0.1);
  // The stack of sheet iron, with three stays, and the pipe of the spent steam.
  const at = [-stack.at[1], stack.at[0]], roof = (u) => EAVE + RISE * (1 - Math.abs(u) / h), pipe = [-engine.chest, engine.cylinder[1] + 0.22];
  kit.cylinder(at, roof(at[0]) - 0.2, stack.high, stack.r, stack.r, { sides: 12, skin: "plain/iron" });
  kit.smoke(...at, stack.high, 0.4);
  kit.cylinder(pipe, roof(pipe[0]) - 0.1, 6.5, 0.05, 0.05, { sides: 8, skin: "plain/iron" });
  // A gangway of planks from the slope to the door.
  const g = gangway.half;
  kit.box([-g, gangway.s[0], -0.14], [g, f, 0], "deck/weathered", { under: true });
  // The slip: two poles down into the bay, with a log on its way up.
  const top = (v) => 0.55 + ((slip.low - 0.55) * (v - slip.s[0] - 1.6)) / (slip.s[1] - slip.s[0] - 1.6), u0 = -slip.l;
  for (const k of both) kit.beam([u0 + k * 0.3, b - 0.1, top(b - 0.1) - 0.09], [u0 + k * 0.3, slip.s[1], slip.low - 0.09], 0.2, 0.2, "log/brown");
  const log = [10.1, 13.7];
  kit.beam([u0, log[0], top(log[0]) + 0.26], [u0, log[1], top(log[1]) + 0.26], 0.48, 0.48, "log/brown");

  kit.fine(() => {
    for (const [v0, v1] of posts) kit.box([-h - 0.05, v0 - 0.03, LOW], [-h + 0.01, v1 + 0.03, EAVE - 0.05], "plain/weathered");
    for (const z of [open.sill, open.head]) kit.box([-h - 0.06, f, z - 0.05], [-h + 0.02, b, z + 0.05], "plain/weathered", { under: true });
    for (const [e, x0, x1, high] of [[f, -door.half, door.half, door.high], [b, b0, b1, open.high]]) {
      const y = e < 0 ? [e - 0.05, e] : [e, e + 0.05];
      for (const x of [x0 - 0.16, x1]) kit.box([x, y[0], 0], [x + 0.16, y[1], high + 0.16], "plain/weathered");
      kit.box([x0 - 0.16, y[0], high], [x1 + 0.16, y[1], high + 0.16], "plain/weathered", { under: true });
    }
    // Stays from the stack to the roof, and posts under the gangway.
    for (const a of [0.4, 2.5, 4.6]) { const e = [at[0] + 1.9 * Math.cos(a), at[1] + 2.4 * Math.sin(a)]; kit.beam([...at, stack.high - 1.2], [...e, roof(e[0])], 0.014, 0.014, "plain/iron", { ends: false }); }
    for (let v = gangway.s[0] + 0.6; v < f; v += 1.9) for (const k of both) { const low = kit.ground(k * (g - 0.15), v); if (low < -0.3) kit.post([k * (g - 0.15), v], low - 0.5, -0.14, 0.17, "timber/pile"); }
    for (const v of [11.2, 13]) { const z = top(v) - 0.24; kit.beam([u0 - 0.55, v, z], [u0 + 0.55, v, z], 0.17, 0.17, "timber/pile"); for (const k of both) kit.beam([u0 + k * 0.45, v, z], [u0 + k * 0.55, v + 0.05, kit.ground(u0, v) - 0.5], 0.18, 0.18, "timber/pile"); }
    // Water from the springs on the hill comes in a trough like a V, on crossed sticks, in through the north wall.
    const [v0] = barrel.at, line = [[h + 0.02, v0, 1.5], [h + 2.2, v0 - 4.5, 1.72], [h + 4.6, v0 - 12, 2.05], [h + 5.4, v0 - 20, 2.35], [h + 5.4, v0 - 27, 2.6]];
    for (let i = 1; i < line.length; i++) {
      const [x, y] = [line[i - 1], line[i]], l = Math.hypot(y[0] - x[0], y[1] - x[1]), n = [(y[1] - x[1]) / l, (x[0] - y[0]) / l], on = (e, k, z) => [e[0] + n[0] * k, e[1] + n[1] * k, e[2] + z];
      if (kit.ground(y[0], y[1]) > y[2] - 0.1) break;
      for (const k of both) { const side = [on(x, 0, -0.1), on(y, 0, -0.1), on(y, k * 0.13, 0.05), on(x, k * 0.13, 0.05)]; kit.quad(...side, "boards/weathered"); kit.quad(...side.reverse(), "boards/weathered"); }
      for (const t of [0.35, 0.95]) {
        const c = [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t], low = kit.ground(c[0], c[1]) - 0.2, lean = Math.min(0.5, (c[2] - low) * 0.18);
        for (const k of both) kit.beam([c[0] - n[0] * k * lean, c[1] - n[1] * k * lean, low], [c[0] + n[0] * k * 0.16, c[1] + n[1] * k * 0.16, c[2] + 0.06], 0.06, 0.06, "timber/pile");
      }
    }
  });
});

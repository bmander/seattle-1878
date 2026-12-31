// The first electric station, on Jackson Street, of March 1886: a shed of boards with a boiler, an
// engine and two dynamos.
//
// Known are the street and the block, that it was a shed, a steam engine, two dynamos for 600 lamps
// of 16 candles, and the eleven lamps of the first evening, see docs/electric-light.md. No picture
// or plan of it was found. The lot, the size, the doors and the sign are guesses
// after common practice of 1886: Edison's dynamos of that time stood on two tall magnets, and 600
// lamps asked for 60 to 75 horsepower. The machines themselves are in src/lightworks/, where one can
// work them.
import { register } from "./index.js";
import { corners } from "../build.js";
import { rectOf } from "./works-parts.js";

register("electric-station-1886", (kit, record, plan) => {
  const { w, d } = plan.q, h = w / 2, f = -d / 2, b = d / 2, EAVE = 3.9, RISE = 2, DOOR = 3.1, HEAD = 3, skin = { on: "boards", paint: "weathered", trim: "weathered", foot: "boards", storeys: 1, lit: 0.8 };
  const wall = kit.facade({ ...skin, bays: 0 }), side = kit.facade({ ...skin, window: "barn", bays: 3 }), rect = rectOf(0, 0, w, d), [p, q, r, s] = corners(rect);
  // The front has a true opening. What one sees in it is in src/lightworks/.
  kit.wall(p, [-DOOR / 2, f], HEAD, wall);
  kit.wall([DOOR / 2, f], q, HEAD, wall);
  kit.wall(p, q, EAVE - HEAD, wall, { from: HEAD, foot: 0, gable: RISE });
  kit.wall(q, r, EAVE, side);
  kit.wall(r, s, EAVE, wall, { gable: RISE });
  kit.wall(s, p, EAVE, side);
  kit.gable(rect, EAVE, RISE, { over: 0.35, skin: "roof/shingle", trim: "weathered" });
  // The sill of the door, down to the ground.
  kit.quad([-DOOR / 2, f, -1.2], [DOOR / 2, f, -1.2], [DOOR / 2, f, 0], [-DOOR / 2, f, 0], "boards/weathered");
  // A vent along the ridge lets the heat out.
  kit.box([-0.45, -1, EAVE + RISE - 0.35], [0.45, 3.4, EAVE + RISE + 0.3], "boards/weathered", { top: false });
  kit.gable([-0.45, -1, 0.45, 3.4], EAVE + RISE + 0.3, 0.3, { over: 0.15, skin: "roof/shingle", trim: "weathered" });
  const stack = [h - 1.55, b - 0.7];
  kit.cylinder(stack, 4.6, 12.5, 0.27, 0.27, { sides: 12, skin: "plain/iron" });
  kit.smoke(...stack, 12.5, 0.5, { coal: true });

  kit.fine(() => {
    // The doors stand open on both sides.
    const face = kit.onWall(p, q);
    for (const [x0, x1] of [[h - DOOR / 2 - 1.6, h - DOOR / 2 - 0.05], [h + DOOR / 2 + 0.05, h + DOOR / 2 + 1.6]]) {
      kit.bar(face, x0, x1, 0.05, HEAD, 0.07, "boards/weathered");
      for (const z of [0.3, HEAD - 0.4]) kit.bar(face, x0, x1, z, z + 0.16, 0.1, "plain/weathered");
    }
    kit.bar(face, h - DOOR / 2 - 1.6, h + DOOR / 2 + 1.6, HEAD + 0.02, HEAD + 0.12, 0.13, "plain/iron");
    kit.sign("SEATTLE ELECTRIC LIGHTING CO.", [-h + 0.45, f], [h - 0.45, f], HEAD + 0.38, 0.42, { board: "white", ink: "black" });
    // Planks before the door, half a step down.
    kit.box([-1.5, f - 0.75, -0.6], [1.5, f, -0.17], "boards/weathered");
    // The platform on the ridge, from which one gets at the wires, with a rail and a hatch.
    const top = 6.18, half = 0.78, [n, s] = [-6.75, -5.25];
    kit.box([-half, n, top - 0.08], [half, s, top], "boards/weathered");
    for (const u of [-half + 0.05, half - 0.05]) for (const v of [n + 0.05, s - 0.05]) kit.beam([u, v, EAVE + 0.9], [u, v, top + 0.95], 0.07, 0.07, "plain/weathered");
    for (const z of [top + 0.5, top + 0.93]) { for (const u of [-half + 0.05, half - 0.05]) kit.beam([u, n + 0.05, z], [u, s - 0.05, z], 0.05, 0.05, "plain/weathered"); kit.beam([-half + 0.05, n + 0.05, z], [half - 0.05, n + 0.05, z], 0.05, 0.05, "plain/weathered"); }
    // On the left rail three pulls and a speaking tube, down to the switchboard, and the hatch over the ladder.
    const rail = half - 0.05, hand = rail + 0.02;
    kit.box([rail - 0.16, -6.7, top + 0.95], [rail + 0.06, -5.42, top + 0.98], "plain/weathered");
    for (const v of [-5.6, -5.88, -6.16]) { kit.cylinder([hand, v], top + 0.98, top + 1.1, 0.011, 0.011, { sides: 8, skin: "plain/iron" }); kit.cylinder([hand, v], top + 1.09, top + 1.14, 0.026, 0.026, { sides: 10, skin: "plain/bottle" }); }
    kit.cylinder([hand, -6.5], top - 0.1, top + 1.02, 0.024, 0.024, { sides: 10, skin: "plain/iron" });
    kit.lathe([hand, -6.5], [[0.026, top + 1.02], [0.036, top + 1.12], [0.062, top + 1.2]], { sides: 14, skin: "plain/iron" });
    kit.box([-0.28, -5.92, top], [0.28, -5.4, top + 0.05], "boards/weathered");
    // The two wires leave under the gable.
    for (const u of [-0.35, 0.35]) kit.cylinder([u, f - 0.18], EAVE + 0.75, EAVE + 0.92, 0.05, 0.05, { sides: 8, skin: "plain/bottle" });
    kit.beam([-0.5, f - 0.18, EAVE + 0.72], [0.5, f - 0.18, EAVE + 0.72], 0.08, 0.08, "plain/weathered");
    // Coal for the night at the back.
    kit.lathe([-h - 1.1, b - 1.6], [[1.1, kit.ground(-h - 1.1, b - 1.6)], [0.75, 0.35], [0, 0.75]], { sides: 9, skin: "coal/black" });
  });
});

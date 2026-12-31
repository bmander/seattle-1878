// The first electric station, on Jackson Street, of March 1886: a shed of boards with a boiler, an
// engine and two dynamos.
//
// Known are the street and the block, that it was a shed, a steam engine, two dynamos for 600 lamps
// of 16 candles, and the eleven lamps of the first evening, see docs/electric-light.md. No picture
// or plan of it was found. The lot, the size, the doors, the sign and every machine here are guesses
// after common practice of 1886: Edison's dynamos of that time stood on two tall magnets, and 600
// lamps asked for 60 to 75 horsepower.
import { register } from "./index.js";
import { corners } from "../build.js";
import { rectOf } from "./works-parts.js";

const IRON = "lamplit/iron", DARK = "lamplit/black", BRASS = "lamplit/gold", WOOD = "lamplit/plank", COPPER = "lamplit/terracotta";

// A wheel on a shaft that runs along u, with a rim and spokes, or a solid pulley.
function wheel(kit, u, v, z, r, wide, { skin = IRON, spokes = 0, sides = 24 } = {}) {
  const p = (i, s, o) => [u + o, v + s * Math.cos((i * 2 * Math.PI) / sides), z + s * Math.sin((i * 2 * Math.PI) / sides)], [a, b] = [-wide / 2, wide / 2], hub = spokes ? r * 0.86 : 0;
  for (let i = 0; i < sides; i++) {
    kit.quad(p(i, r, a), p(i, r, b), p(i + 1, r, b), p(i + 1, r, a), skin);
    if (spokes) kit.quad(p(i, hub, a), p(i, hub, b), p(i + 1, hub, b), p(i + 1, hub, a), skin);
    for (const o of [a, b]) spokes ? kit.quad(p(i, hub, o), p(i, r, o), p(i + 1, r, o), p(i + 1, hub, o), skin) : kit.plane([[u + o, v, z], p(i, r, o), p(i + 1, r, o)], skin);
  }
  for (let i = 0; i < spokes; i++) kit.beam([u, v, z], p((i * sides) / spokes, hub, 0), wide * 0.4, 0.09, skin, { ends: false });
}
// One of Edison's machines: the armature lies between the feet of two upright magnets, which a heavy
// yoke joins at the top. The brushes are on the side of the wall, the pulley on that of the engine.
function dynamo(kit, u, v, way) {
  kit.box([u - 0.75, v - 0.5, 0], [u + 0.75, v + 0.5, 0.22], WOOD);
  for (const s of [-1, 1]) {
    kit.box([u - 0.36, v + s * 0.31 - 0.18, 0.22], [u + 0.36, v + s * 0.31 + 0.18, 0.78], IRON);
    kit.cylinder([u, v + s * 0.31], 0.78, 1.72, 0.17, 0.17, { sides: 14, skin: COPPER });
    for (const z of [0.78, 1.66]) kit.cylinder([u, v + s * 0.31], z, z + 0.06, 0.2, 0.2, { sides: 14, skin: DARK });
  }
  kit.box([u - 0.3, v - 0.52, 1.72], [u + 0.3, v + 0.52, 2.04], IRON);
  wheel(kit, u, v, 0.5, 0.15, 1.1, { skin: COPPER, sides: 14 });
  wheel(kit, u - way * 0.52, v, 0.5, 0.12, 0.16, { skin: BRASS, sides: 14 });
  wheel(kit, u + way * 0.66, v, 0.5, 0.2, 0.26, { skin: IRON, sides: 16 });
  for (const o of [-0.62, 0.5]) kit.box([u + way * o - 0.06, v - 0.12, 0.22], [u + way * o + 0.06, v + 0.12, 0.62], IRON);
}
// A belt from one pulley to another, both on shafts along u.
function belt(kit, u, [v0, z0, r0], [v1, z1, r1], wide) {
  const l = Math.hypot(v1 - v0, z1 - z0), a = Math.atan2(z1 - z0, v1 - v0), b = Math.acos((r0 - r1) / l);
  for (const s of [1, -1]) {
    const c = Math.cos(a + s * b), t = Math.sin(a + s * b), p = (o, v, z, r) => [u + o, v + r * c, z + r * t];
    kit.quad(p(-wide / 2, v0, z0, r0), p(wide / 2, v0, z0, r0), p(wide / 2, v1, z1, r1), p(-wide / 2, v1, z1, r1), "lamplit/brown");
  }
}
// A lamp on its cord: a pear of glass under a brass socket.
function lamp(kit, u, v, top, z) {
  kit.beam([u, v, top], [u, v, z + 0.16], 0.015, 0.015, "plain/black", { ends: false });
  kit.cylinder([u, v], z + 0.08, z + 0.17, 0.025, 0.025, { sides: 6, skin: BRASS });
  kit.lathe([u, v], [[0.012, z - 0.06], [0.045, z - 0.01], [0.045, z + 0.03], [0.022, z + 0.09]], { sides: 8, skin: "lamp/white" });
}

register("electric-station-1886", (kit, record, plan) => {
  const { w, d } = plan.q, h = w / 2, f = -d / 2, b = d / 2, EAVE = 3.9, RISE = 2, DOOR = 3.1, HEAD = 3, skin = { on: "boards", paint: "weathered", trim: "weathered", foot: "boards", storeys: 1, lit: 0.8 };
  const wall = kit.facade({ ...skin, bays: 0 }), side = kit.facade({ ...skin, window: "barn", bays: 3 }), rect = rectOf(0, 0, w, d), [p, q, r, s] = corners(rect);
  // The front has a true opening, through which one sees the machines.
  kit.wall(p, [-DOOR / 2, f], HEAD, wall);
  kit.wall([DOOR / 2, f], q, HEAD, wall);
  kit.wall(p, q, EAVE - HEAD, wall, { from: HEAD, foot: 0, gable: RISE });
  kit.wall(q, r, EAVE, side);
  kit.wall(r, s, EAVE, wall, { gable: RISE });
  kit.wall(s, p, EAVE, side);
  kit.gable(rect, EAVE, RISE, { over: 0.35, skin: "roof/shingle", trim: "weathered" });
  kit.quad([-h, f, 0], [h, f, 0], [h, b, 0], [-h, b, 0], WOOD);
  // The sill of the door, down to the ground.
  kit.quad([-DOOR / 2, f, -1.2], [DOOR / 2, f, -1.2], [DOOR / 2, f, 0], [-DOOR / 2, f, 0], "boards/weathered");
  // A vent along the ridge lets the heat out.
  kit.box([-0.45, -1, EAVE + RISE - 0.35], [0.45, 3.4, EAVE + RISE + 0.3], "boards/weathered", { top: false });
  kit.gable([-0.45, -1, 0.45, 3.4], EAVE + RISE + 0.3, 0.3, { over: 0.15, skin: "roof/shingle", trim: "weathered" });
  const stack = [h - 1.55, b - 0.7];
  kit.cylinder(stack, 4.6, 12.5, 0.27, 0.27, { sides: 12, skin: "plain/iron" });
  kit.fine(() => kit.cylinder(stack, 2, 4.9, 0.26, 0.26, { sides: 12, skin: IRON, cap: false }));
  kit.smoke(...stack, 12.5, 0.5, { coal: true });

  kit.fine(() => {
    // The boards within, in the light of the lamps.
    const o = 0.07, [l, m, n, k] = [-h + o, f + o, h - o, b - o];
    kit.quad([l, k, 0], [l, m, 0], [l, m, EAVE], [l, k, EAVE], WOOD);
    kit.quad([n, m, 0], [n, k, 0], [n, k, EAVE], [n, m, EAVE], WOOD);
    kit.plane([[l, k, 0], [n, k, 0], [n, k, EAVE], [0, k, EAVE + RISE - o], [l, k, EAVE]], WOOD);
    for (const t of [1, -1]) kit.plane([[t * n, m, EAVE], [t * n, k, EAVE], [0, k, EAVE + RISE - o], [0, m, EAVE + RISE - o]], WOOD);
    for (let v = f + 2.6; v < b - 1; v += 2.8) kit.beam([-h, v, EAVE], [h, v, EAVE], 0.14, 0.2, WOOD, { ends: false });

    // The boiler in its bricks along the back wall, with the fire door to the engine.
    kit.box([-h + 0.5, b - 2.2, 0], [h - 0.9, b - 0.35, 1.75], "lamplit/brick");
    kit.box([-h + 0.9, b - 1.85, 1.75], [h - 1.2, b - 0.75, 2.1], IRON);
    kit.box([-1.6, b - 2.26, 0.35], [-0.8, b - 2.2, 0.95], IRON);
    kit.box([-0.6, b - 2.26, 0.35], [0.2, b - 2.2, 0.95], IRON);
    kit.box([-1.45, b - 2.27, 0.28], [-0.95, b - 2.255, 0.33], "lamp/barn");
    kit.beam([0.6, b - 1.3, 2.1], [0.6, b - 1.3, 2.75], 0.12, 0.12, IRON, { ends: false });
    kit.beam([0.6, b - 1.3, 2.75], [0.6, 1.95, 2.75], 0.12, 0.12, IRON, { ends: false });
    kit.beam([0.6, 1.95, 2.75], [0.6, 1.95, 1.05], 0.12, 0.12, IRON, { ends: false });

    // One engine, lying along the shed. Its shaft has the fly wheel and a pulley for each dynamo.
    const [V, Z] = [0.2, 0.95];
    kit.box([0.25, V - 0.35, 0], [0.95, 2.6, 0.35], "lamplit/brick");
    kit.box([0.38, V - 0.3, 0.35], [0.82, 2.5, 0.72], IRON);
    kit.box([0.34, 1.6, 0.72], [0.86, 2.4, 1.16], DARK);
    kit.beam([0.6, 1.6, Z], [0.6, V + 0.1, Z], 0.07, 0.07, "lamplit/tin", { ends: false });
    kit.beam([-1.95, V, Z], [2.1, V, Z], 0.1, 0.1, "lamplit/tin");
    for (const u of [-0.55, 1.35]) kit.box([u - 0.09, V - 0.16, 0], [u + 0.09, V + 0.16, Z + 0.1], IRON);
    wheel(kit, 0, V, Z, 0.88, 0.2, { spokes: 6 });
    const DV = -3.6;
    for (const u of [-1.72, 1.86]) {
      const way = u < 0 ? 1 : -1, at = u - way * 0.66;
      wheel(kit, u, V, Z, 0.72, 0.28, { spokes: 5 });
      dynamo(kit, at, DV, way);
      belt(kit, u, [V, Z, 0.725], [DV, 0.5, 0.205], 0.24);
    }
    // The board on the wall with its switches, and the wires to it.
    kit.box([l, -2.6, 1.1], [l + 0.06, -0.7, 2.3], "lamplit/maroon");
    for (const v of [-2.3, -1.65, -1]) kit.box([l, v - 0.05, 1.35], [l + 0.12, v + 0.05, 1.75], BRASS);
    for (const v of [-2.3, -1]) kit.beam([l + 0.1, v, 2.3], [l + 0.1, v, EAVE], 0.03, 0.03, DARK, { ends: false });

    // Lamps in two rows, eleven of them as at the first showing. That was in the office of the company,
    // and how many hung in the shed is not known.
    for (let i = 0; i < 11; i++) lamp(kit, i % 2 ? 0.95 : -0.95, f + 0.9 + i * 0.72, EAVE + 0.6, 2.55 + 0.12 * (i % 3 === 0));

    // The doors stand open on both sides.
    const face = kit.onWall(p, q);
    for (const [x0, x1] of [[h - DOOR / 2 - 1.6, h - DOOR / 2 - 0.05], [h + DOOR / 2 + 0.05, h + DOOR / 2 + 1.6]]) {
      kit.bar(face, x0, x1, 0.05, HEAD, 0.07, "boards/weathered");
      for (const z of [0.3, HEAD - 0.4]) kit.bar(face, x0, x1, z, z + 0.16, 0.1, "plain/weathered");
    }
    kit.bar(face, h - DOOR / 2 - 1.6, h + DOOR / 2 + 1.6, HEAD + 0.02, HEAD + 0.12, 0.13, "plain/iron");
    kit.sign("SEATTLE ELECTRIC LIGHTING CO.", [-h + 0.45, f], [h - 0.45, f], HEAD + 0.38, 0.42, { board: "white", ink: "black" });
    // The two wires leave under the gable.
    for (const u of [-0.35, 0.35]) kit.cylinder([u, f - 0.18], EAVE + 0.75, EAVE + 0.92, 0.05, 0.05, { sides: 8, skin: "plain/bottle" });
    kit.beam([-0.5, f - 0.18, EAVE + 0.72], [0.5, f - 0.18, EAVE + 0.72], 0.08, 0.08, "plain/weathered");
    // Coal for the night at the back.
    kit.lathe([-h - 1.1, b - 1.6], [[1.1, kit.ground(-h - 1.1, b - 1.6)], [0.75, 0.35], [0, 0.75]], { sides: 9, skin: "coal/black" });
  });
});

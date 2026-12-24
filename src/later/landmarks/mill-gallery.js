// The Occidental Grocery before and after the year of the walk, and its neighbour across the alley.
//
// DE shows the building about 1865, with Kellogg's drug store and the gallery of E. M. Sammis.
// I shows it about 1883. fit_gallery.py measured it from both, and gallery.json has the sizes.
// The model of 1878, in between, is in seattle/builders/mill_row.py. What stands on a guess is
// said where it is drawn. The back of the building is in no photograph.
//
// Here s runs east from the northwest corner along the front, and t south along the west wall.
import { register } from "./index.js";
import { door, sash, wood } from "./commercial-1865.js";
import G from "../../../data/gallery.json" with { type: "json" };

// Walls, roof and chimneys, and the openings that did not change. The street of the walk lies
// half a metre above the foot of the walls in the photographs, so the record's floor does too.
function house(kit, d, floor, stacks) {
  const h = G.wide / 2, front = -d / 2, z = (e) => e - floor, white = wood(kit, "white");
  const a = [-h, front], b = [h, front], c = [h, d / 2], e = [-h, d / 2], o = G.over, eave = z(G.eave), rise = G.ridge - G.eave;
  kit.wall(a, b, eave, white);
  kit.wall(b, c, eave, white);
  kit.wall(c, e, eave, white, { gable: rise });
  kit.wall(e, a, eave, white);
  const l = -h - o, r = h + o, f = front - o, back = d / 2 + o, top = z(G.ridge), hip = [0, front + G.front, top], end = [0, back, top], roof = "roof/shingle";
  kit.plane([[l, f, eave], [r, f, eave], hip], roof);
  kit.plane([[r, f, eave], [r, back, eave], end, hip], roof);
  kit.plane([[l, back, eave], [l, f, eave], hip, end], roof);
  kit.eaves([[l, f], [r, f], [r, back], [l, back]], eave, { over: o });
  for (const [s, t, high, wide] of stacks) kit.chimney([h - s, front + t], top - 1, z(high), { wide, deep: wide });
  const north = kit.onWall(a, b), west = kit.onWall(b, c), x = (s) => G.wide - s;
  kit.fine(() => {
    sash(kit, north, x(G.a0), x(G.a1), z(G.sash_sill), z(G.sash));
    sash(kit, north, x(G.b0), x(G.b1), z(G.studio_sill), z(G.studio), { across: 6 });
    sash(kit, west, G.e0, G.e1, z(G.side_sill), z(G.side), { up: 2 });
    sash(kit, west, G.f0, G.f1, z(G.side_sill), z(G.side), { up: 2 });
  });
  return { h, front, z, x, a, b, c, north, west };
}
const chimney = [G.chimney_s, G.chimney_t, G.chimney_top, 0.45], second = [G.second_s, G.second_t, G.second_top, 0.4];

register("sammis-gallery-1865", (kit, record, { q: { d } }) => {
  const { h, front, z, x, a, b, north, west } = house(kit, d, record.floor, [chimney]);
  // The skylight lies on the front slope, from corner to corner as DE has it.
  const lift = 0.09, glass = [[6.04, 0.08], [2.88, 0.18], [2.95, 2.71], [5.95, 2.8]];
  const slope = (t) => z(G.eave) + ((t + G.over) / (G.front + G.over)) * (G.ridge - G.eave) + lift;
  const at = ([s, t], up = 0) => [h - s, front + t, slope(t) + up];
  kit.plane(glass.map((p) => at(p)), "tinroof/tin");
  kit.fine(() => {
    const [p, q, r, u] = glass, mix = (m, n, k) => m.map((v, i) => v + (n[i] - v) * k);
    for (let i = 0; i <= 10; i++) kit.beam(at(mix(p, q, i / 10), 0.01), at(mix(u, r, i / 10), 0.01), 0.05, 0.05, "plain/white");
    for (const [m, n] of [[p, q], [u, r]]) kit.beam(at(m), at(n), 0.12, 0.12, "plain/weathered");
    sash(kit, north, x(G.c0), x(G.c1), z(G.sash_sill), z(G.sash));
    // Two doors and two windows that stand out from the wall like boxes.
    door(kit, north, x(8.0), x(6.62), z(-49.21), { glass: 1.6, leaf: "plain/brown" });
    kit.bar(north, x(3.7) - 0.1, x(2.13) + 0.1, 0, z(-49.23) + 0.12, 0.05, "plain/white", { under: false });
    kit.bar(north, x(3.7), x(2.13), 0.04, z(-49.23), 0.06, "plain/black", { ends: false, top: false, under: false });
    for (const [s0, s1] of [[5.45, 4.05], [1.75, 0.35]]) {
      const l = x(s0), r = x(s1), low = z(-51.09), high = z(-49.28);
      kit.bar(north, l, r, 0, high + 0.14, 0.35, "plain/white");
      const face = kit.onWall([a[0], a[1] - 0.35], [b[0], b[1] - 0.35]);
      sash(kit, face, l + 0.1, r - 0.1, low, high, { across: 2, up: 2 });
      const side = kit.onWall([a[0] + r, a[1] - 0.35], [a[0] + r, a[1]]);
      sash(kit, side, 0.1, 0.27, low, high, { across: 1, up: 2 });
    }
    kit.letters("VARIETY STORE.", [a[0] + x(8.75), front - 0.12], [a[0] + x(5.0), front - 0.12], z(-49.15), 0.42, { ink: "white", board: "black" });
    kit.letters("KELLOGG & BRO.", [a[0] + x(4.3), front - 0.12], [a[0] + x(1.58), front - 0.12], z(-48.78), 0.34, { ink: "white", board: "black" });
    kit.letters("DRUGGISTS", [a[0] + x(4.3), front - 0.12], [a[0] + x(1.58), front - 0.12], z(-49.11), 0.33, { ink: "white", board: "black" });
    // The door of the studio stands open.
    kit.bar(west, G.d0 - 0.09, G.d1 + 0.09, z(-48.15), z(G.door) + 0.1, 0.04, "plain/white");
    kit.bar(west, G.d0, G.d1, z(-48.15), z(G.door), 0.05, "plain/black", { ends: false, top: false, under: false });
  });
  // The stair up the alley, boarded on its outer side.
  const out = 1, u = h + out, low = Math.min(kit.ground(u, front + 1), kit.ground(u, front + 6)) - 0.2, land = z(-48.15);
  const line = [[1.2, low], [6.46, low], [6.46, z(-47.69)], [4.46, z(-47.69)], [1.2, z(-50.38)]];
  kit.plane(line.map(([t, y]) => [u, front + t, y]), "boards/canvas");
  kit.plane([...line].reverse().map(([t, y]) => [u - 0.04, front + t, y]), "boards/weathered");
  kit.box([h, front + 4.6, land - 0.15], [u - 0.04, front + 6.46, land], "deck/plank", { under: true });
  kit.fine(() => {
    for (let i = 0; i < 17; i++) {
      const t = 0.35 + i * 0.25, y = (land * (i + 1)) / 17;
      kit.box([h, front + t, y - 0.05], [u - 0.04, front + t + 0.27, y], "deck/plank", { under: true });
    }
  });
  kit.solid(h, front + 0.3, u + 0.05, front + 6.46);
});

register("occidental-grocery-1883", (kit, record, { q: { d } }) => {
  const { h, front, z, x, a, b, c, north, west } = house(kit, d, record.floor, [chimney, second, [G.wide / 2, 13.9, -42.24, 0.42]]);
  const deck = z(-48.6), rail = z(-47.92), post = "plain/white", w = G.wide;
  // The floor of the balcony covers the walk. The rail stands back from its edge.
  kit.box([-h - 0.05, front - 2.8, deck - 0.32], [h + 0.05, front, deck], "plain/white", { under: true });
  for (const s of [0.1, 3.05, 5.9, 8.76]) {
    kit.post([h - s, front - 2.72], Math.min(-0.2, kit.ground(h - s, front - 2.72) - 0.2), deck - 0.3, 0.14, post);
    kit.solid(h - s - 0.08, front - 2.8, h - s + 0.08, front - 2.64);
  }
  kit.fine(() => {
    const v = front - 1.55, stand = [0.05, 1.62, 3.05, 3.62, 6.05, 7.7, w - 0.05];
    for (const s of stand) kit.post([h - s, v], deck, rail, 0.11, post);
    for (const y of [deck + 0.1, rail]) {
      kit.beam([-h, v, y], [h, v, y], 0.07, 0.07, post);
      for (const u of [-h + 0.05, h - 0.05]) kit.beam([u, v, y], [u, front, y], 0.07, 0.07, post);
    }
    const cross = (p, q) => {
      kit.beam([...p, deck + 0.12], [...q, rail], 0.05, 0.05, post);
      kit.beam([...p, rail], [...q, deck + 0.12], 0.05, 0.05, post);
    };
    stand.slice(1).forEach((s, i) => stand[i] === 3.62 || cross([h - stand[i], v], [h - s, v]));
    for (const u of [-h + 0.05, h - 0.05]) cross([u, v], [u, front]);
    const board = [[h - 6.06, v - 0.1], [h - 3.58, v - 0.1]];
    kit.bar(kit.onWall(...board), -0.06, 2.54, deck + 0.06, deck + 0.74, 0.02, "plain/black");
    kit.letters("OCCIDENTAL", ...board, deck + 0.4, 0.3, { board: "white" });
    kit.letters("GROCERY.", ...board, deck + 0.1, 0.3, { board: "white" });
    // Upstairs the west sash is a door to the balcony.
    door(kit, kit.onWall(a, b, deck), x(G.c0), x(G.c1), G.sash + 48.6, { leaf: "plain/brown" });
    // The shops as I shows them between the posts. The leaves of the doors are a guess.
    for (const [s0, s1, across] of [[1.35, 0.27, 2], [3.7, 2.92, 1], [5.1, 3.9, 2], [7.2, 5.85, 2]]) sash(kit, north, x(s0), x(s1), 0.55, 2.35, { across, up: 2 });
    for (const [s0, s1] of [[2.75, 1.45], [8.5, 7.4]]) door(kit, north, x(s0), x(s1), 2.35, { glass: 1.4, leaf: "plain/brown" });
    kit.bar(north, 0, w, 2.5, 2.7, 0.1, post);
    // The stair is gone. The door at its head has been cut down to a window, and the
    // boards of its foot are dark below it.
    sash(kit, west, G.d0, G.d1, z(-47.63), z(G.door), { across: 2, up: 2 });
    kit.bar(west, G.d0 - 0.4, G.d1 + 0.1, z(-48), z(-47.8), 0.03, "plain/weathered");
    const sign = (text, y, high) => kit.letters(text, [b[0] + 0.1, b[1] + 0.22], [c[0] + 0.1, b[1] + 2.5], z(y), high, { ink: "white", board: "black" });
    sign("G. W. KIMBALL CARPENTER", -49.99, 0.24);
    sign("& JOBBING SHOP", -50.25, 0.25);
    kit.bar(west, 0.26, 0.63, z(-50.72), z(-50.3), 0.05, "plain/white");
  });
});

// The gable at the right edge of DE. Its corner, eave, rake and window are measured on the corner
// of the lot of 1884. The low shop S389 of 1878 has the same eave and ridge within 80 cm and may be
// the same building with a new front. The other half mirrors what the picture shows.
register("alley-gable-1865", (kit, record, { q: { w, d } }) => {
  const h = w / 2, front = -d / 2, z = (e) => e - record.floor, eave = z(-48.05), rise = 0.75 * h, wall = wood(kit, "grey", { trim: "white" });
  const a = [-h, front], b = [h, front], c = [h, d / 2], e = [-h, d / 2];
  kit.wall(a, b, eave, wall, { gable: rise });
  kit.wall(b, c, eave, wall);
  kit.wall(c, e, eave, wall, { gable: rise });
  kit.wall(e, a, eave, wall);
  kit.gable([...a, ...c], eave, rise, { over: 0.24, ends: [0.24, 0.1], trim: "grey" });
  kit.fine(() => {
    const p = kit.onWall(a, b);
    for (const [l, r] of [[0.64, 1.6], [w - 1.6, w - 0.64]]) sash(kit, p, l, r, z(-51.0), z(-48.75), { across: 2, up: 4, trim: "plain/grey" });
    door(kit, p, h - 0.55, h + 0.55, 2.2, { trim: "plain/grey", leaf: "plain/grey" });
    // The eaves turn the corner of the front for half a metre.
    for (const l of [-0.2, w - 0.5]) kit.bar(p, l, l + 0.7, eave - 0.3, eave - 0.1, 0.24, "plain/grey");
  });
});

// No. 17 on the map of 1884, two floors high. I shows its front from the alley as far as the second
// sash, and cuts off the roof above the soffit. The rest of the front repeats what is seen. The roof is a guess.
register("mill-17", (kit, record, { q: { w, d } }) => {
  const h = w / 2, front = -d / 2, z = (e) => e - record.floor, high = z(-43.35), wall = wood(kit, "white");
  const a = [-h, front], b = [h, front], c = [h, d / 2], e = [-h, d / 2], edge = front - 2.55;
  kit.wall(a, b, high, wall);
  kit.wall(b, c, high, wall);
  kit.wall(c, e, high, wall);
  kit.wall(e, a, high, wall);
  kit.hip([...a, ...c], high, 1.7, { over: 0.4 });
  const top = z(-48.24), low = z(-48.85);
  kit.plane([[-h, edge, low], [h, edge, low], [h, front, top], [-h, front, top]], "roof/shingle");
  kit.plane([[h, edge, low - 0.03], [-h, edge, low - 0.03], [-h, front, top - 0.03], [h, front, top - 0.03]], "deck/weathered");
  for (const u of [-h + 0.1, 0, h - 0.1]) {
    kit.post([u, edge + 0.08], Math.min(-0.2, kit.ground(u, edge) - 0.2), low, 0.14, "plain/weathered");
    kit.solid(u - 0.08, edge, u + 0.08, edge + 0.16);
  }
  kit.fine(() => {
    kit.beam([-h, edge, low - 0.05], [h, edge, low - 0.05], 0.06, 0.16, "plain/white");
    const p = kit.onWall(a, b);
    kit.bar(p, 0, w, z(-43.97), high, 0.12, "plain/white");
    // From the east wall: a pair of sashes over a wide window.
    for (const l of [1.08, 2.02]) for (const x of [l, w - l - 0.75]) sash(kit, p, x, x + 0.75, z(-47.05), z(-45.36), { up: 2 });
    for (const [l, r] of [[0.65, 2.6], [w - 2.6, w - 0.65]]) sash(kit, p, l, r, z(-51.0), z(-48.85), { across: 3, up: 3 });
    for (const l of [0.05, w - 0.5]) kit.bar(p, l, l + 0.45, 0, z(-48.4), 0.1, "plain/white", { under: false });
    door(kit, p, h - 0.55, h + 0.55, 2.3, { glass: 1.3, leaf: "plain/brown" });
  });
});

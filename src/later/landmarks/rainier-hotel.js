// The Rainier Hotel, Fifth to Sixth between Columbia and Marion, architect Charles
// Saunders, put up in eighty days after the fire of 1889. All of wood, shingled, a U open
// to the east. Taken down in 1910.
//
// Measured: the plan and the storeys, off the Sanborn map of 1893. The front follows two
// photographs by La Roche from the north west and one by Warner from the south west. The
// heights are measured on photograph CX, which has the whole front above its bank of earth. The
// south side and the two ends toward Sixth are read from photograph DA: the map gives those ends a
// storey less, but there the ridge and the eave run through. Guessed: the yard, the colours.
import { register } from "./index.js";
import { corners, dormers, gambrel, volume } from "./public-parts.js";

register("rainier-hotel", (kit) => {
  const first = 3.7, each = 3.05, eave = first + 2 * each, trim = "tan", roof = "roof/shingle";
  const body = kit.facade({ on: "shingles", paint: "weathered", trim, storeys: 3, first, window: "sash", every: 3, lit: 0.45, belts: true });
  const front = kit.facade({ ...body, window: "pair", every: 3.8 });
  const small = kit.facade({ on: "shingles", paint: "weathered", trim, window: "pair", bays: 1, lit: 0.4 });

  // The gables of the roof and the ends toward Sixth are of darker shingles.
  const dark = kit.facade({ ...body, paint: "brown", window: "pair", every: 3.2 });
  const peaks = { rise: 4.3, high: 0.9, deep: 2.4, over: 0.35, out: 0.45, z: eave, skin: roof };

  // The wings run back up the hill with one ridge. A great gambrel to Fifth, another to Sixth.
  for (const [l, r, s] of [[-26.5, -15.2, -1], [16.2, 27.4, 1]]) {
    const f = -33.6, b = s < 0 ? 11.6 : 10.8, rise = 7.6, mid = (l + r) / 2;
    const top = gambrel(kit, [l, f, r, b], eave, { rise, over: 0.6, ends: [0.7, 0.4], trim, knee: 0.56, step: 0.42 });
    kit.wall([l, f], [r, f], eave, { ...front, bays: 3 }, { top });
    kit.wall([r, b], [l, b], eave, { ...dark, bays: 3 }, { top });
    kit.wall([r, f], [r, b], eave, { ...body, bays: 13 });
    kit.wall([l, b], [l, f], eave, { ...body, bays: 13 });
    // Three windows in the gable under one arch, and a course of shingles below them.
    kit.fine(() => {
      const p = kit.onWall([l, f], [r, f], eave), w = (r - l) / 2;
      kit.bar(p, 0, 2 * w, -0.05, 0.25, 0.3, "plain/" + trim);
      for (const x of [-1.25, 0, 1.25]) {
        kit.bar(p, w + x - 0.52, w + x + 0.52, 0.9, x ? 2.75 : 3.1, 0.07, "plain/" + trim);
        kit.bar(p, w + x - 0.4, w + x + 0.4, 1, x ? 2.62 : 2.98, 0.09, "plain/black");
      }
      kit.arch([l, f], [r, f], { at: w, foot: eave, wide: 4, high: 3.5, thick: 0.25, out: 0.1, skin: "plain/" + trim, sides: 12, head: 1 });
    });
    // Dormers in the lower slope of the north side, and in the court.
    const list = [];
    for (let v = f + 5.5; v < (s < 0 ? b : -1.2) - 1; v += 5.2) list.push([l + 0.75, v]);
    dormers(kit, list, "left", { wide: 2.4, high: 2, rise: 1.6, deep: 2.8, z: eave + 0.7, facade: small, skin: roof });
    kit.chimney([mid - s * 2, -20], eave + 5, eave + 8.6, { wide: 1.4, deep: 0.8 });
    if (s < 0) {
      dormers(kit, [-13, -7.5, -2].map((v) => [r - 0.75, v]), "right", { wide: 2.4, high: 2, rise: 1.6, deep: 2.8, z: eave + 0.7, facade: small, skin: roof });
      kit.dormer([r + 0.05, 6.4], "right", { ...peaks, wide: 6.2, facade: { ...dark, bays: 2 } });
      // The archway for wagons under the north wing.
      kit.fine(() => {
        const [g, e] = [[l, 2.6], [l, -1.2]], p = kit.onWall(g, e);
        kit.bar(p, 0.3, 3.5, kit.ground(l, 0), 2.6, 0.03, "plain/black");
        kit.arch(g, e, { at: 1.9, foot: 0, wide: 3.2, high: 3.4, thick: 0.3, out: 0.06, skin: "plain/" + trim });
      });
    } else {
      // The south side as DA has it: three gables of dark shingles flush with the wall, a wider one
      // in the middle over a whole storey that stands out, and two small dormers between them.
      for (const [v, wide] of [[-29.5, 6.4], [-18.9, 6.6], [5.9, 5.8]]) kit.dormer([r + 0.05, v], "right", { ...peaks, wide, facade: { ...dark, bays: 2 } });
      kit.dormer([r + 0.6, -9.2], "right", { wide: 12.4, high: each, rise: 5.7, deep: 2, over: 0.4, out: 0.5, z: first + each, skin: roof, facade: { ...dark, bays: 4 } });
      for (const v of [-25.1, 0.3]) kit.dormer([r - 0.5, v], "right", { wide: 2.8, high: 1.6, rise: 1.4, deep: 2.6, z: eave + 0.2, facade: { ...dark, bays: 1 }, skin: roof });
    }
  }
  // The round tower on the inner corner of the north wing.
  kit.turret({ at: [-17.4, -32.4], wide: 4.3, sides: 16, from: 0, high: eave + 4.3, facade: { ...body, storeys: 4, bays: 6, belts: true }, roof: "cone", rise: 5.2, skin: roof, trim, over: 0.45, finial: 0.8 });

  // The long middle, set back, its roof across.
  const mid = [-15.4, -29.8, 16.4, -17];
  volume(kit, mid, 0, eave, { all: { ...body, every: 3.2 }, left: null, right: null }, { roof: "gable", ridge: "across", rise: 6.2, over: 0.5, ends: [0, 0], trim });
  dormers(kit, [-12, -7.8, 11.6].map((u) => [u, mid[1] + 0.8]), "front", { wide: 2.4, high: 2, rise: 1.5, deep: 3, z: eave + 0.7, facade: small, skin: roof });
  dormers(kit, [-11, -5, 1, 7, 13].map((u) => [u, mid[3] - 0.8]), "back", { wide: 2.2, high: 1.8, rise: 1.4, deep: 3, z: eave + 0.7, facade: small, skin: roof });
  for (const u of [-10, 12.4]) kit.chimney([u, -23.4], eave + 4.6, eave + 7.3, { wide: 1.6, deep: 0.8 });
  // Before it the entrance bay with an open loggia, the flat-topped lookout and the square tower.
  const bay = [-5.4, -31.6, 4.2, -29];
  volume(kit, bay, 0, eave + 0.4, { all: { ...front, bays: 0 }, front: { ...front, bays: 2 }, back: null }, { roof: "none", trim });
  kit.flat(corners(bay), eave + 0.4, "deck/plank");
  for (const u of [-5.2, -2.9, -0.6, 1.7, 4]) kit.post([u, bay[1] + 0.2], eave + 0.4, eave + 3, 0.26, trim);
  kit.lean([bay[0], bay[1], bay[2], bay[3] + 1.4], eave + 3, eave + 4.6, { up: "back", over: 0.4, trim });
  kit.fine(() => kit.rail([bay[0], bay[1] + 0.1], [bay[2], bay[1] + 0.1], eave + 0.4, { skin: trim, pattern: "spindles", high: 0.95 }));
  kit.turret({ at: [-7.2, -30.6], wide: 3.6, sides: 8, from: 0, high: eave + 6.2, facade: { ...body, storeys: 4, bays: 1 }, roof: "flat", trim });
  kit.fine(() => {
    const ring = Array.from({ length: 8 }, (_, i) => [-7.2 + 2 * Math.cos((i + 0.5) * Math.PI / 4), -30.6 + 2 * Math.sin((i + 0.5) * Math.PI / 4)]);
    kit.band(ring, eave + 6, eave + 6.3, 0.18, "plain/" + trim);
    ring.forEach((p, i) => kit.rail(p, ring[(i + 1) % 8], eave + 6.3, { skin: trim, high: 0.9 }));
  });
  const at = [5.9, -30.6];
  kit.turret({ at, wide: 3.8, sides: 4, from: 0, high: eave + 2.6, facade: { ...body, storeys: 3, bays: 1, window: "pair" }, roof: "none" });
  kit.belfry({ at, wide: 3.9, from: eave + 2.6, high: 2.8, skin: trim, roof: "spire", rise: 3.6, posts: 3, bell: false, finial: 0.8 });

  // The veranda along the whole front and round both wings, with the porch for carriages
  // and a balcony before the middle.
  const v = { trim, storeys: 1, eave: 2.95, rise: 0.75, floor: "deck/plank", foot: "lattice" };
  kit.veranda([-29.6, -36.6, 30, -33.6], { ...v, open: { front: true, left: true, right: true }, gap: 0 });
  kit.veranda([-29.6, -33.5, -26.5, -17.6], { ...v, open: { left: true, back: true }, steps: "back" });
  kit.veranda([27.4, -33.5, 30, -1.4], { ...v, open: { right: true, back: true }, steps: "back" });
  for (const r of [[-15.2, -33.6, -7, -29.8], [4, -33.6, 16.2, -29.8]]) {
    kit.flat(corners(r), -0.06, "deck/plank");
    kit.flat(corners(r), 3.95, "tinroof/tin");
  }
  const g = [-5.6, -36.6, 5, -31.6];
  kit.flat(corners(g), 4.1, "deck/plank");
  for (const u of [-5.4, -2, 1.4, 4.8]) kit.post([u, -36.4], 4.1, 6.8, 0.2, trim);
  kit.lean(g, 6.8, 7.8, { up: "back", over: 0.4, trim });
  kit.fine(() => kit.rail([g[0], g[1] + 0.1], [g[2], g[1] + 0.1], 4.1, { skin: trim, pattern: "spindles", high: 0.95 }));
  const cover = [-4.4, -42.6, 3.6, -36.9];
  for (const u of [cover[0] + 0.3, cover[2] - 0.3]) for (const w of [cover[1] + 0.3, cover[1] + 3]) kit.post([u, w], kit.ground(u, w) - 0.2, 3.7, 0.45, trim);
  kit.box([cover[0], cover[1], 3.3], [cover[2], cover[3] + 0.4, 3.75], "plain/" + trim, { under: true });
  kit.hip(cover, 3.75, 1.5, { over: 0.5, trim, deck: 0.3 });
  kit.fine(() => {
    for (const u of [cover[0] + 0.3, cover[2] - 0.3]) for (const s of [1, -1]) kit.beam([u, cover[1] + (s > 0 ? 0.5 : 2.9), 2.4], [u, cover[1] + (s > 0 ? 1.3 : 2.1), 3.3], 0.12, 0.12, "plain/" + trim);
  });

  // The kitchen, the dining room and the laundry in the yard.
  const low = kit.facade({ on: "clapboard", paint: "brown", trim, window: "sash", every: 3.4, lit: 0.3 });
  volume(kit, [-13.8, -16.6, -3, -4.6], 0, 4, { all: low, front: null }, { roof: "flat", trim });
  volume(kit, [-3, -17, 6.2, -11.6], 0, 3.8, { all: low, front: null, left: null }, { roof: "flat", trim });
  volume(kit, [-1.6, -9.4, 6.8, 3.8], 0, 4.6, low, { roof: "gable", rise: 2, trim });
  kit.stack([1, -5], 0, 13, { wide: 1.3, skin: "darkbrick" });
});

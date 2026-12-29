// The Rainier Hotel, Fifth to Sixth between Columbia and Marion, architect Charles
// Saunders, put up in eighty days after the fire of 1889. All of wood, shingled, a U open
// to the east. Taken down in 1910.
//
// Measured: the plan and the storeys, off the Sanborn map of 1893. The front follows two
// photographs by La Roche from the north west and one by Warner from the south west. The
// heights are measured on photograph CX, which has the whole front above its bank of earth. So
// are the towers, the lookout, the loggia, the balcony and every window of the west front above
// the veranda, to about 0.4 m. In CX the wall below the eaves is pale and the gables, the roofs
// and the middle are dark. The south side and the two ends toward Sixth are read from photograph
// DA: the map gives those ends a storey less, but there the ridge and the eave run through.
// Guessed: the yard, the colours.
import { register } from "./index.js";
import { opening } from "./church-parts.js";
import { corners, dormers, gambrel, volume } from "./public-parts.js";

register("rainier-hotel", (kit) => {
  const first = 3.7, each = 3.05, eave = first + 2 * each, trim = "tan", roof = "roof/shingle", pale = "buff";
  const body = kit.facade({ on: "shingles", paint: pale, trim: "white", storeys: 3, first, window: "sash", every: 3, lit: 0.45, belts: true });
  const dark = kit.facade({ on: "shingles", paint: "weathered", trim, storeys: 3, first, window: "sash", bays: 0, lit: 0.45 });
  // The front of the photograph: a wall without windows, and each window where it is. pane()
  // takes the middle of a window along the front, its width, its sill and its head.
  const blank = { ...body, bays: 0 };
  const pane = (v, u, w, sill, head, more) => opening(kit, [u - 3, v], [u + 3, v], { x: 3, y: sill, w, h: head - sill, trim: "white", bars: [1, 2], lit: 0.4, ring: 0.12, ...more });
  const two = [4.4, 6.35], three = [7.9, 9.7], high = [8.7, 9.65];
  const small = kit.facade({ on: "shingles", paint: "weathered", trim, window: "pair", bays: 1, lit: 0.4 });

  // The gables of the roof and the ends toward Sixth are of darker shingles.
  const gabled = kit.facade({ ...body, paint: "brown", window: "pair", every: 3.2 });
  const peaks = { rise: 4.3, high: 0.9, deep: 2.4, over: 0.35, out: 0.45, z: eave, skin: roof };

  // The wings run back up the hill with one ridge. A great gambrel to Fifth, another to Sixth.
  for (const [l, r, s] of [[-26.5, -15.2, -1], [16.2, 27.4, 1]]) {
    const f = -33.6, b = s < 0 ? 11.6 : 10.8, rise = 7.6, mid = (l + r) / 2;
    const top = gambrel(kit, [l, f, r, b], eave, { rise, over: 0.6, ends: [0.7, 0.4], trim, knee: 0.56, step: 0.42 });
    kit.wall([l, f], [r, f], eave, blank);
    kit.wall([l, f], [r, f], 0.1, dark, { from: eave, foot: 0, relief: false, top: top.map(([x, y]) => [x, y - eave]) });
    kit.wall([r, b], [l, b], eave, { ...gabled, bays: 3 }, { top });
    // S: a window at each side of a small high one, and a pair beyond. N: three together, then
    // the small one, and the last beside the round tower.
    const rows = s > 0 ? [[17.2, 1.05], [19.4, 1.1], [23.74, 1.1], [25.9, 1.1]] : [[-26, 0.9], [-24.7, 0.85], [-23.4, 0.9], [-19.9, 0.95]];
    for (const [x, w] of rows) for (const [y0, y1] of [two, three]) pane(f, x, w, y0, y1);
    for (const y of [5.4, 8.7]) pane(f, s > 0 ? 21.43 : -21.8, 1.1, y, y + 0.95);
    for (const x of s > 0 ? [18, 21.6, 25.2] : [-24.7, -20.8]) pane(f, x, 1.5, 0.7, 2.5, { bars: [2, 2] });
    kit.wall([r, f], [r, b], eave, { ...body, bays: 13 });
    kit.wall([l, b], [l, f], eave, { ...body, bays: 13 });
    // The window of the gable: a round head over a panel, with a pair at each side, on a sill of
    // boards. In the north gable three stand under one arch.
    kit.fine(() => {
      const p = kit.onWall([l, f], [r, f], eave);
      kit.bar(p, 0, r - l, -0.05, 0.25, 0.3, "plain/" + trim);
      if (s > 0) kit.bar(p, 1.9, 9.3, 0.62, 0.88, 0.2, "plain/" + trim);
    });
    if (s > 0) {
      for (const [x, w] of [[19.62, 1.6], [23.5, 1.85]]) pane(f, x, w, 10.95, 12.4, { bars: [2, 2] });
      pane(f, 21.57, 1.5, 12.45, 13.6, { head: "round", bars: [3, 1] });
      kit.fine(() => kit.bar(kit.onWall([l, f], [r, f]), 4.5, 6.3, 10.95, 12.3, 0.12, "shingles/weathered"));
    } else {
      for (const x of [-23.2, -22.05, -20.95]) pane(f, x, 0.95, 10.85, 12.35);
      kit.arch([l, f], [r, f], { at: -22.05 - l, foot: 12.4, wide: 2.1, high: 1.2, thick: 0.2, out: 0.1, skin: "plain/" + trim, sides: 12 });
    }
    // Dormers in the lower slope of the north side, and in the court.
    const list = [];
    for (let v = f + 5.5; v < (s < 0 ? b : -1.2) - 1; v += 5.2) list.push([l + 0.75, v]);
    dormers(kit, list, "left", { wide: 2.4, high: 2, rise: 1.6, deep: 2.8, z: eave + 0.7, facade: small, skin: roof });
    kit.chimney([mid - s * 2, -20], eave + 5, eave + 8.6, { wide: 1.4, deep: 0.8 });
    // At the foot of each gable a pair of sashes, and three in the broad one.
    const sash = (u, v) => opening(kit, [u, v - 3], [u, v + 3], { x: 3, y: eave + 0.3, w: 1.0, h: 1.6, trim: "white", bars: [1, 2], lit: 0.4, ring: 0.12 });
    if (s < 0) {
      dormers(kit, [-13, -7.5, -2].map((v) => [r - 0.75, v]), "right", { wide: 2.4, high: 2, rise: 1.6, deep: 2.8, z: eave + 0.7, facade: small, skin: roof });
      kit.dormer([r + 0.05, 6.4], "right", { ...peaks, wide: 6.2, facade: { ...gabled, bays: 0 } });
      sash(r + 0.05, 5.0), sash(r + 0.05, 7.8);
      // The archway for wagons under the north wing.
      kit.fine(() => {
        const [g, e] = [[l, 2.6], [l, -1.2]], p = kit.onWall(g, e);
        kit.bar(p, 0.3, 3.5, kit.ground(l, 0), 2.6, 0.03, "plain/black");
        kit.arch(g, e, { at: 1.9, foot: 0, wide: 3.2, high: 3.4, thick: 0.3, out: 0.06, skin: "plain/" + trim });
      });
    } else {
      // The south side as DA has it: three gables of dark shingles flush with the wall, a wider one
      // in the middle over a whole storey that stands out, and two small dormers between them.
      for (const [v, wide] of [[-29.5, 6.4], [-18.9, 6.6], [5.9, 5.8]]) kit.dormer([r + 0.05, v], "right", { ...peaks, wide, facade: { ...gabled, bays: 0 } });
      for (const v of [-29.5, -18.9, 5.9]) sash(r + 0.05, v - 1.4), sash(r + 0.05, v + 1.4);
      for (const v of [-12.5, -9.2, -5.9]) sash(r + 0.6, v);
      kit.dormer([r + 0.6, -9.2], "right", { wide: 12.4, high: each, rise: 5.7, deep: 2, over: 0.4, out: 0.5, z: first + each, skin: roof, facade: { ...gabled, bays: 4 } });
      for (const v of [-25.1, 0.3]) kit.dormer([r - 0.5, v], "right", { wide: 2.8, high: 1.6, rise: 1.4, deep: 2.6, z: eave + 0.2, facade: { ...gabled, bays: 1 }, skin: roof });
    }
  }
  // The round tower on the inner corner of the north wing.
  kit.turret({ at: [-17.4, -32.4], wide: 4.3, sides: 16, from: 0, high: 16.15, facade: { ...body, storeys: 5, bays: 8, belts: true, window: "pair" }, roof: "cone", rise: 4.2, skin: roof, trim, over: 0.45, finial: 0.8 });

  // The long middle, set back, its roof across.
  const mid = [-15.4, -29.8, 16.4, -17];
  volume(kit, mid, 0, eave, { all: { ...body, every: 3.2 }, front: blank, left: null, right: null }, { roof: "gable", ridge: "across", rise: 5.4, over: 0.5, ends: [0, 0], trim });
  // Dormers with flat roofs, three north of the middle and two south of it.
  const flatDormer = (u, w) => {
    const v = mid[1] + 0.35, z = eave + 0.75;
    kit.box([u - w / 2 - 0.3, v, z], [u + w / 2 + 0.3, v + 4.5, z + 2.65], "shingles/weathered");
    kit.box([u - w / 2 - 0.45, v - 0.2, z + 2.65], [u + w / 2 + 0.45, v + 4.5, z + 2.85], "roof/shingle", { under: true });
    pane(v, u, w, z + 0.45, z + 2.3, { bars: [2, 2] });
  };
  for (const [u, w] of [[-14.3, 1.7], [-11.73, 1.7], [-9.1, 1.8], [9.28, 2.6], [13.7, 2.1]]) flatDormer(u, w);
  for (const [u, w] of [[-15, 0.9], [-10.83, 0.9], [-8.27, 0.9], [9.35, 0.9], [11.5, 1], [14.44, 1]]) for (const [y0, y1] of [two, three]) pane(mid[1], u, w, y0, y1);
  for (const [u, w] of [[-12.8, 1.15], [6.95, 0.8]]) for (const y of [5.4, 8.7]) pane(mid[1], u, w, y, y + 0.9);
  for (const u of [-14, -10.5, -7.6, 8, 11.5, 14.5]) pane(mid[1], u, 1.3, 0.7, 2.5, { bars: [2, 2] });
  dormers(kit, [-11, -5, 1, 7, 13].map((u) => [u, mid[3] - 0.8]), "back", { wide: 2.2, high: 1.8, rise: 1.4, deep: 3, z: eave + 0.7, facade: small, skin: roof });
  for (const u of [-10, 12.3]) kit.chimney([u, -23.4], eave + 4.2, eave + 6.8, { wide: 1.6, deep: 0.8 });
  // Before it the middle, dark from the balcony to the ridge: a loggia of four arches, a slot of
  // light above it, a broad window under a hood below. The lookout stands on its north half.
  const bay = [-6.6, -31.6, 6.2, -23.5], up = 15.2, loggia = [11.5, 13.05];
  const [L, R] = [-4.75, 3];
  kit.wall([bay[2], bay[1]], [bay[2], bay[3]], up - 0.6, { ...dark, storeys: 4 });
  kit.wall([bay[0], bay[3]], [bay[0], bay[1]], up - 0.6, { ...dark, storeys: 4 });
  kit.wall([bay[0], bay[1]], [bay[2], bay[1]], loggia[0], { ...dark, storeys: 3 });
  kit.wall([bay[0], bay[1]], [L, bay[1]], loggia[1] - loggia[0], dark, { from: loggia[0], foot: 0, relief: false });
  kit.wall([R, bay[1]], [bay[2], bay[1]], loggia[1] - loggia[0], dark, { from: loggia[0], foot: 0, relief: false });
  kit.wall([bay[0], bay[1]], [bay[2], bay[1]], up - 0.6 - loggia[1], dark, { from: loggia[1], foot: 0, relief: false });
  // Behind the arches a gallery with a back wall and windows.
  const deep = bay[1] + 1.9;
  kit.flat(corners([L, bay[1], R, deep]), loggia[0], "deck/plank");
  kit.wall([L, deep], [R, deep], loggia[1] - loggia[0], { ...dark, paint: "brown" }, { from: loggia[0], foot: 0, relief: false });
  kit.wall([L, bay[1]], [L, deep], loggia[1] - loggia[0], dark, { from: loggia[0], foot: 0, relief: false });
  kit.wall([R, deep], [R, bay[1]], loggia[1] - loggia[0], dark, { from: loggia[0], foot: 0, relief: false });
  const step = (R - L) / 4;
  for (let i = 0; i < 4; i++) pane(deep, L + step * (i + 0.6), 0.95, 11.55, 12.75);
  for (let i = 0; i <= 4; i++) kit.post([L + step * i, bay[1] + 0.12], loggia[0], loggia[1], 0.2, "white");
  kit.fine(() => {
    for (let i = 0; i < 4; i++) kit.arch([L, bay[1]], [R, bay[1]], { at: step * (i + 0.5), foot: loggia[0] + 0.9, wide: step - 0.2, high: 0.62, thick: 0.12, out: 0.05, skin: "plain/white", sides: 8, head: 1 });
    const p = kit.onWall([bay[0], bay[1]], [bay[2], bay[1]]);
    kit.bar(p, 1.4, 9.8, 10.35, 10.6, 0.3, "plain/" + trim);
    kit.bar(p, 4.9, 8.2, 13.85, 14.45, 0.05, "plain/black");
    for (const x of [5.15, 6.5, 7.9]) kit.bar(p, x, x + 0.25, 13.85, 14.2, 0.1, "plain/white");
  });
  kit.lean([bay[0], bay[1], bay[2], mid[1] + 6.4], up - 0.6, up + 0.3, { up: "back", over: 0.35, trim, skin: roof });
  for (const u of [-1.72, -0.5, 0.72, 1.94]) pane(bay[1], u, 1.05, 7.85, 9.6, { ring: 0.09 });
  pane(bay[1], -4.9, 1.2, 7.8, 9.55);
  for (const [u, w] of [[-4.6, 0.95], [-1.1, 0.9], [0.4, 0.9], [1.6, 0.9]]) pane(bay[1], u, w, 4.2, 6);
  pane(bay[1], 0, 3, 0.8, 2.6, { bars: [4, 2] });
  for (const u of [-3.6, 3]) pane(bay[1], u, 1.1, 0.1, 2.5);
  kit.turret({ at: [-4.15, -29.7], wide: 4.75, sides: 8, from: up - 1.5, foot: 0, high: 16.75 - up + 1.5, facade: { ...dark, storeys: 1 }, roof: "none", trim });
  {
    // Its roof is a low cap with a flat top.
    const ring = (r, z) => Array.from({ length: 8 }, (_, i) => [-4.15 + r * Math.cos(((i + 0.5) * Math.PI) / 4), -29.7 + r * Math.sin(((i + 0.5) * Math.PI) / 4), z]);
    const [e, t] = [ring(2.75, 16.7), ring(1.7, 17.6)];
    for (let i = 0; i < 8; i++) kit.plane([e[i], e[(i + 1) % 8], t[(i + 1) % 8], t[i]], roof);
    kit.plane(t, "tinroof/tin");
    kit.fine(() => kit.band(ring(2.57, 0).map(([a, b]) => [a, b]), 14.3, 14.55, 0.12, "plain/" + trim));
  }
  // The second turret, eight-sided with a steep cone.
  kit.turret({ at: [4.75, -31.1], wide: 3, sides: 8, from: 0, high: 14.6, facade: { ...dark, storeys: 4 }, roof: "cone", rise: 3.7, skin: roof, trim, over: 0.35, finial: 0.5 });
  pane(-32.6, 4.7, 1.05, 7.9, 9.65);
  for (const u of [4.3, 5.25]) pane(-32.6, u, 0.5, 11.25, 12.4, { head: "round" });
  kit.fine(() => { const r8 = Array.from({ length: 8 }, (_, i) => [4.75 + 1.63 * Math.cos(((i + 0.5) * Math.PI) / 4), -31.1 + 1.63 * Math.sin(((i + 0.5) * Math.PI) / 4)]); for (const z of [13, 13.6, 14.2]) kit.band(r8, z, z + 0.14, 0.09, "plain/" + trim); });

  // The veranda along the whole front and round both wings, with the porch for carriages
  // and a balcony before the middle.
  const v = { trim: "white", storeys: 1, eave: 2.95, rise: 0.75, floor: "deck/plank", foot: "lattice" };
  kit.veranda([-29.6, -36.6, 30, -33.6], { ...v, open: { front: true, left: true, right: true }, gap: 0 });
  kit.veranda([-29.6, -33.5, -26.5, -17.6], { ...v, open: { left: true, back: true }, steps: "back" });
  kit.veranda([27.4, -33.5, 30, -1.4], { ...v, open: { right: true, back: true }, steps: "back" });
  for (const r of [[-15.2, -33.6, -7, -29.8], [4, -33.6, 16.2, -29.8]]) {
    kit.flat(corners(r), -0.06, "deck/plank");
    kit.flat(corners(r), 3.95, "tinroof/tin");
  }
  // The balcony over it, with its own roof, from the lookout to the turret and a little beyond.
  const g = [-7.2, -36, 7.1, -31.6];
  kit.flat(corners(g), 3.9, "deck/plank");
  for (const u of [-7, -2.95, -2.55, 2.3, 2.65, 6.9]) kit.post([u, g[1] + 0.2], 3.9, 6.4, 0.2, "white");
  kit.lean(g, 6.4, 7.7, { up: "back", over: 0.45, trim: "white" });
  kit.fine(() => kit.rail([g[0], g[1] + 0.1], [g[2], g[1] + 0.1], 3.9, { skin: "white", pattern: "spindles", high: 0.6 }));
  // The porch for carriages stands out to the head of the bank. Its roof is flat.
  const cover = [-4.4, -42.4, 3.8, -36.9];
  for (const u of [cover[0] + 0.25, cover[0] + 0.75, cover[2] - 0.75, cover[2] - 0.25]) for (const w of [cover[1] + 0.3, cover[1] + 3]) kit.post([u, w], kit.ground(u, w) - 0.2, 3.0, 0.24, "white");
  kit.box([cover[0], cover[1], 3], [cover[2], cover[3] + 0.4, 3.65], "plain/white", { under: true });
  kit.box([cover[0] - 0.25, cover[1] - 0.25, 3.65], [cover[2] + 0.25, cover[3] + 0.4, 3.85], "plain/white", { under: true });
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

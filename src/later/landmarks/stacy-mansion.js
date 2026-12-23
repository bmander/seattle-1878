// The first house of Martin Van Buren and Elizabeth Stacy on the northeast corner of Third
// and Marion, later the Chamber of Commerce. The outline, the porches, the place of the tower
// and of the cupola are those of the maps of 1888 and 1893. The west and south sides are read
// off a photograph of 1885 from the corner of the streets and two later ones. Heights follow
// from the width of the tower in the first. The back and the north side are guesses.
// Record frame: the front looks west to Third, u runs south, v east.
import { register } from "./index.js";
import { round } from "../build.js";
import { archedCornice, door, flared, mansardOver, opening, porch } from "./church-parts.js";

register("stacy-mansion", (kit, record) => {
  const paint = record.paint ?? "cream", trim = record.trim ?? "white", t = "plain/" + trim, slate = "slateroof/slateroof";
  const first = 4.4, eave = 8.1, top = 9;
  const wall = kit.facade({ on: "clapboard", paint, trim, bays: 0, corners: true, foot: "basement" });
  const path = [[-8.7, -11.2], [-3.4, -11.2], [0.5, -9.2], [1.5, -9.2], [2.5, -10.6], [5.2, -10.6], [7.1, -8.6], [7.1, -4], [7.9, -4], [8.7, -3], [9.1, -1.3], [8.7, 0.4], [7.9, 1.4], [7.1, 1.4], [7.1, 6.6], [3, 6.8], [3, 7.3], [-9.3, 7.3], [-9.3, 2], [-10.6, 2], [-10.6, -3.7], [-8.7, -3.7]];
  kit.walls(path, eave, wall);
  kit.cornice(path, eave, { high: top - eave, out: 0.55, skin: trim, every: 0.95 });
  kit.band(path, first - 0.12, first + 0.16, 0.16, t);
  kit.fine(() => {
    kit.band(path, 0.02, 0.24, 0.12, t);
    kit.band(path, first + 0.55, first + 0.66, 0.07, t);
    kit.band(path, 0.72, 0.82, 0.07, t);
    kit.band(path, eave - 0.45, eave - 0.36, 0.07, t);
  });
  const c = [-0.9, -1.7];
  mansardOver(kit, path, c, top, 1.95, { keep: 0.82, over: 0.62, deck: [-4.4, -6.3, 1.9, 3.4], rise: 0.95, trim, skin: slate });

  // One, two or three lights with round heads under one hood, on both floors.
  const group = (a, b, x, n, { w = 0.78, gap = 0.3, low = [0.85, 2.75], high = [5.35, 2.35], floors = 3, hood = true } = {}) => {
    const p = kit.onWall(a, b), wide = n * w + (n - 1) * gap;
    for (const [k, [y, h]] of [low, high].entries()) if (floors & (1 << k)) {
      for (let i = 0; i < n; i++) opening(kit, a, b, { x: x - wide / 2 + w / 2 + i * (w + gap), y, w, h, head: "round", trim, ring: 0.12, bars: [1, 2], sides: 3, sill: false, lit: 0.3 });
      kit.fine(() => {
        const l = x - wide / 2 - 0.24, r = x + wide / 2 + 0.24, z = y + h + 0.2;
        kit.bar(p, l, r, y - 0.16, y, 0.18, t);
        for (let i = 0; i <= n; i++) kit.bar(p, x - wide / 2 - gap / 2 + i * (w + gap) - 0.05, x - wide / 2 - gap / 2 + i * (w + gap) + 0.05, y, z, 0.13, t);
        kit.bar(p, l, r, z, z + 0.14, 0.2, t);
        if (!hood) return;
        for (const s of [l + 0.05, r - 0.05]) kit.beam(p(s, z - 0.3, 0.06), p(s, z + 0.16, 0.38), 0.1, 0.12, t);
        kit.bar(p, l - 0.12, r + 0.12, z + 0.14, z + 0.26, 0.5, t);
        // The top of the hood breaks upward in the middle.
        for (const s of [-1, 1]) kit.quad(...(s < 0 ? [p(x - wide * 0.4, z + 0.26, 0.4), p(x, z + 0.26, 0.4), p(x, z + 0.58, 0.4), p(x - wide * 0.4, z + 0.3, 0.4)] : [p(x, z + 0.26, 0.4), p(x + wide * 0.4, z + 0.26, 0.4), p(x + wide * 0.4, z + 0.3, 0.4), p(x, z + 0.58, 0.4)]), t);
        for (const s of [-1, 1]) kit.quad(...(s < 0 ? [p(x - wide * 0.4, z + 0.3, 0.4), p(x, z + 0.58, 0.4), p(x, z + 0.58, 0), p(x - wide * 0.4, z + 0.3, 0)] : [p(x, z + 0.58, 0.4), p(x + wide * 0.4, z + 0.3, 0.4), p(x + wide * 0.4, z + 0.3, 0), p(x, z + 0.58, 0)]), t);
      });
    }
  };
  group(path[0], path[1], 2.75, 3, { w: 0.82, gap: 0.42 });
  group(path[4], path[5], 1.35, 1, { w: 1.15 });
  group(path[5], path[6], 1.38, 1, { w: 1.15 });
  group(path[6], path[7], 2.1, 2, { gap: 0.36 });
  for (const i of [8, 9, 10, 11]) group(path[i], path[i + 1], Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]) / 2, 1, { w: 0.85, hood: false, floors: i === 9 ? 2 : 3 });
  door(kit, path[9], path[10], { x: 0.85, w: 1.1, h: 2.5, paint: "brown", trim });
  group(path[13], path[14], 2.6, 3);
  for (const x of [2.4, 6.2, 9.9]) group(path[16], path[17], x, 2);
  group(path[17], path[18], 2.6, 2);
  group(path[19], path[20], 2.9, 3);
  group(path[21], path[0], 2.4, 2);
  group(path[21], path[0], 5.7, 1);

  // The tower: a pair of lights on each floor, an arched cornice, a cap that flares.
  const l = -3.4, r = 0.5, f = -12, b = -8.1, box = [[l, f], [r, f], [r, b], [l, b]], up = 12.9;
  kit.walls(box, up, wall);
  kit.cornice([[l, -11.2], [l, f], [r, f], [r, -9.2]], eave, { high: top - eave, out: 0.5, skin: trim, every: 0.95, closed: false });
  kit.band(box, first - 0.12, first + 0.16, 0.16, t);
  const inner = [[l + 0.55, f + 0.55], [r - 0.55, f + 0.55], [r - 0.55, b - 0.55], [l + 0.55, b - 0.55]];
  for (let i = 0; i < 4; i++) {
    const [p, q] = [box[i], box[(i + 1) % 4]], w = kit.onWall(p, q);
    if (i < 2) group(p, q, i ? 1.45 : 1.95, 2, { w: 0.85, floors: i ? 3 : 2 });
    for (const s of [-0.55, 0.55]) if (i !== 2) opening(kit, p, q, { x: 1.95 + s, y: 9.75, w: 0.82, h: 2.35, head: "round", trim, ring: 0.14, bars: [1, 2], sides: 4, lit: 0.1 });
    kit.fine(() => {
      kit.bar(w, 0.75, 3.15, 12.25, 12.42, 0.42, t);
      for (const s of [0.9, 3]) kit.beam(w(s, 11.9, 0.06), w(s, 12.3, 0.34), 0.1, 0.14, t);
      for (const s of [0.3, 3.6]) for (const k of [-0.13, 0.13]) kit.beam(w(s + k, up - 0.75, 0.05), w(s + k, up - 0.05, 0.6), 0.09, 0.16, t);
      for (const s of [0.18, 3.72]) kit.bar(w, s - 0.14, s + 0.14, top, up, 0.09, t);
    });
    archedCornice(kit, p, q, up, { rise: 0.85, wide: 0.66, out: 0.75, trim, skin: "clapboard/" + paint });
    // The straight ends of the cornice beside the arch.
    for (const [x0, x1] of [[-0.75, 0.68], [3.22, 4.65]]) kit.bar(w, x0, x1, up, up + 0.28, 0.75, t);
  }
  kit.flat(box, up + 0.27, slate);
  flared(kit, inner, up + 0.28, 2.1, { out: 0.75, lift: 1, waist: 0.98, top: 0.78, skin: slate, trim });
  kit.band(inner.map(([u, v]) => [-1.45 + (u + 1.45) * 0.8, -10.05 + (v + 10.05) * 0.8]), up + 2.2, up + 2.5, 0.2, t);
  kit.finial([-1.45, -10.05], up + 2.4, 1.3, trim);

  // The cupola, an eight sided lantern under a dome with a smaller lantern on it.
  const q = [-1.2, -1.5], deck = top + 2.9, ring = round(q, 2.55, 8);
  kit.walls(ring, 2.3, kit.facade({ on: "boards", paint, trim, bays: 0 }), { from: deck - 0.3, foot: 0 });
  for (let i = 0; i < 8; i++) for (const s of [-0.45, 0.45]) opening(kit, ring[i], ring[(i + 1) % 8], { x: 0.976 + s, y: deck + 0.55, w: 0.66, h: 1.1, head: "round", trim, ring: 0.08, bars: [1, 1], sides: 3, lit: 0.1 });
  kit.cornice(ring, deck + 1.75, { high: 0.45, out: 0.45, skin: trim, every: 0.65 });
  kit.lathe(q, [[2.95, deck + 2.2], [2.6, deck + 2.7], [2.0, deck + 3.25], [1.2, deck + 3.65], [0.5, deck + 3.82]], { sides: 16, skin: slate });
  kit.lathe(q, [[0.5, deck + 3.8], [0.4, deck + 3.95], [0.4, deck + 4.5], [0.6, deck + 4.6], [0.55, deck + 4.75], [0.02, deck + 4.95]], { sides: 10, skin: t });

  // Dormers with pediments in the mansard, a small gable at the corner, tall chimneys.
  const face = kit.facade({ on: "boards", paint, trim, bays: 0, corners: true });
  for (const [at, side] of [[[-6, -10.9], "front"], [[6.9, -6.2], "right"], [[6.9, 4.1], "right"], [[8.5, -1.3], "right"], [[-9, 4.6], "left"], [[-10.1, -0.8], "left"], [[-3.4, 7], "back"], [[-7, 7], "back"], [[0.4, 7], "back"]]) {
    kit.dormer(at, side, { wide: 1.45, high: 1.45, rise: 0.5, deep: 2, facade: face, skin: slate, z: top + 0.3 });
    kit.at({ at, z: top + 0.3, turn: { front: 0, right: 90, back: 180, left: 270 }[side] }, () => opening(kit, [-0.72, 0], [0.72, 0], { x: 0.72, y: 0.2, w: 0.75, h: 1.05, trim, ring: 0.1, bars: [1, 2], lit: 0.1 }));
  }
  for (const [at, z] of [[[-5.6, -7.4], 13.4], [[3.6, -7.6], 14.6], [[5, 1.6], 15], [[-6.4, 4.2], 14.2]]) {
    kit.chimney(at, top + 1, z, { wide: 0.8, deep: 0.8, skin: "brick/pinkbrick" });
    kit.fine(() => { for (const [i, j] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) for (const s of [-0.26, 0, 0.26]) kit.box([at[0] + i * 0.42 + (j ? s : 0) - 0.06, at[1] + j * 0.42 + (i ? s : 0) - 0.06, z - 1.9], [at[0] + i * 0.42 + (j ? s : 0) + 0.06, at[1] + j * 0.42 + (i ? s : 0) + 0.06, z - 0.6], "brick/brick"); });
  }

  // The entrance under the tower, with a balcony over it, and its stair to Third Avenue.
  const o = { eave: 3.9, rise: 0.12, trim, skin: "deck/plank", foot: "basement", arches: true, round: true, thick: 0.3, over: 0.25, frieze: null, brackets: false, every: 4 };
  porch(kit, [[l + 0.1, f], [l + 0.1, f - 1.3], [r - 0.1, f - 1.3], [r - 0.1, f]], [[l + 0.1, f + 0.01], [l + 0.12, f], [r - 0.12, f], [r - 0.1, f + 0.01]], { ...o, ways: [[1, 0.5, 2.6]] });
  door(kit, box[0], box[1], { x: 1.95, w: 1.8, h: 2.7, light: 0.7, paint: "brown", trim });
  kit.fine(() => { for (const [p, s] of [[[l, f], [l, f - 1.4]], [[l, f - 1.4], [r, f - 1.4]], [[r, f - 1.4], [r, f]]]) kit.rail(p, s, 4.05, { high: 0.75, skin: trim }); });

  // The porch round the bay on the side of Marion Street, and the veranda on the north side.
  const side = { ...o, eave: 3.6, rise: 0.55, skin: "tinroof/tin", every: 2, thick: 0.24, frieze: null };
  porch(kit, [[7.3, -4.1], [9.1, -4], [10.4, -2.9], [10.9, -1.2], [10.4, 0.6], [9.4, 1.7], [9.4, 5.3], [7.3, 6.3]], [[7.2, -4.1], [8, -3.9], [8.7, -2.9], [9.1, -1.3], [8.7, 0.4], [7.2, 1.7], [7.2, 5], [7.2, 6.2]], { ...side, ways: [[4, 0.5, 1.5]] });
  porch(kit, [[-10.4, -3.9], [-11.9, -5.2], [-11.9, -9.8], [-11.2, -10.8], [-8.8, -10.8]], [[-8.8, -3.9], [-8.8, -5], [-8.8, -9.5], [-8.8, -10.4], [-8.8, -10.6]], side);
  kit.box([-8.6, 7.2, -1.5], [-3.4, 8.9, 3.1], "clapboard/" + paint, { top: false });
  kit.lean([-8.6, 7.3, -3.4, 8.9], 3.1, 3.9, { up: "front", over: 0.2, skin: "roof/shingle", trim });

  // The low terrace with a balustrade along the two streets.
  const edge = [[-8.8, -12.2], [-3.6, -12.2], null, [0.7, -11.6], [5.6, -11.6], [8.1, -9], [8.1, -4.2]], floor = kit.facade({ on: "boards", paint: trim, trim, bays: 0, foot: "basement" });
  for (let i = 1; i < edge.length; i++) if (edge[i] && edge[i - 1]) {
    kit.wall(edge[i - 1], edge[i], 0.06, floor);
    kit.fine(() => kit.rail(edge[i - 1], edge[i], 0.05, { high: 0.7, skin: trim }));
  }
  kit.flat([[-8.8, -12.2], [-3.4, -12.2], [-3.4, -11], [-8.8, -11]], 0.05, "deck/plank");
  kit.flat([[0.5, -11.6], [5.6, -11.6], [8.1, -9], [8.1, -4.2], [7, -4.2], [7, -8.6], [5.2, -10.5], [0.5, -9]], 0.05, "deck/plank");
});

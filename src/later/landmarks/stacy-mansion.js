// The house that Martin and Elizabeth Stacy built at Third and Marion in 1883 and hardly
// lived in. The Chamber of Commerce had it about 1890, later it was the Maison Barberis.
//
// Measured: the plan with its bays, porches, tower and cupola, off the Sanborn map of
// 1893. The front and the south side follow one photograph in the Museum of History and
// Industry. The back and the north side are guesses, and so is the colour.
import { register } from "./index.js";
import { corners, cresting, dormers, onto, raised, volume } from "./public-parts.js";

register("stacy-mansion", (raw) => raised(raw, 1.5, [0, -16], [[-9, -11.8], [8.2, -9.2], [8.2, 8], [-9, 8]], (kit) => {
  const first = 4.4, eave = 8.6, trim = "white", line = "plain/white", slate = "slateroof/slateroof";
  const wall = kit.facade({ on: "clapboard", paint: "cream", trim, storeys: 2, first, window: "round", every: 2.6, corners: true, belts: true, foot: "stone", lit: 0.35 }), none = { ...wall, every: 0, bays: 0 };
  const main = [-7.6, -9.2, 8.2, 8], left = [-9, -4, -7.5, 6.5], front = [-7.6, -11.8, -1.8, -9.1];
  const order = (path, z) => kit.cornice(path, z - 0.65, { high: 0.75, out: 0.6, skin: trim, style: "bracket", every: 0.75 });
  const dress = { ...none, storeys: 1, first: 0, bays: 1, window: "round", belts: false, corners: false, on: "plain", paint: "white" };
  volume(kit, main, 0, eave, wall);
  order(corners(main), eave);
  kit.mansard(main, eave + 0.1, 2.9, { inset: 1.3, over: 0.5, skin: slate, trim, top: "tinroof/tin" });
  const cap = { wide: 1.6, high: 1.9, rise: 0.7, deep: 1.8, z: eave + 0.6, facade: dress, skin: "tinroof/tin" };
  dormers(kit, [3.4, 6.4].map((u) => [u, -9.1]), "front", cap);
  dormers(kit, [-6, 0.5, 5.5].map((v) => [8.1, v]), "right", cap);
  dormers(kit, [-4, 0, 4].map((u) => [u, 7.9]), "back", cap);
  dormers(kit, [-3, 1.5, 5].map((v) => [-7.5, v]), "left", cap);
  for (const r of [left, front]) {
    volume(kit, r, 0, eave, { all: { ...wall, every: 2.4 }, [r === left ? "right" : "back"]: null });
    order(corners(r), eave);
    kit.mansard(r, eave + 0.1, 2.7, { inset: 0.6, over: 0.45, skin: slate, trim, top: "tinroof/tin" });
  }
  dormers(kit, [[-4.7, -11.75]], "front", cap);
  // Bays with slanting sides: beside the tower and on the south side.
  for (const [path, z] of [[[[2, -9.2], [3.4, -10.6], [6, -10.6], [7.4, -9.2]], eave], [[[8.2, 1.5], [9.8, 2.8], [9.8, 5.6], [8.2, 7]], eave], [[[8.2, -8], [9, -7.4], [9, -5.8], [8.2, -5.2]], first]]) {
    for (let i = 1; i < path.length; i++) kit.wall(path[i - 1], path[i], z, { ...wall, every: 0, bays: 1, storeys: z > first ? 2 : 1, first: z > first ? first : 0 });
    kit.flat(path, z, "tinroof/tin");
    kit.cornice(path, z - 0.6, { high: 0.7, out: 0.5, skin: trim, style: "bracket", every: 0.7, closed: false });
    if (z > first) {
      const q = path.map(([u, v]) => [u + (4.7 - u) * 0.22 * (v < -9 ? 1 : 0) - (v < -9 ? 0 : 0.7) * (u > 9 ? 1 : 0), v + (v < -9 ? 0.75 : (4.2 - v) * 0.2)]);
      for (let i = 1; i < path.length; i++) kit.quad([...path[i - 1], z + 0.1], [...path[i], z + 0.1], [...q[i], z + 2.7], [...q[i - 1], z + 2.7], slate);
      kit.flat(q, z + 2.7, "tinroof/tin");
    }
  }
  // The tower over the door: paired round windows on a third floor, a steep roof on it.
  const t = [-1.95, -13.2, 2.05, -9], at = [0.05, -11.1], h = 2.05, up = 12.9;
  volume(kit, t, 0, eave, { all: { ...none, bays: 1, window: "round" }, front: { ...none, bays: 1, window: "roundpair", ground: "blank", door: 1 } });
  volume(kit, t, eave, up, { ...none, storeys: 1, first: 0, bays: 1, window: "roundpair" });
  kit.cornice(corners(t), eave - 0.5, { high: 0.6, out: 0.4, skin: trim, style: "bracket", every: 0.6 });
  kit.cornice(corners(t), up - 0.75, { high: 0.85, out: 0.75, skin: trim, style: "bracket", every: 0.6 });
  kit.flat(corners(t), up, "tinroof/tin");
  const sq = (k) => corners([at[0] - k, at[1] - k, at[0] + k, at[1] + k]), rows = [[h + 0.55, 0.1], [h - 0.1, 0.9], [h - 0.5, 2.2], [h - 0.75, 2.9]];
  for (let k = 1; k < rows.length; k++) for (let i = 0; i < 4; i++) {
    const p = sq(rows[k - 1][0]), q = sq(rows[k][0]), j = (i + 1) % 4;
    kit.quad([...p[i], up + rows[k - 1][1]], [...p[j], up + rows[k - 1][1]], [...q[j], up + rows[k][1]], [...q[i], up + rows[k][1]], slate);
  }
  kit.flat(sq(h - 0.75), up + 2.9, "tinroof/tin");
  cresting(kit, sq(h - 0.7), up + 2.9, 0.55);
  kit.fine(() => {
    // Curved gables in the eave of the tower, one to each side.
    corners(t).forEach((a, i) => {
      const b = corners(t)[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = onto(kit, a, b, up);
      kit.plane([p(l / 2 - 1.1, 0, 0.72), p(l / 2 + 1.1, 0, 0.72), ...Array.from({ length: 9 }, (_, k) => p(l / 2 + 1.1 * Math.cos((k * Math.PI) / 8), 0.1 + 0.9 * Math.sin((k * Math.PI) / 8), 0.72))], line);
      kit.arch(a, b, { at: l / 2, foot: up - 0.2, wide: 1.6, high: 1.1, thick: 0.3, out: 0.8, skin: line, sides: 10, head: 0.9 });
    });
  });
  // The cupola: eight sides, round-headed windows, a ribbed dome.
  const c = [0.2, -0.75], z = eave + 3, ring = (r) => Array.from({ length: 8 }, (_, i) => [c[0] + r * Math.cos(((i + 0.5) * Math.PI) / 4), c[1] + r * Math.sin(((i + 0.5) * Math.PI) / 4)]);
  const deck = corners([-3.6, -5, 4, 3.5]);
  kit.flat(deck, z + 0.45, "tinroof/tin");
  kit.walls(deck, 0.45, { ...none, storeys: 1, first: 0, corners: false }, { from: z, foot: -0.2 });
  cresting(kit, deck, z + 0.45, 0.6);
  kit.walls(ring(2.15), 2.7, { ...dress, window: "tall" }, { from: z + 0.4, foot: 0 });
  kit.cornice(ring(2.15), z + 2.6, { high: 0.6, out: 0.45, skin: trim, style: "bracket", every: 0.55 });
  kit.lathe(c, [[2.4, z + 3.2], [2.3, z + 3.8], [1.9, z + 4.5], [1.1, z + 5.1], [0.35, z + 5.4], [0.3, z + 5.9], [0.03, z + 6.6]], { sides: 16, skin: "tinroof/tin" });
  for (const [u, v] of [[6.4, 1.5], [-6.2, 3], [3, 6]]) kit.chimney([u, v], eave + 2, eave + 6.2, { wide: 1, deep: 0.8 });
  // Porches: before the tower, round on the south side, long on the north.
  const door = [-1.95, -15.6, 2.05, -13.2], hi = 3.7;
  const porch = (path, edges, posts) => {
    kit.flat(path, 0.03, "deck/plank");
    kit.walls(path, 0.02, { ...none, foot: "stone" }, { open: true });
    kit.flat(path, hi + 0.55, "tinroof/tin");
    kit.band(path, hi, hi + 0.6, 0.12, line, { closed: false });
    kit.fine(() => kit.cornice(path, hi + 0.35, { high: 0.35, out: 0.35, skin: trim, style: "dentil", every: 0.3, closed: false }));
    for (const p of posts) kit.post(p, 0, hi, 0.24, trim);
    kit.fine(() => edges.forEach(([a, b]) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      kit.rail(a, b, hi + 0.6, { skin: trim, pattern: "spindles", high: 0.7 });
      kit.arch(a, b, { at: l / 2, foot: 0, wide: Math.max(0.6, l - 0.3), high: hi - 0.1, thick: 0.18, out: 0, skin: line, sides: 8, head: Math.min(1, 1.4 / l) });
    }));
  };
  kit.solid(...door);
  const dp = [[door[0], door[3]], [door[0], door[1]], [door[2], door[1]], [door[2], door[3]]];
  porch(dp, [[dp[0], dp[1]], [dp[1], dp[2]], [dp[2], dp[3]]], [[door[0] + 0.2, door[1] + 0.2], [door[2] - 0.2, door[1] + 0.2], [door[0] + 0.2, door[1] + 0.75], [door[2] - 0.2, door[1] + 0.75]]);
  kit.solid(8.2, -4, 11, 1.4);
  const rp = Array.from({ length: 7 }, (_, i) => [8.2 + 2.9 * Math.sin((i * Math.PI) / 6), -1.3 - 2.7 * Math.cos((i * Math.PI) / 6)]);
  porch(rp, rp.slice(1).map((b, i) => [rp[i], b]), rp.slice(1, 6).map(([u, v]) => [u - 0.12, v]));
  kit.solid(-9.8, -11.5, -7.6, -4);
  const lp = [[-7.6, -4], [-9.8, -4], [-9.8, -11.5], [-7.6, -11.5]];
  porch(lp, [[lp[0], lp[1]], [lp[1], lp[2]]], [-4.2, -6.6, -9, -11.3].map((v) => [-9.6, v]));
  kit.fine(() => {
    const p = kit.onWall([t[0], t[1]], [t[2], t[1]]);
    kit.bar(p, 1.1, 2.9, 0, 2.7, 0.05, "plain/brown");
    kit.arch([t[0], t[1]], [t[2], t[1]], { at: 2, foot: 0, wide: 1.9, high: 3.4, thick: 0.25, out: 0.12, skin: line });
  });
  kit.steps([0.05, door[1]], [0, -1], { wide: 2.8, skin: "sandstone", solid: true });
  // The kitchens.
  volume(kit, [-6.3, 9.8, 4.3, 14.5], 0, 3.8, { ...none, storeys: 1, first: 0, bays: 3, window: "sash", belts: false }, { roof: "hip", rise: 1.6, trim });
  volume(kit, [-8.4, 8, 1, 9.8], 0, 3.5, { ...none, storeys: 1, first: 0, belts: false }, { roof: "flat" });
}));

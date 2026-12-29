// Plymouth Congregational Church on the northeast corner of Third and University, begun in
// 1891. A building of brick with bands of stone. The outline and the heights of 28 feet to the
// eave and 65 to the ridge are those of the map of 1893. The south side and the tower are read
// off two photographs taken along Third Avenue. The west front is hidden by trees in both and
// is a guess, like the back. The north side, the ridge and the heights of both towers are measured in
// photograph CY of 1903, which has the great tower 21.6 m high to its spire and 37 with it. Record frame: the front looks west to Third,
// u runs south to University Street.
import { register } from "./index.js";
import { opening } from "./church-parts.js";

register("plymouth-congregational", (kit, record) => {
  const paint = record.paint ?? "brick", trim = record.trim ?? "sandstone", stone = "ashlar/" + trim, t = "plain/" + trim, roof = "slateroof/slateroof", on = "brick/" + paint;
  const wall = kit.facade({ on: "brick", paint, trim, bays: 0, foot: "stone" });
  const eave = 8.6, ridge = 18.2, l = -10.5, r = 14.2, f = -12.4, b = 12, mid = (l + r) / 2;
  const belt = (path, z, h = 0.28, out = 0.09, closed = false) => kit.fine(() => kit.band(path, z, z + h, out, stone, { closed }));
  // The hall, with a front of three sides, under one great hip.
  const front = [[l, f], [-5, f], [-1.9, -14.6], [4.6, -14.6], [8.6, f], [r, f]], path = [...front, [r, b], [l, b]];
  kit.walls(path, eave, wall);
  const half = (r - l) / 2, slope = (ridge - eave) / half, ends = [[mid, f + 4.2, ridge], [mid, b + 0.3, ridge]], o = 0.45, e = eave - o * slope * 0.4;
  const c = [[l - o, f - o, e], [r + o, f - o, e], [r + o, b + o, e], [l - o, b + o, e]];
  kit.plane([c[1], c[2], ends[1], ends[0]], roof);
  kit.plane([c[3], c[0], ends[0], ends[1]], roof);
  // The east end is a gable: in CY the ridge runs out over the wall there.
  kit.wall([r, b], [l, b], eave, { ...wall, foot: 0 }, { from: eave - 0.02, gable: ridge - eave - 0.35 });
  kit.plane([c[0], c[1], ends[0]], roof);
  kit.eaves(c.map((q) => q.slice(0, 2)), e, { trim, over: 0.4, deep: 0.25 });
  // The roof of the bowed front leans against the hip.
  const bow = front.slice(1, 5), up = (u) => [u, f + 0.9, eave + 2];
  for (let i = 1; i < 4; i++) kit.plane([[bow[i - 1][0], bow[i - 1][1] - 0.3, eave - 0.1], [bow[i][0], bow[i][1] - 0.3, eave - 0.1], up(i === 3 ? 7 : i === 2 ? 4 : -1), up(i === 1 ? -3.6 : i === 2 ? -1 : 4)], roof);
  kit.fine(() => { kit.cornice(bow, eave - 0.5, { high: 0.45, out: 0.25, skin: trim, style: "corbel", closed: false }); kit.band([[mid, f + 4.2], [mid, b]], ridge - 0.05, ridge + 0.12, 0.1, "tinroof/tin", { closed: false }); });

  // Round-headed windows under a hood of stone.
  const round = (a, d, x, y, w, h, bars = [2, 4], lit = 0.45) => {
    opening(kit, a, d, { x, y, w, h, head: "round", trim, ring: 0.1, bars, sides: 6, lit });
    kit.fine(() => {
      kit.arch(a, d, { at: x, foot: y, wide: w + 0.35, high: h + 0.17, thick: 0.34, out: 0.14, skin: stone, sides: 12, head: 2 });
      const p = kit.onWall(a, d); kit.bar(p, x - w / 2 - 0.35, x + w / 2 + 0.35, y - 0.3, y - 0.05, 0.16, stone);
    });
  };
  for (let i = 1; i < 4; i++) {
    const [a, d] = [bow[i - 1], bow[i]], w = Math.hypot(d[0] - a[0], d[1] - a[1]);
    for (const x of i === 2 ? [1.1, 3.25, 5.4] : [w * 0.3, w * 0.7]) { round(a, d, x, 3.3, 1.25, 4); opening(kit, a, d, { x, y: 0.7, w: 1.2, h: 1.7, trim, ring: 0.14, bars: [2, 2], lit: 0.3 }); }
  }
  belt(path, 2.75, 0.3, 0.1, true); belt(path, -0.05, 0.35, 0.16, true);

  // The gable on the south side with its three windows, and its twin on the north.
  for (const [u, v0, sign] of [[r + 0.5, 0.2, 1], [l - 0.5, 0.55, -1]]) {
    // The one to the north, measured in CY, is wider and has five windows that rise to the middle.
    const north = sign < 0, w = north ? 9.7 : 7.6, a = [u, v0 - (sign * w) / 2], d = [u, v0 + (sign * w) / 2], p = kit.onWall(a, d), rise = north ? 5 : 5.6, high = north ? 6.1 : 7.1;
    kit.wall(a, d, high, wall, { gable: rise });
    const back = u - sign * (0.5 + (high + rise - eave) / slope + 1);
    kit.wall(d, [r > 0 && sign > 0 ? r : l, d[1]], high, wall, { relief: false });
    kit.wall([sign > 0 ? r : l, a[1]], a, high, wall, { relief: false });
    kit.gable([Math.min(u, back), v0 - w / 2, Math.max(u, back), v0 + w / 2], high, rise, { along: "u", over: 0.25, ends: sign > 0 ? [0, 0.3] : [0.3, 0], skin: roof, trim });
    if (north) for (const [x, h] of [[2.65, 3.2], [4.15, 4.5], [5.6, 5.8], [7.3, 4.4], [8.5, 3.1]]) round(a, d, x, 1.4, 0.85, h, [1, 4]);
    else round(a, d, w / 2, 3.2, 1.35, 4.6), round(a, d, w / 2 - 2.05, 3.2, 1.15, 3.5), round(a, d, w / 2 + 2.05, 3.2, 1.15, 3.5);
    kit.finial([u + sign * 0.2, v0], high + rise, 0.8, trim);
    kit.fine(() => {
      kit.bar(p, 0, w, north ? 0.6 : 2.75, north ? 0.9 : 3.05, 0.12, stone);
      for (const s of [-1, 1]) kit.beam(p(w / 2 + s * (w / 2 + 0.2), high - 0.4, 0.2), p(w / 2, high + rise - 0.05, 0.2), 0.2, 0.32, stone);
    });
    for (const x of [-2.05, 0, 2.05]) opening(kit, a, d, { x: w / 2 + x, y: north ? -1.3 : 0.6, w: 1.1, h: 1.6, trim, ring: 0.14, bars: [2, 2], lit: 0.35 });
  }
  for (const v of [-6.2]) round([r, f], [r, b], v - f, 3.2, 1.2, 3.6);
  // On the north side three windows climb with the stair, over a row in the basement.
  for (const [v, y, h] of [[8.7, 3.4, 2.4], [10.2, 2.7, 2.3], [11.3, 2, 2.1]]) round([l, b], [l, f], b - v, y, 0.85, h, [1, 2]);
  for (const v of [6.8, 8.3, 9.6, 11]) opening(kit, [l, b], [l, f], { x: b - v, y: -1.3, w: 0.9, h: 1.3, trim, bars: [1, 1], lit: 0.2 });
  for (const x of [2.4, 5.2, 8, 17, 20]) opening(kit, [r, b], [l, b], { x, y: 1, w: 1.1, h: 2, trim, bars: [2, 2], lit: 0.3 });

  // The tower on the corner of the streets, open at the fourth floor, with a steep spire.
  const T = { l: 8.7, r: 15, f: -15.2, b: -8.6 }, box = [[T.l, T.f], [T.r, T.f], [T.r, T.b], [T.l, T.b]], m = [(T.l + T.r) / 2, (T.f + T.b) / 2], top = 21.6;
  kit.walls(box, 16.2, wall);
  belt(box, 2.75, 0.3, 0.12, true); belt(box, 9.2, 0.3, 0.12, true); belt(box, 12.4, 0.3, 0.12, true); belt(box, 16, 0.45, 0.2, true); belt(box, -0.05, 0.4, 0.2, true);
  kit.box([T.l + 1.2, T.f + 1.2, 16.2], [T.r - 1.2, T.b - 1.2, 16.35], "tinroof/tin");
  for (let i = 0; i < 4; i++) {
    const a = box[i], d = box[(i + 1) % 4], w = Math.hypot(d[0] - a[0], d[1] - a[1]), p = kit.onWall(a, d);
    // Corner piers of the belfry, three arches on columns between them, brick above.
    kit.bar(p, 0, 1.05, 16.2, 20.6, 0, on); kit.bar(p, w - 1.05, w, 16.2, 20.6, 0, on);
    kit.quad(p(0, 16.2, -1), p(1.05, 16.2, -1), p(1.05, 20.6, -1), p(0, 20.6, -1), on);
    for (const x of [1.05, w - 1.05]) kit.quad(p(x, 16.2, x < 2 ? 0 : -0.8), p(x, 16.2, x < 2 ? -0.8 : 0), p(x, 20, x < 2 ? -0.8 : 0), p(x, 20, x < 2 ? 0 : -0.8), on);
    kit.bar(p, 0, w, 19.95, top, 0, on);
    const s = (w - 2.1) / 3;
    for (let k = 0; k < 3; k++) {
      const x = 1.05 + s * (k + 0.5), h = s / 2 - 0.16;
      // The brick between the heads of the arches.
      for (let q = 0; q < 8; q++) { const g = [q, q + 1].map((j) => [h * Math.cos((j * Math.PI) / 8), h * Math.sin((j * Math.PI) / 8)]); kit.plane([p(x + g[1][0], 18.9 + g[1][1], 0), p(x + g[0][0], 18.9 + g[0][1], 0), p(x + g[0][0], 19.95, 0), p(x + g[1][0], 19.95, 0)], on); }
      kit.fine(() => kit.arch(a, d, { at: x, foot: 16.6, wide: 2 * h, high: 2.3 + h, thick: 0.2, out: 0.1, skin: stone, sides: 10, head: 2 }));
      if (k) for (const deep of [-0.2, -0.65]) kit.lathe(p(x - s / 2, 0, deep).slice(0, 2), [[0.22, 16.4], [0.22, 16.6], [0.14, 16.7], [0.14, 18.5], [0.24, 18.8], [0.24, 19]], { sides: 8, skin: stone });
      for (const e of k ? [x - s / 2] : []) kit.bar(p, e - 0.16, e + 0.16, 18.9, 19.95, 0, on);
    }
    kit.fine(() => { for (let x = 0.2; x < w; x += 0.45) kit.bar(p, x - 0.1, x + 0.1, top - 0.65, top - 0.3, 0.22, on); });
    round(a, d, w / 2, 9.7, 1.2, 2.5, [2, 3], 0.1);
    for (const x of [w / 2 - 1, w / 2 + 1]) opening(kit, a, d, { x, y: 12.95, w: 0.6, h: 2.2, head: "round", trim, ring: 0.12, bars: [1, 2], sides: 4, lit: 0.1 });
    if (i > 1) continue;
    // The doors in the two street sides, deep under a round arch.
    round(a, d, w / 2, 5.3, 1.6, 3.2, [2, 3]);
    kit.fine(() => { for (const [q, z] of [[0, 0.18], [0.3, 0.28], [0.6, 0.38]]) kit.arch(a, d, { at: w / 2, foot: 0, wide: 2.3 + q * 2, high: 3.5 + q, thick: 0.3, out: z, skin: stone, sides: 14, head: 2 }); });
    opening(kit, a, d, { x: w / 2, y: 0, w: 2.2, h: 3.4, head: "round", trim, ring: 0.08, bars: [2, 1], sides: 7, sill: false, lit: 1 });
    kit.plane([p(w / 2 - 1.1, 0, 0.05), p(w / 2 + 1.1, 0, 0.05), p(w / 2 + 1.1, 2.3, 0.05), p(w / 2 - 1.1, 2.3, 0.05)], "plain/brown");
    kit.steps(p(w / 2, 0, 0.05).slice(0, 2), i ? [1, 0] : [0, -1], { wide: 3.4, top: 0, skin: "granite" });
  }
  kit.fine(() => kit.band(box, top - 0.3, top + 0.1, 0.35, stone));
  kit.spire(m, 3.3, top, 15.5, { sides: 4, over: 0.55, bell: 0.4, skin: roof, trim: "tin", finial: 2.6 });
  kit.flat([[T.l, T.b], [T.r, T.b], [T.r, T.f], [T.l, T.f]].reverse(), top - 0.05, "tinroof/tin");

  // The round turret at the east end of the south side, with bands of stone and a cone.
  const q = [13.6, 7], R = 2.15, ring = Array.from({ length: 16 }, (_, i) => [q[0] + R * Math.cos((i * Math.PI) / 8), q[1] + R * Math.sin((i * Math.PI) / 8)]);
  kit.walls(ring, 12.6, wall);
  for (const z of [2.75, 4.2, 6.6, 8.2, 9.4, 11.6]) kit.band(ring, z, z + 0.42, 0.06, stone);
  for (const i of [11, 13, 14, 15, 0, 1, 2, 3]) for (const [y, h] of [[4.7, 1.8], [9.9, 1.6]]) opening(kit, ring[i], ring[(i + 1) % 16], { x: 0.42, y, w: 0.6, h, trim, ring: 0.08, bars: [1, 2], lit: 0.3 });
  kit.lathe(q, [[R + 0.45, 12.55], [R - 0.1, 13.3], [0.04, 18.9]], { sides: 16, skin: roof });
  kit.finial(q, 18.8, 1, "tin");
  kit.chimney([11.2, 9.6], 8, 19.5, { wide: 0.9, deep: 0.9, skin: on });

  // The lesser tower with the second door, on the north end of the front. In CY it ends in a
  // battlement at the height of the eave, with three small windows below it and two long ones.
  const S = [[-11.2, -14], [-5.4, -14], [-5.4, -8], [-11.2, -8]], cap = 9.4;
  kit.walls(S, cap, wall);
  belt(S, 0.4, 0.3, 0.12, true); belt(S, 5, 0.3, 0.12, true); belt(S, 7.9, 0.25, 0.12, true);
  kit.flat(S, cap - 0.5, "tinroof/tin");
  S.forEach((a, i) => {
    const d = S[(i + 1) % 4], w = Math.hypot(d[0] - a[0], d[1] - a[1]), p = kit.onWall(a, d);
    kit.quad(p(w, cap - 0.5, -0.3), p(0, cap - 0.5, -0.3), p(0, cap, -0.3), p(w, cap, -0.3), on);
    kit.fine(() => { for (let x = 0.35; x < w; x += 1.02) kit.bar(p, x - 0.3, x + 0.3, cap, cap + 0.5, 0.05, stone); });
    for (const x of [w / 2 - 1.2, w / 2, w / 2 + 1.2]) opening(kit, a, d, { x, y: 5.75, w: 0.6, h: 0.95, head: "round", trim, ring: 0.1, bars: [1, 1], sides: 4, lit: 0.1 });
    if (i) for (const x of [w / 2 - 0.75, w / 2 + 0.75]) round(a, d, x, 1.9, 0.7, 1.7, [1, 2], 0.2);
  });
  opening(kit, S[0], S[1], { x: 2.9, y: 0, w: 1.9, h: 2.9, head: "round", trim, ring: 0.2, bars: [2, 1], sides: 6, sill: false, lit: 0.5 });
  kit.steps([-8.3, -14], [0, -1], { wide: 2.8, top: 0, skin: "granite" });
});

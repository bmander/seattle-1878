// The Pavilion on Second between Spring and Seneca, a public hall on open posts and later
// a livery stable.
//
// Measured: the walls, the eave and the ridge from photographs CO, CP, CU and CK together,
// within 3 pixels. The windows of the north side and the two ventilators are in CO, CU and
// CK. The front with its two cornices, its gable and its finials follows a photograph of
// July 1889 that looks north along Second. The open basement is on the map of 1888. The
// south side copies the north one, and the back is a guess.
//
// It faces east, u runs north and v into the lot to the west.
import { register } from "./index.js";
import { door, opening, sides } from "./church-parts.js";

register("pavilion", (kit, record) => {
  const trim = record.trim ?? "white", t = "plain/" + trim, paint = record.paint ?? "white", wood = "clapboard/" + paint;
  const w = 9.2, d = 18.4, high = record.wall ?? 5.04, rise = record.rise ?? 5.13;
  const wall = kit.facade({ on: "clapboard", paint, trim, storeys: 1, first: high, bays: 0, corners: true, foot: "boards" });
  const [F, , B] = sides(-w, -d, w, d);
  // Closed rooms below at the street and at the back, open posts between them.
  const cuts = [-d, -d + 6.2, d - 12.5, d], shut = [true, false, true], bare = kit.facade({ on: "clapboard", paint, trim, storeys: 1, first: high, bays: 0, corners: false, foot: "boards" });
  for (let i = 0; i < 3; i++) for (const s of [1, -1]) {
    const a = [s * w, s > 0 ? cuts[i] : cuts[i + 1]], b = [s * w, s > 0 ? cuts[i + 1] : cuts[i]];
    kit.wall(a, b, high, bare, shut[i] ? {} : { foot: -0.3 });
  }
  for (const v of [cuts[1], cuts[2]]) for (const [a, b] of [[[-w, v], [w, v]], [[w, v], [-w, v]]]) kit.wall(a, b, -0.05, bare, { foot: Math.min(-0.3, kit.ground(-w, v), kit.ground(w, v)) - 0.3 });
  kit.box([-w, cuts[1], -0.35], [w, cuts[2], -0.3], "deck/plank", { under: true, top: false });
  for (let v = cuts[1] + 0.2; v < cuts[2]; v += 3) for (const u of [-w + 0.15, -w / 3, w / 3, w - 0.15]) { const g = kit.ground(u, v); if (g < -0.5) kit.post([u, v], g - 0.3, -0.32, 0.26, "plain/weathered"); }
  kit.wall(...B, high, wall, { gable: rise });
  kit.gable([-w, -d, w, d], high, rise, { along: "v", over: 0.4, ends: [0, 0.4], skin: "roof/shingle", trim });

  // Six windows on the north side, not evenly spaced, and the same on the south.
  const [, N, , S] = sides(-w, -d, w, d);
  for (const m of [-16.7, -10.4, -7.4, 4.6, 7.6, 13.1]) for (const [a, b, x] of [[...N, d - m], [...S, d + m]]) opening(kit, a, b, { x, y: 1.6, w: 1, h: 2.2, trim, bars: [2, 2], ring: 0.15 });
  for (const x of [4, w, 2 * w - 4]) opening(kit, ...B, { x, y: 1.6, w: 1, h: 2.2, trim, bars: [2, 2] });
  // White ventilators on both slopes.
  for (const v of [-14.7, 14]) for (const s of [1, -1]) { const u = s * 5.6, z = high + rise * (1 - Math.abs(u) / w); kit.box([u - 0.3, v - 0.3, z - 0.4], [u + 0.3, v + 0.3, z + 1.4], "plain/white"); }

  // The front: a face as wide as the hall that hides the end of the roof, with a cornice at
  // the height of the eave, another on top and a gable in the middle.
  const f = -d - 0.3, belt = 4.45, top = 7.75, crest = 10.1, half = 2.6, p = kit.onWall([-w, f], [w, f]), x = (u) => u + w;
  kit.plane([p(0, -0.3, 0), p(2 * w, -0.3, 0), p(2 * w, top + 0.7, 0), p(0, top + 0.7, 0)], wood);
  kit.plane([p(2 * w, top + 0.7, -0.3), p(0, top + 0.7, -0.3), p(0, -0.3, -0.3), p(2 * w, -0.3, -0.3)].map(([u, v, z]) => [u, v, z]), wood);
  for (const s of [-1, 1]) kit.box([s * w - 0.02, f, -0.3], [s * w + 0.02, -d, top + 0.7], wood);
  kit.wall([-w, f], [w, f], -0.28, wall, { foot: Math.min(-0.3, kit.ground(-w, f), kit.ground(w, f)) - 0.3 });
  kit.plane([p(x(-half), top + 0.6, 0.02), p(x(half), top + 0.6, 0.02), p(x(half), top + 0.9, 0.02), p(w, crest, 0.02), p(x(-half), top + 0.9, 0.02)], wood);
  kit.plane([p(x(half), top + 0.6, -0.28), p(x(-half), top + 0.6, -0.28), p(x(-half), top + 0.9, -0.28), p(w, crest, -0.28), p(x(half), top + 0.9, -0.28)], wood);
  for (const s of [-1, 1]) kit.beam(p(x(s * (half + 0.35)), top + 0.72, 0.15), p(w, crest + 0.06, 0.15), 0.62, 0.16, t);
  for (const [a, b] of [[-w, -half], [half, w]]) kit.cornice([[a, f], [b, f]], top, { high: 0.75, out: 0.6, skin: t, every: 1.05, closed: false });
  kit.cornice([[-w, f], [w, f]], belt, { high: 0.7, out: 0.75, skin: t, every: 1.3, closed: false });
  kit.plane([p(0, belt + 0.72, 0.8), p(2 * w, belt + 0.72, 0.8), p(2 * w, belt + 1, 0.02), p(0, belt + 1, 0.02)], "roof/shingle");
  // Flat posts on both floors.
  kit.fine(() => { for (const u of [-w + 0.18, -half, half, w - 0.18]) { kit.bar(p, x(u) - 0.18, x(u) + 0.18, -0.2, belt, 0.1, t); kit.bar(p, x(u) - 0.16, x(u) + 0.16, belt + 1, top, 0.09, t); } });
  // The wide way in, the windows beside it and those above.
  for (const u of [-0.95, 0.95]) door(kit, [-w, f], [w, f], { x: x(u), y: -0.02, w: 1.7, h: 2.9, light: 0.7, trim, paint: "brown" });
  for (const u of [-7.2, -4.6, 4.6, 7.2]) opening(kit, [-w, f], [w, f], { x: x(u), y: 0.9, w: 1.3, h: 2.5, trim, bars: [2, 2], ring: 0.18 });
  for (const u of [-6, -1, 1, 6]) opening(kit, [-w, f], [w, f], { x: x(u), y: belt + 1.25, w: 1, h: 1.75, trim, bars: [2, 2], ring: 0.16 });
  for (const u of [-w + 0.2, -half - 0.4, half + 0.4, w - 0.2]) kit.finial([u, f - 0.2], top + 0.75, 1.35, trim);
  kit.post([0, f + 0.35], crest - 1.2, crest + 4.6, 0.1, "plain/weathered");
  kit.steps([0, f], [0, -1], { wide: 3.8, top: 0, skin: "deck/plank" });
});

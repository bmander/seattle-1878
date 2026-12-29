// The fire station and the Baptist church of Fremont, both of wood, as photograph FH of
// 1902 has them on the hill below the B. F. Day School.
//
// The plans are off the atlas of Baist, 1908. The looks follow one picture each on Paul
// Dorpat's site: the fire station of 1923 and an undated one of the church. Heights are
// counted in clapboards and windows there and held against FH. Guessed: the backs and the
// sides that no picture shows, the colours, and that nothing changed between 1902 and 1923.
import { register } from "./index.js";
import { corners, volume } from "./public-parts.js";

// Fire Station No. 9. Its front looks east on Linden Avenue: u runs north, v west.
register("fire-station-9", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, EAVE = 9, FIRST = 4.7, RISE = 4;
  const boards = { on: "clapboard", paint: "white", trim: "white", storeys: 2, first: FIRST, corners: true, window: "sash", foot: "boards", lit: 0.15 };
  const rect = [-W, -D, W, D], f = -D;
  volume(kit, rect, 0, EAVE, {
    front: kit.facade({ ...boards, bays: 3, ground: "blank", door: 1 }),
    left: kit.facade({ ...boards, bays: 5 }),
    right: kit.facade({ ...boards, bays: 5 }),
    back: kit.facade({ ...boards, bays: 3 }),
  });
  kit.cornice(corners(rect), EAVE - 1.3, { high: 0.7, out: 0.6, skin: "white", style: "bracket", every: 1.6 });
  kit.hip(rect, EAVE, RISE, { over: 0.85, skin: "roof/shingle", trim: "white" });
  // The box with one window that comes through the front of the roof.
  const box = kit.facade({ on: "clapboard", paint: "white", trim: "white", bays: 1, window: "sash", corners: true });
  const blind = kit.facade({ on: "clapboard", paint: "white", trim: "white", bays: 0, corners: true });
  volume(kit, [-1.6, f + 1.5, 1.6, f + 6.5], EAVE, EAVE + 3.7, { front: box, left: blind, right: blind, back: blind }, { roof: "hip", rise: 0.9, over: 0.7 });
  // A low one on the south slope, and the small tower with the flagpole behind it.
  volume(kit, [-W + 1.6, -1.6, -W + 4.6, 1.2], EAVE + 0.4, EAVE + 2.3, { left: { ...box, window: "cottage" }, front: blind, back: blind, right: blind }, { roof: "hip", rise: 0.5, over: 0.45 });
  kit.turret({ at: [-1.2, 0.6], wide: 2.6, sides: 4, from: EAVE + 2, high: 2.4, facade: blind, rise: 1.4, over: 0.4, finial: 0 });
  kit.fine(() => kit.post([-1.2, 0.6], EAVE + 5.6, EAVE + 11.5, 0.1, "plain/white"));
  kit.chimney([-W + 1.4, D - 4.2], EAVE, EAVE + 4.6, { wide: 0.75, deep: 0.75, skin: "brick/brick" });
  // Two doors for the horses, each under a pediment, and the porch between them.
  for (const s of [-1, 1]) {
    const u = s * (W - 2.35), a = [u - 1.75, f], b = [u + 1.75, f];
    kit.pediment(a, b, 3.7, 0.95, { out: 0.7, skin: "white" });
    const p = kit.onWall(a, b);
    kit.bar(p, 0, 3.5, 3.5, 3.72, 0.7, "plain/white");
    kit.bar(p, 0.35, 3.15, -0.3, 3.3, 0.06, "plain/brown");
    kit.fine(() => {
      for (const x of [0.5, 1.2, 1.85, 2.55]) kit.bar(p, x, x + 0.45, 1.9, 3.05, 0.09, "plain/black");
      kit.bar(p, 1.72, 1.78, -0.3, 3.3, 0.08, "plain/white");
    });
  }
  kit.lean([-1.25, f - 1.5, 1.25, f], 3.1, 3.8, { up: "back", over: 0.25 });
  kit.solid(-1.25, f - 1.5, 1.25, f);
  kit.box([-1.25, f - 1.5, -0.4], [1.25, f, 0], "deck/plank");
  kit.fine(() => {
    for (const s of [-1, 1]) kit.post([s * 1.1, f - 1.35], 0, 3.1, 0.14, "plain/white");
    kit.bar(kit.onWall([-1.25, f], [1.25, f]), 0.75, 1.75, 0, 2.3, 0.05, "plain/brown");
  });
});

// The first church of the Baptists of Fremont. Its front looks north-east on 36th Street:
// u runs north-west, v south-west. The street falls to the right, and the cellar shows there.
register("fremont-baptist", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, EAVE = 5.4, RISE = 6.4, CELLAR = 2.4;
  const f = -D, rect = [-W, f, W, D];
  const wood = { on: "clapboard", paint: "white", trim: "white", corners: true, foot: "wall", lit: 0 };
  const cellar = kit.facade({ on: "boards", paint: "grey", trim: "white", window: "pair", bays: 3, foot: "boards" });
  const none = kit.facade({ ...wood, bays: 0 });
  // The cellar under a rectangle, down to the ground. The hill falls some five metres to the back.
  const under = (r, face) => corners(r).forEach((a, i, all) => {
    const b = all[(i + 1) % 4];
    kit.wall(a, b, CELLAR, face, { from: -CELLAR, foot: [a, b].map((e) => Math.min(-0.3, kit.ground(...e) + CELLAR - 0.3)) });
  });
  // The body, its gable shingled, and a wing under a gable on the right near the back.
  volume(kit, rect, 0, EAVE, { front: none, back: none, left: kit.facade({ ...wood, bays: 4, window: "lancet" }), right: kit.facade({ ...wood, bays: 4, window: "lancet" }) }, { roof: "gable", rise: RISE, over: 0.45 });
  under(rect, cellar);
  const wing = [W, D - 7.5, W + 2.2, D - 0.8];
  volume(kit, wing, 0, EAVE, { front: none, back: none, right: kit.facade({ ...wood, bays: 2, window: "lancet" }) });
  under(wing, cellar);
  kit.gable([0, wing[1], wing[2], wing[3]], EAVE, 4.1, { along: "u", over: 0.4, ends: [0, 0.4] });
  kit.wall([wing[2], wing[1]], [wing[2], wing[3]], 0.02, none, { from: EAVE, foot: 0, gable: 4.1 });
  const p = kit.onWall([-W, f], [W, f]), m = W + 0.6;
  // Three pointed windows, the middle one large.
  const pointed = (x, wide, low, high) => {
    const h = wide / 2, spring = high - wide * 0.95, n = 5;
    const side = (s) => Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      return [x + s * h * Math.cos((t * Math.PI) / 2) ** 0.8, spring + (high - spring) * t];
    });
    const line = [[x - h, low], [x + h, low], ...side(1), ...side(-1).reverse().slice(1)];
    kit.plane(line.map(([a, b]) => p(a, b, 0.04)), "plain/black");
    kit.fine(() => {
      for (let i = 1; i < line.length; i++) kit.beam(p(...line[i - 1], 0.07), p(...line[i], 0.07), 0.14, 0.12, "plain/white");
      kit.bar(p, x - h - 0.15, x + h + 0.15, low - 0.16, low, 0.14, "plain/white");
    });
  };
  pointed(m, 2.1, 1.5, 5.4);
  for (const s of [-1, 1]) pointed(m + s * 2.5, 0.85, 1.5, 4.2);
  kit.plane([p(0.2, EAVE, 0.03), p(2 * W - 0.2, EAVE, 0.03), p(W, EAVE + RISE - 0.25, 0.03)], "shingles/cream");
  kit.fine(() => {
    kit.bar(p, 0, 2 * W, EAVE - 0.2, EAVE + 0.05, 0.12, "plain/white");
    const r = 1.15, z = EAVE + 1.4, fan = Array.from({ length: 13 }, (_, i) => p(W + r * Math.cos((i * Math.PI) / 12), z + r * Math.sin((i * Math.PI) / 12), 0.06));
    kit.plane(fan, "plain/white");
    kit.letters("FREMONT BAPTIST CHURCH", p(W - 1.1, 0, 0).slice(0, 2), p(W + 1.1, 0, 0).slice(0, 2), z + 0.12, 0.2, { ink: "black", board: "white", out: 0.08 });
  });
  // The tower stands before the left corner of the front.
  const T = 2.2, at = [-W + 0.5, f + 1.5], sq = [at[0] - T, at[1] - T, at[0] + T, at[1] + T], TOP = 8.9;
  volume(kit, sq, 0, TOP, none);
  under(sq, kit.facade({ on: "boards", paint: "grey", trim: "white", bays: 0, foot: "boards" }));
  kit.solid(...sq);
  kit.band(corners(sq), TOP - 0.25, TOP, 0.12, "plain/white");
  kit.belfry({ at, wide: 2 * T, from: TOP, high: 3.7, skin: "white", rise: 4.6, posts: 3, finial: 0, bell: false });
  const q = kit.onWall([sq[0], sq[1]], [sq[2], sq[1]]);
  kit.fine(() => kit.plane(Array.from({ length: 12 }, (_, i) => q(T + 0.55 * Math.cos((i * Math.PI) / 6), 6.7 + 0.55 * Math.sin((i * Math.PI) / 6), 0.05)), "plain/black"));
  // The porch before it, a gable on two posts, with the steps.
  const e = sq[1], o = e - 1.9;
  kit.solid(at[0] - 1.7, o, at[0] + 1.7, e);
  kit.box([at[0] - 1.7, o, -CELLAR], [at[0] + 1.7, e, 0], "boards/grey");
  kit.gable([at[0] - 1.6, o, at[0] + 1.6, e], 3.1, 1.9, { along: "v", over: 0.35, ends: [0.35, 0] });
  kit.fine(() => {
    for (const s of [-1, 1]) {
      kit.post([at[0] + s * 1.5, o + 0.15], 0, 3.15, 0.2, "plain/white");
      kit.beam([at[0] + s * 1.5, o + 0.15, 3.1], [at[0], o + 0.15, 4.9], 0.14, 0.18, "plain/white");
      kit.rail([at[0] + s * 1.5, o + 0.15], [at[0] + s * 1.5, e], 0, { high: 0.95 });
    }
    kit.bar(q, T - 0.8, T + 0.8, 0, 2.5, 0.06, "plain/brown");
    kit.bar(q, T - 0.8, T + 0.8, 2.6, 3.4, 0.05, "plain/black");
  });
  kit.steps([at[0], o], [0, -1], { wide: 2.4, skin: "plank" });
});

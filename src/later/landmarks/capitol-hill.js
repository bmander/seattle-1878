// The landing at Leschi, where the cable cars from Yesler met the steamers of Lake Washington.
//
//   cap-hill-saloon      the saloon and billiard hall C of the map of 1893
//   cap-hill-lettered    the shed with the lettered roof, later than the map
//   cap-hill-boats       the open boat house on posts, later than the map
//   cap-hill-shed        the big hipped shed E of the map
//   cap-hill-barber      the shed D of the map, that no picture shows
//   cap-hill-stand       the bandstand in the park
//
// Measured: places and heights of the first three in photographs JL and JM, whose cameras are solved in
// seattle/fits/fit_capitol_hill.py. The pictures look from the park to the north-east. So the sides to the lake are
// guesses, and the colours too. The bandstand follows a photograph of April 1899.
import { register } from "./index.js";
import { opening } from "./church-parts.js";
import { corners } from "./public-parts.js";
import { flag, onDeck } from "./works-parts.js";

const roof = "roof/shingle";
const row = (kit, a, b, places, y0, y1, w, trim) => { for (const x of places) opening(kit, a, b, { x, y: y0, w, h: y1 - y0, trim, ring: 0.12, bars: [1, 2] }); };

// u runs toward the park, and the front looks at the trestle. The upper floor hangs over the deck at the park end.
register("cap-hill-saloon", (kit) => {
  onDeck(kit);
  const trim = "white", floor = 4.4, high = 7.95, f = kit.facade({ on: "clapboard", paint: "white", trim, bays: 0, corners: true, foot: "boards" });
  const up = [-9, -4.8, 8.4, 2.6], low = [-9, -4.8, 6.2, 2.3], [a, b, c, d] = corners(up), [e, g, h, i] = corners(low);
  for (const [p, q] of [[e, g], [g, h], [h, i], [i, e]]) kit.wall(p, q, floor, p === g ? { ...f, paint: "brown" } : f);
  for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) kit.wall(p, q, high - floor, f, { from: floor, foot: 0 });
  kit.plane([[up[0], up[3], floor], [up[2], up[3], floor], [up[2], up[1], floor], [up[0], up[1], floor]], "deck/plank");
  row(kit, a, b, [1.6, 5, 7.9, 11.2, 14.6], 5, 7.1, 0.85, trim);
  row(kit, b, c, [1.35, 3.75, 6.05], 5, 7.1, 0.95, trim);
  row(kit, c, d, [2.6, 6.8, 11, 15], 5, 7.1, 0.85, trim);
  row(kit, e, g, [1.6, 5, 7.9], 1.2, 2.9, 0.8, trim);
  kit.fine(() => {
    // The boards under the upper windows, and the frieze on its brackets.
    for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]), at = kit.onWall(p, q);
      kit.bar(at, 0, l, floor - 0.05, floor + 0.35, 0.08, "plain/white");
      kit.bar(at, 0, l, high - 0.62, high - 0.5, 0.08, "plain/white");
      for (let x = 0.3; x < l; x += 0.95) kit.bar(at, x - 0.06, x + 0.06, high - 0.5, high, 0.14, "plain/white");
    }
    kit.bar(kit.onWall(g, h), 2.6, 4.1, 0, 2.5, 0.05, "plain/barn");
    for (const v of [up[1] + 0.15, -1.1, up[3] - 0.15]) kit.post([up[2] - 0.15, v], 0, floor, 0.2, trim);
  });
  // A steep skirt of shingles round a flat roof, with a ledge on top.
  kit.mansard(up, high, 1.1, { inset: 0.12, over: 0.42, skin: roof, top: "tarroof/tar", trim, rise: 0.12 });
  kit.band(corners([up[0] + 0.1, up[1] + 0.1, up[2] - 0.1, up[3] - 0.1]), high + 1, high + 1.18, 0.12, "plain/white");
  flag(kit, [-1, -1], high + 1.1, 7.2, { skin: "canvas/barn" });
});

// u runs along the ridge to the park. The front, open between posts, looks at the hill.
register("cap-hill-lettered", (kit, record) => {
  onDeck(kit);
  const trim = "weathered", eave = 4.55, rise = 1.72, [h, k] = [record.size[0] / 2 - 0.4, record.size[1] / 2 - 0.5], r = [-h, -k, h, k];
  const f = kit.facade({ on: "boards", paint: "canvas", trim, bays: 0, foot: "boards" }), [a, b, c, d] = corners(r), shut = h - 3.6;
  // Boards close the last room and the park end up to the middle. A low wall goes along the rest.
  kit.wall([shut, -k], b, eave, f);
  kit.wall(a, [shut, -k], 1.9, f);
  kit.wall([shut, k], [shut, -k], eave, f);
  kit.wall(b, [h, 0], eave, f);
  kit.wall([h, 0], c, 1.7, f);
  kit.wall([h, 0], [shut, 0], eave, f);
  kit.wall(c, d, eave, f);
  kit.wall(d, a, eave, f, { gable: rise });
  // What lies in the shade between the posts.
  kit.plane([[-h, -k + 1.6, 0], [shut, -k + 1.6, 0], [shut, -k + 1.6, eave], [-h, -k + 1.6, eave]], "plain/pile");
  kit.plane([[h - 1.2, 0, 0], [h - 1.2, k, 0], [h - 1.2, k, eave], [h - 1.2, 0, eave]], "plain/pile");
  kit.wall(b, c, 0.02, f, { from: eave, foot: 0, gable: rise });
  kit.gable(r, eave, rise, { along: "u", over: 0.5, ends: [0.4, 0.4], skin: roof, trim: "brown", deep: 0.2 });
  for (let i = 0; i <= 6; i++) kit.post([-h + 0.1 + ((shut + h - 0.2) * i) / 6.6, -k + 0.1], 0, eave, 0.18, "white");
  kit.post([h - 0.1, k - 0.1], 0, eave, 0.18, "white");
  kit.fine(() => {
    kit.beam([-h - 0.4, 0, eave + rise + 0.1], [h + 0.4, 0, eave + rise + 0.1], 0.3, 0.16, "plain/white");
    for (const [y, v] of [[1.2, 0.03]]) for (const x of [0.75, 2.2]) kit.bar(kit.onWall([h, 0], c), x - 0.45, x + 0.45, 0.2, y, v, "plain/white");
    // Three lines of white letters on the slope, too small in the pictures to be read.
    const slope = rise / k, at = (u, v, o = 0.04) => [u, v, eave + (v + k) * slope + 0.05 + o];
    [[-1.0, -7.6, 6.6], [-1.75, -9.2, 7.4], [-2.5, -7, 5.2]].forEach(([v, u0, u1], line) => {
      for (let u = u0, i = line; u < u1; i++) {
        const w = 0.34 + 0.16 * ((i * 7) % 3), gap = (i * 5) % 7 === 0 ? 0.7 : 0.2;
        kit.quad(at(u, v - 0.22), at(u + 0.12, v - 0.22), at(u + 0.12, v + 0.22), at(u, v + 0.22), "plain/white");
        kit.quad(at(u, v + 0.12 - 0.3 * (i % 2)), at(u + w, v + 0.12 - 0.3 * (i % 2)), at(u + w, v + 0.22 - 0.3 * (i % 2)), at(u, v + 0.22 - 0.3 * (i % 2)), "plain/white");
        u += w + gap;
      }
    });
  });
  for (const u of [-h, h]) flag(kit, [u, 0], eave + rise, 5.6, { skin: "canvas/slate" });
});

// u runs along the ridge to the park. Boats lie under it, the walk passes on the left.
register("cap-hill-boats", (kit, record) => {
  onDeck(kit);
  const trim = "brown", skin = "plain/weathered", eave = 2.25, rise = 2.5, [h, k] = [record.size[0] / 2 - 0.8, record.size[1] / 2 - 0.7], r = [-h, -k, h, k];
  const f = kit.facade({ on: "boards", paint: "weathered", trim, bays: 0, foot: "boards" }), [a, b, c, d] = corners(r);
  kit.gable(r, eave, rise, { along: "u", over: 0.7, ends: [0.8, 0.8], skin: roof, trim, deep: 0.16 });
  for (const [p, q] of [[b, c], [d, a]]) for (const s of [0, 1]) {
    const [m, n] = s ? [q, p] : [p, q];
    kit.wall(m, n, 0.02, f, { from: eave, foot: 0, gable: rise });
  }
  // A closed corner toward the walk, a second one at the far end.
  kit.wall([h - 3.4, -k], b, eave, f);
  kit.wall(b, [h, -k + 2.6], eave, f);
  kit.wall([h, -k + 2.6], [h - 3.4, -k + 2.6], eave, f);
  kit.wall([h - 3.4, -k + 2.6], [h - 3.4, -k], eave, f);
  kit.wall(a, [-h + 3, -k], eave, f);
  const n = 7;
  for (const v of [-k, 0, k]) for (let i = 0; i <= n; i++) {
    const u = -h + (2 * h * i) / n;
    if (v === 0 && i % n) continue;
    kit.post([u, v], 0, eave, 0.2, "brown");
    kit.fine(() => { for (const s of [-1, 1]) if (Math.abs(u + s * 0.7) < h) kit.beam([u, v, eave - 0.75], [u + s * 0.7, v, eave - 0.05], 0.1, 0.1, skin, { ends: false }); });
  }
  kit.fine(() => {
    for (const s of [-1, 1]) kit.beam([h, k, eave - 0.75], [h, k - 0.7, eave - 0.05], 0.1, 0.1, skin, { ends: false });
    // Row boats on the planks.
    for (const [u, v, t, paint] of [[h + 0.2, 0.9, 1.4, "white"], [h - 4, 1.4, 1.5, "weathered"], [h - 7.4, 0.4, 1.45, "white"], [h - 10.8, 0.9, 1.6, "white"], [-3, 0.6, 1.4, "weathered"], [-7, 0.9, 1.5, "white"]]) kit.at({ at: [u, v], turn: (t * 180) / Math.PI }, () => {
      const rib = (x) => { const w = 0.62 * (1 - (x / 2.3) ** 2) ** 0.7 + 0.02, up = 0.42 + 0.16 * (x / 2.3) ** 2; return [[x, -w, up], [x, -w * 0.55, 0.06], [x, w * 0.55, 0.06], [x, w, up]]; };
      const xs = [-2.3, -1.6, -0.6, 0.6, 1.6, 2.3];
      for (let i = 0; i < 5; i++) { const p = rib(xs[i]), q = rib(xs[i + 1]); for (let j = 0; j < 3; j++) { kit.quad(p[j], p[j + 1], q[j + 1], q[j], "plain/" + paint); kit.quad(q[j], q[j + 1], p[j + 1], p[j], "plain/plank"); } }
      for (const x of [-1, 0.3, 1.3]) kit.beam([x, -0.5, 0.34], [x, 0.5, 0.34], 0.22, 0.04, "plain/plank");
    });
  });
});

// v runs along the ridge to the lake. Hipped, with a small gable high in the end toward the hill.
register("cap-hill-shed", (kit) => {
  onDeck(kit);
  const trim = "brown", eave = 3.6, rise = 4, r = [-7.5, -13, 7.5, 14.5], [a, b, c, d] = corners(r), f = kit.facade({ on: "boards", paint: "weathered", trim, bays: 0, foot: "boards" });
  kit.hip(r, eave, rise, { over: 0.8, skin: roof, trim });
  // The gable in the hip.
  const g = [-2.4, -10.3, 2.4, -4.7], z = eave + 1.55;
  kit.gable(g, z, 2.35, { along: "v", over: 0.3, ends: [0.4, 0], skin: roof, trim: "white" });
  kit.wall([g[0], g[1]], [g[2], g[1]], 0.02, { ...f, paint: "canvas" }, { from: z, foot: 0, gable: 2.35 });
  const post = (p, q, n) => { for (let i = 0; i < n; i++) { const t = i / n; kit.post([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], 0, eave, 0.24, "weathered"); } };
  post(a, b, 4); post(b, c, 8); post(c, d, 4); post(d, a, 8);
  // Boards close a room at the lake end of the park side, and the small store of the map at the far corner.
  corners([2, 8.6, 7.4, 14.3]).forEach((p, i, l) => kit.wall(p, l[(i + 1) % 4], eave, f));
  const s = [-13.1, -15.1, -7.1, -8.3];
  corners(s).forEach((p, i, l) => kit.wall(p, l[(i + 1) % 4], 2.7, f));
  kit.lean(s, 2.7, 0.9, { up: "right", skin: roof, trim });
});

// v runs along the ridge to the lake. Open sides, the barber in one corner and an office in the other.
register("cap-hill-barber", (kit) => {
  onDeck(kit);
  const trim = "brown", eave = 3.2, rise = 1.9, r = [-4.5, -10.7, 4.5, 10.7], [a, b, c, d] = corners(r), f = kit.facade({ on: "boards", paint: "weathered", trim, bays: 0, foot: "boards" });
  kit.gable(r, eave, rise, { along: "v", over: 0.5, skin: roof, trim });
  for (const [p, q] of [[a, b], [c, d]]) { kit.wall(p, q, 0.02, f, { from: eave, foot: 0, gable: rise }); kit.wall(q, p, 0.02, f, { from: eave, foot: 0, gable: rise }); }
  const post = (p, q, n) => { for (let i = 0; i < n; i++) { const t = i / n; kit.post([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], 0, eave, 0.2, "weathered"); } };
  post(a, b, 2); post(b, c, 6); post(c, d, 2); post(d, a, 6);
  for (const w of [[-4.4, -10.6, -1.2, -7.6], [1.6, 7.6, 4.4, 10.6]]) corners(w).forEach((p, i, l) => kit.wall(p, l[(i + 1) % 4], eave, i ? f : { ...f, bays: 1, window: "sash", ground: "door", door: 0 }));
});

// Eight sides on a closed base as high as a man, a stair, turned posts and a roof that curves up to a finial.
register("cap-hill-stand", (kit) => {
  const trim = "white", R = 3.2, floor = 1.6, eave = 4.1, ring = (r) => Array.from({ length: 8 }, (_, i) => [r * Math.cos(((i + 0.5) * Math.PI) / 4), r * Math.sin(((i + 0.5) * Math.PI) / 4)]), p = ring(R);
  p.forEach((a, i) => {
    const b = p[(i + 1) % 8];
    kit.wall(a, b, floor, kit.facade({ on: "boards", paint: "olive", trim, bays: 0, foot: "boards" }));
    kit.post(a, floor, eave, 0.16, trim);
    if (i !== 5) kit.rail(a, b, floor, { skin: trim, pattern: "spindles", high: 0.85 });
    kit.fine(() => kit.screen([...a, eave - 0.45], [...b, eave - 0.45], 0.45, "fringe", trim));
  });
  kit.flat(p, floor, "deck/plank");
  kit.band(p, eave - 0.05, eave + 0.2, 0.1, "plain/white");
  // The roof in four rings, steeper toward the top.
  const rings = [[R + 0.75, eave], [2.75, eave + 0.95], [2, eave + 1.65], [1.1, eave + 2.5], [0.35, eave + 3.1], [0.08, eave + 3.4]].map(([r, z]) => ring(r).map((q) => [...q, z]));
  for (let k = 1; k < rings.length; k++) for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; kit.quad(rings[k - 1][i], rings[k - 1][j], rings[k][j], rings[k][i], roof); }
  kit.plane([...rings[0]].reverse(), "plain/white");
  kit.finial([0, 0], eave + 3.3, 1.1, trim);
  kit.steps([0, -R * Math.cos(Math.PI / 8)], [0, -1], { wide: 1.4, top: floor, skin: "deck/plank", rails: "white" });
});

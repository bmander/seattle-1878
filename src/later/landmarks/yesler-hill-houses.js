// Houses on the hill above Fifth Avenue, between Jefferson and Yesler Way, as photograph EP shows them.
//
// EP looks at their west sides, and CR at the north sides of two of them. The walls, eaves, ridges and
// windows of those sides are measured there. The plans follow the Sanborn map of 1893. The other
// sides are plain walls, for no picture shows them. docs/research/yesler-city-hall-hill.md has the list.
import { register } from "./index.js";
import { door, opening, sides } from "./church-parts.js";

const roof = "roof/shingle";
const boards = (kit, paint, trim, more) => kit.facade({ on: "clapboard", paint, trim, bays: 0, corners: true, foot: "boards", ...more });
const rect = ([w, d]) => [-w / 2, -d / 2, w / 2, d / 2];
const sash = (kit, a, b, x, y, w, h, trim, more) => opening(kit, a, b, { x, y, w, h, trim, ring: 0.13, bars: [1, 2], ...more });
// A wall of boards from the floor down to the ground.
const cellar = (kit, a, b, skin, top = 0) => {
  const low = Math.min(kit.ground(...a), kit.ground(...b), top - 0.2) - 0.3;
  kit.wall(a, b, top - low, skin, { from: low, foot: 0, relief: false });
};
// Posts below a line at height z, down to the ground.
const stilts = (kit, lines, z, every, thick = 0.2, skin = "weathered") => {
  for (const [a, b] of lines) {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / every));
    for (let i = 0; i <= n; i++) {
      const p = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n], g = kit.ground(...p);
      if (g < z - 0.3) kit.post(p, g - 0.2, z, thick, skin);
    }
  }
};
const floor = (kit, [l, f, r, b], z, skin = "deck/plank") => { kit.plane([[l, f, z], [r, f, z], [r, b, z], [l, b, z]], skin); kit.plane([[l, b, z - 0.12], [r, b, z - 0.12], [r, f, z - 0.12], [l, f, z - 0.12]], skin); };

// The Lutz House at Fifth and Terrace. A square white front of three floors, with a store in the lowest.
register("ych-lutz-house", (kit, record) => {
  const M = rect(record.size), trim = record.trim ?? "white", t = "plain/" + trim, H = record.wall, up = 3.9, [F, R, B, L] = sides(...M), wall = boards(kit, "white", trim);
  for (const e of [R, B, L]) kit.wall(...e, H, wall);
  kit.wall(...F, H - up, wall, { from: up, foot: 0 });
  // The store takes up the left two thirds, between white posts under a white beam.
  const q = kit.onWall(...F), s = 6.1;
  kit.wall([M[0] + s, M[1]], F[1], up, wall);
  cellar(kit, F[0], [M[0] + s, M[1]], wall, 0.55);
  kit.plane([q(0, 0.55, -0.05), q(s, 0.55, -0.05), q(s, up, -0.05), q(0, up, -0.05)], "plain/slate");
  for (const [x, w] of [[1.05, 1.3], [2.95, 1.7], [4.6, 1.05], [5.6, 0.45]]) {
    opening(kit, ...F, { x, y: 0.62, w, h: 1.95, trim, ring: 0.1, bars: [1, 1], sill: false });
    opening(kit, ...F, { x, y: 2.75, w, h: 0.7, trim, ring: 0.1, bars: [1, 1], sill: false });
  }
  for (const [a, b] of [[0, 0.35], [1.75, 2.05], [3.85, 4.05], [5.17, 5.35], [5.85, s]]) kit.bar(q, a, b, 0.55, up, 0.06, t);
  for (const [a, b, o] of [[0.4, 0.62, 0.12], [2.6, 2.75, 0.08], [3.55, up + 0.05, 0.16]]) kit.bar(q, 0, s, a, b, o, t);
  door(kit, ...F, { x: 7.6, w: 0.95, h: 2.2, light: 0.5, trim, paint: "brown" });
  for (const x of [2.2, 4.4, 6.65, 8.15]) { sash(kit, ...F, x, 7.45, x > 8 ? 0.7 : 0.9, 1.95, trim); sash(kit, ...F, x, 4.4, x > 8 ? 0.7 : 0.9, 1.8, trim); }
  // CR sees two windows at the far end of the north side.
  for (const x of [1.4, 3.2]) sash(kit, ...L, x, 7.45, 0.8, 1.9, trim);
  kit.flat([[M[0], M[1]], [M[2], M[1]], [M[2], M[3]], [M[0], M[3]]], H - 0.25, "tarroof/tar");
  kit.cornice([L[1], R[0]], H - 0.55, { high: 0.55, out: 0.4, skin: trim, style: "plain", closed: false });
  kit.cornice([B[1], L[1]], H - 0.55, { high: 0.55, out: 0.4, skin: trim, style: "plain", closed: false });
  kit.solid(...M);
});

// One of the four white gables in a row on Fifth. The gable stands out over the porch.
register("ych-fifth-gable", (kit, record) => {
  const [l, f, r, b] = rect(record.size), trim = "white", t = "plain/" + trim, H = record.wall, rise = record.rise, p = f - 1.4, z = H - 0.35, wall = boards(kit, "white", trim), [F, R, B, L] = sides(l, f, r, b), P = [[l, p], [r, p]];
  kit.wall(...F, H, wall); kit.wall(...R, H, wall); kit.wall(...L, H, wall); kit.wall(...B, H, wall, { gable: rise });
  kit.wall(...P, H - z, wall, { from: z, foot: 0, gable: rise });
  kit.wall([l, f], [l, p], H - z, wall, { from: z, foot: 0, relief: false }); kit.wall([r, p], [r, f], H - z, wall, { from: z, foot: 0, relief: false });
  floor(kit, [l, p, r, f], z + 0.12, "deck/white");
  kit.gable([l, p, r, b], H, rise, { along: "v", over: 0.35, skin: roof, trim });
  for (const x of [1.95, 3.35]) sash(kit, ...P, x, z + 0.2, 0.68, 1.2, trim);
  // The porch on tall posts, with a rail.
  floor(kit, [l, p, r, f], -0.06);
  for (const u of [l + 0.1, l + 1.7, l + 3.4, r - 0.1]) kit.post([u, p + 0.1], Math.min(kit.ground(u, p), -0.3) - 0.2, z, 0.2, t);
  for (const [a, c] of [[l, l + 1.7], [l + 1.7, l + 3.4]]) kit.rail([a, p + 0.1], [c, p + 0.1], 0, { high: 0.8, skin: trim });
  kit.steps([r - 0.95, p], [0, -1], { wide: 1.2, top: -0.06, skin: "weathered" });
  door(kit, ...F, { x: 4.3, w: 0.9, h: 2.05, light: 0.3, trim, paint: "brown" }); sash(kit, ...F, 1.9, 0.6, 0.85, 1.6, trim);
  if (Array.isArray(record.wings)) for (const [u, v, w, d] of record.wings) {
    const W = [Math.max(u - w / 2, l), b, Math.min(u + w / 2, r), b + d], e = sides(...W);
    if (v < 0) continue;
    for (const i of [1, 2, 3]) kit.wall(...e[i], 2.3, wall);
    kit.lean(W, 2.3, 2.7, { up: "front", over: 0.2, skin: roof, trim }); kit.solid(...W);
  }
  kit.solid(l, p, r, b);
});

// 415 Terrace. Its floor is level with the street, and the hillside falls away below it, so that the
// lower floor looks out to the west.
register("ych-terrace-415", (kit, record) => {
  const M = rect(record.size), trim = record.trim ?? "white", H = record.wall, rise = record.rise, [F, R, B, L] = sides(...M), wall = boards(kit, "white", trim, { foot: undefined }), deep = 3.3;
  kit.wall(...F, H, wall, { gable: rise, foot: 0 }); kit.wall(...B, H, wall, { gable: rise, foot: 0 }); kit.wall(...R, H, wall, { foot: 0 }); kit.wall(...L, H, wall, { foot: 0 });
  for (const e of [F, R, B, L]) cellar(kit, ...e, wall);
  kit.gable(M, H, rise, { along: "v", over: 0.35, skin: roof, trim });
  kit.solid(...M);
  sash(kit, ...R, 1.8, -2.4, 0.95, 2.15, trim); sash(kit, ...R, 7.45, -1.75, 1.15, 1.35, trim);
  // The low part to the south, with a pair of windows.
  const W = [M[0], M[3], M[2], M[3] + deep], [, r, s, l] = sides(...W), low = Math.min(kit.ground(W[2], W[3]), kit.ground(W[0], W[3]), -1.5) - 0.3;
  kit.wall(...r, -0.4 - low, wall, { from: low, foot: 0, top: [[deep, -0.4 - low], [0, 0.4 - low]] });
  kit.wall(...s, -0.4 - low, wall, { from: low, foot: 0 });
  kit.wall(...l, -0.4 - low, wall, { from: low, foot: 0, top: [[deep, 0.4 - low], [0, -0.4 - low]] });
  kit.lean(W, -0.4, 0.4, { up: "front", over: 0.2, skin: roof, trim }); kit.solid(...W);
  for (const x of [1.35, 2.5]) sash(kit, ...r, x, -1.85, 0.75, 1.2, trim);
  door(kit, ...F, { x: 4.4, w: 0.9, h: 2.05, light: 0.3, trim, paint: "brown" });
  // The platform to the street, which the map names.
  const [a, c] = [M[1] - 1.6, M[1]];
  floor(kit, [-0.2, a, M[2], c], -0.06); stilts(kit, [[[-0.2, a], [M[2], a]]], -0.1, 1.6);
});

// The Rutledge House on the slope below Fifth: a hipped roof, rows of small windows to the west and a porch below them.
register("ych-rutledge-house", (kit, record) => {
  const M = rect(record.size), trim = record.trim ?? "white", t = "plain/" + trim, H = record.wall, [F, R, B, L] = sides(...M), wall = boards(kit, "white", trim, { foot: undefined });
  for (const e of [F, R, B, L]) { kit.wall(...e, H, wall, { foot: 0 }); cellar(kit, ...e, wall); }
  kit.hip(M, H, record.rise, { over: 0.55, skin: roof, trim }); kit.solid(...M);
  for (const [x, w] of [[3.4, 1], [6, 0.95], [8.7, 0.7], [9.9, 0.7]]) sash(kit, ...B, x, 3.15, w, 1.45, trim);
  for (const [x, w] of [[2.7, 0.7], [3.65, 0.7], [6.05, 1], [8.6, 0.7], [9.8, 0.7]]) sash(kit, ...B, x, 1.05, w, 1.2, trim);
  // The broad white board at the north corner.
  const q = kit.onWall(...B); kit.fine(() => kit.bar(q, 0.05, 1.4, 0, H - 0.5, 0.04, t));
  // The porch of the lower floor. Its roof is a light line below the windows.
  const P = [M[0] + 0.4, M[3], M[2] - 2.1, M[3] + 1.5], d = -2.7;
  kit.lean(P, -0.1, 0.3, { up: "front", over: 0.15, skin: roof, trim });
  floor(kit, P, d); stilts(kit, [[[P[0], P[3]], [P[2], P[3]]]], d, 2.8);
  for (let i = 0; i < 4; i++) kit.post([P[0] + 0.1 + ((P[2] - P[0] - 0.2) * i) / 3, P[3] - 0.1], d, -0.1, 0.16, t);
  for (const x of [4.2, 7.6]) sash(kit, ...B, x, d + 0.75, 0.9, 1.5, trim);
  door(kit, ...B, { x: 5.9, y: d, w: 0.95, h: 2.1, light: 0.4, trim, paint: "brown" });
  door(kit, ...F, { x: 5.2, w: 1, h: 2.2, light: 0.5, trim, paint: "brown" });
});

// 523 Terrace, brick over a frame. A corner with a small gable, a porch under a room, and pairs of windows.
register("ych-terrace-523", (kit, record) => {
  const M = rect(record.size), trim = record.trim ?? "white", t = "plain/" + trim, paint = record.paint ?? "cream", H = record.wall, [l, f, r, b] = M, [F, R, B, L] = sides(...M);
  const wall = kit.facade({ on: "brick", paint, trim, bays: 0, foot: "stone" }), wood = boards(kit, "white", trim, { foot: undefined }), two = (e, x, w) => { sash(kit, ...e, x, 4.35, w, 2.15, trim, { hood: 0.08 }); sash(kit, ...e, x, 0.45, w, 2.35, trim, { hood: 0.08 }); };
  for (const e of [F, R, B, L]) kit.wall(...e, H, wall);
  kit.hip(M, H, record.rise, { over: 0.55, skin: roof, trim, deck: 0.35 }); kit.solid(...M);
  kit.cornice([[l, f], [r, f], [r, b], [l, b]], H - 0.42, { high: 0.4, out: 0.35, skin: trim, style: "bracket", every: 1.1 });
  // The north west corner, with a gable of its own to each side.
  for (const x of [0.75, 1.75]) two(R, x, 0.62);
  two(F, 6.35, 0.62);
  const gablet = ([a, c], x, w, high) => {
    const p = kit.onWall(a, c);
    kit.plane([p(x - w / 2, H - 0.05, 0.6), p(x + w / 2, H - 0.05, 0.6), p(x, H + high, 0.6)], "clapboard/white");
    for (const s of [-1, 1]) { const q = [p(x + (s * w) / 2, H - 0.05, 0.75), p(x, H + high + 0.1, 0.75), p(x, H + high + 0.1, -2.6), p(x + (s * w) / 2, H - 0.05, -2.6)]; kit.plane(s > 0 ? q : q.reverse(), roof); }
    // Its back, above the flat top of the roof.
    kit.plane([p(x + w / 2, H - 0.05, -2.6), p(x - w / 2, H - 0.05, -2.6), p(x, H + high + 0.1, -2.6)], "clapboard/white");
    opening(kit, a, c, { x, y: H + 0.3, w: 0.35, h: 0.45, trim, ring: 0.05, bars: [1, 1], sill: false, clear: true });
  };
  gablet(R, 1.3, 2.9, 1.35); gablet(F, 1.4, 2.6, 1.35);
  // The room over the porch, and its posts.
  const o = r + 1.2, [n, s] = [f + 2.5, f + 6.5], z = 3.35, top = H - 0.4;
  kit.wall([o, n], [o, s], top - z, wood, { from: z, foot: 0 }); kit.wall([r, n], [o, n], top - z, wood, { from: z, foot: 0 }); kit.wall([o, s], [r, s], top - z, wood, { from: z, foot: 0 });
  kit.lean([r, n, o, s], top, top + 0.35, { up: "left", over: 0.25, skin: roof, trim });
  floor(kit, [r, n, o, s], z); floor(kit, [r, n, o, s], -0.06); kit.solid(r, n, o, s);
  sash(kit, [o, n], [o, s], 2.05, 4.35, 1.3, 2.0, trim, { bars: [2, 2] });
  for (const v of [n + 0.1, n + 1.8, n + 2.9, s - 0.1]) kit.post([o - 0.1, v], -0.06, z, 0.16, t);
  kit.rail([o - 0.1, n], [o - 0.1, s], 0, { high: 0.85, skin: trim }); stilts(kit, [[[o - 0.1, n], [o - 0.1, s]]], -0.1, 2);
  door(kit, ...R, { x: 4.6, w: 1, h: 2.3, light: 0.4, trim, paint: "brown" });
  for (const x of [7.45, 8.85]) two(R, x, 0.85);
  // The bay on the north front, of two floors, that CR shows.
  const e = f - 0.95, bay = [[[l + 0.1, f], [l + 0.7, e]], [[l + 0.7, e], [l + 2.0, e]], [[l + 2.0, e], [l + 2.6, f]]];
  for (const [a, c] of bay) kit.wall(a, c, H - 0.2, wall);
  kit.flat([bay[0][0], bay[1][0], bay[2][0], bay[2][1]], H - 0.2, "tinroof/tin");
  for (const x of [0.36, 0.94]) two(bay[1], x, 0.48);
  for (const i of [0, 2]) two(bay[i], 0.56, 0.55);
  door(kit, ...F, { x: 4.4, w: 1, h: 2.3, light: 0.4, trim, paint: "brown" });
  kit.steps([l + 4.4, f], [0, -1], { wide: 1.4, top: -0.06, skin: "weathered", rails: "weathered" });
  // The low south end and the round conservatory, from the map.
  const S = [l, b, r, b + 2.7], g = sides(...S);
  for (const i of [1, 2, 3]) kit.wall(...g[i], 3.1, wall);
  kit.flat([[S[0], S[1]], [S[2], S[1]], [S[2], S[3]], [S[0], S[3]]], 3.1, "tarroof/tar"); kit.solid(...S);
  kit.turret({ at: [r + 1.7, b - 1.6], wide: 3.8, sides: 8, high: 2.7, facade: boards(kit, "white", trim, { bays: 1, window: "sash", corners: false }), roof: "cone", rise: 0.9, skin: roof, trim, over: 0.2, finial: 0 });
  kit.solid(r, b - 3.5, r + 3.6, b + 0.3);
  kit.chimney([-0.6, 0.4], H + 0.8, H + 3, {});
});

// The old house on posts at Sixth and Terrace: square, white, with a low hip and nothing below but posts and shade.
register("ych-sixth-house", (kit, record) => {
  const M = rect(record.size), trim = record.trim ?? "white", H = record.wall, [F, R, B, L] = sides(...M), wall = boards(kit, "white", trim);
  for (const e of [F, R, B, L]) kit.wall(...e, H, wall, { foot: -0.35 });
  kit.hip(M, H, record.rise, { over: 0.45, skin: roof, trim }); kit.solid(...M);
  kit.plane([[M[0], M[3], -0.35], [M[2], M[3], -0.35], [M[2], M[1], -0.35], [M[0], M[1], -0.35]], "deck/plank");
  stilts(kit, [F, R, B, L, [[0, M[1]], [0, M[3]]]], -0.35, 2.3, 0.24);
  // The west side in EP and CR.
  for (const x of [2.25, 6.6]) { sash(kit, ...L, x, 3.75, 0.85, 1.75, trim); opening(kit, ...L, { x, y: 0.7, w: 1.75, h: 1.75, trim, ring: 0.16, bars: [2, 2] }); }
  // The north side in CR.
  for (const x of [2.6, 6.1]) { sash(kit, ...B, x, 3.75, 0.8, 1.75, trim); sash(kit, ...B, x, 0.75, 0.8, 1.75, trim); }
  door(kit, ...F, { x: 4.5, w: 0.95, h: 2.1, light: 0.3, trim, paint: "brown" });
  kit.steps([0, M[1]], [0, -1], { wide: 1.2, top: -0.06, skin: "weathered", rails: "weathered" });
  // A rail between the posts.
  const g = Math.min(kit.ground(M[0], 0), -1.6);
  if (g < -2.2) kit.fine(() => kit.beam([M[0], M[1], -2.1], [M[0], M[3], -2.1], 0.08, 0.2, "plain/white"));
});

// The furnished rooms at Fifth and Terrace. A gallery of two floors along the front: the upper one closed with
// white boards and openings, the lower one open between posts.
register("ych-furnished-rooms", (kit, record) => {
  const M = rect(record.size), trim = record.trim ?? "white", t = "plain/" + trim, H = record.wall, [l, f, r, b] = M, wall = boards(kit, "white", trim), up = 3.45, e = H - 0.1, p = f - 1.5, [s, n] = [l - 0.5, r + 0.5];
  for (const q of sides(...M)) kit.wall(...q, H, wall);
  kit.hip([l, p, r, b], H, record.rise, { over: 0.5, skin: roof, trim, deck: 0.2 }); kit.solid(l, p, r, b);
  floor(kit, [s, p, n, f], up); floor(kit, [s, p, n, f], -0.06);
  const P = [[s, p], [n, p]], q = kit.onWall(...P), wide = n - s, skin = kit.facade({ on: "boards", paint: "white", trim, bays: 0 });
  kit.wall(...P, 1.55, skin, { from: up, foot: 0, relief: false });
  // Between the openings the boards go up to the eave.
  for (const [a, c] of [[0, 1.15], [1.95, 3.25], [4.0, 6.75], [7.3, 8.05], [8.65, 9.75], [10.35, wide]]) kit.bar(q, a, c, up + 1.5, e, 0.03, "boards/white");
  for (const u of [s, n]) kit.wall(...(u === s ? [[s, f], [s, p]] : [[n, p], [n, f]]), e - up, skin, { from: up, foot: 0, relief: false });
  kit.bar(q, 0, wide, up - 0.2, up + 0.02, 0.05, t);
  for (const x of [0.6, 2.9, 4.8, 6.8, 8.8, 10.7]) kit.post([s + x, p + 0.1], -0.06, up, 0.2, t);
  stilts(kit, [[[s, p + 0.1], [n, p + 0.1]]], -0.1, 2.2);
  kit.rail([s + 6.8, p + 0.1], [s + 10.7, p + 0.1], 0, { high: 0.8, skin: trim });
  const [F] = sides(...M);
  for (const x of [1.6, 5.2, 8.6]) { sash(kit, ...F, x, 0.6, 0.9, 1.8, trim); sash(kit, ...F, x, up + 0.6, 0.9, 1.7, trim); }
  for (const x of [3.4, 7]) door(kit, ...F, { x, w: 0.95, h: 2.1, light: 0.3, trim, paint: "brown" });
  for (const [u, v, w, d, , , , high = H - 0.6, rise = 1.3] of record.wings) {
    const W = [u - w / 2, v - d / 2, u + w / 2, v + d / 2], g = sides(...W), along = w > d ? "u" : "v";
    for (let i = 0; i < 4; i++) kit.wall(...g[i], high, wall, (along === "v") === (i % 2 === 0) ? { gable: rise } : {});
    kit.gable(W, high, rise, { along, over: 0.3, skin: roof, trim }); kit.solid(...W);
  }
});

// 304 Sixth. A white pediment on the slope below the brow, over a porch on two floors, with boards down to the ground.
register("ych-sixth-304", (kit, record) => {
  const M = rect(record.size), [l, f, r, b] = M, trim = "white", t = "plain/" + trim, H = record.wall, p = f - 1.8, wall = boards(kit, "white", trim), [F, R, B, L] = sides(...M);
  for (const e of [F, R, B, L]) kit.wall(...e, H, wall);
  kit.wall([l - 0.3, p], [r + 0.3, p], 0, wall, { from: H, foot: 0, gable: record.rise });
  floor(kit, [l - 0.3, p, r + 0.3, f], H, "deck/white");
  kit.gable([l - 0.3, p, r + 0.3, b], H, record.rise, { along: "v", over: 0.45, skin: roof, trim });
  sash(kit, [l - 0.3, p], [r + 0.3, p], (r - l) / 2 + 0.3, H + 0.55, 1.5, 1.05, trim, { bars: [2, 2] });
  for (const z of [0, -3.1]) {
    floor(kit, [l, p, r, f], z);
    kit.rail([l, p + 0.08], [r, p + 0.08], z, { high: 0.8, skin: trim });
  }
  for (let i = 0; i < 4; i++) kit.post([l + 0.1 + ((r - l - 0.2) * i) / 3, p + 0.1], -3.1, H, 0.16, t);
  cellar(kit, [l, p], [r, p], kit.facade({ on: "boards", paint: "barn", trim: "barn", bays: 0 }), -3.1);
  for (const z of [0, -3.1]) { door(kit, ...F, { x: (r - l) / 2, y: z, w: 0.95, h: 2.1, light: 0.3, trim, paint: "brown" }); for (const x of [1.4, r - l - 1.4]) sash(kit, ...F, x, z + 0.6, 0.85, 1.6, trim); }
  kit.chimney([1, 1.5], H, H + record.rise + 0.9, { wide: 0.55, deep: 0.55 });
  kit.solid(...M);
});

// 227 Alder at the edge of the bank. The front is on Alder, so EP sees the long side at the right of u: a low part with a dark
// opening, then the white wall under a small gable, and a chimney at the end of the ridge.
register("ych-alder-227", (kit, record) => {
  const [l, f, r, b] = rect(record.size), trim = "white", H = record.wall, rise = record.rise, wall = boards(kit, "white", trim), [F, R, B, L] = sides(l, f, r, b);
  kit.wall(...F, H, wall, { gable: rise }); kit.wall(...B, H, wall, { gable: rise }); kit.wall(...L, H, { ...wall, bays: 3 }); kit.wall(...R, H, wall);
  kit.gable([l, f, r, b], H, rise, { along: "v", over: 0.3, skin: roof, trim });
  // The cross gable, 2.9 m wide.
  const g = f + 2.6;
  kit.wall([r + 0.05, g - 1.45], [r + 0.05, g + 1.45], 0.5, wall, { from: H - 0.1, foot: 0, gable: 2.3 });
  kit.gable([0, g - 1.45, r + 0.05, g + 1.45], H + 0.4, 2.3, { along: "u", over: 0.22, ends: [0, 0.25], skin: roof, trim });
  sash(kit, [r + 0.05, g - 1.45], [r + 0.05, g + 1.45], 1.45, H + 0.35, 0.75, 1.3, trim);
  for (const v of [f + 3.1, f + 5]) sash(kit, ...R, v - f, 1.3, 0.75, 1.6, trim);
  // The low part to the north, open on this side.
  const n = [l, f - 4.7, r, f], h = 3.2, N = sides(...n);
  for (const i of [0, 3]) kit.wall(...N[i], h, wall);
  kit.wall([r, f - 1.4], [r, f], h, wall); kit.wall([r, f - 4.7], [r, f - 1.4], 1.3, wall);
  kit.wall([r, f - 4.7], [r, f - 1.4], 0.4, wall, { from: h - 0.4, foot: 0 });
  floor(kit, n, 0); for (const v of [f - 4.6, f - 3]) kit.post([r - 0.08, v], 0, h, 0.14, "plain/" + trim);
  kit.lean([l, f - 4.7, r, f], h, h + 0.7, { up: "back", over: 0.25, skin: roof, trim });
  kit.chimney([-0.2, b - 0.45], H, H + rise + 1.3, { wide: 0.6, deep: 0.6 });
  kit.solid(l, f - 4.7, r, b);
});

// The square house on the brow south of Alder. A low hipped roof with the chimney at its top, and three rows of windows to the west,
// the lowest of them in the bank. u runs north, so the west side is the back.
register("ych-brow-house", (kit, record) => {
  const M = rect(record.size), [l, f, r, b] = M, trim = "white", H = record.wall, wall = boards(kit, "white", trim), [F, R, B, L] = sides(...M);
  kit.wall(...F, H, { ...wall, bays: 3, storeys: 2 }); kit.wall(...R, H, wall); kit.wall(...L, H, { ...wall, bays: 2, storeys: 2 });
  kit.wall(...B, H, wall); cellar(kit, ...B, wall); cellar(kit, ...R, wall);
  const q = kit.onWall(...B);
  kit.fine(() => kit.bar(q, 0, r - l, 3.3, 3.55, 0.05, "plain/" + trim));
  // Along the back x runs from the north end to the south.
  for (const x of [1.6, 6.2]) { sash(kit, ...B, x, H - 2.3, 0.95, 1.7, trim); sash(kit, ...B, x, -1, 0.95, 1.7, trim); }
  sash(kit, ...B, 2.7, 1.5, 0.95, 1.5, trim);
  // A dark opening at the south corner.
  kit.plane([q(5.9, 0.5, 0.03), q(r - l - 0.1, 0.5, 0.03), q(r - l - 0.1, 3.2, 0.03), q(5.9, 3.2, 0.03)], "plain/black");
  kit.fine(() => { for (const x of [5.9, r - l - 0.1]) kit.bar(q, x - 0.07, x + 0.07, 0.5, 3.2, 0.09, "plain/" + trim); });
  kit.hip(M, H, record.rise, { over: 0.75, skin: roof, trim });
  kit.chimney([0, 0], H + record.rise - 0.8, H + record.rise + 1.2, { wide: 0.7, deep: 0.7 });
  kit.solid(...M);
});

// 305 Seventh. A long dark roof with a hip at the north, low rooms before it to the west and two chimneys on the ridge.
register("ych-seventh-305", (kit, record) => {
  const [l, f, r, b] = rect(record.size), trim = "tan", H = record.wall, rise = record.rise, wall = kit.facade({ on: "clapboard", paint: "tan", trim, bays: 5, corners: true, foot: "stone", window: "sash" }), [F, R, B, L] = sides(l, f, r, b);
  kit.wall(...F, H, wall); kit.wall(...B, H, { ...wall, bays: 0 }); kit.wall(...R, H, { ...wall, bays: 2 }); kit.wall(...L, H, { ...wall, bays: 2 }, { gable: rise });
  const z = H + rise, h = r - 4.2, o = 0.5, k = o * (rise / (b - f) * 2);
  kit.plane([[l - 0.3, f - o, H - k], [r + o, f - o, H - k], [h, 0, z], [l - 0.3, 0, z]], roof);
  kit.plane([[r + o, b + o, H - k], [l - 0.3, b + o, H - k], [l - 0.3, 0, z], [h, 0, z]], roof);
  kit.plane([[r + o, f - o, H - k], [r + o, b + o, H - k], [h, 0, z]], roof);
  // To the west one low room with a pale wall, and the roof drawn down over it.
  const W = [0.5, b, 6.5, b + 2.6], e = sides(...W);
  for (const i of [1, 2, 3]) kit.wall(...e[i], 2.6, { ...wall, bays: 0 });
  for (const x of [1.5, 4.4]) sash(kit, ...e[2], x, 0.8, 0.8, 1.3, trim);
  kit.lean(W, 2.6, 3.9, { up: "front", over: 0.35, skin: roof, trim });
  for (const x of [1.5, 9.5, 12]) sash(kit, ...B, x, 0.9, 0.85, 1.7, trim);
  kit.chimney([3, 0], z - 0.6, z + 1, { wide: 0.8, deep: 0.7 }); kit.chimney([-4.6, 0], z - 0.6, z + 0.8, { wide: 0.7, deep: 0.7 });
  veranda(kit, [l, f - 2, r, f]);
  kit.solid(l, f, r, b);
});
function veranda(kit, [l, f, r, b]) {
  floor(kit, [l, f, r, b], 0);
  for (let i = 0; i < 6; i++) kit.post([l + 0.1 + ((r - l - 0.2) * i) / 5, f + 0.1], 0, 2.7, 0.15, "plain/tan");
  kit.lean([l, f, r, b], 2.7, 3.5, { up: "back", over: 0.3, skin: roof, trim: "tan" });
  kit.steps([0, f], [0, -1], { wide: 1.6, top: 0, skin: "plank" });
}

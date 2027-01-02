// The frame houses of sawn boards from the fifties and the first half of the sixties, of which no
// picture is known. What they have here is read from their neighbours that Clark photographed about
// 1859 (AE, AF and DE), Sammis about 1865 (AV) and Robinson a few years later (AG):
//
// - a front of narrow clapboards with white paint, and behind it bare boards set on end
// - a low roof of shingles, its ridge along the street or away from it, or hidden by a false front
//   that ends in a straight board
// - sashes of twelve panes in plain casings, a few with dark shutters, and doors with glass in the
//   upper half in the shops
// - porches on square posts under a roof that is nearly flat, without rails
// - small chimneys of brick or only a stovepipe
// - houses of bare boards all over, mostly behind the others
//
// "frame-house"        the plain one
// "porch-house"        with a porch along the front
// "false-front-house"  with a straight false front, for a shop or a house
// "board-house"        of bare boards, with a door of planks and small lights
//
// Which house was which is a guess, and so is where its doors, windows and chimney are.
import { door, falseFront, sash, wood } from "./commercial-1865.js";
import { barrel, wood as firewood } from "./first-cabins.js";
import { register } from "./index.js";

const rect = (w, d) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
const bare = "boards/weathered", dark = "plain/black";

// A sash in its casing. The bars between the panes are for who stands near.
function light(kit, p, x, y, wide, high, { trim, across = 3, up = 4, shutters }) {
  const x0 = x - wide / 2, x1 = x + wide / 2, skin = "plain/" + trim;
  sash(kit, p, x0, x1, y, y + high, { across: 1, up: 2, trim: skin });
  kit.fine(() => {
    for (let i = 1; i < across; i++) { const at = x0 + (wide * i) / across; kit.bar(p, at - 0.014, at + 0.014, y, y + high, 0.085, skin, { top: false, under: false }); }
    for (let i = 1; i < up; i++) if (i * 2 !== up) { const at = y + (high * i) / up; kit.bar(p, x0, x1, at - 0.014, at + 0.014, 0.085, skin, { ends: false }); }
    if (shutters) for (const [l, r] of [[x0 - 0.12 - wide / 2, x0 - 0.12], [x1 + 0.12, x1 + 0.12 + wide / 2]]) kit.bar(p, l, r, y - 0.05, y + high + 0.05, 0.05, shutters);
  });
}
// A door of planks on two ledges, with a wooden latch.
function planks(kit, p, x, high = 1.95) {
  kit.bar(p, x - 0.43, x + 0.43, 0, high, 0.03, "boards/plank");
  kit.fine(() => {
    for (const s of [-0.53, 0.43]) kit.bar(p, x + s, x + s + 0.1, 0, high + 0.1, 0.06, "plain/weathered");
    kit.bar(p, x - 0.43, x + 0.43, high, high + 0.1, 0.06, "plain/weathered");
    for (const y of [0.3, high - 0.4]) kit.bar(p, x - 0.4, x + 0.4, y, y + 0.13, 0.055, "plain/weathered");
    kit.bar(p, x + 0.26, x + 0.38, 1, 1.04, 0.08, dark);
  });
}
// The rails and stiles of a door that stand before its panels, and the knob.
function panels(kit, p, x, high, leaf) {
  kit.fine(() => {
    for (const s of [-0.42, -0.05, 0.32]) kit.bar(p, x + s, x + s + 0.1, 0.04, high, 0.085, leaf);
    for (const y of high > 1 ? [0.04, 0.85, high - 0.12] : [0.04, high - 0.12]) kit.bar(p, x - 0.42, x + 0.42, y, y + 0.12 + (y < 0.1 ? 0.08 : 0), 0.084, leaf);
    kit.bar(p, x + 0.35, x + 0.4, 0.92, 0.97, 0.12, dark);
  });
}

function build(kit, record, { w, d }, { raw = false, porch = false, straight = false }) {
  const storeys = record.storeys ?? 1, two = storeys >= 2, half = storeys % 1 > 0, across = record.ridge ? record.ridge !== "in" : w > d;
  const white = !raw && record.paint !== "weathered", paint = white ? record.paint ?? "white" : "weathered", trim = white ? "white" : raw ? "weathered" : "canvas";
  // All chance that the shell needs falls here, before any detail.
  const side = kit.chance(0.5) ? 1 : -1, allWhite = white && kit.chance(0.25), brick = !raw && kit.chance(0.6), shutters = white && !straight && kit.chance(0.35) ? "boards/olive" : null, worn = raw || kit.chance(0.5);
  const face = raw ? wood(kit, paint, { on: "boards", corners: false }) : wood(kit, paint, { trim }), flank = allWhite ? wood(kit, paint, { trim }) : wood(kit, "weathered", { on: "boards", corners: false });
  const [a, b, c, e] = rect(w, d), high = two ? 5.5 : half ? 3.45 : raw ? 2.45 : 2.8, front = a[1];
  // A deep house with its ridge along the street has a low part behind, under a roof of its own.
  const deep = across && !straight && d > 6.5 ? 5.2 : d, v1 = front + deep, r1 = [b[0], v1], l1 = [a[0], v1];
  const rise = ((across ? deep : w) / 2) * (half ? 0.74 : 0.56), slope = straight && across;
  // Where the roof falls from a false front to the back, the walls are lower there.
  const low = slope ? 2.35 : 2, lean = slope ? 3.5 : high - 0.15, top = straight ? (slope ? 4.35 : high + rise + 0.3) : high, roof = { skin: worn ? "roof/weathered" : "roof/shingle", trim: allWhite ? "white" : "weathered" };
  const walls = [[a, b], [b, r1], [r1, l1], [l1, a]];

  if (straight) falseFront(kit, a, b, top, face, { cap: trim, out: 0.24 });
  else kit.wall(a, b, high, face, { gable: across ? 0 : rise });
  const leanTo = (f, skin) => {
    kit.wall([b[0], f], c, low, flank), kit.wall(c, e, low, flank), kit.wall(e, [a[0], f], low, flank);
    kit.plane([[b[0], f, low], [...c, low], [b[0], f, lean]], skin), kit.plane([[...e, low], [a[0], f, low], [a[0], f, lean]], skin);
    kit.lean([a[0], f, c[0], c[1]], low, lean, { up: "front", over: 0.15, ...roof });
  };
  const skin = allWhite ? "clapboard/" + paint : bare;
  if (slope) leanTo(front + 0.14, skin);
  else {
    for (const [i, [p, q]] of walls.entries()) if (i) kit.wall(p, q, high, flank, { gable: (i % 2 === 1) === across ? rise : 0 });
    const ends = [straight ? 0 : 0.18, 0.18];
    kit.gable([a[0], straight ? front + 0.14 : front, b[0], v1], high, rise, { along: across ? "u" : "v", over: 0.22, ends: across ? [0.18, 0.18] : ends, ...roof, trim: white && !straight ? "white" : roof.trim });
    if (deep < d) leanTo(v1, skin);
  }
  // Smoke goes up at the ridge.
  const spot = slope ? [side * w * 0.3, d * 0.2] : across ? [side * (w / 2 - 1), front + deep / 2] : [side * 0.45, d * 0.18], ridge = slope ? 3.5 : high + rise;
  if (brick) kit.chimney(spot, ridge - 1, ridge + 0.75, { wide: 0.5, deep: 0.5, skin: "brick/brick" });
  else kit.cylinder(spot, ridge - 1.2, ridge + 0.8, 0.085, 0.085, { sides: 8, skin: "plain/iron" });

  // The front: a door with windows beside it, in even parts of the wall.
  const shop = record.kind === "store", p = kit.onWall(a, b), n = w < 4.6 ? 2 : w < 7.7 ? 3 : w < 10 ? 4 : 5, mid = n === 2 ? (side > 0 ? 0 : 1) : n === 4 ? (side > 0 ? 1 : 2) : n >> 1;
  const wide = raw ? 0.66 : shop ? 0.95 : 0.76, tall = raw ? 0.8 : shop ? 1.65 : 1.4, sill = raw ? 1.05 : shop ? 0.8 : 0.85, look = { trim, across: raw ? 2 : 3, up: raw ? 2 : 4 };
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n;
    if (i !== mid) { if (!raw || n < 4 || i % 2 === 0) light(kit, p, x, sill, wide, tall, { ...look, shutters: w / n > 2 ? shutters : null }); }
    else if (raw) planks(kit, p, x);
    else {
      const leaf = "plain/" + (white ? kit.pick(["white", "white", "grey"]) : "weathered");
      door(kit, p, x - 0.42, x + 0.42, 2.1, { glass: shop ? 1.15 : 0, leaf, trim: "plain/" + trim });
      panels(kit, p, x, shop ? 0.9 : 2.1, leaf);
    }
    if (two) light(kit, p, x, 3.55, 0.76, 1.3, look);
  }
  // Under the roof there is a room with a small sash in each gable.
  const gables = across ? [[b, r1], [l1, a]] : straight ? [[c, e]] : [[a, b], [c, e]];
  if (half) for (const [q, r] of gables) light(kit, kit.onWall(q, r), (across ? deep : w) / 2, high - 0.15, 0.62, 0.85, { ...look, up: 2 });
  const right = kit.onWall(b, c), left = kit.onWall(e, a), back = kit.onWall(c, e), other = { ...look, trim: allWhite ? "white" : "weathered" };
  for (const [q, s] of [[right, 1], [left, -1]]) {
    const at = (v) => (s > 0 ? v : d - v);
    light(kit, q, at(deep * (s === side ? 0.5 : 0.36)), sill, raw ? 0.6 : 0.7, raw ? 0.7 : 1.15, other);
    if (d > 8.5 && !raw && deep === d) light(kit, q, at(d * 0.76), sill, 0.7, 1.15, other);
    if (two) light(kit, q, at(deep * 0.5), 3.55, 0.7, 1.15, other);
  }
  planks(kit, back, w * (0.5 + side * 0.2), 1.8);
  if (w > 5) light(kit, back, w * (0.5 - side * 0.22), 1, 0.6, 0.6, { ...other, across: 2, up: 2 });

  if (porch) {
    const f = front - 1.7, eave = 2.42, join = 2.72, post = "plain/" + trim, m = Math.max(3, Math.round(w / 2.3)), under = Math.min(-0.1, kit.ground(a[0], f), kit.ground(b[0], f)) - 0.15;
    kit.box([a[0], f, under], [b[0], front, 0.02], "deck/weathered");
    kit.plane([[a[0] - 0.12, f - 0.15, eave], [b[0] + 0.12, f - 0.15, eave], [b[0] + 0.12, front, join], [a[0] - 0.12, front, join]], roof.skin);
    kit.plane([[a[0] - 0.12, front, join - 0.1], [b[0] + 0.12, front, join - 0.1], [b[0] + 0.12, f - 0.15, eave - 0.1], [a[0] - 0.12, f - 0.15, eave - 0.1]], "boards/" + trim);
    kit.box([a[0] - 0.12, f - 0.15, eave - 0.2], [b[0] + 0.12, f - 0.05, eave], post, { under: true });
    for (const [u, s] of [[a[0], -1], [b[0], 1]]) { const q = [[u, f - 0.05, eave - 0.2], [u, front, eave - 0.2], [u, front, join - 0.06], [u, f - 0.05, eave - 0.04]]; kit.plane(s > 0 ? q : q.reverse(), post); }
    for (let i = 0; i <= m; i++) {
      const u = a[0] + 0.1 + ((w - 0.2) * i) / m;
      // None stands before the door.
      if (i && i < m && Math.abs(u - (a[0] + ((mid + 0.5) * w) / n)) < 0.5) continue;
      kit.post([u, f + 0.08], 0, eave - 0.18, 0.14, post);
      kit.fine(() => kit.box([u - 0.11, f - 0.03, eave - 0.34], [u + 0.11, f + 0.19, eave - 0.2], post, { under: true }));
    }
    kit.solid(a[0], f, a[0] + 0.16, f + 0.16), kit.solid(b[0] - 0.16, f, b[0], f + 0.16);
  }
  // A few planks before a door whose sill lies above the ground.
  const at = a[0] + ((mid + 0.5) * w) / n, out = front - (porch ? 1.7 : 0.02);
  if (kit.ground(at, out - 0.5) < -0.2) kit.steps([at, out], [0, -1], { wide: 1.2, skin: "plank" });
  const behind = a[0] + w * (0.5 - side * 0.2);
  if (kit.ground(behind, c[1] + 0.5) < -0.2) kit.steps([behind, c[1] + 0.02], [0, 1], { wide: 1, skin: "plank" });

  kit.fine(() => {
    // Strips over the seams of the boards, on some.
    if (raw && kit.chance(0.6)) for (const [q, long, gable] of [[p, w, !across], [right, d, across], [back, w, !across && deep === d], [left, d, across]]) for (let x = 0.3; x < long - 0.1; x += 0.3) {
      const v = q === right ? x : q === left ? d - x : 0, inLean = deep < d && (q === back || v > deep), up = inLean ? low - 0.05 : high - 0.05 + (gable && !inLean ? rise * (1 - Math.abs((q === left ? x - (d - deep) : x) / ((across ? deep : w) / 2) - 1)) - 0.1 : 0);
      kit.bar(q, x - 0.025, x + 0.025, 0, up, 0.024, "plain/weathered", { under: false });
    }
    firewood(kit, side * (w / 2 + 0.75) - 0.35, side * (w / 2 + 0.75) + 0.35, d * 0.3);
    if (kit.chance(0.5)) barrel(kit, [-side * (w / 2 + 0.4), d * 0.25]);
  });
}

register("frame-house", (kit, record, { q }) => build(kit, record, q, {}));
register("porch-house", (kit, record, { q }) => build(kit, record, q, { porch: true }));
register("false-front-house", (kit, record, { q }) => build(kit, record, q, { straight: true }));
register("board-house", (kit, record, { q }) => build(kit, record, q, { raw: true }));

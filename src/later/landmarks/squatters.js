// The squatters' cabins on the hill below Front Street, where the Pike Place Market is now,
// and among them the two cabins of Kikisoblu, whom the town called Princess Angeline.
//
// "squatter" is one builder for all the cabins that nobody photographed close up. What they
// have in common is read from the panorama that Ron Edge numbered for Paul Dorpat (see
// seattle/fits/fit_pike_hill.py) and from what stands around her cabins in La Roche's and
// Haynes's photographs: one low room of upright boards or siding, seldom with any paint, a
// roof of shakes or tarred paper, a stovepipe, sheds built on, posts under the side of the
// bay, a stoop, washing, a scrap of fence. Which cabin has which of them is chance, unless
// its record says. The place and the size are those of the map of 1893.
import { register } from "./index.js";

const rect = (l, f, r, b) => [[l, f], [r, f], [r, b], [l, b]];
const pale = "plain/white", grey = "plain/weathered", dark = "plain/black", post = "timber/weathered";

// ---- things that stand about, all of them detail
function barrel(kit, [u, v], z = kit.ground(u, v), { r = 0.27, high = 0.78, skin = "boards/plank", full } = {}) {
  kit.lathe([u, v], [[r * 0.86, z], [r, z + high * 0.32], [r, z + high * 0.68], [r * 0.86, z + high], [r * 0.76, z + high], [r * 0.76, z + high - 0.1]], { sides: 10, skin });
  for (const h of [0.2, 0.74]) kit.cylinder([u, v], z + high * h, z + high * h + 0.05, r * 1.0, r * 1.02, { sides: 10, skin: "plain/iron", cap: false });
  if (full) kit.cylinder([u, v], z + high - 0.12, z + high - 0.1, r * 0.76, r * 0.76, { sides: 10, skin: dark });
}
// Lengths of board lying across each other.
function scraps(kit, [u, v], n, wide = 1.2, long = 1.8) {
  for (let i = 0; i < n; i++) {
    const a = kit.between(0, 3.14), l = kit.between(0.4, 1) * long * 0.5, x = u + kit.between(-1, 1) * wide * 0.5, y = v + kit.between(-1, 1) * wide * 0.5, d = [Math.cos(a) * l, Math.sin(a) * l];
    const p = [x - d[0], y - d[1]], q = [x + d[0], y + d[1]], up = 0.05 + 0.035 * i;
    kit.beam([...p, kit.ground(...p) + up], [...q, kit.ground(...q) + up + kit.between(0, 0.1)], kit.between(0.12, 0.26), 0.035, kit.pick([post, "timber/plank", grey]));
  }
}
function firewood(kit, u0, u1, v, high = 0.7) {
  for (let z = 0; z < high; z += 0.16) for (let u = u0 + 0.08 * (Math.round(z / 0.16) % 2); u < u1; u += 0.17) {
    const g = kit.ground(u, v) + 0.08 + z;
    kit.beam([u, v - 0.22, g], [u, v + 0.22, g], 0.15, 0.15, kit.chance(0.3) ? "timber/plank" : post);
  }
}
// Boards or slats on two rails along uneven ground, seen from both sides.
function palings(kit, a, b, { high = 1.15, every = 0.17, wide = 0.12, gap = 0, skin = grey, lift = () => 0, rough = 0.06, rails = 2, side = 1 } = {}) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / every)), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], out = [d[1] * side, -d[0] * side];
  const at = (x, o = 0) => [a[0] + d[0] * x + out[0] * o, a[1] + d[1] * x + out[1] * o], floor = (x) => kit.ground(...at(x)) + lift(x);
  for (let i = 0; i < n; i++) {
    if (kit.chance(gap)) continue;
    const x = ((i + 0.5) * l) / n, z = floor(x), p = at(x, 0.05);
    kit.beam([...p, z + 0.03], [...p, z + high + kit.between(-1, 1) * rough], 0.025 + (wide - 0.025) * Math.abs(d[1]), 0.025 + (wide - 0.025) * Math.abs(d[0]), skin);
  }
  const m = Math.max(1, Math.round(l / 2.2));
  for (let k = 0; k <= m; k++) {
    const x = (k * l) / m, z = floor(x), p = at(x, -0.05);
    kit.post(p, z - 0.35, z + high - 0.05, 0.1, post);
    if (k < m) for (const h of rails > 1 ? [0.28, high - 0.24] : [high - 0.24]) kit.beam([...at(x), z + h], [...at(((k + 1) * l) / m), floor(((k + 1) * l) / m) + h], 0.045, 0.09, post);
  }
}
function washing(kit, a, b, high = 1.9) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], za = kit.ground(...a) + high, zb = kit.ground(...b) + high, z = (x) => za + ((zb - za) * x) / l - 0.3 * Math.sin((Math.PI * x) / l);
  for (const [p, h] of [[a, za], [b, zb]]) kit.post(p, h - high - 0.3, h + 0.1, 0.08, post);
  for (let i = 0; i < 6; i++) kit.beam([a[0] + (d[0] * l * i) / 6, a[1] + (d[1] * l * i) / 6, z((l * i) / 6)], [a[0] + (d[0] * l * (i + 1)) / 6, a[1] + (d[1] * l * (i + 1)) / 6, z((l * (i + 1)) / 6)], 0.02, 0.02, grey, { ends: false });
  for (let x = 0.35; x < l - 0.7; ) {
    const w = kit.between(0.4, 1.25), h = kit.between(0.45, 1.15), e = Math.min(l - 0.2, x + w), at = (s, y) => [a[0] + d[0] * s, a[1] + d[1] * s, z(s) - y];
    const cloth = [at(x, h), at(e, h * kit.between(0.9, 1.05)), at(e, 0), at(x, 0)], skin = kit.pick(["canvas/white", "canvas/white", "canvas/white", "canvas/canvas", "canvas/blue", "canvas/barn"]);
    kit.plane(cloth, skin), kit.plane(cloth.slice().reverse(), skin);
    x = e + kit.between(0.06, 0.4);
  }
}
function stovepipe(kit, at, z, high, r = 0.085) {
  kit.cylinder(at, z, z + high, r, r, { sides: 8, skin: "plain/iron" });
  kit.fine(() => {
    kit.cylinder(at, z + high + 0.07, z + high + 0.16, r * 1.7, r * 0.3, { sides: 8, skin: "plain/iron" });
    kit.box([at[0] - 0.2, at[1] - 0.2, z - 0.05], [at[0] + 0.2, at[1] + 0.2, z + 0.06], "tinroof/tin");
  });
}

// One room: walls that stop at the sill where the ground falls away, posts under it, a roof.
function room(kit, [l, f, r, b], { high, rise, roof, along, up, skin, cover, trim, over, dress = () => ({}), boards = false, open = {} }) {
  const path = rect(l, f, r, b), names = ["front", "right", "back", "left"];
  const lifted = (u, v) => (rise * { back: v - f, front: b - v, right: u - l, left: r - u }[up]) / (up === "back" || up === "front" ? b - f : r - l);
  path.forEach((p, i) => {
    const q = path[(i + 1) % 4], name = names[i];
    if (open[name]) return;
    const wide = Math.hypot(q[0] - p[0], q[1] - p[1]), low = Math.min(kit.ground(...p), kit.ground(...q), kit.ground((p[0] + q[0]) / 2, (p[1] + q[1]) / 2));
    const gabled = roof === "gable" && (along === "v") === (i % 2 === 0), face = kit.facade({ ...skin, ...dress(name, wide), trim, foot: "boards" });
    // Down to the ground on the side of the hill, on posts on that of the bay.
    const foot = low < -0.6 && !boards ? -0.24 : undefined;
    if (roof === "lean") kit.wall(p, q, high, face, { foot, top: [[wide, high + lifted(...q)], [0, high + lifted(...p)]] });
    else kit.wall(p, q, high, face, { foot, gable: gabled ? rise : 0 });
    if (foot === undefined) return;
    const n = Math.max(1, Math.round(wide / 2.1));
    for (let k = 0; k < n; k++) {
      const c = [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n], s = [c[0] + (c[0] > (l + r) / 2 ? -0.09 : 0.09), c[1] + (c[1] > (f + b) / 2 ? -0.09 : 0.09)], z = kit.ground(...s);
      if (z < -0.35) kit.post(s, z - 0.3, -0.12, 0.17, post);
    }
    kit.fine(() => {
      kit.beam([...p, -0.2], [...q, -0.2], 0.2, 0.18, post);
      if (low < -1.5 && wide > 1.8) kit.beam([p[0], p[1], -0.35], [q[0], q[1], Math.max(low + 0.15, -2.6)], 0.05, 0.14, post);
    });
  });
  // The underside of the floor, dark from the beach.
  kit.plane([[l, f, -0.22], [l, b, -0.22], [r, b, -0.22], [r, f, -0.22]], "deck/pile");
  const eave = over ?? 0.2;
  if (roof === "lean") kit.lean([l, f, r, b], high, high + rise, { up, over: eave, skin: cover, trim, deep: 0.09 });
  else if (roof === "hip") kit.hip([l, f, r, b], high, rise, { over: eave, skin: cover, trim, deep: 0.1 });
  else kit.gable([l, f, r, b], high, rise, { along, over: eave, ends: [eave * 0.8, eave * 0.8], skin: cover, trim, deep: 0.1 });
}

const COVERS = ["roof/shingle", "roof/shingle", "roof/weathered", "roof/weathered", "tarroof/tar", "boards/weathered"];
// Where a photograph shows the walls the record says "squatter-boards" or "squatter-siding".
const cabin = (shown) => (kit, record, p) => {
  const { w, d } = p.q, l = -w / 2, f = -d / 2, small = Math.min(w, d) < 2.7;
  // What this one is made of. Every choice is taken in every run, in the same order.
  const paint = record.paint ?? kit.pick(["weathered", "weathered", "weathered", "weathered", "weathered", "plank", "brown", "grey", "white"]);
  const chosen = kit.pick(["boards", "boards", "boards", "clapboard", "clapboard", "shingles"]), on = shown ?? chosen, skin = { on, paint, bays: 0, corners: on === "clapboard", window: "barn", lit: 0.42 };
  const trim = record.trim ?? (paint === "white" || (kit.chance(0.16) && !shown) ? "white" : paint === "brown" ? "weathered" : paint);
  const cover = kit.pick(COVERS), storeys = Math.max(1, Math.floor(record.storeys ?? 1)), high = record.wall ?? (small ? kit.between(2.0, 2.2) : kit.between(2.3, 2.6)) + (storeys - 1) * 2.2;
  const roof = ["lean", "hip", "flat"].includes(record.roof) ? (record.roof === "flat" ? "lean" : record.roof) : "gable";
  const along = record.ridge === "in" ? "v" : record.ridge === "across" ? "u" : w > d ? "u" : "v";
  // A lean roof falls towards the bay, as most of them do in the panorama.
  const up = ["front", "right", "back", "left"].map((k) => [k, kit.ground(...{ front: [0, f - 1], right: [w / 2 + 1, 0], back: [0, d / 2 + 1], left: [l - 1, 0] }[k])]).sort((a, b) => b[1] - a[1])[0][0];
  const rise = record.rise ?? (roof === "lean" ? Math.min(0.85, 0.2 * (up === "back" || up === "front" ? d : w)) : (along === "v" ? w : d) * kit.between(0.34, 0.48));
  const doorLeft = kit.chance(0.5), glass = kit.pick(["barn", "barn", "cottage", "slit"]), boarded = kit.chance(0.3), lots = [0, 1, 2, 3, 4, 5, 6, 7].map(() => kit.rand());
  const side = record.kind === "shed" || record.kind === "outhouse";
  const dress = (name, wide) => {
    const n = storeys;
    if (name === "front") return { storeys: n, first: high / n, bays: wide > 3 ? 2 : 1, ground: "door", door: wide > 3 && !doorLeft ? 1 : 0, window: high / n > 2.28 ? glass : "slit" };
    if (side || wide < 2) return { bays: 0 };
    return { storeys: n, first: high / n, bays: lots[name === "back" ? 0 : name === "left" ? 1 : 2] < 0.75 ? Math.max(1, Math.round(wide / 3.6)) : 0, window: high / n > 2.28 ? glass : "slit" };
  };
  room(kit, [l, f, w / 2, d / 2], { high, rise, roof, along, up, skin, cover, trim, dress, boards: boarded });
  for (const [u, v, wide, deep] of record.wings ?? []) {
    // Sheds built on, lower than the house and falling away from it.
    const far = { left: -u / w, right: u / w, front: -v / d, back: v / d }, out = Object.entries(far).sort((a, b) => b[1] - a[1])[0][0], back = { left: "right", right: "left", front: "back", back: "front" }[out];
    const run = out === "left" || out === "right" ? wide : deep, fall = Math.min(0.6, run * 0.24), on2 = kit.pick(["boards", "boards", on]);
    room(kit, [u - wide / 2, v - deep / 2, u + wide / 2, v + deep / 2], { high: Math.min(high - 0.15, 2.25) - fall, rise: fall, roof: "lean", up: back, skin: { ...skin, on: on2, paint: kit.pick([paint, "weathered"]), corners: false }, cover: kit.pick(COVERS), trim: "weathered", over: 0.12, boards: boarded });
  }
  // The stove goes out through the roof beside the ridge.
  if (!side || lots[3] < 0.3) {
    const at = [w * 0.24 * (doorLeft ? 1 : -1), d * 0.2];
    const z = roof === "lean" ? high + (rise * { back: at[1] - f, front: d / 2 - at[1], right: at[0] - l, left: w / 2 - at[0] }[up]) / (up === "back" || up === "front" ? d : w) : high + rise * (1 - Math.abs(along === "v" ? at[0] / (w / 2) : at[1] / (d / 2)));
    stovepipe(kit, at, z - 0.06, roof === "lean" ? 0.9 : high + rise - z + 0.55);
  }
  // The way in: a stoop where the door stands clear of the ground, and a roof over it.
  const stoop = !(record.porches ?? []).length, bays = w > 3 ? 2 : 1, at = l + (w * ((w > 3 && !doorLeft ? 1 : 0) + 0.5)) / bays, below = kit.ground(at, f - 1.1);
  for (const [u, v, wide, deep] of record.porches ?? []) porch(kit, [u - wide / 2, v - deep / 2, u + wide / 2, v + deep / 2], { d, w, high, roofed: lots[4] < 0.75, cover, high0: high });
  if (stoop && below < -0.3) {
    const a = Math.max(l, at - 0.75), b = Math.min(w / 2, at + 0.75);
    kit.box([a, f - 1.05, -0.12], [b, f, -0.02], "deck/plank", { under: true });
    for (const u of [a + 0.08, b - 0.08]) kit.post([u, f - 0.97], kit.ground(u, f - 0.97) - 0.3, -0.1, 0.12, post);
    kit.steps([(a + b) / 2, f - 1.05], [0, -1], { wide: 0.95, top: -0.02, skin: "plank", sides: "weathered" });
    kit.solid(a, f - 1.05, b, f);
    kit.fine(() => { if (below < -0.8) for (const u of [a + 0.03, b - 0.03]) for (const h of [0.45, 0.92]) kit.beam([u, f - 1.02, h], [u, f, h], 0.04, 0.08, post); });
  }
  kit.fine(() => {
    // Strips over the joints of the boards, where they are upright.
    if (on === "boards" && storeys === 1) for (const [a, b] of [[[l, f], [w / 2, f]], [[w / 2, f], [w / 2, d / 2]], [[l, d / 2], [l, f]]]) {
      const q = kit.onWall(a, b), long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let x = 0.15; x < long; x += 0.31) if (kit.chance(0.55)) kit.bar(q, x, x + 0.05, -0.1, Math.min(0.75, high), 0.02, "plain/" + paint, { top: false, under: false });
    }
    if (lots[5] < 0.45) barrel(kit, [l - 0.45, f + kit.between(0.3, Math.max(0.5, d * 0.5))], undefined, { full: true });
    if (lots[6] < 0.35) firewood(kit, l + 0.2, l + Math.min(w * 0.7, 2.2), d / 2 + 0.35, kit.between(0.4, 0.9));
    if (lots[7] < 0.5) scraps(kit, [w / 2 + 0.9, f + kit.between(0, d)], 6);
    if (lots[7] > 0.72) washing(kit, [l + 0.2, f - 2.3], [w / 2 + kit.between(0.6, 2), f - 2.6 + kit.between(-0.5, 0.5)]);
    if (lots[4] > 0.62) palings(kit, [w / 2 + 0.3, f - 1.6], [w / 2 + 0.6, d / 2 + 1.2], { high: kit.between(0.9, 1.5), gap: 0.08 });
    if (lots[3] > 0.7) palings(kit, [w / 2 + 0.5, d / 2 + 1.3], [l - 0.4, d / 2 + 1.5], { high: kit.between(0.9, 1.5), every: 0.24, gap: 0.12, rough: 0.12 });
  });
};
register("squatter", cabin());
register("squatter-boards", cabin("boards"));
register("squatter-siding", cabin("clapboard"));

// Planks on posts with a rail and perhaps a roof.
function porch(kit, [l, f, r, b], { d, w, high, roofed, cover }) {
  kit.box([l, f, -0.14], [r, b, -0.03], "deck/plank", { under: true });
  const out = Math.abs(f + b) / d > Math.abs(l + r) / w ? (f + b < 0 ? "front" : "back") : l + r < 0 ? "left" : "right";
  const edge = { front: [[l, f], [r, f]], right: [[r, f], [r, b]], back: [[r, b], [l, b]], left: [[l, b], [l, f]] }[out], n = Math.max(1, Math.round(Math.hypot(edge[1][0] - edge[0][0], edge[1][1] - edge[0][1]) / 2.2));
  const wall = { front: "back", back: "front", left: "right", right: "left" }[out], low = Math.min(2.0, high - 0.35);
  for (let k = 0; k <= n; k++) {
    const c = [0, 1].map((i) => edge[0][i] + ((edge[1][i] - edge[0][i]) * k) / n), s = [Math.min(r - 0.06, Math.max(l + 0.06, c[0])), Math.min(b - 0.06, Math.max(f + 0.06, c[1]))];
    kit.post(s, kit.ground(...s) - 0.3, roofed ? low : 0.95, 0.1, post);
  }
  if (roofed) kit.lean([l, f, r, b], low, low + 0.3, { up: wall, over: 0.12, skin: cover, trim: "weathered", deep: 0.08 });
  kit.solid(l, f, r, b);
  kit.fine(() => { for (const h of [0.45, 0.9]) kit.beam([...edge[0], h], [...edge[1], h], 0.04, 0.08, post); });
  const mid = [(l + r) / 2, (f + b) / 2];
  if (out === "front") kit.steps([mid[0], f], [0, -1], { wide: 0.95, top: -0.03, skin: "plank", sides: "weathered" });
}

// ---- Kikisoblu's last cabin, built for her in 1891. The frame is that of the town: v runs
// north, up the coast. The front is the porch on the south, as La Roche took it ("Queen
// Angeline & Her Palace", No. 99); the back, with the chimney and the bean rows, is from an
// unsigned view on the same page. The plan is cabin 24 of the map of 1893. Measured in the
// panorama: the eave. From the two views by proportion: the pitch, the porch, the door, the
// window, the chimney, the fence, the stump and the privy. Guessed: the east wall, and how
// far the ground falls under the west one.
const W = 1.7, S = -2.05, N = 2.1, EAVE = 2.12, PITCH = 1.42;
register("kikisoblu-1891", (kit) => {
  const g = (u, v) => kit.ground(u, v), side = { on: "clapboard", paint: "weathered", trim: "weathered", corners: true, bays: 0, foot: "boards", lit: 1 };
  const plain = kit.facade(side), a = [-W, S], b = [W, S], c = [W, N], e = [-W, N];
  kit.wall(a, b, EAVE, kit.facade({ ...side, porch: true }), { gable: PITCH });
  kit.wall(b, c, EAVE, plain);
  kit.wall(c, e, EAVE, plain, { gable: PITCH });
  kit.wall(e, a, EAVE, kit.facade({ ...side, bays: 1, window: "cottage" }), { foot: -0.2 });
  // Upright boards close the space below the west wall.
  kit.wall([-W + 0.04, N], [-W + 0.04, S], 0.02, kit.facade({ ...side, on: "boards", corners: false }));
  kit.gable([-W, S, W, N], EAVE, PITCH, { along: "v", over: 0.22, ends: [0.14, 0.18], skin: "roof/shingle", trim: "weathered", deep: 0.12 });
  // The chimney stands outside the north gable, on a foot that narrows in steps.
  const brick = "brick/darkbrick";
  [[0.95, -0.6, 0.55], [0.8, 0.55, 0.68], [0.66, 0.68, 0.81], [0.52, 0.81, 0.94], [0.42, 0.94, 1.07]].forEach(([h, z0, z1], i) => kit.box([-h, N, i ? z0 : g(0, N + 0.4) - 0.3], [h, N + (i < 2 ? 0.62 : 0.55), z1], brick));
  kit.box([-0.33, N, 1.07], [0.33, N + 0.52, EAVE + PITCH + 0.72], brick);
  kit.box([-0.39, N - 0.04, EAVE + PITCH + 0.52], [0.39, N + 0.58, EAVE + PITCH + 0.66], brick);
  stovepipe(kit, [-0.62, 0.75], EAVE + PITCH * 0.62, 0.72, 0.13);
  // The porch: a floor on a beam, four posts and a thin roof of boards.
  kit.box([-W, S - 1.05, -0.2], [W, S, -0.05], "deck/plank", { under: true });
  for (const u of [-W + 0.07, W - 0.07]) kit.post([u, S - 0.98], g(u, S - 0.98) - 0.3, 1.86, 0.11, post);
  kit.lean([-W - 0.12, S - 1.05, W + 0.12, S], 1.86, 2.2, { up: "back", over: 0.16, skin: "deck/weathered", trim: "weathered", deep: 0.05 });
  kit.solid(-W, S - 1.1, W, S);
  // The privy, or a woodshed: boards, its high side to the front.
  const [x, y] = [4.6, -3.4], at = kit.ground(x, y) + 0.05;
  kit.at({ at: [x, y], z: at, turn: -14 }, () => {
    room(kit, [-0.85, -0.6, 0.85, 0.6], { high: 1.42, rise: 0.45, roof: "lean", up: "front", skin: { on: "boards", paint: "weathered", bays: 0 }, cover: "roof/shingle", trim: "weathered", over: 0.1, boards: true });
    kit.fine(() => {
      const p = kit.onWall([-0.85, -0.6], [0.85, -0.6]);
      kit.bar(p, 0.72, 1.42, 0.06, 1.7, 0.03, "boards/weathered");
      for (const h of [0.35, 1.35]) kit.bar(p, 0.74, 1.02, h, h + 0.05, 0.05, "plain/iron");
      kit.bar(p, 1.3, 1.38, 0.85, 0.98, 0.06, "plain/iron");
    });
  });
  kit.solid(x - 0.9, y - 0.8, x + 0.9, y + 0.8);
  // The stump that Haynes shows beside her older cabin and La Roche before the new one.
  const [p, q] = STUMP, root = g(p, q);
  kit.lathe([p, q], [[0.78, root - 0.3], [0.56, root + 0.16], [0.46, root + 0.5], [0.43, root + 1.02], [0.4, root + 1.08], [0, root + 1.02]], { sides: 11, skin: "boards/pile" });
  kit.solid(p - 0.5, q - 0.5, p + 0.5, q + 0.5);

  kit.fine(() => {
    const front = kit.onWall(a, b);
    // The door of planks at the left with its casing.
    kit.bar(front, 0.42, 1.36, -0.03, 1.94, 0.04, grey, { under: false });
    kit.bar(front, 0.5, 1.28, 0, 1.86, 0.055, "boards/weathered", { ends: false, top: false, under: false });
    kit.bar(front, 1.16, 1.22, 0.9, 1.0, 0.1, "plain/iron");
    // A trough under the west eave.
    kit.beam([-W - 0.3, S - 0.2, EAVE - 0.12], [-W - 0.3, N + 0.15, EAVE - 0.05], 0.13, 0.1, post);
    // The slats before the porch begin beside the door and run on past the corner.
    const rim = S - 1.1, slats = (x0, x1, z) => { for (let u = x0; u < x1; u += 0.165) kit.beam([u, rim - 0.03, z(u)], [u, rim - 0.03, z(u) + 1.12 + 0.05 * Math.sin(u * 9)], 0.115, 0.025, kit.chance(0.2) ? "timber/plank" : grey); };
    const run = (u) => -0.12 + 0.05 * (u + 0.45);
    slats(-0.45, 3.35, run);
    kit.beam([-0.5, rim - 0.06, run(-0.5) + 0.62], [3.35, rim - 0.06, run(3.35) + 0.84], 0.03, 0.12, post);
    kit.beam([-0.5, rim, run(-0.5) + 0.05], [1.75, rim, run(1.75) - 0.02], 0.06, 0.3, post);
    for (const u of [-0.42, 1.72, 3.3]) kit.post([u, rim + 0.05], g(u, rim) - 0.3, run(u) + 1.05, 0.12, post);
    // The gangway of loose planks up to the door, with a handrail and more slats on its west.
    const top = [-1.05, rim], foot = [-1.75, rim - 2.9], zt = -0.1, zf = g(...foot) + 0.08, l = 2.98, way = [(foot[0] - top[0]) / l, (foot[1] - top[1]) / l], out = [way[1], -way[0]];
    const on = (x, o, z = 0) => [top[0] + way[0] * x + out[0] * o, top[1] + way[1] * x + out[1] * o, zt + ((zf - zt) * x) / l + z];
    for (const o of [-0.42, 0.42]) kit.beam(on(0, o, -0.1), on(l, o, -0.1), 0.1, 0.14, post);
    for (let s = 0.12; s < l; s += 0.24) { const k = kit.between(-0.08, 0.08); kit.beam(on(s, -0.6 + k, 0.01), on(s, 0.6 + k, 0.01 + kit.between(-0.02, 0.03)), 0.21, 0.04, kit.pick(["timber/weathered", "timber/plank", "timber/canvas"])); }
    kit.beam(on(0, 0.66, 0.92), on(l, 0.66, 0.8), 0.05, 0.11, post);
    for (const s of [0.05, l / 2, l - 0.05]) { const c = on(s, 0.66); kit.post(c.slice(0, 2), g(c[0], c[1]) - 0.3, c[2] + 0.9, 0.09, post); }
    for (let s = 0.1; s < l; s += 0.24) { const c = on(s, 0.72); kit.beam([c[0], c[1], c[2] - 0.35], [c[0], c[1], c[2] + 0.98 + 0.06 * Math.sin(s * 11)], 0.03, 0.12, grey); }
    // A long log and what is left of the older cabin, along the front.
    const log = [[-1.0, rim - 2.2], [3.4, rim - 2.5]];
    kit.beam([...log[0], g(...log[0]) + 0.16], [...log[1], g(...log[1]) + 0.16], 0.42, 0.34, "log/weathered");
    scraps(kit, [2.6, rim - 2.0], 9, 2.4, 1.6);
    scraps(kit, [5.4, rim - 0.6], 6, 1.2, 1.3);
    // A boulder, a tin pail, a basket under the porch.
    kit.lathe([4.6, rim - 1.6], [[0.42, g(4.6, rim - 1.6) - 0.1], [0.5, g(4.6, rim - 1.6) + 0.15], [0.36, g(4.6, rim - 1.6) + 0.42], [0, g(4.6, rim - 1.6) + 0.52]], { sides: 9, skin: "rubble/granite" });
    barrel(kit, [4.05, rim - 2.0], undefined, { r: 0.14, high: 0.26, skin: "plain/tin" });
    barrel(kit, [1.35, rim + 0.25], undefined, { r: 0.2, high: 0.36, skin: "plain/canvas" });
    // Behind: a garden in boxes with posts and rails for its netting.
    for (const [v0, v1] of [[3.35, 4.15], [4.65, 5.45]]) for (const v of [v0, v1]) kit.beam([-1.5, v, g(-1.5, v) + 0.12], [2.0, v, g(2.0, v) + 0.12], 0.05, 0.3, post);
    for (const [v0, v1] of [[3.35, 4.15], [4.65, 5.45]]) kit.plane([[-1.5, v0, g(-1.5, v0) + 0.2], [2.0, v0, g(2.0, v0) + 0.2], [2.0, v1, g(2.0, v1) + 0.2], [-1.5, v1, g(-1.5, v1) + 0.2]], "coal/pile");
    const net = [[-1.9, 3.0], [-1.9, 5.9], [2.4, 5.9], [2.4, 3.0]];
    net.forEach(([u, v], i) => {
      const z = g(u, v), t = net[i + 1], h = 1.35;
      kit.post([u, v], z - 0.3, z + h + 0.15, 0.1, post);
      if (!t) return;
      kit.beam([u, v, z + h], [t[0], t[1], g(...t) + h], 0.04, 0.13, post);
      for (const [s0, s1] of [[[u, v], t], [t, [u, v]]]) kit.screen([...s0, g(...s0) + 0.05], [...s1, g(...s1) + 0.05], h - 0.1, "lattice", "iron");
    });
  });
});
export const STUMP = [2.0, -4.15]; // from the middle of the last cabin

// ---- Her cabin before that, as F. Jay Haynes photographed it in 1890, looking northwest.
// Split boards set upright, more of them nailed aslant over the gable, a steep roof of cedar
// shakes in five courses, no window, and a doorway without a door on the side of the bay.
// It stood just south of the later one. Its size is taken from the doorway and the barrels.
register("kikisoblu-1890", (kit, record, { q: { w, d } }) => {
  const l = -w / 2, r = w / 2, f = -d / 2, b = d / 2, high = 1.78, rise = 1.75;
  const wall = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, foot: "boards" }), door = [l + 0.75, l + 1.45];
  // The front in three parts, so that the doorway is open.
  kit.wall([l, f], [door[0], f], high, wall);
  kit.wall([door[1], f], [r, f], high, wall);
  kit.wall([door[0], f], [door[1], f], high - 1.62, wall, { from: 1.62 });
  kit.plane([[door[0], f + 0.12, -0.1], [door[1], f + 0.12, -0.1], [door[1], f + 0.12, 1.66], [door[0], f + 0.12, 1.66]], dark);
  kit.wall([r, f], [r, b], high, wall, { gable: rise });
  kit.wall([r, b], [l, b], high, wall);
  kit.wall([l, b], [l, f], high, wall, { gable: rise });
  // Shakes: five courses a side, each lying on the one below.
  const courses = 5, out = 0.28;
  for (const s of [-1, 1]) for (let i = 0; i < courses; i++) {
    const at = (k) => [s * ((d / 2 + out) * (1 - k / courses)), high + rise * (k / courses) - (out * rise * 2) / d * (1 - k / courses)], [v0, z0] = at(i), [v1, z1] = at(i + 1), lift = 0.05;
    const p = [[l - 0.16, v0, z0 + lift], [r + 0.2, v0, z0 + lift], [r + 0.2, v1, z1 + 0.015], [l - 0.16, v1, z1 + 0.015]];
    kit.plane(s < 0 ? p : p.reverse(), "boards/weathered");
    kit.plane(s < 0 ? [[l - 0.16, v0, z0], [r + 0.2, v0, z0], [r + 0.2, v0, z0 + lift], [l - 0.16, v0, z0 + lift]] : [[r + 0.2, v0, z0], [l - 0.16, v0, z0], [l - 0.16, v0, z0 + lift], [r + 0.2, v0, z0 + lift]], grey);
    // The underside, where the roof reaches out.
    kit.plane((s < 0 ? [[l - 0.16, v0, z0], [l - 0.16, v1, z1], [r + 0.2, v1, z1], [r + 0.2, v0, z0]] : [[r + 0.2, v0, z0], [r + 0.2, v1, z1], [l - 0.16, v1, z1], [l - 0.16, v0, z0]]), "boards/pile");
  }
  // The stump at the corner uphill.
  const c = [r + 1.15, b - 0.2], g = kit.ground(...c);
  kit.lathe(c, [[0.78, g - 0.3], [0.56, g + 0.16], [0.46, g + 0.5], [0.43, g + 1.02], [0.4, g + 1.08], [0, g + 1.02]], { sides: 11, skin: "boards/pile" });
  kit.solid(c[0] - 0.5, c[1] - 0.5, c[0] + 0.5, c[1] + 0.5);
  kit.fine(() => {
    // Uneven ends of the shakes and the seams between them.
    for (const s of [-1, 1]) for (let i = 0; i < courses; i++) for (let u = l - 0.1; u < r + 0.15; u += kit.between(0.16, 0.24)) {
      const v = s * ((d / 2 + out) * (1 - i / courses)), z = high + rise * (i / courses) - ((out * rise * 2) / d) * (1 - i / courses), k = kit.between(0.03, 0.12), t = 0.5 * (d / 2 + out) / courses;
      kit.beam([u, v - 0 + s * k, z - (k * rise * 2) / d + 0.055], [u, v - s * t, z + (t * rise * 2) / d + 0.05], kit.between(0.11, 0.17), 0.02, kit.pick([grey, "plain/weathered", "timber/weathered"]));
    }
    // Boards nailed aslant over the gable, beside the slope of the roof.
    const e = kit.onWall([r, f], [r, b]), k = (rise * 2) / d;
    for (let i = 0; i < 7; i++) {
      const x0 = d * 0.5 + 0.03 + i * 0.03 - 0.1, h0 = high + rise - 0.12 - i * 0.24, len = kit.between(1.35, 1.9) - i * 0.1;
      kit.beam(e(x0 - i * 0.1, h0, 0.04 + 0.012 * (i % 2)), e(x0 - i * 0.1 + len, h0 - len * k * 0.9, 0.04 + 0.012 * (i % 2)), 0.03, 0.2, kit.pick([post, "timber/plank"]));
    }
    kit.beam(e(0.2, high + 0.25, 0.05), e(0.85, high + 0.95, 0.05), 0.03, 0.24, post);
    // Boards of unequal width over the wall by the door.
    const p = kit.onWall([l, f], [r, f]);
    for (let x = 0.05; x < w - 0.1; x += kit.between(0.17, 0.3)) if (x < door[0] - l - 0.12 || x > door[1] - l + 0.02) kit.bar(p, x, x + kit.between(0.09, 0.15), -0.1, high - kit.between(0.02, 0.2), kit.between(0.015, 0.035), kit.pick([grey, "timber/weathered", "timber/plank"]), { under: false });
    kit.bar(p, 0, w, high - 0.16, high + 0.02, 0.05, post);
    // The step, two barrels, a tub, firewood and the heap of boards.
    const s = [(door[0] + door[1]) / 2, f - 0.45], z = kit.ground(...s);
    kit.box([s[0] - 0.4, s[1] - 0.22, z], [s[0] + 0.4, s[1] + 0.22, z + 0.2], "deck/weathered");
    barrel(kit, [l + 0.42, f - 0.36], undefined, { full: true });
    barrel(kit, [l + 0.05, f - 0.3]);
    barrel(kit, [l + 0.35, f - 0.36], kit.ground(l + 0.35, f - 0.36) + 0.8, { r: 0.2, high: 0.26, skin: "plain/tin" });
    barrel(kit, [r + 0.42, b - 0.65], undefined, { r: 0.3, high: 0.55 });
    scraps(kit, [r + 1.0, f + 0.3], 12, 1.4, 2.4);
    firewood(kit, r + 0.25, r + 1.2, f + 0.9, 0.35);
  });
});

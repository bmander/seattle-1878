// The houses, sheds and works round the gas cove and under Beacon Hill, 1890 to 1900.
//
// Measured in EU of about 1890 and in EV, EY, EZ, FB and GI of about 1898: the walls, the
// roofs and their eaves, and every opening, pipe and porch that LOOK names for a side that a
// picture shows. seattle/fits/fit_gas_cove.py solves the boxes, docs/research/gas-cove.md has
// the numbers. The front of most of these houses looks to the hill, and the cameras stood there.
// Guesses: the sides toward the water, which no picture shows. They get a door and a window.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { door, opening, sides } from "./church-parts.js";
import { lantern, onDeck, pipe, slider } from "./works-parts.js";

const SIDE = ["front", "right", "back", "left"];
// [side, middle as a share of the wall from its left end, sill, width, height, "door" or the number of a wing]
const window = (side, share, y = 0.85, w = 0.8, h = 1.3, wing = 0) => ({ side, share, y, w, h, wing });
const entry = (side, share, y = 0.05, h = 2, wing = 0) => ({ side, share, y, w: 0.85, h, wing, door: true });

// paint, trim, skin of the roof, openings, pipes [u, v, height over the roof], chimneys the same,
// porches { side, from, to, out, eave, skin }, whole: the paint of each block, open: the lower part stands open between posts.
const LOOK = {
  BE0359: { open: [window("front", 0.32, 1.95, 0.75, 1.15), window("front", 0.45, 4.3, 0.55, 1.05), window("left", 0.5, 1, 0.75, 1.1), entry("left", 0.62, 0.4, 1.9)] },
  BE0360: { open: [window("front", 0.45, 2.6, 0.6, 0.75), window("left", 0.3, 0.7, 0.7, 0.8, 1)], pipes: [[0, 2, 1]] },
  VE0010: { over: 0.35, bare: true },
  TF0601: { open: [window("right", 0.62, 1.2, 0.9, 1.2)], bare: true },
  TF0462: { paint: "white", over: 0.4, open: [window("back", 0.45, 1.2, 0.8, 1.2), ...[0.2, 0.45, 0.7].map((s) => window("front", s, 1, 1.1, 2.2))], lanterns: [{ from: 4, to: 9, v: 0, along: "u", wide: 3.2, z: 9, high: 2.8, rise: 0.8 }], later: [-13, 1.6, 1.5, 34] },
  TF0469: { paint: "white", over: 0.3, open: [window("back", 0.4, 2.9, 0.8, 1.7), window("back", 0.62, 2.9, 0.8, 1.7), { ...entry("back", 0.86, 0.3, 2.7), w: 1 }, window("front", 0.3, 1.2, 1, 2), entry("front", 0.7, 0.05, 2.4)] },
  TF0476: { paint: "brown", skin: "tinroof/white", over: 0.35, open: [window("back", 0.35, 1, 0.7, 1.5, 2)], whole: ["", "", "white"] },
  VE0034: { over: 0.35, bare: true },
  VE0033: { over: 0.35, bare: true, lanterns: [{ from: 6.6, to: 9.6, v: 0, along: "u", wide: 2.2, z: 9.6, high: 1.6, rise: 0.4 }], mouth: [0.42, 0.8, 4.2] },
  TF0521: { over: 0.3, bare: true, posts: 3.1 },
  TF0530: { paint: "white", front: "weathered", open: [window("left", 0.3, 0.8, 0.7, 1.3), window("left", 0.68, 0.1, 0.8, 1.9), window("front", 0.32), window("front", 0.7)], pipes: [[-1, -0.8, 0.9]] },
  TF0540: { over: 0.3, open: [window("front", 0.18, 1, 0.55, 1.1), window("front", 0.42, 1, 0.55, 1), entry("front", 0.75)] },
  TF0544: { open: [window("front", 0.3, 0.9, 0.7, 1.1)], porches: [{ side: "front", from: 0, to: 1, out: 2, eave: 2.1, skin: "tinroof/white" }] },
  TF0547: { open: [entry("front", 0.4), window("front", 0.72, 0.9, 0.7, 1.1)], porches: [{ side: "front", from: 0.05, to: 0.95, out: 1.5, eave: 2.1 }], pipes: [[-1, 0.6, 0.8]] },
  TF0550: { paint: "white", skin: "tinroof/white", pipes: [[-0.9, -0.4, 0.5]] },
  TF0553: { open: [window("front", 0.3, 1.1, 0.9, 0.9), window("front", 0.7, 0.9, 0.9, 1.2)], chimneys: [[0.7, 1, 0.6]] },
  TF0564: { trim: "cream", open: [window("front", 0.17, 1.1, 0.75, 1.35), window("front", 0.5, 1.1, 0.75, 1.35), entry("front", 0.78)] },
  TF0573: { open: [window("front", 0.3)] },
  TF0575: { open: [window("front", 0.45, 1.6, 0.8, 0.7)] },
  TF0585: { left: "cream", open: [entry("left", 0.35), window("left", 0.72, 0.8, 0.7, 1.2), window("left", 0.45, 3.2, 0.6, 0.9)], pipes: [[-0.4, 0, 0.9]] },
  TF0586: { front: "white", skin: "roof/weathered", over: 0.35, open: [window("front", 0.3, 0.9, 0.75, 1.4), entry("front", 0.7), window("front", 0.5, 3.4, 0.75, 1.4)], pipes: [[1.6, 0.5, 0.7]] },
  TF0591: { strips: true, bare: true },
  TF0594: { open: [entry("front", 0.6)], pipes: [[-0.45, 0.5, 0.9]] },
  TF0609: { bare: true, porches: [{ side: "front", from: -0.95, to: -0.1, out: 1, eave: 1.9, skin: "tinroof/white" }] },
  VE0002: { over: 0.3, open: [entry("front", 0.4)] },
  VE0003: { over: 0.3, bare: true, pipes: [[-4, -0.3, 0.8]] },
  VE0004: { over: 0.25, open: [entry("front", 0.7)] },
  VE0005: { bare: true, open: [entry("front", 0.24, 0.05, 1.7, 1), window("front", 0.62, 1.35, 0.95, 0.85, 1), window("left", 0.3, 1.2, 0.8, 1, 1)], pipes: [[-3.2, -3.6, 1.7]] },
  VE0006: { paint: "grey", open: [window("left", 0.35, 1.9, 0.7, 1.4), window("left", 0.75, 1.8, 0.7, 1.4), entry("left", 0.8), entry("front", 0.4)], over: 0.3 },
  VE0007: { open: [entry("front", 0.4), window("front", 0.75)], porches: [{ side: "front", from: 0.02, to: 0.98, out: 1.6, eave: 2.2 }], over: 0.3 },
  VE0008: { bare: true, open: [entry("front", 0.5, 0.05, 1.8)] },
  VE0009: { paint: "white", over: 0.25, open: [window("left", 0.68, 0.9, 0.75, 1.3), window("front", 0.3, 0.9, 0.75, 1.3), entry("front", 0.7)], porches: [{ side: "left", from: 0.72, to: 1, out: 1.6, eave: 2.1 }] },
  VE0011: { paint: "white", front: "weathered", open: [entry("front", 0.2), window("front", 0.4), window("front", 0.62), entry("front", 0.85)], porches: [{ side: "front", from: 0, to: 1, out: 1.5, eave: 2.3 }] },
  VE0012: { skin: "tinroof/white", bare: true },
  VE0013: { skin: "tinroof/white", bare: true },
  VE0014: { paint: "white", over: 0.3, open: [window("left", 0.55, 3.2, 0.95, 1.7), window("front", 0.25, 3.3, 0.8, 1.7), window("left", 0.4, 0.9, 0.8, 1.5), window("front", 0.3, 2.6, 0.8, 1.6, 1), entry("front", 0.7, 1.75, 2, 1), window("front", 0.5, 5.7, 0.6, 1, 1)], porches: [{ side: "front", from: 0, to: 1, out: 1.6, eave: 4.1, deck: 1.7, rails: true, wing: 1 }] },
  VE0021: { paint: "white", over: 0.25, open: [window("left", 0.5, 1.2, 0.8, 1.5, 1), window("left", 0.2, 0.9, 0.8, 1.5), window("left", 0.5, 0.9, 0.8, 1.5), entry("front", 0.6)], porches: [{ side: "left", from: 0.5, to: 1, out: 1.6, eave: 2.6 }] },
  VE0024: { paint: "white", over: 0.2, front: "weathered", open: [window("left", 0.6, 0.8, 0.8, 1.2), window("front", 0.3, 0.8, 0.7, 1.1), entry("front", 0.7), window("front", 0.6, 0.8, 0.8, 1.1, 1)], porches: [{ side: "left", from: 0.62, to: 1, out: 1.3, eave: 2.1 }] },
  VE0026: { paint: "white", bare: true, open: [entry("left", 0.5, 0.05, 1.9)] },
  VE0027: { left: "white", bare: true, open: [entry("left", 0.5, 0.05, 1.9)] },
  BE0312: { bare: true },
  BE0317: { open: [window("left", 0.72, 1, 0.7, 0.9), window("left", 0.5, 0.7, 0.7, 1, 1)] },
  VE0030: { bare: true },
  VE0032: { bare: true },
  VE0031: { skin: "tinroof/white", left: "white", bare: true },
  VE0029: { left: "white", bare: true },
  BE0454: { left: "grey", bare: true, over: 0.15 },
  VE0016: { bare: true },
  VE0017: { bare: true },
  VE0018: { left: "white", bare: true },
};

// A roof on posts before a wall, from one share of its length to another, with its floor.
function shade(kit, m, { side, from, to, out, eave, skin = "roof/shingle", rails, deck = 0 }, trim) {
  const across = side === "front" || side === "back", long = across ? m.r - m.l : m.b - m.f, high = Math.min(eave + out * 0.35, Math.max(eave + 0.15, m.high - 0.1));
  // A share is counted from the left end of the wall as one looks at it.
  const lay = { front: (s, o) => [m.l + s * long, m.f - o], left: (s, o) => [m.l - o, m.b - s * long], right: (s, o) => [m.r + o, m.f + s * long], back: (s, o) => [m.r - s * long, m.b + o] }[side];
  const [p, q] = [lay(from, 0), lay(to, out)], box = [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])];
  kit.lean(box, eave, high, { up: { front: "back", back: "front", left: "right", right: "left" }[side], over: 0.15, skin, trim });
  kit.box([box[0], box[1], deck - 0.14], [box[2], box[3], deck], "deck/weathered", { under: true });
  const n = Math.max(1, Math.round(((to - from) * long) / 2.6)), at = (i) => lay(from + ((to - from) * (i * 0.98 + n * 0.01)) / n, out - 0.1);
  for (let i = 0; i <= n; i++) kit.post(at(i), kit.ground(...at(i)) - 0.2, eave, 0.12, "plain/" + trim);
  if (rails) kit.fine(() => { for (let i = 0; i < n; i++) kit.beam([...at(i), deck + 0.85], [...at(i + 1), deck + 0.85], 0.07, 0.09, "plain/" + trim); });
}

register("cove-house", (kit, record, plan) => {
  const see = LOOK[record.id] ?? {}, paint = see.paint ?? record.paint ?? "weathered", trim = see.trim ?? (paint === "weathered" ? "weathered" : "white"), skin = see.skin ?? "roof/shingle", over = see.over ?? 0.2;
  const masses = [plan.main, ...plan.wings].map((m, i) => mass({ ...m, skin, trim, over: i ? 0.14 : over }));
  const look = (p) => kit.facade({ on: p === "weathered" ? "boards" : "clapboard", paint: p, trim, bays: 0, storeys: 1, corners: p !== "weathered", foot: "boards" });
  if (record.piles) onDeck(kit);
  kit.body(masses, { dress: (s) => look((s.mass === masses[0] && see[s.side]) || see.whole?.[masses.indexOf(s.mass)] || (see.paint ? paint : "weathered")) });
  const m = masses[0], seen = see.open ?? [], wall = (g, side) => sides(g.l, g.f, g.r, g.b)[SIDE.indexOf(side)];
  const free = (side) => !plan.wings.some((g) => g.up === { front: "back", back: "front", left: "right", right: "left" }[side]) && !seen.some((o) => o.side === side) && !(see.porches ?? []).some((o) => o.side === side);
  const rest = plan.kind === "dwelling" ? ["back", "right"].filter(free).flatMap((side, i) => (i ? [window(side, 0.5)] : [entry(side, 0.3), window(side, 0.7)])) : see.bare && free("back") ? [entry("back", 0.5, 0.05, Math.min(2, m.high - 0.25))] : [];
  for (const o of [...seen, ...rest]) {
    const g = masses[o.wing] ?? m, [a, b] = wall(g, o.side), x = o.share * Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (o.door) door(kit, a, b, { x, y: o.y, w: o.w, h: Math.min(o.h, g.high - 0.2), light: 0, ring: 0.1, trim, paint: "brown" });
    else opening(kit, a, b, { x, y: o.y, w: o.w, h: o.h, trim: trim === "weathered" ? "grey" : trim, ring: 0.09, bars: [2, 2] });
  }
  for (const p of see.porches ?? []) shade(kit, masses[p.wing ?? 0], p, trim);
  const top = (u, v) => { const g = masses.find((g) => u > g.l && u < g.r && v > g.f && v < g.b) ?? m, x = g.ridge === "in" ? Math.abs(u - (g.l + g.r) / 2) / (g.r - g.l) : Math.abs(v - (g.f + g.b) / 2) / (g.b - g.f); return g.high + g.rise * Math.max(0, 1 - 2 * x); };
  for (const [u, v, h] of see.pipes ?? []) kit.cylinder([u, v], top(u, v) - 0.2, top(u, v) + h, 0.09, 0.09, { sides: 8, skin: "plain/iron" });
  for (const [u, v, h] of see.chimneys ?? []) kit.chimney([u, v], top(u, v) - 0.4, top(u, v) + h, { wide: 0.42, deep: 0.42, skin: "brick/darkbrick" });
  // The lower storey of a shed on the shore stands open between its posts.
  if (see.posts) for (const side of ["front", "left"]) {
    const [a, b] = wall(m, side), p = kit.onWall(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 2.6);
    kit.quad(p(0.1, 0, 0.03), p(l - 0.1, 0, 0.03), p(l - 0.1, see.posts, 0.03), p(0.1, see.posts, 0.03), "plain/black");
    for (let i = 0; i <= n; i++) kit.bar(p, 0.02 + ((l - 0.3) * i) / n, 0.26 + ((l - 0.3) * i) / n, -0.2, see.posts, 0.16, "timber/weathered");
  }
  // Turned so that no guy hangs over the tracks beside the plant.
  for (const [u, v, wide, high, on] of record.stack ?? []) kit.at({ at: [u, v], turn: 60 }, () => kit.stack([0, 0], Math.min(0, kit.ground(0, 0)) - 0.3, high, { wide, skin: on }));
  // The nearer stack is not in EU of about 1890.
  if (see.later) { const [u, v, wide, high] = see.later; kit.during(1892, 3000, () => kit.stack([u, v], Math.min(0, kit.ground(u, v)) - 0.3, high, { wide, skin: "iron" })); }
  for (const l of see.lanterns ?? []) lantern(kit, l);
  // The end where the track runs in, from one share of the wall to another.
  if (see.mouth) { const [a, b] = wall(m, "left"), p = kit.onWall(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]), [from, to, high] = see.mouth; kit.quad(p(from * l, 0, 0.04), p(to * l, 0, 0.04), p(to * l, high, 0.04), p(from * l, high, 0.04), "plain/black"); }
  // Two boards up the slope to the southwest.
  if (see.strips) kit.fine(() => { for (const v of [-1, 0.2]) kit.beam([m.l, v, m.high + 0.08], [(m.l + m.r) / 2, v, m.high + m.rise + 0.08], 0.22, 0.06, "plain/slate"); });
});

// The front looks along the shore to the town. The gable toward the southwest has two rows of
// eight tall windows, and the long wall toward the hill has none.
register("cove-foundry", (kit, record) => {
  onDeck(kit);
  const [w, d] = record.size, high = record.wall, rise = record.rise, l = -w / 2, r = w / 2, f = -d / 2, b = d / 2, top = high + rise;
  const look = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, storeys: 1, corners: true, foot: "boards" });
  kit.body([mass({ size: [w, d], high, rise, ridge: "in", over: 0.3, trim: "weathered", skin: "roof/shingle" })], { dress: () => look });
  const [front, right, back] = sides(l, f, r, b);
  for (const wall of [back, front]) for (let i = 0; i < 8; i++) {
    const x = w * (0.06 + 0.1257 * i);
    if (wall === front && (i === 3 || i === 4)) continue;
    opening(kit, ...wall, { x, y: 1.2, w: 0.9, h: 1.5, trim: "weathered", ring: 0.08, bars: [2, 3], sash: "white" });
    opening(kit, ...wall, { x, y: 3.75, w: 0.8, h: 1.25, trim: "weathered", ring: 0.08, bars: [2, 3], sash: "white" });
  }
  slider(kit, ...front, w / 2, { wide: 3.8, high: 4.2, skin: "weathered", trim: "weathered" });
  for (const x of [0.25, 0.7]) slider(kit, ...right, d * x, { wide: 3.4, high: 3.8, skin: "weathered", trim: "weathered" });
  kit.during(1850, 1894, () => lantern(kit, { from: f + 4, to: b - 6, u: 0, z: top - 0.8, wide: 2.8, high: 1.6, rise: 0.8 }));
  kit.during(1894, 3000, () => { for (const v of [-14.2, -3.6, 8.5]) lantern(kit, { from: v - 2.8, to: v + 2.8, u: 0, z: top - 0.9, wide: 3.8, high: 2.2, rise: 1 }); });
  pipe(kit, [2.6, 13.4], high + rise * 0.7, top + 3.2, { wide: 0.95, guys: 0 });
  pipe(kit, [-7.4, 6], high + 0.7, high + 5.6, { wide: 0.28, guys: 0 });
});

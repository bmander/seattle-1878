// Houses that stand before Denny Hill in the panorama of autumn 1884, photographs U and CO,
// and in CP of the summer after.
//
// Measured: the walls, eaves, ridges and porches, and the windows and doors on the sides
// that look to the hill. They come from the corners in data/judkins-1884.json by way of
// seattle/fits/fit_judkins_1884.py, which writes judkins-1884-walls.js. The windows of the
// other sides follow the rules for a house of the time. They and all colours are guesses.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { SIDES, masses } from "../plan.js";
import { door, opening } from "./church-parts.js";
import WALLS from "./judkins-1884-walls.js";

const roof = "roof/shingle";
const edges = (m) => ({ front: [[m.l, m.f], [m.r, m.f]], right: [[m.r, m.f], [m.r, m.b]], back: [[m.r, m.b], [m.l, m.b]], left: [[m.l, m.b], [m.l, m.f]] });

// The casing of a window and its middle bar in flat boards, for the eye that is too far off
// for the detail. The photographs were taken from there.
function casing(kit, a, b, { x, y, w, h }, trim, door) {
  const p = kit.onWall(a, b), t = "plain/" + trim, g = 0.13, flat = (l, r, z0, z1, o) => kit.quad(p(l, z0, o), p(r, z0, o), p(r, z1, o), p(l, z1, o), t);
  flat(x - w / 2 - g, x - w / 2, y, y + h, 0.025);
  flat(x + w / 2, x + w / 2 + g, y, y + h, 0.025);
  flat(x - w / 2 - g, x + w / 2 + g, y + h, y + h + g, 0.025);
  if (door) return;
  flat(x - w / 2 - g, x + w / 2 + g, y - 0.11, y, 0.025);
  flat(x - w / 2, x + w / 2, y + h / 2 - 0.03, y + h / 2 + 0.03, 0.04);
  flat(x - 0.025, x + 0.025, y, y + h, 0.04);
}

// The openings that a photograph shows, each in its own wall.
function seen(kit, blocks, rows, trim) {
  for (const [i, side, x, y, w, h, what] of rows) {
    const [a, b] = edges(blocks[i])[side];
    if (what !== "pointed") casing(kit, a, b, { x, y, w, h }, trim, what === "door");
    if (what === "door") door(kit, a, b, { x, y: Math.max(0, y), w, h: Math.min(h, 2.15), light: Math.max(0.05, h - 2.15), trim, paint: "brown", ring: 0.12 });
    else opening(kit, a, b, { x, y, w, h, trim, ring: 0.13, bars: w > 1.15 ? [4, 2] : [2, 2], hood: h > 1.3 ? 0.1 : 0, head: what === "pointed" ? "pointed" : "flat" });
  }
}

export function house(kit, record, p, { dress, over = 0.36, ...more } = {}) {
  const here = WALLS[record.id], trim = record.trim ?? "white", paint = record.paint ?? "white", known = new Set(here.seen);
  const wall = kit.facade({ on: "clapboard", paint, trim, window: "old", corners: true, foot: "boards", lit: 0.3 });
  const blocks = masses(p, { skin: roof, trim, over, ...more });
  const porches = [...(here.porches ?? [])], m = blocks[0], small = ["shed", "stable", "outhouse"].includes(record.kind);
  // A porch along the front that no picture gives a measure of.
  if (!porches.length && record.porch === "full") porches.push([m.l + 0.05, m.f - (record.shop ? 2.6 : 1.7), m.r - 0.05, m.f, record.shop ? 3 : 2.6, 0.5]);
  if (!porches.length && record.porch === "door") porches.push([-1.1, m.f - 1.3, 1.1, m.f, 2.5, 0.45]);
  const fronted = porches.some(([, , , b]) => b < blocks[0].f + 0.4);
  kit.body(blocks, {
    dress: (s) => {
      const i = blocks.indexOf(s.mass), stock = Math.max(s.long > 2 ? 1 : 0, Math.round(s.long / 3.4));
      const gabled = s.mass.roof === "gable" && (s.mass.ridge === "in") === (s.side === "front" || s.side === "back");
      let f = { ...wall, storeys: s.mass.storeys, first: s.mass.first, bays: known.has(`${i} ${s.side}`) ? 0 : stock, attic: gabled && s.mass.half && stock ? 1 : 0 };
      if (!f.bays) f.attic = 0;
      else if (s.main && !record.shop) f = { ...f, ground: "door", door: f.bays > 2 ? 1 : 0, porch: fronted };
      if (f.bays && !s.base && i === 0 && record.shop?.includes(s.side)) f = { ...f, ground: "shop", door: f.bays > 2 ? 1 : 0, porch: fronted };
      if (small) f = { ...f, on: "boards", bays: 0, attic: 0 };
      return dress?.(s, f, i) ?? f;
    },
  });
  seen(kit, blocks, here.openings, trim);
  if (small) door(kit, [m.l, m.f], [m.r, m.f], { x: (m.r - m.l) / 2, w: Math.min(1.8, (m.r - m.l) * 0.5), h: Math.min(2.1, m.high - 0.15), trim, paint: "weathered" });
  for (const [l, f, r, b, eave, rise] of porches) {
    const open = { front: b < m.f + 0.4, back: f > m.b - 0.4, left: r < m.l + 0.4, right: l > m.r - 0.4 };
    if (open.front || open.back) open.left = open.right = true;
    else open.front = open.back = true;
    const steps = SIDES.find((s) => open[s] && (open.front && s === "front" || s !== "front")) ?? "front";
    kit.veranda([l, f, r, b], { open, eave, rise, trim, skin: roof, steps: open.front && b < m.f + 0.4 ? "front" : steps, foot: "boards", rails: false });
  }
  for (const [u, v, up, wide = 0.55] of Array.isArray(record.chimneys) ? record.chimneys : []) {
    const b0 = blocks.find((b) => u >= b.l && u <= b.r && v >= b.f && v <= b.b) ?? m;
    kit.chimney([u, v], b0.high, b0.high + b0.rise + up, { wide, deep: wide, skin: "brick/brick" });
  }
  return blocks;
}
register("judkins-house", (kit, record, p) => void house(kit, record, p));

// The hipped house on Pike. Its eave has a frieze of its own.
register("judkins-hip-house", (kit, record, p) => {
  const [m] = house(kit, record, p, { over: 0.4 });
  const e = edges(m);
  kit.fine(() => { for (const s of SIDES) { const [a, b] = e[s], q = kit.onWall(a, b); kit.bar(q, 0, Math.hypot(b[0] - a[0], b[1] - a[1]), m.high - 0.5, m.high - 0.2, 0.05, "plain/" + (record.trim ?? "white")); } });
});

// The Swedish church: a steep nave, a square tower at its corner that was still without a
// spire, and pointed windows of three lights under hoods. The side to the south is taken to
// be like the one to the north. The door in the tower and the window over it are guesses.
register("judkins-swedish-church", (kit, record, p) => {
  const here = WALLS[record.id], trim = "white", t = "plain/white", [nave, tower] = masses(p, { skin: roof, trim, over: 0.36 });
  const wall = kit.facade({ on: "clapboard", paint: "white", trim, bays: 0, corners: true, foot: "boards" });
  kit.body([nave, tower], { dress: () => wall });
  const light = (a, b, x, y, w, h) => {
    opening(kit, a, b, { x, y, w, h, head: "pointed", ring: 0.13, trim, bars: [2, 4], sides: 5, lit: 0.2 });
    // The hood, a moulding that stands off the arch.
    kit.fine(() => {
      const q = kit.onWall(a, b), r = w / 2 + 0.24, top = y + h - w * 0.866, at = Array.from({ length: 9 }, (_, i) => {
        const s = i <= 4 ? 1 : -1, k = ((i <= 4 ? i : 8 - i) * Math.PI) / 12;
        return q(x + s * (-r + 2 * r * Math.cos(k)), top + 2 * r * Math.sin(k), 0.1);
      });
      for (let i = 1; i < at.length; i++) kit.beam(at[i - 1], at[i], 0.1, 0.12, "plain/grey", { ends: false });
    });
  };
  const N = edges(nave), T = edges(tower), long = nave.b - nave.f;
  for (const [i, side, x, y, w, h] of here.openings) {
    light(...edges([nave, tower][i])[side], x, y, w, h);
    light(...N[side === "left" ? "right" : "left"], long - x, y, w, h);
  }
  const wide = tower.r - tower.l;
  door(kit, ...T.front, { x: wide / 2, w: 1.3, h: 2.2, light: 0.9, head: "pointed", paint: "brown", trim });
  // A narrow window high in the tower, on the side to the street.
  opening(kit, ...T.front, { x: wide * 0.42, y: 5.3, w: 0.34, h: 1.1, head: "round", ring: 0.08, trim, bars: [1, 1] });
  light(...N.front, (nave.r - nave.l) / 2 + 0.6, 1.4, 1.1, 3);
  kit.fine(() => { for (const s of SIDES) { const q = kit.onWall(...T[s]), l = Math.hypot(T[s][1][0] - T[s][0][0], T[s][1][1] - T[s][0][1]); kit.bar(q, 0, l, tower.high - 0.32, tower.high - 0.08, 0.06, t); } });
  const drop = -kit.ground((tower.l + tower.r) / 2, tower.f - 1);
  if (drop > 0.2) kit.steps([(tower.l + tower.r) / 2, tower.f], [0, -1], { wide: 1.8, top: 0, skin: "plank" });
});

// The corner of Third and Union: stores below, rooms above. A gallery on struts runs along
// the north side at the upper floor, with a stair down to the yard at its west end, and a
// false front with a shelter over the walk looks to Third.
register("judkins-union-stores", (kit, record, p) => {
  const here = WALLS[record.id], trim = "white", t = "plain/white", old = "plain/weathered";
  const wall = kit.facade({ on: "clapboard", paint: "white", trim, bays: 0, corners: true, foot: "boards" });
  const blocks = masses(p, { skin: roof, trim, over: 0.12 }), [m] = blocks;
  const each = m.high - 3.05, level = 3.05 + 0.65;
  kit.body(blocks, {
    dress: (s) => {
      if (s.side === "left") return wall;
      if (s.main) return { ...wall, storeys: 2, first: level, bays: 4, ground: "shop", door: 1, window: "old" };
      return { ...wall, storeys: 2, first: level, bays: Math.round(s.long / 3.4), window: "old" };
    },
  });
  seen(kit, blocks, here.openings, trim);
  const [a, b] = edges(m).left, q = kit.onWall(a, b), long = m.b - m.f, g = Math.min(...here.openings.filter((o) => o[6] === "door").map((o) => o[3])) - 0.08;
  // The gallery begins at the east end and stops near the door that is last to the west.
  const last = Math.max(...here.openings.filter((o) => o[6] === "door").map((o) => o[2])) + 1, out = 1.35;
  kit.quad(q(-1, g, 0), q(last, g, 0), q(last, g, out), q(-1, g, out), "deck/plank");
  kit.bar(q, -1, last, g - 0.22, g - 0.02, out, old, { top: false });
  for (let x = 0.4; x < last; x += 2.35) {
    kit.beam(q(x, g - 2, 0.02), q(x, g - 0.15, out - 0.05), 0.09, 0.11, old, { ends: false });
    kit.beam(q(x, g, out - 0.05), q(x, g + 0.95, out - 0.05), 0.08, 0.08, old, { ends: false });
  }
  for (const h of [0.5, 0.95]) kit.beam(q(-1, g + h, out - 0.05), q(last, g + h, out - 0.05), 0.05, 0.09, old, { ends: false });
  kit.fine(() => {
    // The stair, with a rail on its outer side.
    const run = Math.max(1.5, g * 1.15), foot = (x) => Math.max(-1, kit.ground(...q(last + x, 0, 0.7).slice(0, 2)) );
    const low = foot(run);
    for (const o of [0.35, out - 0.05]) kit.beam(q(last, g - 0.1, o), q(last + run, low, o), 0.07, 0.26, old, { ends: false });
    kit.beam(q(last, g + 0.95, out - 0.05), q(last + run, low + 0.95, out - 0.05), 0.06, 0.09, old, { ends: false });
    kit.beam(q(last + run, low, out - 0.05), q(last + run, low + 1, out - 0.05), 0.09, 0.09, old);
    const n = Math.round((g - low) / 0.2);
    for (let i = 1; i < n; i++) { const k = i / n, z = g + (low - g) * k; kit.quad(q(last + run * k - 0.13, z, 0.35), q(last + run * k + 0.13, z, 0.35), q(last + run * k + 0.13, z, out - 0.05), q(last + run * k - 0.13, z, out - 0.05), "deck/plank"); }
  });
  // The false front to Third, as high as the ridge.
  const f = kit.onWall([m.l, m.f], [m.r, m.f]), w = m.r - m.l, top = m.high + m.rise * 0.62;
  kit.box([m.l - 0.05, m.f - 0.16, 0.01], [m.r + 0.05, m.f - 0.02, top], "clapboard/white");
  for (let i = 0; i < 4; i++) opening(kit, [m.l, m.f - 0.16], [m.r, m.f - 0.16], { x: (w * (i + 0.5)) / 4, y: level + 0.75, w: 0.85, h: 1.75, trim, ring: 0.13, bars: [2, 2] });
  for (let i = 0; i < 4; i++) { const x = (w * (i + 0.5)) / 4; if (i % 2) door(kit, [m.l, m.f - 0.16], [m.r, m.f - 0.16], { x, y: 0.05, w: 1.1, h: 2.15, light: 0.4, trim, paint: "brown" }); else opening(kit, [m.l, m.f - 0.16], [m.r, m.f - 0.16], { x, y: 0.6, w: 2, h: 1.9, trim, ring: 0.13, bars: [4, 2] }); }
  kit.fine(() => {
    kit.bar(f, -0.15, w + 0.15, top - 0.25, top, 0.42, t);
    kit.bar(f, -0.05, w + 0.05, top - 1.15, top - 1.05, 0.24, t);
    for (let i = 0; i <= 12; i++) kit.bar(f, (w * i) / 12 - 0.07, (w * i) / 12 + 0.07, top - 0.65, top - 0.25, 0.36, t);
  });
  kit.veranda([m.l, m.f - 2.7, m.r, m.f - 0.16], { open: { front: true, left: true, right: true }, eave: 3.1, rise: 0.4, trim, skin: roof, steps: "front", foot: "boards", rails: false, posts: 6 });
});

// The stable behind Third and Pine, a hip roof on posts with boards on three sides. That
// its north side is open is seen in CP, the rest of it is not.
register("judkins-open-stable", (kit, record, p) => {
  const [m] = masses(p, { skin: roof, trim: "weathered", over: 0.36 }), old = "plain/weathered";
  const boards = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, foot: "boards" });
  kit.body([m], { dress: (s) => (s.side === "front" ? null : boards) });
  kit.quad([m.l, m.f, 0.02], [m.r, m.f, 0.02], [m.r, m.b, 0.02], [m.l, m.b, 0.02], "deck/plank");
  kit.bar(kit.onWall([m.l, m.f], [m.r, m.f]), 0, m.r - m.l, m.high - 0.3, m.high, 0.02, old);
  for (let i = 0; i < 4; i++) kit.post([m.l + 0.1 + ((m.r - m.l - 0.2) * i) / 3, m.f + 0.1], -0.6, m.high - 0.25, 0.16, old);
});

// The house on Third with a walk on its roof: a hip cut off flat, and a balustrade of turned
// posts round the deck, as GV shows it from above. The share of the deck is measured. That the
// posts are square here and stand 0.3 m apart is a guess.
register("judkins-deck-house", (kit, record, p) => {
  const deck = 0.38, t = "plain/" + (record.trim ?? "white"), [m] = house(kit, record, p, { deck });
  const half = Math.min(m.r - m.l, m.b - m.f) / 2, g = half * (1 - deck) + 0.12, z = m.high + m.rise * (1 - deck);
  const corners = [[m.l + g, m.f + g], [m.r - g, m.f + g], [m.r - g, m.b - g], [m.l + g, m.b - g]];
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % 4], long = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (s, h) => [a[0] + ((b[0] - a[0]) * s) / long, a[1] + ((b[1] - a[1]) * s) / long, z + h];
    kit.post([a[0], a[1]], z - 0.05, z + 1.1, 0.2, t);
    kit.beam(at(0, 0.92), at(long, 0.92), 0.13, 0.1, t, { ends: false });
    kit.beam(at(0, 0.12), at(long, 0.12), 0.1, 0.1, t, { ends: false });
    const n = Math.round(long / 0.3);
    for (let k = 1; k < n; k++) kit.beam(at((long * k) / n, 0.12), at((long * k) / n, 0.92), 0.09, 0.09, t, { ends: false });
  });
});

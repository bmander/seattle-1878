// The vessels. s runs from the stern at the water (0) to the bow, l to the left,
// z up from the water. Named ones follow the photographs that `look` tells of,
// scaled by their registered length. The rest are families with a few measures.
import { anchor, boat, both, capstan, clamp, door, funnel, furled, hatch, house, hull, lantern, lid, mast, mix, paddleBox, paddleWheel, ports, post, rails, railing, rope, spar, stanchions, toned, vent, walkingBeam, yard } from "./kit.js";
import { randomSeries } from "../../evening.js";

const { PI, abs, cos, max, min, sin } = Math;
const seeded = (words) => randomSeries([...words].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7));
// A jack staff or an ensign staff, bare in the evening.
const staff = (b, s, z, high, lean = 0) => spar(b, "white", [s, 0, z], [s + lean, 0, z + high], 0.06, 0.03, 4);
// Letters on both sides, facing out. sign is null where nobody can read them.
const names = (sign, text, s, l, z, wide, high, more = {}) => { for (const side of both) sign?.({ text, at: [s, side * l, z], side, wide, high, ...more }); };

// --- River and Sound steamers: a shallow hull, a housed freight deck, a cabin
// deck with its promenade, and the wheelhouse on top. ---
const paddler = {
  long: 45, beam: 8, guard: 1.6, free: [1.5, 1.2, 2.4], high: 2.8, from: 0.02, to: 0.8, fore: false, bow: 1.1,
  cabin: [0.1, 0.72], up: 2.4, inset: 1.2, name: "",
};
export function steamboat(b, spec, fine, sign) {
  const o = { ...paddler, ...spec }, { long, beam, high, up, inset } = o, random = seeded(o.name || "boat"), S = (k) => k * long;
  const h = hull(b, { long, beam, free: o.free, bulwark: 0.02, rake: o.rake ?? long * 0.012, over: o.over ?? long * 0.035, sharp: o.sharp ?? 0.36, run: 0.34, bands: o.bands ?? [["red", 0.1], ["white", 1]], rail: "board", stern: o.stern ?? "counter", flat: 0.86 }, fine);
  // The deck stands out over the hull, most of all by the wheels.
  const swell = (s) => { const u = clamp(s / long); return o.guard * min(1, max(0, (1 - u) / 0.34)) ** 0.7 * (o.taper ? 0.55 + 0.45 * clamp(1 - abs(u - o.wheel.at) / 0.42) : 1) * clamp(0.35 + u / 0.12); };
  const half = (s) => h.half(s) + swell(s), deck = (s) => h.rail(s);
  const m0 = S(o.from), m1 = S(o.to), lit = o.lit ?? 0.1;
  lid(b, { s0: m0 - 0.2, s1: long * 0.985, half, z: (s) => deck(s) - 0.1, over: 0.04, trim: o.guardPaint ?? "walnut", roof: "board", thick: 0.14, crown: 0 });
  // Freight deck.
  const only = o.wheel && !o.wheel.stern ? (s) => abs(s - S(o.wheel.at)) > o.wheel.r + 0.4 : undefined;
  house(b, { s0: m0, s1: m1, half: (s) => half(s) - 0.1, z: (s) => deck(s) + 0.04, high, roof: null, tail: o.tail ?? 1.6, random, win: { step: o.step ?? 2.4, wide: 0.62, high: o.sash ?? 1, sill: 1.15, lit, only } }, fine);
  for (const side of both) for (const k of o.doors ?? [0.62]) door(b, "black", S(k), side * (half(S(k)) - 0.1), deck(S(k)) + 0.06, 1.9, 2.1);
  // Dark timbers lie slanting on the sides of the lightly built boats.
  for (const k of o.braces ?? []) for (const side of both) { const at = (x, z) => [x, side * (half(x) - 0.04), deck(x) + z]; b.face("walnut", at(S(k) - 1, 0), at(S(k) - 0.7, 0), at(S(k) + 1, high), at(S(k) + 0.7, high)); }
  // Bulwark of the foredeck.
  const wall = (z0, z1, paint) => { for (const side of both) { const line = Array.from({ length: 9 }, (_, i) => mix(m1 - 0.3, long * 0.99, i / 8)); b.surface(paint, [z0, z1].map((z) => line.map((s) => [s, side * (half(s) - 0.05), deck(s) + z]))); } };
  if (o.bow) wall(0, o.bow, "white");
  const z2 = (s) => deck(s) + high + 0.04, foreEnd = o.fore ? long * 0.965 : m1 + (o.lip ?? 1.2);
  lid(b, { s0: m0, s1: foreEnd, half: (s) => half(s) - 0.05, z: z2, over: 0.12, tail: 1.6, nose: o.fore ? 0 : 1, roof: "board", crown: 0.03, trim: "white" });
  if (o.fore) stanchions(b, m1 + 0.5, long * 0.955, (s) => half(s) - 0.1, (s) => deck(s) + (o.bow || 0), high - (o.bow || 0) + 0.05, 2.6);
  const floor2 = (s) => z2(s) + 0.17;
  rails(b, m0 + 1.6, foreEnd - 0.4, (s) => half(s) - 0.12, floor2, 0.95, { front: true, every: 1.8, bars: 3 }, fine);
  // Cabin deck.
  const [c0, c1] = o.cabin.map(S), in2 = (s) => max(0.9, half(s) - inset);
  house(b, { s0: c0, s1: c1, half: in2, z: floor2, high: up, roof: null, nose: 1.4, tail: 0.8, random, win: { step: o.step2 ?? 1.7, wide: 0.7, high: 0.95, sill: 0.95, lit: lit * 1.6, only } }, fine);
  const z3 = (s) => floor2(s) + up, r1 = min(foreEnd, c1 + (o.eave ?? 1.6));
  lid(b, { s0: max(m0, c0 - 1.6), s1: r1, half: (s) => half(s) - (o.narrow ?? 0.25), z: z3, over: 0.1, nose: 1.2, tail: 1.2, crown: 0.16, trim: "white" });
  if (inset > 0.7) stanchions(b, c0 - 1, r1 - 0.8, (s) => half(s) - 0.2, floor2, up, 3.2);
  const top = (s) => z3(s) + 0.28;
  // The raised skylight along the saloon.
  if (o.sky) house(b, { s0: S(o.sky[0]), s1: S(o.sky[1]), half: (s) => in2(s) * 0.62, z: top, high: 0.75, over: 0.4, nose: 0.6, tail: 0.6, random, win: { step: 1.05, wide: 0.7, high: 0.36, sill: 0.22, lit: lit * 2 } }, fine);
  // A small house by itself on the deck before the saloon.
  if (o.extra) house(b, { s0: S(o.extra[0]), s1: S(o.extra[1]), half: beam * 0.3, z: floor2, high: o.extra[2], nose: 0.4, over: 0.3, random, win: { step: 1.5, wide: 0.55, high: 0.7, sill: 0.8, lit } }, fine);
  let floor = top;
  if (o.texas) {
    const [t0, t1] = o.texas.map(S), th = o.texasHigh ?? 2.2, base = top((t0 + t1) / 2) + (o.lift ?? 0);
    house(b, { s0: t0, s1: t1, half: o.texasHalf ?? beam * 0.27, z: base, high: th, nose: 0.5, over: 0.45, random, win: { step: 1.35, wide: 0.6, high: 0.85, sill: 0.85, lit } }, fine);
    floor = () => base + th + 0.2;
  }
  if (o.pilot) {
    const { at, long: pl = 2.8, half: ph = 1.5, high: pz = 2.5, lift = 0, paint = "white" } = o.pilot, s = S(at), z = floor(s) + lift;
    house(b, { s0: s - pl / 2, s1: s + pl / 2, half: ph, z, high: pz, paint, nose: 0.55, over: o.pilot.over ?? 0.5, random, win: { step: 0.74, wide: 0.58, high: pz * 0.42, sill: pz * 0.46, frame: "walnut" } }, fine);
    if (o.pilot.peak) b.turned("roof", [s, 0, z + pz + 0.1], [s, 0, z + pz + o.pilot.peak], [[0, ph * 1.35], [0.35, ph * 0.72], [0.75, ph * 0.2], [0.8, 0.09], [1, 0.02]], 4 * 3);
    else if (fine) b.ball("gold", [s, 0, z + pz + 0.42], 0.13, 6);
    if (sign && o.pilot.name) names(sign, o.name, s, ph + 0.06, z + pz * 0.23, pl * 0.86, 0.3, { ink: "#17130f" });
    if (fine) lantern(b, s + pl / 2 + 0.6, 0, z + pz * 0.6);
  }
  for (const f of [o.funnel].flat()) funnel(b, S(f.at), top(S(f.at)) - 0.5, f.top, f.r ?? 0.5, { rake: f.rake ?? 0.02, band: f.band }, fine);
  for (const m of o.masts ?? []) {
    const s = S(m.at), z = m.foot === "deck" ? deck(s) : top(s) - 0.2, w = half(s) - 0.3, k = mast(b, { s, z, high: m.top - z, lower: m.lower ?? 0.66, r: m.r ?? 0.19, rake: m.rake ?? 0.03, half: m.stays === false ? 0 : w, foot: m.foot === "deck" ? deck(s) + 1 : floor2(s) + 0.9, shrouds: 3, ratlines: false, paint: m.paint ?? "ash" }, fine);
    if (m.gaff) spar(b, "ash", [k.mid[0] - 0.2, 0, k.mid[2] - 0.6], [k.mid[0] - m.gaff * 0.75, 0, k.mid[2] + m.gaff * 0.62], 0.1, 0.05, 5);
    if (m.to) rope(b, k.top, [S(m.to), 0, (m.to > 0.9 ? floor2(long * 0.96) : top(S(m.to))) + 0.6], 0.025);
  }
  // Posts and rods that keep a light hull from sagging at its ends.
  for (const p of o.hog ?? []) {
    const s = S(p.at);
    for (const side of p.pair ? both : [0]) {
      const l = side * beam * 0.3;
      spar(b, p.paint ?? "black", [s, l, top(s) - 0.2], [s, l, p.top], 0.16, 0.13, fine ? 8 : 5);
      for (const to of p.to) rope(b, [s, l, p.top - 0.2], [S(to), side * beam * 0.36, floor2(S(clamp(to, 0.02, 0.95))) + 0.2], 0.03);
    }
  }
  if (o.beamEngine) walkingBeam(b, S(o.beamEngine.at), o.beamEngine.z, o.beamEngine.long, o.beamEngine.tilt ?? 0.1, fine);
  const w = o.wheel;
  if (w?.stern) {
    // The wheel turns behind the transom, between two beams of the hull.
    const z = w.z ?? w.r * 0.72, s = -w.r - 0.9, wide = w.half ?? beam * 0.4;
    // One that turns is a thing of its own, see sternWheel.
    if (!w.apart) paddleWheel(b, s, [-wide, wide], z, w.r, { arms: w.arms ?? 16 }, fine);
    for (const side of both) {
      b.cut("white", "l", [side * (wide + 0.55), side * (wide + 0.8)], [[s - 1.1, z - 0.3], [2.4, deck(0) - 0.3], [2.4, deck(0) + 0.25], [s - 1.1, z + 0.2]]);
      if (w.box) {
        paddleBox(b, { s, l0: wide + 0.1, wide: 0.35, z, r: w.r * 1.08, side, rays: 9, inner: 0.42, slot: 0.8, foot: 0.2 }, fine);
      }
    }
    if (w.box) { const n = fine ? 14 : 7, arc = Array.from({ length: n + 1 }, (_, i) => { const a = PI * (0.02 + (0.72 * i) / n); return [s + w.r * 1.08 * cos(a), z + w.r * 1.08 * sin(a)]; }); b.surface("white", both.map((e) => arc.map(([x, y]) => [x, e * (wide + 0.4), y]))); }
  } else if (w) {
    const s = S(w.at), z = w.z ?? 1.4, l0 = h.half(s) + 0.15, wide = w.wide ?? o.guard + 0.35;
    for (const side of both) {
      paddleWheel(b, s, side > 0 ? [l0 + 0.25, l0 + wide - 0.3] : [-l0 - wide + 0.3, -l0 - 0.25], z, w.r * 0.94, {}, fine);
      paddleBox(b, { s, l0: l0 - 0.1, wide: wide + 0.2, z: w.box ?? z, r: w.r, side, rays: w.rays ?? 17, inner: w.inner, slot: w.slot, fan: w.fan, foot: (w.box ?? z) - deck(s) + 0.05 }, fine);
    }
    if (o.name && w.letters !== false) names(sign, o.name, s + (w.shift ?? 0), l0 + wide + 0.16, deck(s) + (w.sign ?? 0.55), w.words ?? w.r * 1.7, (w.tall ?? 0.55) * 1.3, { ink: w.ink ?? "#1a1712", font: "serif" });
  }
  for (const c of o.boats ?? []) for (const side of both) { const s = S(c), z = top(s) + 0.1; boat(b, s, side * (half(s) - 1), z, 5.2, { davits: 1 }, fine); }
  if (o.bowName) names(sign, o.name, long * 0.9, h.half(long * 0.9) * 0.98 + 0.1, deck(long * 0.9) + (o.bow ? 0.55 : -0.45), 3.4, 0.42, { lean: 1, s: long * 0.9, h, ink: "#1a1712" });
  if (o.jack !== false) staff(b, long * 0.97, floor2(long * 0.96) - (o.fore ? 0 : high - 0.6), 4);
  if (o.ensign) staff(b, S(0.01), floor2(0), 4, -0.8);
  if (fine) {
    capstan(b, long * 0.88, deck(long * 0.88));
    for (const side of both) for (const k of [0.09, 0.24, 0.8, 0.93]) b.turned("walnut", [S(k), side * (half(S(k)) - 0.3), deck(S(k))], [S(k), side * (half(S(k)) - 0.3), deck(S(k)) + 0.6], [[0, 0.13], [1, 0.13], [1, 0]], 6);
    lantern(b, S(o.to) + 0.4, 0, deck(S(o.to)) + 2.1);
  }
  return h;
}

// --- Ocean steamers of iron. ---
export function oceanSteamer(b, spec, fine, sign) {
  const o = { sharp: 0.25, bulwark: 1.05, rake: 0.4, over: 4.5, lit: 0.12, ...spec }, { long, beam } = o, random = seeded(o.name), S = (k) => k * long;
  const h = hull(b, { ...o, run: 0.32, fill: 0.97, rail: "cream" }, fine), deck = h.deck;
  if (o.lights) ports(b, h, o.lights.from ?? 0.05, o.lights.to ?? 0.94, fine ? o.lights.count : round2(o.lights.count), o.lights.at, 0.17);
  for (const d of o.houses) {
    const w = d.half ?? ((s) => h.half(s) - (d.inset ?? 1.6)), z = d.z ? () => d.z : (s) => deck(s);
    house(b, { s0: S(d.from), s1: S(d.to), half: w, z, high: d.high ?? 2.4, paint: d.paint ?? "white", nose: d.nose ?? 0.8, tail: d.tail ?? 0.8, over: d.over ?? 0.3, random, trim: "white", roof: d.roof ?? "board", win: { step: d.step ?? 2.1, wide: d.pane ?? 0.55, high: d.sash ?? 0.75, sill: d.sill ?? 1.05, lit: o.lit } }, fine);
  }
  // The deck above the cabins reaches out to the side of the ship.
  for (const d of o.shade ?? []) {
    const z = (s) => deck(s) + (d.high ?? 2.4) + 0.1, w = (s) => h.half(s) - (d.inset ?? 0.1);
    lid(b, { s0: S(d.from), s1: S(d.to), half: w, z, over: 0, roof: "board", trim: "white", crown: 0.05, tail: d.tail ?? 0 });
    stanchions(b, S(d.from) + 0.4, S(d.to) - 0.4, w, (s) => h.rail(s), z(S(d.from)) - h.rail(S(d.from)), 3.4);
    rails(b, S(d.from) + 0.3, S(d.to) - 0.3, w, (s) => z(s) + 0.15, 0.95, { bars: 3, every: 2.2 }, fine);
  }
  for (const f of o.funnels) funnel(b, S(f.at), f.foot ?? deck(S(f.at)) + 2.4, f.top, f.r, { rake: f.rake ?? 0.05, paint: f.paint ?? "black", band: f.band }, fine);
  if (o.pipes) for (const [k, l, z1] of o.pipes) b.rod("iron", [S(k), l, deck(S(k))], [S(k) - 0.4, l, z1], 0.14, 0.14, 6);
  const hung = [];
  for (const m of o.masts) {
    const s = S(m.at), z = deck(s), k = mast(b, { s, z, high: m.top - z, lower: m.lower ?? 0.6, r: m.r ?? 0.34, rake: m.rake ?? 0.07, half: h.half(s) - 0.05, foot: h.rail(s), shrouds: 5, paint: m.paint ?? "walnut", topmast: "ash" }, fine);
    hung.push(k);
    if (m.gaff) spar(b, "ash", [k.mid[0] - 0.3, 0, k.mid[2] - 1.4], [k.mid[0] - m.gaff * 0.86, 0, k.mid[2] + m.gaff * 0.42], 0.13, 0.06, fine ? 7 : 4);
    if (m.boom) furled(b, [s - 0.8, 0, z + (m.boomAt ?? 3.4)], [s - m.boom, 0, z + (m.boomAt ?? 3.4) + 0.2], 0.24, fine);
    for (const y of m.yards ?? []) yard(b, k.at(z + (m.top - z) * y.at), y.half, fine, { sail: y.sail ?? true, brace: 0.12 });
    for (const [dx, dz] of m.derricks ?? []) spar(b, "ash", [s, 0.5, z + 2.2], [s + dx, 0.5, z + dz], 0.15, 0.1, fine ? 7 : 4);
  }
  if (hung.length) {
    const last = hung[0], first = hung.at(-1), z = h.stem[2];
    rope(b, first.top, [h.stem[0] - 0.4, 0, z], 0.03);
    rope(b, first.hounds, [h.stem[0] - 0.4, 0, z], 0.035);
    for (let i = 1; i < hung.length; i++) rope(b, hung[i].hounds, hung[i - 1].top, 0.025);
    rope(b, last.top, [h.tail[0] + 1, 0, h.tail[2]], 0.025);
  }
  for (const [k, z, long2 = 7.4] of o.boats ?? []) for (const side of both) boat(b, S(k), side * (h.half(S(k)) - 1.1), z, long2, { davits: 1, cover: "cream" }, fine);
  for (const [k, l, high = 2, r = 0.3, z] of o.vents ?? []) if (fine || r > 0.25) vent(b, S(k), l, z ?? deck(S(k)), high, r, "white");
  for (const [k, l = 3.4, w = 3] of o.hatches ?? []) hatch(b, S(k), 0, deck(S(k)), l, w);
  for (const side of both) anchor(b, h, side, 0.955);
  railing(b, [[S(0.9), h.half(S(0.9)) - 0.1, h.rail(S(0.9))], [h.stem[0] - 0.4, 0.05, h.stem[2]], [S(0.9), -h.half(S(0.9)) + 0.1, h.rail(S(0.9))]], 0.9, { bars: 3 }, fine);
  staff(b, h.stem[0] - 0.6, h.stem[2], 3.4);
  staff(b, h.tail[0] + 0.5, h.tail[2], 3.6, -0.9);
  names(sign, o.name, S(0.935), 0, 0, 5.2, 0.55, { h, u: 0.93, t: o.nameAt ?? 0.86, ink: o.nameInk ?? "#d8c9a0" });
  if (fine) { capstan(b, S(0.93), deck(S(0.93))); lantern(b, S(o.houses[0].to) + 0.4, 1, deck(S(o.houses[0].to)) + 2); }
  return h;
}
const round2 = (n) => max(4, Math.round(n / 3));

// --- Square riggers, barks, barkentines. ---
// rig: one letter for each mast from the bow: s square, f fore and aft.
export function squareRigger(b, spec, fine, sign) {
  const o = { long: 55, beam: 10.4, free: [5, 3.8, 5.2], rig: "sss", tall: 41, paint: "black", band: null, laden: 0, ...spec }, { long, beam } = o, S = (k) => k * long;
  const down = o.laden * 1.4, free = o.free.map((z) => z - down);
  const bands = o.band ? [["copper", 0.16], [o.paint, 0.52], [o.band, 0.76], [o.paint, 1]] : [["copper", o.laden ? 0.07 : 0.24], [o.paint, 0.93], ["cream", 1]];
  const h = hull(b, { long, beam, free, bulwark: 1.25, sharp: 0.22, run: 0.24, rake: long * 0.055, over: long * 0.045, clipper: true, bands, stern: "counter", flat: 0.72, fill: 0.98, rail: "walnut", inside: "white" }, fine), deck = h.deck;
  const [bx, , bz] = h.stem, tip = [bx + long * 0.155, 0, bz + long * 0.055];
  spar(b, "walnut", [bx - 3, 0, bz - 0.2], [mix(bx, tip[0], 0.55), 0, mix(bz, tip[2], 0.55)], 0.32, 0.24, fine ? 9 : 5);
  spar(b, "ash", [mix(bx, tip[0], 0.4), 0, mix(bz, tip[2], 0.4) + 0.3], tip, 0.17, 0.08, fine ? 7 : 4);
  rope(b, [mix(bx, tip[0], 0.55), 0, mix(bz, tip[2], 0.55) - 0.2], [bx - long * 0.05, 0, 0.7], 0.04);
  const n = o.rig.length, spots = n === 2 ? [0.74, 0.36] : n === 4 ? [0.82, 0.59, 0.37, 0.16] : [0.79, 0.49, 0.21], tops = [];
  [...o.rig].forEach((kind, i) => {
    const s = S(spots[i]), z = deck(s), last = i === n - 1 && n > 2, high = o.tall * (kind === "f" ? 0.84 : last ? 0.87 : i === 1 ? 1 : 0.96) - z, m = mast(b, { s, z, high, lower: kind === "f" ? 0.6 : 0.44, r: 0.36, rake: 0.025 + 0.012 * i, half: beam * 0.49, foot: h.rail(s), shrouds: 5, paint: o.masts ?? "ash" }, fine);
    if (kind === "s") {
      // A top, then lower, two topsail, topgallant and royal yards.
      b.box("walnut", [m.mid[0] - 0.7, m.mid[0] + 0.9], [-1.25, 1.25], [m.mid[2] - high * 0.03, m.mid[2] - high * 0.03 + 0.12]);
      for (const [k, w] of [[0.36, 0.86], [0.5, 0.74], [0.59, 0.7], [0.73, 0.53], [0.85, 0.38]]) yard(b, [m.at(z + high * k)[0] + 0.55, 0, z + high * k], beam * w * (last ? 0.82 : 1), fine, { brace: 0.1 * (i % 2 ? 1 : -1), r: 0.17 * w + 0.03, sail: o.sails ?? true });
      if (fine) for (const side of both) for (const [k, w] of [[0.36, 0.84], [0.59, 0.68], [0.73, 0.51]]) rope(b, [m.at(z + high * k)[0] + 0.55, side * beam * w * (last ? 0.82 : 1), z + high * k], m.at(z + high * min(0.98, k + 0.2)), 0.014);
      for (const side of both) rope(b, [s - 3.6, side * beam * 0.49, h.rail(s)], m.at(z + high * 0.8), 0.022);
      // courses: the lower sails of the masts before the last are set, as on a ship that gets under way.
      if (o.courses && !last) for (const [k0, k1, w0, w1] of [[0.1, 0.345, 0.8, 0.82], [0.375, 0.485, 0.8, 0.7]]) b.surface("cream", [0, 0.25, 0.5, 0.75, 1].map((v) => [-1, -0.5, 0, 0.5, 1].map((x) => { const y = z + high * mix(k0, k1, v); return [m.at(y)[0] + 0.7 + 1.5 * (1 - x * x) * Math.sin(Math.PI * (0.15 + 0.75 * (1 - v))), x * beam * mix(w0, w1, v), y]; })));
    }
    if (kind === "f" || last) {
      const run = min(long * 0.2, i === n - 1 ? s - 0.5 : long * 0.23);
      furled(b, [s - 0.6, 0, z + 2.7], [s - run, 0, z + 3.3], 0.26, fine);
      spar(b, "ash", [m.at(z + high * 0.4)[0] - 0.4, 0, z + high * (kind === "f" ? 0.52 : 0.38)], [s - run * 0.72, 0, z + high * (kind === "f" ? 0.62 : 0.48)], 0.12, 0.06, fine ? 6 : 4);
    }
    tops.push(m);
  });
  const fore = tops[0];
  for (const [p, q, r] of [[fore.top, tip, 0.025], [fore.mid, [mix(bx, tip[0], 0.8), 0, mix(bz, tip[2], 0.8)], 0.035], [fore.hounds, [mix(bx, tip[0], 0.5), 0, mix(bz, tip[2], 0.5)], 0.045]]) rope(b, p, q, r);
  for (let i = 1; i < n; i++) { rope(b, tops[i].hounds, [tops[i - 1].at(deck(S(spots[i - 1])) + 1)[0], 0, deck(S(spots[i - 1])) + 0.4], 0.04); rope(b, tops[i].top, tops[i - 1].at(tops[i - 1].mid[2] + 6), 0.024); }
  // Poop, deck house, galley, hatches, the wheel.
  const random = seeded(o.name ?? "ship");
  house(b, { s0: S(0.055), s1: S(0.19), half: beam * 0.27, z: deck(S(0.12)), high: 1.5, tail: 0.5, random, over: 0.2, win: { step: 1.6, wide: 0.4, high: 0.4, sill: 0.7, lit: 0.35 } }, fine);
  house(b, { s0: S(0.61), s1: S(0.71), half: beam * 0.2, z: deck(S(0.65)), high: 2.1, random, over: 0.2, win: { step: 1.9, wide: 0.5, high: 0.6, sill: 0.9, lit: 0.3 } }, fine);
  hatch(b, S(0.4), 0, deck(S(0.4)), 4, 3);
  hatch(b, S(0.88), 0, deck(S(0.88)), 2.2, 2);
  for (const side of both) { anchor(b, h, side, 0.93); if (fine) boat(b, S(0.33), side * beam * 0.3, deck(S(0.33)) + 0.6, 5.6, { paint: "white" }, fine); }
  if (fine) { capstan(b, S(0.93), deck(S(0.93)), 0.45); lantern(b, S(0.2), 0, deck(S(0.2)) + 1.9); b.ring("walnut", [S(0.035), 0, deck(S(0.035)) + 1], [1, 0, 0], 0.55, 0.04, 14, 4); }
  if (o.name) names(sign, o.name, 0, 0, 0, 4.2, 0.4, { h, u: 0.95, t: 0.8, ink: "#d8c9a0" });
  return h;
}

// --- Schooners of the lumber trade, two to four masts, with a deck load. ---
export function schooner(b, spec, fine, sign) {
  const o = { long: 34, beam: 9, masts: 2, tall: 29, paint: "white", cargo: 0, sails: false, ...spec }, { long, beam } = o, S = (k) => k * long, random = seeded(o.name ?? "schooner" + long);
  const h = hull(b, { long, beam, free: [2.5, 1.7, 3.2].map((z) => z * (long / 34) ** 0.5), bulwark: 0.75, sharp: 0.27, run: 0.27, rake: long * 0.06, over: long * 0.05, clipper: true, stern: "square", flat: 0.76, bands: [["copper", 0.18], [o.paint, 0.9], [o.paint === "white" ? "green" : "cream", 1]] }, fine), deck = h.deck;
  const [bx, , bz] = h.stem, tip = [bx + long * 0.2, 0, bz + long * 0.055];
  spar(b, "ash", [bx - 2.5, 0, bz - 0.2], tip, 0.24, 0.09, fine ? 8 : 4);
  const spots = { 1: [0.62], 2: [0.72, 0.4], 3: [0.77, 0.5, 0.24], 4: [0.81, 0.6, 0.39, 0.18] }[o.masts], tops = spots.map((k, i) => {
    const s = S(k), z = deck(s), run = (i + 1 < spots.length ? k - spots[i + 1] : 0.3) * long - 1.2, high = o.tall - z, m = mast(b, { s, z, high, lower: 0.72, r: 0.27, rake: 0.05, half: beam * 0.48, foot: h.rail(s), shrouds: 3, paint: "ash" }, fine), y = z + 2 + (o.cargo ? o.cargo * 0.6 : 0);
    if (o.sails) {
      // Under sail: the canvas swung out to leeward.
      const swing = 0.42, a = [s - 0.3, 0, y], c = [s - run * cos(swing), run * sin(swing), y + 0.3], g = [s - run * 0.72 * cos(swing), run * 0.72 * sin(swing) + 0.5, z + high * 0.83], t = [m.mid[0], 0, z + high * 0.7], q = (x, v) => { const lo = a.map((e, j) => mix(e, c[j], x)), up = t.map((e, j) => mix(e, g[j], x)); return lo.map((e, j) => mix(e, up[j], v) + (j === 1 ? sin(PI * x) * sin(PI * v) * run * 0.09 : 0)); };
      b.surface("cream", [0, 0.25, 0.5, 0.75, 1].map((v) => [0, 0.25, 0.5, 0.75, 1].map((x) => q(x, v))));
      spar(b, "ash", a, c, 0.12, 0.08, 5);
      spar(b, "ash", t, g, 0.1, 0.06, 5);
    } else {
      furled(b, [s - 0.5, 0, y], [s - run, 0, y + 0.35], 0.27, fine);
      spar(b, "ash", [s - 0.7, 0, y + 0.85], [s - run * 0.8, 0, y + 1.05], 0.11, 0.07, 5);
    }
    return m;
  });
  const fore = tops[0];
  if (o.sails) for (const [k, z0] of [[1, 0], [0.55, 0.2]]) { const foot = [mix(bx, tip[0], k), 0, mix(bz, tip[2], k) + 0.3], head = [fore.mid[0], 0, fore.mid[2] - 2 - z0], back = [S(spots[0]) + 1.4, 1.6, deck(S(spots[0])) + 2.4]; b.surface("cream", [0, 0.5, 1].map((v) => [foot, foot.map((e, j) => mix(e, back[j], v))].map((_, i) => (i ? foot.map((e, j) => mix(e, back[j], 1) * (1 - v) + head[j] * v) : foot.map((e, j) => mix(e, head[j], v)))))); }
  else furled(b, [bx + 0.6, 0, bz + 0.5], [mix(bx, tip[0], 0.95), 0, mix(bz, tip[2], 0.95) + 0.25], 0.15, fine);
  rope(b, fore.top, tip, 0.024);
  rope(b, fore.hounds, [mix(bx, tip[0], 0.5), 0, mix(bz, tip[2], 0.5)], 0.034);
  rope(b, tip, [bx - long * 0.05, 0, 0.5], 0.03);
  for (let i = 1; i < tops.length; i++) rope(b, tops[i].top, tops[i - 1].mid, 0.022);
  house(b, { s0: S(0.07), s1: S(0.2), half: beam * 0.3, z: deck(S(0.12)), high: 1.35, random, over: 0.15, win: { step: 1.5, wide: 0.4, high: 0.35, sill: 0.65, lit: 0.4 } }, fine);
  // Sawn lumber on deck, in lengths that do not match.
  if (o.cargo) for (const [a, c] of [[0.24, 0.45], [0.47, 0.68]]) for (let k = 0; k < (fine ? Math.round(o.cargo / 0.3) : 1); k++) toned(b, 0.9 + 0.5 * random(), () => { const t = fine ? 0.28 : o.cargo, z = deck(S(0.4)) + 0.15 + k * 0.3; b.along = "s"; b.box("split", [S(a) + random() * 0.6, S(c) - random() * 0.6], [-beam * 0.42, beam * 0.42], [z, z + t]); b.along = null; });
  else hatch(b, S(0.5), 0, deck(S(0.5)), long * 0.09, beam * 0.3);
  if (fine) { for (const side of both) anchor(b, h, side, 0.93); capstan(b, S(0.89), deck(S(0.89))); lantern(b, S(0.21), 0, deck(S(0.21)) + 1.6); }
  if (o.name) names(sign, o.name, 0, 0, 0, 3, 0.32, { h, u: 0.93, t: 0.78, ink: o.paint === "white" ? "#1a1712" : "#d8c9a0" });
  return h;
}

// --- Propellers: tugs, passenger boats of the Sound and launches of the lakes. ---
export function propeller(b, spec, fine, sign) {
  const o = { long: 30, beam: 6, free: [1.6, 1.3, 2.5], paint: "white", stack: [0.42, 10, 0.42], cabins: [[0.1, 0.72, 2.3]], ...spec }, { long, beam } = o, S = (k) => k * long, random = seeded(o.name ?? "tug" + long);
  const h = hull(b, { long, beam, free: o.free, bulwark: o.bulwark ?? 0.35, sharp: 0.34, run: 0.3, rake: long * 0.015, over: long * 0.045, flat: 0.8, bands: o.bands ?? [["red", 0.12], ["black", 0.72], [o.paint, 1]] }, fine);
  let z = h.deck(S(0.4)) + 0.02, half = null;
  for (const [a, c, high, inset = 0.75, more] of o.cabins) {
    const was = half;
    half = (s) => min(was ? was(s) - inset * 0.3 : 99, h.half(s) - inset) + 0;
    const w = half;
    house(b, { s0: S(a), s1: S(c), half: (s) => max(0.6, w(s)), z, high, nose: more?.nose ?? 0.9, tail: 0.7, over: more?.over ?? 0.35, paint: more?.paint ?? o.cabin ?? "white", random, win: { step: more?.step ?? 1.5, wide: 0.62, high: high * 0.36, sill: high * 0.42, lit: 0.12 } }, fine);
    if (more?.rail) rails(b, S(a) + 0.5, S(more.rail), (s) => max(0.6, w(s)) + 0.2, z + high + 0.2, 0.85, { bars: 3, front: true, back: true }, fine);
    z += high + 0.22;
  }
  if (o.braces) for (const k of o.braces) for (const side of both) { const at = (x, y) => [x, side * (h.half(x) - 0.55), h.deck(x) + y]; b.face("walnut", at(S(k) - 0.9, 0), at(S(k) - 0.65, 0), at(S(k) + 0.9, o.cabins[0][2]), at(S(k) + 0.65, o.cabins[0][2])); }
  const p = o.pilot ?? { at: 0.62 }, ph = p.half ?? 1.15, pz = p.high ?? 2.3, ps = S(p.at), low = p.z ?? z;
  if (o.pilot !== false) {
    house(b, { s0: ps - ph * 1.1, s1: ps + ph * 1.1, half: ph, z: low, high: pz, nose: 0.45, over: 0.35, paint: p.paint ?? "white", random, win: { step: 0.7, wide: 0.52, high: pz * 0.36, sill: pz * 0.5, frame: "walnut" } }, fine);
    if (p.peak) b.turned("roof", [ps, 0, low + pz + 0.1], [ps, 0, low + pz + p.peak], [[0, ph * 1.4], [0.35, ph * 0.72], [0.72, ph * 0.18], [0.76, 0.1], [0.88, 0.1], [1, 0.01]], 12);
    if (o.name) names(sign, o.name, ps, ph + 0.05, low + pz * 0.24, ph * 1.9, 0.26, { ink: "#1a1712" });
  }
  const [k, top, r] = o.stack;
  funnel(b, S(k), h.deck(S(k)) + 1.2, top, r, { rake: 0.03, band: o.stackBand }, fine);
  if (fine) b.rod("brass", [S(k) + r + 0.12, 0, top * 0.55], [S(k) + r + 0.1, 0, top * 0.8], 0.05, 0.05, 6);
  for (const m of o.masts ?? []) {
    const s = S(m.at), y = m.z ?? h.deck(s), q = mast(b, { s, z: y, high: m.top - y, lower: m.lower ?? 1, r: 0.13, rake: 0.03, half: m.stays === false ? 0 : h.half(s) - 0.2, foot: h.rail(s), shrouds: 2, ratlines: false }, fine);
    rope(b, q.at(m.top - 0.4), m.aft ? [0, 0, h.rail(0)] : [h.stem[0] - 0.2, 0, h.stem[2]], 0.022);
    if (m.gaff) spar(b, "ash", q.at(y + (m.top - y) * 0.55), [s - m.gaff, 0, y + (m.top - y) * 0.82], 0.08, 0.05, 5);
  }
  if (o.boat) boat(b, S(o.boat), beam * 0.16, z - 0.05, long * 0.13, {}, fine);
  if (o.tow !== false) { b.box("walnut", [S(0.16), S(0.16) + 0.3], [-0.7, 0.7], [h.deck(S(0.16)) + 0.5, h.deck(S(0.16)) + 0.75]); for (const l of [-0.45, 0.45]) post(b, "walnut", S(0.165), l, h.deck(S(0.16)), h.deck(S(0.16)) + 1, 0.12); }
  if (fine) { capstan(b, S(0.88), h.deck(S(0.88)), 0.25); lantern(b, ps, 0, low + pz + (p.peak ?? 0.3)); }
  staff(b, h.stem[0] - 0.4, h.stem[2], 2.2);
  return h;
}

export function rowingBoats(b, spec, fine) {
  // Boats of a landing or of a man of war, empty, each at its painter: [s, l, turn, long].
  for (const [s, l, turn, long = 5] of spec.boats) boat(b, s, l, -0.16, long, { turn, cover: null, paint: spec.paint ?? "white", beam: long * 0.28, deep: 0.62 }, fine);
}
export function scow(b, spec, fine) {
  const { long = 22, beam = 7, load = "coal" } = spec, random = seeded("scow" + long);
  b.cut("board", "l", [-beam / 2, beam / 2], [[1.6, -0.4], [long - 1.6, -0.4], [long, 1.1], [0, 1.1]]);
  for (const side of both) b.box("walnut", [0.2, long - 0.2], [side * beam * 0.5 - 0.1, side * beam * 0.5 + 0.1], [1.1, 1.4]);
  if (load === "lumber") for (let i = 0; i < 4; i++) for (let k = 0; k < (fine ? 6 : 2); k++) toned(b, 0.8 + 0.5 * random(), () => { b.along = "s"; const t = fine ? 0.3 : 0.9; b.box("split", [1.5 + i * (long - 3) / 4, 1.2 + (i + 1) * (long - 3) / 4], [-beam * 0.4, beam * 0.4], [1.12 + k * t, 1.09 + (k + 1) * t]); b.along = null; });
  else if (load === "coal") b.surface("coal", Array.from({ length: 13 }, (_, i) => Array.from({ length: 9 }, (_, j) => { const u = i / 6 - 1, v = j / 4 - 1; return [long / 2 + u * (long / 2 - 1.4), v * beam * 0.44, 1.12 + 1.3 * (1 - u ** 4) * (1 - v * v) * (0.86 + 0.28 * random())]; })));
}
// Logs in a pond, held by a chain of boom sticks. loose from 0, all in rows, to 1, as the
// tide left them. Logs of the Sound were up to a metre and a half thick.
export function raft(b, spec, fine) {
  const { long = 50, beam = 20, loose = 0.3, seed = "raft" } = spec, random = seeded(seed + long), n = fine ? 8 : 5;
  const log = (s, l, half, r, way, z = -0.1) => toned(b, 0.6 + 0.55 * random(), () => {
    const c = Math.cos(way), d = Math.sin(way), end = (k) => [s + c * half * k, l + d * half * k, z + (random() - 0.5) * 0.12], p = end(-1), q = end(1);
    b.turned("bark", p, q, [[0, r], [1, r * 0.86]], n);
    for (const [e, f, w] of [[p, -1, r], [q, 1, r * 0.86]]) b.turned("split", e, [e[0] + f * c * 0.03, e[1] + f * d * 0.03, e[2]], [[0, w * 0.97], [1, w * 0.97], [1, 0]], n);
  });
  for (let s = 5; s < long - 4;) {
    const each = 9 + 5 * random(), half = Math.min(each, long - 1 - s) / 2 - 0.3;
    if (half < 2) break;
    for (let l = -beam / 2 + 0.8; l < beam / 2 - 0.6;) {
      const r = 0.3 + 0.38 * random() ** 1.5, free = random() < loose;
      if (random() > 0.05 + loose * 0.2) log(s + half + (random() - 0.5) * 1.4, Math.max(-beam / 2 + 1.2, Math.min(beam / 2 - 1.2, l + r)), half * (0.8 + 0.2 * random()), r, (random() - 0.5) * (free ? 1.1 * loose + 0.1 : 0.05), free && random() < 0.3 ? 0.35 : -0.1);
      l += 2 * r + 0.12 + (free ? 0.6 * random() : 0);
    }
    s += each;
  }
  // The boom sticks lie end to end around them.
  const round = (a, c) => { const m = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / 15)); for (let i = 0; i < m; i++) { const at = (k) => [a[0] + ((c[0] - a[0]) * k) / m, a[1] + ((c[1] - a[1]) * k) / m, -0.04]; toned(b, 0.8, () => b.turned("bark", at(i + 0.02), at(i + 0.98), [[0, 0.26], [1, 0.24]], n, 1)); } };
  const h = beam / 2, w = [[0, -h], [long, -h], [long, h], [0, h]];
  w.forEach((a, i) => round(a, w[(i + 1) % 4]));
}
// A pile driver on its scow: two leads with the hammer between them, stayed to the stern,
// and the hoisting engine.
export function pileDriver(b, spec, fine) {
  const { long, beam, tall } = spec, bow = long - 0.7;
  b.cut("board", "l", [-beam / 2, beam / 2], [[1, -0.4], [long - 1, -0.4], [long, 0.8], [0, 0.8]]);
  for (const side of both) {
    b.box("walnut", [0.2, long - 0.2], [side * beam * 0.5 - 0.1, side * beam * 0.5 + 0.1], [0.8, 1.05]);
    spar(b, "ash", [bow, side * 0.42, 0.8], [bow, side * 0.42, tall], 0.17, 0.15, 4);
    spar(b, "ash", [bow - 0.4, side * 1.6, 0.8], [bow, side * 0.5, tall - 1], 0.14, 0.12, 4);
    spar(b, "ash", [long * 0.36, side * 1.5, 0.8], [bow - 0.1, side * 0.45, tall - 0.7], 0.15, 0.12, 4);
  }
  for (let z = 3; z < tall - 1; z += 2.4) {
    const k = z / tall, wide = mix(1.6, 0.5, k), back = mix(long * 0.36, bow - 0.1, k);
    b.box("ash", [bow - 0.1, bow + 0.02], [-wide, wide], [z, z + 0.16]);
    for (const side of both) spar(b, "ash", [bow, side * wide * 0.9, z + 0.1], [back, side * wide * 0.9, z + 0.1], 0.07, 0.07, 4);
    if (fine) for (const side of both) spar(b, "ash", [bow, side * wide * 0.9, z + 0.1], [mix(long * 0.36, bow - 0.1, k + 2.4 / tall), side * mix(1.6, 0.5, k + 2.4 / tall) * 0.9, z + 2.4], 0.05, 0.05, 4);
  }
  b.box("walnut", [bow - 0.35, bow + 0.35], [-0.75, 0.75], [tall, tall + 0.3]);
  b.rod("iron", [bow + 0.1, -0.1, tall + 0.5], [bow + 0.1, 0.1, tall + 0.5], 0.36, 0.36, fine ? 14 : 7);
  b.box("iron", [bow - 0.1, bow + 0.45], [-0.3, 0.3], [4.4, 5.6]);
  spar(b, "bark", [bow + 0.35, 0, -4], [bow + 0.35, 0, 4.3], 0.17, 0.2, fine ? 10 : 6);
  rope(b, [bow + 0.3, 0, 5.6], [bow + 0.3, 0, tall + 0.5]);
  rope(b, [bow - 0.2, 0, tall + 0.5], [2.6, 0, 1.7]);
  // An upright boiler with its funnel, the drum of the hoist and a roof over both.
  b.turned("iron", [1.7, 0.5, 0.8], [1.7, 0.5, 3.1], [[0, 0.55], [0.9, 0.55], [1, 0.3]], fine ? 14 : 8);
  b.rod("iron", [1.7, 0.5, 3], [1.7, 0.5, 5], 0.16, 0.16, 8);
  b.rod("iron", [2.8, -0.7, 1.4], [2.8, 0.7, 1.4], 0.32, 0.32, fine ? 14 : 7);
  b.box("board", [0.5, 4], [-1.7, 1.7], [3.25, 3.35]);
  for (const s of [0.6, 3.9]) for (const l of [-1.6, 1.6]) post(b, "ash", s, l, 0.8, 3.3, 0.07);
}

// --- The man of war. ---
// UW, Boyd & Braas 31, a broadside in Elliott Bay: 0.075 m to a pixel of the
// scan at 1500 wide, by her length of 97.5 m. White, with a dark funnel that we
// take for the buff of the time.
function charleston(b, spec, fine, sign) {
  const long = 95.5, beam = 14, S = (k) => k * long, white = "white";
  const h = hull(b, { long, beam, free: [4.9, 5.1, 5.2], bulwark: 0.1, sharp: 0.32, run: 0.36, rake: -1.3, over: 1.6, flat: 0.7, fill: 0.96, flare: 0.8, bands: [["black", 0.1], ["white", 1]], rail: "white" }, fine), deck = h.deck;
  ports(b, h, 0.02, 0.975, fine ? 46 : 14, 0.77, 0.19);
  ports(b, h, 0.12, 0.88, fine ? 12 : 4, 0.45, 0.3);
  // Broadside deck, from the after gun to the fore, open above with its hammock rails.
  const b0 = S(0.215), b1 = S(0.795), w = (s) => h.half(s) - 0.02;
  house(b, { s0: b0, s1: b1, half: w, z: (s) => deck(s), high: 2.15, paint: white, nose: 3.4, tail: 3.4, over: 0.03, trim: white, roof: "board", random: () => 1, win: { step: 5.4, wide: 0.34, high: 0.34, sill: 1.1, frame: "white" } }, fine);
  const up = deck(S(0.5)) + 2.3;
  rails(b, b0 + 4, b1 - 4, (s) => w(s) - 0.1, up, 0.95, { bars: 1, every: 2.4 }, fine);
  // Six 6 inch guns in sponsons, three to a side.
  for (const k of [0.38, 0.515, 0.63]) for (const side of both) {
    const s = S(k), l = side * w(s), z = deck(s) + 0.5;
    b.turned(white, [s, l, z - 1.9], [s, l, z + 1.5], [[0, 0.1], [0.32, 1.7], [0.42, 1.95], [0.66, 1.95], [0.9, 1.5], [1, 0.4]], fine ? 18 : 10);
    b.turned("iron", [s, l + side * 1, z + 0.35], [s + (k > 0.5 ? 1.4 : -1.4), l + side * 4.2, z + 0.5], [[0, 0.26], [0.45, 0.2], [0.95, 0.12], [1, 0.15]], 10, 1);
  }
  // The 8 inch places fore and aft stood behind shields. 6 inch guns lay in them till 1891.
  for (const [k, way] of [[0.845, 1], [0.165, -1]]) {
    const s = S(k), z = deck(s);
    b.rod(white, [s, 0, z], [s, 0, z + 0.55], 3.1, 3.1, fine ? 24 : 12);
    b.turned(white, [s, 0, z + 0.5], [s, 0, z + 2.3], [[0, 2.5], [0.7, 2.35], [0.95, 1.7], [1, 0]], fine ? 20 : 10);
    for (const l of [-0.65, 0.65]) b.turned("iron", [s + way * 1.8, l, z + 1.35], [s + way * 7.8, l, z + 1.55], [[0, 0.32], [0.4, 0.26], [0.95, 0.15], [1, 0.19]], fine ? 12 : 6, 1);
  }
  // Conning tower, bridge, deck houses, the great funnel and its pipe.
  b.rod(white, [S(0.735), 0, up], [S(0.735), 0, up + 2.2], 1.7, 1.7, fine ? 18 : 9);
  house(b, { s0: S(0.655), s1: S(0.72), half: 2.2, z: up, high: 2.3, paint: white, nose: 0.6, over: 1.1, roof: "board", win: { step: 1.2, wide: 0.5, high: 0.6, sill: 1.2 } }, fine);
  rails(b, S(0.645), S(0.73), 3.2, up + 2.5, 1, { bars: 2, front: true, back: true, every: 1.2 }, fine);
  lid(b, { s0: S(0.685), s1: S(0.705), half: 5.6, z: up + 2.3, over: 0, thick: 0.1, roof: "board", trim: white });
  house(b, { s0: S(0.245), s1: S(0.315), half: 2, z: up, high: 2.2, paint: white, over: 0.8, win: { step: 1.3, wide: 0.5, high: 0.6, sill: 1.1 } }, fine);
  const buff = 1.35;
  toned(b, buff, () => funnel(b, S(0.565), up - 0.2, 16.6, 1.95, { paint: "ash", rake: 0.01 }, fine));
  b.turned("black", [S(0.565) - 0.05, 0, 15.6], [S(0.565) - 0.06, 0, 16.62], [[0, 1.98], [1, 2.02]], fine ? 24 : 12);
  b.rod("iron", [S(0.565) - 2.5, 0, up], [S(0.565) - 2.5, 0, 16.4], 0.22, 0.22, 8);
  for (const [k, l, z] of [[0.475, 2.4, 3.4], [0.475, -2.4, 3.4], [0.62, 2.6, 3], [0.62, -2.6, 3], [0.42, 0, 2.2], [0.35, 2.2, 1.8]]) toned(b, 1.2, () => vent(b, S(k), l, up, z, 0.42, "ash"));
  // Two military masts with their round tops, a gaff and a signal yard.
  for (const [k, gaff] of [[0.335, 6], [0.735, 5.6]]) {
    const s = S(k), z = up;
    spar(b, "ash", [s, 0, z], [s - 0.4, 0, 22], 0.42, 0.36, fine ? 14 : 7);
    b.turned("ash", [s - 0.38, 0, 20.2], [s - 0.4, 0, 22.9], [[0, 0.4], [0.5, 1.35], [0.56, 1.5], [1, 1.5]], fine ? 18 : 9);
    b.rod("roof", [s - 0.4, 0, 22.05], [s - 0.4, 0, 22.1], 1.45, 1.45, 14);
    spar(b, "ash", [s - 0.4, 0, 22], [s - 0.5, 0, 30], 0.15, 0.05, 6);
    yard(b, [s, 0, 18.8], 4.4, fine, { sail: false, r: 0.1, paint: "ash" });
    spar(b, "ash", [s - 0.6, 0, 18.6], [s - gaff, 0, 22.6], 0.1, 0.06, 5);
    for (const side of both) { for (let i = 0; i < 4; i++) rope(b, [s - 1.4 + i * 1.1, side * (w(s) - 0.2), z], [s - 0.4, side * 0.5, 20.6], 0.025); }
  }
  rope(b, [S(0.735), 0, 21], [S(0.97), 0, deck(S(0.97)) + 0.4], 0.03);
  rope(b, [S(0.335), 0, 21], [S(0.03), 0, deck(2) + 0.4], 0.03);
  // Boats in their davits, a steam launch, the ladder at the side with one boat at its foot.
  for (const [k, n] of [[0.32, 9], [0.455, 8.4], [0.59, 9]]) for (const side of both) boat(b, S(k), side * (w(S(k)) - 0.5), up + 1.5, n, { davits: 1 }, fine);
  for (const side of [-1]) {
    const s = S(0.335), l = side * (w(s) + 0.6);
    b.along = "s";
    b.cut("ash", "l", [l - 0.35, l + 0.35], [[s, deck(s)], [s + 0.8, deck(s)], [s - 5.4, 0.7], [s - 6.2, 0.7]]);
    b.along = null;
    railing(b, [[s, l + side * 0.35, deck(s)], [s - 6, l + side * 0.35, 0.7]], 0.9, { bars: 1 }, fine);
    boat(b, s - 6.6, l + side * 1.1, -0.15, 8.4, { cover: null }, fine);
  }
  for (const side of both) { rails(b, S(0.815), S(0.97), (s) => h.half(s) - 0.15, deck, 0.9, { bars: 2 }, fine); rails(b, S(0.015), S(0.2), (s) => h.half(s) - 0.15, deck, 0.9, { bars: 2 }, fine); }
  for (const side of both) anchor(b, h, side, 0.95);
  staff(b, S(0.985), deck(S(0.98)), 4.4);
  staff(b, -0.6, deck(0), 5, -1.4);
  names(sign, "CHARLESTON", 0, 0, 0, 5, 0.42, { h, u: 0.05, t: 0.62, ink: "#5a4a20" });
  if (fine) { capstan(b, S(0.915), deck(S(0.915)), 0.5); lantern(b, S(0.7), 3.4, up + 2.7); lantern(b, S(0.31), -(w(S(0.3)) + 0.2), deck(S(0.3)) + 1.6); }
  return h;
}

// The West Seattle ferry, a boat with two bows. La Roche's broadside of about 1891 gives the
// measures. A dark hull, a white bulwark, one storey with a cabin along each side of the
// carriage way, open at both ends, and one wheelhouse around the funnel. The wheels are hidden
// under the guard. Half a turn brings her on herself, so what is written for one side
// stands for the other from the other end.
function ferry(b, spec, fine, sign) {
  const { long, over } = spec, mid = long / 2, z = 1.9, eave = 5.05, random = seeded("ferry");
  const h = hull(b, { long, beam: 8.6, free: [z - 0.05, z - 0.1, z - 0.05], bulwark: 0.02, sharp: 0.4, stern: "double", rake: 0.4, bands: [["red", 0.1], ["black", 1]] }, fine);
  const full = (s) => 5.05 * (1 - 0.42 * clamp((abs(s - mid) - 11) / (mid + over - 11)) ** 2.2);
  lid(b, { s0: -over + 1.6, s1: long + over - 1.6, half: full, z: z - 0.2, over: 1.6, nose: 2.6, tail: 2.6, roof: "board", trim: "black", thick: 0.2, crown: 0.02 });
  const [w0, w1] = [3, 34], [c0, c1] = [7.9, 29.1], half = (s) => full(s) - 0.12, parts = fine ? 16 : 8;
  for (const side of both) {
    const line = Array.from({ length: parts + 1 }, (_, i) => mix(w0, w1, i / parts));
    const wall = (paint, l, z0, z1) => b.surface(paint, [z0, z1].map((y) => line.map((s) => [s, side * (full(s) - l), y])));
    wall("white", 0.04, z, z + 1.05);
    wall("white", 0.16, z, z + 1.05);
    b.surface("walnut", [0, 0.2].map((l) => line.map((s) => [s, side * (full(s) - l), z + 1.06])));
    // A cabin, from the side of the boat to the carriage way.
    const inner = 2.35;
    b.surface("white", [z + 1, eave].map((y) => line.filter((s) => s > c0 && s < c1).concat(c0, c1).sort((p, q) => p - q).map((s) => [s, side * half(s), y])));
    b.surface("cream", [z, eave].map((y) => [[c0, side * inner, y], [c1, side * inner, y]]));
    for (const [s, way] of [[c0, -1], [c1, 1]]) {
      b.face("white", [s, side * inner, z], [s, side * half(s), z], [s, side * half(s), eave], [s, side * inner, eave]);
      const l = side * 3.35, x = s + way * 0.03;
      b.face("walnut", [x, l - 0.4, z + 0.05], [x, l + 0.4, z + 0.05], [x, l + 0.4, z + 2], [x, l - 0.4, z + 2]);
      if (fine) for (let i = 0; i < 10; i++) { const p = (k, r) => [x + way * 0.02, l + r * cos((k * PI) / 5), z + 2.58 + r * sin((k * PI) / 5)]; b.face(i % 5 ? "cream" : "red", p(i, 0.2), p(i + 1, 0.2), p(i + 1, 0.34), p(i, 0.34)); }
    }
    for (const at of [8.85, 10.1, 17.7, 19.2, 21.1, 23, 25, 27.1]) {
      const s = side < 0 ? at : long - at, l = side * half(s), lit = random() < 0.15;
      if (fine) door(b, "cream", s, l, z + 1.42, 0.68, 1.36);
      toned(b, lit ? 0.22 : 0.8, () => door(b, lit ? "lit" : "jacket", s, l + side * 0.015, z + 1.5, 0.5, 1.2));
    }
    // CITY OF SEATTLE, with a small OF.
    const at = (s) => (side < 0 ? s : long - s), y = z + 2.12;
    for (const [words, s, wide, high] of [["CITY", 11.75, 1.65, 0.66], ["OF", 13.05, 0.5, 0.34], ["SEATTLE", 15.3, 3.3, 0.66]]) sign?.({ text: words, at: [at(s), side * (half(at(s)) + 0.05), y], side, wide, high, ink: "#17130f" });
  }
  lid(b, { s0: c0, s1: c1, half, z: eave, over: 0.38, thick: 0.2, crown: 0.16, trim: "roof" });
  if (fine) for (let s = c0 + 1.4; s < c1; s += 2.6) b.box("cream", [s - 0.06, s + 0.06], [-2.35, 2.35], [eave - 0.22, eave]);
  // The casing of the engine and the boiler parts the carriage way in two.
  b.box("walnut", [mid - 6.5, mid + 6.5], [-0.75, 0.75], [z, eave]);
  const top = eave + 0.3;
  house(b, { s0: mid - 2.85, s1: mid + 2.85, half: 1.3, z: top, high: 2.75, over: 0.28, random, win: { step: 0.92, wide: 0.66, high: 1.05, sill: 1.35, lit: 0.1, frame: "white" } }, fine);
  funnel(b, spec.funnel.at * long, top + 2.6, spec.funnel.top, spec.funnel.r, { rake: 0 }, fine);
  if (fine) b.rod("brass", [mid + 0.62, 0, top + 2.9], [mid + 0.6, 0, 10.6], 0.05, 0.05, 6);
  for (const way of both) {
    spar(b, "ash", [mid + way * 6.9, 0, top], [mid + way * 6.9, 0, 11], 0.09, 0.05, 6);
    boat(b, mid - way, way * 3.55, top + 0.6, 4.6, { davits: 1 }, fine);
    // The open ends: a rail at each side, a gate of rope between, a staff, and the post of the rudder below.
    const end = way > 0 ? long + over : -over, foot = way > 0 ? w1 : w0, s1 = end - way * 1.5;
    for (const side of both) railing(b, [[foot, side * (full(foot) - 0.1), z], [s1, side * (full(s1) - 0.15), z]], 1, { bars: 3, every: 1.3, paint: "iron" }, fine);
    rope(b, [s1, full(s1) - 0.15, z + 0.95], [s1, 0.15 - full(s1), z + 0.95], 0.03, "iron");
    spar(b, "white", [end - way * 0.35, 0, z], [end - way * 0.35, 0, z + 3.7], 0.05, 0.03, 4);
    const stem = way > 0 ? long : 0;
    b.box("black", [min(stem + way * 0.2, stem + way * 0.95), max(stem + way * 0.2, stem + way * 0.95)], [-0.08, 0.08], [-0.6, 1.5]);
    if (fine) { for (const l of [-2, 2]) spar(b, "black", [stem - way * 1.6, l * 0.55, 0.9], [end - way * 0.7, l, z - 0.2], 0.1, 0.1, 4); lantern(b, end - way * 0.35, 0.12, z + 2.3); }
  }
  return h;
}

// Measures read off photographs, in shares of the length from the stern and metres.
export const vessels = {
  charleston: { draw: charleston, long: 95.5, beam: 14, look: "UW boydBraas 149, broadside in Elliott Bay" },
  "city-of-seattle": { draw: ferry, long: 37, beam: 10.1, over: 1.75, draft: 1.7, funnel: { at: 0.5, top: 13.5, r: 0.5 }, look: "UW laroche 222, broadside, with HistoryLink's pictures of 1902 and MOHAI imlsmohai 451" },
  "walla-walla": { draw: oceanSteamer, look: "UW hester 7, broadside", long: 94.5, beam: 12.3, name: "WALLA WALLA", free: [7.6, 6.3, 8.2], bulwark: 1.1, rake: 0.8, over: 4.6,
    bands: [["red", 0.07], ["black", 0.66], ["white", 1]], lights: { at: 0.8, count: 40, from: 0.03, to: 0.93 }, nameAt: 0.9, nameInk: "#1a1712",
    houses: [{ from: 0.045, to: 0.64, inset: 1.9, high: 2.35 }, { from: 0.735, to: 0.785, inset: 2.4, high: 2.3 }, { from: 0.71, to: 0.765, half: 1.9, high: 2.3, z: 9.7, sash: 0.9 }],
    shade: [{ from: 0.02, to: 0.655, tail: 2 }], funnels: [{ at: 0.545, top: 19.6, r: 1.15, rake: 0.07 }],
    masts: [{ at: 0.255, top: 39.5, boom: 15, boomAt: 3.6, rake: 0.09 }, { at: 0.775, top: 40.5, gaff: 11, boom: 14, rake: 0.09 }], pipes: [[0.565, 0, 14]],
    boats: [[0.1, 8.6], [0.24, 8.6], [0.36, 8.6], [0.48, 8.6]], vents: [[0.58, 2, 4, 0.42], [0.58, -2, 4, 0.42], [0.5, 1.8, 4.2, 0.36], [0.43, -1.6, 3.6, 0.3]], hatches: [[0.84], [0.69]] },
  willamette: { draw: oceanSteamer, look: "UW alaskawcanada 252 and curtis 20, and Koch", long: 102, beam: 11.9, name: "WILLAMETTE", free: [6.9, 5.2, 7.6], bulwark: 1.1, rake: 0.3, over: 4.2,
    bands: [["red", 0.1], ["black", 1]], houses: [{ from: 0.2, to: 0.42, inset: 2.4, high: 2.4 }, { from: 0.34, to: 0.41, half: 2.4, high: 2.3, z: 6.75 }, { from: 0.02, to: 0.1, inset: 2.2, high: 1.9 }, { from: 0.86, to: 0.93, inset: 2.4, high: 1.9 }],
    shade: [{ from: 0.19, to: 0.43 }], funnels: [{ at: 0.3, top: 18.5, r: 1.25, rake: 0.06 }], masts: [{ at: 0.13, top: 33, boom: 11, rake: 0.07 }, { at: 0.63, top: 36, gaff: 9, rake: 0.07, derricks: [[9, 12], [-9, 12]] }],
    boats: [[0.235, 7.1], [0.375, 7.1]], vents: [[0.335, 2, 3.8, 0.4], [0.335, -2, 3.8, 0.4]], hatches: [[0.78, 5, 4], [0.56, 5, 4], [0.47, 5, 4], [0.7, 4, 4]] },
  umatilla: { draw: oceanSteamer, look: "UW warner 117 and boydBraas 21", long: 94.5, beam: 12.3, name: "UMATILLA", free: [7.4, 6.2, 8.2], rake: 0.4, over: 4.6, bands: [["red", 0.06], ["black", 0.7], ["white", 1]],
    lights: { at: 0.83, count: 34 }, nameAt: 0.9, nameInk: "#1a1712", houses: [{ from: 0.06, to: 0.62, inset: 2, high: 2.35 }, { from: 0.62, to: 0.69, half: 2, z: 8.6, high: 2.3 }], shade: [{ from: 0.02, to: 0.66, tail: 2 }],
    funnels: [{ at: 0.52, top: 18.6, r: 1.15, rake: 0.06 }], masts: [{ at: 0.24, top: 36, boom: 13, rake: 0.08 }, { at: 0.75, top: 38, gaff: 10, rake: 0.08, yards: [{ at: 0.6, half: 8 }] }], boats: [[0.15, 8.5], [0.3, 8.5], [0.42, 8.5]], hatches: [[0.84], [0.7]], vents: [[0.56, 2, 4, 0.4], [0.56, -2, 4, 0.4]] },
  queen: { draw: oceanSteamer, look: "UW laroche 277, small and far off, one funnel seen", long: 102, beam: 11.7, name: "QUEEN OF THE PACIFIC", free: [7.2, 6.1, 7.8], rake: 0.8, over: 4.6, bands: [["red", 0.07], ["black", 0.72], ["white", 1]],
    lights: { at: 0.6, count: 40 }, nameAt: 0.9, nameInk: "#1a1712", houses: [{ from: 0.05, to: 0.75, inset: 1.9, high: 2.4 }, { from: 0.68, to: 0.74, half: 2, z: 8.6, high: 2.3 }], shade: [{ from: 0.02, to: 0.77, tail: 2 }],
    funnels: [{ at: 0.5, top: 19, r: 1.3, rake: 0.07 }], masts: [{ at: 0.2, top: 35, boom: 13, rake: 0.08 }, { at: 0.79, top: 37, gaff: 10, rake: 0.08 }], boats: [[0.12, 8.6], [0.25, 8.6], [0.38, 8.6], [0.6, 8.6]], vents: [[0.55, 2, 4, 0.4], [0.55, -2, 4, 0.4]], hatches: [[0.86]] },
  "bailey-gatzert": { draw: steamboat, look: "UW transportation 353 and hester 224", long: 54, beam: 9.85, guard: 0.7, name: "BAILEY GATZERT", free: [1.3, 1, 2.6], high: 3, from: -0.02, to: 0.78, bow: 1.5, fore: true, cabin: [0.06, 0.73], up: 2.35, inset: 1.15, step: 2, sash: 1.15, step2: 1.15,
    sky: [0.08, 0.72], texas: [0.54, 0.74], lift: 0.95, texasHigh: 2, texasHalf: 2.9, pilot: { at: 0.68, long: 3.4, half: 1.9, high: 2.6, lift: 0.5 }, funnel: { at: 0.5, top: 21.4, r: 0.72, rake: 0 }, doors: [0.74, 0.47], braces: [0.14, 0.24, 0.33, 0.44, 0.55, 0.67, 0.77],
    masts: [{ at: 0.7, top: 24, stays: false, lower: 1, r: 0.12, to: 0.96 }], hog: [{ at: 0.31, top: 19.4, pair: true, to: [0.03, 0.12, 0.5, 0.62] }, { at: 0.4, top: 17.6, pair: true, to: [0.2, 0.6] }], boats: [0.42, 0.32], wheel: { stern: true, r: 3.3, z: 2.3, half: 3.9, box: true, arms: 18 }, bowName: true, stern: "square", over: 0.2, ensign: true },
  "t-j-potter": { draw: steamboat, look: "UW transportation 721 and 2286", long: 70, beam: 10.7, guard: 2.3, name: "T. J. POTTER", free: [2, 1.5, 3.4], high: 2.9, from: 0.01, to: 0.8, bow: 0.9, fore: true, cabin: [0.03, 0.83], up: 2.5, inset: 1.5, step: 2.7, step2: 1.5,
    sky: [0.1, 0.82], texas: [0.48, 0.67], lift: 0.9, texasHigh: 2.2, texasHalf: 2.4, pilot: { at: 0.645, long: 3.6, half: 2, high: 2.4, lift: 0 }, funnel: { at: 0.455, top: 19.8, r: 0.95, rake: 0 }, doors: [0.61, 0.25], braces: [0.47, 0.57, 0.7],
    masts: [{ at: 0.11, top: 23, stays: false, paint: "walnut" }, { at: 0.265, top: 23, stays: false, paint: "walnut" }, { at: 0.715, top: 19.5, stays: false, lower: 1, paint: "white" }], boats: [0.21, 0.55], wheel: { at: 0.35, r: 5.2, z: 2, box: 4.2, wide: 2.6, sign: 1.15, words: 11, tall: 1.25, rays: 21, inner: 0.3, slot: 0.62 } },
  "eliza-anderson": { draw: steamboat, look: "UW ll 1237 and curtis 1152", long: 42.7, beam: 7.6, guard: 1.9, name: "ELIZA ANDERSON", free: [2.4, 1.9, 2.8], high: 2.7, from: 0, to: 0.99, bow: 0, cabin: [0.1, 0.5], up: 2.4, inset: 0.35, narrow: 0.1, lip: 0, step: 2.4, sash: 0.8, step2: 2.2, doors: [0.86, 0.36],
    pilot: { at: 0.775, long: 3, half: 1.7, high: 2.2, lift: -2.5 }, funnel: { at: 0.625, top: 13.2, r: 0.5, rake: 0.01 }, masts: [{ at: 0.785, top: 22.5, gaff: 5.5, paint: "white", to: 0.96 }, { at: 0.375, top: 25.5, lower: 0.62, paint: "white" }],
    wheel: { at: 0.565, r: 4, z: 1.7, box: 3.1, wide: 2, sign: 0.35, words: 8.4, tall: 0.62, rays: 27, inner: 0.24, slot: 0.88 }, beamEngine: { at: 0.545, z: 8.2, long: 3.4 }, extra: [0.655, 0.735, 1.9], ensign: true, taper: true },
  "wilson-g-hunt": { draw: steamboat, look: "UW transportation 734", long: 56.5, beam: 7.9, guard: 2.3, name: "WILSON G. HUNT", free: [1.9, 1.5, 2.5], high: 2.7, from: 0.01, to: 0.93, bow: 0.9, cabin: [0.13, 0.74], up: 2.3, inset: 0.5, narrow: 0.1, pilot: { at: 0.86, long: 2.6, half: 1.5, high: 2.3, lift: -2.4 }, doors: [0.6],
    funnel: { at: 0.6, top: 13, r: 0.55, rake: 0 }, masts: [{ at: 0.9, top: 17, stays: false, lower: 1 }], hog: [{ at: 0.55, top: 11.5, pair: true, paint: "walnut", to: [0.47, 0.63] }], wheel: { at: 0.4, r: 4.5, z: 1.8, box: 3, wide: 2.3, sign: 0.4, words: 8, rays: 23, inner: 0.3 }, taper: true },
  olympian: { draw: steamboat, look: "UW transportation 631 and boydBraas 82", long: 79.5, beam: 12.2, guard: 3.2, name: "OLYMPIAN", free: [2.9, 2.4, 4.6], high: 2.7, from: 0, to: 0.985, bow: 0, cabin: [0.03, 0.72], up: 2.5, inset: 1.5, step: 3.4, sash: 0.8, step2: 1.7, lip: 0, bands: [["red", 0.12], ["white", 0.6], ["black", 0.68], ["white", 1]], doors: [0.74, 0.5],
    sky: [0.06, 0.6], pilot: { at: 0.695, long: 3.8, half: 2.1, high: 2.5, lift: 0 }, funnel: { at: 0.49, top: 21.5, r: 1.35, rake: 0.02 }, masts: [{ at: 0.2, top: 30, gaff: 7 }, { at: 0.65, top: 33, gaff: 7.5, to: 0.97 }], beamEngine: { at: 0.37, z: 12.6, long: 7.4, tilt: 0.16 }, boats: [0.12, 0.56],
    wheel: { at: 0.235, r: 4.9, z: 2.4, box: 4.6, wide: 3.4, sign: 0.95, words: 8.6, tall: 0.95, rays: 21, inner: 0.34, slot: 0.84 }, taper: true },
  alaskan: { draw: steamboat, look: "UW warner 127", like: "olympian", name: "ALASKAN" },
  "george-e-starr": { draw: steamboat, look: "UW transportation 474", long: 45.1, beam: 8.5, guard: 2, name: "GEORGE E. STARR", free: [1.8, 1.5, 2.9], high: 2.7, from: 0, to: 0.93, bow: 0.9, cabin: [0.04, 0.72], up: 2.3, inset: 1, step: 2.6, step2: 1.7, doors: [0.76, 0.42], pilot: { at: 0.715, long: 2.8, half: 1.5, high: 2.3, lift: -0.4 }, funnel: { at: 0.64, top: 15.4, r: 0.52, rake: 0 }, masts: [{ at: 0.75, top: 20, stays: false, lower: 1, r: 0.12 }], boats: [0.32], wheel: { at: 0.51, r: 3.7, z: 1.7, box: 3.2, wide: 2.1, sign: 0.5, words: 7.6, tall: 0.6, rays: 15 }, beamEngine: { at: 0.47, z: 8.8, long: 3.6 }, taper: true, ensign: true },
  "side-wheeler": { draw: steamboat, look: "photograph CW of 1890, measured there", long: 47, beam: 8.4, guard: 1.9, name: "", free: [1.6, 1.35, 2.6], high: 2.05, from: 0, to: 0.8, bow: 0.7, fore: true, cabin: [0.05, 0.76], up: 2.1, inset: 0.9, step: 2.6, sash: 0.8, step2: 1.8,
    sky: [0.32, 0.5], pilot: { at: 0.69, long: 5, half: 1.9, high: 2.2, lift: 0 }, funnel: { at: 0.555, top: 13, r: 0.56, rake: 0 }, doors: [0.42, 0.08], masts: [{ at: 0.785, top: 17.4, stays: false, foot: "deck", lower: 1, r: 0.12, paint: "walnut" }], boats: [0.17], wheel: { at: 0.44, r: 4.9, z: 1.2, box: 0.9, wide: 1.9, rays: 27, inner: 0.42, slot: 0.8 }, taper: true },
  "north-pacific": { draw: steamboat, look: "UW transportation 595", long: 50.6, beam: 8.8, guard: 2, name: "NORTH PACIFIC", free: [1.7, 1.4, 3], high: 2.7, from: 0, to: 0.98, bow: 0, cabin: [0.02, 0.66], up: 2.3, inset: 0.7, lip: 0, step: 3, step2: 2, doors: [0.66, 0.41], pilot: { at: 0.66, long: 2.9, half: 1.5, high: 2.3, lift: 0 }, funnel: { at: 0.5, top: 16.6, r: 0.75, rake: 0 }, masts: [{ at: 0.67, top: 19.5, stays: false, lower: 1, r: 0.13 }], beamEngine: { at: 0.37, z: 9.8, long: 5 }, wheel: { at: 0.25, r: 3.9, z: 1.6, box: 2.9, wide: 2.2, sign: 0.45, words: 9.5, tall: 0.55, rays: 19, fan: true }, taper: true },
  alida: { draw: steamboat, look: "UW curtis 1264, general build only", long: 35, beam: 5.6, guard: 1.6, name: "ALIDA", free: [1.4, 1.1, 2], high: 2.4, to: 0.9, bow: 0.7, cabin: [0.15, 0.68], up: 2.1, inset: 0.8, pilot: { at: 0.72, long: 2.4, half: 1.3, high: 2.1, lift: -0.2 }, funnel: { at: 0.6, top: 11.5, r: 0.4 }, wheel: { at: 0.46, r: 3, z: 1.4, box: 2.4, wide: 1.7, words: 4.6, tall: 0.5 }, taper: true },
  kirkland: { draw: steamboat, look: "UW transportation 485", long: 29, beam: 5.8, guard: 1.6, name: "KIRKLAND", free: [1.5, 1.3, 2], high: 2.5, from: 0.02, to: 0.72, bow: 0.6, cabin: [0.06, 0.5], up: 2.3, inset: 0.6, eave: 5, pilot: { at: 0.6, long: 2.3, half: 1.35, high: 2.4, lift: -2.1, name: true }, texas: [0.42, 0.56], texasHigh: 1.9, texasHalf: 1.3, funnel: { at: 0.44, top: 13.2, r: 0.42, rake: 0 }, masts: [{ at: 0.7, top: 15, stays: false, lower: 1, r: 0.09 }], doors: [0.6], wheel: { at: 0.2, r: 2.7, z: 1.4, box: 2.6, wide: 1.7, sign: 0.5, words: 5, tall: 0.55, rays: 19 }, taper: true, boats: [] },
  zephyr: { draw: steamboat, look: "UW transportation 754, seen from the bow in 1876", long: 30.5, beam: 6.2, guard: 0.5, name: "ZEPHYR", free: [1, 0.8, 1.9], high: 2.5, from: 0, to: 0.72, bow: 0.8, cabin: [0.06, 0.62], up: 2.2, inset: 0.9, stern: "square", over: 0.1, step: 2.3, pilot: { at: 0.68, long: 2.4, half: 1.35, high: 2.2, name: true }, funnel: { at: 0.6, top: 14, r: 0.42, rake: 0 }, hog: [{ at: 0.36, top: 10, pair: true, to: [0.04, 0.62] }], doors: [0.6], wheel: { stern: true, r: 2.3, z: 1.6, arms: 13 } },
  sternwheeler: { draw: steamboat, look: "UW transportation 848 (Nellie) and 279 (Clara Brown)", long: 31, beam: 6.8, guard: 0.5, name: "", free: [1, 0.8, 2.1], high: 2.6, from: 0, to: 0.7, bow: 0.6, cabin: [0.07, 0.6], up: 2.2, inset: 0.9, stern: "square", over: 0.1, eave: 3.4, lip: 3, braces: [0.24, 0.58], pilot: { at: 0.62, long: 2.4, half: 1.4, high: 2.3 }, funnel: { at: 0.5, top: 13.4, r: 0.45, rake: 0 }, masts: [{ at: 0.74, top: 15, stays: false, lower: 1, r: 0.12, foot: "deck", to: 0.96 }], doors: [0.64], wheel: { stern: true, r: 2.4, z: 1.65, arms: 13 } },
  // UW transportation 556 shows her on the Snohomish: the house of the upper deck almost as wide as the lower one.
  nellie: { draw: steamboat, look: "UW transportation 556 and 848", long: 31, beam: 6.4, guard: 0.5, name: "", draft: 1, free: [1, 0.8, 2], high: 2.4, from: 0, to: 0.72, bow: 0.6, cabin: [0.03, 0.7], up: 2.15, inset: 0.75, stern: "square", over: 0.1, eave: 1.6, lip: 4.6, step: 2.3, sash: 0.7, step2: 1.6, pilot: { at: 0.655, long: 2.5, half: 1.35, high: 2.25 }, funnel: { at: 0.463, top: 13.2, r: 0.45, rake: 0 }, masts: [{ at: 0.8, top: 14, stays: false, lower: 1, r: 0.11, foot: "deck", to: 0.96 }], doors: [0.67, 0.3], wheel: { stern: true, apart: true, r: 2.4, z: 1.65, arms: 13 } },
  fleetwood: { draw: propeller, look: "UW transportation 450", long: 34, beam: 6.4, name: "FLEETWOOD", free: [1.9, 1.7, 3.1], bulwark: 0.5, bands: [["red", 0.1], ["black", 0.34], ["white", 1]], cabins: [[0.03, 0.76, 2.35, 0.55, { rail: 0.93, step: 1.15 }]], braces: [0.2, 0.36, 0.52, 0.68], pilot: { at: 0.645, half: 1.55, high: 2.4, peak: 1.6 }, stack: [0.45, 11.4, 0.5], masts: [{ at: 0.77, top: 15 }], tow: false },
  // No picture of her is known.
  "garden-city": { draw: propeller, look: "build typical of the small passenger boats of the Sound", long: 20, beam: 4.6, draft: 1.2, name: "GARDEN CITY", free: [1.3, 1.1, 2], cabins: [[0.08, 0.76, 2.15, 0.5, { rail: 0.6, step: 1.3 }]], pilot: { at: 0.68, half: 1, high: 2.05 }, stack: [0.42, 8.4, 0.34], masts: [{ at: 0.83, top: 8.6, stays: false }], boat: 0.24, tow: false },
  "lady-of-the-lake": { draw: propeller, look: "her registered measures, build typical", long: 20.9, beam: 4.94, draft: 1.3, name: "LADY OF THE LAKE", free: [1.45, 1.2, 2.2], bulwark: 0.4, bands: [["red", 0.1], ["white", 1]], cabins: [[0.06, 0.8, 2.25, 0.4, { rail: 0.62, step: 1.2 }]], pilot: { at: 0.7, half: 1.15, high: 2.15 }, stack: [0.45, 9.3, 0.38], masts: [{ at: 0.86, top: 9.8, stays: false }], boat: 0.2, tow: false },
  tug: { draw: propeller, look: "Koch and the common build of the harbour", long: 21, beam: 5.2, free: [1.3, 1.2, 2.3], bulwark: 0.6, cabins: [[0.2, 0.66, 2.1, 0.95]], pilot: { at: 0.64, z: 2.2, high: 2.6, half: 1.1 }, stack: [0.47, 8.6, 0.42], masts: [{ at: 0.8, top: 9.5, stays: false }] },
  launch: { draw: propeller, look: "UW warner 135 (Maud on Lake Union)", long: 12.5, beam: 3, free: [0.9, 0.7, 1.3], bulwark: 0.3, bands: [["black", 0.85], ["white", 1]], cabins: [[0.22, 0.72, 1.75, 0.42, { step: 1.1, over: 0.25 }]], pilot: false, stack: [0.44, 4.9, 0.2], tow: false },
  "lake-steamer": { draw: propeller, look: "Koch, build typical", long: 22, beam: 5, free: [1.3, 1.1, 1.9], cabins: [[0.1, 0.72, 2.2, 0.6, { rail: 0.55 }]], pilot: { at: 0.64, half: 1.1, high: 2.1 }, stack: [0.4, 9, 0.36], masts: [{ at: 0.8, top: 9, stays: false }], tow: false },
  passenger: { draw: propeller, look: "Koch, build of the propellers of the Sound", long: 52, beam: 9, free: [3, 2.4, 4.2], bulwark: 0.6, bands: [["red", 0.08], ["walnut", 0.6], ["white", 1]], cabins: [[0.03, 0.78, 2.5, 0.35, { step: 1.8 }]], pilot: { at: 0.74, half: 1.6, high: 2.5 }, stack: [0.52, 15.5, 0.75], masts: [{ at: 0.25, top: 22, aft: true }, { at: 0.7, top: 24, gaff: 5 }], tow: false },
  "steam-schooner": { draw: propeller, look: "Koch, build of the first steam schooners", long: 38, beam: 8.6, free: [2.9, 2, 3.8], bulwark: 0.8, bands: [["red", 0.12], ["white", 1]], cabins: [[0.06, 0.36, 2.4, 0.7]], pilot: { at: 0.3, half: 1.4, high: 2.3 }, stack: [0.18, 11.5, 0.5], masts: [{ at: 0.44, top: 23, aft: true, gaff: 6 }, { at: 0.76, top: 25, gaff: 6 }] },
  ship: { draw: squareRigger, look: "UW seattle 2555, a collier at the bunkers in June 1889", long: 60, beam: 11.4, rig: "sss", tall: 43 },
  bark: { draw: squareRigger, look: "UW seattle 2555, build typical", long: 48, beam: 10, rig: "ssf", tall: 37, free: [4.6, 3.5, 4.8] },
  barkentine: { draw: squareRigger, look: "build typical", long: 44, beam: 9.8, rig: "sff", tall: 35, free: [4.2, 3.2, 4.6] },
  brig: { draw: squareRigger, look: "build typical", long: 33, beam: 8.4, rig: "ss", tall: 29, free: [3.6, 2.8, 3.8] },
  schooner: { draw: schooner, look: "build typical", long: 34, beam: 9, masts: 2, tall: 29 },
  "schooner-3": { draw: schooner, look: "build typical, after UW hester 750", long: 44, beam: 10.2, masts: 3, tall: 34 },
  sloop: { draw: schooner, look: "Koch", long: 9, beam: 3.1, masts: 1, tall: 12.5, sails: true },
  "small-schooner": { draw: schooner, look: "Koch", long: 13, beam: 4, masts: 2, tall: 14.5, sails: true },
  boats: { draw: rowingBoats, long: 0, beam: 0 },
  scow: { draw: scow, long: 22, beam: 7 },
  raft: { draw: raft, look: "UW warner 81", long: 50, beam: 20 },
  "pile-driver": { draw: pileDriver, look: "UW warner 81", long: 13, beam: 6, tall: 14.2 },
};

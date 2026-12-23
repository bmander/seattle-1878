// The Denny School on Battery Street between Fifth and Sixth, architect Stephen J. Meany,
// opened in 1884, the best of the wooden schools of its time.
//
// denny-school-1884: a square house of two floors under a low hipped roof, a pediment on
// each side, a belfry with a dome, and at both ends a stair wing with a porch.
// denny-school: the same with the two wings that John Parkinson added in 1891.
//
// Measured: the plans, off the Sanborn maps of 1888 and 1893. The look of the first state
// follows photographs by Warner (152) and Curtis (1111), that of the second one by Curtis
// (1536) of about 1900. Heights are scaled from them.
import { register } from "./index.js";
import { corners, onto, raised, volume } from "./public-parts.js";

const each = 4.9, eave = 2 * each, trim = "cream", tin = "tinroof/tin", white = "plain/white";
const dress = (kit) => kit.facade({ on: "clapboard", paint: "white", trim, storeys: 2, first: each, window: "schoolpair", every: 4.6, corners: true, belts: true, foot: "basement", lit: 0.1 });

// Caps like small pediments over the windows of the upper floor and curved ones below.
function hoods(kit, a, b, bays, wide) {
  kit.fine(() => {
    const p = onto(kit, a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]), cell = l / bays;
    for (let i = 0; i < bays; i++) for (const k of [0, 1]) {
      const x = (i + 0.5) * cell, y = k * each + 3.55, w = Math.min(wide, cell / 2 - 0.12);
      kit.bar(p, x - w, x + w, y, y + 0.16, 0.24, "plain/" + trim);
      for (const s of [-1, 1]) kit.bar(p, x + s * (w - 0.12) - 0.08, x + s * (w - 0.12) + 0.08, y - 0.4, y, 0.16, "plain/" + trim);
      if (k) for (const s of [-1, 1]) kit.beam(p(x + s * w, y + 0.18, 0.12), p(x, y + 0.6, 0.12), 0.22, 0.14, "plain/" + trim);
      else kit.arch(a, b, { at: x, foot: y - 1, wide: 1.5 * w, high: 1.55, thick: 0.16, out: 0.16, skin: "plain/" + trim, sides: 8, head: 0.7 });
    }
  });
}
// A block with a gable like a temple front, a round window in it.
function temple(kit, rect, ends, options = {}) {
  const { ridge = "in", wall, rise = 2.5, z = eave } = options, zero = { ...wall, every: 0, bays: 0 };
  volume(kit, rect, 0, z, { all: zero, ...ends }, { roof: "gable", ridge, rise, over: 0.9, skin: tin, trim, deep: 0.4 });
  const path = corners(rect);
  for (const i of ridge === "in" ? [0, 2] : [1, 3]) {
    const a = path[i], b = path[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = onto(kit, a, b, z);
    if (options.only !== undefined && !options.only.includes(i)) continue;
    kit.fine(() => {
      kit.bar(p, -0.9, l + 0.9, -0.1, 0.22, 0.85, "plain/" + trim);
      kit.plane(Array.from({ length: 12 }, (_, k) => p(l / 2 + 0.42 * Math.cos((k * Math.PI) / 6), rise * 0.42 + 0.42 * Math.sin((k * Math.PI) / 6), 0.05)), "plain/tan");
    });
  }
}

function heart(kit, wall) {
  const main = [-16, -14, 16.5, 13.5], cross = [-5.6, -16.5, 5.6, 16.3];
  volume(kit, main, 0, eave, { ...wall, bays: 7, every: 0 });
  kit.cornice(corners(main), eave - 0.85, { high: 0.95, out: 0.8, skin: trim, style: "bracket", every: 1.1 });
  kit.hip(main, eave + 0.1, 2.6, { over: 0.85, skin: tin, trim, deck: 0.35 });
  const end = { ...wall, every: 0, bays: 3 };
  temple(kit, cross, { front: { ...end, ground: "door", door: 1 }, back: { ...end, ground: "door", door: 1 } }, { wall });
  const c = corners(main), q = corners(cross);
  c.forEach((a, i) => hoods(kit, a, c[(i + 1) % 4], 7, 1.35));
  for (const i of [0, 2]) hoods(kit, q[i], q[i + 1], 3, 1.35);
  // The belfry: a stepped base, a tall stage with two round-headed openings to each side,
  // a dome of slate with a round window in every face.
  const at = [0.4, -0.2], sq = (h) => corners([at[0] - h, at[1] - h, at[0] + h, at[1] + h]), plain = { ...wall, every: 0, bays: 0, storeys: 1, belts: false, foot: "wall" };
  const z0 = eave + 2, z1 = z0 + 1.9, z2 = z1 + 1.2, z3 = z2 + 6;
  kit.walls(sq(4.1), z1 - z0, plain, { from: z0, foot: -1 });
  kit.cornice(sq(4.1), z1 - 0.7, { high: 0.7, out: 0.5, skin: trim, style: "bracket", every: 0.8 });
  sq(4.4).forEach((a, i) => {
    const k = sq(4.4), m = sq(2.6), j = (i + 1) % 4;
    kit.quad([...a, z1], [...k[j], z1], [...m[j], z2], [...m[i], z2], tin);
  });
  kit.walls(sq(2.4), z3 - z2, plain, { from: z2, foot: -0.4 });
  sq(2.4).forEach((a, i) => {
    const b = sq(2.4)[(i + 1) % 4], p = onto(kit, a, b, z2);
    for (const x of [1.45, 3.35]) {
      kit.plane([p(x - 0.55, 1, 0.03), p(x + 0.55, 1, 0.03), ...Array.from({ length: 7 }, (_, k) => p(x + 0.55 * Math.cos((k * Math.PI) / 6), 3.4 + 0.55 * Math.sin((k * Math.PI) / 6), 0.03))], "plain/black");
      kit.fine(() => {
        kit.arch(a, b, { at: x, foot: z2 + 1, wide: 1.1, high: 2.95, thick: 0.2, out: 0.12, skin: "plain/" + trim, sides: 10 });
        for (let y = 1.15; y < 3.6; y += 0.3) kit.bar(p, x - 0.5, x + 0.5, y, y + 0.1, 0.07, "plain/weathered", { ends: false });
      });
    }
    kit.fine(() => {
      for (const x of [0.25, 2.4, 4.55]) kit.bar(p, x - 0.2, x + 0.2, 0, z3 - z2 - 0.7, 0.14, white);
    });
  });
  kit.cornice(sq(2.4), z3 - 0.8, { high: 0.85, out: 0.75, skin: trim, style: "bracket", every: 0.7 });
  const rows = [[2.75, 0], [2.7, 0.9], [2.4, 1.9], [1.8, 2.8], [1.1, 3.4]];
  for (let k = 1; k < rows.length; k++) sq(rows[k - 1][0]).forEach((a, i) => {
    const [h, y] = rows[k], [, y0] = rows[k - 1], m = sq(h), n = sq(rows[k - 1][0]), j = (i + 1) % 4;
    kit.quad([...a, z3 + y0], [...n[j], z3 + y0], [...m[j], z3 + y], [...m[i], z3 + y], "slateroof/slateroof");
  });
  kit.flat(sq(1.1), z3 + 3.4, tin);
  kit.fine(() => {
    sq(2.75).forEach((a, i) => {
      const b = sq(2.75)[(i + 1) % 4], p = onto(kit, a, b, z3), r = (k, o, skin) => kit.plane(Array.from({ length: 14 }, (_, w) => p(2.75 + k * Math.cos((w * Math.PI) / 7), 1.35 + k * Math.sin((w * Math.PI) / 7), o)), skin);
      r(0.78, 0.12, "plain/" + trim);
      r(0.5, 0.14, "plain/black");
      kit.arch(a, b, { at: 2.75, foot: z3 + 0.5, wide: 1.5, high: 1.65, thick: 0.25, out: 0.2, skin: "plain/" + trim, sides: 10 });
    });
    kit.finial(at, z3 + 3.4, 1.8, "iron");
    for (const [u, v] of sq(1)) kit.finial([u, v], z3 + 3.4, 0.7, "iron");
  });
  for (const v of [-13.7, 13.5]) kit.steps([v < 0 ? 0 : 0, v < 0 ? cross[1] : cross[3]], [0, v < 0 ? -1 : 1], { wide: 2.6, skin: "plank", rails: "white" });
}

register("denny-school-1884", (raw) => raised(raw, 1.8, [0, -19], [[-16, -14], [16.5, -14], [16.5, 13.5], [-16, 13.5]], (kit) => {
  const wall = dress(kit), zero = { ...wall, every: 0, bays: 0 };
  heart(kit, wall);
  for (const s of [-1, 1]) {
    const rect = s < 0 ? [-24, -4.5, -15.9, 5] : [16.4, -4.5, 23.5, 5], side = s < 0 ? "left" : "right", out = s < 0 ? rect[0] : rect[2];
    temple(kit, rect, { [side]: { ...wall, every: 0, bays: 1, ground: "door", door: 0 } }, { ridge: "across", wall, only: [s < 0 ? 3 : 1] });
    hoods(kit, s < 0 ? [out, 5] : [out, -4.5], s < 0 ? [out, -4.5] : [out, 5], 1, 1.5);
    // The porch with paired posts and a balcony on it.
    const r = s < 0 ? [out - 3, -3, out, 3.5] : [out, -3, out + 3, 3.5], far = s < 0 ? r[0] : r[2], high = 3.7;
    kit.solid(...r);
    kit.walls(corners(r), 0.02, zero);
    kit.flat(corners(r), 0.03, "deck/plank");
    kit.box([r[0], r[1], high], [r[2], r[3], high + 0.55], white, { under: true });
    for (const v of [r[1] + 0.25, r[1] + 0.8, r[3] - 0.8, r[3] - 0.25]) kit.post([far - s * 0.25, v], 0, high, 0.26, "white");
    kit.fine(() => {
      kit.cornice(corners(r), high + 0.4, { high: 0.35, out: 0.35, skin: trim, style: "dentil", every: 0.35 });
      const a = s < 0 ? [far + 0.2, r[3]] : [far - 0.2, r[1]], b = s < 0 ? [far + 0.2, r[1]] : [far - 0.2, r[3]];
      kit.rail(a, b, high + 0.75, { skin: "white", pattern: "spindles" });
      for (const v of [r[1] + 0.15, r[3] - 0.15]) kit.rail([out, v], [far, v], high + 0.75, { skin: "white", pattern: "spindles" });
      kit.arch(a, b, { at: 3.25, foot: 0, wide: 3.4, high: high - 0.1, thick: 0.2, out: 0.02, skin: white, sides: 10, head: 0.8 });
    });
    kit.steps([far, 0.25], [s, 0], { wide: 3.4, skin: "plank", rails: "white" });
    kit.chimney([s * 14.5, 6], eave + 0.5, eave + 3.2, { wide: 0.8, deep: 0.8 });
  }
}));

register("denny-school", (raw) => raised(raw, 1.8, [0, -19], [[-38, -14], [39.5, -14], [39.5, 13.5], [-38, 13.5]], (kit) => {
  const wall = dress(kit), low = { ...wall, every: 0, storeys: 1 };
  heart(kit, wall);
  for (const s of [-1, 1]) {
    const w = s < 0 ? [-38, -14, -28, 13.5] : [28.5, -14, 39.5, 13.5], link = s < 0 ? [-28.1, -4.5, -15.9, 5] : [16.4, -4.5, 28.6, 5];
    temple(kit, w, { front: { ...wall, every: 0, bays: 2 }, back: { ...wall, every: 0, bays: 2 }, left: { ...wall, every: 0, bays: 6 }, right: { ...wall, every: 0, bays: 6 } }, { wall, rise: 2.9 });
    const c = corners(w);
    c.forEach((a, i) => hoods(kit, a, c[(i + 1) % 4], i % 2 ? 6 : 2, 1.35));
    kit.cornice(c, eave - 0.8, { high: 0.85, out: 0.7, skin: trim, style: "bracket", every: 1.1 });
    volume(kit, link, 0, eave - 0.8, { front: { ...wall, every: 0, bays: 3, window: "school" }, back: { ...wall, every: 0, bays: 3, window: "school" } }, { roof: "gable", ridge: "across", rise: 1.6, over: 0.5, ends: [0, 0], skin: tin, trim });
    // One-storey porches in the corners.
    for (const [v, k] of [[-7.5, 1], [8, -1]]) {
      const r = k > 0 ? [link[0], v, link[2], -4.5] : [link[0], 5, link[2], v];
      kit.solid(...r);
      kit.walls(corners(r), 0.02, { ...low, bays: 0 });
      kit.flat(corners(r), 0.03, "deck/plank");
      kit.lean(r, 3.5, 4.3, { up: k > 0 ? "back" : "front", over: 0.3, skin: tin, trim });
      for (let i = 0; i < 5; i++) kit.post([r[0] + 0.3 + (i * (r[2] - r[0] - 0.6)) / 4, v + k * 0.2], 0, 3.5, 0.2, "white");
      kit.fine(() => {
        kit.rail([r[0] + 3.1, v + k * 0.2], [r[2] - 3.1, v + k * 0.2], 0, { skin: "white" });
        kit.screen([r[0], v + k * 0.2, 3.1], [r[2], v + k * 0.2, 3.1], 0.4, "spindles", "white");
      });
      const door = s < 0 ? r[0] + 1.6 : r[2] - 1.6;
      kit.steps([door, v], [0, -k], { wide: 2.4, skin: "plank", rails: "white" });
    }
    kit.chimney([s * 33, 4], eave + 1, eave + 5, { wide: 1.6, deep: 1 });
  }
}));

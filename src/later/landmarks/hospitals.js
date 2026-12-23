// Providence Hospital of the Sisters of Charity on Fifth Avenue between Madison and
// Spring, and Grace Hospital on Summit and Union.
//
// providence-hospital-1882: the first new house beside the older one, three floors in an
//   L with a small tower. Plan off the Sanborn map of 1884. Its look is a guess after the
//   later building, of which it became the north half.
// providence-hospital-1887: both wings and the great tower. Plan off the map of 1888.
// providence-hospital: longer wings at the back, map of 1893. The front follows two
//   photographs in the Museum of History and Industry and two shown by Paul Dorpat, one
//   of them from the south with the verandas. The colours follow a tinted lantern slide.
//   The backs are guesses.
//
// grace-hospital: the Episcopal hospital of 1887 as a photograph shows it, with the plan
//   of 1893. grace-tenements: the same with the front wing that the map of 1893 has and the
//   photograph has not. That wing's look is a guess.
import { register } from "./index.js";
import { corners, dormers, onto, raised, volume } from "./public-parts.js";

const first = 4, each = 3.9, eave = first + each, top = eave + 3.7, trim = "tan", roof = "roof/redroof";

function kitOf(kit) {
  const wall = kit.facade({ on: "clapboard", paint: "buff", trim, storeys: 2, first, window: "sash", every: 2.7, corners: true, belts: true, foot: "wall", lit: 0.4 });
  const none = { ...wall, every: 0, bays: 0 };
  const attic = { wide: 1.35, high: 1.75, rise: 0.5, deep: 1.9, z: eave + 0.75, facade: { ...none, on: "plain", paint: "tan", storeys: 1, first: 0, bays: 1, window: "sash", belts: false, corners: false }, skin: roof };
  // Two floors, a third in the mansard, low windows in the basement.
  function range(rect, dress, sides) {
    volume(kit, rect, 0, eave, dress);
    kit.mansard(rect, eave, top - eave, { inset: 1.1, over: 0.55, skin: roof, top: "tinroof/tin", trim });
    const path = corners(rect), low = -kit.ground(0, rect[1] - 1);
    kit.cornice(path, eave - 0.55, { high: 0.6, out: 0.5, skin: trim, style: "bracket", every: 1.35 });
    kit.fine(() => kit.band(path, -0.3, 0.05, 0.12, "plain/" + trim));
    ["front", "right", "back", "left"].forEach((side, i) => {
      if (!sides.includes(side)) return;
      const a = path[i], b = path[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 2.7), list = [], p = onto(kit, a, b);
      for (let k = 0; k < n; k++) list.push(p((k + 0.5) * (l / n), 0, 0.05).slice(0, 2));
      dormers(kit, list, side, attic);
      if (low > 1.2) kit.fine(() => {
        for (let k = 0; k < n; k++) {
          const x = (k + 0.5) * (l / n);
          kit.bar(p, x - 0.55, x + 0.55, -1.55, -0.55, 0.05, "plain/" + trim);
          kit.bar(p, x - 0.42, x + 0.42, -1.45, -0.65, 0.07, "plain/black");
        }
      });
    });
  }
  // A square tower before the front with a steep mansard of its own.
  function dome(u0, u1, v0, v1, grand) {
    const at = [(u0 + u1) / 2, (v0 + v1) / 2], w = u1 - u0, h = w / 2, high = top + (grand ? 5.4 : 1.6), rect = [u0, v0, u1, v1];
    const stage = { ...none, storeys: 1, first: 0 };
    volume(kit, rect, 0, eave, { ...none, bays: 1, window: grand ? "pair" : "pair" });
    volume(kit, rect, eave, high, { ...stage, storeys: grand ? 2 : 1, first: grand ? 3.9 : 0, bays: 1, window: "pair", belts: true });
    const path = corners([at[0] - h, at[1] - h, at[0] + h, at[1] + h]);
    kit.cornice(corners(rect), eave - 0.5, { high: 0.55, out: 0.4, skin: trim, style: "bracket", every: 0.9 });
    kit.cornice(path, high - 0.7, { high: 0.75, out: 0.6, skin: trim, style: "bracket", every: 0.8 });
    kit.flat(corners(rect), high - 0.02, "tinroof/tin");
    // The roof leans in on a curve. Each side has a round window in a wooden frame.
    const rows = grand ? [[h + 0.5, 0], [h - 0.35, 1.3], [h - 0.75, 3.4], [h - 1.25, 5.8], [0.35, 8.4]] : [[h + 0.45, 0], [h - 0.25, 0.9], [h - 0.6, 2.3], [h - 0.75, 3.2]];
    const sq = (k) => corners([at[0] - k, at[1] - k, at[0] + k, at[1] + k]);
    for (let k = 1; k < rows.length; k++) for (let i = 0; i < 4; i++) {
      const p = sq(rows[k - 1][0]), q = sq(rows[k][0]), j = (i + 1) % 4;
      kit.quad([...p[i], high + rows[k - 1][1]], [...p[j], high + rows[k - 1][1]], [...q[j], high + rows[k][1]], [...q[i], high + rows[k][1]], roof);
    }
    const end = rows.at(-1);
    kit.flat(sq(end[0]), high + end[1], "tinroof/tin");
    kit.fine(() => {
      kit.band(sq(end[0]), high + end[1] - 0.1, high + end[1] + 0.25, 0.2, "plain/" + trim);
      const r = grand ? 0.72 : 0.5, y = high + (grand ? 3.2 : 1.5), d = h - (grand ? 0.45 : 0.3);
      sq(d).forEach((a, i) => {
        const b = sq(d)[(i + 1) % 4], p = onto(kit, a, b, y), disc = (k, o, s) => kit.plane(Array.from({ length: 14 }, (_, m) => p(d + k * Math.cos((m * Math.PI) / 7), k * Math.sin((m * Math.PI) / 7), o)), s);
        kit.bar(p, d - r * 1.3, d + r * 1.3, -r * 1.5, r * 0.9, 0.12, "plain/" + trim);
        disc(r * 1.25, 0.2, "plain/" + trim);
        disc(r * 0.85, 0.23, "plain/white");
        for (const g of [0, 1]) kit.beam(p(d - (g ? 0 : r * 0.8), g ? -r * 0.8 : 0, 0.24), p(d + (g ? 0 : r * 0.8), g ? r * 0.8 : 0, 0.24), 0.05, 0.05, "plain/tan", { ends: false });
      });
    });
    if (!grand) return kit.fine(() => sq(end[0]).forEach(([u, v]) => kit.finial([u, v], high + end[1], 0.6, "iron")));
    const z = high + end[1];
    kit.beam([...at, z], [...at, z + 3.2], 0.16, 0.16, "plain/white");
    kit.beam([at[0] - 0.8, at[1], z + 2.2], [at[0] + 0.8, at[1], z + 2.2], 0.16, 0.16, "plain/white");
  }
  // The arched door at the foot of the tower and the stair that comes up from both sides.
  function entrance(u0, u1, v0) {
    const a = [u0, v0], b = [u1, v0], c = (u1 - u0) / 2, m = (u0 + u1) / 2, g = kit.ground(m, v0 - 2);
    kit.solid(m - 1.8, v0 - 2.2, m + 1.8, v0);
    kit.box([m - 1.8, v0 - 2.2, -0.15], [m + 1.8, v0, 0.02], "deck/plank", { under: true });
    kit.walls([[m - 1.8, v0], [m - 1.8, v0 - 2.2], [m + 1.8, v0 - 2.2], [m + 1.8, v0]], 0.02, { ...none, foot: "wall" }, { open: true });
    kit.fine(() => {
      const p = kit.onWall(a, b), q = kit.onWall([m - 1.8, v0 - 2.2], [m + 1.8, v0 - 2.2]);
      kit.bar(p, c - 1.05, c + 1.05, 0, 2.2, 0.04, "plain/black");
      kit.plane(Array.from({ length: 11 }, (_, i) => p(c + 1.05 * Math.cos((i * Math.PI) / 10), 2.2 + 1.05 * Math.sin((i * Math.PI) / 10), 0.04)), "plain/black");
      kit.arch(a, b, { at: c, foot: 0, wide: 2.1, high: 3.25, thick: 0.3, out: 0.16, skin: "plain/" + trim, sides: 14 });
      kit.rail([m - 1.8, v0 - 2.1], [m + 1.8, v0 - 2.1], 0, { skin: "white", pattern: "spindles" });
      if (g < -1.6) {
        kit.bar(q, 1.2, 2.4, g, g + 1.7, 0.03, "plain/black");
        kit.arch([m - 1.8, v0 - 2.2], [m + 1.8, v0 - 2.2], { at: 1.8, foot: g, wide: 1.4, high: Math.min(2.2, -g - 0.2), thick: 0.2, out: 0.07, skin: "plain/" + trim, sides: 10 });
      }
    });
    for (const s of [-1, 1]) kit.steps([m + s * 1.8, v0 - 1.1], [s, 0], { wide: 2, skin: "plank", rails: "white" });
  }
  // Open galleries on three floors along the outer side of a wing.
  function galleries(u0, u1, v0, v1) {
    const out = u1 > u0 && u0 > 0 ? u1 : u0, inner = out === u1 ? u0 : u1, s = out > inner ? 1 : -1, n = Math.round((v1 - v0) / 3.4);
    kit.solid(u0, v0, u1, v1);
    for (const z of [0, first, eave]) {
      kit.box([u0, v0, z - 0.2], [u1, v1, z], "plain/" + trim, { under: true });
      if (z) kit.flat(corners([u0, v0, u1, v1]), z + 0.02, "deck/plank");
    }
    kit.lean([u0, v0, u1, v1], top - 0.6, top + 0.1, { up: s > 0 ? "left" : "right", over: 0.3, skin: "tinroof/tin", trim });
    for (let i = 0; i <= n; i++) kit.post([out - s * 0.15, v0 + 0.15 + ((v1 - v0 - 0.3) * i) / n], Math.min(kit.ground(out, v0), kit.ground(out, v1)) - 0.2, top - 0.6, 0.2, "tan");
    kit.fine(() => {
      for (const z of [0, first, eave]) {
        const a = s > 0 ? [out - 0.15, v0] : [out + 0.15, v1], b = s > 0 ? [out - 0.15, v1] : [out + 0.15, v0];
        kit.rail(a, b, z, { skin: "tan", pattern: "spindles" });
        for (const v of [v0 + 0.1, v1 - 0.1]) kit.rail([u0, v], [u1, v], z, { skin: "tan", pattern: "spindles" });
      }
    });
  }
  return { wall, none, range, dome, entrance, galleries };
}
const chimneys = (kit, list) => list.forEach(([u, v]) => kit.chimney([u, v], top - 0.3, top + 2.8, { wide: 0.9, deep: 0.7 }));

register("providence-hospital-1882", (raw) => raised(raw, 1.9, [-7, -21], [[-25.5, -20], [2, -17], [-17.5, 13], [-25.5, 13], [2, -3]], (kit) => {
  const { wall, range, dome, entrance } = kitOf(kit);
  range([-25.5, -20, -17.5, 13], wall, ["front", "right", "back", "left"]);
  range([-17.5, -17, 2, -3], { all: wall, left: null }, ["front", "right", "back"]);
  dome(-9, -5, -19, -15);
  entrance(-9, -5, -19);
  chimneys(kit, [[-21.5, 4], [-13, -8], [-1, -8]]);
}));

const annex = (kit, wall, rects) => {
  for (const [r, z] of rects) volume(kit, r, 0, z, { ...wall, storeys: 2, first: 3.4 }, { roof: "gable", ridge: r[2] - r[0] > r[3] - r[1] ? "across" : "in", rise: 2.4, trim });
};
register("providence-hospital-1887", (raw) => raised(raw, 1.9, [2, -22], [[-29.5, -19], [34.5, -19.5], [34.5, 10.5], [-29.5, 11]], (kit) => {
  const { wall, range, dome, entrance, galleries } = kitOf(kit);
  range([-29.5, -19, -19, 11], wall, ["front", "right", "back", "left"]);
  range([24, -19.5, 32.4, 10.5], wall, ["front", "right", "back", "left"]);
  range([-19, -17, 24, -0.5], { front: wall, back: wall }, ["front", "back"]);
  dome(-12, -8.3, -19, -15.5);
  dome(11.5, 15.2, -19, -15.5);
  dome(-0.4, 4, -19.8, -14.8, true);
  entrance(-0.4, 4, -19.8);
  galleries(32.4, 34.5, -19.5, 10.5);
  annex(kit, wall, [[[-16, 16, -3.5, 25], 6.6]]);
  chimneys(kit, [[-24, 2], [-14, -6], [-5, -6], [8, -6], [18, -6], [28, 2]]);
}));
register("providence-hospital", (raw) => raised(raw, 1.9, [4, -22], [[-28, -18], [36.5, -19], [36.5, 26.5], [-28, 19.5]], (kit) => {
  const { wall, none, range, dome, entrance, galleries } = kitOf(kit);
  range([-28, -18, -16, 19.5], wall, ["front", "right", "back", "left"]);
  range([24.5, -19, 34.4, 26.5], wall, ["front", "right", "back", "left"]);
  range([-16, -16, 24.5, 1], { front: wall, back: wall }, ["front", "back"]);
  dome(-9.6, -5.8, -18, -14);
  dome(13.4, 17.2, -18, -14);
  dome(1.4, 6, -19, -14, true);
  entrance(1.4, 6, -19);
  galleries(34.4, 36.5, -19, 26.5);
  // The laundry with rooms for the help above it, the boiler house of brick, the stack.
  annex(kit, wall, [[[-13.5, 17, 0, 26], 6.6], [[-11.5, 26, -2, 32], 5.2]]);
  volume(kit, [-11.5, 10.5, -2.5, 17], 0, 4, { ...none, on: "brick", paint: "brick", trim: "sandstone", storeys: 1, first: 0, corners: false, belts: false, foot: "brick", bays: 2, window: "brick" }, { roof: "flat" });
  kit.stack([-5, 13.5], 0, 17, { wide: 1.4 });
  chimneys(kit, [[-22, 4], [-22, 14], [-13, -6], [-3, -6], [10, -6], [20, -6], [30, 4], [30, 18]]);
  kit.steps([30, 26.5], [0, 1], { wide: 2, skin: "plank", rails: "white" });
}));

function grace(kit, wing) {
  const dark = "brown", wall = kit.facade({ on: "clapboard", paint: "white", trim: dark, window: "sash", every: 2.8, corners: true, belts: false, foot: "wall", lit: 0.35 }), none = { ...wall, every: 0, bays: 0 };
  const main = [-6.5, 9, 7.5, 19.5], eave = 7.6, rise = 4.7;
  // The high house, its gable to the street with a cross on the peak.
  volume(kit, main, 0, eave, { all: { ...wall, storeys: 2, first: 3.8 }, front: { ...wall, storeys: 2, first: 3.8, every: 0, bays: 3, attic: 0 } }, { roof: "gable", rise, over: 0.7, trim: dark });
  const top = eave + rise, mid = 0.5;
  kit.beam([mid, 8.6, top - 0.2], [mid, 8.6, top + 2.4], 0.2, 0.2, "plain/white");
  kit.beam([mid - 0.7, 8.6, top + 1.6], [mid + 0.7, 8.6, top + 1.6], 0.2, 0.2, "plain/white");
  const small = (a, b, at, z) => kit.fine(() => {
    const p = kit.onWall(a, b, z);
    kit.bar(p, at - 0.32, at + 0.32, 0, 1, 0.05, "plain/black");
    kit.plane(Array.from({ length: 9 }, (_, i) => p(at + 0.32 * Math.cos((i * Math.PI) / 8), 1 + 0.32 * Math.sin((i * Math.PI) / 8), 0.05)), "plain/black");
    kit.arch(a, b, { at, foot: z, wide: 0.64, high: 1.32, thick: 0.16, out: 0.09, skin: "plain/" + dark, sides: 10 });
  });
  small([main[0], 9], [main[2], 9], 7, eave + 1.2);
  kit.chimney([2.6, 13], eave + 3, top + 1.9);
  kit.chimney([-1.4, 16], eave + 3, top + 1.9);
  // The wards at both sides: one floor, a raised middle with small windows, porches round them.
  for (const [r, end] of [[[-20, 10.8, -6.5, 16.8], -22], [[7.5, 11.5, 18, 17.3], 20]]) {
    const s = end < 0 ? -1 : 1, out = s < 0 ? r[0] : r[2], m = (r[1] + r[3]) / 2, z = 3.6;
    volume(kit, r, 0, z, { all: wall, [s < 0 ? "left" : "right"]: { ...wall, every: 0, bays: 2 }, [s < 0 ? "right" : "left"]: null });
    const nave = [r[0], r[1] + 0.9, r[2], r[3] - 0.9];
    volume(kit, nave, z, z + 1.5, { front: { ...wall, every: 3, window: "slit" }, back: { ...wall, every: 3, window: "slit" }, all: null });
    const a = s < 0 ? [out, r[3]] : [out, r[1]], b = s < 0 ? [out, r[1]] : [out, r[3]];
    kit.wall(a, b, 1.5, none, { from: z, foot: 0, gable: 3.1 });
    kit.gable(r, z + 1.5, 3.1, { along: "u", over: 0.7, ends: s < 0 ? [0.7, 0] : [0, 0.7], trim: dark });
    small(a, b, (r[3] - r[1]) / 2, z + 1);
    kit.chimney([s < 0 ? -9.5 : 10.5, m], z + 3, z + 6.3);
    const front = s < 0 ? 8.9 : 9.4, back = r[3] + 2.4, L = s < 0 ? end : 7.5, R = s < 0 ? -6.5 : end;
    const v = { trim: dark, storeys: 1, eave: 3, rise: 0.7, floor: "deck/plank", foot: "wall" };
    kit.veranda([L, front, R, r[1]], { ...v, open: { front: true, [s < 0 ? "left" : "right"]: true }, steps: null });
    kit.veranda(s < 0 ? [end, r[1], r[0], back] : [r[2], r[1], end, back], { ...v, open: { [s < 0 ? "left" : "right"]: true, back: true }, steps: null });
    kit.veranda(s < 0 ? [r[0], r[3], R, back] : [L, r[3], r[2], back], { ...v, open: { back: true }, steps: null });
    // White boards below the porch, as in the picture.
    kit.walls(corners([L - 0.07, front - 0.07, R + 0.07, back + 0.07]), -0.06, { ...none, foot: "wall" });
    kit.fine(() => {
      const p = [[L, front + 0.02], [R, front + 0.02]], n = Math.round((R - L) / 2.6);
      kit.screen([L, front - 0.05, 0.1], [R, front - 0.05, 0.1], 0.8, "spindles", "white");
      kit.screen([...p[0], 2.5], [...p[1], 2.5], 0.4, "fringe", "white");
      for (let i = 0; i <= n; i++) kit.beam([L + ((R - L) * i) / n, front + 0.1, 2.3], [L + ((R - L) * i) / n, front - 0.35, 2.95], 0.08, 0.14, "plain/white");
    });
  }
  // The porch before the high house and the stair in the corner.
  if (!wing) kit.veranda([-6.5, 6.8, 7.5, 9], { trim: dark, storeys: 1, eave: 3, rise: 0.7, floor: "deck/plank", foot: "wall", open: { front: true, right: true, left: true }, steps: "front" });
  if (!wing) kit.walls(corners([-6.57, 6.73, 7.57, 9]), -0.06, { ...none, foot: "wall" });
  else {
    const w = [-2.3, -5.5, 5.7, 9.2];
    volume(kit, w, 0, 6.8, { all: { ...wall, storeys: 2, first: 3.5 }, back: null }, { roof: "gable", rise: 2.8, over: 0.5, ends: [0.5, 0], trim: dark });
    kit.veranda([5.7, -5.5, 7.7, 9], { trim: dark, storeys: 1, eave: 3, rise: 0.6, floor: "deck/plank", foot: "boards", open: { right: true, front: true }, steps: "front" });
  }
}
const spots = [[-22, 9], [20, 9.4], [20, 19.7], [-22, 19.2]];
register("grace-hospital", (raw) => raised(raw, 2, [4, 5], spots, (kit) => grace(kit, false)));
register("grace-tenements", (raw) => raised(raw, 2, [4, 5], spots, (kit) => grace(kit, true)));

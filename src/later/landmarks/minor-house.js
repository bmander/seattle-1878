// The house of Thomas and Sarah Minor of 1887 on the corner of Minor and Cherry, later that of
// John Collins. The outline and the porches are those of the map of 1893, the west side is read
// off a photograph taken from Minor Avenue, the south end off another. The back, the north side
// and the colours are guesses. Record frame: the front looks west to Minor, u runs south.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { brackets, door, hooded, opening, porch, sides } from "./church-parts.js";

register("minor-house", (kit, record) => {
  const paint = record.paint ?? "sage", trim = record.trim ?? "buff", t = "plain/" + trim, roof = "roof/shingle", tin = "tinroof/tin";
  const first = 4, high = 8;
  const wall = kit.facade({ on: "clapboard", paint, trim, bays: 0, storeys: 2, first, corners: true, foot: "brick" });
  const part = (l, f, r, b, more) => mass({ at: [(l + r) / 2, (f + b) / 2], size: [r - l, b - f], high, storeys: 2, first, roof: "hip", skin: roof, trim, over: 0.7, ...more });
  const M = [-3.55, -0.5, 6.6, 10.7], P = [-1.65, -7.1, 3.6, 2], A = [1, -4.2, 12.6, 1.6], N = [-4.3, -0.5, 1, 4.2];
  kit.body([
    part(...M, { rise: 5.07 * 0.42, deck: 0.5 }), part(...P, { high: 8.55, rise: 2.62 * 0.42, deck: 0.35 }), part(...A, { rise: 2.9 * 0.42, deck: 0.35 }), part(...N, { rise: 2.35 * 0.42 }),
    mass({ at: [1.1, 12.2], size: [4, 3.2], high: 3, roof: "gable", ridge: "in", rise: 1.2, skin: roof, trim, over: 0.3 }),
    mass({ at: [1.25, 16.2], size: [5.2, 5], high: 3, roof: "hip", rise: 1.3, skin: roof, trim, over: 0.3 }),
  ], { dress: () => wall });
  const o = { trim, w: 0.9 }, two = (a, b, x, n, more) => { hooded(kit, a, b, x, n, 0.7, 2.35, { ...o, ...more }); hooded(kit, a, b, x, n, 4.75, 2.05, { ...o, ...more }); };
  const AF = [[3.6, -4.2], [12.6, -4.2]], [, MR, MB, ML] = sides(...M), PL = [[-1.65, -0.5], [-1.65, -7.1]], NF = [[-4.3, -0.5], [-1.65, -0.5]], NL = [[-4.3, 4.2], [-4.3, -0.5]], PR = [[3.6, -7.1], [3.6, -4.2]], AR = [[12.6, -4.2], [12.6, 1.6]], AB = [[12.6, 1.6], [6.6, 1.6]];
  for (const x of [1, 4.4, 7]) hooded(kit, ...AF, x, 1, 4.75, 2.05, o);
  hooded(kit, ...AF, 4.4, 1, 0.5, 2.5, o); hooded(kit, ...AF, 7, 1, 0.5, 2.5, o);
  door(kit, ...AF, { x: 1.35, w: 1.4, h: 2.3, light: 0.5, trim, paint: "brown" });
  two(...PL, 4.6, 1); two(...NF, 1.3, 1); two(...NL, 2.35, 2); two(...AB, 3, 2);
  hooded(kit, ...MR, 5, 2, 4.75, 2.05, o); hooded(kit, ...MR, 9, 1, 4.75, 2.05, o);
  for (const x of [2.2, 8]) two(...MB, x, 1); two([-3.55, 10.7], [-3.55, 4.2], 3.2, 2);
  brackets(kit, [AF, AR, AB, NF, NL, MR, MB, [[-3.55, 10.7], [-3.55, 4.2]]], high, { trim, every: 1.75, out: 0.55, drop: 0.24 });
  brackets(kit, [[[-1.65, -7.1], [3.6, -7.1]], PL, PR], 8.55, { trim, every: 1.75, out: 0.55, drop: 0.24 });
  kit.fine(() => { for (const [a, b] of [AF, PL, PR, NF, NL, MR]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b); kit.bar(p, 0, l, first - 0.1, first + 0.12, 0.08, t); } });

  // The bays of two floors: to Minor with an attic light over it, and to Cherry.
  const bay = (path, eave) => {
    kit.walls(path, eave, wall, { open: true });
    for (let i = 1; i < 4; i++) {
      const [a, b] = [path[i - 1], path[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = i === 2 ? 2 : 1, w = i === 2 ? 0.88 : Math.min(0.85, l - 0.35);
      hooded(kit, a, b, l / 2, n, 0.75, 2.3, { trim, w, hood: false }); hooded(kit, a, b, l / 2, n, 4.8, 2.25, { trim, w, hood: false });
    }
    kit.fine(() => { kit.cornice(path, 3.5, { high: 0.55, out: 0.3, skin: trim, every: 0.5, closed: false }); kit.cornice(path, eave - 1.25, { high: 0.3, out: 0.2, skin: trim, closed: false }); });
    brackets(kit, path.slice(1).map((q, i) => [path[i], q]), eave, { trim, every: 1.6, out: 0.55, drop: 0.1 });
  };
  const front = [[-1, -7.1], [-0.05, -8.2], [2.05, -8.2], [3, -7.1]];
  bay(front, 8.55);
  const wide = [[-1.6, -7.05], [-0.4, -8.95], [2.4, -8.95], [3.6, -7.05]];
  kit.plane([...wide.map((p) => [...p, 8.55])], t); kit.plane([...wide.map((p) => [...p, 8.57])], roof);
  kit.eaves(wide, 8.6, { trim, over: 0.1, deep: 0.22 });
  const attic = [[-1.05, -5.2], [-0.05, -7.5], [2.05, -7.5], [3.05, -5.2], [2.5, -3.6], [-0.5, -3.6]];
  kit.at({ z: 8.75 }, () => {
    kit.walls(attic, 1.3, wall, { foot: -0.5 });
    for (let i = 0; i < 4; i++) { const [a, b] = [attic[i], attic[(i + 1) % 6]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (i < 3) for (const s of [-0.24, 0.24]) opening(kit, a, b, { x: l * (0.5 + s), y: 0.3, w: l * 0.4, h: 0.75, trim, ring: 0.07, bars: [1, 1], lit: 0.2 }); }
    const c = [1, -5.4], r = (k, z) => attic.map(([u, v]) => [c[0] + (u - c[0]) * k, c[1] + (v - c[1]) * k, z]), rings = [r(1.2, 1.3), r(0.85, 1.75), r(0.55, 2)];
    for (let k = 1; k < 3; k++) for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; kit.quad(rings[k - 1][i], rings[k - 1][j], rings[k][j], rings[k][i], roof); }
    kit.plane(rings[2], tin); kit.eaves(rings[0].map((p) => p.slice(0, 2)), 1.3, { trim, over: 0.3, deep: 0.16 });
  });
  bay([[12.6, -3.1], [13.75, -2.6], [13.75, -0.6], [12.6, 0.1]], high);
  kit.plane([[12.6, -3.6, 8.02], [14.4, -2.8, 8.02], [14.4, -0.4, 8.02], [12.6, 0.6, 8.02]], roof);
  kit.quad([14.4, -2.8, 7.95], [12.6, -3.6, 7.95], [12.6, 0.6, 7.95], [14.4, -0.4, 7.95], t);
  // A small gable with a round-headed light on the roof of the arm.
  const face = kit.facade({ on: "plain", paint: trim, trim, bays: 0 });
  for (const [at, turn] of [[[8, -3.8], 0]]) kit.at({ at, z: high + 0.15, turn }, () => {
    kit.wall([-0.6, 0], [0.6, 0], 0.95, face, { gable: 0.85, foot: -0.2 });
    kit.gable([-0.6, 0, 0.6, 2.2], 0.95, 0.85, { along: "v", over: 0.22, ends: [0.25, 0], skin: roof, trim });
    opening(kit, [-0.6, 0], [0.6, 0], { x: 0.6, y: 0.1, w: 0.55, h: 1.05, head: "round", trim, ring: 0.1, bars: [1, 2], sides: 5, lit: 0.1 });
    for (const s of [-1, 1]) kit.quad([s * 0.6, s > 0 ? 0 : 1.8, -0.2], [s * 0.6, s > 0 ? 1.8 : 0, -0.2], [s * 0.6, s > 0 ? 1.8 : 0, 0.95], [s * 0.6, s > 0 ? 0 : 1.8, 0.95], t);
    kit.finial([0, -0.25], 1.8, 0.7, trim);
  });
  // The verandas, with arched boards between square posts.
  const po = { eave: 3.3, rise: 0.25, trim, skin: tin, foot: "lattice", thick: 0.24, over: 0.35, every: 2.9, frieze: null, brackets: false, arches: true };
  porch(kit, [[3.7, -4.3], [3.7, -6.3], [12.7, -6.3], [12.7, -4.3]], [[3.65, -4.22], [3.7, -4.22], [12.6, -4.22], [12.65, -4.22]], { ...po, ways: [[1, 0.16, 2.2]], stairs: trim });
  porch(kit, [[-4, -0.55], [-4, -6.7], [-1.7, -6.7]], [[-1.7, -0.55], [-1.68, -6.6], [-1.68, -6.65]], po);
  porch(kit, [[6.65, 1.65], [8.3, 1.65], [8.3, 6.8], [6.65, 6.8]], [[6.62, 1.65], [6.62, 1.7], [6.62, 6.75], [6.62, 6.8]], { ...po, eave: 3 });
  for (const [q, z] of [[[-1, -3.4], 12.2], [[4.4, -1.4], 12], [[0.2, 7], 11.8], [[5.2, 7], 11.8]]) {
    kit.chimney(q, high, z, { wide: 0.7, deep: 1, skin: "brick/darkbrick" });
    kit.fine(() => { for (const [k, w] of [[1, 0.12], [0.55, 0.22]]) kit.box([q[0] - 0.35 - w, q[1] - 0.5 - w, z - k], [q[0] + 0.35 + w, q[1] + 0.5 + w, z - k + 0.18], "brick/darkbrick", { under: true }); });
  }
});

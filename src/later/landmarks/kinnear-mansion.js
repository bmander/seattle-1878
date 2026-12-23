// The mansion of George and Angeline Kinnear on the south slope of Queen Anne Hill. The outline
// and the porches are those of the map of 1893. All sides but the east are read off two
// photographs, from the garden and from behind. The heights follow from the width of the tower
// in the first. The east side and the colours are guesses. Record frame: the front looks down
// the hill, u runs to the right of someone who faces it.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { cresting, door, hooded, opening, porch, sides } from "./church-parts.js";

register("kinnear-mansion", (kit, record) => {
  const paint = record.paint ?? "cream", trim = record.trim ?? "white", t = "plain/" + trim, roof = "roof/shingle", on = "clapboard/" + paint;
  const first = 3.6, high = 6.8;
  const wall = kit.facade({ on: "clapboard", paint, trim, bays: 0, storeys: 2, first, corners: true, belts: true, foot: "basement" });
  const part = (l, f, r, b, more) => mass({ at: [(l + r) / 2, (f + b) / 2], size: [r - l, b - f], high, storeys: 2, first, roof: "gable", skin: roof, trim, over: 0.55, ...more });
  const back = part(-2, -1, 6, 15.1, { ridge: "in", rise: 4.7 }), left = part(-6, 2.6, 3, 7.9, { ridge: "across", rise: 3.4 }), right = part(4.1, -5.2, 8.4, 5, { ridge: "in", rise: 3.1 }), east = part(3, 0.8, 8.4, 7.8, { ridge: "across", rise: 3.9 });
  const hall = part(-3.4, -3.7, 6, 4, { ridge: "across", rise: 4.2 }), kitchen = part(2.4, 15.1, 8.5, 19.2, { high: 5, storeys: 1, first: 5, ridge: "in", rise: 3 });
  kit.body([back, left, right, east, hall, kitchen], { dress: () => wall });
  const o = { trim, w: 0.85, hood: true }, two = (a, b, x, n, more) => { hooded(kit, a, b, x, n, 0.7, 2.1, { ...o, ...more }); hooded(kit, a, b, x, n, 4.2, 1.8, { ...o, ...more }); };
  const [RF, , , ] = sides(4.1, -5.2, 8.4, 5), LL = [[-6, 7.9], [-6, 2.6]], ER = [[8.4, -5.2], [8.4, 7.8]], BL = [[-2, 15.1], [-2, 7.9]], BB = [[6, 15.1], [-2, 15.1]];
  hooded(kit, ...RF, 2.15, 2, 4.2, 1.8, o); hooded(kit, ...RF, 2.15, 2, 0.6, 2.2, o);
  two(...LL, 2.65, 1, { w: 1 }); two(...LL, 4.3, 1, { w: 0.6 }); two(...ER, 3, 2); two(...ER, 11.2, 2);
  two(...BB, 6, 1); hooded(kit, ...BB, 3.5, 1, 4.2, 1.8, o); hooded(kit, ...BL, 5, 1, 4.2, 1.8, o); hooded(kit, ...BL, 1.6, 1, 4.6, 1.2, { ...o, w: 0.6 }); hooded(kit, [6, 7.8], [6, 15.1], 3.6, 2, 4.2, 1.8, o);
  hooded(kit, [8.5, 19.2], [2.4, 19.2], 3, 1, 0.8, 1.9, o); hooded(kit, [2.4, 19.2], [2.4, 15.1], 2, 1, 0.8, 1.9, o); hooded(kit, [8.5, 15.1], [8.5, 19.2], 2, 1, 0.8, 1.9, o);
  hooded(kit, [-3.4, -3.7], [4.1, -3.7], 5.2, 2, 4.2, 1.8, o);

  // The gables: a half-round or oval light over a panel with a carved fan, boards on the verge.
  const gable = (a, b, z, rise, kind) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b, z), m = l / 2;
    if (kind === "fan") opening(kit, a, b, { x: m, y: z + rise * 0.36, w: 1.3, h: 0.68, head: "round", trim, ring: 0.16, bars: [2, 1], sides: 6, lit: 0.3 });
    else if (kind === "oval") opening(kit, a, b, { x: m, y: z + rise * 0.28, w: 0.55, h: 1.15, head: "round", trim, ring: 0.14, bars: [1, 2], sides: 6, lit: 0.2 });
    else opening(kit, a, b, { x: m, y: z + rise * 0.22, w: 0.75, h: 1.5, trim, ring: 0.13, bars: [1, 2], lit: 0.2 });
    kit.fine(() => {
      kit.bar(p, -0.1, l + 0.1, -0.1, 0.12, 0.2, t);
      if (kind) for (let i = 1; i < 12; i++) { const w = (i * Math.PI) / 12, r = Math.min(m * 0.62, rise * 0.3); kit.beam(p(m + 0.75 * Math.cos(w), 0.16 + 0.1 * Math.sin(w), 0.05), p(m + r * 1.5 * Math.cos(w), 0.16 + r * Math.sin(w), 0.05), 0.07, 0.07, t, { ends: false }); }
      for (const s of [-1, 1]) kit.beam(p(m + s * (m - 0.1), 0.12, 0.42), p(m, rise - 0.12, 0.42), 0.12, 0.2, t, { ends: false });
      kit.beam(p(m - m * 0.3, rise * 0.7, 0.4), p(m + m * 0.3, rise * 0.7, 0.4), 0.1, 0.12, t);
      for (const s of [0.12, l - 0.12]) kit.beam(p(s, -0.85, 0.04), p(s, -0.08, 0.5), 0.12, 0.16, t);
    });
    kit.finial(p(m, 0, 0.45).slice(0, 2), z + rise, 0.7, trim);
  };
  gable(...RF, high, 3.1, "oval"); gable(...LL, high, 3.4, "fan"); gable([8.4, 0.8], [8.4, 7.8], high, 3.9, "fan"); gable(...BB, high, 4.7, null); gable([8.5, 19.2], [2.4, 19.2], 5, 3, null);
  cresting(kit, [[2, 4], [2, 15]], high + 4.7, 0.35, "white"); cresting(kit, [[-5.8, 5.25], [-0.5, 5.25]], high + 3.4, 0.35, "white"); cresting(kit, [[6.25, -5], [6.25, 0.8]], high + 3.1, 0.35, "white"); cresting(kit, [[5.45, 15.2], [5.45, 19.2]], 8, 0.35, "white");
  // Small gables over the side of the back part and beside the tower.
  const small = (at, turn, z, w, rise, tall) => kit.at({ at, z, turn }, () => {
    kit.wall([-w, 0], [w, 0], tall, wall, { gable: rise, foot: -0.4 });
    kit.gable([-w, 0, w, 3], tall, rise, { along: "v", over: 0.25, ends: [0.3, 0], skin: roof, trim });
    for (const s of [-1, 1]) kit.quad([s * w, s > 0 ? 0 : 2.6, -0.4], [s * w, s > 0 ? 2.6 : 0, -0.4], [s * w, s > 0 ? 2.6 : 0, tall], [s * w, s > 0 ? 0 : 2.6, tall], on);
    opening(kit, [-w, 0], [w, 0], { x: w, y: tall > 1 ? 0.15 : 0.5, w: 0.9, h: tall > 1 ? 1.3 : 0.45, trim, ring: 0.12, bars: [1, tall > 1 ? 2 : 1], lit: 0.2 });
    kit.finial([0, -0.25], tall + rise, 0.5, trim);
  });
  small([-2.05, 12.6], 270, high, 1.7, 2.5, 0.02);
  small([2.2, -2.6], 0, high + 1.6, 0.95, 1.2, 1.7);
  kit.fine(() => { kit.box([0.9, -3.9, high + 1.4], [3.5, -2.6, high + 1.55], t, { under: true }); for (const [a, b] of [[[0.9, -2.6], [0.9, -3.85]], [[0.9, -3.85], [3.5, -3.85]], [[3.5, -3.85], [3.5, -2.6]]]) kit.rail(a, b, high + 1.55, { high: 0.7, skin: trim }); });

  // The tower of eight sides under a tall bell and an onion.
  const c = [-2.5, -2.6], R = 2.92, up = 10.8, oct = (r) => Array.from({ length: 8 }, (_, i) => [c[0] + r * Math.cos(((i - 3.5) * Math.PI) / 4 + Math.PI / 8 - Math.PI / 4), c[1] + r * Math.sin(((i - 3.5) * Math.PI) / 4 + Math.PI / 8 - Math.PI / 4)]);
  const o8 = oct(R);
  kit.walls(o8, up, wall);
  for (let i = 0; i < 8; i++) {
    const [a, b] = [o8[i], o8[(i + 1) % 8]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [(a[0] + b[0]) / 2 - c[0], (a[1] + b[1]) / 2 - c[1]];
    hooded(kit, a, b, l / 2, 1, 8.5, 1.6, { ...o, w: i % 2 ? 1 : 1.35, hood: false, lit: 0.15 });
    if (m[1] < 1 && m[0] < 1.5) { hooded(kit, a, b, l / 2, 1, 4.2, 1.7, { ...o, hood: false, w: i % 2 ? 0.95 : 1.4 }); hooded(kit, a, b, l / 2, 1, 0.5, 2.3, { ...o, hood: false, w: i % 2 ? 0.95 : 1.4 }); }
  }
  for (const z of [6.7, 7.9, 10.3]) kit.cornice(o8, z, { high: z > 10 ? 0.5 : 0.25, out: z > 10 ? 0.35 : 0.14, skin: trim });
  const bell = [[R + 0.55, up], [R - 0.35, up + 0.75], [2.05, up + 1.6], [1.6, up + 2.9], [1.25, up + 4.3], [0.95, up + 5.2]];
  kit.lathe(c, bell, { sides: 8, skin: roof });
  kit.eaves(oct(R + 0.55), up, { trim, over: 0.5, deep: 0.2 });
  kit.fine(() => { for (let i = 0; i < 8; i++) for (let k = 1; k < bell.length; k++) { const w = (i * Math.PI) / 4, q = ([r, z]) => [c[0] + (r + 0.03) * Math.cos(w), c[1] + (r + 0.03) * Math.sin(w), z]; kit.beam(q(bell[k - 1]), q(bell[k]), 0.09, 0.09, t, { ends: false }); } });
  kit.lathe(c, [[1.05, up + 5.15], [1.05, up + 5.3], [0.85, up + 5.35], [1.12, up + 5.8], [1.1, up + 6.15], [0.75, up + 6.6], [0.3, up + 6.95], [0.05, up + 7.35]], { sides: 16, skin: "tinroof/tin" });
  kit.finial(c, up + 7.2, 1.1, "tin");

  // The veranda, its gable over the stair, the glass room and the small porches behind.
  const po = { eave: 3.05, rise: 0.75, trim, skin: roof, foot: "lattice", thick: 0.16, over: 0.4, every: 2.2 };
  porch(kit, [[-8.4, 3.5], [-8.4, -4], [-4.3, -8.1], [0, -8.1], [0, -9], [4.1, -9], [4.1, -5.3]], [[-6.05, 3.5], [-5.3, -2.4], [-3.6, -5.3], [-1.4, -5.3], [0.2, -3.75], [4, -3.75], [4.08, -5.2]], { ...po, ways: [[4, 0.5, 2.7]], stairs: "white" });
  kit.gable([0, -9.35, 4.1, -5], 3.25, 1.1, { along: "v", over: 0.3, ends: [0.15, 0], skin: roof, trim });
  kit.plane([[0, -9.3, 3.2], [4.1, -9.3, 3.2], [2.05, -9.3, 4.3]], on);
  door(kit, [-3.4, -3.7], [4.1, -3.7], { x: 5.6, w: 1.4, h: 2.2, light: 0.45, trim, paint: "brown" });
  const g = [[-2, 15], [-5, 15], [-5.8, 14.2], [-5.8, 12.1], [-5, 11.3], [-2, 11.3]];
  kit.walls(g, 2.9, wall, { open: true });
  for (let i = 1; i < 6; i++) { const [a, b] = [g[i - 1], g[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); hooded(kit, a, b, l / 2, l > 2.5 ? 3 : l > 1.5 ? 2 : 1, 0.7, 1.75, { ...o, w: 0.72, hood: false, bars: [2, 3], lit: 0.7 }); kit.plane([[a[0] - 0.3 * (a[0] < -4), a[1], 2.9], [b[0] - 0.3 * (b[0] < -4), b[1], 2.9], [-2.6, 13.15, 4.7]], roof); }
  kit.eaves(g, 2.92, { trim, over: 0.25, deep: 0.16, closed: false });
  porch(kit, [[-2, 11.2], [-4.7, 11.2], [-4.7, 8], [-2, 8]], [[-2, 11.2], [-2.05, 11.1], [-2.05, 8.1], [-2, 8]], { ...po, rise: 0.5 });
  porch(kit, [[6.05, 7.9], [8.4, 7.9], [8.4, 15], [6.05, 15]], [[6.02, 7.9], [6.02, 8], [6.02, 14.9], [6.02, 15]], { ...po, rise: 0.5 });
  for (const [q, z] of [[[0.6, 13.6], 13.4], [[1.2, 6.2], 13.4], [[7, 2.4], 12.6]]) { kit.chimney(q, high, z, { wide: 0.8, deep: 1.1, skin: "brick/brick" }); kit.fine(() => kit.box([q[0] - 0.55, q[1] - 0.7, z - 0.75], [q[0] + 0.55, q[1] + 0.7, z - 0.5], "brick/brick", { under: true })); }
});

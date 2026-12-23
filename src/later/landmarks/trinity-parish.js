// Trinity Parish Church on the northwest corner of Eighth and James as it stood in 1893, two
// years old. The outline, the stone, the wooden posts between nave and aisles and the lack of
// a tower are those of the map of 1893. The tower with the spire that photographs show is not
// on it and came later. The rough stone, the steep roofs and the tracery are read off two
// photographs with that tower, on the guess that the walls are the same. The heights are
// guesses from the widths. Record frame: the front looks east to Eighth, u runs north.
import { register } from "./index.js";
import { buttress, cross, door, opening, rose } from "./church-parts.js";

register("trinity-parish", (kit, record) => {
  const stone = "ashlar/" + (record.paint ?? "granite"), trim = record.trim ?? "sandstone", cut = "ashlar/" + trim, roof = "slateroof/slateroof";
  const wall = kit.facade({ on: "ashlar", paint: record.paint ?? "granite", trim, bays: 0, foot: "stone" });
  const f = -16, b = 11, aisle = 4.4, inner = 6.7, clear = 8.2, ridge = 14.4, n = 4.3, w = 8;
  const light = (a, d, x, y, wide, high, bars = [2, 4], lit = 0.4) => opening(kit, a, d, { x, y, w: wide, h: high, head: "pointed", trim, ring: 0.26, bars, sides: 6, lit });

  // The front: the gable of the nave between the ends of the aisles, with a low porch.
  const A = [-n, f], B = [n, f], p = kit.onWall(A, B);
  kit.wall(A, B, clear, wall, { gable: ridge - clear + 0.35 });
  for (const [a, d, up] of [[[-w, f], A, 1], [B, [w, f], -1]]) {
    const q = kit.onWall(a, d), l = w - n;
    kit.wall(a, d, aisle, wall);
    kit.plane([q(0, aisle, 0), q(l, aisle, 0), up > 0 ? q(l, inner + 0.3, 0) : q(0, inner + 0.3, 0)], stone);
    light(a, d, l / 2, 1.3, 0.9, 2.6);
    kit.fine(() => kit.beam(q(up > 0 ? -0.2 : l + 0.2, aisle, 0), q(up > 0 ? l : 0, inner + 0.35, 0), 0.5, 0.22, cut));
  }
  light(A, B, 2.6, 4.3, 1.15, 4); light(A, B, 6, 4.3, 1.15, 4); light(A, B, 4.3, 4.3, 1.35, 5);
  rose(kit, A, B, { x: 4.3, y: 11, r: 0.75, ring: 0.26, petals: 6, trim, lit: 0.3, sides: 16 });
  kit.fine(() => { for (const s of [-1, 1]) kit.beam(p(4.3 + s * 4.6, clear - 0.4, 0), p(4.3, ridge + 0.4, 0), 0.6, 0.24, cut); });
  cross(kit, [0, f], ridge + 0.4, 1.5, trim);
  for (const x of [0, 8.6]) buttress(kit, A, B, x, 0.75, [[2.6, 0.95], [5.8, 0.6]], stone, cut);
  const g = [-1.9, f - 2.4], h = [1.9, f - 2.4];
  kit.wall(g, h, 2.9, wall, { gable: 2.3 }); kit.wall(h, [1.9, f], 2.9, wall); kit.wall([-1.9, f], g, 2.9, wall);
  kit.gable([-1.9, f - 2.4, 1.9, f], 2.9, 2.3, { along: "v", over: 0.15, ends: [0.15, 0], skin: roof, trim });
  door(kit, g, h, { x: 1.9, w: 1.8, h: 2.1, light: 1.5, head: "pointed", paint: "brown", trim, ring: 0.3 });
  kit.steps([0, f - 2.4], [0, -1], { wide: 2.6, top: 0, skin: "granite" });
  kit.solid(-1.9, f - 2.4, 1.9, f);

  // Aisles, the walls above them and the roofs. The west end has five sides.
  for (const s of [-1, 1]) {
    const lo = s > 0 ? [[w, f], [w, b]] : [[-w, b], [-w, f]], hi = s > 0 ? [[n, f], [n, b]] : [[-n, b], [-n, f]];
    kit.wall(...lo, aisle, wall);
    kit.wall(...hi, clear - inner + 0.4, wall, { from: inner - 0.4, foot: 0 });
    const e = [s * (w + 0.35), s * n], z = aisle - 0.2, q = [[e[0], f - 0.1, z], [e[0], b, z], [e[1], b, inner], [e[1], f - 0.1, inner]];
    kit.plane(s > 0 ? q : [q[1], q[0], q[3], q[2]], roof);
    for (let i = 0; i < 8; i++) {
      const v = f + 2 + i * 3.3, x = s > 0 ? v - f : b - v;
      if (v > 1 && v < 9) continue;
      light(...lo, x, 1.2, 1, 2.6);
      buttress(kit, ...lo, x + 1.65, 0.6, [[1.5, 0.75], [3.2, 0.45]], stone, cut);
      kit.fine(() => opening(kit, ...hi, { x, y: inner + 0.2, w: 1.1, h: 0.95, trim, ring: 0.12, bars: [3, 1], lit: 0.3 }));
    }
  }
  kit.gable([-n, f, n, b], clear, ridge - clear, { along: "v", over: 0.35, ends: [0, 0], skin: roof, trim });
  const apse = [[w, b], [4.6, 15.6], [2.2, 16.6], [-2.2, 16.6], [-4.6, 15.6], [-w, b]], low = [[n, b], [2.6, 13.2], [1.2, 13.8], [-1.2, 13.8], [-2.6, 13.2], [-n, b]];
  kit.walls(apse, aisle, wall, { open: true });
  kit.walls(low, clear - inner + 0.4, wall, { open: true, from: inner - 0.4, foot: 0 });
  for (let i = 1; i < 6; i++) {
    const [a, d, k, j] = [apse[i - 1], apse[i], low[i], low[i - 1]], l = Math.hypot(d[0] - a[0], d[1] - a[1]);
    kit.plane([[...a, aisle], [...d, aisle], [...k, inner], [...j, inner]], roof);
    kit.plane([[...j, clear], [...k, clear], [0, b, ridge]], roof);
    if (i !== 2 && i !== 4) for (const x of l > 5 ? [l * 0.3, l * 0.7] : [l / 2]) light(a, d, x, 1.2, 1, 2.6);
  }
  // The choir room to the north and the vestry to the south, with their own gables.
  for (const [u0, u1, v0, v1, z, rise, y] of [[w - 0.2, 14, 1.8, 10.8, 4.6, 5, 1.3], [-11.5, -w + 0.2, 3, 8, 3.6, 3, 1]]) {
    const s = u0 > 0 ? 1 : -1, out = s > 0 ? [[u1, v0], [u1, v1]] : [[u0, v1], [u0, v0]], l = v1 - v0;
    kit.wall(...out, z, wall, { gable: rise });
    kit.wall([u0, v0], [u1, v0], z, wall); kit.wall([u1, v1], [u0, v1], z, wall);
    kit.gable([s > 0 ? n : u0, v0, s > 0 ? u1 : -n, v1], z, rise, { along: "u", over: 0.3, ends: s > 0 ? [0, 0.1] : [0.1, 0], skin: roof, trim });
    kit.fine(() => { const q = kit.onWall(...out); for (const k of [-1, 1]) kit.beam(q(l / 2 + k * (l / 2 + 0.2), z - 0.2, 0.05), q(l / 2, z + rise + 0.15, 0.05), 0.4, 0.22, cut); });
    if (s > 0) { light(...out, l / 2, 2, 2.4, 4.9, [4, 6]); for (const x of [l / 2 - 1.2, l / 2, l / 2 + 1.2]) opening(kit, ...out, { x, y: -1.6, w: 0.7, h: 1.1, trim, ring: 0.16, bars: [1, 2], lit: 0.4 }); }
    else light(...out, l / 2, 1.2, 1.4, 2.9);
    light([u0, v0], [u1, v0], (u1 - u0) / 2, y, 0.9, 2.2);
    light([u1, v1], [u0, v1], (u1 - u0) / 2, y, 0.9, 2.2);
  }
  kit.chimney([6.4, 9.4], 3, 12.2, { wide: 0.8, deep: 0.8, skin: stone });
});

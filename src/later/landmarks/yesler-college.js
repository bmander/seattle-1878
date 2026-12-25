// The school of the Sisters of the Holy Names on Second north of Seneca, "Yesler's
// College" on the map of 1884 and a boarding house on that of 1888.
//
// Measured: the walls, the eaves, the ridge, the belfry and the windows of the north side,
// from the lines of sight of photographs CO, CP, CU, CI, CK, CF and Z together. Nearly all
// marks agree within 2 pixels. The gallery along the street lies between the 2.3 m of the
// maps and the 3.2 m of the photographs. Its white boards upstairs are in CO. The parts of
// the belfry, the brackets, the hoods and the chimneys follow a photograph of July 1889
// that looks up from the corner of Seneca. The front behind the gallery and the back are
// guesses. The trim was pale in 1886 and dark in 1889, here it is between the two.
//
// It faces east, u runs north and v into the lot to the west.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { brackets, cresting, door, opening, sides } from "./church-parts.js";

const roof = "roof/shingle";

register("yesler-college", (kit, record) => {
  const trim = record.trim ?? "grey", t = "plain/" + trim, white = "clapboard/white";
  const w = 5.42, d = 7.625, deep = 2.7, high = record.wall ?? 8.5, rise = record.rise ?? 1.93, over = 0.49, M = [-w, -d, w, d];
  const wall = kit.facade({ on: "clapboard", paint: "white", trim, storeys: 2, first: 4, bays: 0, corners: true, foot: "boards" });
  kit.body([
    mass({ at: [0, 0], size: [2 * w, 2 * d], high, storeys: 2, first: 4, roof: "none" }),
    mass({ at: [-2.4, d + 1.75], size: [2, 3.5], high: 2.4, roof: "lean", up: "front", rise: 0.6, over: 0.2, skin: roof, trim }),
  ], { dress: () => wall });

  // One hip over the house and the gallery. Its ridge stops 3.2 m from the middle.
  const f = -d - deep, [l, s, r, b] = [-w - over, f - over, w + over, d + over], low = high - (rise * over) / w, top = high + rise, A = [0, -2.95, top], B = [0, 3.16, top];
  const at = (u, v) => high + rise * (1 - Math.abs(u) / w);
  kit.plane([[r, s, low], [r, b, low], B, A], roof);
  kit.plane([[l, b, low], [l, s, low], A, B], roof);
  kit.plane([[l, s, low], [r, s, low], A], roof);
  kit.plane([[r, b, low], [l, b, low], B], roof);
  kit.plane([[l, b, low - 0.02], [r, b, low - 0.02], [r, s, low - 0.02], [l, s, low - 0.02]], t);
  kit.eaves([[l, s], [r, s], [r, b], [l, b]], low, { trim, deep: 0.2, over: 0 });

  const [F, R, K, L] = sides(...M), o = { trim, w: 0.85, h: 2.15, bars: [2, 2], ring: 0.16, hood: 0.12 };
  // Five windows on each floor of the north side, and the pipe between the second and third.
  for (const m of [5.6, 3.1, -0.8, -3.3, -5.75]) for (const y of [1, 4.9]) {
    opening(kit, ...R, { ...o, x: d - m, y });
    opening(kit, ...L, { ...o, x: d + m, y });
  }
  kit.fine(() => kit.bar(kit.onWall(...R), d - 0.45, d - 0.35, -1.8, high - 0.4, 0.09, t));
  // Low windows of the basement.
  for (const m of [3.1, -0.8, -3.3]) opening(kit, ...R, { x: d - m, y: -1.35, w: 0.8, h: 0.75, trim, bars: [2, 1], sill: false });
  for (const x of [2.6, 8.2]) for (const y of [1, 4.9]) opening(kit, ...K, { ...o, x, y });
  // The front: a door between windows below, and a door to the gallery above.
  for (const x of [1.9, w * 2 - 1.9]) for (const y of [0.75, 4.7]) opening(kit, ...F, { ...o, x, y });
  for (const y of [0.05, 4.05]) door(kit, ...F, { x: w, y, w: 1.5, h: 2.3, light: 0.5, trim, paint: "brown" });
  // The frieze with its paired brackets under the eave.
  kit.fine(() => { for (const [a, e] of [R, K, L]) kit.bar(kit.onWall(a, e), 0, Math.hypot(e[0] - a[0], e[1] - a[1]), high - 1.3, high - 0.75, 0.05, t); });
  brackets(kit, [R, K, L], high, { trim, every: 2.54, out: 0.42, drop: 0.24, tall: 0.55 });

  // The gallery of two floors.
  const front = f + 0.12, posts = [-w + 0.1, -1.85, 1.85, w - 0.1];
  kit.solid(-w, f, w, -d);
  for (const z of [0, 4]) {
    kit.box([-w, f, z - 0.24], [w, -d, z - 0.02], t, { under: true, top: false });
    kit.quad([-w, f, z - 0.02], [w, f, z - 0.02], [w, -d, z - 0.02], [-w, -d, z - 0.02], "deck/plank");
  }
  const skirt = kit.facade({ on: "boards", paint: "white", trim, bays: 0, foot: "boards" });
  for (const [a, e] of [[[w, f], [w, -d]], [[-w, f], [w, f]], [[-w, -d], [-w, f]]]) kit.wall(a, e, -0.02, skirt, { from: 0, foot: Math.min(-0.3, kit.ground(...a), kit.ground(...e)) - 0.25 });
  for (const u of posts) kit.post([u, front], 0, low - 0.1, 0.17, t);
  kit.beam([-w, front, low - 0.2], [w, front, low - 0.2], 0.18, 0.26, t);
  for (const u of [-w + 0.1, w - 0.1]) kit.beam([u, front, low - 0.2], [u, -d, low - 0.2], 0.18, 0.26, t);
  // The boards that close its north end upstairs.
  kit.plane([[w - 0.02, f + 1.2, 4.6], [w - 0.02, -d, 4.6], [w - 0.02, -d, 7.5], [w - 0.02, f + 1.2, 7.5]], "boards/white");
  kit.plane([[w - 0.06, -d, 4.6], [w - 0.06, f + 1.2, 4.6], [w - 0.06, f + 1.2, 7.5], [w - 0.06, -d, 7.5]], "boards/white");
  kit.fine(() => {
    for (const z of [0, 4]) {
      for (let i = 1; i < 4; i++) if (z || i !== 2) kit.rail([posts[i - 1], front], [posts[i], front], z, { high: 0.95, skin: trim });
      kit.rail([w - 0.1, front], [w - 0.1, -d], z, { high: 0.95, skin: trim });
      kit.rail([-w + 0.1, front], [-w + 0.1, -d], z, { high: 0.95, skin: trim });
      for (const u of posts) for (const q of [-1, 1]) if (Math.abs(u + q * 0.4) < w) kit.beam([u, front, (z ? low : 3.76) - 0.85], [u + q * 0.62, front, (z ? low : 3.76) - 0.28], 0.08, 0.1, t, { ends: false });
    }
  });
  kit.steps([0, f], [0, -1], { wide: 2.2, top: 0, skin: "deck/plank" });

  // The belfry: a base with an opening in each side, a shaft with louvres under pointed
  // heads, and a bell-curved cap of shingles with an iron cresting round its deck.
  const box = (h, z0, z1, skin) => { for (const [a, e] of sides(-h, -h, h, h)) kit.quad([...a, z0], [...e, z0], [...e, z1], [...a, z1], skin, 2 * h, z1 - z0); };
  const ring = (h) => [[-h, -h], [h, -h], [h, h], [-h, h]];
  const base = [9.4, 11], shaft = 13.45, crown = [13.8, 15.5];
  box(1.4, base[0], base[1], white);
  kit.cornice(ring(1.4), base[1] - 0.16, { high: 0.2, out: 0.24, skin: t, style: "plain" });
  kit.plane(ring(1.6).map((p) => [...p, base[1] + 0.05]), "tinroof/tin");
  box(1.13, base[1], shaft + 0.2, white);
  for (const [a, e] of sides(-1.13, -1.13, 1.13, 1.13)) {
    const p = kit.onWall(a, e), n = 9, x = 1.13;
    opening(kit, a, e, { x, y: base[1] + 0.22, w: 0.95, h: 1.95, head: "pointed", ring: 0.17, trim, bars: [0, 0], lit: 0, sill: true });
    kit.fine(() => {
      for (const c of [0.1, 2.16]) kit.bar(p, c - 0.1, c + 0.1, base[1] + 0.05, shaft + 0.2, 0.05, t);
      for (let i = 0; i < n; i++) kit.bar(p, x - 0.45, x + 0.45, base[1] + 0.32 + i * 0.145, base[1] + 0.39 + i * 0.145, 0.055, "plain/weathered", { ends: false });
      kit.bar(p, 0, 2.26, shaft - 0.12, shaft + 0.02, 0.07, t);
      for (const c of [0.14, 0.42, 1.84, 2.12]) kit.beam(p(c, shaft - 0.12, 0.05), p(c, crown[0] - 0.1, 0.34), 0.08, 0.13, t, { ends: false });
    });
  }
  for (const [a, e] of sides(-1.4, -1.4, 1.4, 1.4)) opening(kit, a, e, { x: 1.4, y: base[1] - 0.92, w: 0.6, h: 0.66, trim, bars: [0, 0], lit: 0, sill: false });
  const caps = [[1.56, crown[0]], [1.33, crown[0] + 0.32], [1.05, crown[0] + 0.95], [0.78, crown[1]]];
  kit.box([-1.56, -1.56, crown[0] - 0.12], [1.56, 1.56, crown[0]], t, { under: true, top: false });
  for (let i = 1; i < caps.length; i++) {
    const [p, q] = [ring(caps[i - 1][0]), ring(caps[i][0])];
    for (let j = 0; j < 4; j++) { const k = (j + 1) % 4; kit.plane([[...p[j], caps[i - 1][1]], [...p[k], caps[i - 1][1]], [...q[k], caps[i][1]], [...q[j], caps[i][1]]], roof); }
  }
  kit.plane(ring(0.78).map((p) => [...p, crown[1]]), "tinroof/tin");
  kit.eaves(ring(0.82), crown[1] + 0.06, { trim, deep: 0.12, over: 0 });
  cresting(kit, ring(0.76), crown[1], 0.72, "iron", true);
  for (const p of ring(0.76)) kit.finial(p, crown[1], 0.95, trim);

  // Chimneys of brick with corbelled caps: beside the belfry on the south, to the street,
  // and at the west end.
  for (const [u, v, z] of [[-1.9, -1.7, 11.5], [0.4, -6.4, 10.6], [1.3, 6.9, 10.9]]) {
    kit.chimney([u, v], at(u, v) - 0.9, z, { wide: 0.55, deep: 0.55, skin: "brick/brick" });
    kit.fine(() => { for (const [y, g] of [[z - 0.42, 0.07], [z - 0.24, 0.14]]) kit.box([u - 0.28 - g, v - 0.28 - g, y], [u + 0.28 + g, v + 0.28 + g, y + 0.18], "brick/brick", { under: true }); });
  }
});

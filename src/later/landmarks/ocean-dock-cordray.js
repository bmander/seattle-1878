// cps-cordray: Cordray's Theatre at Third and Madison, two halls side by side.
//
// CW of 1890 looks over the Haller Block at the roof of the west hall: a plain gable that runs back
// from Madison Street, its west eave and its ridge measured there. The six windows on Third, the round
// gable over the front and the open cupola on the corner are in Koch's view and on the map of 1893.
// The east hall is guessed to have the same roof, lower.
import { register } from "./index.js";

register("cps-cordray", (kit, record) => {
  const [wide, deep] = record.size, w = wide / 2, d = deep / 2, m = w - 16.8, high = record.wall ?? 6.2, rise = record.rise ?? 6.3, paint = record.paint ?? "barn";
  const f = kit.facade({ on: "boards", paint, trim: "white", bays: 0, storeys: 1, first: high, window: "none", foot: "boards", lit: 0 });
  const side = kit.facade({ on: "boards", paint, trim: "white", bays: 6, storeys: 1, first: high, window: "sash", foot: "boards", lit: 0.3 });
  const shop = kit.facade({ on: "boards", paint, trim: "white", bays: 6, storeys: 1, first: high, window: "sash", ground: "shop", foot: "boards", lit: 0.5 });
  const a = [-w, -d], b = [m, -d], c = [m, d], e = [-w, d], g = [w, -d], h = [w, d];
  // The west hall.
  kit.wall(e, a, high, side);
  kit.wall(c, e, high, f, { gable: rise });
  kit.wall(b, c, high, f);
  kit.gable([-w, -d + 0.2, m, d], high, rise, { along: "v", over: 0.35, skin: "roof/shingle", trim: "white" });
  // Its front, with a round gable that hides the roof.
  const half = (m + w) / 2, round = [];
  for (let i = 0; i <= 14; i++) { const t = (Math.PI * i) / 14; round.push([half + half * 0.72 * Math.cos(t), high + 1 + (rise + 0.1) * Math.sin(t)]); }
  kit.wall(a, b, high + 1, shop, { top: [[m + w, high + 1], ...round, [0, high + 1]] });
  kit.fine(() => {
    const p = kit.onWall(a, b);
    for (let i = 1; i < round.length; i++) kit.beam(p(round[i - 1][0], round[i - 1][1], 0.1), p(round[i][0], round[i][1], 0.1), 0.35, 0.3, "plain/white");
  });
  // The east hall stands higher up the hill of Madison Street.
  const step = 5.4, low = high + 3.2, up = 2.6, o = { from: step, foot: -step };
  kit.wall(b, g, low + 1.2 - step, { ...shop, bays: 5 }, o);
  kit.wall(g, h, low - step, { ...side, bays: 5 }, o);
  kit.wall(h, c, low - step, f, { ...o, gable: up });
  kit.wall(c, b, low - step, f, o);
  kit.gable([m, -d + 0.2, w, d], low, up, { along: "v", over: 0.3, skin: "roof/shingle", trim: "white" });
  kit.cornice([b, g], low + 1, { high: 0.4, out: 0.35, skin: "white", style: "plain", closed: false });
  // The open cupola on the corner.
  const at = [-w + 1.8, -d + 1.8];
  kit.box([at[0] - 1.8, at[1] - 1.8, high - 1], [at[0] + 1.8, at[1] + 1.8, high + 2.6], "boards/" + paint);
  kit.pyramid(at, 4.2, high + 5.4, 2.6);
  kit.fine(() => { for (const s of [-1.6, 1.6]) for (const t of [-1.6, 1.6]) kit.post([at[0] + s, at[1] + t], high + 2.6, high + 5.4, 0.25, "plain/white"); });
});

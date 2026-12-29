// The lumber in the yard of Newell's mill, as it lay when photograph EK was taken, about 1902.
//
// newell-piles, newell-slabs, newell-front, newell-rack: data/south-seattle-mill.json has every board,
// written by seattle/fits/fit_south_seattle_mill.py from marks in the photograph. Its head says what is measured
// and what is a guess. In short: the place, the length, the height and the lie of each pile are measured, and so
// are the loose timbers before the camera. How the boards lie inside a pile is a guess, and so is every slab and chip.
//
// The frame of the file is that of the mill: x east along it, y north, z up from Seventh Avenue. The records
// are turned to it, so u is x and v is y less the place of the record.
import { register } from "./index.js";
import lumber from "../../../data/south-seattle-mill.json" with { type: "json" };

const YARD = -0.64;
const { tones } = lumber;
const RING = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

// A board as [x, y, z, x, y, z, wide, thick] in centimetres, its roll in degrees and its tone. Its underside is left out.
function board(kit, [x0, y0, z0, x1, y1, z1, wide, thick, roll, tone], cx, cy) {
  const p = [x0 / 100 - cx, y0 / 100 - cy, z0 / 100], q = [x1 / 100 - cx, y1 / 100 - cy, z1 / 100];
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1, flat = Math.hypot(d[0], d[1]);
  const e = d.map((k) => k / l), s = flat > 0.01 ? [d[1] / flat, -d[0] / flat, 0] : [1, 0, 0];
  const u = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]];
  const a = (roll * Math.PI) / 180, c = Math.cos(a), t = Math.sin(a), w = wide / 200, h = thick / 200;
  const side = s.map((k, i) => (k * c - u[i] * t) * w), up = u.map((k, i) => (k * c + s[i] * t) * h);
  const at = (o, i) => o.map((k, j) => k + side[j] * RING[i][0] + up[j] * RING[i][1]);
  const skin = (thick < 5 && l < 1 ? "plain/" : "timber/") + tones[tone];
  for (let i = 1; i < 4; i++) { const j = (i + 1) % 4; kit.quad(at(p, i), at(p, j), at(q, j), at(q, i), skin); }
  for (const o of [p, q]) kit.quad(at(o, 0), at(o, 1), at(o, 2), at(o, 3), skin);
}

function lay(kit, cx, cy, parts) {
  for (const part of parts) {
    const { solid, cover, mound, boards } = lumber[part];
    // From afar a pile is one block, a little smaller than its boards.
    for (const q of solid) {
      const m = [0, 2, 4, 6].map((i) => [q[i] - cx, q[i + 1] - cy]), mid = [0, 1].map((i) => m.reduce((k, p) => k + p[i] / 4, 0));
      const ring = m.map((p) => p.map((k, i) => mid[i] + (k - mid[i]) * 0.94)), top = YARD + q[8] - 0.07, skin = "timber/tan";
      ring.forEach((p, i) => { const n = ring[(i + 1) % 4]; kit.quad([...p, YARD], [...n, YARD], [...n, top], [...p, top], skin); });
      kit.quad(...ring.map((p) => [...p, top]), skin);
      const u = ring.map(([k]) => k), v = ring.map(([, k]) => k);
      kit.solid(Math.min(...u), Math.min(...v), Math.max(...u), Math.max(...v));
    }
    for (const q of cover) kit.quad(...[0, 3, 6, 9].map((i) => [q[i] - cx, q[i + 1] - cy, Math.max(q[i + 2], YARD + 0.04)]), "timber/pile");
    // The body of a heap under its slabs.
    for (const [x, y, c, s, deep, side, high] of mound) {
      const at = (i, k) => { const t = (Math.PI * i) / 6, a = Math.cos(t) * k * deep, b = Math.sin(t) * k * side; return [x - cx + a * c - b * s, y - cy + a * s + b * c, YARD - 0.05 + high * (1 - k * k) * 0.93]; };
      for (let i = 0; i < 12; i++) for (const [k, l] of [[1, 0.75], [0.75, 0.45], [0.45, 0]]) kit.quad(at(i, k), at(i + 1, k), at(i + 1, l), at(i, l), "timber/plank");
      kit.solid(x - cx - side, y - cy - side, x - cx + side, y - cy + side);
    }
    kit.fine(() => { for (const b of boards) board(kit, b, cx, cy); });
  }
}

register("newell-piles", (kit) => lay(kit, 60, -25, ["piles"]));
register("newell-slabs", (kit) => lay(kit, 45, -10, ["slabs", "slides"]));
register("newell-front", (kit) => {
  lay(kit, 72, -30, ["front"]);
  // The wheels of the hand truck. The nearer one is plain in EK, the other is a guess.
  const wheel = ([x, y]) => kit.at({ at: [x - 72, y + 30], z: YARD + 0.34 }, () => {
    const n = 14, r = 0.34, at = (i, k, o) => [o, k * r * Math.cos((2 * Math.PI * i) / n), k * r * Math.sin((2 * Math.PI * i) / n)];
    for (let i = 0; i < n; i++) {
      for (const o of [-0.04, 0.04]) kit.quad(at(i, 0.82, o), at(i + 1, 0.82, o), at(i + 1, 1, o), at(i, 1, o), "plain/iron");
      kit.quad(at(i, 1, -0.04), at(i + 1, 1, -0.04), at(i + 1, 1, 0.04), at(i, 1, 0.04), "plain/iron");
      if (i % 2 === 0) kit.beam([0, 0, 0], at(i, 0.85, 0), 0.04, 0.04, "timber/pile", { ends: false });
    }
  });
  kit.fine(() => { for (const at of lumber.wheels) wheel(at); });
});
register("newell-rack", (kit) => {
  lay(kit, 67, 5, ["street"]);
  // The road worn into the yard, with the ruts of the wheels.
  for (const [, ...strip] of lumber.road) {
    const p = strip.map(([x, y]) => [x - 67, y - 5, YARD + 0.05]), n = p.length / 2;
    for (let i = 1; i < n; i++) kit.quad(p[i - 1], p[n + i - 1], p[n + i], p[i], "tarroof/plank");
  }
});

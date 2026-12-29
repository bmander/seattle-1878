// The wharves south of Mill Street about 1876, from photograph HS.
//
// HS looks along the wharf south of Yesler's from a high place behind Commercial Street.
// The wagon shed at its right edge, the awning before the Talbot coal yard and the two sheds
// on Yesler's wharf are on no map. Their places, heights and openings are read off HS with its
// camera, on the level of the decks. Their far sides are guesses.
import { register } from "./index.js";
import { gap, hall, onDeck } from "./works-parts.js";

const old = "timber/weathered", pile = "timber/pile";
const boards = (kit, on, paint) => kit.facade({ on, paint, trim: paint, bays: 0, foot: "boards", corners: false, lit: 0 });

// A dark shed of clapboards with a loose roof of boards on posts along its south side, wagon wheels under it and a fence.
register("wagon-shed", (kit, record, plan) => {
  const { w, d } = plan.q, high = record.wall ?? 3.6, f = -d / 2;
  onDeck(kit);
  hall(kit, { size: [w, d], high, rise: record.rise ?? 1.8, along: "u", facade: boards(kit, "clapboard", "brown"), skin: "roof/shingle", trim: "weathered", over: 0.25 });
  // The awning hangs from the eave and falls to the south, over the eastern two thirds of the wall.
  const l = -w / 2 + 3.6, r = w / 2 - 0.1, drop = 1.55, out = 2.75, roof = [[l, f - out, high - drop], [r, f - out, high - drop], [r, f, high - 0.05], [l, f, high - 0.05]];
  kit.plane(roof, "boards/tan");
  kit.plane(roof.map(([u, v, z]) => [u, v, z - 0.08]).reverse(), "boards/brown");
  for (const u of [l + 0.35, r - 0.4]) kit.beam([u, f - out + 0.2, 0], [u, f - out + 0.2, high - drop], 0.2, 0.2, old, { ends: false });
  kit.fine(() => {
    for (const u of [l + 0.35, r - 0.4]) kit.beam([u, f - out + 0.2, high - drop - 0.9], [u - 0.7, f - out + 0.2, high - drop - 0.05], 0.12, 0.12, old, { ends: false });
    kit.beam([r - 0.4, f - out + 0.2, high - drop - 0.05], [r - 0.4, f, high - drop - 0.05], 0.16, 0.16, "plain/tan");
    // Two wheels of a wagon.
    for (const u of [r - 3.4, r - 1.7]) {
      const at = (a, k) => [u + Math.cos(a) * k, f - 0.7, 0.72 + Math.sin(a) * k], n = 14;
      for (let i = 0; i < n; i++) kit.beam(at((i / n) * 2 * Math.PI, 0.68), at(((i + 1) / n) * 2 * Math.PI, 0.68), 0.06, 0.07, old, { ends: false });
      for (let i = 0; i < 6; i++) kit.beam(at((i / 6) * Math.PI, -0.68), at((i / 6) * Math.PI, 0.68), 0.04, 0.05, old, { ends: false });
    }
    // The ladder on the roof.
    const rung = (t, s) => [l + 0.4 + s, f - 0.1 + t * (d / 2), high + 0.12 + t * (record.rise ?? 1.8)];
    for (const s of [0, 0.45]) kit.beam(rung(0.02, s), rung(0.98, s), 0.07, 0.07, "plain/tan", { ends: false });
    for (let t = 0.05; t < 0.98; t += 0.07) kit.beam(rung(t, 0), rung(t, 0.45), 0.05, 0.05, "plain/tan", { ends: false });
  });
  // The fence of upright boards that goes on from the corner to the edge of the wharf.
  const p = kit.onWall([-w / 2 - 3.1, f - 4.1], [-w / 2 + 0.3, f], 0), long = Math.hypot(3.4, 4.1);
  kit.bar(p, 0, long, 0, 2.05, 0.08, "boards/weathered");
});

// A roof of loose boards on posts, open on all sides, from the coal yard along the edge of the wharf,
// and the letters on the ridge of the yard.
register("talbot-awning", (kit, record, plan) => {
  const { w, d } = plan.q, high = record.wall ?? 3.6, low = high - 1.35, l = -w / 2, r = w / 2, f = -d / 2, b = d / 2;
  onDeck(kit);
  const roof = [[l, f, low], [r, f, low], [r, b, high], [l, b, high]];
  kit.plane(roof, "boards/tan");
  kit.plane(roof.map(([u, v, z]) => [u, v, z - 0.08]).reverse(), "boards/brown");
  for (let u = l + 0.3; u < r; u += (w - 0.6) / 4 - 0.001) {
    kit.beam([u, f + 0.2, 0], [u, f + 0.2, low], 0.16, 0.16, old, { ends: false });
    kit.beam([u, b - 0.2, 0], [u, b - 0.2, high - 0.08], 0.16, 0.16, old, { ends: false });
  }
  kit.fine(() => {
    for (const z of [0.5, 1.0, 1.5]) kit.beam([r - 4, b - 0.2, z], [r, b - 0.2, z], 0.05, 0.16, old);
    kit.beam([r - 3.8, b - 0.3, 2.6], [r, b - 0.3, 0.1], 0.08, 0.14, "plain/tan");
  });
  // The ridge of the yard runs north and south, west of here. HS reads the letters from the shore.
  const [u, v0, v1, z] = [-14, 0.5, 6.1, 7.95];
  kit.beam([u, v0, z], [u, v1, z], 0.05, 0.08, "plain/tan");
  kit.letters("TALBOT COAL YARD", [u, v0], [u, v1], z + 0.06, 0.55, { ink: "black", board: "white", out: 0.03 });
});

// Two sheds on Yesler's wharf. The first has its long side to the slip, the second a gable with a hatch and a sliding door.
const slipShed = (kit, record, plan, along) => {
  onDeck(kit);
  const it = hall(kit, { size: [plan.q.w, plan.q.d], high: record.wall ?? 3.6, rise: record.rise ?? 1.8, along, facade: boards(kit, "clapboard", "weathered"), skin: "roof/weathered", trim: "weathered", over: 0.25 });
  return it.path;
};
register("yesler-slip-shed", (kit, record, plan) => {
  const [a, b] = slipShed(kit, record, plan, "u"), p = kit.onWall(a, b);
  gap(kit, a, b, 7.6, { wide: 2.2, high: 2.3 });
  kit.quad(p(3.2, 1.85, 0.04), p(4.9, 1.85, 0.04), p(4.9, 2.3, 0.04), p(3.2, 2.3, 0.04), "plain/black");
});
register("yesler-hatch-shed", (kit, record, plan) => {
  const [a, b] = slipShed(kit, record, plan, "v"), p = kit.onWall(a, b), m = plan.q.w / 2, high = record.wall ?? 3.6;
  gap(kit, a, b, 2.9, { wide: 1.6, high: 2 });
  kit.bar(p, 3.8, 5.0, 0, 2.05, 0.08, "boards/white");
  kit.quad(p(m - 0.25, high + 0.85, 0.04), p(m + 0.3, high + 0.85, 0.04), p(m + 0.3, high + 1.75, 0.04), p(m - 0.25, high + 1.75, 0.04), "plain/black");
});

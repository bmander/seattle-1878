// 1114 to 1116 and 1123 Marion Street, east of Boren, as DR shows their west sides from the
// water tower. The sharper scan of that plate gives eaves, ridges, dormers and windows to about
// 0.3 m. The plan is that of the Sanborn map of 1893, moved 2 to 3 m to the north, where the
// picture has them. Guessed: the north, south and east sides and the colours.
// docs/research/water-tower.md
//
// Metres of the scene and elevations, as in water-tower-james.js.
import { register } from "./index.js";
import { house } from "./below-the-school.js";
import { door, opening, porch } from "./church-parts.js";

const long = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const pane = ({ kit, P, Z, trim }, a, b, sill, head, w, { x = long(a, b) / 2, ...more } = {}) =>
  opening(kit, P(...a), P(...b), { x, y: Z(sill), w, h: head - sill, trim, bars: [2, 2], lit: 0.2, ring: 0.12, ...more });
const board = ({ kit, P, Z }, a, b, low, high, skin, out = 0.05) => kit.fine(() => kit.bar(kit.onWall(P(...a), P(...b)), 0, long(a, b), Z(low), Z(high), out, skin, { ends: false }));

// 1114 to 1116 Marion: a wide hipped roof with a flat top, and white walls with dark uprights
// between the windows. A dormer of three lights sits in the west slope, a tall chimney beside it.
register("tower-marion-1114", house((t) => {
  const { kit, P, Z, trim, plain, guess, part, stack } = t, M = [718.4, -308.8, 734, -293];
  kit.body([
    part(...M, 49.5, 57.1, { roof: "hip", deck: 0.41, storeys: 2, over: 0.5 }),
    part(719.4, -302.9, 724.5, -298.3, 51.35, 51.75, { roof: "lean", up: "right", storeys: 1, over: 0.25 }),
    part(734, -303.4, 734.9, -298.6, 49.2, 49.8, { roof: "lean", up: "left", storeys: 2, over: 0.25 }),
  ], { dress: (s) => (s.side === "left" || s.mass?.storeys === 1 ? plain : guess(s.mass?.storeys ?? 2, s.long ?? 6, 2.7)) });
  const W = [[718.4, -293], [718.4, -308.8]], y = (v) => -293 - v, dark = "plain/" + trim;
  for (const v of [-294.4, -298.7, -300.2, -302.9, -307.7]) pane(t, ...W, 47.4, 48.9, 0.8, { x: y(v) });
  for (const v of [-296.3, -298.2, -300.4, -302, -304.6, -307.8]) pane(t, ...W, 44.7, 46.1, 0.85, { x: y(v) });
  // The dark uprights and the pale band between the floors.
  kit.fine(() => { const p = kit.onWall(P(...W[0]), P(...W[1])); for (const v of [0.08, 3.1, 4.6, 8.7, 10.6, 13.7, 15.7]) kit.bar(p, v - 0.09, v + 0.09, Z(46.95), Z(49.35), 0.06, dark); });
  board(t, ...W, 46.45, 46.95, "plain/white", 0.09);
  const D = [[719.4, -298.3], [719.4, -302.9]];
  for (const x of [0.75, 2.3, 3.85]) pane(t, ...D, 50.45, 51.2, 0.65, { x, bars: [2, 1], ring: 0.1 });
  const S = [[718.4, -308.8], [734, -308.8]];
  porch(kit, [P(722.6, -308.8), P(722.6, -311.9), P(725.9, -311.9), P(725.9, -308.8)], [P(722.7, -308.8), P(722.8, -308.8), P(725.7, -308.8), P(725.8, -308.8)], { deck: Z(44.4), eave: 2.6, rise: 0.6, trim, every: 3, over: 0.3, foot: "boards", ways: [[1, 0.5, 1.3]] });
  door(kit, P(...S[0]), P(...S[1]), { x: 5.8, y: Z(44.45), w: 1, h: 2.1, light: 0.35, trim, paint: "maroon" });
  stack(721, -307.4, 50, 54.6, { wide: 0.8, deep: 0.8 });
  stack(723.9, -297.3, 53.5, 55, { wide: 0.6, deep: 0.6 });
  stack(728, -304.2, 53.5, 55.2, { wide: 0.6, deep: 0.6 });
}));

// 1123 Marion: white, with a broad gable to the west, a hipped roof behind it, and a porch that
// goes round the north west corner behind a wall of white boards.
register("tower-marion-1123", house((t) => {
  const { kit, P, Z, trim, plain, guess, part, stack } = t, floor = 45.9;
  kit.body([
    part(737.5, -358.8, 751.8, -349.4, 52.3, 57.6, { roof: "hip", storeys: 2, over: 0.5 }),
    part(737.1, -358.8, 744, -353, 52.3, 55.2, { roof: "gable", ridge: "across", storeys: 2, over: 0.5 }),
    part(740.7, -353, 750.3, -346.3, 52.3, 54.9, { roof: "gable", ridge: "in", storeys: 2, over: 0.5 }),
  ], { dress: (s) => (s.side === "left" ? plain : guess(2, s.long ?? 6, 3)) });
  const W = [[737.1, -353], [737.1, -358.8]], R = [[740.7, -346.3], [740.7, -353]], at = (v, a) => a[0][1] - v;
  // Two small lights and a larger one above, a door to the porch and a small light below.
  for (const v of [-354.1, -355.35]) pane(t, ...W, 50.65, 51.25, 0.75, { x: at(v, W), bars: [1, 1] });
  pane(t, ...W, 50, 51.85, 1, { x: at(-357.6, W) });
  pane(t, ...W, 46.4, 48.4, 0.9, { x: at(-354.4, W) });
  pane(t, ...W, 47.7, 48.4, 0.8, { x: at(-357, W), bars: [1, 1] });
  for (const v of [-354.7, -357.1]) pane(t, ...W, 53, 53.75, 0.75, { x: at(v, W), bars: [2, 1], ring: 0.1 });
  board(t, ...W, 49.05, 49.25, "plain/" + trim); board(t, ...W, 52.05, 52.25, "plain/" + trim);
  pane(t, ...R, 50, 51.5, 0.9, { x: at(-347.8, R) });
  pane(t, ...R, 46.6, 48.3, 1, { x: 2 }); pane(t, ...R, 46.6, 48.3, 1, { x: 4.6 });
  const O = [P(738.6, -353), P(738.6, -344.7), P(752.4, -344.7), P(752.4, -351.5)], I = [P(740.7, -353), P(740.7, -346.3), P(750.3, -346.3), P(750.3, -351.5)];
  porch(kit, O, I, { deck: Z(floor), eave: 2.6, rise: 1, trim, every: 2.4, over: 0.4, frieze: false, foot: "boards", ways: [[1, 0.45, 1.8]] });
  // The boards that close the porch up to the height of a sill.
  kit.fine(() => kit.bar(kit.onWall(O[0], O[1]), 0, 8.3, Z(45), Z(46.8), 0.06, "clapboard/white"));
  // The round tower on the north east corner, which the map gives three floors. No top of it shows in
  // DR over the roof, so it stays low.
  kit.turret({ at: P(750.3, -347), wide: 2.4, sides: 12, high: Z(52.6), facade: guess(2, 2, 3), roof: "none", trim });
  kit.spire(P(750.3, -347), 1.3, Z(52.6), 2.2, { sides: 12, over: 0.25, bell: 0, trim, finial: 0.4 });
  door(kit, P(740.7, -346.3), P(750.3, -346.3), { x: 4.4, y: Z(floor), w: 1.05, h: 2.2, light: 0.35, trim, paint: "maroon" });
  stack(745.5, -354.5, 57, 58.3, { wide: 0.7, deep: 0.7 });
}));

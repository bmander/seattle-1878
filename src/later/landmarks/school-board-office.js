// The office of the superintendent of schools beside the brick Central School, of brick, one
// floor, off the map of 1893 and a picture by La Roche. The schools themselves are in
// central-school-1883.js and central-school.js.
import { register } from "./index.js";
import { corners, raised, volume } from "./public-parts.js";

register("school-board-office", (raw) => raised(raw, 1.3, [-12, 0], [[-11.5, -4], [11.8, -4], [11.8, 4], [-11.5, 4]], (kit) => {
  // The door is in the gable at the west end, as in the picture by La Roche.
  const trim = "sandstone", rect = [-9.6, -4, 11.8, 4], eave = 4.4, light = "plain/sandstone";
  const wall = kit.facade({ on: "brick", paint: "brick", trim, window: "lintel", every: 3.6, foot: "stone", lit: 0.35 });
  volume(kit, rect, 0, eave, wall, { roof: "hip", rise: 3.6, over: 0.6, skin: "tinroof/tin", trim, deck: 0.1 });
  kit.band(corners(rect), 0.55, 0.75, 0.08, light);
  kit.cornice(corners(rect), eave - 0.6, { high: 0.6, out: 0.35, skin: "brick", style: "corbel", every: 0.5 });
  const g = [-11.5, -2.6, -8.6, 2.6];
  volume(kit, g, 0, eave + 0.2, { all: { ...wall, every: 0, bays: 0 }, right: null }, { roof: "gable", ridge: "across", rise: 2.6, over: 0.1, ends: [0.1, 0], skin: "tinroof/tin", trim });
  const a = [g[0], g[3]], b = [g[0], g[1]];
  kit.fine(() => {
    const p = kit.onWall(a, b);
    kit.bar(p, 1.7, 3.5, 0, 2.5, 0.03, "plain/brown");
    kit.arch(a, b, { at: 2.6, foot: 0, wide: 1.9, high: 3.5, thick: 0.45, out: 0.16, skin: light, sides: 14 });
    kit.letters("SUPT. OF SCHOOLS", a, b, 3.95, 0.36, { ink: "sandstone", out: 0.05 });
    for (const x of [0.2, 5]) kit.turret({ at: p(x, 0, 0).slice(0, 2), wide: 0.5, sides: 8, from: eave - 1.4, high: 3, facade: { ...wall, bays: 0, every: 0 }, roof: "cone", rise: 0.9, trim, skin: light, over: 0.08, finial: 0.4, foot: 0 });
  });
  kit.chimney([1.5, 0], eave + 2.4, eave + 5.6, { wide: 1.2, deep: 0.8, skin: "brick/brick" });
  kit.steps([g[0], 0], [-1, 0], { wide: 2.4, skin: trim, solid: true });
}));

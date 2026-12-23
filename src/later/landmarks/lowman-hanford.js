// The shop of the stationers Lowman and Hanford at 616 First Avenue, beside the Tremont
// Building, with the four storeys it had before three were added in 1898 and 1899. The
// front is from one photograph that looks almost straight at it.
import { register } from "./index.js";
import { Front, rear, ringOf, roofOver, shop, wins } from "./street-front.js";

register("lowman-hanford", (kit, record, plan) => {
  const ring = ringOf(plan.q), [a, b, c, e] = ring, EAVE = 17.3, TOP = 18.7;
  const BUFF = "brick/buff", TRIM = "plain/sandstone";
  const f = new Front(kit, a, b, { levels: [0, 5.5, 9.4, 13.1, EAVE], skin: BUFF, stone: "ashlar/buff", foot: "ashlar/granite", high: TOP });
  const four = { w: 1.32, pitch: 2, ledge: false };
  f.bays([[1, [shop({ w: f.l - 0.9, h: 4.5, wood: "bottle", door: 0.5 }), wins(4, { ...four, h: 2.45, sill: 0.8, lintel: true }), wins(4, { ...four, h: 2.4, sill: 0.75, lintel: true }), wins(4, { ...four, h: 3.1, sill: 0.35, head: 2, ring: 0.32, ringSkin: BUFF, label: true, labelSkin: TRIM })]]]);
  kit.fine(() => {
    f.course(4.55, 5.35, 0.18, "plain/bottle");
    f.course(5.35, 5.55, 0.32, "plain/bottle");
    kit.letters("LOWMAN & HANFORD", f.at(0.4), f.at(f.l - 0.4), 4.92, 0.4, { ink: "gold", board: "bottle", out: 0.21 });
    kit.letters("STATIONERY AND PRINTING CO.", f.at(1.2), f.at(f.l - 1.2), 4.62, 0.26, { ink: "gold", board: "bottle", out: 0.21 });
    f.course(9.3, 9.5, 0.14, TRIM);
    f.row(0.05, f.l - 0.05, 9.12, 0.1, 0.1, TRIM, { every: 0.22 });
    f.course(12.95, 13.1, 0.1, TRIM);
    f.course(15.6, 15.78, 0.1, TRIM);
    f.course(17.1, 17.3, 0.14, TRIM);
    // Piers from the third floor to the arches.
    for (let k = 0; k <= 4; k++) f.bar(f.l / 2 + (k - 2) * 2 - 0.24, f.l / 2 + (k - 2) * 2 + 0.24, 9.5, 15.6, 0.1, BUFF, { under: false });
  });
  f.rect(0, f.l, EAVE, TOP, BUFF);
  kit.cornice([a, b], TOP - 0.85, { high: 0.85, out: 0.45, skin: TRIM, style: "dentil", closed: false });
  kit.wall(e, a, TOP - 0.5, kit.facade({ on: "brick", paint: "brick", foot: "stone" }), { top: [[plan.q.d, TOP - 0.1], [0, TOP - 0.1]] });
  kit.fine(() => {
    kit.letters("LOWMAN & HANFORD", [e[0], e[1] - 3], [a[0], a[1] + 2], 11.6, 1.4, { ink: "white", board: "brick", font: 1, out: 0.05 });
    kit.letters("STATIONERY & PRINTING CO.", [e[0], e[1] - 3], [a[0], a[1] + 2], 9.7, 1.2, { ink: "white", board: "brick", font: 1, out: 0.05 });
  });
  kit.wall(b, c, TOP - 0.1, kit.facade({ on: "brick", paint: "brick", foot: "stone" }));
  rear(kit, c, e, TOP - 0.5, { storeys: 4, first: 5.5, cap: 0.4 });
  roofOver(kit, ring, TOP - 0.7, { parapet: 0.6, lights: [[0, 2, 2.6, 6]], huts: [[1.5, 11, 3, 3]], chimneys: [[-plan.q.w / 2 + 0.6, 8]] });
});

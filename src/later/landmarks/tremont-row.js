// Two narrower neighbours of the Pioneer Building on First Avenue: the Tremont Building at
// 612 and 614, by Elmer Fisher, 1890, later the Howard, and the shop of the stationers
// Lowman and Hanford at 616, with the four storeys it had before three were added in 1898
// and 1899. Both fronts from one photograph that looks almost straight at them.
import { register } from "./index.js";
import { Front, blank, entry, rear, ringOf, roofOver, shop, wins } from "./street-front.js";

register("tremont-building", (kit, record, plan) => {
  const ring = ringOf(plan.q), [a, b, c, e] = ring, EAVE = 13.7, TOP = 16;
  const BRICK = "brick/brick", STONE = "plain/sandstone", ROCK = "rustic/sandstone", RED = "plain/terracotta";
  const f = new Front(kit, a, b, { levels: [0, 5.75, 9.75, EAVE], skin: BRICK, stone: "ashlar/sandstone", foot: ROCK, high: TOP });
  const second = wins(1, { w: 2.95, h: 2.75, sill: 0.4, across: 3, posts: 3, ledge: false }), third = wins(1, { w: 2.95, h: 3.15, sill: 0.35, across: 3, posts: 3, head: 2, ring: 0.26, ringSkin: BRICK, label: true, labelSkin: RED, ledge: false });
  const pier = [0.9, [blank(ROCK), blank(), blank()]];
  f.bays([[1.1, pier[1]], [3.1, [{ ...entry({ w: 1.5, h: 3.1, head: 0, skin: ROCK, back: 0.6 }) }, second, third]], [0.95, pier[1]], [3.1, [entry({ w: 2.75, h: 4.75, skin: ROCK, back: 1.8, ring: 0.5, ringSkin: "ashlar/sandstone", ringOut: 0.14, inside: STONE }), second, third]], [0.95, pier[1]], [3.1, [shop({ w: 3.05, h: 4.6, wood: "bottle", skin: ROCK }), second, third]], [1.1, pier[1]]]);
  // A window over the side door of the stairs.
  f.glass((f.x[1] + f.x[2]) / 2, 3.45, 1.9, 1.75, { out: 0.03, across: 2, up: 1 });
  kit.fine(() => {
    f.course(5.45, 5.75, 0.26, STONE);
    f.course(9.05, 9.2, 0.1, RED);
    f.course(9.45, 9.65, 0.16, STONE);
    f.row(0.05, f.l - 0.05, 9.25, 0.12, 0.1, RED, { every: 0.26 });
    f.course(13.35, 13.5, 0.1, RED);
    for (const i of [0, 2, 4, 6]) {
      f.bar(f.x[i] + 0.08, f.x[i + 1] - 0.08, 5.75, 9.05, 0.1, BRICK, { under: false });
      f.bar(f.x[i], f.x[i + 1], 11.3, 11.62, 0.12, RED);
      f.bar(f.x[i] + 0.02, f.x[i + 1] - 0.02, 0, 5.4, 0.14, ROCK, { under: false });
    }
    // Small panes in the heads of the great windows.
    for (const i of [1, 3, 5]) {
      const h = (f.x[i] + f.x[i + 1]) / 2;
      f.bar(h - 1.46, h + 1.46, 11.72, 11.84, -0.1, "plain/brown", { ends: false });
      for (let k = -3; k < 4; k++) kit.beam(f.p(h + k * 0.38, 11.8, -0.21), f.p(h + k * 0.38, 11.8 + Math.sqrt(Math.max(0, 1.47 ** 2 - (k * 0.38) ** 2)) - 0.05, -0.21), 0.035, 0.035, "plain/brown", { ends: false });
      for (const y of [12.2, 12.6, 13]) {
        const r = Math.sqrt(Math.max(0, 1.47 ** 2 - (y - 11.78) ** 2)) - 0.04;
        kit.beam(f.p(h - r, y, -0.21), f.p(h + r, y, -0.21), 0.035, 0.035, "plain/brown", { ends: false });
      }
    }
    const [q, r] = [f.at(f.l / 2, 0.02), f.at(f.l / 2, 1)];
    kit.steps(q, [r[0] - q[0], r[1] - q[1]], { wide: 2.8, top: 0, skin: "ashlar/sandstone" });
    f.awning(f.x[5], f.x[6], 3.7, 1.9);
  });
  f.rect(0, f.l, EAVE, TOP, BRICK);
  kit.cornice([a, b], 13.85, { high: 0.75, out: 0.42, skin: RED, style: "corbel", closed: false });
  // The parapet is pierced by rows of square holes on both sides of the panel with the name.
  kit.fine(() => {
    f.bar(0, f.l, TOP - 0.2, TOP + 0.05, 0.1, STONE);
    for (const [x0, x1] of [[0.9, 4.6], [f.l - 4.6, f.l - 0.9]]) for (let k = 0; k < 8; k++) for (const y of [14.85, 15.15, 15.45]) if ((k + Math.round(y * 3.4)) % 2 === 0) f.bar(x0 + (k * (x1 - x0)) / 8 + 0.06, x0 + ((k + 1) * (x1 - x0)) / 8 - 0.06, y, y + 0.22, 0.02, "plain/black");
    for (const x of [0, f.l - 0.75]) f.bar(x, x + 0.75, 14.6, TOP + 0.2, 0.14, BRICK);
    f.bar(f.l / 2 - 2.1, f.l / 2 + 2.1, 14.72, TOP - 0.2, 0.1, STONE);
    kit.letters("TREMONT", f.at(f.l / 2 - 1.8), f.at(f.l / 2 + 1.8), 14.95, 0.62, { ink: "black", out: 0.12 });
  });
  for (const [p, q] of [[b, c], [e, a]]) kit.wall(p, q, EAVE + 0.6, kit.facade({ on: "brick", paint: "brick", foot: "stone" }));
  rear(kit, c, e, EAVE + 0.2, { storeys: 3, first: 5.7, cap: 0.4 });
  roofOver(kit, ring, EAVE + 0.1, { parapet: 0.5, lights: [[-1, 0, 3, 12]], chimneys: [[-plan.q.w / 2 + 0.6, 6, 1.6], [plan.q.w / 2 - 0.6, 9, 1.6]] });
});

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

// The Tremont Building at 612 and 614 First Avenue, north of the Pioneer Building, by Elmer
// Fisher, 1890, later the Howard. The front from a photograph of about 1900 that looks almost
// straight at it. Its neighbour, the shop of Lowman and Hanford, is in business-first-east.js.
import { register } from "./index.js";
import { Front, blank, entry, rear, ringOf, roofOver, shop, wins } from "./street-front.js";

register("tremont-612", (kit, record, plan) => {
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
    kit.steps(q, [r[0] - q[0], r[1] - q[1]], { wide: 2.8, top: 0, skin: "sandstone", solid: true });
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

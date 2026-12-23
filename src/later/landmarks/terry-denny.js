// The Terry-Denny Building, 109 to 115 First Avenue South, by Saunders and Houghton, 1889 to
// 1891, soon the Northern Hotel. Measured on a photograph of about 1900 that looks straight
// at the front, scaled by the 30.4 m of the lot and the 72 feet given on the map of 1893.
import { register } from "./index.js";
import { Front, ball, blank, entry, rear, ringOf, roofOver, shop, wins } from "./street-front.js";

const BRICK = "brick/brick", WHITE = "plain/white", ROCK = "rustic/granite", RED = "plain/terracotta";

register("terry-denny", (kit, record, plan) => {
  const ring = ringOf(plan.q), [a, b, c, e] = ring, EAVE = 21, TOP = 22.7;
  const f = new Front(kit, a, b, { levels: [0, 5.35, 9.75, 13.95, 17.6, EAVE], skin: BRICK, stone: "ashlar/white", foot: ROCK, high: TOP });
  const three = (w, pitch) => [1, 2, 3].map(() => wins(3, { w, pitch, h: 2.75, sill: 0.45, ledge: false }));
  const round = wins(4, { w: 0.82, h: 2.15, sill: 0.5, head: 2, ring: 0.2, label: true, labelSkin: WHITE, ringSkin: BRICK, ledge: false });
  const store = shop({ w: 4.55, h: 4.5, wood: "bottle", skin: ROCK });
  const bay = [4.88, [store, ...three(1.18, 1.72), round]], pier = [0.88, [blank(ROCK), ...Array(4).fill(blank())]];
  f.bays([pier, bay, pier, bay, [0.92, pier[1]], [4.3, [entry({ w: 3.5, h: 4.05, skin: "ashlar/sandstone", back: 1.6, ring: 0.42, ringSkin: WHITE }), ...three(1.05, 1.42), wins(1, { w: 2.35, h: 1.55, sill: 0.95, head: 2, across: 3, up: 1, ring: 0.3, ringSkin: RED, label: true, labelSkin: WHITE })]], [0.92, pier[1]], bay, pier, bay, pier]);
  const X = f.x, m0 = X[5], m1 = X[6], mid = (m0 + m1) / 2;
  kit.fine(() => {
    for (const i of [1, 3, 5, 7, 9]) {
      const x0 = X[i], x1 = X[i + 1];
      // Stone at head and foot of the windows, panels of terracotta between them.
      for (const y of [5.35, 9.75, 13.95]) {
        f.bar(x0 + 0.05, x1 - 0.05, y + 0.25, y + 0.45, 0.09, WHITE);
        f.bar(x0 + 0.05, x1 - 0.05, y + 3.2, y + 3.5, 0.06, WHITE);
        if (y > 6) for (let k = -1; k < 2; k++) {
          const at = (x0 + x1) / 2 + k * (i === 5 ? 1.42 : 1.72);
          f.bar(at - 0.5, at + 0.5, y - 0.45, y + 0.1, 0.07, RED);
          f.bar(at - 0.24, at + 0.24, y - 0.32, y - 0.03, 0.13, RED);
        }
      }
      // Piers between the windows, white in the middle bay.
      for (const k of [-0.5, 0.5]) {
        const at = (x0 + x1) / 2 + k * (i === 5 ? 1.42 : 1.72);
        if (i === 5) f.bar(at - 0.15, at + 0.15, 5.6, 17.4, 0.1, WHITE);
      }
      if (i !== 5) kit.arch(f.a, f.b, { at: (x0 + x1) / 2, foot: 14, wide: x1 - x0 - 0.05, high: 3.75, thick: 0.34, out: 0.12, skin: BRICK, sides: 14, head: 1 });
    }
    for (const i of [0, 2, 4, 6, 8, 10]) {
      f.bar(X[i] + 0.03, X[i + 1] - 0.03, 5.6, i === 4 || i === 6 ? EAVE : 17.1, 0.14, BRICK, { under: false });
      f.bar(X[i] - 0.02, X[i + 1] + 0.02, 0, 4.9, 0.14, ROCK, { under: false });
      f.bar(X[i] - 0.04, X[i + 1] + 0.04, 16.75, 17.1, 0.22, RED);
      f.bar(X[i] - 0.04, X[i + 1] + 0.04, 5.55, 5.95, 0.22, WHITE);
    }
    f.course(4.95, 5.3, 0.24, "plain/bottle");
    f.course(5.3, 5.5, 0.4, WHITE);
    f.course(17.55, 17.72, 0.1, RED);
    // The porch: pilasters, the arch with its lettering, an urn between scrolls.
    for (const [x0, x1] of [[X[4], X[5]], [X[6], X[7]]]) {
      f.bar(x0 + 0.02, x1, 2.4, 5.3, 0.42, "ashlar/sandstone");
      f.bar(x0 - 0.06, x1 + 0.06, 5.25, 5.55, 0.55, WHITE);
      ball(kit, f.at((x0 + x1) / 2, 0.3), 5.55, 0.24, WHITE);
    }
    kit.arch(f.a, f.b, { at: mid, foot: 0, wide: 4.36, high: 4.48, thick: 0.14, out: 0.2, skin: WHITE, sides: 14, head: 2 });
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) f.bar(mid + s * (0.5 + k * 0.42) - 0.24, mid + s * (0.5 + k * 0.42) + 0.24, 5.5, 6.25 - k * 0.2, 0.36 - k * 0.04, WHITE);
    kit.lathe(f.at(mid, 0.3), [[0.16, 5.5], [0.12, 5.7], [0.34, 6.1], [0.36, 6.3], [0.14, 6.5], [0, 6.72]], { sides: 10, skin: WHITE });
    // Four half columns beside the lunette, and the name over it.
    for (const s of [-1, 1]) for (const o of [0.2, 0.5]) f.column(mid + s * (m1 - mid + o), 19.4, 20.95, 0.12, 0.16, WHITE);
    f.bar(mid - 0.2, mid + 0.2, 20.2, 21, 0.32, WHITE);
    kit.letters("TERRY DENNY", f.at(m0 + 0.1), f.at(m1 - 0.1), 21.1, 0.62, { ink: "white", board: "terracotta", out: 0.3 });
    f.awning(X[7] + 0.1, X[8] - 0.1, 4.1, 1.7);
    f.awning(X[9] + 0.1, X[10] - 0.1, 4.1, 1.7);
  });
  // The frieze and the bracketed cornice, broken forward over the middle bay.
  f.rect(0, f.l, EAVE, TOP, BRICK);
  const street = (x0, x1, out = 0) => [f.at(x0, out), f.at(x1, out)];
  const c0 = X[4], c1 = X[7];
  for (const path of [street(0, c0), street(c1, f.l)]) kit.cornice(path, 21.05, { high: 1.6, out: 0.62, skin: "terracotta", every: 1.25, closed: false });
  kit.cornice(street(c0, c1, 0.2), 21.05, { high: 1.6, out: 0.62, skin: "terracotta", style: "plain", closed: false });
  kit.pediment(f.at(c0 + 0.7, 0.35), f.at(c1 - 0.7, 0.35), TOP, 2, { out: 0.35, skin: "terracotta", trim: "terracotta" });
  kit.box([f.at(c0)[0], f.at(c0, 0.1)[1], TOP], [f.at(c1)[0], f.at(c1, -0.6)[1], TOP + 1.65], BRICK);
  for (const x of [0.4, c0 + 0.45, c1 - 0.45, f.l - 0.4]) {
    const q = f.at(x, 0);
    kit.box([q[0] - 0.42, q[1] - 0.42, TOP], [q[0] + 0.42, q[1] + 0.42, TOP + 1.75], RED);
    kit.fine(() => {
      kit.box([q[0] - 0.5, q[1] - 0.5, TOP + 1.65], [q[0] + 0.5, q[1] + 0.5, TOP + 1.85], RED);
      ball(kit, q, TOP + 1.85, 0.36, "plain/sandstone");
    });
  }
  kit.fine(() => {
    for (const [x0, x1] of [[0.8, c0], [c1, f.l - 0.8]]) {
      const h = (x0 + x1) / 2, q = f.at(h);
      kit.box([q[0] - 0.3, q[1] - 0.25, TOP], [q[0] + 0.3, q[1] + 0.25, TOP + 1.4], RED);
      for (const [s, t] of [[x0, h - 0.3], [h + 0.3, x1]]) kit.screen(f.p(s, TOP + 0.1, 0), f.p(t, TOP + 0.1, 0), 1.15, "ironrail", "iron");
    }
  });
  // Behind and beside.
  kit.wall(b, c, TOP - 0.6, kit.facade({ on: "brick", paint: "brick", foot: "stone" }));
  kit.wall(e, a, TOP - 0.6, kit.facade({ on: "brick", paint: "brick", foot: "stone" }));
  rear(kit, c, e, TOP - 1.2, { storeys: 5, first: 5.3 });
  roofOver(kit, ring, TOP - 1.2, { parapet: 0.6, lights: [[-5, 1, 5, 7], [6, 2, 4, 6]], huts: [[1, 6, 3, 4]], chimneys: [[-plan.q.w / 2 + 0.6, 0], [plan.q.w / 2 - 1, 3]] });
  kit.cylinder([f.at(mid)[0], f.at(mid, -1.2)[1]], TOP, TOP + 9, 0.07, 0.03, { sides: 6, skin: "plain/white" });
});

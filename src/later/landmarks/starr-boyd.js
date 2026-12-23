// The Starr-Boyd Building, 621 First Avenue, by Elmer Fisher, 1889 to 1890, where the street
// bends at Pioneer Place. Dark brick and terracotta, four storeys: a gabled bay with the name
// and the year at the south end, a bay with a small dome over the door, a narrow one at the north
// end. After La Roche's photograph 1210 of about 1891 and one by Haynes of 1890.
import { register } from "./index.js";
import { Front, blank, entry, ringOf, roofOver, shop, wins } from "./street-front.js";

const BRICK = "brick/darkbrick", RED = "plain/terracotta", DARK = "plain/maroon", EAVE = 17.6, TOP = 19.3;

register("starr-boyd-building", (kit, record, plan) => {
  const ring = ringOf(plan.q), [a, b, c, e] = ring;
  const f = new Front(kit, a, b, { levels: [0, 5.3, 9.4, 13.3, EAVE], skin: BRICK, stone: RED, foot: "ashlar/granite", high: 22, wood: "maroon", lit: 0.25 });
  const store = shop({ h: 4.35, wood: "maroon" }), o = { w: 1.2, pitch: 1.72, ledge: false, course: true };
  const flat = wins(3, { ...o, h: 2.75, sill: 0.4 }), round = wins(3, { ...o, h: 2.6, sill: 0.5, head: 2, ring: 0.24, label: true, columns: true });
  const two = (k = {}) => wins(1, { w: 1.6, h: 2.6, sill: 0.45, across: 2, posts: 2, ledge: false, course: true, ...k }), big = wins(1, { w: 1.7, h: 2.75, sill: 0.45, head: 2, across: 2, ring: 0.34, label: true, columns: "all" });
  f.bays([
    [0.5, Array(4).fill(blank())], [5.4, [store, flat, round, wins(1, { w: 4.1, h: 2.5, sill: 0.45, across: 3, posts: 3, ledge: false, course: true })]], [0.75, Array(4).fill(blank())],
    [6, [store, flat, wins(3, { ...o, h: 2.5, sill: 0.45 }), round]], [0.75, Array(4).fill(blank())],
    [2.6, [entry({ w: 1.9, h: 4, back: 1.6, ring: 0.45, inside: DARK, columns: "all" }), two({ h: 2.75 }), big, two()]], [0.75, Array(4).fill(blank())],
    [6, [store, flat, wins(3, { ...o, h: 2.5, sill: 0.45 }), round]], [0.65, Array(4).fill(blank())],
    [2.5, [shop({ w: 2.3, h: 4.35, wood: "maroon" }), two({ h: 2.75 }), big, two()]], [0.5, Array(4).fill(blank())],
  ]);
  const X = f.x, m = f.l, name = (X[1] + X[2]) / 2, dome = (X[5] + X[6]) / 2, end = (X[9] + X[10]) / 2;
  kit.fine(() => {
    f.course(4.5, 5, 0.16, DARK);
    f.course(5, 5.3, 0.36, DARK);
    for (const [y0, y1, out] of [[9.1, 9.3, 0.18], [12.98, 13.2, 0.18]]) f.course(y0, y1, out, RED);
    for (const i of [1, 3, 7]) f.row(X[i] + 0.1, X[i + 1] - 0.1, 8.75, 0.14, 0.1, RED, { every: 0.34, high: 0.26 });
    // Panels of ornament between the third floor and the fourth.
    for (const i of [3, 7]) for (let k = -1; k < 2; k++) f.bar((X[i] + X[i + 1]) / 2 + k * 1.72 - 0.55, (X[i] + X[i + 1]) / 2 + k * 1.72 + 0.55, 12.45, 12.95, 0.06, RED);
    for (const i of [0, 2, 4, 6, 8, 10]) {
      const [x0, x1] = [X[i], X[i + 1]];
      f.bar(x0 + 0.04, x1 - 0.04, 5.3, 16.9, 0.2, BRICK, { under: false });
      f.bar(x0 - 0.04, x1 + 0.04, 0, 4.5, 0.2, DARK, { under: false });
      f.bar(x0 - 0.05, x1 + 0.05, 9.05, 9.4, 0.32, RED);
      f.bar(x0 - 0.05, x1 + 0.05, 12.9, 13.3, 0.32, RED);
      f.bar(x0 - 0.05, x1 + 0.05, 16, 16.4, 0.3, RED);
    }
    kit.letters("W. H. PUMPHREY & CO.", f.at(X[1] + 0.2), f.at(X[2] - 0.2), 4.55, 0.4, { ink: "gold", board: "maroon", out: 0.19 });
    kit.letters("W. P. BOYD & CO.", f.at(X[7] + 0.4), f.at(X[10] - 0.4), 4.55, 0.4, { ink: "gold", board: "maroon", out: 0.19 });
    f.awning(X[1] + 0.1, X[2] - 0.1, 4.2, 2.1);
    f.awning(X[3] + 0.1, X[4] - 0.1, 4.2, 2.1);
    f.awning(X[7] + 0.1, X[8] - 0.1, 4.2, 2.1);
  });
  // The parapet, with the raised bay at the south end: a blind arch with the name and the year.
  const G = 22.2;
  f.rect(0, X[3], EAVE, G, BRICK);
  f.rect(X[3], m, EAVE, TOP, BRICK);
  const back = (x, y) => f.p(x, y, -0.45);
  kit.quad(back(X[3], EAVE), back(0, EAVE), back(0, G), back(X[3], G), BRICK);
  kit.quad(f.p(X[3], EAVE, 0), back(X[3], EAVE), back(X[3], G), f.p(X[3], G, 0), BRICK);
  kit.quad(back(0, EAVE), f.p(0, EAVE, 0), f.p(0, G, 0), back(0, G), BRICK);
  kit.quad(f.p(0, G, 0), f.p(X[3], G, 0), back(X[3], G), back(0, G), RED);
  kit.arch(f.a, f.b, { at: name, foot: 17.2, wide: 2.9, high: 2.7, thick: 0.85, out: 0.16, skin: RED, sides: 14, head: 2 });
  kit.fine(() => {
    kit.arch(f.a, f.b, { at: name, foot: 17.2, wide: 1.5, high: 1.95, thick: 0.18, out: 0.1, skin: RED, sides: 10, head: 2 });
    kit.arch(f.a, f.b, { at: name, foot: 17.2, wide: 4.6, high: 3.55, thick: 0.16, out: 0.24, skin: DARK, sides: 14, head: 2 });
    // The letters stand on the ring of the arch, one after the other.
    const text = "STARR BUILDING", r = 1.72, foot = 17.2 + 2.7 - 1.45;
    [...text].forEach((t, i) => {
      if (t === " ") return;
      const w = ((i - (text.length - 1) / 2) * 10.4 * Math.PI) / 180, x = name + r * Math.sin(w), y = foot + r * Math.cos(w);
      kit.letters(t, f.at(x - 0.17), f.at(x + 0.17), y - 0.06, 0.34, { ink: "cream", board: "terracotta", out: 0.18, fill: 1 });
    });
    kit.letters("1889", f.at(name - 0.45), f.at(name + 0.45), 17.75, 0.34, { ink: "cream", board: "terracotta", out: 0.05 });
    f.course(17.15, 17.35, 0.12, RED);
    f.bar(-0.08, X[3] + 0.08, G - 0.3, G, 0.18, RED);
    kit.cornice([f.at(X[3]), f.at(m)], 18.1, { high: 0.8, out: 0.3, skin: RED, style: "corbel", closed: false });
    for (const h of [(X[3] + X[4]) / 2, (X[7] + X[8]) / 2]) {
      f.bar(h - 2.3, h + 2.3, 17.5, 17.85, 0.07, RED);
      for (const x of [h - 1.5, h, h + 1.5]) f.bar(x - 0.36, x + 0.36, TOP, TOP + 0.75, 0.05, BRICK), f.bar(x - 0.46, x + 0.46, TOP + 0.6, TOP + 0.8, 0.12, RED);
    }
    // Round shafts at the edges of the three raised bays, on corbels, with ribbed heads.
    for (const [x, z] of [[X[0] + 0.25, G + 1.1], [X[3] - 0.38, G + 1.1], [X[5] - 0.38, TOP + 1.6], [X[6] + 0.38, TOP + 1.6], [X[9] - 0.3, TOP + 0.9], [X[10] + 0.25, TOP + 0.9]]) {
      const q = f.at(x, 0.2);
      kit.lathe(q, [[0, 15.9], [0.42, 16.7], [0.34, 16.8], [0.34, z - 0.9], [0.44, z - 0.8], [0.4, z - 0.7], [0.4, z - 0.1], [0.46, z], [0, z + 0.12]], { sides: 8, skin: RED });
    }
    for (const [h, t] of [[dome, "STARR"], [end, "BOYD"]]) {
      f.bar(h - 0.95, h + 0.95, 17.75, 18.85, 0.14, RED);
      kit.letters(t, f.at(h - 0.8), f.at(h + 0.8), 18.05, 0.5, { ink: "cream", board: "terracotta", out: 0.16 });
    }
  });
  // The dome over the way in: square below, four sides curving up to a finial.
  const q = f.at(dome, -1.7), half = 1.85;
  kit.box([q[0] - half, q[1] - half, TOP - 0.6], [q[0] + half, q[1] + half, TOP + 0.9], BRICK);
  kit.lathe(q, [[half * 1.41, TOP + 0.9], [half * 1.36, TOP + 1.5], [half * 1.12, TOP + 2.2], [half * 0.7, TOP + 2.75], [0.28, TOP + 3.05], [0.16, TOP + 3.6], [0, TOP + 5]], { sides: 8, skin: "tinroof/tin" });

  // The alley side is common brick with arched windows, and the neighbour stands to the north.
  const plain = kit.facade({ on: "brick", paint: "brick", window: "brick", storeys: 4, first: 5.3, bays: Math.round(Math.hypot(a[0] - e[0], a[1] - e[1]) / 3), foot: "stone", lit: 0.2 });
  kit.wall(e, a, TOP - 0.6, plain);
  kit.wall(b, c, TOP - 0.6, kit.facade({ on: "brick", paint: "brick", foot: "stone" }));
  kit.wall(c, e, TOP - 0.6, { ...plain, bays: 3 });
  roofOver(kit, ring, TOP - 1, { parapet: 0.5, wall: BRICK });
  const mid = [(a[0] + b[0] + c[0] + e[0]) / 4, (a[1] + b[1] + c[1] + e[1]) / 4];
  kit.gable([mid[0] - 2, mid[1] - 2, mid[0] + 2, mid[1] + 2], TOP - 0.2, 0.9, { along: "u", over: 0.08, skin: "glass/slate", trim: "tin" });
  kit.box([mid[0] - 2, mid[1] - 2, TOP - 1], [mid[0] + 2, mid[1] + 2, TOP - 0.2], "tinroof/tin", { top: false });
});

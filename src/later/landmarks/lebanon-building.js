// The Lebanon Building of J. W. George at Occidental Avenue and Main Street, 1890 to 1891,
// from its opening the third Occidental Hotel. Dark red brick, six storeys, and a tower
// bay with a steep roof over the door of the hotel. From La Roche's photograph 707 of about
// 1891, taken from across the corner, and the outline on the map of 1893. The far bays on
// Main Street are seen at a narrow angle, and the back is a guess.
import { register } from "./index.js";
import { Front, blank, entry, rear, ringOf, roofOver, shop, wins } from "./street-front.js";

const BRICK = "brick/brick", RED = "plain/terracotta", DARK = "plain/maroon", EAVE = 23.4, TOP = 24.6;

register("lebanon-building", (kit, record, plan) => {
  const ring = ringOf(plan.q), [a, b, c, e] = ring;
  const look = { levels: [0, 5.2, 9.1, 12.8, 16.5, 20, EAVE], skin: BRICK, stone: RED, foot: "brick/darkbrick", high: 27, wood: "maroon", lit: 0.22 };
  const w = 1.12, pitch = 1.52, o = { w, pitch, ledge: false, course: true };
  // Four windows wide: square and round heads by turns.
  const four = [
    wins(4, { ...o, h: 2.75, sill: 0.45 }), wins(4, { ...o, h: 2.8, sill: 0.4, head: 1, ring: 0.2, label: true }), wins(4, { ...o, h: 2.6, sill: 0.4 }),
    wins(4, { ...o, h: 2.6, sill: 0.4, head: 2, ring: 0.18, label: true }), wins(4, { ...o, h: 2.1, sill: 0.4 }),
  ];
  // The bay at the corner: two great windows on three floors, then four small ones.
  const great = { w: 2.3, pitch: 3.05, across: 2, posts: 2, ledge: false, course: true };
  const corner = [
    wins(2, { ...great, h: 2.85, sill: 0.4 }), wins(2, { ...great, h: 2.8, sill: 0.4 }), wins(2, { ...great, h: 2.9, sill: 0.35, head: 2, ring: 0.3, label: true }),
    wins(4, { ...o, h: 2.5, sill: 0.45 }), wins(4, { ...o, h: 2.6, sill: 0.35, head: 2, ring: 0.2, label: true }),
  ];
  const store = shop({ h: 4.4, wood: "maroon" }), pier = (x) => [x, Array(6).fill(blank())];
  const dress = (f, piers, fans) => kit.fine(() => {
    f.course(4.6, 4.8, 0.14, DARK);
    f.course(4.95, 5.2, 0.34, DARK);
    for (const [y, out] of [[8.9, 0.12], [12.6, 0.12], [16.25, 0.14], [19.75, 0.12]]) f.course(y, y + 0.2, out, RED);
    for (const i of piers) {
      const [x0, x1] = [f.x[i], f.x[i + 1]];
      f.bar(x0 + 0.02, x1 - 0.02, 5.2, 23.3, 0.2, BRICK, { under: false });
      f.pilaster(x0 + 0.04, x1 - 0.04, 0, 4.6, 0.22, DARK, { stone: DARK, cap: 0.6, foot: 0.8 });
      for (const y of [12.2, 19.4]) f.bar(x0 - 0.03, x1 + 0.03, y, y + 0.32, 0.3, RED);
    }
    // Blind fans over the square windows of the top floor.
    for (const [i, n, step] of fans) {
      const h = (f.x[i] + f.x[i + 1]) / 2;
      for (let k = 0; k < n; k++) {
        const x = h + (k - (n - 1) / 2) * step;
        kit.arch(f.a, f.b, { at: x, foot: 22.5, wide: 0.9, high: 0.52, thick: 0.18, out: 0.12, skin: RED, sides: 7, head: 2 });
        for (let j = 0; j < 4; j++) f.bar(x - 0.3 + j * 0.2 - 0.04, x - 0.3 + j * 0.2 + 0.04, 22.55, 22.9 - Math.abs(j - 1.5) * 0.08, 0.04, "plain/black");
      }
    }
  });

  const front = new Front(kit, a, b, look), t3 = { w: 0.95, pitch: 1.3, ledge: false, course: true };
  front.bays([pier(0.55), [4.5, [
    entry({ w: 2.7, h: 4.1, back: 1.6, ring: 0.62, ringSkin: DARK, ringOut: 0.22, inside: DARK }),
    wins(1, { w: 3, h: 2.85, sill: 0.4, across: 3, posts: 3, ledge: false, course: true }), wins(1, { w: 3, h: 3, sill: 0.35, across: 3, posts: 3, head: 2, ring: 0.42, label: true }),
    wins(3, { ...t3, h: 2.6, sill: 0.5 }), wins(3, { ...t3, h: 2.5, sill: 0.45 }), wins(3, { ...t3, h: 2.1, sill: 0.4 }),
  ]], pier(0.6), [6.3, [store, ...four]], pier(0.75), [6.6, [store, ...corner]], pier(1.6)]);
  dress(front, [0, 2, 4, 6], [[1, 3, 1.3], [3, 4, pitch]]);
  const main = new Front(kit, b, c, look);
  main.bays([pier(1.6), [6.6, [store, ...corner]], pier(0.8), ...Array(3).fill([[6.3, [store, ...four]], pier(0.8)]).flat(), [3.6, [store, wins(2, { ...o, h: 2.75, sill: 0.45 }), wins(2, { ...o, h: 2.8, sill: 0.4, head: 1, ring: 0.2 }), wins(1, { ...great, h: 2.9, sill: 0.35, head: 2, ring: 0.3 }), wins(2, { ...o, h: 2.5, sill: 0.45 }), wins(2, { ...o, h: 2.1, sill: 0.4 })]], pier(1)]);
  dress(main, [0, 2, 4, 6, 8, 10], [[3, 4, pitch], [5, 4, pitch], [7, 4, pitch]]);

  // The eave of moulded brick, higher over the corner bays, where the name stands.
  const T = front.x[2] + 0.35, F = front.x[4] + 0.3, M = main.x[2] + 0.5;
  const eave = (f, x0, x1, z) => {
    f.rect(x0, x1, EAVE, z, BRICK);
    kit.cornice([f.at(x0), f.at(x1)], z - 1, { high: 1, out: 0.42, skin: RED, style: "corbel", closed: false });
  };
  eave(front, 0, F, TOP);
  eave(front, F, front.l, TOP + 2.1);
  eave(main, 0, M, TOP + 2.1);
  eave(main, M, main.l, TOP);
  kit.quad(front.p(F, EAVE, -0.4), front.p(F, EAVE, 0), front.p(F, TOP + 2.1, 0), front.p(F, TOP + 2.1, -0.4), BRICK);
  kit.quad(main.p(M, EAVE, 0), main.p(M, EAVE, -0.4), main.p(M, TOP + 2.1, -0.4), main.p(M, TOP + 2.1, 0), BRICK);
  // The parapet has an inner face of its own here, for it stands above the others.
  kit.quad(front.p(front.l, TOP - 1.2, -0.4), front.p(F, TOP - 1.2, -0.4), front.p(F, TOP + 2.1, -0.4), front.p(front.l, TOP + 2.1, -0.4), BRICK);
  kit.quad(main.p(M, TOP - 1.2, -0.4), main.p(0, TOP - 1.2, -0.4), main.p(0, TOP + 2.1, -0.4), main.p(M, TOP + 2.1, -0.4), BRICK);
  kit.quad(front.p(F, TOP + 2.1, 0), front.p(front.l, TOP + 2.1, 0), front.p(front.l, TOP + 2.1, -0.4), front.p(F, TOP + 2.1, -0.4), RED);
  kit.quad(main.p(0, TOP + 2.1, 0), main.p(M, TOP + 2.1, 0), main.p(M, TOP + 2.1, -0.4), main.p(0, TOP + 2.1, -0.4), RED);
  kit.fine(() => {
    front.bar(front.x[5] + 0.2, front.x[6] - 0.2, 24.05, 25.05, 0.12, RED);
    kit.letters("LEBANON BUILDING", front.at(front.x[5] + 0.3), front.at(front.x[6] - 0.3), 24.2, 0.7, { ink: "terracotta", board: "maroon", out: 0.16 });
    for (const q of [front.at(F + 0.35), front.at(front.l - 0.35), main.at(M - 0.35)]) {
      kit.box([q[0] - 0.36, q[1] - 0.36, 23.4], [q[0] + 0.36, q[1] + 0.36, TOP + 2.5], BRICK);
      kit.spire(q, 0.5, TOP + 2.5, 1.2, { sides: 4, over: 0.05, skin: RED, trim: "terracotta", finial: 0.5 });
    }
    kit.letters("OCCIDENTAL HOTEL", front.at(front.x[1] + 0.5), front.at(front.x[2] - 0.5), 4.78, 0.3, { ink: "gold", board: "maroon", out: 0.38 });
  });
  // The sign on the roof, a board on struts.
  const s0 = front.at(F + 0.8, -1.4), s1 = front.at(front.l - 0.9, -1.4);
  kit.letters("OCCIDENTAL", s0, s1, TOP + 3.8, 1.5, { ink: "white", board: "black", font: 1, out: 0.02 });
  kit.letters("HOTEL", s0, s1, TOP + 2.3, 1.5, { ink: "white", board: "black", font: 1, out: 0.02 });
  kit.quad([...s1, TOP + 2.3], [...s0, TOP + 2.3], [...s0, TOP + 5.3], [...s1, TOP + 5.3], "boards/weathered");
  kit.fine(() => {
    for (const s of [0, 0.33, 0.67, 1]) {
      const q = [s0[0] + (s1[0] - s0[0]) * s, s0[1] + (s1[1] - s0[1]) * s];
      kit.beam([...q, TOP + 5], [q[0], q[1] + 2.6, TOP - 1], 0.1, 0.1, "timber/weathered");
      kit.beam([...q, TOP - 1.1], [...q, TOP + 5.2], 0.1, 0.1, "timber/weathered");
    }
  });

  // The tower bay: one low storey more and the steep roof.
  const deep = T + 0.1, box = [a, front.at(T), [front.at(T)[0], a[1] + deep], [a[0], a[1] + deep]];
  box.forEach((q, i) => new Front(kit, q, box[(i + 1) % 4], { ...look, levels: [TOP, 27.1] }).bays([[0.6, [blank()]], [4.4, [wins(4, { w: 0.62, pitch: 1.05, h: 1.55, sill: 0.45 })]], [0.6, [blank()]]]));
  kit.cornice(box, 26.7, { high: 0.55, out: 0.28, skin: RED, style: "dentil" });
  const m = [(box[0][0] + box[2][0]) / 2, (box[0][1] + box[2][1]) / 2];
  kit.pyramid(m, T, 27.2, 9.8, { skin: "slateroof/slateroof", over: 0.12, trim: "terracotta", finial: 1.1, bell: 0 });
  kit.box([box[1][0] - 0.75, box[1][1] - 0.02, TOP], [box[1][0] + 0.05, box[1][1] + 0.8, 29.2], BRICK);

  kit.wall(e, a, TOP - 0.7, kit.facade({ on: "brick", paint: "brick", foot: "stone" }), { top: [[plan.q.d, TOP], [0, TOP]] });
  rear(kit, c, e, TOP - 0.7, { storeys: 6, first: 5.2, cap: 0.7 });
  roofOver(kit, ring, TOP - 1, { parapet: 0.95, lights: [[-2, 6, 4, 9]], huts: [[4, 8, 3, 4]], chimneys: [[-plan.q.w / 2 + 0.6, 6], [plan.q.w / 2 - 0.8, 6], [plan.q.w / 2 - 0.8, -3]] });
});

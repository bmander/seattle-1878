// The Butler Block at Second Avenue and James Street, by John Parkinson, 1889 to 1890, as it
// was with five storeys, before the sixth and the dormers of 1903. Rough stone below, brown
// brick with bands of pale stone above: two floors of square windows, two of round ones.
// From two photographs of the corner; the 80 feet stand on the map of 1893. The rear and
// the alley side are guesses.
import { register } from "./index.js";
import { Front, blank, entry, rear, ringOf, roofOver, shop, wins } from "./street-front.js";

const BRICK = "brick/brick", PALE = "plain/white", ROCK = "rustic/granite", EAVE = 23, TOP = 24.4;

register("butler-block", (kit, record, plan) => {
  // The first edge is Second Avenue, the last is James Street, down the hill to the alley.
  const ring = ringOf(plan.q), [a, b, c, e] = ring;
  const look = { levels: [0, 6, 10.3, 14.5, 18.8, EAVE], skin: BRICK, stone: "ashlar/white", foot: ROCK, high: TOP, lit: 0.2 };
  const upper = (n, w, pitch) => [
    wins(n, { w, pitch, h: 2.7, sill: 0.75, ledge: false }),
    wins(n, { w, pitch, h: 2.7, sill: 0.75, ledge: false }),
    wins(n, { w, pitch, h: 2.6, sill: 0.8, head: 2, ring: 0.26, ringSkin: "brick/darkbrick", label: true, labelSkin: "plain/terracotta", ledge: false }),
    wins(n, { w, pitch, h: 2.7, sill: 0.7, head: 2, ring: 0.26, ringSkin: "brick/darkbrick", label: true, labelSkin: "plain/terracotta", ledge: false }),
  ];
  const pier = (w) => [w, [blank(ROCK), ...Array(4).fill(blank())]];
  const store = shop({ h: 5, wood: "bottle", skin: ROCK });
  const dress = (f, piers) => {
    f.rect(0, f.l, EAVE, TOP, BRICK);
    kit.fine(() => {
      f.course(5.62, 6, 0.22, "ashlar/granite");
      for (let i = 0; i + 1 < f.x.length; i++) {
        const [x0, x1] = [f.x[i], f.x[i + 1]];
        if (piers.includes(i)) {
          f.bar(x0 + 0.02, x1 - 0.02, 6, EAVE - 0.2, 0.16, BRICK, { under: false });
          f.bar(x0 - 0.03, x1 + 0.03, 0, 5.6, 0.2, ROCK, { under: false });
          for (const y of [9.7, 14.1]) f.bar(x0, x1, y, y + 0.28, 0.24, PALE);
          f.bar(x0, x1, 18.1, 18.45, 0.26, "plain/terracotta");
          continue;
        }
        // Pale sills on blocks under each window group, pale lintels over the square ones.
        for (const y of [6.45, 10.75, 15, 19.2]) {
          f.bar(x0, x1, y, y + 0.3, 0.14, PALE);
          f.bar(x0, x0 + 0.4, y - 0.18, y + 0.42, 0.18, PALE);
          f.bar(x1 - 0.4, x1, y - 0.18, y + 0.42, 0.18, PALE);
        }
        for (const y of [9.45, 13.75]) f.bar(x0, x1, y, y + 0.36, 0.1, "ashlar/sandstone");
        f.row(x0 + 0.1, x1 - 0.1, 22.4, 0.14, 0.12, "plain/terracotta", { every: 0.4, high: 0.4 });
      }
    });
  };

  const second = new Front(kit, a, b, look);
  second.bays([pier(1.1), [5.4, [store, ...upper(3, 1.1, 1.72)]], pier(0.9), [3.7, [store, ...upper(2, 1.1, 1.62)]], [3.7, [store, ...upper(2, 1.1, 1.62)]], pier(0.9), [3.9, [entry({ w: 2.7, h: 4.7, skin: ROCK, back: 2, ring: 0.7, ringSkin: "rustic/granite", ringOut: 0.22, inside: "plain/granite" }), ...upper(2, 1.1, 1.62)]], pier(0.9), [3.7, [store, ...upper(2, 1.1, 1.62)]], [3.7, [store, ...upper(2, 1.1, 1.62)]], pier(0.9), [5.2, [store, ...upper(3, 1.1, 1.72)]], pier(1.1)]);
  dress(second, [0, 2, 5, 7, 10, 12]);
  const door = (second.x[6] + second.x[7]) / 2;
  kit.fine(() => {
    kit.letters("BUTLER BLOCK", second.at(door - 1.9), second.at(door + 1.9), 5.62, 0.4, { ink: "black", out: 0.26 });
    for (const [i, j] of [[3, 4], [8, 9]]) second.awning(second.x[i] + 0.1, second.x[j + 1] - 0.1, 4.3, 2.3);
  });

  // James Street: windows over a wall of rough stone, and twin arches to the floor below.
  const james = new Front(kit, e, a, look), low = (n) => wins(n, { w: 1.1, pitch: n === 3 ? 1.72 : 1.62, h: 2.9, sill: 1.9, skin: ROCK, lintel: "long", stone: "ashlar/granite", ledge: false, course: true });
  const two = [3.65, [low(2), ...upper(2, 1.1, 1.62)]], three = [5.2, [low(3), ...upper(3, 1.1, 1.72)]];
  james.bays([pier(1), two, two, pier(0.85), [3.7, [low(2), ...upper(2, 1.1, 1.62)]], pier(0.85), two, two, pier(0.85), three, pier(1.1)]);
  dress(james, [0, 3, 5, 8, 10]);
  for (const x of [james.x[4] + 0.75, james.x[4] + 2.95]) {
    const q = james.at(x, 0.3), foot = Math.min(-0.5, kit.ground(q[0], q[1])), high = Math.min(3.1, 1.6 - foot);
    if (foot < -1.2) {
      james.glass(x, foot, 1.6, high, { head: 2, across: 2, up: 1, out: 0.03, lit: 0.8, arcs: 8 });
      kit.fine(() => kit.arch(james.a, james.b, { at: x, foot, wide: 1.6, high, thick: 0.42, out: 0.2, skin: ROCK, sides: 10, head: 2 }));
    }
  }
  // Small windows of the basement, where the street leaves room.
  kit.fine(() => {
    for (const i of [6, 7, 9]) for (const s of [0.28, 0.72]) {
      const x = james.x[i] + (james.x[i + 1] - james.x[i]) * s, q = james.at(x, 0.3);
      if (kit.ground(q[0], q[1]) < -0.9) james.glass(x, -0.75, 1, 0.7, { up: 1, out: 0.03 });
    }
  });

  // A deep cornice on brackets, a low rail and small chimneys over the piers.
  const street = [e, a, b];
  kit.cornice(street, 22.95, { high: 1.35, out: 0.9, skin: "brown", every: 0.7, closed: false });
  for (const [f, list] of [[second, [0, 2, 5, 7, 10, 12]], [james, [0, 3, 5, 8]]]) {
    for (const i of list) {
      const q = f.at((f.x[i] + f.x[i + 1]) / 2, -0.35);
      kit.box([q[0] - 0.42, q[1] - 0.42, TOP - 0.1], [q[0] + 0.42, q[1] + 0.42, TOP + 1.15], BRICK);
      kit.fine(() => {
        kit.box([q[0] - 0.52, q[1] - 0.52, TOP + 1.15], [q[0] + 0.52, q[1] + 0.52, TOP + 1.35], "plain/terracotta");
        kit.lathe(q, [[0.22, TOP + 1.35], [0.3, TOP + 1.6], [0.12, TOP + 1.9], [0, TOP + 2]], { sides: 8, skin: "plain/terracotta" });
      });
    }
    kit.fine(() => kit.screen(f.p(0.3, TOP, -0.35), f.p(f.l - 0.3, TOP, -0.35), 0.62, "rail", "brown"));
  }
  rear(kit, b, c, TOP - 1, { storeys: 5, first: 6, cap: 0.7 });
  rear(kit, c, e, TOP - 1, { storeys: 5, first: 6, bays: 8, cap: 0.7 });
  roofOver(kit, ring, TOP - 1.1, { parapet: 0.8, lights: [[-2, 1, 6, 8], [6, 9, 4, 5]], huts: [[-3, 9, 4, 4]], chimneys: [[2, 14, 3, 1, 1.6]] });
  kit.cylinder([second.at(0.6)[0], second.at(0, -0.4)[1]], TOP, TOP + 9, 0.08, 0.04, { sides: 6, skin: "plain/white" });
});

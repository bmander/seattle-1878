// The Occidental Block on the triangle between James Street, Yesler Way and Second Avenue,
// built in 1889 and 1890 where the Occidental Hotel had burned, later the Collins Block and
// the Seattle Hotel. Plastered brick with tall windows in pairs between pilasters. The
// west end is one window wide, at the head of a flight of steps. Photographs of the first
// years, of 1908, of the 1950s and of the demolition in 1961 show the west end and the
// sides on James Street and Yesler Way. In the early ones the plaster is dark like stone.
import { register } from "./index.js";
import { Front, blank, entry, rear, ringOf, roofOver, shop, wins } from "./street-front.js";

// The heights were drawn for a block of 21.4 m. UP brings the floors to the height that the
// photograph from the court house and the 68 feet of the map have at Second Avenue.
const WALL = "plain/sandstone", TRIM = "plain/buff", SKIN = "sandstone", UP = 1.11, EAVE = 20 * UP, TOP = EAVE + 1.4;
const up = (list) => list.map(([a, b, ...rest]) => [a * UP, b * UP, ...rest]);

register("occidental-block", (kit, record, plan) => {
  const ring = ringOf(plan.q), [a, b, c, d, e] = ring;
  const look = { levels: [0, 5.5, 9.4, 13.1, 16.7, 20].map((z) => z * UP), skin: WALL, stone: TRIM, foot: "ashlar/granite", high: TOP, wood: "brown", lit: 0.2, flush: true };
  const upper = (n, w, pitch) => [
    wins(n, { w, pitch, h: 2.7, sill: 0.65, head: 1, ring: 0.14, ringOut: 0.16, ringSkin: TRIM, course: true }),
    wins(n, { w, pitch, h: 2.65, sill: 0.45, head: 2, ring: 0.16, ringOut: 0.16, label: true, columns: true }),
    wins(n, { w, pitch, h: 2.3, sill: 0.65, head: 2, ring: 0.16, ringOut: 0.16, course: true, columns: true }),
    wins(n, { w, pitch, h: 2.15, sill: 0.55, head: 1, ring: 0.14, course: true }),
  ];
  const arches = wins(2, { w: 1.55, h: 4.1, sill: 0.45, head: 2, pitch: 2.15, across: 1, up: 2, ring: 0.24, ringOut: 0.18, label: true, lit: 0.4 });
  const pair = (ground) => [3.9, [ground, ...upper(2, 1.16, 1.62)]], pier = [0.86, Array(5).fill(blank())];
  // The bay in the middle of a long side: the door, two floors under one arch, windows by three.
  const gate = [5.2, [
    entry({ w: 3, h: 4.6, back: 1.8, ring: 0.45, ringSkin: TRIM, inside: TRIM }),
    { ...wins(1, { w: 3.3, h: 6.4, sill: 0.6, head: 2, across: 3, up: 4, ring: 0.3, ringOut: 0.16, label: true, panels: [[2.75, 3.6, "plain/verdigris"]], posts: 3 }), floors: 2 },
    wins(3, { w: 0.95, pitch: 1.25, h: 2.3, sill: 0.65, head: 2, ring: 0.14, columns: true, course: true }),
    wins(3, { w: 0.95, pitch: 1.25, h: 2.3, sill: 0.45, head: 2, ring: 0.14, columns: true, course: true }),
  ]];
  const dress = (f) => {
    kit.fine(() => {
      for (let i = 0; i + 1 < f.x.length; i++) {
        const [x0, x1] = [f.x[i], f.x[i + 1]];
        if (x1 - x0 > 1.6) {
          // Keystones and small panels under the third floor.
          for (const s of [-0.81, 0.81]) if (x1 - x0 < 4.6 && x1 - x0 > 3.15) {
            f.bar((x0 + x1) / 2 + s - 0.12, (x0 + x1) / 2 + s + 0.12, 12.4 * UP, 12.8 * UP, 0.24, TRIM);
            f.bar((x0 + x1) / 2 + s - 0.42, (x0 + x1) / 2 + s + 0.42, 8.98 * UP, 9.38 * UP, 0.06, TRIM);
          }
          continue;
        }
        const h = (x0 + x1) / 2;
        for (const [y0, y1] of up([[5.75, 12.7], [13.3, 16.2], [16.85, 19.7]])) {
          f.pilaster(h - 0.36, h + 0.36, y0, y1, 0.16, WALL, { stone: TRIM, foot: 0.35, cap: 0.32 });
          f.bar(h - 0.16, h + 0.16, y0 + 0.7, y1 - 0.6, 0.21, WALL);
        }
        f.pilaster(h - 0.4, h + 0.4, 0, 4.85 * UP, 0.22, "ashlar/" + SKIN, { stone: TRIM, foot: 0.7, cap: 0.4 });
      }
      for (const [y0, y1, out] of up([[4.9, 5.1, 0.24], [5.1, 5.4, 0.42], [12.95, 13.2, 0.26], [16.45, 16.7, 0.26], [19.75, 19.95, 0.14]])) f.course(y0, y1, out, TRIM);
    });
    f.rect(0, f.l, EAVE, TOP, WALL);
  };
  const store = shop({ w: 3.7, h: 4.4, wood: "bottle" });
  const yesler = new Front(kit, b, c, look);
  yesler.bays([pier, ...Array(5).fill([pair(arches), pier]).flat(), gate, pier, ...Array(9).fill([pair(store), pier]).flat()]);
  dress(yesler);
  const james = new Front(kit, e, a, look);
  james.bays([pier, ...Array(5).fill([pair(arches), pier]).flat(), gate, pier, ...Array(6).fill([pair(arches), pier]).flat()]);
  dress(james);

  // The west end: the door up a few steps, one window to a floor, the pediment with the year.
  const west = new Front(kit, a, b, look);
  west.bays([[1, [entry({ w: 1.9, h: 4.4, back: 0.9, ring: 0.42, ringSkin: TRIM, inside: TRIM }), wins(1, { w: 1.75, h: 3, sill: 0.45, head: 1, across: 2, ring: 0.22, label: true }), wins(1, { w: 1.75, h: 2.75, sill: 0.45, head: 2, across: 2, ring: 0.22, label: true }), wins(1, { w: 1.75, h: 2.4, sill: 0.6, head: 1, across: 2, ring: 0.2, label: true }), wins(1, { w: 1.75, h: 2.2, sill: 0.5, head: 1, across: 2, ring: 0.2 })]]]);
  west.rect(0, west.l, EAVE, TOP, WALL);
  kit.fine(() => {
    for (const x of [0.06, west.l - 0.7]) {
      west.pilaster(x, x + 0.64, 0, 4.85 * UP, 0.24, "ashlar/" + SKIN, { stone: TRIM, foot: 0.7, cap: 0.45 });
      for (const [y0, y1] of up([[5.75, 12.7], [13.3, 16.2], [16.85, 19.7]])) west.pilaster(x, x + 0.6, y0, y1, 0.14, WALL, { stone: TRIM });
    }
    for (const [y0, y1, out] of up([[4.9, 5.1, 0.24], [5.1, 5.4, 0.42], [12.95, 13.2, 0.26], [16.45, 16.7, 0.26], [19.75, 19.95, 0.14]])) west.course(y0, y1, out, TRIM);
    const [u, v] = west.at(west.l / 2, 0.1), way = west.at(west.l / 2, 1.1);
    kit.steps([u, v], [way[0] - u, way[1] - v], { wide: 3, top: 0, skin: "granite", solid: true });
  });

  // The corner to Second Avenue and the front there, in the manner of the long sides.
  const cut = new Front(kit, c, d, look);
  cut.bays([[1, [entry({ w: 2, h: 4.2, back: 0.8, ring: 0.3 }), ...upper(1, 1.3)]]]);
  dress(cut);
  // Photograph CZ counts nine pairs of windows there, 4 m apart, and a single one at the south end.
  const second = new Front(kit, d, e, look), narrow = [0.8, pier[1]], small = shop({ w: 3, h: 4.4, wood: "bottle" });
  second.bays([pier, [0.95, pier[1]], [3.1, [small, ...upper(1, 1.3)]], narrow, ...Array(9).fill([[3.2, [small, ...upper(2, 1.16, 1.62)]], narrow]).flat()]);
  dress(second);

  // The cornice goes all round, a low parapet behind it.
  kit.cornice(ring, EAVE - 0.05, { high: 1.45, out: 0.85, skin: "buff", every: 0.8 });
  const peak = [west.at(0.1, 0.5), west.at(west.l - 0.1, 0.5)];
  kit.box([Math.min(peak[0][0], peak[1][0]), west.at(0, 0.45)[1], TOP], [Math.max(peak[0][0], peak[1][0]), west.at(0, 0.45)[1] + 0.9, TOP + 1.1], WALL);
  kit.pediment(peak[0], peak[1], TOP + 1.1, 1.05, { out: 0.16, skin: "buff" });
  kit.fine(() => {
    kit.letters("OCCIDENTAL", peak[0], peak[1], TOP + 0.42, 0.44, { ink: "black", out: 0.08 });
    kit.letters("1890", west.at(west.l / 2 - 0.7, 0.5), west.at(west.l / 2 + 0.7, 0.5), TOP + 1.18, 0.42, { ink: "black", out: 0.1 });
  });
  // The middle bay of the long sides has a pediment of its own.
  for (const f of [yesler, james]) {
    const x = f.x[11], x1 = f.x[12], q = [f.at(x, 0.4), f.at(x1, 0.4)];
    kit.pediment(q[0], q[1], TOP, 1.6, { out: 0.2, skin: "buff" });
  }
  roofOver(kit, ring, TOP - 0.6, { skin: "tarroof/tar", wall: WALL, parapet: 1.1, lights: [], huts: [], chimneys: [] });
  // Light courts and chimneys along the middle line.
  const far = [(d[0] + e[0]) / 2, (d[1] + e[1]) / 2], near = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], turn = (Math.atan2(far[1] - near[1], far[0] - near[0]) * 180) / Math.PI;
  for (const [s, w] of [[0.42, 4], [0.62, 7], [0.82, 9]]) kit.at({ at: [near[0] + (far[0] - near[0]) * s, near[1] + (far[1] - near[1]) * s], turn }, () => {
    kit.box([-4, -w / 2, TOP - 0.6], [4, w / 2, TOP + 0.6], "tinroof/tin", { top: false });
    kit.gable([-4, -w / 2, 4, w / 2], TOP + 0.6, 1, { along: "u", over: 0.1, skin: "glass/slate", trim: "tin" });
    kit.chimney([6, 0], TOP - 0.6, TOP + 1.8, { wide: 0.7, deep: 1.5 });
  });
});

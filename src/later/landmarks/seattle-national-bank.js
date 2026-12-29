// The Seattle National Bank Building at Occidental Avenue and Yesler Way, by John Parkinson,
// 1890 to 1892, later the Interurban Building. All of one red: sandstone from Colorado below,
// brick above. Great arches hold the ground and second floor, over them runs a floor of small
// arches, then two floors between tall piers and an attic of square windows. The round corner
// has the door of the bank. Both fronts are drawn flat from Wilse's photograph of 1897 to 1900
// (letter KE), which is solved against the map of 1893. It has the top of the walls 29.7 m over
// the walk at the corner, and photograph KD agrees within half a metre.
import { register } from "./index.js";
import { strip } from "./pioneer-square-parts.js";
import { Front, blank, bow, entry, rear, ringOf, roofOver, wins } from "./street-front.js";

const BRICK = "brick/brick", STONE = "ashlar/terracotta", FINE = "plain/terracotta", TOP = 29.75;
const LEVELS = [0, 11.85, 16.25, 24.35, 28.2];

register("seattle-national-bank", (kit, record, plan) => {
  // The first edge is Yesler Way, from the alley to the corner, the second Occidental Avenue.
  const ring = ringOf(plan.q), [a, b, c, e] = ring, R = 3.1;
  const look = { levels: LEVELS, skin: BRICK, stone: STONE, foot: STONE, high: TOP, lit: 0.22, wood: "maroon" };
  const toward = (p, q, m) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) * m) / l, p[1] + ((q[1] - p[1]) * m) / l]; };
  const p1 = toward(b, a, R), p2 = toward(b, c, R), o = [p1[0] + p2[0] - b[0], p1[1] + p2[1] - b[1]];
  const pair = [
    wins(2, { w: 1.05, pitch: 1.5, h: 2.95, sill: 0.4, head: 2, ring: 0.2, label: true, columns: true, columnSkin: FINE, course: true }),
    { ...wins(2, { w: 1.1, pitch: 1.5, h: 6.55, sill: 0.35, head: 2, up: 4, ring: 0.18, label: true, panels: [[2.3, 3.7, BRICK]], deep: 0.32, course: true }) },
    wins(2, { w: 1.1, pitch: 1.5, h: 2.05, sill: 0.6, lintel: "long", course: true }),
  ];
  // Glass from the street to the arch, with a stall board, a sign band and doors.
  const arch = (w) => wins(1, { w, h: 10.6, sill: 0.02, across: w > 3 ? 4 : 2, up: 4, posts: w > 3 ? 4 : 2, head: 2, ring: 0.42, ringSkin: BRICK, label: true, deep: 0.55, ledge: false, panels: [[0, 0.55, "plain/maroon"], [5.3, 7, "plain/maroon"]], lit: 0.4 });
  const slit = [wins(1, { w: 0.9, h: 3, sill: 7.25, head: 2, ring: 0.2 }), wins(1, { w: 0.9, h: 2.85, sill: 0.45, head: 2, ring: 0.18 }), wins(1, { w: 0.95, h: 6.5, sill: 0.4, head: 2, up: 4, ring: 0.18, panels: [[2.3, 3.7, BRICK]] }), wins(1, { w: 0.9, h: 2.05, sill: 0.6, lintel: true })];
  const pier = (w) => [w, Array(4).fill(blank())];

  // Under the pairs of windows the arches keep a rhythm of their own, so the two are laid out apart.
  // Each front is a list of [the width of a bay, how many windows it has above, how wide its arch is].
  const front = (p, q, near, list, end) => {
    const f = new Front(kit, p, q, look), l = f.l, upper = [], lower = [];
    for (const [w, n] of list) if (n) upper.push([w, [null, ...pair.map((c) => ({ ...c, n }))]]);
    for (const [w, , a] of list) if (a) lower.push([w, [arch(a)]]);
    upper.unshift([near, [null, ...Array(3).fill(blank())]]), lower.unshift([near, [blank()]]);
    if (end) upper.push([end, [null, ...slit.slice(1)]]), lower.push([end, [slit[0]]]);
    f.bays(lower);
    const low = f.x;
    f.bays(upper);
    const up = f.x;
    f.rect(0, l, 28.2, TOP, BRICK);
    kit.fine(() => {
      for (const [y0, y1, out] of [[11.85, 12.15, 0.26], [14.45, 14.6, 0.08], [16.25, 16.55, 0.24], [24.4, 24.9, 0.26]]) f.course(y0, y1, out, FINE);
      f.row(0.05, l - 0.05, 23.75, 0.14, 0.12, FINE, { every: 0.3, high: 0.28 });
      for (const x of up.slice(1, -1)) {
        f.bar(x - 0.42, x + 0.42, 16.55, 24.4, 0.18, BRICK, { under: false });
      }
      for (const x of low.slice(1, -1)) {
        f.bar(x - 0.42, x + 0.42, 0, 8.4, 0.12, FINE, { under: false });
        f.bar(x - 0.5, x + 0.5, 8.4, 9, 0.24, FINE);
        f.bar(x - 0.52, x + 0.52, -0.6, 1.9, 0.26, STONE);
      }
      for (let i = 0; i + 1 < low.length; i++) if (low[i + 1] - low[i] > 5) {
        const h = (low[i] + low[i + 1]) / 2, q = (x, y, out) => f.p(x, y, out - 0.55);
        kit.bar(q, h - 0.75, h + 0.75, 0, 2.6, 0.24, "plain/maroon");
        f.glass(h, 0.8, 1.3, 1.7, { across: 2, up: 1, out: -0.28, lit: 0.6 });
        if (i % 2) f.awning(h - 2.4, h + 2.4, 5.1, 1.7);
      }
      // The small round holes under the edge of the roof, two and two.
      for (let i = 0; i + 1 < up.length; i++) for (const s of [0.18, 0.32, 0.62, 0.76]) f.glass(up[i] + (up[i + 1] - up[i]) * s, 28.72, 0.36, 0.4, { head: 2, up: 1, out: 0.02, lit: 0, arcs: 4 });
    });
    return f;
  };
  front(a, p1, 0.3, [[3.9, 2, 2.8], [4.2, 2, 2.9], [5.6, 3, 4.1], [4.2, 2, 2.7], [3.9, 2, 2.7], [3.9, 2, 2.8], [5.1, 2, 2.8]]);
  front(p2, c, 0.45, [...Array(8).fill([3.7, 2]), [3.85, 0, 2.9], [3.85, 0, 2.9], ...Array(3).fill([7.3, 0, 6.2])], 2.5);

  // The corner: a porch below, an arcade over it, then tall windows round the bow.
  const g0 = (Math.atan2(p1[1] - o[1], p1[0] - o[0]) * 180) / Math.PI, turn = ((Math.atan2(p2[1] - o[1], p2[0] - o[0]) * 180) / Math.PI - g0 + 720) % 360;
  const drum = bow(o, R, g0, g0 + turn, 3);
  drum.slice(1).forEach((q, i) => new Front(kit, drum[i], q, { ...look, levels: [6.3, ...LEVELS.slice(1)] }).bays([[1, [wins(1, { w: 0.85, h: 3.1, sill: 1.1, head: 2, ring: 0.18, columns: "all", columnSkin: FINE, course: true }), wins(1, { w: 0.95, h: 2.95, sill: 0.4, head: 2, ring: 0.2, label: true, course: true }), wins(1, { w: 0.95, h: 6.55, sill: 0.35, head: 2, up: 4, ring: 0.18, label: true, panels: [[2.3, 3.7, BRICK]], course: true }), wins(1, { w: 0.95, h: 2.05, sill: 0.6, lintel: "long", course: true })]]]));
  const mid = ((g0 + turn / 2) * Math.PI) / 180, cut = (x, out) => [o[0] + out * Math.cos(mid) - x * Math.sin(mid), o[1] + out * Math.sin(mid) + x * Math.cos(mid)];
  const d0 = cut(-1.75, R + 0.1), d1 = cut(1.75, R + 0.1), low = [p1, d0, d1, p2];
  for (const i of [0, 2]) kit.wall(low[i], low[i + 1], 6.3, kit.facade({ on: "ashlar", paint: "terracotta", foot: "wall" }), { relief: false });
  const door = new Front(kit, d0, d1, { ...look, levels: [0, 6.3], skin: STONE });
  door.bays([[1, [entry({ w: 1.8, h: 4.4, sill: 1.1, back: 1, ring: 0.55, ringOut: 0.2, inside: FINE, columns: "all", columnSkin: FINE })]]]);
  kit.flat([...low, o], 6.3, FINE);
  kit.fine(() => {
    kit.band(low, 6.2, 7.2, 0.24, FINE, { closed: false });
    kit.letters("SEATTLE NATIONAL BANK", door.at(0.1), door.at(door.l - 0.1), 6.5, 0.4, { ink: "black", out: 0.27 });
    for (const [y0, y1, out] of [[11.85, 12.15, 0.26], [16.25, 16.55, 0.24], [24.4, 24.9, 0.26]]) kit.band(drum, y0, y1, out, FINE, { closed: false });
    // The head of a lion over the door, as a boss of stone.
    const q = door.p(door.l / 2, 0, 0.28);
    kit.lathe(q, [[0.1, 5.45], [0.3, 5.6], [0.33, 5.8], [0.2, 5.98], [0, 6.05]], { sides: 8, skin: FINE });
    const [s, t] = [door.at(door.l / 2, 0.05), door.at(door.l / 2, 1.05)];
    kit.steps(s, [t[0] - s[0], t[1] - s[1]], { wide: 3, top: 1.1, skin: "terracotta", solid: true });
  });
  kit.walls(drum, TOP - 28.2, kit.facade({ on: "brick", paint: "brick" }), { from: 28.2, foot: 0, open: true, relief: false });
  kit.cornice([a, ...drum, c], 27.8, { high: 0.8, out: 0.5, skin: "terracotta", style: "dentil", closed: false });
  // The wall on the alley: fourteen windows on a floor and two painted signs, from photograph KD.
  const alley = new Front(kit, e, a, { ...look, levels: [0, 8.4, 12.25, 16.1, 19.95, 23.8], deep: 0.15 });
  const sash = wins(1, { w: 1, h: 2.35, sill: 0.75, head: 1, up: 2 });
  alley.rect(0, alley.l, 0, 8.4, BRICK);
  for (const y of [8.4, 12.25, 16.1, 19.95, 23.8]) strip(alley, y, y + 3.85, [2, 4.1, 6.4, 8.8, 11, 13.4, 15.5, 18.4, 20.5, 23.1, 25.3, 27.9, 30, 32.5].map((x) => [x, sash]));
  alley.rect(0, alley.l, 27.65, TOP, BRICK);
  kit.fine(() => {
    kit.letters("DEPOSIT AND AUXILIARY SAVINGS BANK", alley.at(8), alley.at(alley.l - 1), 28.65, 0.85, { ink: "white", board: "brick", out: 0.03 });
    kit.letters("HOMER M. HILL PUBLISHING CO.", alley.at(14), alley.at(26.5), 24, 0.5, { ink: "white", board: "brown", out: 0.05 });
  });
  kit.wall(c, e, TOP, kit.facade({ on: "brick", paint: "brick", foot: "stone" }));
  roofOver(kit, [a, ...drum, c, e], TOP - 1, { parapet: 1, huts: [], lights: [], chimneys: [] });
  kit.at({ at: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 + 2], z: 0 }, () => {
    kit.box([-3, -4, TOP - 1], [3, 4, TOP], "tinroof/tin", { top: false });
    kit.gable([-3, -4, 3, 4], TOP, 0.9, { along: "v", over: 0.08, skin: "glass/slate", trim: "tin" });
    kit.box([5, 2, TOP - 1], [9, 6, TOP + 1.8], "tinroof/tin");
  });
  kit.cylinder(o, TOP - 1, TOP + 10, 0.09, 0.04, { sides: 6, skin: "plain/white" });
});

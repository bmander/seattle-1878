// The Seattle National Bank Building at Occidental Avenue and Yesler Way, by John Parkinson,
// 1890 to 1892, later the Interurban Building. All of one red: sandstone from Colorado below,
// brick above. Great arches hold the ground and second floor, over them runs a floor of small
// arches, then two floors between tall piers and an attic of square windows. The round corner
// has the door of the bank. The front on Occidental Avenue follows photographs of 1891 and
// the 1920s; that on Yesler Way is seen at a slant and taken to be like it.
import { register } from "./index.js";
import { strip } from "./pioneer-square-parts.js";
import { Front, blank, bow, entry, rear, ringOf, roofOver, wins } from "./street-front.js";

const BRICK = "brick/brick", STONE = "ashlar/terracotta", FINE = "plain/terracotta", TOP = 25.6;
const LEVELS = [0, 9.5, 13, 21, 24];

register("seattle-national-bank", (kit, record, plan) => {
  // The first edge is Yesler Way, from the alley to the corner, the second Occidental Avenue.
  const ring = ringOf(plan.q), [a, b, c, e] = ring, R = 3.1;
  const look = { levels: LEVELS, skin: BRICK, stone: STONE, foot: STONE, high: TOP, lit: 0.22, wood: "maroon" };
  const toward = (p, q, m) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) * m) / l, p[1] + ((q[1] - p[1]) * m) / l]; };
  const p1 = toward(b, a, R), p2 = toward(b, c, R), o = [p1[0] + p2[0] - b[0], p1[1] + p2[1] - b[1]];
  const pair = [
    wins(2, { w: 1.02, pitch: 1.42, h: 2.55, sill: 0.45, head: 2, ring: 0.2, label: true, columns: true, columnSkin: FINE, course: true }),
    { ...wins(2, { w: 1.08, pitch: 1.42, h: 7, sill: 0.35, head: 2, up: 4, ring: 0.18, label: true, panels: [[2.75, 3.7, BRICK]], deep: 0.32, course: true }) },
    wins(2, { w: 1.05, pitch: 1.42, h: 2, sill: 0.45, lintel: "long", course: true }),
  ];
  // Glass from the street to the arch, with a stall board, a sign band and doors.
  const arch = (w) => wins(1, { w, h: w > 3 ? 8.5 : 8.2, sill: 0.02, across: w > 3 ? 4 : 2, up: 4, posts: w > 3 ? 4 : 2, head: 2, ring: 0.42, ringSkin: BRICK, label: true, deep: 0.55, ledge: false, panels: [[0, 0.55, "plain/maroon"], [3.9, 4.9, "plain/maroon"]], lit: 0.4 });
  const slit = [{ ...wins(1, { w: 0.75, h: 3, sill: 5.3, head: 2, ring: 0.2 }) }, wins(1, { w: 0.75, h: 2.45, sill: 0.45, head: 2, ring: 0.18 }), wins(1, { w: 0.7, h: 6.8, sill: 0.45, head: 2, up: 4, ring: 0.18, panels: [[2.7, 3.6, BRICK]] }), wins(1, { w: 0.75, h: 2, sill: 0.45, lintel: true })];
  const pier = (w) => [w, Array(4).fill(blank())];

  // Under the pairs of windows the arches keep a rhythm of their own, so the two are laid out apart.
  const front = (p, q, turn) => {
    const f = new Front(kit, p, q, look), l = f.l, end = 2, near = 0.5, rest = l - end - near, upper = [], lower = [];
    const n = 8, cell = [rest / n, [null, ...pair]];
    upper.push(pier(near).map((v, i) => (i ? [null, ...v.slice(1)] : v)), ...Array(n).fill(cell), [end, [null, ...slit.slice(1)]]);
    const wide = rest * 0.74 / 3, small = rest * 0.26 / 2;
    lower.push([near, [blank()]], [small, [arch(2.3)]], [small, [arch(2.3)]], ...Array(3).fill([wide, [arch(wide - 1.25)]]), [end, [slit[0]]]);
    if (turn) upper.reverse(), lower.reverse();
    f.bays(lower);
    const low = f.x;
    f.bays(upper);
    const up = f.x;
    f.rect(0, l, 24, TOP, BRICK);
    kit.fine(() => {
      for (const [y0, y1, out] of [[9.25, 9.5, 0.26], [12.8, 13, 0.22], [13.05, 13.2, 0.12], [20.75, 21, 0.24]]) f.course(y0, y1, out, FINE);
      f.row(0.05, l - 0.05, 20.45, 0.14, 0.12, FINE, { every: 0.3, high: 0.28 });
      for (const x of up.slice(1, -1)) {
        f.bar(x - 0.42, x + 0.42, 13.2, 20.45, 0.18, BRICK, { under: false });
        f.bar(x - 0.46, x + 0.46, 20.1, 20.45, 0.26, FINE);
        f.bar(x - 0.3, x + 0.3, 21, 24, 0.1, BRICK, { under: false });
      }
      for (const x of low.slice(1, -1)) {
        f.bar(x - 0.52, x + 0.52, 0, 6.1, 0.16, STONE, { under: false });
        f.bar(x - 0.6, x + 0.6, 6.1, 6.45, 0.24, FINE);
        f.bar(x - 0.6, x + 0.6, -0.2, 0.8, 0.26, FINE);
      }
      for (let i = 0; i + 1 < low.length; i++) if (low[i + 1] - low[i] > 5) {
        const h = (low[i] + low[i + 1]) / 2, q = (x, y, out) => f.p(x, y, out - 0.55);
        kit.bar(q, h - 0.75, h + 0.75, 0, 2.6, 0.24, "plain/maroon");
        f.glass(h, 0.8, 1.3, 1.7, { across: 2, up: 1, out: -0.28, lit: 0.6 });
        if (i % 2) f.awning(h - 2, h + 2, 3.9, 1.7);
      }
      f.row(0.3, l - 0.3, 25.35, 0.5, 0.05, FINE, { every: 1.75, high: 0.35 });
    });
    return f;
  };
  front(a, p1, true);
  front(p2, c, false);

  // The corner: a porch below, an arcade over it, then tall windows round the bow.
  const g0 = (Math.atan2(p1[1] - o[1], p1[0] - o[0]) * 180) / Math.PI, turn = ((Math.atan2(p2[1] - o[1], p2[0] - o[0]) * 180) / Math.PI - g0 + 720) % 360;
  const drum = bow(o, R, g0, g0 + turn, 3);
  drum.slice(1).forEach((q, i) => new Front(kit, drum[i], q, { ...look, levels: [5.4, ...LEVELS.slice(1)] }).bays([[1, [wins(1, { w: 0.85, h: 2.5, sill: 0.8, head: 2, ring: 0.18, columns: "all", columnSkin: FINE, course: true }), wins(1, { w: 0.95, h: 2.55, sill: 0.45, head: 2, ring: 0.2, label: true, course: true }), wins(1, { w: 0.95, h: 7, sill: 0.35, head: 2, up: 4, ring: 0.18, label: true, panels: [[2.75, 3.7, BRICK]], course: true }), wins(1, { w: 0.95, h: 2, sill: 0.45, lintel: "long", course: true })]]]));
  const mid = ((g0 + turn / 2) * Math.PI) / 180, cut = (x, out) => [o[0] + out * Math.cos(mid) - x * Math.sin(mid), o[1] + out * Math.sin(mid) + x * Math.cos(mid)];
  const d0 = cut(-1.75, R + 0.1), d1 = cut(1.75, R + 0.1), low = [p1, d0, d1, p2];
  for (const i of [0, 2]) kit.wall(low[i], low[i + 1], 5.4, kit.facade({ on: "ashlar", paint: "terracotta", foot: "wall" }), { relief: false });
  const door = new Front(kit, d0, d1, { ...look, levels: [0, 5.4], skin: STONE });
  door.bays([[1, [entry({ w: 2.1, h: 4.5, back: 1, ring: 0.55, ringOut: 0.2, inside: FINE, columns: "all", columnSkin: FINE })]]]);
  kit.flat([...low, o], 5.4, FINE);
  kit.fine(() => {
    kit.band(low, 5.1, 5.45, 0.24, FINE, { closed: false });
    kit.letters("SEATTLE NATIONAL BANK", door.at(0.1), door.at(door.l - 0.1), 5.14, 0.27, { ink: "black", out: 0.27 });
    for (const [y0, y1, out] of [[9.25, 9.5, 0.26], [12.8, 13, 0.22], [20.75, 21, 0.24]]) kit.band(drum, y0, y1, out, FINE, { closed: false });
    // The head of a lion over the door, as a boss of stone.
    const q = door.p(door.l / 2, 0, 0.28);
    kit.lathe(q, [[0.1, 4.55], [0.34, 4.7], [0.38, 4.95], [0.2, 5.15], [0, 5.2]], { sides: 8, skin: FINE });
    const [s, t] = [door.at(door.l / 2, 0.05), door.at(door.l / 2, 1.05)];
    kit.steps(s, [t[0] - s[0], t[1] - s[1]], { wide: 2.6, top: 0, skin: "terracotta", solid: true });
  });
  kit.walls(drum, TOP - 24, kit.facade({ on: "brick", paint: "brick" }), { from: 24, foot: 0, open: true, relief: false });
  kit.cornice([a, ...drum, c], 23.75, { high: 0.75, out: 0.5, skin: "terracotta", style: "dentil", closed: false });
  // The wall on the alley: fourteen windows on a floor and two painted signs, from photograph KD.
  const alley = new Front(kit, e, a, { ...look, levels: [0, 4.3, 8.15, 12, 15.85, 19.7], deep: 0.15 });
  const sash = wins(1, { w: 1, h: 2.35, sill: 0.75, head: 1, up: 2 });
  alley.rect(0, alley.l, 0, 4.3, BRICK);
  for (const y of [4.3, 8.15, 12, 15.85, 19.7]) strip(alley, y, y + 3.85, [2, 4.1, 6.4, 8.8, 11, 13.4, 15.5, 18.4, 20.5, 23.1, 25.3, 27.9, 30, 32.5].map((x) => [x, sash]));
  alley.rect(0, alley.l, 23.55, TOP, BRICK);
  kit.fine(() => {
    kit.letters("DEPOSIT AND AUXILIARY SAVINGS BANK", alley.at(8), alley.at(alley.l - 1), 24.4, 0.75, { ink: "white", board: "brick", out: 0.03 });
    kit.letters("HOMER M. HILL PUBLISHING CO.", alley.at(14), alley.at(26.5), 19.75, 0.5, { ink: "white", board: "brown", out: 0.05 });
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

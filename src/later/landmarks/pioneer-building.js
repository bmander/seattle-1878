// The Pioneer Building on Pioneer Place, by Elmer Fisher, begun in 1889 and finished in 1892.
//
// The front on First Avenue is measured on a photograph of about 1909 that looks straight
// at it, scaled by the 35.1 m of the lot and the 94 feet that the insurance map of 1893
// gives for its height. From the north: a bay of four windows, one under a great arch, the
// tower between two shafts of rough drums, another arch, a bay of two, and the round oriel
// over the door at the corner. The tower came down after the earthquake of 1949, and its
// top follows two photographs from Yesler Way and Cherry Street. The front on James Street
// is seen only at a slant: the oriel in its middle is on the map, its bays are arranged
// after those of First Avenue. The two walls behind are guesses.
import { register } from "./index.js";
import { Front, ball, blank, bow, entry, rear, ringOf, roofOver, shop, span, wins } from "./street-front.js";

const LEVELS = [0, 5.7, 9.9, 14.5, 18.4, 22.4, 25.1], EAVE = 25.1, TOP = 28.6;
const BRICK = "brick/brick", ROCK = "rustic/granite", RED = "plain/terracotta", SMOOTH = "plain/granite";

register("pioneer-building", (kit, record, plan) => {
  const [a, b, c, e] = ringOf(plan.q), w = b[0] - a[0];
  const R = 2.3, corner = [b[0] - R, b[1] + R], look = { levels: LEVELS, skin: BRICK, stone: "ashlar/terracotta", foot: ROCK, high: TOP, lit: 0.22 };

  // ---- the kinds of bays, each a list of shares and cells
  const pier = (x) => [x, [blank(ROCK), ...Array(5).fill(blank())]];
  const store = (o = {}) => shop({ skin: ROCK, stone: "ashlar/granite", h: 4.7, wood: "bottle", ...o });
  const row = (n) => [
    wins(n, { w: 0.86, h: 3.1, sill: 0.42, lintel: "long" }),
    wins(n, { w: 0.86, h: 2.85, sill: 0.95, course: true }),
    wins(n, { w: 0.86, h: 2.2, sill: 0.75, lintel: "long" }),
    wins(n, { w: 0.86, h: 2.75, sill: 0.4, head: 2, ring: 0.24, label: true, course: true }),
    wins(n, { w: 0.86, h: 2.05, sill: 0.25, lintel: "long" }),
  ];
  const narrow = [
    wins(1, { w: 0.6, h: 3.1, sill: 0.42, lintel: true }),
    wins(1, { w: 0.6, h: 2.85, sill: 0.95, head: 2, ring: 0.16, course: true }),
    wins(1, { w: 0.6, h: 2.2, sill: 0.75, lintel: true }),
    wins(1, { w: 0.62, h: 2.1, sill: 0.4, head: 2, ring: 0.2, course: true }),
    wins(1, { w: 0.7, h: 2.05, sill: 0.25 }),
  ];
  const middle = [
    wins(1, { w: 2.9, h: 3.1, sill: 0.42, across: 3, posts: 3, lintel: true }),
    wins(3, { w: 0.86, h: 2.85, sill: 0.95, head: 2, pitch: 1.06, ring: 0.1, columns: true, course: true }),
    wins(1, { w: 2.9, h: 2.2, sill: 0.75, across: 3, posts: 3, lintel: true }),
    wins(1, { w: 2.9, h: 3.05, sill: 0.4, across: 3, head: 2, posts: 3, ring: 0.36, label: true, course: true }),
    wins(2, { w: 0.86, h: 2.05, sill: 0.25, lintel: "long" }),
  ];
  // A shop runs under the three parts of an arched bay.
  const arched = (l, o) => [[l * 0.19, [blank(ROCK), ...narrow]], [l * 0.62, [store({ w: l * 0.62 - 0.02, ...o }), ...middle]], [l * 0.19, [blank(ROCK), ...narrow]]];

  // ---- First Avenue
  const front = new Front(kit, a, [b[0] - R, b[1]], look);
  const dark = blank("brick/darkbrick"), tower = [entry({ w: 3.1, h: 4.85, skin: ROCK, back: 2.2, inside: SMOOTH }), wins(4, { w: 0.52, h: 2.15, sill: 0.5, head: 2, pitch: 0.92, skin: ROCK, columns: "all", columnSkin: SMOOTH, stone: "plain/granite" }), dark, dark, dark, dark];
  front.bays([pier(0.9), [5.7, [store({ w: 5.3 }), ...row(4)]], pier(1.1), ...arched(6), pier(0.85), [4.3, tower], pier(0.9), ...arched(6.2), pier(1.3), [2.8, [store({ w: 2.2 }), ...row(2)]], pier(2.75)]);
  const T0 = front.x[7], T1 = front.x[8];

  // ---- James Street, uphill from the corner
  const side = new Front(kit, [b[0], b[1] + R], c, look), high = store({ sill: 0.9, h: 3.8, door: null });
  side.bays([pier(2.75), [2.8, [store({ w: 2.2 }), ...row(2)]], pier(1), ...arched(5.7), pier(1), [4.4, [store({ w: 2.6 }), wins(3, { w: 0.8, h: 3.1, sill: 0.42, lintel: "long" }), dark, dark, dark, dark]], pier(1), ...arched(5.7, { sill: 0.9, h: 3.8, door: null }), pier(1), [5.2, [high, ...row(4)]], pier(0.85)]);
  const S = (side.x[7] + side.x[8]) / 2;

  // Piers in relief, courses and friezes of both fronts.
  const relief = (f, piers) => kit.fine(() => {
    for (const [i, out] of piers) {
      const [x0, x1] = [f.x[i], f.x[i + 1]];
      f.bar(x0 + 0.06, x1 - 0.06, 5.7, 25.6, out, BRICK, { under: false });
      f.bar(x0 - 0.02, x1 + 0.02, 0, 5.3, 0.22, ROCK, { under: false });
      f.bar(x0 - 0.06, x1 + 0.06, 4.9, 5.35, 0.34, SMOOTH);
      for (const y of [9.7, 14.2, 18.05, 22]) f.bar(x0, x1, y, y + 0.26, out + 0.08, RED);
      f.bar(x0 + 0.02, x1 - 0.02, 22.3, 22.9, out + 0.16, RED);
    }
    for (const [y0, y1, out] of [[5.45, 5.75, 0.28], [9.62, 9.8, 0.1], [14.15, 14.32, 0.14], [14.62, 14.95, 0.16], [18.1, 18.4, 0.14], [22.2, 22.42, 0.2], [25, 25.2, 0.14]]) f.course(y0, y1, out, y0 < 6 ? SMOOTH : RED);
    // Panels below the windows of the third floor, small blind arches in the arched bays.
    for (let i = 0; i + 1 < f.x.length; i++) {
      const [x0, x1] = [f.x[i], f.x[i + 1]], l = x1 - x0;
      if (l > 4.2 || piers.some(([k]) => k === i)) continue;
      if (l > 3) f.arcade(x0 + 0.3, x1 - 0.3, 9.95, 0.62, 0.08, RED, 1.02);
    }
    f.arcade(0.2, f.l - 0.2, 25.35, 0.55, 0.1, RED, 0.62);
    f.row(0.1, f.l - 0.1, 26.1, 0.16, 0.12, RED, { every: 0.42 });
  });
  relief(front, [[0, 0.2], [2, 0.2], [10, 0.1], [14, 0.2], [16, 0.2]].filter(([i]) => i !== 10 && i < front.x.length - 1));
  relief(side, [[0, 0.2], [2, 0.2], [6, 0.2], [8, 0.2], [12, 0.2], [14, 0.2]].filter(([i]) => i < side.x.length - 1));

  // ---- the corner: a door below, the oriel from the third floor to the roof
  const bank = bow(corner, R, -90, 0, 3);
  bank.slice(1).forEach((q, i) => new Front(kit, bank[i], q, { ...look, levels: LEVELS.slice(1, 3) }).bays([[1, [wins(1, { w: 0.62, h: 2.3, sill: 0.6, head: 2, skin: ROCK, stone: "plain/granite", columns: "all" })]]]));
  // Below them the corner is cut off, with the porch of the bank in the cut.
  const cut = (x, out) => [corner[0] + (out + x) / Math.SQRT2, corner[1] + (x - out) / Math.SQRT2], d0 = cut(-1.55, 2.5), d1 = cut(1.55, 2.5), steps = [bank[0], d0, d1, bank[3]];
  for (const i of [0, 2]) kit.wall(steps[i], steps[i + 1], 5.7, kit.facade({ on: "rustic", paint: "granite", foot: "wall" }), { relief: false });
  new Front(kit, d0, d1, { ...look, levels: [0, 5.7] }).bays([[1, [entry({ w: 1.9, h: 4.3, skin: ROCK, back: 0.9, inside: SMOOTH, ring: 0.5, ringSkin: SMOOTH, columns: "all", columnSkin: SMOOTH })]]]);
  kit.flat([...steps, corner], 5.7, SMOOTH);
  kit.fine(() => kit.band(steps, 5.4, 5.75, 0.2, SMOOTH, { closed: false }));
  const oriel = bow(corner, 2.9, -127.5, 37.5, 5), heights = [10.3, 14.5, 18.4, 22.4, 25.1];
  oriel.slice(1).forEach((q, i) => {
    const f = new Front(kit, oriel[i], q, { ...look, levels: heights });
    f.bays([[1, [wins(1, { w: 0.95, h: 2.75, sill: 0.65, lintel: "long" }), wins(1, { w: 0.95, h: 2.2, sill: 0.75, lintel: "long" }), wins(1, { w: 0.95, h: 2.7, sill: 0.4, head: 2, ring: 0.24 }), wins(1, { w: 0.95, h: 2.05, sill: 0.25, lintel: "long" })]]]);
  });
  const crown = (path, from, corbel) => {
    kit.walls(path, TOP - EAVE - 0.9, kit.facade({ on: "brick", paint: "brick" }), { from: EAVE, foot: 0, open: true, relief: false });
    kit.flat(path, from, RED);
    kit.fine(() => {
      for (let i = 1; i < 5; i++) kit.band(path, from - i * 0.24, from - (i - 1) * 0.24, -0.12 - i * corbel, RED, { closed: false });
      for (const [z0, z1, out] of [[from, from + 0.35, 0.16], [14.1, 14.4, 0.12], [14.65, 14.95, 0.12], [18.1, 18.4, 0.12], [22.1, 22.4, 0.14], [25, 25.2, 0.12], [26.2, 26.45, 0.12]]) kit.band(path, z0, z1, out, RED, { closed: false });
    });
  };
  crown(oriel, 10.3, 0.2);
  // ---- the half round oriel in the middle of the James Street side
  const heart = side.at(S, -0.4), round = bow(heart, 2.05, -75, 75, 5);
  round.slice(1).forEach((q, i) => new Front(kit, round[i], q, { ...look, levels: heights }).bays([[1, [wins(1, { w: 0.62, h: 2.75, sill: 0.65 }), wins(1, { w: 0.62, h: 2.2, sill: 0.75 }), wins(1, { w: 0.62, h: 2.7, sill: 0.4, head: 2, ring: 0.18 }), wins(1, { w: 0.62, h: 2.05, sill: 0.25 })]]]));
  crown(round, 10.3, 0.22);

  // ---- the tower: a shallow bay between the shafts up to the eave, one storey above it
  const mid = (T0 + T1) / 2, deep = 5.6;
  const bay = [front.at(T0 + 0.12), front.at(T0 + 0.75, 0.75), front.at(T1 - 0.75, 0.75), front.at(T1 - 0.12)];
  bay.slice(1).forEach((q, i) => {
    const n = i === 1 ? 2 : 1, x = i === 1 ? 0.95 : 0.46;
    new Front(kit, bay[i], q, { ...look, levels: heights }).bays([[1, [wins(n, { w: x, h: 2.6, sill: 0.8, head: 2, ring: 0.16, columns: true }), wins(n, { w: x, h: 2.2, sill: 0.75, lintel: "long" }), i === 1 ? wins(1, { w: 1.9, h: 2.75, sill: 0.4, across: 2, head: 2, posts: 2, ring: 0.24 }) : wins(n, { w: x, h: 2.1, sill: 0.4, head: 2, ring: 0.16 }), wins(n, { w: x, h: 2.05, sill: 0.25, lintel: "long" })]]]);
  });
  kit.flat(bay, 25.1, RED);
  kit.flat(bay, 10.3, RED);
  kit.fine(() => {
    for (let i = 1; i < 4; i++) kit.band(bay, 10.3 - i * 0.24, 10.3 - (i - 1) * 0.24, -0.1 - i * 0.16, SMOOTH, { closed: false });
    for (const [z0, z1] of [[10.3, 10.75], [14.1, 14.35], [18.1, 18.35], [22.1, 22.4], [24.9, 25.25]]) kit.band(bay, z0, z1, 0.1, RED, { closed: false });
    kit.arch(front.a, front.b, { at: mid, foot: 0, wide: 3.1, high: 4.85, thick: 0.82, out: 0.42, skin: ROCK, sides: 14, head: 2 });
    for (const k of [-1, 1]) {
      const x = mid + k * 2.05;
      for (const o of [-0.26, 0.26]) front.column(x + o, 0.3, 3.1, 0.19, 0.12, SMOOTH, 10);
      front.bar(x - 0.62, x + 0.62, 3.1, 3.4, 0.66, SMOOTH);
      front.bar(x - 0.62, x + 0.62, -0.4, 0.3, 0.66, SMOOTH);
    }
    kit.letters("PIONEER BUILDING", front.at(T0 + 0.25), front.at(T1 - 0.25), 5.78, 0.42, { ink: "black", out: 0.36 });
    kit.steps([...front.at(mid, 0.05)], [0, -1], { wide: 3, top: 0, skin: "granite", solid: true });
  });
  // The shafts are drums of rough stone, wider and narrower by turns, and end in pinnacles.
  const ridge = 33.2;
  for (const x of [T0 - 0.42, T1 + 0.45]) {
    const at = front.at(x, 0.12);
    kit.cylinder(at, -1, ridge, 0.42, 0.4, { sides: 8, skin: ROCK });
    kit.fine(() => {
      const rows = [];
      for (let z = 0; z < ridge; z += 0.62) rows.push([0.46, z], [0.56, z + 0.1], [0.56, z + 0.36], [0.46, z + 0.46]);
      kit.lathe(at, [...rows, [0.3, ridge + 0.4], [0, ridge + 1.5]], { sides: 10, skin: ROCK });
    });
  }
  const t0 = front.at(T0 - 0.42), t1 = front.at(T1 + 0.45), t2 = [t1[0], t1[1] + deep], t3 = [t0[0], t0[1] + deep], box = [t0, t1, t2, t3];
  box.forEach((q, i) => {
    const n = i === 0 || i === 2 ? 4 : 4;
    new Front(kit, q, box[(i + 1) % 4], { ...look, levels: [EAVE, 28.8, 31.4], lit: 0.4 }).bays([[0.6, [blank(), blank()]], [4.4, i === 0 || i === 2 || i === 1 || i === 3 ? [wins(n, { w: 0.8, h: 2.5, sill: 0.7, lintel: "long" }), wins(n, { w: 0.62, h: 1.3, sill: 0.5, head: 2, ring: 0.16 })] : []], [0.6, [blank(), blank()]]]);
  });
  kit.cornice(box, 30.9, { high: 0.7, out: 0.3, skin: RED, style: "corbel" });
  const m = [(t0[0] + t2[0]) / 2, (t0[1] + t2[1]) / 2], half = (t1[0] - t0[0]) / 2;
  kit.pyramid(m, half * 2, 31.6, 9.2, { skin: "slateroof/slateroof", over: 0.25, trim: "terracotta", finial: 1.6, bell: 0 });
  // A steep gable with a window on each side of the spire.
  for (let i = 0; i < 4; i++) kit.at({ at: m, turn: i * 90 }, () => {
    const v = i % 2 ? -half : -deep / 2, l = 1.25;
    kit.plane([[-l, v - 0.05, 31.6], [l, v - 0.05, 31.6], [l, v - 0.05, 32.4], [0, v - 0.05, 35], [-l, v - 0.05, 32.4]], BRICK);
    for (const k of [-1, 1]) kit.quad(...(k < 0 ? [[-l - 0.1, v - 0.15, 32.3], [0, v - 0.15, 35.1], [0, v + 2, 35.1], [-l - 0.1, v + 1, 32.3]] : [[0, v - 0.15, 35.1], [l + 0.1, v - 0.15, 32.3], [l + 0.1, v + 1, 32.3], [0, v + 2, 35.1]]), "slateroof/slateroof");
    kit.wall([-0.4, v - 0.08], [0.4, v - 0.08], 1.5, kit.facade({ on: "glass", trim: "terracotta", bays: 1, storeys: 2, lit: 0.3 }), { from: 32, foot: 0, relief: false });
  });
  for (const q of [t2, t3]) {
    kit.cylinder(q, EAVE, ridge, 0.36, 0.34, { sides: 8, skin: ROCK });
    kit.spire(q, 0.4, ridge, 1.5, { sides: 8, over: 0.02, skin: ROCK, trim: "granite", finial: 0 });
  }

  // ---- the crown of the walls: a corbelled eave under a sloping apron, balls on the piers
  const eave = (f, x0, x1) => {
    if (x1 - x0 < 0.3) return;
    const path = [f.at(x0), f.at(x1)];
    f.rect(x0, x1, EAVE, 27.3, BRICK);
    kit.quad(f.p(x0, 27.3, 0.55), f.p(x1, 27.3, 0.55), f.p(x1, TOP, 0.05), f.p(x0, TOP, 0.05), "roof/redroof");
    kit.quad(f.p(x0, 27.05, 0.55), f.p(x1, 27.05, 0.55), f.p(x1, 27.3, 0.55), f.p(x0, 27.3, 0.55), RED);
    kit.quad(f.p(x0, 27.05, 0), f.p(x1, 27.05, 0), f.p(x1, 27.05, 0.55), f.p(x0, 27.05, 0.55), RED);
    kit.fine(() => {
      f.row(x0 + 0.05, x1 - 0.05, 26.55, 0.2, 0.34, RED, { every: 0.5, high: 0.5 });
      kit.band(path, TOP - 0.05, TOP + 0.12, 0.14, RED, { closed: false });
    });
  };
  eave(front, 0, T0 - 0.8);
  eave(front, T1 + 0.85, front.l - 1.7);
  eave(side, 1.7, S - 2);
  eave(side, S + 2, side.l);
  for (const path of [oriel, round]) {
    kit.band(path, 27.05, 27.3, 0.35, RED, { closed: false });
    const out = path.map((q, i) => q), o = path === oriel ? corner : heart;
    for (let i = 1; i < path.length; i++) {
      const far = (q, k, z) => [o[0] + (q[0] - o[0]) * k, o[1] + (q[1] - o[1]) * k, z];
      kit.quad(far(out[i - 1], 1.12, 27.3), far(out[i], 1.12, 27.3), far(out[i], 0.9, TOP), far(out[i - 1], 0.9, TOP), "roof/redroof");
    }
    kit.flat(path, TOP - 0.02, "tinroof/tin");
    kit.fine(() => {
      for (let i = 1; i < path.length; i++) {
        const far = (q) => [o[0] + (q[0] - o[0]) * 0.86, o[1] + (q[1] - o[1]) * 0.86, TOP];
        kit.screen(far(path[i - 1]), far(path[i]), 0.75, "ironrail", "iron");
      }
    });
  }
  kit.fine(() => {
    const posts = (f, list) => {
      for (const x of list) {
        f.bar(x - 0.3, x + 0.3, 25.4, TOP + 0.3, 0.34, BRICK);
        kit.box([f.at(x)[0] - 0.3, f.at(x)[1] - 0.3, TOP], [f.at(x)[0] + 0.3, f.at(x)[1] + 0.3, TOP + 0.35], RED);
        ball(kit, f.at(x), TOP + 0.35, 0.34, RED);
      }
    };
    posts(front, [0.4, front.x[2] + 0.55, front.x[13] + 0.65 > front.l ? front.l - 5 : (front.x[12] + front.x[13]) / 2]);
    posts(side, [(side.x[2] + side.x[3]) / 2, (side.x[12] + side.x[13]) / 2, side.l - 0.4]);
  });

  // ---- behind: plain walls, the roof with its two light courts and the hut of the stairs
  rear(kit, c, e, TOP - 0.7, { storeys: 6, first: 5.7, bays: 8 });
  kit.wall(e, a, TOP - 0.7, kit.facade({ on: "brick", paint: "brick", trim: "brick", foot: "stone" }), { top: [[plan.q.d, TOP], [0, TOP]] });
  const ring = [a, [b[0] - R, b[1]], [b[0], b[1] + R], c, e];
  roofOver(kit, ring, TOP - 0.9, { parapet: 0.88, lights: [[-w * 0.26, 3, 6, 10], [w * 0.24, 3, 6, 10]], huts: [[0, 6, 4, 5]], chimneys: [[-w / 2 + 0.6, 4], [-w / 2 + 0.6, 12], [w * 0.1, plan.q.d / 2 - 0.8], [w * 0.36, plan.q.d / 2 - 0.8]] });
});

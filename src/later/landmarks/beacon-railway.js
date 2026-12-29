// What the photographs of the cove and its wharves show from 1882 to 1885: BS, taken by
// Watkins from the coal wharf in September 1882, BX of 1884 and the panorama CG and CH.
//
// railway-mill-1882: the first saw mill of Stetson & Post, which burnt in 1885. The walls, the
// roof and the windows of the side to the harbour are measured in BS, the east gable, the
// stack and the boiler house in BX. The south side is a guess, nobody photographed it.
// railway-log-pond: the logs behind their boom before that mill. The boom and its piles stand
// where BS has them. Which log lies where is made up.
// cove-double-shed, grand-central-1884, hall-paulson-1884, hall-paulson-shed-1884 and railway-car-shop are measured from BX and
// CH together, 1.1 km away, where a pixel is 0.35 to 0.6 m. new-arlington-1884 is measured from BX.
// docs/research/beacon-railway.md has the numbers.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { gap, hall, lumber, pipe, slider } from "./works-parts.js";
import { door, opening, sides } from "./church-parts.js";

const { min, max, hypot, round, cos, sin, PI } = Math;
const SEA = -54.65;

// A chance of its own for each model, so that nothing moves when something else is added.
const dice = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const within = (ring, x, y) => ring.reduce((on, [a, b], i) => { const [c, d] = ring[(i + ring.length - 1) % ring.length]; return b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a ? !on : on; }, false);

// A hole in a board wall with a plain frame, without glass.
function hole(kit, a, b, x, y, w, h, trim = "weathered") {
  const p = kit.onWall(a, b);
  kit.quad(p(x - w / 2, y, 0.03), p(x + w / 2, y, 0.03), p(x + w / 2, y + h, 0.03), p(x - w / 2, y + h, 0.03), "plain/black");
  kit.fine(() => {
    const t = "plain/" + trim, m = 0.11;
    kit.bar(p, x - w / 2 - m, x - w / 2, y - m, y + h + m, 0.05, t);
    kit.bar(p, x + w / 2, x + w / 2 + m, y - m, y + h + m, 0.05, t);
    kit.bar(p, x - w / 2, x + w / 2, y - m, y, 0.05, t);
    kit.bar(p, x - w / 2, x + w / 2, y + h, y + h + m, 0.05, t);
  });
}

register("railway-mill-1882", (kit) => {
  const under = kit.oz;
  // Down to the bed of the bay, also at low water.
  kit.piles([-21, -7.2, 21, 7.2], 0, { every: 2.2, foot: -7 });
  kit.piles([-7, -25.5, 8, -7.6], 0, { every: 3, foot: -7 });
  kit.terrain = () => under - 0.1;
  const f = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", storeys: 2, first: 4, bays: 0, foot: "boards", corners: true });
  const [w, d, high, rise] = [42, 14.4, 7.3, 4.15], [front, right, back, left] = sides(-w / 2, -d / 2, w / 2, d / 2);
  hall(kit, { size: [w, d], high, rise, along: "u", facade: f, skin: "roof/weathered", over: 0.45, trim: "weathered" });
  // The nine small windows under the eave towards the harbour, in unequal steps, and four below.
  const at = (u) => w / 2 - u;
  for (const u of [18.9, 14, 9.5, 4.4, -0.6, -4.7, -8.65, -13.4, -18.1]) hole(kit, ...back, at(u), 5.15, 0.95, 1.55);
  for (const u of [-0.6, -8.65, -13.6, -18.2]) hole(kit, ...back, at(u), 1.65, 0.9, 1.45);
  hole(kit, ...back, at(5.2), 0.05, 0.95, 2.25);
  // The east gable, where the logs came in: three windows in BX, the fourth beside them is a guess.
  for (const v of [-0.4, 2.55, 5.7]) hole(kit, ...right, d / 2 + v, 4.4, 1, 1.5);
  hole(kit, ...right, d / 2 - 3.4, 4.4, 1, 1.5);
  gap(kit, ...right, d / 2 - 2.6, { wide: 5, high: 3.2 });
  // West gable: a window, a board nailed aslant over the wall, and a shed roof over the platform.
  hole(kit, ...left, d / 2 + 4.75, 5.65, 1.15, 1.65);
  const west = kit.onWall(...left);
  kit.beam(west(d / 2 - 1.9, 4.9, 0.12), west(d / 2 + 3.2, 8.5, 0.12), 0.08, 0.3, "timber/plank");
  const [u0, u1, v0, v1, z0, z1] = [-26.7, -21, -9.4, 6.4, 2.5, 5.15];
  kit.plane([[u0 - 0.35, v1 + 0.3, z0], [u0 - 0.35, v0 - 0.3, z0], [u1, v0 - 0.3, z1], [u1, v1 + 0.3, z1]].reverse(), "roof/weathered");
  kit.fine(() => {
    kit.plane([[u0 - 0.35, v1 + 0.3, z0 - 0.12], [u0 - 0.35, v0 - 0.3, z0 - 0.12], [u1, v0 - 0.3, z1 - 0.12], [u1, v1 + 0.3, z1 - 0.12]], "deck/weathered");
    kit.quad([u0 - 0.35, v1 + 0.3, z0 - 0.14], [u0 - 0.35, v0 - 0.3, z0 - 0.14], [u0 - 0.35, v0 - 0.3, z0 + 0.02], [u0 - 0.35, v1 + 0.3, z0 + 0.02], "plain/weathered");
    for (let i = 0; i <= 4; i++) kit.post([u0, v0 + 0.2 + ((v1 - v0 - 0.4) * i) / 4], 0, z0 - 0.1, 0.2, "timber/weathered");
  });
  // Its side towards the harbour is boarded, the front is open.
  kit.wall([u1, v1], [u0, v1], z0, { ...f, storeys: 1, first: 2.5 }, { top: [[0, z1], [u1 - u0, z0]].reverse() });
  kit.wall([u0, v1 - 0.12], [u1, v1 - 0.12], z0, { ...f, storeys: 1, first: 2.5 }, { top: [[0, z0], [u1 - u0, z1]].reverse() });
  gap(kit, ...left, d / 2 + 1, { wide: 5.4, high: 3 });
  // The way for the boards runs out of the open side on trestles.
  kit.fine(() => {
    for (const v of [-4.2, -1]) kit.beam([-22, v, 0.75], [-52, v * 0.7, 0.95], 0.22, 0.28, "timber/weathered");
    for (let u = -24; u > -52; u -= 3.4) { const s = 1 + ((u + 22) / 30) * 0.3; kit.beam([u, -4.6 * s, 0.6], [u, -0.6 * s, 0.6], 0.2, 0.22, "timber/weathered"); for (const v of [-4.2, -1]) kit.post([u, v * s], 0, 0.6, 0.2, "timber/weathered"); }
  });
  // The boiler house on the south side, its ridge across that of the mill, and the iron stack.
  hall(kit, { at: [0.5, -16.4], size: [11, 18], high: 3.9, rise: 2.3, along: "v", facade: { ...f, storeys: 1, bays: 2, window: "cottage" }, side: { ...f, storeys: 1, bays: 4, window: "cottage" }, skip: ["back"], skin: "roof/weathered", trim: "weathered" });
  pipe(kit, [-1.9, -9.4], 4.4, 15.5, { wide: 0.95, guys: 8, low: 6.4 });
  kit.smoke(-1.9, -9.4, 15.6, 0.3, { coal: true });
  // The steam goes off behind the west end in BS and BX.
  kit.smoke(-15.5, -12.5, 4, 1);
  // Four holes on the south side, a guess after those on the other.
  for (const u of [-17, -11, 12, 17]) hole(kit, ...front, u + w / 2, 5.15, 0.95, 1.5);
});

// The frame is that of the scene, moved to the record.
// Logs, rafts and booms afloat, in the frame of the scene moved to the record.
function floats(kit, record, chance) {
  const [X, Y] = record.at, sea = SEA - record.floor;
  const log = (p, q, r, z, skin, n = 7) => {
    const l = hypot(q[0] - p[0], q[1] - p[1]) || 1, s = [(p[1] - q[1]) / l, (q[0] - p[0]) / l];
    const ring = (o, k) => Array.from({ length: n }, (_, i) => { const a = PI / 2 + (i * 2 * PI) / n; return [o[0] - X + s[0] * r * k * cos(a), o[1] - Y + s[1] * r * k * cos(a), o[2] + r * k * sin(a)]; });
    const a = ring([...p, z], 1), b = ring([...q, z], 0.84);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (max(a[i][2], a[j][2]) > sea + 0.02) kit.quad(a[i], b[i], b[j], a[j], skin); }
    kit.fine(() => { kit.plane(a, "plain/tan"); kit.plane(b, "plain/tan"); });
  };
  const raft = (ring, way, { loose = 0, every = 1.5, long = [8, 17], sides = 7 }) => {
    const across = [-way[1], way[0]], s = ring.map(([x, y]) => x * across[0] + y * across[1]), t = ring.map(([x, y]) => x * way[0] + y * way[1]);
    for (let o = min(...s) + 0.6; o < max(...s); o += every * (0.6 + 0.8 * chance()))
      for (let a = min(...t) + 5 * chance(); a < max(...t); ) {
        const l = long[0] + (long[1] - long[0]) * chance(), r = 0.27 + 0.3 * chance() ** 2, turn = (chance() - 0.5) * loose * (chance() < 0.16 ? 4 : 1);
        const e = [way[0] * cos(turn) - way[1] * sin(turn), way[1] * cos(turn) + way[0] * sin(turn)], m = [(a + l / 2) * way[0] + o * across[0], (a + l / 2) * way[1] + o * across[1]];
        const [p, q] = [-1, 1].map((k) => [m[0] + (e[0] * l * k) / 2, m[1] + (e[1] * l * k) / 2]);
        // One that lies across the others rests on top of them.
        if (within(ring, ...p) && within(ring, ...q)) log(p, q, r, sea + r * 0.3 + (Math.abs(turn) > loose * 0.7 ? 0.45 : 0), chance() < 0.82 ? "log/weathered" : "log/brown", sides);
        a += l + 0.3 + 2 * chance();
      }
  };
  const boom = (line, r = 0.33) => line.slice(1).forEach((q, i) => {
    const p = line[i], n = max(1, round(hypot(q[0] - p[0], q[1] - p[1]) / 15)), at = (k) => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n];
    for (let k = 0; k < n; k++) log(at(k + 0.02), at(k + 0.98), r, sea + 0.1, "log/weathered");
  });
  return { sea, log, raft, boom };
}

register("railway-log-pond", (kit, record) => {
  const [X, Y] = record.at, chance = dice(1882), { sea, raft, boom, log } = floats(kit, record, chance);
  const front = [[-609, -888], [-631.5, -865.5], [-648.5, -855], [-666, -845], [-681, -837.5], [-691, -831.5], [-698.5, -828.5], [-707.5, -831], [-716.5, -832], [-723, -842.5], [-728, -858], [-732, -868]];
  kit.afloat(() => {
    boom([...front, [-748, -852.5], [-758, -870], [-739, -897]]);
    raft([...front.slice(0, 7).map(([x, y]) => [x - 1.2, y - 1.2]), [-703, -831], [-701, -850], [-692, -878], [-690, -905], [-668, -913], [-650, -904], [-630, -895], [-613, -891]], [-0.83, 0.56], { loose: 0.7, every: 0.95 });
    raft([[-700, -830.5], [-715.5, -833.5], [-721.5, -843], [-726.5, -858], [-731, -869], [-736, -893], [-721, -915], [-714, -910], [-711, -895], [-700, -872], [-701, -850]], [-0.5, 0.87], { loose: 0.55, every: 1.0 });
    raft([[-733, -868], [-747.5, -854], [-757, -870], [-739, -895.5], [-734, -884]], [-0.62, 0.78], { every: 1.9, long: [10, 20], loose: 0.05 });
  });
  // Timbers moored along the curve of the coal track, a frame with slabs across it and two long sticks beside each other.
  kit.afloat(() => {
    for (const [p, q, r] of [[[-684.8, -802.1], [-690.5, -804.3], 0.2], [[-690.5, -804.3], [-701.8, -791.9], 0.2], [[-703.7, -790.4], [-699.5, -790.6], 0.18], [[-701.8, -791.9], [-709.7, -784], 0.22], [[-709.7, -784], [-717.6, -776], 0.2], [[-701.2, -790.9], [-716.2, -776], 0.16]]) log(p, q, r, sea + 0.08, "log/weathered", 5);
    kit.fine(() => { for (let k = 0; k < 9; k++) { const t = k / 9 + 0.05, x = -690.3 - 9.6 * t, y = -803.6 + 10.6 * t; log([x, y], [x + 3 + 1.5 * chance(), y - 0.6 + 2.2 * chance()], 0.09, sea + 0.12, "log/weathered", 5); } });
  });
  // The piles that hold the boom, with their tops as BS has them.
  for (const [x, y, z] of [[-631.5, -865, -52], [-644, -857, -51.6], [-648, -854.5, -53.3], [-653, -852, -53.1], [-658, -849.5, -53.2], [-663, -846.5, -52.7], [-666, -845, -52.7], [-667.5, -844.5, -53], [-669, -844, -53.7], [-675, -839.5, -52.5], [-677, -839, -52], [-681.5, -836.5, -51.7], [-683, -835.7, -51.3], [-684, -835.2, -51.3], [-686, -834.2, -52], [-690.3, -832, -51.7], [-696.3, -828.5, -52.6], [-697.5, -828.2, -53], [-701.5, -829, -52.6], [-708, -831.2, -52.8], [-716.5, -833.6, -53], [-719.3, -836.4, -52.9], [-720, -836.6, -52.5], [-723, -843.4, -52.5], [-725.1, -850.4, -53.4], [-725.7, -851.4, -52.7], [-726.9, -856.4, -53.9], [-727.6, -858, -53], [-731.6, -868.5, -53.5], [-732.6, -868.7, -53.5], [-733.5, -869, -53.5], [-626, -910.6, -52.4], [-633.2, -917.3, -52.4], [-655.4, -923.6, -52.4], [-668.8, -927.6, -51.4], [-687.3, -899.5, -51.3]])
    kit.cylinder([x - X, y - Y], sea - 4, z - record.floor, 0.2, 0.17, { sides: 7, skin: "timber/pile" });
  // More piles stand up behind the lumber and beyond the platform, a guess in number and place.
  const row = (p, q, n, low, high) => { for (let i = 0; i < n; i++) { const k = (i + 0.8 * chance()) / n; kit.cylinder([p[0] + (q[0] - p[0]) * k - X, p[1] + (q[1] - p[1]) * k - Y], sea - 4, low + (high - low) * chance() - record.floor, 0.18, 0.15, { sides: 6, skin: "timber/pile", cap: false }); } };
  row([-638, -1000], [-692, -966], 26, -51.4, -49.6);
  row([-728, -944], [-778, -915], 14, -50.6, -48.9);
});

// Boards and slabs in open stacks, before the shed was built: on the wharf east of the mill and on the
// platform west of it. The frame is that of the scene, moved to the record.
register("railway-lumber-1882", (kit, record) => {
  const [X, Y] = record.at, chance = dice(77), z = kit.oz, t = (-32.5 * PI) / 180, [c, s] = [cos(t), sin(t)];
  kit.terrain = () => z;
  const heaps = (ring, share, tall) => {
    const at = ring.map(([x, y]) => [x * c + y * s, y * c - x * s]), [us, vs] = [at.map((q) => q[0]), at.map((q) => q[1])];
    for (let v = min(...vs) + 1.5; v < max(...vs); v += 2.9 + 1 * chance())
      for (let u = min(...us) + 1.5; u < max(...us); u += 2.7 + 0.8 * chance()) {
        const h = tall * (0.45 + 0.55 * chance());
        if (!within(at, u, v) || chance() > share) continue;
        kit.at({ at: [u * c - v * s - X, u * s + v * c - Y], turn: -32.5 + 8 * (chance() - 0.5) }, () => {
          if (chance() < 0.5) return lumber(kit, [0, 0], { high: h, long: 4.2, wide: 2.4, along: chance() < 0.7 ? "v" : "u" });
          // A heap of slabs, thrown one on the other.
          for (let i = 0; i < 6; i++) {
            const a = (chance() - 0.5) * 1.2 + PI / 2, l = 1.7 + 1 * chance(), y = 0.15 + h * 0.8 * (i / 6), o = [(chance() - 0.5) * 1.7, (chance() - 0.5) * 1.3];
            kit.beam([o[0] - cos(a) * l, o[1] - sin(a) * l, y], [o[0] + cos(a) * l, o[1] + sin(a) * l, y + 0.5 * chance()], 1, 0.3, i % 3 ? "timber/weathered" : "timber/plank", { ends: false });
          }
        });
      }
  };
  heaps([[-684, -960], [-655.5, -978], [-620, -926], [-634.5, -918], [-641, -925], [-646, -931.5], [-651.5, -937.5], [-661, -943], [-670, -942.5], [-678, -945]], 0.86, 2.9);
  heaps([[-731, -930], [-728, -922], [-739, -915.5], [-747, -920], [-750, -922]], 0.95, 3.3);
});

// The two sheds over the water below the hill at the left edge of BX and CH, of which the later mill of the
// Oregon Improvement Company took the place. Both are measured from the two pictures at once: a shed with an open
// front to the south east, and behind it a larger one whose roof runs far down on the side of the bay.
// u runs south east, v north east. The joint of the two is at u = 0.
register("cove-double-shed", (kit) => {
  const under = kit.oz, f = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, storeys: 1, foot: "boards", corners: true });
  const [L, W, back, left, right, top] = [22.6, 6.3, -22.2, -16.5, 9, 13.8], ridge = -4;
  kit.piles([back, left, 0, right], 0, { every: 2.6, foot: -6 });
  kit.piles([0, -W, L, W], 0, { every: 2.6, foot: -6 });
  kit.terrain = () => under - 0.1;
  // The front shed: walls, a dark inside with a floor and boards in it, and no gable wall.
  const [eave, high] = [7.5, 10.7];
  kit.wall([0, -W], [L, -W], eave, f);
  kit.wall([L, W], [0, W], eave, f);
  kit.wall([L - 0.15, -W + 0.12], [0.5, -W + 0.12], eave, "boards/black");
  kit.wall([0.5, W - 0.12], [L - 0.15, W - 0.12], eave, "boards/black");
  kit.wall([0.5, -W + 0.12], [0.5, W - 0.12], eave, "boards/black", { top: [[2 * W - 0.24, eave], [W - 0.12, high - 0.15], [0, eave]] });
  kit.quad([0, W, 0.06], [0, -W, 0.06], [L, -W, 0.06], [L, W, 0.06], "deck/weathered");
  kit.gable([0, -W, L, W], eave, high - eave, { along: "u", over: 0.4, ends: [0, 0.5], skin: "roof/weathered", trim: "weathered" });
  kit.beam([L - 0.1, -W, eave], [L - 0.1, W, eave], 0.2, 0.3, "timber/weathered");
  kit.fine(() => {
    for (const v of [-W + 0.15, 0, W - 0.15]) kit.post([L - 0.15, v], 0, v ? eave : high - 0.2, 0.26, "timber/weathered");
    for (let u = 3.5; u < L; u += 4.6) {
      kit.beam([u, -W, eave], [u, W, eave], 0.16, 0.26, "timber/brown");
      for (const s of [-1, 1]) kit.beam([u, s * W * 0.95, eave], [u, 0, high - 0.25], 0.12, 0.2, "timber/brown"), kit.beam([u, s * W * 0.5, eave], [u, s * 0.2, high - 0.5], 0.1, 0.14, "timber/brown");
    }
    for (const [u, v, h] of [[17, -3.6, 2.2], [18, 1.4, 2.9], [11, -3.4, 2.6], [11.4, 3, 1.8]]) lumber(kit, [u, v], { long: 5.2, wide: 2.3, high: h });
  });
  // The large shed: a gable to the south east, one eave high above the wharf and the other far down.
  const [low, near] = [4, 7], end = (a, b, flip) => {
    const t = [[0, low], [ridge - left, top], [right - left, near]], l = right - left;
    kit.wall(a, b, low, f, { top: (flip ? t.map(([x, z]) => [l - x, z]) : t.slice().reverse()) });
  };
  end([0, left], [0, right]);
  end([back, right], [back, left], true);
  kit.wall([back, left], [0, left], low, f);
  kit.wall([0, right], [back, right], near, f);
  const slope = (v0, z0, v1, z1) => {
    const k = (z1 - z0) / (v1 - v0), o = v0 < v1 ? -0.5 : 0.5, p = [v0 + o, z0 + o * k];
    const [a, b] = v0 < v1 ? [back - 0.4, 0.4] : [0.4, back - 0.4];
    kit.plane([[a, ...p], [b, ...p], [b, v1, z1 + 0.06], [a, v1, z1 + 0.06]], "roof/weathered");
    kit.fine(() => {
      kit.quad([a, p[0], p[1] - 0.18], [b, p[0], p[1] - 0.18], [b, ...p], [a, ...p], "plain/weathered");
      for (const u of [back - 0.4, 0.4]) kit.beam([u, p[0], p[1] - 0.08], [u, v1, z1 - 0.03], 0.05, 0.2, "plain/weathered");
    });
  };
  slope(left, low, ridge, top);
  slope(right, near, ridge, top);
  hole(kit, [0, left], [0, right], 4.4, 1, 1, 1.4);
  hole(kit, [0, right], [back, right], 6, 2, 1, 1.4);
  hole(kit, [0, right], [back, right], 16, 2, 1, 1.4);
  gap(kit, [back, right], [back, left], 13, { wide: 4, high: 3.6 });
});

// Grand Central Lodgings, Commercial and King, with a wholesale grocer below. Two pictures, BX and CH, give the same corners as
// the map of 1884 to 2 m, and the cornice at 13.8 m above the street. The map prints two storeys. BX shows two rows of tall
// windows over a high ground floor. The front is the side to the south east. The ground floor is a guess.
register("grand-central-1884", (kit) => {
  // The record has its front to the north west, so u runs south west and v south east.
  const [w, d, high] = [18.7, 32.5, 12.5], [alley, west, street, north] = sides(-w / 2, -d / 2, w / 2, d / 2);
  const f = kit.facade({ on: "clapboard", paint: "white", trim: "white", storeys: 3, first: 5.1, window: "tall", bays: 8, corners: true, foot: "posts", ground: "blank", door: 1 });
  kit.wall(...west, high, f);
  kit.wall(...alley, high, { ...f, bays: 5 });
  kit.wall(...north, high, f);
  // Three windows, a wide bay in the middle and three more.
  kit.wall(...street, high, { ...f, bays: 7, ground: "shop", door: 3 });
  const p = kit.onWall(...street, 5.6), mid = w / 2;
  kit.fine(() => { for (const y of [0, 3.65]) { kit.bar(p, mid - 1.35, mid + 1.35, y - 0.35, y + 2.75, 0.55, "boards/white"); kit.quad(p(mid - 1.1, y + 0.35, 0.57), p(mid + 1.1, y + 0.35, 0.57), p(mid + 1.1, y + 2.35, 0.57), p(mid - 1.1, y + 2.35, 0.57), "plain/black"); for (const x of [-1.1, -0.04, 1.02]) kit.bar(p, mid + x, mid + x + 0.08, y + 0.35, y + 2.35, 0.6, "plain/white"); } });
  const path = [alley[0], alley[1], street[0], street[1]];
  kit.cornice(path, high, { high: 1.25, out: 0.7, skin: "white", style: "bracket", every: 1.4 });
  kit.flat(path, high + 0.9, "tarroof/tar");
  for (const [u, v] of [[4, -9], [-4.5, 3], [4.5, 10]]) kit.chimney([u, v], high + 0.8, high + 2.4, { wide: 0.7, deep: 0.5 });
});

// The furniture factory of Hall & Paulson on the wharf, five roofs after the map of 1884. The eaves of the two parts to the
// south east and the roof over them are measured in BX and CH, whose corners fall within 3 m of the map. Heights of the parts
// behind and all windows are guesses after the printed number of storeys. u runs south west and v south east.
register("hall-paulson-1884", (kit) => {
  const f = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", window: "cottage", foot: "posts", corners: true, bays: 0, storeys: 1 });
  const roof = { skin: "roof/weathered", trim: "weathered", over: 0.35 };
  const at = (l, a, r, b, high, more) => mass({ at: [(l + r) / 2, (a + b) / 2], size: [r - l, b - a], high, ...roof, ...more });
  kit.body([
    at(-18.9, -19.6, -9, -1.1, 5.6, { ridge: "in", rise: 1.9, storeys: 2 }),
    at(-9, -11, 19.1, -3.9, 3.9, { ridge: "across", rise: 1.8 }),
    at(-3.9, -17.6, 19.1, -11, 3.6, { ridge: "across", rise: 1.7 }),
    at(-13.9, -1.1, -7.8, 7.4, 5.4, { ridge: "in", rise: 1.5, storeys: 2 }),
    at(-9, -3.9, 17, 6.6, 4.2, { ridge: "across", rise: 2.2 }),
    at(-7.9, 6.6, 4.35, 17.5, 5, { ridge: "across", rise: 2.1, storeys: 2 }),
    at(4.35, 6.6, 18.9, 14.5, 5.6, { ridge: "across", rise: 1.25, storeys: 2 }),
    // The kiln at the corner.
    at(19.1, -10.4, 22.3, -4.6, 5.4, { roof: "lean", up: "left", rise: 1.1 }),
  ], { dress: ({ side, mass: m, long }) => ({ ...f, first: m.storeys > 1 ? 2.9 : 0, bays: side === "back" && m.f === 6.6 ? 0 : Math.round(long / 3.6) }) });
  // The side to the water shows no window in BX. A dark door, and the boards of the two parts.
  slider(kit, [4.35, 17.5], [-7.9, 17.5], 5.4, { wide: 2.6, high: 3 });
  slider(kit, [-9, -19.6], [-9, -1.1], 6, { wide: 2.8, high: 3 });
  pipe(kit, [2.1, 2], 5.6, 10, { wide: 0.75, guys: 6, low: 6 });
  kit.smoke(2.1, 2, 10.1, 0.35, { coal: true });
  kit.sign("HALL & PAULSON", [-18.9, -19.6], [-9, -19.6], 5.2, 0.9, { board: "white", ink: "black" });
});

// The lumber shed of the same factory, two arms on piles, boarded to the water and open to the yard. Its eave at 2.1 m
// is measured from BX and CH.
register("hall-paulson-shed-1884", (kit) => {
  const f = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, storeys: 1, foot: "posts" });
  const [l, r, a, b, c, e] = [-24, 23.6, -11.7, 11.7, 15.6, 3.9], eave = 2.5, rise = 2.4;
  kit.wall([r, a], [r, b], eave, f);
  kit.wall([r, b], [l, b], eave, f);
  kit.wall([l, b], [l, e], eave, f, { gable: rise });
  kit.wall([c, a], [r, a], eave, f, { gable: rise });
  kit.quad([r - 0.12, b, 0], [r - 0.12, a, 0], [r - 0.12, a, eave], [r - 0.12, b, eave], "boards/brown");
  kit.quad([l, b - 0.12, 0], [r, b - 0.12, 0], [r, b - 0.12, eave], [l, b - 0.12, eave], "boards/brown");
  // Two gable roofs that meet at the corner in a hip and a valley.
  const x = (c + r) / 2, y = (e + b) / 2, z = eave + rise, o = 0.4, k = rise / ((b - e) / 2), low = eave - o * k, skin = "roof/weathered";
  kit.plane([[r + o, b + o, low], [l - o, b + o, low], [l - o, y, z], [x, y, z]].reverse(), skin);
  kit.plane([[l - o, e - o, low], [c - o, e - o, low], [x, y, z], [l - o, y, z]], skin);
  kit.plane([[r + o, a - o, low], [r + o, b + o, low], [x, y, z], [x, a - o, z]], skin);
  kit.plane([[c - o, e - o, low], [c - o, a - o, low], [x, a - o, z], [x, y, z]], skin);
  kit.fine(() => {
    for (let u = l + 0.2; u < c; u += 4.3) kit.post([u, e], 0, eave, 0.2, "timber/weathered");
    for (let v = a + 0.2; v < e; v += 3.8) kit.post([c, v], 0, eave, 0.2, "timber/weathered");
    kit.beam([l, e, eave], [c, e, eave], 0.18, 0.24, "timber/weathered");
    kit.beam([c, a, eave], [c, e, eave], 0.18, 0.24, "timber/weathered");
    for (let u = l + 3.5; u < r - 9; u += 5.4) lumber(kit, [u, y + 0.6], { long: 4.6, wide: 3.4, high: 1.4 + 0.8 * kit.rand() });
    for (let v = a + 3.5; v < e; v += 5) lumber(kit, [x + 0.6, v], { long: 4.2, wide: 3.4, high: 1.4 + 0.8 * kit.rand(), along: "v" });
  });
});

// The car shop of the Columbia & Puget Sound Railroad, after the map of 1888. BX has its gable to the cove, 7.4 m high, with a
// dark opening in it, and the wing beside it. u runs south east along the shop.
register("railway-car-shop", (kit) => {
  const f = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", window: "mill", foot: "posts", corners: true, bays: 0, storeys: 1 });
  kit.body([
    mass({ at: [0, 0], size: [51, 14.4], high: 3.3, rise: 4.1, ridge: "across", skin: "roof/weathered", trim: "weathered", over: 0.4 }),
    mass({ at: [8, 11.3], size: [11.6, 9.4], high: 3.3, rise: 2.9, ridge: "in", skin: "roof/weathered", trim: "weathered", over: 0.4 }),
  ], { dress: ({ side, long }) => ({ ...f, bays: side === "right" || long < 9 ? 0 : Math.round(long / 4.2) }) });
  const [, right, back, left] = sides(-25.5, -7.2, 25.5, 7.2);
  hole(kit, ...right, 7, 1.5, 5.4, 1.75);
  slider(kit, ...right, 7, { wide: 5.6, high: 1.45, brace: "none" });
  gap(kit, ...left, 4.2, { wide: 3.8, high: 3.1 });
  gap(kit, ...left, 10.2, { wide: 3.8, high: 3.1 });
  gap(kit, [13.8, 16], [2.2, 16], 5.8, { wide: 4, high: 3 });
  slider(kit, ...back, 41, { wide: 3.4, high: 2.9 });
});

// The cove below Beacon Hill at the beginning of 1884: rows of piles, two narrow trestles, booms, rafts and logs. BX and CH show
// the same piles, their tops at -52.5 and the water at -57.4, which is low tide. The scene has high water. Piles and the lines of
// the booms are measured, each log is made up.
register("railway-cove-1884", (kit, record) => {
  const [X, Y] = record.at, chance = dice(1884), { sea, raft, boom } = floats(kit, record, chance), top = -52.5 - record.floor;
  const pile = ([x, y, z = top - 0.35 + 0.7 * chance()]) => kit.post([x - X, y - Y], sea - 4, z, 0.36, "timber/pile");
  const row = ([x0, y0], [x1, y1], n, z) => { for (let i = 0; i < n; i++) pile([x0 + ((x1 - x0) * i) / (n - 1), y0 + ((y1 - y0) * i) / (n - 1), z && z + 0.3 * chance()]); };
  const west = [[-525, -1304], [-518.7, -1298], [-511.4, -1292], [-508, -1283], [-503, -1276], [-498, -1267], [-493.5, -1257], [-489, -1250.5], [-487.4, -1249], [-481.5, -1247], [-477, -1240], [-468, -1236], [-463, -1229], [-460.5, -1222]];
  west.forEach(pile);
  [[-518.6, -1185], [-510, -1182], [-506, -1174], [-505, -1163], [-501, -1157], [-503, -1141], [-503, -1130]].forEach(pile);
  row([-493, -1338], [-440, -1395], 16);
  [[-435, -1386], [-432, -1376], [-427, -1369], [-421, -1364], [-418, -1353], [-411, -1350]].forEach(pile);
  row([-366, -1300], [-392, -1262], 8, -52.6 - record.floor);
  row([-396, -1256], [-422, -1222], 7, -50.9 - record.floor);
  [[-386.5, -1328], [-373, -1329], [-370, -1318], [-365, -1313], [-354, -1345], [-351, -1350]].forEach(pile);
  row([-356.5, -1355.3], [-337.4, -1367.6], 9);
  row([-346, -1648], [-333, -1629], 6);
  row([-330, -1622], [-315.6, -1568.5], 13);
  for (const k of [0.2, 0.24, 0.5, 0.76]) pile([-398.9 + 24.8 * k, -1131.9 + 22.6 * k]);
  // Close bents under a narrow deck, from the double shed to the yard of the railway, and a wider spaced trestle seaward of it.
  const way = (path, wide, z, every, planks) => path.slice(1).forEach((q, i) => {
    const p = path[i], l = hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], at = (t, o) => [p[0] + d[0] * t - d[1] * o - X, p[1] + d[1] * t + d[0] * o - Y], n = round(l / every), h = z - record.floor;
    for (let k = 0; k < n; k++) {
      for (const o of [-wide / 2, wide / 2]) kit.post(at((l * (k + 0.5)) / n, o), sea - 4, h - 0.3, 0.32, "timber/pile");
      kit.fine(() => kit.beam([...at((l * (k + 0.5)) / n, -wide / 2 - 0.3), h - 0.2], [...at((l * (k + 0.5)) / n, wide / 2 + 0.3), h - 0.2], 0.28, 0.28, "timber/weathered"));
    }
    for (const o of [-wide / 2, wide / 2]) kit.beam([...at(0, o), h], [...at(l, o), h], 0.28, 0.3, "timber/weathered");
    if (planks) kit.quad([...at(0, wide / 2 + 0.3), h + 0.17], [...at(0, -wide / 2 - 0.3), h + 0.17], [...at(l, -wide / 2 - 0.3), h + 0.17], [...at(l, wide / 2 + 0.3), h + 0.17], "deck/weathered");
  });
  // The dark side of the broad trestle towards the cove. BX and CH show no light between its piles as far as here.
  const side = [[-471, -1106], [-455, -1150], [-434, -1200], [-413, -1250], [-393, -1300], [-375, -1350], [-360, -1390], [-346, -1424]], under = -51.95 - record.floor;
  side.slice(1).forEach((q, i) => {
    const p = side[i], l = hypot(q[0] - p[0], q[1] - p[1]), n = round(l / 2.4), o = [((q[1] - p[1]) / l) * 1.6, (-(q[0] - p[0]) / l) * 1.6];
    kit.quad([p[0] + o[0] - X, p[1] + o[1] - Y, sea - 4], [q[0] + o[0] - X, q[1] + o[1] - Y, sea - 4], [q[0] + o[0] - X, q[1] + o[1] - Y, under], [p[0] + o[0] - X, p[1] + o[1] - Y, under], "boards/brown");
    kit.quad([q[0] + o[0] - X, q[1] + o[1] - Y, sea - 4], [p[0] + o[0] - X, p[1] + o[1] - Y, sea - 4], [p[0] + o[0] - X, p[1] + o[1] - Y, under], [q[0] + o[0] - X, q[1] + o[1] - Y, under], "boards/brown");
    kit.fine(() => { for (let k = 0; k < n; k++) kit.post([p[0] + ((q[0] - p[0]) * (k + 0.5)) / n - X, p[1] + ((q[1] - p[1]) * (k + 0.5)) / n - Y], sea - 4, under, 0.34, "timber/pile"); });
  });
  way([[-578, -1150], [-562, -1122], [-551.5, -1089], [-528, -1060]], 2.4, -52, 1.9, false);
  way([[-715, -1128], [-655, -1078], [-632, -1060]], 3, -52, 4.6, true);
  kit.afloat(() => {
    boom(west.map(([x, y]) => [x + 1, y - 0.8]), 0.28);
    boom([[-441.6, -1288.7], [-455, -1274], [-460, -1262], [-457, -1250]], 0.25);
    boom([[-331.4, -1215.4], [-339.7, -1185.8], [-348.6, -1155.8], [-330.5, -1162.9], [-312.8, -1172.9], [-300.7, -1188.8]], 0.34);
    for (const o of [0, 0.75, 1.5]) boom([[-300.7 - o, -1188.8 - o], [-314.2 - o, -1203.6 - o], [-331.4 - o, -1215.4 - o]], 0.36);
    boom([[-468.8, -1440.6], [-474.5, -1415.7], [-468.8, -1404.3], [-451.5, -1396.1], [-433.2, -1391.2], [-435.6, -1409.5], [-429.6, -1441.6], [-442.9, -1447.9], [-453.2, -1459.4], [-468.8, -1440.6]]);
    boom([[-413.5, -1448.4], [-404.7, -1434.4], [-380.8, -1429.8]]);
    for (const o of [0, 0.8, 1.6]) boom([[-362.2 + o, -1583.3 + o], [-356 + o, -1567 + o], [-354.5 + o, -1549.6 + o], [-341.8 + o, -1550.9 + o], [-327.5, -1554.4 + o]]);
    raft([[-398.9, -1131.9], [-374.1, -1109.3], [-374.1, -1074.3], [-397.8, -1059], [-416.2, -1069.4], [-441.1, -1079.1]], [0.74, 0.67], { loose: 0.8, every: 2, sides: 5 });
    raft([[-690, -1040], [-640, -1010], [-600, -990], [-545, -1052], [-566, -1090], [-585, -1100], [-640, -1068]], [0.6, -0.8], { loose: 0.9, every: 1.7, sides: 5 });
  });
  // A hut on a float beside the narrow trestle.
  kit.at({ at: [-383 - X, -1207 - Y], z: 0, turn: -36 }, () => {
    kit.afloat(() => {
      kit.box([-3.6, -4.5, sea - 0.3], [3.6, 5, sea + 0.35], "deck/weathered");
      const f = kit.facade({ on: "boards", paint: "brown", trim: "weathered", bays: 0, storeys: 1 });
      const [a, b, c, d] = sides(-2.6, -2.4, 2.2, 2.4);
      for (const e of [a, b, c, d]) kit.wall(...e, 2.9, f, { from: sea + 0.35, foot: 0 });
      kit.lean([-2.6, -2.4, 2.2, 2.4], sea + 3.2, sea + 3.6, { high: "back", over: 0.25, skin: "tarroof/tar" });
    });
  });
  // An open shelter on posts by the shops.
  kit.at({ at: [-389 - X, -1146 - Y], z: 0, turn: -20 }, () => {
    const z = -53.9 - record.floor;
    kit.box([-3.2, -2.6, z - 0.25], [3.2, 2.6, z], "deck/weathered");
    for (const u of [-3, 0, 3]) for (const v of [-2.4, 2.4]) kit.post([u, v], sea - 4, z + (u ? 2.2 : 0), 0.25, "timber/pile");
    kit.hip([-3.2, -2.6, 3.2, 2.6], z + 2.2, 1.3, { over: 0.3, skin: "roof/weathered", trim: "weathered" });
  });
});

// The seven low cottages at Eighth and Lane, in a row by the lone fir. BX, CG and CH give the corners within 2 m of the map, and
// the heights. BX shows the openings of the gables, which are listed here from the left: middle, sill, width, height, and d for a door.
const COTTAGES = {
  TF0379: { front: [[2.3, 0.75, 0.8, 1.45], [3.7, 0, 0.9, 2, "d"]], pipe: [[0, -1], [0, 3]] },
  TF0380: { front: [[2.2, 0.75, 0.8, 1.45], [3.7, 0, 0.9, 2, "d"]], pipe: [[0, 0]] },
  TF0383: { front: [[3.2, 0.7, 0.8, 1.5], [7.4, 0.7, 0.8, 1.5]], right: [[1, 0.6, 0.75, 1.5], [1.9, 0.6, 0.75, 1.5], [3.8, 0, 0.9, 2, "d"]], pipe: [[1, 0]] },
  TF0381: { front: [[1.7, 0.7, 0.8, 1.3], [3.9, 0.6, 0.75, 1.5], [4.8, 0, 0.85, 2, "d"]] },
  TF0378: { front: [[1.9, 0.7, 0.8, 1.3], [3.9, 0.6, 0.75, 1.5], [4.7, 0.6, 0.75, 1.5]] },
  TF0376: { front: [[2.1, 1.35, 0.8, 0.6], [4, 0, 0.85, 2, "d"], [4.85, 0.6, 0.75, 1.5]] },
  TF0372: { front: [[2, 0, 0.9, 2, "d"], [3.8, 0.6, 0.8, 1.5], [4.65, 0.6, 0.8, 1.5]] },
};
register("railway-cottage", (kit, record) => {
  const [w, d] = record.size, high = record.wall, rise = record.rise, seen = COTTAGES[record.id] ?? COTTAGES.TF0381, ridge = record.ridge;
  const f = kit.facade({ on: "clapboard", paint: "white", trim: "white", bays: 0, storeys: 1, corners: true, foot: "boards" });
  kit.body([mass({ at: [0, 0], size: [w, d], high, rise, ridge, over: 0.35, skin: "roof/weathered", trim: "white" })], { dress: () => f });
  const [front, right, back, left] = sides(-w / 2, -d / 2, w / 2, d / 2), wall = { front, right, back, left };
  // The sides that no photograph shows get two windows and a back door.
  const long = [[d * 0.3, 0.7, 0.8, 1.45], [d * 0.72, 0.7, 0.8, 1.45]], guess = { right: long, left: long, back: [[2, 0, 0.85, 2, "d"], [4.2, 0.7, 0.8, 1.45]] };
  for (const [side, list] of Object.entries({ ...guess, ...(w > d ? { right: seen.right, left: [[3, 0.7, 0.8, 1.45]] } : {}), front: seen.front }))
    for (const [x, y, wide, tall, what] of list) {
      if (what) door(kit, ...wall[side], { x, y: 0.04, w: wide, h: tall, light: 0, trim: "white", paint: "brown" });
      else opening(kit, ...wall[side], { x, y, w: wide, h: tall, trim: "white", ring: 0.1, bars: [2, 2] });
    }
  for (const [u, v] of seen.pipe ?? []) kit.chimney([u, v], high + rise - 0.35, high + rise + 0.75, { wide: 0.42, deep: 0.42, skin: "brick/darkbrick" });
  kit.fine(() => { const e = seen.front.find((o) => o[4]); if (e) kit.steps([e[0] - w / 2, -d / 2], [0, -1], { wide: 1.2, top: 0.04, skin: "timber/plank" }); });
});

// The board houses at the water by Dearborn Street, after BX and CH: a dark house of two storeys with a long lean-to, a light one
// behind it with its gable to the south east, and a shed that is open to the south. No window on a side away from both cameras is known.
register("railway-shore-house", (kit, record) => {
  const [w, d] = record.size, high = record.wall, [f0, right, back, left] = sides(-w / 2, -d / 2, w / 2, d / 2);
  const f = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, storeys: 1, foot: "boards", corners: true });
  const skin = "roof/weathered", trim = "weathered", main = mass({ at: [0, 0], size: [w, d], high, rise: record.rise, ridge: "across", over: 0.3, skin, trim });
  if (record.storeys < 2) {
    kit.body([main], { dress: () => f });
    hole(kit, ...left, d / 2 - 0.1, 0.7, 0.85, 1.5);
    opening(kit, ...back, { x: w * 0.3, y: 0.8, w: 0.8, h: 1.3, trim, ring: 0.1, bars: [2, 2] });
    door(kit, ...back, { x: w * 0.55, y: 0.04, w: 0.85, h: 2, light: 0, trim, paint: "brown" });
    return;
  }
  kit.body([main, mass({ at: [0, d / 2 + 2.05], size: [w, 4.1], high: 3.2, rise: 1.75, roof: "lean", up: "front", over: 0.25, skin, trim })], { dress: () => f });
  for (const [x, y, h] of [[2, 3.1, 1.3], [4.3, 3.1, 1.3], [4.4, 0.75, 1.4]]) opening(kit, ...right, { x, y, w: 0.85, h, trim, ring: 0.1, bars: [2, 2] });
  door(kit, ...right, { x: 1.7, y: 0.04, w: 0.9, h: 2.05, light: 0, trim, paint: "brown" });
  gap(kit, [w / 2, d / 2], [w / 2, d / 2 + 4.1], 1.5, { wide: 0.95, high: 2 });
  door(kit, ...f0, { x: w * 0.78, y: 0.04, w: 0.9, h: 2, light: 0, trim, paint: "white" });
  opening(kit, ...f0, { x: w * 0.3, y: 0.8, w: 0.85, h: 1.4, trim, ring: 0.1, bars: [2, 2] });
  kit.chimney([0.6, 0], high + record.rise - 0.4, high + record.rise + 0.7, { wide: 0.45, deep: 0.45, skin: "brick/darkbrick" });
});
register("railway-open-shed", (kit, record) => {
  const r = record.size[0] / 2, b = record.size[1] / 2, h = record.wall, top = h + record.rise;
  for (const [p, q, z] of [[[-r, -b], [r, -b], h], [[r, b], [-r, b], top]]) kit.wall(p, q, z, "boards/weathered"), kit.wall(q, p, z, "boards/black");
  kit.wall([r, -b], [r, b], h, "boards/weathered", { top: [[2 * b, top], [0, h]] });
  kit.wall([r - 0.05, b], [r - 0.05, -b], h, "boards/black", { top: [[2 * b, h], [0, top]] });
  kit.lean([-r, -b, r, b], h, top, { high: "back", over: 0.25, skin: "roof/weathered", trim: "weathered" });
  kit.fine(() => { for (const v of [-b + 0.1, 0, b - 0.1]) kit.post([-r + 0.1, v], 0, h + (record.rise * (v + b)) / (2 * b), 0.16, "timber/weathered"); });
});

// The two houses of the stereo view BC of 1882, 822 and 826 South Twelfth. The camera, the houses and the fences are fitted to
// the picture and the map of 1893 together, all corners within 4 pixels of 1300, and a metre is 60 to 70 pixels there.
// Numbers u and v run from the corner of the house that is nearest to the camera, u to the north east and v to the north west.
const boards = (kit, a, b, za, zb, high, { wide = 0.3, thick = 0.03, skin = "timber/weathered", cap = false, gap: open = 0.012 } = {}) => {
  const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / wide)), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], z = (t) => za + (zb - za) * t;
  kit.fine(() => {
    for (let i = 0; i < n; i++) {
      const p = i / n + open / l / 2, q = (i + 1) / n - open / l / 2, m = (p + q) / 2, up = z(m) + high + 0.03 * (kit.rand() - 0.5);
      kit.beam([...at(p), (z(m) - 0.12 + up) / 2], [...at(q), (z(m) - 0.12 + up) / 2], thick, up - z(m) + 0.12, skin);
    }
    if (cap) kit.beam([...a, za + high + 0.03], [...b, zb + high + 0.03], 0.1, 0.05, skin);
  });
};
register("railway-residence-822", (kit) => {
  const [L, W, back, far] = [13.25, 4.89, 8.18, 12.07], eave = 3.45, rise = 2.3, dark = "brown", o = 0.36;
  const f = kit.facade({ on: "clapboard", paint: "tan", trim: dark, bays: 0, storeys: 1, corners: true, foot: "boards" });
  kit.at({ at: [L / 2, -W / 2] }, () => {
    const roof = { high: eave, rise, roof: "hip", over: o, skin: "roof/shingle", trim: dark };
    kit.body([mass({ at: [-L / 2, W / 2], size: [L, W], ...roof, ridge: "across" }), mass({ at: [(-L - back) / 2, far / 2], size: [L - back, far], ...roof, ridge: "in" })], { dress: () => f });
    const east = [[-L, 0], [0, 0]], north = [[0, 0], [0, W]], main = [[-back, W], [-back, far]];
    // A dark frieze under the eaves.
    kit.fine(() => { for (const [a, b] of [east, north, main]) kit.bar(kit.onWall(a, b), 0, hypot(b[0] - a[0], b[1] - a[1]), eave - 0.42, eave - 0.02, 0.05, "plain/" + dark); });
    const win = (wall, x, y, w, h) => opening(kit, ...wall, { x, y, w, h, trim: dark, sash: "white", ring: 0.17, bars: [3, 4], out: 0.05 });
    win(east, 0.78, 1.36, 0.7, 1);
    win(east, 2.57, 1.36, 0.68, 1);
    win(east, 9.17, 1.06, 0.98, 1.48);
    for (const x of [4.3, 7]) door(kit, ...east, { x, y: 0.08, w: 0.8, h: 2, light: 0.42, trim: dark, paint: dark });
    opening(kit, ...north, { x: 1.11, y: 1.08, w: 0.98, h: 1.65, trim: dark, sash: "white", ring: 0.17, bars: [4, 4], out: 0.05 });
    opening(kit, ...main, { x: 5.06, y: 0.99, w: 1, h: 1.77, trim: dark, sash: "white", ring: 0.17, bars: [4, 4], out: 0.05 });
    // The brick chimney with its corbelled head.
    kit.chimney([-8.62, W / 2], eave + rise - 0.5, 6.8, { wide: 0.68, deep: 0.68, skin: "brick/brick" });
    kit.box([-9.05, W / 2 - 0.43, 6.72], [-8.19, W / 2 + 0.43, 6.98], "brick/brick");
    // The porch in the corner, a deck without a roof.
    kit.box([-back, W + 0.02, -0.45], [-6.15, 12.4, 0.17], "deck/plank");
    // Planks before the two doors.
    kit.during(1880, 1888, () => {
      kit.box([-10.2, -1.5, -0.12], [-4.4, -0.05, 0.07], "deck/weathered");
      // Table and chair on the porch, a bench on the grass, a tub by the door and the plank walk.
      kit.fine(() => {
        const wood = "timber/brown";
        kit.box([-7.8, 7.85, 0.85], [-7.25, 9.05, 0.89], wood);
        for (const u of [-7.75, -7.3]) for (const v of [7.92, 8.98]) kit.post([u, v], 0.17, 0.85, 0.045, wood);
        for (const v of [8.1, 8.8]) kit.cylinder([-7.55, v], 0.89, 1.06, 0.1, 0.13, { sides: 8, skin: "plain/terracotta" });
        kit.box([-7.6, 10.05, 0.6], [-7.18, 10.47, 0.64], wood);
        for (const u of [-7.57, -7.21]) for (const v of [10.08, 10.44]) kit.post([u, v], 0.17, v > 10.3 ? 1.1 : 0.6, 0.035, wood);
        for (const z of [0.75, 0.9, 1.05]) kit.beam([-7.57, 10.44, z], [-7.21, 10.44, z], 0.02, 0.05, wood);
        kit.box([-10.8, -2.86, 0.4], [-10.45, -1.45, 0.45], "timber/weathered");
        for (const v of [-2.7, -1.6]) kit.box([-10.75, v - 0.03, -0.1], [-10.5, v + 0.03, 0.4], "timber/weathered");
        kit.cylinder([-4.5, -0.65], -0.05, 0.42, 0.3, 0.36, { sides: 12, skin: "timber/brown" });
      });
      const yard = (u, v) => [u, v, max(-1.3, kit.ground(u, v))];
      const walk = (path, wide) => path.slice(1).forEach((q, i) => { const [a, b, z] = yard(...path[i]), [c, d, e] = yard(...q); kit.beam([a, b, z + 0.05], [c, d, e + 0.05], wide, 0.08, "deck/weathered"); });
      walk([[-6.6, -14], [-6.6, -8], [-6.6, -1.5]], 0.9);
      walk([[-4.6, 8.4], [-4.6, 13], [-4.6, 17]], 0.9);
      // The close board fence along the street. Its top falls with the slope, 1.41 m above the floor by the horse and 0.67 by the gate.
      boards(kit, [6, -14], [6, 5.65], 0.42, -0.78, 1.4, { cap: true });
      kit.fine(() => { for (let v = -13; v < 5.8; v += 2.4) kit.post([5.9, v], -1.3, 0.96 - 0.061 * v - 0.12, 0.1, "timber/weathered"); });
      // The board fence to the neighbour and the picket fence by the porch.
      boards(kit, [-19.3, -16], [-19.3, 1.1], 0.03, -0.18, 1.28, { cap: true });
      const pickets = (a, b, za, zb, high, wide = 0.075) => kit.fine(() => {
        const l = hypot(b[0] - a[0], b[1] - a[1]), n = round(l / 0.15), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], z = (t) => za + (zb - za) * t;
        for (const h of [0.25, high - 0.28]) kit.beam([...at(0), za + h], [...at(1), zb + h], 0.04, 0.08, "plain/white");
        for (let i = 0; i <= n; i++) kit.beam([...at(i / n), z(i / n) + 0.08], [...at(i / n), z(i / n) + high], wide, 0.02, "plain/white");
        for (let i = 0; i <= l / 2.4; i++) kit.post(at(min(1, (i * 2.4) / l)), z(0) - 0.6, z((i * 2.4) / l) + high - 0.1, 0.1, "plain/white");
      });
      pickets([1.85, 5.65], [1.85, 13.5], -0.25, -0.95, 1.2);
      // The gate post, the lattice panel from the corner of the house to it, and the gate.
      kit.fine(() => {
        kit.post([1.85, 5.42], -0.6, 0.95, 0.26, "plain/tan");
        for (const z of [-0.05, 0.98]) kit.beam([0.05, 4.93, z], [1.75, 5.32, z], 0.07, 0.08, "plain/" + dark);
        for (const s of [-1, 1]) for (let i = -4; i < 12; i++) {
          // Laths at 45 degrees, cut off at the ends of the panel.
          const t0 = i * 0.145, z0 = -0.02, run = 1, a = max(0, t0), b = min(1.7, t0 + run); if (b <= a) continue;
          const z = (t) => (s > 0 ? z0 + (t - t0) : z0 + run - (t - t0)), p = (t) => [0.05 + t, 4.93 + t * 0.23, z(t)];
          kit.beam(p(a), p(b), 0.012, 0.045, "plain/" + dark);
        }
      });
      // A stump of 1.1 m before the fence.
      kit.cylinder([8.6, 0], -1.4, 1.07, 0.68, 0.53, { sides: 14, skin: "timber/brown", cap: "timber/weathered" });
      // Poles for the washing lines in the yard.
      kit.fine(() => { for (const [u, v, h] of [[-14.2, -6.65, 2.6], [-18.6, -3.25, 2.2], [-1.5, -13, 2.5]]) kit.post([u, v], -0.4, h, 0.09, "timber/weathered"); kit.beam([-14.2, -6.65, 2.5], [-0.05, -0.1, 1.05], 0.015, 0.015, "plain/white"); });
    });
  });
});
register("railway-residence-826", (kit) => {
  // u and v from the near corner of the low front part. The main roof has its ridge north west, a lower slope before it, and a board lean-to to the south east.
  const [low, W, deep, far, eave, high, top] = [5.63, 5.5, 12.76, 9.05, 3.3, 4.5, 6.58], ridge = -(low + 3.565), trim = "white";
  const f = kit.facade({ on: "clapboard", paint: "tan", trim: "tan", bays: 0, storeys: 1, corners: true, foot: "boards" }), b = { ...f, on: "boards", paint: "weathered", trim: "weathered" };
  kit.at({ at: [low + (deep - low) / 2, -far / 2] }, () => {
    kit.body([
      mass({ at: [-(low + deep) / 2, far / 2], size: [deep - low, far], high, rise: top - high, ridge: "in", over: 0.3, skin: "roof/weathered", trim }),
      mass({ at: [-low / 2, W / 2], size: [low, W], high: eave, rise: high - eave, roof: "lean", up: "left", over: 0.25, skin: "roof/weathered", trim }),
      { ...mass({ at: [-2.6, -1.82], size: [5.2, 3.64], high: 2.64, rise: 1.44, roof: "lean", up: "back", over: 0.25, skin: "roof/weathered", trim: "weathered" }), rough: true },
    ], { dress: ({ mass: m }) => (m?.rough ? b : f) });
    // The lean-to: an open door to the north east with the dark behind it, a stove pipe at its corner.
    gap(kit, [0, -3.64], [0, 0], 2.89, { wide: 0.8, high: 2.25 });
    pipe(kit, [-0.3, 0.26], 3.2, 4.9, { wide: 0.2 });
    kit.chimney([ridge, 4.24], top - 0.35, 7.55, { wide: 0.42, deep: 0.42, skin: "brick/darkbrick" });
    // One small window high in the gable to the south east. The other sides are out of sight, they get plain windows.
    opening(kit, [-deep, 0], [-low, 0], { x: deep - 8.85, y: 4.2, w: 0.6, h: 0.75, trim, ring: 0.1, bars: [2, 2] });
    for (const v of [2.2, 6.8]) opening(kit, [-deep, far], [-deep, 0], { x: far - v, y: 0.9, w: 0.85, h: 1.6, trim, ring: 0.12, bars: [2, 2] });
    opening(kit, [-low, far], [-deep, far], { x: 3.5, y: 0.9, w: 0.85, h: 1.6, trim, ring: 0.12, bars: [2, 2] });
    door(kit, [0, W], [-low, W], { x: 2.6, y: 0.04, w: 0.9, h: 2.1, light: 0, trim, paint: "brown" });
    // The planter against the front.
    kit.during(1880, 1888, () => kit.fine(() => kit.box([0.05, 1.65, -0.3], [0.65, 2.75, 0.5], "timber/weathered")));
  });
});

// The New Arlington House, Main and Second South. The long back to the south west is measured in BX: its top 16.3 m above the
// street, nine windows on each of two floors, those of the stairs lower than the rest, a wide opening and a door on the floor
// below. What is under that floor is hidden, as are the other three sides. The map of 1884 has three storeys, that of 1888
// stalls in a basement.
register("new-arlington-1884", (kit) => {
  // u runs north west along Main and v south west.
  const [w, d, high] = [36.5, 14, 16.1], [main, second, back, east] = sides(-w / 2, -d / 2, w / 2, d / 2);
  const f = kit.facade({ on: "clapboard", paint: "white", trim: "white", storeys: 4, first: 4.6, window: "tall", bays: 9, corners: true, foot: "posts", ground: "shop", door: 4 });
  kit.wall(...main, high, f);
  kit.wall(...second, high, { ...f, bays: 4, door: 1 });
  kit.wall(...east, high, { ...f, bays: 3, ground: "blank" });
  kit.wall(...back, high, { ...f, storeys: 1, bays: 0, first: 0, ground: "blank" });
  const look = { w: 0.95, trim: "white", ring: 0.1, bars: [2, 2] };
  for (const x of [6, 9.6, 12.9, 19.7, 23.5, 26.6, 30.2, 33.6]) for (const y of [12.6, 9.15]) opening(kit, ...back, { ...look, x, y, h: 1.95 });
  for (const y of [11.55, 7.5]) opening(kit, ...back, { ...look, x: 16.5, y, h: 1.95 });
  opening(kit, ...back, { ...look, x: 13.05, y: 5.4, h: 1.8 });
  hole(kit, ...back, 8.5, 4.95, 5.2, 2.3, "white");
  door(kit, ...back, { x: 20.2, y: 4.7, w: 1.1, h: 2.4, light: 0, trim: "white", paint: "brown" });
  const path = [main[0], main[1], back[0], back[1]];
  kit.cornice(path, high, { high: 0.3, out: 0.18, skin: "white", style: "plain" });
  kit.flat(path, high + 0.1, "tarroof/tar");
  for (const [u, v] of [[10, -3], [-7, 2.5]]) kit.chimney([u, v], high, high + 1.3, { wide: 0.7, deep: 0.5 });
});

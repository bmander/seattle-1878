// The two reservoirs that the Cedar River filled in 1901, and what stood about them while they were built.
//
//   open-reservoir        a basin with sloped sides of concrete, a walk around it and an earth bank. Until the year `filled`
//                         of its record it is bare earth with the wheel scrapers of the graders
//   lincoln-pump-house    the pumping station at the south side of the low reservoir
//   reservoir-shed        the hut of the builders beside the high one
//   trial-basin           the experimental reservoir, a square of concrete held by timber on the side of the slope
//   gravel-bin            the bin at the gravel pit of Lake View Cemetery
//
// Measured: the outline of the low reservoir, its pumping station with the rounded ends and the wall on the roof, on the
// Sanborn map of 1905, volume 2, sheet 221. The outline of the high one is that of the present water in the survey of the
// ground. The rest is read by eye from photographs by Wilse of September 8 and 18, 1899, and its sizes are guesses.
//
// The land of the scene cannot be dug away here. So the water lies a little higher than it should, the high pit of
// 1899 is a level field behind a heaped rim and not a hole, and only the top of the slopes is seen.
import { register } from "./index.js";

const EARTH = "plain/plank", CONCRETE = "plain/granite";

// A ring moved outward by so many metres, corner by corner.
export function wider(ring, by) {
  const n = ring.length;
  return ring.map(([x, y], i) => {
    const [a, b] = ring[(i + n - 1) % n], [c, d] = ring[(i + 1) % n], l = Math.hypot(x - a, y - b), m = Math.hypot(c - x, d - y);
    const p = [(y - b) / l, (a - x) / l], q = [(d - y) / m, (x - c) / m], k = 1 + p[0] * q[0] + p[1] * q[1];
    return [x + (by * (p[0] + q[0])) / k, y + (by * (p[1] + q[1])) / k];
  });
}
// The same ring with a corner every few metres, so that a bank can follow the land.
export function finer(ring, step) {
  return ring.flatMap(([x, y], i) => {
    const [a, b] = ring[(i + 1) % ring.length], n = Math.max(1, Math.round(Math.hypot(a - x, b - y) / step));
    return Array.from({ length: n }, (_, k) => [x + ((a - x) * k) / n, y + ((b - y) * k) / n]);
  });
}
// The edge of the water in the frame of the record, counterclockwise.
export function edge(record, w, d) {
  if (!record.basin) return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
  const [x, y] = record.at, t = ((record.turn ?? 0) * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), ring = [];
  for (let i = 0; i < record.basin.length; i += 2) {
    const a = record.basin[i] - x, b = record.basin[i + 1] - y;
    ring.push([a * c + b * s, b * c - a * s]);
  }
  return ring;
}

function band(kit, a, za, b, zb, skin) {
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length, z = (v, k) => (Array.isArray(v) ? v[k] : v);
    kit.quad([...a[j], z(za, j)], [...a[i], z(za, i)], [...b[i], z(zb, i)], [...b[j], z(zb, j)], skin);
  }
}

// A wheel that stands along u.
function wheel(kit, [u, v], z, r) {
  const at = (k, n) => [u + r * Math.cos((2 * Math.PI * k) / n), v, z + r + r * Math.sin((2 * Math.PI * k) / n)];
  for (let k = 0; k < 12; k++) kit.beam(at(k, 12), at(k + 1, 12), 0.05, 0.05, "plain/weathered", { ends: false });
  for (let k = 0; k < 10; k += 2) kit.beam([u, v, z + r], at(k, 10), 0.03, 0.03, "plain/weathered", { ends: false }), kit.beam([u, v, z + r], at(k + 1, 10), 0.03, 0.03, "plain/weathered", { ends: false });
}
// A wheel scraper with its tongue in the air, as they stand idle in the photographs.
function scraper(kit, at, turn) {
  kit.at({ at, turn }, () => {
    for (const v of [-0.62, 0.62]) wheel(kit, [0, v], 0, 0.5);
    kit.beam([0, -0.66, 0.5], [0, 0.66, 0.5], 0.08, 0.08, "plain/iron");
    kit.box([-0.55, -0.48, 0.3], [0.5, 0.48, 0.62], "plain/weathered");
    kit.beam([0.5, 0, 0.45], [1.5, 0, 2.1], 0.09, 0.09, "plain/weathered");
  });
}

register("open-reservoir", (kit, record, plan) => {
  const water = edge(record, plan.q.w, plan.q.d), lip = wider(water, 1.8), walk = wider(water, 4.4), { filled } = record;
  const rim = finer(walk, 9), run = 1.75;
  // The bank runs out until it meets the land.
  const out = (by) => finer(walk, 9).map(([u, v], i) => {
    const [a, b] = rim[(i + rim.length - 1) % rim.length], [c, d] = rim[(i + 1) % rim.length], l = Math.hypot(c - a, d - b);
    return [u + (by * (d - b)) / l, v - (by * (c - a)) / l];
  });
  const rows = Array.from({ length: 41 }, (_, k) => out(k * 0.5));
  const body = (high, skin, top) => {
    const foot = [], low = [];
    rim.forEach((_, i) => {
      let k = 1;
      while (k < 40 && high - (k * 0.5) / run > kit.ground(...rows[k][i])) k++;
      foot.push(rows[k][i]);
      low.push(Math.min(high - 0.1, high - (k * 0.5) / run) - 0.35);
    });
    band(kit, lip, high, walk, high, top);
    band(kit, rim, high, foot, low, skin);
  };
  kit.during(1850, filled, () => {
    kit.flat(water, 0, EARTH);
    // The high one was a deep pit with earth thrown up around it, the low one a level field. The high rim stands for the depth.
    const heap = record.basin ? 2.4 : 0.35;
    band(kit, record.basin ? wider(water, -4) : water, 0.02, lip, heap, EARTH);
    body(heap, EARTH, EARTH);
    kit.fine(() => {
      const [u, v] = water.reduce(([a, b], [c, d]) => [a + c / water.length, b + d / water.length], [0, 0]);
      for (const [a, b, turn] of [[-18, -52, 20], [-8, -55, 200], [2, -53, 170], [14, -54, 10], [-22, 6, 75], [9, 18, 100], [22, -14, 95], [-4, 34, 280]]) scraper(kit, [u + a, v + b], turn);
      // A pipe on trestles goes across the pit of the high one.
      if (record.basin) for (let k = 0; k < 9; k++) {
        const p = [u - 44 + 11 * k, v - 22 + 5 * k], q = [p[0] + 11, p[1] + 5], z = 2.6 - 0.16 * k;
        for (const s of [-1, 1]) for (const e of [-0.5, 0.5]) kit.beam([p[0] + e, p[1] + s * 0.8, 0], [p[0] + e * 0.4, p[1], z], 0.1, 0.1, "plain/weathered", { ends: false });
        if (k < 8) kit.beam([...p, z], [...q, z - 0.16], 0.12, 0.12, "plain/iron", { ends: false });
      }
    });
  });
  kit.during(filled, 3000, () => {
    kit.flat(water, 0, "plain/slate");
    const high = 0.9;
    band(kit, water, 0, lip, high, record.basin ? CONCRETE : "plain/tar"); // The map: concrete lined, covered with asphaltum.
    body(high, "plain/turf", "plain/sandstone");
    kit.fine(() => {
      // The joints of the slabs.
      const a = finer(water, 4.5), b = a.map(([u, v]) => {
        let best = null;
        for (let i = 0; i < lip.length; i++) {
          const [p, q] = lip[i], [r, s] = lip[(i + 1) % lip.length], l = (r - p) ** 2 + (s - q) ** 2, t = Math.max(0, Math.min(1, ((u - p) * (r - p) + (v - q) * (s - q)) / l));
          const at = [p + t * (r - p), q + t * (s - q)], far = Math.hypot(at[0] - u, at[1] - v);
          if (!best || far < best.far) best = { at, far };
        }
        return best.at;
      });
      a.forEach((p, i) => kit.beam([...p, 0.01], [...b[i], high + 0.01], 0.05, 0.02, "plain/grey", { ends: false }));
    });
  });
  // Nobody walks on the water. Strips across it follow its outline.
  const vs = water.map((p) => p[1]), from = Math.min(...vs), to = Math.max(...vs), n = 10, h = (to - from) / n;
  for (let k = 0; k < n; k++) {
    const y = from + (k + 0.5) * h, xs = [];
    water.forEach(([a, b], i) => {
      const [c, d] = water[(i + 1) % water.length];
      if (b > y !== d > y) xs.push(a + ((c - a) * (y - b)) / (d - b));
    });
    kit.solid(Math.min(...xs), y - h / 2, Math.max(...xs), y + h / 2);
  }
});

// Rounded at both ends, one storey of stone under a flat roof of concrete, with a wall two feet high around it. Its back is
// in the bank of the reservoir and its door faces the park.
register("lincoln-pump-house", (kit, record, plan) => {
  const { w, d } = plan.q, r = d / 2, high = 3.7, path = [], stone = "rubble/granite";
  for (const [side, from] of [[1, -90], [-1, 90]]) for (let k = 0; k <= 8; k++) {
    const t = ((from + 22.5 * k) * Math.PI) / 180;
    path.push([side * (w / 2 - r) + r * Math.cos(t), r * Math.sin(t)]);
  }
  path.forEach((p, i) => {
    const q = path[(i + 1) % path.length], low = Math.min(0, kit.ground(...p), kit.ground(...q)) - 0.3;
    kit.quad([...p, low], [...q, low], [...q, high + 0.61], [...p, high + 0.61], stone);
  });
  kit.flat(path, high, CONCRETE);
  kit.fine(() => {
    band(kit, wider(path, -0.35), high + 0.61, wider(path, 0.1), high + 0.61, "plain/sandstone");
    path.forEach((p, i) => {
      const a = wider(path, -0.35), j = (i + 1) % path.length;
      kit.quad([...a[j], high], [...a[i], high], [...a[i], high + 0.61], [...a[j], high + 0.61], stone);
    });
    // The door and windows are guesses. The map marks openings all around.
    const front = -r - 0.02;
    kit.box([-1.1, front - 0.12, 0], [1.1, front, 2.7], "plain/sandstone");
    kit.box([-0.85, front - 0.16, 0], [0.85, front - 0.1, 2.45], "boards/bottle");
    for (const u of [-5.2, -3, 3, 5.2]) if (Math.abs(u) < w / 2 - r) {
      kit.box([u - 0.6, front - 0.08, 1], [u + 0.6, front, 2.6], "plain/sandstone");
      kit.box([u - 0.45, front - 0.12, 1.15], [u + 0.45, front - 0.06, 2.45], "glass/slate");
    }
  });
});

register("reservoir-shed", (kit, record, plan) => {
  const { w, d } = plan.q, f = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, foot: "posts" });
  const [a, b, c, e] = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], eave = 2.5, rise = 1.3;
  kit.wall(a, b, eave, f, { gable: rise });
  kit.wall(b, c, eave, f);
  kit.wall(c, e, eave, f, { gable: rise });
  kit.wall(e, a, eave, f);
  kit.gable([-w / 2, -d / 2, w / 2, d / 2], eave, rise, { along: "v", over: 0.25, skin: "roof/weathered", trim: "weathered" });
  kit.fine(() => {
    kit.box([-0.4, -d / 2 - 0.05, 1], [0.4, -d / 2, 1.95], "glass/slate");
    kit.box([w / 2, -0.4, 0], [w / 2 + 0.05, 0.45, 2], "boards/pile");
    // Boards piled beside it.
    for (let k = 0; k < 5; k++) kit.box([-w / 2 - 6.5 + 0.12 * k, -1.1, kit.ground(-w / 2 - 4, 0) + 0.22 * k], [-w / 2 - 2.2, 1.1, kit.ground(-w / 2 - 4, 0) + 0.22 * k + 0.16], "boards/canvas");
  });
});

register("trial-basin", (kit, record, plan) => {
  const u = plan.q.w / 2, v = plan.q.d / 2, deep = 1.5, high = 0.5, inner = [[deep - u, deep - v], [u - deep, deep - v], [u - deep, v - deep], [deep - u, v - deep]], ring = [[-u, -v], [u, -v], [u, v], [-u, v]];
  kit.flat(inner, -0.25, CONCRETE);
  band(kit, inner, -0.25, ring, high, CONCRETE);
  const out = wider(ring, 0.6);
  band(kit, ring, high, out, high, "plain/white");
  out.forEach((p, i) => {
    const q = out[(i + 1) % 4], low = (a) => Math.min(-0.3, kit.ground(...a) - 0.3);
    kit.quad([...p, low(p)], [...q, low(q)], [...q, high], [...p, high], "boards/weathered");
  });
  // Struts lean against the boards on the lower side.
  kit.fine(() => {
    for (let k = 0; k <= 7; k++) {
      const x = -u + (2 * u * k) / 7, z = kit.ground(x, -v - 2.2);
      kit.beam([x, -v - 2.2, z], [x, -v - 0.65, high - 0.2], 0.15, 0.15, "plain/canvas");
    }
    for (const z of [-0.1, 0.3]) kit.beam([-u, -v - 0.72, z], [u, -v - 0.72, z], 0.16, 0.12, "plain/canvas");
  });
});

// Wagons drove under the floor and were loaded through it. A ramp of planks goes up at the left.
register("gravel-bin", (kit, record, plan) => {
  const u = plan.q.w / 2, v = plan.q.d / 2, floor = 2.6, top = 4.1, wood = "timber/weathered";
  for (const a of [-u, -u / 3, u / 3, u]) for (const b of [-v, v]) kit.beam([a, b, kit.ground(a, b) - 0.3], [a, b, top], 0.25, 0.25, wood, { ends: false });
  kit.box([-u, -v, floor - 0.2], [u, v, floor], "boards/weathered", { under: true });
  for (const b of [-v, v]) kit.box([-u, b - 0.05, floor], [u, b + 0.05, top - 0.2], "boards/weathered");
  kit.box([u - 0.05, -v, floor], [u + 0.05, v, top - 0.2], "boards/weathered");
  const foot = kit.ground(-u - 6, 0);
  kit.quad([-u - 6, -v + 0.3, foot], [-u, -v + 0.3, floor], [-u, v - 0.3, floor], [-u - 6, v - 0.3, foot], "deck/weathered");
  kit.quad([-u - 6, v - 0.3, foot - 0.1], [-u, v - 0.3, floor - 0.1], [-u, -v + 0.3, floor - 0.1], [-u - 6, -v + 0.3, foot - 0.1], "deck/weathered");
  kit.fine(() => {
    for (const b of [-v, v]) kit.beam([-u, b, floor], [-u - 3.4, b, kit.ground(-u - 3.4, b)], 0.18, 0.18, wood), kit.beam([u, b, floor], [u + 1.6, b, kit.ground(u + 1.6, b)], 0.18, 0.18, wood);
  });
  // The low shed at its right.
  const [a, b, c, d] = [u + 2, -v + 0.4, u + 6.4, v - 0.4], z = Math.min(kit.ground(a, b), kit.ground(c, d));
  kit.box([a, b, z - 0.3], [c, d, z + 1.9], "boards/weathered", { top: false });
  kit.lean([a, b, c, d], z + 1.9, z + 2.6, { up: "left", over: 0.2, skin: "roof/weathered", trim: "weathered" });
  kit.solid(a, b, c, d);
});

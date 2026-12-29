// The B. F. Day School in Fremont, of brick, by John Parkinson, 1892. James Stephen
// doubled it in 1901, and the plan became an H.
//
// The plan is off the atlas of 1908. The heights and the windows of the east side are
// measured in FJ (seattle/fits/fit_b_f_day.py). The south front, its porch and the steps
// follow FK, a picture of 1900 in "Seattle and the Orient" (fit_b_f_day_more.py), see
// docs/research/b-f-day-school.md. Guessed: the north side before 1901 and after, the arch
// on the west side, taken to be that of the east side, and what is behind the arches.
//
// z = 0 is the course of stone over the basement, which is the ground floor.
import { register } from "./index.js";
import { corners } from "./public-parts.js";

const W = 33, D = 19.2, LINK = 10.1, IN = 5.7; // a pavilion east to west and north to south, the link, how far it lies back
const FLOOR = 4.95, EAVE = 11.5, LOW = 10.6, RISE = 4.8, CELLAR = 1.75;
const stone = "ashlar/sandstone", brick = "brick/brick", pale = "brick/pinkbrick", roof = "roof/weathered";

// A wall from a to b with groups of windows. parts are [metres from a, metres of wall, groups, "pair" or "three"].
function front(kit, a, b, high, parts, looks = {}) {
  const wide = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (x) => [a[0] + ((b[0] - a[0]) * x) / wide, a[1] + ((b[1] - a[1]) * x) / wide];
  const face = (q) => kit.facade({ on: "brick", paint: "brick", trim: "terracotta", storeys: 2, first: FLOOR, lit: 0.02, foot: "wall", ...looks, ...q });
  const wall = (x0, x1, q, low) => {
    const p = at(x0), r = at(x1);
    kit.wall(p, r, high, face(q), { foot: 0 });
    const down = [p, r].map((e) => Math.min(-0.3, kit.ground(...e) + CELLAR - 0.3));
    kit.wall(p, r, CELLAR, face({ ...low, storeys: 1, ground: "same" }), { from: -CELLAR, foot: down });
  };
  const none = { bays: 0, window: "none" };
  let x = 0;
  for (const [from, long, bays, kind, up = kind] of parts) {
    if (from > x + 0.05) wall(x, from, none, none);
    wall(from, from + long, { bays, window: "day" + kind, top: "day" + up, ...(kind === up ? {} : { window: "none" }) }, kind === up ? { bays, window: "daylow" + (kind === "three" ? "three" : "") } : none);
    x = from + long;
  }
  if (wide > x + 0.05) wall(x, wide, none, none);
}
const ENDS = [[1.5, 7.6, 2, "pair"], [10.1, 7.6, 2, "pair"]];
const THREES = [[1.6, 5.6, 1, "three"], [W / 2 - 2.8, 5.6, 1, "three"], [W - 7.2, 5.6, 1, "three"]];

// The two courses, the frieze and the cornice.
function courses(kit, path, high, closed = true) {
  kit.fine(() => {
    kit.band(path, -0.12, 0.14, 0.09, stone, { closed });
    kit.band(path, 0.92, 1.1, 0.06, pale, { closed });
    kit.band(path, high - 1.6, high - 1.42, 0.1, pale, { closed });
  });
  kit.cornice(path, high - 0.75, { high: 0.75, out: 0.6, skin: "brown", style: "bracket", every: 0.7, closed });
}

// One pavilion. Its long front lies at v = -D / 2. before: the first building with the
// porch. behind: the link meets its back.
function pavilion(kit, { porch, behind }) {
  const [l, f, r, b] = [-W / 2, -D / 2, W / 2, D / 2], rect = [l, f, r, b];
  front(kit, [l, f], [r, f], EAVE, porch ? [THREES[0], [W / 2 - 2.8, 5.6, 1, "none", "three"], THREES[2]] : THREES);
  front(kit, [r, f], [r, b], EAVE, ENDS);
  front(kit, [l, b], [l, f], EAVE, ENDS);
  if (behind) {
    const nook = [[1.1, 3.4, 1, "pair"]];
    front(kit, [r, b], [r - IN, b], EAVE, nook);
    front(kit, [l + IN, b], [l, b], EAVE, nook);
  } else front(kit, [r, b], [l, b], EAVE, THREES);
  courses(kit, corners(rect), EAVE);
  kit.fine(() => {
    // One pipe in the middle of each end, where FJ has them.
    pipe(kit, kit.onWall([r, f], [r, b]), D / 2, EAVE);
    pipe(kit, kit.onWall([l, b], [l, f]), D / 2, EAVE);
  });
  kit.hip(rect, EAVE, RISE, { over: 0.85, skin: roof, trim: "brown" });
  // The chimneys, with panels sunk into their long sides.
  for (const s of [-1, 1]) {
    const u = s * (W / 2 - 1.3);
    kit.box([u - 0.65, -1.25, EAVE - 0.4], [u + 0.65, 1.25, 19.2], brick);
    kit.box([u - 0.85, -1.45, 19.2], [u + 0.85, 1.45, 19.6], "brick/darkbrick", { under: true });
    kit.fine(() => {
      for (const [p, q] of [[[u + 0.65, -1.25], [u + 0.65, 1.25]], [[u - 0.65, 1.25], [u - 0.65, -1.25]]]) {
        const w = kit.onWall(p, q);
        for (const [x0, x1] of [[0, 0.3], [1.1, 1.4], [2.2, 2.5]]) kit.bar(w, x0, x1, EAVE + 0.6, 18.6, 0.08, brick, { ends: true });
        kit.bar(w, 0, 2.5, 18.3, 18.7, 0.1, brick);
      }
    });
  }
}

// The porch of 1892: two piers, a pediment, and steps between cheeks.
function portico(kit) {
  const f = -D / 2, out = f - 2.7, half = 3.3, tall = 3.75, light = "plain/sandstone";
  const low = Math.min(...[-half, half].map((u) => kit.ground(u, out))) - 0.3;
  kit.solid(-half, out, half, f);
  kit.box([-half, out, low], [half, f, 0], brick);
  kit.box([-half, out, 0], [half, f, 0.03], "deck/plank");
  for (const s of [-1, 1]) {
    const u = s * (half - 0.55);
    kit.box([u - 0.45, out + 0.1, 0], [u + 0.45, out + 1, tall], brick);
    kit.box([u - 0.45, f - 0.35, 0], [u + 0.45, f, tall], brick);
    kit.fine(() => kit.box([u - 0.55, out, tall - 0.3], [u + 0.55, out + 1.1, tall], light, { under: true }));
  }
  kit.box([-half, out, tall], [half, f, tall + 0.65], light, { under: true });
  kit.gable([-half, out, half, f], tall + 0.65, 1.5, { along: "v", over: 0.35, ends: [0.35, 0], skin: roof, trim: "sandstone" });
  kit.plane([[-half, out, tall + 0.65], [half, out, tall + 0.65], [0, out, tall + 2.15]], light);
  kit.fine(() => {
    const p = kit.onWall([-W / 2, f], [W / 2, f]), m = W / 2;
    kit.bar(p, m - 1.1, m + 1.1, 0, 3.3, 0.05, "plain/brown");
    kit.bar(p, m - 0.9, m + 0.9, 2.45, 3.1, 0.07, "glass/black");
  });
  kit.steps([0, out], [0, -1], { wide: 3.4, skin: "ashlar/sandstone" });
  const run = Math.max(1, -kit.ground(0, out - 2)) * 1.7;
  // The cheeks come down in a curve under a pale coping and end level, as FK has them.
  const fall = run / 1.7, end = run + 0.9, top = (t) => 0.55 - (fall - 0.15) * (t < 0.12 ? 0 : t > 0.8 ? 1 : ((k) => k * k * (3 - 2 * k))((t - 0.12) / 0.68));
  for (const s of [-1, 1]) {
    const u = s * 1.95, n = 9, on = (k) => [out - (end * k) / n, top(k / n)];
    for (let k = 0; k < n; k++) {
      const [v0, z0] = on(k), [v1, z1] = on(k + 1), foot = Math.min(kit.ground(u, v0), kit.ground(u, v1)) - 0.3;
      for (const [w, turned] of [[u - 0.22, false], [u + 0.22, true]]) {
        const q = [[w, v0, foot], [w, v1, foot], [w, v1, z1], [w, v0, z0]];
        kit.quad(...(turned ? q : q.reverse()), brick);
      }
      kit.fine(() => kit.beam([u, v0, z0 + 0.05], [u, v1, z1 + 0.05], 0.56, 0.12, light, { ends: k === n - 1 }));
    }
    const [v, z] = on(n), foot = kit.ground(u, v) - 0.3;
    kit.quad([u - 0.22, v, foot], [u + 0.22, v, foot], [u + 0.22, v, z], [u - 0.22, v, z], brick);
  }
}

// The fence of two white rails, in a frame whose u runs north along Linden Avenue from the
// middle of the later school and whose v runs west. gap: the way in before the later entry.
// In FK the posts are square and thick, sawn level, and the rails lie on their outer
// faces, let in by half their depth. The post at the corner is thicker and has a pointed cap.
function fence(kit, gap) {
  const rough = (k) => kit.between(-1, 1) * k;
  // FK has fewer and stouter posts than FJ.
  const [pitch, stout, high0] = gap ? [2.4, 0.22, 1.2] : [3.75, 0.34, 1.52];
  const rails = (a, b, out, capped = []) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(long / pitch), way = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    const at = (k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], face = (p, d) => [p[0] + out[0] * d, p[1] + out[1] * d];
    let last = 0;
    for (let k = 0; k <= n; k++) {
      const p = at(k), z = kit.ground(...p), cap = capped.includes(k);
      if (cap) {
        kit.post(p, z - 0.3, z + high0 + 0.2, stout + 0.1, "white");
        const [u, v] = p, h = stout / 2 + 0.09, foot = z + high0 + 0.2;
        kit.box([u - h, v - h, foot], [u + h, v + h, foot + 0.05], "white", { under: true });
        for (let e = 0; e < 4; e++) {
          const c = [[-h, -h], [h, -h], [h, h], [-h, h]], [q, r] = [c[e], c[(e + 1) % 4]];
          kit.plane([[u + q[0], v + q[1], foot + 0.05], [u + r[0], v + r[1], foot + 0.05], [u, v, foot + 0.17]], "white");
        }
      } else {
        // No two are sawn alike, and some lean by a finger's breadth.
        const lean = [rough(0.02), rough(0.02)];
        kit.beam([p[0], p[1], z - 0.3], [p[0] + lean[0], p[1] + lean[1], z + high0 + rough(0.025)], stout, stout, "white");
      }
      if (k === n) break;
      const q = at(k + 1), y = kit.ground(...q), sag = rough(0.018);
      // The boards run from the middle of one post to the middle of the next and butt there.
      for (const [up, high] of [[high0 - 0.08, 0.15], [high0 * 0.47, 0.14]]) {
        const s = up > 1 ? last : 0, t = up > 1 ? sag : 0;
        kit.beam([...face([p[0] + way[0] * 0.012, p[1] + way[1] * 0.012], stout / 2 - 0.005), z + up + s], [...face([q[0] - way[0] * 0.012, q[1] - way[1] * 0.012], stout / 2 - 0.005), y + up + t], 0.045, high, "white");
      }
      last = sag;
    }
  };
  kit.fine(() => {
    // In FK the corner comes out two metres farther to the east. That may be the error of its camera.
    const east = gap ? -26 : -28.2;
    rails([-47.6, east], [-47.6, 40], [-1, 0]);
    if (!gap) return rails([-47.6, east], [55, east], [0, -1], [0]);
    rails([-47.6, -26], [-4.6, -26], [0, -1], [0]);
    rails([0.6, -26], [55, -26], [0, -1]);
    // Posts in the way in, that let children through and no wagon. In FJ no two are of a height.
    [0.95, 1.18, 0.86, 1.24, 0.78].forEach((high, k) => {
      const p = [-3.75 + k * 0.85, -26], z = kit.ground(...p);
      kit.beam([...p, z - 0.3], [p[0] + rough(0.04), p[1] + rough(0.03), z + high], 0.17, 0.17, "weathered");
    });
  });
}

// The picket fence at the right edge of FJ, across the street: dark boards with gaps on two rails,
// 1.9 m high, along a lot line. How far it goes on beyond the picture is a guess.
function pickets(kit) {
  kit.fine(() => {
    const u = 15.3, from = -48, to = -66, n = Math.round((from - to) / 0.2), g = (v) => kit.ground(u, v);
    for (let k = 0; k <= n; k++) {
      const v = from - k * 0.2, z = g(v), tall = 1.86 + kit.between(-0.03, 0.03), w = 0.055, t = 0.012;
      kit.box([u - t, v - w, z + 0.05], [u + t, v + w, z + tall - 0.09], "boards/brown", { top: false });
      for (const s of [-1, 1]) {
        const c = [[u + s * t, v - w, z + tall - 0.09], [u + s * t, v + w, z + tall - 0.09], [u + s * t, v, z + tall]];
        kit.plane(s > 0 ? c : c.reverse(), "boards/brown");
      }
    }
    for (let v = from; v > to; v -= 2.25) {
      const q = Math.max(to, v - 2.25);
      kit.post([u + 0.09, v], g(v) - 0.3, g(v) + 1.7, 0.13, "weathered");
      for (const up of [0.18, 1.5]) kit.beam([u - 0.045, v, g(v) + up], [u - 0.045, q, g(q) + up], 0.05, 0.1, "boards/brown");
    }
    // The end post stands a little out of the row.
    kit.post([u, from + 0.09], g(from) - 0.3, g(from) + 1.8, 0.16, "weathered");
    // A stake of the surveyors, or for a cow, stands in the grass by the street.
    kit.post([9.9, -47.2], kit.ground(9.9, -47.2) - 0.2, kit.ground(9.9, -47.2) + 0.55, 0.07, "weathered");
  });
}

// What hangs on the walls: the pipes from the gutter, seen in FJ and in FK.
function pipe(kit, p, x, eave) {
  const foot = p(x, 0, 0), low = kit.ground(foot[0], foot[1]);
  kit.bar(p, x - 0.055, x + 0.055, low + 0.25, eave - 1.7, 0.13, "plain/brown", { ends: true });
  kit.bar(p, x - 0.13, x + 0.13, eave - 1.75, eave - 1.4, 0.2, "plain/brown", { ends: true });
  // Its shoe turns out over the ground, and straps hold it.
  const a = p(x, low + 0.32, 0.09), b = p(x, low + 0.14, 0.42);
  kit.beam(a, b, 0.11, 0.11, "plain/brown");
  for (let z = low + 1.4; z < eave - 2; z += 2.4) kit.bar(p, x - 0.1, x + 0.1, z, z + 0.05, 0.15, "plain/brown", { ends: true });
}

// The flagpole before the front on Linden Avenue, 28 m high, with its flag down in the calm.
function flag(kit) {
  const [u, v] = [-6.1, -26], z = kit.ground(u, v), top = 28.2;
  kit.cylinder([u, v], z - 0.3, top, 0.13, 0.05, { sides: 8, skin: "white" });
  kit.fine(() => {
    // The halyard and its cleat, a guess.
    kit.beam([u + 0.16, v, z + 1.35], [u + 0.09, v, top - 0.1], 0.012, 0.012, "plain/buff");
    kit.beam([u + 0.13, v, z + 1.2], [u + 0.13, v, z + 1.48], 0.05, 0.03, "plain/brown");
  });
  kit.fine(() => {
    // It hangs out and down from the top to the north.
    const out = [0.62, -0.79], n = 13, high = 2.5, long = 4.2, at = (x, y) => [u + 0.1 + x * long * out[0], v, top - 1.2 + x * long * out[1] - y * high];
    for (let k = 0; k < n; k++) {
      const [y0, y1] = [k / n, (k + 1) / n], skin = k % 2 ? "plain/white" : "plain/barn", from = k < 7 ? 0.4 : 0;
      for (const w of [0, 1]) {
        const q = [at(from, y1), at(1, y1), at(1, y0), at(from, y0)];
        kit.quad(...(w ? q.reverse() : q), skin);
      }
    }
    for (const w of [0, 1]) {
      const q = [at(0, 7 / n), at(0.4, 7 / n), at(0.4, 0), at(0, 0)];
      kit.quad(...(w ? q.reverse() : q), "plain/blue");
    }
  });
}

register("b-f-day-school-1892", (kit) => {
  pavilion(kit, { porch: true });
  portico(kit);
  kit.at({ at: [0, (LINK + D) / 2], turn: 90 }, () => fence(kit, false));
});

// A front of the link: three windows over a wide round arch, and the hall behind it.
function entry(kit, a, b) {
  const wide = LINK, r = 2.6, mid = 0.45, foot = -1.3, deep = 3.2, p = kit.onWall(a, b), on = (x, out = 0) => p(x, 0, out).slice(0, 2);
  const face = kit.facade({ on: "brick", paint: "brick", trim: "terracotta", foot: "wall" });
  const side = (x0, x1) => kit.wall(on(x0), on(x1), FLOOR, face, {});
  side(0, wide / 2 - r);
  side(wide / 2 + r, wide);
  // The stones of the arch cover the steps of the wall over it.
  const n = 16, up = (x) => mid + Math.sqrt(Math.max(0, r * r - x * x));
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [i, i + 1].map((k) => -r * Math.cos((k * Math.PI) / n)), z = Math.max(up(x0), up(x1));
    kit.wall(on(wide / 2 + x0), on(wide / 2 + x1), FLOOR - z, face, { from: z, foot: 0, relief: false });
  }
  const upper = kit.facade({ on: "brick", paint: "brick", trim: "terracotta", bays: 1, window: "daythree", lit: 0.02 });
  kit.wall(on(0), on(2.2), LOW - FLOOR, face, { from: FLOOR, foot: 0 });
  kit.wall(on(2.2), on(wide - 2.2), LOW - FLOOR, upper, { from: FLOOR, foot: 0 });
  kit.wall(on(wide - 2.2), on(wide), LOW - FLOOR, face, { from: FLOOR, foot: 0 });
  // The hall lies in deep shade: two walls, a back with a pair of doors, floor and ceiling.
  const [q0, q1] = [wide / 2 - r, wide / 2 + r], shade = kit.facade({ on: "brick", paint: "darkbrick", trim: "brown", foot: "wall", porch: true });
  kit.wall(on(q0), on(q0, -deep), 3.3, shade, { from: 0, foot });
  kit.wall(on(q1, -deep), on(q1), 3.3, shade, { from: 0, foot });
  kit.wall(on(q0, -deep), on(q1, -deep), 3.3, shade, { from: 0, foot });
  kit.quad([...on(q0), foot], [...on(q1), foot], [...on(q1, -deep), foot], [...on(q0, -deep), foot], "deck/plank");
  kit.quad([...on(q0, -deep), 3.2], [...on(q1, -deep), 3.2], [...on(q1), 3.2], [...on(q0), 3.2], "plain/black");
  kit.arch(a, b, { at: wide / 2, foot: mid, wide: 2 * r, high: r, thick: 0.75, out: 0.07, skin: brick, sides: 16, head: 2 });
  kit.fine(() => {
    const w = kit.onWall(on(q0, -deep), on(q1, -deep), foot);
    kit.bar(w, r - 1.2, r + 1.2, 0, 2.5, 0.06, "plain/black");
    kit.bar(w, r - 1.2, r + 1.2, 2.6, 3.4, 0.06, "plain/black");
  });
  const m = on(wide / 2), way = [on(wide / 2, 1)[0] - m[0], on(wide / 2, 1)[1] - m[1]];
  kit.steps(m, way, { wide: 4.4, top: foot, skin: "ashlar/sandstone" });
}

// Its front is the one on Linden Avenue: u runs north, v west.
register("b-f-day-school", (kit) => {
  const off = (LINK + D) / 2, [e, w] = [-W / 2 + IN, W / 2 - IN], h = LINK / 2;
  kit.at({ at: [-off, 0], turn: -90 }, () => pavilion(kit, { behind: true }));
  kit.at({ at: [off, 0], turn: 90 }, () => pavilion(kit, { behind: true }));
  entry(kit, [-h, e], [h, e]);
  entry(kit, [h, w], [-h, w]);
  for (const [v, s] of [[e, 1], [w, -1]]) {
    kit.cornice([[-s * h, v], [s * h, v]], LOW - 0.75, { high: 0.75, out: 0.6, skin: "brown", style: "bracket", every: 0.7, closed: false });
    // The courses stop at the arch.
    kit.fine(() => {
      for (const g of [-1, 1]) for (const [z0, z1, out, skin] of [[-0.12, 0.14, 0.09, stone], [0.92, 1.1, 0.06, pale]]) {
        const [a, b] = [g * h, g * 3.4];
        kit.band(s * g < 0 ? [[a, v], [b, v]] : [[b, v], [a, v]], z0, z1, out, skin, { closed: false });
      }
    });
  }
  fence(kit, true);
  pickets(kit);
  flag(kit);
  // The dark pipe that FJ shows over the entry, behind the ridge. The panorama of about 1908 has
  // a small ventilator there.
  kit.fine(() => {
    const [u, v, foot] = [3.6, 0, LOW + RISE - 0.5];
    kit.cylinder([u, v], foot, foot + 1.8, 0.2, 0.2, { sides: 10, skin: "tinroof/tin" });
    kit.lathe([u, v], [[0.2, foot + 1.8], [0.42, foot + 1.85], [0.05, foot + 2.18]], { sides: 10, skin: "tinroof/tin" });
  });
  // The roof of the link runs into those of the pavilions.
  kit.gable([-h - 8.6, e, h + 8.6, w], LOW, RISE + 0.1, { along: "u", over: 0.7, ends: [0, 0], skin: roof, trim: "brown" });
});

// Houses of Brooklyn. All but the last two are in the view from Denny Hall of about 1896, DL. The picture shows their east
// and north sides. Their walls, roofs and the openings on those two sides are read off it, as far as
// a scan of 850 pixels tells them. The south and west sides are guesses, and so are thin parts such
// as frames and boards. See docs/research/brooklyn.md.
//
//   brooklyn-hipped   the large white house on Brooklyn Avenue
//   brooklyn-gabled   a narrow gable between two wings
//   brooklyn-cottage  three tall windows in a row
//   brooklyn-chapel   the first church of Brooklyn, brooklyn-landes-house the house at 45th Street, each
//                     from a photograph of its own
//   brooklyn-store    two deep buildings with flat tops, NS1221 light and NS1220 dark on its long side
import { register } from "./index.js";
import { corners, onto, raised, volume } from "./public-parts.js";
import { opening } from "./church-parts.js";

const glass = { trim: "white", ring: 0.1, bars: [2, 2], lit: 0.25 };
const door = (kit, a, b, x, skin = "plain/brown") => kit.fine(() => kit.bar(onto(kit, a, b), x - 0.45, x + 0.45, 0, 2.1, 0.05, skin));

register("brooklyn-hipped", (raw, record, plan) => {
  const w = plan.q.w / 2, d = plan.q.d / 2;
  return raised(raw, 0.5, [0, -d - 2], corners([-w, -d, w, d]), (kit) => {
    const eave = record.wall ?? 5.9, rise = record.rise ?? 3.2, wall = kit.facade({ on: "clapboard", paint: "white", trim: "white", storeys: 2, first: 3, bays: 0, corners: true, foot: "boards" });
    const [sw, se, ne, nw] = corners([-w, -d, w, d]), up = 3.45;
    volume(kit, [-w, -d, w, d], 0, eave, wall, { roof: "hip", rise, over: 0.45, trim: "white", skin: "roof/weathered" });
    // The pair of windows above the porch, a narrow one at the corner below, and more behind the fir that are guesses.
    for (const x of [3.3, 4.35]) opening(kit, sw, se, { x, y: up, w: 0.9, h: 1.75, ...glass });
    opening(kit, sw, se, { x: 1.1, y: 1, w: 0.6, h: 1.5, ...glass });
    for (const y of [0.8, up]) opening(kit, sw, se, { x: 2 * w - 2.2, y, w: 0.9, h: 1.75, ...glass });
    // An open porch with an arch.
    const p = [-w + 2.4, -d - 1.7, -w + 5.4, -d], q = corners(p), line = "plain/white";
    kit.solid(...p);
    kit.flat(q, 0.03, "deck/plank");
    for (const i of [0, 1]) kit.post([q[i][0] + (i ? -0.1 : 0.1), q[i][1] + 0.1], 0, 2.9, 0.18, "plain/white");
    for (const i of [3, 0, 1]) kit.arch(q[i], q[(i + 1) % 4], { at: 0.5, foot: 0, wide: i ? 1.1 : 2.3, high: 2.45, thick: 0.18, out: 0.02, skin: line, sides: 10 });
    kit.band(q, 2.7, 3, 0.1, line);
    kit.lean(p, 3, 3.35, { up: "back", over: 0.2, trim: "white", skin: "roof/weathered" });
    door(kit, sw, se, 3.9);
    kit.steps([-w + 3.9, p[1]], [0, -1], { wide: 1.6, skin: "plank" });
    // A small dark opening high in the front slope.
    kit.dormer([-w + 0.66 * 2 * w, -d + 1.35], "front", { z: eave + 0.95, wide: 0.9, high: 0.75, rise: 0.4, deep: 1.6, facade: { ...wall, storeys: 1, corners: false } });
    // The low wing on the north side with one window to the east.
    const n = [w, -d + 1, w + 2.6, d - 0.8], low = 3.6;
    kit.solid(...n);
    volume(kit, n, 0, low, { front: wall, right: wall, back: wall, left: null });
    kit.lean(n, low, low + 1, { up: "left", over: 0.3, trim: "white", skin: "roof/weathered" });
    opening(kit, [n[0], n[1]], [n[2], n[1]], { x: 1.4, y: 1, w: 0.8, h: 1.5, ...glass });
    opening(kit, [n[2], n[1]], [n[2], n[3]], { x: (n[3] - n[1]) / 2, y: 1, w: 0.8, h: 1.5, ...glass });
    for (const y of [0.8, up]) for (const x of [0.28, 0.72]) for (const [a, b, l] of [[nw, sw, 2 * d], [ne, nw, 2 * w]]) opening(kit, a, b, { x: x * l, y, w: 0.85, h: 1.7, ...glass });
    kit.chimney([0.8, 1], eave + rise - 1.4, eave + rise + 0.8, { skin: "brick/brick" });
  });
});

register("brooklyn-gabled", (raw, record, plan) => {
  const w = plan.q.w / 2, d = plan.q.d / 2;
  return raised(raw, 0.35, [0, -d - 2], corners([-w, -d, w, d]), (kit) => {
    const eave = record.wall ?? 2.9, rise = record.rise ?? 2.8, paint = record.paint ?? "cream", wall = kit.facade({ on: "clapboard", paint, trim: "white", storeys: 1, first: 0, bays: 0, corners: true, foot: "boards" });
    const [sw, se, ne, nw] = corners([-w, -d, w, d]);
    volume(kit, [-w, -d, w, d], 0, eave, wall, { roof: "gable", rise, over: 0.3, trim: "white" });
    opening(kit, sw, se, { x: w, y: 3, w: 0.7, h: 1.75, ...glass, bars: [1, 2] });
    for (const x of [0.3, 0.7]) opening(kit, sw, se, { x: x * 2 * w, y: 0.5, w: 0.65, h: 1.7, ...glass });
    // The wing to the south is the whiter of the two and has a flat top. That to the north has a window to the east.
    const south = [-w - 2, -d + 0.4, -w, d - 0.6], north = [w, -d + 0.8, w + 2.4, d - 0.2];
    volume(kit, south, 0, 3.3, { all: { ...wall, paint: "white" }, right: null }, { roof: "flat" });
    volume(kit, north, 0, 2.7, { all: wall, left: null });
    kit.lean(north, 2.7, 3.4, { up: "left", over: 0.25, trim: "white" });
    kit.solid(...south), kit.solid(...north);
    opening(kit, [north[0], north[1]], [north[2], north[1]], { x: 1.2, y: 0.8, w: 0.7, h: 1.3, ...glass });
    door(kit, [north[2], north[1]], [north[2], north[3]], (north[3] - north[1]) / 2);
    opening(kit, ne, nw, { x: w, y: 0.8, w: 0.75, h: 1.6, ...glass });
    kit.chimney([0, d - 1], eave + rise - 0.5, eave + rise + 0.9, { skin: "brick/brick" });
  });
});

register("brooklyn-cottage", (raw, record, plan) => {
  const w = plan.q.w / 2, d = plan.q.d / 2;
  return raised(raw, 0.3, [0, -d - 2], corners([-w, -d, w, d]), (kit) => {
    const eave = record.wall ?? 3, rise = record.rise ?? 2.8, wall = kit.facade({ on: "clapboard", paint: "white", trim: "white", storeys: 1, first: 0, bays: 0, corners: true, foot: "boards" });
    const [sw, se, ne, nw] = corners([-w, -d, w, d]);
    volume(kit, [-w, -d, w, d], 0, eave, wall, { roof: "gable", ridge: "across", rise, over: 0.35, trim: "white" });
    for (const x of [0.3, 0.59, 0.86]) opening(kit, sw, se, { x: x * 2 * w, y: 0.45, w: 1, h: 2.1, ...glass });
    for (const x of [0.25, 0.75]) opening(kit, ne, nw, { x: x * 2 * w, y: 0.8, w: 0.8, h: 1.6, ...glass });
    door(kit, ne, nw, w);
    kit.steps([0, d], [0, 1], { wide: 1.3, skin: "plank" });
    kit.chimney([0.6, 0.4], eave + rise - 0.5, eave + rise + 0.8, { skin: "brick/brick" });
  });
});

register("brooklyn-store", (raw, record, plan) => {
  const w = plan.q.w / 2, d = plan.q.d / 2;
  return raised(raw, 0.3, [0, -d - 3], corners([-w, -d, w, d]), (kit) => {
    const dark = record.paint === "brown", eave = record.wall ?? 7, front = kit.facade({ on: "clapboard", paint: "white", trim: "white", storeys: 2, first: 3.6, bays: 0, corners: true, foot: "boards" });
    const side = { ...front, on: dark ? "boards" : "clapboard", paint: dark ? "brown" : "cream", trim: dark ? "brown" : "white" }, [sw, se, ne, nw] = corners([-w, -d, w, d]);
    volume(kit, [-w, -d, w, d], 0, eave - 0.5, { all: side, front }, { roof: "flat" });
    // The walls go up past the roof, with a plain board along the top.
    const path = [sw, se, ne, nw];
    path.forEach((a, i) => kit.wall(a, path[(i + 1) % 4], 0.5, { ...(i ? side : front), corners: false }, { from: eave - 0.5, foot: 0 }));
    kit.band(path, eave - 0.12, eave, 0.12, "plain/" + (dark ? "brown" : "white"));
    for (const x of dark ? [0.72] : [0.24, 0.7]) opening(kit, sw, se, { x: x * 2 * w, y: 4.4, w: dark ? 1.1 : 0.95, h: 1.9, ...glass });
    // Below, the shop and its cover on posts.
    kit.fine(() => {
      const p = onto(kit, sw, se);
      for (const [l, r] of [[0.06, 0.38], [0.62, 0.94]]) kit.bar(p, l * 2 * w, r * 2 * w, 0.7, 2.7, 0.05, "plain/black"), kit.bar(p, l * 2 * w - 0.08, r * 2 * w + 0.08, 0.55, 0.7, 0.1, "plain/white");
      kit.bar(p, w - 0.55, w + 0.55, 0, 2.4, 0.05, "plain/brown");
    });
    const out = dark ? 3 : 2.2, cover = [dark ? -w - 3 : -w, -d - out, w, -d];
    kit.lean(cover, dark ? 2.6 : 3, 3.4, { up: "back", over: 0.1, trim: "white", skin: dark ? "tinroof/tin" : "roof/weathered" });
    for (const u of [cover[0] + 0.15, (cover[0] + w) / 2, w - 0.15]) kit.post([u, -d - out + 0.15], kit.ground(u, -d - out), dark ? 2.6 : 3, 0.14, "plain/white");
    if (dark) return;
    // Two windows high in the north side, near its middle.
    for (const v of [0.5, 0.73]) opening(kit, se, ne, { x: v * 2 * d, y: 4.2, w: 1.2, h: 1.9, ...glass });
  });
});

// The chapel at 4125 Brooklyn Avenue, from the photograph on Dorpat's page and the plan in Baist's
// atlas of 1908. A cross with a tower in its south-east corner. u runs north, v west. The heights
// come from the width of the gables in the atlas and are good to about a tenth.
register("brooklyn-chapel", (raw) => {
  const SOUTH = [-9.5, -4, 9.5, 5], EAST = [-4.5, -9, 4.5, -4], TOWER = [-8.7, -8.4, -4.5, -4.2];
  return raised(raw, 1, [0, -12], corners([-9.5, -9, 9.5, 5]), (kit) => {
    const eave = 6, rise = 4.4, paint = { on: "clapboard", paint: "white", trim: "white", storeys: 1, first: 0, bays: 0, corners: true, foot: "boards" }, wall = kit.facade(paint);
    volume(kit, SOUTH, 0, eave, wall, { roof: "gable", ridge: "across", rise, over: 0.45, trim: "white" });
    volume(kit, EAST, 0, eave, { all: wall, back: null }, { roof: "gable", rise, over: 0.45, ends: [0.45, -4.5], trim: "white" });
    kit.solid(...SOUTH), kit.solid(...EAST), kit.solid(...TOWER);
    // Tall windows in the two gables, of three lights to the south and four to the east.
    const [sw, se, ne, nw] = corners(SOUTH), [a, b] = corners(EAST), tall = { y: 1.9, h: 4.1, trim: "white", ring: 0.14, lit: 0.2 };
    opening(kit, nw, sw, { x: 4.5, w: 2.3, bars: [3, 3], ...tall });
    opening(kit, a, b, { x: 4.5, w: 2.3, bars: [4, 3], ...tall });
    opening(kit, nw, sw, { x: 4.5, y: 7.2, w: 0.9, h: 1.3, ...glass });
    opening(kit, a, b, { x: 4.5, y: 7.4, w: 1.1, h: 0.75, head: "round", ...glass });
    for (const [p, q] of [[nw, sw], [a, b]]) kit.band([p, q], eave - 0.1, eave + 0.2, 0.1, "plain/white", { closed: false });
    opening(kit, se, ne, { x: 16.3, w: 1.2, bars: [2, 3], ...tall });
    // The tower: boards, a belt of shingles, an open belfry with arches, a flared spire and a cross.
    const [l, f, r, k] = TOWER, m = [(l + r) / 2, (f + k) / 2], w = r - l, path = corners(TOWER), belt = kit.facade({ ...paint, on: "shingles", corners: false });
    volume(kit, TOWER, 0, 8.4, wall);
    volume(kit, TOWER, 8.4, 10.6, belt, { roof: "flat" });
    kit.band(path, 8.3, 8.5, 0.12, "plain/white");
    kit.band(path, 10.5, 10.75, 0.15, "plain/white");
    const top = 14.5, side = "plain/white";
    path.forEach((p, i) => {
      const q = path[(i + 1) % 4], at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      for (const t of [0, 1 / 3, 2 / 3]) kit.post(at(t), 10.7, top, t ? 0.16 : 0.24, side);
      kit.fine(() => {
        kit.beam([...p, 11.6], [...q, 11.6], 0.08, 0.14, side);
        for (const t of [1, 3, 5]) kit.arch(p, q, { at: (w * t) / 6, foot: 11, wide: 1.1, high: 3.1, thick: 0.14, out: 0.03, skin: side, sides: 8 });
      });
      kit.beam([...p, top - 0.15], [...q, top - 0.15], 0.24, 0.5, side);
    });
    kit.spire(m, w / Math.SQRT2, top, 7, { sides: 4, over: 0.5, bell: 0.12, trim: "white", finial: 0 });
    kit.fine(() => {
      kit.cylinder(m, 11.6, 12.6, 0.5, 0.3, { sides: 10, skin: "plain/iron" });
      kit.beam([...m, top + 6.9], [...m, top + 8.2], 0.1, 0.1, side);
      kit.beam([m[0] - 0.35, m[1], top + 7.8], [m[0] + 0.35, m[1], top + 7.8], 0.1, 0.1, side);
    });
    // The door in its south face under a small hood, a narrow window beside the corner.
    door(kit, path[3], path[0], 1.7, "plain/tan");
    opening(kit, path[3], path[0], { x: 1.7, y: 2.2, w: 0.9, h: 0.6, ...glass });
    const hood = [l - 1, m[1] - 0.6, l, m[1] + 1.8];
    kit.lean(hood, 3, 3.6, { up: "right", over: 0.15, trim: "white" });
    kit.steps([l, m[1] + 0.4], [-1, 0], { wide: 2.2, skin: "plank" });
    opening(kit, path[0], path[1], { x: 2.1, y: 1.8, w: 0.55, h: 3, ...glass });
    // The low wing at the back, with its deck to the south.
    const back = [-3, 5, 3, 9];
    kit.solid(...back);
    volume(kit, back, 0, 3.4, { all: wall, front: null });
    kit.lean(back, 3.4, 5, { up: "front", over: 0.3, trim: "white" });
    kit.chimney([2, 3], eave + 2.6, eave + rise + 1, { skin: "brick/brick" });
  });
});

// The house on the north-west corner of 45th Street and Brooklyn Avenue, photographed in 1898. The
// picture shows the east front with the door and the south side. The atlas gives the size.
register("brooklyn-landes-house", (raw) => {
  const w = 5.2, d = 6;
  return raised(raw, 0.9, [0, -d - 4], corners([-w - 1.6, -d - 2.2, w, d]), (kit) => {
    const eave = 6.6, up = 3.3, wall = kit.facade({ on: "clapboard", paint: "cream", trim: "white", storeys: 2, first: up, bays: 0, corners: true, foot: "boards" }), line = "plain/white";
    const tall = { w: 0.85, h: 1.85, ...glass, bars: [1, 2] };
    volume(kit, [-w, -d, w, d], 0, up, wall);
    // Above, the south-east corner is open, a loggia with posts.
    const cut = [-w + 3.6, -d + 1.9], round = [[-w, cut[1]], cut, [cut[0], -d], [w, -d], [w, d], [-w, d]];
    round.forEach((a, i) => kit.wall(a, round[(i + 1) % 6], eave - up, i < 2 ? { ...wall, corners: false } : wall, { from: up, foot: 0 }));
    kit.flat(corners([-w, -d, cut[0], cut[1]]), up + 0.05, "deck/plank");
    kit.flat(corners([-w, -d, cut[0], cut[1]]), eave - 0.4, "plain/white");
    kit.band([[-w, cut[1]], [-w, -d], [cut[0], -d]], eave - 0.4, eave, 0.02, line, { closed: false });
    kit.band([[-w, cut[1]], [-w, -d], [cut[0], -d]], up, up + 0.55, 0.02, "clapboard/cream", { closed: false });
    for (const p of [[-w + 0.1, -d + 0.1], [-w + 1.4, -d + 0.1], [cut[0] - 0.15, -d + 0.1]]) kit.post(p, up + 0.5, eave - 0.3, 0.2, line);
    opening(kit, round[0], round[1], { x: 1.9, y: up + 0.7, ...tall });
    // The roof goes far out on brackets. A low dormer to the east with a pair of windows, one to the south.
    kit.hip([-w, -d, w, d], eave, 3, { over: 0.85, trim: "white" });
    kit.fine(() => {
      for (let x = -w + 0.4; x < w; x += 0.95) kit.box([x, -d - 0.7, eave - 0.2], [x + 0.12, -d, eave - 0.05], line);
      for (let y = -d + 0.4; y < d; y += 0.95) kit.box([-w - 0.7, y, eave - 0.2], [-w, y + 0.12, eave - 0.05], line);
    });
    const small = kit.facade({ on: "shingles", paint: "brown", trim: "white", storeys: 1, first: 0, bays: 0 });
    for (const [x0, y0, x1, y1, a, b] of [[-0.2, -d + 0.9, 2.6, -d + 4, 0, 1], [-w + 0.9, -1.2, -w + 4, 1.6, 3, 0]]) {
      const q = corners([x0, y0, x1, y1]), long = 2.8;
      volume(kit, [x0, y0, x1, y1], eave + 0.7, eave + 1.95, small, { roof: "hip", rise: 0.85, over: 0.6, trim: "white" });
      for (const t of [0.29, 0.71]) opening(kit, q[a], q[b], { x: long * t, y: eave + 0.95, w: 0.85, h: 0.85, trim: "white", bars: [3, 3], ring: 0.08, lit: 0.2 });
    }
    // A bay of two storeys at the north end of the front.
    const bay = [[1.9, -d], [2.7, -d - 0.8], [4.2, -d - 0.8], [5, -d]];
    for (let i = 0; i < 3; i++) {
      const [a, b] = [bay[i], bay[i + 1]], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      kit.wall(a, b, eave - 0.1, { ...wall, corners: false }, {});
      for (const y of [0.6, up + 0.6]) opening(kit, a, b, { x: long / 2, y, ...tall, w: i === 1 ? 1 : 0.7 });
    }
    // The porch: a wall of boards, round posts, a low roof that turns the corner.
    const P = [-w - 1.5, -d - 2.2, 1.7, -d], S = [-w - 1.5, -d, -w, -d + 3.4], rim = [[-w - 1.5, -d + 3.4], [-w - 1.5, -d - 2.2], [1.7, -d - 2.2], [1.7, -d]];
    for (const q of [P, S]) kit.solid(...q), kit.flat(corners(q), 0.02, "deck/plank");
    const gap = [-2.1, -0.4], half = { ...wall, corners: false };
    for (const [a, b] of [[rim[0], rim[1]], [rim[1], [gap[0], P[1]]], [[gap[1], P[1]], rim[2]], [rim[2], rim[3]]]) kit.wall(a, b, 0.85, half, {}), kit.beam([...a, 0.88], [...b, 0.88], 0.2, 0.08, line);
    for (const p of [[P[0] + 0.12, S[3] - 0.15], [P[0] + 0.12, -d + 0.6], [P[0] + 0.12, P[1] + 0.55], [P[0] + 0.12, P[1] + 0.12], [P[0] + 1, P[1] + 0.12], [gap[0] - 0.1, P[1] + 0.12], [gap[1] + 0.1, P[1] + 0.12], [1.1, P[1] + 0.12], [1.58, P[1] + 0.12]]) kit.cylinder(p, 0.85, 2.6, 0.12, 0.1, { sides: 8, skin: line });
    kit.band(rim, 2.55, 2.95, 0.05, line, { closed: false });
    kit.lean(P, 2.95, 3.5, { up: "back", over: 0.3, trim: "white" });
    kit.lean(S, 2.95, 3.5, { up: "right", over: 0.3, trim: "white" });
    kit.steps([(gap[0] + gap[1]) / 2, P[1]], [0, -1], { wide: 1.7, skin: "plank" });
    const [sw, se, ne, nw] = corners([-w, -d, w, d]);
    door(kit, sw, se, w - 1.2);
    opening(kit, sw, se, { x: 1.4, y: 0.6, ...tall });
    for (const x of [2, 5, 8.2]) opening(kit, nw, sw, { x, y: up + 0.6, ...tall });
    for (const x of [2, 5.2, 9.8]) opening(kit, nw, sw, { x, y: 0.6, ...tall });
    // The north and west sides are guesses.
    for (const y of [0.6, up + 0.6]) for (const [a, b, long] of [[se, ne, 2 * d], [ne, nw, 2 * w]]) for (const t of [0.25, 0.7]) opening(kit, a, b, { x: t * long, y, ...tall });
  });
});

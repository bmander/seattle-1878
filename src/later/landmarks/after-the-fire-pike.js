// Houses round Pike Street between Front and Second, as a photographer on a roof north of Pike
// saw them on 6 June 1889, while the business streets burned (photograph CU).
//
// Measured in CU: the roofs, chimneys and north sides that look to the camera, to about 20 cm
// on the terrace and half a metre at Union. The plan is that of the Sanborn maps of 1888 and
// 1893. Guessed: the fronts on Front, Pike and Second, which the camera did not see, and the
// south sides. See docs/research/after-the-fire-pike.md.
//
// Written in the metres of the scene and in elevations, as in valley-middle.js.
import { register } from "./index.js";
import { house } from "./valley-middle.js";
import { door } from "./church-parts.js";

const WEST = "left", EAST = "right", NORTH = "back";
const TIN = "tarroof/canvas", BLACK = "plain/black";

// A flat piece on a wall that runs from a to b, dark unless it says otherwise.
const patch = (h, a, b, z0, z1, skin = "plain/iron", out = 0.04) => {
  const p = h.kit.onWall(h.P(...a), h.P(...b)), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  h.kit.plane([p(0, h.Z(z0), out), p(l, h.Z(z0), out), p(l, h.Z(z1), out), p(0, h.Z(z1), out)], skin);
};
const block = ({ kit, X, Y, Z }, [x0, y0, x1, y1], z0, z1, skin, more) => kit.box([X(x0), Y(y0), Z(z0)], [X(x1), Y(y1), Z(z1)], skin, more);
const pipe = ({ kit, P, Z }, x, y, z0, z1, r = 0.02) => kit.fine(() => kit.cylinder(P(x, y), Z(z0), Z(z1), r, r, { sides: 8, skin: BLACK }));

// Terrace of four houses, 1513 to 1519 Second. The camera stands over its north end, so its pale
// roof fills the foreground: four levels that go down with the street and fall to the back, low
// walls between them that the roof meets toward the front, eight chimneys and four vent pipes.
register("atf-pike-terrace", house((h, record) => {
  const { kit, X, Y, Z, P, trim, plain, guess } = h, floor = record.floor;
  // The north and the south end of each house, and its roof at the back and at the front. The
  // second wall hides the two southern roofs, so they lie under the line of sight: a guess.
  const back = -236.3, well = -232.3;
  const units = [
    { n: 384.7, s: 378.7, w: -3.9, e: -3.3, front: -225 },
    { n: 378.7, s: 372.6, w: -4.3, e: -3.7, front: -225.4 },
    { n: 372.6, s: 366.8, w: -5.2, e: -4.85, front: -225.4 },
    { n: 366.8, s: 360.8, w: -6, e: -5.75, front: -225.4 },
  ];
  const roof = (u, x) => u.w + ((u.e - u.w) * (x - back)) / (u.front - back);
  const tin = (u, x0, x1, y0, y1) => kit.plane([[X(x0), Y(y0), Z(roof(u, x0))], [X(x1), Y(y0), Z(roof(u, x1))], [X(x1), Y(y1), Z(roof(u, x1))], [X(x0), Y(y1), Z(roof(u, x0))]], TIN);
  // A wall along the street or across it, under the slope of the roof.
  const side = (u, y, x0, x1, f) => {
    const l = Math.abs(x1 - x0);
    kit.wall(P(x0, y), P(x1, y), Z(roof(u, x0)), { ...f, corners: false }, { top: [[l, Z(roof(u, x1))], [0, Z(roof(u, x0))]] });
  };
  units.forEach((u, i) => {
    tin(u, well, u.front, u.s, u.n);
    kit.wall(P(u.front, u.s), P(u.front, u.n), Z(u.e), kit.facade({ on: "clapboard", paint: h.paint, trim, storeys: 2, first: 3.7, bays: 0, corners: true, foot: "brick" }));
    if (i === 0) side(u, u.n, u.front, well, plain);
    if (i === 3) side(u, u.s, well, u.front, guess(2, 7.7, 3.7));
  });
  // The rear wings, two houses to each, and the light well between them.
  for (const [i, n, s] of [[0, 383.1, 378.7], [1, 378.7, 374.9], [2, 370.6, 366.8], [3, 366.8, 362.7]]) {
    const u = units[i];
    tin(u, back, well, s, n);
    kit.wall(P(back, n), P(back, s), Z(u.w), guess(2, n - s, 3.7));
    if (i % 2 === 0) side(u, n, well, back, guess(2, 4, 3.7));
    else side(u, s, back, well, guess(2, 4, 3.7));
  }
  for (const [i, a, b] of [[1, 374.9, 372.6], [2, 372.6, 370.6], [0, 384.7, 383.1], [3, 362.7, 360.8]]) kit.wall(P(well, a), P(well, b), Z(roof(units[i], well)), plain);
  kit.solid(X(back), Y(360.8), X(-225.4), Y(384.7));
  // The walls between the houses, covered like the roof. Their tops lie almost level, and the
  // roof rises to them before the front.
  const party = (y, x0, x1, z0, za, zb, thick = 0.3) => {
    const g = Y(y) - thick / 2, k = Y(y) + thick / 2, [l, r, o, a, b] = [X(x0), X(x1), Z(z0), Z(za), Z(zb)];
    kit.quad([r, k, o], [l, k, o], [l, k, a], [r, k, b], TIN);
    kit.quad([l, g, o], [r, g, o], [r, g, b], [l, g, a], TIN);
    kit.quad([l, g, a], [r, g, b], [r, k, b], [l, k, a], TIN);
    kit.quad([l, k, o], [l, g, o], [l, g, a], [l, k, a], TIN);
    kit.quad([r, g, o], [r, k, o], [r, k, b], [r, g, b], TIN);
  };
  party(378.7, back, -225.1, -4.4, -3.57, -3.28);
  party(372.6, -232.2, -225.5, -5.4, -3.8, -3.72);
  party(366.8, back, -225.5, -6.2, -4.98, -4.85);
  party(370.55, back, well, -5.4, -4.48, -4.41, 0.25);
  // The cornice of the rear wing: white, and dark under it.
  const edge = (a, b, z0, z1) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / d, -(b[0] - a[0]) / d], e = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
    const run = (out, drop, wide, high, skin) => kit.beam([X(a[0]) + n[0] * out - e[0] * 0.1, Y(a[1]) + n[1] * out - e[1] * 0.1, Z(z0) - drop], [X(b[0]) + n[0] * out + e[0] * 0.25, Y(b[1]) + n[1] * out + e[1] * 0.25, Z(z1) - drop], wide, high, "plain/" + skin);
    run(0.12, 0.04, 0.3, 0.14, "white");
    kit.fine(() => { run(0.07, 0.22, 0.16, 0.22, "weathered"); run(0.05, 0.42, 0.1, 0.18, "white"); });
  };
  edge([well, 383.1], [back, 383.1], roof(units[0], well), -3.9);
  edge([back, 383.1], [back, 378.7], -3.9, -3.9);
  edge([back, 378.7], [back, 374.9], -4.3, -4.3);
  edge([back, 370.6], [back, 366.8], -5.2, -5.2);
  edge([back, 366.8], [back, 362.7], -6, -6);
  // Chimneys of brick with a collar under the top.
  const tower = (i, x, y, z1, wide, deep = wide, skin = "brick/pinkbrick") => {
    const w = wide / 2, d = deep / 2, z0 = roof(units[i], x) - 0.1, ring = [[X(x) - w, Y(y) - d], [X(x) + w, Y(y) - d], [X(x) + w, Y(y) + d], [X(x) - w, Y(y) + d]];
    kit.box([X(x) - w, Y(y) - d, Z(z0)], [X(x) + w, Y(y) + d, Z(z1)], skin);
    kit.fine(() => {
      for (const [a, b, o] of [[0.4, 0.33, 0.035], [0.33, 0.1, 0.07], [0.1, 0, 0.04]]) kit.band(ring, Z(z1) - a, Z(z1) - b, o, skin);
      for (const [a, b, o] of [[0.335, 0.325, 0.075], [0.105, 0.095, 0.075]]) kit.band(ring, Z(z1) - a, Z(z1) - b, o, "plain/weathered");
      kit.box([X(x) - w + 0.09, Y(y) - d + 0.09, Z(z1)], [X(x) + w - 0.09, Y(y) + d - 0.09, Z(z1) + 0.015], BLACK);
      kit.band(ring, Z(z0), Z(z0) + 0.2, 0.035, TIN);
    });
  };
  tower(0, -226.8, 384.4, -3.15, 0.5);
  tower(1, -227.05, 376.2, -3.1, 0.55, 0.45);
  tower(1, -227.35, 372.9, -3.28, 0.48, 0.4);
  tower(0, -232.35, 383.75, -3.03, 0.35);
  tower(0, -232.3, 379.4, -3.08, 0.35);
  tower(1, -232, 373.8, -3.62, 0.34);
  tower(1, -235.5, 375.05, -3.75, 0.32);
  tower(0, -235.95, 381.5, -3.05, 0.33);
  for (const [i, x, y, high] of [[1, -230.97, 374.4, 0.5], [1, -231.37, 374.2, 0.48], [0, -232.85, 378.05, 0.62], [0, -232.74, 383.65, 0.5]]) pipe(h, x, y, roof(units[i], x) - 0.05, roof(units[i], x) + high);
  // The front on Second is not in the picture, but the flat tops of its bays are. The map has the
  // bays too, and the steps at every second wall between the houses.
  const room = kit.facade({ on: "clapboard", paint: h.paint, trim, storeys: 2, first: 3.7, bays: 1, window: "sash", corners: true, foot: "brick", lit: 0.3 });
  units.forEach((u, i) => {
    const [n, s, z, out] = [[380.9, 378.75, -3.45, -224.15], [376.35, 374.15, -3.66, -223.9], [371.5, 369.2, -4.95, -224.2], [366.3, 363.9, -5.85, -224.2]][i];
    kit.wall(P(out, s), P(out, n), Z(z) - 0.12, room);
    kit.wall(P(u.front, s), P(out, s), Z(z) - 0.12, plain);
    kit.wall(P(out, n), P(u.front, n), Z(z) - 0.12, plain);
    block(h, [u.front, s - 0.12, out + 0.12, n + 0.12], z - 0.14, z, TIN, { under: true });
    kit.fine(() => block(h, [u.front, s - 0.06, out + 0.06, n + 0.06], z - 0.4, z - 0.14, "plain/iron", { top: false }));
  });
  for (const [y, i] of [[383, 0], [377.6, 1], [368.1, 2], [362.6, 3]]) {
    const x = units[i].front;
    door(kit, P(x, y - 1), P(x, y + 1), { x: 1, y: Z(floor), w: 0.95, h: 2.2, light: 0.4, trim, paint: "brown" });
    kit.steps(P(x, y), [1, 0], { wide: 1.4, top: Z(floor), skin: "plank", sides: trim, rails: trim });
  }
}));

// Concord House. The long north side has one row of windows straight under the eave and one
// below it. The roof is pale at the east and dark at the west, where the shingles are newer or
// the paint ends.
register("atf-pike-concord", house((h) => {
  const { kit, X, Y, Z, P, paint, trim, plain, north, posts, stack } = h;
  const e = -261.1, w = -296.7, n = 285.4, s = 277, mid = 281.2, eave = -13.6, ridge = -10.95, over = 0.35;
  const shop = kit.facade({ on: "clapboard", paint, trim, storeys: 1, first: 3, bays: 2, ground: "shop", corners: true, foot: "boards" });
  const rooms = (bays, storeys = 3) => kit.facade({ on: "clapboard", paint, trim, storeys, first: 3, bays, window: "cottage", corners: true, foot: "boards", lit: 0.3 });
  kit.wall(P(e, n), P(w, n), Z(eave), plain);
  kit.wall(P(w, s), P(e, s), Z(eave), rooms(11));
  kit.wall(P(e, s), P(e, n), Z(eave), plain, { gable: ridge - eave });
  kit.wall(P(w, n), P(w, s), 3.1, shop);
  kit.wall(P(w, n), P(w, s), Z(eave) - 3.1, rooms(3, 2), { from: 3.1, foot: 0, gable: ridge - eave });
  kit.solid(X(w), Y(s), X(e), Y(n));
  const drop = (over * (ridge - eave)) / (n - mid), l = w - 0.3, r = e + 0.3, y1 = n + over, low = eave - drop;
  const q = (x, y, z) => [X(x), Y(y), Z(z)], a = -288.3, b = -287.5;
  kit.plane([q(r, y1, low), q(b, y1, low), q(a, mid, ridge), q(r, mid, ridge)], "roof/weathered");
  kit.plane([q(b, y1, low), q(l, y1, low), q(l, mid, ridge), q(a, mid, ridge)], "roof/shingle");
  kit.plane([q(l, s - over, low), q(r, s - over, low), q(r, mid, ridge), q(l, mid, ridge)], "roof/weathered");
  kit.fine(() => {
    kit.beam(q(l, y1, low - 0.08), q(r, y1, low - 0.08), 0.05, 0.16, "plain/weathered");
    for (const x of [l, r]) for (const y of [y1, s - over]) kit.beam(q(x, y, low - 0.1), q(x, mid, ridge - 0.1), 0.06, 0.2, "plain/" + trim);
    kit.beam(q(l, mid, ridge), q(r, mid, ridge), 0.24, 0.05, "plain/weathered");
    // The eave throws a shade on the wall, in which the upper windows stand.
    kit.bar(kit.onWall(P(e, n), P(w, n)), 0, e - w, Z(-15.78), Z(-15.7), 0.03, "plain/" + trim, { ends: false });
  });
  const at = [-262.6, -265.1, -268.1, -270.4, -273.2, -275.8, -278.6, -281.2, -283.7, -286.2, -288.5];
  for (const x of at) { north(n, x, -14.62, -13.98, 0.75, { hood: 0 }); north(n, x, -17.45, -15.95, 0.75); }
  stack(-267.7, 280.6, -11.4, -10.25, { wide: 0.75, deep: 0.5 });
  // The stair in the open at the east end. CU has its tall posts, the map has a stair here. How
  // it turned is a guess.
  const o = e + 1.55, stage = (z) => kit.box([X(e), Y(277.4), Z(z) - 0.12], [X(o), Y(286.4), Z(z)], "deck/plank", { under: true });
  posts([277.5, 280.4, 283.4, 286.3].map((y) => [o - 0.08, y]), -22, -13.9, 0.16);
  posts([[e + 0.1, 286.3]], -22, -13.9, 0.16);
  for (const z of [-18.1, -15.4]) {
    stage(z);
    kit.fine(() => { kit.rail(P(o - 0.08, 277.5), P(o - 0.08, 286.3), Z(z), { high: 0.9, skin: trim }); kit.rail(P(o - 0.08, 286.3), P(e, 286.3), Z(z), { high: 0.9, skin: trim }); });
    door(kit, P(e, s), P(e, n), { x: 6.6, y: Z(z), w: 0.85, h: 2, light: 0.2, trim, paint: "brown" });
  }
  h.lean(e, 277.3, o + 0.1, 286.5, -13.95, -13.6, "left", { skin: "roof/weathered" });
  kit.fine(() => { for (const [z0, z1, a, b] of [[-21.4, -18.1, 279, 283], [-18.1, -15.4, 283, 279]]) for (const x of [e + 0.35, o - 0.3]) kit.beam(q(x, a, z0), q(x, b, z1), 0.06, 0.26, "plain/" + trim); });
}));

// Clayton House, the largest frame building of its block. Its boards were dark, without paint or
// long in the weather, under a flat pale roof with a chimney at every second room.
register("atf-pike-clayton", house((h, record) => {
  const { kit, X, Y, Z, P, trim, belt } = h;
  const e = -261.1, w = -296.7, n = 268.2, s = 254.7, floor = record.floor;
  const wall = (bays, more) => kit.facade({ on: "clapboard", paint: h.paint, trim: "weathered", storeys: 3, first: 3.6, bays, window: "sash", corners: true, foot: "boards", lit: 0.3, ...more });
  // The roof falls a little to the east.
  const top = (x) => Z(-12.2 + (1.1 * (e - x)) / (e - w)), roofs = [P(w, s), P(e, s), P(e, n), P(w, n)];
  kit.wall(P(e, n), P(w, n), top(e), wall(0), { top: [[e - w, top(w)], [0, top(e)]] });
  kit.wall(P(w, s), P(e, s), top(e), wall(11), { top: [[e - w, top(e)], [0, top(w)]] });
  kit.wall(P(e, s), P(e, n), top(e), wall(0));
  kit.wall(P(w, n), P(w, s), Z(floor) + 3.6, wall(3, { storeys: 1, ground: "shop" }));
  kit.wall(P(w, n), P(w, s), top(w) - 3.6, wall(4, { storeys: 2 }), { from: 3.6, foot: 0 });
  kit.solid(X(w), Y(s), X(e), Y(n));
  kit.plane(roofs.map((p, i) => [...p, top(i === 0 || i === 3 ? w : e)]), TIN);
  kit.fine(() => {
    const lip = (x0, y0, x1, y1) => kit.beam([X(x0), Y(y0), top(x0) - 0.06], [X(x1), Y(y1), top(x1) - 0.06], 0.3, 0.16, "plain/weathered");
    lip(w - 0.1, n + 0.1, e + 0.1, n + 0.1); lip(e + 0.1, n + 0.1, e + 0.1, s - 0.1); lip(w - 0.1, s - 0.1, e + 0.1, s - 0.1);
  });
  kit.cornice([P(w, n), P(w, s)], top(w) - 0.75, { high: 0.8, out: 0.45, skin: "weathered", closed: false });
  belt([e, 262.2], [e, 261.9], -21, -12.4, 0.1, "plain/iron");
  // A stub at the edge of the roof for each stove below.
  for (const [x, y, high] of [[-261.8, 266.6, 0.75], [-264.4, 266.9, 0.8], [-278.4, 256, 0.75], [-285.7, 256, 0.8], [-285, 267.4, 0.7], [-292.5, 256, 0.8], [-292.3, 267.4, 0.75]])
    kit.chimney([X(x), Y(y)], top(x) - 0.2, top(x) + high, { wide: 0.4, deep: 0.4 });
  // Something high and white at the south-east corner of the roof, and dark beside it.
  block(h, [-267.4, 254.9, -261.5, 256.2], -12.2, -10.05, "boards/white");
  block(h, [-268.6, 254.9, -267.4, 256.1], -12.2, -10.1, "boards/brown");
}));

// 110 Pike from behind. A white gable with two windows of different size, a dark cloth below
// them, and a little white entry with a sloping roof at the corner.
register("atf-pike-110", house((h) => {
  const { kit, X, Y, Z, P, trim, plain, guess, part, north, lean, stack } = h, e = -260.5, w = -266.5, n = 337.1, s = 324.5;
  const main = part(w, s, e, n, -13.75, -10.6, { ridge: "in", storeys: 2, over: 0.38, skin: "roof/shingle" });
  const shop = kit.facade({ on: "clapboard", paint: h.paint, trim, storeys: 2, first: 2.9, bays: 2, window: "cottage", ground: "shop", corners: true, foot: "boards" });
  kit.body([main], { dress: (q) => (q.side === NORTH || q.side === EAST ? plain : q.side === WEST ? guess(1, 5) : shop) });
  north(n, -263.7, -14.96, -13.67, 0.78);
  north(n, -262.05, -14.84, -13.97, 0.5);
  const east = (y, sill, head, w) => patch(h, [e, y - w / 2], [e, y + w / 2], sill, head);
  for (const [y, sill, head, wide] of [[327.5, -15.5, -13.98, 0.5], [331, -15.4, -14.1, 0.85], [331.2, -17.4, -16.6, 0.8]]) {
    east(y, sill, head, wide);
    kit.fine(() => { for (const t of [y - wide / 2 - 0.06, y + wide / 2 + 0.06]) patch(h, [e, t - 0.06], [e, t + 0.06], sill - 0.08, head + 0.1, "plain/" + trim, 0.05); });
  }
  // The entry at the corner.
  lean(-261.5, n, -260.4, 338, -13.75, -13.4, "front", { skin: TIN });
  kit.walls([P(-260.45, n), P(-260.45, 337.95), P(-261.45, 337.95), P(-261.45, n)], Z(-13.8), plain, { open: true });
  // Cloth on a line below the window. Bedding or a rug, by its size.
  const cloth = [[-261.75, -15.75], [-263.6, -15.7], [-263.75, -14.72], [-261.7, -14.55]].map(([x, z]) => [X(x), Y(338.2), Z(z)]);
  kit.plane(cloth, "plain/iron");
  kit.plane([...cloth].reverse(), "plain/iron");
  stack(-263.6, 327, -11.2, -9.95, { wide: 0.45, deep: 0.45, skin: "plain/canvas" });
  stack(-265, 330, -12.6, -10.15, { wide: 0.42, deep: 0.42 });
}));

// 104 and 106 Pike, new in June 1889 or still in the hands of the carpenters. The low roof is
// of bare boards that lie along the ridge, with gaps between them and no shingles yet.
register("atf-pike-104", house((h) => {
  const { kit, X, Y, Z, P, trim, plain, guess } = h;
  const e = -268.9, w = -278.3, s = 325.3, n = 337.2, mid = -272.5, eave = -12, ridge = -10, west = -11.6;
  const up = (x) => (x > mid ? ridge - (x - mid) * 0.55 : ridge - ((mid - x) * (ridge - west)) / (mid - w));
  const raw = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, foot: "boards" });
  const shop = kit.facade({ on: "clapboard", paint: h.paint, trim, storeys: 2, first: 3.8, bays: 4, window: "sash", ground: "shop", corners: true, foot: "boards" });
  kit.wall(P(w, s), P(e, s), Z(eave), shop, { top: [[e - w, Z(up(e))], [mid - w, Z(ridge)], [0, Z(up(w))]] });
  kit.wall(P(e, n), P(w, n), Z(eave), kit.facade({ on: "boards", paint: "canvas", trim, bays: 0, foot: "boards" }), { top: [[e - w, Z(up(w))], [e - mid, Z(ridge)], [0, Z(up(e))]] });
  kit.wall(P(e, s), P(e, n), Z(up(e)), raw);
  kit.wall(P(w, n), P(w, s), Z(up(w)), guess(2, 11.9, 3.8));
  kit.solid(X(w), Y(s), X(e), Y(n));
  // Boards about 28 cm wide on both slopes, the gaps where CU has them.
  const q = (x, y) => [X(x), Y(y), Z(up(x)) + 0.05], a = s - 0.35, b = n + 0.25;
  kit.plane([q(e + 0.45, a), q(e + 0.45, b), q(mid, b), q(mid, a)], "deck/canvas");
  kit.plane([q(mid, a), q(mid, b), q(w - 0.3, b), q(w - 0.3, a)], "deck/canvas");
  const lift = (x, y) => [X(x), Y(y), Z(up(x)) + 0.075], strip = (x, y0, y1, wide) => kit.plane([lift(x, y0), lift(x, y1), lift(x - wide, y1), lift(x - wide, y0)], "plain/iron");
  for (const [x, y0, y1, wide] of [[-271.6, 326, 333.1, 0.16], [-270.72, 325.9, 331, 0.17], [-269.6, 325.6, 332.9, 0.16], [-269.1, 325.5, 327.5, 0.17], [-268.45, 326.3, 329.9, 0.12], [-270.5, 331.7, 336.7, 0.13], [-269.5, 333.4, 337.1, 0.13], [-268.5, 333.6, 335.7, 0.12]]) strip(x, y0, y1, wide);
  kit.fine(() => {
    for (const x of [e + 0.45, w - 0.3]) kit.beam([X(x), Y(a), Z(up(x)) - 0.04], [X(x), Y(b), Z(up(x)) - 0.04], 0.05, 0.16, "plain/canvas");
    for (const y of [a, b]) for (const x of [e + 0.45, w - 0.3]) kit.beam([X(x), Y(y), Z(up(x)) - 0.04], [X(mid), Y(y), Z(ridge) - 0.04], 0.05, 0.2, "plain/canvas");
  });
  kit.chimney(P(-270.1, 332), Z(-11.6), Z(-10.75), { wide: 0.42, deep: 0.42, skin: "brick/sandstone" });
  // Openings high in the dark east wall, without sashes.
  for (const [y, w2] of [[331.5, 0.75], [329, 0.6]]) patch(h, [e, y - w2 / 2], [e, y + w2 / 2], -13.7, -12.75, BLACK);
  // The low lean-to in the gap beside 110 Pike. Its roof is nearly flat and falls to the south.
  h.lean(e, 331.6, -266.7, 337.1, -14.2, -13.58, "back");
  kit.walls([P(-266.8, 331.7), P(-266.8, 337)], Z(-14.2), raw, { open: true });
  kit.wall(P(-266.8, 337), P(e, 337), Z(-13.65), raw);
  // The frame of an outside stair at the back, which rises to the west.
  const post = [[-269.2, 338.9], [-270.9, 338.9], [-272.6, 338.9]];
  h.posts(post, -17.5, -12.6, 0.12);
  kit.fine(() => {
    for (const y of [337.5, 338.8]) kit.beam([X(-269), Y(y), Z(-16.4)], [X(-272.2), Y(y), Z(-13.4)], 0.06, 0.26, "plain/weathered");
    for (let i = 0; i < 12; i++) kit.box([X(-269.2 - i * 0.26) - 0.14, Y(337.45), Z(-16.3 + i * 0.25)], [X(-269.2 - i * 0.26) + 0.14, Y(338.85), Z(-16.25 + i * 0.25)], "deck/plank", { under: true });
    kit.beam([X(-269), Y(338.9), Z(-15.3)], [X(-272.2), Y(338.9), Z(-12.6)], 0.05, 0.1, "plain/weathered");
  });
}));

// The saloon at 1428 Front, a white house with a low roof whose ridge runs east from the street.
register("atf-pike-saloon", house((h) => {
  const { kit, Z, P, trim, plain, guess, part, stack, lean, posts } = h;
  const main = part(-294.7, 287.4, -280.2, 293.4, -15.4, -13.7, { ridge: "across", storeys: 2, over: 0.3, skin: "roof/weathered" });
  const shop = kit.facade({ on: "clapboard", paint: h.paint, trim, storeys: 2, first: 3.4, bays: 2, window: "cottage", ground: "shop", corners: true, foot: "boards" });
  kit.body([main], { dress: (q) => (q.side === WEST ? shop : q.side === NORTH || q.side === EAST ? plain : guess(2, 14)) });
  kit.wall(P(-294.75, 293.4), P(-294.75, 287.4), 1.9, plain, { from: Z(-15.4), foot: 0 });
  stack(-287.6, 291.6, -14.8, -12.9, { wide: 0.45, deep: 0.45 });
  pipe(h, -288.6, 292.6, -15.3, -13.9);
  // A dark shelter with leaves on it stands against the east end.
  lean(-280.2, 288.4, -277.2, 293.2, -15.6, -15.1, "left", { skin: "roof/shingle" });
  posts([[-277.3, 288.5], [-277.3, 290.8], [-277.3, 293.1]], -21, -15.6, 0.12);
}));

// The rear wing of the doctor's house at 1328 Front, white, with a dark band between its floors.
register("atf-pike-doctor", house((h) => {
  const { kit, P, Z, plain, guess, part, stack } = h, e = -267.05, w = -272.2, n = 158.9;
  const wing = part(w, 139.6, e, n, -23.05, -20.87, { ridge: "in", storeys: 1.5, over: 0.4 });
  kit.body([wing], { dress: (q) => (q.side === NORTH ? plain : guess(1, q.long, 3)) });
  patch(h, [e, n], [w, n], -24.85, -24.6, "plain/iron", 0.05);
  kit.fine(() => kit.bar(kit.onWall(P(e, n), P(w, n)), 0, e - w, Z(-24.6), Z(-24.52), 0.16, "plain/" + h.trim));
  patch(h, [-269.55, n], [-269.9, n], -22.1, -21.75, "plain/black");
  stack(-269.8, 147, -21.4, -19.9);
}));

// A small house with a hipped roof in the yard behind 1410 Front, white under a dark eave.
register("atf-pike-yard", house((h) => {
  const { kit, plain, guess, part } = h;
  const main = part(-268.5, 208.7, -262.2, 215.6, -22.3, -21.05, { roof: "hip", storeys: 1, over: 0.55, skin: "roof/weathered" });
  kit.body([main], { dress: (q) => (q.side === NORTH ? plain : guess(1, q.long, 2.8)) });
}));

// Weed House, 1401 to 1407 Front, building since the spring of 1888. Its upper floor looks over the
// roofs at Pike: a low hipped roof, and four openings in a row under it to the north.
register("atf-pike-weed", house((h) => {
  const { kit, paint, trim, plain, part, north, stack } = h;
  const e = -319.5, w = -337.5, s = 196.8, n = 210.3, eave = -16.8;
  const rooms = (bays, storeys = 3) => kit.facade({ on: "clapboard", paint, trim, storeys, first: 3.6, bays, window: "sash", corners: true, foot: "boards", lit: 0.35 });
  const main = part(w, s, e, n, eave, -15.95, { roof: "hip", storeys: 3, over: 0.6, skin: "roof/weathered" });
  kit.body([main], { dress: (q) => (q.side === NORTH ? plain : q.side === EAST ? kit.facade({ on: "clapboard", paint, trim, storeys: 3, first: 3.6, bays: 4, window: "sash", ground: "shop", corners: true, foot: "boards", lit: 0.4 }) : rooms(Math.round(q.long / 3.4))) });
  for (const [x, w] of [[-328.1, 1], [-329.9, 1.7], [-332.1, 1.7], [-334.4, 1.1]]) north(n, x, -18.6, -17, w, { bars: [2, 2] });
  for (const [x, y] of [[-325, 199.5], [-332, 199.5]]) stack(x, y, -16.4, -14.8);
}));

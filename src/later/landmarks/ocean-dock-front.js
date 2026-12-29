// The west side of Front Street between Madison and Columbia as it looked from the bay in 1885
// and 1886, and what stood behind it: the Methodist Protestant Church and the shops of the east
// side between Marion and Columbia.
//
// Everything that looks west or south to the water is measured in CD, with CF beside it, in
// the planes of the walls that the maps of 1884 and 1888 give: the gables, windows, doors,
// signs and galleries. The two cameras stand close together, so the distance of a wall comes
// from the maps and only its heights and widths from the photographs. The fronts on the street
// are not in these pictures. They are plain false fronts, and guesses.
import { register } from "./index.js";
import { corners } from "../build.js";
import { painted } from "./works-parts.js";

const old = "timber/weathered";
// From the scene, in metres east, north and up, into the frame of a record.
const place = (kit) => (x, y, z) => {
  const e = x - kit.ox, n = y - kit.oy;
  return [e * kit.c + n * kit.s, n * kit.c - e * kit.s, z - kit.oz];
};
const flat = (q) => [q[0], q[1]];
const bare = (kit, paint, more = {}) => kit.facade({ on: "clapboard", paint, trim: paint, bays: 0, storeys: 1, foot: "wall", lit: 0, ...more });

// A window as one knows it from afar: a pale casing, a drawn blind over the upper part of
// dark glass. p is a wall, blind the share that is covered.
function light(kit, p, x0, x1, y0, y1, { blind = 1, across = 2, up = 4, trim = "white", shade = "cream", leaf = false } = {}) {
  const c = 0.09, y = y1 - (y1 - y0) * blind, face = { ends: false, top: false, under: false };
  kit.bar(p, x0 - c, x1 + c, y0 - c, y1 + c, 0.04, "plain/" + trim, face);
  if (blind > 0) kit.bar(p, x0, x1, y, y1, 0.06, "plain/" + shade, face);
  if (blind < 1) kit.bar(p, x0, x1, y0, y, 0.06, "plain/black", face);
  kit.fine(() => {
    kit.bar(p, x0 - c - 0.05, x1 + c + 0.05, y0 - c - 0.07, y0 - c, 0.11, "plain/" + trim);
    kit.bar(p, x0 - c, x1 + c, y1 + c, y1 + c + 0.05, 0.09, "plain/" + trim);
    if (leaf) return;
    for (let i = 1; i < across; i++) { const x = x0 + ((x1 - x0) * i) / across; kit.bar(p, x - 0.018, x + 0.018, y0, y1, 0.08, "plain/" + trim, face); }
    for (let i = 1; i < up; i++) { const h = y0 + ((y1 - y0) * i) / up, t = 2 * i === up ? 0.035 : 0.018; kit.bar(p, x0, x1, h - t, h + t, 0.08, "plain/" + trim, face); }
  });
}
// The windows of a wall that looks west: [north edge, south edge, foot, top, options] in the scene.
function westWindows(kit, at, x, rows) {
  const p = kit.onWall(flat(at(x, 0, 0)), flat(at(x, -1, 0))), zero = 0;
  for (const [n, s, y0, y1, o] of rows) light(kit, p, zero - n, zero - s, y0 - kit.oz, y1 - kit.oz, o);
}
// The wings that the map gives to a record, plain and dark.
function wings(kit, record, paint) {
  for (const [u, v, w, d, n, roof] of record.wings ?? []) {
    const rect = [u - w / 2, v - d / 2, u + w / 2, v + d / 2], high = n * 3.1, along = w > d ? "u" : "v", rise = Math.min(w, d) * 0.22, f = kit.facade({ on: "clapboard", paint, trim: "white", bays: 3, storeys: n, first: 3.1, window: "sash", foot: "boards", lit: 0.1 });
    corners(rect).forEach((p, i, all) => { const q = all[(i + 1) % 4]; kit.wall(p, q, high, f, { gable: roof === "gable" && (i % 2 === 0) === (along === "v") ? rise : 0 }); });
    if (roof === "gable") kit.gable(rect, high, rise, { along, over: 0.25, skin: "roof/shingle", trim: "weathered" });
    else kit.lean(rect, high, high + 0.6, { up: "back", over: 0.2, skin: "roof/weathered", trim: "weathered" });
  }
}
// The false front on the street, with a shop below.
function shopFront(kit, a, b, high, { paint, trim = "cream", storeys = 2, first = 4.4, bays = 3 }) {
  const f = kit.facade({ on: "clapboard", paint, trim, storeys, first: storeys > 1 ? first : high, bays, window: "sash", ground: "shop", door: 0, foot: "boards", corners: true, lit: 0.3 });
  kit.wall(a, b, high, f);
  kit.quad([b[0], b[1] + 0.12, high - 2.6], [a[0], a[1] + 0.12, high - 2.6], [a[0], a[1] + 0.12, high], [b[0], b[1] + 0.12, high], "boards/weathered");
  kit.cornice([a, b], high - 0.35, { high: 0.5, out: 0.35, skin: trim, style: "plain", every: 1.2, closed: false });
}

// The four stores from 907 to 917 Front Street. Three broad gables look to the water and do not
// keep to the party walls. LINE is their outline, north to south: y and height.
const LINE = [[-252.8, -37.4], [-255.1, -37.0], [-261.7, -35.45], [-267.9, -37.85], [-273, -36.5], [-277, -37.7], [-285.4, -35.85], [-290.3, -37.6]];
const lineAt = (y) => {
  for (let i = 1; i < LINE.length; i++) {
    const [p, q] = [LINE[i - 1], LINE[i]];
    if (y >= q[0]) return p[1] + ((q[1] - p[1]) * (y - p[0])) / (q[0] - p[0]);
  }
  return LINE.at(-1)[1];
};
const UP = [-40.62, -38.82], MID = [-44.3, -42.25];
// Middle of a window, share of it under the blind, for the two floors. 0.95 m wide.
const STORES = {
  CO0256: { front: "cream", up: [[-256.3, 1], [-258.2, 0.9]], mid: [[-256.3, 1], [-258.3, 1]] },
  CO0265: { front: "brown", up: [[-260.7, 1], [-263, 1], [-264.7, 1], [-266.8, 1], [-269.7, 0.62], [-271.7, 0.72], [-273.6, 0.66]], mid: [[-262.7, 1], [-264.6, 1], [-266.8, 1], [-269.7, 1], [-271.7, 1]] },
  CO0275: { front: "grey", up: [[-276.6, 0.5], [-278.5, 1], [-280.3, 0.6], [-282.2, 0.65]], mid: [[-278.8, 1], [-280.5, 1], [-282.2, 1]] },
  CO0284: { front: "buff", up: [[-285.1, 0.66], [-287.1, 1], [-289, 0.68]], mid: [[-285.2, 0.4], [-287.1, 1], [-288.9, 1]] },
};
register("od-front-row", (kit, record) => {
  const [wide, deep] = record.size, w = wide / 2, d = deep / 2, [a, b, c, e] = corners([-w, -d, w, d]);
  const at = place(kit), { id } = record, own = STORES[id], y = (u) => u + kit.oy;
  const wood = bare(kit, "brown"), [n, s] = [y(w), y(-w)], back = record.at[0] - d;
  // The profile between the two party walls, from the north to the south.
  const profile = [n, ...LINE.map(([q]) => q).filter((q) => q < n - 0.05 && q > s + 0.05), s].map((q) => [q, lineAt(q) - kit.oz]);
  kit.wall(c, e, profile[0][1], wood, { top: profile.map(([q, z]) => [n - q, z]).reverse() });
  kit.wall(b, c, profile[0][1], wood);
  kit.wall(e, a, profile.at(-1)[1], wood);
  for (let i = 1; i < profile.length; i++) {
    const [[p, z], [q, t]] = [profile[i - 1], profile[i]], [u, v] = [p - kit.oy, q - kit.oy];
    kit.quad([v, -d + 0.1, t + 0.04], [u, -d + 0.1, z + 0.04], [u, d + 0.25, z + 0.04], [v, d + 0.25, t + 0.04], "roof/shingle", 0, 0);
    kit.quad([v, d + 0.25, t - 0.14], [v, d + 0.25, t + 0.04], [u, d + 0.25, z + 0.04], [u, d + 0.25, z - 0.14], "plain/brown");
  }
  shopFront(kit, a, b, Math.max(...profile.map(([, z]) => z)) + 0.15, { paint: own.front, bays: Math.round(wide / 2.6), first: 5 });
  const rows = [];
  for (const [m, blind] of own.up) rows.push([m + 0.46, m - 0.46, ...UP, { blind }]);
  for (const [m, blind] of own.mid) rows.push([m + 0.46, m - 0.46, ...MID, { blind }]);
  if (id === "CO0265") rows.push([-266.4, -267.4, -47.75, -46.15, { blind: 0 }], [-269.3, -270.3, -47.85, -46.15, { blind: 0 }]);
  // The tall door of 909, of two leaves with glass over it.
  if (id === "CO0275") rows.push([-276.05, -277.55, -45.3, -42.9, { leaf: true, shade: "white" }], [-276.25, -277.4, -42.75, -41.85, { leaf: true, shade: "white" }]);
  westWindows(kit, at, back, rows);
  if (id === "CO0265") {
    // A long white board under the upper windows. Its letters cannot be read.
    const p = kit.onWall(flat(at(back, 0, 0)), flat(at(back, -1, 0)));
    kit.bar(p, 262, 265.05, -42.05 - kit.oz, -41.3 - kit.oz, 0.1, "plain/white");
    // The stair from the dock up to a landing before the door, with a white box on it.
    const l = back - 0.05, o = back - 1.3, [top, low] = [-45.9, -49.2], from = -274.9, to = -272;
    const slab = (x0, y0, z0, x1, y1, z1, skin) => { const [p, q] = [at(x0, y0, z0), at(x1, y1, z1)]; kit.box(p.map((k, i) => Math.min(k, q[i])), p.map((k, i) => Math.max(k, q[i])), skin, { under: true }); };
    slab(o, from - 0.9, top - 0.1, l, to, top, "deck/weathered");
    slab(o + 0.15, -274.6, top + 0.9, l - 0.1, -272.7, top + 2, "plain/white");
    kit.fine(() => {
      slab(o + 0.4, -274.3, top + 2, l - 0.35, -273, top + 2.15, "plain/black");
      for (const q of [from - 0.8, to - 0.1]) kit.beam(at(o + 0.05, q, -51.6), at(o + 0.05, q, top + 1), 0.16, 0.16, old);
      for (const z of [0.5, 1]) kit.beam(at(o + 0.05, from - 0.8, top + z), at(o + 0.05, to, top + z), 0.06, 0.1, old);
      const foot = [to + 3.9, -51.5];
      for (const x of [o + 0.05, l - 0.1]) for (const h of [0, 0.95]) kit.beam(at(x, to, top + h - 0.05), at(x, foot[0], foot[1] + h), 0.07, h ? 0.1 : 0.26, old);
      for (let i = 1; i < 20; i++) { const t = i / 20, q = to + 3.9 * t, z = top + (foot[1] - top) * t; slab(o + 0.05, q - 0.13, z - 0.04, l - 0.1, q + 0.13, z, "deck/weathered"); }
    });
    kit.solid(...[at(o, from - 0.9, 0), at(l, to, 0)].flatMap(flat));
  }
});

// The saloon at 905. A shooting gallery was in its upper storey in 1884. The gable to the bay is
// open, with boards across it behind a king post, over a glazed gallery that goes round the corner.
register("od-gallery-saloon", (kit, record) => {
  const [wide, deep] = record.size, w = wide / 2, d = deep / 2, rect = [-w, -d, w, d], [a, b, c, e] = corners(rect), high = record.wall, rise = record.rise;
  const at = place(kit), z = (h) => h - kit.oz, wood = bare(kit, "brown"), grey = "boards/weathered", top = high + rise;
  shopFront(kit, a, b, high, { paint: "tan", bays: 3, storeys: 2, first: 5 });
  kit.wall(b, c, high, wood);
  kit.wall(c, e, high, wood);
  kit.wall(e, a, high, wood);
  // The roof has a gable to the bay and a hip to the street. Boards fill the gable well behind its edge.
  const o = 0.45, front = -d - 0.3, back = d + 0.6, turn = -d + 4.6, drop = (rise * o) / w, lo = high - drop;
  const [fl, fr, bl, br, rf, rb] = [[-w - o, front, lo], [w + o, front, lo], [-w - o, back, lo], [w + o, back, lo], [0, turn, top], [0, back, top]];
  kit.plane([fl, fr, rf], "roof/shingle");
  kit.quad(fr, br, rb, rf, "roof/shingle", 0, 0);
  kit.quad(bl, fl, rf, rb, "roof/shingle", 0, 0);
  for (const [p, q, r] of [[br, rb, 1], [rb, bl, 1]]) kit.beam([p[0], p[1], p[2] - 0.08], [q[0], q[1], q[2] - 0.08], 0.1, 0.22 * r, "plain/weathered");
  kit.plane([[w, d, high], [-w, d, high], [0, d, top]], "boards/weathered");
  kit.fine(() => {
    // The boards with open joints, the king post and its foot.
    for (const [t, h] of [[0.06, 0.2], [0.3, 0.16], [0.5, 0.14], [0.68, 0.12]]) { const half = w * (1 - t) - 0.35; kit.box([-half, d + 0.02, high + rise * t], [half, d + 0.1, high + rise * t + h], "plain/white", { under: true }); }
    kit.beam([0.1, back - 0.1, high - 1.1], [0.1, back - 0.1, top - 0.15], 0.17, 0.17, "timber/tan");
  });
  // The gallery: floor, a boarded breast, sashes above it, and a lean roof. West side, then south.
  const deck = z(-41.5), breast = z(-40.6), head = z(-39.85), out = 3.4, side = 1.7, ring = [[w + 0.2, d], [w + 0.2, d + out], [-w - side, d + out], [-w - side, -d + 4.4], [-w, -d + 4.4]];
  kit.box([-w - side, d, deck - 0.22], [w + 0.2, d + out, deck], "deck/weathered", { under: true });
  kit.box([-w - side, -d + 4.4, deck - 0.22], [-w, d, deck], "deck/weathered", { under: true });
  for (let i = 1; i < ring.length; i++) {
    const [p, q] = [ring[i - 1], ring[i]], long = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(2, Math.round(long / 0.95)), on = kit.onWall(p, q);
    kit.wall(p, q, breast - deck, grey, { from: deck });
    kit.quad([...q, deck], [...p, deck], [...p, breast], [...q, breast], grey);
    kit.wall(p, q, 0.3, grey, { from: head });
    kit.fine(() => {
      kit.bar(on, 0, long, breast - 0.03, breast + 0.05, 0.05, "plain/white");
      for (let k = 0; k <= n; k++) kit.bar(on, (long * k) / n - 0.05, (long * k) / n + 0.05, breast, head, 0.03, "plain/white", { top: false, under: false });
      // Here and there a sash is shut.
      if (i === 2) for (const k of [2, 3, 6]) kit.bar(on, (long * k) / n + 0.06, (long * (k + 1)) / n - 0.06, breast + 0.05, head, 0.02, "plain/cream", { ends: false });
    });
  }
  const r0 = z(-38.55), r1 = z(-39.7), l = 0.35, W0 = w + 0.2, S0 = -w - side;
  kit.quad([S0 - l, d + out + l, r1], [-w, d, r0], [W0, d, r0], [W0 + l, d + out + l, r1], "roof/weathered", 0, 0);
  kit.quad([S0 - l, -d + 4.2, r1], [-w, -d + 4.2, r0], [-w, d, r0], [S0 - l, d + out + l, r1], "roof/weathered", 0, 0);
  kit.fine(() => {
    kit.beam([S0 - l, d + out + l, r1 - 0.05], [W0 + l, d + out + l, r1 - 0.05], 0.06, 0.14, "plain/weathered");
    kit.beam([S0 - l, -d + 4.2, r1 - 0.05], [S0 - l, d + out + l, r1 - 0.05], 0.06, 0.14, "plain/weathered");
  });
  // It stands on posts.
  for (const [u, v] of [[W0 - 0.1, d + out - 0.1], [0.9, d + out - 0.1], [-2, d + out - 0.1], [S0 + 0.1, d + out - 0.1], [S0 + 0.1, 0]]) kit.post([u, v], z(-51.7), deck - 0.2, 0.2, old);
});

// The lodging house on the dock behind it, white, with a balcony under its gable.
register("od-dock-lodgings", (kit, record) => {
  const [wide, deep] = record.size, w = wide / 2, d = deep / 2, rect = [-w, -d, w, d], [a, b, c, e] = corners(rect), high = record.wall, rise = record.rise;
  const white = bare(kit, "white", { corners: true }), side = kit.facade({ on: "clapboard", paint: "white", trim: "white", storeys: 2, first: 3.6, bays: 4, window: "sash", foot: "boards", corners: true, lit: 0.2 });
  kit.wall(a, b, high, white, { gable: rise });
  kit.wall(b, c, high, side);
  kit.wall(c, e, high, white, { gable: rise });
  kit.wall(e, a, high, side);
  kit.gable(rect, high, rise, { along: "v", over: 0.32, ends: [0.4, 0.1], skin: "roof/shingle", trim: "white" });
  // The front looks west: u runs from the north to the south.
  const p = kit.onWall(a, b), up = -47.45 - kit.oz;
  light(kit, p, 1.35, 2.15, up + 0.6, up + 2.2, { blind: 0.55 });
  light(kit, p, 5.0, 5.95, up + 0.2, up + 2.2, { blind: 0, across: 2, up: 4 });
  for (const x of [2.75, 3.75]) light(kit, p, x, x + 0.8, up + 0.05, up + 2.1, { shade: "grey", leaf: true, trim: "grey" });
  light(kit, p, 1.2, 2.2, 0.75, 3.0, { shade: "grey", up: 4 });
  for (const x of [3.05, 4.05]) light(kit, p, x, x + 0.8, 0.1, 2.7, { shade: "grey", leaf: true, trim: "grey" });
  kit.box([-w - 0.6, -d - 1.3, up - 0.25], [w, -d, up], "deck/weathered", { under: true });
  kit.fine(() => {
    for (const x of [-w - 0.5, -1.2, 1.2, w - 0.1]) {
      kit.post([x, -d - 1.2], up, up + 0.95, 0.07, old);
      kit.beam([x, -d - 1.15, up - 0.25], [x, -d, up - 1.2], 0.09, 0.12, old);
    }
    for (const z of [0.5, 0.95]) kit.beam([-w - 0.5, -d - 1.2, up + z], [w - 0.1, -d - 1.2, up + z], 0.05, 0.08, old);
  });
});

// The restaurant with lodgings over it on Marion Street and the two shops east of it. The
// roof of the first falls to the west.
register("od-marion-shops", (kit, record) => {
  const [wide, deep] = record.size, w = wide / 2, d = deep / 2, [a, b, c, e] = corners([-w, -d, w, d]), at = place(kit), id = record.id, z = (h) => h - kit.oz;
  const [low, top] = { CO0225: [-45.0, -43.2], CO0226: [-43.9, -43.05], CO0227: [-43.0, -41.95] }[id].map(z);
  const grey = bare(kit, "grey", { corners: true, trim: "white" }), white = bare(kit, "white", { corners: true });
  const shop = kit.facade({ on: "clapboard", paint: "grey", trim: "white", storeys: low > 5 ? 2 : 1, first: Math.min(low, 3.9), bays: 0, ground: "shop", door: 0, foot: "boards", corners: true, lit: 0.3 });
  const end = id === "CO0225" ? white : grey, slope = [[wide, top], [wide * 0.55, top], [0, low]];
  kit.wall(a, b, low, shop, id === "CO0225" ? { top: slope } : {});
  kit.wall(b, c, id === "CO0225" ? top : low, end);
  kit.wall(c, e, low, end, id === "CO0225" ? { top: slope.map(([x, h]) => [wide - x, h]).reverse() } : {});
  kit.wall(e, a, low, end);
  const dark = "roof/shingle", o = 0.3;
  if (id === "CO0225") {
    const m = -w + wide * 0.55;
    kit.quad([-w - o, d + o, low - 0.15], [-w - o, -d - o, low - 0.15], [m, -d - o, top], [m, d + o, top], dark, 0, 0);
    kit.quad([m, d + o, top], [m, -d - o, top], [w, -d - o, top], [w, d + o, top], dark, 0, 0);
    kit.beam([-w - o, -d - o, low - 0.17], [m, -d - o, top - 0.04], 0.05, 0.16, "plain/pile");
    kit.beam([-w - o, d + o, low - 0.2], [-w - o, -d - o, low - 0.2], 0.05, 0.12, "plain/white");
    // Two windows, one over the other, near the corner of the west wall, and two over the street.
    const p = kit.onWall(e, a), q = kit.onWall(a, b);
    light(kit, p, deep - 2.55, deep - 1.7, z(-46.95), z(-45.65), { blind: 0.5, shade: "grey" });
    light(kit, p, deep - 2.55, deep - 1.7, z(-49.6), z(-48.1), { blind: 0.4, shade: "grey" });
    for (const x of [1.5, 4.3]) light(kit, q, x, x + 0.95, z(-46.45), z(-45.4), { blind: 0, trim: "grey" });
  } else {
    kit.hip([-w, -d, w, d], low, top - low, { over: 0.3, skin: dark, trim: "weathered", deep: 0.12 });
    const q = kit.onWall(a, b);
    if (id === "CO0227") for (const x of [0.6, 4]) light(kit, q, x, x + 0.9, z(-44.1), z(-43.75), { blind: 0, trim: "grey", up: 1 });
  }
});

// The two shops at the corner of Front and Marion. A dark upper room stands on the roof at the
// back of the corner saloon, with a board on it of which only ROOM can be read.
register("od-corner-saloon", (kit, record) => {
  const [wide, deep] = record.size, w = wide / 2, d = deep / 2, rect = [-w, -d, w, d], [a, b, c, e] = corners(rect), high = record.wall, corner = record.id === "CO0297", z = (h) => h - kit.oz, at = place(kit);
  const grey = bare(kit, corner ? "weathered" : "brown", { corners: true, trim: "white" });
  shopFront(kit, a, b, high + (corner ? 0.4 : 1), { paint: corner ? "white" : "buff", storeys: 1, bays: 2 });
  kit.wall(b, c, high + 0.95, grey);
  kit.wall(c, e, high, grey);
  kit.wall(e, a, high, grey);
  // The slab of its roof falls to Marion Street.
  kit.quad([-w - 0.35, d + 0.2, high], [-w - 0.35, -d, high], [w, -d, high + 0.95], [w, d + 0.2, high + 0.95], "roof/weathered", 0, 0);
  kit.plane([[w, d, high], [-w, d, high], [w, d, high + 0.95]], "boards/weathered");
  if (!corner) return;
  const p = kit.onWall(e, a);
  // A tall narrow window, and white boards at the corners of the wall.
  const west = kit.ox - d, on = (east) => east - west;
  light(kit, p, on(-336.6), on(-335.9), z(-44.7), z(-43.35), { blind: 0, across: 1, up: 2 });
  kit.bar(p, 0, 0.3, 0, high + 0.05, 0.06, "plain/white");
  const [r0, r1] = [at(-335.4, -306.6, 0), at(-330.6, -304.2, 0)], box = [Math.min(r0[0], r1[0]), Math.min(r0[1], r1[1]), Math.max(r0[0], r1[0]), Math.max(r0[1], r1[1])], q = corners(box);
  kit.walls(q, z(-38.35) - high, bare(kit, "pile"), { from: high });
  kit.box([box[0] - 0.12, box[1] - 0.12, z(-38.35)], [box[2] + 0.12, box[3] + 0.12, z(-38.2)], "tarroof/tar", { under: true });
  const [s0, s1] = [at(-335.3, -306.64, 0), at(-330.8, -306.64, 0)];
  kit.box([s0[0] - 0.06, Math.min(s0[1], s1[1]), z(-39.75)], [s0[0], Math.max(s0[1], s1[1]), z(-38.5)], "plain/pile", { under: true });
  painted(kit, "ROOM", [s0[0] - 0.09, s0[1] - 0.6], [s0[0] - 0.09, s0[1] - 2.9], z(-39.15), 0.5, { ink: "white" });
});

// The Y.M.C.A. of 1884 and 1886. Its dark gable looks to the bay over a white sign.
register("od-ymca", (kit, record) => {
  const [wide, deep] = record.size, w = wide / 2, d = deep / 2, rect = [-w, -d, w, d], [a, b, c, e] = corners(rect), high = record.wall, rise = record.rise, at = place(kit), back = kit.ox - d, z = (h) => h - kit.oz;
  const wood = bare(kit, "pile", { trim: "pile", corners: true });
  shopFront(kit, a, b, high + rise * 0.55, { paint: "brown", trim: "cream", bays: 3 });
  kit.wall(b, c, high, wood);
  kit.wall(c, e, high, wood, { gable: rise });
  kit.wall(e, a, high, wood);
  kit.gable(rect, high, rise, { along: "v", over: 0.22, ends: [-0.1, 0.25], skin: "roof/shingle", trim: "pile" });
  const S = 0.2, rows = [-328.2, -330.35, -332.45, -334.4].map((m, i) => [m + S + 0.45, m + S - 0.45, -41.75, -39.8, { blind: [0.45, 0.5, 0.52, 0.12][i] }]);
  rows.push([-332.9, -333.8, -46.2, -44.4, { blind: 0.55 }], [-328.2, -329.1, -45.9, -44.4, { blind: 0.4 }]);
  westWindows(kit, at, back, rows);
  const [s0, s1] = [at(back - 0.02, -328.6, 0), at(back - 0.02, -333.2, 0)], v = s0[1];
  // CF shows the gable without the sign.
  kit.during(1800, 1886.05, () => {
    kit.box([s1[0], v, z(-39.5)], [s0[0], v + 0.08, z(-38.05)], "plain/white", { under: true });
    painted(kit, "Y.M.C.A.", [s0[0] - 0.2, v + 0.1], [s1[0] + 0.1, v + 0.1], z(-39.2), 0.88, { ink: "black" });
  });
});

// The long dark row south of it, on piles, with one low hipped roof after the other. HIPS are the
// middles and the half widths of the hips.
const ROWS = [
  { ends: [-335.8, -347.5], hips: [[-341.6, 6.1]], windows: [[-337, -337.9, -46.15, -44.6, 0.5], [-339.4, -340.4, -47.5, -45.2, 1, true]], sign: [-341.2, -344.5] },
  { ends: [-347.5, -359.5], hips: [[-353.9, 6]], windows: [[-357.2, -358.1, -46.3, -45.1, 1]] },
  { ends: [-359.5, -384.1], hips: [[-365.9, 6.4], [-378.2, 5.9]], windows: [[-359.8, -360.6, -46.3, -44.85, 0.15], [-361.5, -362.4, -46.4, -44.9, 0.55], [-365.4, -366.3, -46.4, -44.9, 0.5], [-368, -368.8, -46.4, -44.9, 0.5], [-370, -370.7, -46.4, -45.1, 0]], doors: [[-363.6, -364.4, "black"], [-366.95, -367.75, "grey"], [-371.75, -372.45, "white"]] },
];
// They are the back of XA0023, whose front is measured in IQ. back: the line of the wall in the scene, front: where
// the ridges end behind the false front. It returns the south end and the height of the eaves.
export function hippedBacks(kit, back, front) {
  const at = place(kit), z = (h) => h - kit.oz, eave = z(-43.5), top = z(-40.65), lo = eave - 0.1, wood = bare(kit, "pile", { trim: "pile" }), p = kit.onWall(flat(at(back, 0, 0)), flat(at(back, -1, 0)));
  for (const own of ROWS) {
    let north = own.ends[0];
    kit.wall(flat(at(back, own.ends[0], 0)), flat(at(back, own.ends[1], 0)), eave, wood);
    own.hips.forEach(([m, half], i) => {
      const south = i === own.hips.length - 1 ? own.ends[1] : m - half, q = (x, y, h) => [...flat(at(x, y, 0)), h], over = back - 0.3, peak = back + 3.4;
      kit.plane([q(over, north, lo), q(over, south, lo), q(peak, m, top)], "roof/shingle");
      kit.quad(q(front, north, lo), q(over, north, lo), q(peak, m, top), q(front, m, top), "roof/shingle", 0, 0);
      kit.quad(q(over, south, lo), q(front, south, lo), q(front, m, top), q(peak, m, top), "roof/shingle", 0, 0);
      kit.plane([q(front, south, lo), q(front, north, lo), q(front, m, top)], "boards/weathered");
      north = south;
    });
    westWindows(kit, at, back, own.windows.map(([n, s, y0, y1, blind, leaf]) => [n, s, y0, y1, { blind, leaf }]));
    westWindows(kit, at, back, (own.doors ?? []).map(([n, s, shade]) => [n, s, -47.3, -45, { leaf: true, shade, trim: shade === "black" ? "brown" : "weathered" }]));
    // A white board of two lines, half behind the sail in CD.
    if (own.sign) kit.bar(p, -own.sign[0], -own.sign[1], z(-44.3), z(-42.95), 0.12, "plain/white");
  }
  const [north, south] = [ROWS[0].ends[0], ROWS.at(-1).ends[1]];
  kit.beam([...flat(at(back - 0.32, north, 0)), eave - 0.14], [...flat(at(back - 0.32, south, 0)), eave - 0.14], 0.06, 0.14, "plain/weathered");
  // CF has a pale lean-to on the walk where CD shows the dark wall, and a porch at its south end.
  kit.during(1886.05, 1890, () => {
    const x = -348.3, q = (e, y) => flat(at(e, y, 0)), [n, s, end] = [-369.4, -379.5, -381.2], foot = z(-47.6), high = z(-44.85), pale = bare(kit, "cream");
    kit.wall(q(x, n), q(x, s), high, pale, { foot }), kit.wall(q(x, s), q(back, s), high, pale, { foot }), kit.wall(q(back, n), q(x, n), high, pale, { foot });
    kit.quad([...q(x - 0.25, n + 0.15), high], [...q(x - 0.25, end), high], [...q(back, end), z(-43.9)], [...q(back, n + 0.15), z(-43.9)], "roof/weathered");
    kit.post(q(x, end + 0.1), foot, high, 0.14, old);
    westWindows(kit, at, x, [[-373.7, -374.95, -47.5, -45.4, { leaf: true, shade: "weathered", trim: "weathered" }], [-376.4, -377, -46.6, -45.6, { blind: 0 }]]);
  });
  // The storehouse behind it on the map of 1888, which is not there yet in CF.
  kit.during(1887, 1890, () => {
    const [u, v] = at(-334.7, -371.8, 0);
    wings(kit, { wings: [[u - 0.9, v + 15.6, 7.8, 13.5, 2, "gable", "across"], [u + 5.4, v + 10.9, 4.8, 4.2, 1, "flat"]] }, "brown");
  });
  // A stack with a wide cap, and paper on the wall under the window beside the door.
  const q = at(-338, -373.4, 0);
  kit.box([q[0] - 0.32, q[1] - 0.32, eave], [q[0] + 0.32, q[1] + 0.32, z(-42.75)], "brick/darkbrick");
  kit.box([q[0] - 0.42, q[1] - 0.42, z(-43.6)], [q[0] + 0.42, q[1] + 0.42, z(-42.65)], "plain/cream", { under: true });
  kit.fine(() => kit.bar(p, 370.05, 370.75, z(-47.3), z(-46.6), 0.05, "plain/cream"));
  return [south, eave];
}

// The Methodist Protestant Church, whose back is a high white gable without windows, a round one
// but faintly to be seen. A small cross gable and a belfry with a spire stand on the south side.
register("od-protestant-church", (kit, record) => {
  const [wide, deep] = record.size, w = wide / 2, d = deep / 2, rect = [-w, -d, w, d], [a, b, c, e] = corners(rect), high = record.wall, rise = record.rise, top = high + rise;
  const f = { on: "clapboard", paint: "white", trim: "white", corners: true, foot: "basement", lit: 0 }, plain = kit.facade({ ...f, bays: 0 }), side = kit.facade({ ...f, storeys: 1, first: high, bays: 5, window: "lancet" });
  kit.wall(a, b, high, kit.facade({ ...f, storeys: 1, first: high, bays: 3, window: "lancet", ground: "door", door: 1 }), { gable: rise });
  kit.wall(b, c, high, side);
  kit.wall(c, e, high, plain, { gable: rise });
  kit.wall(e, a, high, side);
  kit.gable(rect, high, rise, { along: "v", over: 0.3, ends: [0.35, 0.12], skin: "roof/shingle", trim: "white" });
  const round = (p, x, y, r, out) => { const n = 12, ring = (k, o) => Array.from({ length: n }, (_, i) => p(x + k * Math.cos((i * 2 * Math.PI) / n), y + k * Math.sin((i * 2 * Math.PI) / n), o)); kit.plane(ring(r + 0.12, out), "plain/cream"); kit.plane(ring(r, out + 0.03), "plain/slate"); };
  round(kit.onWall(c, e), w, high + rise * 0.42, 0.5, 0.03);
  // The cross gable, about the middle of the south side.
  const v = -0.1, h = 2.5, s = -w - 0.7, eave = high + 0.65, peak = eave + 1.85, inner = (z) => -w + ((z - high) * w) / rise;
  kit.wall([s, v + h], [s, v - h], eave, plain, { gable: peak - eave });
  kit.wall([-w, v + h], [s, v + h], eave, plain), kit.wall([s, v - h], [-w, v - h], eave, plain);
  for (const k of [1, -1]) {
    const q = [[s - 0.25, v + k * (h + 0.25), eave - 0.18], [inner(eave), v + k * (h + 0.25), eave - 0.18], [inner(peak), v, peak + 0.04], [s - 0.25, v, peak + 0.04]];
    kit.plane(k > 0 ? q.slice().reverse() : q, "roof/shingle");
    kit.fine(() => kit.beam([s - 0.25, v + k * (h + 0.25), eave - 0.22], [s - 0.25, v, peak], 0.06, 0.2, "plain/white"));
  }
  const g = kit.onWall([s, v + h], [s, v - h]);
  kit.plane(Array.from({ length: 10 }, (_, i) => g(h + 0.24 * Math.cos((i * Math.PI) / 5), eave + 0.1 + 0.5 * Math.sin((i * Math.PI) / 5), 0.04)), "plain/black");
  // The belfry on the ridge.
  const m = [0, -1.1], r = 0.85;
  kit.walls(corners([m[0] - r, m[1] - r, m[0] + r, m[1] + r]), 2.6, "clapboard/white", { from: top - 0.8 });
  kit.spire(m, r * 1.35, top + 1.75, 3.3, { sides: 4, over: 0.25, skin: "roof/shingle", trim: "white", finial: 0.6, turn: 45 });
  kit.fine(() => { for (const k of [-1, 1]) kit.box([m[0] - 0.35, m[1] + k * r - 0.03, top + 0.6], [m[0] + 0.35, m[1] + k * r + 0.03, top + 1.5], "plain/black"); });
});

// The shops at 814 to 818 Front. A white false front with a stepped gable in its middle.
register("od-stepped-front", (kit, record) => {
  const [wide, deep] = record.size, w = wide / 2, d = deep / 2, [a, b, c, e] = corners([-w, -d, w, d]), at = place(kit), z = (h) => h - kit.oz, front = kit.ox - d;
  const band = z(-37.9), step = z(-37.3), top = z(-35), wood = bare(kit, "white"), u = (y) => at(front, y, 0)[0], back = "boards/weathered";
  // From the north, which is at the left of somebody in the street.
  const [l, r, m] = [u(-351.7), u(-359.9), u(-355.2)], line = [[-w, band], [l, band], [l, step], [l + 0.55, step], [m, top], [r - 0.55, step], [r, step], [r, band], [w, band]];
  kit.wall(a, b, band, kit.facade({ on: "clapboard", paint: "white", trim: "white", storeys: 1, first: 4.2, bays: 4, ground: "shop", door: 0, foot: "boards", lit: 0.3 }), { top: line.map(([x, h]) => [x + w, h]).reverse() });
  kit.plane(line.map(([x, h]) => [x, -d + 0.14, h]).concat([[w, -d + 0.14, z(-40.5)], [-w, -d + 0.14, z(-40.5)]]), back);
  wings(kit, record, "weathered");
  // The dark moulding under its top.
  const p = kit.onWall(a, b);
  kit.bar(p, 0, wide, band - 0.42, band - 0.24, 0.16, "plain/pile");
  kit.fine(() => kit.bar(p, -0.05, wide + 0.05, band - 0.24, band - 0.05, 0.22, "plain/white"));
  const eave = z(-40.4), side = bare(kit, "white");
  kit.wall(b, c, eave, side), kit.wall(c, e, eave, side), kit.wall(e, a, eave, side);
  // Behind it a gable roof, and at the north a dark roof that falls to the south from a wall with four stacks.
  kit.gable([l, -d + 0.15, r, d], z(-38.6), z(-35.4) - z(-38.6), { along: "v", over: 0.05, ends: [0, 0.2], skin: "roof/shingle", trim: "white" });
  kit.wall([r, d], [l, d], z(-38.6), side, { gable: z(-35.4) - z(-38.6), from: 0 });
  kit.wall([r, -d + 0.15], [r, d], z(-38.6), side), kit.wall([l, d], [l, -d + 0.15], z(-38.6), side);
  kit.quad([-w, d, z(-35.4)], [-w, -d + 0.3, z(-35.4)], [l, -d + 0.3, z(-38)], [l, d, z(-38)], "roof/shingle", 0, 0);
  kit.wall([-w, d], [-w, -d + 0.3], z(-35.4), side), kit.wall([-w, -d + 0.3], [l, -d + 0.3], z(-38), bare(kit, "pile"), { top: [[l + w, z(-38)], [0, z(-35.4)]] }), kit.wall([l, d], [-w, d], z(-38), side, { top: [[l + w, z(-35.4)], [0, z(-38)]] });
  kit.quad([r, d, eave + 0.05], [r, -d + 0.15, eave + 0.05], [w, -d + 0.15, eave + 0.05], [w, d, eave + 0.05], "tarroof/tar", 0, 0);
  for (const v of [-d + 2.3, -d + 4.6, -d + 9.4, -d + 14.4]) kit.box([-w + 0.05, v - 0.3, z(-36)], [-w + 0.6, v + 0.3, z(-34.25)], "brick/darkbrick");
});

// The store at 821 Second, whose white back looks over the roofs of Front Street.
register("od-art-store", (kit, record) => {
  const [wide, deep] = record.size, w = wide / 2, d = deep / 2, rect = [-w, -d, w, d], [a, b, c, e] = corners(rect), high = record.wall, rise = record.rise, white = bare(kit, "white", { corners: true });
  shopFront(kit, a, b, high + rise, { paint: "white", trim: "cream", bays: 3, first: 4 });
  kit.wall(b, c, high, white);
  kit.wall(c, e, high, white, { gable: rise });
  kit.wall(e, a, high, white);
  kit.gable(rect, high, rise, { along: "v", over: 0.15, ends: [-0.1, 0.1], skin: "roof/shingle", trim: "white" });
  const p = kit.onWall(c, e), z = -29.1 - kit.oz;
  for (const [x, blind] of [[1.55, 0.35], [7.05, 0.55]]) light(kit, p, x, x + 0.75, z, z + 1.85, { blind });
});

// The saloon at 810 Front. Its high white false front stands over the roofs of the row across the street.
register("od-saloon-front", (kit, record) => {
  const [wide, deep] = record.size, w = wide / 2, d = deep / 2, [a, b, c, e] = corners([-w, -d, w, d]), high = record.wall, back = high - 1.6, white = bare(kit, "white"), z = (h) => h - kit.oz;
  kit.wall(a, b, high, kit.facade({ on: "clapboard", paint: "white", trim: "white", storeys: 1, first: 4.2, bays: 2, ground: "shop", door: 0, foot: "boards", lit: 0.3 }));
  kit.quad([b[0], b[1] + 0.14, back - 1], [a[0], a[1] + 0.14, back - 1], [a[0], a[1] + 0.14, high], [b[0], b[1] + 0.14, high], "boards/weathered");
  kit.wall(b, c, back, white, { top: [[deep, back - 0.9], [0, back]] }), kit.wall(c, e, back - 0.9, white), kit.wall(e, a, back, white, { top: [[deep, back], [0, back - 0.9]] });
  kit.quad([a[0], a[1] + 0.14, back], [b[0], b[1] + 0.14, back], [c[0], c[1], back - 0.9], [e[0], e[1], back - 0.9], "tarroof/tar");
  wings(kit, record, "weathered");
  kit.cornice([a, b], high - 0.25, { high: 0.3, out: 0.22, skin: "pile", style: "plain", every: 1, closed: false });
  // South is at the right of the picture. The north window is behind a post there.
  const p = kit.onWall(a, b), y = (k) => k - (kit.oy - w), at = a[0] < b[0] ? (k) => kit.oy + w - k : y;
  for (const [n, s] of [[-379.05, -381.1], [-374.95, -377]]) light(kit, p, at(n), at(s), z(-41), z(-38.95), { blind: 0.4, across: 3 });
});

// The Clayton Block before it was brick: a pale front of three storeys with round-headed windows,
// one or two together, under a dark cornice with brackets, and a board on the roof.
register("od-clayton-block", (kit, record) => {
  const [wide, deep] = record.size, w = wide / 2, d = deep / 2, ring = corners([-w, -d, w, d]), [a, b, c, e] = ring, high = record.wall, z = (h) => h - kit.oz, first = z(-41.45), up = z(-37.3);
  const face = { on: "clapboard", paint: "cream", trim: "white", storeys: 1, first, foot: "boards", corners: true, lit: 0.3 };
  kit.wall(a, b, high, kit.facade({ ...face, bays: 4, ground: "shop", door: 0 }));
  kit.wall(b, c, high, kit.facade({ ...face, bays: 5, storeys: 3, window: "sash" }));
  kit.wall(c, e, high, kit.facade({ ...face, bays: 5, storeys: 3, window: "sash" }));
  kit.wall(e, a, high, bare(kit, "cream"));
  kit.flat(ring, high - 0.4, "tarroof/tar");
  const p = kit.onWall(a, b);
  for (const h of [first, up]) kit.bar(p, 0, wide, h - 0.16, h + 0.16, 0.14, "plain/white");
  const pane = (x0, x1, y0, y1, out, skin) => {
    const r = (x1 - x0) / 2, m = x0 + r, n = 6;
    kit.plane([p(x0, y0, out), p(x1, y0, out), ...Array.from({ length: n + 1 }, (_, i) => p(m + r * Math.cos((i * Math.PI) / n), y1 - r * 0.8 + r * 0.8 * Math.sin((i * Math.PI) / n), out))], skin);
  };
  // Middle and width, from the north. Measured in CF on the uppermost floor.
  for (const [y, across, n] of [[-384.75, 1.9, 2], [-387.25, 1.1, 1], [-389.5, 1.86, 2], [-392.2, 1.7, 2], [-395.05, 1.7, 2], [-397.3, 1.1, 1], [-399.6, 1.8, 2]]) {
    const x = kit.oy + w - y;
    for (const [y0, y1] of [[z(-36.8), z(-33.9)], [z(-40.95), z(-38.03)]]) {
      const leaf = n > 1 ? (across - 0.16) / 2 : across;
      for (let i = 0; i < n; i++) {
        const l = x - across / 2 + i * (leaf + 0.16);
        pane(l - 0.13, l + leaf + 0.13, y0 - 0.12, y1 + 0.13, 0.05, "plain/white");
        pane(l, l + leaf, y0, y1, 0.08, "plain/slate");
        kit.fine(() => kit.bar(p, l, l + leaf, (y0 + y1) / 2 - 0.04, (y0 + y1) / 2 + 0.04, 0.12, "plain/white"));
      }
      kit.bar(p, x - across / 2 - 0.2, x + across / 2 + 0.2, y0 - 0.24, y0 - 0.12, 0.2, "plain/white");
    }
  }
  kit.cornice([e, a, b, c], high - 0.55, { high: 0.75, out: 0.7, skin: "brown", style: "bracket", every: 1.1, closed: false });
  // The board on the roof. Its second line cannot be read.
  const [l, r] = [-394.5, -400.8].map((y) => p(kit.oy + w - y, 0, 0.1)), v = l[1];
  kit.box([Math.min(l[0], r[0]), v, high + 0.15], [Math.max(l[0], r[0]), v + 0.08, z(-29.75)], "plain/cream", { under: true });
  for (const u of [l[0], (l[0] + r[0]) / 2, r[0]]) kit.beam([u, v + 0.1, z(-30)], [u, v + 1.6, high - 0.3], 0.1, 0.1, old);
  painted(kit, "COLUMBIA", [l[0] + Math.sign(r[0] - l[0]) * 0.4, v - 0.02], [r[0] - Math.sign(r[0] - l[0]) * 0.4, v - 0.02], z(-30.4), 0.85, { ink: "black" });
});

// The shop on the south corner of Front and Columbia. Its dark back stands high over the shore,
// with a white board on it.
register("od-columbia-corner", (kit, record) => {
  const [wide, deep] = record.size, w = wide / 2, d = deep / 2, rect = [-w, -d, w, d], [a, b, c, e] = corners(rect), high = record.wall ?? 3.4, rise = record.rise ?? 1.9, at = place(kit), wood = bare(kit, "pile"), back = kit.ox - d;
  shopFront(kit, a, b, high + rise * 0.8, { paint: "tan", storeys: 1, bays: 2 });
  kit.wall(b, c, high, wood), kit.wall(c, e, high, wood, { gable: rise }), kit.wall(e, a, high, wood);
  kit.gable(rect, high, rise, { along: "v", over: 0.15, ends: [-0.1, 0.2], skin: "roof/shingle", trim: "pile" });
  const p = kit.onWall(flat(at(back, 0, 0)), flat(at(back, -1, 0)));
  kit.bar(p, 419.75, 421.55, -46.9 - kit.oz, -45.5 - kit.oz, 0.1, "plain/white");
  westWindows(kit, at, back, [[-422.6, -423.5, -46.95, -45.8, { blind: 0.8 }]]);
});

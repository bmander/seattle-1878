// What stood on the southern wharves about 1880 and 1881 and is not in the model of 1878.
//
// AC, from the tank at King Street, shows the livery stable on piles with its lower sheds,
// the lean-to of the barn, the two frames of piles in the slip and the heaps of ballast.
// T, from the bay, shows the ballast again, the pile driver and a shed of upright boards
// behind the store at the head of the wharf. Places and sizes are read off the two scans
// with their cameras, on the level of the wharf. What neither shows, the far sides, is a guess.
import { register } from "./index.js";
import { gap, hall, onDeck, pathOf, rectOf } from "./works-parts.js";
import { sash } from "./commercial-1865.js";

const pile = "timber/pile", old = "timber/weathered";
const boards = (kit, paint) => kit.facade({ on: "boards", paint, trim: paint, bays: 0, foot: "boards", corners: false, lit: 0 });
const sea = (kit) => -54.65 - kit.oz;

// Upright planks of uneven tone before a wall, some paler than the rest. Few of them are pale.
function planks(kit, a, b, z0, high, { every = 0.55, gable = 0, paints = ["weathered", "brown"], share = 0.4 } = {}) {
  kit.fine(() => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b, z0);
    for (let x = 0.1; x < l - 0.3; x += every) {
      const wide = kit.between(0.12, 0.34), top = high + gable * (1 - Math.abs(x + 0.15 - l / 2) / (l / 2)) - 0.1;
      if (kit.chance(share)) kit.bar(p, x, x + wide, kit.chance(0.15) ? high * 0.4 : 0, top, 0.025, "boards/" + kit.pick(paints), { top: false, under: false });
    }
  });
}

// Posts under a floor that stands clear of the water, in pairs as AC has them.
function legs(kit, rect, foot, every = 2.4) {
  const [l, f, r, b] = rect;
  kit.box([l, f, -0.3], [r, b, 0], "deck/weathered", { under: true });
  for (let u = l + 0.3; u < r; u += every) for (let v = f + 0.25; v < b; v += 3.7) kit.cylinder([u + kit.between(-0.35, 0.35), v], foot, -0.3, 0.2, 0.17, { sides: 6, skin: pile, cap: false });
}

register("livery-on-piles", (kit, record, plan) => {
  const { w, d } = plan.q, high = record.wall ?? 7.65, rise = record.rise ?? 4.3, foot = sea(kit) - 1.5;
  onDeck(kit);
  const it = hall(kit, { size: [w, d], high, rise, along: "u", facade: boards(kit, "brown"), skin: "roof/weathered", trim: "weathered", over: 0.3 }), [a, b, c, e] = it.path;
  legs(kit, rectOf(0, 0, w, d), foot, 1.9);
  for (const [p, q, g] of [[a, b, 0], [b, c, rise], [e, a, rise]]) planks(kit, p, q, 0, high, { gable: g });
  // The deck before the west end, with a rail post.
  kit.box([-w / 2 - 5, -d / 2 + 3, -0.3], [-w / 2, d / 2, 0], "deck/weathered", { under: true });
  kit.fine(() => {
    for (const v of [3.3, 5.6, 8, 10.4]) for (const u of [4.7, 2.4]) kit.cylinder([-w / 2 - u, -d / 2 + v], foot, -0.3, 0.2, 0.17, { sides: 6, skin: pile, cap: false });
    kit.post([-w / 2 - 1.2, -d / 2 + 3.4], 0, 1.1, 0.16, old);
    // Four windows of six panes under the eave and smaller ones below. AC has them all in the south wall.
    const p = kit.onWall(a, b);
    for (const x of [2.47, 7.2, 12, 16.8]) sash(kit, p, x - 0.5, x + 0.5, high - 1.42, high - 0.4, { trim: "plain/tan" });
    for (const [x, half] of [[5, 0.26], [11.1, 0.44], [14.2, 0.42], [17.3, 0.26], [20.7, 0.26]]) sash(kit, p, x - half, x + half, 2.17, 3.03, { trim: "plain/brown" });
  });
  gap(kit, e, a, d / 2, { wide: 3, high: 3 });
  // The board on the ridge.
  const z = high + rise + 0.05, x0 = w / 2 - 6.4, x1 = w / 2 + 0.7;
  kit.box([x0, -0.06, z], [x1, 0.06, z + 0.7], "plain/white", { under: true });
  kit.sign("LIVERY STABLE", [x0, -0.07], [x1, -0.07], z + 0.02, 0.66, { ink: "black", board: "white", out: 0.03 });
});

const shedFoot = -4.2;
function lowerShed(kit, record, plan) {
  const { w, d } = plan.q, high = record.wall ?? 2.9, rise = record.rise ?? 1.6;
  onDeck(kit);
  const it = hall(kit, { size: [w, d], high, rise, along: "u", facade: boards(kit, "brown"), skin: "roof/weathered", trim: "weathered", over: 0.25 }), [a, b, c, e] = it.path;
  for (const [p, q, g] of [[a, b, 0], [b, c, rise], [e, a, rise]]) planks(kit, p, q, 0, high, { gable: g, share: 0.3 });
  legs(kit, rectOf(0, 0, w, d), shedFoot, 3.4);
  return { w, d };
}

// The lower sheds that go on from the stable toward the bank, their boards ending well above the beach.
register("livery-sheds", (kit, record, plan) => {
  const { w, d } = lowerShed(kit, record, plan), high = record.wall ?? 2.9;
  // A second roof behind it, higher, that stops short of the first at its east end.
  hall(kit, { at: [-0.9, d / 2 + 3], size: [w - 2.9, 6], high: high + 1.4, rise: 2.1, along: "u", facade: boards(kit, "brown"), skin: "roof/weathered", trim: "weathered", over: 0.25 });
  legs(kit, rectOf(-0.9, d / 2 + 3, w - 2.9, 6), shedFoot, 3.4);
});

// The lowest of them, further east. AL shows its board roof and dark front.
register("livery-shed-low", (kit, record, plan) => void lowerShed(kit, record, plan));

// The higher part at the east end of the stable, of which AL shows the roof and the east verge.
register("livery-east", (kit, record, plan) => {
  onDeck(kit);
  hall(kit, { size: [plan.q.w, plan.q.d], high: record.wall ?? 5.4, rise: record.rise ?? 5.4, along: "u", facade: boards(kit, "brown"), skin: "roof/weathered", trim: "weathered", over: 0.25 });
});

// The same shed in AL. The roof behind it is gone, and a small gable looks out over its own.
register("livery-shed-gable", (kit, record, plan) => {
  const { d } = lowerShed(kit, record, plan), high = record.wall ?? 2.9;
  hall(kit, { at: [2.5, d / 2 - 1.75], size: [3.2, 3.5], from: high, high: 2.6, rise: 0.95, facade: boards(kit, "weathered"), skin: "roof/weathered", trim: "weathered", over: 0.15 });
});

register("wharf-boarded-shed", (kit, record, plan) => {
  const { w, d } = plan.q, high = record.wall, rise = record.rise;
  onDeck(kit);
  const it = hall(kit, { size: [w, d], high, rise, facade: boards(kit, "weathered"), skin: "roof/weathered", trim: "brown", over: 0.35 }), [a, b, c] = it.path;
  planks(kit, a, b, 0, high, { gable: rise, paints: ["tan", "brown", "grey"] });
  planks(kit, b, c, 0, high, { paints: ["tan", "brown"] });
  // A dark opening right of the middle under a short board, and a window by the south corner.
  gap(kit, a, b, w * 0.56, { wide: 1.1, high: 2.6 });
  kit.fine(() => {
    const p = kit.onWall(a, b);
    kit.bar(p, w * 0.43, w * 0.68, 2.6, 2.95, 0.12, "plain/brown");
    sash(kit, p, w * 0.83, w * 0.9, 1.9, 3.1, { trim: "plain/brown" });
  });
});

// The lean-to at the south wall of the barn S1547. Its roof falls along the barn, to the east.
register("barn-lean-to", (kit, record, plan) => {
  const { w, d } = plan.q, [a, b, c, e] = pathOf(0, 0, w, d), [hi, lo] = [record.wall, record.wall - record.rise], f = boards(kit, "weathered"), l = w / 2;
  onDeck(kit);
  kit.wall(a, b, lo, f, { top: [[w, lo], [0, hi]] });
  kit.wall(b, c, lo, f);
  kit.wall(c, e, lo, f, { top: [[w, hi], [0, lo]] });
  kit.wall(e, a, hi, f);
  const o = 0.3, k = (hi - lo) / w, z = (u) => hi - (u + l) * k + 0.06;
  const roof = [[-l - o, -d / 2 - o, z(-l - o)], [l + o, -d / 2 - o, z(l + o)], [l + o, d / 2, z(l + o)], [-l - o, d / 2, z(-l - o)]];
  kit.plane(roof, "boards/tan");
  kit.plane(roof.map(([u, v, h]) => [u, v, h - 0.1]).reverse(), "boards/brown");
  planks(kit, a, b, 0, lo, { paints: ["tan", "brown"], share: 0.5 });
});

// Heaps of ballast from the ships: stones and earth. A heap is [u, v, reach along, across, height], the
// height from the floor. Each course of its slope is a little out of round.
function ballast(kit, heaps, foot, seed) {
  const rough = (i, j) => { const x = Math.sin(i * 12.9 + j * 78.2 + seed) * 437.5; return x - Math.floor(x); }, rows = 6, n = 18;
  heaps.forEach(([u, v, long, deep, top], k) => {
    const at = (i, j) => {
      const t = ((j % n) / n) * 2 * Math.PI, y = i / rows, r = (1 - y) * (0.86 + 0.26 * rough(i + 9 * k, j % n)) + 0.06;
      return [u + Math.cos(t) * long * r, v + Math.sin(t) * deep * r, foot + (top - foot) * Math.min(1, y * (i === rows ? 1 : 0.92 + 0.16 * rough(j % n, i)))];
    };
    for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) kit.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), rough(j, i + k) > 0.975 ? "plain/tan" : "plain/weathered");
    kit.plane(Array.from({ length: n }, (_, j) => at(rows, j)), "plain/weathered");
    kit.fine(() => {
      for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) for (let m = 0; m < 2; m++) {
        const a = at(i, j), b = at(i + 1, j + 1), f = rough(i + 3 * m, j + 7), s = 0.09 + 0.2 * rough(j, i + 5 * m), [x, y, z] = a.map((q, c) => q + (b[c] - q) * f);
        kit.box([x - s, y - s * 0.8, z - s * 0.6], [x + s, y + s * 0.8, z + s * 0.7], "plain/" + ["weathered", "weathered", "grey", "tan", "weathered", "brown"][Math.floor(rough(i + m, j) * 6)]);
      }
    });
  });
}
register("ballast-heaps", (kit, record) => {
  const foot = -56 - kit.oz;
  kit.terrain = () => foot + kit.oz;
  ballast(kit, [[-6.6, 0.4, 7.5, 5.5, record.wall - 0.9], [4.6, -0.5, 9, 6.5, record.wall]], foot, 1);
});
// On the planks. Its top is long and level, and it falls more slowly to the south.
register("ballast-on-wharf", (kit, record) => {
  onDeck(kit);
  const h = record.wall;
  ballast(kit, [[-4.6, 0.4, 6.4, 5, h - 0.5], [-0.5, 0, 6.8, 5.4, h], [3.4, 0.3, 6, 5, h - 0.6], [6.6, -0.6, 5, 4.6, h - 2.4]], -0.05, 4);
});

// A pile driver on its scow: two leads, a back brace on each side, a boiler and the hammer.
register("pile-driver-1880", (kit, record, plan) => kit.afloat(() => {
  const { w, d } = plan.q, top = record.wall, low = sea(kit) - 0.6;
  kit.box([-w / 2, -d / 2, low], [w / 2, d / 2, 0], "boards/brown", { under: true });
  const f = -d / 2 + 0.7, back = d / 2 - 2.2;
  for (const u of [-0.42, 0.42]) {
    kit.box([u - 0.11, f - 0.14, 0], [u + 0.11, f + 0.14, top], old, { under: true });
    kit.beam([u * 1.6, back, 0], [u * 1.15, f + 0.2, top * 0.86], 0.16, 0.2, old, { ends: false });
  }
  kit.box([-0.75, f - 0.3, top], [0.75, f + 0.3, top + 0.35], old, { under: true });
  // A slanting stay at the north side, plain in T.
  kit.beam([-2.4, f, 0.1], [-0.6, f, top * 0.79], 0.16, 0.16, old, { ends: false });
  kit.beam([2.4, f, 0.1], [0.6, f, top * 0.6], 0.16, 0.16, old, { ends: false });
  kit.fine(() => {
    for (let z = 1.4; z < top; z += 1.5) kit.beam([-0.42, f + 0.18, z], [0.42, f + 0.18, z], 0.1, 0.14, old, { ends: false });
    for (let k = 1; k < 6; k++) {
      const s = k / 6, v = back + (f + 0.2 - back) * s, z = top * 0.86 * s;
      kit.beam([-0.6, v, z], [0.6, v, z], 0.1, 0.12, old, { ends: false });
      kit.beam([0, f + 0.2, z], [0, v, z], 0.1, 0.12, old, { ends: false });
    }
    kit.box([-0.26, f - 0.2, top * 0.18], [0.26, f + 0.24, top * 0.18 + 1.2], "plain/iron", { under: true });
    kit.cylinder([0, f], top * 0.18 + 1.2, top, 0.03, 0.03, { sides: 4, skin: "plain/tan" });
    kit.cylinder([0.2, d / 2 - 1.6], 0, 2.2, 0.62, 0.62, { sides: 12, skin: "plain/iron" });
    kit.cylinder([0.2, d / 2 - 1.6], 2.2, 4.4, 0.16, 0.16, { sides: 8, skin: "plain/iron" });
    kit.box([-1.6, d / 2 - 1.4, 0], [-0.8, d / 2 - 0.4, 0.9], "boards/weathered");
  });
}));

// Piles with their caps and stringers and no deck yet.
register("pile-frame", (kit, record, plan) => {
  const { w, d } = plan.q, foot = sea(kit) - 2, n = Math.max(3, Math.round(w / 1.8)), m = Math.max(2, Math.round(d / 5.2));
  kit.terrain = () => foot + kit.oz;
  const u = (i) => -w / 2 + (w * i) / n, v = (j) => -d / 2 + (d * j) / m;
  for (let j = 0; j <= m; j++) {
    // Caps lie along the front. The one at the back runs past the corner in AC.
    kit.box([-w / 2 - 0.3, v(j) - 0.14, -0.28], [w / 2 + (j === m ? 1.2 : 0.3), v(j) + 0.14, 0], old, { under: true });
    for (let i = 0; i <= n; i++) if (kit.chance(0.9)) kit.cylinder([u(i) + kit.between(-0.2, 0.2), v(j)], foot, j === 0 && i < 3 ? kit.between(0.2, 0.9) : -0.34, 0.2, 0.17, { sides: 6, skin: pile });
  }
  kit.fine(() => {
    for (let i = 0; i <= n; i += 3) kit.box([u(i) - 0.13, -d / 2 - 0.3, 0], [u(i) + 0.13, d / 2 + 0.3, 0.2], old, { under: true });
    for (let j = 0; j <= m; j += 2) kit.beam([-w / 2, v(j) + 0.2, foot + 2.6], [w / 2, v(j) + 0.2, foot + 2.9], 0.07, 0.2, old, { ends: false });
  });
});

register("wharf-end-shed", (kit, record, plan) => {
  const { w, d } = plan.q, high = record.wall, rise = record.rise;
  onDeck(kit);
  const it = hall(kit, { size: [w, d], high, rise, facade: boards(kit, "weathered"), skin: "roof/weathered", trim: "weathered", over: 0.3 }), [a, b, c, e] = it.path;
  for (const [p, q, g] of [[a, b, rise], [b, c, 0], [c, e, rise], [e, a, 0]]) planks(kit, p, q, 0, high, { gable: g, paints: ["tan", "brown"], share: 0.55 });
});

register("yesler-wharf-shed", (kit, record, plan) => {
  const { w, d } = plan.q;
  onDeck(kit);
  const it = hall(kit, { size: [w, d], high: record.wall, rise: record.rise, facade: boards(kit, "weathered"), skin: "roof/weathered", trim: "weathered", over: 0.2 }), [a, b, c] = it.path;
  planks(kit, a, b, 0, record.wall, { gable: record.rise });
  planks(kit, b, c, 0, record.wall);
  kit.fine(() => sash(kit, kit.onWall(a, b), w * 0.5, w * 0.72, 0.9, 1.9, { trim: "plain/brown" }));
});

// A small steamboat of two decks in the slip behind the ballast, in AC. Only her upper works show.
register("small-steamer-1881", (kit, record, plan) => kit.afloat(() => {
  const { w, d } = plan.q, water = sea(kit), wall = "plain/white", trim = "plain/white", dark = "plain/black", b = d / 2;
  const ring = (z, k) => [[-w / 2 + 0.6, -b * k], [w / 2 - 5, -b * k], [w / 2 - 2, -b * k * 0.62], [w / 2, 0], [w / 2 - 2, b * k * 0.62], [w / 2 - 5, b * k], [-w / 2 + 0.6, b * k]].map(([u, v]) => [u, v, z]);
  const low = ring(water - 0.5, 0.86), rim = ring(0, 1);
  for (let i = 0; i < rim.length; i++) { const j = (i + 1) % rim.length; kit.quad(low[i], low[j], rim[j], rim[i], "boards/grey"); }
  kit.plane(rim, "deck/weathered");
  const house = (u0, u1, z0, z1, deep) => { kit.box([u0, -deep, z0], [u1, deep, z1 - 0.12], wall); kit.box([u0 - 0.25, -deep - 0.35, z1 - 0.12], [u1 + 0.35, deep + 0.35, z1], trim, { under: true }); };
  const [z1, z2, z3] = [1.95, 4.2, 6.3];
  house(-7.4, 6.5, 0, z1, b - 0.5), house(-5.1, 6.3, z1, z2, b - 0.75), house(3.5, 6.1, z2, z3, 1.4);
  // The openings are what one knows her by across the slip, so they stay at every distance.
  {
    for (const side of [-1, 1]) {
      const at = (deep) => (u0, u1, z0, z, skin) => kit.box([u0, side * deep - 0.03, z0], [u1, side * deep + 0.03, z], skin);
      const lower = at(b - 0.5), upper = at(b - 0.75), pilot = at(1.4);
      // Below: a wide opening and two small windows aft of it. Above: four doors with small windows between them.
      lower(-2.9, -1.1, 0.3, 1.6, dark);
      for (const u of [-7.0, -4.8]) lower(u, u + 0.4, 1.2, 1.62, dark);
      for (const u of [-3.6, -1.35, 2.1, 4.2]) upper(u, u + 0.65, z1 + 0.05, z2 - 0.3, dark);
      for (const u of [-4.5, -2.25, -0.3, 0.75]) upper(u, u + 0.42, z2 - 0.75, z2 - 0.35, dark);
      pilot(4.2, 4.65, z2 + 0.1, z3 - 0.35, dark), pilot(5.4, 5.8, z2 + 0.95, z3 - 0.35, "glass/grey");
    }
    kit.box([6.08, -0.9, z2 + 0.95], [6.14, 0.9, z3 - 0.35], dark);
    kit.cylinder([1.2, 0], z2, z3 + 1.6, 0.24, 0.24, { sides: 10, skin: "plain/iron" });
  }
  // The wheel at the stern.
  kit.box([-w / 2 - 1.9, -b * 0.62, water - 0.1], [-w / 2 + 0.5, b * 0.62, 1.5], "boards/weathered", { under: true });
}));

// A low building with a white gable over an open front, and an open wing beside it, in T.
register("wharf-porch-house", (kit, record, plan) => {
  const { w, d } = plan.q, high = record.wall, wide = 9.6, wing = w - wide;
  onDeck(kit);
  legs(kit, rectOf(0, 0, w, d), -2, 2.6);
  const main = hall(kit, { at: [-w / 2 + wide / 2, 0], size: [wide, d], high, rise: record.rise ?? 2.4, facade: boards(kit, "white"), side: boards(kit, "weathered"), skin: "roof/weathered", trim: "brown", over: 0.4 });
  const side = hall(kit, { at: [w / 2 - wing / 2, 0], size: [wing, d], high, rise: 2.0, along: "u", facade: boards(kit, "weathered"), skin: "roof/weathered", trim: "brown", over: 0.35, skip: ["left"] });
  const [a, b] = main.path, [e, f] = side.path;
  // Both fronts are open, with dark rooms behind. The posts are pale, and boards close a part of the wing.
  gap(kit, a, b, wide / 2, { wide: wide - 0.5, high: high - 0.35, trim: "white" });
  gap(kit, e, f, wing / 2, { wide: wing - 0.5, high: high - 0.35, trim: "white" });
  const p = kit.onWall(a, b), q = kit.onWall(e, f);
  // The slit in the gable.
  kit.quad(p(4.75, high + 0.9, 0.05), p(5.35, high + 0.9, 0.05), p(5.35, high + 2.35, 0.05), p(4.75, high + 2.35, 0.05), "plain/black");
  kit.fine(() => {
    kit.bar(p, 0.3, 2.4, high - 0.75, high - 0.45, 0.12, "plain/white");
    for (const x of [2.5, 9.6]) kit.bar(p, x, x + 0.16, 0, high - 0.3, 0.1, "plain/weathered");
    for (const [x0, x1, z0, z1, skin] of [[0.3, 2.6, 0, 2.1, "tan"], [2.7, 5.2, 1.5, 3.1, "tan"], [2.7, 5.4, 0, 0.85, "weathered"], [7.2, 8.6, 0, 2.6, "tan"], [8.7, wing - 0.3, 0, 0.9, "weathered"]]) kit.bar(q, x0, x1, z0, z1, 0.07, "boards/" + skin);
  });
});

// A white house of two storeys behind the shops of Commercial Street, in T. The lower storey is hidden there.
register("rear-gallery-house", (kit, record, plan) => {
  const { w, d } = plan.q, high = record.wall ?? 7.2, upper = 3.6, [a, b, c] = pathOf(0, 0, w, d);
  onDeck(kit);
  hall(kit, { size: [w, d], high, rise: record.rise ?? 2.4, facade: boards(kit, "white"), skin: "roof/weathered", trim: "white", over: 0.35 });
  const p = kit.onWall(a, b), q = kit.onWall(b, c);
  // A window, a door and a window. They look out over the ledge that runs along the front.
  for (const x of [0.205 * w, 0.79 * w]) sash(kit, p, x - 0.42, x + 0.42, upper + 0.8, upper + 2.95, { trim: "plain/white" });
  kit.quad(p(0.494 * w - 0.45, upper, 0.05), p(0.494 * w + 0.45, upper, 0.05), p(0.494 * w + 0.45, upper + 2.75, 0.05), p(0.494 * w - 0.45, upper + 2.75, 0.05), "plain/barn");
  kit.bar(p, -0.2, w + 0.1, upper - 0.3, upper, 1.1, "plain/weathered");
  kit.fine(() => {
    for (const x of [0.3, w * 0.35, w * 0.65, w - 0.3]) kit.bar(p, x - 0.07, x + 0.07, 0, upper - 0.3, 0.95, "plain/weathered");
    // The hood over the door, on two brackets.
    kit.bar(p, 0.494 * w - 0.85, 0.494 * w + 0.85, upper + 2.95, upper + 3.1, 0.7, "plain/weathered");
    for (const k of [-0.7, 0.7]) kit.bar(p, 0.494 * w + k - 0.05, 0.494 * w + k + 0.05, upper + 2.6, upper + 2.95, 0.4, "plain/weathered");
  });
  // The south side is dark between pale posts, as a gallery is.
  kit.quad(q(0.35, upper, 0.04), q(d - 0.2, upper, 0.04), q(d - 0.2, high - 0.4, 0.04), q(0.35, high - 0.4, 0.04), "plain/black");
  for (const x of [0.4, 2.8, 5.2, 7.6]) kit.bar(q, x, x + 0.16, upper, high - 0.3, 0.12, "plain/white");
});

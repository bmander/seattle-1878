// Foundries, power houses, the gas works, the brewery and the pump house.
//
// Plans are those of the map of 1893 except for the brewery and the pump house, which lie off
// it. No photograph was found of any of these as they were before 1894. Masses, roofs, window
// rows and chimneys follow Koch, floors and heights the notes on the map. Doors, signs and
// ornament are guesses.
import { register } from "./index.js";
import { corners } from "../build.js";
import { gap, hall, lantern, onDeck, pathOf, pipe, shelter, slider } from "./works-parts.js";

const brick = (kit, more = {}) => kit.facade({ on: "brick", paint: "brick", trim: "sandstone", window: "brick", foot: "stone", storeys: 1, first: 5, bays: 0, lit: 0.4, ...more });
const shop = (kit, more = {}) => kit.facade({ on: "boards", paint: "barn", trim: "weathered", window: "mill", foot: "boards", storeys: 1, first: 5, bays: 0, lit: 0.45, ...more });
const length = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// A flat roof behind a parapet.
function flat(kit, path, z, { skin = "brick/brick", cap = "sandstone", rise = 0.9, high = 0.7 } = {}) {
  kit.flat(path, z - 0.1, "tarroof/tar");
  kit.cornice(path, z - high, { high, out: 0.32, skin: cap, style: "dentil" });
  kit.parapet(path, z, rise, skin, { cap });
}
// A doorway with a round head: the dark of it and the arch of stone round it.
function portal(kit, a, b, x, { wide, high, skin = "ashlar/sandstone", thick = 0.42, out = 0.18 }) {
  const p = kit.onWall(a, b), h = wide / 2, mid = high - h, n = 12, o = 0.06;
  kit.quad(p(x - h, 0.02, o), p(x + h, 0.02, o), p(x + h, mid, o), p(x - h, mid, o), "plain/black");
  for (let i = 0; i < n; i++) {
    const q = (t) => p(x + h * Math.sin(t), mid + h * Math.cos(t), o), [s, e] = [i, i + 1].map((k) => -Math.PI / 2 + (Math.PI * k) / n);
    kit.quad(p(x, mid, o), q(e), q(s), p(x, mid, o), "plain/black", { both: true });
  }
  kit.arch(a, b, { at: x, wide, high, thick, out, skin, head: 0 });
  kit.fine(() => { for (const s of [-1, 1]) kit.bar(p, Math.min(x + s * h, x + s * (h + thick)), Math.max(x + s * h, x + s * (h + thick)), -0.1, mid, out, skin); });
}
// Pilasters between the windows.
function piers(kit, a, b, n, z, { wide = 0.6, out = 0.14, skin = "brick/brick" } = {}) {
  const p = kit.onWall(a, b), l = length(a, b);
  kit.fine(() => { for (let i = 0; i <= n; i++) { const x = Math.min(l - wide / 2, Math.max(wide / 2, (l * i) / n)); kit.bar(p, x - wide / 2, x + wide / 2, -0.1, z, out, skin); } });
}
// A cupola furnace: the iron shell that comes through the roof of a foundry with its hood.
function cupola(kit, at, z0, z1) {
  kit.cylinder(at, z0, z1, 0.75, 0.75, { sides: 12, skin: "plain/iron" });
  kit.fine(() => {
    kit.lathe(at, [[0.72, z1 - 0.1], [1.05, z1 + 0.25], [1.05, z1 + 0.45], [0.7, z1 + 0.4]], { sides: 12, skin: "plain/iron" });
    for (let i = 0; i < 4; i++) { const t = (i * Math.PI) / 2 + 0.7; kit.post([at[0] + Math.cos(t) * 0.7, at[1] + Math.sin(t) * 0.7], z1 + 0.3, z1 + 1.1, 0.07, "plain/iron"); }
    kit.spire(at, 1.1, z1 + 1.1, 0.7, { sides: 12, over: 0, bell: 0, skin: "tarroof/iron", finial: 0, trim: "iron" });
  });
}
// Iron ventilators in a row on a ridge.
function vents(kit, list, z) {
  for (const at of list) {
    kit.cylinder(at, z - 0.4, z + 1.2, 0.42, 0.42, { sides: 10, skin: "plain/iron" });
    kit.fine(() => kit.spire(at, 0.62, z + 1.35, 0.5, { sides: 10, over: 0, bell: 0, skin: "tarroof/iron", finial: 0, trim: "iron" }));
  }
}

register("moran-foundry", (kit, record, plan) => {
  // A nave with a clerestory between two aisles, the pattern shop of two floors across the south end.
  onDeck(kit);
  const { w, d } = plan.q, h = w / 2, n = 5.4, low = 5, high = 7.2, up = 10.4, back = d / 2 - 15, f = shop(kit, { paint: "maroon", trim: "buff" });
  const [a, b] = [[-h, -d / 2], [h, -d / 2]], bays = 15;
  const slope = [[w, low], [h + n, high], [h + n, up], [h, up + 3], [h - n, up], [h - n, high], [0, low]];
  kit.wall(a, b, low, { ...f, bays: 7 }, { top: slope });
  kit.wall(b, [h, back], low, { ...f, bays });
  kit.wall([-h, back], a, low, { ...f, bays });
  const light = kit.facade({ on: "boards", paint: "maroon", trim: "buff", window: "mill", foot: "boards", storeys: 1, first: 3, bays, lit: 0.6 });
  for (const s of [1, -1]) {
    const q = [[s * (h + 0.4), -d / 2 - 0.4, low - 0.1], [s * (h + 0.4), back, low - 0.1], [s * n, back, high], [s * n, -d / 2 - 0.4, high]];
    kit.plane(s > 0 ? q : [...q].reverse(), "roof/shingle");
    const e = [[s * n, -d / 2], [s * n, back]];
    kit.wall(...(s > 0 ? e : e.reverse()), up - high, light, { from: high, foot: 0 });
  }
  kit.gable([-n, -d / 2, n, back], up, 3, { along: "v", over: 0.5, skin: "roof/shingle", trim: "buff" });
  const end = hall(kit, { at: [0, d / 2 - 7.5], size: [w + 1.6, 15], high: 9.4, rise: 4.6, along: "u", facade: { ...f, storeys: 2, first: 4.8, bays: 8 }, end: { ...f, storeys: 2, first: 4.8, bays: 4, attic: 2 }, trim: "buff", over: 0.5 });
  slider(kit, a, b, h, { wide: 5, high: 5, skin: "maroon", trim: "buff" });
  slider(kit, end.path[2], end.path[3], w * 0.5, { wide: 3.6, high: 3.8, skin: "maroon", trim: "buff" });
  kit.sign("MORAN BROS. CO.", [-5, -d / 2], [5, -d / 2], 5.7, 0.95, { board: "white", ink: "black" });
  kit.sign("FOUNDRY & MACHINE SHOP", kit.onWall(end.path[1], end.path[2])(1, 0, 0).slice(0, 2), kit.onWall(end.path[1], end.path[2])(14, 0, 0).slice(0, 2), 4.55, 0.7, { board: "white", ink: "black" });
  // Cupolas on the west side, the core oven of brick and the boiler with its stack.
  cupola(kit, [h - 2.6, -d * 0.24], 5.2, 11);
  cupola(kit, [h - 2.6, -d * 0.3], 5.2, 10.5);
  hall(kit, { at: [h + 2.6, -d * 0.12], size: [5.2, 5], high: 3, rise: 1.2, along: "u", facade: brick(kit, { bays: 1, first: 3 }), skin: "tarroof/tin", trim: "iron" });
  hall(kit, { at: [h + 3, d * 0.08], size: [6, 7.5], high: 3.8, rise: 1.6, along: "u", facade: { ...f, bays: 2, first: 3.8 }, trim: "buff" });
  pipe(kit, [h + 2.4, d * 0.08], 4.6, 24, { wide: 1.5, guys: 8, low: 4.5 });
  // Castings and flasks in the yard.
  kit.fine(() => {
    for (let i = 0; i < 9; i++) {
      const at = [h + 3 + 4 * kit.rand(), -d * 0.44 + i * 1.3], s = 0.4 + 0.4 * kit.rand();
      if (i % 3) kit.box([at[0] - s, at[1] - 0.5, 0], [at[0] + s, at[1] + 0.5, 0.4 + s], "plain/iron");
      else kit.lathe(at, [[s, 0], [s, 0.25], [s * 0.4, 0.35], [s * 0.4, 0.8], [0.02, 0.85]], { sides: 12, skin: "plain/iron" });
    }
  });
});

// A long shop of boards with tall windows and a raised light. Machine and boiler shops.
register("works-shop", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, red = record.name.includes("Washington"), trim = red ? "sandstone" : "buff", f = shop(kit, { paint: red ? "brick" : "maroon", trim, first: 5.2 });
  const m = hall(kit, { size: [w, d], high: 5.4, rise: w * 0.36, facade: { ...f, bays: Math.max(2, Math.round(w / 3.3)), attic: 1 }, side: { ...f, bays: Math.round(d / 3.6) }, trim, over: 0.4 });
  if (w > 10) lantern(kit, { from: -d * 0.32, to: d * 0.32, u: 0, z: m.top - 1, wide: 2.8, high: 1.3, paint: red ? "brick" : "maroon" });
  else vents(kit, [-0.3, 0, 0.3].map((k) => [0, d * k]), m.top);
  slider(kit, m.path[0], m.path[1], w / 2, { wide: Math.min(4, w * 0.4), high: 4, skin: red ? "brick" : "maroon", trim });
  slider(kit, m.path[1], m.path[2], d * 0.3, { wide: 3.2, high: 3.8, skin: red ? "brick" : "maroon", trim });
  gap(kit, m.path[3], m.path[0], d * 0.6, { wide: 3, high: 3.6, trim });
  for (const [u, v, wide, high] of record.stack ?? []) pipe(kit, [u, v], Math.abs(u) < w / 2 ? 5.4 + w * 0.36 * (1 - Math.abs(u) / (w / 2)) - 0.3 : 0, high, { wide, guys: 6, low: 5 });
  if (record.sign) kit.sign(record.sign, [-w * 0.42, -d / 2], [w * 0.42, -d / 2], 4.6, 0.75, { board: "white", ink: "black" });
});

register("washington-iron-foundry", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, f = shop(kit, { paint: "brick", trim: "sandstone", first: 6.4 });
  const m = hall(kit, { size: [w, d], high: 6.6, rise: 5, facade: { ...f, bays: 4, attic: 2 }, side: { ...f, bays: 7 }, trim: "sandstone", over: 0.45 });
  for (const v of [-d * 0.28, 0, d * 0.28]) lantern(kit, { from: v - 1.8, to: v + 1.8, u: 0, z: m.top - 0.7, wide: 3.2, high: 1.5, paint: "brick" });
  slider(kit, m.path[0], m.path[1], w / 2, { wide: 4.4, high: 4.6, skin: "brick", trim: "sandstone" });
  // The fan room with the cupolas behind.
  hall(kit, { at: [2.7, d / 2 + 2], size: [13, 4], high: 4, rise: 1.8, along: "u", facade: { ...f, bays: 3, first: 4 }, trim: "sandstone" });
  cupola(kit, [0.4, d / 2 + 1.6], 4.6, 12.5);
  cupola(kit, [4.6, d / 2 + 1.6], 4.6, 11.5);
  slider(kit, m.path[3], m.path[0], d * 0.4, { wide: 3.4, high: 4, skin: "brick", trim: "sandstone" });
  kit.sign("WASHINGTON IRON WORKS", kit.onWall(m.path[1], m.path[2])(4, 0, 0).slice(0, 2), kit.onWall(m.path[1], m.path[2])(d - 4, 0, 0).slice(0, 2), 5.6, 0.85, { board: "white", ink: "black" });
});

register("gas-purifiers", (kit, record, plan) => {
  // The west part of the brick row on Jackson Street. The planked street is a floor above the flats.
  const { w, d } = plan.q, f = brick(kit, { window: "tall", bays: 8, foot: "brick", first: 5.6 }), rise = 3.2;
  const m = hall(kit, { size: [w, d], high: 5.8, rise, along: "u", facade: f, end: { ...f, bays: 2 }, trim: "sandstone", over: 0.45, ends: [0.25, 0] });
  for (const i of [0, 2]) piers(kit, m.path[i], m.path[(i + 1) % 4], 8, 5.2);
  kit.cornice([m.path[3], m.path[0]], 5.35, { high: 0.45, out: 0.35, skin: "sandstone", style: "plain", closed: false });
  kit.cornice([m.path[1], m.path[2]], 5.35, { high: 0.45, out: 0.35, skin: "sandstone", style: "plain", closed: false });
  vents(kit, [-12, -4, 4].map((u) => [u, 0]), m.top);
  lantern(kit, { from: 8, to: 15, v: 0, along: "u", z: m.top - 0.6, wide: 2.2, high: 1, skin: "tarroof/tin" });
  slider(kit, m.path[0], m.path[1], w * 0.2, { wide: 2.8, high: 3.3, trim: "sandstone" });
  slider(kit, m.path[2], m.path[3], w * 0.3, { wide: 2.8, high: 3.3, trim: "sandstone" });
  // The small boiler in a lean-to towards the yard.
  hall(kit, { at: [9, d / 2 + 1.4], size: [3.4, 2.8], high: 2.8, rise: 1, facade: shop(kit, { bays: 1, first: 2.8 }) });
  pipe(kit, [9, d / 2 + 1.6], 3.4, 12, { wide: 0.55, guys: 0 });
});

register("gas-retorts", (kit, record, plan) => {
  // Meter room and engine, then the retort house with its long raised roof for the heat and smoke.
  const { w, d } = plan.q, f = brick(kit, { window: "tall", foot: "brick", first: 5.6 }), meter = 12;
  const house = hall(kit, { at: [-meter / 2, 0], size: [w - meter, d], high: 6.4, rise: 3.6, along: "u", facade: { ...f, bays: 6, first: 6 }, end: { ...f, bays: 2 }, trim: "sandstone", over: 0.45, ends: [0.25, 0.25] });
  hall(kit, { at: [w / 2 - meter / 2, 0], size: [meter, d - 0.8], high: 5, rise: 2.8, along: "u", facade: { ...f, bays: 3, ground: "door", door: 1, first: 5 }, end: { ...f, bays: 2 }, skip: ["left"], trim: "sandstone", ends: [0, 0.25] });
  lantern(kit, { from: -w / 2 + 2, to: w / 2 - meter - 2, v: 0, along: "u", z: house.top - 0.9, wide: 3, high: 1.5, skin: "tarroof/tin", paint: "iron" });
  for (const i of [0, 2]) piers(kit, house.path[i], house.path[i + 1], 6, 5.8);
  for (const u of [-w / 2 + 6, -w / 2 + 20]) kit.stack([u, d / 2 - 1.8], 6, 17, { wide: 1.5, skin: "brick" });
  for (const x of [5, 15, 25]) if (x < w - meter - 2) gap(kit, house.path[2], house.path[3], x, { wide: 2.8, high: 3.6, trim: "sandstone" });
  // Scrubbers beside the meter room: iron towers with pipes from the retorts.
  for (const [u, high] of [[w / 2 - 9, 7.5], [w / 2 - 6, 7.5], [w / 2 - 3.4, 6]]) kit.cylinder([u, d / 2 + 2], -0.2, high, 0.8, 0.8, { sides: 14, skin: "plain/iron" });
  kit.fine(() => {
    for (const z of [6.9, 1.4]) kit.beam([-w / 2 + 4, d / 2 + (z > 5 ? 0.4 : 1.2), z], [w / 2 - 3.4, d / 2 + (z > 5 ? 1.4 : 1.6), z], 0.3, 0.3, "plain/iron");
    for (const u of [w / 2 - 9, w / 2 - 6, w / 2 - 3.4]) for (const z of [1.5, 3, 4.5]) kit.lathe([u, d / 2 + 2], [[0.8, z], [0.9, z], [0.9, z + 0.12], [0.8, z + 0.12]], { sides: 14, skin: "plain/iron" });
  });
});

register("gas-coal", (kit, record, plan) => {
  // Twelve feet to the eaves, says the map. Open bays on the yard side.
  onDeck(kit);
  const { w, d } = plan.q, high = 3.7, f = shop(kit, { paint: "weathered", first: high, bays: 0 }), p = pathOf(0, 0, w, d);
  kit.walls(p, high, (i) => ({ ...f, bays: 0 }));
  kit.hip([-w / 2, -d / 2, w / 2, d / 2], high, d * 0.33, { over: 0.5, skin: "roof/shingle", trim: "weathered" });
  for (const [a, b] of [[p[0], p[1]], [p[2], p[3]]]) for (let i = 0; i < 5; i++) (i % 2 ? slider : gap)(kit, a, b, w * (0.12 + i * 0.19), { wide: 3.4, high: 3.1 });
  lantern(kit, { from: -w * 0.28, to: w * 0.28, v: 0, along: "u", z: high + d * 0.33 - 0.6, wide: 2, high: 0.9 });
});

register("gas-holder", (kit, record, plan) => {
  // A bell of iron that rises between columns out of a round tank.
  const r = plan.q.w / 2 - 0.6, n = r > 9 ? 12 : 8, top = r > 9 ? 9.4 : 7.4, bell = top * 0.62, rim = r - 0.9;
  kit.cylinder([0, 0], -1, 1.1, r - 0.35, r - 0.35, { sides: 32, skin: "brick/brick" });
  kit.cylinder([0, 0], 1.1, bell, rim, rim, { sides: 32, skin: "plain/iron", cap: false });
  kit.spire([0, 0], rim, bell, r * 0.13, { sides: 32, over: 0, bell: 0, skin: "tarroof/iron", finial: 0, trim: "iron" });
  const at = (i) => { const t = (2 * Math.PI * i) / n; return [Math.cos(t) * r, Math.sin(t) * r]; };
  for (let i = 0; i < n; i++) {
    kit.post(at(i), -0.5, top, 0.34, "plain/iron");
    kit.beam([...at(i), top], [...at(i + 1), top], 0.22, 0.4, "plain/iron");
  }
  kit.fine(() => {
    for (let i = 0; i < n; i++) {
      const [a, b] = [at(i), at(i + 1)], m = top * 0.56;
      kit.beam([...a, m], [...b, m], 0.14, 0.24, "plain/iron");
      for (const [z0, z1] of [[m, top]]) { kit.beam([...a, z0], [...b, z1], 0.05, 0.08, "plain/iron", { ends: false }); kit.beam([...b, z0], [...a, z1], 0.05, 0.08, "plain/iron", { ends: false }); }
      kit.box([a[0] - 0.4, a[1] - 0.4, -0.5], [a[0] + 0.4, a[1] + 0.4, 0.9], "ashlar/sandstone");
      kit.lathe(a, [[0.17, top], [0.32, top + 0.2], [0.2, top + 0.5], [0.02, top + 0.7]], { sides: 8, skin: "plain/iron" });
      kit.beam([a[0], a[1], bell], [(a[0] / r) * rim, (a[1] / r) * rim, bell], 0.14, 0.22, "plain/iron");
    }
    for (let z = 2; z < bell; z += 1.1) kit.lathe([0, 0], [[rim, z], [rim + 0.05, z], [rim + 0.05, z + 0.09], [rim, z + 0.09]], { sides: 32, skin: "plain/iron" });
  });
});

register("bay-view-brewery", (kit, record, plan) => {
  // From the left: a low house, the high brew house with chimney and pale stack, the ice houses of
  // three floors with rows of small windows, a tower with a pointed roof behind, a wing across it.
  const { w, d } = plan.q, l = -w / 2, y = -d / 2, f = brick(kit, { foot: "stone", window: "round", trim: "sandstone" });
  const part = (u0, u1, v0, v1, high, more = {}) => {
    const p = corners([u0, v0, u1, v1]);
    kit.walls(p, high, (i) => ({ ...f, ...more, bays: i % 2 ? more.side ?? 2 : more.bays ?? 3 }));
    flat(kit, p, high, { rise: 0.7 });
    return p;
  };
  // Koch sets the parts in one line along the street.
  hall(kit, { at: [l + 7, y + 7], size: [13, 12], high: 7, rise: 3, along: "u", facade: { ...f, storeys: 2, first: 3.8, bays: 3 }, end: { ...f, storeys: 2, first: 3.8, bays: 2 }, trim: "sandstone" });
  const low = part(l + 13.4, l + 20, y + 1, y + 14, 11, { storeys: 3, first: 4, bays: 1 });
  const brew = part(l + 20, l + 30, y - 0.6, y + 15, 17.5, { storeys: 4, first: 5.2, bays: 2, window: "lancet", side: 3, ground: "wagon", door: 1 });
  const tall = part(l + 30, l + 37, y, y + 14, 15.5, { storeys: 3, first: 5.4, bays: 1, window: "loft" });
  const main = [l + 37, y, w / 2, d / 2 - 1], q = corners(main);
  kit.walls(q, 12, (i) => ({ ...f, storeys: 3, first: 4.2, window: "round", bays: i % 2 ? 4 : 10 }));
  piers(kit, q[0], q[1], 5, 11.2, { wide: 0.7 });
  piers(kit, q[1], q[2], 2, 11.2, { wide: 0.7 });
  kit.cornice(q, 11.3, { high: 0.9, out: 0.5, skin: "sandstone", style: "dentil" });
  kit.hip(main, 12.1, 2.4, { over: 0.35, skin: "slateroof/slateroof", trim: "sandstone" });
  slider(kit, q[0], q[1], 6, { wide: 3, high: 3.4, trim: "sandstone" });
  shelter(kit, kit.onWall(q[0], q[1])(3, 0, 0).slice(0, 2), kit.onWall(q[0], q[1])(17, 0, 0).slice(0, 2), { z: 4.1, out: 2.6, drop: 0.6, trim: "brown" });
  // Chimneys: the great one with its collar, the pale round one, and one at the south end.
  const chimney = (at, z0, z1, t) => {
    kit.box([at[0] - t, at[1] - t, z0], [at[0] + t, at[1] + t, z0 + 5], "brick/brick");
    kit.cylinder(at, z0 + 5, z1, t * 0.92, t * 0.68, { sides: 10, skin: "brick/brick" });
    kit.fine(() => kit.lathe(at, [[t * 0.66, z1 - 1.6], [t * 0.95, z1 - 1.1], [t * 0.95, z1 - 0.4], [t * 0.75, z1], [t * 0.5, z1]], { sides: 10, skin: "brick/sandstone" }));
  };
  chimney([l + 22.5, y + 18], -0.4, 34, 1.7);
  kit.cylinder([l + 27.5, y + 10], 17, 29, 1.9, 1.8, { sides: 8, skin: "boards/white" });
  kit.spire([l + 27.5, y + 10], 1.9, 29, 0.7, { sides: 8, over: 0.2, bell: 0, skin: "tarroof/tin", finial: 0.4, trim: "white" });
  chimney([w / 2 - 6, d / 2 - 3.4], 6, 20, 1.25);
  // The stair tower, eight-sided on top, with a pointed roof.
  const t = [l + 41.5, d / 2 + 1.5], tp = corners([t[0] - 2.8, t[1] - 2.8, t[0] + 2.8, t[1] + 2.8]);
  kit.walls(tp, 17.4, { ...f, storeys: 4, first: 4.4, bays: 1 });
  kit.cornice(tp, 16.8, { high: 0.7, out: 0.4, skin: "sandstone", style: "bracket" });
  kit.cylinder(t, 17.4, 19.6, 2.5, 2.5, { sides: 8, skin: "brick/brick" });
  kit.spire(t, 2.7, 19.6, 4.6, { sides: 8, over: 0.4, bell: 0.15, skin: "slateroof/slateroof", trim: "sandstone" });
  // The wing on the slope behind.
  const back = hall(kit, { at: [w / 2 - 16, d / 2 + 6], size: [20, 11], high: 11, rise: 3, along: "u", facade: { ...f, storeys: 3, first: 4, bays: 6 }, end: { ...f, storeys: 3, first: 4, bays: 3 }, trim: "sandstone", ends: [0.35, 0.35] });
  kit.sign("BAY VIEW BREWERY", kit.onWall(q[0], q[1])(8, 0, 0).slice(0, 2), kit.onWall(q[0], q[1])(33, 0, 0).slice(0, 2), 11.15, 1.05, { board: "white", ink: "black", out: 0.55 });
  gap(kit, low[0], low[1], 3.3, { wide: 2.6, high: 3, trim: "sandstone" });
  void brew; void tall; void back;
});

register("home-electric", (kit, record, plan) => {
  // Brick walls of twenty-five to thirty feet round one roof on trusses. Koch gives two tall stacks.
  const { w, d } = plan.q, h = [-w / 2, -d / 2, w / 2, d / 2], p = corners(h), high = 9, f = brick(kit, { storeys: 2, first: 4.6, window: "round" });
  kit.walls(p, high, (i) => ({ ...f, bays: 7, ground: i ? "same" : "door", door: 3 }));
  p.forEach((a, i) => piers(kit, a, p[(i + 1) % 4], 7, 8.2));
  flat(kit, p, high + 0.3, { rise: 1 });
  kit.hip([h[0] + 2.4, h[1] + 2.4, h[2] - 2.4, h[3] - 2.4], high + 0.3, 1.9, { over: 0, skin: "tarroof/tar", trim: "weathered" });
  lantern(kit, { from: -w * 0.25, to: w * 0.18, v: 0, along: "u", z: high + 1.8, wide: 3, high: 1.4, skin: "tarroof/tin" });
  for (const [u, v] of [[-12.8, -d / 2 + 2.6], [-12.2, d / 2 - 2.6]]) pipe(kit, [u, v], high + 3.4, 35, { base: high - 0.2, wide: 1.65, guys: 9, low: high + 1.3 });
  for (const x of [w * 0.22, w * 0.78]) slider(kit, p[2], p[3], x, { wide: 3, high: 3.5, trim: "sandstone" });
  kit.sign("HOME ELECTRIC CO.", [-7.5, -d / 2], [7.5, -d / 2], 4.5, 0.9, { board: "white", ink: "black", out: 0.2 });
});

register("consolidated-power", (kit, record, plan) => {
  // Car doors under a low gable on Fifth, a long brick side with two rows of windows on Pine,
  // boilers at the Sixth Street end.
  const { w, d } = plan.q, high = 7.6, f = brick(kit, { storeys: 2, first: 4.2, window: "round" }), h = w / 2;
  const front = { ...f, storeys: 1, first: high, window: "none" };
  const m = hall(kit, { size: [w, d], high, rise: 3.4, facade: { ...front, bays: 0 }, side: { ...f, bays: 19 }, skip: ["back"], trim: "sandstone", skin: "tarroof/tar", over: 0.25, ends: [0, 0.2] }), [a, b, c, e] = m.path;
  kit.wall(c, e, high, { ...f, bays: 4 }, { gable: 3.4 });
  for (const [s, t] of [[b, c], [e, a]]) piers(kit, s, t, 19, high - 0.5, { wide: 0.5 });
  // The front: three doors for cars with round heads, a string course and the gable as a pediment.
  for (const x of [-5.6, 0, 5.6]) {
    portal(kit, a, b, h + x, { wide: 3.9, high: 4.9 });
    kit.fine(() => { const q = kit.onWall(a, b); for (const o of [-1.05, 1.05]) kit.beam([...q(h + x + o * 0.7, 0, 0).slice(0, 2), 0.05], [...q(h + x + o * 0.7, 0, 7).slice(0, 2), 0.05], 0.08, 0.1, "plain/iron"); });
  }
  piers(kit, a, b, 3, high, { wide: 0.9, out: 0.2 });
  kit.cornice([a, b], high - 0.3, { high: 0.7, out: 0.55, skin: "sandstone", style: "dentil", closed: false });
  kit.fine(() => { for (const s of [-1, 1]) kit.beam([s * (h + 0.4), -d / 2 - 0.3, high - 0.05], [0, -d / 2 - 0.3, high + 3.45], 0.6, 0.75, "ashlar/sandstone", { ends: false }); });
  kit.sign("SEATTLE CONSOLIDATED STREET RY.", [-h + 1, -d / 2], [h - 1, -d / 2], 6.1, 0.85, { board: "white", ink: "black", out: 0.24 });
  lantern(kit, { from: -d * 0.42, to: d * 0.08, u: 0, z: m.top - 0.6, wide: 3, high: 1.3, skin: "tarroof/tin" });
  // Fire wall between the cars and the engines, and the two iron chimneys.
  kit.fine(() => { for (const s of [-1, 1]) kit.beam([s * (h + 0.2), -d * 0.06, high + 0.5], [0, -d * 0.06, high + 4], 0.4, 0.7, "brick/brick"); });
  for (const v of [d / 2 - 5, d / 2 - 8]) pipe(kit, [-6.2, v], high + 0.9, 27, { wide: 1.3, guys: 6, low: high - 0.4 });
});

register("union-trunk", (kit, record, plan) => {
  // The front on Broadway steps up in three parts, with arches for the cars. Engines are below.
  const { w, d } = plan.q, high = 8.6, p = pathOf(0, 0, w, d), [a, b, c, e] = p, f = brick(kit, { storeys: 2, first: 5, window: "roundpair", foot: "basement" });
  const cut = [0, w * 0.2, w * 0.4, w * 0.6, w * 0.8, w], on = (x) => kit.onWall(a, b)(x, 0, 0).slice(0, 2), up = [high + 0.8, high + 1.9, high + 3, high + 1.9, high + 0.8];
  for (let i = 0; i < 5; i++) {
    kit.wall(on(cut[i]), on(cut[i + 1]), up[i], { ...f, bays: i === 2 ? 0 : 2, storeys: 2, first: 5, window: "round", ground: "same" });
    kit.cornice([on(cut[i]), on(cut[i + 1])], up[i] - 0.4, { high: 0.5, out: 0.35, skin: "sandstone", style: "dentil", closed: false });
    kit.fine(() => { const z = Math.min(up[i], up[i - 1] ?? 99); if (i) kit.box([cut[i] - w / 2 - 0.35, -d / 2 - 0.2, -0.2], [cut[i] - w / 2 + 0.35, -d / 2 + 0.6, z + 0.6], "brick/brick"); });
    // The gable steps down behind the front, so its back is brick too.
    kit.quad([cut[i + 1] - w / 2, -d / 2 + 0.35, high - 0.5], [cut[i] - w / 2, -d / 2 + 0.35, high - 0.5], [cut[i] - w / 2, -d / 2 + 0.35, up[i]], [cut[i + 1] - w / 2, -d / 2 + 0.35, up[i]], "brick/brick", { both: true });
  }
  for (const x of [w * 0.3, w * 0.5, w * 0.7]) {
    portal(kit, a, b, x, { wide: 4.4, high: 5 });
  }
  kit.sign("UNION TRUNK LINE", on(w * 0.36), on(w * 0.64), 7.4, 1.2, { board: "white", ink: "black", out: 0.24 });
  kit.wall(b, c, high, { ...f, bays: 7 });
  kit.wall(c, e, high, { ...f, bays: 7 });
  kit.wall(e, a, high, { ...f, bays: 7 });
  piers(kit, b, c, 7, high - 0.4);
  piers(kit, c, e, 7, high - 0.4);
  piers(kit, e, a, 7, high - 0.4);
  kit.cornice([b, c, e, a], high - 0.5, { high: 0.6, out: 0.35, skin: "sandstone", style: "dentil", closed: false });
  kit.flat(p, high - 0.1, "tarroof/tar");
  // Light for the car hall, in three rows across the roof.
  for (const u of [-11, 0, 11]) lantern(kit, { from: -d * 0.36, to: d * 0.2, u, z: high - 0.2, wide: 3, high: 1.5, skin: "tarroof/tin" });
  pipe(kit, [w / 2 - 2.6, d / 2 - 2.6], 4, 25.5, { base: -2, wide: 1.7, guys: 0 });
  // The shed of corrugated iron over the tracks in Broadway.
  shelter(kit, on(w * 0.2), on(w * 0.8), { z: 6.4, out: 9.5, drop: 0.7, every: 7.5, skin: "tarroof/tin", trim: "iron" });
});

register("lake-pump-house", (kit, record, plan) => {
  // Two red gables with a chimney between them is all that Koch shows over the trees.
  const { w, d } = plan.q, f = brick(kit, { window: "round", first: 4.4 }), m = hall(kit, { size: [w * 0.58, d], at: [-w * 0.21, 0], high: 5, rise: 3.6, facade: { ...f, bays: 2, attic: 1 }, side: { ...f, bays: 5 }, trim: "sandstone", over: 0.4 });
  const boil = hall(kit, { at: [w * 0.29, 2.5], size: [w * 0.42, d - 5], high: 3.8, rise: 2.4, facade: { ...f, bays: 2, first: 3.8 }, side: { ...f, bays: 4, first: 3.8 }, skip: ["left"], trim: "sandstone" });
  slider(kit, m.path[0], m.path[1], 4, { wide: 2.4, high: 3, trim: "sandstone" });
  gap(kit, boil.path[1], boil.path[2], 8, { wide: 2.8, high: 2.9, trim: "sandstone" });
  kit.box([4, 3, -1], [6, 5, 7], "brick/brick");
  kit.cylinder([5, 4], 7, 18, 0.85, 0.65, { sides: 10, skin: "brick/brick" });
  kit.fine(() => {
    kit.lathe([5, 4], [[0.63, 17.2], [0.92, 17.5], [0.92, 18], [0.5, 18.05]], { sides: 10, skin: "brick/sandstone" });
    // The main that runs up the hill.
    kit.beam([-w * 0.3, d / 2, 0.5], [-w * 0.3, d / 2 + 9, 1], 0.6, 0.6, "plain/iron", { ends: false });
  });
});

register("ferry-gate-house", (kit, record, plan) => {
  // A gate with a round arch for the wagons under a gable, and a toll house beside it.
  onDeck(kit);
  const { w, d } = plan.q, f = kit.facade({ on: "clapboard", paint: "barn", trim: "white", window: "sash", storeys: 2, first: 5.2, bays: 3, foot: "boards", ground: "blank", lit: 0.5 });
  const m = hall(kit, { size: [w, d], high: 8, rise: 3, facade: { ...f, window: "sash" }, side: { ...f, bays: 2 }, trim: "white", over: 0.6 });
  for (const [a, b] of [[m.path[0], m.path[1]], [m.path[2], m.path[3]]]) {
    portal(kit, a, b, w / 2, { wide: 5, high: 4.9, skin: "plain/white", thick: 0.35 });
  }
  hall(kit, { at: [-w / 2 - 4, 1], size: [8, 6], high: 3.4, rise: 2, along: "u", facade: { ...f, storeys: 1, first: 3.4, bays: 3, ground: "door" }, skip: ["right"], trim: "white" });
  kit.sign("WEST SEATTLE FERRY", [-w / 2 + 0.6, -d / 2], [w / 2 - 0.6, -d / 2], 5.3, 0.62, { board: "white", ink: "black", out: 0.2 });
});

register("ferry-waiting-room", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, f = kit.facade({ on: "clapboard", paint: "buff", trim: "brown", window: "sash", first: 3.9, bays: 7, foot: "boards", ground: "door", door: 3, lit: 0.65 });
  const m = hall(kit, { size: [w, d], high: 3.9, rise: 2.8, along: "u", facade: f, end: { ...f, bays: 2, attic: 1 }, trim: "brown", over: 0.5 });
  shelter(kit, m.path[0], m.path[1], { z: 3.7, out: 2.6, drop: 0.6, every: 3.2, trim: "brown" });
  for (const [u, v, a, b] of [[-w / 2 + 1, 1.5, 9, 12], [-w / 2 - 6, 2, 5.4, 9]]) hall(kit, { at: [u, v], size: [a, b], high: 3.8, rise: 2.6, facade: { ...f, bays: 2 }, side: { ...f, bays: 3, ground: "same" }, trim: "brown", over: 0.45 });
  kit.chimney([w * 0.2, 0.6], 6, 8, { wide: 0.6, deep: 0.6 });
  kit.sign("WAITING ROOM", [-1, -d / 2 - 2.62], [6, -d / 2 - 2.62], 3.15, 0.5, { board: "white", ink: "black" });
  kit.fine(() => { for (const x of [-3, 2, 7]) { kit.box([x - 1, -d / 2 - 0.55, 0.4], [x + 1, -d / 2 - 0.1, 0.46], "timber/plank"); kit.box([x - 0.9, -d / 2 - 0.5, 0], [x - 0.8, -d / 2 - 0.1, 0.4], "plain/brown"); kit.box([x + 0.8, -d / 2 - 0.5, 0], [x + 0.9, -d / 2 - 0.1, 0.4], "plain/brown"); } });
});

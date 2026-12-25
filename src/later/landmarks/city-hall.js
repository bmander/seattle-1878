// The court house of 1882 at Third and Jefferson and what the city made of it.
//
// county-court-house: a box of two floors on a high basement of boards, a tower before
// the front, a porch at the top of a double stair. The Sanborn map of 1884 gives the
// plan, a photograph of 1882 (Museum of History and Industry) the front and the north
// side with its five windows. The top of the tower is measured in photograph CC.
//
// city-hall: the same house from 1890 on, with the passage, the
// police stable, the jail and the police department beside it. People called it the
// Katzenjammer Castle. The map of 1893 gives the plan. The front follows a photograph of
// 1901, before the upper floors that are seen on the later ones. The street lay lower by
// then, so the stairs are longer and have closed sides. Guessed: colours, the jail and
// the backs, how much of this was there before 1893.
import { register } from "./index.js";
import { corners, onto, raised, volume } from "./public-parts.js";

function house(kit, back, floor) {
  const l = -11, r = 1.5, f = -18.5, eave = 8.6, trim = "white";
  const wall = kit.facade({ on: "clapboard", paint: "white", trim, storeys: 2, first: 4.3, window: "sash", bays: 5, corners: true, foot: "wall", lit: 0.3 });
  const rect = [l, f, r, back], tower = [-6.6, -20.4, -3.7, -17.6], mid = (tower[0] + tower[2]) / 2;
  volume(kit, rect, 0, eave, { front: { ...wall, bays: 0 }, right: { ...wall, bays: back > 5 ? 7 : 5 }, back: { ...wall, bays: 3 }, left: { ...wall, bays: back > 5 ? 7 : 5 } });
  // One window to each floor on both sides of the tower.
  for (const [a, b] of [[l, tower[0]], [tower[2], r]]) kit.wall([a, f - 0.03], [b, f - 0.03], eave, { ...wall, bays: 1, corners: false });
  const eaves = ([x0, y0, x1, y1], z, over, rise) => {
    const path = corners([x0 - over, y0 - over, x1 + over, y1 + over]);
    kit.flat(path.map((p) => p).reverse(), z, "plain/" + trim);
    kit.band(path, z, z + 0.32, 0.01, "plain/brown");
    kit.hip([x0, y0, x1, y1], z + 0.32, rise, { over, skin: "tinroof/tin", trim: "brown", deck: 0.6 });
    // Teeth of wood along the edge of the roof.
    kit.fine(() => {
      const top = corners([x0 - over + 0.25, y0 - over + 0.25, x1 + over - 0.25, y1 + over - 0.25]);
      top.forEach((a, i) => {
        const b = top[(i + 1) % 4], long = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b, z + 0.3), n = Math.round(long / 0.8);
        kit.bar(p, 0, long, 0, 0.2, 0.05, "plain/white");
        for (let k = 0; k < n; k += 2) kit.box([...p((k * long) / n, 0, 0.04).slice(0, 2), z + 0.5], [...p(((k + 1) * long) / n, 0, -0.08).slice(0, 2), z + 0.85], "plain/white");
      });
      kit.cornice(corners([x0, y0, x1, y1]), z - 0.5, { high: 0.5, out: 0.35, skin: trim, style: "plain" });
    });
  };
  eaves(rect, eave, 0.85, 0.7);
  // The tower: a tall window with a round head on the upper floor, a round louvre above.
  const top = 11.9, tw = { ...wall, storeys: 1, bays: 0 };
  volume(kit, tower, floor ? -floor : 0, top, tw);
  eaves(tower, top, 0.75, 0.5);
  kit.fine(() => {
    const a = [tower[0], tower[1]], b = [tower[2], tower[1]], p = onto(kit, a, b), h = (tower[2] - tower[0]) / 2;
    kit.bar(p, h - 0.55, h + 0.55, 5.1, 7.2, 0.03, "plain/black");
    kit.plane(Array.from({ length: 9 }, (_, i) => p(h + 0.55 * Math.cos((i * Math.PI) / 8), 7.2 + 0.55 * Math.sin((i * Math.PI) / 8), 0.03)), "plain/black");
    kit.arch(a, b, { at: h, foot: 5.1, wide: 1.1, high: 2.65, thick: 0.2, out: 0.09, skin: "plain/tan", sides: 12 });
    kit.bar(p, h - 0.75, h + 0.75, 4.95, 5.1, 0.14, "plain/tan");
    kit.bar(p, h - 0.03, h + 0.03, 5.1, 7.7, 0.06, "plain/white");
    kit.bar(p, h - 0.55, h + 0.55, 6.35, 6.42, 0.06, "plain/white");
    for (const [k, skin] of [[0.72, "plain/tan"], [0.52, "plain/black"]]) kit.plane(Array.from({ length: 14 }, (_, i) => p(h + k * Math.cos((i * Math.PI) / 7), 10.6 + k * Math.sin((i * Math.PI) / 7), k < 0.6 ? 0.06 : 0.04)), skin);
    for (let i = -2; i < 3; i++) kit.bar(p, h - 0.42, h + 0.42, 10.57 + i * 0.18, 10.63 + i * 0.18, 0.09, "plain/weathered");
  });
  for (const v of [-10, -1]) kit.chimney([r - 2, v], eave + 0.6, eave + 2.6);
  // The door behind the porch.
  kit.fine(() => kit.bar(kit.onWall([tower[0], tower[1]], [tower[2], tower[1]]), 0.7, 2.2, 0.05, 2.7, 0.05, "plain/brown"));
  return { mid, tower, wall };
}

// The porch and the stairs along the front, to the left and to the right.
function stairs(kit, { mid, tower }, solid, sign) {
  const w = 1.75, f = tower[1] - 2.1, b = tower[1], wood = "white", high = 3.1;
  kit.solid(mid - w, f, mid + w, b);
  kit.box([mid - w, f, -0.14], [mid + w, b, 0], "deck/plank", { under: true });
  const base = kit.facade({ on: "boards", paint: "white", trim: "white", foot: "wall" });
  kit.walls([[mid - w, b], [mid - w, f], [mid + w, f], [mid + w, b]], 0.02, base, { open: true });
  for (const u of [mid - w + 0.12, mid + w - 0.12]) for (const v of [f + 0.12, b - 0.12]) kit.post([u, v], 0, high, 0.2, wood);
  kit.box([mid - w - 0.3, f - 0.3, high], [mid + w + 0.3, b, high + 0.5], "plain/" + wood, { under: true });
  kit.fine(() => {
    for (const u of [mid - 0.6, mid + 0.6]) kit.post([u, f + 0.12], 0, high, 0.14, wood);
    kit.rail([mid - w, f + 0.12], [mid + w, f + 0.12], 0, { skin: wood, pattern: "spindles", high: 0.95 });
    kit.screen([mid - w, f + 0.12, high - 0.45], [mid + w, f + 0.12, high - 0.45], 0.45, "spindles", wood);
    kit.cornice(corners([mid - w - 0.3, f - 0.3, mid + w + 0.3, b]), high + 0.3, { high: 0.3, out: 0.2, skin: "brown", style: "plain" });
    if (sign) kit.sign(sign, [mid - w, f - 0.32], [mid + w, f - 0.32], high + 0.12, 0.62, { ink: "white", board: "black", out: 0.2 });
  });
  for (const s of [-1, 1]) kit.steps([mid + s * w, (f + b) / 2], [s, 0], { wide: b - f - 0.2, skin: "plank", rails: wood, solid: false });
  if (solid) kit.fine(() => {
    kit.bar(kit.onWall([mid - w, f - 0.02], [mid + w, f - 0.02]), w - 0.5, w + 0.5, kit.ground(mid, f), kit.ground(mid, f) + 2.2, 0.05, "plain/brown");
    // Boarded sides from the rail down to the ground.
    for (const s of [-1, 1]) {
      const u = mid + s * w, long = Math.max(1, -kit.ground(u + s * 5, f)) / 0.18 * 0.28, e = u + s * long, g = kit.ground(e, f);
      const face = [[u, f - 0.02, g - 0.3], [e, f - 0.02, g - 0.3], [e, f - 0.02, g + 1], [u, f - 0.02, 1]];
      kit.plane(s > 0 ? face : [face[1], face[0], face[3], face[2]], "boards/white");
    }
  });
}

register("county-court-house", (raw) => raised(raw, 4.8, [-5, -23], [[-11, -18.5], [1.5, -18.5], [1.5, 2], [-11, 2]], (kit) => {
  stairs(kit, house(kit, 2), false);
}));

// The state on the map of 1888: longer at the back, nothing beside it yet.
register("county-court-house-1888", (raw) => raised(raw, 7.55, [-5, -23], [[-11, -18.5], [1.5, -18.5], [1.5, 13], [-11, 13]], (kit) => {
  stairs(kit, house(kit, 13), false);
}));

register("city-hall", (raw) => raised(raw, 7.55, [-5, -23], [[-11, -18.5], [16, -18], [17, 16], [-11, 13]], (kit) => {
  const low = -3.1, wood = "white";
  stairs(kit, house(kit, 13), true, "CITY HALL");
  const wall = kit.facade({ on: "clapboard", paint: "white", trim: "white", window: "cottage", corners: true, foot: "boards", lit: 0.3, every: 2.6 });
  // The passage beside the hall, open below, a gallery with a rail above.
  const top = 3.3;
  volume(kit, [1.5, -15.6, 5.4, 7], low, top, { front: { ...wall, storeys: 2, first: 3.1, every: 0, bays: 2, ground: "door", door: 0 }, right: null, left: null, back: wall });
  kit.flat(corners([1.5, -18.2, 5.4, -15.6]), 0, "deck/plank");
  kit.flat(corners([1.5, -18.2, 5.4, -15.6]).reverse(), -0.12, "plain/weathered");
  // The stable of the police patrol: a wagon door under a lunette, rooms above.
  const st = [5.4, -18, 16.5, -2], [a, b] = [[st[0], st[1]], [st[2], st[1]]];
  volume(kit, st, low, top, { front: { ...wall, storeys: 2, first: 3.3, ground: "blank", door: 1, every: 0, bays: 6 }, right: { ...wall, storeys: 2, first: 3.3, every: 0, bays: 5 }, back: null, left: null });
  kit.walls(corners([-0.2 + 1.7, -18.4, 16.9, -1.6]), 0.42, { ...wall, bays: 0, corners: false }, { from: top, foot: 0 });
  kit.lean([1.5, -18.2, 16.7, -1.8], top + 0.1, top + 0.42, { up: "back", over: 0.2, skin: "tarroof/tar", trim: wood });
  kit.fine(() => {
    const p = onto(kit, a, b, low), g = kit.ground(11, -18) - low;
    kit.bar(p, 3.1, 7.5, g, 3, 0.02, "plain/black");
    for (const x of [1.15, 7.6]) {
      kit.bar(p, x, x + 1.95, g + 0.1, 2.95, 0.14, "boards/white");
      kit.beam(p(x + 0.1, g + 0.3, 0.17), p(x + 1.85, 2.8, 0.17), 0.05, 0.14, "plain/tan");
    }
    kit.bar(p, 0.9, 9.8, 3, 3.16, 0.16, "plain/tan");
    kit.plane(Array.from({ length: 13 }, (_, i) => p(5.3 + 1.6 * Math.cos((i * Math.PI) / 12), 3.2 + 0.95 * Math.sin((i * Math.PI) / 12), 0.05)), "plain/tan");
    for (let i = 1; i < 6; i++) kit.beam(p(5.3, 3.25, 0.08), p(5.3 + 1.45 * Math.cos((i * Math.PI) / 6), 3.25 + 0.85 * Math.sin((i * Math.PI) / 6), 0.08), 0.05, 0.05, "plain/white", { ends: false });
    kit.rail([1.5, -18.1], [5.4, -18.1], 0, { skin: wood, pattern: "rail", high: 1 });
    for (const u of [1.7, 3.4, 5.2]) kit.post([u, -18.05], low - 1, top + 0.1, 0.16, wood);
    kit.beam([5.4, -18.1, 0], [16.5, -18.1, 0], 0.12, 0.25, "plain/white");
  });
  // The vault and the steam heater, both of brick, and the stack.
  const brick = kit.facade({ on: "brick", paint: "brick", trim: "sandstone", window: "none", foot: "brick" });
  volume(kit, [1.5, 7, 5, 12.5], low, 5.2, brick, { roof: "flat" });
  volume(kit, [-1.5, 13, 2.5, 17], low, 0.6, brick, { roof: "flat" });
  kit.stack([1.6, 16.2], low, 11, { wide: 0.9 });
  // The city jail and the police department with its platform.
  const jail = [8, -1, 17, 16.5], dept = [17, -2.4, 28, 16.5];
  volume(kit, jail, low, 0.9, { all: { ...wall, window: "slit", every: 2.2 }, right: null }, { roof: "gable", rise: 2, trim: wood });
  volume(kit, dept, -0.6, 3.6, { all: { ...wall, window: "sash", every: 2.8 }, front: { ...wall, window: "sash", every: 0, bays: 4, ground: "door", door: 1, attic: 2 } }, { roof: "gable", rise: 3.4, trim: wood });
  const under = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", foot: "boards", window: "barn", every: 3 });
  volume(kit, dept, -3, -0.6, under);
  const deck = [17, -5.6, 27.4, -2.4];
  kit.solid(...deck);
  kit.flat(corners(deck), -0.6, "deck/plank");
  kit.walls(corners(deck), 0.02, { ...under, window: "none", bays: 0 }, { from: -0.62, foot: -5 });
  kit.lean([deck[0], deck[1], deck[2], deck[3]], 2, 2.7, { up: "back", over: 0.2, trim: wood });
  for (const u of [17.2, 20.5, 24, 27.2]) kit.post([u, deck[1] + 0.15], -0.6, 2, 0.16, wood);
  kit.fine(() => {
    kit.rail([17, deck[1] + 0.15], [21, deck[1] + 0.15], -0.6, { skin: wood });
    kit.rail([23.6, deck[1] + 0.15], [27.4, deck[1] + 0.15], -0.6, { skin: wood });
  });
  kit.steps([22.3, deck[1]], [0, -1], { wide: 2.4, top: -0.6, skin: "plank", rails: wood });
  kit.chimney([22.5, 9], 5, 8.4);
}));

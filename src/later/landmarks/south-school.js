// Two schools of brick.
//
// south-school: Twelfth and Weller, built in 1889, two high floors on a basement of
// stone. The plan is off the Sanborn map of 1893, the look follows two photographs from
// the south west (Seattle Photograph Collection 838 and one in the Museum of History and
// Industry). Guessed: the side away from the camera, taken to be the same.
//
// cascade-school: Pontius and Thomas, built after Koch drew. The plan and the slate roof
// with its flat top are off the map of 1893. No photograph of its first state was found, so
// windows, gable and door are guesses in the manner of the other schools of brick.
import { register } from "./index.js";
import { corners, cresting, onto, raised, volume } from "./public-parts.js";

// Two courses of corbelled brick with white brackets between them, as on the South School.
const eaves = (kit, path, z) => {
  kit.cornice(path, z - 0.45, { high: 0.65, out: 0.55, skin: "cream", style: "bracket", every: 0.75 });
  kit.fine(() => kit.band(path, z - 1.25, z - 1.05, 0.12, "brick/brick"));
};

register("south-school", (raw) => raised(raw, 2.1, [2.5, -26], [[-13, -20], [17.5, -20], [17.5, 12.5], [-13, 12.5]], (kit) => {
  const each = 4.7, eave = 2 * each + 0.5, trim = "sandstone", tin = "tinroof/tin", c = 2.35, brick = "brick/brick", light = "plain/cream";
  const wall = kit.facade({ on: "brick", paint: "brick", trim, storeys: 2, first: each, window: "triple", every: 5, piers: true, foot: "stone", lit: 0.12 });
  const main = [-13, -20, 17.5, 12.5], cross = [-1.6, -23, 6.6, 15.5], sides = [-15.6, -9, 20, 1.5];
  volume(kit, main, 0, eave, { ...wall, every: 5 }, { roof: "hip", rise: 5.4, over: 0.8, skin: tin, trim: "cream", deck: 0.25 });
  eaves(kit, corners(main), eave);
  volume(kit, sides, 0, eave, { all: { ...wall, every: 0, bays: 0 }, left: { ...wall, every: 0, bays: 3, window: "lintel" }, right: { ...wall, every: 0, bays: 3, window: "lintel" } }, { roof: "gable", ridge: "across", rise: 3.6, over: 0.4, skin: tin, trim: "cream" });
  volume(kit, cross, 0, eave + 1, { all: { ...wall, every: 0, bays: 0 }, front: { ...wall, every: 0, bays: 1, ground: "blank", door: 1 }, back: { ...wall, every: 0, bays: 1, ground: "blank", door: 1 } }, { roof: "gable", rise: 3.4, over: 0.35, skin: tin, trim: "cream" });
  // Gables with stepped brickwork, a small round window and the name in stone.
  const l = cross[2] - cross[0], fronts = [[[cross[0], cross[1]], [cross[2], cross[1]], 1], [[cross[2], cross[3]], [cross[0], cross[3]], 0], [[sides[2], sides[1]], [sides[2], sides[3]], 2], [[sides[0], sides[3]], [sides[0], sides[1]], 2]];
  kit.fine(() => {
    for (const [a, b, name] of fronts) {
      const z = name === 2 ? eave : eave + 1, w = Math.hypot(b[0] - a[0], b[1] - a[1]), rise = name === 2 ? 3.6 : 3.4, p = kit.onWall(a, b, z), h = w / 2;
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
        const x = h + s * (h - ((i + 0.3) * h) / 6.6), y = ((i + 0.3) * rise) / 6.6;
        kit.bar(p, x - 0.32, x + 0.32, y - 0.75, y - 0.1, 0.16, brick);
      }
      kit.bar(p, h - 0.4, h + 0.4, 0.5, 1.5, 0.04, "plain/black");
      kit.arch(a, b, { at: h, foot: z + 0.5, wide: 0.8, high: 1.35, thick: 0.25, out: 0.12, skin: "plain/sandstone", sides: 10 });
      if (name < 2) {
        kit.bar(p, 1.4, w - 1.4, -0.9, 0.05, 0.1, "plain/sandstone");
        if (name) kit.letters("SOUTH SCHOOL", [a[0] + 1.5, a[1] - 0.1], [b[0] - 1.5, b[1] - 0.1], z - 0.72, 0.58, { ink: "brown", out: 0.03 });
        for (const x of [0.35, w - 0.35]) kit.box([...p(x - 0.35, 0, 0.3).slice(0, 2), z - 0.6].map((q, i) => q), [...p(x + 0.35, 0, -0.4).slice(0, 2), z + 1.1], "plain/cream");
      }
    }
    // Slots of dark brick under the sills of the upper floor, a course of stone over the basement.
    for (const rect of [main, cross, sides]) kit.band(corners(rect), -0.15, 0.15, 0.1, "plain/sandstone");
    for (const [a, b] of [[[main[0], main[1]], [cross[0], main[1]]], [[cross[2], main[1]], [main[2], main[1]]], [[main[0], sides[1]], [main[0], main[1]]], [[main[2], main[1]], [main[2], sides[1]]]]) {
      const p = kit.onWall(a, b), w = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let x = 0.7; x < w - 0.5; x += 0.42) kit.bar(p, x - 0.08, x + 0.08, each - 1, each - 0.2, 0.05, "brick/darkbrick");
    }
  });
  cresting(kit, [[c, -23], [c, 15.5]], eave + 4.4, 0.7, { closed: false });
  cresting(kit, [[-15.6, -3.75], [20, -3.75]], eave + 3.6, 0.7, { closed: false });
  for (const [u, v] of [[c, -23], [c, 15.5]]) kit.finial([u, v], eave + 4.4, 1.3, "iron");
  for (const u of [-7]) kit.chimney([u, -3.7], eave + 2, eave + 7.4, { wide: 1.9, deep: 1.1, skin: brick });
  // Porches of turned wood, with a stair down to each side.
  for (const [v, w] of [[cross[1], -1], [cross[3], 1]]) {
    const out = v + w * 3.4, r = w < 0 ? [cross[0], out, cross[2], v] : [cross[0], v, cross[2], out], high = 3.6;
    kit.solid(...r);
    kit.walls(corners(r), 0.02, { ...wall, every: 0, bays: 0, on: "ashlar", paint: "sandstone" });
    kit.flat(corners(r), 0.03, "deck/plank");
    kit.lean([r[0], r[1], r[2], r[3]], high, high + 0.9, { up: w < 0 ? "back" : "front", over: 0.35, skin: tin, trim: "cream" });
    for (const u of [r[0] + 0.2, r[0] + 2.7, r[2] - 2.7, r[2] - 0.2]) kit.post([u, out - w * 0.2], 0, high, 0.2, "cream");
    kit.fine(() => {
      const a = w < 0 ? [r[0], out + 0.2] : [r[2], out - 0.2], b = w < 0 ? [r[2], out + 0.2] : [r[0], out - 0.2];
      kit.rail(a, b, 0, { skin: "cream", high: 0.95 });
      kit.screen([...a, high - 0.5], [...b, high - 0.5], 0.5, "spindles", "cream");
      for (const [m, wide] of [[1.45, 2.3], [l / 2, 2.6], [l - 1.45, 2.3]]) kit.arch(a, b, { at: m, foot: 0, wide, high: high - 0.45, thick: 0.18, out: 0.02, skin: light, sides: 10 });
      cresting(kit, [a, b], high + 0.1, 0.6, { closed: false });
      const p = kit.onWall(w < 0 ? [cross[0], v] : [cross[2], v], w < 0 ? [cross[2], v] : [cross[0], v]);
      kit.bar(p, l / 2 - 1.1, l / 2 + 1.1, 0, 3.1, 0.05, "plain/brown");
    });
    for (const s of [-1, 1]) kit.steps([s < 0 ? r[0] : r[2], v + w * 1.7], [s, 0], { wide: 3, skin: "plank", rails: "cream" });
  }
}));

register("cascade-school", (raw) => raised(raw, 1.9, [0, -16], [[-14.7, -9.8], [14.7, -9.8], [12, 13.3], [-12, 13.3]], (kit) => {
  const each = 4.5, eave = 2 * each + 0.3, trim = "sandstone", slate = "slateroof/slateroof";
  const wall = kit.facade({ on: "brick", paint: "brick", trim, storeys: 2, first: each, window: "schoolpair", every: 4, belts: true, foot: "stone", lit: 0.12 });
  const main = [-12, -9.8, 12, 13.3], bay = [-5.8, -13.7, 5.4, -9.8], sides = [-14.7, -3.6, 14.7, 7.5];
  volume(kit, main, 0, eave, wall, { roof: "hip", rise: 6.6, over: 0.7, skin: slate, trim: "cream", deck: 0.25 });
  volume(kit, sides, 0, eave, { all: { ...wall, every: 0, bays: 0 }, left: { ...wall, every: 0, bays: 3 }, right: { ...wall, every: 0, bays: 3 } }, { roof: "hip", rise: 4.4, over: 0.7, skin: slate, trim: "cream" });
  volume(kit, bay, 0, eave, { all: { ...wall, every: 0, bays: 0 }, front: { ...wall, every: 0, bays: 3, window: "round", ground: "blank", door: 1, attic: 2 }, back: null }, { roof: "gable", rise: 4.6, over: 0.6, ends: [0.5, -4], skin: slate, trim: "cream" });
  kit.gable([bay[0], -9.8, bay[2], -4], eave, 4.6, { along: "v", ends: [0, 0], over: 0.6, skin: slate, trim: "cream" });
  for (const r of [main, bay, sides]) kit.fine(() => kit.cornice(corners(r), eave - 0.5, { high: 0.5, out: 0.4, skin: "brick", style: "corbel", every: 0.6 }));
  kit.fine(() => {
    const a = [bay[0], bay[1]], b = [bay[2], bay[1]], p = kit.onWall(a, b), h = (bay[2] - bay[0]) / 2;
    kit.bar(p, h - 1.3, h + 1.3, 0, 2.7, 0.04, "plain/brown");
    kit.arch(a, b, { at: h, foot: 0, wide: 2.8, high: 3.9, thick: 0.6, out: 0.2, skin: "ashlar/sandstone", sides: 14 });
    kit.letters("CASCADE SCHOOL", [a[0] + 2, a[1]], [b[0] - 2, b[1]], eave - 0.2, 0.6, { ink: "sandstone", out: 0.08 });
  });
  for (const u of [-8, 8]) kit.chimney([u, 4], eave + 2, eave + 8, { wide: 1.3, deep: 0.9, skin: "brick/brick" });
  kit.steps([-0.2, bay[1]], [0, -1], { wide: 3.6, skin: trim, solid: true });
  kit.steps([0, 13.3], [0, 1], { wide: 2.4, skin: trim, solid: true });
}));

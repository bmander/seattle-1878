// Houses on Beacon Hill, at the cove and on Weller Street in the panorama of Theodore Peiser,
// CG and CH, of about 1885, and in BX of 1884.
//
// Measured: walls, eaves, ridges, wings and the windows, doors and chimneys on the sides
// that face the cameras, the south west and the south east. seattle/fits/fit_beacon_panorama.py
// solves the boxes, and docs/research/beacon-panorama.md has the numbers and their errors.
// Guesses: the two sides that nobody photographed, the colours, the bars of the sashes, and
// what a comment calls a guess. Every house stands with its front to the south west, so u
// runs south east and v north east.
import { register } from "./index.js";
import { mansardWindows } from "../houses.js";
import { mass } from "../mass.js";
import { door, opening, sides } from "./church-parts.js";

const box = (l, f, r, b, high, more) => mass({ at: [(l + r) / 2, (f + b) / 2], size: [r - l, b - f], high, skin: "roof/shingle", over: 0.3, ...more });

// masses: the first is the main block. seen and guessed: openings as [mass, side, middle from
// the left end of the wall, sill, width, height, "door"], sides being front, right, back, left.
function house(kit, { masses, seen = [], guessed = [], chimneys = [], porches = [], paint = "white", trim = "white", on = "clapboard", foot = "boards", storeys = 1 }) {
  const facade = kit.facade({ on, paint, trim, bays: 0, storeys, corners: true, foot });
  kit.body(masses, { dress: () => facade, roofs: false });
  // Every roof by itself. "into" runs one on into its neighbour, [side, metres].
  for (const m of masses) {
    const [side, far] = m.into ?? [], to = { l: m.l - (side === "left" ? far : 0), f: m.f - (side === "front" ? far : 0), r: m.r + (side === "right" ? far : 0), b: m.b + (side === "back" ? far : 0) };
    kit.body([{ ...m, ...to, flush: side ?? m.flush }], { dress: () => null });
  }
  const wall = (i, side) => { const m = masses[i]; return sides(m.l, m.f, m.r, m.b)[["front", "right", "back", "left"].indexOf(side)]; };
  for (const [i, side, x, y, w, h, what] of [...seen, ...guessed]) {
    const [a, b] = wall(i, side);
    if (what === "door") door(kit, a, b, { x, y, w, h, light: 0, trim, paint: "brown" });
    else opening(kit, a, b, { x, y, w, h, trim, ring: 0.11, bars: [2, 2] });
  }
  for (const [u, v, z0, z1, wide = 0.55] of chimneys) kit.chimney([u, v], z0, z1, { wide, deep: wide, skin: "brick/darkbrick" });
  for (const [rect, more] of porches) kit.veranda(rect, { trim, skin: "roof/shingle", foot: "posts", ...more });
}
const W = 0.85, H = 1.75;

// The tall gabled house at the right of CG. The cross wing behind has the same ridge height.
register("beacon-gable-house", (kit) => house(kit, {
  masses: [box(-3.41, -6.9, 3.41, 6.9, 5.32, { ridge: "in", rise: 3.35, over: 0.2, storeys: 1 }), box(-7.35, -1.2, -3.41, 6.9, 5.25, { ridge: "across", rise: 3.4, over: 0.2, into: ["right", 3.4] })],
  seen: [[0, "front", 2.5, 4.26, 0.8, 2.0], [0, "right", 5.05, 0.05, 1.05, 2.35, "door"], [0, "right", 7.85, 0.55, 0.8, 1.95]],
  guessed: [[0, "right", 11.3, 0.55, W, 1.9], [0, "back", 3.4, 0.7, W, 1.9], [0, "back", 3.4, 4.2, 0.8, 1.8], [1, "left", 2.4, 0.7, W, 1.9], [1, "left", 5.7, 0.7, W, 1.9], [1, "left", 4.05, 4.2, 0.8, 1.8]],
  chimneys: [[-4.7, 2.85, 8, 9.9], [-0.1, -1.9, 8, 10.3], [0, 2.85, 8, 9.6]],
  // The hood over the door is measured, the platform below it is a guess.
  porches: [[[3.41, -2.75, 4.95, 1.9], { open: { front: true, right: true, back: true }, eave: 2.9, rise: 0.55, steps: "front", posts: 3 }]],
}));

// The roof right below the camera. Its gable looks to the south west. The low wings at the two
// sides are on the map of 1893, and the roof of the left one is at the lower edge of CG.
register("beacon-near-house", (kit) => house(kit, {
  masses: [box(-3.78, -5.44, 3.78, 5.44, 3.84, { ridge: "in", rise: 2.73, over: 0.45 }), box(-5.8, -5.2, -3.78, -1.2, 2.9, { roof: "lean", up: "right", rise: 0.8 }), box(3.78, -5.2, 5.3, -1.2, 2.9, { roof: "lean", up: "left", rise: 0.8 })],
  guessed: [[0, "right", 6.4, 0.8, W, H], [0, "right", 9, 0.8, W, H], [0, "back", 3.8, 0.8, W, H], [0, "back", 3.8, 3.7, 0.75, 1.4], [0, "left", 2, 0.8, W, H], [0, "left", 4.8, 0.8, W, H], [0, "front", 2.2, 0.05, 0.95, 2.1, "door"], [0, "front", 5.2, 0.8, W, H], [2, "right", 2, 0.8, 0.8, 1.5], [1, "left", 2, 0.8, 0.8, 1.5]],
  chimneys: [[-0.6, 0.75, 5.8, 8.15, 0.6]],
}));

// 1124 Norman Street: a gable to the south west before a hip roof whose slope goes on in one plane.
register("norman-hip-house", (kit) => house(kit, {
  masses: [box(-2.44, -3.94, 2.44, -0.4, 3.61, { ridge: "in", rise: 1.49, into: ["back", 1.2] }), box(-6, -3.4, 2.44, 3.94, 3.61, { roof: "hip", rise: 2.45 }), box(-1.2, 3.94, 2.44, 7.4, 2.85, { roof: "lean", up: "front", rise: 0.7 })],
  seen: [[0, "front", 1.55, 1.1, 0.9, 1.75], [0, "front", 3.3, 0, 0.95, 2.05, "door"], [0, "right", 1.7, 1.45, 0.9, 1.95], [1, "right", 5.4, 1.45, 0.9, 1.95], [2, "right", 2.15, 1.2, 0.9, 1.65]],
  guessed: [[1, "left", 2, 1.2, W, H], [1, "left", 5.4, 1.2, W, H], [1, "back", 6.6, 1.2, W, H], [2, "back", 1.8, 0.05, 0.9, 2, "door"]],
  chimneys: [[-2.6, 1.9, 4.6, 7.3]],
}));

// 1125 Plummer Street: a steep gable and a low wing before it.
register("plummer-gable-house", (kit) => house(kit, {
  masses: [box(-2.98, -4.3, 2.98, 4.3, 3.71, { ridge: "in", rise: 3.48 }), box(-2.3, -9.05, 1.15, -4.3, 2.72, { ridge: "in", rise: 1.9, flush: "back" })],
  seen: [[0, "front", 3.55, 3.95, 0.7, 1.75], [0, "front", 5.1, 0.4, 0.7, 1.55], [1, "right", 1.8, 0.5, 0.75, 1.6], [1, "right", 4.3, 0.05, 0.75, 1.9, "door"]],
  guessed: [[0, "back", 3, 0.8, W, H], [0, "back", 3, 3.9, 0.7, 1.5], [0, "left", 2.6, 0.8, W, H], [0, "left", 6, 0.8, W, H]],
  chimneys: [[0, -0.3, 6.4, 8.2, 0.5], [-0.6, -7.1, 4.1, 5.5, 0.45]],
}));

// The two storey house on the road, with a low part toward the road.
register("plummer-double-house", (kit) => house(kit, {
  storeys: 2,
  masses: [box(-3.99, -5.45, 3.99, 5.45, 6.59, { ridge: "across", rise: 2.33, storeys: 2 }), box(3.99, -5.45, 9.1, -1.6, 2.95, { roof: "lean", up: "back", rise: 1.1 })],
  seen: [[0, "front", 6, 3.95, 0.9, 2.2], [0, "front", 6.1, 0.55, 0.85, 1.95], [0, "front", 0.65, 0.65, 0.85, 1.95], [0, "right", 5.2, 4.5, 0.85, 1.55], [0, "right", 7.35, 4.4, 0.85, 1.55], [1, "front", 2.65, 0.55, 0.85, 1.85]],
  guessed: [[0, "front", 0.9, 3.95, 0.9, 2.1], [0, "front", 3.4, 0.05, 0.95, 2.1, "door"], [0, "back", 2, 0.7, W, 1.9], [0, "back", 6, 0.7, W, 1.9], [0, "back", 2, 4, W, 1.9], [0, "back", 6, 4, W, 1.9], [0, "left", 3, 0.7, W, 1.9], [0, "left", 8, 0.7, W, 1.9], [0, "left", 3, 4, W, 1.9], [0, "left", 8, 4, W, 1.9], [1, "right", 1.9, 0.05, 0.9, 2, "door"]],
  chimneys: [[-2.3, -0.3, 8, 9.9, 0.45]],
}));

// 918 Mikado Street in the front of BX, pale, with a porch to the south west and a low wing.
register("mikado-porch-house", (kit) => house(kit, {
  masses: [box(-3.15, -4.35, 3.15, 4.35, 5.58, { ridge: "in", rise: 2.19 }), box(-0.6, 4.35, 3.1, 7.7, 3.1, { roof: "lean", up: "left", rise: 1.0 })],
  seen: [[0, "front", 2.35, 4.3, 0.95, 1.7], [0, "front", 1.6, 0.5, 0.8, 1.95], [0, "front", 4.3, 0.05, 0.95, 2.1, "door"], [0, "right", 5.85, 1.15, 0.85, 1.85], [0, "right", 7.1, 0.85, 0.65, 1.1], [1, "right", 1.45, 1.1, 0.8, 1.7]],
  guessed: [[0, "back", 1.6, 3.9, 0.8, 1.5], [0, "left", 2.4, 0.9, W, H], [0, "left", 6, 0.9, W, H], [1, "back", 1.6, 0.05, 0.9, 2, "door"]],
  porches: [[[-3.15, -6.05, 3.15, -4.35], { eave: 2.65, rise: 0.65, steps: "front", posts: 4, foot: "boards" }]],
  chimneys: [[0, 1.2, 6.9, 8.6, 0.45]],
}));

// 914 Mikado Street beside it, of dark boards. The photograph shows no opening in its walls.
register("mikado-dark-house", (kit) => house(kit, {
  paint: "weathered", trim: "weathered", on: "boards",
  masses: [box(-3, -3.79, 3, 3.79, 5.67, { ridge: "in", rise: 2.28, trim: "weathered" }), box(-2.6, -6.7, 1.6, -3.79, 2.6, { roof: "lean", up: "back", rise: 0.9, trim: "weathered" })],
  guessed: [[0, "right", 2.2, 0.8, 0.8, 1.5], [0, "right", 5.4, 0.05, 0.9, 2, "door"], [0, "front", 3, 3.9, 0.7, 1.4], [0, "left", 3.8, 0.8, 0.8, 1.5], [0, "back", 3, 3.7, 0.7, 1.4]],
}));

// The house with a long front slope at the right of BX.
register("cove-long-roof-house", (kit) => house(kit, {
  masses: [box(-3.72, -2.02, 3.72, 2.02, 3.89, { ridge: "across", rise: 1.41 }), box(-3.72, -6.1, 3.72, -2.02, 3.1, { roof: "lean", up: "back", rise: 0.79 })],
  seen: [[0, "right", 1.55, 1.45, 0.75, 1.7], [1, "right", 2.55, 1.1, 0.7, 1.85]],
  guessed: [[1, "front", 3, 1.0, 0.85, 1.6], [1, "front", 5.6, 0.55, 0.9, 2.1, "door"], [0, "back", 2, 1, 0.8, 1.5], [0, "back", 5.4, 1, 0.8, 1.5]],
}));

// The steep gable at the left edge of CG, over a low part to the south west.
register("beacon-steep-house", (kit) => house(kit, {
  paint: "weathered", on: "boards",
  masses: [box(-3.92, -3.31, 3.92, 3.31, 6.28, { ridge: "across", rise: 4.16 }), box(-3.92, -6.2, 2.6, -3.31, 3, { roof: "lean", up: "back", rise: 1.7 })],
  seen: [[0, "right", 3.25, 6.4, 0.9, 1.4]],
  guessed: [[0, "right", 4.6, 0.9, W, H], [0, "right", 2, 0.9, W, H], [0, "back", 2, 0.9, W, H], [0, "back", 5.6, 0.9, W, H], [1, "front", 1.6, 0.8, W, 1.5], [1, "front", 4.4, 0.05, 0.9, 2, "door"]],
  chimneys: [[1, 0, 9.6, 11.4, 0.5]],
}));

// The long house in the trees below the hill, at the left of CH, with posts under its long eave.
register("beacon-long-house", (kit) => {
  house(kit, {
    masses: [box(-2.27, -6.56, 2.27, 6.56, 4.4, { ridge: "in", rise: 3.24 })],
    seen: [2, 4.4, 6.8, 9.2, 11.4].map((x) => [0, "right", x, 0.9, 0.85, 1.9]),
    guessed: [[0, "front", 2.3, 0.05, 0.9, 2.1, "door"], [0, "left", 3, 0.9, W, H], [0, "left", 9, 0.9, W, H]],
    porches: [[[2.27, -6.56, 3.7, 6.56], { open: { front: true, right: true, back: true }, eave: 2.9, rise: 0.8, posts: 7, steps: "front" }]],
  });
});

// The four equal cottages on the shore at Eighth and Dearborn. Two low roofs step down
// from the gable that faces the hill. Their depth together is from the map of 1893.
register("shore-cottage", (kit, record) => {
  const [w, d] = record.size, r = w / 2, b = d / 2, high = record.wall;
  house(kit, {
    masses: [box(-r, -b, r, b, high, { ridge: "across", rise: record.rise }), box(r, -b, r + 2.4, b, 2.75, { roof: "lean", up: "left", rise: 0.75 }), box(r + 2.4, -b, r + 4.6, b * 0.35, 2.15, { roof: "lean", up: "left", rise: 0.45 })],
    seen: [[0, "front", w * 0.38, 0.9, 0.8, 1.65], [0, "front", w * 0.75, 0.9, 0.8, 1.65], [0, "right", b, high - 0.1, 0.7, 1.15]],
    guessed: [[0, "left", b, 0.05, 0.9, 2.1, "door"], [0, "left", d * 0.2, 0.9, 0.8, 1.65], [0, "left", b, high - 0.1, 0.7, 1.15], [0, "back", w * 0.5, 0.9, 0.8, 1.65], [1, "right", d * 0.8, 0.05, 0.85, 1.95, "door"]],
  });
});

// Academy of the Holy Names at Seventh and Jackson. Its corners come from the map of 1888 and
// fall within 3 pixels of those in CG. Eave, deck and floors are measured there, 0.5 m a pixel.
// The rest of the walls and the entrance are guesses after the kind of the building. Koch draws
// a spire over the entrance. CG has none, so it comes later here.
register("holy-names-academy", (kit) => {
  const wall = 13.3, look = kit.facade({ on: "clapboard", paint: "grey", trim: "white", window: "tall", storeys: 3, first: 3.9, bays: 5, corners: true, foot: "brick", lit: 0.12 });
  const masses = [mass({ at: [0, 0], size: [27, 17.3], high: wall, storeys: 3, first: 3.9, roof: "mansard", rise: 4.3, over: 0.5 }), mass({ at: [-1, 13.5], size: [10.8, 9.8], high: wall, storeys: 3, first: 3.9, roof: "mansard", rise: 4.3, over: 0.5 })];
  // Five windows on the south west wall and two on the wing are counted in CG.
  kit.body(masses, { dress: (s) => ({ ...look, first: 3.9, bays: s.long < 2.4 ? 0 : s.mass === masses[0] && s.side === "right" ? 5 : s.long < 12 && s.side === "right" ? 3 : Math.max(1, Math.round(s.long / 3.4)), ...(s.main ? { ground: "door", door: 4 } : {}) }) });
  for (const m of masses) mansardWindows(kit, m, look, new Set(m === masses[1] ? ["front"] : []));
  for (const at of [[9, 2], [-9, 2], [-1, 12]]) kit.chimney(at, wall + 3.4, wall + 5.6, { wide: 0.9, deep: 0.7 });
  kit.steps([0, -8.7], [0, -1], { wide: 3, skin: "plank", rails: "white" });
  // The tip is at 31.2 in EX, and FG agrees. The spire is some 20 m of it in FG.
  kit.during(1887.5, 1900, () => kit.turret({ at: [0, -8.2], wide: 4.6, sides: 4, high: 20, from: 0, roof: "spire", rise: 20.5, facade: { ...look, bays: 1 }, skin: "slateroof/slateroof", trim: "white" }));
});

// The old church on Weller Street, a plain box with a door in the gable and three windows on
// the side. The scan shows no belfry and no cross.
register("weller-old-church", (kit) => house(kit, {
  masses: [box(-3.2, -4.96, 3.2, 4.96, 4.77, { ridge: "in", rise: 2.79 })],
  seen: [[0, "front", 2.9, 0.1, 1.25, 2.6, "door"], ...[1.8, 4.55, 7.3].map((x) => [0, "right", x, 1.35, 0.85, 2])],
  guessed: [1.8, 4.55, 7.3].map((x) => [0, "left", x, 1.35, 0.85, 2]),
}));

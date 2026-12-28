// The rows of cottages on piles along Grant Street, the sawmill on the spit after its end, and
// the cabins beside the railroad farther south.
//
// Measured in EK of about 1890, EL of about 1898 and EM of 1900: the walls, the roofs and the
// eaves, the doors and windows of the west row to the street and to the south, and those of the
// east row to the hill. seattle/fits/fit_grant_street.py solves the boxes, and
// docs/research/grant-street.md has the numbers. Places and plans are those of the map of 1893.
// Guesses: the sides that no picture shows, and every door and window of the cabins, which no
// picture shows at all. They follow the cottages of the east row.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { door, opening, sides } from "./church-parts.js";
import { onDeck } from "./works-parts.js";

const SIDE = ["front", "right", "back", "left"];
// openings: [side, middle as a share of the wall from its left end, sill, width, height, "door"].
function cottage(kit, record, { paint, trim = paint, over = 0.2, storeys = 1, openings, chimneys = [[0, 0.16]], more = [] }) {
  const [w, d] = record.size, high = record.wall, ridge = w > d * 1.1 ? "across" : "in", box = mass({ size: [w, d], high, rise: record.rise, ridge, over, trim, skin: "roof/shingle" });
  const masses = [box, ...more.map((m) => mass({ skin: "roof/shingle", over: 0.15, trim, ...m }))];
  const look = kit.facade({ on: paint === "weathered" ? "boards" : "clapboard", paint, trim, bays: 0, storeys, corners: true, foot: "boards" });
  onDeck(kit);
  kit.body(masses, { dress: () => look });
  const walls = sides(-w / 2, -d / 2, w / 2, d / 2);
  for (const [side, share, y, wide, tall, what] of openings) {
    const [a, b] = walls[SIDE.indexOf(side)], x = share * Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (what) door(kit, a, b, { x, y: 0.05, w: wide, h: tall, light: 0, trim, paint: "brown" });
    else opening(kit, a, b, { x, y, w: wide, h: tall, trim, ring: 0.1, bars: [2, 2] });
  }
  // A stub of brick or a stove pipe on the ridge, a third of the way from the back.
  for (const [p, q] of chimneys) kit.chimney(ridge === "in" ? [p * w, q * d] : [q * w, p * d], high + record.rise * (1 - 2 * Math.abs(p)) - 0.3, high + record.rise + 0.75, { wide: 0.42, deep: 0.42, skin: "brick/darkbrick" });
}
const window = (side, share, y = 0.75, w = 0.8, h = 1.45) => [side, share, y, w, h];
const entry = (side, share) => [side, share, 0, 0.85, 2.0, "door"];

// The boards along the edge of the deck before the west row, painted white, with the piles under them.
const boards = (kit, record, out = 2.6) => {
  const [w, d] = record.size, v = -d / 2 - out;
  kit.box([-w / 2 - 0.5, v - 0.05, -0.12], [w / 2 + 0.5, v + 0.05, 0.75], "plain/white", { under: true });
};

// The east row looks to the hill with its back. Bare boards in EK and still dark in EL, white in EM.
register("grant-east-cottage", (kit, record) => {
  const openings = [window("back", 0.5), entry("back", 0.17), window("back", 0.8, 0.75, 0.7, 1.2), entry("front", 0.5), window("front", 0.22), window("front", 0.78), window("left", 0.35), window("right", 0.35), window("right", 0.7)];
  kit.during(1850, 1899.3, () => cottage(kit, record, { paint: "weathered", over: 0.12, openings }));
  kit.during(1899.3, 3000, () => cottage(kit, record, { paint: "white", over: 0.12, openings }));
});

// The west row looks to the street. FRONT has what EK shows of each house.
const FRONT = {
  TF0533: [window("front", 0.27), window("front", 0.58), entry("front", 0.88)],
  TF0536: [entry("front", 0.12), window("front", 0.38), window("front", 0.66)],
  TF0563: [window("front", 0.21), window("front", 0.55), entry("front", 0.86), window("left", 0.55), window("left", 0.25)],
  TF0524: [entry("front", 0.7), window("front", 0.32)],
  TF0525: [window("front", 0.3), entry("front", 0.7)],
};
register("grant-west-cottage", (kit, record) => {
  const small = record.size[0] < 5.5, seen = FRONT[record.id] ?? [window("front", 0.34), window("front", 0.66)], left = !seen.some(([side]) => side === "left");
  cottage(kit, record, {
    paint: "white", over: 0.22, chimneys: small ? [[0, 0.2]] : [[0, 0.1]],
    openings: [...seen, ...(left ? [entry("left", 0.44)] : []), window("right", 0.4), window("right", 0.72), window("back", 0.5)],
    more: small ? [{ at: [-record.size[0] / 2 - 1, -2.2], size: [2, 6], high: 2.1, rise: 0.6, roof: "lean", up: "right" }] : [],
  });
  boards(kit, record);
});

// Two storeys, at the middle of the row.
register("grant-tall-house", (kit, record) => {
  cottage(kit, record, {
    paint: "white", storeys: 2, over: 0.25, chimneys: [[0, 0.05]],
    openings: [entry("front", 0.13), window("front", 0.43, 0.8, 0.85, 1.6), window("front", 0.75, 0.8, 0.85, 1.6), window("front", 0.3, 3.6, 0.85, 1.6), window("front", 0.68, 3.6, 0.85, 1.6),
      window("left", 0.56, 0.8, 0.7, 1.6), window("left", 0.21, 0.8, 0.7, 1.6), window("right", 0.3, 0.8, 0.8, 1.6), window("right", 0.7, 0.8, 0.8, 1.6), window("back", 0.3, 3.6, 0.8, 1.5), window("back", 0.7, 3.6, 0.8, 1.5)],
    more: [{ at: [-1.8, record.size[1] / 2 + 1.25], size: [4, 2.5], high: 2.4, rise: 0.8, roof: "lean", up: "front" }],
  });
  boards(kit, record);
});

// A shop with a false front, a wide door and a window on each side.
register("grant-store", (kit, record) => {
  const [w, d] = record.size, top = record.wall + record.rise * 0.92, dark = record.paint ?? "white", trim = "white";
  cottage(kit, record, {
    paint: dark, trim, over: 0.12, chimneys: [[0, 0.25]],
    openings: [["left", 0.35, 0.8, 0.8, 1.4], ["right", 0.6, 0.8, 0.8, 1.4]],
  });
  const a = [-w / 2 - 0.12, -d / 2 - 0.12], b = [w / 2 + 0.12, -d / 2 - 0.12];
  kit.box([a[0], a[1], -0.12], [b[0], -d / 2 - 0.01, top], (dark === "weathered" ? "boards/" : "clapboard/") + dark);
  kit.box([a[0] - 0.12, a[1] - 0.22, top - 0.12], [b[0] + 0.12, a[1] + 0.14, top + 0.14], "plain/" + (dark === "weathered" ? dark : trim), { under: true });
  const l = b[0] - a[0];
  opening(kit, a, b, { x: l * 0.2, y: 0.7, w: l * 0.2, h: 1.8, trim, ring: 0.1, bars: [2, 2], lit: 0.5 });
  opening(kit, a, b, { x: l * 0.82, y: 0.7, w: l * 0.2, h: 1.8, trim, ring: 0.1, bars: [2, 2], lit: 0.5 });
  door(kit, a, b, { x: l * 0.5, y: 0.05, w: 1.35, h: 2.2, light: 0.35, trim, paint: "brown" });
});

// The dark low house at the south end of the row in EL and EM.
register("grant-low-house", (kit, record) => {
  const [w, d] = record.size, look = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, storeys: 1, corners: true, foot: "boards" });
  onDeck(kit);
  kit.body([mass({ size: [w, d], high: record.wall, rise: record.rise, roof: "hip", over: 0.35, trim: "weathered", skin: "roof/shingle" })], { dress: () => look });
  const [front, right, , left] = sides(-w / 2, -d / 2, w / 2, d / 2);
  door(kit, ...front, { x: w * 0.72, y: 0.05, w: 0.85, h: 2, light: 0, trim: "white", paint: "brown" });
  opening(kit, ...front, { x: w * 0.3, y: 0.8, w: 0.8, h: 1.3, trim: "white", ring: 0.1, bars: [2, 2] });
  for (const wall of [right, left]) opening(kit, ...wall, { x: d * 0.5, y: 0.8, w: 0.8, h: 1.3, trim: "weathered", ring: 0.1, bars: [2, 2] });
});

// What EL and EM show of the sawmill: the long roof on its posts, boards on the upper half of
// the south wall toward the water, a lower roof behind, and planks fallen from it.
register("grant-mill-ruin", (kit, record) => {
  const [w, d] = record.size, l = -w / 2, r = w / 2, f = -d / 2, m = 8, b = d / 2, old = "timber/weathered", rough = "boards/weathered";
  const bay = (v0, v1, high, rise) => {
    kit.gable([l, v0, r, v1], high, rise, { along: "v", over: 0.3, trim: "weathered", skin: "roof/shingle" });
    const n = Math.round((v1 - v0) / 3.6);
    for (const u of [l + 0.15, r - 0.15]) {
      for (let i = 0; i <= n; i++) kit.post([u, v0 + 0.15 + ((v1 - v0 - 0.3) * i) / n], -0.1, high, 0.26, old);
      kit.beam([u, v0, high - 0.15], [u, v1, high - 0.15], 0.24, 0.28, old);
    }
    kit.fine(() => { for (let i = 0; i <= n; i++) { const v = v0 + 0.15 + ((v1 - v0 - 0.3) * i) / n; kit.beam([l, v, high - 0.15], [r, v, high - 0.15], 0.2, 0.24, old); } });
  };
  bay(f, m, 6.2, 3.7);
  bay(m, b, 3.2, 2.9);
  // The floor of the saws, and the boards that are left above it.
  kit.box([l + 0.2, f + 0.2, 3.0], [r - 0.2, m - 9, 3.15], rough, { under: true });
  kit.box([r - 0.06, f, 3.1], [r + 0.04, m - 9, 6.1], rough);
  kit.box([l, f - 0.04, 3.1], [r, f + 0.06, 6.1], rough);
  for (const v of [f + 3, f + 6.5]) kit.box([r + 0.04, v, 4.1], [r + 0.06, v + 0.9, 5.3], "plain/black");
  kit.box([l - 0.04, f + 5, -0.1], [l + 0.06, m, 4.4], rough);
  for (let i = 0; i < 9; i++) {
    const u = r + kit.between(0.3, 2.8), v = kit.between(m - 8, b), z = kit.between(1.2, 2.8);
    kit.beam([u, v, 0.05], [r - 0.2, v + kit.between(-1.5, 1.5), z], 0.28, 0.06, "plain/weathered");
  }
});

// The cabins between the railroad and the street. The map of 1893 has their plan and nothing else.
register("railroad-cabin", (kit, record) => {
  const [w, d] = record.size, wide = w >= 4, more = (record.wings ?? []).map(([u, v, ww, wd, , roof]) => ({ at: [u, v], size: [ww, wd], high: 2.2, rise: roof === "lean" ? 0.7 : Math.min(ww, wd) * 0.28, roof, up: u < -w / 2 ? "right" : u > w / 2 ? "left" : v > 0 ? "front" : "back" }));
  const paint = ["weathered", "weathered", "white"][Math.floor(kit.rand() * 3)];
  cottage(kit, record, {
    paint, over: 0.2, chimneys: [[0, 0.18]], more,
    openings: [entry("front", wide ? 0.74 : 0.5), ...(wide ? [window("front", 0.3, 0.8, 0.75, 1.3)] : []), ...(d > 6 ? [window("right", 0.7, 0.8, 0.75, 1.3), window("left", 0.3, 0.8, 0.75, 1.3)] : []), window("back", 0.5, 0.8, 0.7, 1.2)],
  });
});

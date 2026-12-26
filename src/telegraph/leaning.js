import { carMaterial } from "../engines/carModel.js";
import { randomSeries } from "../evening.js";
import { house, HOUSE } from "../exchange/exchangePlan.js";
import { outside } from "../exchange/exchangeFloors.js";
import { holds } from "../machinery/floors.js";
import { shop } from "../machinery/workshop.js";
const { abs, asin, atan2, cos, floor, hypot, max, min, PI, sin } = Math;
// Where a bicycle leans at the southwest corner of Second and Cherry, whatever stands there: a fir
// of the forest, the fence of the lot, the house of the telegraph, what the fire left of it, and
// the Bailey Block. Every one of them is to the west of the bicycle, which faces north.
//
// x is the face against which it leans, y the place of its grip, and until the year in which the
// thing goes. out is how far from the face the wheels stand at the least. The fir is in
// data/first/ground.json, the fence in the bake of 1878, and the houses are LB0038 and LB0002 of
// the later town. test/check-bicycles.mjs asks them all.
const [WALL] = outside(house.s[1], 0);
export const FIR = { at: [-231.72, -517.7], until: 1866.98 };
export const leaning = [
  { id: "fir", x: -231.22, y: FIR.at[1], until: FIR.until },
  { id: "fence", x: -231.81, y: -517.7, until: HOUSE[0] },
  { id: "house", x: WALL, y: -517.68, until: HOUSE[1] },
  // Second Street is raised and widened over the burnt lot, and the wreck lies behind its new walk.
  { id: "ruin", x: WALL, y: -517.68, until: 1890.19 },
  { id: "ruin", x: -233.08, y: -517.68, until: 1890.9 },
  { id: "block", x: -233.68, y: -516.3, out: 0.7, until: Infinity },
];
export const leansOn = (year) => leaning.find((q) => year < q.until);
// The place of the rear wheel, the way it faces, and how far it leans to the left.
export function rack(year, kind) {
  const { x, y, out = 0 } = leansOn(year), [s, h, l] = kind.rest, off = max(out, h * sin(kind.leans) + l * cos(kind.leans));
  return { at: [x + off, y - s], yaw: PI / 2, tilt: asin(off / hypot(h, l)) - atan2(l, h) };
}

// What the fire of 1889 left of the house: the stump of a chimney, the charred posts of its east
// wall with a piece of the boards, and bricks and ends of beams. No picture shows this corner
// so closely, and all of it is ours. s runs north from the bar of the bicycle, l to the west of
// the face against which it leans, and z up from the ground.
export const RUIN = { s: [-1.5, 1.35], l: [0, 0.62] };
export function ruinModel(scene) {
  const b = shop(), random = randomSeries(1889);
  // Courses of brick, broken off as steps, so that the bar has something behind it.
  const course = 0.075, long = 0.215, top = (s) => (s > 0.24 ? 0.62 - 0.9 * (s - 0.24) : s > -0.3 ? 1.32 + 0.35 * s : 0.95 + 0.85 * (s + 0.3)) + 0.06 * sin(13 * s);
  for (let k = 0; k * course < 1.35; k++) for (let i = -4; i < 4; i++) for (let j = 0; j < 3; j++) {
    const s = (i + (k % 2 ? 0.5 : 0)) * long, z = k * course, l = j * 0.112;
    if (z + course > top(s + long / 2) - 0.05 * j - 0.04 * random()) continue;
    b.shade = 0.55 + 0.75 * random();
    b.block(random() < 0.16 ? "char" : "brick", [s + 0.005, s + long - 0.005], [l + 0.004 * random(), l + 0.107], [z - (k ? 0 : 0.25), z + course - 0.009], 0.005);
  }
  b.shade = 1;
  // The mortar behind the joints.
  for (let i = -4; i < 4; i++) { const s = i * long, high = floor((min(top(s + 0.02), top(s + long)) - 0.12) / course) * course; if (high > 0.05) b.box("mortar", [s + 0.012, s + long + 0.012], [0.012, 0.32], [-0.2, high]); }
  const post = (s, l, high, wide, lean) => { b.rod("char", [s, l, -0.3], [s + lean, l + lean * 0.4, high * 0.8], wide, wide * 0.92, 4).rod("char", [s + lean, l + lean * 0.4, high * 0.8], [s + lean * 1.3, l + lean * 0.5, high], wide * 0.92, wide * 0.25, 4); };
  post(-1.32, 0.14, 1.75, 0.075, 0.05);
  post(1.16, 0.16, 1.2, 0.075, -0.06);
  post(-0.98, 0.4, 0.7, 0.06, 0.04);
  // Two boards that hang on between the posts, and the sill.
  b.box("char", [-1.5, -0.86], [0.02, 0.05], [0.1, 0.29]).box("char", [-1.42, -0.98], [0.02, 0.05], [0.31, 0.5]);
  b.box("char", [-1.5, -0.88], [0.06, 0.26], [-0.12, 0.09]).box("char", [0.86, 1.35], [0.06, 0.26], [-0.12, 0.08]);
  b.rod("char", [0.5, 0.56, 0.05], [1.3, 0.34, 0.62], 0.06, 0.045, 4);
  for (let i = 0; i < 46; i++) {
    const a = random() * PI, far = random() ** 0.6;
    b.lump(random() < 0.62 ? "brick" : random() < 0.6 ? "char" : "ashes", [-0.05 + 1.35 * far * cos(a), 0.3 + 0.34 * sin(a) * far, 0.025 + 0.05 * random()], 0.05 + 0.05 * random(), random);
  }
  // What stood in the cellar, where the ground behind a walk is lower.
  b.box("brick", [-1.5, 1.35], [0.01, 0.62], [-1.1, -0.02]);
  const mesh = b.mesh(carMaterial(), "Ruin");
  // To the north, with the west to the left of it.
  mesh.rotation.y = PI / 2;
  mesh.visible = false; // until it has its place
  scene.add(mesh);
  return {
    mesh,
    // At its face, on the ground of the date. Tells whether that has moved it.
    put({ x, y }, z) {
      const { position: p } = mesh;
      if (p.x === x && p.z === -y && abs(p.y - z) < 0.005) return false;
      p.set(x, z, -y);
      mesh.updateMatrixWorld(true);
      return true;
    },
  };
}
// Whether something fills the ground at a place, so that nobody walks through it.
export function inRuin(year, x, y) {
  const at = leansOn(year), s = y - at.y, l = at.x - x;
  return at.id === "ruin" && holds([...RUIN.s, ...RUIN.l], s, l, 0.12);
}

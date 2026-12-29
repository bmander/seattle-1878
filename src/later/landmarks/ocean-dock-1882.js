// The wharves south of Yesler's in the late summer of 1882, from photograph CA: four sheds of
// boards on end at the outer end of the old wharf. The camera is that of
// seattle/fits/fit_ocean_dock_1882.py. Sides that CA does not show are blank here.
//
// u runs east along the wharf, v north, away from the camera.
import { register } from "./index.js";
import { corners } from "../build.js";
import { onDeck, slider } from "./works-parts.js";

// Heads of piles stand still, and their feet stay at the water at every tide. The water near the eye is clear, and
// one would see a pile go on below it.
const SEA = -54.65;
export const wading = (kit, draw) => kit.afloat(draw, (z) => (z < SEA + 0.15 - kit.oz ? 1 : 0));

const old = (kit) => kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, foot: "boards", corners: false, lit: 0 });

register("cps-shed-1882", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, high = record.wall, rise = record.rise, p = corners([-w / 2, -d / 2, w / 2, d / 2]), hipped = record.roof === "hip", rect = [p[0][0], p[0][1], p[2][0], p[2][1]];
  p.forEach((a, i) => kit.wall(a, p[(i + 1) % 4], high, old(kit), hipped || i % 2 === 0 ? {} : { gable: rise }));
  if (hipped) kit.hip(rect, high, rise, { over: 0.45, skin: "roof/shingle", trim: "weathered" });
  else kit.gable(rect, high, rise, { along: "u", over: 0.3, ends: [0.35, 0.35], skin: "roof/shingle", trim: "weathered", deep: 0.16 });
  // The west gable of the shed nearest to the water has its door by the south corner.
  if (record.id === "VR0009") slider(kit, p[3], p[0], d * 0.66, { wide: 2.4, high: 2.2, skin: "weathered", trim: "weathered" });
  // A low dark lean-to stands against the east end of the one beside it.
  if (record.id === "VR0010") {
    const u = w / 2, [a, b, c, e] = corners([u, -d / 2 + 0.4, u + 4.5, -d / 2 + 4.6]);
    kit.wall(a, b, 2.1, old(kit));
    kit.wall(b, c, 2.1, old(kit));
    kit.wall(c, e, 2.1, old(kit));
    kit.plane([[u, -d / 2 + 0.1, 2.75], [u + 4.8, -d / 2 + 0.1, 2.12], [u + 4.8, -d / 2 + 4.9, 2.12], [u, -d / 2 + 4.9, 2.75]], "roof/shingle");
  }
});

// A pile driver on skids: two leads with the hammer between them, a ladder-backed frame behind
// and a stay to one side. (u, v) is the foot of the leads, back the way that the frame leans from.
function driver(kit, [u, v], from, tall, { back = [-1, 0], cabin = false } = {}) {
  const [x, y] = back, at = (a, b) => [u + x * a - y * b, v + y * a + x * b], ash = "timber/weathered", reach = tall * 0.17;
  for (const b of [-0.42, 0.42]) {
    kit.beam([...at(0, b), from], [...at(0, b * 0.8), from + tall], 0.3, 0.3, ash);
    kit.beam([...at(reach, b * 3), from], [...at(0.35, b * 0.9), from + tall - 0.5], 0.24, 0.24, ash);
  }
  kit.beam([...at(0.3, -tall * 0.15), from], [...at(0, -0.4), from + tall - 0.6], 0.2, 0.2, ash);
  kit.beam([...at(-0.6, 0.6), from + 0.1], [...at(reach + 1.6, 1.4), from + 0.1], 0.34, 0.3, ash);
  kit.beam([...at(-0.6, -0.6), from + 0.1], [...at(reach + 1.6, -1.4), from + 0.1], 0.34, 0.3, ash);
  kit.box([u - 0.55, v - 0.55, from + tall], [u + 0.55, v + 0.55, from + tall + 0.35], ash);
  kit.fine(() => {
    for (let z = 0.7; z < tall - 1; z += 0.62) {
      const k = z / tall, a = reach * (1 - k) + 0.35 * k, b = 1.26 * (1 - k) + 0.38 * k;
      kit.beam([...at(a, -b), from + z], [...at(a, b), from + z], 0.07, 0.1, ash);
    }
    for (const k of [0.25, 0.5, 0.75]) for (const s of [-1, 1]) kit.beam([...at(0, 0.4 * s), from + tall * k], [...at(reach * (1 - k) + 0.35 * k, s * (1.26 * (1 - k) + 0.38 * k)), from + tall * k], 0.12, 0.16, ash);
    kit.box([u - 0.3, v - 0.3, from + tall * 0.3], [u + 0.3, v + 0.3, from + tall * 0.3 + 1.1], "plain/iron");
    kit.beam([u, v, from + tall * 0.3 + 1.1], [u, v, from + tall], 0.05, 0.05, "plain/black");
  });
  if (cabin) kit.box([u + 0.8, v - 1.6, from], [u + 3.2, v + 0.4, from + 2.1], "boards/canvas");
}

// The City Dock while it was built, VR0013. Every place is read in CA on the plane of the planks.
// The planks run along the dock. On its west and east side the joists still lie open, and rows of
// beams run on over the water.
const WEST = -14.2, PLANK_W = -10.2, PLANK_E = 8, NORTH = 32;
const PILES_W = [30.6, 27.7, 25.3, 21.6, 18.2, 14.7, 11, 8, 5, 1.8, -2.7, -6.4, -9.5, -13.1, -16.2, -19.2, -22.2, -25.3, -28.5, -31.6];
const FENDERS = [28.7, 20.2, 3.2, -8.8, -22.3];
register("cps-works-1882", (kit) => {
  onDeck(kit, 0);
  // The planks: a floor from afar, and board by board from near.
  const floor = [[PLANK_W, NORTH, PLANK_E, -34], [PLANK_E, -21, 47, -34]];
  for (const [u0, v1, u1, v0] of floor) kit.box([u0, v0, -0.12], [u1, v1, -0.02], "deck/weathered");
  kit.fine(() => {
    for (const [u0, v1, u1, v0] of floor) for (let u = u0; u < u1 - 0.1; u += 0.36) {
      let v = v0 - 0.5 * kit.rand();
      while (v < v1 - 0.5) {
        const e = Math.min(v1 + 0.3 * kit.rand(), v + (v === v0 ? 6 : 9) + 11 * kit.rand());
        kit.box([u + 0.01, v, -0.05], [u + 0.345, e - 0.02, 0.01 + 0.02 * kit.rand()], "timber/" + kit.pick(["weathered", "weathered", "canvas", "pile"]));
        v = e;
      }
    }
  });
  const pale = "timber/canvas", grey = "timber/weathered";
  const beam = (p, q, z = -0.2, wide = 0.3, skin = grey) => kit.beam([...p, z], [...q, z], wide, 0.36, skin);
  // Piles belong to the fine parts: the shell is drawn before the water, which would not cover them.
  const pile = ([u, v], top = -0.35, r = 0.17, skin = pale) => kit.fine(() => wading(kit, () => kit.beam([u + 0.1 * (kit.rand() - 0.5), v, SEA - kit.oz], [u, v, top], 2 * r, 2 * r, skin)));
  // The west side: a cap on its piles, joists from the cap to the planks, five tall fenders.
  beam([WEST, NORTH - 0.6], [WEST, -34], -0.52, 0.34, pale);
  for (const v of PILES_W) pile([WEST, v]);
  for (let u = PLANK_W; u < 47; u += 3.4) pile([u, -33.6]);
  for (const v of FENDERS) pile([WEST + 1.3, v], 1.15 + 0.6 * kit.rand(), 0.21);
  kit.fine(() => {
    for (let v = NORTH - 1; v > -33.5; v -= 0.92) {
      const j = 0.12 * (kit.rand() - 0.5);
      beam([WEST - 0.25, v + j], [PLANK_W + 0.2, v + j * 2], -0.18, 0.13, kit.chance(0.4) ? pale : grey);
    }
    // The east side: joists of uneven length on two caps.
    for (let v = 30; v > -9; v -= 0.92) {
      const out = v > 12 ? 14.6 : v > 0 ? 12 + 4 * kit.rand() : 16.6 + kit.rand();
      beam([PLANK_E - 0.2, v], [out, v + 0.1 * (kit.rand() - 0.5)], -0.18, 0.13, kit.chance(0.4) ? pale : grey);
    }
    // Loose planks where the floor is being laid, and ends of boards over the whole of it.
    for (let i = 0; i < 16; i++) {
      const u = 11 + 0.42 * i, v = -13.5 - 0.5 * kit.rand();
      kit.beam([u, v, 0.06], [u - 0.6 + 0.5 * kit.rand(), v - 6 - 2 * kit.rand(), 0.06], 0.26, 0.07, "timber/canvas");
    }
    for (let i = 0; i < 70; i++) {
      const u = PLANK_W + 0.6 + 17 * kit.rand(), v = -33 + 63 * kit.rand(), l = 0.3 + (kit.chance(0.2) ? 2.6 : 0.6) * kit.rand(), a = kit.chance(0.7) ? 0.2 : 1.4;
      kit.beam([u, v, 0.05], [u + l * Math.cos(a), v + l * Math.sin(a), 0.05], 0.2, 0.07, kit.chance(0.5) ? pale : "timber/pile");
    }
  });
  for (const u of [12, 16]) beam([u, 30], [u, -9.5], -0.52, 0.3);
  for (let v = 29; v > -10; v -= 4.8) for (const u of [12, 16]) pile([u, v]);
  // Beams on piles to the north-east, where the floor goes on later.
  for (const [p, q] of [[[9, 15], [50.8, 6.5]], [[15.6, 19.4], [50.3, 15.4]], [[12.5, 3.9], [40, 6.9]]]) {
    beam(p, q, -0.2, 0.34, pale);
    for (let k = 0.18; k <= 1; k += 0.102) pile([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], -0.4, 0.15);
  }
  kit.fine(() => { for (let u = 20; u < 50; u += 4.3) { const k = (u - 9) / 41.8; beam([u, 15 - 8.5 * k - 0.5], [u, 19.8 - 4.4 * k + 1.5], -0.55, 0.26); } });
  // The east wing: three beams with cross pieces beyond the last planks.
  for (const [v, a, b] of [[-12.2, 8, 47], [-16, 20, 47], [-19.6, 20, 47]]) {
    beam([a, v], [b, v], -0.16, 0.34, grey);
    for (let u = a + 2; u < b; u += 4.5) pile([u, v], -0.5);
  }
  for (let u = 20; u < 47; u += 3.1) beam([u, -12], [u, -21.5], -0.46, 0.32, pale);
  // The platform of piles at the head of the basin, its caps in rows and planks thrown across.
  for (let u = 65; u < 103; u += 3.4) {
    const v0 = u < 73 ? 28.5 - 1.7 * (u - 65) : 14.6 + 0.27 * (u - 73), v1 = 31.4 - 0.1 * (u - 65);
    if (v1 - v0 < 1.5) continue;
    beam([u, v0], [u, v1], -0.4, 0.34);
    for (let v = v0 + 0.3; v < v1; v += 3.6) pile([u, v], -0.55);
  }
  kit.fine(() => {
    for (let i = 0; i < 34; i++) {
      const u = 72 + 24 * kit.rand(), v = 17 + 13 * kit.rand();
      kit.beam([u, v, 0.02], [u + 5 * (kit.rand() - 0.2), v + 3 * (kit.rand() - 0.5), 0.05], 0.28, 0.09, kit.chance(0.5) ? pale : grey);
    }
  });
  // Two rows of piles north of it.
  for (let i = 0; i < 9; i++) for (const s of [0, 3.2]) pile([77 + s + i * 0.55, 67 - i * 2.4], -0.2 + 0.5 * kit.rand());
  // A box of boards on the joists, and the three pile drivers.
  kit.box([16.8, -6.6, -0.3], [19.2, -5.2, 1], "boards/weathered");
  driver(kit, [17.8, -12.2], 0, 14.7, { back: [-1, 0] });
  driver(kit, [79.3, 27.1], 0, 11.4, { back: [-0.8, 0.6] });
  driver(kit, [91.3, 123.1], -0.95, 12.9, { back: [-0.8, -0.6], cabin: true });
  driver(kit, [95.1, 165.8], -0.95, 15, { back: [-0.6, 0.8] });
});

// The ruins of Front Street between Yesler Avenue and Columbia Street in June 1889, and what
// stood there among them in July. Measured in photographs HK (from the roof of a house on
// Second Avenue), HL (the backs, from Yesler Avenue) and CV.
// docs/research/after-the-fire-ruins.md tells how. All numbers are places of the scene.
import { register } from "./index.js";
import { along, span } from "./burnt-parts.js";
import { broken } from "./ruin.js";
import { bricks, patch, rough, site } from "./after-the-fire-ruins.js";

const FRONT = -328.5, REAR = -355.9;
const DARK = "brick/brown", RED = "brick/brick", PALE = "brick/pinkbrick", SOOT = "brick/darkbrick";
const dusty = ["plain/pinkbrick", "plain/cream", "plain/sandstone", "plain/tan", "plain/weathered", "plain/brick"];

// A wall along a street or across it. axis "x" is a wall with one x that runs from y = c0 to c1, axis
// "y" one with one y. The order of c0 and c1 says which side is the face: north to the right of
// the way for x, so [south, north] looks east. top is [[c, z], …] and an opening is
// [from, to, sill, spring, arch], all in the numbers of the scene.
function wall(kit, { at, up }, axis, fixed, [c0, c1], top, holes = [], { hoods, sills, stringers = [], ...options } = {}) {
  const place = (c) => (axis === "x" ? at(fixed, c) : at(c, fixed)), a = place(c0), b = place(c1), way = Math.sign(c1 - c0), s = (c) => (c - c0) * way;
  const cut = holes.map(([l, r, z0, z1, arch]) => ({ x: (s(l) + s(r)) / 2, w: Math.abs(r - l), z0: up(z0), z1: up(z1), arch }));
  const line = (way > 0 ? top : top.slice().reverse()).map(([c, z]) => [s(c), up(z)]);
  broken(kit, a, b, line, cut, { thick: 0.42, foot: up(-53.4), rough: 0.12, step: 1.4, ...options });
  const p = kit.onWall(a, b);
  kit.fine(() => {
    for (const h of cut) {
      if (hoods && h.arch) {
        const n = h.arch === "low" ? 6 : 10, r = h.w / 2, k = h.arch === "low" ? 0.35 : 1, z = (x) => h.z1 + k * Math.sqrt(Math.max(0, r * r - x * x));
        for (let i = 0; i < n; i++) {
          const x0 = -r + (2 * r * i) / n, x1 = x0 + (2 * r) / n, f = (r + 0.26) / r;
          kit.quad(p(h.x + x0, z(x0), 0.06), p(h.x + x1, z(x1), 0.06), p(h.x + x1 * f, z(x1) + 0.26, 0.06), p(h.x + x0 * f, z(x0) + 0.26, 0.06), hoods);
        }
      }
      if (sills) kit.bar(p, h.x - h.w / 2 - 0.12, h.x + h.w / 2 + 0.12, h.z0 - 0.16, h.z0, 0.1, sills);
    }
    for (const [l, r, z0, z1, out, skin] of stringers) kit.bar(p, Math.min(s(l), s(r)), Math.max(s(l), s(r)), up(z0), up(z1), out, skin);
  });
  return { p, s, a, b };
}
const windows = (list, z0, z1, arch = "low") => list.map(([l, r]) => [l, r, z0, z1, arch]);
const flue = (kit, { at, up }, x, y, z0, z1, wide = 0.75, deep = 0.55) => {
  const [u, v] = at(x, y);
  kit.box([u - wide / 2, v - deep / 2, up(z0)], [u + wide / 2, v + deep / 2, up(z1)], SOOT);
  kit.fine(() => kit.box([u - wide / 2 - 0.07, v - deep / 2 - 0.07, up(z1 - 0.28)], [u + wide / 2 + 0.07, v + deep / 2 + 0.07, up(z1 - 0.1)], SOOT, { under: true }));
};
// Brick and burnt wood on the floor of a cellar, higher along the street.
const debris = (kit, f, [x0, x1], [y0, y1], low, high, n = 260) => {
  const top = (x, y) => low + (high - low) * Math.max(0, (x - x0) / (x1 - x0)) ** 2 + 0.22 * Math.sin(x * 1.3 + y * 0.8) + 0.17 * Math.sin(y * 1.9 - x * 0.6);
  rough(kit, (s, t) => f.at(s, t), [x0, x1], [y0, y1], (s, t) => f.up(top(s, t)), "tarroof/sandstone", 2);
  bricks(kit, n, () => f.at(kit.between(x0, x1), kit.between(y0, y1)), (u, v) => { const [x, y] = kit.world(u, v); return f.up(top(x, y)); }, { skins: dusty, size: 1.7 });
  kit.fine(() => {
    for (let i = 0; i < n / 14; i++) {
      const x = kit.between(x0 + 1, x1 - 1), y = kit.between(y0 + 1, y1 - 1), t = kit.rand() * 6.3, l = kit.between(0.5, 1.8), h = f.up(top(x, y));
      kit.beam([...f.at(x - l * Math.cos(t), y - l * Math.sin(t)), h + 0.1], [...f.at(x + l * Math.cos(t), y + l * Math.sin(t)), h + kit.between(0.1, 0.9)], 0.16, 0.18, kit.pick(["plain/tar", "timber/pile", "plain/iron"]));
    }
  });
};

const ROW = {
  // 613 to 623 Front Street. Of the stores 613 to 619 only the ground floor of the front stood.
  LK0034(kit, f) {
    wall(kit, f, "x", FRONT, [-555, -544.4], [[-555, -45.4], [-551, -44.9], [-547, -44.1], [-544.4, -43.9]], [[-546, -544.8, -48.6, -44.4]], { skin: DARK, rough: 0.3, step: 0.7 });
    wall(kit, f, "x", FRONT, [-544.4, -537.2], [[-544.4, -43.85], [-542, -44], [-539.5, -44.1], [-537.2, -43.3]], [[-541.9, -540.45, -48.6, -45.5], [-539.4, -538.3, -48.5, -45.4]], { skin: DARK, rough: 0.3, step: 0.7 });
    // The rest was iron: a girder with bricks left on it, on thin columns.
    const g = (y, z) => [...f.at(FRONT + 0.2, y), f.up(z)];
    kit.beam(g(-537.2, -43.55), g(-523.3, -43.15), 0.4, 0.55, "plain/iron");
    wall(kit, f, "x", FRONT, [-537.2, -523.3], [[-537.2, -43], [-534, -42.75], [-530, -42.95], [-527, -42.6], [-523.3, -42.9]], [], { skin: SOOT, foot: f.up(-43.35), rough: 0.4, step: 0.6 });
    for (const y of [-536.9, -535, -533.1, -531.2, -529.2, -527.2, -525.2]) kit.cylinder(f.at(FRONT + 0.2, y), f.up(-50), f.up(-43.7), 0.11, 0.1, { sides: 8, skin: "plain/iron" });
    // The south wall of 623 with two flues, and a splinter of its cornice.
    wall(kit, f, "y", -523.3, [REAR, FRONT], [[REAR, -37.2], [-353, -35.2], [-351, -34], [-345.5, -33.3], [-344, -35.6], [-341.6, -36.6], [FRONT, -36.5]], [], { skin: PALE, inside: SOOT, step: 1 });
    flue(kit, f, -331.7, -523.1, -36.7, -36, 0.9); flue(kit, f, -333.6, -523.1, -36.7, -36, 0.95);
    kit.box([...f.at(FRONT - 0.35, -523.75), f.up(-39.1)], [...f.at(FRONT + 0.12, -523), f.up(-36.6)], "plain/cream");
    kit.beam([...f.at(FRONT, -523.3), f.up(-36.7)], [...f.at(FRONT + 0.1, -523.5), f.up(-34.9)], 0.42, 0.4, "plain/white");
    // Its north wall, and the pier at the street.
    wall(kit, f, "y", -512.8, [REAR, FRONT], [[REAR, -36.45], [FRONT, -36.35]], [], { skin: PALE, inside: DARK });
    for (const [x, w, z] of [[-328.9, 0.95, -35.85], [-332.6, 1.3, -35.85], [-334.9, 1.6, -35.85], [-339.3, 0.85, -35.95]]) flue(kit, f, x, -512.8, -36.6, z, w);
    // The back wall on the alley. HL shows it with its windows.
    wall(kit, f, "x", REAR, [-512.8, -523.3], [[-523.3, -36.5], [-512.8, -36.46]], [...windows([[-514.7, -513.5], [-516.5, -515.35]], -41.8, -38.95), ...windows([[-514.75, -513.45], [-516.6, -515.3]], -47.15, -44.3), ...windows([[-515.35, -513.5], [-517, -515.5]], -50.6, -48.7), ...windows([[-520.2, -519]], -41.8, -38.95), ...windows([[-520.2, -519]], -47.15, -44.3)], { skin: PALE, inside: SOOT, hoods: "plain/pinkbrick", sills: "plain/sandstone", rough: 0 });
    debris(kit, f, [REAR + 0.5, FRONT - 0.3], [-523, -513], -52.6, -49.6);
    debris(kit, f, [REAR + 6, FRONT - 0.3], [-543, -523.6], -52.8, -49.3, 420);
  },
  // 625, 627 and the Safe Deposit Building, whose fronts stood to the top.
  LK0031(kit, f) {
    const trim = "plain/weathered", iron = "plain/iron";
    // 625, two storeys. The parapet broke off behind the cornice.
    wall(kit, f, "x", FRONT, [-512.8, -503.9], [[-512.8, -37.6], [-511.4, -37.9], [-509, -38.1], [-507, -37.5], [-505.4, -38.1], [-503.9, -38]], [...windows([[-512, -510.8], [-509.45, -508.15], [-507.95, -506.75], [-505.5, -504.35]], -42.1, -39.75), [-512.2, -508.7, -48.8, -43.65], [-508, -504.3, -48.8, -43.5]], { skin: DARK, hoods: trim, sills: trim, rough: 0.2, stringers: [[-512.8, -503.9, -38.85, -38.55, 0.18, trim], [-512.8, -503.9, -43.3, -43, 0.16, trim], [-508.7, -508, -48.9, -43.6, 0.1, iron]] });
    wall(kit, f, "x", REAR, [-503.9, -512.8], [[-512.8, -36.46], [-503.9, -36.4]], [...windows([[-506.3, -505.05], [-507.98, -507.05], [-509.05, -508.2], [-511.1, -509.85]], -41.7, -38.65), ...windows([[-506.3, -505.05], [-511.15, -509.85]], -47.2, -44.3), [-509, -507.2, -48.05, -44.35, "low"], ...windows([[-506.6, -505.1], [-509, -507.3], [-511.2, -509.9]], -50.8, -48.7)], { skin: PALE, inside: SOOT, hoods: "plain/pinkbrick", sills: "plain/sandstone", rough: 0 });
    // The wall between 625 and 627 stood to its full height at the back and broke off toward the street.
    wall(kit, f, "y", -503.9, [REAR, FRONT], [[REAR, -31.81], [-354.1, -33.4], [-352.3, -34.9], [-351, -34.25], [-346, -36.1], [-336, -36.6], [-331, -35.5], [-329.4, -32], [FRONT, -31.1]], [], { skin: PALE, inside: SOOT, step: 0.8 });
    // 627.
    const three = [[-502.6, -501.45], [-500.5, -499.3], [-498.6, -497.4], [-496.35, -495.1]];
    wall(kit, f, "x", FRONT, [-503.9, -494.6], [[-503.9, -31.05], [-494.6, -31.1]], [...windows(three, -37.35, -34.7), ...windows(three, -42, -39.4), [-501, -496.75, -48.9, -43.25], [-495.55, -494.85, -48.9, -43.25], [-503.4, -501.5, -48.9, -43.4]], { skin: DARK, hoods: trim, sills: trim, rough: 0, stringers: [[-503.9, -494.6, -31.25, -31.05, 0.22, trim], [-503.9, -494.6, -32.7, -32.45, 0.1, SOOT], [-503.9, -494.6, -42.95, -42.6, 0.2, trim], [-503.9, -503.45, -48.9, -31.3, 0.12, DARK], [-496.7, -495.6, -48.9, -42.95, 0.1, SOOT], [-503.9, -494.6, -38.15, -37.95, 0.08, trim]] });
    wall(kit, f, "y", -494.6, [REAR, FRONT], [[REAR, -31.85], [FRONT, -31.2]], [], { skin: SOOT, inside: SOOT, rough: 0, step: 4 });
    // The Safe Deposit Building with its gable, arches on the street.
    const [a3, a2, a1] = [[[-493.4, -492.3], [-491.45, -489.85], [-489.65, -488.1], [-487.2, -485.95]], [[-493.35, -492.35], [-491.45, -489.9], [-489.65, -488.05], [-487.2, -485.9]], [[-493.5, -492.1, -48.6, -44.55, 1], [-491.4, -488, -48.9, -45.1, 1], [-487, -485.75, -48.6, -44.55, 1]]];
    wall(kit, f, "x", FRONT, [-494.6, -485.4], [[-494.6, -30.6], [-491.75, -30.55], [-490, -28.85], [-489.7, -28.85], [-487.7, -30.55], [-485.4, -30.62]], [...windows(a3, -37.4, -34.55), ...windows(a2, -42.15, -38.95), ...a1], { skin: DARK, hoods: trim, sills: trim, rough: 0, step: 0.5, stringers: [[-494.6, -485.4, -30.95, -30.7, 0.25, trim], [-494.6, -491.6, -33.2, -33, 0.14, trim], [-488, -485.4, -33.2, -33, 0.14, trim], [-494.6, -485.4, -37.75, -37.5, 0.16, trim], [-494.6, -485.4, -42.65, -42.35, 0.22, trim], [-494.6, -494.1, -48.9, -31, 0.16, DARK], [-485.9, -485.4, -48.9, -31, 0.16, DARK], [-492, -491.55, -48.9, -31, 0.12, DARK], [-487.85, -487.35, -48.9, -31, 0.12, DARK]] });
    kit.fine(() => {
      const p = kit.onWall(f.at(FRONT, -494.6), f.at(FRONT, -485.4)), n = 12;
      // The blind arch over the middle windows.
      for (let i = 0; i < n; i++) { const t = (j) => Math.PI * (1 - j / n), q = (r, j) => p(4.86 + r * 1.55 * Math.cos(t(j)), f.up(-33.35) + r * 1.15 * Math.sin(t(j)), 0.12); kit.quad(q(0.88, i), q(0.88, i + 1), q(1, i + 1), q(1, i), trim); }
    });
    // Its north wall with stepped top, belts of stone and eight flues.
    wall(kit, f, "y", -485.4, [FRONT, REAR], [[REAR, -33.35], [-354.25, -33.33], [-354.2, -32.42], [-352, -32.4], [-351.95, -31.85], [-331.1, -32], [-331, -30.65], [FRONT, -30.62]], [], { skin: RED, inside: SOOT, rough: 0, step: 3, stringers: [[-354, -331, -38.65, -38.45, 0.07, "plain/brick"], [-353.6, -331.4, -43.4, -43.12, 0.14, "plain/canvas"], [-344.6, -342.8, -51, -44.45, 0.06, "brick/pinkbrick"]] });
    for (const [x, w, z] of [[-333.5, 1.6, -31.4], [-337.7, 1.4, -31.45], [-340, 1.35, -31.48], [-342.3, 1.5, -31.76], [-346.2, 2.2, -31.84], [-348.6, 1, -31.84], [-350.9, 1.7, -31.78]]) flue(kit, f, x, -485.6, -32.4, z + 0.55, w * 0.85, 0.5);
    kit.cylinder(f.at(-337.9, -485.6), f.up(-31), f.up(-28.4), 0.04, 0.03, { sides: 5, skin: "plain/iron" });
    // The back wall of both, three rows of eight windows over a cellar.
    const rows = [[-487.77, -486.59], [-489.65, -488.5], [-491.67, -490.5], [-493.63, -492.5], [-496.5, -495.38], [-498.57, -497.5], [-500.6, -499.45], [-502.84, -501.75]];
    wall(kit, f, "x", REAR, [-485.4, -503.9], [[-503.9, -31.81], [-485.4, -31.85]], [...windows(rows, -37.08, -34.25), ...windows(rows, -41.7, -38.95), ...windows(rows, -46.85, -44.15), [-490.4, -489.5, -51.4, -49.7], [-493.8, -492.8, -50.8, -49.4], [-500.5, -495.6, -51.6, -49], ...windows([[-502.85, -501.75]], -50.9, -49)], { skin: PALE, inside: SOOT, hoods: "plain/pinkbrick", sills: "plain/sandstone", rough: 0, stringers: [[-494.75, -494.45, -53, -31.9, 0.1, "brick/pinkbrick"], [-503.9, -485.4, -32.05, -31.81, 0.1, "plain/pinkbrick"]] });
    kit.fine(() => {
      // Iron shutters that hang open on the first floor, a pipe between the houses.
      const p = kit.onWall(f.at(REAR, -485.4), f.at(REAR, -503.9));
      for (const [l, r] of rows.slice(0, 4)) for (const [x, w] of [[-r - 485.4 - 0.5, 0.45], [-l - 485.4 + 0.05, 0.45]]) kit.bar(p, x, x + w, f.up(-46.9), f.up(-44), 0.09, "tinroof/iron");
      kit.bar(p, 13.4, 14.6, f.up(-51.5), f.up(-49), 0.1, "tinroof/iron");
      kit.bar(p, 9.15, 9.27, f.up(-52), f.up(-32.2), 0.16, "plain/tin");
    });
    debris(kit, f, [REAR + 0.5, FRONT - 0.4], [-494.3, -485.7], -52.4, -48.9);
    debris(kit, f, [REAR + 0.5, FRONT - 0.4], [-503.6, -494.9], -52.4, -48.9);
    debris(kit, f, [REAR + 0.5, FRONT - 0.4], [-512.5, -504.2], -52.4, -49.3);
  },
  // 705 to 713. A narrow front stood by itself between fallen ones.
  VQ0205(kit, f) {
    const trim = "plain/granite", iron = "plain/iron";
    // The low back wall of 705 and 707.
    wall(kit, f, "x", REAR, [-469.9, -485.4], [[-485.4, -43.1], [-483.1, -43], [-481.7, -42.8], [-481.65, -38.45], [-480.3, -38.5], [-480.25, -42.7], [-477.8, -42.7], [-472, -42.4], [-469.9, -42.2]], [...windows([[-470.65, -469.7], [-474.1, -472.95], [-475.85, -474.85], [-479.6, -477.8], [-482.35, -481.35], [-484.3, -483.2]], -47.1, -44.1), ...windows([[-474, -472.8], [-479.4, -477.8], [-482.4, -481.5], [-484.6, -483.6]], -51.8, -48.75)], { skin: PALE, inside: DARK, hoods: "plain/pinkbrick", sills: "plain/sandstone", rough: 0.15 });
    kit.beam([...f.at(REAR + 0.2, -485.2), f.up(-38.95)], [...f.at(REAR + 0.2, -481.6), f.up(-38.88)], 0.2, 0.2, iron);
    // 709: a cornice on small brackets, four round arches, four low ones, an iron beam over the store.
    const up3 = [[-468.88, -467.75], [-467.35, -466.15], [-465.85, -464.65], [-464.35, -463.4]], up2 = [[-468.85, -467.7], [-467.25, -466.2], [-465.75, -464.7], [-464.3, -463.4]];
    wall(kit, f, "x", FRONT, [-469.9, -462.4], [[-469.9, -32.2], [-462.4, -32.2]], [...windows(up3, -37.58, -35.5, 1), ...windows(up2, -41.4, -39.25)], { skin: DARK, foot: f.up(-42.75), hoods: "plain/weathered", sills: "plain/weathered", rough: 0, stringers: [[-469.9, -462.1, -32.45, -32.2, 0.34, trim], [-469.9, -462.4, -33.75, -33.55, 0.12, trim], [-469.9, -463, -34.2, -33.95, 0.3, "plain/cream"], [-469.9, -462.2, -38.15, -37.95, 0.2, trim], [-469.9, -462.4, -39.15, -39, 0.06, trim], [-469.9, -469.3, -42.7, -34.2, 0.14, DARK], [-463, -462.4, -42.7, -34.2, 0.14, DARK]] });
    kit.fine(() => {
      const p = kit.onWall(f.at(FRONT, -469.9), f.at(FRONT, -462.4));
      for (let i = 0; i < 13; i++) kit.bar(p, 0.25 + i * 0.57, 0.4 + i * 0.57, f.up(-33.1), f.up(-32.45), 0.3, "plain/weathered");
    });
    // The iron beam runs on over 711 to the pier beside the stairs.
    const g = (y, z) => [...f.at(FRONT + 0.1, y), f.up(z)];
    kit.beam(g(-470.2, -42.95), g(-456.8, -42.95), 0.42, 0.55, iron);
    for (const y of [-469.95, -462.7]) kit.cylinder(f.at(FRONT + 0.1, y), f.up(-49.4), f.up(-43.2), 0.16, 0.14, { sides: 10, skin: iron });
    // The wall between 709 and 711, broken off a little behind the front.
    wall(kit, f, "y", -462.4, [FRONT, REAR], [[REAR, -46.5], [-345, -45.6], [-338, -43.6], [-337, -41.6], [-335.3, -40.4], [-332.3, -40.5], [-331.2, -40], [-331.5, -39], [-332.8, -38.4], [-331.6, -37.9], [-330.7, -34.4], [-330.1, -32.2], [FRONT, -32.2]], [], { skin: RED, inside: PALE, step: 0.5, rough: 0.35 });
    // The pier with an arch at the stairs of 711.
    wall(kit, f, "x", FRONT, [-456.8, -453.4], [[-456.8, -42.35], [-453.4, -42.5]], [[-454.9, -453.75, -48.6, -44, 1]], { skin: DARK, thick: 0.6 });
    // A slab of the wall north of the stairs stood alone, with one flue.
    wall(kit, f, "y", -454.7, [REAR - 5.5, FRONT], [[-361.4, -48], [-361, -38.5], [-360.2, -34.9], [-359.2, -34.6], [-354.4, -33.4], [-351.9, -32.85], [-345.2, -32.85], [-344.2, -34.3], [-343.1, -38], [-344.2, -38.7], [-344.6, -43.1], [-341, -45.5], [-336, -47], [FRONT, -48.2]], [], { skin: PALE, inside: PALE, step: 0.7, rough: 0.35 });
    flue(kit, f, -350.8, -454.7, -33.2, -32.25, 0.9);
    // The iron front of 713.
    kit.beam(g(-453.4, -42.6), g(-443.9, -42.6), 0.42, 0.85, iron);
    wall(kit, f, "x", FRONT, [-453.4, -443.9], [[-453.4, -41.9], [-450, -42.05], [-448.2, -41.75], [-447, -42.1], [-443.9, -42.1]], [], { skin: SOOT, foot: f.up(-42.2), rough: 0.25, step: 0.6 });
    debris(kit, f, [REAR + 0.5, FRONT - 0.3], [-485, -462.8], -52.4, -48.7, 520);
    debris(kit, f, [REAR + 0.5, FRONT - 0.3], [-462, -444.3], -52.4, -48.5, 420);
  },
  // The wall between the Union Block and the store of Toklas and Singerman, and the iron front of that store.
  LK0033(kit, f) {
    wall(kit, f, "y", -443.9, [REAR - 5, FRONT + 0.3], [[-360.9, -33.2], [-355.4, -32.5], [-353, -31.8], [-348.8, -31.25], [-341, -30.6], [-336, -30.4], [-332.3, -29.8], [-331.8, -29.3], [-328.2, -29.35], [-327.2, -30.6]], [], { skin: PALE, inside: PALE, step: 0.6, rough: 0.35, stringers: [[-350.6, -336.2, -37.65, -37.4, 0.06, "plain/cream"]] });
    flue(kit, f, -330.2, -443.9, -29.6, -28.5, 1.4, 0.7);
    kit.box([...f.at(FRONT - 1.1, -444.5), f.up(-49)], [...f.at(FRONT + 0.45, -443.3), f.up(-30.7)], DARK);
    kit.box([...f.at(REAR - 1.8, -444.4), f.up(-53)], [...f.at(REAR - 0.8, -443.4), f.up(-33.4)], RED);
    const g = (y, z) => [...f.at(FRONT + 0.1, y), f.up(z)];
    kit.beam(g(-443.5, -42.45), g(-419.5, -42.1), 0.42, 0.9, "plain/iron");
    wall(kit, f, "x", FRONT, [-443.4, -419.5], [[-443.4, -41.9], [-440, -41.6], [-437, -41.9], [-434, -41.55], [-428, -41.7], [-419.5, -41.5]], [], { skin: SOOT, foot: f.up(-42.05), rough: 0.3, step: 0.6 });
    for (const y of [-435.9, -427.6, -419.7]) kit.box([...f.at(FRONT - 0.2, y - 0.3), f.up(-49)], [...f.at(FRONT + 0.35, y + 0.3), f.up(-42.5)], "castiron/iron");
    kit.beam([...f.at(FRONT - 0.4, -443), f.up(-43)], [...f.at(FRONT - 1, -437.8), f.up(-48.6)], 0.3, 0.3, "timber/pile");
    debris(kit, f, [REAR + 0.5, FRONT - 0.3], [-443.5, -420], -52.4, -48.2, 520);
  },
  // The Post Building behind the Yesler-Leary Building. HL looks into it from Yesler Avenue.
  VQ0207(kit, f) {
    const a = f.at(-367.74, -530.63), b = f.at(-359.55, -535.25), up = f.up;
    const top = [[0, -39.2], [0.7, -38.7], [9.4, -38.65]].map(([x, z]) => [x, up(z)]);
    const hole = (l, r, z0, z1) => ({ x: (l + r) / 2, w: r - l, z0: up(z0), z1: up(z1), arch: "low" });
    broken(kit, a, b, top, [hole(1.2, 2.65, -43.5, -40.8), hole(4.15, 5.5, -43.45, -40.75), hole(7.75, 9.05, -43.5, -40.75), hole(1.45, 2.7, -48.7, -45.6), hole(4.1, 5.65, -47.5, -46), hole(7.1, 8.55, -47.1, -45.6)], { thick: 0.42, foot: up(-53), rough: 0.1, skin: PALE, inside: PALE });
    // The lower room had been painted white.
    patch(kit, a, b, [[0.4, up(-44.5)], [9.4, up(-44.45)], [9.4, up(-47.6)], [2.8, up(-48.6)], [2.8, up(-45.3)], [1.35, up(-45.3)], [1.35, up(-49)], [0.4, up(-49.2)]], 0.02, "plain/canvas");
    // The west wall broke off a pace from the corner. Below stood pieces with narrow doors.
    broken(kit, f.at(-368.75, -532.3), a, [[0, up(-46.5)], [0.6, up(-43)], [1.2, up(-40)], [1.95, up(-39)]], [], { thick: 0.42, foot: up(-53), rough: 0.5, step: 0.3, skin: PALE });
    broken(kit, f.at(-371.6, -537.2), f.at(-368.75, -532.3), [[0, up(-52)], [2.4, up(-49.7)], [5.6, up(-48.7)]], [{ x: 3.6, w: 0.8, z0: up(-52.6), z1: up(-50.4), arch: 1 }], { thick: 0.42, foot: up(-53), rough: 0.5, step: 0.5, skin: PALE });
    // The wall between the two stores on Yesler Avenue, with doors in the cellar.
    broken(kit, f.at(-368.2, -535.5), f.at(-379.3, -554.2), [[0, up(-48.4)], [2, up(-48.2)], [2.6, up(-46.6)], [3.6, up(-46.8)], [4.4, up(-48.35)], [21.7, up(-48.35)]], [[0.35, 1.75], [2.1, 3.4], [5.3, 7.1]].map(([l, r]) => ({ x: (l + r) / 2, w: r - l, z0: up(-52.75), z1: up(-49.85), arch: 1 })), { thick: 0.42, foot: up(-53.6), rough: 0.12, skin: RED, inside: PALE });
    // The corner of the Miles store, the highest piece that HL shows.
    broken(kit, f.at(-361.4, -534.2), f.at(-354.2, -538.85), [[0, up(-39.4)], [4.2, up(-38.6)], [4.5, up(-35.3)], [5, up(-34)], [7, up(-34.4)], [7.8, up(-38)], [8.55, up(-43)]], [], { thick: 0.5, foot: up(-53), rough: 0.25, step: 0.5, skin: RED, inside: PALE });
    const p0 = [-368.5, -535], w = (s, t) => f.at(p0[0] - 0.511 * s - 0.86 * t, p0[1] - 0.86 * s + 0.511 * t), top2 = (s, t) => -52.9 + 0.5 * Math.sin(s * 0.5) ** 2 + 0.25 * Math.sin(t * 1.7 + s) + 0.9 * Math.max(0, 1 - Math.abs(t - 1) / 3);
    rough(kit, w, [0, 21], [0.2, 9], (s, t) => up(top2(s, t)), "tarroof/sandstone", 1.6);
    bricks(kit, 1100, () => w(kit.between(0, 20.5), kit.between(0.3, 8.6)), (u, v) => { const [x, y] = kit.world(u, v), dx = x - p0[0], dy = y - p0[1]; return up(top2(-0.511 * dx - 0.86 * dy, -0.86 * dx + 0.511 * dy)); }, { skins: dusty, size: 1.5 });
  },
  // The long store of Schwabacher Brothers. Its north wall is in HK. The south one still stood in July.
  VQ0206(kit, f) {
    const way = [-0.843, 0.537], n = (s) => f.at(-384.3 + way[0] * s, -601.5 + way[1] * s), q = (s) => f.at(-389.1 + way[0] * s, -609 + way[1] * s), up = f.up;
    kit.during(1889.43, 1889.485, () => {
      broken(kit, n(37.5), n(2.4), [[0, up(-44)], [6, up(-41.7)], [35.1, up(-41.6)]], [], { thick: 0.42, foot: up(-51.5), rough: 0.15, step: 2.4, skin: RED, inside: PALE });
      for (const s of [2.8, 11.1, 18.4]) flue(kit, { at: (x, y) => [x, y], up }, ...n(s), -41.8, -40.7, 0.7);
    });
    // Two rows of windows. The sky line of its top is level in CV.
    const row = [[9.35, 10.3], [10.55, 11.75], [12.2, 13.5], [14.5, 15.8], [16.9, 17.6], [18.25, 19]], end = 19.5;
    const holes = (z0, z1) => row.map(([l, r]) => ({ x: end - (l + r) / 2, w: r - l, z0: up(z0), z1: up(z1), arch: "low" }));
    broken(kit, q(end), q(8.9), [[0, up(-42.8)], [10.6, up(-42.85)]], [...holes(-45.4, -43.65), ...holes(-49.4, -47.1)], { thick: 0.42, foot: up(-51.6), rough: 0.1, step: 1, skin: PALE, inside: PALE });
    broken(kit, q(24.1), q(end), [[0, up(-49.4)], [2.4, up(-48.4)], [4.6, up(-46.2)]], [], { thick: 0.42, foot: up(-51.6), rough: 0.5, step: 0.6, skin: PALE });
    // Toward the water only the ground floor stood, four dark openings under a white lintel.
    const a = q(32.8), b = q(24.1), p = kit.onWall(a, b);
    broken(kit, a, b, [[0, up(-49.05)], [8.7, up(-49.1)]], [0, 1, 2, 3].map((i) => ({ x: 1.1 + i * 2.15, w: 1.65, z0: up(-51.2), z1: up(-49.75), arch: "low" })), { thick: 0.6, foot: up(-51.8), rough: 0.08, skin: PALE, inside: DARK });
    kit.quad(p(0.1, up(-51.6), -1.4), p(8.6, up(-51.6), -1.4), p(8.6, up(-49.2), -1.4), p(0.1, up(-49.2), -1.4), "plain/black");
    kit.bar(p, -0.2, 8.9, up(-49.3), up(-49.02), 0.14, "plain/white");
    // A long low wall a few steps south of it.
    broken(kit, f.at(-414.4, -599.5), f.at(-405.6, -609.4), [[0, up(-50.2)], [13.2, up(-50.3)]], [], { thick: 0.6, foot: up(-51.8), rough: 0.06, skin: "rubble/canvas", inside: "rubble/canvas" });
    const w = (s, t) => f.at(-389.1 + way[0] * s + 0.537 * t, -609 + way[1] * s + 0.843 * t), top = (s, t) => -51.2 + 1.1 * Math.max(0, 1 - Math.abs(t - 1.5) / 4) + 0.25 * Math.sin(s * 1.1 + t);
    rough(kit, w, [2, 34], [0.3, 8.6], (s, t) => up(top(s, t)), "tarroof/sandstone", 2);
    bricks(kit, 700, () => w(kit.between(3, 33), kit.between(0.5, 8.4)), (u, v) => { const [x, y] = kit.world(u, v), dx = x + 389.1, dy = y + 609; return up(top(way[0] * dx + way[1] * dy, 0.537 * dx + 0.843 * dy)); }, { skins: dusty, size: 1.6 });
  },
  // A roofless store east of Front Street, of which CV shows the side and the back of its front.
  VQ0208(kit, f) {
    const trim = "plain/white";
    wall(kit, f, "y", -543.5, [-310, -283.7], [[-310, -41.95], [-283.7, -41.85]], [[-298.9, -296.6, -45, -42.9]], { skin: PALE, inside: PALE, rough: 0, step: 4, foot: f.up(-50), stringers: [[-300.2, -298.95, -45.6, -42.6, 0.05, trim], [-299.5, -296.4, -42.9, -42.55, 0.06, trim], [-296.6, -296.1, -45.4, -42.6, 0.06, trim]] });
    wall(kit, f, "x", -310, [-534.3, -543.5], [[-543.5, -41.95], [-534.3, -41.9]], [[-536, -534.9, -44.5, -42.7], [-538.2, -537, -44.5, -42.7], [-540.4, -539.2, -44.5, -42.7], [-542.7, -541.5, -44.5, -42.7], [-538.6, -534.8, -48.6, -45.6], [-542.8, -539.3, -48.6, -45.6]], { skin: PALE, inside: PALE, rough: 0, step: 4, foot: f.up(-50), stringers: [[-543.5, -534.3, -45.3, -44.95, 0.2, trim]] });
    wall(kit, f, "y", -534.3, [-284, -310], [[-310, -41.9], [-284, -42]], [], { skin: PALE, rough: 0.2, step: 3, foot: f.up(-50) });
    wall(kit, f, "x", -284, [-543.5, -534.3], [[-543.5, -41.9], [-534.3, -42]], [[-541, -539.8, -44.5, -42.7], [-538, -536.8, -44.5, -42.7]], { skin: PALE, rough: 0.2, step: 3, foot: f.up(-50) });
    // The low store beside it: a long lintel on posts.
    const g = (y, z) => [...f.at(-310, y), f.up(z)];
    kit.beam(g(-534.3, -45.05), g(-518.4, -45.05), 0.4, 0.7, "plain/canvas");
    kit.beam(g(-534.3, -44.5), g(-518.4, -44.5), 0.5, 0.45, "plain/brown");
    for (let i = 0; i <= 7; i++) kit.box([...f.at(-310.2, -534 + i * 2.2 - 0.14), f.up(-49)], [...f.at(-309.8, -534 + i * 2.2 + 0.14), f.up(-45.3)], "plain/brown");
    // Plaster on the south wall where a stair went up.
    kit.fine(() => { const a = f.at(-310, -543.5), b = f.at(-283.7, -543.5); patch(kit, a, b, [[5.2, f.up(-49.2)], [9.9, f.up(-45.5)], [11, f.up(-45.4)], [11.6, f.up(-49.2)]], 0.02, "plain/cream"); });
    // The stump of a brick front with narrow openings beyond it.
    wall(kit, f, "y", -546.6, [-298.5, -285], [[-298.5, -45.6], [-290, -45.7], [-285, -45.9]], [[-298, -297, -49, -46.2], [-296.3, -295.3, -49, -46.2], [-294, -292.6, -49, -46.2], [-289.4, -287.6, -49, -46.2]], { skin: DARK, inside: PALE, rough: 0.2, foot: f.up(-50) });
  },
};
register("atf-ruin-front-street", (kit, record) => ROW[record.id]?.(kit, site(kit, record)));

// ---- the lot of a new store on Second Avenue in the middle of June: a floor half laid,
// tables under a bare frame, and a board with the name of L. A. Treen. All from HK.
register("atf-ruin-new-floor", (kit, record) => {
  const { at, up } = site(kit, record), Z = -41.2, P = (x, y, z) => [...at(x, y), up(z)], pine = "timber/canvas", new2 = "timber/cream", old = "timber/pile";
  const flat = (x0, y0, x1, y1, z, skin) => kit.box([...at(x0, y0), up(z - 0.05)], [...at(x1, y1), up(z)], skin, { under: true });
  // The laid part, and the joists north of it on posts.
  flat(-257.8, -444.7, -234.6, -438.4, Z, "deck/canvas");
  flat(-244.2, -438.4, -230.9, -428, Z, "deck/canvas");
  for (let x = -258.4; x < -244; x += 0.62) kit.beam(P(x, -438.4, Z - 0.17), P(x, -424.2, Z - 0.17), 0.07, 0.28, old);
  for (let x = -234.3; x < -230.8; x += 0.62) kit.beam(P(x, -444.7, Z - 0.17), P(x, -438.6, Z - 0.17), 0.07, 0.28, old);
  for (const y of [-444.4, -438.4, -431.5, -424.6]) {
    kit.beam(P(-258.8, y, Z - 0.42), P(-230.8, y, Z - 0.42), 0.2, 0.22, old);
    for (let x = -258.4; x < -231; x += 3.4) { const g = kit.ground(...at(x, y)); if (g < up(Z - 0.6)) kit.post(at(x, y), g - 0.3, up(Z - 0.5), 0.2, old); }
  }
  kit.fine(() => {
    for (let i = 0; i < 26; i++) { const x = kit.between(-257, -238), y = -444.4 + Math.floor(kit.rand() * 20) * 0.29; kit.beam(P(x, y, Z + 0.004), P(x + kit.between(2, 4.5), y, Z + 0.004), 0.27, 0.02, kit.pick([pine, new2, "timber/tan"])); }
    for (let i = 0; i < 6; i++) kit.beam(P(-234.2 + kit.between(0, 0.8), -444.3 + i * 1.1, Z + 0.03), P(-231.4 + kit.between(-0.5, 0.4), -444.6 + i * 1.1, Z + 0.03), 0.28, 0.03, new2);
    // The frame, the long tables, chairs and stools.
    for (const [x, y] of [[-247.6, -440.6], [-240.8, -431.9], [-247.6, -431.6], [-240.6, -440.6]]) kit.post(at(x, y), up(Z), up(Z + 2.25), 0.1, old);
    kit.beam(P(-247.6, -440.6, Z + 2.25), P(-247.6, -431.6, Z + 2.25), 0.1, 0.1, old);
    kit.beam(P(-247.6, -440.6, Z + 2.25), P(-240.6, -440.6, Z + 2.25), 0.1, 0.1, old);
    for (const [x, y0, y1] of [[-240.6, -438, -429.2], [-244.2, -436.4, -428.6]]) {
      kit.box([...at(x - 0.42, y0), up(Z + 0.78)], [...at(x + 0.42, y1), up(Z + 0.84)], pine, { under: true });
      for (let y = y0 + 0.4; y < y1; y += 2.6) for (const o of [-0.36, 0.36]) kit.post(at(x + o, y), up(Z), up(Z + 0.78), 0.07, "timber/plank");
    }
    kit.box([...at(-245.9, -438.4), up(Z)], [...at(-245.2, -437.2), up(Z + 0.75)], "boards/brown");
    for (const [x, y] of [[-236.4, -436.2], [-235.8, -435.7], [-236.9, -435.4]]) { kit.cylinder(at(x, y), up(Z + 0.52), up(Z + 0.57), 0.17, 0.17, { sides: 12, skin: "timber/plank" }); for (let i = 0; i < 4; i++) { const t = i * 1.57; kit.beam(P(x + 0.17 * Math.cos(t), y + 0.17 * Math.sin(t), Z), P(x + 0.1 * Math.cos(t), y + 0.1 * Math.sin(t), Z + 0.52), 0.03, 0.03, "timber/plank"); } }
    kit.box([...at(-236.6, -436.9), up(Z)], [...at(-236.4, -434.4), up(Z + 0.9)], "boards/pile");
    // New boards on the edge of the walk.
    for (let i = 0; i < 30; i++) { const n = i % 6, r = Math.floor(i / 6), l = kit.between(-0.5, 0.5); kit.beam(P(-231 + n * 0.29, -447.4 + l, Z + 0.1 + r * 0.05), P(-230.3 + n * 0.29, -438 + l, Z + 0.1 + r * 0.05), 0.27, 0.035, kit.pick([pine, new2, "timber/tan"])); }
    for (let i = 0; i < 24; i++) { const n = i % 6, r = Math.floor(i / 6); kit.beam(P(-233.4 + n * 0.29, -434.6, Z + 0.06 + r * 0.05), P(-233.3 + n * 0.29, -429.4, Z + 0.06 + r * 0.05), 0.27, 0.035, kit.pick(["timber/plank", "timber/tan", pine])); }
  });
  // The board on two posts.
  const a = at(-230.95, -449.85), b = at(-231.1, -444.5);
  for (const q of [a, b]) kit.post(q, up(Z - 1.6), up(Z + 2.55), 0.1, "timber/plank");
  const s0 = at(-230.85, -449.75), s1 = at(-231, -444.6);
  kit.quad([...s0, up(Z + 1.35)], [...s1, up(Z + 1.35)], [...s1, up(Z + 2.6)], [...s0, up(Z + 2.6)], "plain/cream");
  kit.quad([...s1, up(Z + 1.35)], [...s0, up(Z + 1.35)], [...s0, up(Z + 2.6)], [...s1, up(Z + 2.6)], "plain/tan");
  kit.letters("BOOTS & SHOES", along(s0, s1, 0.15, 0.03), along(s0, s1, 5, 0.03), up(Z + 1.45), 0.58, { ink: "black", board: "cream" });
  kit.letters("L. A. TREEN", along(s0, s1, 0.9, 0.03), along(s0, s1, 4.2, 0.03), up(Z + 2.12), 0.36, { ink: "brown", board: "cream" });
});

// The lots between Front Street and Second Avenue: a wall that stood alone, burnt poles, brick.
register("atf-ruin-east-lots", (kit, record) => {
  const f = site(kit, record), { at, up } = f, g = (x, y) => kit.ground(...at(x, y));
  const a = at(-290, -502.7), b = at(-290.8, -494.6);
  broken(kit, a, b, [[0, up(-44)], [0.5, up(-42.6)], [1, up(-42.15)], [2.6, up(-42)], [5.5, up(-41.65)], [8.1, up(-41.42)]], [], { thick: 0.42, foot: up(-49.5), rough: 0.12, step: 0.7, skin: SOOT, inside: DARK });
  broken(kit, at(-292.4, -494.2), at(-283.5, -487.4), [[0, up(-45.6)], [3, up(-46.4)], [8, up(-46.1)], [11.2, up(-45.9)]], [{ x: 3.4, w: 0.9, z0: up(-47.6), z1: up(-46.5), arch: 1 }, { x: 5.2, w: 0.9, z0: up(-47.6), z1: up(-46.6), arch: 1 }], { thick: 0.42, foot: up(-49.5), rough: 0.5, step: 0.6, skin: DARK });
  // Poles of the wires, charred.
  for (const [x, y, z] of [[-295.4, -490.7, -32.3], [-306.7, -447.7, -29.6], [-309.5, -453.2, -36.4], [-309, -510.8, -37.2], [-308.6, -512.4, -38], [-279.5, -464.7, -42]]) { const q = at(x, y); kit.cylinder(q, kit.ground(...q) - 0.5, up(z), 0.17, 0.12, { sides: 8, skin: "timber/pile" }); }
  kit.fine(() => {
    // Piles of cleaned brick in the lots.
    for (const [x, y] of [[-295.1, -438.6], [-303.5, -443], [-292, -470], [-299, -462]]) kit.at({ at: at(x, y), z: g(x, y), turn: kit.rand() * 50 }, () => { for (let j = 0; j < 14; j++) kit.box([-0.75 + kit.rand() * 0.06, -0.3, j * 0.075], [0.75 - kit.rand() * 0.06 - (j > 9 ? 0.4 : 0), 0.3, j * 0.075 + 0.068], kit.pick(dusty)); });
    const lot = () => at(kit.between(-306, -236), kit.between(-500, -424));
    for (let i = 0; i < 90; i++) { const [u, v] = lot(), z = kit.ground(u, v), t = kit.rand() * 6.3, l = kit.between(0.4, 2); kit.beam([u - l * Math.cos(t), v - l * Math.sin(t), z + 0.08], [u + l * Math.cos(t), v + l * Math.sin(t), kit.ground(u + l * Math.cos(t), v + l * Math.sin(t)) + kit.between(0.05, 0.3)], kit.between(0.08, 0.26), 0.06, kit.pick(["timber/plank", "timber/weathered", "plain/tar", "timber/pile"])); }
    // A pair of wheels.
    for (const y of [-442.6, -444]) { const n = 18, c = [...at(-311.5, y), 0], r = 1.05; c[2] = kit.ground(c[0], c[1]) + r; const q = (j, k) => [c[0] + k * Math.cos((j * 2 * Math.PI) / n), c[1], c[2] + k * Math.sin((j * 2 * Math.PI) / n)]; for (let i = 0; i < n; i++) { const w = [q(i, r - 0.1), q(i, r), q(i + 1, r), q(i + 1, r - 0.1)]; kit.quad(...w, "plain/pile"); kit.quad(...w.reverse(), "plain/pile"); } for (let i = 0; i < 7; i++) kit.beam(q((i * n) / 14, r - 0.05), q((i * n) / 14 + n / 2, r - 0.05), 0.05, 0.06, "plain/pile"); }
  });
  bricks(kit, 2600, () => at(kit.between(-307, -262), kit.between(-500, -426)), (u, v) => kit.ground(u, v), { skins: [...dusty, "plain/iron"], size: 1.9 });
});

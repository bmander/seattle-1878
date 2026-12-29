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
const dusty = ["plain/pinkbrick", "plain/cream", "plain/sandstone", "plain/tan", "plain/weathered", "plain/canvas"];

// A wall along a street or across it. axis "x" is a wall with one x that runs from y = c0 to c1, axis
// "y" one with one y. The order of c0 and c1 says which side is the face: north to the right of
// the way for x, so [south, north] looks east. top is [[c, z], …] and an opening is
// [from, to, sill, spring, arch], all in the numbers of the scene.
function wall(kit, { at, up }, axis, fixed, [c0, c1], top, holes = [], { hoods, sills, stringers = [], ...options } = {}) {
  const place = (c) => (axis === "x" ? at(fixed, c) : at(c, fixed)), a = place(c0), b = place(c1), way = Math.sign(c1 - c0), s = (c) => (c - c0) * way;
  const cut = holes.map(([l, r, z0, z1, arch]) => ({ x: (s(l) + s(r)) / 2, w: Math.abs(r - l), z0: up(z0), z1: up(z1), arch }));
  const line = (way > 0 ? top : top.slice().reverse()).map(([c, z]) => [s(c), up(z)]);
  broken(kit, a, b, line, cut, { thick: 0.42, foot: up(-54), rough: 0.12, step: 1.4, ...options });
  const p = kit.onWall(a, b);
  kit.fine(() => {
    for (const h of cut) {
      if (hoods && h.arch) {
        const n = h.arch === "low" ? 3 : 6, r = h.w / 2, k = h.arch === "low" ? 0.35 : 1, z = (x) => h.z1 + k * Math.sqrt(Math.max(0, r * r - x * x));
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
  rough(kit, (s, t) => f.at(s, t), [x0, x1], [y0, y1], (s, t) => f.up(top(s, t)), "tarroof/sandstone", 3.5);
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
    wall(kit, f, "y", -523.3, [REAR, FRONT], [[REAR, -36.45], [-353.2, -35.2], [-351.3, -33.6], [-344.6, -32.4], [-343.4, -33.6], [-341, -34.7], [-339.6, -36.4], [FRONT, -36.5]], [], { skin: PALE, inside: SOOT, step: 1 });
    flue(kit, f, -331.7, -523.1, -36.7, -36, 0.9); flue(kit, f, -333.6, -523.1, -36.7, -36, 0.95); flue(kit, f, -353, -523.1, -36, -34.2, 0.9); flue(kit, f, -350.8, -523.1, -34.5, -33.1, 0.9);
    // Plaster that EE shows on its south side.
    patch(kit, f.at(REAR, -523.3), f.at(FRONT, -523.3), [[3.5, f.up(-43.3)], [25.6, f.up(-43.4)], [25.8, f.up(-40.6)], [9, f.up(-40.45)], [3.5, f.up(-41)]], 0.02, "plain/canvas");
    kit.box([...f.at(FRONT - 0.35, -523.75), f.up(-39.1)], [...f.at(FRONT + 0.12, -523), f.up(-36.6)], "plain/cream");
    kit.beam([...f.at(FRONT, -523.3), f.up(-36.7)], [...f.at(FRONT + 0.1, -523.5), f.up(-34.9)], 0.42, 0.4, "plain/white");
    // Its north wall, and the pier at the street.
    wall(kit, f, "y", -512.8, [REAR, FRONT], [[REAR, -36.45], [FRONT, -36.35]], [], { skin: DARK, inside: DARK });
    for (const [x, w, z] of [[-328.9, 0.95, -35.85], [-332.6, 1.3, -35.85], [-334.9, 1.6, -35.85], [-339.3, 0.85, -35.95]]) flue(kit, f, x, -512.8, -36.6, z, w);
    // The back wall on the alley. HL shows it with its windows.
    wall(kit, f, "x", REAR, [-512.8, -523.3], [[-523.3, -36.5], [-512.8, -36.46]], [...windows([[-514.2, -513.05], [-515.95, -514.85]], -42.15, -39.1), ...windows([[-514.2, -513], [-516, -514.8]], -47.9, -44.95), ...windows([[-514.8, -513], [-516.6, -515]], -51.4, -49.6), ...windows([[-519.6, -518.4]], -42.15, -39.1), ...windows([[-519.6, -518.4]], -47.9, -44.95)], { skin: PALE, inside: "brick/sandstone", hoods: "plain/pinkbrick", sills: "plain/sandstone", rough: 0 });
    debris(kit, f, [REAR + 0.5, FRONT - 0.3], [-523, -513], -52.6, -49.6);
    debris(kit, f, [REAR + 6, FRONT - 0.3], [-543, -523.6], -52.8, -49.3, 420);
  },
  // 625, 627 and the Safe Deposit Building, whose fronts stood to the top.
  LK0031(kit, f) {
    const trim = "plain/weathered", iron = "plain/iron";
    // 625, two storeys. The parapet broke off behind the cornice.
    wall(kit, f, "x", FRONT, [-512.8, -503.9], [[-512.8, -37.6], [-511.4, -37.9], [-509, -38.1], [-507, -37.5], [-505.4, -38.1], [-503.9, -38]], [...windows([[-512, -510.8], [-509.45, -508.15], [-507.95, -506.75], [-505.5, -504.35]], -42.1, -39.75), [-512.2, -508.7, -48.8, -43.65], [-508, -504.3, -48.8, -43.5]], { skin: DARK, hoods: trim, sills: trim, rough: 0.2, stringers: [[-512.8, -503.9, -38.85, -38.55, 0.18, trim], [-512.8, -503.9, -43.3, -43, 0.16, trim], [-508.7, -508, -48.9, -43.6, 0.1, iron]] });
    wall(kit, f, "x", REAR, [-503.9, -512.8], [[-512.8, -36.46], [-503.9, -36.4]], [...windows([[-506.3, -505.05], [-507.98, -507.05], [-509.05, -508.2], [-511.1, -509.85]], -42.15, -38.95), ...windows([[-506.1, -504.95], [-510.8, -509.55]], -48.05, -45), [-508.7, -507, -48.9, -45.05, "low"], ...windows([[-506.6, -505], [-508.7, -507.05], [-510.8, -509.55]], -51.7, -49.7)], { skin: PALE, inside: "brick/sandstone", hoods: "plain/pinkbrick", sills: "plain/sandstone", rough: 0 });
    // The wall between 625 and 627 stood to its full height at the back and broke off toward the street.
    wall(kit, f, "y", -503.9, [REAR, FRONT], [[REAR, -31.81], [-354.1, -33.4], [-352.3, -34.9], [-351, -34.25], [-346, -36.1], [-336, -36.6], [-331, -35.5], [-329.4, -32], [FRONT, -31.1]], [], { skin: DARK, inside: SOOT, step: 0.8 });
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
    wall(kit, f, "x", REAR, [-485.4, -503.9], [[-503.9, -31.81], [-485.4, -31.85]], [...windows(rows, -37.35, -34.4), ...windows(rows, -42.35, -39.4), ...windows(rows, -47.95, -45.05), [-490.65, -489.85, -52.8, -51.1], [-493.95, -493, -52.15, -50.7], [-500.45, -495.7, -52.2, -50.2], ...windows([[-502.75, -501.7]], -52.15, -50.2)], { skin: PALE, inside: "brick/sandstone", hoods: "plain/pinkbrick", sills: "plain/sandstone", rough: 0, stringers: [[-494.75, -494.45, -53, -31.9, 0.1, "brick/pinkbrick"], [-503.9, -485.4, -32.05, -31.81, 0.1, "plain/pinkbrick"]] });
    for (const y of [-488.2, -492, -497.3, -501.3]) flue(kit, f, REAR + 0.25, y, -32, -31.25, 0.55, 0.8);
    flue(kit, f, REAR + 0.25, -508.3, -36.6, -35.9, 0.55, 0.8);
    kit.fine(() => {
      // Iron shutters that hang open on the first floor, a pipe between the houses.
      const p = kit.onWall(f.at(REAR, -485.4), f.at(REAR, -503.9));
      for (const [l, r] of rows.slice(0, 4)) for (const [x, w] of [[-r - 485.4 - 0.5, 0.45], [-l - 485.4 + 0.05, 0.45]]) kit.bar(p, x, x + w, f.up(-48), f.up(-44.9), 0.09, "tinroof/iron");
      kit.bar(p, 13.4, 14.6, f.up(-52.2), f.up(-50.2), 0.1, "tinroof/iron");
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
    wall(kit, f, "x", REAR, [-469.9, -485.4], [[-485.4, -43.8], [-483.1, -43.8], [-481.7, -43.7], [-481.65, -38.7], [-480.3, -38.75], [-480.25, -43.7], [-477.8, -43.7], [-472, -43.4], [-469.9, -43.2]], [...windows([[-470.65, -469.7], [-474.1, -472.95], [-475.85, -474.85], [-479.6, -477.8], [-482.35, -481.35], [-484.3, -483.2]], -48.5, -45.15), ...windows([[-474.7, -473.4], [-480, -478.3], [-482.9, -481.9]], -51.6, -50.1)], { skin: PALE, inside: "brick/sandstone", hoods: "plain/pinkbrick", sills: "plain/sandstone", rough: 0.15 });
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
  // The Post Building beside the Miles store. HL looks into its back room from Yesler Avenue,
  // EE has its front on that street and the wall between the two stores. All that stands is
  // on the lines of the map, and both pictures agree on it within half a metre.
  VQ0207(kit, f) {
    const { at, up } = f, north = [-370.1, -529.3], east = [-361.4, -534.2], south = [-376.8, -560.1], west = [-385.3, -555], thin = { thick: 0.42, foot: up(-53.8) };
    const P = (a, b) => (s) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return at(a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l); };
    const hole = ([l, r, z0, z1], arch = "low") => ({ x: (l + r) / 2, w: r - l, z0: up(z0), z1: up(z1), arch }), top = (list) => list.map(([x, z]) => [x, up(z)]);
    // The back wall from inside, three windows to a floor. The lower room had been painted white.
    const a = at(...north), b = at(...east), l = span(a, b), low = [[1.6, 2.95, -49.1, -46], [4.4, 6, -48, -46.4], [7.5, 9.1, -48.6, -46]].map((q) => hole(q));
    broken(kit, a, b, top([[0, -39.1], [0.5, -38.95], [l, -38.9]]), [[1.35, 2.9, -43.92, -41.15], [4.46, 5.86, -43.85, -41.05], [8.2, 9.66, -43.85, -41.05]].map((q) => hole(q)).concat(low), { ...thin, rough: 0.08, skin: PALE, inside: PALE });
    patch(kit, a, b, [[0.45, up(-44.85)], [l, up(-44.75)], [l, up(-49.3)], [0.45, up(-49.9)]], 0.02, "plain/canvas", low);
    kit.fine(() => { const p = kit.onWall(a, b); for (const [x0, x1, z] of [[1, 3.2, -40.85], [4.1, 6.2, -40.7], [7.9, 10, -40.72], [1.3, 3.3, -45.72], [7.2, 9.5, -45.72]]) kit.bar(p, x0, x1, up(z), up(z + 0.2), 0.07, "plain/darkbrick"); });
    // The west wall: a ragged end at the corner, a gap, then the cellar wall with three narrow doors.
    const w = P(north, west);
    broken(kit, w(0), w(5), top([[0, -39.3], [0.55, -40.4], [0.75, -45], [1.7, -49.6], [3.3, -49.7], [4.5, -50.2], [5, -50.7]]), [hole([1.75, 2.4, -53.2, -50.6], 1), hole([3.3, 4.1, -53.2, -50.8], 1)], { ...thin, rough: 0.3, step: 0.5, skin: PALE });
    broken(kit, w(8.6), w(29.9), top([[0, -49.2], [0.7, -48], [1.6, -47.4], [2.2, -48.5], [8, -48.48], [21.3, -48.25]]), [[9.1, 9.85, -52.7, -50.45], [10.2, 10.9, -52.7, -50.4], [12.05, 13.1, -52.8, -50.5]].map(([x0, x1, ...z]) => hole([x0 - 8.6, x1 - 8.6, ...z], 1)), { ...thin, foot: up(-54.6), rough: 0.08, skin: PALE, inside: PALE });
    // The front on Yesler Avenue: three bays between flat piers, two storeys.
    const o = at(...west), e = at(...south), wide = span(o, e), bays = [0.8, 3.75, 6.7].map((x) => [x, x + 2.45]);
    broken(kit, o, e, top([[0, -38.3], [3, -38.05], [7, -38.3], [wide, -38.35]]), [...bays.map(([x0, x1]) => hole([x0 + 0.45, x1 - 0.45, -43.7, -40.4])), ...bays.map(([x0, x1]) => hole([x0, x1, -51, -46.3], 0))], { ...thin, rough: 0.2, skin: "plain/tan", inside: PALE });
    kit.fine(() => {
      const p = kit.onWall(o, e);
      for (const [z0, z1, out] of [[-45.6, -45.35, 0.12], [-45.35, -45.15, 0.3], [-39.2, -39, 0.14], [-39, -38.75, 0.3]]) kit.bar(p, -0.1, wide + 0.1, up(z0), up(z1), out, "plain/weathered");
      for (const x of [0.4, 3.5, 6.45, wide - 0.4]) kit.bar(p, x - 0.22, x + 0.22, up(-51), up(-39.2), 0.12, "plain/tan");
    });
    // The wall between the two stores. One piece of it kept its height, white where a room had been.
    const m = P(south, east), k = Math.hypot(east[0] - south[0], east[1] - south[1]);
    broken(kit, m(0), m(k), top([[0, -38.4], [0.8, -39.35], [2.8, -39.8], [2.9, -36.6], [3.35, -35.85], [4.2, -35.95], [4.55, -36.7], [5.75, -36.8], [5.85, -39.6], [7.8, -41.4], [10, -43.6], [15, -44.4], [19, -42.5], [21.6, -37], [22.4, -34], [23.9, -35.9], [24.5, -37.4], [25.3, -39.8], [28.2, -39.9], [k, -38.95]]), [], { ...thin, rough: 0.25, step: 0.6, skin: PALE, inside: RED });
    patch(kit, m(0), m(k), [[1.1, up(-40.6)], [5, up(-40.9)], [6.4, up(-41.8)], [5.5, up(-43.4)], [3.9, up(-44.6)], [2.1, up(-43.8)], [1.6, up(-42.5)]], 0.02, "plain/canvas");
    patch(kit, m(0), m(k), [[3.1, up(-39.6)], [4.8, up(-39.6)], [4.6, up(-37.1)], [3.3, up(-36.6)]], 0.02, "plain/canvas");
    patch(kit, m(k), m(0), [[0.4, up(-46.9)], [2.6, up(-46.4)], [2.6, up(-44.2)], [0.4, up(-44.8)]], 0.02, "plain/canvas");
    kit.fine(() => { const p = kit.onWall(m(0), m(k)); kit.bar(p, 0.2, 9, up(-45.1), up(-44.75), 0.06, "plain/weathered"); });
    // The iron front of the Miles store beside the wall toward the corner.
    const c = at(-360.35, -570.1), d = at(-352.2, -575.07), n = span(c, d), q = kit.onWall(c, d);
    for (const [z0, z1, out] of [[-46.2, -45.75, 0.05], [-45.75, -45.3, 0.12], [-45.3, -45.05, 0.32]]) { kit.bar(q, 0, n, up(z0), up(z1), out, "plain/tan"); kit.quad(q(n, up(z0), -0.25), q(0, up(z0), -0.25), q(0, up(z1), -0.25), q(n, up(z1), -0.25), "plain/tan"); }
    for (const x of [2.55, 5.2, n - 0.5]) kit.box(along(c, d, x - 0.17, -0.2).concat(up(-51.4)), along(c, d, x + 0.17, 0.05).concat(up(-46.1)), "plain/tan");
    broken(kit, c, d, top([[0, -45], [2, -44.75], [5, -44.95], [n, -44.7]]), [], { thick: 0.3, foot: up(-45.1), rough: 0.3, step: 0.5, skin: "plain/cream" });
    // Brick from its walls in the lot to the west, down to a row of charred logs at the street.
    const W = (s, t) => at(north[0] - 0.509 * s - 0.861 * t, north[1] - 0.861 * s + 0.509 * t);
    const h = (s, t) => -53.15 + 0.35 * Math.exp(-((s - 15) ** 2) / 60) + 0.22 * Math.sin(s * 1.1 + t * 0.7) * Math.sin(t * 1.4) + 0.5 * Math.max(0, 1 - t / 3);
    rough(kit, W, [2, 29], [0.1, 12.5], (s, t) => up(h(s, t)), "tarroof/sandstone", 1.5);
    const inv = (u, v) => { const [x, y] = kit.world(u, v), dx = x - north[0], dy = y - north[1]; return [-0.509 * dx - 0.861 * dy, -0.861 * dx + 0.509 * dy]; };
    bricks(kit, 5200, () => W(kit.between(4, 28), kit.between(0.3, 12) * Math.sqrt(kit.rand())), (u, v) => up(h(...inv(u, v))), { skins: ["plain/cream", "plain/tan", "plain/sandstone", "plain/pinkbrick", "plain/canvas", "plain/weathered"], size: 1.3 });
    const I = (s, t) => W(s, -t), g = (s, t) => -52.7 + 0.2 * Math.max(0, 1 - Math.min(t, 9.9 - t) / 2.6) + 0.2 * Math.sin(s * 1.3 + t);
    rough(kit, I, [0.8, 29], [0.8, 9.1], (s, t) => up(g(s, t)), "tarroof/sandstone", 1.6);
    bricks(kit, 700, () => I(kit.between(1, 29), kit.between(0.7, 9.2)), (u, v) => { const [s, t] = inv(u, v); return up(g(s, -t)); }, { skins: dusty, size: 1.7 });
    kit.fine(() => {
      for (let i = 0; i < 16; i++) { const s = 25.5 + kit.rand() * 3, t = kit.between(0.5, 11), r = kit.between(0.2, 0.42), [x, y] = W(s, t), z = up(h(s, t)); if (i % 3) kit.beam([x, y, z + r * 0.7], [x + kit.between(-1.6, 1.6), y + kit.between(-0.6, 0.6), z + r], r, r, "timber/pile"); else kit.cylinder([x, y], z - 0.3, z + kit.between(0.5, 1.5), r * 0.8, r * 0.5, { sides: 7, skin: "timber/pile" }); }
      // A small tent of canvas by Post Street.
      const T = (x, y, z) => [...at(-374 + 0.86 * x + 0.5 * y, -511.3 - 0.5 * x + 0.86 * y), up(z)], low = -53, high = -50.4;
      for (const ring of [[[-2.6, -1.7, low], [2.5, -1.7, low], [2.2, 0, high], [-2.2, 0, high]], [[2.5, 1.7, low], [-2.6, 1.7, low], [-2.2, 0, high], [2.2, 0, high]], [[2.5, -1.7, low], [2.5, 1.7, low], [2.2, 0, high]], [[-2.6, 1.7, low], [-2.6, -1.7, low], [-2.2, 0, high]]]) kit.plane(ring.map((q) => T(...q)), "plain/white");
      // Wire and iron in a long pile before the backs of the stores.
      for (let i = 0; i < 170; i++) { const y = kit.between(-520, -496), x = -358.6 - kit.rand() * 3.4, z = up(-52.6 + 0.9 * kit.rand()), t = kit.rand() * 6.3, r = kit.between(0.4, 1.6), [u, v] = at(x, y); kit.beam([u, v, z], [u + r * Math.cos(t), v + r * Math.sin(t), z + kit.between(-0.3, 0.5)], 0.035, 0.035, kit.pick(["plain/iron", "plain/weathered", "plain/brown"])); }
    });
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
    // BN has it at its full length in June, with one flue over it.
    kit.during(1889.43, 1889.485, () => {
      const whole = (z0, z1) => [2.2, 4.4, 6.6, ...row.map(([l, r]) => (l + r) / 2), 21.8, 24, 26.2, 28.4].map((x) => ({ x: 30.3 - x, w: 1.1, z0: up(z0), z1: up(z1), arch: "low" }));
      broken(kit, q(30.3), q(0.2), [[0, up(-46)], [0.6, up(-42)], [1.6, up(-39)], [3.8, up(-39.2)], [4.6, up(-40.2)], [30.1, up(-40.4)]], [...whole(-45.4, -43.65), ...whole(-49.4, -47.1)], { thick: 0.42, foot: up(-51.6), rough: 0.1, step: 1.4, skin: PALE, inside: PALE });
      flue(kit, { at: (x, y) => [x, y], up }, ...q(22.8), -40.6, -39.4, 0.7);
    });
    kit.during(1889.485, 1891, () => {
    broken(kit, q(end), q(8.9), [[0, up(-42.8)], [10.6, up(-42.85)]], [...holes(-45.4, -43.65), ...holes(-49.4, -47.1)], { thick: 0.42, foot: up(-51.6), rough: 0.1, step: 1, skin: PALE, inside: PALE });
    broken(kit, q(24.1), q(end), [[0, up(-49.4)], [2.4, up(-48.4)], [4.6, up(-46.2)]], [], { thick: 0.42, foot: up(-51.6), rough: 0.5, step: 0.6, skin: PALE });
    // Toward the water only the ground floor stood, four dark openings under a white lintel.
    const a = q(32.8), b = q(24.1), p = kit.onWall(a, b);
    broken(kit, a, b, [[0, up(-49.05)], [8.7, up(-49.1)]], [0, 1, 2, 3].map((i) => ({ x: 1.1 + i * 2.15, w: 1.65, z0: up(-51.2), z1: up(-49.75), arch: "low" })), { thick: 0.6, foot: up(-51.8), rough: 0.08, skin: PALE, inside: DARK });
    kit.quad(p(0.1, up(-51.6), -1.4), p(8.6, up(-51.6), -1.4), p(8.6, up(-49.2), -1.4), p(0.1, up(-49.2), -1.4), "plain/black");
    kit.bar(p, -0.2, 8.9, up(-49.3), up(-49.02), 0.14, "plain/white");
    });
    // A long low wall a few steps south of it.
    broken(kit, f.at(-414.4, -599.5), f.at(-405.6, -609.4), [[0, up(-50.2)], [13.2, up(-50.3)]], [], { thick: 0.6, foot: up(-51.8), rough: 0.06, skin: "rubble/canvas", inside: "rubble/canvas" });
    const w = (s, t) => f.at(-389.1 + way[0] * s + 0.537 * t, -609 + way[1] * s + 0.843 * t), top = (s, t) => -51.2 + 1.1 * Math.max(0, 1 - Math.abs(t - 1.5) / 4) + 0.25 * Math.sin(s * 1.1 + t);
    rough(kit, w, [2, 34], [0.3, 8.6], (s, t) => up(top(s, t)), "tarroof/sandstone", 2);
    bricks(kit, 700, () => w(kit.between(3, 33), kit.between(0.5, 8.4)), (u, v) => { const [x, y] = kit.world(u, v), dx = x + 389.1, dy = y + 609; return up(top(way[0] * dx + way[1] * dy, 0.537 * dx + 0.843 * dy)); }, { skins: dusty, size: 1.6 });
  },
  // A roofless store east of Front Street, of which CV shows the side and the front.
  VQ0208(kit, f) {
    const trim = "plain/white", E = -277, foot = f.up(-49.6);
    wall(kit, f, "y", -543.5, [-310, E], [[-310, -39.1], [E, -38.95]], [], { skin: PALE, inside: DARK, rough: 0, step: 4, foot });
    const four = [[-536, -534.9], [-538.2, -537.1], [-540.4, -539.3], [-542.7, -541.5]];
    wall(kit, f, "x", -310, [-534.3, -543.5], [[-543.5, -39.1], [-534.3, -39.05]], [...windows(four, -42.95, -41.25), [-538.4, -534.7, -48.4, -45], [-543, -539.1, -48.4, -45]], { skin: PALE, inside: DARK, rough: 0, step: 4, foot, stringers: [[-543.5, -534.3, -44.9, -44.5, 0.25, trim], [-543.5, -534.3, -39.5, -39.3, 0.2, trim]] });
    wall(kit, f, "y", -534.3, [E, -310], [[-310, -39.05], [E, -39.2]], [], { skin: PALE, inside: DARK, rough: 0.2, step: 3, foot });
    wall(kit, f, "x", E, [-543.5, -534.3], [[-543.5, -39.1], [-534.3, -39.2]], [[-541, -539.8, -43.4, -41.3, "low"], [-538, -536.8, -43.4, -41.3, "low"]], { skin: PALE, inside: DARK, rough: 0.2, step: 3, foot });
    // The low store beside it: a long lintel on posts.
    const g = (y, z) => [...f.at(-310, y), f.up(z)];
    kit.beam(g(-534.3, -43.1), g(-518.4, -43.1), 0.4, 0.7, "plain/canvas");
    kit.beam(g(-534.3, -42.6), g(-518.4, -42.6), 0.5, 0.4, "plain/brown");
    for (let i = 0; i <= 7; i++) kit.box([...f.at(-310.2, -534 + i * 2.2 - 0.14), f.up(-49)], [...f.at(-309.8, -534 + i * 2.2 + 0.14), f.up(-43.4)], "plain/brown");
    wall(kit, f, "y", -518.4, [-284, -310], [[-310, -42.5], [-300, -43], [-290, -44.8], [-284, -45.6]], [], { skin: PALE, inside: DARK, rough: 0.4, step: 1.5, foot });
    // Plaster in the line of a stair on the south wall, and a white frame of two floors before it.
    kit.fine(() => {
      const a = f.at(-310, -543.5), b = f.at(E, -543.5), p = kit.onWall(a, b);
      patch(kit, a, b, [[8.2, foot], [13.6, f.up(-45)], [15.4, f.up(-41)], [16.6, f.up(-41)], [16.6, foot]], 0.02, "plain/cream");
      for (const [x0, x1, z0, z1] of [[14.4, 15.4, -49.4, -40.85], [19.4, 20.4, -49.4, -40.85], [14.4, 20.4, -41.5, -40.85], [14.4, 20.4, -45.2, -44.6]]) kit.bar(p, x0, x1, f.up(z0), f.up(z1), 0.35, trim);
    });
    // The stump of a brick front with narrow openings beyond it.
    wall(kit, f, "y", -546.6, [-289.5, -276], [[-289.5, -44.3], [-284, -44.4], [-276, -44.6]], [[-289, -288, -49, -45.2], [-287.3, -286.3, -49, -45.2], [-285, -283.6, -49, -45.2], [-280.4, -278.6, -49, -45.2]], { skin: DARK, inside: PALE, rough: 0.2, foot });
  },
  // What CV shows further north on Front Street in July: the wall of the empty cellars under the
  // walk, and the scaffold of a new house on the east side.
  VQ0214(kit, f) {
    wall(kit, f, "x", -329.4, [-449, -493.5], [[-493.5, -47.9], [-480, -47.5], [-449, -47.7]], [], { skin: "plain/canvas", inside: PALE, rough: 0.25, step: 2, foot: f.up(-53) });
    const xs = [-309, -306.2, -302.6, -299.4], ys = [-466, -461.4, -456.8, -452.2, -447.6, -443, -438.4, -432], zs = [-44.2, -41.8, -39.4, -37], wood = "timber/plank";
    for (const x of xs) for (const y of ys) { const q = f.at(x, y); kit.post(q, kit.ground(...q) - 0.2, f.up(-34.6 - 1.6 * kit.rand()), 0.13, wood); }
    for (const z of zs) {
      for (const x of xs) kit.beam([...f.at(x, ys[0] - 0.6), f.up(z)], [...f.at(x, ys[7] + 0.6), f.up(z + 0.1)], 0.06, 0.18, wood);
      for (const y of ys) kit.beam([...f.at(xs[0] - 0.5, y), f.up(z - 0.12)], [...f.at(xs[3] + 0.5, y), f.up(z - 0.12)], 0.06, 0.16, wood);
      kit.box([...f.at(-308.6, ys[0]), f.up(z + 0.1)], [...f.at(-307.5, ys[7]), f.up(z + 0.15)], "deck/plank", { under: true });
    }
    for (let i = 0; i < 7; i++) for (const x of [xs[0], xs[3]]) kit.beam([...f.at(x, ys[i]), f.up(zs[i % 3])], [...f.at(x, ys[i + 1]), f.up(zs[(i % 3) + 1])], 0.05, 0.14, wood);
  },
  // The corner of the Yesler-Leary Building in EE: brick on the burnt walks of both streets, poles,
  // timbers against the iron front and a plank up to the door of the bank.
  VQ0212(kit, f) {
    const { at, up } = f, dirt = "tarroof/sandstone", P = (x, y, z) => [...at(x, y), up(z)];
    // Along Yesler Avenue: s from the corner toward the water, t out from the wall.
    const m = (s, t) => at(-334.19 - 0.8546 * s - 0.5193 * t, -586.01 + 0.5193 * s - 0.8546 * t), back = (u, v) => { const [x, y] = kit.world(u, v), dx = x + 334.19, dy = y + 586.01; return [-0.8546 * dx + 0.5193 * dy, -0.5193 * dx - 0.8546 * dy]; };
    const h = (s, t) => -51.45 + 1.05 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t + 0.6) / 9))) * Math.min(1, Math.max(0, (s + 1) / 5)) + 0.14 * Math.sin(s * 1.7 + t) + 0.1 * Math.sin(t * 2.6 - s);
    rough(kit, m, [-2, 27], [0.2, 9.2], (s, t) => up(h(s, t)), dirt, 1.2);
    bricks(kit, 3100, () => m(kit.between(0.5, 27), kit.between(0.3, 9)), (u, v) => up(h(...back(u, v))), { skins: dusty, size: 1.25 });
    // Along Front Street: s to the north, t toward the middle of the street. A cellar first, then a heap.
    const n = (s, t) => at(-329.6 + t, -585.8 + s), bn = (u, v) => { const [x, y] = kit.world(u, v); return [y + 585.8, x + 329.6]; };
    const e = (s, t) => -51.7 + 0.12 * Math.sin(s * 1.9 + t) + 1.75 * Math.exp(-((s - 13.5) ** 2) / 32 - (t - 6.2) ** 2 / 8) + 0.9 * Math.exp(-((s - 23) ** 2) / 40 - (t - 5) ** 2 / 8);
    const top = (s, t) => { const [u, v] = n(s, t), bump = 0.25 * Math.sin(s * 1.9 + t) + 1.35 * Math.exp(-((s - 12) ** 2) / 60 - (t - 6.4) ** 2 / 9); return Math.max(up(e(s, t)), kit.ground(u, v) + bump - 0.1); };
    rough(kit, n, [-1, 31], [0.2, 9.8], (s, t) => top(s, t), dirt, 1.2);
    bricks(kit, 3100, () => n(kit.between(4, 31) - 3 * kit.rand(), 0.4 + 9.2 * Math.sqrt(kit.rand())), (u, v) => top(...bn(u, v)), { skins: dusty, size: 1.25 });
    // The pole in front of the frames and the pair by the heap. One leans on the other.
    kit.cylinder(at(-326.8, -586.6), up(-51.9), up(-44.4), 0.17, 0.09, { sides: 8, skin: "plain/pile" });
    kit.cylinder(at(-324.6, -579.7), up(-51.2), up(-45.45), 0.24, 0.2, { sides: 8, skin: "plain/pile" });
    kit.beam(P(-324.5, -580.2, -50.6), P(-323.7, -580.2, -45), 0.34, 0.34, "timber/pile");
    kit.cylinder(at(-326.4, -559), up(-51), up(-41), 0.15, 0.1, { sides: 7, skin: "timber/pile" });
    kit.cylinder(at(-324.8, -569), up(-51), up(-47.2), 0.17, 0.15, { sides: 7, skin: "timber/pile" });
    kit.cylinder(at(-339.6, -588.4), up(-51.6), up(-48.7), 0.17, 0.12, { sides: 7, skin: "plain/pile" });
    kit.cylinder(at(-343.5, -589.7), up(-51.6), up(-49.35), 0.09, 0.07, { sides: 6, skin: "timber/pile" });
    kit.fine(() => {
      kit.beam(P(-343.9, -589.6, -49.5), P(-343.1, -589.9, -49.5), 0.07, 0.07, "timber/pile");
      // The plank to the door of the bank with one more beside it.
      kit.beam(P(-335.6, -591.6, -51.3), P(-331.9, -586.3, -49.8), 0.55, 0.09, "timber/tan"); kit.beam(P(-334.3, -589.2, -50.75), P(-331.4, -586.2, -49.75), 0.4, 0.09, "timber/plank");
      kit.post(at(-333.5, -588.7), up(-51.5), up(-50.6), 0.3, "timber/pile");
      // Timbers that fell across the frames on Front Street.
      kit.beam(P(-328.7, -584.6, -51.2), P(-329.1, -575.8, -46.9), 0.16, 0.2, "plain/pile"); kit.beam(P(-328.9, -584.3, -48.9), P(-328.4, -579.8, -51.2), 0.18, 0.2, "plain/pile"); kit.beam(P(-328.8, -583.4, -49.2), P(-328.6, -580.6, -51.3), 0.12, 0.14, "plain/iron");
      kit.beam(P(-327.6, -586.6, -51.4), P(-326.9, -585.6, -50.4), 0.3, 0.05, "timber/cream");
      kit.box([...at(-327, -586.85), up(-50.45)], [...at(-326.7, -586.8), up(-49.95)], "plain/white");
      // Bars and a pipe in the opening of the door, seen from the street.
      for (const [y, z0, z1] of [[-583.9, -48.35, -48.2], [-583.9, -47.6, -47.3]]) kit.beam(P(-332.4, y, z0), P(-330.7, y, z1), 0.08, 0.14, "timber/plank");
      // The beam that had been the edge of the walk.
      kit.beam(P(-332.3, -595.8, -51.1), P(-323.7, -588, -50.95), 0.3, 0.3, "timber/plank"); kit.beam(P(-331.8, -595, -51.15), P(-327, -590.6, -51.1), 0.5, 0.08, "timber/tan");
      for (let i = 0; i < 60; i++) { const [u, v] = at(kit.between(-341, -316), kit.between(-606, -588)), z = kit.ground(u, v) + 0.03, t = kit.rand() * 6.3, l = kit.between(0.15, 1.1); kit.beam([u, v, z], [u + l * Math.cos(t), v + l * Math.sin(t), z], kit.between(0.05, 0.16), 0.05, kit.pick(["timber/pile", "timber/plank", "plain/iron"])); }
    });
  },
  // Commercial Street before the bank, from BN: burnt poles, a safe, a hydrant and the rails of the horse cars.
  VQ0213(kit, f) {
    const { at, up } = f, g = (x, y) => kit.ground(...at(x, y)), pile = "timber/pile";
    for (const [x, y, z, r0, r1] of [[-419.33, -654.78, -43.1, 0.15, 0.13], [-416.22, -654.08, -42.8, 0.13, 0.08], [-418.34, -655.5, -50.5, 0.15, 0.15], [-405.82, -668.77, -39.5, 0.105, 0.085]]) kit.cylinder(at(x, y), g(x, y) - 0.3, up(z), r0, r1, { sides: 9, skin: pile });
    kit.beam([...at(-404.91, -669.14), g(-404.91, -669.14) - 0.2], [...at(-406.07, -669.85), up(-39.6)], 0.16, 0.16, pile);
    // Rails, a little above the planks.
    const line = [[-424, -677.9], [-416.05, -666.8], [-411.7, -660.4], [-404.1, -649.4], [-385, -619.2]], off = (i, d) => { const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(4, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return at(line[i][0] - ((b[1] - a[1]) / l) * d, line[i][1] + ((b[0] - a[0]) / l) * d); };
    for (const d of [-0.6, 0.6]) for (let i = 0; i < 4; i++) { const a = off(i, d), b = off(i + 1, d); kit.beam([...a, kit.ground(...a) + 0.05], [...b, kit.ground(...b) + 0.05], 0.06, 0.06, "plain/iron"); }
    kit.fine(() => {
      // The safe, a metre high, with the lines of its door.
      kit.at({ at: at(-414.35, -653.55), z: g(-414.35, -653.55), turn: 13 }, () => { kit.box([-0.52, -0.42, 0.1], [0.52, 0.42, 1.15], "plain/weathered"); for (const x of [-0.4, 0.4]) kit.box([x - 0.08, -0.34, 0], [x + 0.08, 0.34, 0.1], "plain/iron"); const p = kit.onWall([-0.52, -0.42], [0.52, -0.42]); kit.bar(p, 0.1, 0.94, 0.2, 1.05, 0.02, "plain/iron"); kit.bar(p, 0.2, 0.84, 0.3, 0.95, 0.035, "plain/weathered"); });
      const w = [-420.47, -655.04], z = g(...w), q = at(...w);
      kit.cylinder(q, z, z + 0.62, 0.13, 0.12, { sides: 10, skin: "castiron/iron" }); kit.cylinder(q, z + 0.62, z + 0.82, 0.16, 0.05, { sides: 10, skin: "castiron/iron" }); kit.beam([q[0] - 0.25, q[1], z + 0.48], [q[0] + 0.25, q[1], z + 0.48], 0.12, 0.12, "castiron/iron");
      kit.beam([...at(-420.6, -654.7), z + 0.75], [...at(-419.2, -655.3), z + 0.05], 0.2, 0.14, pile); kit.beam([...at(-426, -650.4), z + 0.75], [...at(-423.4, -651.9), z + 0.1], 0.2, 0.1, "timber/plank");
      for (let i = 0; i < 90; i++) { const near = kit.chance(0.45), [u, v] = near ? at(kit.between(-424, -418), kit.between(-656, -650)) : at(kit.between(-428, -396), kit.between(-676, -650)), h = kit.ground(u, v) + 0.03, t = kit.rand() * 6.3, l = kit.between(0.1, near ? 0.7 : 0.9); if (h > up(-52)) kit.beam([u, v, h], [u + l * Math.cos(t), v + l * Math.sin(t), h + 0.02], kit.between(0.04, 0.14), 0.05, kit.pick([pile, "timber/plank", "plain/weathered"])); }
      // Wires that hang from the pole.
      for (const [a, b] of [[-0.35, 0.8], [-0.2, 0.2]]) kit.beam([...at(-405.9 + a, -668.7), up(-40.5)], [...at(-406 + a, -668.6 + b), g(-406, -668.6) + 0.1], 0.018, 0.018, "plain/iron", { ends: false });
    });
  },
};
register("atf-ruin-front-street", (kit, record) => ROW[record.id]?.(kit, site(kit, record)));

// ---- the lot of a new store on Second Avenue in the middle of June: a floor half laid,
// tables under a bare frame, and a board with the name of L. A. Treen. All from HK.
register("atf-ruin-new-floor", (kit, record) => {
  const { at: place, up } = site(kit, record), at = (x, y) => place(x - 1.42, y - 0.47), Z = -41.2, P = (x, y, z) => [...at(x, y), up(z)], pine = "timber/canvas", new2 = "timber/cream", old = "timber/pile";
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
  const { at: place, up } = site(kit, record), at = (x, y) => place(x - 0.7, y - 0.4), g = (x, y) => kit.ground(...at(x, y));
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

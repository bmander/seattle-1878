import * as T from "three";
import { UP, cross, doors, inner, stores } from "./powerPlan.js";
import { fitter, three } from "../mill/millParts.js";
import { FIRE, PI, about, boarding, both, chance, cos, glazing, inside, leaf, lights, max, min, order, piece, sin } from "./powerWalls.js";
import { officeDoors } from "./powerRooms.js";
// The doors in the walls. Only the two pairs for the cars move, by ropes at the starter's
// place. The others stand as they stand on a warm evening of work. That the car doors swing
// inward is ours: the walk of Fifth Street begins at the sill, and people pass there.
const [S0, S1] = inner.s, [L0, L1] = inner.l, flat = (x, y, z) => [x, y, z];
// A leaf that hangs at (s, l) and points along the angle a, from s toward l.
const hung = (s, l, foot, a) => (x, y, z) => [s + x * cos(a) - y * sin(a), l + x * sin(a) + y * cos(a), foot + z];
const deg = PI / 180;

// Planks held by ledges and a brace, on one side (way), with strap hinges at x = 0.
function batten(b, put, wide, high, { thick = 0.032, way = 1, paint = "board", tone = 1, ledges = [0.25, 0.5, 0.88], hinges = true, latch = true } = {}) {
  for (const y of [0, thick]) boarding(b, put, [0, wide], [0, high], { y, way: y ? 1 : -1, wide: 0.16, paint, tone, backed: false, gap: 0.002 });
  b.shade = tone * 0.5; for (const x of [0, wide]) piece(b, paint, put, [x, x], [0, thick], [0, high], 8); for (const z of [0, high]) piece(b, paint, put, [0, wide], [0, thick], [z, z], 16);
  const y = way > 0 ? [thick, thick + 0.028] : [-0.028, 0], out = way > 0 ? thick + 0.03 : -0.03;
  b.shade = tone * 0.9;
  for (const k of ledges) piece(b, paint, put, [0.05, wide - 0.05], y, about(high * k, 0.065));
  for (let i = 1; i < ledges.length; i++) { const [p, q] = [high * ledges[i - 1] + 0.065, high * ledges[i] - 0.065], lean = (x, d, z) => put(0.08 + x + ((wide - 0.3) * (z - p)) / (q - p), d, z); piece(b, paint, lean, [0, 0.14], y, [p, q]); }
  b.shade = 0.8;
  if (hinges) for (const k of [ledges[0], ledges.at(-1)]) {
    const z = high * k; piece(b, "iron", put, [-0.02, min(0.62, wide * 0.7)], order(out, out + way * 0.007), about(z, 0.022));
    for (const x of [0.1, 0.26, 0.42]) b.rod("worn", put(x, out, z), put(x, out + way * 0.014, z), 0.012, 0.01, 6, 3);
    b.rod("iron", put(-0.015, out, z - 0.05), put(-0.015, out, z + 0.05), 0.014, 0.014, 8);
  }
  if (latch) { piece(b, "iron", put, about(wide - 0.09, 0.02), order(out, out + way * 0.006), [high * 0.5 - 0.1, high * 0.5 + 0.1]); b.pipe("iron", [put(wide - 0.09, out, high * 0.5 - 0.07), put(wide - 0.09, out + way * 0.04, high * 0.5 - 0.05), put(wide - 0.09, out + way * 0.04, high * 0.5 + 0.05), put(wide - 0.09, out, high * 0.5 + 0.07)], 0.008, { bend: 0.02, n: 6 }); }
}
// A flat bar on brackets, and a door that hangs from it by two wheels.
function slides(b, put, [x0, x1], z, [d0, d1], { y = 0.05, slope = 0 } = {}) {
  const at = (x) => z + slope * (x - x0);
  b.shade = 0.8;
  piece(b, "iron", (x, d, h) => put(x, d, at(x) + h), [x0, x1], [y, y + 0.012], [-0.035, 0.035]);
  const n = max(2, Math.round((x1 - x0) / 0.8));
  for (let i = 0; i <= n; i++) { const x = x0 + 0.06 + ((x1 - x0 - 0.12) * i) / n; b.rod("iron", put(x, 0, at(x)), put(x, y + 0.012, at(x)), 0.02, 0.02, 8); b.rod("worn", put(x, y + 0.012, at(x)), put(x, y + 0.024, at(x)), 0.02, 0.017, 6, 3); }
  for (const x of [x0 + 0.02, x1 - 0.02]) piece(b, "iron", put, about(x, 0.012), [y, y + 0.07], [at(x) + 0.03, at(x) + 0.11]);
  for (const x of [d0, d1]) {
    const c = at(x) + 0.035 + 0.055;
    b.turned("cast", put(x, y - 0.008, c), put(x, y + 0.03, c), [[0, 0], [0, 0.075], [0.18, 0.075], [0.2, 0.055], [0.8, 0.055], [0.82, 0.075], [1, 0.075], [1, 0]], 20);
    b.rod("worn", put(x, y - 0.012, c), put(x, y + 0.05, c), 0.014, 0.014, 8);
    piece(b, "iron", put, about(x, 0.028), [y + 0.035, y + 0.045], [at(x) - 0.42, c + 0.04]);
  }
}

export function standing(panes) {
  const b = inside(5);
  // The half glazed doors of the offices, each left open in its own way.
  for (const [i, [p, q]] of officeDoors.entries()) leaf(b, hung(p + 0.02, -5.4 - 0.045, UP + 0.02, -[83, 88, 97][i] * deg), q - p - 0.04, 2.09, { glass: [2, 3], panes, y0: 0, tone: 0.78 });
  // The office door to the street, back against the wall of the window.
  const o = doors.office; leaf(b, hung(S0 + 0.03, o.l + o.wide / 2 - 0.03, UP + 0.02, -4 * deg), o.wide - 0.06, o.high - 0.07, { glass: [2, 3], panes, y0: -0.05, thick: 0.05, sill: 1.05, tone: 0.65 });
  b.shade = 0.6; // its frame, in the depth of the wall
  for (const x of [[o.l - o.wide / 2, o.l - o.wide / 2 + 0.03], [o.l + o.wide / 2 - 0.03, o.l + o.wide / 2]]) piece(b, "matched", flat, [0.1, S0], x, [UP, UP + o.high]);
  piece(b, "matched", flat, [0.1, S0], about(o.l, o.wide / 2), [UP + o.high - 0.03, UP + o.high]);
  // The people's door of the partition, open into the shop.
  leaf(b, hung(cross.windows + 0.08, doors.walk.l[1] - 0.01, UP + 0.02, 7 * deg), doors.walk.l[1] - doors.walk.l[0] - 0.04, doors.walk.high - 0.05, { glass: [3, 3], panes, y0: 0, tone: 0.7 });
  // Plank doors of the stairs and of the store, back against their walls.
  batten(b, hung(stores.landing.s[0] - 0.09, 0.93, UP + 0.02, 91.5 * deg), 1.42, 2.25, { way: 1, tone: 1.1 });
  batten(b, hung(58.43, stores.corner.l[1] + 0.1, UP + 0.02, 1.5 * deg), 1.18, 2.15, { way: 1, tone: 1.15 });
  // Two doors that slide along the partition, for the cars that go into the shop.
  const [c0, c1] = doors.shop.l, west = (x, y, z) => [cross.windows - 0.09 - y, x, z], wide = 1.79, high = doors.shop.high + 0.05;
  slides(b, west, [1.55, L1 - 0.02], UP + high + 0.12, [c0 - wide + 0.35, c0 - 0.3], { y: 0.03 });
  for (const x of [c1 + 0.3, c1 + wide - 0.35]) { const c = UP + high + 0.21; b.turned("cast", west(x, 0.022, c), west(x, 0.06, c), [[0, 0], [0, 0.075], [0.18, 0.075], [0.2, 0.055], [0.8, 0.055], [0.82, 0.075], [1, 0.075], [1, 0]], 20); piece(b, "iron", west, about(x, 0.028), [0.065, 0.075], [c - 0.55, c + 0.04]); }
  for (const x of [c0 - wide + 0.02, c1 - 0.02]) glazedLeaf(b, (u, y, z) => west(x + u, y + 0.015, UP + 0.03 + z), wide, high - 0.05, panes);
  // Out to the planked drive, both leaves swung over it.
  const [d0, d1] = doors.drive.s, half = (d1 - d0) / 2 - 0.02;
  batten(b, hung(d0 + 0.02, L1 + 0.43, UP + 0.03, 97 * deg), half, doors.drive.high - 0.06, { way: -1, paint: "green", tone: 1.5, ledges: [0.1, 0.5, 0.92] });
  batten(b, hung(d1 - 0.02, L1 + 0.43, UP + 0.03, 84 * deg), half, doors.drive.high - 0.06, { way: 1, paint: "green", tone: 1.5, ledges: [0.1, 0.5, 0.92] });
  b.shade = 0.7; b.block("floor", [d0 - 0.15, d1 + 0.15], [L1 - 0.004, L1 + 0.02], [UP + doors.drive.high, UP + doors.drive.high + 0.25], 0.004);
  // To the smithy a sliding door, to Sixth Street another, wide enough for the coal.
  const smith = (x, y, z) => [cross.smithy - 0.12 - y, x, z];
  slides(b, smith, [-0.7, 2.5], 2.5, [1.1, 2.1]);
  batten(b, (x, y, z) => smith(0.79 + x, 0.075 + y, 0.03 + z), 1.62, 2.36, { way: 1, hinges: false, tone: 0.8 });
  const east = (x, y, z) => [S1 - y, x, z], [k0, k1] = doors.stoke.l, w = k1 - k0 + 0.14;
  slides(b, east, [k0 - 0.1, k1 + w + 0.12], doors.stoke.high + 0.14, [k1 + 0.45, k1 + w - 0.35]);
  batten(b, (x, y, z) => east(k1 + 0.05 + x, 0.075 + y, 0.03 + z), w, doors.stoke.high + 0.04, { way: 1, hinges: false, tone: 0.75 });
  b.shade = 0.6; for (const [put, x, z] of [[smith, doors.smithy.l, doors.smithy.high], [east, doors.stoke.l, doors.stoke.high]]) piece(b, "iron", put, [x[0] - 0.12, x[1] + 0.12], [-0.02, 0.012], [z, z + 0.09]);
  return b;
}
// A tall leaf with glass in its upper third, framed and matched.
function glazedLeaf(b, put, wide, high, panes, { thick = 0.05, paint = "matched", tone = 0.65, brace = true, notch = null } = {}) {
  const box = (x, z, y = [0, thick]) => piece(b, paint, put, x, y, z), st = 0.14, z = [0, 0.24, high * 0.36, high * 0.36 + 0.16, high * 0.7, high * 0.7 + 0.13, high - 0.14, high], mid = [thick * 0.25, thick * 0.75];
  b.shade = tone;
  box([0, st], [0, high]);
  // The trolley wire runs over the meeting of the leaves, so their corners there are cut away.
  if (notch) { box([wide - st, wide], [0, high - notch[1]]); box([wide - st, wide - notch[0]], [high - notch[1], high]); } else box([wide - st, wide], [0, high]);
  for (const i of [0, 2, 4, 6]) box([st, wide - st], [z[i], z[i + 1]]);
  for (const [p, q] of [[z[1], z[2]], [z[3], z[4]]]) for (const [y, way] of [[mid[0], -1], [mid[1], 1]]) {
    boarding(b, put, [st, wide - st], [p, q], { y, way, wide: 0.1, paint, tone: tone * 0.9, backed: false, gap: 0.003 });
    if (brace) { b.shade = tone * 0.95; const d = order(y, way > 0 ? thick - 0.004 : 0.004); piece(b, paint, (x, e, h) => put(st + x + ((wide - 2 * st - 0.12) * (h - p)) / (q - p), e, h), [0, 0.12], d, [p, q]); }
  }
  b.shade = tone * 0.9;
  const [p, q, e, g] = [st, wide - st, z[5], z[6]];
  for (let i = 1; i < 4; i++) box(about(p + ((q - p) * i) / 4, 0.012), [e, g], mid);
  for (let j = 1; j < 3; j++) box([p, q], about(e + ((g - e) * j) / 3, 0.012), mid);
  panes.push(...lights((x, h) => put(x, thick / 2, h), [p, q], [e, g], 4, 3));
}

// The iron door of the fire wall: wood sheathed with tin, on a rail that falls toward the
// opening. A weight holds it open. When the fuse in its rope melts, the door shuts itself.
export function fireDoors() {
  const b = inside(5), put = (x, y, z) => [FIRE[0] - y, x, z], [l0, l1] = doors.fire.l, wide = l1 - l0 + 0.3, high = doors.fire.high + 0.08, slope = 0.055, x0 = l0 - 0.12, rail = (x) => 2.44 + slope * (x - x0);
  slides(b, put, [x0, l1 + wide + 0.25], 2.44, [l1 + 0.4, l1 + wide - 0.25], { slope });
  const at = (x, y, z) => put(l1 + 0.06 + x, 0.075 + y, 0.03 + slope * x + z), sheet = (nx, nz, y, way) => {
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const [p, q] = [i, i + 1].map((k) => (k * wide) / nx), [e, g] = [j, j + 1].map((k) => (k * high) / nz); b.shade = 0.62 + 0.35 * chance(i * 5 + j, way); b.face("tin", at(p, y, e), at(q, y, e), at(q, y, g), at(p, y, g)); b.shade = 0.5; piece(b, "tin", at, [q - 0.008, q + 0.008], order(y, y + way * 0.004), [e, g]); piece(b, "tin", at, [p, q], order(y, y + way * 0.004), about(g, 0.008)); }
  };
  sheet(3, 4, 0.07, 1); sheet(3, 4, 0, -1);
  b.shade = 0.6; for (const x of [0, wide]) piece(b, "tin", at, [x, x], [0, 0.07], [0, high], 8); piece(b, "tin", at, [0, wide], [0, 0.07], [high, high], 16);
  b.shade = 0.8; for (const z of [0.4, 1.2, 1.95]) { piece(b, "iron", at, [0.03, wide - 0.03], [0.074, 0.082], about(z, 0.025)); for (let i = 0; i < 7; i++) { const x = 0.1 + (i * (wide - 0.2)) / 6; b.rod("worn", at(x, 0.08, z), at(x, 0.093, z), 0.013, 0.009, 6, 3); } }
  b.pipe("iron", [at(0.14, 0.08, 0.95), at(0.14, 0.135, 0.98), at(0.14, 0.135, 1.2), at(0.14, 0.08, 1.23)], 0.011, { bend: 0.03, n: 7 });
  // The rope runs from the door over a wheel to the weight, with a link of fusible metal in it.
  const far = l1 + wide + 0.42, top = 2.78;
  b.turned("cast", put(far, 0.06, top), put(far, 0.095, top), [[0, 0], [0, 0.06], [0.15, 0.06], [0.3, 0.045], [0.7, 0.045], [0.85, 0.06], [1, 0.06], [1, 0]], 18); b.rod("iron", put(far, 0, top), put(far, 0.11, top), 0.013, 0.013, 8);
  const from = at(wide - 0.05, 0.09, high - 0.02); b.shade = 0.9;
  b.rod("rope", from, put(far - 0.02, 0.078, top + 0.045), 0.007, 0.007, 5, 0); b.rod("rope", put(far + 0.047, 0.078, top), put(far + 0.047, 0.078, 1.45), 0.007, 0.007, 5, 0);
  const m = from.map((v, i) => v + (put(far - 0.02, 0.078, top + 0.045)[i] - v) * 0.45); b.block("steel", about(m[0], 0.006), about(m[1], 0.04), about(m[2], 0.014), 0.003);
  b.turned("cast", put(far + 0.047, 0.078, 1.47), put(far + 0.047, 0.078, 1.14), [[0, 0.01], [0.04, 0.03], [0.1, 0.055], [1, 0.055]], 14, 3);
  // A guide on the floor keeps the foot of the door to the wall. The door of the oil room is
  // a plain plate, folded back.
  b.block("iron", [FIRE[0] - 0.17, FIRE[0] - 0.155], [l1 + 0.1, l1 + 0.22], [0, 0.12], 0.003);
  const [o0, o1] = doors.oil.s, oil = hung(o1 + 0.02, L0 + 0.02, 0.02, 4 * deg);
  b.shade = 0.75; piece(b, "iron", oil, [0, o1 - o0 - 0.02], [0.02, 0.028], [0, doors.oil.high - 0.03]);
  for (const z of [0.06, 0.88, 1.66]) piece(b, "iron", oil, [0, o1 - o0 - 0.02], [0.028, 0.04], about(z, 0.03));
  for (const x of [0.03, o1 - o0 - 0.05]) piece(b, "iron", oil, about(x, 0.03), [0.028, 0.038], [0, doors.oil.high - 0.03]);
  for (const z of [0.06, 0.88, 1.66]) b.studs("worn", Array.from({ length: 6 }, (_, i) => oil(0.1 + i * 0.155, 0.04, z)), [0, 1, 0], 0.011, 0.6);
  for (const z of [0.3, 1.4]) b.rod("iron", [o1 + 0.01, L0 + 0.03, z - 0.06], [o1 + 0.01, L0 + 0.03, z + 0.06], 0.016, 0.016, 8);
  b.pipe("iron", [oil(0.85, 0.028, 0.95), oil(0.85, 0.085, 0.97), oil(0.85, 0.085, 1.1), oil(0.85, 0.028, 1.12)], 0.009, { bend: 0.02, n: 6 });
  b.shade = 0.7; b.block("cast", [o0 - 0.14, o1 + 0.14], [L0 - 0.41, L0 + 0.006], [doors.oil.high, doors.oil.high + 0.11], 0.006);
  for (const x of [o0, o1]) b.box("iron", about(x, 0.012), [L0 - 0.02, L0 + 0.006], [0, doors.oil.high]);
  return b;
}

// --- The doors for the cars. Each pair hangs on strap hinges at the inner edge of its jambs
// and swings in. A rope from the starter's place runs over wheels to a quarter wheel on the
// leaf nearest to it, and a rope over the head takes the other leaf along.
const LEAF = 0.07, QUAD = 0.3, HEAD = 7.93; // the thickness, the radius of the quarter wheel, and the level of the ropes
const OVER = 8.13; // the rope from leaf to leaf, clear of the trolley wire and its pole
const ROPE = { s: 2.05, top: 7.8 }, ropeAt = [2.98, 1.82]; // north, south
const DROP = (QUAD * PI) / 2; // so much rope a quarter turn takes
export function carDoors(kit) {
  const f = fitter(kit), root = new T.Group(), leaves = [], places = {}, still = inside(5);
  root.name = "moves";
  kit.group.add(root);
  doors.cars.forEach((d, i) => {
    const name = i ? "doorB" : "doorA", half = d.wide / 2;
    places[name] = three([S0, d.l, UP + d.high / 2]);
    for (const side of both) {
      // side is that of the hinge. Shut, the leaf lies from there toward the middle.
      const hinge = [S0 + 0.012, d.l + side * half, UP], b = inside(5), panes = [];
      b.at = hinge;
      const put = (x, y, z) => [S0 + 0.004 - LEAF + y, d.l + side * (half - 0.008 - x), UP + 0.034 + z];
      glazedLeaf(b, put, half - 0.014, d.high - 0.05, panes, { thick: LEAF, paint: "green", tone: 1.35, notch: [0.04, 0.22] });
      b.shade = 0.85;
      for (const z of [0.42, 1.78, 3.2, 4.2]) {
        piece(b, "iron", put, [-0.01, 1.05], [LEAF, LEAF + 0.01], about(z, 0.03)); piece(b, "iron", put, [1.05, 1.12], [LEAF, LEAF + 0.008], about(z, 0.016));
        b.studs("worn", [0.12, 0.36, 0.6, 0.84, 1.0].map((x) => put(x, LEAF + 0.01, z)), [1, 0, 0], 0.014, 0.6);
        b.rod("iron", [hinge[0], hinge[1], UP + z - 0.04], [hinge[0], hinge[1], UP + z + 0.1], 0.02, 0.02, 10);
      }
      // Iron at the foot against the hubs, a bolt, a ring to pull.
      piece(b, "worn", put, [0.02, half - 0.04], [LEAF, LEAF + 0.006], [0.02, 0.24]); piece(b, "worn", put, [0.02, half - 0.04], [-0.006, 0], [0.02, 0.24]);
      b.rod("iron", put(half - 0.09, LEAF + 0.025, 0.02), put(half - 0.09, LEAF + 0.025, 1.05), 0.011, 0.011, 8); for (const z of [0.3, 0.6, 0.95]) piece(b, "iron", put, about(half - 0.09, 0.035), [LEAF, LEAF + 0.034], about(z, 0.014));
      b.ring("iron", put(half - 0.09, LEAF + 0.035, 1.35), [1, 0, 0], 0.06, 0.008, 18, 6); piece(b, "iron", put, about(half - 0.09, 0.03), [LEAF, LEAF + 0.03], about(1.41, 0.03));
      // The quarter wheel for the rope.
      const c = [hinge[0] + 0.03, hinge[1]], arc = Array.from({ length: 9 }, (_, k) => { const w = (k * PI) / 16; return [c[0] + QUAD * sin(w) * 0.98, c[1] - side * QUAD * cos(w)]; });
      b.shade = 0.8; b.cut("oak", "z", [HEAD - 0.022, HEAD + 0.022], [[c[0], c[1]], ...arc], { bevel: 0.004 });
      const node = kit.pivot(...hinge, root), mesh = kit.add(b, name + (side > 0 ? "North" : "South"), node);
      mesh.userData.at = hinge;
      const glass = glazing(panes, kit.glass, "doorPanes"); glass.position.sub(three(hinge)); node.add(glass);
      leaves.push({ node, turn: side * (PI / 2) * 0.985, i });
      // Pintles let into the wall.
      still.shade = 0.8; for (const z of [0.42, 1.78, 3.2, 4.2]) still.rod("iron", [hinge[0], hinge[1], UP + z - 0.12], [hinge[0], hinge[1], UP + z - 0.045], 0.024, 0.024, 10).box("iron", [S0 - 0.12, S0 + 0.03], order(hinge[1], hinge[1] + side * 0.02), [UP + z - 0.13, UP + z - 0.09]);
    }
    // Over the head runs the rope from leaf to leaf, crossed, so that they part together.
    for (const y of both) still.rod("rope", [S0 + 0.05 + QUAD * (y > 0 ? 0.16 : 0.9), d.l - half + 0.15, OVER + 0.02 * y], [S0 + 0.05 + QUAD * (y > 0 ? 0.9 : 0.16), d.l + half - 0.15, OVER + 0.02 * y], 0.008, 0.008, 5, 0);
  });
  // A bracket over the starter's place with the wheels of both ropes.
  const mid = 2.4, beam = [HEAD + 0.09, HEAD + 0.22];
  still.shade = 0.85;
  for (const l of [mid - 0.42, mid + 0.42]) { still.block("floor", [S0 - 0.02, ROPE.s + 0.14], about(l, 0.05), beam, 0.006); still.along = [1, 0, 0.75]; still.cut("floor", "l", about(l, 0.035), [[S0, beam[0] - 0.72], [S0, beam[0] - 0.56], [S0 + 0.78, beam[0]], [S0 + 0.98, beam[0]]]); still.along = null; }
  still.block("floor", about(ROPE.s, 0.05), [1.7, 3.1], [beam[0] - 0.1, beam[0]], 0.006);
  const ropes = ["doorA", "doorB"].map((name, i) => {
    const l = ropeAt[i], way = i ? -1 : 1, jamb = i ? doors.cars[1].l + 2 : doors.cars[0].l - 2, z = ROPE.top;
    // Two wheels: one that sends the rope down, one at the wall that leads it to the leaf.
    still.shade = 0.8;
    still.turned("cast", [ROPE.s - 0.05, l - 0.014, z + 0.1], [ROPE.s - 0.05, l + 0.014, z + 0.1], [[0, 0], [0, 0.055], [0.2, 0.055], [0.5, 0.045], [0.8, 0.055], [1, 0.055], [1, 0]], 18);
    for (const y of both) still.box("iron", about(ROPE.s - 0.05, 0.012), about(l + y * 0.022, 0.003), [z + 0.07, z + 0.14]);
    still.turned("cast", [S0 + 0.36, jamb - way * 0.2, HEAD - 0.014], [S0 + 0.36, jamb - way * 0.2, HEAD + 0.014], [[0, 0], [0, 0.055], [0.2, 0.055], [0.5, 0.045], [0.8, 0.055], [1, 0.055], [1, 0]], 18);
    still.shade = 1; still.rod("rope", [ROPE.s - 0.05, l, z + 0.148], [S0 + 0.36, jamb - way * 0.15, HEAD + 0.01], 0.009, 0.009, 6, 0).rod("rope", [S0 + 0.33, jamb - way * 0.155, HEAD], [S0 + 0.34, jamb + way * 0.02, HEAD], 0.009, 0.009, 6, 0);
    const rope = inside(5); rope.at = [ROPE.s, l, z + 0.1]; rope.rod("rope", [ROPE.s, l, z + 0.1], [ROPE.s, l, z - 0.9], 0.009, 0.009, 7, 0);
    const line = f.put(rope, name + "Rope", root), h = inside(6), at = [ROPE.s, l, 5.35];
    h.at = at;
    h.turned("ash", [at[0], l, at[2] - 0.13], [at[0], l, at[2] + 0.1], [[0, 0.012], [0.04, 0.026], [0.2, 0.03], [0.5, 0.024], [0.8, 0.029], [0.95, 0.024], [1, 0.012]], 14, 1);
    h.shade = 0.9; h.ball("rope", [at[0], l, at[2] - 0.15], 0.022, 6); h.shade = 1.2; h.turned(i ? "red" : "green", [at[0], l, at[2] - 0.03], [at[0], l, at[2] + 0.02], [[0, 0.0262], [1, 0.0275]], 14);
    const handle = f.put(h, name + "Handle", root);
    f.grab(name, handle, [ROPE.s, l, at[2] - 0.02], [0.24, 0.24, 0.5]);
    return { line, handle, y: handle.position.y, top: z + 0.1, z: at[2] };
  });
  kit.add(still, "doorGear");
  let was = [-1, -1];
  return {
    grabs: f.grabs, places,
    show({ north = 0, south = 0 } = {}) {
      if (north === was[0] && south === was[1]) return;
      was = [north, south];
      for (const q of leaves) q.node.rotation.y = q.turn * was[q.i];
      ropes.forEach((r, i) => { const down = DROP * was[i]; r.handle.position.y = r.y - down; r.line.scale.y = r.top - (r.z - down) - 0.08; });
    },
  };
}

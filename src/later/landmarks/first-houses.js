// The houses of the settlers along Commercial Street from 1853 on, that nobody drew. The survey
// of 1854 gives the place and the size of most, and nothing of their look.
//
// Grant tells of the town in 1855 that the good houses, with clapboards and white paint, "were
// quite few, the rest were shanties or cabins". So these are of what lay at hand and took an ax, a
// broadax or a froe and no money. docs/research/first-ground.md has the words of each source.
//
// "log-house"    round logs of fir, notched at the corners, chinked with moss or clay
// "hewn-house"   timbers squared with a broadax, as the town cut them for San Francisco
// "cedar-house"  a frame under boards four feet long, split from cedar with a froe
// "slab-house"   the slabs with their bark that Yesler's mill threw away, set on end. That anybody
//                built with them is a guess: he tells only of the wharf that he made of them
//
// Which house was of which, its doors, windows and chimney are chance. One frame does for all: the
// ridge runs along v, W is the span under it and L its length. Wall 0 is the gable at -v, then
// 1, 2 and 3 to the left about. Where the ridge runs along the street, wall 3 is the front.
import { barrel, chimney, courses, door, fit, pole, roofOfShakes, roundLogs, wood } from "./first-cabins.js";
import { register } from "./index.js";

const rect = (w, d) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
const bare = (kit, on, paint) => kit.facade({ on, paint, trim: "weathered", bays: 0, foot: "wall", lit: 0 });

// Turns the frame, and says where doors and windows are: for each wall a list of openings
// { x, y, w, h, door, cloth }. `glass` is the chance of a pane instead of oiled cloth.
function house(kit, record, { w, d }, { glass = 0.5, high = 2.35, pitch = 0.3 }, draw) {
  const across = record.ridge ? record.ridge !== "in" : w > d, W = across ? d : w, L = across ? w : d, front = across ? 3 : 0;
  const half = (record.storeys ?? 1) % 1 > 0, c = rect(W, L), long = (i) => (i % 2 ? L : W), holes = [[], [], [], []], side = kit.chance(0.5) ? 1 : -1;
  const tall = half ? high + 0.75 : high, rise = W * (half ? pitch + 0.06 : pitch);
  const light = (i, x, y = 1.05, wide = 0.6, up = 0.6) => holes[i].push({ x, y, w: wide, h: up, cloth: !kit.chance(glass) });
  const f = long(front), at = f * (0.5 + side * 0.13);
  holes[front].push({ x: at, y: 0, w: 0.95, h: 1.85, door: true });
  light(front, f * (0.5 - side * 0.25));
  if (f > 7.5) light(front, f * (0.5 + side * 0.37));
  // One more light on a flank, and in a long house a second door.
  const flank = (front + (side > 0 ? 1 : 3)) % 4, other = (flank + 2) % 4;
  light(flank, long(flank) * 0.4);
  if (long(flank) > 11) holes[flank].push({ x: long(flank) * 0.7, y: 0, w: 0.95, h: 1.85, door: true }), light(flank, long(flank) * 0.87);
  if (long(other) > 7.5) light(other, long(other) * 0.55);
  if (f > 11) holes[front].push({ x: f * (0.5 - side * 0.38), y: 0, w: 0.95, h: 1.85, door: true });
  if (half) for (const i of [0, 2]) light(i, W / 2, tall + 0.2, 0.6, 0.65);
  // The hearth is at a gable: behind, or at the end away from the door.
  const hearth = across ? (side > 0 ? 0 : 2) : 2;
  // A floor that lies above the slope has a few planks before its doors.
  const reach = (spec) => holes.forEach((list, i) => { for (const o of list) if (o.door) { const at = spec.on[i](o.x, 0, 0.16), out = [[0, -1], [1, 0], [0, 1], [-1, 0]][i]; if (kit.ground(at[0] + out[0] * 0.6, at[1] + out[1] * 0.6) < -0.22) kit.steps([at[0], at[1]], out, { wide: 1.1, skin: "plank" }); } });
  const spec = { W, L, c, long, holes, high: tall, rise, front, flank, side, hearth, on: c.map((a, i) => kit.onWall(a, c[(i + 1) % 4])) };
  // A light where the chimney stands would be behind it.
  holes[hearth] = holes[hearth].filter((o) => o.door || Math.abs(o.x - W / 2) > 1.2);
  kit.at({ turn: across ? 90 : 0 }, () => (draw(spec), reach(spec)));
}
const shell = (kit, { c, high, rise }, skin) => c.forEach((a, i) => kit.wall(a, c[(i + 1) % 4], high, skin, { gable: i % 2 ? 0 : rise, relief: false }));
const stones = (kit, { c }) => { for (const [u, v] of c) { const g = kit.ground(u, v); if (g > -0.9) kit.box([u - 0.24, v - 0.22, g - 0.2], [u + 0.22, v + 0.25, Math.max(g + 0.06, -0.06)], "rubble/granite"); } };
const smokes = (kit, { L, hearth }, top) => chimney(kit, [0, (hearth ? 1 : -1) * (L / 2)], [0, hearth ? 1 : -1], top);
function pipe(kit, { W, L, high, rise, side }) {
  kit.cylinder([side * W * 0.2, L * 0.18], high, high + rise + 0.75, 0.085, 0.085, { sides: 8, skin: "plain/iron" });
}
// What lies about a house: split wood, the block it was split on, chips, sometimes a barrel.
function yard(kit, { W, L, side, front, flank }) {
  const u = flank === 1 || (flank !== 3 && side > 0) ? 1 : -1;
  kit.fine(() => {
    if (front === 0) {
      wood(kit, -u * (W / 2 + 0.95) - 0.55, -u * (W / 2 + 0.95) + 0.55, L * 0.2);
      if (kit.chance(0.5)) barrel(kit, [u * (W / 2 + 0.45), -L / 2 + 0.5]);
    } else {
      wood(kit, W / 2 + 0.35, W / 2 + 1.5, L * 0.22);
      if (kit.chance(0.5)) barrel(kit, [-W / 2 - 0.45, side * (L / 2 - 0.5)]);
    }
    const b = front === 0 ? [u * (W / 2 + 1.3), L * 0.1] : [W / 2 + 1.5, -L * 0.2], g = kit.ground(...b);
    kit.cylinder(b, g - 0.1, g + 0.48, 0.3, 0.27, { sides: 9, skin: "plain/tan" });
    for (let i = 0; i < 26; i++) { const x = b[0] + kit.between(-1, 1), y = b[1] + kit.between(-1, 1), a = kit.between(0, 3.1), z = kit.ground(x, y) + 0.025; kit.beam([x, y, z], [x + 0.22 * Math.cos(a), y + 0.22 * Math.sin(a), z + 0.02], 0.08, 0.02, "plain/tan"); }
  });
}

register("log-house", (kit, record, { q }) => house(kit, record, q, { glass: 0.45 }, (s) => {
  const bark = kit.pick([["timber/plank", "timber/weathered"], ["timber/weathered", "timber/weathered", "timber/rived"], ["timber/pile", "timber/plank"]]);
  shell(kit, s, bare(kit, "log", "weathered"));
  roofOfShakes(kit, s.W, s.L, s.high, s.rise, { poles: true });
  smokes(kit, s, s.high + s.rise + 0.5);
  roundLogs(kit, s, { thick: kit.between(0.17, 0.22), skins: bark, chink: kit.pick(["plain/tan", "plain/tan", "plain/olive"]) });
  kit.fine(() => stones(kit, s));
  fit(kit, s, 0.13), yard(kit, s);
}));

register("hewn-house", (kit, record, { q }) => house(kit, record, q, { glass: 0.75, high: 2.45, pitch: 0.32 }, (s) => {
  const face = kit.pick([["timber/weathered", "timber/weathered", "timber/plank"], ["timber/rived", "timber/rived", "timber/weathered"]]), clay = kit.pick(["plain/canvas", "plain/tan"]);
  shell(kit, s, bare(kit, "log", "weathered"));
  roofOfShakes(kit, s.W, s.L, s.high, s.rise);
  smokes(kit, s, s.high + s.rise + 0.5);
  kit.fine(() => {
    const each = 0.3, gap = 0.06, foot = Math.min(0, ...s.c.map((p) => kit.ground(...p))), from = -each * Math.ceil(-foot / each);
    s.on.forEach((p, i) => {
      const long = s.long(i);
      kit.bar(p, 0, long, from, s.high, 0.05, clay, { ends: false, under: false });
      for (const [y, x0, x1, k] of courses(from, s.high - 0.05, each, long, s.holes[i])) {
        const out = kit.between(0.075, 0.105), skin = kit.pick(face), y1 = Math.min(s.high, y + each - gap);
        // The grain runs along the timber.
        kit.bar(p, x0, x1, y, y1, out - 0.004, skin);
        kit.quad(p(x1, y, out), p(x1, y1, out), p(x0, y1, out), p(x0, y, out), skin);
        // Every other timber goes through to the corner, where one sees its end, cut to half a dovetail.
        if ((k + i) % 2) for (const [x, way] of [[0, 1], [long, -1]]) if (x === 0 ? x0 <= 0 : x1 >= long) {
          const a = x - way * 0.1, b = x + way * 0.15, [l, r] = way > 0 ? [a, b] : [b, a], [hl, hr] = way > 0 ? [y1, y1 - 0.07] : [y1 - 0.07, y1];
          kit.quad(p(l, y, 0.112), p(r, y, 0.112), p(r, hr, 0.112), p(l, hl, 0.112), "plain/rived");
        }
      }
      // The gables are boarded up with split cedar.
      if (i % 2 === 0) for (let x = 0.05; x < long - 0.1; ) { const wide = kit.between(0.18, 0.32), m = Math.min(x + wide, long - 0.05), low = (t) => s.high + s.rise * (1 - Math.abs(t / (long / 2) - 1)) - 0.03; kit.quad(p(x, s.high - 0.06, 0.06), p(m - 0.012, s.high - 0.06, 0.06), p(m - 0.012, low(m), 0.06), p(x, low(x), 0.06), kit.pick(["timber/weathered", "timber/plank"])), (x = m); }
    });
    stones(kit, s);
  });
  fit(kit, s, 0.13), yard(kit, s);
}));

register("cedar-house", (kit, record, { q }) => house(kit, record, q, { glass: 0.6, high: 2.4, pitch: 0.32 }, (s) => {
  const look = kit.pick([["timber/rived", "timber/rived", "timber/rived", "timber/weathered"], ["timber/weathered", "timber/weathered", "timber/rived"]]);
  // Chance falls once for the shell and once for the detail, so what both need comes before any detail.
  const stove = kit.chance(0.5);
  shell(kit, s, bare(kit, "clapboard", "weathered"));
  roofOfShakes(kit, s.W, s.L, s.high, s.rise);
  if (!stove) smokes(kit, s, s.high + s.rise + 0.5); else pipe(kit, s);
  kit.fine(() => {
    const each = 0.19, foot = Math.min(0, ...s.c.map((p) => kit.ground(...p))), from = -each * Math.ceil(-foot / each);
    s.on.forEach((p, i) => {
      const long = s.long(i), top = i % 2 ? s.high : s.high + s.rise;
      for (const [y, a, b, k] of courses(from, top - 0.1, each, long, s.holes[i], 0)) {
        const in0 = Math.max(0, ((y + each - s.high) / s.rise) * (long / 2)), l = Math.max(a, in0), r = Math.min(b, long - in0);
        for (let x = l - (l === in0 || l === a ? ((k * 0.47) % 1) * 1.1 : 0); x < r; x += 1.2) {
          const x0 = Math.max(l, x), x1 = Math.min(r, x + 1.19), dip = kit.between(0, 0.02), out = kit.between(0.045, 0.06);
          if (x1 - x0 < 0.03) continue;
          kit.quad(p(x1, y - dip, out), p(x1, y + each, 0.02), p(x0, y + each, 0.02), p(x0, y - dip, out), kit.pick(look));
          kit.quad(p(x0, y - dip, 0), p(x1, y - dip, 0), p(x1, y - dip, out), p(x0, y - dip, out), "plain/pile");
        }
      }
      for (const x of [0, long - 0.1]) kit.bar(p, x, x + 0.1, from, s.high, 0.075, "timber/weathered", { top: false });
    });
  });
  fit(kit, s, 0.09), yard(kit, s);
}));

register("slab-house", (kit, record, { q }) => house(kit, record, q, { glass: 0.5, high: 2.3, pitch: 0.24 }, (s) => {
  const { W, L, high, rise } = s;
  shell(kit, s, bare(kit, "boards", "plank"));
  kit.gable([-W / 2, -L / 2, W / 2, L / 2], high, rise, { along: "v", over: 0.3, skin: "boards/weathered", trim: "weathered", deep: 0.06 });
  pipe(kit, s);
  kit.fine(() => {
    const slab = (p, x0, x1, y0, y1, out, skin) => {
      const m = (x0 + x1) / 2, k = (x1 - x0) * 0.24, edge = [[x0, 0.015], [m - k, out], [m + k, out], [x1, 0.015]];
      for (let i = 0; i < 3; i++) { const [a, g] = edge[i], [b, h] = edge[i + 1]; kit.quad(p(a, y0, g), p(b, y0, h), p(b, y1(b), h), p(a, y1(a), g), skin); }
    };
    s.on.forEach((p, i) => {
      const long = s.long(i), foot = Math.min(-0.1, ...s.c.map((q) => kit.ground(...q))) - 0.1, roof = (x) => high - 0.02 + (i % 2 ? 0 : rise * (1 - Math.abs(x / (long / 2) - 1)));
      kit.bar(p, 0, long, foot, high - 0.03, 0.01, "plain/pile", { ends: false, under: false });
      for (let x = 0; x < long - 0.05; ) {
        const x1 = Math.min(long, x + kit.between(0.2, 0.36)), skin = kit.pick(["timber/pile", "timber/plank", "timber/pile", "timber/weathered"]), hole = s.holes[i].find((o) => x1 > o.x - o.w / 2 && x < o.x + o.w / 2), out = kit.between(0.05, 0.085);
        if (!hole) slab(p, x, x1 - 0.012, foot, roof, out, skin);
        else {
          if (hole.y > 0.2) slab(p, x, x1 - 0.012, foot, () => hole.y, out, skin);
          slab(p, x, x1 - 0.012, hole.y + hole.h, roof, out, skin);
        }
        x = x1;
      }
    });
    // Slabs over the seams of the roof boards.
    const over = 0.3, drop = (over * rise) / (W / 2);
    for (const t of [-1, 1]) for (let v = -L / 2 - 0.2; v < L / 2 + 0.2; v += 0.31) pole(kit, [t * (W / 2 + over), v, high - drop + 0.02], [0, v, high + rise + 0.02], 0.05, 0.04, kit.pick(["timber/plank", "timber/weathered"]), 4);
  });
  fit(kit, s, 0.1), yard(kit, s);
}));

// The log cabins of 1852 and 1853.
//
// "log-cabin" is one builder for all of them. Those who lived in them tell of walls of logs, a
// roof of shakes held down by poles, a chimney of sticks and clay, one room and hardly a window.
// Emily Denny, who was a child in them, has round logs of fir about six inches thick, and doors of
// thick hewn boards cut across on a slant. A cabin was about 16 feet square with walls of about
// eight feet. None was drawn or photographed, so where the door and the chimney of each one were is chance.
// "maynard-store" is the one with a measure: 18 by 26 feet, with an attic in its front half.
import { register } from "./index.js";

const log = (kit) => kit.facade({ on: "log", paint: "weathered", trim: "weathered", bays: 0, foot: "wall", lit: 0 });
const bark = "timber/weathered", raw = "boards/rived", clay = "plain/tan", dark = "plain/black";
const rect = (w, d) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];

// A round stick from one place to another, thinner at its end. The end grain is light.
export function pole(kit, a, b, r0, r1, skin, sides = 6, butt = "plain/tan") {
  const d = [0, 1, 2].map((i) => b[i] - a[i]), l = Math.hypot(...d) || 1, e = d.map((x) => x / l), flat = Math.hypot(e[0], e[1]);
  const g = flat > 1e-4 ? [e[1] / flat, -e[0] / flat, 0] : [1, 0, 0], h = [g[1] * e[2] - g[2] * e[1], g[2] * e[0] - g[0] * e[2], g[0] * e[1] - g[1] * e[0]];
  const ring = (o, r) => Array.from({ length: sides }, (_, i) => { const t = ((i + 0.5) / sides) * 2 * Math.PI; return [0, 1, 2].map((j) => o[j] + r * (Math.cos(t) * g[j] + Math.sin(t) * h[j])); });
  const p = ring(a, r0), q = ring(b, r1);
  for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; kit.quad(q[i], q[j], p[j], p[i], skin); }
  if (butt) kit.plane(p, butt), kit.plane([...q].reverse(), butt);
}
// The courses of a wall from one height to another, each in the pieces that its openings leave:
// [foot, from, to, number]. over is how far a course runs past the corners.
export function* courses(from, to, each, long, holes = [], over = 0) {
  for (let k = 0, y = from; y < to - 1e-6; k++, y = from + k * each) {
    let x = -over;
    for (const o of holes.filter((o) => y + each > o.y + 0.03 && y < o.y + o.h - 0.03).sort((a, b) => a.x - b.x)) {
      if (o.x - o.w / 2 > x) yield [y, x, o.x - o.w / 2, k];
      x = o.x + o.w / 2;
    }
    if (x < long + over) yield [y, x, long + over, k];
  }
}
// Round logs before the plain shell, which stays for whoever is far away. Two walls lie half a log
// higher than the others, where the notches hold them, and every end runs past its corner.
// In a gable the logs grow shorter toward the ridge, and carry the poles under the roof.
export function roundLogs(kit, { W, L, c, long, high, rise, holes, on }, { thick = 0.2, skins = ["timber/weathered"], chink = "plain/tan" } = {}) {
  kit.fine(() => {
    const r = thick * 0.53, foot = Math.min(0, ...c.map((p) => kit.ground(...p))), low = -thick * Math.ceil(-foot / thick);
    on.forEach((p, i) => {
      const wide = long(i), gable = i % 2 === 0, lift = gable ? 0 : thick / 2;
      kit.bar(p, 0, wide, low, high, r * 0.3, chink, { ends: false, top: false, under: false });
      if (gable) kit.plane([p(0, high, r * 0.3), p(wide, high, r * 0.3), p(wide / 2, high + rise, r * 0.3)], chink);
      for (const [y, x0, x1] of courses(low + lift, high - thick * 0.4, thick, wide, holes[i], 0)) {
        const z = y + thick / 2, a = x0 <= 0 ? -kit.between(0.16, 0.34) : x0, b = x1 >= wide ? wide + kit.between(0.16, 0.34) : x1, k = r * kit.between(0.9, 1.06), m = r * kit.between(0.86, 1.02);
        pole(kit, p(a, z, 0), p(b, z, 0), k, m, kit.pick(skins));
      }
      if (gable) for (let y = low + Math.ceil((high - thick * 0.4 - low) / thick - 1e-6) * thick; y < high + rise - thick * 1.2; y += thick) {
        const s = (wide / 2) * ((y + thick - high) / rise), at = [s, wide - s], cut = holes[i].find((o) => y + thick > o.y && y < o.y + o.h), skin = kit.pick(skins);
        for (const [x0, x1] of cut ? [[at[0], cut.x - cut.w / 2], [cut.x + cut.w / 2, at[1]]] : [at]) if (x1 > x0 + 0.05) pole(kit, p(x0, y + thick / 2, 0), p(x1, y + thick / 2, 0), r, r, skin);
      }
    });
    // A wall longer than a log that men can lift is two, which meet at a cross wall.
    for (const i of [0, 1, 2, 3]) if (long(i) > 10.5) for (let y = low + thick; y < high - thick; y += thick) {
      const x = long(i) / 2 + 0.01, p = on[i];
      if (!holes[i].some((o) => Math.abs(o.x - x) < o.w / 2 + 0.2 && y + thick > o.y && y < o.y + o.h)) pole(kit, p(x, y, 0), p(x, y, kit.between(0.22, 0.34)), r, r, kit.pick(skins));
    }
    for (const k of [0.06, 0.5, 0.96]) for (const s of k > 0.9 ? [1] : [-1, 1]) {
      const u = s * (W / 2) * (1 - k) * (k > 0.9 ? 0 : 1), z = high + rise * (k > 0.9 ? 1 : k) - r * 1.1;
      pole(kit, [u, -L / 2 - 0.42, z], [u, L / 2 + 0.42, z], r * 0.8, r * 0.75, kit.pick(skins));
    }
  });
}
// Shakes four feet long in courses. No two are as wide or end at one height. With poles, which lie
// on every course and keep it down where there are no nails.
export function roofOfShakes(kit, w, d, high, rise, { poles = false, over = 0.38 } = {}) {
  kit.gable([-w / 2, -d / 2, w / 2, d / 2], high, rise, { along: "v", over, skin: "boards/weathered", trim: "weathered", deep: 0.05 });
  const slope = rise / (w / 2), half = w / 2 + over, at = (s, k, v, up) => [s * half * (1 - k), v, high + rise - half * (1 - k) * slope + up];
  kit.fine(() => {
    const n = Math.max(3, Math.round(Math.hypot(half, half * slope) / 0.82)), v0 = -d / 2 - over - 0.03, v1 = d / 2 + over + 0.03;
    for (const s of [-1, 1]) {
      for (let i = 0; i < n; i++) for (let v = v0; v < v1 - 0.04; ) {
        const e = Math.min(v1, v + kit.between(0.13, 0.27)), m = e - 0.012, k0 = i / n - kit.between(0, 0.05) / n - (i ? 0 : 0.02), k1 = Math.min(1, (i + 1) / n + 0.02), up = kit.between(0.055, 0.075);
        const skin = kit.pick(["timber/weathered", "timber/weathered", "timber/rived", "timber/weathered", "timber/plank"]), [a, b] = s > 0 ? [v, m] : [m, v];
        kit.quad(at(s, k0, a, up), at(s, k0, b, up), at(s, k1, b, 0.025), at(s, k1, a, 0.025), skin);
        kit.quad(at(s, k0, a, 0.01), at(s, k0, b, 0.01), at(s, k0, b, up), at(s, k0, a, up), "plain/pile");
        v = e;
      }
      if (poles) for (let i = 0; i < n; i++) pole(kit, at(s, (i + 0.3) / n, v0 - kit.between(0.05, 0.3), 0.115), at(s, (i + 0.3) / n, v1 + kit.between(0.05, 0.3), 0.115), 0.055, 0.045, pick(kit));
    }
  });
}
const pick = (kit) => kit.pick(["timber/weathered", "timber/plank", "timber/pile"]);
// A stack of split sticks laid crosswise in clay, wide at the hearth. way is out from the wall at [u, v].
export function chimney(kit, [u, v], way, top) {
  const g = Math.min(0, kit.ground(u, v)) - 0.2, at = (o, a) => (way[0] ? [u + way[0] * o, v + a] : [u + a, v + way[1] * o]);
  const block = (wide, deep, z0, z1, skin, more) => { const p = at(0, -wide / 2), q = at(deep, wide / 2); kit.box([Math.min(p[0], q[0]), Math.min(p[1], q[1]), z0], [Math.max(p[0], q[0]), Math.max(p[1], q[1]), z1], skin, more); };
  block(1.5, 0.75, g, 1.5, "log/plank"), block(1.05, 0.66, 1.5, 1.95, clay), block(0.66, 0.58, 1.95, top, "log/plank");
  kit.fine(() => {
    block(0.4, 0.36, top, top + 0.02, dark);
    // The crib: sticks along the two sides and across the front by turns, thicker below.
    const crib = (wide, deep, z0, z1, t) => {
      for (let z = z0 + t / 2, i = 0; z < z1; z += t, i++) {
        const skin = kit.pick(["timber/plank", "timber/weathered", "timber/rived"]), j = () => kit.between(0.03, 0.09);
        if (i % 2) for (const s of [-1, 1]) kit.beam([...at(0, (s * wide) / 2), z], [...at(deep + j(), (s * wide) / 2), z], t * 0.9, t * 0.86, skin);
        else kit.beam([...at(deep, -wide / 2 - j()), z], [...at(deep, wide / 2 + j()), z], t * 0.9, t * 0.86, skin);
      }
    };
    crib(1.5, 0.75, g, 1.5, 0.14), crib(0.66, 0.58, 1.95, top, 0.075);
  });
}
// A door of thick boards hewn with an ax, cut across so that the upper half opens by itself. The cut
// is slanted. out is how far the frame stands before the shell, past the logs.
export function door(kit, p, x, high = 1.85, out = 0.13) {
  kit.bar(p, x - 0.48, x + 0.48, 0, high, 0.04, raw);
  kit.fine(() => {
    for (let i = 0; i < 4; i++) kit.bar(p, x - 0.47 + i * 0.236, x - 0.25 + i * 0.236, 0.02, high, kit.between(0.05, 0.062), kit.pick(["timber/rived", "timber/weathered"]));
    kit.quad(p(x - 0.48, high * 0.5, 0.066), p(x + 0.48, high * 0.6, 0.066), p(x + 0.48, high * 0.6 + 0.03, 0.066), p(x - 0.48, high * 0.5 + 0.03, 0.066), dark);
    for (const y of [0.2, 0.74, 1.26, high - 0.2]) kit.bar(p, x - 0.45, x + 0.45, y, y + 0.09, 0.085, bark);
    for (const s of [-0.58, 0.48]) kit.bar(p, x + s, x + s + 0.1, 0, high + 0.06, out, bark);
    kit.bar(p, x - 0.66, x + 0.66, high, high + 0.14, out + 0.02, bark), kit.bar(p, x - 0.58, x + 0.58, -0.08, 0.03, out + 0.04, bark);
    // The latch string.
    kit.bar(p, x + 0.33, x + 0.345, 0.82, 1.06, 0.095, "plain/canvas");
  });
}
// A small light: four panes, or cotton cloth in place of glass.
export function pane(kit, p, x, y, wide = 0.55, high = 0.5, { out = 0.13, cloth = false } = {}) {
  kit.bar(p, x - wide / 2 - 0.07, x + wide / 2 + 0.07, y - 0.07, y + high + 0.07, 0.04, bark);
  kit.fine(() => {
    kit.bar(p, x - wide / 2, x + wide / 2, y, y + high, 0.055, cloth ? "plain/canvas" : "glass/black");
    for (const s of [-1, 1]) kit.bar(p, x + (s * wide) / 2 - (s < 0 ? 0.08 : 0), x + (s * wide) / 2 + (s < 0 ? 0 : 0.08), y - 0.07, y + high + 0.07, out, bark);
    for (const z of [y - 0.08, y + high]) kit.bar(p, x - wide / 2 - 0.1, x + wide / 2 + 0.1, z, z + 0.08, out + 0.01, bark);
    if (!cloth) kit.bar(p, x - 0.014, x + 0.014, y, y + high, 0.07, bark), kit.bar(p, x - wide / 2, x + wide / 2, y + high / 2 - 0.014, y + high / 2 + 0.014, 0.07, bark);
  });
}
// Puts the doors and lights into the openings of a house.
export function fit(kit, { on, holes }, out) {
  holes.forEach((list, i) => { for (const o of list) o.door ? door(kit, on[i], o.x, o.h, out) : pane(kit, on[i], o.x, o.y, o.w, o.h, { out, cloth: o.cloth }); });
}
// The frame that roundLogs() wants, of a house with its front at -v.
export const logFrame = (kit, w, d, high, rise, holes = [[], [], [], []]) => { const c = rect(w, d); return { W: w, L: d, c, long: (i) => (i % 2 ? d : w), high, rise, holes, on: c.map((a, i) => kit.onWall(a, c[(i + 1) % 4])) }; };
// Walls of logs that cross at the corners, under a gable over the first and the third of them.
export function walls(kit, w, d, high, rise, holes) {
  const c = rect(w, d), skin = log(kit);
  c.forEach((a, i) => kit.wall(a, c[(i + 1) % 4], high, skin, { gable: i % 2 ? 0 : rise }));
  roundLogs(kit, logFrame(kit, w, d, high, rise, holes), { thick: 0.2, skins: ["timber/weathered", "timber/plank", "timber/weathered"] });
}
export const shakes = (kit, w, d, high, rise) => roofOfShakes(kit, w, d, high, rise, { poles: true });
export const wood = (kit, u0, u1, v) => {
  for (let z = 0; z < 0.75; z += 0.16) for (let u = u0; u < u1; u += 0.17) { const g = kit.ground(u, v) + 0.08 + z; kit.beam([u, v - 0.22, g], [u, v + 0.22, g], 0.15, 0.15, kit.chance(0.35) ? "timber/plank" : bark); }
};
export function barrel(kit, [u, v], z = kit.ground(u, v)) {
  const r = 0.27, h = 0.78;
  kit.lathe([u, v], [[r * 0.86, z], [r, z + h * 0.35], [r, z + h * 0.65], [r * 0.86, z + h], [0, z + h - 0.02]], { sides: 9, skin: "boards/tan" });
  for (const k of [0.16, 0.76]) kit.cylinder([u, v], z + h * k, z + h * k + 0.06, r * 1.01, r * 1.01, { sides: 9, skin: "timber/pile", cap: false });
}

register("log-cabin", (kit, record, { q: { w, d } }) => {
  const high = 2.35, rise = w * 0.27, side = kit.chance(0.5) ? 1 : -1, mid = w / 2;
  const light = (x, cloth) => ({ x, y: 1.1, w: 0.55, h: 0.5, cloth }), flank = [light(d * 0.55, true)];
  const holes = [[{ x: mid + side * w * 0.12, y: 0, w: 0.95, h: 1.85, door: true }, light(mid - side * w * 0.27, false)], side > 0 ? flank : [], [], side > 0 ? [] : flank];
  walls(kit, w, d, high, rise, holes), shakes(kit, w, d, high, rise);
  chimney(kit, [0, d / 2], [0, 1], high + rise + 0.55);
  fit(kit, logFrame(kit, w, d, high, rise, holes), 0.13);
  kit.fine(() => {
    wood(kit, side * (w / 2 + 0.95) - 0.6, side * (w / 2 + 0.95) + 0.6, d * 0.18);
    // The block with its axe, the wash tub, a bench.
    const b = [-side * (w / 2 + 1.2), -d / 2 - 1.1], g = kit.ground(...b);
    kit.cylinder(b, g - 0.1, g + 0.5, 0.3, 0.28, { sides: 9, skin: "plain/tan" });
    kit.beam([b[0], b[1], g + 0.52], [b[0] + 0.55, b[1] + 0.1, g + 0.95], 0.04, 0.04, "timber/plank");
    kit.beam([b[0] - 0.05, b[1], g + 0.47], [b[0] + 0.1, b[1], g + 0.62], 0.03, 0.14, "plain/iron");
    const s = [mid - side * w * 0.27 - w / 2, -d / 2 - 0.35], z = kit.ground(...s) + 0.45;
    kit.beam([s[0] - 0.6, s[1], z], [s[0] + 0.6, s[1], z], 0.3, 0.06, "timber/plank");
    for (const x of [-0.5, 0.5]) kit.beam([s[0] + x, s[1], z - 0.6], [s[0] + x, s[1], z], 0.1, 0.1, bark);
  });
});

register("maynard-store", (kit, record, { q: { w, d } }) => {
  const high = 2.95, rise = w * 0.3;
  // The attic in the front half has its light in the gable.
  const light = (x, y, wide, tall) => ({ x, y, w: wide, h: tall });
  const holes = [[{ x: w / 2, y: 0, w: 0.95, h: 1.95, door: true }, ...[-1, 1].map((s) => light(w / 2 + s * w * 0.31, 0.95, 0.75, 0.8)), light(w / 2, high + 0.25, 0.6, 0.6)], [light(d * 0.62, 1.05, 0.6, 0.6)], [], []];
  walls(kit, w, d, high, rise, holes), shakes(kit, w, d, high, rise);
  chimney(kit, [0, d / 2], [0, 1], high + rise + 0.5);
  const front = kit.onWall([-w / 2, -d / 2], [w / 2, -d / 2]);
  fit(kit, logFrame(kit, w, d, high, rise, holes), 0.13);
  kit.fine(() => {
    kit.bar(front, w * 0.12, w * 0.88, 2.25, 2.66, 0.15, raw);
    kit.letters("SEATTLE EXCHANGE", [-w * 0.35, -d / 2 - 0.17], [w * 0.35, -d / 2 - 0.17], 2.33, 0.26, { ink: "black", board: "tan" });
    // Salmon in barrels, on their way to San Francisco.
    for (let i = 0; i < 7; i++) barrel(kit, [w / 2 + 0.55 + 0.6 * (i % 2), -d / 2 + 0.6 + 0.62 * Math.floor(i / 2)]);
    barrel(kit, [-w * 0.36, -d / 2 - 0.45]);
    for (const [x, s] of [[w * 0.3, 0.5], [w * 0.4, 0.36]]) { const g = kit.ground(x, -d / 2 - 0.4); kit.box([x - s / 2, -d / 2 - 0.4 - s / 2, g - 0.05], [x + s / 2, -d / 2 - 0.4 + s / 2, g + s * 0.8], raw); }
    wood(kit, -w / 2 - 1.5, -w / 2 - 0.5, d * 0.2);
  });
});

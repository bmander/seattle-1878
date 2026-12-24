import { plate } from "../machinery/workshop.js";
import { dormer, eave, face, first, gable, half, last, mid, north, ridge, slope, south, truss, trusses } from "./hallPlan.js";
import { NIGHT } from "./hallRooms.js";
import { PI, WOOD, cos, lining, sin, toned } from "./hotelWood.js";
// The open roof of the dining hall: plaster between the rafters, two dormers, and four trusses
// of dark boards with a great arch in each. Their outline is drawn from the photograph, seen
// square on. Ribs along the edges are ours, for it shows them only as one dark shape.
const CEILING = "lime";

function skin(b, panes, kit) {
  const top = (y) => [mid, y, ridge], up = (h) => eave + slope * h, d = dormer, open = (d.eave - eave) / slope, tip = (d.ridge - eave) / slope;
  for (const s of [-1, 1]) {
    // A point of the slope: along the hall, and in from the wall.
    const at = (y, h, z = up(h)) => [mid + s * (half - h), y, z], face = (...p) => b.face(CEILING, ...(s > 0 ? p.reverse() : p));
    const [y0, y1] = [d.y - d.half, d.y + d.half];
    face(at(y0, 0), at(y0, half), at(first, half), at(first, 0));
    face(at(last, 0), at(last, half), at(y1, half), at(y1, 0));
    face(at(y1, 0), at(y1, d.back), at(y0, d.back), at(y0, 0));
    face(at(y0, open), at(d.y, tip), at(d.y, half), at(y0, half));
    face(at(d.y, tip), at(y1, open), at(y1, half), at(d.y, half));
    // The dormer: cheeks, its own two slopes, and the wall with a window of three lights.
    for (const [y, w] of [[y0, 1], [y1, -1]]) {
      const cheek = [at(y, d.back), at(y, open), at(y, d.back, d.eave)], lid = [at(y, d.back, d.eave), at(y, open), at(d.y, tip), at(d.y, d.back, d.ridge)];
      b.face("white", ...(s * w > 0 ? cheek : cheek.reverse()));
      b.face("white", ...(s * w > 0 ? lid : lid.reverse()));
    }
    const x = mid + s * (half - d.back), bow = (r, n = 16) => Array.from({ length: n + 1 }, (_, i) => [d.y + r * cos((PI * i) / n), d.spring + r * sin((PI * i) / n)]);
    const lights = [[-d.outer, -d.light - 0.12], [d.light + 0.12, d.outer]].map(([a, c]) => [[d.y + a, d.sill], [d.y + c, d.sill], [d.y + c, d.head], [d.y + a, d.head]]);
    b.cut("white", "s", [x + s * 0.2, x], [[y0, up(d.back)], [y1, up(d.back)], [y1, d.eave], [d.y, d.ridge], [y0, d.eave]], { holes: [...lights, [[d.y - d.light - 0.04, d.sill], [d.y + d.light + 0.04, d.sill], ...bow(d.light + 0.04)]] });
    toned(b, NIGHT, () => {
      const bar = (y, z, out = 0.05) => b.box(WOOD, s > 0 ? [x - out, x + 0.16] : [x - 0.16, x + out], y, z);
      bar([d.y - d.outer - 0.1, d.y + d.outer + 0.1], [d.sill - 0.13, d.sill], 0.1);
      for (const w of [-1, 1]) {
        const q = (a, c) => (w > 0 ? [d.y + a, d.y + c] : [d.y - c, d.y - a]);
        bar(q(d.outer, d.outer + 0.09), [d.sill, d.head + 0.12]);
        bar(q(d.light, d.light + 0.12), [d.sill, d.spring]);
        bar(q(d.light + 0.12, d.outer), [d.head, d.head + 0.12]);
      }
      bar([d.y - d.light, d.y + d.light], [d.head, d.head + 0.1], 0.02);
      b.cut(WOOD, "s", [x - s * 0.05, x + s * 0.16], [...bow(d.light + 0.12), ...bow(d.light).reverse()], { bevel: 0.006 });
      for (const y of [-(d.outer + d.light + 0.12) / 2, 0, (d.outer + d.light + 0.12) / 2]) b.box(WOOD, [x + s * 0.1 - 0.012, x + s * 0.1 + 0.012], [d.y + y - 0.012, d.y + y + 0.012], [d.sill, d.head]);
    });
    panes.push(plate(kit.glass, [x + s * 0.13, d.y, (d.sill + d.ridge) / 2 - 0.4], [0, s, 0], [0, 0, 1], 2 * d.outer, 2.8));
  }
  // Both ends rise from their walls to the last truss, steeper than the sides.
  for (const [y, wall, w] of [[first, south, 1], [last, north, -1]]) {
    const turn = (...p) => b.face(CEILING, ...(w > 0 ? p.reverse() : p));
    turn([mid - face, wall, gable], [mid + face, wall, gable], top(y));
    for (const s of [-1, 1]) {
      const own = (...p) => turn(...(s > 0 ? p : p.reverse()));
      own([mid + s * face, wall, eave], [mid + s * half, y, eave], top(y));
      own([mid + s * face, wall, gable], [mid + s * face, wall, eave], top(y));
    }
  }
}

function frames(b) {
  const both = (list) => [...list.map(([x, z]) => [mid + x, z]), ...list.slice().reverse().filter(([x]) => x).map(([x, z]) => [mid - x, z])];
  const { beam: [low, high], hole: [hz, hr], slot, drop, foot, rod } = truss;
  // Half of the outline from the beam outward and back up the rafter, and the arches in it.
  const side = [[4.4, 6.25], [4.75, 6.22], [5.2, 6.15], [5.62, 6.03], [6.05, 5.84], [6.4, 5.58], [6.68, 5.27], [6.9, 4.9], [7.05, 4.5], [7.12, 4.1], [foot[0], foot[1]]];
  const outline = both([[0, low], [3.7, low], [3.92, 6.48], [3.95, 6.28], ...side, [half, foot[1]], [half, eave], [0, ridge]]);
  const great = [[3.55, high], [3.48, 7.4], [3.32, 7.85], [3.05, 8.35], [2.68, 8.8], [2.2, 9.25], [1.65, 9.68], [1.05, 10], [0.5, 10.18], [0, 10.24]], arch = both(great);
  const disc = Array.from({ length: 20 }, (_, i) => [mid + hr * cos((PI * i) / 10), hz + hr * sin((PI * i) / 10)]);
  const slots = [-1, 1].map((s) => { const c = mid + s * slot[0], w = slot[1]; return [[c - w, slot[2]], [c + w, slot[2]], ...Array.from({ length: 9 }, (_, i) => [c + w * cos((PI * i) / 8), slot[3] - w + w * sin((PI * i) / 8)])]; });
  const wider = (list, by) => list.map(([x, z], i) => { const p = list[Math.max(0, i - 1)], q = list[Math.min(list.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [x + ((p[1] - q[1]) / l) * -by, z + ((q[0] - p[0]) / l) * -by]; });
  for (const y of trusses) toned(b, NIGHT, () => {
    b.cut("oak", "l", [y - 0.1, y + 0.1], outline, { holes: [arch, disc, ...slots] });
    // Ribs along the great arch, the side arches and the rafters, and the beam across.
    for (const s of [-1, 1]) {
      const flip = (list) => list.map(([x, z]) => [mid + s * x, z]);
      b.cut(WOOD, "l", [y - 0.15, y + 0.15], flip([...great, ...wider(great, 0.17).reverse()]), { bevel: 0.01 });
      b.cut(WOOD, "l", [y - 0.15, y + 0.15], flip([...side, ...wider(side, -0.14).reverse()]), { bevel: 0.01 });
      b.cut(WOOD, "l", [y - 0.14, y + 0.14], flip([[half, eave - 0.02], [half, eave - 0.36], [0, ridge - 0.38], [0, ridge]]));
      b.box(WOOD, [mid + s * 4.17 - 0.24, mid + s * 4.17 + 0.24], [y - 0.16, y + 0.16], [6.28, 6.62]);
      b.turned(WOOD, [mid + s * drop[0], y, 6.3], [mid + s * drop[0], y, drop[1]], [[0, 0.15], [0.12, 0.17], [0.2, 0.12], [0.35, 0.17], [0.55, 0.14], [0.75, 0.08], [0.85, 0.09], [1, 0]], 12);
      // The post on the wall with its capital.
      const post = (x, w, z) => b.block(WOOD, s > 0 ? [mid + x, mid + half] : [mid - half, mid - x], [y - w, y + w], z, 0.012);
      post(foot[0], 0.15, [0, foot[1]]);
      post(foot[0] - 0.05, 0.2, [0, 0.3]);
      for (const [o, z0, z1] of [[0.04, 3.55, 3.61], [0.08, 3.69, 3.75], [0.17, 3.75, 3.85]]) post(foot[0] - o, 0.15 + o, [z0, z1]);
      for (const w of [-1, 1]) b.ball(WOOD, [mid + s * (half - 0.12), y + w * 0.2, 4.05], 0.13, 8);
    }
    b.block(WOOD, [mid - 3.95, mid + 3.95], [y - 0.16, y + 0.16], [low, high], 0.015);
    b.rod("iron", [mid - half, y, rod], [mid + half, y, rod], 0.016, 0.016, 6, 0);
  });
  // Curved braces run from the corners of the end walls to the first and the last truss.
  toned(b, NIGHT, () => {
    for (const [wall, w] of [[south, 1], [north, -1]]) for (const s of [-1, 1]) {
      const x = mid + s * (face + 0.02), far = first - south, bend = [[0.3, 3.75], [0.34, 4.1], [0.48, 4.6], [0.78, 5.05], [1.2, 5.5], [1.75, 5.88], [2.3, 6.12], [far, 6.25]], depth = w > 0 ? 1 : (north - last) / far;
      const line = (list) => list.map(([y, z]) => [wall + w * y * depth, z]);
      b.cut("oak", "s", [x - 0.07, x + 0.07], line([[0, 3.75], ...bend, [far, 6.95], [0.05, 6.5]]));
      b.cut(WOOD, "s", [x - 0.11, x + 0.11], line([...bend, ...wider(bend, -0.13).reverse()]), { bevel: 0.01 });
      b.block(WOOD, [x - 0.14, x + 0.14], w > 0 ? [wall, wall + 0.36] : [wall - 0.36, wall], [3.62, 3.76], 0.012);
      b.turned(WOOD, [x, wall + w * 0.17, 3.62], [x, wall + w * 0.14, 3.3], [[0, 0.13], [0.3, 0.14], [0.6, 0.08], [1, 0]], 10);
    }
  });
}

export function buildRoof(kit) {
  const b = lining(), panes = [];
  skin(b, panes, kit);
  kit.add(b, "Ceiling of the hall");
  const t = lining();
  frames(t);
  kit.add(t, "Trusses");
  for (const p of panes) { p.name = "Panes"; p.renderOrder = 2; kit.group.add(p); }
  return {};
}

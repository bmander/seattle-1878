import { archway, banister, flight, inlay, IRON, lamp, lined, newelLamp, pails, pillar, radiator, railing, rose, slab, spittoon, twoTone } from "./courtParts.js";
import { ceilings, bench, benches, doors, ends, entry, flights, front, gate, holes, lamps, landings, leaf as wide, levels, light, onFlight, pier, piers, radiators, rails, rests, rotunda, slab as thick, tower, well, wells, wing, wings } from "./courtPlan.js";
import { cornice, DARK, door, frame, leaf, lining, panelled, piece, plaster, side, toned, without, WOOD } from "../hotel/hotelWood.js";
import { drawing, plate } from "../machinery/workshop.js";
// The halls of the court house: the way in under the portico, the round hall with its piers, the
// long corridor, the same one floor up, and the main stair through both.
const { door: ground, offices, courts } = levels, [tx] = tower, [Y0, Y1] = wing.y, [R0, R1] = rotunda.x, W = [wings[0][0], wings[1][1]];
const upper = [wells[0][0] - 0.2, wells[1][1] + 0.2]; // where the corridor of the court rooms ends
const level = (b, paint, [x0, x1], [y0, y1], z) => b.face(paint, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
const box = ([[x0, y0], , [x1, y1]]) => [x0, x1, y0, y1];

const RAIL = 4.72; // the rail for pictures in the way in, over the panelling at its upper end
export function buildEntry(kit) {
  const b = lining(), [x0, x1] = entry.x, [y0, y1] = entry.y, { steps, stairs } = flights;
  const south = side([x0, y1], [x0, y0]), north = side([x1, y0], [x1, y1]), west = side([x0, y0], [x1, y0]);
  level(b, "cement", [x0, x1], [front.face, steps.from[1] + 0.02], ground);
  level(b, "cement", [x0, x1], [steps.from[1] + steps.run, stairs.from[1] + 0.02], steps.top);
  for (const f of [steps, stairs]) flight(b, f, { sides: 0, soffit: false, riser: "cement" });
  level(b, "plaster", [x0, x1], [y0, y1], entry.high);
  // The sides, with panelling that goes up beside the steps.
  const runs = [[y0, steps.from[1], ground, 0], [steps.from[1], steps.from[1] + steps.run, ground + steps.rise, steps.rise / steps.tread], [steps.from[1] + steps.run, stairs.from[1], steps.top, 0], [stairs.from[1], stairs.from[1] + stairs.run, steps.top + stairs.rise, stairs.rise / stairs.tread]];
  for (const [w, along] of [[south, (y) => y1 - y], [north, (y) => y - y0]]) {
    twoTone(b, w.put, [0, w.long], [ground, entry.high], [], RAIL);
    // Borders of plaster on the high walls over the steps.
    for (let i = 0; i < 3; i++) { const m = (w.long * (i + 0.5)) / 3, h = w.long / 6 - 0.28; for (const [a, c, e, f] of [[-h, h, RAIL + 0.2, RAIL + 0.27], [-h, h, 6.5, 6.57], [-h, -h + 0.07, RAIL + 0.27, 6.5], [h - 0.07, h, RAIL + 0.27, 6.5]]) piece(b, "cream", w.put, [m + a, m + c], [0, 0.03], [e, f]); }
    cornice(b, w.put, [0, w.long], entry.high);
    for (const [a, c, z, k] of runs) {
      const [p, q] = [along(a), along(c)].sort((u, v) => u - v), way = along(c) > along(a) ? k : -k, z0 = way < 0 ? z + (q - p) * k : z;
      panelled(b, (x, y, h) => w.put(x, y, z0 + (x - p) * way + h), [p, q], [k ? -0.2 : 0, 1.25], { tone: DARK, wide: 0.75, squares: 0 });
      // A grip along the wall.
      const n = [p, q].map((x) => w.put(x, 0.1, z0 + (x - p) * way + 0.98));
      if (k) { b.pipe("brass", n, 0.02, { n: 8 }); for (const t of [0.1, 0.5, 0.9]) { const g = n[0].map((v, i) => v + (n[1][i] - v) * t); b.pipe("brass", [[g[0], g[1], g[2] - 0.02], [g[0], g[1], g[2] - 0.07], [g[0] + (w === south ? -0.1 : 0.1), g[1], g[2] - 0.07]], 0.008, { bend: 0.03, n: 5 }); } }
    }
  }
  // The wall of the front, its door and the window over it.
  const at = (x) => x - x0, opening = [at(gate.x[0]), at(gate.x[1]), ground, gate.head], pane = [at(light.x[0]), at(light.x[1]), ...light.z];
  twoTone(b, west.put, [0, west.long], [ground, entry.high], [opening, pane], RAIL);
  cornice(b, west.put, [0, west.long], entry.high);
  toned(b, 0.72, () => {
    frame(b, west.put, opening.slice(0, 2), opening.slice(2), 0.2, true, false, 0.02);
    frame(b, west.put, pane.slice(0, 2), pane.slice(2), 0.18, true, true, 0.3), ledge(b, west.put, pane);
    // Both leaves stand open against the way in.
    for (const [x, s] of [[gate.x[0], -1], [gate.x[1], 1]]) leaf(b, (u, d, z) => [x + s * (0.03 + d), front.back + 0.02 + u, z], wide, [ground, gate.head - 0.03], { rows: [0.28, 0.4, 0.32], knob: wide - 0.09 });
    const w = pane[1] - pane[0], h = pane[3] - pane[2];
    for (let i = 0; i <= 4; i++) piece(b, WOOD, west.put, [pane[0] + (w * i) / 4 - 0.03, pane[0] + (w * i) / 4 + 0.03], [-0.27, -0.2], [pane[2], pane[3]]);
    for (let i = 0; i <= 3; i++) piece(b, WOOD, west.put, [pane[0], pane[1]], [-0.265, -0.205], [pane[2] + (h * i) / 3 - 0.03, pane[2] + (h * i) / 3 + 0.03]);
  });
  kit.pane(west.put((pane[0] + pane[1]) / 2, -0.29, (pane[2] + pane[3]) / 2), [1, 0, 0], [0, 0, 1], pane[1] - pane[0], pane[3] - pane[2]);
  for (const [x, s] of [[x0, -1], [x1, 1]]) if (Math.abs(x - gate.x[s < 0 ? 0 : 1]) > 0.3) panelled(b, west.put, s < 0 ? [0, opening[0] - 0.2] : [opening[1] + 0.2, west.long], [ground, 1.25], { tone: DARK, wide: 0.75, squares: 0 });
  lamp(b, lamps.halls[0], entry.high), rose(b, lamps.halls[0], entry.high);
  // Lines round the floor behind the door.
  inlay(b, [x0, x1, y0, steps.from[1]], ground, 1 + 4 + 8);
  kit.add(b, "Way in");
}

// The board at the foot of a window, back to its panes.
const ledge = (b, put, [x0, x1, z]) => piece(b, WOOD, put, [x0, x1], [-0.3, 0], [z - 0.02, z + 0.006]);

// The names of the rooms, one under the other in one picture.
const names = [...doors.offices, ...doors.courts].map(({ name }) => name), ROW = 64;
const LIST = 1300; // the pixel at which the list of both floors starts, for the board in the round hall
const signs = () => drawing(512, 2048, (c, w, h) => {
  c.fillStyle = "#17120d"; c.fillRect(0, 0, w, h);
  c.fillStyle = "#c9a24e"; c.textAlign = "center"; c.textBaseline = "middle";
  names.forEach((name, i) => { c.font = "600 34px Georgia, 'Times New Roman', serif"; c.fillText(name, w / 2, (i + 0.52) * ROW, w * 0.94); c.fillRect(24, i * ROW + 5, w - 48, 1.5); c.fillRect(24, (i + 1) * ROW - 7, w - 48, 1.5); });
  // Two columns, a floor in each.
  c.font = "600 30px Georgia, 'Times New Roman', serif"; c.fillText("KING COUNTY COURT HOUSE", w / 2, LIST + 44, w * 0.9); c.fillRect(30, LIST + 74, w - 60, 2);
  for (const [x, title, list] of [[w * 0.27, "THIS FLOOR", doors.offices], [w * 0.75, "UPSTAIRS", doors.courts]]) {
    c.font = "italic 24px Georgia, 'Times New Roman', serif"; c.fillText(title, x, LIST + 104, w * 0.44);
    c.font = "600 20px Georgia, 'Times New Roman', serif"; list.map(({ name }) => name).sort().forEach((name, i) => c.fillText(name, x, LIST + 150 + i * 40, w * 0.45));
  }
});

// The walls of one floor with their doors, its ceiling and its lamps.
function* storey(b, kit, z, top, list, [L, R], sign) {
  const high = 2.45, runs = { front: [], back: [], hall: [] };
  for (const d of list) runs[d.side === "back" ? "back" : d.x > R0 && d.x < R1 ? "hall" : "front"].push(d);
  const put = (wall, here, more = []) => {
    const cuts = here.map(({ x, wide: w = 1.05 }) => { const m = Math.abs(x - wall.a[0]); return [m - w / 2, m + w / 2, z, z + high + 0.62]; });
    lined(b, wall, [z, top], [...cuts, ...more]);
    here.forEach(({ name, wide: w = 1.05 }, i) => {
      const [a, c] = cuts[i], e = z + high;
      door(b, wall.put, [a, c], [z, e], { leaves: w > 1.5 ? 2 : 1, casing: 0, tone: 0.7 });
      toned(b, 0.7, () => { frame(b, wall.put, [a, c], [z, e + 0.62], 0.14); piece(b, WOOD, wall.put, [a, c], [-0.1, 0.03], [e, e + 0.14]); });
      kit.pane(wall.put((a + c) / 2, -0.09, e + 0.38), wall.put(1, 0, 0).map((v, k) => v - wall.put(0, 0, 0)[k]), [0, 0, 1], c - a, 0.48);
      sign(wall, (a + c) / 2, e + 0.07, name);
    });
  };
  const [hf] = rotunda.y;
  put(side([L, Y0], [R0, Y0]), runs.front.filter(({ x }) => x < 0));
  put(side([R1, Y0], [R, Y0]), runs.front.filter(({ x }) => x > 0));
  yield;
  put(side([R, Y1], [L, Y1]), runs.back);
  yield;
  put(side([R0, hf], [R1, hf]), runs.hall, z === offices ? [[entry.x[0] - R0, entry.x[1] - R0, z, entry.high]] : []);
  lined(b, side([R0, Y0], [R0, hf]), [z, top]);
  lined(b, side([R1, hf], [R1, Y0]), [z, top]);
  for (const p of piers.slice(0, 4)) pillar(b, p, [z, top], pier);
  const [a, c, d, e] = piers;
  archway(b, a, c, top), archway(b, d, a, top), archway(b, c, e, top);
  // The mouths of the corridor. Half of the pier at the back stands in the wall.
  for (const [p, q] of [[d, piers[4]], [e, piers[5]]]) archway(b, [p[0], p[1]], [q[0], Y1 + pier * 0.4], top, { thick: 0.5 });
  for (const [x] of [d, e]) { b.box("plaster", [x - 0.25, x + 0.25], [Y1 - 0.216, Y1], [z, top - 1.2]); b.block("cream", [x - 0.3, x + 0.3], [Y1 - 0.27, Y1], [top - 1.52, top - 1.42], 0.012); b.block("marble", [x - 0.29, x + 0.29], [Y1 - 0.26, Y1], [z, z + 0.3], 0.012); }
  // The edge of the floor above, where the stair passes it.
  const [stair] = holes[z === offices ? "courts" : "tower"];
  b.face("cream", [stair[1][0], Y1 - 0.002, top], [stair[0][0], Y1 - 0.002, top], [stair[0][0], Y1 - 0.002, top + thick], [stair[1][0], Y1 - 0.002, top + thick]);
  yield;
}
export function* buildFloors(kit) {
  const map = signs(), paper = kit.paper(map);
  const plates = [], sign = (wall, x, z, name) => plates.push([wall, x, z, name]);
  {
    // The floor of the offices. Windows at both ends of the corridor.
    const b = lining(), z = offices, top = ceilings.offices, [ry] = rotunda.y;
    inlay(b, [R0, R1, ry, Y0], z, 4 + 8);
    inlay(b, [R0 + 0.3, entry.x[0], ry, Y0], z, 1), inlay(b, [entry.x[1], R1 - 0.3, ry, Y0], z, 1);
    for (const [i, x] of wings.entries()) inlay(b, [...x, ...wing.y], z, 1 + 2 + (i ? 8 : 4));
    level(b, "cement", [R0, R1], [rotunda.y[0] - 0.06, Y1], z);
    for (const x of wings) level(b, "cement", x, wing.y, z);
    for (const x of [[W[0], upper[0]], [upper[1], W[1]]]) level(b, "plaster", x, wing.y, top);
    yield* storey(b, kit, z, top, doors.offices, W, sign);
    for (const [wall, out] of [[side([W[0], Y1], [W[0], Y0]), -1], [side([W[1], Y0], [W[1], Y1]), 1]]) {
      const m = wall.long / 2, cut = [m - ends.half, m + ends.half, z + ends.sill, z + ends.head];
      lined(b, wall, [z, top], [cut]);
      toned(b, 0.72, () => {
        frame(b, wall.put, cut.slice(0, 2), cut.slice(2), 0.15, true, true, 0.3), ledge(b, wall.put, cut);
        for (const x of [cut[0] + 0.03, m - 0.35, m + 0.35, cut[1] - 0.03]) piece(b, WOOD, wall.put, [x - 0.03, x + 0.03], [-0.26, -0.2], [cut[2], cut[3]]);
        for (const h of [cut[2] + 0.04, (cut[2] + cut[3]) / 2, cut[3] - 0.03]) piece(b, WOOD, wall.put, cut.slice(0, 2), [-0.26, -0.2], [h - 0.035, h + 0.035]);
      });
      kit.pane(wall.put(m, -0.28, (cut[2] + cut[3]) / 2), [0, out, 0], [0, 0, 1], 2 * ends.half, ends.head - ends.sill);
    }
    for (const l of lamps.halls.filter(([, y, h]) => h > z && h < top && y > -14)) lamp(b, l, top), rose(b, l, top);
    furnish(b, z);
    kit.add(b, "Hall of the offices");
  }
  yield;
  {
    const b = lining(), z = courts, top = ceilings.courts, cuts = holes.courts.map(box);
    // The floor with the holes for the stair and for the light, which is the ceiling below.
    for (const [x0, x1, y0, y1] of [...without([R0, R1, ...rotunda.y], cuts), ...without([upper[0], R0, ...wing.y], cuts), ...without([R1, upper[1], ...wing.y], cuts)]) { level(b, "cement", [x0, x1], [y0, y1], z); level(b, "plaster", [x0, x1], [y0, y1], z - thick); }
    toned(b, 0.9, () => {
      for (const x of wells) edge(b, [x[0], x[1], ...well.y], z);
      const [arms, middle] = cuts;
      for (const [p, q] of [[[middle[0], arms[2]], [middle[0], middle[2]]], [[middle[0], middle[2]], [middle[1], middle[2]]], [[middle[1], middle[2]], [middle[1], arms[2]]], [[arms[0], arms[2]], [middle[0], arms[2]]], [[middle[1], arms[2]], [arms[1], arms[2]]]]) lip(b, p, q, z);
      for (const x of [arms[0], arms[1]]) lip(b, [x, arms[2]], [x, arms[3]], z);
    });
    yield* storey(b, kit, z, top, doors.courts, upper, sign);
    lined(b, side([upper[0], Y1], [upper[0], Y0]), [z, top]), lined(b, side([upper[1], Y0], [upper[1], Y1]), [z, top]);
    // The ceiling, open for the stair to the tower, and glass over the wells.
    for (const [x0, x1, y0, y1] of [...without([R0, R1, ...rotunda.y], holes.tower.map(box)), ...without([upper[0], R0, ...wing.y], cuts), ...without([R1, upper[1], ...wing.y], cuts)]) level(b, "plaster", [x0, x1], [y0, y1], top);
    for (const [x0, x1] of wells) {
      edge(b, [x0, x1, ...well.y], top + 0.25, 0.25);
      kit.pane([(x0 + x1) / 2, (well.y[0] + well.y[1]) / 2, top + 0.22], [1, 0, 0], [0, 1, 0], x1 - x0, well.y[1] - well.y[0]);
      for (let i = 0; i <= 8; i++) { const x = x0 + ((x1 - x0) * i) / 8; b.box(IRON, [x - 0.025, x + 0.025], well.y, [top + 0.13, top + 0.2]); }
      for (let i = 0; i <= 4; i++) { const y = well.y[0] + ((well.y[1] - well.y[0]) * i) / 4; b.box(IRON, [x0, x1], [y - 0.02, y + 0.02], [top + 0.12, top + 0.18]); }
    }
    for (const l of lamps.halls.filter(([, , h]) => h > z)) lamp(b, l, top), l[0] === tx && rose(b, l, top);
    furnish(b, z);
    kit.add(b, "Hall of the court rooms");
  }
  yield;
  {
    // The board with the names of all rooms, over the radiator to the right of the way in.
    const wall = side([R1, rotunda.y[0]], [R1, Y0]), m = -7.35 - rotunda.y[0], [w, h] = [0.98, 1.43], z = offices + 2.12, b = lining();
    toned(b, 0.62, () => { for (const [x, y] of [[[-w / 2 - 0.07, w / 2 + 0.07], [-h / 2 - 0.07, -h / 2]], [[-w / 2 - 0.07, w / 2 + 0.07], [h / 2, h / 2 + 0.07]], [[-w / 2 - 0.07, -w / 2], [-h / 2, h / 2]], [[w / 2, w / 2 + 0.07], [-h / 2, h / 2]]]) piece(b, WOOD, wall.put, x.map((v) => m + v), [0, 0.06], y.map((v) => z + v)); piece(b, WOOD, wall.put, [m - w / 2 - 0.1, m + w / 2 + 0.1], [0, 0.09], [z + h / 2 + 0.07, z + h / 2 + 0.11]); });
    const board = plate(paper, wall.put(m, 0.03, z), wall.put(-1, 0, 0).map((v, i) => v - wall.put(0, 0, 0)[i]), [0, 0, 1], w, h), uv = board.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * (1 - LIST / 2048));
    kit.hang(board);
    // Across from it a cloth with notices pinned on it.
    const other = side([R0, Y0], [R0, rotunda.y[0]]), n = Y0 + 7.35;
    piece(b, "moss", other.put, [n - w / 2, n + w / 2], [0, 0.02], [z - h / 2, z + h / 2]);
    toned(b, 0.62, () => { for (const [x, y] of [[[-w / 2 - 0.06, w / 2 + 0.06], [-h / 2 - 0.06, -h / 2]], [[-w / 2 - 0.06, w / 2 + 0.06], [h / 2, h / 2 + 0.06]], [[-w / 2 - 0.06, -w / 2], [-h / 2, h / 2]], [[w / 2, w / 2 + 0.06], [-h / 2, h / 2]]]) piece(b, WOOD, other.put, x.map((v) => n + v), [0, 0.05], y.map((v) => z + v)); });
    for (const [x, y, wide, high, k] of [[-0.29, 0.4, 0.26, 0.42, 11], [0.05, 0.36, 0.3, 0.5, 14], [0.33, 0.45, 0.2, 0.3, 8], [-0.25, -0.16, 0.34, 0.46, 13], [0.2, -0.22, 0.4, 0.34, 9], [-0.05, -0.53, 0.3, 0.2, 5]]) {
      toned(b, 0.86 + 0.03 * (k % 4), () => piece(b, "white", other.put, [n + x - wide / 2, n + x + wide / 2], [0.02, 0.026], [z + y - high / 2, z + y + high / 2]));
      for (let i = 0; i < k; i++) { const e = z + y + high / 2 - 0.035 - (i * (high - 0.06)) / k, s = i ? (i % 5 === 4 ? 0.5 : 0.84) : 0.6; piece(b, "black", other.put, [n + x - (wide / 2) * (i ? 0.84 : s), n + x + (wide / 2) * (i ? s * 2 - 0.84 : s)], [0.026, 0.028], [e - (i ? 0.003 : 0.009), e + (i ? 0.002 : 0.009)]); }
    }
    kit.add(b, "Boards");
  }
  kit.names(paper, plates.map(([wall, x, z, name]) => ({ at: wall.put(x, 0.034, z), right: wall.put(-1, 0, 0).map((v, i) => v - wall.put(0, 0, 0)[i]), row: names.indexOf(name) })), ROW / 2048);
}
const lip = (b, [x0, y0], [x1, y1], z, deep = thick) => b.face("cream", [x0, y0, z - deep], [x1, y1, z - deep], [x1, y1, z], [x0, y0, z]);
const edge = (b, [x0, x1, y0, y1], z, deep = thick) => { for (const [p, q] of [[[x0, y0], [x1, y0]], [[x1, y0], [x1, y1]], [[x1, y1], [x0, y1]], [[x0, y1], [x0, y0]]]) lip(b, p, q, z, deep); };

function furnish(b, z) {
  for (const r of radiators) if (r.z === z) radiator(b, r);
  // Pails against fire.
  for (const [x, on, a, c, y] of [[-10.6, offices, W[0], R0, Y0], [11.2, offices, R1, W[1], Y0], [-3.9, courts, R0, R1, rotunda.y[0]]]) if (on === z) pails(b, side([a, y], [c, y]), x - a, z + 1.62);
  for (const [x, y, s, on] of benches) {
    if (on !== z) continue;
    spittoon(b, [x + bench.half + 0.24, y + s * 0.24, z]);
    const { half, deep } = bench, put = (u, d, h) => [x + u, y + s * (0.05 + d), z + h];
    toned(b, 0.85, () => {
      for (let i = 0; i < 4; i++) piece(b, WOOD, put, [-half, half], [0.04 + i * 0.095, 0.125 + i * 0.095], [0.42, 0.45]);
      for (const h of [0.58, 0.72, 0.86]) piece(b, WOOD, put, [-half, half], [0.0, 0.025], [h, h + 0.1]);
      for (const u of [-half, half - 0.06]) { piece(b, WOOD, put, [u, u + 0.06], [0, deep - 0.05], [0.36, 0.42]); for (const d of [0, deep - 0.11]) piece(b, WOOD, put, [u, u + 0.06], [d, d + 0.06], [0, d ? 0.62 : 0.98]); piece(b, WOOD, put, [u - 0.01, u + 0.07], [0, deep - 0.02], [0.62, 0.65]); }
    });
  }
}

export function buildStairs(kit) {
  const b = lining();
  for (const [name, z] of [["first", rests.first], ["second", rests.second]]) {
    flight(b, flights[name]), flight(b, flights[name + "North"]), flight(b, flights[name + "South"]);
    slab(b, landings[name], [z - 0.2, z], [], { top: "slate", under: "cream" });
    for (const s of ["", "North", "South"]) for (const way of [1, -1]) { const lit = name === "first" && !s; banister(b, flights[name + s], way, { posts: s ? 3 : lit ? 0 : 1 }); if (lit) newelLamp(b, onFlight(flights.first, -0.04, way * flights.first.half, 0)); }
    // Panelling behind the landing and beside the arms, along the wall.
    const w = side([landings[name][2][0], Y1], [landings[name][3][0], Y1]);
    panelled(b, w.put, [0, w.long], [z, z + 1.15], { tone: DARK, wide: 0.75, squares: 0 });
    // Two posts of iron carry it.
    for (const s of [-1, 1]) b.turned("castGreen", [tx + s * 1.62, -3.32, name === "first" ? offices : courts], [tx + s * 1.62, -3.32, z - 0.2], [[0, 0.11], [0.05, 0.11], [0.06, 0.07], [0.9, 0.058], [0.92, 0.09], [0.96, 0.07], [1, 0.12]], 14);
  }
  for (const [p, q, z] of rails) if (z < 14) railing(b, [...p, z], [...q, z]);
  kit.add(b, "Main stair");
}

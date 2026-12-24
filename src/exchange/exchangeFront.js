import * as T from "three";
import { door, FLOOR, HOUSE, house, room, SITE, windows } from "./exchangePlan.js";
import { exchangeMaterial, exchangeUniforms, lightLamps } from "./exchangePaint.js";
import { about, leaf, piece } from "../power/powerWalls.js";
import { stick } from "../power/powerThings.js";
import { drawing, plate, shop } from "../machinery/workshop.js";
// What of the front belongs to some years only. The house itself is a model of the later town,
// later/landmarks/telephone-exchange.js. The exchange put up its signs and a rack for its wires
// on the roof. While nothing is drawn within, sashes and lit panes close the openings, and in the
// years before and after the exchange also a shut door, for the house had other tenants then.
// The rack has a pin for each of the hundred lines, which is a guess, as are the signs. Where the
// wires went from here is not known, so they are not drawn.
const [S0, S1] = house.s, [L0, L1] = house.l, E = S1 - house.wall, N = L1 - house.wall;
const wallE = (x, y, z) => [E - y, x, z], wallN = (x, y, z) => [x, N - y, z];
const rack = { s: -0.6, l: [-0.3, 4.7], foot: house.eave, arms: [1.5, 1.95, 2.4, 2.85, 3.3], pins: 20 };
export const lived = (year) => year >= HOUSE[0] && year < HOUSE[1];

export function exchangeFront(scene) {
  const uniforms = exchangeUniforms(), wood = exchangeMaterial(uniforms), group = new T.Group();
  const its = new T.Group(), shut = new T.Group(), other = new T.Group(); // the exchange, nobody within, another tenant
  group.name = "Front of the exchange";
  group.position.set(SITE.origin[0], FLOOR, -SITE.origin[1]);
  group.add(its, shut, other);
  scene.add(group);
  group.updateMatrixWorld(true);
  lightLamps(uniforms, group.matrixWorld);

  // --- Signs: gilt on black for the exchange, blue and white for the Western Union. ---
  const b = shop(), top = 3.68, foot = 3.24;
  const sign = (text, at, right, wide, high, ground, ink) => {
    const texture = drawing(1024, Math.round((1024 * high) / wide), (c, w, h) => {
      c.fillStyle = ground; c.fillRect(0, 0, w, h);
      c.strokeStyle = ink; c.lineWidth = 4; c.strokeRect(9, 9, w - 18, h - 18);
      c.font = `bold ${Math.round(h * 0.62)}px Georgia, "Times New Roman", serif`;
      c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = ink;
      c.fillText(text, w / 2, h * 0.54, w - 60);
    });
    its.add(plate(exchangeMaterial(uniforms, texture), at, right, [0, 0, 1], wide, high));
  };
  const m = (top + foot) / 2, long = 4.9, mid = 2.65;
  b.shade = 0.9;
  b.block("black", [S1, S1 + 0.05], about(mid, long / 2 + 0.03), [foot - 0.03, top + 0.03], 0.008);
  sign("TELEPHONE EXCHANGE", [S1 + 0.053, mid, m], [0, 1, 0], long, top - foot, "#15110c", "#d5a549");
  const north = 2.4;
  b.block("white", about(north, 2.63), [L1, L1 + 0.05], [foot - 0.03, top + 0.03], 0.008);
  sign("WESTERN UNION TELEGRAPH OFFICE", [north, L1 + 0.053, m], [-1, 0, 0], 5.2, top - foot, "#1d2f4c", "#e6e0cf");

  // --- The rack on the roof, broad side to Second Street: two posts with braces, five arms of twenty pins. ---
  const { l, s, foot: z, arms, pins } = rack, high = z + arms.at(-1) + 0.35, face = s + 0.12;
  for (const y of [l[0] + 0.9, l[1] - 0.9]) {
    b.block("weather", about(s, 0.075), about(y, 0.075), [z, high], 0.008);
    b.block("weather", about(s, 0.7), about(y, 0.1), [z, z + 0.14], 0.008);
    for (const k of [-1, 1]) stick(b, "weather", [s + k * 0.62, y, z + 0.12], [s + k * 0.06, y, z + 1.35], 0.07, 0.07, [0, 1, 0]);
  }
  const insulators = shop(), wide = (l[1] - l[0]) / pins, pin = (i) => l[0] + (i + 0.5) * wide;
  for (const a of arms) {
    b.block("weather", [s + 0.075, s + 0.165], l, [z + a - 0.055, z + a + 0.055], 0.006);
    for (let i = 0; i < pins; i++) {
      b.rod("oak", [face, pin(i), z + a + 0.05], [face, pin(i), z + a + 0.15], 0.013, 0.011, 6);
      insulators.turned("water", [face, pin(i), z + a + 0.09], [face, pin(i), z + a + 0.2], [[0, 0.034], [0.35, 0.036], [0.5, 0.027], [0.62, 0.031], [0.85, 0.027], [1, 0.012]], 9, 1);
    }
  }
  // From the pins thin wires run together to a box, and two cables go from it through the roof, over the board.
  const middle = (l[0] + l[1]) / 2;
  b.block("weather", about(s, 0.14), about(middle, 0.45), [z + 0.45, z + 0.95], 0.008);
  for (const a of arms) for (let i = 0; i < pins; i++) b.rod("iron", [face + 0.035, pin(i), z + a + 0.12], [face + 0.03, middle + (i / (pins - 1) - 0.5) * 0.7, z + 0.95], 0.0022, 0.0022, 3);
  for (const k of [-0.15, 0.15]) b.pipe("cast", [[s, middle + k, z + 0.46], [s, middle + k, z + 0.2], [s - 0.6, middle + k, z + 0.12], [s - 0.6, middle + k, z - 0.05]], 0.028, { bend: 0.1, n: 7 });
  its.add(b.mesh(wood, "Signs and rack"), insulators.mesh(wood, "Insulators"));

  // --- Sashes and panes with a light behind them. ---
  const c = shop(), glow = new T.MeshBasicMaterial(), lit = new T.Color(0.42, 0.27, 0.13), late = new T.Color(0.15, 0.092, 0.045);
  c.shade = 0.6;
  const pane = (put, x, z) => {
    // Wider than the opening, so that nobody looks past it into the empty house.
    const mesh = new T.Mesh(new T.PlaneGeometry(x[1] - x[0] + 1, z[1] - z[0] + 0.4), glow), [s, l, h] = put((x[0] + x[1]) / 2, 0.01, (z[0] + z[1]) / 2);
    mesh.position.set(s, h, -l);
    if (put === wallE) mesh.rotation.y = Math.PI / 2; else mesh.rotation.y = Math.PI;
    shut.add(mesh);
  };
  const bars = (d, put, [x0, x1], [z0, z1], upright, across = []) => {
    const r = 0.055, y = [-0.1, -0.06];
    for (const x of [[x0, x0 + r], [x1 - r, x1]]) piece(d, "matched", put, x, y, [z0, z1]);
    for (const q of [[z0, z0 + r], [z1 - r, z1], ...across.map((a) => about(a, 0.03))]) piece(d, "matched", put, [x0, x1], y, q);
    for (const [x, q] of upright) piece(d, "matched", put, about(x, 0.014), y, q);
  };
  for (const [put, list] of [[wallE, windows.east], [wallN, windows.north]]) for (const w of list) {
    const x = [w.at - w.wide / 2, w.at + w.wide / 2], z = [w.low, w.high], split = w.high - 0.55;
    pane(put, x, z);
    bars(c, put, x, z, [[w.at, [w.low, split]], [w.at + 0.02, [w.low, split]], ...Array.from({ length: 7 }, (_, i) => [x[0] + ((i + 1) * w.wide) / 8, [split, w.high]])], [split]);
  }
  const x = [door.l - door.wide / 2, door.l + door.wide / 2];
  pane(wallE, x, [0, door.transom]);
  shut.add(c.mesh(wood, "Sashes"));
  const d = shop();
  d.shade = 0.6;
  bars(d, wallE, x, [door.high, door.transom], [[door.l, [door.high, door.transom]]]);
  leaf(d, (a, y, h) => wallE(x[0] + 0.01 + a, y - 0.08, h + 0.01), door.wide - 0.02, door.high - 0.02, { tone: 0.55, thick: 0.045 });
  other.add(d.mesh(wood, "A shut door"));
  for (const mesh of [its, shut, other]) mesh.traverse((o) => { o.matrixAutoUpdate = false; o.updateMatrix(); });
  return {
    group,
    show(year, exchange, within) {
      group.visible = lived(year);
      its.visible = exchange;
      shut.visible = !within;
      other.visible = !exchange;
      glow.color.copy(exchange ? lit : late);
    },
  };
}

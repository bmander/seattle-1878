import * as T from "three";
import { shop } from "../machinery/workshop.js";
import { casing, leaf, without } from "../power/powerWalls.js";
import { door, face, gate, hall, room, thin, windows } from "./studioPlan.js";
// The hall behind the front door and the room beside it. Only the front door and the windows are
// those of the house in the photographs. The rest is a guess: a boarded house of 1853, plain.
const OPEN = 1.42; // how far the front door stands open, in radians

export function buildRoom(kit) {
  const b = shop(), [x0, x1] = room.x, [y0, y1] = room.y, [h0, h1] = hall.x, back = hall.y[0], high = room.high;
  // A wall by its place across, with the openings in it: x along it, z up.
  const lining = (put, box, cuts, paint, tone, foot = null) => {
    b.shade = tone;
    for (const [a, c, d, e] of without(box, cuts)) b.face(paint, put(a, 0, d), put(c, 0, d), put(c, 0, e), put(a, 0, e));
    if (!foot) return;
    b.shade = 0.8;
    for (const [a, c] of without([...box.slice(0, 2), 0, 0.15], cuts)) b.face("fir", put(a, foot, 0), put(c, foot, 0), put(c, foot, 0.15), put(a, foot, 0.15)).face("fir", put(a, foot, 0.15), put(c, foot, 0.15), put(c, 0, 0.15), put(a, 0, 0.15));
  };
  const south = (y) => (x, out, z) => [x, y - out, z], north = (y) => (x, out, z) => [x, y + out, z], west = (x) => (y, out, z) => [x - out, y, z], east = (x) => (y, out, z) => [x + out, y, z];
  const cut = ({ at, half, z }) => [at - half, at + half, ...z], way = [...door.y, -1, door.high], entry = [gate.x - gate.half, gate.x + gate.half, -1, 2.55];
  lining(south(y1), [x0, x1, 0, high], windows.north.map(cut), "limed", 1, 0.02);
  lining(west(x1), [y0, y1, 0, high], windows.east.map(cut), "limed", 1, 0.02);
  lining(east(x0), [y0, y1, 0, high], [way], "limed", 1, 0.02);
  // The hall, of bare boards.
  lining(west(h1), [back, y1, 0, high], [way], "planks", 0.85, 0.02);
  lining(east(h0), [back, y1, 0, high], [], "planks", 0.85, 0.02);
  lining(north(back), [h0, h1, 0, high], [], "planks", 0.85, 0.02);
  lining(south(y1), [h0, h1, 0, high], [entry], "planks", 0.85, 0.02);
  // Floors and ceilings, and the thresholds.
  b.shade = 0.8;
  b.face("boards", [x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]);
  b.face("boards", [h0, back, 0], [h1, back, 0], [h1, y1, 0], [h0, y1, 0]);
  b.shade = 0.7;
  b.face("oak", [h1, door.y[0], 0], [x0, door.y[0], 0], [x0, door.y[1], 0], [h1, door.y[1], 0]);
  b.face("oak", [entry[0], y1, 0], [entry[1], y1, 0], [entry[1], face + 0.02, 0.012], [entry[0], face + 0.02, 0.012]);
  b.shade = 0.95;
  b.face("limed", [x0, y0, high], [x1, y0, high], [x1, y1, high], [x0, y1, high]);
  b.face("planks", [h0, back, high], [h1, back, high], [h1, y1, high], [h0, y1, high]);

  // The reveals of the front door and of its light, with the bar between them.
  const upright = south(y1);
  casing(b, upright, [entry[0], entry[1], 0, 2.55], [-(face - y1), 0], { wide: 0.09, paint: "fir", tone: 0.75 });
  b.shade = 0.75;
  b.box("fir", [entry[0], entry[1]], [y1, face], [gate.high, gate.high + 0.06]);
  // The leaf, on its hinges at the west side, stands open into the hall, out of the way to the studio.
  const spin = (x, y, z) => [gate.x - gate.half + 0.03 + x * Math.cos(OPEN) - y * Math.sin(OPEN), y1 + 0.03 - x * Math.sin(OPEN) - y * Math.cos(OPEN), z];
  leaf(b, spin, gate.leaf, gate.high - 0.03, { paint: "walnut", tone: 1.15 });
  // The door of the studio stands open against the partition.
  const between = (y, out, z) => [x0 - out, y, z];
  casing(b, between, [door.y[0], door.y[1], 0, door.high], [0, thin], { wide: 0.09, paint: "fir", tone: 0.75 });
  const slim = door.y[1] - door.y[0] - 0.03;
  leaf(b, (x, y, z) => [x0 + 0.075 - y, door.y[0] - 0.11 - x, z + 0.01], slim, door.high - 0.03, { paint: "fir", tone: 0.8 });
  // Two doors that stay shut: to the west room, and to the rear of the house.
  const shut = (put, a, wide) => { casing(b, put, [a, a + wide, 0, door.high], [-0.02, 0], { wide: 0.09, paint: "fir", tone: 0.75 }); leaf(b, (x, y, z) => put(a + x, y - 0.005, z), wide, door.high - 0.01, { paint: "fir", tone: 0.8, thick: 0.03 }); };
  shut((y, out, z) => [h0 - out, y, z], 0.7, 0.85);
  shut((x, out, z) => [x, back - out, z], 5.1, 0.85);
  // Pegs in the hall.
  b.shade = 0.8;
  b.box("fir", [h0, h0 + 0.022], [2.65, 3.45], [1.62, 1.72]);
  for (let i = 0; i < 4; i++) b.rod("fir", [h0 + 0.02, 2.75 + i * 0.2, 1.67], [h0 + 0.12, 2.75 + i * 0.2, 1.7], 0.011, 0.009, 7);

  // The windows: a frame, and muslin before the panes.
  const panes = [], sheet = (put, { at, half, z }) => {
    casing(b, put, [at - half, at + half, ...z], [-0.05, 0], { wide: 0.1, paint: "fir", tone: 0.95, sill: true });
    const w = half + 0.07, [lo, hi] = [z[0] - 0.05, z[1] + 0.07], n = 14, s = (x) => (x - at + half) / (2 * half), t = (v) => (v - z[0]) / (z[1] - z[0]);
    for (let i = 0; i < n; i++) {
      const [p, q] = [i, i + 1].map((k) => at - w + (2 * w * k) / n), dip = (k) => -0.034 - 0.006 * Math.sin(k * 1.9);
      panes.push([[put(p, dip(i), lo), s(p), t(lo)], [put(q, dip(i + 1), lo), s(q), t(lo)], [put(q, dip(i + 1), hi), s(q), t(hi)], [put(p, dip(i), hi), s(p), t(hi)]]);
    }
    b.shade = 0.8;
    b.rod("fir", put(at - w - 0.03, -0.034, hi), put(at + w + 0.03, -0.034, hi), 0.009, 0.009, 7);
  };
  for (const q of windows.north) sheet(south(y1), q);
  for (const q of windows.east) sheet(west(x1), q);
  kit.add(b, "Room");
  const pos = [], uv = [];
  for (const q of panes) for (const i of [0, 1, 2, 0, 2, 3]) { const [[x, y, z], u, v] = q[i]; pos.push(x, z, -y), uv.push(u, v); }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new T.BufferAttribute(new Float32Array(uv), 2));
  g.computeBoundingSphere();
  const muslin = new T.Mesh(g, kit.muslin);
  muslin.name = "Muslin at the windows";
  kit.hang(muslin);
  // The light over the front door, which the shell of the house has painted on its outside.
  const over = new T.Mesh(new T.PlaneGeometry(2 * gate.half, 2.55 - gate.high - 0.06), kit.muslin);
  over.position.set(gate.x, (2.55 + gate.high + 0.06) / 2, -(face - 0.03));
  over.name = "Light over the door";
  kit.hang(over);
  return {};
}

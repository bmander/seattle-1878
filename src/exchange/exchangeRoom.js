import { board, chair, door, FLOOR, house, lamps, room, windows } from "./exchangePlan.js";
import { exchangeMaterial } from "./exchangePaint.js";
import { glazing, leaf, lights, boarding, piece, without } from "../power/powerWalls.js";
import { about, order } from "../power/powerThings.js";
import { drawing, shop } from "../machinery/workshop.js";
// The room itself: floor, walls, ceiling, the windows and the door on the corner, the panelled
// partitions, and the gas. Its outside is in later/landmarks/telephone-exchange.js. All of the
// inside is ours. It is a plain office of the time in matched boards and plaster.
const { PI, sin, cos, max } = Math;
const [S0, S1] = room.s, [L0, L1] = room.l, H = room.high;
// at() of a wall: x along it as one reads, y out from its face, z up.
export const wallW = (x, y, z) => [S0 + y, x, z], wallE = (x, y, z) => [S1 - y, x, z], wallN = (x, y, z) => [x, L1 - y, z], wallS = (x, y, z) => [x, L0 + y, z];
const DADO = 1.02, SOUTH_DOOR = [2.02, 2.86, 2.15];
const both = [-1, 1];

export function buildRoom(kit) {
  const b = shop(), panes = [];
  // --- Boards below and above. ---
  boarding(b, (x, y, z) => [z, x, y], [L0, L1], [S0, S1 + 0.001], { paint: "fir", tone: 0.62, wide: 0.1, gap: 0.002, rough: 0.28 });
  boarding(b, (x, y, z) => [x, z, H + y], [S0, S1], [L0, L1], { paint: "white", tone: 0.62, wide: 0.09, gap: 0.004, rough: 0.05 });

  // --- The four walls: matched boards as high as a chair back, plaster over them. ---
  const holes = {
    E: [[door.l - door.wide / 2, door.l + door.wide / 2, 0, door.transom], ...windows.east.map((w) => [w.at - w.wide / 2, w.at + w.wide / 2, w.low, w.high])],
    N: windows.north.map((w) => [w.at - w.wide / 2, w.at + w.wide / 2, w.low, w.high]),
    S: [[SOUTH_DOOR[0], SOUTH_DOOR[1], 0, SOUTH_DOOR[2]]], W: [],
  };
  for (const [put, x, cuts] of [[wallE, [L0, L1], holes.E], [wallN, [S0, S1], holes.N], [wallS, [S0, S1], holes.S], [wallW, [L0, L1], holes.W]]) {
    boarding(b, put, x, [0.16, DADO], { y: 0.012, cuts, paint: "matched", tone: 0.62, wide: 0.085, rough: 0.16 });
    b.shade = 0.78;
    for (const [p, q, e, g] of without([x[0], x[1], DADO, H], cuts)) b.face("lime", put(p, 0, e), put(q, 0, e), put(q, 0, g), put(p, 0, g));
    b.shade = 0.5;
    for (const [p, q] of without([x[0], x[1], 0, 0.17], cuts)) { piece(b, "matched", put, [p, q], [0, 0.026], [0, 0.16]); piece(b, "matched", put, [p, q], [0, 0.034], [0.16, 0.172]); }
    b.shade = 0.55;
    for (const [p, q] of without([x[0], x[1], DADO, DADO + 0.07], cuts)) { piece(b, "matched", put, [p, q], [0, 0.034], [DADO, DADO + 0.05]); piece(b, "matched", put, [p, q], [0, 0.046], [DADO + 0.05, DADO + 0.068]); }
    // A rail for pictures, and a cove under the ceiling.
    piece(b, "matched", put, x, [0, 0.026], [2.98, 3.02]);
    piece(b, "matched", put, x, [0, 0.05], [H - 0.06, H]); piece(b, "matched", put, x, [0, 0.022], [H - 0.12, H - 0.06]);
  }

  // --- The windows: large sheets with a row of small lights over them, in deep casings. ---
  const deep = house.wall + 0.02;
  const open = (put, [x0, x1, z0, z1], sill) => {
    b.shade = 0.6;
    for (const x of [[x0 - 0.11, x0], [x1, x1 + 0.11]]) { piece(b, "matched", put, x, [0, 0.024], [sill ? z0 : 0, z1]); for (const k of [0.3, 0.7]) piece(b, "matched", put, about(x[0] + 0.11 * k, 0.012), [0.024, 0.03], [z0 + 0.12, z1 - 0.02]); }
    piece(b, "matched", put, [x0 - 0.13, x1 + 0.13], [0, 0.03], [z1, z1 + 0.13]); piece(b, "matched", put, [x0 - 0.16, x1 + 0.16], [0, 0.06], [z1 + 0.13, z1 + 0.16]);
    piece(b, "matched", put, [x0, x0 + 0.03], [-deep, 0.002], [z0, z1]); piece(b, "matched", put, [x1 - 0.03, x1], [-deep, 0.002], [z0, z1]); piece(b, "matched", put, [x0, x1], [-deep, 0.002], [z1 - 0.03, z1]);
    if (sill) { piece(b, "matched", put, [x0 - 0.14, x1 + 0.14], [-deep, 0.075], [z0 - 0.03, z0 + 0.005]); piece(b, "matched", put, [x0 - 0.1, x1 + 0.1], [0, 0.022], [z0 - 0.13, z0 - 0.03]); }
  };
  const sash = (put, [x0, x1], [z0, z1], n, m, rim = 0.055) => {
    const y = [-0.115, -0.075], box = (x, z, q = y) => piece(b, "matched", put, x, q, z);
    b.shade = 0.5;
    box([x0, x0 + rim], [z0, z1]); box([x1 - rim, x1], [z0, z1]); box([x0 + rim, x1 - rim], [z0, z0 + rim * 1.3]); box([x0 + rim, x1 - rim], [z1 - rim, z1]);
    const [p, q, e, g] = [x0 + rim, x1 - rim, z0 + rim * 1.3, z1 - rim];
    for (let i = 1; i < n; i++) box(about(p + ((q - p) * i) / n, 0.011), [e, g], [-0.108, -0.082]);
    for (let j = 1; j < m; j++) box([p, q], about(e + ((g - e) * j) / m, 0.011), [-0.108, -0.082]);
    panes.push(...lights((x, z) => put(x, -0.095, z), [p, q], [e, g], n, m));
  };
  for (const [put, list] of [[wallE, windows.east], [wallN, windows.north]]) for (const w of list) {
    const x0 = w.at - w.wide / 2, x1 = w.at + w.wide / 2, bar = w.high - 0.55;
    open(put, [x0, x1, w.low, w.high], true);
    sash(put, [x0 + 0.03, w.at + 0.012], [w.low, bar], 1, 1); sash(put, [w.at - 0.012, x1 - 0.03], [w.low, bar], 1, 1);
    piece(b, "matched", put, [x0, x1], [-0.13, -0.05], about(bar, 0.028));
    sash(put, [x0 + 0.03, x1 - 0.03], [bar + 0.02, w.high - 0.03], 8, 1, 0.04);
  }
  // The street door stands open, folded back along the north wall. Over it a light with two bars.
  const [d0, d1] = about(door.l, door.wide / 2);
  open(wallE, [d0, d1, 0, door.transom], false);
  piece(b, "matched", wallE, [d0, d1], [-deep, 0.01], [door.high, door.high + 0.06]);
  sash(wallE, [d0 + 0.03, d1 - 0.03], [door.high + 0.06, door.transom - 0.03], 3, 1, 0.04);
  b.shade = 0.6; b.block("oak", [S1 - 0.02, house.s[1] + 0.06], [d0, d1], [-0.02, 0.012], 0.005); // the sill, worn hollow
  leaf(b, (x, y, z) => [S1 - 0.04 - x, d1 - 0.02 - y + 0.06, z + 0.012], door.wide - 0.07, door.high - 0.03, { glass: [2, 2], panes, tone: 0.55, sill: 0.98 });
  // The door to the rooms at the back is shut.
  const [e0, e1, eh] = SOUTH_DOOR;
  b.shade = 0.58;
  for (const x of [[e0 - 0.11, e0], [e1, e1 + 0.11]]) piece(b, "matched", wallS, x, [0, 0.026], [0, eh]);
  piece(b, "matched", wallS, [e0 - 0.13, e1 + 0.13], [0, 0.03], [eh, eh + 0.13]);
  b.face("frame", ...[[e0 - 0.2, 0], [e0 - 0.2, eh + 0.2], [e1 + 0.2, eh + 0.2], [e1 + 0.2, 0]].map(([x, z]) => wallS(x, -0.06, z))); // the dark behind its joints
  leaf(b, (x, y, z) => wallS(e0 + 0.004 + x, y - 0.01, z + 0.008), e1 - e0 - 0.008, eh - 0.012, { tone: 0.56 });

  // --- The gas: a pipe along the ceiling, two pendants and three brackets. ---
  const pipeZ = H - 0.02;
  b.shade = 0.9;
  b.pipe("cast", [[2.42, L1 - 0.02, 1.0], [2.42, L1 - 0.02, pipeZ], [2.42, 2.1, pipeZ]], 0.009, { bend: 0.03, n: 8 }).pipe("cast", [[lamps[0][0], lamps[0][1], pipeZ], [2.42, 2.1, pipeZ], [lamps[1][0], lamps[1][1], pipeZ]], 0.009, { n: 8 }).pipe("cast", [[2.42, 2.1, pipeZ], [lamps[3][0], 2.1, pipeZ], [lamps[3][0], L0 + 0.02, pipeZ], [lamps[3][0], L0 + 0.02, lamps[3][2] - 0.1]], 0.008, { bend: 0.03, n: 8 });
  const flames = [], burner = ([s, l, z]) => {
    b.turned("brass", [s, l, z - 0.075], [s, l, z - 0.02], [[0, 0.011], [0.2, 0.014], [0.35, 0.008], [0.8, 0.007], [1, 0.0085]], 12, 1).turned("porcelain", [s, l, z - 0.024], [s, l, z - 0.004], [[0, 0.0055], [0.8, 0.0055], [1, 0.0035]], 10, 3);
    b.turned("brass", [s, l, z - 0.07], [s, l, z - 0.058], [[0, 0.034], [0.6, 0.045], [1, 0.047]], 22, 1); // the gallery that carries the globe
    b.rod("brass", [s, l - 0.02, z - 0.088], [s, l + 0.02, z - 0.088], 0.0025, 0.0025, 6).ball("brass", [s, l, z - 0.088], 0.0095, 8); // the cock
    flames.push([s, l, z]);
  };
  for (const [s, l, z] of lamps.slice(0, 2)) {
    b.turned("brass", [s, l, pipeZ - 0.03], [s, l, pipeZ + 0.005], [[0, 0.012], [0.3, 0.03], [0.8, 0.045], [1, 0.045]], 20, 1);
    b.rod("brass", [s, l, z + 0.42], [s, l, pipeZ - 0.02], 0.007, 0.007, 10).ball("brass", [s, l, z + 0.42], 0.022, 10);
    // Two bows go down round the globe and meet under the burner.
    for (const k of both) b.pipe("brass", [[s, l, z + 0.41], [s, l + k * 0.05, z + 0.36], [s, l + k * 0.155, z + 0.16], [s, l + k * 0.155, z - 0.03], [s, l + k * 0.06, z - 0.105], [s, l, z - 0.105]], 0.0048, { bend: 0.06, n: 7 });
    b.rod("brass", [s, l, z - 0.11], [s, l, z - 0.07], 0.007, 0.007, 8);
    burner([s, l, z]);
    // A tin shade, white below, throws the light down on the work.
    b.turned("green", [s, l, z + 0.13], [s, l, z + 0.24], [[0, 0.23], [0.12, 0.215], [0.75, 0.075], [1, 0.06]], 36).turned("white", [s, l, z + 0.127], [s, l, z + 0.236], [[0, 0.228], [0.12, 0.213], [0.75, 0.073], [1, 0.058]], 36);
  }
  for (const [s, l, z, , way] of [[...lamps[2], -1], [...lamps[3], 1]]) {
    const w = way > 0 ? L0 : L1;
    b.turned("brass", [s, w, z - 0.11], [s, w + way * 0.022, z - 0.11], [[0, 0.042], [0.5, 0.042], [1, 0.02]], 20, 3);
    b.pipe("brass", [[s, w + way * 0.02, z - 0.11], [s, w + way * 0.08, z - 0.15], [s, l, z - 0.14], [s, l, z - 0.07]], 0.006, { bend: 0.04, n: 8 });
    burner([s, l, z]);
  }
  const [bs, bl, bz] = lamps[4];
  b.turned("brass", [S0, bl, bz - 0.11], [S0 + 0.022, bl, bz - 0.11], [[0, 0.042], [0.5, 0.042], [1, 0.02]], 20, 3).pipe("brass", [[S0 + 0.02, bl, bz - 0.11], [S0 + 0.1, bl, bz - 0.15], [bs, bl, bz - 0.14], [bs, bl, bz - 0.07]], 0.006, { bend: 0.04, n: 8 }).pipe("cast", [[S0 + 0.012, bl, bz - 0.1], [S0 + 0.012, bl, pipeZ], [S0 + 0.012, L1 - 0.02, pipeZ], [2.42, L1 - 0.02, pipeZ]], 0.008, { bend: 0.03, n: 8 });
  burner(lamps[4]);
  kit.add(b, "The room");
  const flame = shop();
  for (const [s, l, z] of flames) for (const way of [0, 1]) flame.cut("inLamp", way ? "l" : "s", way ? [l - 0.0015, l + 0.0015] : [s - 0.0015, s + 0.0015], [[0, 0], [0.012, 0.008], [0.024, 0.03], [0.016, 0.045], [0.009, 0.04], [0, 0.055], [-0.009, 0.04], [-0.016, 0.045], [-0.024, 0.03], [-0.012, 0.008]].map(([x, y]) => [(way ? s : l) + x * (way ? 0.35 : 1), z + y]));
  const fire = kit.add(flame, "moves");
  // Glass globes round the flames.
  const globes = [];
  for (const [s, l, z] of flames) for (let j = 0; j < 14; j++) for (let i = 0; i < 6; i++) {
    const p = (a, t) => { const r = [0.046, 0.074, 0.088, 0.086, 0.07, 0.052, 0.05][t], w = (a * PI) / 7; return [s + r * cos(w), l + r * sin(w), z - 0.058 + 0.027 * t]; };
    globes.push([p(j, i), p(j + 1, i), p(j + 1, i + 1), p(j, i + 1)]);
  }
  kit.group.add(glazing([...panes, ...globes], kit.glass, "Glass"));

  // --- Gilt letters on the panes, to be read from the street. ---
  const letters = (lines) => drawing(1024, 512, (c, w, h) => {
    c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    for (const [text, y, size, arc = 0] of lines) {
      c.font = `bold ${size}px Georgia, "Times New Roman", serif`;
      const wide = c.measureText(text).width, tight = Math.min(1, 940 / wide), place = (paint) => {
        c.save(); c.translate(w / 2, y); c.scale(tight, 1);
        if (!arc) paint(text, 0, 0);
        else { let x = -wide / 2; for (const ch of text) { const q = c.measureText(ch).width, m = x + q / 2; c.save(); c.translate(m, arc * ((m / (wide / 2)) ** 2)); c.rotate(((2 * arc * m) / (wide / 2) ** 2)); paint(ch, 0, 0); c.restore(); x += q; } }
        c.restore();
      };
      c.strokeStyle = "#17110a"; c.lineWidth = size * 0.14; place((t, x, z) => c.strokeText(t, x, z));
      c.fillStyle = "#d9a441"; place((t, x, z) => c.fillText(t, x, z));
    }
  });
  const glass = (lines, at, right, wide, high) => { const mesh = kit.label(letters(lines), at, right, [0, 0, 1], wide, high); mesh.name = "moves"; return mesh; };
  const union = [["WESTERN UNION", 150, 120, 26], ["TELEGRAPH OFFICE", 330, 84]], phones = [["TELEPHONE", 150, 130, 26], ["EXCHANGE", 330, 96]];
  const [w0] = windows.east;
  glass(union, [S1 + 0.088, w0.at - w0.wide / 4, 1.75], [0, 1, 0], 0.98, 0.49); glass(phones, [S1 + 0.088, w0.at + w0.wide / 4, 1.75], [0, 1, 0], 0.98, 0.49);
  for (const [i, w] of windows.north.entries()) glass(i ? phones : union, [w.at, L1 + 0.088, 1.78], [-1, 0, 0], 0.86, 0.43);
  return {
    show(exchange, time) {
      // The flames breathe a little, all of them together, as the pressure in the main goes.
      fire.scale.y = 1 + 0.004 * sin(time * 9) + 0.003 * sin(time * 23);
    },
  };
}

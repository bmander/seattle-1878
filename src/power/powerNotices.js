import * as T from "three";
import { UP, cross, doors, inner, offices, stores } from "./powerPlan.js";
import { powerMaterial } from "./powerPaint.js";
import { drawing } from "../machinery/workshop.js";
import { PI, about, both, cos, inside, piece, sin } from "./powerWalls.js";
import { HIGH, counter, officeDoors } from "./powerRooms.js";
// Boards that say what one may not do here, and two clocks. The words are ours, in the way
// such houses spoke. All boards are painted on one canvas, cell by cell.
const [S0, S1] = inner.s, [L0, L1] = inner.l, smith = cross.smithy + 0.12, front = offices.l[1] + 0.045;
// Which way a board looks: its right and left as one reads it.
const EAST = [0, 1, 0], WEST = [0, -1, 0], NORTH = [-1, 0, 0], SOUTH = [1, 0, 0];
const WHITE = ["#d9d3bf", "#1d1b19"], BLACK = ["#1c1c1b", "#d8d2bd"], RED = ["#8c1f18", "#e6dfc9"], PAPER = ["#cbbf9d", "#2a241d"], GREEN = ["#1f3a2b", "#dccf9a"];
// [lines, look, middle, right, wide, high]. A line that begins with a minus is small.
const list = [
  [["DANGER", "500 VOLTS", "-Dry feet. Dry hands. One hand at a time."], RED, [smith + 0.02, 1.72, 1.78], EAST, 0.8, 0.5],
  [["OIL ROOM", "-NO SMOKING.  NO OPEN LIGHT."], RED, [46.45, L0 + 0.02, 1.5], NORTH, 0.72, 0.34],
  [["NO SMOKING"], WHITE, [smith + 0.02, -5.7, 2.0], EAST, 0.84, 0.2],
  [["NO SMOKING", "-in the car house"], WHITE, [24.95, L1 - 0.02, 5.75], SOUTH, 0.95, 0.34],
  [["LINE CLEAR ?", "-Ask before you run a car out."], BLACK, [S0 + 0.02, 2.1, 6.76], EAST, 0.96, 0.29],
  [["MEN IN THE PIT", "-Run dead slow. Ring twice."], RED, [21.05, L1 - 0.02, 5.6], SOUTH, 0.95, 0.42],
  [["FIRE WALL", "-This door shuts by itself. Leave nothing in its way."], WHITE, [cross.fire[0] - 0.02, -4.85, 2.12], WEST, 0.86, 0.32],
  [["FOR FIRE ONLY"], RED, [smith + 0.02, 3.38, 2.12], EAST, 0.9, 0.16],
  [["FOR FIRE ONLY"], RED, [12.85, L1 - 0.02, 5.62], SOUTH, 0.9, 0.16],
  [["FOR FIRE ONLY"], RED, [50.37, L1 - 0.02, 5.62], SOUTH, 0.9, 0.16],
  [["ENGINE ROOM BELOW", "-No admittance except on business."], BLACK, [stores.landing.s[0] - 0.066, 0.18, 6.12], WEST, 1.3, 0.3],
  [["STORE"], WHITE, [57.8, stores.corner.l[1] + 0.066, 6.02], NORTH, 0.6, 0.16],
  [["REPAIR SHOP"], WHITE, [cross.windows - 0.1, 0, UP + doors.shop.high + 0.085], WEST, 1.1, 0.15],
  ...["OFFICE", "SUPERINTENDENT", "CONDUCTORS"].map((name, i) => [[name], BLACK, [(officeDoors[i][0] + officeDoors[i][1]) / 2, front + 0.018, HIGH - 0.17], NORTH, i === 1 ? 1.0 : 0.8, 0.14]),
  [["PAY IN HERE", "-Count it twice, and wait for your slip."], GREEN, [(counter.s[0] + counter.s[1]) / 2, front + 0.018, counter.z[1] + 0.3], NORTH, 1.0, 0.27],
  [["FIREMEN", "-First the glass, then the gauge, then the fire."], WHITE, [S1 - 0.02, 2.1, 2.05], WEST, 0.95, 0.34],
  [["RULES FOR MOTORMEN", "-Keep the handle in your pocket when you leave the car.", "-Shut off before you cross a section or a frog.", "-Feel for the brake before you go down a hill.", "-Two bells, go. One bell, stop. Three, stop at once.", "-Never run past a man on a ladder.", "-Sand is for rails, not for boys.", "-Whoever finds the wire down stays with it."], PAPER, [10.35, front + 0.006, 5.2], NORTH, 0.46, 0.62],
  [["NOTICE", "-Coats found in the cars go to the office.", "-Umbrellas also.", "-Dogs do not ride on the platform."], PAPER, [11.05, front + 0.006, 5.3], NORTH, 0.36, 0.38],
];
const COLS = 4, ROWS = 6, W = 512, H = 200;
function sheet() {
  return drawing(COLS * W, ROWS * H, (c) => list.forEach(([lines, [ground, ink], , , wide, high], k) => {
    const x = (k % COLS) * W, y = Math.floor(k / COLS) * H, tall = (W * high) / wide; // drawn in its true shape, then squeezed into the cell
    c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, W, H); c.clip(); c.scale(1, H / tall);
    c.fillStyle = ground; c.fillRect(0, 0, W, tall);
    if (ground !== PAPER[0]) { c.strokeStyle = ink; c.lineWidth = 3; c.strokeRect(9, 9, W - 18, tall - 18); }
    c.fillStyle = ink; c.textAlign = "center"; c.textBaseline = "middle";
    const weight = lines.map((l) => (l[0] === "-" ? (lines.length > 3 ? 0.7 : 0.5) : 1)), sum = weight.reduce((a, b) => a + b, 0), room = tall - (lines.length > 3 ? 40 : 34);
    let at = lines.length > 3 ? 22 : 17;
    lines.forEach((text, i) => {
      const line = text.replace("-", text[0] === "-" ? "" : "-"), h = (room * weight[i]) / sum, size = h * (lines.length === 1 ? 0.94 : 0.8);
      c.font = `${i ? "" : "bold "}${size}px Georgia, serif`; c.fillText(line, W / 2, at + h / 2 + size * 0.05, W - 44); at += h;
    });
    // Handled, rained on and wiped since.
    for (let i = 0; i < 90; i++) { const r = Math.abs(sin(i * 91.7 + k)) , q = Math.abs(sin(i * 37.1 + k * 3)); c.fillStyle = i % 3 ? "rgba(60,48,30,.07)" : ground; c.globalAlpha = i % 3 ? 1 : 0.35; c.fillRect(W * r, tall * q, i % 3 ? 60 * q : 2 + 7 * q, i % 3 ? 18 * r : 1.5); }
    c.restore();
  }));
}
// Flat pictures of one drawing, as a single mesh. Each has the corner and size of its cell.
export function pictures(items, material, name) {
  const pos = [], normal = [], uv = [];
  for (const [at, right, wide, high, [u0, v0, u1, v1]] of items) {
    const n = [right[1], -right[0], 0];
    for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const s = at[0] + right[0] * (i - 0.5) * wide, l = at[1] + right[1] * (i - 0.5) * wide; pos.push(s, at[2] + (j - 0.5) * high, -l); normal.push(n[0], n[2], -n[1]); uv.push(i ? u1 : u0, j ? v1 : v0); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new T.BufferAttribute(new Float32Array(normal), 3)); g.setAttribute("uv", new T.BufferAttribute(new Float32Array(uv), 2));
  g.computeBoundingSphere();
  const mesh = new T.Mesh(g, material);
  mesh.name = name;
  return mesh;
}
export function notices(kit) {
  const boards = inside(6), items = list.map(([, look, at, right, wide, high], k) => {
    const i = k % COLS, j = Math.floor(k / COLS), e = 0.002, put = (x, y, z) => [at[0] + right[0] * x + right[1] * y, at[1] + right[1] * x - right[0] * y, at[2] + z];
    // y looks out of the board, which is a finger thick.
    if (look !== PAPER) { boards.shade = 0.6; piece(boards, "board", put, about(0, wide / 2 + 0.006), [-0.02, -0.006], about(0, high / 2 + 0.006)); boards.shade = 0.9; for (const x of both) for (const z of both) boards.studs("worn", [put(x * (wide / 2 - 0.03), 0, z * (high / 2 - 0.03))], [right[1], -right[0], 0], 0.007, 0.4); }
    return [at, right, wide, high, [i / COLS + e, 1 - (j + 1) / ROWS + e, (i + 1) / COLS - e, 1 - j / ROWS - e]];
  });
  kit.add(boards, "noticeBoards");
  const mesh = pictures(items, powerMaterial(kit.uniforms, sheet()), "notices");
  kit.group.add(mesh);
  return mesh;
}

// --- The clocks. One looks over the engine room from the wall of the smithy, the other hangs
// beside the starter's lantern. A master keeps them by hand: they show the time of the evening.
const CLOCKS = [[smith, 0, 2.8, 0.2], [S0, 2.93, 7.05, 0.17]];
export function clocks(kit) {
  const n = 256, face = drawing(n, n, (c) => {
    c.clearRect(0, 0, n, n); c.fillStyle = "#ddd6c2"; c.beginPath(); c.arc(128, 128, 126, 0, 2 * PI); c.fill();
    c.strokeStyle = c.fillStyle = "#1a1714"; c.lineWidth = 2; for (const r of [118, 108]) { c.beginPath(); c.arc(128, 128, r, 0, 2 * PI); c.stroke(); }
    for (let i = 0; i < 60; i++) { const a = (i * PI) / 30; c.lineWidth = i % 5 ? 1.5 : 5; c.beginPath(); c.moveTo(128 + 108 * sin(a), 128 - 108 * cos(a)); c.lineTo(128 + 118 * sin(a), 128 - 118 * cos(a)); c.stroke(); }
    c.font = "bold 27px Georgia, serif"; c.textAlign = "center"; c.textBaseline = "middle";
    ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"].forEach((t, i) => { const a = (i * PI) / 6; c.save(); c.translate(128 + 89 * sin(a), 128 - 89 * cos(a)); c.rotate(a); c.fillText(t, 0, 0); c.restore(); });
  });
  const cases = inside(6), hands = [], root = new T.Group();
  root.name = "moves";
  kit.group.add(root);
  for (const [s, l, z, r] of CLOCKS) {
    cases.shade = 0.9;
    cases.turned("walnut", [s, l, z], [s + 0.07, l, z], [[0, r + 0.045], [0.55, r + 0.05], [0.8, r + 0.035], [1, r + 0.012], [1, r - 0.004], [0.62, r - 0.008]], 40);
    cases.turned("brass", [s + 0.055, l, z], [s + 0.075, l, z], [[0, r + 0.004], [0.6, r + 0.006], [1, r - 0.004]], 40);
    cases.rod("brass", [s + 0.05, l, z], [s + 0.068, l, z], 0.007, 0.005, 10, 3);
    for (const [k, long, wide] of [[0, 0.56, 0.05], [1, 0.84, 0.032]]) {
      const b = inside(6), x = s + 0.054 + 0.005 * k; b.at = [x, l, z]; b.along = "z";
      b.cut("black", "s", [x, x + 0.003], [[l - r * wide * 0.7, z - r * 0.16], [l + r * wide * 0.7, z - r * 0.16], [l + r * wide * 1.3, z + r * long * 0.72], [l, z + r * long], [l - r * wide * 1.3, z + r * long * 0.72]]);
      const mesh = kit.add(b, "clockHand", root); mesh.position.set(x, z, -l); hands.push([mesh, k]);
    }
  }
  kit.add(cases, "clockCases");
  kit.group.add(pictures(CLOCKS.map(([s, l, z, r]) => [[s + 0.045, l, z], EAST, 2 * r, 2 * r, [0, 0, 1, 1]]), powerMaterial(kit.uniforms, face), "clockFaces"));
  return (clock) => { const t = 7 + clock / 3600; for (const [mesh, k] of hands) mesh.rotation.x = -2 * PI * (k ? t % 1 : (t % 12) / 12); };
}

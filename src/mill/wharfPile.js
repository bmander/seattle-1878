import { drawing, shop } from "../machinery/workshop.js";
import { lay } from "./lumberPile.js";
import { write, written } from "./millHouse.js";
import { DECK, inch } from "./millPlan.js";
// The lumber of a bill as it lies on the wharf, board by board, with the name of the house on
// a board beside it. lumberPile.js says where every piece goes.
const { floor, max, min, sin } = Math;
const chance = (a, b = 0) => { const x = sin(a * 91.3 + b * 47.77) * 43758.5453; return x - floor(x); };
const SIGN = { s: 73.7, l: 6.45, z: DECK + 1.28, wide: 1.3, high: 0.66 };
const SOON = 14, WITHIN = 12; // pieces a second at least, and seconds for however many

// One lot. marks[i] is how many corners there are with i pieces laid, to let it grow.
export function wood({ line, items }, dressed) {
  const b = shop(), marks = [0];
  items.forEach(({ stick, box: [s0, s1, l0, l1, z0, z1] }, i) => {
    const seed = line * 131 + i, tone = chance(seed, 2);
    b.open = 7;
    if (stick) {
      b.shade = 0.75;
      b.box("board", [s0, s1], [l0, l1], [z0, z1]);
    } else {
      // Fresh from the saw and still wet, so all of one colour, heart redder than sap. No
      // board lies quite even with the next.
      const off = 0.018 * (chance(seed, 5) - 0.5), gap = 0.0015 + 0.002 * chance(seed, 6);
      b.shade = (dressed ? 1.12 : 0.88) + 0.34 * tone;
      b.box("fir", [s0 + off, s1 + off + 0.03 * chance(seed, 7) ** 3], [l0 + gap, l1 - gap], [z0, z1 - 0.0006]);
    }
    marks.push(b.count);
  });
  return { b, marks };
}
function stake() {
  const b = shop(), { s, l, z, wide: w, high: h } = SIGN;
  b.open = 7;
  b.shade = 0.95;
  b.block("board", [s - w / 2, s + w / 2], [l + 0.002, l + inch], [z - h / 2, z + h / 2], 0.004);
  b.shade = 0.8;
  for (const e of [-1, 1]) {
    b.block("board", [s + e * (w / 2 - 0.13) - 0.04, s + e * (w / 2 - 0.13) + 0.04], [l + inch, l + 0.075], [DECK, z + h / 2 + 0.05], 0.004);
    b.rod("board", [s + e * (w / 2 - 0.13), l + 0.06, z - 0.05], [s + e * (w / 2 - 0.13), l + 0.62, DECK], 0.028, 0.028, 4);
    b.studs("iron", [-0.2, 0.2].map((k) => [s + e * (w / 2 - 0.13), l + 0.002, z + k]), [0, -1, 0], 0.007, 0.5);
  }
  return b;
}
const count = (n) => n.toLocaleString("en-US");
export const signLines = (bill, there = bill.tallied) => [
  bill.data.sign[0], bill.data.sign[1],
  there === bill.pieces ? `All ${count(there)} pieces` : `${count(there)} of ${count(bill.pieces)} pieces`,
];
function paint(texture, lines) {
  const ctx = texture.image.getContext("2d"), { width: w, height: h } = texture.image;
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#a98d64";
  ctx.fillRect(0, 0, w, h);
  // The grain of the board, then the brush with lampblack.
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = `rgba(${chance(i, 1) > 0.5 ? "70,48,24" : "205,178,130"},${0.05 + 0.12 * chance(i, 2)})`;
    ctx.fillRect(w * (chance(i, 3) - 0.3), h * chance(i, 4), w * (0.2 + 0.8 * chance(i, 5)), 1 + 2.5 * chance(i, 6));
  }
  ctx.strokeStyle = ctx.fillStyle = "#16130f";
  ctx.lineCap = ctx.lineJoin = "round";
  const rows = [[0.36, 13], [0.61, 10], [0.87, 10]];
  lines.forEach((line, i) => {
    const u = min(rows[i][1], (w - 70) / written(line));
    write(ctx, line, (w - written(line) * u) / 2, h * rows[i][0], u, i * 3 + 5);
  });
  ctx.globalAlpha = 1;
  texture.needsUpdate = true;
}

export function buildPile(kit) {
  const { add, group, label } = kit, lots = [];
  let sign = null, text = "", rest = 0, left = "";
  const reveal = (lot, n) => {
    lot.shown = n;
    lot.mesh.geometry.setDrawRange(0, lot.marks[n]);
  };
  function board(bill, there) {
    const lines = signLines(bill, there);
    if (!sign) {
      const texture = drawing(768, 390, () => {}), { s, l, z, wide, high } = SIGN, face = label(texture, [s, l, z], [1, 0, 0], [0, 0, 1], wide - 0.01, high - 0.01);
      face.name = "pile";
      sign = { texture, meshes: [add(stake(), "pile"), face] };
    }
    if (text !== (text = lines.join("\n"))) paint(sign.texture, lines);
  }
  return {
    // Whether the lumber lies there at the date, and how it grows. Tells whether anything
    // has changed. at once is for a visitor who was not there to see it.
    // gone counts the pieces of each line that wagons have taken away.
    stand(bill, there, dt, atOnce = false, gone = null) {
      let changed = false;
      const count = (i) => bill.lines[i].lot - (gone?.[i] ?? 0), some = bill.stacked.filter((i) => count(i) > 0);
      // After every load the rest is stacked anew. It only grows bit by bit while it comes from the mill.
      const taken = left !== (left = (gone ?? []).join());
      if (taken || lots.length > some.length || lots.some(({ line }, i) => line !== some[i])) {
        atOnce ||= taken;
        for (const { mesh } of lots.splice(0)) {
          group.remove(mesh);
          mesh.geometry.dispose();
        }
        changed = true;
      }
      if (lots.length < some.length) {
        for (const lot of lay(bill.lines, some, { count }).slice(lots.length)) {
          const { b, marks } = wood(lot, bill.lines[lot.line].dressed), mesh = add(b, "pile");
          lots.push({ line: lot.line, mesh, marks, shown: 0 });
          reveal(lots.at(-1), 0);
        }
        board(bill, some.reduce((n, i) => n + count(i), 0));
        group.updateMatrixWorld(true);
        changed = true;
      }
      const seen = there && lots.length > 0;
      for (const mesh of [...lots.map((q) => q.mesh), ...(sign?.meshes ?? [])]) if (mesh.visible !== seen) {
        mesh.visible = seen;
        changed = true;
      }
      const more = lots.reduce((n, q) => n + q.marks.length - 1 - q.shown, 0);
      if (!more) rest = 0;
      else {
        rest += atOnce || !seen ? more : dt * max(SOON, more / WITHIN);
        for (const lot of lots) {
          const n = min(floor(rest), lot.marks.length - 1 - lot.shown);
          if (n < 1) continue;
          reveal(lot, lot.shown + n);
          rest -= n;
          changed = true;
        }
      }
      return changed;
    },
    // The lines of the lots of which something is to be seen.
    get here() { return new Set(lots.filter((q) => q.shown).map((q) => q.line)); },
  };
}

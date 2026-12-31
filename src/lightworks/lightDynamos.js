import * as T from "three";
import { about, bench, both, fitter, nuts, oilCup, order, pulley, three } from "../mill/millParts.js";
import { drawing } from "../machinery/workshop.js";
import { sparkMaterial, sparks } from "../power/powerSparks.js";
import { along, board, dynamo, dynamos, over } from "./lightPlan.js";
import { lightMaterial } from "./lightPaint.js";
// The two dynamos, after the pattern that Edison's works made about 1885: two upright magnets under a
// heavy yoke of iron, with the armature turning between the blocks at their feet. The feet stand on
// zinc, that keeps the magnetism out of the bed. Copper brushes on a rocker, 110 volts. The sizes are
// estimates. x is s from the shaft, y runs along the shaft away from the pulley, z is up.
const { PI, cos, sin, max, min, floor } = Math;
const AX = dynamo.z, BODY = along.body, COM = along.brush, COMR = 0.085, SWING = 0.45;
const BRUSH = [0.35, PI + 0.35]; // where the brushes stand
const TOP = dynamo.high, LIMB = 0.205, FAT = 0.135;

const plate = (n) => drawing(420, 250, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "#c39a4c"); g.addColorStop(0.5, "#dcb566"); g.addColorStop(1, "#b48a40");
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.strokeStyle = c.fillStyle = "#2a1d0c"; c.lineWidth = 6; c.strokeRect(14, 14, w - 28, h - 28);
  c.textAlign = "center"; c.textBaseline = "middle";
  for (const [text, y, size] of [["EDISON DYNAMO", 58, 34], [`No. ${n}`, 118, 58], [`${dynamo.lamps} LAMPS   ${dynamo.volts} VOLTS`, 190, 30]]) { c.font = `bold ${size}px Georgia, 'Times New Roman', serif`; c.fillText(text, w / 2, y, w - 60); }
});
// A material of its own for one machine, in which copper and winding can go black.
function ownPaint(kit) {
  const material = lightMaterial(kit.uniforms), palette = material.uniforms.palette.value.map((v) => v.clone());
  material.uniforms.palette = { value: palette };
  const found = ["copper", "winding"].map((paint) => { const m = bench([0, 0, 0]).box(paint, [0, 1], [0, 1], [0, 1]).mesh(material), i = m.geometry.attributes.look.array[0]; m.geometry.dispose(); return { paint: palette[i], plain: palette[i].clone() }; });
  const blacks = found.map(({ plain }) => new T.Vector4(0.016, 0.013, 0.012, 2 * floor(plain.w / 2) + 0.06));
  return { material, char(i, share) { found[i].paint.lerpVectors(found[i].plain, blacks[i], share); } };
}

export function buildDynamos(kit) {
  const f = fitter(kit), places = {};
  const machines = dynamos.map((d) => {
    const { n, way } = d, P = (x, y, z) => [d.s + x, d.l + way * y, z], Y = (a, c) => order(d.l + way * a, d.l + way * c), X = (a, c) => [d.s + a, d.s + c], b = bench([0, 0, 0], 5);
    // --- A bed of timber on rails, with the screws that draw the belt tight. ---
    b.shade = 0.75;
    for (const x of both) b.block("oak", X(...about(x * 0.32, 0.09)), Y(0.0, 1.56), [0, 0.1], 0.008);
    b.shade = 1;
    b.block("cast", X(-0.42, 0.42), Y(0.08, 1.5), [0.1, dynamo.bed - 0.035], 0.012);
    for (const y of [0.3, 1.3]) { b.rod("steel", P(-0.5, y, 0.13), P(-0.4, y, 0.13), 0.012, 0.012, 8); b.block("worn", X(-0.515, -0.49), Y(y - 0.016, y + 0.016), about(0.13, 0.016), 0.003); }
    b.block("tin", X(-0.37, 0.37), Y(BODY - 0.27, BODY + 0.27), [dynamo.bed - 0.035, dynamo.bed + 0.02], 0.004); // the zinc
    // --- The blocks at the feet, hollowed for the armature. ---
    const arc = Array.from({ length: 15 }, (_, i) => { const w = -1.2 + (i * 2.4) / 14; return [0.155 * cos(w), AX + 0.155 * sin(w)]; });
    for (const x of both) {
      b.cut("cast", "l", Y(BODY - 0.24, BODY + 0.24), [...arc, [0.06, AX + 0.2], [0.06, 0.79], [0.35, 0.79], [0.35, dynamo.bed + 0.02], [0.06, dynamo.bed + 0.02], [0.06, AX - 0.2]].map(([p, q]) => [d.s + x * p, q]), { bevel: 0.008 });
      // The magnet: a core under many turns of wire, bound with cord and black with shellac.
      const at = (z) => P(x * LIMB, BODY, z);
      b.turned("cast", at(0.785), at(TOP - 0.19), [[0, FAT - 0.02], [1, FAT - 0.02]], 24);
      for (const z of [0.795, 1.1, TOP - 0.215]) b.turned("rubber", at(z), at(z + 0.016), [[0, FAT - 0.02], [0, FAT + 0.022], [1, FAT + 0.022], [1, FAT - 0.02]], 26);
      nuts(b, [[d.s + x * LIMB, d.l + way * (BODY - 0.1), TOP], [d.s + x * LIMB, d.l + way * (BODY + 0.1), TOP]], [0, 0, 1], 0.028, { end: 0.4 });
      // Its two ends of wire down to the posts.
      b.pipe("rubber", [P(x * (LIMB + 0.05), BODY + 0.12, TOP - 0.2), P(x * (LIMB + 0.06), BODY + 0.27, TOP - 0.24), P(x * 0.2, BODY + 0.3, 1.0), P(x * 0.12, BODY + 0.3, 0.87)], 0.006, { bend: 0.05, n: 6 });
    }
    b.block("cast", X(-0.37, 0.37), Y(BODY - 0.17, BODY + 0.17), [TOP - 0.19, TOP], 0.016);
    b.turned("cast", P(0, BODY, TOP), P(0, BODY, TOP + 0.03), [[0, 0.036], [1, 0.02]], 14, 3).ring("worn", P(0, BODY, TOP + 0.06), [0, 1, 0], 0.036, 0.01, 20, 7);
    b.stripe("gold", "l", d.l - way * 0 + way * (BODY - 0.1705), -way, [[-0.34, TOP - 0.165], [0.34, TOP - 0.165], [0.34, TOP - 0.025], [-0.34, TOP - 0.025]].map(([x, z]) => [d.s + x, z]), 0.005);
    // The wood between the feet with the two posts of the machine.
    b.block("walnut", X(-0.2, 0.2), Y(BODY + 0.245, BODY + 0.275), [0.8, 0.95], 0.006);
    for (const x of both) b.turned("brass", P(x * 0.12, BODY + 0.275, 0.875), P(x * 0.12, BODY + 0.33, 0.875), [[0, 0.022], [0.2, 0.022], [0.25, 0.012], [0.6, 0.012], [0.62, 0.022], [1, 0.02]], 14, 1);
    // --- Two bearings on pillars from the bed. ---
    for (const y of along.bearing) {
      b.cut("cast", "l", Y(y - 0.055, y + 0.055), [[-0.17, dynamo.bed - 0.035], [0.17, dynamo.bed - 0.035], [0.075, AX - 0.06], [0.075, AX + 0.045], [0.045, AX + 0.075], [-0.045, AX + 0.075], [-0.075, AX + 0.045], [-0.075, AX - 0.06]].map(([p, q]) => [d.s + p, q]), { bevel: 0.007 });
      b.turned("bronze", P(0, y - 0.066, AX), P(0, y + 0.066, AX), [[0, 0.032], [0, 0.05], [1, 0.05], [1, 0.032]], 16);
      oilCup(b, P(0, y, AX + 0.075), 0.022);
    }
    f.put(b, "dynamo" + n);
    f.grab("cup" + n, null, P(0, along.bearing[1], AX + 0.13), [0.12, 0.12, 0.14]).userData.shape = f.ghost(P(0, along.bearing[1], AX + 0.115), [0, 0, 1], 0.034, 0.09);
    f.grab("bearing" + n, null, P(0, along.bearing[1], AX - 0.04), [0.2, 0.16, 0.22]).userData.shape = f.ghost(P(0, along.bearing[1], AX), [0, 1, 0], 0.07, 0.13);

    // --- What turns: the pulley, the armature under its bands, and the copper bars. ---
    const paint = ownPaint(kit), axis = [d.s, d.l + way * BODY, AX], t = bench(axis, 4), w = bench(axis, 4);
    t.rod("bright", P(0, -0.16, AX), P(0, along.bearing[1] + 0.1, AX), 0.031, 0.031, 16);
    pulley(t, "cast", P(0, 0, AX), [0, 1, 0], dynamo.r, 0.27, { n: 5, shaft: 0.031 });
    const spin = f.put(t, "moves");
    w.turned("winding", P(0, BODY - 0.29, AX), P(0, BODY + 0.31, AX), [[0, 0.05], [0.05, 0.115], [0.12, 0.138], [0.88, 0.138], [0.96, 0.11], [1, 0.07]], 30);
    for (const y of [-0.16, 0, 0.16]) w.turned("brass", P(0, BODY + y - 0.012, AX), P(0, BODY + y + 0.012, AX), [[0, 0.1385], [0, 0.1405], [1, 0.1405], [1, 0.1385]], 30);
    const bars = 40;
    w.turned("copper", P(0, COM - 0.085, AX), P(0, COM + 0.07, AX), [[0, 0.035], [0, COMR + 0.012], [0.1, COMR + 0.012], [0.12, COMR], [1, COMR], [1, 0.035]], bars);
    for (let i = 0; i < bars; i++) { const a = (i * 2 * PI) / bars; w.rod("copper", P(0.1 * cos(a), BODY + 0.29, AX + 0.1 * sin(a)), P((COMR + 0.008) * cos(a), COM - 0.08, AX + (COMR + 0.008) * sin(a)), 0.004, 0.004, 4, 0); w.shade = i % 2 ? 0.55 : 1; w.rod("copper", P((COMR + 0.0004) * cos(a), COM - 0.065, AX + (COMR + 0.0004) * sin(a)), P((COMR + 0.0004) * cos(a), COM + 0.069, AX + (COMR + 0.0004) * sin(a)), 0.0016, 0.0016, 4, 0); w.shade = 1; }
    const drum = f.put(w, "moves", kit.group, paint.material);
    f.grab("sand" + n, null, P(0, COM + 0.02, AX), [0.24, 0.15, 0.22]).userData.shape = f.ghost(P(0, COM - 0.005, AX), [0, 1, 0], COMR + 0.012, 0.16);
    // --- The rocker with two bundles of copper leaves, and its handle. ---
    const r = bench(axis, 5), polar = (a, q, y) => P(q * cos(a), y, AX + q * sin(a));
    r.ring("cast", P(0, COM + 0.1, AX), [0, 1, 0], 0.058, 0.011, 24, 7);
    for (const a of BRUSH) {
      r.rod("cast", polar(a, 0.06, COM + 0.1), polar(a, 0.15, COM + 0.1), 0.011, 0.01, 8).rod("brass", polar(a, 0.15, COM + 0.11), polar(a, 0.15, COM - 0.06), 0.01, 0.01, 9);
      for (const y of [-0.035, 0.03]) for (let i = 0; i < 4; i++) { const q = 0.152 - i * 0.004, u = polar(a, q, COM + y), v = polar(a + 0.62 - i * 0.02, COMR + 0.002, COM + y); r.shade = 0.85 + 0.1 * i; for (const k of [-0.018, 0, 0.018]) r.rod("copper", [u[0], u[1] + k, u[2]], [v[0], v[1] + k, v[2]], 0.0085, 0.006, 5); }
      r.shade = 1; r.block("brass", X(...about(0.152 * cos(a), 0.016)), Y(COM - 0.055, COM + 0.055), about(AX + 0.152 * sin(a), 0.016), 0.003);
    }
    r.rod("worn", polar(PI / 2 + 0.25, 0.06, COM + 0.1), polar(PI / 2 + 0.25, 0.27, COM + 0.1), 0.009, 0.008, 8).turned("rubber", polar(PI / 2 + 0.25, 0.25, COM + 0.1), polar(PI / 2 + 0.25, 0.35, COM + 0.1), [[0, 0.012], [0.3, 0.018], [0.8, 0.017], [1, 0.008]], 12, 3);
    const rock = f.put(r, "moves");
    f.grab("brushes" + n, rock, polar(PI / 2 + 0.25, 0.27, COM + 0.1), [0.14, 0.14, 0.22]);
    const glow = sparkMaterial([1.1, 1.25, 1.7]), stars = [];
    for (const a of BRUSH) for (let i = 0; i < 9; i++) { const q = a + 0.6 + 0.09 * ((i % 3) - 0.4), y = COM - 0.05 + 0.045 * floor(i / 3); stars.push([(COMR + 0.004) * cos(q), (COMR + 0.004) * sin(q), -way * (y - BODY), 0.02 + 0.016 * Math.abs(sin(i * 3.3))]); }
    const spark = sparks(stars, glow, "sparks" + n);
    rock.add(spark);
    // --- The main leads: down from the posts, up the wall and along to the board. ---
    const c = bench([0, 0, 0], 5), up = n === 1 ? 3.05 : 3.12, target = over((n === 1 ? -1 : 1) * 0.36);
    for (const x of both) c.pipe("rubber", [P(x * 0.12, BODY + 0.33, 0.875), P(x * 0.12, BODY + 0.4, 0.95), P(x * 0.12, BODY + 0.4, up), [d.s + x * 0.12 + 0.25, d.l + way * (BODY + 0.4), up], [target + x * 0.05, d.l + way * (BODY + 0.4), up], [target + x * 0.05, board.face - 0.02, up], [target + x * 0.05, board.face - 0.02, board.z[1] - 0.05]], 0.0125, { bend: 0.09, n: 7 });
    f.put(c, "leads" + n);
    const name = kit.label(plate(n), P(-0.372, BODY, TOP - 0.095).map((v, i) => v), [0, -1, 0], [0, 0, 1], 0.2, 0.119);
    name.name = "plate" + n;
    places["dynamo" + n] = three(P(0, BODY, AX));
    places["brushes" + n] = three(P(0, COM, AX));
    return { n, way, spin, drum, rock, paint, glow, spark, black: -1, char: -1 };
  });
  // The winding of the magnets, one piece of many rows for all four.
  const c = bench([0, 0, 0], 5);
  for (const d of dynamos) for (const x of both) for (const [z0, z1] of [[0.811, 1.1], [1.116, TOP - 0.215]]) {
    const rows = 9, line = [[0, FAT]];
    for (let i = 0; i < rows; i++) line.push([(i + 0.45) / rows, FAT + 0.006], [(i + 1) / rows, FAT]);
    const at = (z) => [d.s + x * LIMB, d.l + d.way * BODY, z];
    c.shade = 0.8; c.turned("winding", at(z0), at(z1), line, 28);
  }
  f.put(c, "magnets");
  return {
    places, grabs: f.grabs,
    show(works, time) {
      for (const m of machines) {
        const x = works.machines[m.n - 1], turn = -x.theta;
        m.spin.rotation.z = m.drum.rotation.z = turn;
        m.rock.rotation.z = SWING * max(-1, min(1, x.rocker));
        const black = x.burnt ? 1 : 0.92 * min(1, x.black), char = x.burnt ? 1 : 0.55 * min(1, max(0, x.heat - 0.6) / 0.6);
        if (Math.abs(black - m.black) > 0.004) m.paint.char(0, (m.black = black));
        if (Math.abs(char - m.char) > 0.004) m.paint.char(1, (m.char = char));
        m.spark.visible = x.spark > 0.02;
        if (m.spark.visible) { m.glow.uniforms.power.value = min(1.6, 0.2 + 1.6 * x.spark); m.glow.uniforms.beat.value = x.theta * 3.1 + time * 23; }
      }
    },
  };
}

import * as T from "three";
import { drawing } from "../machinery/workshop.js";
import { armful, match, matchFlame, tin } from "../machinery/firewood.js";
import { can as oiler } from "../machinery/wield.js";
import { about, bench, fitter, three } from "../mill/millParts.js";
import { chance } from "../maths.js";
import { trades } from "./firstControls.js";
import { book, can, matches, tally, wood } from "./firstPlan.js";
// What lies and hangs about in the first mill for a hand to take: split wood and matches, slabs, the oil can, the
// book, and the tags of the crew. All of this is ours, after what was usual.
const card = (wide, high, draw) => drawing(wide, high, (c) => { c.textAlign = "center"; c.textBaseline = "middle"; draw(c); });
const written = (c, text, x, y, size, ink, most) => { c.fillStyle = ink; c.font = `bold ${size}px Georgia, 'Times New Roman', serif`; c.fillText(text, x, y, most); };

export function buildFittings(kit) {
  const f = fitter(kit), homes = {}, hands = {}, hold = new T.Group(), g = kit.group;
  const put = (name, at, draw, open = 6) => { const b = bench(at, open); draw(b); return f.put(b, name); };
  // --- Split wood along the wall. The armful on top is gone while one carries it. ---
  const [w0, w1] = wood.s, [k0, k1] = wood.l, logs = (b, rows, from) => { for (let j = 0; j < rows; j++) for (let i = 0; i < 5; i++) { const n = i + 5 * (j + from), l = k0 + 0.05 + i * 0.075 + 0.02 * chance(n, 1), z = 0.045 + 0.075 * (j + from); b.shade = 0.75 + 0.45 * chance(n, 2); b.rod(n % 4 ? "split" : "bark", [w0 + 0.05 * chance(n, 3), l, z], [w1 - 0.05 * chance(n, 4), l + 0.02 * (chance(n, 5) - 0.5), z], 0.038, 0.034, 6); } };
  put("wood", [w0, k0, 0], (b) => logs(b, 4, 0));
  homes.wood = put("moves", [w0, k0, 0.3], (b) => logs(b, 1, 4));
  f.grab("wood", null, [(w0 + w1) / 2, (k0 + k1) / 2, 0.24], [w1 - w0, k1 - k0, 0.5]);
  const tray = put("matches", matches, (b) => { b.shade = 0.8; b.block("fir", about(matches[0], 0.13), [-3.93, matches[1] + 0.06], [matches[2] - 0.025, matches[2]], 0.004); b.shade = 1; tin(b, matches); });
  f.grab("match", tray, [matches[0], matches[1], matches[2] + 0.04], [0.2, 0.16, 0.16]);
  homes.oil = oiler().mesh(kit.metal, "moves");
  homes.oil.position.copy(three([can[0] + 0.3, can[1], can[2] + 0.17])); g.add(homes.oil);
  f.grab("oil", null, [can[0] + 0.08, can[1], can[2] + 0.1], [0.5, 0.18, 0.24]).userData.skin = homes.oil;
  // --- The book hangs by a string beside the door. ---
  const [bs, bl, bz] = book, cover = put("book", book, (b) => {
    b.block("cream", [bs + 0.006, bs + 0.03], about(bl, 0.085), about(bz, 0.115), 0.002);
    for (const s of [bs, bs + 0.03]) b.block("walnut", [s, s + 0.006], about(bl, 0.092), about(bz, 0.122), 0.002);
    for (const k of [-1, 1]) b.rod("rope", [bs + 0.02, bl + k * 0.07, bz + 0.12], [bs + 0.01, bl, bz + 0.3], 0.003, 0.003, 5, 0);
    b.rod("iron", [bs - 0.06, bl, bz + 0.3], [bs + 0.03, bl, bz + 0.31], 0.005, 0.004, 5);
  });
  kit.label(card(300, 400, (c) => { c.fillStyle = "#2e2118"; c.fillRect(0, 0, 300, 400); c.strokeStyle = "#b9a06a"; c.lineWidth = 5; c.strokeRect(18, 18, 264, 364); ["YESLER’S", "MILL", "1853"].forEach((t, i) => written(c, t, 150, 130 + 62 * i, 44, "#cdb37a", 240)); }), [bs + 0.0375, bl, bz], [0, 1, 0], [0, 0, 1], 0.17, 0.228);
  f.grab("book", cover, [bs + 0.03, bl, bz], [0.14, 0.24, 0.32]);
  // --- The tags of the crew, beside the door. ---
  const { s, l: [t0, t1], z: [z0, z1] } = tally, names = Object.entries(trades), middle = (t0 + t1) / 2, wide = (t1 - t0 - 0.06) / names.length;
  put("tally", [s, middle, z0], (b) => { b.shade = 0.8; b.block("fir", [s - 0.05, s], [t0, t1], [z0, z1], 0.004); });
  kit.label(card(660, 84, (c) => { c.fillStyle = "#3a3026"; c.fillRect(0, 0, 660, 84); written(c, "WHO IS AT WORK", 330, 45, 50, "#e8dcc0"); }), [s + 0.003, middle, z1 - 0.08], [0, 1, 0], [0, 0, 1], t1 - t0 - 0.06, 0.12);
  const tags = names.map(([id, { crew }], i) => {
    const l = t0 + 0.03 + (i + 0.5) * wide, one = (on) => kit.label(card(220, 260, (c) => {
      c.fillStyle = on ? "#dcc79a" : "#4a3a2a"; c.fillRect(0, 0, 220, 260);
      c.fillStyle = "#15110d"; c.beginPath(); c.arc(110, 26, 9, 0, 7); c.fill();
      const ink = on ? "#1c1712" : "#a08c70", words = crew.split(" ");
      words.forEach((t, k) => written(c, t[0].toUpperCase() + t.slice(1), 110, 118 + 40 * (k - (words.length - 1) / 2), 36, ink, 200));
      written(c, on ? "at work" : "resting", 110, 205, 32, ink);
    }), [s + 0.008, l, (z0 + z1 - 0.13) / 2], [0, 1, 0], [0, 0, 1], wide - 0.03, 0.37);
    const pair = { id, on: one(true), off: one(false) };
    for (const tag of [pair.on, pair.off]) tag.name = "tell";
    f.grab("tag-" + id, null, [s + 0.03, l, (z0 + z1 - 0.13) / 2], [0.08, wide, 0.4]).userData.shape = pair.on;
    return pair;
  });

  // --- In a hand. ---
  const one = (id, b) => { hands[id] = b.mesh(kit.metal, id); hands[id].visible = false; hold.add(hands[id]); };
  one("wood", armful()); one("match", match());
  // Three slabs on the left arm, longer than the split wood, with their bark out.
  const load = bench([0, 0, 0], 7);
  for (let i = 0; i < 4; i++) { const s = 0.55 + 0.07 * (i % 2), z = -0.38 + 0.055 * i; load.shade = 0.85 + 0.3 * chance(i, 4); load.cut("split", "l", [-0.5 + 0.05 * chance(i, 1), 0.42 + 0.05 * chance(i, 2)], [[s - 0.06, z], [s + 0.06, z], [s + 0.045, z + 0.035], [s, z + 0.052], [s - 0.045, z + 0.035]], { edge: i % 2 ? "bark" : "split" }); }
  one("slab", load);
  const flame = matchFlame(); hands.match.add(flame);
  hold.name = "hands"; hold.rotation.order = "YZX";

  // --- What lights up under a hand, and what the guide draws its line round. ---
  const grabs = [...Object.values(kit.parts).flatMap((p) => p.grabs ?? []), ...f.grabs];
  for (const box of grabs) {
    const { userData: own, name } = box, skin = own.skin ?? { wood: homes.wood }[name] ?? (box.parent.isMesh ? box.parent : null);
    own.shape ??= skin ?? box;
    if (skin?.material === kit.metal) own.light = (on) => { skin.material = on ? kit.hot : kit.metal; };
  }
  const ghost = (geometry, at) => { const mesh = new T.Mesh(geometry, kit.metal); mesh.visible = false; mesh.position.copy(three(at)); mesh.name = "moves"; g.add(mesh); return mesh; };
  const blocks = kit.solids.map(([[s0, s1], [l0, l1], [a, c]]) => ghost(new T.BoxGeometry(s1 - s0, c - a, l1 - l0), [(s0 + s1) / 2, (l0 + l1) / 2, (a + c) / 2]));
  return {
    grabs: f.grabs, homes, hands, hold, blocks, flame,
    show(works, time) {
      for (const { id, on, off } of tags) { on.visible = works.crew[id]; off.visible = !works.crew[id]; }
      flame.material.uniforms.time.value = time;
    },
  };
}

import * as T from "three";
import { drawing, plate } from "../machinery/workshop.js";
import { armful, match, matchFlame, tin } from "../machinery/firewood.js";
import { can as oiler, scoop } from "../machinery/wield.js";
import { about, bench, fitter, three } from "../mill/millParts.js";
import { chance } from "../maths.js";
import { feeders, trades } from "./lightControls.js";
import { book, can, coal, house, lookout, matches, rail, tally, wood } from "./lightPlan.js";
// What lies and hangs about in the first station for a hand to take: split wood and matches, the shovel in the
// coal, the oil can, new lamps, the book, the tags of the crew, and the ladder. On the platform over the roof
// are three pulls and a speaking tube to the switchboard. All of this is ours, after what was usual.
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
  const tray = put("matches", matches, (b) => { b.shade = 0.8; b.block("fir", about(matches[0], 0.13), [-3.43, matches[1] + 0.06], [matches[2] - 0.025, matches[2]], 0.004); b.shade = 1; tin(b, matches); });
  f.grab("match", tray, [matches[0], matches[1], matches[2] + 0.04], [0.2, 0.16, 0.16]);
  // --- The shovel stands in the coal, and the can on the bench. ---
  homes.coal = scoop().mesh(kit.metal, "moves");
  homes.coal.position.copy(three([0.3, coal.l[1] - 0.3, 0.3])); homes.coal.rotation.order = "YZX"; homes.coal.rotation.set(0, Math.PI / 2, -0.75);
  homes.oil = oiler().mesh(kit.metal, "moves");
  homes.oil.position.copy(three([can[0] + 0.3, can[1], can[2] + 0.17]));
  g.add(homes.coal, homes.oil);
  f.grab("oil", null, [can[0] + 0.08, can[1], can[2] + 0.1], [0.5, 0.18, 0.24]).userData.skin = homes.oil;
  // --- New lamps in straw on their shelf. ---
  const lamps = put("lamps", [-5.9, 3.2, 1.26], (b) => { for (let i = 0; i < 9; i++) { b.shade = 0.9; b.turned("jacket", [-6.32 + i * 0.105, 3.2, 1.26], [-6.32 + i * 0.105, 3.2, 1.37], [[0, 0.012], [0.35, 0.032], [0.6, 0.034], [0.95, 0.016], [1, 0.015]], 9, 1); } });
  f.grab("renew", lamps, [-5.9, 3.2, 1.32], [1, 0.3, 0.2]);
  // --- The book hangs by a string from the post beside the board. ---
  const [bs, bl, bz] = book, cover = put("book", book, (b) => {
    b.block("cream", about(bs, 0.085), [bl + 0.006, bl + 0.03], about(bz, 0.115), 0.002);
    for (const l of [bl, bl + 0.03]) b.block("red", about(bs, 0.092), [l, l + 0.006], about(bz, 0.122), 0.002);
    for (const k of [-1, 1]) b.rod("rope", [bs + k * 0.07, bl + 0.02, bz + 0.12], [bs, bl + 0.01, bz + 0.3], 0.003, 0.003, 5, 0);
    b.rod("iron", [bs, bl - 0.03, bz + 0.3], [bs, bl + 0.03, bz + 0.31], 0.005, 0.004, 5);
  });
  kit.label(card(300, 400, (c) => { c.fillStyle = "#5a2a16"; c.fillRect(0, 0, 300, 400); c.strokeStyle = "#c9a14a"; c.lineWidth = 5; c.strokeRect(18, 18, 264, 364); ["HOW TO", "RUN THE", "STATION"].forEach((t, i) => written(c, t, 150, 130 + 62 * i, 46, "#d8b25c")); }), [bs, bl + 0.0375, bz], [-1, 0, 0], [0, 0, 1], 0.17, 0.228);
  f.grab("book", cover, [bs, bl + 0.03, bz], [0.24, 0.14, 0.32]);
  // --- The tags of the crew, beside the door. ---
  const { s, l: [t0, t1], z: [z0, z1] } = tally, middle = (t0 + t1) / 2, wide = (t1 - t0 - 0.06) / 3;
  put("tally", [s, middle, z0], (b) => { b.shade = 0.8; b.block("walnut", [s - 0.03, s], [t0, t1], [z0, z1], 0.004); });
  kit.label(card(660, 84, (c) => { c.fillStyle = "#2c2a27"; c.fillRect(0, 0, 660, 84); written(c, "WHO IS AT WORK", 330, 45, 50, "#e8dcc0"); }), [s + 0.003, middle, z1 - 0.08], [0, 1, 0], [0, 0, 1], t1 - t0 - 0.06, 0.12);
  const tags = Object.entries(trades).map(([id, { crew }], i) => {
    const l = t0 + 0.03 + (i + 0.5) * wide, one = (on) => kit.label(card(220, 260, (c) => {
      c.fillStyle = on ? "#eadfc2" : "#4a3a2a"; c.fillRect(0, 0, 220, 260);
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
  // --- The ladder. Its foot stands to the right of the door, out of the way. ---
  const top = house.eave + house.rise - 0.32, foot = -2.35, head = -0.12, rung = [lookout.s[1] - 0.62, lookout.s[1] - 0.2], mid = (rung[0] + rung[1]) / 2;
  const ladder = put("ladder", [mid, foot, 0], (b) => {
    for (const s of rung) { b.shade = 0.8; b.rod("ash", [s, foot, 0], [s, head, top], 0.028, 0.026, 6); }
    for (let i = 1; i < 19; i++) { const t = i / 19, l = foot + (head - foot) * t; b.shade = 0.7 + 0.25 * (i % 2); b.rod("ash", [rung[0], l, top * t], [rung[1], l, top * t], 0.016, 0.016, 6); }
  });
  for (let i = 0; i < 4; i++) { const t = (0.35 + 0.55 * i) / top; f.grab("ladder", ladder, [mid, foot + (head - foot) * t, top * t], [0.5, 0.36, 0.56]); }
  // --- On the roof. The wood and the brass are drawn with the shed, in the light of the day. Here are the cards. ---
  const print = [];
  const label = (text, s, wide) => {
    const material = new T.MeshBasicMaterial({ map: card(300, 100, (c) => { c.fillStyle = "#e6dcc2"; c.fillRect(0, 0, 300, 100); written(c, text, 150, 52, 50, "#1f1a13", 280); }) });
    const mesh = plate(material, [s, rail.l + 0.085, rail.z + 0.03], [-1, 0, 0], [0, -0.9, 0.436], wide, wide / 3);
    mesh.name = "tell"; g.add(mesh); print.push(material);
  };
  const ghost = (geometry, at) => { const mesh = new T.Mesh(geometry, kit.metal); mesh.visible = false; mesh.position.copy(three(at)); mesh.name = "moves"; g.add(mesh); return mesh; };
  feeders.forEach(({ id }, i) => {
    label(["STORES", "HOTELS", "STREETS"][i], rail.pulls[i], 0.24);
    f.grab("roof-" + id, null, [rail.pulls[i], rail.l, rail.z + 0.08], [0.26, 0.24, 0.24]).userData.shape = f.ghost([rail.pulls[i], rail.l - 0.02, rail.z + 0.08], [0, 0, 1], 0.03, 0.17);
  });
  label("ALL", rail.tube, 0.18);
  f.grab("tube", null, [rail.tube, rail.l, rail.z + 0.1], [0.26, 0.24, 0.32]).userData.shape = f.ghost([rail.tube, rail.l - 0.02, rail.z + 0.11], [0, 0, 1], 0.062, 0.23);
  f.grab("hatch", null, [mid, 0, lookout.z + 0.05], [0.56, 0.6, 0.14]).userData.shape = ghost(new T.BoxGeometry(0.52, 0.05, 0.56), [mid, 0, lookout.z + 0.03]);

  // --- In a hand. ---
  const one = (id, b) => { hands[id] = b.mesh(kit.metal, id); hands[id].visible = false; hold.add(hands[id]); };
  one("wood", armful());
  one("match", match());
  const bar = bench([0, 0, 0], 6); bar.rod("rust", [0.3, -0.24, -0.42], [2.0, -0.05, -0.5], 0.012, 0.012, 7).ring("rust", [0.26, -0.245, -0.418], [0, 1, 0], 0.05, 0.01, 14, 6).block("rust", [1.95, 2.02], [-0.13, 0.03], [-0.56, -0.49], 0.004);
  one("rake", bar);
  const flame = matchFlame(); hands.match.add(flame);
  hold.name = "hands"; hold.rotation.order = "YZX";
  homes.rake = kit.parts.boiler.rake;

  // --- What lights up under a hand, and what the guide draws its line round. ---
  const grabs = [...Object.values(kit.parts).flatMap((p) => p.grabs ?? []), ...f.grabs];
  for (const box of grabs) {
    const { userData: own, name } = box, skin = own.skin ?? { wood: homes.wood, coal: homes.coal }[name] ?? (box.parent.isMesh ? box.parent : null);
    own.shape ??= skin ?? box;
    if (skin?.material === kit.metal) own.light = (on) => { skin.material = on ? kit.hot : kit.metal; };
  }
  // What hides the things behind it from a hand: the bricks of the boiler, the magnets.
  const blocks = kit.solids.map(([[s0, s1], [l0, l1], [z0, z1]]) => ghost(new T.BoxGeometry(s1 - s0, z1 - z0, l1 - l0), [(s0 + s1) / 2, (l0 + l1) / 2, (z0 + z1) / 2]));
  return {
    grabs: f.grabs, homes, hands, hold, blocks, flame,
    show(works, time) {
      for (const { id, on, off } of tags) { on.visible = works.crew[id]; off.visible = !works.crew[id]; }
      flame.material.uniforms.time.value = time;
    },
    // The cards on the roof have no lamp over them, only the sky.
    sky(level) { for (const m of print) m.color.setScalar(level); },
  };
}

import * as T from "three";
import { engine } from "./powerPlan.js";
import { P, WHEEL, Y, corliss, marks, ruin, runner } from "./powerCorliss.js";
import { lineShaft } from "./powerShaft.js";
import { belt, fitter, three } from "../mill/millParts.js";
import { drawing } from "../machinery/workshop.js";
import { lettering } from "../machinery/drawings.js";
// The two engines of the power house and the shaft that they drive. The north engine is drawn
// in powerCorliss.js, and here the south one is made of the same meshes in a mirror. All that
// turns is set from the state of the simulation.
const { min, max, exp } = Math;
const ways = [["N", "north", 1], ["S", "south", -1]];
const PSI = 6.895, FULL = 110; // pounds at the top of the card

// A card from the indicator: the pencil drew the pressure over the place of the piston, for
// the head end and for the crank end, and at last the line of the air.
function drawCard(c, w, h, card, name) {
  c.fillStyle = "#e9e0c8";
  c.fillRect(0, 0, w, h);
  c.strokeStyle = "#b9ac8c";
  c.lineWidth = 1;
  c.strokeRect(3, 3, w - 6, h - 6);
  c.fillStyle = "#3d3426";
  c.font = "italic 13px Georgia, serif";
  c.fillText(name, 12, h - 11);
  if (!card) return;
  const x = (v) => 24 + (w - 48) * v, y = (kPa) => h - 34 - (h - 54) * min(1.08, max(-0.06, kPa / PSI / FULL));
  c.strokeStyle = "#8a7f69";
  c.beginPath();
  c.moveTo(16, y(0));
  c.lineTo(w - 16, y(0));
  c.stroke();
  c.strokeStyle = "#24232c";
  c.lineWidth = 2.6;
  c.lineJoin = "round";
  for (const list of [card.points, card.crank]) {
    if (!list?.length) continue;
    c.beginPath();
    list.forEach(([a, p], i) => (i ? c.lineTo(x(a), y(p)) : c.moveTo(x(a), y(p))));
    c.closePath();
    c.stroke();
  }
  if (card.mep) c.fillText(`${(card.mep / PSI).toFixed(0)} lbs. mean   ${Math.round(card.hp)} h.p.`, w - 158, h - 11);
}

export function buildEngines(kit) {
  // --- The north engine, and its image. ---
  const frame = new T.Group(), image = new T.Group();
  frame.name = "north engine";
  image.name = "south engine";
  image.scale.z = -1;
  kit.group.add(frame, image);
  const f = fitter(kit, frame), f2 = fitter(kit, image), house = fitter(kit);
  f.material = f2.material = kit.metal;
  const first = corliss(f), nodes = {}, covers = [first.cover];
  // A mesh of the north side hangs in the image under the node of the same name.
  const copy = (mesh) => {
    const twin = mesh.clone();
    (mesh.parent === frame ? image : nodes[mesh.parent.name.slice(2)]).add(twin);
    return twin;
  };
  for (const child of frame.children) image.add(child.clone(true));
  image.traverse((n) => { if (n.name.startsWith("n:")) nodes[n.name.slice(2)] = n; if (n.name === "engine:cover") covers[1] = n; });
  const grabs = [];
  for (const [root, end] of [[frame, "N"], [image, "S"]]) root.traverse((m) => { if (f.grabs.some((g) => g.name === m.name || g === m)) grabs.push([m, end]); });
  for (const [m, end] of grabs) m.name += end;

  // --- What each side has for itself: the belt of its governor, a name plate, and its card. ---
  const engines = ways.map(([end, side, way], i) => {
    const own = i ? nodes : first.nodes, l = way * P(0, marks.pulley.y, 0)[1];
    const gov = belt(house, "govBelt" + end, { plane: "s", at: l, wide: 0.055, a: [engine.crank, engine.z, marks.pulley.r], b: [marks.gov[0], marks.pulley.z, marks.pulley.to], turn: 1, sag: 0.025, thick: 0.004, joints: 2, shade: 1.2 });
    const put = ([s, y, z]) => [s, way * P(0, y, 0)[1], z], right = [way, 0, 0], canvas = { card: undefined };
    canvas.texture = drawing(512, 288, (c, w, h) => { c.scale(2, 2); drawCard(c, w / 2, h / 2, null, `${side} engine`); canvas.context = c; });
    canvas.mesh = kit.label(canvas.texture, put(marks.card), right, [0, 0, 1], 0.17, 0.096);
    house.jobs.push(() => house.fine.push(kit.label(lettering(`CORLISS|18 × 36|No. ${i + 1}`, 256, 192, { ground: "#1d1810", ink: "#dcb35a", size: 0.8 }), put(marks.plate), right, [0, 0, 1], 0.16, 0.12)));
    const it = runner(own, { way, gov });
    return { end, side, way, own, gov, canvas, it, cover: covers[i], fitter: i ? f2 : f, ruins: {}, was: null, ctl: { throttle: 0, cocks: 0, governor: 0 } };
  });
  // The clip that holds the card, on the pipe over the stop valve.
  f.jobs.push(() => {
    const [s, y, z] = marks.card, c = marks.clip(s, y, z), mesh = f.put(c, "engine:clip");
    f.fine.push(mesh);
  });
  const line = lineShaft(house, kit);

  // --- What is made only when somebody comes near, the large things first. ---
  const jobs = [];
  const both = f.jobs.splice(0).map((job) => () => { const n = f.fine.length; job(); for (const mesh of f.fine.slice(n)) f2.fine.push(copy(mesh)); });
  const mine = house.jobs.splice(0);
  while (both.length || mine.length) { if (both.length) jobs.push(both.shift()); if (both.length) jobs.push(both.shift()); if (mine.length) jobs.push(mine.shift()); }
  let near = null;
  const detail = (on) => {
    if (near !== on) for (const set of [f, f2, house]) for (const mesh of set.fine) mesh.visible = on;
    near = on;
    if (!on || !jobs.length) return false;
    jobs.shift()();
    kit.group.updateMatrixWorld(true);
    return true;
  };

  const ruined = (e, what) => {
    e.was = what;
    if (what && !e.ruins[what]) { e.ruins[what] = ruin(e.fitter, what, { crank: e.own.crank, lid: first.lid }); kit.group.updateMatrixWorld(true); }
    for (const key in e.ruins) for (const mesh of e.ruins[key].parts) mesh.visible = key === what;
    e.cover.visible = what !== "head";
    e.own.rim.visible = what !== "wheel";
  };
  const at = (s, y, z, way) => { const [a, l, b] = P(s, y, z); return three([a, way * l, b]); };
  const places = { ...Object.fromEntries(Object.entries(line.places).map(([k, p]) => [k, three(p)])) };
  for (const [end, , way] of ways) Object.assign(places, {
    ["cylinder" + end]: at(marks.mid, 0, engine.z, way), ["crank" + end]: at(engine.crank, 0, engine.z, way),
    ["cocks" + end]: [1, -1].map((w) => at(marks.mid + w * 0.335, 0.63, 0.05, way)),
    ["governor" + end]: at(marks.gov[0], marks.gov[1], 1.7, way), ["valve" + end]: at(marks.mid, Y(engine.hand[1]), 1.62, way), ["wheel" + end]: at(engine.crank, WHEEL, engine.z, way),
  });
  return {
    grabs: [...grabs.map(([m]) => m), ...house.grabs], places, detail,
    show(power, time, dt) {
      const ease = 1 - exp(-dt * 14), { ctl, wrecked } = power;
      for (const e of engines) {
        const state = power.engines[e.side], what = state.wrecked ?? (wrecked?.where === e.side ? wrecked.what : null);
        if (what !== e.was) ruined(e, what);
        e.ctl.throttle = ctl["throttle" + e.end];
        e.ctl.cocks = ctl["cocks" + e.end];
        e.ctl.governor = ctl["governor" + e.end];
        e.it.show(state, e.ctl, ease, dt, e.ruins[what]);
        if (state.card !== e.canvas.card) {
          e.canvas.card = state.card;
          drawCard(e.canvas.context, 256, 144, state.card, `${e.side} engine`);
          e.canvas.texture.needsUpdate = true;
        }
      }
      line.show(power, time, dt, ease);
    },
  };
}

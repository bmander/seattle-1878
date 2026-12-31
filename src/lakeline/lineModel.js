import * as T from "three";
import { nearestGrab } from "../machinery/grasp.js";
import { engineMaterial, shop } from "../machinery/workshop.js";
import { onTrack } from "../engines/yardModel.js";
import { BIN, SCOW } from "./landing.js";
import { PINS } from "./lineThings.js";
// What moves at the two ends of the lake railway, and the boxes by which a hand finds it: the chutes of the
// bin with their ropes, the derrick with its tub, the coal in the bin and in the scow, the levers and the bell
// beside the drum, the hook of the rope and the pins between the cars. bay.py bakes the bin, the scow, the
// mast and the drum themselves. The frames are those of onTrack(): s along the line, l to the left of it.
const { PI, cos, hypot, max, sin } = Math;
const MAST = [24, -6.1], LONG = 8.15, TIP = 7.23; // where the derrick stands, and its boom
const OVER = 0.273, AWAY = -0.403; // radians of the boom over the bin and over the scow
const LOW = 0.75, HIGH = 5.05; // the bottom of the tub in the scow and at the top
const UP = 1.0, DOWN = -0.42; // radians of a chute that is shut, and of one that is open
const SEEN = 160, PIN = 9; // metres from which the small things show, and a pin

export function lineModel(yard, works, metal) {
  const { landing, hoist } = yard, main = yard.tracks[0], [kip] = yard.pikeEnd.kip;
  const group = new T.Group(), hot = engineMaterial({ ...metal.uniforms, lift: { value: 1 } }), grabs = [], small = [];
  group.name = "Lake railway";
  const three = ([s, l, z]) => new T.Vector3(s, z, -l);
  const node = (parent, at = [0, 0, 0]) => { const g = new T.Group(); g.position.copy(three(at)); parent.add(g); return g; };
  const put = (parent, draw) => { const b = shop(); b.open = 8; draw(b); const mesh = b.mesh(metal, "Lake railway"); parent.add(mesh); return mesh; };
  // skin is what lights up under the hand and what the guide draws its line round.
  function grab(name, parent, at, [s, l, z], skin) {
    const box = new T.Mesh(new T.BoxGeometry(s, z, l), metal);
    box.position.copy(three(at));
    box.visible = false;
    box.name = name;
    box.userData = { shape: skin ?? box, light: skin && ((on) => { skin.material = on ? hot : metal; }) };
    parent.add(box);
    grabs.push(box);
    return box;
  }
  const place = (u) => { const at = onTrack(main, u, "Lake railway"); group.add(at); return at; };

  // --- The bin and its chutes. ---
  const chutes = landing.gates.map((u, i) => {
    const at = place(u), tray = node(at, [0, -2.42, 2.55]);
    put(tray, (b) => {
      b.box("board", [-0.4, 0.4], [0, 1.4], [-0.05, 0]);
      for (const k of [-1, 1]) b.box("board", [k * 0.4 - 0.03, k * 0.4 + 0.03], [0, 1.36], [-0.05, 0.24]);
      b.box("iron", [-0.43, 0.43], [1.37, 1.41], [-0.07, 0.03]);
    });
    put(at, (b) => b.rod("oak", [0.55, -2.44, 3.3], [0.55, -2.2, 3.3], 0.05).rod("iron", [0.55, -2.32, 3.2], [0.55, -2.26, 3.2], 0.09, 0.09, 10));
    const rope = node(at, [0.55, -2.3, 0]), line = put(rope, (b) => { b.rod("rope", [0, 0, 1.5], [0, 0, 3.2], 0.016, 0.016, 6); b.rod("ash", [-0.13, 0, 1.45], [0.13, 0, 1.45], 0.026, 0.026, 8).ball("rope", [0, 0, 1.52], 0.04, 7); });
    grab(`chute${i}`, rope, [0, 0, 1.6], [0.45, 0.35, 0.8], line);
    return { tray, rope, now: 0 };
  });
  // A heap of coal of unit height, higher toward the middle, with lumps in it.
  function heap(at, long, wide, high, round = false) {
    const g = node(group);
    g.position.copy(at.position);
    g.rotation.copy(at.rotation);
    const mesh = put(g, (b) => {
      const n = 22, m = 8;
      b.surface("coal", Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => {
        const u = (2 * i) / n - 1, v = (2 * j) / m - 1, k = round ? max(0, 1 - u ** 4) * (1 - v * v) : 0.72 + 0.28 * (1 - v * v);
        return [(u * long) / 2, (v * wide) / 2, high * k * (1 + 0.07 * sin(i * 1.7 + j * 2.3) + 0.05 * sin(i * 4.1))];
      })));
    });
    g.frustumCulled = false;
    return { g, mesh };
  }
  const [a, b] = [landing.gates.at(-1) - 4.4, landing.gates[0] + 4.4], binAt = onTrack(main, (a + b) / 2), scowAt = onTrack(main, 38);
  const inBin = heap(binAt, b - a + 0.1, 2.7, 1.75), inScow = heap(scowAt, 17.6, 4.7, 2, true);
  inBin.mesh.position.copy(three([0, -3.9, 2.56]));
  inScow.mesh.position.copy(three([0, -10.5, 0.36]));

  // --- The derrick. ---
  const mast = place(MAST[0]), boom = node(mast, [0, MAST[1], 0]);
  put(boom, (b) => {
    b.rod("oak", [-0.1, 0, 0.98], [LONG, 0, TIP], 0.12, 0.08, 8);
    b.rod("rope", [0, 0, 8.8], [LONG, 0, TIP], 0.018, 0.018, 5);
    b.rod("iron", [LONG, 0, TIP - 0.12], [LONG, 0, TIP + 0.06], 0.09, 0.09, 10);
  });
  const tail = put(boom, (b) => b.rod("oak", [0.1, 0, 0.98], [-1.7, 0, 1.08], 0.07, 0.05, 8).rod("iron", [-0.28, 0, 0.92], [-0.28, 0, 1.08], 0.1, 0.1, 10));
  grab("boom", boom, [-1.15, 0, 1.05], [1.1, 0.4, 0.4], tail);
  const fall = node(boom, [LONG, 0, TIP]), strand = put(fall, (b) => b.rod("rope", [0, 0, 0], [0, 0, -1], 0.018, 0.018, 6));
  const tub = node(boom, [LONG, 0, LOW]), bucket = node(tub, [0, 0, 0.55]);
  put(bucket, (b) => {
    for (const k of [-1, 1]) { b.box("board", [-0.45, 0.45], [k * 0.45 - 0.03, k * 0.45 + 0.03], [-0.5, 0.25]); b.box("board", [k * 0.45 - 0.03, k * 0.45 + 0.03], [-0.45, 0.45], [-0.5, 0.25]); }
    b.box("board", [-0.45, 0.45], [-0.45, 0.45], [-0.53, -0.48]);
    for (const z of [-0.35, 0.12]) for (const k of [-1, 1]) { b.box("iron", [-0.49, 0.49], [k * 0.485 - 0.008, k * 0.485 + 0.008], [z - 0.03, z + 0.03]); b.box("iron", [k * 0.485 - 0.008, k * 0.485 + 0.008], [-0.49, 0.49], [z - 0.03, z + 0.03]); }
  });
  put(tub, (b) => { for (const k of [-1, 1]) b.rod("iron", [0, k * 0.5, 0.55], [0, 0, 1.45], 0.02, 0.02, 6); b.ball("iron", [0, 0, 1.45], 0.06, 7); });
  const coal = put(bucket, (b) => b.surface("coal", Array.from({ length: 7 }, (_, i) => Array.from({ length: 7 }, (_, j) => { const u = i / 3 - 1, v = j / 3 - 1; return [u * 0.42, v * 0.42, 0.16 + 0.2 * (1 - u * u) * (1 - v * v) + 0.03 * sin(i * 5 + j * 3)]; }))));
  // The winch at the foot of the mast, and the trip line that comes down it.
  const winch = node(mast, [0, MAST[1] + 0.42, 1]), wheel = node(winch);
  put(mast, (b) => { for (const k of [-1, 1]) b.box("iron", [k * 0.2 - 0.02, k * 0.2 + 0.02], [MAST[1] + 0.1, MAST[1] + 0.5], [0.85, 1.12]); });
  const crank = put(wheel, (b) => { b.rod("iron", [-0.62, 0, 0], [0.32, 0, 0], 0.022, 0.022, 8).rod("rope", [-0.17, 0, 0], [0.17, 0, 0], 0.09, 0.09, 12); b.rod("iron", [-0.62, 0, 0], [-0.62, 0, 0.36], 0.018, 0.018, 7).rod("ash", [-0.9, 0, 0.36], [-0.6, 0, 0.36], 0.024, 0.024, 8); });
  grab("crank", winch, [-0.55, 0, 0], [0.75, 0.8, 0.85], crank);
  const trip = put(mast, (b) => { b.rod("rope", [0.5, MAST[1] + 0.4, 1.35], [0, MAST[1] + 0.1, 6.4], 0.013, 0.013, 6); b.rod("ash", [0.4, MAST[1] + 0.4, 1.32], [0.6, MAST[1] + 0.4, 1.32], 0.022, 0.022, 8); });
  grab("trip", mast, [0.5, MAST[1] + 0.4, 1.5], [0.35, 0.35, 0.8], trip);

  // --- Beside the drum. ---
  const levers = {};
  for (const [id, u, high, paint] of [["brake", kip + 2.9, 1.45, "red"], ["steam", kip + 3.8, 1.25, "worn"]]) {
    const at = place(u), arm = node(at, [0, -3.05, -0.1]);
    put(at, (b) => { b.box("oak", [-0.4, 0.4], [-3.2, -2.9], [-0.42, -0.1]); for (const k of [-1, 1]) b.box("iron", [-0.3, 0.3], [-3.05 + k * 0.045 - 0.008, -3.05 + k * 0.045 + 0.008], [-0.1, 0.12]); });
    const mesh = put(arm, (b) => b.box(paint === "red" ? "red" : "iron", [-0.03, 0.03], [-0.018, 0.018], [0, high - 0.28]).rod("ash", [0, 0, high - 0.3], [0, 0, high], 0.024, 0.02, 8));
    grab(id, arm, [0, 0, high - 0.35], [0.3, 0.3, 0.8], mesh);
    levers[id] = arm;
  }
  const post = place(kip + 5), bellAt = node(post, [0.3, -3.05, 2.1]);
  put(post, (b) => b.rod("oak", [0, -3.05, -0.4], [0, -3.05, 2.4], 0.08, 0.07, 8).rod("iron", [0, -3.05, 2.32], [0.36, -3.05, 2.32], 0.02, 0.02, 6));
  const bell = put(bellAt, (b) => { b.turned("brass", [0, 0, 0.2], [0, 0, -0.1], [[0, 0.03], [0.1, 0.08], [0.6, 0.1], [1, 0.16]], 16, 1); b.rod("rope", [0, 0, -0.08], [0, 0, -0.72], 0.012, 0.012, 6).ball("rope", [0, 0, -0.74], 0.035, 7); });
  grab("bell", bellAt, [0, 0, -0.4], [0.4, 0.4, 0.9], bell);

  // --- What moves about: the hook, and the pins between the cars. ---
  const hookAt = node(group), hook = put(hookAt, (b) => { b.rod("iron", [-0.1, 0, 0], [0.2, 0, 0], 0.03, 0.03, 8).ball("iron", [-0.1, 0, 0], 0.06, 8); b.pipe("iron", [[0.18, 0, 0], [0.32, 0.03, 0.02], [0.36, 0.11, 0.02], [0.28, 0.16, 0]], 0.026); b.rod("rope", [-0.1, 0, 0], [-0.7, 0, -0.04], 0.022, 0.022, 6); });
  grab("hook", hookAt, [0, 0, 0.05], [0.9, 0.7, 0.6], hook);
  const pins = Array.from({ length: PINS }, (_, i) => {
    const at = node(group), mesh = put(at, (b) => b.rod("worn", [0, 0, -0.16], [0, 0, 0.16], 0.02, 0.02, 8).ball("worn", [0, 0, 0.19], 0.045, 8));
    grab(`pin${i}`, at, [0, 0, 0.05], [0.42, 0.7, 0.55], mesh);
    return { at, mesh, link: null };
  });

  // --- What the yard has already: the stands of the switches and the poles of the tables. ---
  for (const { sw, arm } of works.stands) grab(`switch-${sw.id}`, arm.parent, [0, -2, 0.75], [0.8, 0.5, 1.1], arm);
  for (const { table, mesh } of works.tables) for (const k of [-1, 1]) grab(`table-${table.id}`, mesh, [k * (table.r + 0.7), k * 2.25, 0.62], [2.4, 0.7, 0.8], mesh);
  small.push(...chutes.map((q) => q.rope), hookAt, ...pins.map((p) => p.at));

  const rides = new T.Vector3();
  let tipped = 0, was = 0, rang = 0, wound = 0, shut = false;
  // What the world has of a place in the frame of the line.
  const at = ([u, l], z = 0) => { const [x, y, h] = main.at(u), a = main.heading(u, 1); return new T.Vector3(x - l * sin(a), h + z, -(y + l * cos(a))); };
  return {
    group, grabs, blocks: [], at, hot, metal,
    ring() { rang = 1; },
    // The line is closed: no coal in the scow and the bin, and no rope at the brow.
    close(on) { shut = on; },
    // The coupling that a pin of the pool stands for just now.
    link: (id) => pins[+id.slice(3)]?.link ?? null,
    shape: (id) => grabs.find((g) => g.name === id)?.userData.shape ?? null,
    nearest: (id, eye, share) => nearestGrab(grabs, id, eye, share),
    // eye is where a visitor is on foot, or null. Tells whether anything still moves.
    show(clock, dt, eye) {
      const ease = 1 - Math.exp(-dt * 9), { ctl } = landing, { tub: t } = landing;
      let moving = false;
      chutes.forEach((q, i) => {
        const gap = ctl.chutes[i] - q.now;
        q.now += Math.abs(gap) < 0.01 ? gap : gap * ease;
        moving ||= !!gap;
        q.tray.rotation.x = UP + (DOWN - UP) * q.now;
        q.rope.position.y = -0.38 * q.now;
      });
      inBin.mesh.scale.y = max(0.02, landing.bin / BIN);
      inBin.mesh.visible = !shut && landing.bin > 0.02;
      inScow.mesh.visible = hookAt.visible = !shut;
      inScow.mesh.scale.y = 0.12 + 0.88 * (landing.scow / SCOW);
      boom.rotation.y = AWAY + (OVER - AWAY) * t.over * t.over * (3 - 2 * t.over);
      const z = LOW + (HIGH - LOW) * t.high;
      tub.position.y = z;
      strand.scale.y = TIP - z - 1.45;
      if (was && !t.load) tipped = 1;
      was = t.load;
      tipped = max(0, tipped - dt / 1.6);
      bucket.rotation.x = 2 * sin(PI * tipped);
      coal.visible = !!t.load || tipped > 0.7;
      const winds = t.high * 38;
      if (winds !== wound) { wound = winds; moving = true; }
      wheel.rotation.x = -winds;
      levers.brake.rotation.z = 0.45 - 0.9 * hoist.ctl.brake;
      levers.steam.rotation.z = 0.4 - 0.8 * hoist.ctl.steam;
      rang = max(0, rang - dt / 2.2);
      bellAt.rotation.z = 0.5 * rang * sin(rang * 40);
      // The hook lies at the brow, or is fast to the car nearest to the lake.
      const { rope } = hoist, first = rope && rope.cars.reduce((a, b) => (a.w < b.w ? a : b)), line = rope ? yard.wharf : main;
      const s = rope ? first.w + rope.d - yard.spec.cars.length / 2 - 0.25 : kip - 0.35, [x, y, h] = line.at(s);
      hookAt.position.set(x, h + (rope ? 0.62 : 0.08), -y);
      hookAt.rotation.y = line.heading(s, 1);
      const close = eye ? yard.couplings().filter((q) => q.still && hypot(q.at[0] - eye.x, q.at[1] + eye.z) < PIN) : [];
      close.sort((a, b) => hypot(a.at[0] - eye.x, a.at[1] + eye.z) - hypot(b.at[0] - eye.x, b.at[1] + eye.z));
      pins.forEach((p, i) => {
        const q = (p.link = close[i] ?? null);
        p.at.visible = !!q;
        if (q) p.at.position.set(q.at[0], q.at[2] + (q.link ? 0.64 : 0.8), -q.at[1]);
        else p.at.position.set(0, -900, 0);
      });
      group.updateMatrixWorld(true);
      return moving || tipped > 0 || rang > 0;
    },
    // The small things go when nobody is near.
    detail(eye) { const near = rides.copy(at([kip, 0])).distanceTo(eye) < SEEN || rides.copy(at([40, 0])).distanceTo(eye) < SEEN; for (const g of small) if (!pins.some((p) => p.at === g)) g.visible = near; },
  };
}

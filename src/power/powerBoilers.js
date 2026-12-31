import * as T from "three";
import { needle } from "../machinery/drawings.js";
import { about, bench, both, fitter, order, three } from "../mill/millParts.js";
import { bar, rect } from "../machinery/workshop.js";
import { boiler as B, boilers, chimneys, coal as heap, house } from "./powerPlan.js";
import { random, furnaces } from "./powerFurnace.js";
import { F, HALF, bricks, dice, fives, fronts, placed, rivets } from "./powerFront.js";
import { pipes } from "./powerPipes.js";
import { pumpRoom } from "./powerPumps.js";
// The boiler house: five return tubular boilers in brick, one by itself and four in a row,
// with their flues, the two chimneys as far as the roof, and what the firemen work with. The
// furnaces are in powerFurnace.js, the fronts in powerFront.js, the pipes in powerPipes.js
// and the pumps in powerPumps.js. Where the boilers and chimneys stand is on the map, which
// also says "Boilers board'd over". Everything else is ours, after common practice.
const { PI, cos, sin, min, max, abs, sqrt, hypot, exp, asin } = Math;
const R = B.r, ZC = B.z, TOP = B.top, S0 = B.rear, S1 = F - 0.04, [FL0, FL1] = B.flue.s, [FZ0, FZ1] = B.flue.z;
export const roof = (l) => house.eave + house.rise * (1 - abs(l) / house.half);
// The waste pipe of a safety valve leaves the roof at out and ends at top. The one in the
// middle goes through the lantern over the fires, which stands higher.
const out = (l) => (abs(l) < 1.5 ? 12.93 : roof(l)), waste = (l) => out(l) + 1.5;
export const VALVE = 69.32; // the safety valve on each drum
const STEAM = { s: 73.65, l: 1.15, z: 4.35, r: 0.13, low: 1.3 }; // the chain wheel of the steam valve
const DAMP = { s: 72.35, z: 3.45, l: -1.3, arm: 0.5, wheel: [73.55, 3.87], r: 0.07, open: 1.5, shut: 1.95 };
const BARS = boilers.map(({ n }) => (n === 1 ? -1.42 - 1.47 : 0)); // the slice bar of No. 1 hangs on its south side
const LINK = 0.055;
const PILE = [73.8, 1.02]; // the coal beside each boiler, from its middle

export function buildBoilers(kit) {
  const f = fitter(kit), five = fives(f, kit), { each, all, grabs } = five, { group } = kit, places = {};
  const later = (name, make) => f.later(name, make);
  masses(f);
  flues(f);
  const fire = furnaces(kit, boilers), front = fronts(kit, f, five);
  later("bricksSouth", () => { const c = bench([0, 0, 0], 4); return bricks(c, "l", B.settings[1].l[0] - 0.003, -1, [S0, S1], [0, TOP]); });
  later("bricksGap", () => { const c = bench([0, 0, 0], 3); bricks(c, "l", B.settings[1].l[1] + 0.003, 1, [S0, S1], [0, TOP], undefined, 0, true); return bricks(c, "l", B.settings[0].l[0] - 0.003, -1, [S0, S1], [0, TOP], undefined, 0, true); });
  later("bricksRear", () => { const c = bench([0, 0, 0], 4), clear = (l, z) => !boilers.some((b) => abs(l - b.l) < 0.46 && z > 0.98 && z < 2.12 || abs(l - b.l) < 0.24 && z > 0.18 && z < 0.62); for (const { l } of B.settings) bricks(c, "s", S0 - 0.003, -1, l, [0, TOP], clear); return c; });
  later("bricksFront", () => {
    const c = bench([0, 0, 0], 4);
    for (const { l: [a, z] } of B.settings) {
      const inside = boilers.filter((b) => b.l > a && b.l < z).sort((p, q) => p.l - q.l);
      let from = a;
      for (const b of [...inside, { l: z + HALF }]) { if (b.l - HALF - from > 0.03) bricks(c, "s", S1 + 0.003, 1, [from, min(z, b.l - HALF)], [0, TOP], undefined, 0.25); from = b.l + HALF; }
    }
    return c;
  });
  later("settingIron", settingIron);
  later("boilerTops", tops);
  later("flueWork", flueWork);
  later("stokehold", stokehold);
  later("coalHeap", coalHeap);

  // --- What the firemen take hold of: shovel, slice bar, the chains of damper and steam valve. ---
  let b = bench([0, 0, 0], 5);
  shovel(b);
  const shovels = each(b, "shovel");
  const box = (id, meshes, at, size) => meshes.forEach((mesh, i) => { mesh.userData.at = null; f.grab(id + (i + 1), mesh, at, size); });
  box("coal", shovels, [0.02, 0, 0.55], [0.2, 0.3, 1.1]);
  b = bench([0, 0, 0], 5);
  const chance = random(411);
  for (let i = 0; i < 34; i++) b.lump("coal", [0.02 + 0.05 * chance(), 0.18 * (chance() - 0.5), 0.07 + 0.2 * chance()], 0.018 + 0.02 * chance(), chance);
  const loads = each(b, "shovelful");
  // Beside every shovel lies some coal, wheeled there from the great heap.
  b = bench([0, 0, 0], 5);
  b.surface("coal", [0, 0.35, 0.7, 1].map((q) => Array.from({ length: 17 }, (_, i) => { const w = (i * PI) / 8, r = 0.4 * q * (1 + 0.12 * sin(3 * w)); return [PILE[0] + r * cos(w), PILE[1] + r * sin(w), 0.004 + 0.2 * (1 - q) ** 1.2]; })));
  for (let i = 0; i < 120; i++) { const q = chance() ** 0.6 * 1.12, w = 2 * PI * chance(), r = 0.42 * q; b.lump("coal", [PILE[0] + r * cos(w), PILE[1] + r * sin(w), 0.018 + 0.2 * max(0, 1 - q) ** 1.2], 0.022 + 0.04 * chance() ** 2, chance); }
  all(b, "stokeCoal");
  for (const { n, l } of boilers) f.grab("coal" + n, null, [PILE[0], l + PILE[1], 0.14], [0.8, 0.8, 0.28]);
  b = bench([0, 0, 0], 5);
  iron(b, 2.42);
  b.surface("worn", [[0, 0.032, 0.002], [0.07, 0.032, 0.008], [0.15, 0.014, 0.0125], [0.24, 0.0125, 0.0125]].map(([z, x, t]) => Array.from({ length: 13 }, (_, j) => { const a = ((j % 12) * PI) / 6; return [t * sin(a), x * cos(a), z]; })));
  const slices = each(b, "sliceBar");
  box("rake", slices, [0.01, 0, 1.2], [0.12, 0.2, 1.7]);

  // One link of a chain, and rows of them that run over their wheels.
  const link = () => { const c = bench([0, 0, 0], 5); return c.pipe("worn", [[-0.013, 0, -0.026], [0.013, 0, -0.026], [0.013, 0, 0.026], [-0.013, 0, 0.026]], 0.0048, { closed: true, bend: 0, n: 3 }).mesh(kit.metal, "link").geometry; };
  const links = link(), loop = 2 * (STEAM.z - STEAM.low) + 2 * PI * STEAM.r, many = 2 * Math.round(loop / LINK / 2), pitch = loop / many, short = 44;
  const row = (name, n, i, s, l, z) => { const mesh = new T.InstancedMesh(links, kit.metal, n); mesh.name = name + boilers[i].n; mesh.position.set(s, z, -l - boilers[i].l); mesh.userData.at = [s, l + boilers[i].l, z]; mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0, 0), 4); group.add(mesh); return mesh; };
  const steamChains = boilers.map((_, i) => row("steamChain", many, i, STEAM.s, STEAM.l, STEAM.z)), damperChains = boilers.map((_, i) => row("damperChain", short, i, DAMP.s, DAMP.l, 0));
  grabs("steam", steamChains, [STEAM.s, STEAM.l, 1.72], [0.14, 0.36, 0.84]);
  const m = new T.Matrix4(), quarter = new T.Matrix4().makeRotationY(PI / 2);
  const runLoop = (mesh, way) => {
    const high = STEAM.z - STEAM.low, r = STEAM.r, arc = PI * r;
    for (let i = 0; i < many; i++) {
      let u = (i * pitch + way) % loop;
      if (u < 0) u += loop;
      let l = r, z = u - high, a = 0;
      if (u > high) { u -= high; if (u < arc) { a = u / r; l = r * cos(a); z = r * sin(a); } else { u -= arc; a = PI; l = -r; z = -u; if (u > high) { const q = (u - high) / r; a = PI + q; l = -r * cos(q); z = -high - r * sin(q); } } }
      m.makeRotationX(a).setPosition(0, z, -l);
      if (i % 2) m.multiply(quarter);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  const runDamper = (mesh, low) => {
    const [ws, wz] = DAMP.wheel, r = DAMP.r, up = wz - low, arc = (PI / 2) * r;
    for (let i = 0; i < short; i++) {
      const u = (i + 0.5) * LINK, q = min(1, max(0, (u - up) / arc)) * (PI / 2), over = max(0, u - up - arc);
      m.makeRotationZ(q).setPosition(ws + r * cos(q) - over - DAMP.s, (u < up ? low + u : wz + r * sin(q)), 0);
      if (i % 2) m.multiply(quarter);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  // The chain wheel, and the long spindle that it turns, with a universal joint at each end.
  const wheelAt = [STEAM.s, STEAM.l, STEAM.z];
  b = bench(wheelAt, 6);
  b.turned("castRed", [STEAM.s - 0.022, STEAM.l, STEAM.z], [STEAM.s + 0.022, STEAM.l, STEAM.z], [[0, 0.02], [0, 0.128], [0.2, 0.134], [0.42, 0.116], [0.58, 0.116], [0.8, 0.134], [1, 0.128], [1, 0.112], [0.7, 0.1], [0.7, 0.045], [1, 0.04], [1, 0]], 18);
  for (let i = 0; i < 8; i++) { const a = (i * PI) / 4; for (const k of both) b.block("castRed", about(STEAM.s + k * 0.02, 0.006), about(STEAM.l + 0.14 * cos(a), 0.009), about(STEAM.z + 0.14 * sin(a), 0.009), 0.002); }
  const wheels = each(b, "steamWheel");
  const from = [67.98, 0.55, STEAM.z], to = [STEAM.s - 0.12, STEAM.l, STEAM.z], way = [to[0] - from[0], to[1] - from[1], 0], long = hypot(...way), axle = three(way.map((x) => x / long));
  b = bench(from, 6);
  b.rod("worn", from, to, 0.014, 0.014, 8);
  for (const [p, k] of [[from, 1], [to, -1]]) { const at = (x) => p.map((v, i) => v + (way[i] / long) * k * x); b.turned("cast", at(-0.03), at(0.06), [[0, 0.02], [0.4, 0.034], [0.6, 0.034], [1, 0.02]], 4, 1).rod("bright", [p[0], p[1], p[2] - 0.045], [p[0], p[1], p[2] + 0.045], 0.009, 0.009, 7); }
  for (const x of [0.33, 0.66]) { const p = from.map((v, i) => v + way[i] * x), q = p.map((v, i) => v + (way[i] / long) * 0.06); b.turned("cast", p, q, [[0, 0.02], [0, 0.03], [1, 0.03], [1, 0.02]], 6, 1); }
  const spindles = each(b, "steamSpindle");
  // The arm of the damper with its weight, the rod to the chain, and the ring to pull.
  const hubAt = [DAMP.s, DAMP.l, DAMP.z];
  b = bench(hubAt, 5);
  b.cut("iron", "l", about(DAMP.l, 0.009), bar([DAMP.s, DAMP.z], [DAMP.s, DAMP.z + DAMP.arm], 0.032, 0.018, 6), { bevel: 0.003 }).cut("iron", "l", about(DAMP.l, 0.009), bar([DAMP.s, DAMP.z], [DAMP.s - 0.3, DAMP.z - 0.02], 0.03, 0.016, 6), { bevel: 0.003 });
  b.turned("cast", [DAMP.s - 0.3, DAMP.l - 0.06, DAMP.z - 0.02], [DAMP.s - 0.3, DAMP.l + 0.06, DAMP.z - 0.02], [[0, 0], [0, 0.07], [0.1, 0.08], [0.9, 0.08], [1, 0.07], [1, 0]], 18).rod("worn", [DAMP.s, DAMP.l - 0.03, DAMP.z + DAMP.arm], [DAMP.s, DAMP.l + 0.03, DAMP.z + DAMP.arm], 0.009, 0.009, 7);
  const arms = each(b, "damperArm"), rodAt = [DAMP.s, DAMP.l + 0.02, DAMP.z + DAMP.arm * cos(0.47)];
  b = bench(rodAt, 5);
  b.rod("worn", [rodAt[0], rodAt[1], rodAt[2]], [rodAt[0] + 0.95, DAMP.l, DAMP.wheel[1] + DAMP.r], 0.007, 0.007, 6).ring("worn", [rodAt[0] + 0.965, DAMP.l, DAMP.wheel[1] + DAMP.r], [0, 1, 0], 0.015, 0.005, 10, 5).turned("worn", [rodAt[0], rodAt[1] - 0.01, rodAt[2]], [rodAt[0], rodAt[1] + 0.01, rodAt[2]], [[0, 0.018], [1, 0.018]], 8, 1);
  const rods = each(b, "damperRod"), ringAt = [DAMP.wheel[0] + DAMP.r, DAMP.l, DAMP.shut];
  b = bench(ringAt, 6);
  b.ring("worn", [ringAt[0], ringAt[1], ringAt[2] - 0.075], [1, 0, 0], 0.058, 0.0095, 24, 7).turned("cast", [ringAt[0], ringAt[1], ringAt[2] - 0.018], [ringAt[0], ringAt[1], ringAt[2] + 0.1], [[0, 0.012], [0.15, 0.026], [0.6, 0.03], [0.85, 0.02], [1, 0.008]], 12, 1);
  const rings = each(b, "damperRing");
  grabs("damper", rings, [ringAt[0], ringAt[1], ringAt[2] + 0.06], [0.16, 0.22, 0.56]);
  // Levers of the safety valves.
  b = bench([VALVE, 0.12, 3.52], 6);
  b.cut("bright", "s", about(VALVE, 0.0065), [[0.135, 3.508], [-0.6, 3.51], [-0.6, 3.532], [0.135, 3.536]], { bevel: 0.0015 }).turned("cast", [VALVE, -0.5, 3.27], [VALVE, -0.5, 3.47], [[0, 0], [0.01, 0.04], [0.12, 0.075], [0.5, 0.092], [0.85, 0.07], [1, 0.03], [1, 0]], 20).ring("worn", [VALVE, -0.5, 3.495], [0, 1, 0], 0.03, 0.006, 12, 5).rod("bright", [VALVE, 0, 3.43], [VALVE, 0, 3.512], 0.012, 0.006, 8);
  const levers = all(b, "safetyLevers"), lift = boilers.map(() => 0);

  const steam = pipes(kit, f, five), water = pumpRoom(kit, f);
  chimneys.forEach(({ at, top }, i) => (places["stack" + (i + 1)] = three([...at, top])));
  boilers.forEach(({ n, l }) => { places["door" + n] = three([F + 0.05, l, B.door.z]); places["safety" + n] = three([VALVE, l - 0.2, waste(l - 0.2)]); });
  Object.assign(places, steam.places, water.places);

  // roll turns an iron about its own handle.
  const upright = new T.Vector3(0, 1, 0), east = new T.Vector3(0, 0, 1), q1 = new T.Quaternion();
  const pose = (mesh, s, l, z, yaw, pitch, roll) => { mesh.position.set(s, z, -l); mesh.quaternion.setFromAxisAngle(upright, yaw).multiply(q1.setFromAxisAngle(east, pitch)).multiply(q1.setFromAxisAngle(upright, roll)); };
  const mix = (a, c, k) => { const q = min(1, max(0, k)), e = q * q * (3 - 2 * q); return a + (c - a) * e; };
  // The ways of the two irons, by rows of [part of the work done, s, l, z, yaw, pitch, roll].
  const restS = [F + 0.33, 0.93, 0.012, 0, 0.255, 0], restR = [F + 0.1, 1.47, 0.05, 0, 0.012, 0];
  const throwing = [[0, ...restS], [0.22, 73.55, 0.12, 0.86, PI, PI / 2 - 0.1, 0], [0.5, 72.15, 0.02, 0.98, PI, PI / 2, 0], [0.62, 72.1, 0.02, 0.98, PI, PI / 2, 1.1], [0.78, 73.6, 0.1, 0.9, PI, PI / 2, 0], [1, ...restS]];
  const slicing = [[0, ...restR], [0.2, 72.95, 0.16, 0.86, 0, -1.5, 0], [0.38, 70.95, 0.16, 0.81, 0, -1.52, 0], [0.5, 71.5, 0.2, 0.9, 0, -1.44, 0.5], [0.62, 70.95, 0.02, 0.8, 0, -1.52, 0], [0.8, 72.95, 0.1, 0.88, 0, -1.5, 0], [1, ...restR]];
  const along = (path, p, mesh, l, off) => {
    let k = 1;
    while (k < path.length - 1 && path[k][0] < p) k++;
    const a = path[k - 1], c = path[k], q = (p - a[0]) / (c[0] - a[0]), go = (j) => mix(a[j], c[j], q), side = off * (a[2] === 1.47 ? (c[2] === 1.47 ? 1 : 1 - mix(0, 1, q)) : c[2] === 1.47 ? mix(0, 1, q) : 0);
    pose(mesh, go(1), l + go(2) + side, go(3), go(4), go(5), go(6));
  };
  const state = boilers.map(() => ({ turn: 0, way: -9, pull: -1, shovel: -1, rake: -1 }));
  const wrecks = new Map();

  let near = null, lent = 0; // the boiler whose shovel a visitor has in the hand, by its number
  const detail = (on) => {
    if (near !== on) for (const mesh of f.fine) mesh.visible = on;
    near = on;
    if (!on || !f.jobs.length) return false;
    f.jobs.shift()();
    group.updateMatrixWorld(true);
    return true;
  };
  return {
    places, grabs: f.grabs, detail,
    // For the shovel in a visitor's hand: where the coal is and where it goes, in the town, and which one is not in its place.
    coal: (n) => group.localToWorld(three([PILE[0], boilers[n - 1].l + PILE[1], 0.2])),
    hearth: (n) => group.localToWorld(three([F - 0.05, boilers[n - 1].l, B.door.z])),
    lend(n) {
      if (lent) state[lent - 1].shovel = -1;
      if (n !== lent && lent) shovels[lent - 1].visible = true;
      lent = n;
      if (n) shovels[n - 1].visible = loads[n - 1].visible = false;
    },
    show(power, time, dt) {
      const ease = 1 - exp(-dt * 12), { ctl, wrecked } = power;
      boilers.forEach(({ n, l }, i) => {
        const k = power.boilers[i], s = state[i], broke = wrecked?.what === "crown" && wrecked.where === n, door = min(1, max(0, k.door ?? 0));
        front.show(i, { door, feed: broke ? 0 : ctl["feed" + n] ?? 0, blowing: ctl["blow" + n] ? 1 : 0, turn: needle(broke ? 0 : max(0, k.pressure)), level: broke ? 0 : min(1, max(0, k.water)) + (k.pressure > 40 ? 0.006 * sin(time * 8 + i * 2) + 0.004 * sin(time * 13.7 + i) : 0), broke }, ease);
        fire.show(i, k, broke ? 1 : door, broke, time);
        // The wheel of the steam valve makes four turns, and the chain runs with it.
        s.turn += ((ctl["steam" + n] ? 8 * PI : 0) - s.turn) * min(1, ease * 0.28);
        if (abs(s.turn - s.way) > 1e-3) {
          s.way = s.turn;
          wheels[i].rotation.x = s.turn;
          spindles[i].quaternion.setFromAxisAngle(axle, s.turn);
          runLoop(steamChains[i], s.turn * STEAM.r);
        }
        const pull = s.pull < 0 ? (ctl["damper" + n] ? 1 : 0) : s.pull + ((ctl["damper" + n] ? 1 : 0) - s.pull) * ease * 0.6;
        if (abs(pull - s.pull) > 1e-4) {
          s.pull = pull;
          const low = DAMP.shut + (DAMP.open - DAMP.shut) * pull, moved = (pull - 0.5) * (DAMP.shut - DAMP.open), a = asin(moved / DAMP.arm);
          rings[i].position.y = low;
          arms[i].rotation.z = -a;
          rods[i].position.x = DAMP.s + moved;
          rods[i].position.y = DAMP.z + DAMP.arm * cos(a);
          runDamper(damperChains[i], low + 0.09);
        }
        const thrown = k.shovel > 0 ? 1 - k.shovel : 0, raked = k.rake > 0 ? 1 - k.rake : 0;
        if (thrown !== s.shovel && n !== lent) {
          s.shovel = thrown;
          along(throwing, thrown, shovels[i], l, 0);
          loads[i].visible = thrown > 0.12 && thrown < 0.56;
          loads[i].position.copy(shovels[i].position);
          loads[i].quaternion.copy(shovels[i].quaternion);
        }
        if (raked !== s.rake) { s.rake = raked; along(slicing, raked, slices[i], l, BARS[i]); }
        lift[i] += ((k.popped ? 0.05 + 0.012 * sin(time * 47 + i) : 0) - lift[i]) * ease;
        levers.setMatrixAt(i, m.makeRotationX(-lift[i]).setPosition(VALVE, 3.52, -l - 0.12));
        if (broke && !wrecks.has(n)) { const mesh = f.put(wreck(), "crown" + n); mesh.position.z -= l; wrecks.set(n, mesh); }
        const mess = wrecks.get(n);
        if (mess) mess.visible = broke;
      });
      levers.instanceMatrix.needsUpdate = true;
      steam.show(power, time, dt, ease);
      water.show(power, time, dt, ease);
    },
  };
}

// The brickwork as solid pieces, with room for the furnaces and the smoke boxes.
function masses(f) {
  const b = bench([0, 0, 0], 4);
  b.shade = 0.7;
  for (const { l: [a, z] } of B.settings) {
    const inside = boilers.filter((q) => q.l > a && q.l < z).sort((p, q) => p.l - q.l);
    b.box("brick", [S0, 70.35], [a, z], [0, TOP - 0.01]).box("brick", [70.35, 71.72], [a, z], [1.5, TOP - 0.01]).box("brick", [71.72, S1], [a, z], [2.8, TOP - 0.01]);
    for (const [s0, s1, z0, z1, half] of [[70.35, S1, 0, 1.3, 0.7], [70.35, 71.72, 1.3, 1.5, 0.7], [71.72, S1, 1.3, 2.8, 0.8]]) {
      let from = a;
      for (const q of [...inside, { l: z + half }]) { b.box("brick", [s0, s1], [from, min(z, q.l - half)], [z0, z1]); from = q.l + half; }
    }
  }
  // Ashes are heaped over the drums to keep the heat in, and boarded over.
  for (const { l } of B.settings) b.box("ashes", [S0 + 0.1, S1 - 0.02], [l[0] + 0.1, l[1] - 0.1], [TOP - 0.02, TOP]);
  b.shade = 1;
  // The domes stand on the drums and look out of the boards.
  for (const { l } of boilers) {
    const s = B.dome.s, at = (z) => [s, l, z], foot = ZC + R;
    b.turned("iron", at(foot - 0.06), at(3.58), [[0, 0.43], [0.1, 0.39], [0.7, 0.385], [0.78, 0.372], [0.88, 0.3], [0.96, 0.16], [1, 0.09], [1, 0]], 30);
  }
  // Boards on top of it all, laid across, with the dust of years.
  const step = 0.262, cuts = boilers.flatMap(({ l }) => [[B.dome.s, l, 0.4], [VALVE, l, 0.15], [72.35, l, 0.52]]);
  B.settings.forEach(({ l: [a, z] }, k) => {
    for (let i = 0, s = S0 - 0.06; s < 72.55; i++, s += step) {
      let marks = [[a - 0.05, z + 0.05]];
      for (const [cs, cl, r] of cuts) { const d = max(0, abs(s + step / 2 - cs) - step / 2); if (d < r) { const w = cs > 72 ? r : sqrt(r * r - d * d); marks = marks.flatMap(([p, q]) => (cl + w <= p || cl - w >= q ? [[p, q]] : [[p, cl - w], [cl + w, q]].filter(([x, y]) => y - x > 0.05))); } }
      for (const [p, q] of marks) {
        const n = max(1, Math.round((q - p) / 3.4));
        for (let j = 0; j < n; j++) { const t = dice(i + 31 * j, k), up = 0.006 * t; b.shade = 0.55 + 0.5 * t; b.box("board", [s, min(72.62, s + step - 0.008)], [p + ((q - p) * j) / n, p + ((q - p) * (j + 1)) / n - 0.004], [TOP - 0.01, TOP + 0.026 + up]); }
      }
    }
  });
  b.shade = 1;
  f.put(b, "settings");
}

// The breeching over the fronts to the great chimney, the flue of No. 1 to the small one.
function flues(f) {
  const b = bench([0, 0, 0], 4), rows = boilers.map((q) => q.l), [big, small] = chimneys, end = rows[4] - 0.62, turn = big.at[1] + 0.375;
  b.shade = 1.25;
  b.box("iron", [FL0, FL1], [end, turn], [FZ0, FZ1]).box("iron", [FL1, big.at[0] - big.r + 0.12], about(big.at[1], 0.375), [FZ0, FZ1]);
  for (const l of rows.slice(1)) b.box("iron", [71.95, FL0], about(l, 0.5), [TOP - 0.02, FZ1 - 0.02]);
  b.box("iron", [71.95, FL0 - 0.012], about(rows[0], 0.5), [TOP - 0.02, FZ1 - 0.02]);
  // No. 1: back over its setting and round to the stack between the two.
  b.box("iron", [70.56, 71.95], about(rows[0], 0.32), [3.11, 3.7]).box("iron", [70.6, 71.2], [small.at[1] + small.r - 0.08, rows[0] - 0.32], [3.11, 3.7]);
  // The stacks in rings of plate, each let into the one below.
  const stack = ({ at: [s, l], r }, from, wide, n) => {
    const top = roof(l) + 0.5, m = Math.round((top - from) / wide), h = (top - from) / m;
    for (let i = 0; i < m; i++) { b.shade = 1.0 + 0.3 * dice(i, r); const q = r - (i % 2 ? 0.008 : 0); b.turned("iron", [s, l, from + i * h - 0.03], [s, l, from + (i + 1) * h], [[0, q], [1, q]], n); }
    b.shade = 1;
    b.turned("iron", [s, l, top - 0.05], [s, l, top], [[0, r], [1, r], [1, r - 0.012], [0, r - 0.012]], n);
  };
  stack(big, 0.24, 1.35, 44);
  b.turned("cast", [...big.at, 0], [...big.at, 0.26], [[0, big.r + 0.1], [0.35, big.r + 0.09], [0.45, big.r + 0.03], [0.9, big.r + 0.012], [1, big.r]], 44);
  // The small one hangs over the gap on two rolled beams.
  stack(small, 3.24, 1.35, 32);
  b.turned("cast", [...small.at, 3.2], [...small.at, 3.27], [[0, 0], [0, small.r + 0.1], [0.5, small.r + 0.1], [1, small.r + 0.02], [1, small.r]], 32);
  const [g0, g1] = [B.settings[1].l[1], B.settings[0].l[0]];
  for (const k of both) for (const [x, z] of [[0.05, [3.06, 3.075]], [0.007, [3.075, 3.185]], [0.05, [3.185, 3.2]]]) b.box("iron", about(small.at[0] + k * 0.3, x), [g0 - 0.35, g1 + 0.35], z);
  f.put(b, "flues");
}
function flueWork() {
  const c = bench([0, 0, 0], 4), [big, small] = chimneys, end = boilers[4].l - 0.62, turn = big.at[1] + 0.375, seams = [];
  // Angle irons along the edges, straps round the joints, rivets.
  for (const z of [FZ0, FZ1]) { const k = z === FZ0 ? 1 : -1; c.block("iron", [FL1 - 0.002, FL1 + 0.009], [end, big.at[1] - 0.38], order(z, z + k * 0.06), 0.003).block("iron", [FL1 - 0.055, FL1 + 0.009], [end, big.at[1] - 0.38], order(z, z - k * 0.009), 0.003); }
  for (let l = end + 0.03; l < turn; l += 1.24) seams.push(l);
  for (const l of seams) {
    if (l < big.at[1] - 0.42) { c.block("iron", [FL1 - 0.002, FL1 + 0.0085], about(l, 0.04), [FZ0, FZ1], 0.003); rivets(c, "iron", Array.from({ length: 9 }, (_, i) => [FL1 + 0.0085, l + (i % 2 ? 0.018 : -0.018), FZ0 + 0.06 + i * 0.079]), [1, 0, 0], 0.013); }
    c.block("iron", [FL0, FL1], about(l, 0.04), [FZ0 - 0.0085, FZ0 + 0.002], 0.003); rivets(c, "iron", Array.from({ length: 8 }, (_, i) => [FL0 + 0.06 + i * 0.09, l + (i % 2 ? 0.018 : -0.018), FZ0 - 0.0085]), [0, 0, -1], 0.013);
  }
  for (let l = end + 0.09; l < big.at[1] - 0.45; l += 0.155) rivets(c, "iron", [[FL1 + 0.009, l, FZ0 + 0.032], [FL1 + 0.009, l, FZ1 - 0.032]], [1, 0, 0], 0.013);
  // A door to clean each length, and brackets from the piers.
  for (const { l, n } of boilers.slice(1)) {
    const at = l + (n === 5 ? 0.25 : 0), z = (FZ0 + FZ1) / 2;
    c.cut("cast", "s", [FL1, FL1 + 0.016], rect(at - 0.25, at + 0.25, z - 0.2, z + 0.2, 0.03), { bevel: 0.004 }).cut("cast", "s", [FL1 + 0.012, FL1 + 0.028], rect(at - 0.2, at + 0.2, z - 0.15, z + 0.15, 0.02), { bevel: 0.006 });
    for (const k of both) c.block("iron", [FL1 + 0.026, FL1 + 0.036], [at - 0.235, at + 0.04], about(z + k * 0.08, 0.013), 0.003).rod("iron", [FL1 + 0.026, at - 0.232, z + k * 0.08 - 0.03], [FL1 + 0.026, at - 0.232, z + k * 0.08 + 0.03], 0.012, 0.012, 7);
    c.cut("worn", "s", [FL1 + 0.028, FL1 + 0.04], bar([at + 0.1, z], [at + 0.23, z], 0.014, 0.01, 5), { bevel: 0.002 });
  }
  for (const l of [-7.17, -4.125, -1.175, 1.775, 4.75, 6.0]) c.cut("cast", "l", about(l, 0.016), [[F - 0.03, 2.5], [F + 0.02, 2.5], [F + 0.09, 2.78], [F + 0.3, 2.93], [F + 0.72, 2.965], [F + 0.72, 3.0], [F - 0.03, 3.0]], { bevel: 0.004 }).cut("cast", "l", about(l, 0.05), [[F - 0.03, 2.47], [F - 0.005, 2.47], [F - 0.005, 3.0], [F - 0.03, 3.0]]).studs("worn", [2.55, 2.68, 2.86].flatMap((z) => both.map((k) => [F - 0.005, l + k * 0.035, z])), [1, 0, 0], 0.012, 0.9);
  // Collars where the flues go into the stacks, and rivets round the stacks.
  for (const [{ at: [s, l], r }, from, n] of [[big, 0.24, 26], [small, 3.24, 16]]) {
    const top = roof(l) + 0.5, m = Math.round((top - from) / 1.35), h = (top - from) / m;
    for (let i = 1; i <= m; i++) for (let j = 0; j < n; j++) { const a = ((j + (i % 2) / 2) * 2 * PI) / n; rivets(c, "iron", [[s + r * cos(a), l + r * sin(a), from + i * h - (i === m ? 0.05 : 0.015)]], [cos(a), sin(a), 0], 0.0145); }
    for (let i = 0; i < m; i++) for (let z = from + i * h + 0.09; z < from + (i + 1) * h - 0.05; z += 0.11) { const a = 2.4 + (i % 2) * 1.1; rivets(c, "iron", [[s + r * cos(a), l + r * sin(a), z]], [cos(a), sin(a), 0], 0.0145); }
    // Where it goes through the roof: a hood of sheet iron that leaves room round the hot plate.
    c.shade = 0.9;
    c.turned("tin", [s, l, roof(l) - 0.42], [s, l, roof(l) - 0.16], [[0, r + 0.14], [0.8, r + 0.13], [1, r + 0.3]], 30);
    c.shade = 1;
  }
  const [bs, bl] = big.at, inlet = bs - sqrt(big.r ** 2 - 0.375 ** 2);
  c.cut("iron", "s", about(inlet - 0.02, 0.006), rect(bl - 0.45, bl + 0.45, FZ0 - 0.075, FZ1 + 0.075), { holes: [rect(bl - 0.376, bl + 0.376, FZ0 - 0.001, FZ1 + 0.001)] });
  c.cut("iron", "l", about(small.at[1] + small.r - 0.045, 0.006), rect(small.at[0] - 0.37, small.at[0] + 0.37, 3.05, 3.76), { holes: [rect(small.at[0] - 0.301, small.at[0] + 0.301, 3.109, 3.701)] });
  // A door for the soot at the foot of the great stack, toward the stokehold.
  const a = -2.35, u = [cos(a), sin(a)], p = (x, y, z) => [bs + u[0] * x - u[1] * y, bl + u[1] * x + u[0] * y, z];
  for (const [x, w, z0, z1, paint] of [[0.735, 0.22, 0.5, 1.02, "cast"], [0.755, 0.17, 0.55, 0.97, "iron"]]) c.face(paint, p(x, -w, z0), p(x, w, z0), p(x, w, z1), p(x, -w, z1)).face(paint, p(x, -w, z0), p(x, w, z0), p(x - 0.05, w, z0), p(x - 0.05, -w, z0)).face(paint, p(x, -w, z1), p(x, w, z1), p(x - 0.05, w, z1), p(x - 0.05, -w, z1)).face(paint, p(x, w, z0), p(x, w, z1), p(x - 0.05, w, z1), p(x - 0.05, w, z0)).face(paint, p(x, -w, z0), p(x, -w, z1), p(x - 0.05, -w, z1), p(x - 0.05, -w, z0));
  c.pipe("worn", [p(0.75, 0.12, 0.7), p(0.8, 0.12, 0.7), p(0.8, 0.12, 0.84), p(0.75, 0.12, 0.84)], 0.007, { bend: 0.02, n: 6 });
  // Shafts and bearings of the dampers, wheels of the chains on top of the breeching.
  for (const { l } of boilers) {
    const d = l + DAMP.l, [ws, wz] = DAMP.wheel, w = l + STEAM.l;
    c.rod("worn", [DAMP.s, l + 0.56, DAMP.z], [DAMP.s, d - 0.04, DAMP.z], 0.016, 0.016, 10);
    for (const x of [0.51, -0.51]) c.turned("cast", [DAMP.s, l + x * 0.97, DAMP.z], [DAMP.s, l + x * 1.09, DAMP.z], [[0, 0.055], [0.4, 0.055], [0.45, 0.03], [1, 0.03], [1, 0]], 12);
    c.cut("cast", "l", about(d + 0.12, 0.016), [[DAMP.s - 0.13, TOP + 0.02], [DAMP.s + 0.13, TOP + 0.02], [DAMP.s + 0.12, TOP + 0.05], [DAMP.s + 0.035, TOP + 0.12], [DAMP.s + 0.035, DAMP.z + 0.035], [DAMP.s - 0.035, DAMP.z + 0.035], [DAMP.s - 0.035, TOP + 0.12], [DAMP.s - 0.12, TOP + 0.05]], { bevel: 0.004 });
    c.turned("cast", [ws, d - 0.016, wz], [ws, d + 0.016, wz], [[0, 0], [0, 0.082], [0.15, 0.082], [0.4, 0.062], [0.6, 0.062], [0.85, 0.082], [1, 0.082], [1, 0]], 20).rod("worn", [ws, d - 0.034, wz], [ws, d + 0.034, wz], 0.01, 0.01, 7);
    for (const k of both) c.cut("iron", "l", about(d + k * 0.027, 0.005), [[ws - 0.3, FZ1], [ws - 0.05, FZ1], [ws + 0.02, wz - 0.02], [ws + 0.02, wz + 0.02], [ws - 0.02, wz + 0.02], [ws - 0.08, FZ1 + 0.03], [ws - 0.3, FZ1 + 0.012]], { bevel: 0.002 });
    // The stand that carries the long spindle of the steam valve.
    c.cut("cast", "s", about(STEAM.s - 0.25, 0.013), [[w - 0.17, FZ1], [w + 0.17, FZ1], [w + 0.16, FZ1 + 0.03], [w + 0.04, FZ1 + 0.1], [w + 0.03, STEAM.z], [w - 0.03, STEAM.z], [w - 0.04, FZ1 + 0.1], [w - 0.16, FZ1 + 0.03]], { bevel: 0.004 }).turned("bronze", [STEAM.s - 0.29, w, STEAM.z], [STEAM.s - 0.21, w, STEAM.z], [[0, 0.02], [0, 0.036], [1, 0.036], [1, 0.02]], 14).rod("worn", [STEAM.s - 0.12, w, STEAM.z], [STEAM.s + 0.05, w, STEAM.z], 0.018, 0.018, 10);
    c.cut("cast", "s", about(STEAM.s - 0.07, 0.01), [[w - 0.05, FZ1], [w + 0.05, FZ1], [w + 0.03, STEAM.z + 0.03], [w - 0.03, STEAM.z + 0.03]], { bevel: 0.003 }).block("cast", [STEAM.s - 0.3, STEAM.s - 0.055], about(w, 0.05), [FZ1, FZ1 + 0.018], 0.004);
  }
  return c;
}

// Buckstaves with their rods, angle irons, and doors to clean behind the tubes.
function settingIron() {
  const c = bench([0, 0, 0], 4), tie = 3.17;
  const nut = (at, out, r = 0.02) => { const p = (x) => at.map((v, i) => v + out[i] * x); c.turned("cast", p(0), p(r * 0.28), [[0, r * 1.75], [1, r * 1.7], [1, 0]], 10).turned("worn", p(r * 0.28), p(r * 1.15), [[0, r], [0.8, r], [1, r * 0.82], [1, 0]], 6).rod("worn", p(r), p(r * 1.75), r * 0.5, r * 0.44, 6, 3); };
  B.settings.forEach(({ l: [a, z] }, k) => {
    for (const s of [64.95, 66.45, 68.0, 70.3, 71.8]) {
      for (const [l, w] of k ? [[a, -1], [z, 1]] : [[a, -1]]) {
        const Z = [0.01, tie + 0.09];
        c.block("cast", about(s, 0.06), order(l + w * 0.012, l + w * 0.03), Z, 0.005);
        // The rib is deepest half way up, where the wall pushes.
        c.cut("cast", "s", about(s, 0.011), [[0.028, 0.01], [0.05, 0.01], [0.082, 0.9], [0.09, 1.6], [0.082, 2.3], [0.05, Z[1]], [0.028, Z[1]]].map(([x, h]) => [l + w * x, h]), { bevel: 0.004 });
        for (const h of [0.24, tie]) { c.block("cast", about(s, 0.042), order(l + w * 0.028, l + w * 0.088), about(h, 0.042), 0.006); nut([s, l + w * 0.088, h], [0, w, 0]); }
        c.block("cast", about(s, 0.09), order(l + w * 0.012, l + w * 0.095), [0, 0.022], 0.005);
      }
      c.rod("iron", [s, a - 0.07, tie], [s, k ? z + 0.07 : z - 0.02, tie], 0.0135, 0.0135, 7);
    }
    // The corners are bound with angle iron.
    for (const [s, q] of [[S1, 1], [S0, -1]]) for (const [l, w] of k ? [[a, -1], [z, 1]] : [[a, -1]]) {
      const g = 0.012, t = 0.009, m = 0.075;
      c.cut("iron", "z", [0.005, TOP], [[g + t, g + t], [-m, g + t], [-m, g], [g, g], [g, -m], [g + t, -m]].map(([x, y]) => [s + q * x, l + w * y]), { bevel: 0.002 });
      for (let h = 0.22; h < TOP; h += 0.44) { rivets(c, "worn", [[s - q * 0.045, l + w * (g + t), h + 0.1]], [0, w, 0], 0.014); rivets(c, "worn", [[s + q * (g + t), l - w * 0.045, h]], [q, 0, 0], 0.014); }
    }
  });
  // Behind each boiler a pair of doors before the back ends of the tubes, and one for the ashes.
  for (const { l } of boilers) {
    const s = S0, y = (z0, z1, w, n) => {
      c.cut("cast", "s", [s - 0.024, s], rect(l - w - 0.07, l + w + 0.07, z0 - 0.07, z1 + 0.07, 0.02), { bevel: 0.005 });
      c.shade = 1.15;
      for (let i = 0; i < n; i++) {
        const a = l - w + (2 * w * i) / n + 0.003, b = l - w + (2 * w * (i + 1)) / n - 0.003, out = i ? b : a, k = i ? -1 : 1;
        c.cut("cast", "s", [s - 0.04, s - 0.02], rect(a, b, z0, z1, 0.012), { bevel: 0.005 }).cut("cast", "s", [s - 0.048, s - 0.04], rect(a + 0.05, b - 0.05, z0 + 0.05, z1 - 0.05), { bevel: 0.006 });
        for (const z of [z0 + 0.12 * (z1 - z0) + 0.03, z1 - 0.12 * (z1 - z0) - 0.03]) c.block("iron", [s - 0.056, s - 0.046], order(out - k * 0.02, out + k * (b - a) * 0.7), about(z, 0.014), 0.003).rod("iron", [s - 0.046, out - k * 0.015, z - 0.03], [s - 0.046, out - k * 0.015, z + 0.03], 0.013, 0.013, 7);
      }
      c.shade = 1;
      c.cut("worn", "s", [s - 0.062, s - 0.05], bar([l + (n > 1 ? -0.07 : w * 0.5), (z0 + z1) / 2], [l + (n > 1 ? 0.08 : w + 0.04), (z0 + z1) / 2], 0.015, 0.011, 5), { bevel: 0.003 });
    };
    y(1.05, 2.05, 0.38, 2);
    y(0.25, 0.55, 0.17, 1);
  }
  return c;
}

// What stands on the drums: safety valves with their pipes, man-holes under a hatch.
function tops() {
  const c = bench([0, 0, 0], 5), foot = ZC + R;
  for (const { l } of boilers) {
    const v = (z) => [VALVE, l, z], s = B.dome.s;
    c.turned("cast", v(foot - 0.02), v(3.2), [[0, 0.13], [0.2, 0.08], [0.8, 0.075], [0.82, 0.115], [0.91, 0.115], [0.92, 0.11], [0.93, 0.115], [1, 0.115], [1, 0]], 22).circle("worn", v(3.2), [0, 0, 1], 0.097, 8, 0.012, 0.9);
    c.turned("cast", v(3.2), v(3.4), [[0, 0.07], [0.2, 0.085], [0.6, 0.09], [0.78, 0.08], [0.8, 0.095], [1, 0.095], [1, 0]], 20).turned("bronze", v(3.4), v(3.425), [[0, 0.05], [1, 0.03], [1, 0]], 14);
    // The fork at the short end of the lever, and the guide.
    for (const k of both) c.cut("cast", "s", about(VALVE + k * 0.02, 0.006), [[l + 0.06, 3.38], [l + 0.14, 3.38], [l + 0.14, 3.545], [l + 0.1, 3.545]], { bevel: 0.002 }).rod("cast", [VALVE + k * 0.022, l - 0.3, 3.4], [VALVE + k * 0.022, l - 0.3, 3.62], 0.007, 0.007, 6);
    c.rod("worn", [VALVE - 0.036, l + 0.12, 3.52], [VALVE + 0.036, l + 0.12, 3.52], 0.009, 0.009, 8).pipe("cast", [[VALVE, l - 0.08, 3.33], [VALVE, l - 0.3, 3.34], [VALVE, l - 0.3, 3.4]], 0.012, { bend: 0.03, n: 6 }).rod("cast", [VALVE - 0.03, l - 0.3, 3.62], [VALVE + 0.03, l - 0.3, 3.62], 0.007, 0.007, 6);
    // What it blows off goes up through the roof.
    const top = waste(l - 0.2), w = VALVE + 0.2;
    c.pipe("iron", [[VALVE + 0.07, l, 3.3], [w, l, 3.3], [w, l - 0.2, 3.3], [w, l - 0.2, 4.6], [VALVE, l - 0.2, 5.0], [VALVE, l - 0.2, top]], 0.045, { bend: 0.09, n: 10 });
    for (const z of [6.0, 8.0]) c.turned("cast", [VALVE, l - 0.2, z - 0.05], [VALVE, l - 0.2, z + 0.05], [[0, 0.047], [0.05, 0.058], [0.95, 0.058], [1, 0.047]], 12);
    c.turned("tin", [VALVE, l - 0.2, out(l - 0.2) - 0.05], [VALVE, l - 0.2, out(l - 0.2) + 0.12], [[0, 0.2], [0.5, 0.09], [1, 0.05]], 16);
    // Rivets of the dome, and the nozzle that the steam leaves by.
    for (const z of [3.12, 3.36]) for (let i = 0; i < 22; i++) { const a = (i * PI) / 11; rivets(c, "iron", [[s + 0.388 * cos(a), l + 0.388 * sin(a), z]], [cos(a), sin(a), 0], 0.0135); }
    // A hatch over the man-hole, with two rings to lift it by.
    const h = about(70.75, 0.3);
    c.shade = 1.1;
    for (let i = 0; i < 4; i++) c.block("board", [h[0] + i * 0.151, h[0] + (i + 1) * 0.151 - 0.006], about(l, 0.34), [TOP + 0.03, TOP + 0.055], 0.004);
    c.shade = 0.8;
    for (const k of both) c.block("board", h, about(l + k * 0.25, 0.045), [TOP + 0.055, TOP + 0.08], 0.004).ring("worn", [70.75, l + k * 0.12, TOP + 0.062], [0, 0, 1], 0.035, 0.006, 14, 5);
    c.shade = 1;
  }
  return c;
}

// Drawn upright around the origin, from the point at 0 to the ring on top.
function iron(sh, long) { return sh.rod("worn", [0, 0, 0.1], [0, 0, long], 0.0115, 0.0125, 8).ring("worn", [0, 0, long + 0.045], [1, 0, 0], 0.044, 0.0095, 18, 6); }
// The shovel: a scoop of plate with its sides turned up, straps up the handle, and a D.
function shovel(c) {
  const pan = [0, 0.04, 0.14, 0.26, 0.35, 0.385], rows = (d) => [0, 1, 2, 3, 4, 5].map((k) => Array.from({ length: 11 }, (_, j) => { const x = j / 5 - 1, wide = 0.125 + 0.016 * (k / 5), e = abs(x) ** 5; return [0.007 * k + 0.058 * e * (0.4 + 0.12 * k) + (k === 5 ? 0.05 * (1 - 0.3 * x * x) : 0) - d, wide * x * (1 - 0.02 * e), pan[k]]; }));
  c.shade = 1.1; c.surface("worn", rows(0)); c.shade = 0.7; c.surface("worn", rows(0.003)); c.shade = 1;
  c.pipe("ash", [[0.03, 0, 0.35], [0.055, 0, 0.48], [0.02, 0, 0.7], [0, 0, 1.06]], 0.0165, { bend: 0.16, n: 8 });
  for (const k of both) c.pipe("worn", [[0.028 + k * 0.012, 0, 0.28], [0.036 + k * 0.017, 0, 0.4], [0.048 + k * 0.016, 0, 0.54]], 0.0065, { n: 5 });
  for (const k of both) c.pipe("ash", [[0, 0, 1.05], [0, k * 0.05, 1.09], [0, k * 0.055, 1.17]], 0.0125, { bend: 0.03, n: 6 });
  return c.rod("ash", [0, -0.066, 1.17], [0, 0.066, 1.17], 0.0145, 0.0145, 8);
}

// The floor before the fires and what the firemen keep there.
function stokehold() {
  const c = bench([0, 0, 0], 5), next = random(1234);
  // Iron plates, no longer quite even.
  for (const { l, n } of boilers) for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) {
    const s = [F + 0.05 + i * 0.62, F + 0.664 + i * 0.62], a = [l - 1.28 + j * 0.856, l - 0.432 + j * 0.856], t = 0.008 + 0.006 * dice(n, i * 3 + j);
    c.shade = 0.7 + 0.3 * dice(n + 7, i * 3 + j);
    c.block("worn", s, a, [0, t], 0.003);
  }
  c.shade = 1;
  // Hooks for the slice bars.
  boilers.forEach(({ l }, i) => { const x = l + 1.47 + BARS[i]; for (const z of [2.42]) c.block("iron", [S1, S1 + 0.016], about(x, 0.06), about(z + 0.03, 0.02), 0.003).pipe("iron", [[S1 + 0.01, x, z + 0.03], [F + 0.11, x, z + 0.012], [F + 0.13, x, z + 0.05]], 0.007, { bend: 0.02, n: 6 }); });
  // The hoe, a second slice bar and a poker on a rack at the east wall.
  const E = 77.47, rack = [3.55, 4.75];
  for (const z of [0.45, 1.95]) c.block("board", [E - 0.05, E], rack, about(z, 0.055), 0.005);
  for (const l of [3.75, 4.0, 4.25, 4.5]) c.pipe("iron", [[E - 0.04, l, 1.95], [E - 0.14, l, 1.94], [E - 0.155, l, 1.99]], 0.007, { bend: 0.02, n: 6 });
  const hang = (l, make) => placed(c, [E - 0.2, l, 0.015], { pitch: -0.045 }, make);
  hang(3.72, () => { iron(c, 2.2); c.cut("worn", "s", [-0.006, 0.006], bar([0, 0.02], [0, 0.16], 0.03, 0.013, 5), { bevel: 0.002 }); });
  hang(3.97, () => { iron(c, 2.25); c.pipe("worn", [[0, 0, 0.13], [0, 0, 0.05], [-0.05, 0, 0.035]], 0.0115, { bend: 0.03, n: 7 }).cut("worn", "s", [-0.058, -0.05], [[-0.13, 0], [0.13, 0], [0.12, 0.08], [0.03, 0.1], [-0.03, 0.1], [-0.12, 0.08]], { bevel: 0.002 }); });
  hang(4.47, () => { iron(c, 1.9); c.pipe("worn", [[0, 0, 0.12], [0, 0, 0.02], [-0.09, 0, 0.04]], 0.0115, { bend: 0.03, n: 7 }); });
  // Two cans for the ashes, one of them full.
  for (const [s, l, full] of [[77.08, 5.95, 1], [77.12, 5.3, 0]]) {
    c.turned("tin", [s, l, 0.02], [s, l, 0.72], [[0, 0], [0, 0.25], [0.03, 0.262], [0.05, 0.255], [0.33, 0.265], [0.35, 0.275], [0.38, 0.268], [0.93, 0.285], [0.95, 0.3], [1, 0.3], [1, 0.288], [0.9, 0.276]], 28);
    if (full) c.surface("ashes", Array.from({ length: 5 }, (_, i) => Array.from({ length: 19 }, (_, j) => { const a = ((j % 18) * PI) / 9, q = 0.28 * (1 - i / 4); return [s + q * cos(a), l + q * sin(a), 0.66 + 0.12 * (i / 4) ** 0.7 + 0.012 * sin(a * 3 + i)]; })));
    else { c.shade = 0.5; c.turned("ashes", [s, l, 0.06], [s, l, 0.1], [[0, 0.255], [1, 0.255], [1, 0]], 20); c.shade = 1; }
    for (const k of both) c.pipe("worn", [[s, l + k * 0.28, 0.52], [s, l + k * 0.34, 0.53], [s, l + k * 0.34, 0.6], [s, l + k * 0.285, 0.61]], 0.008, { bend: 0.02, n: 6 });
  }
  // The bench of the firemen, with their dinner pails, a tin cup and a coat rolled up.
  const b0 = [77.02, 77.4], long = [0.85, 2.75];
  c.shade = 0.9;
  for (let i = 0; i < 2; i++) c.block("fir", [b0[0] + i * 0.19, b0[0] + i * 0.19 + 0.183], long, [0.43, 0.472], 0.006);
  for (const l of [long[0] + 0.25, long[1] - 0.25]) c.cut("fir", "l", about(l, 0.02), [[b0[0] + 0.02, 0], [b0[0] + 0.13, 0], [b0[0] + 0.19, 0.12], [b0[1] - 0.13, 0], [b0[1] - 0.02, 0], [b0[1] - 0.04, 0.43], [b0[0] + 0.04, 0.43]], { bevel: 0.004 });
  c.block("fir", about((b0[0] + b0[1]) / 2, 0.02), [long[0] + 0.25, long[1] - 0.25], [0.3, 0.39], 0.004);
  c.shade = 1;
  const pail = (s, l, z, r, h) => {
    c.turned("tin", [s, l, z], [s, l, z + h], [[0, 0], [0, r * 0.96], [0.04, r], [0.62, r], [0.63, r * 1.05], [0.67, r * 1.05], [0.68, r], [0.86, r], [0.9, r * 0.8], [0.97, r * 0.5], [0.98, r * 0.2], [1, r * 0.2], [1, 0]], 22);
    c.pipe("worn", Array.from({ length: 9 }, (_, i) => { const a = (i * PI) / 8; return [s, l + r * 1.04 * cos(a), z + h * 0.66 + r * 1.35 * sin(a)]; }), 0.003, { n: 5, bend: 0.02 });
  };
  pail(77.2, 1.12, 0.472, 0.085, 0.21); pail(77.24, 1.36, 0.472, 0.08, 0.19); pail(77.18, 2.5, 0.472, 0.085, 0.21);
  c.turned("tin", [77.12, 1.62, 0.472], [77.12, 1.62, 0.55], [[0, 0], [0, 0.036], [1, 0.042], [1, 0.039], [0.1, 0.033], [0.1, 0]], 16).pipe("tin", [[77.12, 1.66, 0.54], [77.12, 1.69, 0.53], [77.12, 1.69, 0.5], [77.12, 1.655, 0.49]], 0.0035, { bend: 0.012, n: 5 });
  c.surface("duck", Array.from({ length: 9 }, (_, i) => Array.from({ length: 13 }, (_, j) => { const a = ((j % 12) * PI) / 6, q = 0.075 * (0.8 + 0.2 * sin(i * 2.1)) * (i % 8 ? 1 : 0.35) * (1 + 0.12 * sin(a * 3 + i)); return [77.24 + q * cos(a), 1.85 + i * 0.05, 0.55 + q * 0.95 * sin(a)]; })));
  // A bucket of water for hot irons, and for thirsty men.
  const u = [76.72, 2.95];
  c.turned("tin", [...u, 0.004], [...u, 0.29], [[0, 0], [0, 0.11], [0.04, 0.114], [0.94, 0.15], [0.96, 0.156], [1, 0.156], [1, 0.148], [0.94, 0.145]], 24).turned("wet", [...u, 0.225], [...u, 0.23], [[0, 0.138], [1, 0.138], [1, 0]], 20);
  c.pipe("worn", Array.from({ length: 11 }, (_, i) => { const a = (i * PI) / 10; return [u[0] + 0.12 * sin(a) + 0.03, u[1] + 0.155 * cos(a), 0.285 + 0.02 * sin(a)]; }), 0.0036, { n: 5, bend: 0.02 });
  // The barrow, half full, on its way from the heap.
  placed(c, [75.75, -6.12, 0], { yaw: 0.06 }, () => barrow(c, next));
  // Coal and ashes trodden about.
  for (let i = 0; i < 170; i++) {
    const l = -7.2 + 14.4 * next(), s = i < 110 ? F + 0.15 + 2.2 * next() ** 1.4 : 73 + 4 * next();
    if (s > 75 && l > 6) continue;
    c.lump(i % 5 ? "coal" : "ashes", [s, l, 0.012], 0.008 + 0.022 * next() ** 2, next);
  }
  return c;
}
// Drawn as it runs: the wheel at 0, the handles toward +s.
function barrow(c, next) {
  for (const k of both) {
    c.cut("grey", "z", [0.3, 0.345], [[-0.05, k * 0.075 - 0.02], [0.95, k * 0.24 - 0.022], [1.5, k * 0.29 - 0.016], [1.5, k * 0.29 + 0.016], [0.95, k * 0.24 + 0.022], [-0.05, k * 0.075 + 0.02]], { bevel: 0.005 });
    c.cut("grey", "l", about(k * 0.2, 0.018), [[0.78, 0.31], [0.86, 0.31], [0.92, 0], [0.87, 0]], { bevel: 0.004 }).block("iron", [-0.035, 0.035], about(k * 0.08, 0.005), [0.16, 0.31], 0.002);
  }
  c.turned("iron", [0, -0.02, 0.185], [0, 0.02, 0.185], [[0, 0.165], [0, 0.185], [1, 0.185], [1, 0.165], [0, 0.165]], 26).turned("cast", [0, -0.045, 0.185], [0, 0.045, 0.185], [[0, 0.02], [0.2, 0.035], [0.8, 0.035], [1, 0.02]], 12, 1).rod("worn", [0, -0.1, 0.185], [0, 0.1, 0.185], 0.01, 0.01, 7);
  for (let i = 0; i < 5; i++) { const a = (i * 2 * PI) / 5; c.rod("cast", [0.03 * cos(a), 0, 0.185 + 0.03 * sin(a)], [0.17 * cos(a), 0, 0.185 + 0.17 * sin(a)], 0.012, 0.01, 6, 0); }
  // The tray of sheet iron, sloped in front, and its load.
  const low = [[0.24, -0.16], [0.86, -0.21], [0.86, 0.21], [0.24, 0.16]], high = [[0.02, -0.27], [0.98, -0.32], [0.98, 0.32], [0.02, 0.27]], at = ([s, l], z) => [s, l, z];
  c.shade = 0.9;
  c.face("rust", ...low.map((p) => at(p, 0.35)));
  low.forEach((p, i) => { const j = (i + 1) % 4; c.face("rust", at(p, 0.35), at(low[j], 0.35), at(high[j], 0.62), at(high[i], 0.62)); });
  c.pipe("worn", high.map((p) => at(p, 0.62)), 0.008, { closed: true, bend: 0.03, n: 5 });
  c.shade = 1;
  const mound = (x, y) => 0.55 + 0.13 * (1 - x * x) * (1 - y * y) + 0.012 * sin(x * 9 + y * 5);
  c.surface("coal", Array.from({ length: 7 }, (_, i) => Array.from({ length: 7 }, (_, j) => { const x = i / 3 - 1, y = j / 3 - 1; return [0.5 + 0.43 * x, 0.275 * y * (1 + 0.1 * x), mound(x, y)]; })));
  for (let i = 0; i < 70; i++) { const x = 1.9 * next() - 0.95, y = 1.9 * next() - 0.95; c.lump("coal", [0.5 + 0.43 * x, 0.275 * y, mound(x, y) + 0.008], 0.018 + 0.026 * next(), next); }
}
// The coal, thrown down in the corner behind boards, and running out toward the fires.
function coalHeap() {
  const c = bench([0, 0, 0], 5), [s0, s1] = heap.s, [l0, l1] = heap.l, next = random(99), n = 26, m = 18;
  // Highest in the corner of the two walls.
  const at = (x, y) => { const s = s0 - 0.25 + (s1 - s0 + 0.35) * x, l = l0 - 0.04 + (l1 - l0 + 0.3) * y, d = max(0, 1 - hypot((1 - x) * 0.92, y * 0.9) ** 1.35); return [s, l, heap.high * d * (0.93 + 0.07 * sin(x * 7 + y * 4)) + 0.035 * sin(x * 21 + y * 13) * min(1, d * 5) + 0.005]; };
  c.surface("coal", Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => at(i / n, j / m))));
  for (let i = 0; i < 620; i++) { const x = 0.02 + 0.97 * next(), y = 0.98 * next() ** 0.9, [s, l, z] = at(x, y); if (z < 0.03 && next() > 0.35) continue; c.lump("coal", [s, l, z + 0.012], 0.024 + 0.05 * next() ** 2.2, next); }
  // A shovel stuck in it.
  placed(c, [75.35, -7.45, at(0.42, 0.55)[2] - 0.12], { yaw: 2.4, pitch: 0.3 }, () => shovel(c));
  return c;
}

// What it looks like when the crown sheet has burnt through and the water put out the fire.
// Drawn for a boiler in the middle and set down before the one that failed.
function wreck() {
  const c = bench([0, 0, 0], 5), next = random(23), g = 0.016;
  // Water ran out over the plates and took ash and soot along.
  const pool = (paint, s, y, a, w, z, shade) => { c.shade = shade; c.face(paint, ...Array.from({ length: 30 }, (_, i) => { const q = (i * PI) / 15, r = 1 + 0.13 * sin(q * 3 + y) + 0.09 * sin(q * 5 + s) + 0.05 * sin(q * 8); return [max(F + 0.03, s + a * r * cos(q)), y + w * r * sin(q), z]; })); };
  pool("wet", F + 1.0, 0.05, 1.25, 1.25, g, 1); pool("soot", F + 0.75, -0.1, 0.95, 0.95, g + 0.0015, 1); pool("ashes", F + 0.5, 0.1, 0.62, 0.7, g + 0.003, 0.4); pool("soot", F + 0.4, -0.12, 0.4, 0.5, g + 0.0045, 1.4);
  const bank = (x, y) => max(0, 1 - x) ** 1.3 * max(0, 1 - y * y) * (0.34 + 0.05 * sin(x * 13 + y * 9) + 0.035 * sin(y * 17));
  c.shade = 0.55;
  c.surface("ashes", Array.from({ length: 13 }, (_, i) => Array.from({ length: 19 }, (_, j) => { const x = i / 12, y = j / 9 - 1; return [F + 0.03 + 0.95 * x, 0.78 * y * (1 - 0.2 * x), g + 0.004 + bank(x, y)]; })));
  c.shade = 1;
  for (let i = 0; i < 110; i++) { const x = next() ** 1.4 * 1.5, y = 2 * next() - 1; c.lump(i % 3 ? "coal" : i % 2 ? "ashes" : "soot", [F + 0.06 + 0.95 * x, 0.85 * y * (0.7 + 0.4 * x), g + 0.008 + bank(x, y)], 0.012 + 0.032 * next(), next); }
  // Bricks of the arch and the bridge wall, blown out over the floor.
  for (let i = 0; i < 46; i++) {
    const far = next() ** 1.2, s = F + 0.35 + 2.6 * far, y = (next() - 0.5) * (1.5 + 1.6 * far), onto = bank((s - F) / 0.95, y / 0.78), half = next() > 0.6 ? 0.055 : 0.105;
    c.shade = 0.6 + 0.6 * next();
    placed(c, [s, y, g + onto + 0.034], { yaw: 6.3 * next(), pitch: 0.7 * (next() - 0.5) * (onto > 0.02 ? 1 : 0.25), roll: next() > 0.75 ? PI / 2 : 0.2 * (next() - 0.5) }, () => c.block(i % 4 ? "firebrick" : "soot", about(0, half), about(0, 0.052), about(0, 0.032), 0.006));
  }
  c.shade = 1;
  // Behind the doors that flew open: the head of the drum, its tubes, and those that burst.
  c.turned("rust", [71.735, 0, ZC], [71.76, 0, ZC], [[0, R - 0.03], [1, R - 0.03], [1, 0]], 40);
  for (let i = -5; i <= 5; i++) for (let j = 0; j < 7; j++) {
    const y = i * 0.118, z = 1.44 + j * 0.112;
    if (hypot(y, z - ZC) > R - 0.13) continue;
    c.turned("worn", [71.76, y, z], [71.785, y, z], [[0, 0.048], [1, 0.044], [1, 0.036]], 10).turned("soot", [71.76, y, z], [71.765, y, z], [[0, 0.037], [1, 0.037], [1, 0]], 8);
  }
  for (const [y, z, a, w, long] of [[-0.24, 1.66, -0.35, -0.5, 1.05], [0.12, 1.55, 0.3, -0.62, 1.2], [0.35, 1.66, 0.5, -0.3, 0.9], [-0.47, 1.78, -0.6, 0.12, 0.8]]) {
    const end = [71.76 + long, y + long * a * 0.45, z + long * w * 0.4], mid = [71.76 + long * 0.55, y + long * a * 0.12, z + 0.02];
    c.pipe("rust", [[71.76, y, z], mid, end], 0.045, { bend: 0.4, n: 10 });
    // Torn lips where it opened.
    for (let k = 0; k < 5; k++) { const q = (k * 2 * PI) / 5, o = (r, d, e) => [end[0] + d, end[1] + r * cos(q + e), end[2] + r * sin(q + e)]; c.face("worn", o(0.045, -0.02, -0.45), o(0.045, -0.02, 0.45), o(0.1 + 0.03 * sin(k * 3), 0.09, 0.1)); }
  }
  // Soot over the plate, streaks where the water ran.
  const splash = (y, z, r, seed) => c.face("char", ...Array.from({ length: 22 }, (_, i) => { const q = (i * 2 * PI) / 22, d = r * (0.75 + 0.35 * sin(q * 5 + seed) * sin(q * 3 + seed * 2) + 0.2 * sin(q * 9 + seed)); return [F + 0.0025, y + d * cos(q), z + d * 1.2 * sin(q)]; }));
  splash(-0.92, 1.35, 0.3, 1.3); splash(0.86, 1.62, 0.26, 3.1); splash(0.0, 2.78, 0.2, 5.2);
  for (let i = 0; i < 13; i++) { const y = -0.55 + 0.09 * i, w = 0.012 + 0.02 * next(); c.shade = 0.5 + 0.5 * next(); c.face("ashes", [F + 0.032, y - w, 0.66], [F + 0.032, y + w, 0.66], [F + 0.032, y + w * 0.4, 0.12 + 0.2 * next()], [F + 0.032, y - w * 0.4, 0.12]); }
  c.shade = 1;
  // The dead plate is bent down, a grate bar came with it, and coal burnt to clinker.
  for (const [s, y, w, long] of [[0.55, -0.35, 0.5, 0.9], [0.95, 0.42, -0.9, 0.9], [1.5, -0.1, 1.4, 0.7]]) placed(c, [F + s, y, g + bank(s / 0.95, y / 0.78) + 0.03], { yaw: w, pitch: 0.08 }, () => c.block("rust", about(0, long / 2), about(0, 0.012), about(0, 0.035), 0.004));
  return c;
}

import { engine } from "./powerPlan.js";
// How the rods of a Corliss engine move: the crank, the eccentric with its rocker, the hook
// rod, the wrist plate and its four valves, the trips, the dash pots and the governor. Only
// numbers, no shapes, so that a test can turn it round and measure every rod.
// In the plane of the engine: s along it, z up. y runs from the line of the cylinder toward
// the middle of the house, where the wheel and the valve gear are. All of it is ours, after
// the practice of the time. For the south engine everything is mirrored.
const { PI, cos, sin, min, max, atan2, acos, asin, sqrt, hypot, abs } = Math, rad = PI / 180;
export const G = {
  crank: [engine.crank, engine.z], arm: engine.stroke / 2, rod: engine.rod, middle: engine.throttle[0], z: engine.z,
  // The eccentric runs a quarter turn and the lead before the crank.
  throw: 0.08, lead: 0.35 + PI / 2,
  rock: [54.95, 0.44], eccArm: 0.275, hookArm: 0.26,
  swing: 30 * rad, hookR: 0.16, pinR: 0.19, pinAt: 21 * rad,
  valve: [0.5, 0.335], lever: 0.14, // the valves, from the middle of the cylinder, and the levers on them
  latch: [0.165, 20 * rad], // where the hook hangs on the outer arm of the lever
  pot: { arm: 0.135, rest: -18 * rad, at: 0.127, low: 0.4 },
  cam: { crank: 0.165, head: 0.275 }, trip: { at: [54.46, 1.4], low: 0.085, high: 0.14, fork: 0.16 },
  balls: { at: [54.3, 1.92], arm: 0.34, hold: 0.245, off: 0.045, link: 0.22, on: 0.04, skirt: 0.15, from: 0.42, open: 0.38 },
};
// The angle at which an arm of length a, turning about (cx, cz), meets a rod of length L
// that hangs at (px, pz). side tells on which side of the line between them it lies.
export function meet(cx, cz, a, px, pz, L, side) {
  const x = px - cx, z = pz - cz, q = hypot(x, z);
  return atan2(z, x) + side * acos(min(1, max(-1, (a * a + q * q - L * L) / (2 * a * q))));
}
const top = [G.rock[0], G.rock[1] + G.eccArm], hookPin = [G.middle, G.z - G.hookR];
export const LONG = {
  eccentric: hypot(top[0] - G.crank[0], top[1] - G.crank[1]),
  hook: hypot(hookPin[0] - G.rock[0], hookPin[1] - G.rock[1] - G.hookArm),
  valve: hypot(G.valve[0] - G.pinR * cos(G.pinAt), G.valve[1] + G.lever - G.pinR * sin(G.pinAt)),
  crankTrip: hypot(G.middle - G.valve[0] - G.trip.at[0], G.z + G.valve[1] + G.cam.crank - G.trip.at[1] + G.trip.low),
  headTrip: hypot(G.middle + G.valve[0] - G.trip.at[0], G.z + G.valve[1] + G.cam.head - G.trip.at[1] - G.trip.high),
};
// The lever of a valve, turned from where it stands in the middle, when the wrist plate has
// turned by phi. This is the steam valve of the head end. The others are its mirror images.
export function turnOf(phi) {
  const a = G.pinAt - phi, t = meet(G.valve[0], G.valve[1], G.lever, G.pinR * cos(a), G.pinR * sin(a), LONG.valve, -1) - PI / 2;
  return t < -PI ? t + 2 * PI : t;
}
let least = 9, most = -9;
for (let i = -30; i <= 30; i++) { const t = turnOf(i * rad); least = min(least, t); most = max(most, t); }
export const REST = least + 0.02, FULL = most; // where the steam arm lies when its valve is shut, and the farthest it opens
LONG.pot = hypot(G.z + G.valve[1] + G.pot.arm * sin(G.pot.rest + REST) - G.pot.low, G.pot.arm * cos(G.pot.rest + REST) - G.pot.at);

// The four valves in the order head steam, crank steam, head exhaust, crank exhaust: which
// way the picture of the first is mirrored along s and z.
export const VALVES = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
const LAP = 0.32; // as in powerSteamEngine.js: so far the plate turns before the dash pot has risen
export const freshPose = () => ({ pin: [0, 0], rod: 0, cross: 0, ecc: [0, 0], strap: 0, rock: 0, hook: [0, 0], hang: 0, phi: 0, lever: [0, 0, 0, 0], from: [[0, 0], [0, 0], [0, 0], [0, 0]], lean: [0, 0, 0, 0], arm: [0, 0], free: [0, 0], drop: [0, 0], stem: [0, 0], fly: 0, low: 0, link: 0, collar: 0, fork: 0, cam: [0, 0], trip: [[0, 0], [0, 0]], reach: [0, 0] });
// Where every part stands, from the state of the engine. Angles are from s toward z.
export function pose(o, e, lift = 0) {
  const [cs, cz] = G.crank, a = e.theta, near = (x) => x - 2 * PI * Math.round(x / (2 * PI));
  // Crank, connecting rod, crosshead.
  o.pin[0] = cs + G.arm * cos(a);
  o.pin[1] = cz + G.arm * sin(a);
  o.rod = -asin((G.arm * sin(a)) / G.rod);
  o.cross = o.pin[0] + G.rod * cos(o.rod);
  // The eccentric and the rocker.
  o.ecc[0] = cs + G.throw * cos(a + G.lead);
  o.ecc[1] = cz + G.throw * sin(a + G.lead);
  o.rock = near(meet(G.rock[0], G.rock[1], G.eccArm, o.ecc[0], o.ecc[1], LONG.eccentric, -1));
  o.strap = atan2(G.rock[1] + G.eccArm * sin(o.rock) - o.ecc[1], G.rock[0] + G.eccArm * cos(o.rock) - o.ecc[0]);
  o.hook[0] = G.rock[0] + G.hookArm * cos(o.rock);
  o.hook[1] = G.rock[1] + G.hookArm * sin(o.rock);
  // While the hook lies on its pin the plate stands where the rods put it.
  const tied = near(-PI / 2 - meet(G.middle, G.z, G.hookR, o.hook[0], o.hook[1], LONG.hook, 1)), wave = sin(a + G.lead - PI / 2);
  const k = e.hook > 0.95 ? 1 - min(1, abs(e.wrist - wave) * 5) : 0;
  o.phi = G.swing * e.wrist + k * (tied - G.swing * wave);
  // The rod points to the pin of the plate. Lifted, its end stands over it.
  const at = k > 0.99 ? o.phi : tied;
  o.hang = atan2(G.z - G.hookR * cos(at) + lift - o.hook[1], G.middle - G.hookR * sin(at) - o.hook[0]);
  for (let i = 0; i < 4; i++) {
    const [x, z] = VALVES[i], phi = x * z * o.phi, t = turnOf(phi), w = G.pinAt - phi;
    o.lever[i] = t;
    o.from[i][0] = G.middle + x * G.pinR * cos(w);
    o.from[i][1] = G.z + z * G.pinR * sin(w);
    o.lean[i] = atan2(G.z + z * (G.valve[1] + G.lever * cos(t)) - o.from[i][1], G.middle + x * (G.valve[0] - G.lever * sin(t)) - o.from[i][0]);
  }
  // The steam arms go with the hooks, until these are knocked off. Then the pots pull them down.
  for (let i = 0; i < 2; i++) {
    const w = i ? -e.wrist : e.wrist, up = (w - LAP) / (1 - LAP), p = e.pots[i], loose = up > 0 && p < up - 0.004;
    const fall = REST + (turnOf(G.swing * (LAP + (1 - LAP) * p)) - REST) * min(1, p * 8);
    o.arm[i] = loose ? min(fall, o.lever[i]) : max(REST, o.lever[i]);
    o.free[i] = loose ? 1 : 0;
    const q = G.pot.rest + o.arm[i], dx = G.pot.arm * cos(q) - G.pot.at, dz = sqrt(LONG.pot ** 2 - dx * dx);
    o.drop[i] = G.z + G.valve[1] + G.pot.arm * sin(q) - dz; // the pin of the plunger
    o.stem[i] = atan2(dz, (i ? -1 : 1) * dx);
  }
  // The balls, their sleeve, and by the fork the two trip rods.
  const b = G.balls, t = G.trip;
  o.fly = b.from + b.open * e.governor;
  const side = b.off + b.hold * sin(o.fly) - b.on;
  o.low = b.hold * cos(o.fly);
  o.link = sqrt(b.link ** 2 - side * side);
  o.collar = b.at[1] - o.low - o.link - b.skirt;
  o.fork = -asin((o.collar - t.at[1]) / t.fork);
  for (let i = 0; i < 2; i++) {
    const high = i === 0, r = high ? t.high : -t.low, c = high ? G.cam.head : G.cam.crank, vs = G.middle + (high ? 1 : -1) * G.valve[0], vz = G.z + G.valve[1];
    o.trip[i][0] = t.at[0] - r * sin(o.fork);
    o.trip[i][1] = t.at[1] + r * cos(o.fork);
    const w = near(meet(vs, vz, c, o.trip[i][0], o.trip[i][1], high ? LONG.headTrip : LONG.crankTrip, -1));
    o.cam[i] = w - PI / 2;
    o.reach[i] = atan2(vz + c * sin(w) - o.trip[i][1], vs + c * cos(w) - o.trip[i][0]);
  }
  return o;
}

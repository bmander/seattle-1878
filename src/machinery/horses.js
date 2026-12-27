import * as T from "three";
import { chance, clamp } from "../maths.js";
import { shop } from "./workshop.js";
// Two horses side by side, before the lumber wagon and before the first street cars. A horse
// has its own frame: s forward, l to the left, z up, with the ground under the middle of its
// body. Every hoof stays where it stands while the body goes over it.
const { abs, acos, atan2, cos, hypot, max, min, PI, sin } = Math;
const both = [-1, 1];

// Rings around a line of [s, z, half as wide, half as high], square to the way it goes.
function body(b, paint, line, side = 0) {
  const n = 14;
  b.surface(paint, line.map(([s, z, w, h], i) => {
    const [p, q] = [line[max(0, i - 1)], line[min(line.length - 1, i + 1)]], d = hypot(q[0] - p[0], q[1] - p[1]) || 1, u = (q[0] - p[0]) / d, v = (q[1] - p[1]) / d;
    return Array.from({ length: n + 1 }, (_, j) => { const a = (j * 2 * PI) / n, up = h * sin(a); return [s - v * up, side + w * cos(a), z + u * up]; });
  }));
}
const NECK = [0.58, 0, 1.38];
const legs = {
  fore: { at: [0.5, 0.165, 1.14], long: [0.6, 0.55], bend: 1 },
  hind: { at: [-0.68, 0.165, 1.16], long: [0.66, 0.6], bend: -1 },
};
function trunk(coat, inner, tackle) {
  const b = shop(), way = (z) => [[-1.06, z + 0.06, 0.03, 0.06], [-1.0, z + 0.06, 0.17, 0.22], [-0.86, z + 0.06, 0.27, 0.32], [-0.66, z + 0.05, 0.315, 0.36], [-0.4, z + 0.01, 0.31, 0.355], [-0.1, z - 0.03, 0.315, 0.355], [0.2, z - 0.03, 0.31, 0.37], [0.42, z, 0.28, 0.39], [0.6, z + 0.03, 0.235, 0.37], [0.76, z + 0.02, 0.17, 0.28], [0.86, z + 0.01, 0.07, 0.12], [0.88, z + 0.01, 0.01, 0.02]];
  b.open = 8;
  body(b, coat, way(1.2));
  // The tail.
  b.turned("mane", [-1.0, 0, 1.47], [-1.2, 0, 0.62], [[0, 0.03], [0.12, 0.05], [0.45, 0.075], [0.8, 0.06], [1, 0.015]], 8);
  // Collar and hames, the pad with its girth, the breeching, and the traces to the singletree.
  const hoop = (s, lean, z, w, h) => Array.from({ length: 14 }, (_, i) => { const a = (i * 2 * PI) / 14; return [s - lean * sin(a), w * cos(a), z + h * sin(a)]; });
  b.pipe("leather", hoop(0.62, 0.14, 1.3, 0.255, 0.4), 0.05, { n: 7, closed: true });
  b.pipe("brass", hoop(0.575, 0.14, 1.31, 0.29, 0.41), 0.011, { n: 4, closed: true });
  b.pipe("leather", hoop(0.05, 0, 1.17, 0.33, 0.385), 0.018, { n: 4, closed: true });
  b.pipe("leather", [[0.05, 0.325, 1.2], [-0.8, 0.31, 1.06], [-1.03, 0.16, 1.08], [-1.03, -0.16, 1.08], [-0.8, -0.31, 1.06], [0.05, -0.325, 1.2]], 0.018, { n: 4, bend: 0.15 });
  for (const e of both) {
    b.pipe("leather", [[-0.72, e * 0.32, 1.08], [-0.72, e * 0.2, 1.53], [-0.72, 0, 1.63]], 0.013, { n: 4 });
    if (!tackle) continue;
    b.pipe("leather", [[0.56, e * 0.29, 1.12], [0.05, e * 0.345, 1.05], [-1.0, e * 0.31, 0.88], [-2.12, e * 0.26, 0.66]], 0.014, { n: 4 });
    // The lines run through rings on the hames to the hands of the driver.
    b.pipe("leather", [[0.52, e * 0.12, 1.75], [0, e * 0.1, 1.72], [-2.2, inner * 0.42 + e * 0.05, 1.74]], 0.007, { n: 3 });
  }
  return b;
}
function head(coat, blaze) {
  const b = shop(NECK);
  b.open = 8;
  body(b, coat, [[0.44, 1.32, 0.15, 0.34], [0.66, 1.46, 0.125, 0.28], [0.86, 1.65, 0.1, 0.2], [1.02, 1.83, 0.085, 0.155], [1.12, 1.95, 0.08, 0.13], [1.16, 2.0, 0.04, 0.06]]);
  body(b, coat, [[1.05, 1.99, 0.03, 0.03], [1.1, 1.95, 0.085, 0.1], [1.2, 1.86, 0.1, 0.145], [1.3, 1.74, 0.088, 0.125], [1.39, 1.62, 0.062, 0.09], [1.47, 1.52, 0.058, 0.075], [1.52, 1.45, 0.052, 0.062], [1.55, 1.41, 0.02, 0.025]]);
  if (blaze) b.surface("cream", [[1.27, 1.93, 0.022], [1.37, 1.81, 0.025], [1.45, 1.69, 0.017], [1.525, 1.575, 0.012]].map(([s, z, w]) => [[s, w, z - 0.006], [s + 0.006, 0, z + 0.004], [s, -w, z - 0.006]]));
  for (const e of both) {
    b.turned(coat, [1.08, e * 0.055, 2.03], [1.1, e * 0.085, 2.2], [[0, 0.032], [0.35, 0.036], [1, 0.003]], 6);
    // The bridle with its blinders and the bit.
    b.pipe("leather", [[1.12, 0, 2.075], [1.13, e * 0.1, 1.95], [1.4, e * 0.07, 1.56]], 0.011, { n: 4 });
    b.cut("leather", "l", [e * 0.108, e * 0.118], [[1.17, 1.83], [1.29, 1.76], [1.33, 1.84], [1.22, 1.94]]);
    b.ball("steel", [1.405, e * 0.072, 1.55], 0.02, 6);
    b.pipe("leather", [[1.405, e * 0.075, 1.55], [0.98, e * 0.16, 1.68], [0.56, e * 0.12, 1.75]], 0.007, { n: 3 });
  }
  b.pipe("leather", [[1.36, 0.08, 1.62], [1.44, 0.04, 1.74], [1.44, -0.04, 1.74], [1.36, -0.08, 1.62]], 0.01, { n: 4 });
  // The mane falls to the right, and a lock between the ears.
  const crest = [[0.36, 1.66], [0.5, 1.72], [0.66, 1.8], [0.82, 1.91], [0.98, 2.03], [1.1, 2.1]];
  b.surface("mane", crest.map(([s, z], i) => [[s, 0.02, z - 0.02], [s - 0.01, -0.02, z + 0.03], [s + 0.02, -0.085, z - 0.06], [s + 0.05, -0.115 - 0.02 * chance(i), z - 0.2 - 0.06 * chance(i, 2)]]));
  b.turned("mane", [1.12, 0, 2.1], [1.27, 0, 1.92], [[0, 0.03], [0.6, 0.03], [1, 0.004]], 6);
  return b;
}
// Two parts of a leg, hanging from their joints.
function limbs(kind, coat) {
  const [a, c] = legs[kind].long, upper = shop(), lower = shop(), hind = kind === "hind";
  upper.turned(coat, [0, 0, 0.1], [0, 0, -a], hind ? [[0, 0.1], [0.12, 0.16], [0.4, 0.135], [0.75, 0.07], [0.94, 0.058], [1, 0.052]] : [[0, 0.08], [0.15, 0.115], [0.5, 0.085], [0.85, 0.055], [1, 0.056]], 9, 1);
  lower.turned("mane", [0, 0, 0.02], [0, 0, -c + 0.07], [[0, 0.054], [0.12, 0.046], [0.3, 0.036], [0.7, 0.035], [0.86, 0.05], [1, 0.046]], 8, 1);
  lower.turned("hoof", [0.01, 0, -c + 0.085], [0.025, 0, -c], [[0, 0.05], [1, 0.075]], 9, 1);
  return [upper, lower];
}

// The pair, in the group to. coats are the paints of the right and the left horse. Without
// tackle they have neither traces nor lines, which whoever hitches them has to draw.
export function pair(metal, to, { coats = ["brown", "bay"], tackle = true } = {}) {
  const put = (b, node) => { const mesh = b.mesh(metal, "team"); node.add(mesh); return mesh; };
  const list = both.map((side, i) => {
    const coat = coats[i], all = new T.Group(), trunkMesh = put(trunk(coat, -side, tackle), all), neck = put(head(coat, !!i), all), parts = [];
    all.rotation.order = "YZX";
    for (const kind of ["hind", "fore"]) {
      const shapes = limbs(kind, coat).map((b) => b.mesh(metal, "team"));
      for (const e of both) {
        const [upper, lower] = shapes.map((q) => { const m = e < 0 ? q : new T.Mesh(q.geometry, metal); m.name = "team"; all.add(m); return m; });
        parts.push({ kind, e, upper, lower, ...legs[kind] });
      }
    }
    to.add(all);
    return { all, side, neck, trunk: trunkMesh, parts, phase: i * 0.37 };
  });
  let going = 0, trot = 0, low = 0;
  const falls = []; // hooves that have come down since somebody asked

  // One leg with its foot dx before the joint and up from the ground.
  function step({ at: [s, l, z], long: [a, c], bend, e, upper, lower }, dx, lift, bob) {
    const dy = lift - z - bob, d = hypot(dx, dy), k = max(1, d / ((a + c) * 0.996)), p = a * k, q = c * k;
    const top = atan2(dx, -dy) + bend * acos(clamp((p * p + d * d - q * q) / (2 * p * d), -1, 1));
    const ks = p * sin(top), kz = -p * cos(top);
    upper.position.set(s, z + bob, -e * l);
    upper.rotation.z = top;
    upper.scale.y = k;
    lower.position.set(s + ks, z + bob + kz, -e * l);
    lower.rotation.z = atan2(dx - ks, -(dy - kz));
    lower.scale.y = k;
  }
  function pace(horse, way) {
    const stride = 1.55 + 0.85 * trot, duty = 0.62 - 0.16 * trot, bob = 0.012 * going * sin(4 * PI * horse.phase) - 0.01 * low;
    horse.phase = (horse.phase + way / stride + 8) % 1;
    for (const part of horse.parts) {
      const left = part.e > 0, late = part.kind === "hind" ? (left ? 0 : 0.5) : left ? 0.25 + 0.25 * trot : 0.75 + 0.25 * trot;
      const p = (horse.phase + 1 - late) % 1, fell = way > 0 && going > 0.3 && p < part.was - 0.5, reach = (stride * duty) / 2, stands = p < duty, u = stands ? p / duty : (p - duty) / (1 - duty);
      const dx = stands ? reach * (1 - 2 * u) : reach * (2 * u * u * (3 - 2 * u) - 1), lift = stands ? 0 : (0.13 + 0.05 * trot) * sin(PI * u);
      part.was = p;
      if (fell && falls.length < 12) falls.push(part.kind === "fore" ? 0.9 : 0.7);
      // At rest every foot is under its joint, and one hind foot takes it easy.
      const rest = (part.kind === "hind" ? -0.04 : 0.02) + 0.05 * part.e * horse.side;
      step(part, dx * going + rest * (1 - going * 0.7) - 0.07 * low, lift * going, bob);
    }
    horse.trunk.position.y = bob;
    horse.neck.position.y = NECK[2] + bob;
    horse.neck.rotation.z = -0.12 * (1 - trot) - 0.3 * low + 0.045 * going * sin(4 * PI * horse.phase + 0.8);
  }
  return {
    list, pace,
    // How they go: v and pull as the one who reckons them has them.
    ease({ v = 0, pull = 0, dt = 0 }) {
      const ease = dt ? 1 - Math.exp(-dt * 5) : 1;
      going += (clamp(abs(v) / 0.4) - going) * ease;
      trot += (clamp((v - 1.7) / 0.7) - trot) * ease;
      low += (clamp((pull - 1200) / 5000) - low) * ease;
    },
    get falls() { return falls.splice(0); },
  };
}

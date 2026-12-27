// The tide at Seattle at every hour from 1851 to 1903, as a tide table works it out: from the
// waves that the sun and the moon raise there, whose heights and delays the gauge at the foot of
// Madison Street has told since. No table of those years is known to us for the town itself, and
// none is needed, for the sun and the moon went their ways then as now. What wind and weather
// added on the day is lost. See docs/research/tides.md.
import tables from "../data/tides.json" with { type: "json" };
import { WALK, dayOf, when } from "./time.js";

// High tide in the axes of the town, where everything has been built and every photograph fitted.
export const SEA = -54.65;
// So far down goes in the shaders what stands in the water, lower than the lowest tide and the ground there.
export const ROOTS = -62;
const { cos, sin, atan2, hypot, abs, floor, exp, max, min } = Math, RAD = Math.PI / 180;
const { high: HIGH, mean: MEAN } = tables.datums;
export const FOOT = 0.3048;

// Days since noon of 1 January 2000 in Greenwich. The clocks of the town went by its own sun, and
// so do those of the walk in every year, see sun.js.
const LNG = -122.334, since2000 = (at) => 2397123.5 + at - LNG / 360 - 2451545;
// The mean places of the moon, the sun, their perigees and the node of the moon, in degrees.
function places(n) {
  const t = n / 36525;
  return [218.3165 + 481267.8812 * t, 280.4665 + 36000.7698 * t, 83.3532 + 4069.0137 * t, 282.9373 + 1.7195 * t, 125.0445 - 1934.1363 * t];
}
// How much the plane of the moon's way makes of each kind of wave in a year, and by how many degrees it
// puts it off. After Schureman's Manual of Harmonic Analysis, 1940, in the short form of Doodson.
function swings(p, node) {
  const c = (a) => cos(a * RAD), s = (a) => sin(a * RAD), C = c(node), S = s(node);
  const of = (x, y) => [hypot(x, y), atan2(y, x) / RAD];
  return {
    M2: [1 - 0.037 * C, -2.1 * S], K2: [1.024 + 0.286 * C, -17.7 * S], MF: [1.043 + 0.414 * C, -23.7 * S],
    O1: [1.009 + 0.187 * C, 10.8 * S], K1: [1.006 + 0.115 * C, -8.9 * S], J1: [1.013 + 0.198 * C, -12.9 * S], OO1: [1.12 + 0.65 * C, -36.7 * S],
    L2: of(1 - 0.25 * c(2 * p) - 0.11 * c(2 * p - node) - 0.037 * C, -0.25 * s(2 * p) - 0.11 * s(2 * p - node) - 0.037 * S),
    M1: of(2 * c(p) + 0.4 * c(p - node), s(p) + 0.2 * s(p - node)),
  };
}

// The waves about a day, each with its height, its pace in degrees a day and where it is at that
// time. The slow swings change little in ten days.
const SPAN = 10, near = new Map();
function waves(at) {
  const part = floor(at / SPAN);
  if (near.has(part)) return near.get(part);
  const from = (part + 0.5) * SPAN, n = since2000(from), here = places(n), next = places(n + 1), swing = swings(here[2], here[4]);
  const all = tables.waves.map(([, tall, late, [hours, ...turns], kinds]) => {
    let f = 1, u = 0;
    for (const [kind, power] of Object.entries(kinds)) {
      f *= swing[kind][0] ** abs(power);
      u += swing[kind][1] * power;
    }
    const along = (q) => turns.slice(0, 4).reduce((sum, k, i) => sum + k * q[i], turns[4]);
    // The mean sun stands over Greenwich at noon, when a day of n begins.
    return [tall * f, 360 * hours + along(next) - along(here), (360 * hours * (n % 1) + along(here) + u - late) % 360];
  });
  if (near.size > 40) near.clear();
  near.set(part, { from, all });
  return near.get(part);
}
// How high the water stands at a time like that of when.at, in metres above the high tide of the town. Most often it is below.
export function tideAt(at) {
  const { from, all } = waves(at);
  let z = MEAN - HIGH;
  for (const [tall, pace, start] of all) z += tall * cos((start + pace * (at - from)) * RAD);
  return z;
}
// Feet over the mean of the lower low waters, the zero of the tide tables of this coast.
export const feet = (z) => (z + HIGH) / FOOT;
// Whether the water rises, by the metres an hour.
export const pace = (at) => (tideAt(at + 0.01) - tideAt(at - 0.01)) / 0.48;

// The high and low waters between two times: { at, z, high }.
export function turnsBetween(from, to) {
  const out = [], step = 1 / 48;
  let a = tideAt(from - step), b = tideAt(from);
  for (let t = from; t < to + step; t += step) {
    const c = tideAt(t + step);
    if ((b >= a && b > c) || (b <= a && b < c)) {
      // The top of the parabola through the three.
      const at = t + (step * (a - c)) / (2 * (a - 2 * b + c)), z = tideAt(at);
      if (at >= from && at < to) out.push({ at, z, high: b > c });
    }
    [a, b] = [b, c];
  }
  return out;
}
// The row of a tide table for one day.
const rows = new Map();
export function table(day) {
  day = floor(day);
  if (!rows.has(day)) {
    if (rows.size > 80) rows.clear();
    rows.set(day, turnsBetween(day, day + 1));
  }
  return rows.get(day);
}

// ---- The water of the picture
// The height of the sea for all shaders. They need no other word about the tide.
export const tide = { tideline: { value: SEA } };
export const tideGLSL = `
#ifndef TIDELINE
#define TIDELINE
uniform float tideline;
#endif
`;
const STEP = 0.008; // metres by which the water may lag, for every change draws the whole picture again
let was = null, last = 0, rate = 0, still = false, comes = false;
export const sea = {
  get level() { return tide.tideline.value; },
  // How far it is above the high tide of the town, or below that, which is less than zero.
  get drop() { return tide.tideline.value - SEA; },
  // Follows the time by one frame. The photographs were all fitted to a town at high tide, and there
  // it stays. Where the days run past, the water would leap up and down. It then comes to rest at its
  // mean. True when the picture changes.
  step(dt, photo = false) {
    const { at } = when, first = was === null, gone = first ? 0 : abs(at - was) / max(dt, 0.004), leap = first || photo !== still;
    was = at;
    still = photo;
    // Somebody who sets the hour makes one leap. Only what goes on in the next frame is days that run.
    rate = max(min(gone, last, 4), rate * exp(-dt / 0.3));
    last = gone;
    const run = when.now !== when.goal ? 1 : max(0, min(1, (rate - 0.5) / 1.5));
    const z = tideAt(at), to = photo ? SEA : SEA + z + (MEAN - HIGH - z) * run, u = tide.tideline;
    const next = u.value + (to - u.value) * (1 - exp(-dt / (0.06 + 0.5 * run)));
    const off = abs(to - u.value);
    if (off < STEP && !comes && !leap) return false;
    comes = !leap && off > 1.5 * STEP;
    u.value = comes ? next : to;
    return true;
  },
};
tide.tideline.value = SEA + tideAt(when.at ?? dayOf(WALK));

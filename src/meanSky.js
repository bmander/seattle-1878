// The colour of the whole sky while the years run past: the mean of all the skies that went
// by, as an eye sees it when they follow each other too fast to be told apart. Night, dawn,
// noon and dusk each count for as long as they last at that time of the year, and each hour
// under the clouds and the rain that the file has for it. The mean is one of light, not of the
// numbers of the screen, so the day counts for more than the night.
import { Vector2, Vector3 } from "three";
import { skyUnder } from "./daylight.js";
import { clamp, mix } from "./maths.js";
import { declination, sunWith, way } from "./sun.js";
import { CLEAR, cloud, rain } from "./weather.js";

const { abs, ceil, exp, floor, max, min } = Math;
// The mean of clouds.jpg, as skyAt in horizon.js reads it, and of the white clouds in it.
const CLOUDS = -0.13, WHITE = 0.23;
const linear = (c) => c.map((v) => ((clamp(v) + 0.055) / 1.055) ** 2.4);
// A colour of the sky at a height (0 to 1) with its clouds spread evenly, behind the rain.
function seen(q, colour, h) {
  const band = exp(-6 * h), clouds = colour.map((v, i) => v + CLOUDS * q.cloud[i] * (0.94 - 0.42 * band));
  return linear(mix(mix(clouds, q.white, 0.94 * q.puff * WHITE * (1 - 0.55 * band)), q.mistA, 1 - exp((-3.52 * q.murk) / (h + 0.03))));
}
// What an hour gives to the mean: the sky overhead, halfway up and at the horizon, what the
// glow of the morning and that of the evening add there, and where each of them stands.
const SIZE = 19;
function hour(dec, at, cover) {
  const sun = sunWith(dec, at), after = at >= 12, q = skyUnder(sun.alt, after, { ...CLEAR, cloud: min(1, cover), rain: max(0, cover - 1) });
  const low = seen(q, q.low, 0), glow = seen(q, q.glow, 0).map((v, i) => v - low[i]), much = max(0, glow[0] + glow[1] + glow[2]);
  const [x, , z] = way(0, sun.az), side = [...glow, x * much, z * much], none = [0, 0, 0, 0, 0];
  return [...seen(q, q.top, 1), ...seen(q, q.high, 0.2), ...low, ...(after ? none : side), ...(after ? side : none)];
}

// Only the season and the weather tell one day from another. So there is a table for some
// heights of the sun at noon, every three hours of the day, like the file, and some states of
// the weather: how much is covered, and beyond 1 how hard it rains. A season is worked out
// when the first trip comes to it.
const SEASONS = 9, HIGHEST = 23.44, PARTS = 8, SHARES = 4, COVERS = [0, 0.3, 0.55, 0.74, 0.86, 0.98, 1.4, 2];
const table = [];
function season(n) {
  if (table[n]) return table[n];
  const all = (table[n] = new Float32Array(PARTS * COVERS.length * SIZE)), dec = HIGHEST * ((2 * n) / (SEASONS - 1) - 1);
  for (let part = 0; part < PARTS; part++)
    for (let k = 0; k < COVERS.length; k++)
      for (let s = 0; s < SHARES; s++) hour(dec, ((part + (s + 0.5) / SHARES) * 24) / PARTS, COVERS[k]).forEach((v, i) => { all[(part * COVERS.length + k) * SIZE + i] += v / SHARES / PARTS; });
  return all;
}
function add(sum, day, share) {
  const s = clamp((declination(day + 0.5) / HIGHEST + 1) / 2) * (SEASONS - 1), n = min(SEASONS - 2, floor(s)), a = season(n), b = season(n + 1), f = s - n;
  for (let part = 0; part < PARTS; part++) {
    const u = (part + 0.5) / PARTS, w = cloud(day, u) + rain(day, u);
    let k = 0;
    while (k < COVERS.length - 2 && w > COVERS[k + 1]) k++;
    const g = clamp((w - COVERS[k]) / (COVERS[k + 1] - COVERS[k])), at = (part * COVERS.length + k) * SIZE;
    for (let i = 0; i < SIZE; i++) sum[i] += share * ((1 - f) * ((1 - g) * a[at + i] + g * a[at + SIZE + i]) + f * ((1 - g) * b[at + i] + g * b[at + SIZE + i]));
  }
}
// The mean from one time to another, in days. Never of less than a whole day, or day and night
// would flash.
export function meanSky(from, to) {
  const b = max(from, to), a = min(from, to, b - 1), sum = new Float64Array(SIZE);
  for (let day = floor(a); day < b; day++) add(sum, day, (min(day + 1, b) - max(day, a)) / (b - a));
  return sum;
}

const colours = ["meanTop", "meanHigh", "meanLow", "meanDawn", "meanDusk"], ways = ["dawnWay", "duskWay"];
// Where the numbers of each begin.
const PLACE = { meanTop: 0, meanHigh: 3, meanLow: 6, meanDawn: 9, dawnWay: 12, meanDusk: 14, duskWay: 17 };
const uniforms = Object.fromEntries([...colours.map((name) => [name, { value: new Vector3() }]), ...ways.map((name) => [name, { value: new Vector2(1, 0) }])]);
// Seconds that a sky counts for. Seasons that alternate faster than that run into one year,
// and years into one climate.
const KEEP = 0.2;
let now = null;
export const skies = {
  uniforms,
  // Adds the days of a frame of dt seconds. The first frame of a trip has nothing to follow.
  step(from, to, dt, first = false) {
    const next = meanSky(from, to), k = first || !now ? 1 : 1 - exp(-dt / KEEP);
    now = now ? now.map((v, i) => v + (next[i] - v) * k) : next;
    for (const name of colours) uniforms[name].value.fromArray(now, PLACE[name]);
    for (const name of ways) {
      const [x, z] = now.subarray(PLACE[name]);
      if (abs(x) + abs(z) > 1e-9) uniforms[name].value.set(x, z).normalize();
    }
  },
};

export const meanSkyGLSL = `
uniform vec3 ${colours};
uniform vec2 ${ways};
// The mean sky on the screen, in a direction of the scene. Its shape is that of skyAt.
vec3 meanAt(vec3 v){
  float h=clamp(v.y,0.,1.);
  vec2 way=normalize(v.xz+vec2(.00001));
  vec3 low=meanLow+meanDawn*pow(max(0.,dot(way,dawnWay)),4.)+meanDusk*pow(max(0.,dot(way,duskWay)),4.);
  return shown(mix(mix(meanHigh,meanTop,smoothstep(.05,.92,h)),low,exp(-h*4.5)));
}
`;

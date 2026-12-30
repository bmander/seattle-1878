// The light of every hour. The town was painted for one still evening, and all its shaders
// mix their colours in that light. Here is what other hours make of them: a table of skies
// by the height of the sun, and the uniforms that carry the hour to every shader. In the
// evening of the walk they hold the very numbers that the shaders used to have.
import { Matrix3, Vector2, Vector3 } from "three";
import { clamp, mix, smooth } from "./maths.js";
import { moonAt, starsAt, sunAt, way } from "./sun.js";
import { season, seasonGLSL } from "./season.js";
import { HOUR, WALK, dayOf, when } from "./time.js";
import { shade, shadeGLSL } from "./sunShade.js";
import { CLEAR, closed, fair, weatherAt } from "./weather.js";

const { abs, exp, max, min, pow, PI } = Math, RAD = PI / 180;
const linear = (c) => c.map((v) => pow((max(0, v) + 0.055) / 1.055, 2.4));
const times = (c, k) => c.map((v, i) => v * (k[i] ?? k));

// Colours of the screen: the sky halfway up (high) and overhead (top), at the horizon
// (low) and there on the side of the sun (glow), what the brightness of the clouds adds
// everywhere (cloud) and on that side (blush), and what white clouds shine with (white,
// puff is how much there is of them). Linear light: of the sky (open), of the sun or the
// moon on a face that looks at it (beam), and around the sun (halo). lamps is how many
// windows are lit, stars how clearly those show, mist what the valleys hold, and print the
// share of the brighter light in which the town is seen from the height of the print.
const evening = {
  high: [0.538, 0.605, 0.755], top: [0.266, 0.332, 0.488], low: [0.756, 0.794, 0.887], glow: [0.858, 0.818, 0.814],
  cloud: [0.146, 0.135, 0.119], blush: [0.058, 0.023, -0.012], white: [0.9, 0.82, 0.84], puff: 0,
  open: [0.082, 0.096, 0.144], beam: [0, 0, 0], halo: [0, 0, 0], lamps: 1, stars: 0, mist: 0, print: 1,
  mistA: [0.68, 0.72, 0.829], mistB: [0.833, 0.794, 0.805], near: [0.36, 0.414, 0.59], far: [0.253, 0.297, 0.409], sea: [0.077, 0.093, 0.114],
};
// The air takes its colours from the sky behind it.
function sky(q) {
  const mistA = q.mistA ?? times(q.low, [0.9, 0.907, 0.935]), mistB = q.mistB ?? times(q.glow, [0.97, 0.97, 0.985]);
  return { mistA, mistB, near: linear(times(mistA, 0.94)), far: linear(times(mistA, [0.79, 0.805, 0.81])), sea: times(mistA, [0.113, 0.129, 0.138]), ...q };
}
const night = sky({
  high: [0.125, 0.175, 0.315], top: [0.04, 0.062, 0.15], low: [0.225, 0.275, 0.415], glow: [0.26, 0.29, 0.41],
  cloud: [0.045, 0.05, 0.066], blush: [0, 0, 0], white: [0.25, 0.29, 0.4], puff: 0,
  open: [0.028, 0.04, 0.076], beam: [0, 0, 0], halo: [0, 0, 0], lamps: 1, stars: 1, mist: 0.25, print: 1,
});
const day = sky({
  high: [0.5, 0.685, 0.875], top: [0.2, 0.41, 0.71], low: [0.785, 0.865, 0.935], glow: [0.87, 0.9, 0.92],
  cloud: [0.05, 0.045, 0.035], blush: [0, 0, 0], white: [0.965, 0.965, 0.96], puff: 0.75,
  open: [0.225, 0.275, 0.355], beam: [1.5, 1.3, 0.98], halo: [0.34, 0.31, 0.24], lamps: 0, stars: 0, mist: 0, print: 0,
});
const noon = { ...day, high: [0.455, 0.665, 0.885], top: [0.165, 0.38, 0.7], open: [0.24, 0.29, 0.36], beam: [1.5, 1.36, 1.08], halo: [0.3, 0.28, 0.23] };

// By degrees above the horizon, after noon and before it. DUSK is the walk's own evening,
// with the sun 7 degrees below.
const DUSK = sunAt(dayOf(WALK), HOUR).alt;
const AFTER = [
  [-18, night],
  [-12.5, sky({
    high: [0.29, 0.36, 0.56], top: [0.105, 0.15, 0.3], low: [0.46, 0.51, 0.67], glow: [0.74, 0.55, 0.52],
    cloud: [0.09, 0.09, 0.1], blush: [0.08, 0.02, -0.01], white: [0.5, 0.5, 0.6], puff: 0,
    open: [0.043, 0.055, 0.094], beam: [0, 0, 0], halo: [0, 0, 0], lamps: 1, stars: 0.45, mist: 0.1, print: 1,
  })],
  [DUSK, evening],
  [-3, sky({
    high: [0.6, 0.6, 0.735], top: [0.3, 0.38, 0.575], low: [0.82, 0.735, 0.785], glow: [1, 0.67, 0.46],
    cloud: [0.15, 0.115, 0.1], blush: [0.2, 0.06, -0.03], white: [1, 0.68, 0.6], puff: 0.3,
    open: [0.13, 0.135, 0.185], beam: [0, 0, 0], halo: [0.14, 0.045, 0.012], lamps: 0.85, stars: 0, mist: 0, print: 0.7,
  })],
  [0.6, sky({
    high: [0.63, 0.645, 0.755], top: [0.315, 0.43, 0.65], low: [0.87, 0.77, 0.755], glow: [1, 0.72, 0.42],
    cloud: [0.13, 0.095, 0.075], blush: [0.18, 0.05, -0.04], white: [1, 0.75, 0.56], puff: 0.55,
    open: [0.15, 0.16, 0.225], beam: [1.25, 0.44, 0.115], halo: [0.6, 0.22, 0.05], lamps: 0.55, stars: 0, mist: 0, print: 0.35,
  })],
  [8, sky({
    high: [0.59, 0.69, 0.815], top: [0.27, 0.44, 0.7], low: [0.865, 0.84, 0.825], glow: [1, 0.86, 0.6],
    cloud: [0.09, 0.075, 0.055], blush: [0.1, 0.05, -0.02], white: [1, 0.89, 0.74], puff: 0.65,
    open: [0.18, 0.21, 0.285], beam: [1.75, 1.04, 0.46], halo: [0.75, 0.46, 0.17], lamps: 0.12, stars: 0, mist: 0, print: 0.1,
  })],
  [24, day],
  [55, noon],
];
// The morning is rosier and quieter, with mist on the bay and in the hollows.
const BEFORE = [
  [-18, night],
  [-12, sky({
    high: [0.26, 0.335, 0.54], top: [0.095, 0.14, 0.295], low: [0.47, 0.5, 0.66], glow: [0.7, 0.56, 0.62],
    cloud: [0.08, 0.08, 0.1], blush: [0.06, 0.02, 0.01], white: [0.5, 0.5, 0.6], puff: 0,
    open: [0.043, 0.055, 0.094], beam: [0, 0, 0], halo: [0, 0, 0], lamps: 1, stars: 0.5, mist: 0.5, print: 1,
  })],
  [-6.5, sky({
    high: [0.53, 0.575, 0.74], top: [0.25, 0.325, 0.51], low: [0.78, 0.755, 0.845], glow: [0.96, 0.745, 0.73],
    cloud: [0.14, 0.12, 0.125], blush: [0.12, 0.03, 0.02], white: [0.95, 0.75, 0.78], puff: 0.05,
    open: [0.088, 0.098, 0.145], beam: [0, 0, 0], halo: [0, 0, 0], lamps: 1, stars: 0, mist: 0.8, print: 1,
  })],
  [-2.5, sky({
    high: [0.625, 0.63, 0.77], top: [0.33, 0.42, 0.62], low: [0.88, 0.78, 0.815], glow: [1, 0.745, 0.6],
    cloud: [0.14, 0.1, 0.1], blush: [0.17, 0.05, 0.02], white: [1, 0.74, 0.7], puff: 0.3,
    open: [0.145, 0.145, 0.19], beam: [0, 0, 0], halo: [0.16, 0.06, 0.03], lamps: 0.8, stars: 0, mist: 1, print: 0.6,
  })],
  [1, sky({
    high: [0.645, 0.68, 0.8], top: [0.335, 0.46, 0.68], low: [0.905, 0.825, 0.82], glow: [1, 0.79, 0.57],
    cloud: [0.12, 0.09, 0.08], blush: [0.14, 0.05, 0], white: [1, 0.81, 0.7], puff: 0.5,
    open: [0.16, 0.168, 0.225], beam: [1.25, 0.54, 0.21], halo: [0.6, 0.28, 0.1], lamps: 0.4, stars: 0, mist: 1, print: 0.3,
  })],
  [9, sky({
    high: [0.6, 0.715, 0.845], top: [0.27, 0.46, 0.72], low: [0.88, 0.875, 0.88], glow: [1, 0.905, 0.735],
    cloud: [0.08, 0.07, 0.055], blush: [0.06, 0.04, 0], white: [1, 0.935, 0.85], puff: 0.6,
    open: [0.185, 0.215, 0.285], beam: [1.6, 1.12, 0.66], halo: [0.7, 0.5, 0.26], lamps: 0.05, stars: 0, mist: 0.6, print: 0.05,
  })],
  [26, day],
  [55, noon],
];
const NAMES = Object.keys(evening);
export function palette(alt, after) {
  const keys = after ? AFTER : BEFORE;
  let i = 0;
  while (i < keys.length - 2 && alt > keys[i + 1][0]) i++;
  const [[a, p], [b, q]] = [keys[i], keys[i + 1]], t = clamp((alt - a) / (b - a)), out = {};
  for (const name of NAMES) out[name] = Array.isArray(p[name]) ? p[name].map((v, k) => v + (q[name][k] - v) * t) : p[name] + (q[name] - p[name]) * t;
  return out;
}

// What the weather makes of a sky. Clouds that close it take away the sun and leave one grey
// light, darker with rain. Rain, snow and fog fill the air. share is less than 1 while the
// days run past, whose weather would flash.
const brightness = (c) => 0.3 * c[0] + 0.55 * c[1] + 0.15 * c[2];
function under(q, w, share) {
  const deck = closed(w.cloud) * share, rain = w.rain * share, fog = w.fog * share, dim = 1 - 0.26 * rain * (1 - 0.6 * w.snow);
  q.deck = deck;
  // Of the light, how much the air takes: some of it in a shower, most in fog, which counts as 1.
  q.murk = rain * (0.036 + 0.164 * rain + 0.455 * w.snow) + fog;
  q.wet = w.wet * share;
  q.lying = w.lies * share;
  q.falling = rain;
  q.flakes = w.snow;
  if (!deck) return q;
  const grey = 0.93 * dim * (0.45 * brightness(q.high) + 0.55 * brightness(q.low)), tint = (k) => times([0.965, 1, 1.05], k * grey);
  const low = tint(1.03), glow = mix(low, q.glow, 0.12), air = sky({ low, glow });
  const light = 0.86 * brightness(q.open) + 0.2 * brightness(q.beam);
  Object.assign(q, {
    high: mix(q.high, tint(0.96), deck), top: mix(q.top, tint(0.84), deck), low: mix(q.low, low, deck), glow: mix(q.glow, glow, deck),
    cloud: mix(q.cloud, tint(0.085), deck), blush: times(q.blush, 1 - deck), puff: q.puff * (1 - deck),
    open: mix(q.open, times([0.95, 1, 1.1], light * dim), deck), beam: times(q.beam, 1 - deck), halo: times(q.halo, 1 - deck),
    stars: q.stars * (1 - deck),
  });
  for (const name of ["mistA", "mistB", "near", "far", "sea"]) q[name] = mix(q[name], air[name], deck);
  return q;
}
// The sky of a height of the sun, before or after noon, in any weather.
export function skyUnder(alt, after, w, share = 1) {
  const q = palette(alt, after), overcast = smooth(0.3, 1, w.cloud), by = smooth(-3, 6, alt) * overcast;
  q.puff = min(1, q.puff * (0.55 + 0.75 * overcast));
  q.beam = times(q.beam, 1 - 0.42 * by);
  q.halo = times(q.halo, 1 - 0.7 * by);
  const pale = (q.top[0] + q.top[1] + q.top[2]) / 3 + 0.12;
  q.top = q.top.map((v) => v + (pale - v) * 0.35 * by);
  q.stars *= 1 - 0.45 * smooth(0.5, 1, w.cloud);
  return under(q, w, share);
}
// What a day and an hour show, with the weather of that hour or another. The still evening has its own
// clouds, and the night keeps some stars. so() keeps the sky away from both.
export function skyOf(at, still = false, pace = 0, weather = null) {
  const day = Math.floor(at), hour = still ? HOUR : (at - day) * 24, sun = sunAt(still ? dayOf(WALK) : day, hour), after = hour >= 12;
  const w = still ? CLEAR : weather ?? weatherAt(at);
  return Object.assign(skyUnder(sun.alt, after, w, 1 - smooth(0.25, 1.1, pace)), { sun, after, hour, day, cover: w.cloud });
}
// How many of the windows that are lit in the evening still are, or are again.
export const awake = (hour) => 0.13 + 0.87 * (hour > 12 ? 1 - smooth(21.8, 25.4, hour) : hour < 3 ? 1 - smooth(21.8, 25.4, hour + 24) : smooth(4.6, 6.6, hour) * 0.75);

const WARM = [-0.84339, -0.5373]; // west, where the evening glows
// The uniforms that hold a colour of the table, and those that hold a number of it.
const FIELDS = { skyHigh: "high", skyTop: "top", skyLow: "low", skyGlow: "glow", cloudLight: "cloud", cloudBlush: "blush", cloudWhite: "white", mistA: "mistA", mistB: "mistB", hazeNear: "near", hazeFar: "far", seaLight: "sea", openLight: "open", beamLight: "beam", haloLight: "halo" };
const PLAIN = { cloudPuff: "puff", lampLight: "lamps", mistMore: "mist", printLight: "print", starLight: "stars", awake: "awake", deck: "deck", murk: "murk", wet: "wet", lying: "lying", falling: "falling", flakes: "flakes" };
const each = (names, make) => Object.fromEntries(names.map((name) => [name, { value: make() }]));
// All are filled in by put(), at first with the evening.
export const light = {
  // Whether the hour is another than the evening of the walk. Without it all stays as painted.
  other: { value: 0 },
  ...each(Object.keys(FIELDS), () => new Vector3()),
  ...each(Object.keys(PLAIN), () => 0),
  ...each(["beamWay", "sunWay", "moonWay"], () => new Vector3()),
  glowWay: { value: new Vector2() },
  moonFace: { value: new Vector2() }, // how clearly the moon shows, and the share of it in the sun
  // How dark the sky is and how strong the moonlight, for iris.js.
  night: { value: 0 }, shine: { value: 0 },
  heaven: { value: new Matrix3() },
  ...shade.uniforms,
  ...season.uniforms,
};

// The radius of the moon in the sky, in radians. It is about twice that of the real one, as in a painting.
export const MOON_SIZE = 0.0088;
// The moon lights what the sun has left. Its light is more than nature gives, as in a painting.
const MOON = [0.135, 0.178, 0.262];
function target(at, still, pace = 0, weather = null) {
  const q = skyOf(at, still, pace, weather), { sun, hour, day, cover } = q, moon = moonAt(day, hour);
  q.awake = still ? 1 : awake(hour);
  // The still evening has no moon. As it goes by, the moon comes up little by little.
  const own = still ? 0 : q.after ? smooth(0, 1, abs(sun.alt - DUSK)) : 1;
  const dark = smooth(-4, -9, sun.alt), up = smooth(-0.5, 7, moon.alt), shine = own * dark * up * pow(moon.lit, 1.4) * (1 - 0.65 * cover) * (1 - 0.9 * q.deck);
  q.moon = own * up * (1 - q.deck) * smooth(4, -6, sun.alt) * smooth(0.008, 0.05, moon.lit);
  // Stars that whirl round would glitter, and so would the iris, see iris.js.
  const calm = 1 - smooth(0.3, 1.2, pace);
  q.stars *= calm;
  q.night = own * dark * calm;
  q.shine = shine * calm;
  q.sunWay = way(sun.alt, sun.az);
  q.moonWay = way(moon.alt, moon.az);
  q.lit = moon.lit;
  q.moonlit = sun.alt < -2.5;
  if (q.moonlit) {
    q.beam = times(MOON, shine);
    q.open = q.open.map((v, i) => v + MOON[i] * 0.22 * shine);
    for (const k of ["high", "top", "low", "glow"]) q[k] = q[k].map((v, i) => v + [0.03, 0.045, 0.07][i] * shine);
    q.stars *= 1 - 0.55 * shine;
  } else q.beam = times(q.beam, smooth(-0.9, 1.2, sun.alt));
  // The glow stands over the sun, but in the still evening it is due west as it was painted.
  const [x, , z] = way(0, sun.az), k = still ? 0 : smooth(0, 6, abs(sun.alt - DUSK)) || +!q.after, n = Math.hypot(WARM[0] + (x - WARM[0]) * k, WARM[1] + (z - WARM[1]) * k);
  q.glowWay = [(WARM[0] + (x - WARM[0]) * k) / n, (WARM[1] + (z - WARM[1]) * k) / n];
  return q;
}

// The numbers follow the time a little late, and the more so the faster it goes. Whoever
// throws the days past sees them run into one light and no flashes, see sunTrail.js.
// own: whether that photograph stands in its own sun.
let key = "", done = false, photographed = null, own = false, rate = 0, was = when.at, shown = when.at;
const ways = { sunWay: new Vector3(), moonWay: new Vector3(), beamWay: new Vector3() };
function put(q, k) {
  const near = (u, to) => (k === 1 || abs(to - u) < 1e-4 ? to : u + (to - u) * k);
  let gap = 0;
  const follow = (u, to) => {
    u.set(near(u.x, to[0]), near(u.y, to[1]), near(u.z, to[2]));
    gap = max(gap, abs(u.x - to[0]), abs(u.y - to[1]), abs(u.z - to[2]));
    return u;
  };
  for (const [name, from] of Object.entries(FIELDS)) follow(light[name].value, q[from]);
  for (const [name, from] of Object.entries(PLAIN)) {
    light[name].value = near(light[name].value, q[from]);
    gap = max(gap, abs(light[name].value - q[from]));
  }
  light.glowWay.value.set(near(light.glowWay.value.x, q.glowWay[0]), near(light.glowWay.value.y, q.glowWay[1])).normalize();
  // The ways follow late as well, or a sun that whirls round would flicker on every wall.
  for (const [name, to] of [["sunWay", q.sunWay], ["moonWay", q.moonWay], ["beamWay", q.moonlit ? q.moonWay : q.sunWay]]) light[name].value.copy(follow(ways[name], to)).normalize();
  light.night.value = q.night;
  light.shine.value = q.shine;
  light.moonFace.value.set(q.moon, q.lit);
  // A sun on the very horizon would cast shadows without end.
  const w = light.beamWay.value;
  if (w.y < 0.035) w.setY(0.035).normalize();
  const rows = starsAt(q.day, q.hour);
  light.heaven.value.set(...rows[0], ...rows[1], ...rows[2]);
  return gap;
}
export const daylight = {
  // The time passes too slowly to be seen. The light follows it in steps of so many seconds.
  patience: 5,
  // Whether the hours run past faster than that.
  get hurried() { return rate > 2e-3; },
  // Follows the time by one frame. The evening of another date is still only if that date was
  // fair. A photograph is compared in the light of the hour, but under a clear sky: its day is
  // seldom known, and rain or fog would hide the town. With sun, the time of a photograph whose
  // shadows tell it, that sun shines on the model instead. True as long as something changes.
  step(dt, photo = null, sun = null) {
    const sunny = !!photo && sun !== null, at = sunny ? sun : when.at, still = !sunny && when.evening && (!!photo || fair(weatherAt(at)));
    // While the years run past, the light stays as it is and turns to the season at the end.
    if (when.now !== when.goal && key && !photo) return false;
    const now = still ? "evening" : at.toFixed(6), gone = abs(at - was) / max(dt, 0.004);
    was = at;
    // A leap over years counts as no faster than days that run past, or its light would come late.
    rate = key ? max(min(gone, 4), rate * exp(-dt / 0.3)) : 0; // The first date is no trip.
    if (done && photo === photographed && sunny === own && (now === key || !still && abs(at - shown) < this.patience / 86400)) return false;
    // Into a photograph, out of it, on to the next one or into its own sun the light is there at once.
    const jump = !key || sunny || photo !== photographed || sunny !== own;
    if (jump) rate = 0;
    key = now;
    shown = at;
    photographed = photo;
    own = sunny;
    const q = target(at, still, rate, photo && CLEAR), gap = put(q, jump ? 1 : 1 - exp(-dt / (0.045 + 0.9 * smooth(0.25, 1.2, rate))));
    light.other.value = +!(still && gap < 1e-3);
    done = gap < 1e-3 && rate < 0.3;
    if (done) put(q, 1);
    return true;
  },
};
put(target(when.at, true), 1);

// The light of the hour for all shaders. A colour goes in as it was mixed for the evening.
export const lightGLSL = `
#ifndef HOURS
#define HOURS
uniform float other,lampLight,awake,mistMore,printLight,deck,murk,wet,lying;
uniform vec3 openLight,beamLight,beamWay,hazeNear,hazeFar,mistA,mistB;
uniform vec2 glowWay;
${shadeGLSL}
${seasonGLSL}
// The open light in which the town was painted.
const vec3 DUSKLIGHT=vec3(${evening.open});
// How much more light a face gets than in the evening. n looks to the side of the eye, in the
// axes of the scene. sunlit is the share of the sun or the moon that reaches the place.
vec3 hourOn(vec3 n,float sunlit){
 float sky=.25+.81*clamp(.50+.46*n.y-.08*n.x+.05*n.z,.09,1.);
 return (openLight*sky+beamLight*max(0.,dot(n,beamWay))*sunlit)/(DUSKLIGHT*sky);
}
// Earth and planks lie wet under the evening sky and shine with it. Under a brighter one they
// are dry: what was shine loses its blue and most of its strength, and dust stays dust. After
// rain they shine by day as well.
vec3 dried(vec3 col){
 vec3 c=col/DUSKLIGHT;
 float y=dot(c,vec3(.3,.55,.15));
 // Grass keeps its green, and more of it.
 vec3 tone=mix(vec3(1.16,1.,.76),vec3(.86,1.12,.5),smoothstep(.0,.13,(c.g-c.r)/max(y,.001)));
 c=mix(c,y*tone,.6)/(1.+1.5*y);
 return mix(c*DUSKLIGHT,col,max(printLight,wet));
}
// Pale ground in full sun keeps short of white, and its colour.
vec3 held(vec3 col){float y=max(col.r,max(col.g,col.b));return y>.45?col*((.45+.33*tanh((y-.45)/.33))/y):col;}
// The open sky on a face of the machines and of the halls, who mix their paints a little
// brighter, and what of it comes in at a window or shines back from brass.
vec3 outside(vec3 at,vec3 n,float sky){
 vec3 col=vec3(.11,.128,.19)*(.25+.81*sky);
 return other>0.?col*hourOn(n,sunlitAt(at,n)):col;
}
vec3 skyShare(){return other>0.?(openLight+.16*beamLight)/DUSKLIGHT:vec3(1.);}
// What polished metal and glass indoors mirror of it. r is the way the eye looks from there.
vec3 mirrored(vec3 r){return mix(vec3(.004,.004,.006),vec3(.10,.125,.195)*skyShare(),smoothstep(-.12,.5,r.y));}
// A pane that throws the sun back flashes like fire. hit is how straight it does.
vec3 flash(float hit){return beamLight*(1.6*pow(hit,900.)+.32*pow(hit,60.));}
// How the screen shows a colour.
vec3 shown(vec3 c){return 1.055*pow(max(vec3(.0005),c),vec3(1./2.4))-.055;}
// Seen from the height of the print the air is clear.
float clearAir(){return smoothstep(95.,200.,cameraPosition.y);}
// How much of a colour rain, snow or fog takes over so many metres, and what is left of it on
// the screen. From high above it is a thin veil, or the whole town would be gone.
float murky(float d){return 1.-exp(-.011*murk*d*mix(1.,.18,clearAir()));}
vec3 murked(vec3 col,float d){return murk>0.?mix(col,mistA,murky(d)):col;}
// Snow on whatever looks up, in the light of the evening. The first of it lies in patches.
const vec3 SNOW=vec3(.235,.262,.33);
// The same for the relief, whose colours are those of the screen.
const vec3 FARSNOW=vec3(.62,.655,.73);
float grainy(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 vec4 h=fract(sin(vec4(dot(i,vec2(12.99,78.23)),dot(i+vec2(1.,0.),vec2(12.99,78.23)),dot(i+vec2(0.,1.),vec2(12.99,78.23)),dot(i+1.,vec2(12.99,78.23))))*4375.85);
 return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
}
float whiteAt(vec3 at,vec3 n){
 float up=smoothstep(.4,.8,n.y);
 if(lying<=0.||up<=0.)return 0.;
 float spot=.7*(.6*grainy(at.xz*.83)+.4*grainy(at.xz*.19));
 // The tide takes it off the flats.
 return up*smoothstep(spot,spot+.28,lying)*smoothstep(-53.6,-52.6,at.y);
}
vec3 snowed(vec3 col,vec3 at,vec3 n){
 float w=whiteAt(at,n);
 return w>0.?mix(col,SNOW*(.86+.12*grainy(at.xz*5.1)+.2*grainy(at.xz*.47+7.)),.94*w):col;
}
// The light of the hour for a colour of the relief, which is one of the screen.
vec3 hourScreen(vec3 col,vec3 n,float sunlit){
 if(other<=0.)return col;
 return shown(pow((max(col,vec3(0.))+.055)/1.055,vec3(2.4))*hourOn(n,sunlit));
}
#endif
`;

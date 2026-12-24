// The sun while the years run past, as a camera with its shutter open would record it.
// The film is a map of the sky by hour angle and declination. Every frame adds the tracks
// of the days that went by since the last one, a fine line for each, broken by cloud. A
// slow frame holds one arc. A fast one holds months, which lie side by side as a band.
import { DataTexture, FloatType, LinearFilter, RedFormat, RepeatWrapping, Vector3 } from "three";
import { gridBearing } from "./coords.js";
import { FIRST, WALK, YEAR, when } from "./time.js";

const LAT = (47.608 * Math.PI) / 180, TILT = 23.44;
// Hours across and declinations down, the degrees that these span, and the rows of the glow.
const COLS = 128, ROWS = 960, SPAN = 84, LOW = 120, STEP = SPAN / ROWS;
const LINE = 0.13; // half the width of a track, in degrees
const WALKED = Math.round((Math.floor(WALK) - FIRST) * YEAR);
const KEEP = 0.06, FADE = 0.45; // seconds that a frame stays on the film, in motion and at rest

export const declination = (day) => TILT * Math.sin((2 * Math.PI * ((day % YEAR) - 80.5)) / YEAR);
// Height of the sun as a sine. Midnight is where a day begins.
export function height(day) {
  const d = (declination(day) * Math.PI) / 180, turn = 2 * Math.PI * ((day % 1) - 0.5);
  return Math.sin(LAT) * Math.sin(d) + Math.cos(LAT) * Math.cos(d) * Math.cos(turn);
}

const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
// The share of the sky under cloud in percent, for every three hours from the first day of
// the slider on, by python3 -m seattle.tools.weather. Without it every day is clear.
let cover = null;
export const weather = (bytes) => (cover = bytes);
const NOON = 12 + 2.334 / 15; // of the sun, by the clock of the file
export function cloud(day, u) {
  if (!cover) return 0;
  const t = ((day + u - 0.5) * 24 + NOON) / 3 - 0.5, i = Math.max(0, Math.min(cover.length - 2, Math.floor(t))), f = Math.max(0, Math.min(1, t - i));
  return (cover[i] * (1 - f) + cover[i + 1] * f) / 100;
}
// How much of the sun came through. The file has how much of the sky was
// covered. Which gap passed before the sun is a guess.
function clear(day, u) {
  const c = u * 26, i = Math.floor(c), f = c - i, k = f * f * (3 - 2 * f), under = cloud(day, u);
  const gap = (n) => Math.max(0, Math.min(1, (hash(day, n) * 1.15 - under) / 0.15));
  return gap(i) * (1 - k) + gap(i + 1) * k;
}

export class Film {
  data = new Float32Array(COLS * ROWS);
  glow = new Float32Array(COLS * LOW);
  #spare = new Float32Array(COLS * LOW);
  #year = null;

  clear() { this.data.fill(0); }
  // Expose from one time to another, in days. The longer the exposure that the whole film
  // holds, the more it is stopped down.
  expose(from, to, held = Math.abs(to - from), share = 1) {
    const a = Math.min(from, to), b = Math.max(from, to), reach = Math.ceil((3 * LINE) / STEP);
    const light = (share * 1.9) / Math.max(1, Math.min(held, YEAR)) ** 0.27, across = new Float32Array(2 * reach + 1);
    for (let day = Math.floor(a); day < b; day++) {
      const c0 = Math.max(0, a - day) * COLS, c1 = Math.min(1, b - day) * COLS;
      // From noon to midnight the sun climbs by less than half its width, so noon stands for the day.
      const at = (declination(day + 0.5) + SPAN / 2) / STEP - 0.5, low = Math.round(at) - reach;
      for (let i = 0; i < across.length; i++) across[i] = Math.exp(-0.5 * (((low + i - at) * STEP) / LINE) ** 2);
      for (let c = Math.floor(c0); c < c1; c++) {
        const k = light * (Math.min(c + 1, c1) - Math.max(c, c0)) * clear(day, (c + 0.5) / COLS);
        if (k > 0) for (let i = 0; i < across.length; i++) this.data[(low + i) * COLS + c] += k * across[i];
      }
    }
  }
  // One frame of dt seconds in which the days from one time to another went by.
  //
  // A band that swings from winter to summer and back several times a second would flash
  // across the whole sky, which can bring on a seizure. No more than three flashes a second
  // are safe. The play button stays below that. Beyond it the swing passes into the tracks
  // of a whole year, that of the walk, all at once. These stand still.
  frame(from, to, dt) {
    const days = Math.abs(to - from), pace = days / dt / YEAR, still = smooth(1.25, 1.5, pace);
    const keep = Math.exp(-dt / (days < 0.2 ? FADE : KEEP)), { data } = this;
    for (let i = 0; i < data.length; i++) data[i] *= keep;
    if (still < 1 && days) this.expose(from, to, Math.max(days, (days * KEEP) / dt), 1 - still);
    if (!still) return;
    if (!this.#year) {
      const whole = new Film();
      whole.expose(WALKED, WALKED + 365);
      this.#year = whole.data;
    }
    const year = this.#year, k = still * (1 - keep);
    for (let i = 0; i < data.length; i++) data[i] += k * year[i];
  }
  // A coarse, blurred copy for the light around the tracks.
  spread() {
    const { data, glow } = this, spare = this.#spare, n = ROWS / LOW;
    for (let r = 0; r < LOW; r++)
      for (let c = 0; c < COLS; c++) {
        let sum = 0;
        for (let k = 0; k < n; k++) sum += data[(r * n + k) * COLS + c];
        glow[r * COLS + c] = sum / n;
      }
    for (let w = 1; w <= 5; w++) {
      for (let r = 0; r < LOW; r++)
        for (let c = 0; c < COLS; c++) {
          let sum = 0;
          for (let q = Math.max(0, r - w); q <= Math.min(LOW - 1, r + w); q++) sum += glow[q * COLS + c];
          spare[r * COLS + c] = sum / (2 * w + 1);
        }
      for (let r = 0; r < LOW; r++)
        for (let c = 0; c < COLS; c++) {
          let sum = 0;
          for (let k = -2; k <= 2; k++) sum += spare[r * COLS + ((c + k + COLS) % COLS)];
          glow[r * COLS + c] = sum / 5;
        }
    }
  }
}

function texture(data, rows) {
  const map = new DataTexture(data, COLS, rows, RedFormat, FloatType);
  // Half floats, since not every phone can blend between whole ones.
  map.internalFormat = "R16F";
  map.minFilter = map.magFilter = LinearFilter;
  map.wrapS = RepeatWrapping;
  return map;
}
const film = new Film();
const uniforms = {
  tracks: { value: texture(film.data, ROWS) },
  halo: { value: texture(film.glow, LOW) },
  // How far the still evening gives way to days and nights that run together.
  rush: { value: 0 },
  exposed: { value: false },
};
// What that light does to the town. The sky takes it out again, see skyAt in horizon.js.
const DAYLIGHT = [0.2, 0.17, 0.12], daylight = { value: new Vector3(1, 1, 1) };
const light = (rush) => daylight.value.set(...DAYLIGHT.map((v) => 1 + v * rush));

let last = when.days, jumps = when.jumps, held = 0;
export const sunTrail = {
  uniforms,
  daylight,
  // Follows the date by one frame. True as long as the sky has something to show.
  step(dt) {
    const { days } = when;
    // A photograph or a link sets its date at once. No time goes by in the sky.
    if (jumps !== when.jumps) {
      jumps = when.jumps;
      last = days;
      if (!uniforms.exposed.value) return false;
      return this.rest();
    }
    const gone = Math.abs(days - last);
    if (!gone && !uniforms.exposed.value) return false;
    // A frame that hangs must not count as a slow one.
    dt = Math.min(0.1, Math.max(0.001, dt));
    film.frame(last, days, dt);
    last = days;
    held = gone ? Math.max(gone, (gone * KEEP) / dt) : held * Math.exp(-dt / 0.3);
    const { rush } = uniforms, to = gone ? smooth(-1.2, 0.8, Math.log10(held / 2)) : 0;
    rush.value += (to - rush.value) * (1 - Math.exp(-dt / (to > rush.value ? 0.1 : 0.38)));
    if (!gone && held < 0.001 && rush.value < 0.004) return this.rest();
    film.spread();
    uniforms.tracks.value.needsUpdate = uniforms.halo.value.needsUpdate = uniforms.exposed.value = true;
    light(rush.value);
    return true;
  },
  // Back to the still evening, which needs one more picture.
  rest() {
    film.clear();
    held = uniforms.rush.value = 0;
    uniforms.exposed.value = false;
    light(0);
    return true;
  },
};

const f = (v) => v.toFixed(7), turn = (gridBearing * Math.PI) / 180;
export const sunTrailGLSL = `
uniform sampler2D tracks,halo;
uniform float rush;
uniform bool exposed;
// The tracks on the film in a direction of the scene, and the light around them.
vec2 exposure(vec3 v){
  float east=v.x*${f(Math.sin(turn))}+v.z*${f(Math.cos(turn))},north=v.x*${f(Math.cos(turn))}-v.z*${f(Math.sin(turn))};
  float dec=degrees(asin(clamp(${f(Math.sin(LAT))}*v.y+${f(Math.cos(LAT))}*north,-1.,1.)));
  float hour=atan(-east,${f(Math.cos(LAT))}*v.y-${f(Math.sin(LAT))}*north);
  vec2 at=vec2(hour/6.2831853+.5,dec/${SPAN}.+.5);
  // Without slopes, which would jump at midnight.
  return vec2(textureLod(tracks,at,0.).r,textureLod(halo,at,0.).r)*step(abs(at.y-.5),.5);
}
// Red where the sun is low, then gold, and white where many tracks meet. h is its height.
vec3 burn(vec3 col,vec2 light,float h){
  float high=smoothstep(-.03,.3,h),k=light.x*mix(.55,1.,high);
  vec3 tint=mix(mix(vec3(1.,.36,.1),vec3(1.,.66,.28),smoothstep(-.02,.22,h)),vec3(1.,.86,.58),smoothstep(.12,.75,h));
  col=mix(col,mix(vec3(1.,.42,.16),vec3(.98,.64,.34),high),1.-exp(-light.y*.42));
  col=mix(col,tint,1.-exp(-k*1.15));
  return mix(col,vec3(1.,.985,.93),(1.-exp(-k*k*.34))*high);
}
const vec3 DAYLIGHT=vec3(${DAYLIGHT.join()});
`;

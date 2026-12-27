// The sun while the years run past, as a camera with its shutter open would record it.
// The film is a map of the sky by hour angle and declination. Every frame adds the tracks
// of the days that went by since the last one, a fine line for each, broken by cloud. A
// slow frame holds one arc. A fast one holds months, which lie side by side as a band.
import { DataTexture, FloatType, LinearFilter, MathUtils, RedFormat, RepeatWrapping, Vector3 } from "three";
import { gridBearing } from "./coords.js";
import { clamp } from "./maths.js";
import { skies } from "./meanSky.js";
import { declination, latitude as LAT } from "./sun.js";
import { YEAR, when } from "./time.js";
import { cloud } from "./weather.js";

// Hours across and declinations down, the degrees that these span, and the rows of the glow.
export const COLS = 128, ROWS = 960, SPAN = 84;
const LOW = 120, STEP = SPAN / ROWS;
const DARK = 200; // rows at either edge that the sun never reaches
const LINE = 0.13; // half the width of a track, in degrees
// Seconds that a frame stays on the film: in motion, among whole years and at rest.
const KEEP = 0.06, CRISP = 0.045, FADE = 0.45;
// Days that lie side by side on it, if FADE is long enough for them. One by one they would only blink.
const MANY = 24;
// How long a frame stays while so many days go by in it.
function keeps(days, dt) {
  const pace = days / dt;
  // Years that follow each other within a few frames would blur into one another.
  const brief = MathUtils.lerp(KEEP, CRISP, MathUtils.smoothstep(pace / YEAR, 1.5, 10));
  return Math.max(brief, Math.min(FADE, MANY / pace));
}
// The days on the film while so many go by in every frame.
const holds = (days, dt, keep = KEEP) => days * Math.max(1, keep / dt);

const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
// How much of the sun came through in every column of a day. The file has how much of the
// sky was covered. Which gap passed before the sun is a guess.
const GAPS = 26, draws = new Float64Array(GAPS + 2), through = new Float64Array(COLS);
function clear(day) {
  for (let n = 0; n < draws.length; n++) draws[n] = hash(day, n) * 1.15;
  for (let col = 0; col < COLS; col++) {
    const u = (col + 0.5) / COLS, c = u * GAPS, i = Math.floor(c), k = MathUtils.smoothstep(c - i, 0, 1), under = cloud(day, u);
    through[col] = clamp((draws[i] - under) / 0.15) * (1 - k) + clamp((draws[i + 1] - under) / 0.15) * k;
  }
  return through;
}


export class Film {
  data = new Float32Array(COLS * ROWS);
  glow = new Float32Array(COLS * LOW);
  #spare = new Float32Array(COLS * LOW);
  #sums = new Float64Array(COLS);
  #year = null; // the tracks of a whole year
  #since = 0; // and the day on which it begins

  clear() { this.data.fill(0); }
  dim(by) { for (let i = 0; i < this.data.length; i++) this.data[i] *= by; }
  // Expose from one time to another, in days. The longer the exposure that the whole film
  // holds, the more it is stopped down. A share below zero takes days off the film again.
  expose(from, to, held = Math.abs(to - from), share = 1) {
    const a = Math.min(from, to), b = Math.max(from, to), reach = Math.ceil((3 * LINE) / STEP);
    const light = (share * 1.9) / Math.max(1, Math.min(held, YEAR)) ** 0.27, across = new Float32Array(2 * reach + 1);
    for (let day = Math.floor(a); day < b; day++) {
      const sun = clear(day), c0 = Math.max(0, a - day) * COLS, c1 = Math.min(1, b - day) * COLS;
      // From noon to midnight the sun climbs by less than half its width, so noon stands for the day.
      const at = (declination(day + 0.5) + SPAN / 2) / STEP - 0.5, low = Math.round(at) - reach;
      for (let i = 0; i < across.length; i++) across[i] = Math.exp(-0.5 * (((low + i - at) * STEP) / LINE) ** 2);
      for (let c = Math.floor(c0); c < c1; c++) {
        const k = light * (Math.min(c + 1, c1) - Math.max(c, c0)) * sun[c];
        if (k) for (let i = 0; i < across.length; i++) this.data[(low + i) * COLS + c] += k * across[i];
      }
    }
  }
  // One frame of dt seconds in which the days from one time to another went by.
  //
  // A band that swings from winter to summer and back several times a second would flash
  // across the whole sky, which can bring on a seizure. No more than three flashes a second
  // are safe. Beyond that the swing passes into the tracks
  // of the whole year up to the date, all at once. The band stands still then, and only the
  // gaps in it change with the weather of the years.
  frame(from, to, dt) {
    const days = Math.abs(to - from), pace = days / dt / YEAR, whole = MathUtils.smoothstep(pace, 1.25, 1.5);
    const long = keeps(days, dt), keep = Math.exp(-dt / long), { data } = this;
    this.dim(keep);
    if (whole < 1) this.expose(from, to, holds(days, dt, long), 1 - whole);
    if (!whole) return;
    const year = this.#yearTo(to), k = whole * (1 - keep);
    for (let i = 0; i < data.length; i++) data[i] += k * year[i];
  }
  // The year up to a day, or the first one of the slider. Only the days that come and go
  // are exposed, unless they are so many that a new film is quicker.
  #yearTo(day) {
    const since = Math.max(0, day - 365), was = this.#since, gone = since - was;
    this.#since = since;
    if (!this.#year || Math.abs(gone) > 180) {
      (this.#year ??= new Film()).clear();
      this.#year.expose(since, since + 365);
    } else if (gone) {
      this.#year.expose(was, since, 365, -Math.sign(gone));
      this.#year.expose(was + 365, since + 365, 365, Math.sign(gone));
    }
    return this.#year.data;
  }
  // A coarse, blurred copy for the light around the tracks. The sums run along with the
  // window, so that a wide one costs no more than a narrow one.
  spread() {
    const { data, glow } = this, spare = this.#spare, sums = this.#sums, n = ROWS / LOW;
    const add = (from, row, sign) => { for (let c = 0; c < COLS; c++) sums[c] += sign * from[row * COLS + c]; };
    for (let r = 0; r < LOW; r++) {
      sums.fill(0);
      for (let k = 0; k < n; k++) add(data, r * n + k, 1);
      for (let c = 0; c < COLS; c++) glow[r * COLS + c] = sums[c] / n;
    }
    for (let w = 1; w <= 5; w++) {
      sums.fill(0);
      for (let r = 0; r < w; r++) add(glow, r, 1);
      for (let r = 0; r < LOW; r++) {
        if (r + w < LOW) add(glow, r + w, 1);
        if (r > w) add(glow, r - w - 1, -1);
        for (let c = 0; c < COLS; c++) spare[r * COLS + c] = sums[c] / (2 * w + 1);
      }
      for (let r = 0; r < LOW; r++) {
        const at = (c) => spare[r * COLS + ((c + COLS) % COLS)];
        let sum = at(-2) + at(-1) + at(0) + at(1) + at(2);
        for (let c = 0; c < COLS; c++) {
          glow[r * COLS + c] = sum / 5;
          sum += at(c + 3) - at(c - 2);
        }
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
  tracks: { value: texture(film.data.subarray(DARK * COLS, (ROWS - DARK) * COLS), ROWS - 2 * DARK) },
  halo: { value: texture(film.glow, LOW) },
  // How much is left of both since the date stood still.
  fade: { value: 1 },
  // How far the still evening gives way to the mean of the days and nights, see meanSky.js.
  rush: { value: 0 },
  // What their light does to the town. The sky takes it out again, see horizon.js.
  daylight: { value: new Vector3(1, 1, 1) },
  exposed: { value: false },
  // The mean of the skies behind the tracks.
  ...skies.uniforms,
};
const { fade, rush, daylight, exposed } = uniforms;
function light(value) {
  rush.value = value;
  daylight.value.set(1 + 0.2 * value, 1 + 0.17 * value, 1 + 0.12 * value);
}

let last = when.days, held = 0, pulled = false;
export const sunTrail = {
  uniforms,
  // Follows the date by one frame, in which it travelled from a day to where it is now, or to
  // where a hand has pulled it.
  // True as long as the sky has something to show.
  step(dt, from, to) {
    // A photograph or a link sets its date at once. No time goes by in the sky.
    // What passes by itself, or during a hop, is not worth a new film.
    // When a hand takes the date or lets go of it, the two may be apart by a day or a trip.
    const jumped = Math.abs(from - last) > 0.02 && pulled === (to !== undefined), days = to ?? when.days, gone = Math.abs(days - from);
    last = days;
    pulled = to !== undefined;
    if (jumped && exposed.value) return this.rest();
    if (!gone && !exposed.value) return false;
    if (gone) {
      if (fade.value < 1) film.dim(fade.value);
      fade.value = 1;
      film.frame(from, days, dt);
      film.spread();
      skies.step(from, days, dt, !exposed.value);
      uniforms.tracks.value.needsUpdate = uniforms.halo.value.needsUpdate = exposed.value = true;
      held = holds(gone, dt);
    } else {
      fade.value *= Math.exp(-dt / FADE);
      held *= Math.exp(-dt / 0.3);
    }
    // From a day or so a second on, day and night run together, and at a month a second nothing else is left.
    const by = gone ? MathUtils.smoothstep(Math.log10(held / 2), -1.5, 0) : 0;
    light(rush.value + (by - rush.value) * (1 - Math.exp(-dt / (by > rush.value ? 0.1 : 0.38))));
    if (!gone && held < 0.001 && rush.value < 0.004) return this.rest();
    return true;
  },
  // Back to the still evening, which needs one more picture.
  rest() {
    film.clear();
    held = 0;
    fade.value = 1;
    exposed.value = false;
    light(0);
    return true;
  },
};

const f = (v) => v.toFixed(7), turn = (gridBearing * Math.PI) / 180;
export const sunTrailGLSL = `
uniform sampler2D tracks,halo;
uniform float fade,rush;
uniform vec3 daylight;
uniform bool exposed;
// The tracks on the film in a direction of the scene, and the light around them.
vec2 exposure(vec3 v){
  float east=v.x*${f(Math.sin(turn))}+v.z*${f(Math.cos(turn))},north=v.x*${f(Math.cos(turn))}-v.z*${f(Math.sin(turn))};
  float dec=degrees(asin(clamp(${f(Math.sin(LAT))}*v.y+${f(Math.cos(LAT))}*north,-1.,1.)));
  float hour=atan(-east,${f(Math.cos(LAT))}*v.y-${f(Math.sin(LAT))}*north);
  vec2 at=vec2(hour/6.2831853+.5,dec/${SPAN}.+.5);
  // Without slopes, which would jump at midnight.
  vec2 band=vec2(at.x,(at.y-.5)*${f(ROWS / (ROWS - 2 * DARK))}+.5);
  return fade*vec2(textureLod(tracks,band,0.).r,textureLod(halo,at,0.).r)*step(abs(at.y-.5),.5);
}
// Red where the sun is low, then gold, and white where many tracks meet. h is its height.
vec3 burn(vec3 col,vec2 light,float h){
  float high=smoothstep(-.03,.3,h),k=light.x*mix(.55,1.,high);
  vec3 tint=mix(mix(vec3(1.,.36,.1),vec3(1.,.66,.28),smoothstep(-.02,.22,h)),vec3(1.,.86,.58),smoothstep(.12,.75,h));
  col=mix(col,mix(vec3(1.,.42,.16),vec3(.98,.64,.34),high),1.-exp(-light.y*.42));
  col=mix(col,tint,1.-exp(-k*1.15));
  return mix(col,vec3(1.,.985,.93),(1.-exp(-k*k*.34))*high);
}
`;

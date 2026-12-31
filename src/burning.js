// The great fire on the ground. Buildings know the hour at which they went, see later/fire.mjs. But a
// wharf or a street is long and burned from one end, so there it is the place that decides: where the
// fire has passed lies already what lay there after it, and elsewhere still what lay there before.
// Nothing needs new dates for this. Who asks for the ground at when.now asks dateAt() for the place, and the
// shaders do the same.
import * as T from "three";
import { ALARM, FIRE, hourAt, when } from "./time.js";

const { floor, hypot, max, min } = Math;
// The hours lie on cells of so many metres, from the corner x, y on.
export const GRID = { x: -960, y: -1290, cell: 8, wide: 110, high: 170 };
// The hour at which the fire reached a place. data: reached [x, y, weight] and mean, see later/fire.mjs.
export const reaching = ({ reached, mean, first, last }) => (x, y) => min(last, max(first, reached.reduce((sum, [u, v, w]) => sum + w * hypot(x - u, y - v), mean)));
export function inRing(ring, x, y) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j];
    if (b > y !== d > y && x < a + ((c - a) * (y - b)) / (d - b)) inside = !inside;
  }
  return inside;
}

const empty = new T.DataTexture(new Float32Array(2), 1, 1, T.RGFormat, T.FloatType);
empty.needsUpdate = true;
// x is the hour while the town burns, else -1, and y the date from which it has burnt.
export const burning = { value: new T.Vector2(-1, FIRE) };
export const fires = { value: empty };
let hours = null, after = 0;
const now = () => {
  const hour = when.now === when.goal && when.now < FIRE ? hourAt(when.clock) : null;
  return hour !== null && hour >= ALARM ? hour : -1;
};
when.on(() => (burning.value.x = now()));

// data is city.fire, which the build has put into the index of the town. Without it all goes at once.
export function kindle(data) {
  if (!data) return;
  const { x: west, y: south, cell, wide, high } = GRID, reached = reaching(data), more = (x, y) => data.more.some(([w, s, e, n]) => x > w && x < e && y > s && y < n);
  hours = new Float32Array(2 * wide * high);
  after = data.after;
  for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) {
    const x = west + (i + 0.5) * cell, y = south + (j + 0.5) * cell, k = 2 * (j * wide + i);
    hours[k] = reached(x, y) + after;
    hours[k + 1] = +(more(x, y) || inRing(data.ring, x, y));
  }
  const map = new T.DataTexture(Uint16Array.from(hours, T.DataUtils.toHalfFloat), wide, high, T.RGFormat, T.HalfFloatType);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  fires.value.dispose();
  fires.value = map;
}
// The hour from which the ground of a place has burnt, or null where it did not. As the shaders see it.
export function burntAt(x, y) {
  if (!hours) return null;
  const { wide, high, cell } = GRID, u = (x - GRID.x) / cell - 0.5, v = (y - GRID.y) / cell - 0.5, i = floor(u), j = floor(v);
  if (i < 0 || j < 0 || i >= wide - 1 || j >= high - 1) return null;
  const sum = [0, 0];
  for (const [a, p] of [[0, 1 - u + i], [1, u - i]]) for (const [b, q] of [[0, 1 - v + j], [1, v - j]]) for (const k of [0, 1]) sum[k] += p * q * hours[2 * ((j + b) * wide + i + a) + k];
  return sum[1] > 0.5 ? sum[0] : null;
}
// The date of the ground at a place, if that of the walk is year. What can move, as ships do, is gone
// as soon as the fire comes.
export function dateAt(x, y, year = when.now, moves = false) {
  if (burning.value.x < 0 || year !== when.now) return year;
  const hour = burntAt(x, y);
  return hour !== null && hour - (moves ? after : 0) <= burning.value.x ? FIRE : year;
}
// The latest date that any place has now.
export const latest = () => (burning.value.x < 0 ? when.now : FIRE);

export const burningGLSL = `
uniform vec2 burning;
uniform sampler2D fires;
bool burnt(vec2 at){
 vec2 st=(at-vec2(${GRID.x}.,${GRID.y}.))/vec2(${GRID.wide * GRID.cell}.,${GRID.high * GRID.cell}.);
 if(burning.x<0.||st.x<=0.||st.y<=0.||st.x>=1.||st.y>=1.)return false;
 vec2 hour=textureLod(fires,st,0.).rg;
 return hour.y>.5&&hour.x<=burning.x;
}
float dateAt(vec2 at){return burnt(at)?burning.y:today;}
bool stood(float day,vec2 life){return day>=life.x&&day<life.y;}
`;

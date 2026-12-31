import * as T from "three";
import { burning, burntAt, dateAt } from "./burning.js";
import { OVER, PLAN } from "./first/land.js";
// When the forest around the town was cut and where its later streets run, on cells
// of 10 m. All shaders of the land share it, as they do the headlamp. Until a later
// town is loaded nothing is cut, and the picture is that of 1878.
export const FIELD = { x: -7800, y: -5000, wide: 1380, high: 1300, cell: 10, first: 1878, steps: 16 };
const none = new T.DataTexture(new Uint8Array([255, 255]), 1, 1, T.RGFormat);
none.needsUpdate = true;
export const clearing = { clearings: { value: none }, today: { value: 1878.33 } };
let bytes = null;

// Where a later street was cut into the ground of the surveyed town, or a yard into that
// of the town and the blocks up to Eleventh, down to Lane Street and up to Blanchard, on cells of 2 m:
// its height and how far inside its edge a place is, then its first and last year. Each of these is
// kept in layers for what comes and goes at other times, see trenches() in plan.js.
export const TRENCH = { x: -497, y: -1497, wide: 500, high: 1220, cell: 2, first: 1878, layers: 3 };
// Both lie in one texture, the years behind the heights, and behind those the hours at which the great
// fire took the ground, or 99, see burning.js. The shader of the town asks for as many textures
// as some phones allow, and draws nothing there with one more. See test/check-textures.mjs.
const nowhere = sheets(new Float32Array(4 * TRENCH.layers + 2).map((_, i) => (i % 2 ? -9 : 0)), 1, 1, T.FloatType);
function sheets(data, wide, high, type) {
  const m = new T.DataArrayTexture(data, wide, high, 2 * TRENCH.layers + 1);
  m.format = T.RGFormat, m.type = type;
  m.needsUpdate = true;
  return m;
}
// Old ground is only taken away where the new one lies already. A bit for each square of the later
// ground says whether that stands, or whether there is nothing to wait for.
const HALF = 28, SIZE = 250, squareAt = (v) => Math.floor(v / SIZE), west = squareAt(TRENCH.x), south = squareAt(TRENCH.y);
export const PATCH = {
  size: SIZE, west, south,
  wide: squareAt(TRENCH.x + TRENCH.wide * TRENCH.cell) - west + 1, high: squareAt(TRENCH.y + TRENCH.high * TRENCH.cell) - south + 1,
};
if (PATCH.wide * PATCH.high > 2 * HALF) throw Error("More squares than two numbers have bits");
const all = 2 ** HALF - 1, patches = { value: [all, all] };
function bitOf(i, j) {
  const u = i - PATCH.west, v = j - PATCH.south, k = v * PATCH.wide + u;
  return u < 0 || v < 0 || u >= PATCH.wide || v >= PATCH.high ? null : [Math.floor(k / HALF), 1 << (k % HALF)];
}
export function patch(i, j, stands) {
  const [n, bit] = bitOf(i, j) ?? [];
  if (bit) patches.value[n] = stands ? patches.value[n] | bit : patches.value[n] & ~bit;
}
export function patched(x, y) {
  const [n, bit] = bitOf(Math.floor(x / PATCH.size), Math.floor(y / PATCH.size)) ?? [];
  return !bit || (patches.value[n] & bit) !== 0;
}
export const trench = { trenches: { value: nowhere }, patches, burning };
// How far the old land may rise above a street and still be gone. The cut of Fourth Street
// through Denny Hill is 14 m deep.
export const DEEP = 16;
// The ground before the town was filled and graded, from first/: until when it lay at a place,
// in years from 1850, and whether it is known there. On cells of 2 m.
const unknown = new T.DataTexture(new Float32Array([0, 0]), 1, 1, T.RGFormat, T.FloatType);
unknown.needsUpdate = true;
export const early = { firstDays: { value: unknown } };
let dug = null;
// Numbers of half the size, as the graphics card wants them. The build may have done it.
const NEVER = T.DataUtils.toHalfFloat(99);
export const half = (a) => (a instanceof Uint16Array ? a : Uint16Array.from(a, T.DataUtils.toHalfFloat));
export function dig(heights, days) {
  const all = heights.length + days.length, both = new Uint16Array(all + 2 * TRENCH.wide * TRENCH.high).fill(NEVER, all);
  both.set(half(heights));
  both.set(half(days), heights.length);
  for (let j = 0, k = all; j < TRENCH.high; j++) for (let i = 0; i < TRENCH.wide; i++, k += 2) {
    const hour = burntAt(TRENCH.x + (i + 0.5) * TRENCH.cell, TRENCH.y + (j + 0.5) * TRENCH.cell);
    if (hour !== null) both[k] = T.DataUtils.toHalfFloat(hour);
  }
  const map = (trench.trenches.value = sheets(both, TRENCH.wide, TRENCH.high, T.HalfFloatType));
  map.magFilter = map.minFilter = T.LinearFilter;
  dug = { heights: reading(heights), days: reading(days) };
}
const reading = (list) => (list instanceof Uint16Array ? (k) => T.DataUtils.fromHalfFloat(list[k]) : (k) => list[k]);
// Where the numbers of a cell begin, in each layer.
const layersOf = (i, j) => Array.from({ length: TRENCH.layers }, (_, n) => 2 * ((n * TRENCH.high + j) * TRENCH.wide + i));
function cellsAt(x, y) {
  const i = Math.round((x - TRENCH.x) / TRENCH.cell - 0.5), j = Math.round((y - TRENCH.y) / TRENCH.cell - 0.5);
  return !dug || i < 0 || j < 0 || i >= TRENCH.wide || j >= TRENCH.high ? [] : layersOf(i, j);
}
// Whether old ground at a height is gone for a street or a yard below it.
export function trenched(x, y, z, deep = 5, year = dateAt(x, y, clearing.today.value)) {
  const day = year - TRENCH.first;
  return patched(x, y) && cellsAt(x, y).some((k) => dug.heights(k + 1) > 0 && day >= dug.days(k) && day < dug.days(k + 1) && z > dug.heights(k) - 0.15 && z < dug.heights(k) + deep);
}
// The year in which the old ground at a place is dug away, half a metre deep or more.
export function dugFrom(x, y, z) {
  return Math.min(...cellsAt(x, y).map((k) => (dug.heights(k + 1) > 0 && z > dug.heights(k) + 0.5 && z < dug.heights(k) + DEEP ? TRENCH.first + dug.days(k) : Infinity)));
}
// The first year in which a street is dug through a flat panel with four corners in the
// scene. The ditch below cuts a slit into it from that day.
export function trenchedFrom(corners) {
  if (!dug) return Infinity;
  const span = (k, sign) => {
    const v = [0, 3, 6, 9].map((i) => sign * corners[i + k]);
    return [Math.min(...v), Math.max(...v)];
  };
  const [west, east] = span(0, 1), [south, north] = span(2, -1), [low, high] = span(1, 1), cell = (v, o) => Math.floor((v - o) / TRENCH.cell);
  let first = Infinity;
  for (let j = Math.max(0, cell(south, TRENCH.y) - 1); j <= Math.min(TRENCH.high - 1, cell(north, TRENCH.y) + 1); j++)
    for (let i = Math.max(0, cell(west, TRENCH.x) - 1); i <= Math.min(TRENCH.wide - 1, cell(east, TRENCH.x) + 1); i++) for (const k of layersOf(i, j)) {
      if (dug.heights(k + 1) > -2 && dug.heights(k) + DEEP > low && dug.heights(k) - 5 < high) first = Math.min(first, TRENCH.first + dug.days(k));
    }
  return first;
}

export function lay(data) {
  bytes = data;
  const map = new T.DataTexture(data, FIELD.wide, FIELD.high, T.RGFormat);
  map.unpackAlignment = 1;
  map.needsUpdate = true;
  clearings(map);
  return map;
}
function clearings(map) {
  clearing.clearings.value = map;
}
export function lift() {
  bytes = dug = null;
  patches.value = [all, all];
  trench.trenches.value = nowhere;
  clearings(none);
}
// Years since the trees at a place were cut. Below zero they still stand.
export function felled(x, y, year = clearing.today.value, data = bytes) {
  const i = Math.floor((x - FIELD.x) / FIELD.cell), j = Math.floor((y - FIELD.y) / FIELD.cell);
  if (!data || i < 0 || j < 0 || i >= FIELD.wide || j >= FIELD.high) return -99;
  const code = data[2 * (j * FIELD.wide + i)];
  return code === 255 ? -99 : year - FIELD.first - code / FIELD.steps;
}
// The year in which the trees of a place were cut, or null.
export function clearedOn(x, y) {
  const years = felled(x, y, FIELD.first);
  return years === -99 ? null : FIELD.first - years;
}
// How long the stumps last, for horizon.js.
export const ROT = 7;

// The edge between the two grounds is ragged. Both ask the same, so that each place has one.
// By the spring of 1878 all of the older one is gone.
export const firstGLSL = `
uniform sampler2D firstDays;
bool firstGround(vec2 at){
 if(today>${OVER})return false;
 vec2 c=(at-vec2(${PLAN.x}.,${PLAN.y}.))/${PLAN.cell}.;
 ivec2 size=textureSize(firstDays,0),i=ivec2(floor(c));
 if(c.x<0.||c.y<0.||i.x>=size.x||i.y>=size.y)return false;
 vec2 here=texelFetch(firstDays,i,0).rg;
 if(here.y<.5)return false;
 // The years between the four points around it, of those that have a first ground.
 c+=.35*sin(at.yx*vec2(1.31,1.13)+2.*sin(at.xy*vec2(.71,.93)))-.5;
 vec2 f=fract(c),sum=vec2(0.);
 for(int k=0;k<4;k++){
  ivec2 o=ivec2(k&1,k>>1);
  vec2 there=texelFetch(firstDays,clamp(ivec2(floor(c))+o,ivec2(0),size-1),0).rg;
  if(there.y>.5)sum+=vec2(there.x,1.)*(o.x==1?f.x:1.-f.x)*(o.y==1?f.y:1.-f.y);
 }
 return today-1850.<(sum.y>.01?sum.x/sum.y:here.x);
}
`;
export const ditch = `
uniform highp sampler2DArray trenches;
uniform ivec2 patches;
uniform vec2 burning;
// Ground goes as far as it rises above the street, small plants to a metre, and of
// other things what a sidewalk would cover.
bool dugAway(vec3 at,float reach){
 vec2 st=(at.xy-vec2(${TRENCH.x}.,${TRENCH.y}.))/vec2(${TRENCH.wide * TRENCH.cell}.,${TRENCH.high * TRENCH.cell}.);
 if(st.x<=0.||st.y<=0.||st.x>=1.||st.y>=1.)return false;
 ivec2 square=ivec2(floor(at.xy/${PATCH.size}.))-ivec2(${PATCH.west},${PATCH.south});
 int bit=square.y*${PATCH.wide}+square.x;
 if(square.x>=0&&square.x<${PATCH.wide}&&(((bit<${HALF}?patches.x:patches.y)>>(bit%${HALF}))&1)==0)return false;
 float now=burning.x>0.&&textureLod(trenches,vec3(st,${2 * TRENCH.layers}.),0.).r<=burning.x?burning.y:today;
 for(int n=0;n<${TRENCH.layers};n++){
  vec2 street=textureLod(trenches,vec3(st,n),0.).rg;
  if(street.y<=.03||at.z<=street.x-.13||at.z>=street.x+reach)continue;
  // Heights pass smoothly from cell to cell, and years do not.
  vec2 days=texelFetch(trenches,ivec3(ivec2(st*vec2(${TRENCH.wide}.,${TRENCH.high}.)),n+${TRENCH.layers}),0).rg+${TRENCH.first}.;
  if(now>=days.x&&now<days.y)return true;
 }
 return false;
}
`;
// The same for the land around the surveyed town, which horizon.js and beacon.js draw, with the
// face that closes it at x = 155 and at y = -944, and the land north of y = 700. After cut and ditch.
export const levelled = `
bool levelled(vec3 p){return (p.x>154.9||p.x<-325.||p.z>943.9||p.z<-699.9)&&p.x<${TRENCH.x + TRENCH.wide * TRENCH.cell}.&&dugAway(vec3(p.x,-p.z,p.y),${DEEP}.);}
`;
export const cut = `
uniform sampler2D clearings;
uniform float today;
// Years since the forest here was cut, and since a street came.
vec2 since(vec2 at){
 vec2 st=(at-vec2(${FIELD.x}.,${FIELD.y}.))/vec2(${FIELD.wide * FIELD.cell}.,${FIELD.high * FIELD.cell}.);
 if(st.x<0.||st.y<0.||st.x>1.||st.y>1.)return vec2(-99.);
 vec2 code=textureLod(clearings,st,0.).rg*255.;
 vec2 years=today-${FIELD.first}.-code/${FIELD.steps}.;
 return mix(years,vec2(-99.),step(254.5,code));
}
`;

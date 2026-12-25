import * as T from "three";
// When the forest around the town was cut and where its later streets run, on cells
// of 10 m. All shaders of the land share it, as they do the headlamp. Until a later
// town is loaded nothing is cut, and the picture is that of 1878.
export const FIELD = { x: -2500, y: -5000, wide: 850, high: 1300, cell: 10, first: 1878, steps: 16 };
const none = new T.DataTexture(new Uint8Array([255, 255]), 1, 1, T.RGFormat);
none.needsUpdate = true;
export const clearing = { clearings: { value: none }, today: { value: 1878.33 } };
let bytes = null;

// Where a later street was cut into the ground of the surveyed town, or a yard into that
// of the town and the blocks up to Eleventh and down to Main Street, on cells of 2 m:
// its height and how far inside its edge a place is, then its first and last year.
export const TRENCH = { x: -497, y: -1105, wide: 450, high: 904, cell: 2, first: 1878 };
const nowhere = new T.DataTexture(new Float32Array([0, -9]), 1, 1, T.RGFormat, T.FloatType);
nowhere.needsUpdate = true;
export const trench = { trenches: { value: nowhere }, trenchDays: { value: nowhere } };
// How far the old land may rise above a street and still be gone. The cut of Yesler Avenue is 9 m deep.
export const DEEP = 12;
let dug = null;
export function dig(heights, days) {
  const half = (a) => Uint16Array.from(a, T.DataUtils.toHalfFloat);
  const map = (data, filter) => {
    const m = new T.DataTexture(half(data), TRENCH.wide, TRENCH.high, T.RGFormat, T.HalfFloatType);
    m.magFilter = m.minFilter = filter;
    m.needsUpdate = true;
    return m;
  };
  trench.trenches.value = map(heights, T.LinearFilter);
  trench.trenchDays.value = map(days, T.NearestFilter);
  dug = { heights, days };
}
// Whether old ground at a height is gone for a street below it.
export function trenched(x, y, z, deep = 5, year = clearing.today.value) {
  const i = Math.round((x - TRENCH.x) / TRENCH.cell - 0.5), j = Math.round((y - TRENCH.y) / TRENCH.cell - 0.5), k = 2 * (j * TRENCH.wide + i);
  if (!dug || i < 0 || j < 0 || i >= TRENCH.wide || j >= TRENCH.high) return false;
  const day = year - TRENCH.first;
  return dug.heights[k + 1] > 0 && day >= dug.days[k] && day < dug.days[k + 1] && z > dug.heights[k] - 0.15 && z < dug.heights[k] + deep;
}
// The year in which the old ground at a place is dug away, half a metre deep or more.
export function dugFrom(x, y, z) {
  const i = Math.round((x - TRENCH.x) / TRENCH.cell - 0.5), j = Math.round((y - TRENCH.y) / TRENCH.cell - 0.5), k = 2 * (j * TRENCH.wide + i);
  if (!dug || i < 0 || j < 0 || i >= TRENCH.wide || j >= TRENCH.high) return Infinity;
  return dug.heights[k + 1] > 0 && z > dug.heights[k] + 0.5 && z < dug.heights[k] + DEEP ? TRENCH.first + dug.days[k] : Infinity;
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
    for (let i = Math.max(0, cell(west, TRENCH.x) - 1); i <= Math.min(TRENCH.wide - 1, cell(east, TRENCH.x) + 1); i++) {
      const k = 2 * (j * TRENCH.wide + i);
      if (dug.heights[k + 1] > -2 && dug.heights[k] + DEEP > low && dug.heights[k] - 5 < high) first = Math.min(first, TRENCH.first + dug.days[k]);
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
  trench.trenches.value = trench.trenchDays.value = nowhere;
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

export const ditch = `
uniform sampler2D trenches,trenchDays;
// Ground goes as far as it rises above the street, small plants to a metre, and of
// other things what a sidewalk would cover.
bool dugAway(vec3 at,float reach){
 vec2 st=(at.xy-vec2(${TRENCH.x}.,${TRENCH.y}.))/vec2(${TRENCH.wide * TRENCH.cell}.,${TRENCH.high * TRENCH.cell}.);
 if(st.x<=0.||st.y<=0.||st.x>=1.||st.y>=1.)return false;
 vec2 street=textureLod(trenches,st,0.).rg,days=textureLod(trenchDays,st,0.).rg+${TRENCH.first}.;
 return street.y>.03&&today>=days.x&&today<days.y&&at.z>street.x-.13&&at.z<street.x+reach;
}
`;
// The same for the land around the surveyed town, which horizon.js and beacon.js draw, with the
// face that closes it at x = 155 and at y = -944. After cut and ditch.
export const levelled = `
bool levelled(vec3 p){return (p.x>154.9||p.x<-325.||p.z>943.9)&&p.x<${TRENCH.x + TRENCH.wide * TRENCH.cell}.&&dugAway(vec3(p.x,-p.z,p.y),${DEEP}.);}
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

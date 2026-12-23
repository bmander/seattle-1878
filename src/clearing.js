import * as T from "three";
// When the forest around the town was cut and where its later streets run, on cells
// of 10 m. All shaders of the land share it, as they do the headlamp. Until a later
// town is loaded nothing is cut, and the picture is that of 1878.
export const FIELD = { x: -2500, y: -5000, wide: 850, high: 1300, cell: 10, first: 1878, steps: 16 };
const none = new T.DataTexture(new Uint8Array([255, 255]), 1, 1, T.RGFormat);
none.needsUpdate = true;
export const clearing = { clearings: { value: none }, today: { value: 1878.33 } };
let bytes = null;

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
  bytes = null;
  clearings(none);
}
// Years since the trees at a place were cut. Below zero they still stand.
export function felled(x, y, year = clearing.today.value, data = bytes) {
  const i = Math.floor((x - FIELD.x) / FIELD.cell), j = Math.floor((y - FIELD.y) / FIELD.cell);
  if (!data || i < 0 || j < 0 || i >= FIELD.wide || j >= FIELD.high) return -99;
  const code = data[2 * (j * FIELD.wide + i)];
  return code === 255 ? -99 : year - FIELD.first - code / FIELD.steps;
}
// Trees that leave a stump, for the first years.
export const stump = (x, y) => Math.abs(x * 5.13 + y * 2.71) % 1 < 0.42;
export const ROT = 7;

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

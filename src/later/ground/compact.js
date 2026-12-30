// The faces of a square as the page keeps them and the graphics card draws them: whole numbers of
// 16 bits for places, days and the index, where the crew works with metres and years.
const EPOCH = 1850, END = 65535, STEPS = 128; // Steps in a metre, FINE in ready.js.

// The days of a year count in thousandths from EPOCH. A date of the shader has 32 bits and lies
// up to 0.06 of these beside its place, so a little is added before it is cut. The shader does the same.
export const dayOf = (year) => Math.floor((year - EPOCH) * 1000 + 0.07);
export const dayGLSL = `float dayOf(float year){return floor((year-${EPOCH}.)*1000.+.07);}`;
const span = (year) => Math.max(0, Math.min(END, Math.round((year - EPOCH) * 1000)));

// `spot` has the corners in the axes of the scene, as from + step * number, in rows of `size`. The
// squares of the build lie on this lattice, so they lose nothing. What the crew has made by itself
// goes to where its file would have it. A square too wide for 16 bits keeps its metres.
export function compact(faces) {
  const { count, lists: [spot, way, look, days], index } = faces, from = [Infinity, Infinity, Infinity], to = [-Infinity, -Infinity, -Infinity];
  const put = [(i) => Math.round(spot[3 * i] * STEPS), (i) => Math.round(spot[3 * i + 2] * STEPS), (i) => -Math.round(spot[3 * i + 1] * STEPS)];
  for (let k = 0; k < 3; k++) for (let i = 0; i < count; i++) {
    const v = put[k](i);
    if (v < from[k]) from[k] = v;
    if (v > to[k]) to[k] = v;
  }
  const rest = [way, look, Uint16Array.from(days, span)], links = count > 65536 ? index : Uint16Array.from(index);
  if (from.some((v, k) => to[k] - v > 65535)) {
    const list = new Float32Array(3 * count);
    for (let i = 0; i < 3 * count; i += 3) (list[i] = spot[i]), (list[i + 1] = spot[i + 2]), (list[i + 2] = -spot[i + 1]);
    return { ...faces, lists: [list, ...rest], index: links, size: 3, from: [0, 0, 0], step: 1 };
  }
  // Four numbers in a row, for a graphics card reads from every fourth byte.
  const list = new Uint16Array(4 * count);
  for (let k = 0; k < 3; k++) for (let i = 0; i < count; i++) list[4 * i + k] = put[k](i) - from[k];
  return { ...faces, lists: [list, ...rest], index: links, size: 4, from: from.map((v) => v / STEPS), step: 1 / STEPS };
}

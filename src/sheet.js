// The sheet of Glover's print as the picture of a camera: which part of it is on
// the screen, and how far the model has to bend to meet it. See overlook.py.
import * as T from "three";
import print from "../public/overlook/camera.json" with { type: "json" };
import { grain } from "./noise.js";

export { print };
const { clamp, lerp } = T.MathUtils;

// When the print gives way at a point of the sheet, as a share of the sweep. It goes
// from the waterfront outward, along the torn edge of a noise. Shared by the print
// on top and the model below.
export const front = grain + `
float front(vec2 s){
 float d=length((s-vec2(.69,.6))*vec2(1.,1.15))/.86;
 float n=noise(s*7.)*.55+noise(s*23.)*.3+noise(s*90.)*.15;
 return .62*clamp(.74*d+.34*(n-.25),0.,1.);
}
`;

// The bend at a point of the sheet, from the grid of overlook.py.
export function bendAt([x, y]) {
  const { columns, rows, bend } = print;
  const a = clamp(x, 0, 1) * (columns - 1), b = clamp(y, 0, 1) * (rows - 1);
  const i = Math.min(columns - 2, Math.floor(a)), j = Math.min(rows - 2, Math.floor(b));
  return [0, 1].map((k) => {
    const v = (c, r) => bend[2 * (r * columns + c) + k];
    return lerp(lerp(v(i, j), v(i + 1, j), a - i), lerp(v(i, j + 1), v(i + 1, j + 1), a - i), b - j);
  });
}

// A texture of the bend for the last pass of the renderer.
export function bendMap() {
  const { columns, rows, bend } = print;
  const data = new Float32Array(4 * columns * rows);
  for (let i = 0; i < columns * rows; i++) data.set([bend[2 * i], bend[2 * i + 1], 0, 1], 4 * i);
  const half = Uint16Array.from(data, T.DataUtils.toHalfFloat);
  const map = new T.DataTexture(half, columns, rows, T.RGBAFormat, T.HalfFloatType);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// The part of the sheet on a screen of this size: left, top, width and height,
// as fractions of the sheet. It fills the screen like a cover picture. The rule for
// #sheet in style.css does the same sum for the still picture.
export function sheetFrame(w, h) {
  const { left, right, top, bottom, x, y } = print.sheet, screen = w / h / print.aspect;
  const wide = Math.min(right - left, (bottom - top) * screen), high = wide / screen;
  return [
    clamp(x - wide / 2, left, right - wide),
    clamp(y - high / 2, top, bottom - high),
    wide, high,
  ];
}

// The camera for that part of the sheet. The model is drawn wider than the
// screen by a margin, so that the bend finds something past its edges.
export function sheetCamera(w, h) {
  const [left, top, wide, high] = sheetFrame(w, h);
  let past = .01;
  for (let i = 0; i <= 24; i++)
    for (const at of [[left, top + (high * i) / 24], [left + wide, top + (high * i) / 24],
      [left + (wide * i) / 24, top], [left + (wide * i) / 24, top + high]]) {
      const [x, y] = bendAt(at);
      past = Math.max(past, Math.abs(x) / wide, Math.abs(y) / high);
    }
  const margin = 1 + 2 * past;
  return {
    ...print,
    margin,
    frame: [left, top, wide, high],
    crop: { left: left - wide * (margin - 1) / 2, top: top - high * (margin - 1) / 2, scale: 1 / (wide * margin) },
    box: { x: 0, y: 0, width: w, screenW: w, screenH: h },
  };
}

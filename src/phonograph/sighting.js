// The telescope in the tower of the Stetson and Post Block: how it stands, where it can look and
// how much it enlarges. See stargazing.js for what one does with it.
//
// It is a day telescope of the time, with a tube of 86 cm and an object glass of about 6 cm, or
// two and a quarter inches. Such a glass shows things upright. Its eyepiece is a pancratic one,
// whose tube one draws out for more power. Between 20 and 40 times is what makers gave for this size.
import { clamp, wrap } from "../maths.js";
import { angle, FLOOR, inside, levels, outside, telescope, tower, windows } from "./towerPlan.js";
const { PI, cos, round, sin } = Math;

export const LEAST = 20, MOST = 40;
// The pivot of the tube on its stand, in the measures of the house, and the way out of the window.
export const pivot = [(telescope[0] + telescope[1]) / 2 - 0.09, (telescope[2] + telescope[3]) / 2, levels.attic + 1.3];
export const out = angle - PI / 2;
// How far it turns to either side, down and up before the frame of the window is in its way, in radians.
export const SIDE = 0.75, LOW = -0.4, HIGH = 0.95;
// Where one stands, with the eyepiece before one, and where the glass looks from: outside of the
// window, so that neither the frame nor the panes are in its way.
export const place = { at: [pivot[0], pivot[1] + 0.7, levels.attic], look: [-PI / 2, 0], near: 1.1 };
const before = outside(windows.tower[1].x, tower.mid[1] - tower.q - 0.45);
export const eye = [before[0], FLOOR + pivot[2] + 0.05, -before[1]];

// The nearest way that it can look.
export const held = (yaw, pitch) => [out + clamp(wrap(yaw - out), -SIDE, SIDE), clamp(pitch, LOW, HIGH)];
// The way it points until somebody turns it: over the anchorage to the far shore.
export const REST = { yaw: out + 0.07, pitch: -0.02 };
// Where the bare eye is when it sights along the tube: so far behind the pivot and above the
// middle of the tube. The bead stands on its far end, as high as the eye.
export const BACK = 0.56, ABOVE = 0.075;
// The place of the pivot, in the axes of the house as three.js has them, for an eye that looks so.
const [ex, ey] = inside(...before);
export function beneath(yaw, pitch) {
  const a = yaw - out, c = cos(pitch), s = sin(pitch), ahead = [sin(a) * c, s, cos(a) * c], up = [-sin(a) * s, c, -cos(a) * s];
  return [ex, eye[1] - FLOOR, -ey].map((v, i) => v + ahead[i] * BACK - up[i] * ABOVE);
}

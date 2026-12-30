// The telescope in the tower of the Stetson and Post Block: how it stands, where it can look and
// how much it enlarges. See stargazing.js for what one does with it.
//
// It is a day telescope of the time, with a tube of 86 cm and an object glass of about 6 cm, or
// two and a quarter inches. Such a glass shows things upright. Its eyepiece is a pancratic one,
// whose tube one draws out for more power. Between 20 and 40 times is what makers gave for this size.
import { clamp, wrap } from "../maths.js";
import { angle, FLOOR, levels, outside, telescope, tower } from "./towerPlan.js";
const { PI, cos, sin } = Math;

export const LEAST = 20, MOST = 40;
// The pivot of the tube on its stand, in the measures of the house, and the way out of the window.
// It is so high that both the glass and the eye above the tube look out under the middle rail.
export const pivot = [(telescope[0] + telescope[1]) / 2 - 0.09, (telescope[2] + telescope[3]) / 2, levels.attic + 1.2];
export const out = angle - PI / 2;
// How far it turns to either side, down and up, in radians. That reaches the other window of the
// tower, and into the wall on the way there. The tube stays clear of the wall itself.
export const SIDE = 1.1, LOW = -0.7, HIGH = 1;
// Where one stands, with the eyepiece before one.
export const place = { at: [pivot[0], pivot[1] + 0.7, levels.attic], look: [-PI / 2, 0], near: 1.1 };

// The nearest way that it can look.
export const held = (yaw, pitch) => [out + clamp(wrap(yaw - out), -SIDE, SIDE), clamp(pitch, LOW, HIGH)];
// The way it points until somebody turns it: beside the bar of the window, over the anchorage to the far shore.
export const REST = { yaw: out + 0.07, pitch: -0.02 };
// The object glass: its distance from the pivot, just before the end of the tube, and its radius.
export const REACH = 0.43, LENS = 0.03;
// Where the bare eye is when it sights along the tube: so far behind the pivot and above the
// middle of the tube. The bead stands on its far end, as high as the eye.
export const BACK = 0.56, ABOVE = 0.075;
// A place so far along the tube and so far above its middle, in the axes of the scene.
const [px, py] = outside(pivot[0], pivot[1]);
export function along(yaw, pitch, far, high = 0) {
  const c = cos(pitch), s = sin(pitch), on = far * c - high * s;
  return [px + on * cos(yaw), FLOOR + pivot[2] + far * s + high * c, -(py + on * sin(yaw))];
}
// Metres from the pivot along the tube to a plane so far before the wall of the window, or behind it.
export const toWall = (yaw, pitch, more = 0) => (pivot[1] - (tower.mid[1] - tower.q) + more) / (cos(yaw - out) * cos(pitch));

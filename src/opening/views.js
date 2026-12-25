// Where the camera of the opening stands: over the village of 1851, over the whole town, and
// on the way down into the street. Coordinates are those of the map, with the height last.
import { clamp } from "../maths.js";

const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
export const unit = (a) => a.map((v) => v / Math.hypot(...a));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// A camera in a place: its axes to the right, up and ahead, and half the height that it sees
// at a distance of one. Pitch is up from the horizon, and the field of view upright, in degrees.
export function facing(cam, yaw, pitch, field) {
  const ahead = [Math.cos(yaw) * Math.cos(pitch), Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch)], right = [Math.sin(yaw), -Math.cos(yaw), 0];
  return { cam, axes: [right, cross(right, ahead), ahead], tall: Math.tan((field * Math.PI) / 360) };
}
const over = (at, yaw, pitch, far, field) => {
  const view = facing(at, yaw, pitch, field);
  return { ...view, cam: at.map((v, i) => v - view.axes[2][i] * far) };
};
const FIRST = over([-300, -600, -46], 0.62, -0.23, 800, 30), WHOLE = over([-60, -300, -40], 0.62, -0.33, 2750, 34);

// Between two of them. The eye turns with its place.
function between(a, b, t) {
  const axis = (k) => a.axes[k].map((v, i) => mix(v, b.axes[k][i], t)), ahead = unit(axis(2)), right = unit(cross(ahead, axis(1)));
  return { cam: a.cam.map((v, i) => mix(v, b.cam[i], t)), axes: [right, cross(right, ahead), ahead], tall: Math.exp(mix(Math.log(a.tall), Math.log(b.tall), t)) };
}
// The sides of the picture at a distance of one: left, right, bottom, top. up moves the
// picture in halves of the screen.
function onto({ cam, axes, tall }, w, h, up, wider) {
  const y = tall * wider, x = (y * w) / h;
  return { cam, axes, edges: [-x, x, -y * (1 + up), y * (1 - up)] };
}
// A narrow screen shows more sky and bay, with the town above the line of the years.
const LIFT = 0.18, WIDE = 1.35, UP = (w, h) => (w < h ? LIFT : 0), WIDER = (w, h) => (w < h ? WIDE : 1);

// 0 is close on the wharves, 1 the whole town.
export const above = (w, h, grown) => onto(between(FIRST, WHOLE, ease(clamp(grown))), w, h, UP(w, h), WIDER(w, h));

// The first of these pictures for every screen in one, which poster.mjs draws. Screens only
// differ in how much they show around the same middle. Its sides are in halves of the height
// that a wide screen sees, and style.css lays it under the canvas by them.
export const POSTER = { side: 2.35, up: WIDE * (1 - LIFT), down: WIDE * (1 + LIFT) };
export const poster = () => ({ ...FIRST, edges: [-POSTER.side, POSTER.side, -POSTER.down, POSTER.up].map((v) => v * FIRST.tall) });

// From there down to a view in a street, as t goes from 0 to 1: first to a point above it,
// then straight down, where no block is in the way.
export function down(w, h, street, t) {
  const e = ease(clamp(t)), along = ease(clamp(e / 0.74)), { cam } = street;
  const view = between(WHOLE, street, ease(clamp((e - 0.3) / 0.7)));
  view.cam = [mix(WHOLE.cam[0], cam[0], along), mix(WHOLE.cam[1], cam[1], along), cam[2] + (WHOLE.cam[2] - cam[2]) * (1 - e) ** 2.1];
  return onto(view, w, h, mix(UP(w, h), 0, e), mix(WIDER(w, h), 1, e));
}

// The matrix for the graphics card, by columns.
export function matrix({ cam, axes: [right, up, ahead], edges: [l, r, b, t] }) {
  // Low down the near side of the picture has to come closer.
  const near = clamp((cam[2] + 40) * 0.25, 0.8, 60), far = 60000, m = new Float32Array(16);
  const a = 2 / (r - l), c = 2 / (t - b), e = (far + near) / (far - near);
  const rows = [
    right.map((v, i) => a * v - ((r + l) / (r - l)) * ahead[i]),
    up.map((v, i) => c * v - ((t + b) / (t - b)) * ahead[i]),
    ahead.map((v) => e * v),
    ahead,
  ];
  rows.forEach((row, i) => {
    for (let k = 0; k < 3; k++) m[4 * k + i] = row[k];
    m[12 + i] = -dot(row, cam) - (i === 2 ? (2 * far * near) / (far - near) : 0);
  });
  return m;
}

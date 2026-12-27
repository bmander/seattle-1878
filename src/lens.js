// The lens of the walk, how it turns, and the keys that move one. The entry has a part of it in the
// page itself, so nothing is imported here.
export const MOVES = new Set(["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "s", "a", "d", "shift"]);

// Unzoomed vertical field of view in degrees. It is the same everywhere in town.
export const walkFov = (aspect) => Math.min(101, Math.max(57, (360 / Math.PI) * Math.atan(0.55 / aspect)));

// An eye of 20/20 tells apart two points one minute of arc from each other. This is the zoom at which
// a pixel in the middle of the picture at rest covers as much, so that the picture shows what such an
// eye would see from the same place. It goes by the pixels of the picture and not by the size of the
// screen: some 4.6 in a wide window on a desk and 7.6 on a phone that stands upright.
const MINUTE = Math.PI / 10800;
export function acuity(w, h, dots) {
  const [, high] = pictureSize(w, h, dots);
  return (2 * Math.tan((walkFov(w / h) * Math.PI) / 360)) / high / MINUTE;
}
// How close one may zoom in such a window. Even a tiny one ends somewhere.
export const closest = (w, h, dots) => Math.max(5, Math.min(10, acuity(w, h, dots)));
export const zoomed = (zoom, most) => Math.abs(zoom - 1) < 1e-6 ? 1 : Math.max(0.65, Math.min(most, zoom));
// What a wheel over a picture so many pixels high makes of a zoom. Browsers report mouse wheels
// and trackpads in lines, pages or pixels.
export const wheeled = (zoom, { deltaMode, deltaY }, high) => zoom * Math.exp(-0.0016 * deltaY * (deltaMode === 1 ? 32 : deltaMode === 2 ? high : 1));
// A step of the way to the zoom that is wanted. It eases in log focal length, so that a notch of
// the wheel has the same relative effect at any magnification.
export function easedZoom(zoom, target, dt) {
  const gap = Math.log(target / zoom);
  return Math.abs(gap) < 0.001 || dt > 0.12 ? target : zoom * Math.exp(gap * (1 - Math.exp(-dt * 21)));
}

// Yaw and pitch after a drag by so many pixels.
export function dragged({ yaw, pitch, zoom }, dx, dy, high) {
  const k = 1.68 / (Math.max(385, high) * zoom);
  return [yaw + dx * k, Math.max(-1.3, Math.min(1.32, pitch + dy * k))];
}
// Radians a second with an arrow key.
export const TURN = 1.7;

// The size of the picture at rest, for a window of w by h.
export function pictureSize(w, h, dots) {
  const scale = Math.min(dots, 1460 / w, 1080 / h, Math.sqrt(1350000 / (w * h)));
  return [w, h].map((v) => Math.max(1, Math.round(v * scale)));
}

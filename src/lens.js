// The lens of the walk, how it turns, and the keys that move one. The entry has a part of it in the
// page itself, so nothing is imported here.
export const MOVES = new Set(["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "s", "a", "d", "shift"]);

// Unzoomed vertical field of view in degrees. It is the same everywhere in town.
export const walkFov = (aspect) => Math.min(101, Math.max(57, (360 / Math.PI) * Math.atan(0.55 / aspect)));

export const zoomed = (zoom) => Math.abs(zoom - 1) < 1e-6 ? 1 : Math.max(0.65, Math.min(5, zoom));
// What a wheel over a picture so many pixels high makes of a zoom. Browsers report mouse wheels
// and trackpads in lines, pages or pixels.
export const wheeled = (zoom, { deltaMode, deltaY }, high) => zoom * Math.exp(-0.0016 * deltaY * (deltaMode === 1 ? 32 : deltaMode === 2 ? high : 1));
// A step of the way to the zoom that is wanted. It eases in log focal length, so that a notch of
// the wheel has the same relative effect at any magnification.
export function easedZoom(zoom, target, dt) {
  const gap = Math.log(target / zoom);
  return Math.abs(gap) < 0.001 || dt > 0.12 ? target : zoom * Math.exp(gap * (1 - Math.exp(-dt * 21)));
}

// How much larger a pose shows things than the bare eye does. glass is a telescope that it looks through.
export const enlarged = ({ zoom = 1, glass }) => zoom * (glass?.power ?? 1);
// Yaw and pitch after a drag by so many pixels.
export function dragged(pose, dx, dy, high) {
  const { yaw, pitch } = pose, k = 1.68 / (Math.max(385, high) * enlarged(pose));
  return [yaw + dx * k, Math.max(-1.3, Math.min(1.32, pitch + dy * k))];
}
// Radians a second with an arrow key.
export const TURN = 1.7;

// The size of the picture at rest, for a window of w by h.
export function pictureSize(w, h, dots) {
  const scale = Math.min(dots, 1460 / w, 1080 / h, Math.sqrt(1350000 / (w * h)));
  return [w, h].map((v) => Math.max(1, Math.round(v * scale)));
}

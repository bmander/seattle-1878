// The light and the colours that the film of the walk gives to a colour of 0 to 255, as `finish` in
// shaders.js has them. Its noise is new in every picture, and its dark corners go by the screen:
// #entry::after has those.
export function filmed(color) {
  const col = [0.59, 0.47, 0.35].map((from, k) => color[k] / 255 + 0.22 * Math.max(color[k] / 255 - from, 0));
  const y = 0.299 * col[0] + 0.587 * col[1] + 0.114 * col[2], t = Math.min(1, Math.max(0, (y - 0.02) / 0.2)), dark = 0.024 * (1 - t * t * (3 - 2 * t));
  return [-0.006, -0.004, 0.009].map((more, k) => 255 * Math.min(1, Math.max(0, y + 0.94 * (col[k] - y) + more - dark)));
}

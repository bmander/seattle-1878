// The picture around the threshold: the six faces of a cube that looks the way one begins. What
// picture.mjs takes and view.js draws has to agree on this.

// Each face with its way ahead and up, as [right, up, ahead] of the first look without its pitch,
// the side of its picture in pixels, and how closely WebP keeps it. The first comes ahead of all.
export const FACES = [
  { name: "front", ahead: [0, 0, 1], up: [0, 1, 0], size: 1536, quality: 0.86 },
  { name: "right", ahead: [1, 0, 0], up: [0, 1, 0], size: 1280, quality: 0.82 },
  { name: "left", ahead: [-1, 0, 0], up: [0, 1, 0], size: 1280, quality: 0.82 },
  { name: "down", ahead: [0, -1, 0], up: [0, 0, 1], size: 768, quality: 0.76 },
  { name: "back", ahead: [0, 0, -1], up: [0, 1, 0], size: 1152, quality: 0.8 },
  { name: "up", ahead: [0, 1, 0], up: [0, 0, -1], size: 768, quality: 0.85 },
];
// A face reaches a little over its edges, so that none shows as a seam. Half its side at a
// distance of one.
export const REACH = 1.012;
// The faces once more within the page, in a row, this many pixels each. They fill in for those
// that are still on their way.
export const SMALL = 48;

// The first picture of all lies within the page. It looks where one begins, pitch and all, and
// holds what any screen shows of that. Half its sides at a distance of one.
export const POSTER = { wide: 1.95, high: 1.215 };

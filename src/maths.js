// Small sums that the engines, their sounds and their steam all need.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// From 0 at a to 1 at b, without a jolt at either end.
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// Between two lists of numbers, a share t of the way.
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// An angle between minus and plus half a turn.
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// A number from 0 to 1 that looks like chance and is always the same for a and b.
export const chance = (a, b = 0) => { const x = Math.sin(a * 91.3 + b * 47.77) * 43758.5453; return x - Math.floor(x); };
// A distance in words.
export const metres = (far) => far < 30 ? Math.round(far) + " m" : far < 1000 ? 5 * Math.round(far / 5) + " m" : (far / 1000).toFixed(1) + " km";

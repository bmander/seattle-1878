// Small sums that the engines, their sounds and their steam all need.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// An angle between minus and plus half a turn.
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// A number from 0 to 1 that looks like chance and is always the same for a and b.
export const chance = (a, b = 0) => { const x = Math.sin(a * 91.3 + b * 47.77) * 43758.5453; return x - Math.floor(x); };

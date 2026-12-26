// What bake.mjs and town.js have to agree on. Nothing else, for the opening loads first.
import { SUMMER as FIRST, MAPPED } from "../years.js";

// The dates of the opening are ticks, from 1 for 1851 to 254 for the middle of 1893. As a
// byte, 0 is before all of them and 255 after.
export const TICKS = 253;
export const tick = (year) => ((year - FIRST) / (MAPPED - FIRST)) * TICKS + 1;

// Heights of the ground: squares of 20 m about the town, of 60 m beyond.
export const NEAR = { x: -1000, y: -1900, d: 20, nx: 126, ny: 211 };
export const FAR = { x: -1200, y: -4200, d: 60, nx: 111, ny: 171 };
// When the forest was cleared.
export const FELLED = { x: -1200, y: -4000, d: 40, nx: 135, ny: 215 };
// The bed of the bay. No height lies below it.
export const LOW = -63;

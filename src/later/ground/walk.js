// The walk's terrain with the later ground on it, at the date that now() tells.
import { felled } from "../../clearing.js";
import { SEA } from "./base.js";

// How far from a later street or in cleared land one may go beyond the reach of 1878.
export function walk(town, plan, ground, now) {
  // One step asks for the same place several times.
  let last = null;
  function on(x, y) {
    const year = now();
    if (last && last.x === x && last.y === y && last.year === year) return last.found;
    let found = plan.top(x, y, year);
    if (found && !(found.z > SEA)) found = null;
    // Track well above the ground is a bridge that one passes under.
    last = { x, y, year, found };
    return found;
  }
  function height(x, y) {
    const found = on(x, y);
    return found ? found.z : town.height(x, y);
  }
  const free = (x, y) => !town.built?.(x, y) && !town.vehicles?.(x, y);
  function valid(x, y) {
    if (on(x, y)) return free(x, y);
    if (town.valid(x, y)) return true;
    // Land that the town of 1878 had not reached.
    if (!town.outland?.beyond(x, y) || town.outland.within(x, y) || !(felled(x, y, now()) >= 0)) return false;
    const z = town.height(x, y);
    return z !== null && z > SEA + 0.13 && !town.outland.wet(x, y) && free(x, y);
  }
  function clear(x, y, X, Y) {
    let h = height(x, y);
    const n = Math.max(1, Math.ceil(Math.hypot(X - x, Y - y) / 0.2));
    for (let i = 1; i <= n; i++) {
      const a = x + ((X - x) * i) / n, b = y + ((Y - y) * i) / n, k = height(a, b);
      if (!valid(a, b) || k === null || !Number.isFinite(k) || Math.abs(h - k) > 0.38) return false;
      h = k;
    }
    return true;
  }
  return { ...town, height, valid, clear, surface: on };
}

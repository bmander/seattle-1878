// The walk's terrain with the later ground on it, at the date that now(x, y) tells for a place. Where that ground
// is still to come, as lies(x, y) says, one walks on the old one.
import { felled } from "../../clearing.js";
import { SEA } from "./base.js";
import { stilted } from "./plan.js";

export function walk(town, plan, ground, now, lies = () => true) {
  // One step asks for the same place several times.
  let last = null;
  function on(x, y) {
    const year = now(x, y);
    if (!lies(x, y)) return null;
    if (last && last.x === x && last.y === y && last.year === year) return last.found;
    let found = plan.top(x, y, year);
    if (found && !(found.z > SEA)) found = null;
    // Where a wharf on piles runs in under a bank one walks on the bank, for that is what one sees.
    if (found?.zone.kind === "deck" && found.zone.record.piles && !found.zone.record.stairs) {
      const z = plan.earth(x, y, year);
      if (z !== null && z > found.z) found = { zone: found.zone, z };
    }
    // The coal wharf at Pike stood for two years after the hill below it was first drawn anew.
    if (found && (town.coalTrack?.(x, y) ?? -Infinity) > found.z) found = null;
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
    if (!town.outland?.beyond(x, y) || town.outland.within(x, y) || !(felled(x, y, now(x, y)) >= 0)) return false;
    const z = town.height(x, y);
    return z !== null && z > SEA + 0.13 && !town.outland.wet(x, y) && free(x, y);
  }
  const bay = (x, y) => !on(x, y) && !!town.bay?.(x, y);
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
  // What the date has made of a place: "street" where the earth was graded for one, "held" where
  // something stands on posts or a wall holds a yard, and null for open ground.
  function made(x, y) {
    const zone = on(x, y)?.zone;
    if (!zone || (zone.kind === "yard" && !zone.record.walled && zone.record.bank !== 0)) return null;
    return ["road", "walk", "cross", "bank"].includes(zone.kind) && !stilted(zone, x, y) ? "street" : "held";
  }
  return { ...town, height, valid, bay, clear, surface: on, made };
}

// Where one stands after the date has changed: here, or on the nearest ground when a
// wharf has gone from under the feet or a house has come up around them.
export function footing(terrain, x, y, far = 600) {
  const good = (a, b) => terrain.valid(a, b) && Number.isFinite(terrain.height(a, b));
  if (good(x, y)) return [x, y];
  for (let r = 1; r < far; r *= 1.12)
    for (let i = 0, n = Math.max(12, Math.min(72, Math.ceil(r * 3))); i < n; i++) {
      const t = (2 * Math.PI * i) / n, a = x + r * Math.cos(t), b = y + r * Math.sin(t);
      if (good(a, b) && good(a + 0.4, b) && good(a - 0.4, b) && good(a, b + 0.4) && good(a, b - 0.4)) return [a, b];
    }
  return null;
}

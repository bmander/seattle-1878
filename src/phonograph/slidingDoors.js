// A matched pair of pocket doors per house. At full travel the pulls
// remain exposed on both sides. Distances are local metres, z from floor.
import { offsets, offsetAt, rooms, sliding } from "./residencePlan.js";

export const centre = (sliding[0] + sliding[1]) / 2;
export const travel = (sliding[1] - sliding[0]) / 2 - 0.23;
export const track = (rooms.front[3] + rooms.back[2]) / 2;

// The walking grid is cached, so test the changing aperture separately.
export function slidingDoors() {
  const pairs = offsets.map((offset) => ({
    offset,
    fraction: 1,
    target: 1,
    leaves: [],
    gap: { value: travel },
  }));
  function blocks(x, y, z, margin) {
    if (z > 2.64 || z < -0.3 || Math.abs(y - track) > margin + 0.055) return false;
    const offset = offsetAt(x),
      d = Math.abs(x - offset - centre);
    return d < (sliding[1] - sliding[0]) / 2 + margin && d + margin > pairs[offsets.indexOf(offset)].gap.value;
  }
  function bind(mesh, index) {
    mesh.userData.house = index;
    mesh.position.x = mesh.userData.slide * pairs[index].gap.value;
    pairs[index].leaves.push(mesh);
  }
  function toggle(mesh) {
    const pair = pairs[mesh?.userData?.house];
    if (!pair || !pair.leaves.includes(mesh)) return false;
    pair.target = 1 - pair.target;
    return true;
  }
  function step(dt, x, y, z, instant = false) {
    let moved = false;
    for (const pair of pairs) {
      if (pair.target === pair.fraction) continue;
      // If somebody steps through while it is closing, draw it back.
      if (!pair.target && z < 2.7 && z > -0.4 && Math.abs(y - track) < 0.25 && Math.abs(x - pair.offset - centre) < travel + 0.18) {
        pair.target = 1;
      }
      const d = instant ? 1 : dt / 0.72;
      const t = (pair.fraction = pair.target ? Math.min(1, pair.fraction + d) : Math.max(0, pair.fraction - d));
      pair.gap.value = travel * t * t * (3 - 2 * t);
      for (const leaf of pair.leaves) {
        leaf.position.x = leaf.userData.slide * pair.gap.value;
        leaf.updateMatrixWorld();
      }
      moved = true;
    }
    return moved;
  }
  return { pairs, blocks, bind, toggle, step };
}

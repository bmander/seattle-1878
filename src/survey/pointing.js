// What one points at in a photograph. The build has drawn the town through every camera, see
// pixels() in sightings.mjs, and kept the building and the distance of each pixel.
import { gunzipSync } from "fflate";

// Distances from 1 m to 20 km in 254 steps, each 4 % above the last. 0 is the sky.
const FAR = Math.log(20000) / 254;
export const farByte = (metres) => metres > 0 ? 1 + Math.round(Math.max(0, Math.min(254, Math.log(Math.max(1, metres)) / FAR))) : 0;
const metresOf = (byte) => byte ? Math.exp((byte - 1) * FAR) : 0;

export function unpackPixels(data) {
  const start = data.indexOf(10) + 1, { wide, high, names } = JSON.parse(new TextDecoder().decode(data.subarray(0, start))), n = wide * high;
  if (data.length !== start + 3 * n) throw Error("Truncated pixels");
  const low = data.subarray(start, start + n), over = data.subarray(start + n, start + 2 * n), far = data.subarray(start + 2 * n);
  const number = (k) => low[k] | (over[k] << 8);
  return {
    wide, high, names,
    // The building at a place on the scan, in shares of its width and height. A little beside
    // a small roof still means the roof, within `reach` pixels.
    at(u, v, reach = 0) {
      if (!(u >= 0 && v >= 0 && u < 1 && v < 1)) return null;
      const x = Math.floor(u * wide), y = Math.floor(v * high);
      let k = y * wide + x, found = number(k);
      for (let r = 1; !found && r <= reach; r++) for (let i = 0; i < 16 && !found; i++) {
        const a = Math.round(x + r * Math.cos(i * Math.PI / 8)), b = Math.round(y + r * Math.sin(i * Math.PI / 8));
        if (a < 0 || b < 0 || a >= wide || b >= high || !number(b * wide + a)) continue;
        k = b * wide + a;
        found = number(k);
      }
      return { id: names[found - 1] ?? null, far: metresOf(far[k]) };
    },
    // The pixels of one building: which of a box they are, and where on the scan it lies.
    shape(id) {
      const n = names.indexOf(id) + 1;
      let [l, t, r, b] = [wide, high, -1, -1];
      if (n) for (let k = 0; k < wide * high; k++) if (number(k) === n) {
        const x = k % wide, y = Math.floor(k / wide);
        l = Math.min(l, x), t = Math.min(t, y), r = Math.max(r, x), b = Math.max(b, y);
      }
      if (r < 0) return null;
      const across = r - l + 1, down = b - t + 1, cells = new Uint8Array(across * down);
      for (let y = 0; y < down; y++) for (let x = 0; x < across; x++) cells[y * across + x] = number((t + y) * wide + l + x) === n;
      return { cells, left: l, top: t, across, down, wide, high, box: [l / wide, t / high, (r + 1) / wide, (b + 1) / high] };
    },
  };
}

// Where the line through a place on the scan ends after so many metres.
export function pointAt(photo, u, v, far) {
  const half = Math.tan((photo.fov * Math.PI) / 360), a = (2 * u - 1) * half, b = ((1 - 2 * v) * half) / photo.aspect, [right, up, ahead] = photo.axes;
  return photo.cam.map((c, i) => c + far * (ahead[i] + a * right[i] + b * up[i]));
}

const kept = new Map();
export function pixelsOf(letter) {
  if (!kept.has(letter)) {
    const load = fetch(`survey/seen/${letter}.gz`).then(async (reply) => {
      if (!reply.ok) throw Error(`survey/seen/${letter}.gz ${reply.status}`);
      const data = new Uint8Array(await reply.arrayBuffer());
      return unpackPixels(data[0] === 31 ? gunzipSync(data) : data);
    });
    // A failed download may work the next time. A few photographs stay at hand.
    load.catch(() => kept.delete(letter));
    kept.set(letter, load);
    if (kept.size > 6) kept.delete(kept.keys().next().value);
  }
  return kept.get(letter);
}

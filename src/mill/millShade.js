import * as T from "three";
import { lamps } from "./millPlan.js";
// The shadows of the mill. Everything that stands is counted into a grid of cells, the
// light of every lamp is carried through it from cell to cell, and what arrives is kept in
// a volume that all shaders of the mill read. So a bench darkens the floor below it, and
// a lamp behind a wheel throws a soft shadow, whatever the wheel is made of. It is worked
// out a little at a time while the visitor already looks about.
const { min, max, abs, hypot, ceil, floor, round, sqrt } = Math;
const FROM = [-0.6, -12.7, -1.9], CELL = [0.15, 0.15, 0.135], N = [424, 133, 54]; // along s, l and z
const [NX, NY, NZ] = N, ROW = NX, SLICE = NX * NY, ALL = SLICE * NZ;
const REACH = 90; // cells from a lamp, as far as its light is followed

export function shadeVolume() {
  const data = new Uint8Array(ALL * 2).fill(255), texture = new T.Data3DTexture(data, NX, NY, NZ);
  texture.format = T.RGFormat;
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}
export const shadeGlsl = `
uniform sampler3D shades;
uniform float shaded;
uniform vec3 carried; // middle of the carriage along s, and of the log on it: half its length, or nothing
// What is left of the light of the lamps and of the light from all around, near a face.
vec2 shade(vec3 p,vec3 d){
 vec3 a=vec3(p.x,-p.z,p.y)+vec3(d.x,-d.z,d.y)*.16;
 vec3 q=(a-vec3(${FROM.map((x) => x.toFixed(3))}))/vec3(${N.map((n, i) => (n * CELL[i]).toFixed(4))});
 vec3 far=abs(q-.5);
 vec2 got=mix(texture(shades,q).rg,vec2(1.),step(.5,max(far.x,max(far.y,far.z))));
 // The carriage moves, so it has a shadow of its own.
 float under=smoothstep(.75,.2,a.z)*step(-.05,a.z)*smoothstep(1.75,1.05,abs(a.y+.4));
 float along=abs(a.x-carried.x);
 got*=1.-under*vec2(.5,.4)*smoothstep(4.1,3.3,along);
 got*=1.-under*vec2(.35,.25)*smoothstep(1.2,.5,abs(a.y-.35))*smoothstep(carried.z+.4,carried.z-.3,abs(a.x-carried.y));
 return mix(vec2(1.),got,shaded);
}`;

// Works through the meshes and the lamps, and rests after every slice of time.
export function* castShade(group, texture, moves) {
  const thick = new Float32Array(ALL), inverse = group.matrixWorld.clone().invert(), place = new T.Matrix4(), one = new T.Matrix4();
  const e = new Float64Array(16), P = [new Float64Array(3), new Float64Array(3), new Float64Array(3)];
  const cell2 = CELL[0] * CELL[1];
  let work = 0;
  const meshes = [];
  group.traverseVisible((m) => {
    if (!m.isMesh || !m.geometry.attributes.position || !m.geometry.attributes.look) return;
    for (let up = m; up && up !== group; up = up.parent) if (moves.has(up.name)) return;
    meshes.push(m);
  });
  for (const m of meshes) {
    const { position, look } = m.geometry.attributes, index = m.geometry.index, count = index ? index.count : position.count, at = position.array, step = position.itemSize;
    for (let k = 0; k < (m.isInstancedMesh ? min(m.count, 400) : 1); k++) {
      place.multiplyMatrices(inverse, m.matrixWorld);
      if (m.isInstancedMesh) { m.getMatrixAt(k, one); place.multiply(one); }
      e.set(place.elements);
      for (let i = 0; i < count; i += 3) {
        for (let j = 0; j < 3; j++) {
          const v = (index ? index.array[i + j] : i + j) * step, x = at[v], y = at[v + 1], z = at[v + 2], p = P[j];
          // From the axes of three into cells.
          p[0] = (e[0] * x + e[4] * y + e[8] * z + e[12] - FROM[0]) / CELL[0];
          p[1] = (-(e[2] * x + e[6] * y + e[10] * z + e[14]) - FROM[1]) / CELL[1];
          p[2] = (e[1] * x + e[5] * y + e[9] * z + e[13] - FROM[2]) / CELL[2];
        }
        const [a, b, c] = P, u0 = b[0] - a[0], u1 = b[1] - a[1], u2 = b[2] - a[2], v0 = c[0] - a[0], v1 = c[1] - a[1], v2 = c[2] - a[2];
        const size = 0.5 * hypot(u1 * v2 - u2 * v1, u2 * v0 - u0 * v2, u0 * v1 - u1 * v0);
        if (!(size > 1e-7)) continue;
        // Points spread over the face, each with its share of it. A closed body turns half of
        // its skin to the light, and a quarter of that on the whole. Hence the factor.
        const n = min(400, max(1, ceil(sqrt(size * 5)))), share = (size / (n * n)) * 0.58;
        for (let q = 0; q < n; q++)
          for (let r = 0; r < n; r++) {
            let x = (q + 0.5) / n, y = (r + 0.5) / n;
            if (x + y > 1) { x = 1 - x; y = 1 - y; }
            const X = floor(a[0] + u0 * x + v0 * y), Y = floor(a[1] + u1 * x + v1 * y), Z = floor(a[2] + u2 * x + v2 * y);
            if (X >= 0 && X < NX && Y >= 0 && Y < NY && Z >= 0 && Z < NZ) thick[Z * SLICE + Y * ROW + X] += share;
          }
        work += n * n + 4;
      }
      if (work > 60000) { work = 0; yield; }
    }
  }
  for (let i = 0; i < ALL; i++) thick[i] = min(1, thick[i]);
  yield;

  // The light from all around: how much stands within half a metre.
  const around = yield* blur(yield* blur(thick, 3), 2);
  const vis = new Float32Array(ALL), sum = new Float32Array(ALL), all = new Float32Array(ALL);
  for (const [s, l, z, strong = 1] of lamps) {
    const o = [s, l, z].map((x, i) => min(N[i] - 2, max(1, round((x - FROM[i]) / CELL[i] - 0.5)))), power = l < -8 ? 0.9 : strong;
    vis[o[2] * SLICE + o[1] * ROW + o[0]] = 1;
    for (let k = 1; k <= REACH; k++) {
      // One shell of cells after the other, each lit through the shell inside it.
      for (let axis = 0; axis < 3; axis++) {
        const u = axis === 0 ? 1 : 0, v = axis === 2 ? 1 : 2, su = [1, ROW, SLICE][u], sv = [1, ROW, SLICE][v], sa = [1, ROW, SLICE][axis];
        const m = (k - 1) / k, eu = k - (u < axis ? 1 : 0), ev = k - (v < axis ? 1 : 0);
        const u0 = max(-eu, -o[u]), u1 = min(eu, N[u] - 1 - o[u]), v0 = max(-ev, -o[v]), v1 = min(ev, N[v] - 1 - o[v]);
        for (const way of [-1, 1]) {
          const a = o[axis] + way * k;
          if (a < 0 || a >= N[axis]) continue;
          const here = a * sa + o[u] * su + o[v] * sv, back = here - way * sa;
          for (let i = u0; i <= u1; i++) {
            const x = i * m, fx = floor(x), tx = x - fx, du = (i * CELL[u]) ** 2 + (k * CELL[axis]) ** 2;
            for (let j = v0; j <= v1; j++) {
              const y = j * m, fy = floor(y), ty = y - fy, p = back + fx * su + fy * sv, q = here + i * su + j * sv;
              const pass = (c) => vis[c] * (1 - thick[c]);
              let got;
              // Close to the flame its own reflector and font are in the way.
              if (k < 5) got = 1;
              else {
                got = (1 - tx) * (1 - ty) * pass(p);
                if (tx > 0) got += tx * (1 - ty) * pass(p + su);
                if (ty > 0) { got += (1 - tx) * ty * pass(p + sv); if (tx > 0) got += tx * ty * pass(p + su + sv); }
              }
              vis[q] = got;
              const w = power / (1.3 + du + (j * CELL[v]) ** 2);
              sum[q] += w * got;
              all[q] += w;
            }
          }
        }
      }
      if (k % (k < 24 ? 12 : 4) === 0) yield;
    }
  }
  const data = texture.image.data, light = new Float32Array(ALL);
  for (let i = 0; i < ALL; i++) light[i] = all[i] > 0 ? sum[i] / all[i] : 1;
  yield;
  const soft = yield* blur(light, 1);
  for (let i = 0; i < ALL; i++) {
    data[i * 2] = 255 * min(1, soft[i]);
    data[i * 2 + 1] = 255 * min(1, max(0, 1.12 - 1.5 * around[i]));
  }
  texture.needsUpdate = true;
}
// The mean over a cube of cells, one axis after the other.
function* blur(from, r) {
  let a = from;
  const n = 2 * r + 1;
  // The first cell of every row along each axis.
  const rows = [[1, NX, NY * NZ, (i) => i * NX], [ROW, NY, NX * NZ, (i) => floor(i / NX) * SLICE + (i % NX)], [SLICE, NZ, SLICE, (i) => i]];
  for (const [step, long, many, start] of rows) {
    const b = new Float32Array(ALL);
    for (let k = 0; k < many; k++) {
      const o = start(k);
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += a[o + min(long - 1, max(0, i)) * step];
      for (let i = 0; i < long; i++) {
        b[o + i * step] = sum / n;
        sum += a[o + min(long - 1, i + r + 1) * step] - a[o + max(0, i - r) * step];
      }
      if (k % 1500 === 1499) yield;
    }
    a = b;
  }
  return a;
}

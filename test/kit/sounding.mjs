// What lies straight below a point. The answers are those of a raycaster that asks the meshes,
// but it is asked only for the faces over one square, so that thousands of points take a moment.
import * as t from "three";

const SIZE = 8, down = new t.Vector3(0, -1, 0);
export function sounding(meshes) {
  const ray = new t.Raycaster(), parts = [], whole = [];
  for (const mesh of meshes) {
    const { index, attributes } = mesh.geometry, squares = new Map();
    if (!index) { whole.push(mesh); continue; }
    const p = attributes.position.array, a = index.array;
    for (let f = 0; f < a.length; f += 3) {
      const [i, j, k] = [3 * a[f], 3 * a[f + 1], 3 * a[f + 2]];
      const [w, e] = [Math.min(p[i], p[j], p[k]), Math.max(p[i], p[j], p[k])].map((x) => Math.floor(x / SIZE));
      const [n, s] = [Math.min(p[i + 2], p[j + 2], p[k + 2]), Math.max(p[i + 2], p[j + 2], p[k + 2])].map((x) => Math.floor(x / SIZE));
      for (let x = w; x <= e; x++) for (let y = n; y <= s; y++) {
        const key = x * 100000 + y, list = squares.get(key);
        if (list) list.push(f); else squares.set(key, [f]);
      }
    }
    parts.push({ mesh, squares, made: new Map() });
  }
  // The heights and the drawn range of a mesh may change afterwards, but not its faces.
  return (x, y, from) => {
    const key = Math.floor(x / SIZE) * 100000 + Math.floor(-y / SIZE), asked = [...whole];
    for (const { mesh: { geometry, material }, squares, made } of parts) {
      const faces = squares.get(key);
      if (!faces) continue;
      let some = made.get(key);
      if (!some) {
        const part = new t.BufferGeometry();
        Object.assign(part.attributes, geometry.attributes);
        part.setIndex(faces.flatMap((f) => [0, 1, 2].map((k) => geometry.index.array[f + k])));
        made.set(key, (some = new t.Mesh(part, material)));
      }
      const { start, count } = geometry.drawRange, first = faces.filter((f) => f < start).length;
      some.geometry.boundingSphere = geometry.boundingSphere;
      some.geometry.setDrawRange(3 * first, 3 * (faces.filter((f) => f < start + count).length - first));
      asked.push(some);
    }
    ray.set(new t.Vector3(x, from, -y), down);
    return ray.intersectObjects(asked);
  };
}

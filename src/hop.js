import { Raycaster } from "three";
import { DEEP, trenched } from "./clearing.js";
import { lives } from "./lives.js";

// The pace of somebody who walks through town, in metres a second. A hop takes as long.
export const WALKING = 1.4;

export function aim({ camera }, canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const ray = new Raycaster();
  ray.setFromCamera(
    {
      x: (2 * (clientX - rect.left)) / rect.width - 1,
      y: 1 - (2 * (clientY - rect.top)) / rect.height,
    },
    camera,
  );
  ray.near = camera.near;
  ray.far = camera.far;
  return ray;
}

// Where a direction of the map shows on the screen, or null if it does not.
export function pixelOf({ camera }, canvas, [x, y, z]) {
  const rect = canvas.getBoundingClientRect(), at = camera.position.clone().add({ x, y: z, z: -y }).project(camera);
  if (Math.abs(at.x) > 1 || Math.abs(at.y) > 1 || at.z > 1) return null;
  return [rect.left + ((at.x + 1) / 2) * rect.width, rect.top + ((1 - at.y) / 2) * rect.height];
}

// Pick the frontmost surface in the current walk, including streamed tiles.
// Ignore the same alternate bank phase, distant proxies and things of other years as the shader.
export function walkHit(viewer, canvas, clientX, clientY) {
  const ray = aim(viewer, canvas, clientX, clientY), { scene } = viewer;
  const hits = [];
  for (const part of scene.children)
    // The later town finds its own buildings and streets, those of the date.
    if (part !== viewer.later?.group && part !== viewer.later?.ground?.group)
      part.traverseVisible((mesh) => {
        if (!mesh.isMesh || !mesh.material.depthWrite || !mesh.layers.test(ray.layers)) return;
        mesh.raycast(ray, hits);
      });
  return hits
    .sort((a, b) => a.distance - b.distance)
    .find((hit) => {
      const { ink, owner } = hit.object.geometry.attributes;
      if (!lives.alive(owner?.getX(hit.face.a) ?? hit.object.userData.owner ?? 0)) return false;
      // The first ground has risen since 1851, and hides that of 1878 where it lies.
      const { first } = viewer, z = first?.height(hit.point.x, -hit.point.z) ?? null;
      if (hit.object === first?.mesh) {
        if (z === null) return false;
        hit.point.y = z;
        return true;
      }
      if (z !== null && ink && !owner?.getX(hit.face.a)) return false;
      const kind = ink?.getX(hit.face.a) % 64;
      // Ground under a later street or where a yard was cut into the slope.
      if ((ink ? kind >= 25 : hit.point.x > 154.9 || hit.point.x < -325 || hit.point.z > 943.9) && trenched(hit.point.x, -hit.point.z, hit.point.y, !ink || kind === 41 ? DEEP : 5)) return false;
      if (kind === 45 || (kind >= 59 && kind <= 61)) return false;
      return !(hit.distance < 125 && (kind === 54 || kind === 55));
    });
}

// A wall or roof in front of the road blocks the click. Never search
// through it for another intersection. Small height differences are normal
// at plank seams, stair nosings and the edges of the campus path.
export function landing(hit, terrain) {
  if (!hit || hit.point.y <= -54.65 || Math.abs(hit.face.normal.y) < 0.65) return null;
  const x = hit.point.x,
    y = -hit.point.z;
  if (!terrain.valid(x, y)) return null;
  const z = terrain.height(x, y);
  if (!Number.isFinite(z) || Math.abs(z - hit.point.y) > 0.28) return null;
  return [x, y];
}

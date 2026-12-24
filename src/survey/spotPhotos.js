import { Box3, Ray, Vector3 } from "three";
import { projectPoint, toWorld } from "./photoGeometry.js";
import { lives } from "../lives.js";
import sizes from "../../public/survey/thumb/sizes.json" with { type: "json" };

// Test the ground point, independent of where the walker is facing, which
// tiles have streamed in and whether the wireframe overlay is enabled.
export function frameSpot(photo, { x, y, z }) {
  const pt = [x, y, z];
  const uv = projectPoint(photo, pt);
  if (!uv || !uv.every(v => v >= 0 && v <= 1)) return null;
  const delta = pt.map((v,i) => v - photo.cam[i]);
  const depth = photo.axes[2].reduce((d,v,i) => d + v * delta[i], 0);
  const width = 2 * depth * Math.tan(photo.fov * Math.PI / 360);
  return { uv, distance: Math.hypot(...delta), width };
}

// Check only the resident city and campus meshes, which use world coordinates.
// Contiguous batches of triangles are mostly local. Reuse their bounds until
// a fit or a change of street phase updates the vertex or index buffer.
const bounds = new WeakMap();
export const batchSize = 128 * 3;
export function batches(geo) {
  const p = geo.attributes.position, idx = geo.index;
  const cached = bounds.get(geo);
  if (cached && cached.positions === p.version && cached.indices === idx.version)
    return cached.boxes;
  const boxes = [], v = new Vector3();
  for (let i=0; i<idx.count; i+=batchSize) {
    const box = new Box3();
    const end = Math.min(i+batchSize, idx.count);
    for (let j=i; j<end; j++) box.expandByPoint(v.fromBufferAttribute(p,idx.getX(j)));
    boxes.push(box);
  }
  bounds.set(geo, { boxes, positions:p.version, indices:idx.version });
  return boxes;
}

// Visibility is only a ranking hint. The prints span decades, so even a
// roof across the sightline in the walk must never exclude a photograph.
export function sightlineBlocked(geometries, photo, spot) {
  const eye = new Vector3(spot.x, spot.z+1.67, -spot.y);
  const ray = new Ray(toWorld(photo.cam)).lookAt(eye);
  const far = ray.origin.distanceTo(eye)-.1;
  // B shows the shore over the roof of S077, which the model has a little too high.
  const near = photo.letter==="B" ? 64 : photo.near ?? .15;
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), hit = new Vector3();
  for (const geo of geometries) {
    const { position:p, ink, owner } = geo.attributes;
    const idx = geo.index, boxes = batches(geo);
    const {start,count} = geo.drawRange;
    const end = Math.min(idx.count,start+count);
    for (let i=Math.floor(start/batchSize); i*batchSize<end; i++) {
      if (!ray.intersectsBox(boxes[i])) continue;
      const stop = Math.min(end,(i+1)*batchSize);
      for (let j=Math.max(start,i*batchSize); j<stop; j+=3) {
        const u = idx.getX(j), kind = ink.getX(u)%64;
        // Skip water, foliage cards, distant proxies and alternate bank steps.
        if (kind===45 || (kind>=52 && kind<=55) || (kind>=59 && kind<=61)) continue;
        // Only what stood on the day of the photograph can be in its way.
        if (owner && !lives.alive(owner.getX(u), photo.when?.best)) continue;
        a.fromBufferAttribute(p,u);
        b.fromBufferAttribute(p,idx.getX(j+1));
        c.fromBufferAttribute(p,idx.getX(j+2));
        if (!ray.intersectTriangle(a,b,c,false,hit)) continue;
        const d = ray.origin.distanceTo(hit);
        if (d>near && d<far) return true;
      }
    }
  }
  return false;
}

export function photosAtSpot(photos,spot,geometries) {
  const matches = [];
  photos.forEach((photo,index) => {
    const frame = frameSpot(photo,spot);
    if (!frame) return;
    matches.push({ photo, index, ...frame,
      detail:(photo.size ?? sizes[photo.letter])[0]/frame.width,
      obscured:sightlineBlocked(geometries,photo,spot) });
  });
  return matches.sort((a,b) => a.obscured-b.obscured || b.detail-a.detail);
}

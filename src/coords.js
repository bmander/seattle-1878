// Helpers for applications integrating the scene into a Viewfinder map.
// The reference is the university peak's horizontal location. Linearization
// and altitude datum follow the local Blender reconstruction.
import { Vector3 } from "three";
const lat0 = 47.60791294304874,
  lon0 = -122.33430300313955;
const a = (32.5 * Math.PI) / 180,
  c = Math.cos(a),
  s = Math.sin(a);
// Geographic bearing in degrees of the walking grid’s positive X axis.
export const gridBearing = 90 - a * 180 / Math.PI;
export function toScene({ lat, lng, alt }) {
  const east = (lng - lon0) * 75191,
    north = (lat - lat0) * 111182;
  return new Vector3(c * east + s * north, alt - 55, s * east - c * north);
}
export function fromScene({ x, y, z }) {
  return { lat: lat0 + (s * x - c * z) / 111182, lng: lon0 + (c * x + s * z) / 75191, alt: y + 55 };
}

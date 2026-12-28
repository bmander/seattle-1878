// Helpers for applications integrating the scene into a Viewfinder map.
// The reference is the university peak's horizontal location. Linearization
// and altitude datum follow the local Blender reconstruction.
import { Vector3 } from "three";
const lat0 = 47.60791294304874,
  lon0 = -122.33430300313955;
const a = (32.5 * Math.PI) / 180,
  c = Math.cos(a),
  s = Math.sin(a);
// Geographic bearing of the walking grid’s positive X axis, in degrees.
export const gridBearing = 90 - 32.5;
export function toScene({ lat, lng, alt }) {
  const east = (lng - lon0) * 75191,
    north = (lat - lat0) * 111182;
  return new Vector3(c * east + s * north, alt - 55, s * east - c * north);
}
// Where a place [x, y] of the town lies on a Web Mercator map that is n wide, from its upper left.
export function mercator([x, y], n) {
  const { lat, lng } = fromScene({ x, y: 0, z: -y });
  return [((lng + 180) / 360) * n, ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n];
}
export function fromScene({ x, y, z }) {
  return { lat: lat0 + (s * x - c * z) / 111182, lng: lon0 + (c * x + s * z) / 75191, alt: y + 55 };
}
// The way from the axes of the walk to metres east and north of their origin, as a map with north up
// has them, and back.
export const northUp = ([x, y]) => [c * x - s * y, s * x + c * y];
export const gridUp = ([east, north]) => [c * east + s * north, c * north - s * east];

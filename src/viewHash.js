import { MathUtils } from "three";
import { fromScene, toScene, gridBearing } from "./coords.js";
import { walks } from "./walks.js";

const { degToRad, radToDeg, smoothstep, euclideanModulo } = MathUtils;

// Unzoomed vertical lens, shared by rendering and link restoration.
// The longer lens belongs to the overlook on Denny Hill, not to the town around it.
export function walkFov({ x, y, gardens }, aspect) {
  const usual = Math.min(101, Math.max(57, radToDeg(2 * Math.atan(0.55 / aspect))));
  const overlook = radToDeg(2 * Math.atan(
    (gardens ? 0.318 : 0.385) / Math.min(gardens ? 2.48 : 1.72, aspect),
  ));
  const there = smoothstep(y, 539, 567) * (1 - smoothstep(Math.hypot(x + 252, y - 575), 45, 85));
  return usual + (Math.min(overlook, 79) - usual) * there;
}

function halfWidth(pose, aspect) {
  return aspect * Math.tan(degToRad(walkFov(pose, aspect)) / 2);
}

// Use the map's geographic coordinates and the photographs' horizontal
// lens convention. The terrain determines eye height, including on stairs.
export function viewHash(pose, aspect, trip, distance) {
  const { x, y, yaw, pitch, zoom } = pose;
  const { lat, lng } = fromScene({ x, y: 0, z: -y });
  const az = euclideanModulo(gridBearing - radToDeg(yaw), 360);
  const fov = radToDeg(2 * Math.atan(halfWidth(pose, aspect) / zoom));
  const walk = pose.gardens ? "gardens" : trip || "main";
  return `#lat=${lat.toFixed(9)}&lng=${lng.toFixed(9)}&az=${+az.toFixed(3) % 360}` +
    `&alt=${+radToDeg(pitch).toFixed(3)}&fov=${+fov.toFixed(4)}&walk=${walk},${+distance.toFixed(3)}`;
}

// Links name the main walk, and distinguish the gardens on Denny Hill.
const names = new Set(["main", "gardens", ...[...walks.keys()].filter(Boolean)]);
const number = (v) => /^-?(?:\d+\.?\d*|\.\d+)$/.test(v) ? Number(v) : NaN;

export function parseView(hash) {
  const params = new URLSearchParams(hash.slice(1));
  const [lat, lng, az, alt, fov] = ["lat","lng","az","alt","fov"].map(k => number(params.get(k)));
  if (![lat,lng,az,alt,fov].every(Number.isFinite) || Math.abs(lat)>90 || Math.abs(lng)>180 ||
      az<0 || az>360 || Math.abs(alt)>90 || fov<=0 || fov>=180) return null;

  const { x, z } = toScene({ lat, lng, alt: 0 });
  const yaw = degToRad(euclideanModulo(gridBearing - az + 180, 360) - 180);
  const view = { x, y: -z, yaw, pitch: degToRad(alt), fov };
  if (params.has("walk")) {
    const fields = params.get("walk").split(",");
    const [name, metres] = fields;
    const distance = number(metres);
    if (fields.length !== 2 || !names.has(name) || !Number.isFinite(distance) || distance<0) return null;
    view.trip = name === "main" ? "" : name === "gardens" ? "denny" : name;
    view.gardens = name === "gardens";
    view.distance = distance;
  }
  return view;
}

export function viewZoom(pose, aspect, fov) {
  const zoom = halfWidth(pose, aspect) / Math.tan(degToRad(fov) / 2);
  // Four decimal places of FOV can introduce a tiny error at 1×.
  return Math.abs(zoom - 1) < 1e-5 ? 1 : zoom;
}

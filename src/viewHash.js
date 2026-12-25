import { MathUtils } from "three";
import { SUMMER as FIRST, LAST, WALK } from "./time.js";
import { fromScene, toScene, gridBearing } from "./coords.js";

const { clamp, degToRad, radToDeg, smoothstep, euclideanModulo } = MathUtils;

// Unzoomed vertical lens, shared by rendering and link restoration.
// The longer lens belongs to the overlook on Denny Hill, not to the town around it.
export function walkFov({ x, y }, aspect) {
  const usual = Math.min(101, Math.max(57, radToDeg(2 * Math.atan(0.55 / aspect))));
  const overlook = radToDeg(2 * Math.atan(0.385 / Math.min(1.72, aspect)));
  const there = smoothstep(y, 539, 567) * (1 - smoothstep(Math.hypot(x + 252, y - 575), 45, 85));
  return usual + (Math.min(overlook, 79) - usual) * there;
}

function halfWidth(pose, aspect) {
  return aspect * Math.tan(degToRad(walkFov(pose, aspect)) / 2);
}

// Use the map's geographic coordinates and the photographs' horizontal
// lens convention. The terrain determines eye height, including on stairs.
function sight(pose, aspect) {
  const { x, y, yaw, pitch, zoom } = pose;
  const { lat, lng } = fromScene({ x, y: 0, z: -y });
  return {
    lat, lng, alt: radToDeg(pitch),
    az: euclideanModulo(gridBearing - radToDeg(yaw), 360),
    fov: radToDeg(2 * Math.atan(halfWidth(pose, aspect) / zoom)),
  };
}

// The date goes with the view unless it is that of the walk, and the hour unless it is evening.
export function viewHash(pose, aspect, year = WALK, hour = null) {
  const { lat, lng, az, alt, fov } = sight(pose, aspect);
  return `#lat=${lat.toFixed(9)}&lng=${lng.toFixed(9)}&az=${+az.toFixed(3) % 360}` +
    `&alt=${+alt.toFixed(3)}&fov=${+fov.toFixed(4)}` +
    (year === WALK ? "" : `&year=${+year.toFixed(4)}`) +
    (hour === null ? "" : `&hour=${+hour.toFixed(2)}`);
}

// The same view in Google Street View, which opens the panorama nearest to the place.
// It takes the horizontal field of view as well, but only from 10 to 100 degrees.
export function streetView(pose, aspect) {
  const { lat, lng, az, alt, fov } = sight(pose, aspect);
  return "https://www.google.com/maps/@?" + new URLSearchParams({
    api: 1, map_action: "pano", viewpoint: `${lat.toFixed(7)},${lng.toFixed(7)}`,
    heading: +az.toFixed(2) % 360, pitch: +alt.toFixed(2), fov: +clamp(fov, 10, 100).toFixed(2),
  });
}

const number = (v) => /^-?(?:\d+\.?\d*|\.\d+)$/.test(v) ? Number(v) : NaN;

// Older links end in a walk value for the guided walk, which no longer matters.
export function parseView(hash) {
  const params = new URLSearchParams(hash.slice(1));
  const [lat, lng, az, alt, fov] = ["lat","lng","az","alt","fov"].map(k => number(params.get(k)));
  if (![lat,lng,az,alt,fov].every(Number.isFinite) || Math.abs(lat)>90 || Math.abs(lng)>180 ||
      az<0 || az>360 || Math.abs(alt)>90 || fov<=0 || fov>=180) return null;

  const { x, z } = toScene({ lat, lng, alt: 0 });
  const yaw = degToRad(euclideanModulo(gridBearing - az + 180, 360) - 180);
  const view = { x, y: -z, yaw, pitch: degToRad(alt), fov };
  const year = number(params.get("year")), hour = number(params.get("hour"));
  if (year >= FIRST && year <= LAST) view.year = year;
  if (hour >= 0 && hour < 24) view.hour = hour;
  return view;
}

export function viewZoom(pose, aspect, fov) {
  const zoom = halfWidth(pose, aspect) / Math.tan(degToRad(fov) / 2);
  // Four decimal places of FOV can introduce a tiny error at 1×.
  return Math.abs(zoom - 1) < 1e-5 ? 1 : zoom;
}

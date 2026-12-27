import { smooth } from "../maths.js";
import { Vector3, Matrix4, MathUtils } from 'three';

export const toWorld = ([x,y,z]) => new Vector3(x,z,-y);

// Where the lens points on the scan, in shares of its width and height. A photographer who raised
// the lens in place of tilting the camera, or a print that was cut, puts it off the middle.
export const centre = (q) => q.centre ?? [.5, .5];

// Normalized scan coordinates, measured from the top left. Keep the
// unbounded projection for fitting features outside the image rectangle.
export function projectPoint(q, xyz) {
  const [x,y,z] = xyz.map((v,i) => v - q.cam[i]);
  const [a,b,depth] = q.axes.map(t => t[0]*x + t[1]*y + t[2]*z);
  if (depth <= .05) return null;
  const f = .5 / Math.tan(q.fov * Math.PI / 360);
  const [u,v] = centre(q);
  return [u + (f*a)/depth, v - (f*q.aspect*b)/depth];
}

// Which way the camera looks on the map, as an angle from the x axis.
export const heading = ({ axes: [, , [x, y]] }) => Math.atan2(y, x);

// The plane distance is for display. Every corner stays on the corresponding
// image ray, including at stations with several differently rolled exposures.
export function frustum(q) {
  const apex = toWorld(q.cam);
  const [right,up,forward] = q.axes.map(toWorld);
  const half = Math.tan(MathUtils.degToRad(q.fov/2)), [u,v] = centre(q), [l,r,t,b] = [-2*u,2-2*u,2*v,2*v-2];
  const rays = [[l,t],[r,t],[r,b],[l,b]].map(([x,y]) =>
    forward.clone().addScaledVector(right,x*half).addScaledVector(up,y*half/q.aspect));
  return {apex,rays};
}

// Extend the solved lens beyond the scan's edges to fill the same walking
// canvas. The DOM scan and the rendered crop share this exact pixel rectangle.
export function photoLens(camera,q,box) {
  const {left,top,scale} = q.crop;
  const [right,up,forward] = q.axes.map(toWorld);
  camera.position.copy(toWorld(q.cam));
  camera.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(right,up,forward.negate()));
  camera.fov = MathUtils.radToDeg(2*Math.atan(Math.tan(MathUtils.degToRad(q.fov/2))/q.aspect));
  const w = box.width*scale, h = w/q.aspect;
  const [u,v] = centre(q);
  camera.setViewOffset(w,h,(left+.5-u)*w-box.x,(top+.5-v)*h-box.y,box.screenW,box.screenH);
}

// Interpolate focal length in screen coordinates so the last frame of the
// flight and first frame of the photograph have the same field of view.
function blendLens(camera,from,f) {
  const a = from.projectionMatrix.elements, b = camera.projectionMatrix.elements;
  for (const k of [0,5]) b[k]=a[k]*(b[k]/a[k])**f;
  for (const k of [8,9]) b[k]=a[k]+(b[k]-a[k])*f;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}
// Takes a flight on by one frame of so many milliseconds. A late frame counts as a short one:
// the click before a hop and the first picture of a new place take long, and by the clock
// most of the way would be over before anybody saw it. Returns true at the end.
const LATEST = 34;
export function onward(flight, ms, most = LATEST) {
  // The first picture is still that of where it begins.
  flight.t = flight.t === null ? 0 : Math.min(1, flight.t + Math.min(ms, most) / flight.duration);
  return flight.t === 1;
}
export function travel(camera,{from,t,rise:arc,climb=0}) {
  if (climb) {
    // Up a bank and then on, or out over it and then down. One looks where one wants meanwhile.
    const [on,up] = climb>0 ? [smooth(.4,1,t),smooth(0,.7,t)] : [smooth(0,.6,t),smooth(.3,1,t)];
    const to = camera.position, {x,y,z} = from.position;
    to.set(MathUtils.lerp(x,to.x,on), MathUtils.lerp(y,to.y,up), MathUtils.lerp(z,to.z,on));
    return;
  }
  const f = t*t*(3-2*t);
  const rise = arc ?? Math.min(23, camera.position.distanceTo(from.position)*.15);
  camera.position.lerp(from.position,1-f);
  camera.position.y += rise*4*f*(1-f);
  camera.quaternion.slerp(from.quaternion,1-f);
  blendLens(camera,from,f);
}

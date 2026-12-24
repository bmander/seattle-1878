import { Vector3, Matrix4, MathUtils } from 'three';

export const toWorld = ([x,y,z]) => new Vector3(x,z,-y);

// Normalized scan coordinates, measured from the top left. Keep the
// unbounded projection for fitting features outside the image rectangle.
export function projectPoint(q, xyz) {
  const [x,y,z] = xyz.map((v,i) => v - q.cam[i]);
  const [a,b,depth] = q.axes.map(t => t[0]*x + t[1]*y + t[2]*z);
  if (depth <= .05) return null;
  const f = .5 / Math.tan(q.fov * Math.PI / 360);
  return [.5 + (f*a)/depth, .5 - (f*q.aspect*b)/depth];
}

// Which way the camera looks on the map, as an angle from the x axis.
export const heading = ({ axes: [, , [x, y]] }) => Math.atan2(y, x);

// The plane distance is for display. Every corner stays on the corresponding
// image ray, including at stations with several differently rolled exposures.
export function frustum(q) {
  const apex = toWorld(q.cam);
  const [right,up,forward] = q.axes.map(toWorld);
  const half = Math.tan(MathUtils.degToRad(q.fov/2));
  const rays = [[-1,1],[1,1],[1,-1],[-1,-1]].map(([x,y]) =>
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
  camera.setViewOffset(w,h,left*w-box.x,top*h-box.y,box.screenW,box.screenH);
}

// Interpolate focal length in screen coordinates so the last frame of the
// flight and first frame of the photograph have the same field of view.
function blendLens(camera,from,f) {
  const a = from.projectionMatrix.elements, b = camera.projectionMatrix.elements;
  for (const k of [0,5]) b[k]=a[k]*(b[k]/a[k])**f;
  for (const k of [8,9]) b[k]=a[k]+(b[k]-a[k])*f;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}
export function travel(camera,{from,t,rise:arc}) {
  const f = t*t*(3-2*t);
  const rise = arc ?? Math.min(23, camera.position.distanceTo(from.position)*.15);
  camera.position.lerp(from.position,1-f);
  camera.position.y += rise*4*f*(1-f);
  camera.quaternion.slerp(from.quaternion,1-f);
  blendLens(camera,from,f);
}

// The flight down from the print to a spot in the town, given by the ground under
// it. The picture up there was wider than the screen by its margin. Start without it.
export function descent(from,margin,{x,y,z}) {
  for (const k of [0,5,8,9]) from.projectionMatrix.elements[k] *= margin;
  return {overlook:true, from, start:null, t:0, duration:3600, spot:toWorld([x,y,z+1.4])};
}
// First toward the spot, as through a lens, then up from the ground to the horizon.
// Runs, like travel, after the camera of the landing has been set.
export function descend(camera,{from,t,spot}) {
  const {lerp,smoothstep} = MathUtils;
  const eased = t*t*(3-2*t)*.75+t*.25;
  const left = 1-(1-Math.exp(-7.4*eased))/(1-Math.exp(-7.4));
  const height = camera.position.y, turn = camera.quaternion.clone();
  camera.position.lerp(from.position,left);
  // Stay above the roofs and come down over the last few metres.
  camera.position.y = lerp(height,from.position.y,left**.55);
  if (camera.position.distanceTo(spot) > .5) {
    camera.lookAt(spot);
    camera.quaternion.slerp(from.quaternion,1-smoothstep(t,0,.5));
    camera.quaternion.slerp(turn,smoothstep(t,.55,1));
  }
  blendLens(camera,from,smoothstep(t,.05,.9));
}

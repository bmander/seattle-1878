// The iris of the eye that walks. By moonlight it stands wide open: the town shows a little more
// than it would, and the moon is a white disc whose face is lost in its own light. When one zooms
// in on the moon it closes, the night around it sinks into the dark and the seas and craters come out.
// By day and in the still evening it changes nothing, and no moon in a photograph closes it.
import * as T from "three";
import { MOON_SIZE, light } from "./daylight.js";
import { smooth } from "./maths.js";
import { stretch } from "./townFirst.js";

const { abs, exp, log, max, min, sign, sqrt } = Math;

// aperture is how much brighter the picture is than it was mixed, and opening how far the moon outshines the eye.
const uniforms = { aperture: { value: 1 }, opening: { value: 0 } };
// The same curve makes the picture brighter or darker and leaves black and white as they are.
// With 1/g it undoes what it did with g.
export const developedGLSL = `
uniform float aperture;
vec3 developed(vec3 c,float g){c=clamp(c,0.,1.);return c*g/(1.+(g-1.)*c);}
`;

// Where a camera sees the moon: across and up, from -1 to 1 between the edges of the picture, or null
// behind one's back. wide and high are its radius in the same measure.
const eye = new T.Vector3();
export function placed(camera, moonWay) {
  eye.copy(moonWay).transformDirection(camera.matrixWorldInverse);
  if (eye.z > -0.05) return null;
  const lens = camera.projectionMatrix, { x: across, y: up } = eye.applyMatrix4(lens);
  return { across, up, wide: MOON_SIZE * lens.elements[0], high: MOON_SIZE * lens.elements[5] };
}
const sighted = (camera, photo) => (!photo && light.night.value > 0 && light.moonFace.value.x > 0 ? placed(camera, light.moonWay.value) : null);
// How much the moon fills the eye, from 0 to 1: with its size in the picture, and in the middle more than at an edge.
export function filled(place) {
  if (!place) return 0;
  return smooth(log(0.015), log(0.045), log(sqrt(place.wide * place.high))) * (1 - smooth(0.55, 1, max(abs(place.across), abs(place.up))));
}
// night: how dark the sky is. shine: how strong the moonlight on the town is.
export const opened = (night, shine, fill) => ({ aperture: 1 + 0.4 * shine * (1 - fill) - 0.55 * night * fill, opening: night * (1 - fill) });

// It closes faster than it opens, as that of a real eye does.
const CLOSES = 0.28, OPENS = 0.8;
let fill = null;
export const iris = {
  uniforms,
  // The share of the moon that no roof and no tree hides, by the last picture.
  seen: 1,
  // Follows the camera of the last picture by one frame. True as long as something changes that one can see.
  step(dt, camera, photo = false) {
    const night = light.night.value, goal = filled(sighted(camera, photo)) * light.moonFace.value.x * this.seen;
    const was = fill ?? goal, gap = goal - was, moves = night > 0 && abs(gap) >= 0.004;
    fill = moves ? was + sign(gap) * min(abs(gap), abs(gap) * (1 - exp(-dt / (gap > 0 ? CLOSES : OPENS))) + 0.15 * dt) : goal;
    const { aperture, opening } = opened(night, light.shine.value, fill);
    uniforms.aperture.value = aperture;
    uniforms.opening.value = opening;
    return moves;
  },
};

// Looks at the depths of a finished picture where the moon stands, and tells the iris how much of it
// is free. The graphics card answers some pictures later, so that nobody waits for it.
export function lookout(whole) {
  const spot = new T.WebGLRenderTarget(1, 1, { depthBuffer: false }), told = new Uint8Array(4), pass = new T.Scene();
  const own = { depths: { value: null }, at: { value: new T.Vector4() }, stretch }, screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mesh = whole(own, `
uniform highp sampler2D depths;
uniform vec4 at;
uniform float stretch;
void main(){
 float free=0.;
 for(int i=0;i<16;i++){
  float r=sqrt((float(i)+.5)/16.),turn=float(i)*2.39996;
  free+=step(.9999999,texture2D(depths,clamp(at.xy+at.zw*r*vec2(cos(turn),sin(turn)),0.,1.)).r*stretch);
 }
 gl_FragColor=vec4(free/16.);
}`);
  pass.add(mesh);
  let asked = false;
  return {
    mesh,
    // After a picture. depths are its own. moving: it is a small one in motion. Its pixels lie elsewhere,
    // so it counts only for a large change, or the iris would go to and fro behind a twig.
    look(renderer, camera, photo, depths, moving) {
      const place = asked ? null : sighted(camera, photo);
      if (!filled(place)) return;
      own.depths.value = depths;
      own.at.value.set(1 + place.across, 1 + place.up, place.wide, place.high).multiplyScalar(0.5);
      const surface = renderer.getRenderTarget();
      renderer.setRenderTarget(spot);
      renderer.render(pass, screen);
      renderer.setRenderTarget(surface);
      own.depths.value = null;
      asked = true;
      renderer.readRenderTargetPixelsAsync(spot, 0, 0, 1, 1, told).then(() => {
        const free = told[0] / 255;
        if (!moving || abs(free - iris.seen) > 0.25) iris.seen = free;
      }).catch(() => {}).finally(() => { asked = false; });
    },
  };
}

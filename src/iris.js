// The iris of the eye that walks. By moonlight it stands wide open: the town shows a little more
// than it would, and the moon is a white disc whose face is lost in its own light. When one zooms
// in on the moon it closes, the night around it sinks into the dark and the seas and craters come out.
// By day, in the still evening and in photographs it changes nothing.
import * as T from "three";
import { light } from "./daylight.js";
import { walkFov } from "./lens.js";
import { MOON_SIZE } from "./moon.js";

const { abs, cos, exp, log, max, min, PI, sign, sin, sqrt, tan } = Math;
const smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// aperture is how much brighter the picture is than it was mixed, and opening how far the moon outshines the eye.
const uniforms = { aperture: { value: 1 }, opening: { value: 0 } };
// The same curve makes the picture brighter or darker and leaves black and white as they are.
// With 1/g it undoes what it did with g.
export const developed = (c, g) => (c * g) / (1 + (g - 1) * c);
export const developedGLSL = `
uniform float aperture,opening;
vec3 developed(vec3 c,float g){c=clamp(c,0.,1.);return c*g/(1.+(g-1.)*c);}
`;

// Where the moon stands in the picture: across and up, from -1 to 1 between its edges, or null behind
// one's back. size is its radius as a share of half the picture, between its width and its height.
export function placed({ yaw, pitch, zoom = 1 }, aspect, { x, y, z }) {
  const ahead = [cos(yaw) * cos(pitch), sin(pitch), -sin(yaw) * cos(pitch)], right = [sin(yaw), 0, cos(yaw)];
  const up = [-cos(yaw) * sin(pitch), cos(pitch), sin(yaw) * sin(pitch)];
  const dot = (v) => v[0] * x + v[1] * y + v[2] * z, deep = dot(ahead), high = tan((walkFov(aspect) * PI) / 360) / zoom;
  if (deep < 0.05) return null;
  return { across: dot(right) / deep / (high * aspect), up: dot(up) / deep / high, size: MOON_SIZE / (high * sqrt(aspect)) };
}
// How much the moon fills the eye, from 0 to 1: with its size in the picture, and in the middle more than at an edge.
export function filled(place) {
  if (!place) return 0;
  return smooth(log(0.015), log(0.045), log(place.size)) * (1 - smooth(0.55, 1, max(abs(place.across), abs(place.up))));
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
  // Follows the view by one frame. True as long as something changes.
  step(dt, pose, aspect) {
    const night = light.night.value, face = light.moonFace.value.x;
    const goal = pose.photo || night <= 0 || face <= 0 ? 0 : filled(placed(pose, aspect, light.moonWay.value)) * face * this.seen;
    const was = fill ?? goal, gap = goal - was;
    // Without a night nothing shows of it.
    fill = night <= 0 || abs(gap) < 0.004 ? goal : was + sign(gap) * min(abs(gap), abs(gap) * (1 - exp(-dt / (gap > 0 ? CLOSES : OPENS))) + 0.15 * dt);
    const { aperture, opening } = opened(night, light.shine.value, fill);
    uniforms.aperture.value = aperture;
    uniforms.opening.value = opening;
    return night > 0 && fill !== was;
  },
};

// Looks at the depths of a finished picture where the moon stands, and tells the iris how much of it
// is free. The graphics card answers some pictures later, so that nobody waits for it.
export function lookout(whole) {
  const spot = new T.WebGLRenderTarget(1, 1, { depthBuffer: false }), told = new Uint8Array(4), pass = new T.Scene();
  const own = { depths: { value: null }, at: { value: new T.Vector4() } }, screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mesh = whole(own, `
uniform highp sampler2D depths;
uniform vec4 at;
void main(){
 float free=0.;
 for(int i=0;i<16;i++){
  float r=sqrt((float(i)+.5)/16.),turn=float(i)*2.39996;
  free+=step(.9999999,texture2D(depths,clamp(at.xy+at.zw*r*vec2(cos(turn),sin(turn)),0.,1.)).r);
 }
 gl_FragColor=vec4(free/16.);
}`);
  pass.add(mesh);
  let asked = false;
  return {
    mesh,
    // After a picture. depths are its own.
    look(renderer, pose, aspect, depths) {
      const place = light.night.value > 0 && light.moonFace.value.x > 0 && !pose.photo && placed(pose, aspect, light.moonWay.value);
      if (asked || !place || !filled(place)) return;
      const high = MOON_SIZE / (tan((walkFov(aspect) * PI) / 360) / (pose.zoom ?? 1));
      own.depths.value = depths;
      own.at.value.set(0.5 + place.across / 2, 0.5 + place.up / 2, high / aspect / 2, high / 2);
      const surface = renderer.getRenderTarget();
      renderer.setRenderTarget(spot);
      renderer.render(pass, screen);
      renderer.setRenderTarget(surface);
      own.depths.value = null;
      asked = true;
      renderer.readRenderTargetPixelsAsync(spot, 0, 0, 1, 1, told).then(() => { iris.seen = told[0] / 255; }).catch(() => {}).finally(() => { asked = false; });
    },
  };
}

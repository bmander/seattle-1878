import * as T from "three";
import { LENS } from "./sighting.js";
// What the room puts before the object glass of the telescope: the bars and the frame of the
// window, its lace and the wall. They stand a hand's breadth before a glass that is focused on
// the far shore, and so one never sees them as such. Whatever covers a part of the glass takes
// that part of the light away and lays its own color over the view instead. A bar dims it, lace
// draws a haze over it, and the wall closes it slowly as the tube turns behind it.
//
// The room is drawn small, as a pinhole in the middle of the glass would see it, once before
// black and once before white. The difference tells how much comes through. Then every spot of
// the view gets the mean over the glass.
const NEAR = 256, SOFT = 48; // the sizes of the two pictures, in pixels

const whole = (uniforms, fragmentShader, more) => {
  const scene = new T.Scene();
  scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    uniforms, fragmentShader, depthTest: false, depthWrite: false, ...more,
    vertexShader: "varying vec2 st;void main(){st=position.xy;gl_Position=vec4(position.xy,0.,1.);}",
  })));
  scene.children[0].frustumCulled = false;
  return scene;
};

// room(): the group of the house, or nothing. gap(): metres from the glass to the window along the tube.
export function veil(room, gap) {
  let made = null;
  function make() {
    const target = (size) => new T.WebGLRenderTarget(size, size, { depthBuffer: size === NEAR });
    const dark = target(NEAR), light = target(NEAR), soft = target(SOFT);
    // Half of what the soft picture and the sharp ones show, and the radius of the glass in them, as tangents.
    const own = { dark: { value: dark.texture }, light: { value: light.texture }, soft: { value: soft.texture }, field: { value: 1 }, wide: { value: 1 }, blur: { value: 1 }, view: { value: new T.Vector2() } };
    return {
      dark, light, soft, own, eye: new T.PerspectiveCamera(), screen: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), was: new T.Color(),
      mean: whole(own, `
varying vec2 st;
uniform sampler2D dark,light;
uniform float field,wide,blur;
void main(){
 vec3 sum=vec3(0.);float through=0.;
 for(int i=0;i<96;i++){
  float r=sqrt((float(i)+.5)/96.),turn=float(i)*2.39996;
  vec2 at=(st*field+blur*r*vec2(cos(turn),sin(turn)))/wide*.5+.5;
  vec3 a=texture2D(dark,at).rgb,b=texture2D(light,at).rgb;
  sum+=a;through+=dot(b-a,vec3(1./3.));
 }
 gl_FragColor=vec4(sum,through)/96.;
}`),
      // Its color comes on top of what is left of the view.
      lay: whole(own, `
varying vec2 st;
uniform sampler2D soft;
uniform float field;
uniform vec2 view;
void main(){gl_FragColor=texture2D(soft,clamp(st*view/field,-1.,1.)*.5+.5);}`, {
        transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.SrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
      }),
    };
  }
  // After the view itself, onto the same surface.
  return (renderer, camera) => {
    const group = room();
    if (!group) return;
    made ??= make();
    const { dark, light, soft, own, eye, screen, was, mean, lay } = made, { elements: lens } = camera.projectionMatrix;
    const surface = renderer.getRenderTarget(), { autoClear } = renderer, alpha = renderer.getClearAlpha();
    renderer.getClearColor(was);
    // The round of the eyepiece is as wide as the narrower side of the page.
    own.view.value.set(1 / lens[0], 1 / lens[5]);
    own.field.value = Math.min(1 / lens[0], 1 / lens[5]);
    own.blur.value = LENS / gap();
    own.wide.value = own.field.value + own.blur.value;
    eye.position.copy(camera.position), eye.quaternion.copy(camera.quaternion);
    eye.fov = (2 * Math.atan(own.wide.value) * 180) / Math.PI, eye.near = 0.02, eye.far = 30;
    eye.updateProjectionMatrix(), eye.updateMatrixWorld();
    renderer.autoClear = true;
    for (const [target, tone] of [[dark, 0x000000], [light, 0xffffff]]) {
      renderer.setRenderTarget(target);
      renderer.setClearColor(tone, 1);
      renderer.render(group, eye);
    }
    renderer.setRenderTarget(soft);
    renderer.render(mean, screen);
    renderer.autoClear = false;
    renderer.setRenderTarget(surface);
    renderer.render(lay, screen);
    renderer.autoClear = autoClear;
    renderer.setClearColor(was, alpha);
  };
}

// The shadows of the sun and of the moon. Two maps of depths, seen from where the light
// comes: a fine one around the eye, and a coarse one of the town. They are drawn again only
// when the light, the date or the town changes, or the eye leaves the middle of a map.
import * as T from "three";
import { leftOut } from "./chunks.js";
import { off } from "./switches.js";

// A map of nothing. Graphics cards refuse to draw at all while a shader asks for depths
// where there are none.
const none = new T.DepthTexture(1, 1, T.UnsignedIntType);
none.compareFunction = T.LessEqualCompare;
none.needsUpdate = true;
const uniforms = {
  shadeNear: { value: none }, shadeFar: { value: none }, // the maps
  toNear: { value: new T.Matrix4() }, toFar: { value: new T.Matrix4() }, // from the scene into them
  shadeSize: { value: new T.Vector4(0.05, 0.4, 1 / 2048, 1 / 2048) }, // metres and shares of a step in both
  casting: { value: 0 }, // 0 without shadows
};
export const shade = { uniforms };

export const shadeGLSL = `
uniform highp sampler2DShadow shadeNear,shadeFar;
uniform mat4 toNear,toFar;
uniform vec4 shadeSize;
uniform float casting;
float soft(highp sampler2DShadow map,vec3 q,float s){
 return (2.*texture(map,q)+texture(map,q+vec3(s,.4*s,0.))+texture(map,q+vec3(-.4*s,s,0.))+texture(map,q+vec3(-s,-.4*s,0.))+texture(map,q+vec3(.4*s,-s,0.)))/6.;
}
// The share of the light that reaches a place of the scene. n is the side of the face that
// one sees: the depths are asked a little before it, so that no wall shades itself.
float sunlitAt(vec3 p,vec3 n){
 if(casting<=0.)return 1.;
 // A face well turned away gets none, nor does it mirror any, whatever stands before it.
 if(dot(n,beamWay)<-.35)return 0.;
 float lean=2.-abs(dot(n,beamWay));
 vec3 a=(toNear*vec4(p+(n*lean+beamWay)*shadeSize.x,1.)).xyz,e=abs(a-.5);
 float edge=smoothstep(.43,.49,max(e.x,max(e.y,e.z))),near=1.,far=1.;
 if(edge<1.)near=soft(shadeNear,a,shadeSize.z*1.2);
 if(edge>0.){
  vec3 b=(toFar*vec4(p+(n*lean+beamWay)*shadeSize.y,1.)).xyz,g=abs(b-.5);
  float rim=smoothstep(.42,.49,max(g.x,max(g.y,g.z)));
  if(rim<1.)far=mix(soft(shadeFar,b,shadeSize.w),1.,rim);
 }
 return mix(near,far,edge);
}
`;

const NEAR = 48, FAR = 460, AHEAD = 330, ALOFT = 1700, ROOF = 18;
// scene is the pass of the town. A material with a long shader names a short one that stands
// in for it here, as its shade. light has the way and the strength of the sun.
// The same drawing from straight above tells the rain where a roof is, see rainfall.js.
const FAINT = 0.004; // a light that throws no shadow
export function caster(scene, light, software) {
  const make = (size) => {
    const map = new T.WebGLRenderTarget(size, size, { generateMipmaps: false, format: T.RedFormat });
    map.depthTexture = new T.DepthTexture(size, size, T.UnsignedIntType);
    map.depthTexture.compareFunction = T.LessEqualCompare;
    map.depthTexture.minFilter = map.depthTexture.magFilter = T.LinearFilter;
    return { map, size, eye: new T.OrthographicCamera(), centre: new T.Vector3(Infinity), way: new T.Vector3(), key: "", radius: 0 };
  };
  let near = null, far = null, count = 0;
  const pass = new T.Scene(), list = [], own = [], bias = new T.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  pass.children = list;
  pass.matrixWorldAutoUpdate = false;
  const at = new T.Vector3(), middle = new T.Vector3(), toward = new T.Vector3(), close = new T.Vector3(), first = (m) => (Array.isArray(m.material) ? m.material[0] : m.material);
  function draw(renderer, m, radius, depth, centre, way, into) {
    const { eye } = m;
    m.centre.copy(centre);
    m.way.copy(way);
    m.radius = radius;
    eye.left = eye.bottom = -radius;
    eye.right = eye.top = radius;
    eye.near = 0;
    eye.far = 2 * depth;
    eye.up.set(0, way.y > 0.98 ? 0 : 1, way.y > 0.98 ? 1 : 0);
    eye.position.copy(centre).addScaledVector(way, depth);
    eye.lookAt(centre);
    eye.updateMatrixWorld();
    // Whole steps of the map, or the shadows would creep along with the eye.
    const step = (2 * radius) / m.size;
    at.set(0, 0, 0).applyMatrix4(eye.matrixWorldInverse);
    eye.translateX(at.x % step).translateY(at.y % step);
    eye.updateProjectionMatrix();
    eye.updateMatrixWorld();
    into.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse).premultiply(bias);
    // The town chooses its pieces anew for this eye, and again for the next picture.
    scene.onBeforeRender(renderer, scene, eye);
    scene.traverseVisible((mesh) => {
      if (!mesh.isMesh || leftOut(mesh) || !(mesh.layers.mask & 1)) return;
      const look = first(mesh);
      if (look.shade) own.push([mesh, mesh.material, look.shade]);
      else if (look.transparent || !look.depthWrite) return;
      list.push(mesh);
    });
    for (const [mesh, , plain] of own) mesh.material = plain;
    renderer.setRenderTarget(m.map);
    renderer.clear();
    renderer.render(pass, eye);
    for (const [mesh, look] of own) mesh.material = look;
    list.length = own.length = 0;
  }
  // Before a picture. version changes with the town. moving: more pictures follow at once.
  // live: engines and cars are at work. photo: a photograph looks one way only, so both maps
  // lie before the eye, and the coarse one is smaller and thus finer.
  function update(renderer, eye, version, { moving = false, live = false, photo = false } = {}) {
    const beam = light.beamLight.value, way = light.beamWay.value;
    uniforms.casting.value = 0;
    if (off("shade") || Math.max(beam.x, beam.y, beam.z) < FAINT) return;
    near ??= make(software ? 1024 : 2048);
    far ??= make(software ? 1024 : 2048);
    uniforms.shadeNear.value = uniforms.shadeFar.value = none;
    const aloft = eye.position.y > 95, radius = aloft ? ALOFT : photo ? AHEAD : FAR, turned = (m) => m.way.angleTo(way);
    const surface = renderer.getRenderTarget(), { autoClear } = renderer;
    renderer.autoClear = false;
    count++;
    const loose = moving && count % 3;
    middle.copy(eye.position);
    close.copy(eye.position);
    if (photo) {
      eye.getWorldDirection(toward).setY(0).normalize();
      middle.addScaledVector(toward, 0.9 * radius);
      close.addScaledVector(toward, 0.8 * NEAR);
    }
    if (far.radius !== radius || (!loose && (far.key !== version || turned(far) > (moving ? 0.004 : 0.0012))) || far.centre.distanceTo(middle) > 0.16 * radius) {
      far.key = version;
      draw(renderer, far, radius, 1.5 * radius, middle, way, uniforms.toFar);
    }
    // High over the town nothing lies within the fine map. Then every place is outside of
    // it, and the map of nothing stands in for it.
    if (eye.position.y > 170) {
      near.key = "";
      uniforms.toNear.value.set(0, 0, 0, 9, 0, 0, 0, 9, 0, 0, 0, 9, 0, 0, 0, 1);
    } else if (live || near.key !== version || turned(near) > 0.0012 || near.centre.distanceTo(close) > 0.2 * NEAR) {
      near.key = version;
      draw(renderer, near, NEAR, 260, close, way, uniforms.toNear);
    }
    renderer.autoClear = autoClear;
    renderer.setRenderTarget(surface);
    if (near.key) uniforms.shadeNear.value = near.map.depthTexture;
    uniforms.shadeFar.value = far.map.depthTexture;
    uniforms.shadeSize.value.set((2 * NEAR) / near.size, (2 * radius) / far.size, 1 / near.size, 1 / far.size);
    uniforms.casting.value = 1;
  }
  // What lies over the head of the walker, as long as it rains.
  const roof = { map: { value: none }, into: { value: new T.Matrix4() } }, above = new T.Vector3(0, 1, 0);
  let lid = null;
  function overhead(renderer, eye, version, hurried) {
    lid ??= make(512);
    // While the years run past, the roofs are looked at again only at the end.
    if ((lid.key === version || hurried && lid.key) && lid.centre.distanceTo(eye.position) < 3) return;
    lid.key = version;
    const surface = renderer.getRenderTarget(), { autoClear } = renderer;
    renderer.autoClear = false;
    draw(renderer, lid, ROOF, 60, eye.position, above, roof.into);
    renderer.autoClear = autoClear;
    renderer.setRenderTarget(surface);
    roof.map.value = lid.map.depthTexture;
  }
  return {
    update, overhead, roof,
    // Whether anything throws a shadow, and what the shadows are drawn on.
    get any() { return !off("shade") && Math.max(...light.beamLight.value.toArray()) >= FAINT; },
    get surface() { return (near ??= make(software ? 1024 : 2048)).map; },
  };
}

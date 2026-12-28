// The smoke of a boat and its wake. Both lie where the boat was some seconds ago, and route.js
// knows that, so they need no memory and come out right wherever somebody slides the hours to.
import * as T from "three";
import { light, lightGLSL } from "../daylight.js";
import { noise } from "../smoke.js";

const SMOKE = 44, WAKE = 80; // seconds that they last
const WIND = [0.9, 0.55]; // metres a second, from the south-west
const REACH = 2600; // metres from which one does not see them any more
const { cos, exp, min, sin, sqrt } = Math, f = (x) => x.toFixed(1);

// Both are ribbons along a line of points, with an age and a strength at each. That of the smoke
// turns to the eye, and that of the wake lies on the water.
const ribbon = (flat) => new T.ShaderMaterial({
  transparent: true, depthWrite: false, side: T.DoubleSide,
  polygonOffset: flat, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  uniforms: { ...light },
  vertexShader: `
 attribute vec3 way;
 attribute vec4 mark; // side, half the width, seconds, strength
 attribute float run;
 varying vec4 at;
 varying float dist;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  vec3 t=(modelViewMatrix*vec4(way,0.)).xyz;
  vec3 n=${flat ? "(modelViewMatrix*vec4(normalize(cross(way,vec3(0.,1.,0.))+vec3(1e-5)),0.)).xyz" : "normalize(cross(t,p.xyz)+vec3(1e-5))"};
  p.xyz+=n*mark.x*mark.y;
  at=vec4(mark.x,run,mark.z,mark.w);
  dist=-p.z;
  gl_Position=projectionMatrix*p;
 }`,
  fragmentShader: `
 varying vec4 at;
 varying float dist;
 ${noise}${lightGLSL}
 void main(){
  float x=abs(at.x),age=at.z,far=1.-smoothstep(${f(REACH / 3)},${f(REACH)},dist);
  ${flat ? `float n=noise(vec2(at.y*.42,at.x*4.))*.6+noise(vec2(at.y*1.5,at.x*9.+3.))*.4;
  // The two waves at the sides last longer than the foam between them. None has a straight edge.
  x+=(noise(vec2(at.y*.3,at.x>0.?3.:17.))-.5)*.34;
  float edge=smoothstep(.5,.78,x)*(1.-smoothstep(.8,.98,x)),middle=1.-smoothstep(.1,.7,x);
  float a=(edge*exp(-age*.06)*.6+middle*exp(-age*.1)*.8)*smoothstep(.34,.8,n+.22*exp(-age*.16))*at.w*far;
  gl_FragColor=vec4(hourScreen(vec3(.74,.79,.81),vec3(0.,1.,0.),1.),min(.75,a));`
  : `float n=noise(vec2(at.y*.34,at.x*1.6+age*.1))*.55+noise(vec2(at.y*.9,at.x*3.6))*.3+noise(vec2(at.y*2.1,at.x*7.))*.15;
  float a=exp(-x*x*2.6)*(1.-smoothstep(.75,1.,x))*smoothstep(.1,.62,n+.35*exp(-age*.5))*exp(-age*.07)*(1.-smoothstep(${f(SMOKE * 0.6)},${f(SMOKE)},age))*at.w*far;
  gl_FragColor=vec4(hourScreen(vec3(.1,.1,.11),normalize(beamWay+vec3(0.,.8,0.)),1.),min(.8,a));`}
 }`,
});
let smoky = null, foamy = null;

function strip(count, material, order) {
  const g = new T.BufferGeometry(), index = [];
  for (const [name, size] of [["position", 3], ["way", 3], ["mark", 4], ["run", 1]]) g.setAttribute(name, new T.BufferAttribute(new Float32Array(count * 2 * size), size).setUsage(T.DynamicDrawUsage));
  for (let i = 0; i < count - 1; i++) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3);
  g.setIndex(index);
  const mesh = new T.Mesh(g, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = order;
  // points: [x, y, z, half the width, seconds, strength, metres run]
  mesh.lay = (points) => {
    const { position, way, mark, run } = g.attributes;
    points.forEach(([x, y, z, wide, age, power, far], i) => {
      const a = points[Math.max(0, i - 1)], b = points[min(points.length - 1, i + 1)];
      for (const k of [0, 1]) {
        position.setXYZ(2 * i + k, x, z, -y);
        way.setXYZ(2 * i + k, a[0] - b[0], a[2] - b[2], b[1] - a[1]);
        mark.setXYZW(2 * i + k, k ? 1 : -1, wide, age, power);
        run.setX(2 * i + k, far);
      }
    });
    for (const a of [position, way, mark, run]) a.needsUpdate = true;
    mesh.visible = points.some((p) => p[5] > 0.02);
  };
  return mesh;
}

// back(seconds) tells where the boat was so long ago, or null. funnel is its place in the model
// from the middle of the boat, with the height of its top.
export function createTrail({ scene, back, funnel: { s, top, r }, beam }) {
  smoky ??= ribbon(false);
  foamy ??= ribbon(true);
  const smoke = strip(30, smoky, 3), wake = strip(41, foamy, 1);
  scene.add(wake, smoke);
  return {
    hide() { smoke.visible = wake.visible = false; },
    // water is the level of the bay. The answer is whether anything still moves.
    lay(water, clock) {
      let live = false;
      const puffs = [], foam = [];
      for (let i = 0; i < 30; i++) {
        const age = SMOKE * (i / 29) ** 1.7, p = back(age);
        if (!p) break;
        live ||= !!p.speed;
        // The fires burn low at the wharf.
        const pull = 0.35 + 0.65 * min(1, Math.abs(p.speed) / 4);
        puffs.push([p.x + s * cos(p.yaw) + WIND[0] * age, p.y + s * sin(p.yaw) + WIND[1] * age, water + top + 3.4 * (1 - exp(-age * 0.5)) + 0.16 * age, r * 0.9 + 0.75 * sqrt(age) + 0.08 * age, age, pull, (p.gone + (clock - age) * 1.1) * 0.4]);
      }
      for (let i = 0; i < 41; i++) {
        const age = WAKE * (i / 40) ** 1.4, p = back(age);
        if (!p) break;
        live ||= !!p.speed;
        const fast = min(1, Math.abs(p.speed) / 6.5);
        foam.push([p.x, p.y, water + 0.07, beam * 0.6 + 0.2 * age * fast, age, fast ** 1.5, p.gone]);
      }
      if (puffs.length === 30) smoke.lay(puffs); else smoke.visible = false;
      if (foam.length === 41) wake.lay(foam); else wake.visible = false;
      return live;
    },
  };
}
export { REACH };

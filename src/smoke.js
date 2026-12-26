import * as T from "three";
import { light, lightGLSL } from "./daylight.js";
export const noise = `float hash(vec2 p){
 vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
`;
// Soft, wind-sheared plume. Align to the camera about the vertical only.
const soft = () => new T.ShaderMaterial({
  transparent: true,
  side: T.DoubleSide,
  depthWrite: false,
  uniforms: { ...light, drift: { value: 0 }, tone: { value: new T.Vector3(0.116, 0.124, 0.157) }, reach: { value: 225 }, body: { value: 0.78 }, wide: { value: 1 }, billow: { value: 0 } },
  vertexShader: `
 varying vec2 coord;
 varying float dist;
 void main(){
  coord=uv;
  vec4 center=modelViewMatrix*vec4(0.,position.y,0.,1.);
  center.x+=position.x;
  dist=-center.z;
  gl_Position=projectionMatrix*center;
 }`,
  fragmentShader: `
 varying vec2 coord;
 varying float dist;
 uniform float drift,reach;
 uniform vec3 tone;
 uniform float body,wide,billow;
 ${noise}${lightGLSL} void main(){
  float t=coord.y;
  vec2 p=coord*5.-vec2(0.,drift*.21);
  float n=noise(p)+.5*noise(p*2.1)+.25*noise(p*4.7)+.13*noise(p*9.8);
  float x=(coord.x-.5+.28*t*t+.075*t*(n-.75))/((.014+t*.23)*wide+billow*.24*(1.-exp(-t*16.)));
  float opacity=exp(-x*x*1.6)*mix(.34+.4*n,1.3*smoothstep(.4,1.35,n+.5*exp(-t*14.))*exp(-t*1.6)*smoothstep(0.,.2,coord.x)*smoothstep(1.,.8,coord.x),billow)*(1.-smoothstep(.02,.91,t))*(1.-smoothstep(reach*.2,reach,dist));
  gl_FragColor=vec4(hourScreen(tone,normalize(beamWay+vec3(0.,.8,0.)),1.),min(.9,opacity*body));
 }`,
});
const card = () => new T.PlaneGeometry(29, 21).translate(0, 10.5, 0);
// The thin blue smoke of open wood fires. They stand still when nobody looks, and take their
// time from the clock.
export function hearths(scene) {
  const list = [], g = card(), mat = soft(), { tone, reach, body, wide, drift } = mat.uniforms;
  tone.value.set(0.3, 0.33, 0.39), reach.value = 1100, body.value = 0.5, wide.value = 1.5;
  const black = soft(), dark = black.uniforms;
  dark.tone.value.set(0.05, 0.052, 0.06), dark.reach.value = 6000, dark.body.value = 1.5, dark.wide.value = 1.5, dark.billow.value = 1;
  let seen;
  return {
    add([x, y, z, size, coal], burning) {
      const m = new T.Mesh(g, coal ? black : mat);
      m.position.set(x, z, -y), m.scale.setScalar(size), (m.visible = burning());
      m.renderOrder = 2;
      scene.add(m), list.push([m, burning]);
    },
    update(year) {
      if (!list.length) return;
      drift.value = dark.drift.value = (performance.now() / 1000) % 3600;
      if (year !== seen) for (const [m, burning] of list) m.visible = burning();
      seen = year;
    },
  };
}
export function plume(scene) {
  const mat = soft(), g = card();
  const m = new T.Mesh(g, mat);
  m.position.set(-420.774, -35.68, 540.189);
  scene.add(m);
  const works=m.clone();
  works.position.set(-585.536,-38.714,906.685);
  works.scale.setScalar(.75);
  scene.add(works);
  // The Western Mill on Lake Union, built in 1882. In BY its smoke is white, 100 m high and
  // seen from 2 km away. The mill is LU1157 of the later town.
  const pale = mat.clone();
  Object.assign(pale.uniforms, light);
  pale.uniforms.tone.value.set(0.78, 0.8, 0.84), pale.uniforms.reach.value = 6000, pale.uniforms.body.value = 0.95, pale.uniforms.wide.value = 4;
  const western = new T.Mesh(g, pale);
  western.position.set(872, -31, -1716), western.scale.setScalar(5);
  scene.add(western);
  return (dt, burning = true, year = 0) => {
    m.visible = works.visible = burning;
    western.visible = burning && year > 1882.6 && year < 1888.27;
    pale.uniforms.drift.value += dt * 0.3;
    mat.uniforms.drift.value += dt;
  };
}

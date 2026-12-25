// Rain and snow around the eye. The drops fill a box that goes along with it, and lie over the
// finished picture. So a walker who stands still sees them fall without the town being drawn
// again. The depths of the picture hide them behind walls, and a map of what lies overhead
// keeps them from falling through a roof.
import * as T from "three";
import { light } from "./daylight.js";

const DROPS = 7000, WIDE = 26, HIGH = 13;

export function rainfall(roof) {
  const g = new T.InstancedBufferGeometry(), scene = new T.Scene();
  g.setAttribute("position", new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  let seed = 1880;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  g.setAttribute("drop", new T.InstancedBufferAttribute(Float32Array.from({ length: 4 * DROPS }, rand), 4));
  g.instanceCount = DROPS;
  const uniforms = {
    falling: light.falling, flakes: light.flakes, skyLow: light.skyLow,
    roof: roof.map, toRoof: roof.into,
    time: { value: 0 }, depths: { value: null }, pixel: { value: new T.Vector2() }, eye: { value: new T.Vector3() },
  };
  const mesh = new T.Mesh(g, new T.ShaderMaterial({
    uniforms, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide,
    vertexShader: `
uniform highp sampler2DShadow roof;
uniform mat4 toRoof;
uniform float falling,flakes,time;
uniform vec3 eye;
uniform vec2 pixel;
attribute vec4 drop;
varying vec2 st;
varying float snow,clear;
void main(){
  const vec3 BOX=vec3(${WIDE}.,${HIGH}.,${WIDE}.);
  st=vec2(position.x*2.,position.y);
  // The first of the drops are flakes, as many as there is snow in the rain.
  float rank=fract(drop.w*7.13);
  snow=step(rank,flakes-.001);
  clear=0.;
  gl_Position=vec4(2.,2.,2.,1.);
  if(drop.w>mix(.16+.84*falling,.1+.9*falling,snow))return;
  vec3 way=mix(vec3(.9,-8.6-2.*drop.y,.5),vec3(.45,-1.15-.4*drop.y,.25),snow);
  vec3 p=drop.xyz*BOX+way*time;
  p.xz+=snow*.35*vec2(sin(time*1.1+drop.w*61.),cos(time*.9+drop.w*47.));
  p=eye+mod(p-eye+BOX*.5,BOX)-BOX*.5;
  vec3 over=(toRoof*vec4(p,1.)).xyz;
  if(texture(roof,vec3(over.xy,over.z-.0008))<.5)return;
  vec3 to=p-eye;
  float d=length(to),wide=mix(.0032+.0022*falling,.021+.013*drop.x,snow),least=d*pixel.y*1.25;
  // What is thinner than a pixel becomes fainter instead.
  clear=min(1.,wide/least)*smoothstep(.35,1.1,d)*(1.-smoothstep(.36,.5,d/BOX.x));
  wide=max(wide,least);
  if(snow>.5){
    vec3 side=normalize(cross(to,vec3(0.,1.,.001))),up=normalize(cross(side,to));
    p+=side*position.x*wide+up*(position.y-.5)*wide;
  }else p+=normalize(cross(way,to))*position.x*wide-way*position.y*(.022+.018*falling);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`,
    fragmentShader: `
uniform sampler2D depths;
uniform vec2 pixel;
uniform vec3 skyLow;
varying vec2 st;
varying float snow,clear;
void main(){
  if(gl_FragCoord.z>texture2D(depths,gl_FragCoord.xy*pixel).r)discard;
  float a=snow>.5?.92*smoothstep(1.,.45,length(vec2(st.x,st.y*2.-1.))):.48*(1.-st.x*st.x)*smoothstep(0.,.3,st.y)*smoothstep(1.,.6,st.y);
  gl_FragColor=vec4(min(skyLow*mix(1.12,1.3,snow)+.03,1.),a*clear);
}`,
  }));
  mesh.frustumCulled = false;
  scene.add(mesh);
  return {
    get any() { return light.falling.value > 0.012; },
    // Over the picture that was just drawn, whose depths lie in a texture.
    draw(renderer, camera, depths) {
      uniforms.time.value = (performance.now() / 1000) % 3600;
      uniforms.depths.value = depths;
      renderer.getDrawingBufferSize(uniforms.pixel.value);
      uniforms.pixel.value.set(1 / uniforms.pixel.value.x, 1 / uniforms.pixel.value.y);
      uniforms.eye.value.copy(camera.position);
      const { autoClear } = renderer;
      renderer.autoClear = false;
      renderer.render(scene, camera);
      renderer.autoClear = autoClear;
    },
  };
}

// The stars of the night, as they stood over the town at the hour. The file is made by
// python3 -m seattle.tools.stars. Without it the night has none.
import * as T from "three";
import { light } from "./daylight.js";
import { MOON_SIZE } from "./moon.js";
import { sunTrail } from "./sunTrail.js";

const RAD = Math.PI / 180;
export function starMesh(bytes, pixels = 1) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), n = bytes.byteLength / 6;
  const place = new Float32Array(3 * n), look = new Float32Array(2 * n);
  for (let i = 0; i < n; i++) {
    const ra = (view.getUint16(6 * i, true) / 65536) * 360 * RAD, dec = (view.getInt16(6 * i + 2, true) / 32767) * 90 * RAD;
    place.set([Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)], 3 * i);
    look.set([bytes[6 * i + 4] * 0.03 - 1.5, bytes[6 * i + 5] * 0.01 - 0.4], 2 * i);
  }
  const shape = new T.BufferGeometry();
  shape.setAttribute("position", new T.BufferAttribute(place, 3));
  shape.setAttribute("look", new T.BufferAttribute(look, 2));
  const mesh = new T.Points(shape, new T.ShaderMaterial({
    name: "Stars",
    uniforms: { heaven: light.heaven, starLight: light.starLight, moonWay: light.moonWay, moonFace: light.moonFace, rush: sunTrail.uniforms.rush, pixels: { value: pixels } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `uniform mat3 heaven;uniform vec3 moonWay,moonFace;uniform float starLight,rush,pixels;attribute vec2 look;varying vec3 tint;varying float size;
  void main(){
    vec3 v=heaven*position;
    float bright=pow(10.,-.13*(look.x-1.2)),low=smoothstep(.015,.32,v.y);
    size=clamp(2.1+2.1*bright,2.3,7.5);
    // Faint ones come out last, and only high up, where there is less air before them.
    float shows=smoothstep(.0,.55,starLight*1.25-.09*max(0.,look.x))*(.12+.88*low);
    vec3 warm=mix(vec3(.72,.83,1.),vec3(1.,.95,.86),smoothstep(-.1,.7,look.y));
    tint=mix(warm,vec3(1.,.74,.5),smoothstep(.8,1.7,look.y))*min(1.3,1.15*bright)*shows*(1.-rush);
    gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*v,1.)).xyww;
    gl_PointSize=size*pixels;
    // None shines through the dark part of the moon.
    if(starLight<=.001||v.y<0.||moonFace.x>0.&&distance(v,moonWay)<${MOON_SIZE})gl_Position=vec4(2.,2.,2.,1.);
  }`,
    fragmentShader: `varying vec3 tint;varying float size;
  void main(){
    float d=length(gl_PointCoord-.5)*2.;
    gl_FragColor=vec4(tint*(exp(-d*d*4.)-.018),1.);
    if(d>1.)discard;
  }`,
  }));
  mesh.name = "Stars";
  mesh.frustumCulled = false;
  mesh.onBeforeRender = (renderer) => { mesh.material.uniforms.pixels.value = renderer.getPixelRatio(); };
  // Before the hills, so that these hide what has set behind them.
  mesh.renderOrder = -2;
  return mesh;
}

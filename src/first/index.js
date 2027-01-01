// The first ground of the town, as it lay from 1851 on, until each place was filled or graded.
// build.mjs bakes it with bake.js. The ground of 1878 leaves out what this one covers.
import * as T from "three";
import { clearing, early, firstGLSL } from "../clearing.js";
import { grass } from "../grass.js";
import { headlamp } from "../headlamp.js";
import { streetLight } from "../streetLight.js";
import { light as hours } from "../daylight.js";
import { light, place } from "../later/ground/shader.js";
import { tide } from "../tide.js";
import { before, DONE, LEFT, OVER, PLAN, SAWDUST, TRODDEN } from "./land.js";
import * as works from "./works.js";
import { surface, unpackFirst } from "./surface.js";

const { x: X, y: Y, wide, high, cell } = PLAN, N = wide * high;

const vertexShader = `
attribute vec3 rise;
attribute vec3 cover;
attribute vec3 older;
attribute vec2 lean;
varying vec3 at;
varying vec3 up;
varying vec3 share;
${place}
float since(float a,float b){return smoothstep(a,b,today);}
void main(){
 // rise: the height of 1878, and the years from and until which the place came to it.
 float up1=smoothstep(rise.y,mix(rise.y,rise.z,${DONE}),today-1850.);
 // Before the mill the tide stream was open, and only the village and its ways were bare.
 float open=1.-since(${SAWDUST.map((v) => v.toFixed(2)).join(",")}),worn=since(${TRODDEN.map((v) => v.toFixed(2)).join(",")});
 at=vec3(position.x,-position.z,mix(position.y,rise.x,up1)-open*older.x);
 up=normalize(mix(normal,vec3(lean,sqrt(max(.01,1.-dot(lean,lean)))),open));
 share=vec3(cover.x*(1.-open),max(cover.y,older.z*open),max(cover.z*worn,older.y*(1.-since(${LEFT.map((v) => v.toFixed(2)).join(",")}))));
 gl_Position=projectionMatrix*viewMatrix*vec4(at.x,at.z,-at.y,1.);
}`;
const covered = `
uniform float today;
varying vec3 up;
varying vec3 share;
`;
const fragmentShader = `
${light}${grass}${covered}${firstGLSL}
void main(){
 if(at.z<tideline||!firstGround(at.xy))discard;
 vec3 v=vec3(cameraPosition.x,-cameraPosition.z,cameraPosition.y)-at,n=normalize(up);
 float depth=length(v),close=1.-smoothstep(8.,30.,depth);
 float grit=noise(at.xy*4.),patches=unevenness(),fine=noise(at.xy*18.7)+.56*noise(at.xy*39.8);
 float sky=.55+.5*n.z-.1*n.x-.06*n.y;
 vec3 col=grass(patches,grit)*1.05;
 // Brush, ferns and the litter of the woods in between.
 col=mix(col,vec3(.021,.019,.013)*(.5+.9*noise(at.xy*2.3)),.65*smoothstep(.45,.75,noise(at.xy*.13+3.)+.2*patches));
 // Clay where the bank is steep.
 col=mix(col,vec3(.056,.049,.043)*(.45+.5*grit+.35*noise(vec2(at.x+at.y,at.z*5.))),smoothstep(.86,.62,n.z+.1*patches));
 // Trampled earth between the houses.
 float trod=smoothstep(.25,.75,share.z+.35*patches);
 float rain=smoothstep(.61,.92,noise(at.xy*.66)+.27*patches+.1);
 vec3 soil=vec3(.043,.037,.033)*(.45+.5*grit+.4*noise(at.xy*vec2(6.8,5.3)));
 soil+=vec3(.048,.066,.106)*.3*rain*(.23+grit);
 col=mix(col,soil,.92*trod);
 // Sawdust from the mill.
 float dust=smoothstep(.2,.7,share.x+.45*patches+.2*(grit-.5));
 vec3 chips=vec3(.083,.062,.038)*(.55+.35*grit+.35*noise(at.xy*vec2(1.9,2.7)));
 chips*=1.-.45*smoothstep(.55,.85,noise(at.xy*.5+7.));
 col=mix(col,chips,dust*(1.-.45*trod));
 // The salt marsh: rushes in tufts, bleached by the winter, and wet mud between them.
 float reeds=smoothstep(.3,.7,share.y+.3*patches);
 float tuft=noise(at.xy*vec2(2.9,2.3)),blade=noise(at.xy*vec2(17.,5.)+tuft*4.);
 vec3 rush=mix(vec3(.018,.021,.012),vec3(.078,.069,.038),smoothstep(.25,.85,tuft*.6+blade*.45))*(.6+.6*grit);
 float pan=smoothstep(.62,.78,noise(at.xy*.21)*.7+noise(at.xy*.9)*.35);
 rush=mix(rush,vec3(.017,.018,.021)+vec3(.02,.03,.05)*noise(at.xy*1.7),pan);
 rush=mix(rush,vec3(.02,.019,.02),smoothstep(-54.52,-54.62,at.z));
 col=mix(col,rush,reeds);
 // The beach: gravel, sand and a line of drift, dark below the last tide.
 float shore=(1.-reeds)*(1.-smoothstep(-53.95,-53.65,at.z+.25*patches));
 vec3 sand=mix(vec3(.03,.026,.023),vec3(.078,.066,.054),.6*grit+.4*noise(at.xy*9.))*(.75+.35*fine);
 sand=mix(sand,vec3(.017,.018,.02)*(.7+.5*fine)+vec3(.012,.018,.03)*rain,1.-smoothstep(-54.5,-54.2,at.z+.1*patches));
 sand*=1.-.5*smoothstep(.55,.8,noise(at.xy*vec2(1.3,1.7)))*(1.-smoothstep(.04,.16,abs(at.z+53.98+.12*patches)));
 col=mix(col,sand,shore);
 col*=1.+close*(fine-.78)*.55;
 gl_FragColor=seen(col*sky,n);
}`;

export function* createFirst(bytes, viewer) {
  const data = unpackFirst(bytes);
  yield;
  const land = surface(data), { heights, years, cover } = data;
  const position = new Float32Array(3 * N), rise = new Float32Array(3 * N), index = [], days = new Float32Array(2 * N);
  for (let j = 0, k = 0; j < high; j++) for (let i = 0; i < wide; i++, k++) {
    if (k % 40000 === 39999) yield;
    position.set([X + i * cell, heights[2 * k] / 100, -(Y + j * cell)], 3 * k);
    rise.set([heights[2 * k + 1] / 100, years[2 * k] / 500 - 50, years[2 * k + 1] / 500 - 50], 3 * k);
    if (!land.inside(i, j)) continue;
    index.push(k, k + 1, k + wide + 1, k, k + wide + 1, k + wide);
    days.set([land.until(i, j) - 1850, 1], 2 * k);
  }
  yield;
  const map = new T.DataTexture(Uint16Array.from(days, T.DataUtils.toHalfFloat), wide, high, T.RGFormat, T.HalfFloatType);
  map.needsUpdate = true;
  early.firstDays.value = map;
  // Only the corners that a face uses.
  const used = new Map(), order = index.map((k) => used.get(k) ?? (used.set(k, used.size), used.size - 1)), list = [...used.keys()];
  const pick = (a, n) => { const out = new a.constructor(n * list.length); list.forEach((k, i) => { for (let c = 0; c < n; c++) out[n * i + c] = a[n * k + c]; }); return out; };
  yield;
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(pick(position, 3), 3));
  geometry.setAttribute("rise", new T.BufferAttribute(pick(rise, 3), 3));
  geometry.setAttribute("cover", new T.BufferAttribute(pick(cover, 3), 3, true));
  // The slope over 4 m, in the frame of the map, in 1856 and before the mill.
  const up = new Float32Array(3 * list.length), lean = new Float32Array(2 * list.length), older = new Float32Array(3 * N), h = (k) => heights[2 * k] / 100;
  for (let k = 0; k < N; k++) {
    if (k % 20000 === 19999) yield;
    older.set(before(X + (k % wide) * cell, Y + Math.floor(k / wide) * cell, h(k)), 3 * k);
  }
  yield;
  const slope = (z, k) => new T.Vector3((z(k - 1) - z(k + 1)) / (2 * cell), (z(k - wide) - z(k + wide)) / (2 * cell), 1).normalize();
  for (const [i, k] of list.entries()) {
    if (i % 10000 === 9999) yield;
    const n = slope(h, k), m = slope((q) => h(q) - (older[3 * q] || 0), k);
    up.set([n.x, n.y, n.z], 3 * i);
    lean.set([m.x, m.y], 2 * i);
  }
  yield;
  geometry.setAttribute("older", new T.BufferAttribute(pick(older, 3), 3));
  geometry.setAttribute("lean", new T.BufferAttribute(lean, 2));
  geometry.setAttribute("normal", new T.BufferAttribute(up, 3));
  geometry.setIndex(order);
  geometry.computeBoundingSphere();
  const material = new T.ShaderMaterial({
    uniforms: { ...tide, ...headlamp, ...streetLight, ...hours, ...clearing, ...early, visibility: viewer.material.uniforms.visibility },
    vertexShader, fragmentShader, side: T.DoubleSide,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = "First ground";
  viewer.scene.add(mesh);
  yield;
  viewer.forest(data.trees);
  yield;
  const built = works.build((x, y) => land.height(x, y, 1856.2) ?? viewer.terrain.height(x, y), viewer, data.trees);
  return { ...land, extend: (town) => land.extend(town, works), mesh, works: built, update: (year) => (built.visible = mesh.visible = year < OVER) };
}

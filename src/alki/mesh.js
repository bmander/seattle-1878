// Draws the ground of Alki Point in place of the coarse relief there, and its trees.
import * as T from "three";
import { marsh, opened, trees } from "./ground.js";

const SEA = -54.65;
// What the shader of the relief in horizon.js needs besides, see wild() there. `land` is how far the
// forest of a place is gone, how wet it is, and `tidal` its height above high water.
export const vertex = `uniform float today;attribute vec2 land;varying vec2 soil;varying vec3 p;
void main(){p=position;soil=vec2(smoothstep(0.,2.5,today-land.x),land.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
export const fragment = `
varying vec2 soil;
vec3 shored(vec3 col,vec3 p,float h,float light,float tuftAt){
  vec2 at=vec2(p.x,-p.z);
  float tuft=tuftAt*.6+noise(at*.83)*.4,shade=.8+.5*light;
  // Under the firs lie salal, fern and needles.
  vec3 floor_=mix(vec3(.052,.06,.042),vec3(.125,.122,.078),tuft)*shade;
  col=mix(col,lifted(floor_),(1.-smoothstep(9.,16.,h))*(1.-.5*smoothstep(300.,1400.,length(p-cameraPosition))));
  col=mix(col,lifted(turf(at,light)),smoothstep(.25,.75,soil.x+.35*(tuft-.5)));
  // Sedge and standing water behind the beach.
  float wet=smoothstep(.3,.7,soil.y+.4*(noise(at*.09)-.5));
  vec3 sedge=mix(vec3(.105,.125,.062),vec3(.27,.265,.135),smoothstep(.2,.9,noise(at*vec2(2.7,1.3))*.6+.4*tuft))*shade;
  sedge=mix(sedge,vec3(.13,.155,.185),smoothstep(.6,.72,noise(at*.055+3.)));
  col=mix(col,lifted(sedge),wet);
  // Sand above, with the wrack of the last tide in a line, and stones and weed below.
  float grit=noise(at*3.1)*.5+noise(at*11.)*.5,edge=h+.45*(noise(at*.12)-.5);
  vec3 sand=mix(vec3(.225,.207,.18),vec3(.31,.287,.25),grit)*(.74+.42*light);
  vec3 stones=mix(vec3(.12,.118,.113),vec3(.225,.213,.19),smoothstep(.3,.75,grit))*(.74+.42*light);
  vec3 beach=mix(stones,sand,smoothstep(-.7,.35,edge));
  beach*=1.-.42*smoothstep(.16,.04,abs(edge-.62-.18*noise(at*.31)))*smoothstep(.35,.6,noise(at*1.7));
  beach=mix(beach,beach*vec3(.62,.7,.55),smoothstep(-.9,-2.2,edge)*smoothstep(.42,.62,noise(at*.23)));
  inland=max(smoothstep(1.35,2.,edge),wet*step(.9,h));
  return mix(lifted(beach),col,inland);
}
`;

export function draw(point, terrain) {
  const { xs, ys, h, height } = point, wide = xs.length, n = wide * ys.length;
  const pos = new Float32Array(3 * n), land = new Float32Array(2 * n), index = [];
  for (let j = 0, k = 0; j < ys.length; j++) for (let i = 0; i < wide; i++, k++) {
    const z = SEA + h[k];
    pos.set([xs[i], z, -ys[j]], 3 * k);
    land.set([opened(xs[i], ys[j], z), marsh(xs[i], ys[j])], 2 * k);
    if (i && j) index.push(k - wide - 1, k - wide, k, k - wide - 1, k, k - 1);
  }
  const shape = new T.BufferGeometry();
  shape.setAttribute("position", new T.BufferAttribute(pos, 3));
  shape.setAttribute("land", new T.BufferAttribute(land, 2));
  shape.setIndex(index);
  const mesh = new T.Mesh(shape, terrain);
  mesh.name = "Alki Point";
  // The trees by squares of 300 m, so that only those in the view are drawn.
  const groves = new Map();
  for (const row of trees(point)) {
    const key = Math.floor(row[0] / 300) + "," + Math.floor(row[1] / 300);
    (groves.get(key) ?? groves.set(key, []).get(key)).push(row);
  }
  return { mesh, shape, groves: [...groves.values()], height };
}

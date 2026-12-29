// What floats among the meshes of 1878, whose corners the bake has put where they lie at high tide.
// The shader lets them down with the water. A ship comes to rest upright on the ground when there is
// too little of it, as they did on the flats, and the logs of a raft lie each as the ground does.
import * as T from "three";
import { lives } from "./lives.js";
import { ROOTS, SEA, tideGLSL } from "./tide.js";

const WIDE = 256, EACH = -99, BEACH = -199, SUNK = 0.6; // metres that a hull stands in the mud with
// For each owner how low it can go, in metres above high tide: 0 for what does not float at all, and EACH
// where every corner asks the ground for itself. The log rafts and two boats of foreshore.py belong to the
// beach below Front Street (BEACH), and a few logs off the peninsula to nobody. Those go by their place.
// They lie in one texture behind the bottom before the town, for the shader of the town has none to spare, see clearing.js.
// The bottom is in metres above high tide, on cells of TEXEL metres from the corner PATCH on.
const PATCH = [-1000, -1240, 720, 1640], TEXEL = 8, ACROSS = PATCH[2] / TEXEL, ROWS = PATCH[3] / TEXEL, FIRST = ROWS * WIDE;
const table = (data) => Object.assign(new T.DataTexture(data, WIDE, data.length / WIDE, T.RedFormat, T.FloatType), { needsUpdate: true });
export const afloat = { rests: { value: table(new Float32Array(FIRST + WIDE)) } };
// Where a hull comes to rest in the mud, or lower than any water where no ground is known.
export const aground = (bedAt, x, y, deep = SUNK) => (bedAt?.(x, y) ?? SEA - 40) + deep;
export const lowest = (id, [x, y], bedAt) => (id === "beach" ? BEACH : id.startsWith("raft:") ? EACH : id.startsWith("ship:") ? Math.min(-0.001, aground(bedAt, x, y) - SEA) : 0);

// Whether something of an owner, by its number, goes up and down with the water.
export const restOf = (owner) => afloat.rests.value.image.data[FIRST + owner];
export const floats = (owner) => restOf(owner) < 0;

export function launch(city, bedAt) {
  const some = Object.entries(city.things ?? {}).filter(([, { at }]) => at).map(([id, { at }]) => [lives.number(id), lowest(id, at, bedAt)]).filter(([, low]) => low < 0);
  const rows = 1 + Math.floor(some.reduce((most, [i]) => Math.max(most, i), 0) / WIDE), data = new Float32Array(FIRST + WIDE * rows);
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < ACROSS; i++) data[j * WIDE + i] = bedAt(PATCH[0] + (i + 0.5) * TEXEL, PATCH[1] + (j + 0.5) * TEXEL) - SEA;
  for (const [i, low] of some) if (i) data[FIRST + i] = low;
  afloat.rests.value.dispose();
  afloat.rests.value = table(data);
}

// at: a corner in the axes of the town. kind: what it shows, see shaders.js. Kind 39 is that of piles, which
// ended just below the high tide and go down into the ground now.
// Float textures are not everywhere smooth, so four places of the bottom are mixed by hand.
export const afloatGLSL = tideGLSL + `
uniform sampler2D rests;
float bottom(vec2 at){
 vec2 q=(at-vec2(${PATCH[0]}.,${PATCH[1]}.))/${TEXEL}.-.5;
 ivec2 most=ivec2(${ACROSS - 1},${ROWS - 1}),i=ivec2(floor(q));
 if(i.x<0||i.y<0||i.x>=most.x||i.y>=most.y)return -99.;
 vec2 f=q-floor(q);
 return mix(mix(texelFetch(rests,i,0).r,texelFetch(rests,i+ivec2(1,0),0).r,f.x),mix(texelFetch(rests,i+ivec2(0,1),0).r,texelFetch(rests,i+ivec2(1,1),0).r,f.x),f.y);
}
float settled(float owner,vec3 at,float kind){
 bool pile=abs(kind-39.)<.5,log=at.z>-55.03&&at.z<-54.2;
 int i=int(owner+.5),row=i/${WIDE}+${ROWS};
 float low=row<textureSize(rests,0).y?texelFetch(rests,ivec2(i%${WIDE},row),0).r:0.;
 if(low<-150.)low=(at.x<-380.||(at.x<-361.&&at.y>-300.))&&(log||(at.y>-380.&&at.y<-332.&&at.x>-400.))?${EACH}.:0.;
 else if(i==0&&log&&at.z<-54.3&&at.x<-440.&&at.x>-620.&&at.y<-770.&&at.y>-960.&&(pile||kind==16.||kind==22.||kind==23.))low=${EACH}.;
 if(low<0.){
  if(low<-90.)low=min(-.001,bottom(at.xy)+.25);
  return at.z+max(tideline-(${SEA.toFixed(2)}),low);
 }
 return pile&&at.z<${(SEA - 0.05).toFixed(2)}?min(at.z,${ROOTS}.):at.z;
}`;

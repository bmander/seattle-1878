// The grass of the town, one colour for every lawn, lot, bank and verge: the campus,
// Belltown and the streets south of them. Needs noise() and the position at. The
// relief in horizon.js takes the same turf on past the edge of the town.
// In summer it is dry, see season.js.
import { seasonGLSL } from "./season.js";
export const grass = seasonGLSL + `
// Uneven ground, from about -.7 to .7 over a few metres.
float unevenness(){return noise(at.xy*.31)+.48*noise(at.xy*1.41)-.74;}
vec3 grass(float patches,float grit){
 float sod=noise(at.xy*vec2(3.7,1.54))*.46+.54*noise(at.xy*.83);
 float straw=smoothstep(.2,.94,sod+patches*.3);
 return mix(vec3(.008,.013,.015),vec3(.041,.043,.032),straw)*(.48+.54*noise(at.xy*vec2(6.8,5.3))+.43*grit)*sward(sod);
}
`;

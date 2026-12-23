import { Vector3, Vector4 } from "three";
// The headlamp of the engine that one drives, an oil flame in a reflector. All
// shaders share it, in the coordinates of the scene. Without power it is not lit.
export const headlamp = { headlight: { value: new Vector4() }, headway: { value: new Vector3(1, 0, 0) } };
export const beam = `
uniform vec4 headlight;
uniform vec3 headway;
// The paint of a face is what it shows of the dusk, with the blue taken out.
const vec3 PAINT=vec3(11.,9.5,6.3);
vec3 beam(vec3 at,vec3 n){
 vec3 d=headlight.xyz-at;
 float r=dot(d,d);
 d*=inversesqrt(r+.01);
 float c=-dot(d,headway),face=dot(n,d);
 // A soft cone, and a little that spills past the edge of the reflector.
 float cone=smoothstep(.85,.992,c)+.012*smoothstep(-.3,.9,c);
 // Ballast and rough boards catch the light that skims along them.
 return vec3(1.9,1.13,.5)*headlight.w*cone*(.34*smoothstep(-.08,.06,face)+.66*max(0.,face))*65./(65.+r)*smoothstep(4200.,500.,r);
}
// A colour ready for the screen, as the lamp shows it.
vec3 relit(vec3 col,vec3 at,vec3 n){
 col=pow((col+.055)/1.055,vec3(2.4));
 return 1.055*pow(col*(1.+beam(at,n)*PAINT),vec3(1./2.4))-.055;
}
`;

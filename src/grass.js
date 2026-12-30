// The grass of the town, one colour for every lawn, lot, bank and verge: the campus,
// Belltown and the streets south of them. Needs noise() and the position at. The
// relief in horizon.js takes the same turf on past the edge of the town.
// In summer it is dry, see season.js.
// From near by one sees more than the colour of a lawn, see lawn below.
import { seasonGLSL } from "./season.js";

// Open ground close to the eye. Every size of detail goes away before it is finer than a
// pixel, and beyond some forty metres nothing of it is left, so that the views from afar stay as
// they were. Needs noise() and hash().
export const lawn = `
#ifndef LAWN
#define LAWN
// How much ground a pixel covers, in metres. Call it outside of any branch.
float footprint(vec2 p){float a=length(dFdx(p)),b=length(dFdy(p));return pow(min(a,b),.62)*pow(max(a,b),.38)+.0005;}
float finer(vec2 q,float often,float foot){return mix(smoothstep(.16,.84,noise(q*often)),.5,smoothstep(.3,.95,foot*often));}
float close(float foot){return 1.-smoothstep(.04,.34,foot);}
// Pale stones, one in some of the cells of a grid. Gives how much of one is here, and its tone.
vec2 pebble(vec2 p,float size,float share,float foot){
 vec2 q=p/size,i=floor(q);
 float luck=hash(i+3.7);
 if(luck<1.-share)return vec2(0.);
 vec2 c=.3+.4*vec2(hash(i+11.3),hash(i+23.9)),d=fract(q)-c;
 float r=length(d*vec2(1.,1.2+.6*hash(i+41.)))+.05*noise(p*3.7/size);
 return vec2((1.-smoothstep(.17,.2+.7*foot/size,r))*(1.-smoothstep(.25,.8,foot/size)),hash(i+7.1));
}
// What the colour of the grass is multiplied by.
vec3 blades(vec2 p,float foot){
 float near=close(foot);
 if(near<=0.)return vec3(1.);
 // Tufts lean three ways, each few hands' breadths another one.
 vec2 bent=p+.05*vec2(noise(p*3.1),noise(p.yx*3.3+5.));
 float sod=finer(bent*mat2(.8,.6,-.6,.8),4.3,foot),tuft=finer(bent+7.,11.7,foot),fine=finer(p,67.,foot);
 vec2 a=bent*mat2(.98,.19,-.19,.98),b=bent*mat2(.42,.91,-.91,.42),c=bent*mat2(-.57,.82,-.82,-.57);
 float way=noise(p*3.3+3.),blade=.5;
 if(foot<.034)blade=mix(way<.4?noise(a*vec2(63.,11.)):way<.6?noise(b*vec2(63.,11.)):noise(c*vec2(63.,11.)),.5,smoothstep(.009,.034,foot));
 float light=1.+1.*(tuft-.5)+1.3*(blade-.5)+.7*(fine-.5)+.6*(sod-.5);
 vec3 by=vec3(max(.2,light));
 // Clover and moss, straw of the last year, and places where the earth shows.
 float clover=smoothstep(.52,.72,noise(p*.61+9.)*.75+.25*tuft),straw=smoothstep(.5,.78,noise(p*1.13+31.)*.55+.45*blade),earth=smoothstep(.63,.8,noise(p*.87+57.)*.62+.38*sod);
 by*=mix(vec3(1.),vec3(.72,1.05,.74),.8*clover);
 by*=mix(vec3(1.),vec3(1.75,1.42,.95),.7*straw*(1.-clover));
 by*=mix(vec3(1.),vec3(1.2,.86,.8)*(.6+.8*fine),.55*earth);
 vec2 stone=pebble(p,.21,.05,foot);
 by=mix(by,vec3(3.1,2.7,2.9)*(.55+.6*stone.y),stone.x*.85);
 return mix(vec3(1.),by,near);
}
// The same for gravel and earth that is walked on.
vec3 grains(vec2 p,float foot){
 float near=close(foot);
 if(near<=0.)return vec3(1.);
 float a=finer(p*mat2(.8,.6,-.6,.8),3.1,foot),b=finer(p*mat2(.6,.8,-.8,.6)+3.,27.,foot),c=finer(p,83.,foot);
 vec3 by=vec3(max(.3,1.+.22*(a-.5)+.4*(b-.5)+.9*(c-.5)));
 by*=mix(vec3(1.05,1.,.95),vec3(.93,1.,1.07),noise(p*1.9));
 vec2 small=pebble(p,.052,.34,foot),big=pebble(p+9.,.17,.09,foot);
 by=mix(by,vec3(1.5)*(.5+.9*small.y),.7*small.x);
 by=mix(by,vec3(1.75,1.7,1.65)*(.5+.7*big.y),.85*big.x);
 return mix(vec3(1.),by,near);
}
#endif
`;
export const grass = seasonGLSL + lawn + `
// Uneven ground, from about -.7 to .7 over a few metres.
float unevenness(){return noise(at.xy*.31)+.48*noise(at.xy*1.41)-.74;}
vec3 grass(float patches,float grit){
 float sod=noise(at.xy*vec2(3.7,1.54))*.46+.54*noise(at.xy*.83);
 float foot=footprint(at.xy),straw=smoothstep(.2,.94,sod+patches*.3);
 // Close to the eye the broad patches are fainter, and the blades take their place.
 straw=mix(straw,.3+.4*straw,.8*close(foot));
 return mix(vec3(.008,.013,.015),vec3(.041,.043,.032),straw)*(.48+.54*noise(at.xy*vec2(6.8,5.3))+.43*grit)*sward(sod)*blades(at.xy,foot);
}
// A single blade that stands in it, all of one tone from 0 to 1.
vec3 stalk(float tone){
 return mix(vec3(.008,.013,.015),vec3(.041,.043,.032),.5+.4*tone)*sward(noise(at.xy*.83));
}
`;

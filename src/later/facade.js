// The walls and roofs of the later town. A building has few triangles. Boards,
// bricks, windows, doors and shop fronts are drawn here from the place on the
// wall, and fade to their average before they become smaller than a pixel. The
// light, the haze and the glass are those of shaders.js.
import * as T from "three";
import { light } from "../daylight.js";
import { air } from "../horizon.js";
import { beam, headlamp } from "../headlamp.js";
import { streetGLSL, streetLight } from "../streetLight.js";
import { ROOTS, SEA, tide, tideGLSL } from "../tide.js";
import { DOOR, PAINTS, SHOP, WAGON, WINDOWS, paint, surface, windowStyle } from "./styles.js";
import { LIVE } from "./customers.js";
import { MOST, PAINT, SERVICE, SURFACE } from "./wiring.js";

const f = (v) => (Number.isInteger(v) ? v + "." : String(v));
// The paints, and below them what each window is, a row for each four numbers. They lie in a texture and
// not in the text of the shader. As tables of constants they took most of what a graphics card promises
// for all constants and uniforms together, and more with every new window. One that takes no more draws
// none of these houses, without a word. See test/check-textures.mjs.
const all = Object.values(WINDOWS), WIDE = Math.max(all.length, Object.keys(PAINTS).length);
const ROWS = [
  Object.values(PAINTS),
  all.map((q) => [q.w, q.h, q.sill, q.head]),
  all.map((q) => [q.group, q.gap, q.casing, q.deep]),
  all.map((q) => [q.across, q.up, q.hood, q.kind]),
];
const vocabulary = new T.DataTexture(new Float32Array(4 * WIDE * ROWS.length), WIDE, ROWS.length, T.RGBAFormat, T.FloatType);
ROWS.forEach((row, j) => row.forEach((list, i) => vocabulary.image.data.set(list, 4 * (j * WIDE + i))));
vocabulary.needsUpdate = true;
const tables = `
uniform highp sampler2D vocabulary;
vec3 painted(int i){return texelFetch(vocabulary,ivec2(min(i,${Object.keys(PAINTS).length - 1}),0),0).rgb;}
vec4 windowed(int i,int row){return texelFetch(vocabulary,ivec2(i,row),0);}
`;
const S = (name) => `${surface(name)}`;

// Where a corner is at this tide. What floats is marked by a width below zero, see build.js. What was drawn to
// end at the water goes on down into the ground. The mirror of the bay shows nothing from below the tide.
const letDown = tideGLSL + `
uniform int seaPass;
attribute vec4 face;
vec3 letDown(vec3 p){
 if(face.z<0.)p.y+=(face.w<0.?1.+face.w*.01:1.)*(tideline-(${SEA.toFixed(2)}));
 else if(p.y<${(SEA + 0.01).toFixed(2)})p.y=${ROOTS}.;
 if(seaPass<0)p.y=max(p.y,tideline);
 return p;
}`;
export const vertexShader = letDown + `
attribute vec4 look;
attribute vec4 bays;
attribute vec4 rest;
attribute vec2 life;
uniform float now;
uniform float service[${MOST + 1}];
uniform vec3 live[${MOST + 1}];
varying vec3 at;
varying vec4 wall;
flat varying vec4 kind;
flat varying vec4 plan;
flat varying vec4 more;
flat varying float power;
flat varying vec3 grid;
void main(){
 vec3 p=letDown(position);
 at=vec3(p.x,-p.z,p.y);
 wall=face*.01;if(wall.z<0.){wall.z=-wall.z-1.;wall.w=max(wall.w,0.);}kind=look;plan=bays;more=rest;
 // The bits that the surface and the paint leave free tell when the electric light came, see wiring.js.
 int surf=int(look.x+.5),tone=int(look.y+.5),began=surf/${SURFACE}+8*(tone/${PAINT});
 kind.x=float(surf%${SURFACE});kind.y=float(tone%${PAINT});
 power=began==0?0.:now>=service[began]?1.:.5;grid=live[began];
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 // What does not stand at the date has no place on the screen.
 if(now<life.x||now>=life.y)gl_Position=vec4(2.,2.,2.,1.);
}`;

const pattern = `
float hash(vec2 p){
 vec3 p3=fract(p.xyx*vec3(.1031,.103,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
// The share of a pixel of width w round x that lies between a and b.
float span(float x,float a,float b,float w){return clamp((min(x+.5*w,b)-max(x-.5*w,a))/w,0.,1.);}
float under(float d,float w){return clamp(.5-d/w,0.,1.);}
// How far p lies outside an opening of half width a and height h.
float gate(vec2 p,float a,float h,float head){
 float side=abs(p.x)-a,low=-p.y;
 if(head>4.5){
  float r=.3*a;vec2 c=vec2(abs(p.x)-a+r,p.y-h+r);
  return min(c.x,c.y)>0.?length(c)-r:max(max(side,low),p.y-h);
 }
 if(head>3.5){
  float b=.78*a;
  return p.y>h-b?(length(vec2(p.x/a,(p.y-h+b)/b))-1.)*b:max(side,low);
 }
 if(head<.5)return max(max(side,low),p.y-h);
 if(head<1.5){
  float r=.26*a,R=(a*a+r*r)/(2.*r);
  return p.y>h-r?max(side,length(p-vec2(0.,h-R))-R):max(side,low);
 }
 if(head<2.5)return p.y>h-a?length(p-vec2(0.,h-a))-a:max(side,low);
 float y=h-a*1.732;
 return p.y>y?length(vec2(abs(p.x)+a,p.y-y))-2.*a:max(side,low);
}
`;

// The skin of a face: what its paint is multiplied by. Lines fade into their mean.
const skin = `
vec3 skin(int s,vec2 q,vec2 fw,vec3 paint,float seed,vec3 n,out float relief){
 relief=1.;
 if(s==${S("clapboard")}){
  float run=q.y*6.7,detail=1.-smoothstep(.19,.93,fw.y*6.7);
  float lap=1.-smoothstep(.033,.155,fract(run)),lip=smoothstep(.84,.98,fract(run));
  paint*=1.+detail*(.145*lip-.54*lap+.134*(hash(vec2(floor(run),seed))-.5))-.04*(1.-detail);
  float butt=hash(vec2(floor(run),seed+3.))*4.;
  float joint=span(fract((q.x+butt)*.21)*4.76,0.,.012,max(fw.x,.004))*detail;
  return paint*(1.-.5*joint)*(.93+.12*noise(vec2(q.x*2.,q.y*42.)));
 }
 if(s==${S("shingles")}||s==${S("scales")}||s==${S("roof")}||s==${S("slateroof")}){
  bool round=s==${S("scales")},roof=s>=${S("roof")};
  float per=roof?5.45:round?5.6:6.6,wide=roof?5.9:round?5.6:7.4;
  float v=q.y*per,u=q.x*wide+(round||s==${S("slateroof")}?.5*mod(floor(v),2.):hash(vec2(floor(v),.31)));
  float f=1.-smoothstep(.21,.88,max(fw.y*per,fw.x*wide*.8));
  vec2 c=fract(vec2(u,v));
  float shake=hash(floor(vec2(u,v))+seed);
  float seam=max(1.-smoothstep(.018,.13,c.y),.7*(1.-smoothstep(.02,.09,min(c.x,1.-c.x))));
  if(round)seam=smoothstep(.0,.09,length(vec2(c.x-.5,max(0.,.55-c.y)))-.42);
  float age=roof?.72+.5*noise(q*vec2(.5,.17)+seed)+.22*noise(q*vec2(3.,.9)):1.;
  relief=1.-.5*f*seam;
  return paint*age*(1.+f*(.5*(shake-.5)-.55*seam)-.1*(1.-f));
 }
 if(s==${S("boards")}||s==${S("deck")}){
  float per=s==${S("deck")}?5.:3.9,x=q.x*per,f=1.-smoothstep(.2,.9,fw.x*per);
  float seam=1.-smoothstep(.03,.1,abs(fract(x)-.5)*-1.+.5);
  float tone=hash(vec2(floor(x),seed));
  float grain=noise(vec2(q.x*31.,q.y*1.2+tone*9.))*.6+.4*noise(vec2(q.x*83.,q.y*4.));
  return paint*(1.+f*(.4*(tone-.5)-.62*seam)-.07*(1.-f))*(.72+.5*mix(.5,grain,1.-smoothstep(.01,.06,fw.x)));
 }
 if(s==${S("brick")}){
  float row=q.y*13.3,u=q.x*4.6+.5*mod(floor(row),2.);
  float f=1.-smoothstep(.27,.91,max(fw.y*13.3,fw.x*4.6));
  float mortar=max(1.-smoothstep(.05,.15,fract(row)),1.-smoothstep(.015,.07,fract(u)));
  paint*=mix(1.,.78+.44*hash(floor(vec2(u,row))+seed),f);
  return mix(paint,paint*.5+.035,mortar*f+.17*(1.-f))*(.9+.2*noise(q*.45+seed));
 }
 if(s==${S("ashlar")}||s==${S("rustic")}||s==${S("rubble")}){
  bool rough=s!=${S("ashlar")};
  float high=s==${S("rubble")}?.3:rough?.46:.36,row=q.y/high;
  float shift=hash(vec2(floor(row),seed)),wide=high*(1.7+.9*shift);
  float u=q.x/wide+shift*3.;
  float f=1.-smoothstep(.12,.6,max(fw.y/high,fw.x/wide));
  vec2 c=fract(vec2(u,row));
  vec2 edge=min(c,1.-c)*vec2(wide,high);
  float joint=1.-smoothstep(.008,rough?.045:.024,min(edge.x,edge.y));
  float tone=hash(floor(vec2(u,row))+seed);
  float rock=noise(q*vec2(8.,11.)+tone*40.)*.6+.4*noise(q*vec2(23.,27.));
  float close=1.-smoothstep(.03,.14,fw.y);
  paint*=mix(1.,.78+.42*tone,f);
  // Rock faces catch the sky on their upper half.
  if(rough)paint*=1.+close*(.75*(rock-.5)+.34*(smoothstep(.0,.5,c.y)-.62));
  return paint*(1.-.6*joint*f-.06*(1.-f));
 }
 if(s==${S("corrugated")}||s==${S("tinroof")}){
  bool wave=s==${S("corrugated")};
  float per=wave?13.:1.9,x=q.x*per,f=1.-smoothstep(.2,.8,fw.x*per);
  float line=wave?.5+.5*sin(x*6.283):1.-smoothstep(.03,.07,min(fract(x),1.-fract(x)));
  float sheet=hash(floor(vec2(q.x*1.3,q.y*.42))+seed);
  float rust=smoothstep(.52,.9,noise(q*vec2(1.7,.6)+seed)*.7+.3*noise(q*vec2(9.,2.)));
  paint=mix(paint*(.8+.36*sheet),vec3(.15,.066,.036),.55*rust);
  return paint*(1.+f*(wave?.6*(line-.5):.45*line));
 }
 if(s==${S("log")}||s==${S("crib")}){
  float row=q.y/.29,c=fract(row),f=1.-smoothstep(.2,.8,fw.y/.29);
  float tone=hash(vec2(floor(row),seed));
  float round=sqrt(max(0.,1.-pow(2.*c-1.,2.)));
  paint*=mix(.72,.25+.85*round*(.75+.4*c),f)*(.8+.4*tone);
  // The butts of the ties that hold a crib.
  if(s==${S("crib")}){
   vec2 e=vec2(fract(q.x/2.2+.5*mod(floor(row),2.))-.5,c-.5)*vec2(2.2,.29);
   if(mod(floor(row),2.)>.5)paint=mix(paint,vec3(.2,.155,.115)*(.6+.5*tone),under(length(e)-.13,max(fw.x,.01))*f);
  }
  return paint*(.8+.35*noise(vec2(q.x*1.1,q.y*31.)));
 }
 if(s==${S("tarroof")})return paint*(.7+.6*noise(q*.9+seed)+.25*noise(q*9.));
 if(s==${S("timber")})return paint*(.62+.45*noise(vec2(q.x*21.,q.y*1.3)+seed)+.25*noise(q*vec2(61.,4.)));
 if(s==${S("mat")}){
  // Stalks of cattail side by side, sewn through every two or three inches. A mat is 4 feet 9 inches long, and each has its age.
  float x=q.x*62.,f=1.-smoothstep(.2,.9,fw.x*62.),tone=hash(vec2(floor(q.x/1.45+seed),seed));
  float stalk=sqrt(max(0.,1.-pow(2.*fract(x)-1.,2.))),sewn=1.-smoothstep(.0,.009,abs(fract(q.y/.065)-.5)*.065);
  paint*=mix(.72,.34+.72*stalk*(.8+.35*hash(vec2(floor(x),seed))),f)*(.72+.45*tone);
  paint*=1.-.4*sewn*(1.-smoothstep(.01,.05,fw.y));
  return paint*(.82+.34*noise(vec2(q.x*2.3,q.y*.8)+seed));
 }
 if(s==${S("canvas")}){
  float c=span(abs(fract(q.x*1.6)-.5),0.,.25,max(fw.x*1.6,.001));
  return paint*mix(vec3(.4,.2,.16),vec3(1.),c)*(.86+.2*noise(q*3.));
 }
 if(s==${S("castiron")})return paint*(.86+.22*noise(q*vec2(5.,1.7)));
 if(s==${S("coal")})return vec3(.016)*(.4+1.6*noise(q*7.));
 return paint*(.9+.17*noise(q*vec2(2.,1.1)+seed));
}
`;

const glazing = `
// The light of the hour on the face at hand, see daylight.js, and the sun that reaches it.
vec3 hour=vec3(1.);
float sunlit=0.;
// power is 1 when the lamps of the house are electric by now, and a half while they wait for the
// current. A lamp of oil or gas is a small yellow flame.
// Those of 1886 had sixteen candles each. People who had only known flames called their light a
// clear white one, and so it is drawn, though on a photograph it would be yellow too.
flat varying float power;
#define current step(.75,power)
const vec3 CLEAR=vec3(1.62,1.28,.86);
// What the station sends just now, see customers.js: how bright a lamp is against what it should be, the
// share of them that is whole, and the share of the people who have lit a flame since the current failed.
flat varying vec3 grid;
#define dead step(grid.x,.02)
// A thread of carbon that gets too little turns red before it goes dark.
vec3 carbon(float b){float c=min(1.,b);return CLEAR*b*vec3(1.,mix(.3,1.,pow(c,.45)),mix(.05,1.,pow(c,.7)));}
// Old sash glass and the light behind it, after the windows of the town.
vec3 glass(vec2 uv,vec3 n,vec3 V,float phase,float lit,float shop,float sharp){
 vec3 ray=reflect(-V,n);
 float refl=smoothstep(-.04,.22,ray.z+.065*(noise(ray.xy*17.)-.5));
 float ripple=.76+.19*noise(uv*vec2(3.,4.)+phase*9.);
 vec3 reflection=mix(vec3(.0015,.002,.0031),vec3(.022,.034,.061),refl)*ripple;
 float fresnel=pow(1.-clamp(abs(dot(V,n)),0.,1.),3.);
 vec3 col=reflection*(.63+1.37*fresnel)+vec3(.0015,.0018,.0021);
 if(other>0.){
  float hit=max(0.,dot(vec3(ray.x,ray.z,-ray.y),beamWay));
  col=col*hour+flash(hit)*sunlit;
  // Late at night most of the rooms go dark, one after another.
  if(fract(phase*17.3)*.98>awake)lit=0.;
 }
 float on=current;
 if(on>.5){
  if(dead>.5){on=0.;if(fract(phase*29.7)>=grid.z)lit=0.;}
  else if(fract(phase*53.1)>grid.y)lit=0.;
 }
 if(lit<.5){
  // Curtains and blinds show a little even in a dark room.
  float blind=smoothstep(.02,.05,uv.y-(.5+.62*fract(phase*7.3)));
  float drape=smoothstep(.27,.4,abs(uv.x-.5))*step(.45,fract(phase*3.7));
  return col+vec3(.012,.0125,.0135)*hour*max(blind,drape*.6)*(1.-shop);
 }
 float t=abs(uv.x-.5);
 float fold=.7+.3*sin(uv.x*47.+phase*5.+uv.y*.55);
 float curtain=smoothstep(.29,.43,t+.072*sin(uv.y*4.1+phase))*(.34+.54*phase)*(1.-shop);
 float shade=1.-.67*smoothstep(.79,.82,uv.y+phase*.31)*(1.-shop);
 vec2 off=uv-vec2(.3+phase*.42,mix(.41+.23*phase,.8,shop));
 float bulb=1./(1.+dot(off,off)*12.);
 vec3 amber=mix(vec3(.208,.066,.019),vec3(.95,.581,.21),bulb);
 // It reaches the corners of the room, and one lamp is like the other.
 if(on>.5)amber=carbon(grid.x)*mix(.36,1.,bulb);
 amber*=mix(1.,mix(.75,fold*.53,sharp),curtain)*shade;
 return col+amber*mix(.44+.86*phase,.92+.16*phase,on)*(.86+.2*noise(uv*vec2(5.,3.)+phase*5.))*lampLight;
}
// Sash bars: across and up are the panes of one sash.
float bars(vec2 p,float a,float h,vec2 panes,vec2 fw){
 vec2 g=vec2((p.x+a)/(2.*a),fract(p.y/h*2.))*panes;
 vec2 size=vec2(2.*a,.5*h)/panes,d=abs(fract(g+.5)-.5)*size;
 vec2 inside=step(vec2(.5),g)*step(g,panes-.5);
 float t=.017;
 return max(inside.x*span(d.x,-t,t,fw.x),inside.y*span(d.y,-t,t,fw.y));
}
`;

const scene = `
varying vec3 at;
varying vec4 wall;
flat varying vec4 kind;
flat varying vec4 plan;
flat varying vec4 more;
uniform float visibility;
uniform sampler2D glyphs;
`;

export const fragmentShader = `
${scene}
${tables}
${air}
${beam}
${streetGLSL}
${pattern}
${skin}
${glazing}
void main(){
 vec3 eye=vec3(cameraPosition.x,-cameraPosition.z,cameraPosition.y);
 vec3 v=eye-at,V=normalize(v);
 float depth=length(v);
 vec3 n=normalize(cross(dFdx(at),dFdy(at)));
 int s=int(kind.x+.5);
 vec2 q=wall.xy,fw=max(fwidth(q),vec2(1.e-4));
 float W=wall.z,H=wall.w,seed=kind.w,house=floor(seed/8.);
 int trimByte=int(kind.z+.5);
 vec3 paint=painted(int(kind.y+.5)),trim=painted(trimByte&31);
 int foot=trimByte>>5;
 float ao=1.,relief=1.;
 // What is seen of a face is paint in the light of the dusk, share solid, and extra.
 float solid=1.;
 vec3 extra=vec3(0.);
 int flags=int(more.z+.5);
 float shine=0.;
 if(other>0.){
  vec3 to=vec3(n.x,n.z,-n.y);
  sunlit=sunlitAt(vec3(at.x,at.z,-at.y),to);
  hour=hourOn(to,sunlit);
 }

 if(false){
#ifdef SCREENS
 }else if(s==${S("screen")}){
  // A rail, a fringe or a lattice: holes in one face.
  int p=int(plan.x+.5);
  float cover=0.,y=q.y;
  if(p==0||p==6){
   float step1=p==0?.125:.16,thick=p==0?.042:.022;
   float x=abs(fract(q.x/step1)-.5)*step1;
   float turned=p==0?thick*(.75+.5*abs(sin(y/H*9.4))):thick;
   cover=span(x,-.5*turned,.5*turned,fw.x)*2.;
   cover=max(cover,max(span(y,H-.07,H,fw.y),span(y,.08,.14,fw.y)));
  }else if(p==1){
   float x=abs(fract(q.x/.09)-.5)*.09;
   cover=2.*span(x,-.013,.013,fw.x);
   cover=max(cover,2.*span(x,-.026,.026,fw.x)*span(y,.4*H,.6*H,fw.y));
   cover=max(cover,max(span(y,H-.05,H,fw.y),span(y,0.,.045,fw.y)));
  }else if(p==2){
   float x=fract(q.x/.34)-.5,r=length(vec2(x*.34,y-.45*H));
   cover=max(span(y,0.,.05,fw.y),span(abs(r-.27*H),-.02,.02,fw.y)*2.);
   cover=max(cover,2.*span(abs(x)*.34,-.014,.014,fw.x)*step(y,H*(1.-1.3*abs(x))));
  }else if(p==3){
   vec2 g=vec2(q.x+y,q.x-y)/.16;
   vec2 d=abs(fract(g)-.5)*.16;
   cover=max(2.*span(d.x,-.024,.024,1.4*fw.x),2.*span(d.y,-.024,.024,1.4*fw.x));
  }else if(p==4){
   float bay=max(1.,floor(W/2.6+.5)),x=fract(q.x/W*bay)*W/bay,w=W/bay;
   float a=abs(y/H-x/w)*H,b=abs(y/H-1.+x/w)*H;
   cover=span(min(a,b),-.09,.09,max(fw.x,fw.y));
  }else if(p==5){
   float x=abs(fract(q.x/.14)-.5)*.14;
   cover=2.*span(x,-.036,.036,fw.x)*step(y,H-.7*max(0.,x-.0));
   cover=max(cover,.8*max(span(y,.25*H,.25*H+.06,fw.y),span(y,.72*H,.72*H+.06,fw.y)));
  }else if(p==7){
   // Saw-tooth boards along a verge or an eave.
   float x=abs(fract(q.x/.17)-.5)*2.;
   cover=under(-(y-H*.62*(1.-x)),fw.y);
   cover*=1.-under(length(vec2((x-1.)*.085,y-.62*H))-.03,fw.y);
  }else{
   // The web of a truss: posts, slants and two booms.
   float bay=max(1.,floor(W/3.+.5)),x=fract(q.x/W*bay),w=W/bay;
   float slant=abs(y/H-x)*min(w,H)*.8,post=min(x,1.-x)*w;
   cover=max(max(span(y,0.,.24,fw.y),span(y,H-.24,H,fw.y)),max(span(slant,-.1,.1,fw.x),span(post,-.1,.1,fw.x)));
  }
  cover=clamp(cover,0.,1.);
  float grid=hash(floor(gl_FragCoord.xy)+.5);
  if(cover<mix(.5,.12+.76*grid,smoothstep(.02,.07,max(fw.x,fw.y))))discard;
  paint*=.94+.1*noise(q*3.);
#endif
 }else if(s==${S("letters")}){
  // One letter with the board behind it. The place is that in the atlas.
  vec2 uv=wall.xy*100./32767.;
  float ink=texture2D(glyphs,uv).r;
  paint=mix(paint*(.88+.2*noise(at.xy*3.+at.z)),trim,smoothstep(.36,.62,ink));
 }else if(s==${S("lamp")}){
  // An open fire is as bright by day.
  solid=0.;extra=paint.r>paint.g*2.5?vec3(1.7,.72,.17)*(.55+.45*noise(q*23.)):power>.25&&power<.75?vec3(.02,.02,.018):(current>.5?carbon(grid.x)*1.5+vec3(.02)*dead:vec3(2.,1.58,.69)*.75)*max(.12,lampLight);
 }else if(s==${S("lamplit")}){
  // Indoors, by the lamps of the house.
  paint*=.86+.24*noise(q*vec2(2.7,1.9)+seed);
  if(int(kind.y+.5)==${paint("plank")}){
   // Boards, each of its own tone, with a dark joint between them.
   float board=q.x*4.6,fine=1.-smoothstep(.2,.7,fwidth(board));
   paint*=mix(1.,(.84+.3*hash(vec2(floor(board),seed)))*(1.-.6*smoothstep(.45,.49,abs(fract(board)-.5))),fine);
  }
  float up=.62+.38*abs(n.z);
  // One lantern, until the current comes.
  extra=paint*up*(current*(1.-dead)>.5?carbon(grid.x)*.55:vec3(.13,.062,.02))*lampLight;
 }else if(s==${S("glass")}){
  // A plain pane, or a whole glazed wall with bars. The share of lit rooms counts.
  float bay=max(plan.x,1.),row=max(plan.y,1.);
  vec2 g=q/max(vec2(W,H),vec2(.01))*vec2(bay,row),c=fract(g);
  vec2 room=floor(g);
  vec2 size=vec2(W/bay,H/row),e=min(c,1.-c)*size;
  float frame=max(under(e.x-.03,fw.x),under(e.y-.03,fw.y));
  float phase=hash(vec2(floor(room.x*.34)+seed,room.y+4.8));
  extra=glass(c,n,V,phase,step(phase*.999,more.w/255.),1.,1.);
  solid=frame;extra*=1.-frame;paint=trim;
 }else if(s==${S("piles")}){
  // Seen under a deck: rows of piles, with the dark behind them.
  float each=2.4,x=(fract(q.x/each)-.5)*each,lean=.05*sin(floor(q.x/each)*7.);
  float d=abs(x+lean*q.y)-.16,f=under(d,fw.x);
  float back=(fract(q.x/each+.37)-.5)*each;
  float far=under(abs(back)-.12,fw.x)*.45;
  float round=1.-.5*pow(clamp(abs(x+lean*q.y)/.16,0.,1.),2.);
  float brace=under(abs(fract((q.x+q.y*1.25)/9.6)-.5)*7.6-.09,fw.x)*.8*step(-3.6,q.y)*step(q.y,-.5);
  float cap=span(q.y,-.42,-.05,fw.y);
  paint=mix(paint*.045,paint*.34,far);
  paint=mix(paint,painted(int(kind.y+.5))*round*(.8+.4*noise(vec2(q.x*9.,q.y*1.3))),max(f,max(brace*.7,cap)));
  paint*=1.-.5*smoothstep(-53.4,-54.6,at.z);
 }else{
  bool upright=W>0.;
  int skinned=s;
  float weather=.86+.2*noise(q*vec2(.72,.3)+house)+.09*noise(at.xy*.53+at.z*2.1);
  float ns=plan.y,nb=plan.x,G=more.x*.05;
  int ground=int(more.y+.5)&15,mark=int(more.y+.5)>>4;
  bool gable=upright&&q.y>H,below=upright&&q.y<0.;
  vec3 own=paint;
  if(upright){
   if((flags&4)!=0&&gable)skinned=${S("scales")};
   if((flags&8)!=0&&!gable&&q.y>G)skinned=${S("shingles")};
   // The upper floor often had a second colour.
   if(((flags&4)!=0&&gable)||((flags&8)!=0&&q.y>G))paint=mix(paint,trim,.0)*vec3(.82,.8,.78);
  }
  if(below){
   if(foot==0){skinned=${S("rubble")};paint=vec3(.2,.19,.18);}
   else if(foot==1||foot==6){skinned=${S("brick")};paint=painted(${Object.keys(PAINTS).indexOf("darkbrick")});}
   else if(foot==2){skinned=${S("boards")};paint=painted(${Object.keys(PAINTS).indexOf("weathered")})*.62;}
   else if(foot==5){skinned=${S("crib")};paint=painted(${Object.keys(PAINTS).indexOf("pile")});}
   else if(foot==3||foot==4){skinned=${S("plain")};paint=vec3(.014);}
   if(foot<7)weather*=.8;
  }
  if(s==${S("roof")}||s==${S("slateroof")}||s==${S("tinroof")}||s==${S("tarroof")}){
   // Boards on the under side of the eaves.
   if(n.z<-.02){skinned=${S("deck")};paint=trim*.5;ao=.62;}
   else paint*=.82+.5*hash(vec2(house,7.));
  }
  paint=skin(skinned,q,fw,paint,seed,n,relief)*weather;

  if(below&&foot==3){
   // Lattice between brick piers.
   vec2 d=abs(fract(vec2(q.x+q.y,q.x-q.y)/.19)-.5)*.19;
   float slat=clamp(2.*span(d.x,-.022,.022,1.4*fw.x)+2.*span(d.y,-.022,.022,1.4*fw.x),0.,1.);
   float pier=under(abs(fract(q.x/2.4)-.5)*-2.4+1.2-.2,fw.x);
   paint=mix(mix(vec3(.012),trim*.8,slat),vec3(.2,.075,.05),pier);
   paint=mix(paint,trim,span(q.y,-.16,0.,fw.y));
  }
  if(below&&foot==4){
   float each=2.3,x=(fract(q.x/each)-.5)*each;
   float post=under(abs(x)-.1,fw.x),slant=under(abs(fract((q.x+q.y)/(2.*each))-.5)*2.*each*.7-.05,fw.x);
   paint=mix(vec3(.01),vec3(.13,.1,.075)*(.7+.5*noise(vec2(q.x*19.,q.y))),max(post,.7*slant*step(q.y,-.9)));
   paint=mix(paint,vec3(.15,.12,.09),span(q.y,-.3,0.,fw.y));
  }
  if(upright&&!below){
   float each=ns>1.5?(H-G)/(ns-1.):H,first=ns>1.5?G:H;
   float k=q.y<first?0.:min(ns-1.,1.+floor((q.y-first)/each));
   float base=k>.5?first+(k-1.)*each:0.,room=k>.5?each:first,y=q.y-base;
   bool masonry=s==${S("brick")}||s==${S("ashlar")}||s==${S("rustic")};
   bool shopped=ground==1&&k<.5&&!gable;
   // Boards at the corners, over the footing and below the eave.
   if((flags&1)!=0){
    float edge=min(q.x,W-q.x);
    float board=under(edge-.13,fw.x)*step(q.y,H);
    float line=max(span(q.y,-.02,.2,fw.y),gable?0.:span(q.y,H-.24,H+.1,fw.y));
    if((flags&4)!=0||(flags&16)!=0)line=max(line,span(q.y,H-.1,H+.14,fw.y));
    float b=max(board,line);
    paint=mix(paint,trim*.93,b);
    ao*=1.-.3*span(q.y,H-.31,H-.24,fw.y)*(gable?0.:1.)-.2*span(edge,.13,.16,fw.x);
   }
   if((flags&16)!=0&&ns>1.5&&k>.5&&!gable){
    // A belt at each floor, of boards or of stone.
    float t=masonry?.2:.17,belt=span(y,-.02,t,fw.y);
    paint=mix(paint,trim*(masonry?.95:.93)*(.9+.16*noise(q*vec2(2.,9.))),belt);
    ao*=1.+.25*span(y,t-.05,t,fw.y);
   }
   if((flags&16)!=0&&ns>1.5&&!gable)ao*=1.-.42*span(room-y,.02,.12,fw.y);
   float cell=W/max(nb,1.),i=clamp(floor(q.x/cell),0.,max(0.,nb-1.));
   if((flags&32)!=0&&nb>.5&&!gable&&!shopped){
    // Piers between the bays stand forward of the wall.
    float x=abs(q.x-cell*floor(q.x/cell+.5)),p=min(.42,.16*cell);
    float on=under(x-p,fw.x);
    ao*=1.+.1*on-.4*span(x,p,p+.07,fw.x);
    paint=mix(paint,paint*1.06,on);
    // Imposts, a course of stone at the springing.
    if(trimByte>0)paint=mix(paint,trim*.9,on*span(y,room*.7,room*.7+.16,fw.y)*step(.5,k));
   }
   // The openings.
   vec4 A=vec4(0.),B=vec4(1.,0.,0.,0.),C=vec4(1.,1.,0.,0.);
   vec2 p=vec2(0.);float a=0.,h=0.,cover=0.;
   bool door=false,wagon=false,arcade=false;
   float phaseId=0.;
   if(gable){
    // One, two or three windows in the gable.
    int count=(flags>>6)&3;
    if(count>0){
     A=vec4(.74,1.25,.5,0.);B=vec4(1.,0.,.11,.06);C=vec4(1.,1.,1.,0.);
     float gap=count==3?1.02:1.02,m=float(count),x=q.x-.5*W+.5*gap*m;
     float j=clamp(floor(x/gap),0.,m-1.);
     p=vec2(x-(j+.5)*gap,q.y-H-A.z);a=.5*A.x;h=count==3&&abs(j-1.)>.5?1.05:A.y;phaseId=j+77.;
    }
   }else if(nb>.5&&!shopped&&!(ground==2&&k<float(mark))){
    int w=int((k>.5&&k>ns-1.5?plan.w:plan.z)+.5);
    A=windowed(w,1);B=windowed(w,2);C=windowed(w,3);
    float x=q.x-(i+.5)*cell;
    wagon=ground==4&&k<.5;arcade=ground==5&&k<.5;
    door=ground==3&&k<.5&&int(i+.5)==mark;
    if(wagon){a=.5*min(${f(WAGON.w)},cell-.5);h=min(${f(WAGON.h)},room-.4);A=vec4(1.,h,0.,0.);B=vec4(1.,0.,.14,.12);C=vec4(1.,1.,1.,0.);}
    else if(arcade){a=.5*min(4.4,cell-.95);h=room-.62;A=vec4(1.,h,0.,a<h-1.4?2.:1.);B=vec4(1.,0.,0.,.5);C=vec4(1.,1.,3.,0.);}
    else if(door){a=.5*min(${f(DOOR.w)},cell-.3);h=min(${f(DOOR.h + DOOR.over)},room-.25);A=vec4(1.,h,0.,0.);B=vec4(1.,0.,.13,.12);C=vec4(1.,1.,1.,0.);}
    else if(A.x>0.){
     float whole=B.x*A.x+(B.x-1.)*B.y,fit=min(1.,(cell-.24)/whole);
     // Under a low eave the window sits lower.
     A.z=max(min(A.z,.3),min(A.z,room-A.y-.35));
     h=min(A.y,room-A.z-.3);
     float pitch=fit*(A.x+B.y),j=B.x>1.5?clamp(floor((x+.5*fit*whole+.5*fit*B.y)/pitch),0.,B.x-1.):0.;
     x-=fit*(-.5*whole+.5*A.x)+j*pitch;
     a=h<.3||fit<.35?0.:.5*A.x*fit;
     phaseId=j;cover=B.x*2.*a*h/(cell*room);
    }
    p=vec2(x,y-A.z);
    phaseId+=i*3.+k*41.;
   }
   if(shopped){
    // A front of cast iron or wood: posts, a stall board, plate glass, a row of
    // small lights above it and the band for the name.
    float m=max(1.,floor(W/${f(SHOP)}+.5)),c=W/m,j=min(m-1.,floor(q.x/c)),x=q.x-(j+.5)*c;
    float half1=.5*c-.13,top=G-.62,bar=top-min(.75,.24*G);
    bool way=mark<15&&(int(j+.5)==mark||(m>4.5&&int(mod(j-float(mark)+9.,3.)+.5)==0));
    float phase=hash(vec2(seed+j*3.,11.)),lit=step(hash(vec2(seed*3.+1.,5.)),min(1.,more.w/150.+.3*current));
    vec3 t=vec3(-n.y,n.x,0.);
    vec2 slip=vec2(dot(V,t),V.z)/max(.12,dot(V,n));
    // The glass beside a door slants back to it, 1.25 m deep.
    float deep=.12;bool flank=false,recess=way&&abs(x)<1.35;
    if(recess){
     deep=1.25;
     for(float s1=-1.;s1<2.;s1+=2.){
      float r=.584-s1*slip.x,d=(1.35-s1*x)/max(r,.0001);
      if(r>0.&&d<deep){deep=d;flank=true;}
     }
    }
    vec2 g=vec2(x,y)-slip*deep;
    bool doorway=recess&&!flank;
    float low=doorway?.12:.58;
    float post=under(.5*c-abs(x)-.13,fw.x);
    float frame=max(under(abs(half1-abs(x))-.055,fw.x)*step(g.y,top),
      max(span(g.y,bar-.05,bar+.05,fw.y),span(g.y,low-.07,low+.02,fw.y)));
    float lights=recess?0.:1.-smoothstep(.0,.02,abs(fract(x/.62)-.5)*.62-.012);
    if(!way)frame=max(frame,under(abs(x)-.03,fw.x));
    else frame=max(frame,under(abs(abs(x)-1.35)-.045,fw.x));
    if(flank)frame=max(frame,under(min(deep,1.25-deep)-.07,fw.x));
    if(doorway)frame=max(frame,max(under(abs(g.x)*-1.+.5,fw.x),span(g.y,2.12,2.2,fw.y)));
    frame=max(frame,lights*step(bar,g.y));
    vec2 uv=vec2(g.x/c+.5,(g.y-low)/(top-low));
    vec3 inside=glass(uv,n,V,phase,lit,1.,1.);
    if(lit>.5&&g.y<bar){
     // Goods in the window, then shelves at the back of the shop.
     vec2 w=vec2(x,y)-slip*.7;
     float stack=.35+.85*hash(vec2(floor(w.x*2.6),seed+j))*(.6+.4*sin(w.x*9.));
     float goods=doorway?0.:under(w.y-low-stack*.75,fw.y*2.);
     vec2 b=vec2(x,y)-slip*4.5;
     float shelf=smoothstep(.1,.2,abs(fract(b.y*1.9)-.5))*.5+.5*hash(floor(b*vec2(3.3,1.9)));
     inside*=mix(mix(1.,.5+.7*shelf,.8),.13+.16*hash(floor(w*vec2(5.2,4.))),goods);
    }
    float sheet=step(low,g.y)*step(y,top);
    vec3 iron=trim*(.86+.16*noise(q*4.));
    // Panels under the glass, and the band.
    float panel=span(abs(abs(g.x)-.25*c),-1.,.25*c-.24,fw.x)*span(g.y,.14,.44,fw.y);
    float band=step(top,y);
    float groove=max(span(y,top,top+.05,fw.y),span(y,G-.07,G,fw.y));
    paint=mix(iron,iron*.55,panel*(1.-sheet));
    paint=mix(paint,iron*.8,band);
    float ledge=1.-.5*span(y,top-.12,top,fw.y);
    ao=mix(1.,.72,1.-band)*(1.-.45*groove)*ledge;
    float open=sheet*(1.-max(frame,post));
    if(recess){
     ao*=1.-.3*deep;
     // The floor and the ceiling of the recess.
     if(g.y<0.||g.y>top+.02&&y<top){open=0.;paint=g.y<0.?vec3(.15,.13,.11):iron*.4;ao=.5;}
    }
    paint=mix(paint,iron*1.15,post);
    solid=1.-open;extra=inside*open;
   }else if(a>0.){
    float sd=gate(p,a,h,A.w),wide=max(fw.x,fw.y);
    float lines=1.-smoothstep(.45,1.3,max(fw.x/cell,fw.y/room)*2.2);
    float phase=hash(vec2(seed+floor(phaseId*.5)*1.7,phaseId*.37+4.8));
    float chance=hash(vec2(phaseId*3.1+seed*1.3,seed*.7+floor(phaseId*.21)));
     // At a flat rate by the month nobody saved on lamps.
     float share=more.w>.5?min(1.,more.w/255.+.25*current):0.,lit=step(chance,door||wagon?share*.4:arcade?min(1.,share*1.4):share);
    bool dark=hash(vec2(house,2.6))<.45||C.w>5.5;
    vec3 sash=dark?mix(vec3(.022,.03,.022),vec3(.1,.022,.018),step(.75,hash(vec2(house,9.)))):trim*.86;
    // Hoods and rings first, then the hole in the wall.
    if(B.z>0.){
     float frame=under(sd-B.z,wide)*step(-.02,p.y);
     float sill=span(p.x,-a-B.z-.05,a+B.z+.05,fw.x)*(door||wagon?0.:span(p.y,-.1,0.,fw.y));
     float cap=C.z>.5?span(p.x,-a-B.z-.06,a+B.z+.06,fw.x)*span(p.y,h+B.z,h+B.z+.075,fw.y):0.;
     paint=mix(paint,trim*.95,max(frame,max(sill,cap)));
     ao*=1.-.42*max(span(p.x,-a-B.z,a+B.z,fw.x)*span(p.y,-.17,-.1,fw.y)*(door||wagon?0.:1.),.7*under(abs(sd-B.z-.02)-.02,wide)*step(0.,p.y));
    }else{
     bool ring=C.z>2.5,rough=arcade||s==${S("rustic")};
     float thick=arcade?.62:rough?.4:.24;
     if(ring){
      float spring=A.w>1.5?h-a:h-.26*a;
      float on=under(sd-thick,wide)*step(spring-.02,p.y);
      vec2 c=p-vec2(0.,A.w>1.5?h-a:h-a*(1.+.0676)/.52);
      float r=A.w>1.5?a:a*(1.+.0676)/.52;
      float wedge=fract(atan(c.x,c.y)*r/(rough?.3:.105)+.5),cut=1.-smoothstep(.04,.14,min(wedge,1.-wedge));
      float detail=1.-smoothstep(.02,.1,wide);
      vec3 stone=mix(paint*.86,trim*.95,rough||(flags&16)!=0?1.:0.);
      paint=mix(paint,stone*(1.-.45*cut*detail)*(.9+.25*hash(vec2(floor(atan(c.x,c.y)*r/.3+.5),seed))*detail),on);
      ao*=1.-.3*under(abs(sd-thick)-.02,wide)*step(spring,p.y);
     }
     if(C.z>1.5&&C.z<2.5){
      float lintel=span(p.x,-a-.17,a+.17,fw.x)*span(p.y,h,h+.3,fw.y);
      paint=mix(paint,trim*.95*(.88+.2*noise(q*7.)),lintel);
     }
     if(!arcade){
      float sill=span(p.x,-a-.12,a+.12,fw.x)*span(p.y,-.17,0.,fw.y);
      paint=mix(paint,trim*.98,sill);
      ao*=1.-.45*span(p.x,-a-.12,a+.12,fw.x)*span(p.y,-.25,-.17,fw.y);
     }
    }
    float hole=under(sd,wide);
    if(hole>0.){
     vec3 t=vec3(-n.y,n.x,0.);
     float face1=max(.12,dot(V,n));
     vec2 slip=vec2(dot(V,t),V.z)/face1;
     vec2 g=p-slip*B.w;
     float inner=under(gate(g,a,h,A.w),wide);
     // The jamb and the soffit that the thickness of the wall shows.
     vec3 jamb=(B.z>0.?trim*.8:paint*.8)*(g.y>h-.3*a?.4:g.y<0.?1.15:.75);
     vec3 body=sash;float shade=1.;vec3 pane=vec3(0.);float frame=1.;
     vec2 uv=vec2(g.x/(2.*a)+.5,g.y/h);
     if(door&&(s==${S("boards")}||s==${S("corrugated")}||s==${S("log")})){
      // A door of planks on two ledges.
      body=mix(own,trim,.35)*.62*(1.-.5*span(abs(fract(g.x*5.6)-.5),0.,.05,fw.x*5.6))*(.8+.3*noise(vec2(q.x*22.,q.y*1.5)));
      body*=1.+.35*max(span(g.y,.3,.45,fw.y),span(g.y,h-.55,h-.4,fw.y));
     }else if(door){
      // Four panels, or glass above two, and a light over the door.
      bool glazed=hash(vec2(house,31.))<.6;
      float leaf=min(${f(DOOR.h)},h-.3);
      vec3 stain=hash(vec2(house,17.))<.4?vec3(.14,.07,.038):hash(vec2(house,18.))<.5?vec3(.03,.05,.034):trim*.6;
      body=stain*(.85+.25*noise(vec2(q.x*30.,q.y*2.)));
      float bar=span(g.y,leaf,leaf+.08,fw.y);
      vec2 cellAt=vec2(abs(g.x)-.23*a/.48,g.y);
      float panel=span(cellAt.x,-.15*a/.48,.15*a/.48,fw.x);
      float lowPanel=panel*span(g.y,.2,.85,fw.y),upPanel=glazed?span(g.x,-a+.13,a-.13,fw.x)*span(g.y,1.02,leaf-.14,fw.y):panel*span(g.y,1.02,leaf-.14,fw.y);
      shade=1.-.4*lowPanel;
      float light=span(g.x,-a+.05,a-.05,fw.x)*span(g.y,leaf+.12,h-.05,fw.y);
      float clear=max(light,glazed?upPanel:0.);
      if(!glazed)shade-=.4*upPanel;
      body=mix(body,trim*.85,max(bar,step(leaf,g.y)));
      frame=1.-clear;pane=glass(uv,n,V,phase,lit,0.,0.)*.75;
     }else if(wagon){
      float two=abs(abs(g.x)-.5*a),x=abs(g.x);
      body=mix(trim,own,.55)*.42*(1.-.4*span(abs(fract(g.x*4.5)-.5),0.,.05,fw.x*4.5));
      float brace=under(abs(two*2./a*.5-fract(g.y/h*2.)*.5)*1.2-.05,wide);
      body=mix(body,body*1.5,max(max(brace,under(x-.02,fw.x)*0.),max(under(.12-abs(x-.06),fw.x)*.9,max(span(fract(g.y/h*2.)*h*.5,0.,.14,fw.y),under(a-x-.13,fw.x)))));
      shade=1.-.7*under(x-.012,fw.x);
     }else if(arcade){
      float bar=h-a*(A.w>1.5?1.:.45),low=.5;
      frame=max(max(under(abs(abs(g.x)-.34*a)-.04,fw.x),span(g.y,bar-.09,bar+.05,fw.y)),max(under(-gate(g,a,h,A.w)-.07,wide),1.-step(low,g.y)));
      frame=max(frame,under(abs(g.x)-.02,fw.x)*step(bar,g.y));
      pane=glass(uv,n,V,phase,lit,1.,1.);
      if(lit>.5&&g.y<bar){vec2 b=p-slip*4.;pane*=.55+.6*hash(floor(b*vec2(3.1,2.)));}
      body=painted(${Object.keys(PAINTS).indexOf("bottle")})*1.4;
     }else if(C.w>.5&&C.w<1.5){
      // Iron shutters, a few of them open.
      body=vec3(.075,.07,.068)*(1.+.3*noise(q*3.));
      float leaf=span(abs(g.x),.02,a-.03,fw.x);
      shade=mix(.35,1.,leaf)*(1.-.4*max(span(abs(fract(g.y*1.4)-.5),0.,.05,fw.y*1.4),0.));
      if(chance<.3){frame=under(-gate(g,a,h,A.w)-.05,wide);frame=max(frame,bars(g,a,h,vec2(2.,2.),fw));pane=glass(uv,n,V,phase,lit,0.,0.);shade=1.;}
     }else if(C.w>2.5&&C.w<3.5){
      body=own*.62*(1.-.4*span(abs(fract(g.x*5.)-.5),0.,.05,fw.x*5.));
      shade=1.-.6*under(abs(g.x)-.012,fw.x);
     }else if(C.w>5.5){
      // Casements side by side under a transom with lights of its own, or a sash whose rails meet in a broad band.
      bool sashed=C.w>6.5;
      float low=sashed?.46*h:C.y>.5?.655*h:h+1.,high=sashed?.6*h:low+.12,many=g.y<low?C.x:C.y;
      float x=(g.x+a)/(2.*a)*many,d=abs(fract(x+.5)-.5)*2.*a/many;
      frame=max(under(-gate(g,a,h,A.w)-.08,wide),span(g.y,low,high,fw.y));
      frame=max(frame,step(.5,x)*step(x,many-.5)*span(d,-.06,.06,fw.x));
      shade=1.-.4*span(g.y,low-.07,low,fw.y);
      pane=glass(uv,n,V,phase,lit,0.,lines);
     }else{
      float edge=-gate(g,a,h,A.w),mid=.5*h;
      frame=under(edge-.05,wide);
      if(C.w<4.5){
       frame=max(frame,span(g.y,mid-.03,mid+.035,fw.y));
       shade=1.-.4*span(g.y,mid-.1,mid-.03,fw.y);
      }
      // Small coloured panes round the upper sash of a Queen Anne window.
      if(C.w>3.5&&C.w<4.5&&g.y>mid){
       vec2 e=vec2(a-abs(g.x),min(g.y-mid,h-g.y));
       float line=max(span(e.x,.19,.215,fw.x),span(e.y,.19,.215,fw.y));
       float border=max(step(e.x,.2),step(e.y,.2));
       frame=max(frame,max(line,border*max(span(abs(fract(g.x/.17+.5)-.5)*.17,-.01,.01,fw.x),span(abs(fract((g.y-mid)/.17)-.5)*.17,-.01,.01,fw.y))));
       vec3 stain=mix(vec3(1.,.42,.2),vec3(.5,.8,.45),step(.5,hash(floor(g/.17)+seed)));
       pane=glass(uv,n,V,phase,lit,0.,lines)*mix(vec3(1.),stain,border);
      }else pane=glass(uv,n,V,phase,lit,0.,lines);
      frame=max(frame,bars(g,a,h,C.xy,fw));
      if(C.w>4.5)pane=mix(pane,pane*mix(vec3(1.2,.5,.3),vec3(.5,.7,1.1),hash(floor(g*vec2(4.,3.)))),.6);
     }
     float cast1=1.-.5*smoothstep(.22,0.,h-g.y)-.25*smoothstep(.1,0.,a-abs(g.x));
     vec3 wood=mix(jamb,body*shade*cast1,inner);
     float open=inner*(1.-frame);
     // Far off a window is a share of the wall.
     paint=mix(paint,wood,hole);
     solid=1.-hole*open;extra=pane*hole*open;
    }
    if(lines<1.&&!gable&&!door&&!wagon&&!arcade&&cover>0.){
     vec3 mean=mix(vec3(.007,.01,.017)*hour,mix(vec3(.3,.14,.05),mix(carbon(grid.x)*.5*grid.y,vec3(.3,.14,.05)*grid.z,dead),current),share*lampLight*awake*.75);
     paint=mix(mix(own*weather*.93,trim*.9,B.z>0.?.55*cover:.1),paint,lines);
     solid=mix(1.-.8*cover,solid,lines);extra=mix(mean*.8*cover,extra,lines);
    }
   }
   // Shade under the eaves, near the ground and below a porch.
   if(!gable)ao*=1.-.3*exp(-3.2*max(0.,H-q.y));
   ao*=1.-.26*exp(-1.6*max(0.,q.y));
   if((flags&2)!=0&&k<.5&&!gable)ao*=.62+.3*smoothstep(1.,0.,q.y/first);
  }else if(below){
   ao*=.92-.34*smoothstep(-1.4,-3.8,q.y);
   ao*=1.-.4*span(q.y,-.12,0.,fw.y);
   if(foot==6&&nb>.5){
    float cell=W/nb,x=q.x-(floor(q.x/cell)+.5)*cell;
    vec2 p=vec2(x,q.y+.95);
    float sd=gate(p,.42,.62,0.);
    float hole=under(sd,max(fw.x,fw.y));
    paint=mix(paint,trim*.8,under(sd-.09,fw.x));
    solid=1.-hole;extra=vec3(.004,.005,.008)*hole;
   }
  }
 }

 // Light of the dusk, as in the town.
 float sky=clamp(.50+.46*n.z-.08*n.x-.05*n.y,.09,1.);
 vec2 fleck=at.xy+vec2(.352,1.12)*at.z;
 float grit=noise(fleck*4.);
 vec3 col=paint*vec3(.082,.096,.144)*(.25+.81*sky)*.95*ao*relief*(.86+.23*grit)*solid;
 bool roofed=s>=${S("roof")}&&s<=${S("slateroof")};
 if(roofed)col+=vec3(.004,.006,.011)*(.44+.73*noise(at.xy*.76))*max(0.,n.z);
 if(s==${S("deck")}&&n.z>.7)col+=vec3(.03,.039,.062)*smoothstep(.37,.9,noise(at.xy*.64))*(.4+grit)*.6;
 col=snowed(col,vec3(at.x,at.z,-at.y),vec3(n.x,n.z,-n.y)*solid);
 vec3 unlit=col;
 col=held(col*hour)+extra;
 if(eye.y>60.){
  float slope=smoothstep(60.,240.,eye.y);
  col*=1.+slope*(roofed?.53:.85*solid*smoothstep(.03,.3,dot(paint,vec3(.33))));
 }
 // Farther off and beyond the grid of the old town the buildings stand in the air of the relief.
 float past=max(max(at.x-155.,at.y-700.),max(-944.-at.y,min(-325.-at.x,at.y-304.)));
 float rim=max(smoothstep(0.,110.,past)*smoothstep(280.,550.,depth),beyond(depth,visibility));
 // As in shaders.js: more light and clear air from the height of the print.
 float aloft=clearAir();
 col+=min(unlit*PAINT,vec3(.7))*streetLight(vec3(at.x,at.z,-at.y),vec3(n.x,n.z,-n.y));
 col*=clearLight();
 vec3 lamp=headlight.w>0.?min(col*PAINT,vec3(.7))*beam(vec3(at.x,at.z,-at.y),vec3(n.x,n.z,-n.y)):vec3(0.);
 if(rim>0.){
  vec3 local=1.055*pow(max(vec3(.0005),col),vec3(1./2.4))-.055;
  vec3 haze=mist(local,vec3(-v.x,-v.z,v.y),at.z+54.65);
  col=mix(col,pow((haze+.055)/1.055,vec3(2.4)),rim);
  depth*=1.-rim;
 }
 col+=lamp;
 depth=mix(depth,depth*.27+min(depth,500.)*.13,visibility)*mix(1.,.16,aloft);
 float fog=clamp((depth-32.)/184.,0.,1.);
 float focus=visibility*smoothstep(32.,137.,depth)*(1.-smoothstep(260.,418.,depth));
 fog*=1.-.48*focus;
 if(!roofed)col*=1.+.34*focus;
 col=mix(col,hazeNear,.18*fog);
 col=mix(col,hazeFar,.86*smoothstep(175.,1070.,depth));
 gl_FragColor=vec4(murked(1.055*pow(max(vec3(.0005),col),vec3(1./2.4))-.055,depth),1.);
}`;

// Only the detail has faces with holes. Without them a graphics card can skip what is
// hidden, which counts with ten thousand houses behind each other.
export function facade(uniforms = {}, screens = true) {
  return new T.ShaderMaterial({
    name: "Later facades",
    defines: screens ? { SCREENS: 1 } : {},
    vertexShader,
    fragmentShader,
    side: T.DoubleSide,
    uniforms: {
      now: { value: 40950 },
      visibility: { value: 0 },
      glyphs: { value: null },
      vocabulary: { value: vocabulary },
      service: { value: SERVICE },
      live: { value: LIVE },
      seaPass: { value: 0 },
      ...tide,
      ...headlamp,
      ...streetLight,
      ...light,
      ...uniforms,
    },
  });
}
// The same buildings without colour, for the depths of the other pass.
export function unseen({ now, seaPass }) {
  return new T.ShaderMaterial({
    name: "Later depths",
    side: T.DoubleSide,
    colorWrite: false,
    uniforms: { now, seaPass, ...tide },
    vertexShader: letDown + `attribute vec2 life;uniform float now;
void main(){vec3 p=letDown(position);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 if(now<life.x||now>=life.y)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: "void main(){gl_FragColor=vec4(0.);}",
  });
}

// Materials of the later ground, in the dusk of shaders.js. Faces, timbers, posts,
// wires and leaves share the light, the haze and the date.
import * as T from "three";
import { burning, burningGLSL, fires } from "../../burning.js";
import { clearing } from "../../clearing.js";
import { beam, headlamp } from "../../headlamp.js";
import { grass } from "../../grass.js";
import { light as hours } from "../../daylight.js";
import { air, dusk } from "../../horizon.js";
import { cardGLSL } from "../../season.js";
import { HERBS } from "../../herbs.js";
import { streetGLSL, streetLight } from "../../streetLight.js";
import { ROOTS, SEA, tide, tideGLSL } from "../../tide.js";
import { M } from "./plan.js";
import { P } from "./mesh.js";
import { dayGLSL } from "./compact.js";

export const NEAR = 230; // Ties are timbers up to here and a painted strip beyond.

const grain = `
float hash(vec2 p){
 vec3 p3=fract(p.xyx*vec3(.1031,.103,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}`;
// The picture keeps its place, but far off a surface comes a little toward the eye in
// depth, so that it does not flicker with the ground that it lies on.
export const place = `
uniform float today;${burningGLSL}
const vec4 AWAY=vec4(2.,2.,2.,1.);
vec4 place(vec3 p,float lift){
 vec4 v=viewMatrix*vec4(p,1.);
 vec4 q=projectionMatrix*v;
 // Not for the maps of the shadows, or the ground would lie in its own shade.
 if(projectionMatrix[3][3]>.5)return q;
 float d=length(v.xyz),k=.0045*smoothstep(12.,420.,d)+lift*smoothstep(4.,60.,d);
 vec4 r=projectionMatrix*vec4(v.xyz*(1.-k),1.);
 q.z=r.z/(1.-k);
 return q;
}`;
export const light = tideGLSL + `
uniform float visibility;
${air}${dusk}${grain}${beam}${streetGLSL}
varying vec3 at;
vec3 lit(vec3 paint,vec3 n,float grit){
 float sky=clamp(.50+.46*n.z-.08*n.x-.05*n.y,.09,1.);
 return paint*vec3(.082,.096,.144)*(.25+.81*sky)*(.86+.23*grit);
}
bool shines=false; // a lamp, which owes nothing to the sky
bool bare=false; // what snow slides off
// Near by in the town the haze of its walls, farther off and outside the mist of the hills.
vec4 seen(vec3 col,vec3 n){
 vec3 p=vec3(at.x,at.z,-at.y),to=vec3(n.x,n.z,-n.y),paint=col;
 if(shines)col*=other>0.?max(.12,lampLight):1.;
 else if(other>0.){
  col=dried(col);
  if(!bare)col=snowed(col,p,to);
  paint=col;
  col=held(col*hourOn(to,sunlitAt(p,to)));
 }
 if(!shines)col+=min(paint*PAINT,vec3(.7))*streetLight(p,to);
 vec3 delta=p-cameraPosition;
 float depth=length(delta);
 if(headlight.w>0.)col+=min(col*PAINT,vec3(.7))*beam(p,to);
 col*=clearLight();
 float d=mix(depth,depth*.27+min(depth,500.)*.13,visibility);
 float past=max(max(at.x-155.,at.y-700.),max(-944.-at.y,at.y>304.?-325.-at.x:-1.));
 float wild=max(smoothstep(-20.,70.,past),beyond(depth,visibility));
 vec3 c=vec3(0.);
 if(wild<1.)c+=(1.-wild)*murked(shown(townHaze(col,d)),d*mix(1.,.16,clearAir()));
 if(wild>0.)c+=wild*mist(shown(col),delta,at.z+54.65);
 return vec4(c,1.);
}
`;

const facesVertex = `
attribute vec3 spot;
attribute vec2 way;
attribute vec4 look;
attribute vec2 life;
varying vec3 at;
varying vec2 st;
varying vec4 kind;
varying float burns;
${place}${dayGLSL}
void main(){
 vec3 p=(modelMatrix*vec4(spot,1.)).xyz;
 at=vec3(p.x,-p.z,p.y);st=way;kind=look;
 gl_Position=place(p,look.x>${M.street - 1}.5&&look.x<${M.street}.5||look.x>${M.cable - 1}.5&&look.x<${M.cable}.5?.0012:look.x>${M.ties - 1}.5&&look.x<${M.ties}.5?.0008:0.);
 bool before=stood(dayOf(today),life),after=burning.x<0.?before:stood(dayOf(burning.y),life);
 burns=before==after?0.:before?1.:-1.;
 if(!before&&!after)gl_Position=AWAY;
}`;
// What goes with the fire, or comes with it, does so at each place in its hour.
const consumed = `
uniform float today;${burningGLSL}
varying float burns;
bool consumed(vec2 at){return abs(burns)>.5&&burnt(at)==(burns>0.);}
`;
const facesFragment = `
varying vec2 st;
varying vec4 kind;
${consumed}${light}${grass}
float seam(float v,float wide){float f=fwidth(v);return (1.-smoothstep(wide*.3,wide+f*.5,min(fract(v),1.-fract(v))))*(1.-smoothstep(.12,.8,f));}
// Rough planks. p.x across the boards and p.y along them, in metres.
vec3 boards(vec2 p,float wide,float size,float seed,float grit,vec3 wood){
 float row=p.x/wide,id=floor(row),end=p.y/size+hash(vec2(id,seed));
 float far=smoothstep(.2,1.1,fwidth(row));
 float tint=mix(hash(vec2(id,floor(end)+seed)),.5,far);
 float fibre=mix(noise(p*vec2(31.,1.6)+seed),.5,smoothstep(.01,.06,fwidth(p.x)));
 float wet=smoothstep(.33,.95,noise(at.xy*vec2(.31,.57))+.24*grit);
 // From afar the wet places run into one.
 wet=mix(wet,.36,.85*smoothstep(50.,320.,length(vec3(at.x,at.z,-at.y)-cameraPosition)));
 vec3 col=wood*(.46+.46*tint+.41*fibre+.32*grit);
 col+=vec3(.03,.038,.063)*wet*(.34+fibre)*(.7+.3*tint);
 // A knot or a split here and there.
 col*=1.-.35*smoothstep(.83,.95,noise(p*vec2(9.,2.3)+seed*3.))*(1.-far);
 col*=1.-.7*seam(row,.035);
 float butt=abs(fract(end)-.5)*size;
 col*=1.-.6*smoothstep(size*.5-.02-fwidth(p.y),size*.5-.006,butt)*(1.-far);
 return col;
}
// Vitrified bricks on edge, in courses from kerb to kerb. p.x along the street and p.y across, in metres.
vec3 bricks(vec2 p,float grit){
 vec2 b=p*vec2(12.5,4.45),f=fwidth(b);
 b.y+=.5*mod(floor(b.x),2.);
 float far=smoothstep(.25,.9,f.x);
 vec2 gap=min(fract(b),1.-fract(b)),line=1.-smoothstep(vec2(.03,.012),vec2(.1,.035)+f*.5,gap);
 // From afar the joints run into one tone.
 float joint=mix(max(line.x,line.y),.24,far);
 float tint=mix(hash(floor(b)+7.),.5,far),worn=noise(at.xy*vec2(.23,.31)),dirt=smoothstep(.5,.9,noise(at.xy*vec2(.9,.7))+.35*grit-.12);
 vec3 col=mix(vec3(.056,.028,.021),vec3(.069,.041,.031),tint)*(.62+.3*tint+.34*grit+.22*worn);
 col*=1.-.55*joint;
 col=mix(col,vec3(.034,.03,.028)*(.6+.7*grit),.36*dirt);
 return col+vec3(.015,.018,.027)*smoothstep(.5,.9,noise(at.xy*vec2(.41,.53))+.22*grit)*(1.-.6*joint);
}
vec3 earth(vec2 p,float hw,float grit,float worn){
 float patches=unevenness();
 float dist=abs(p.y),wheel=dist+.27*sin(p.x*.21)+.18*sin(p.x*.61)+.43*patches;
 float clods=noise(at.xy*vec2(6.8,5.3)),furrows=noise(p*vec2(.37,6.73));
 float road=1.-smoothstep(hw-.9,hw+1.2,dist+1.8*patches+.48*(grit-.5));
 float ruts=min(abs(wheel-.77),abs(abs(wheel-1.98)-.78));
 ruts=min(ruts,abs(abs(wheel-4.6)-.75)+step(hw,4.));
 float rut=(1.-smoothstep(.05,.23+.45*fwidth(dist),ruts))*(.36+.64*furrows);
 vec3 verge=grass(patches,grit);
 float rain=smoothstep(.61,.92,noise(at.xy*.66)+.27*patches+.22*furrows);
 vec3 soil=mix(vec3(.026,.023,.022),vec3(.047,.041,.038),worn)*(.39+.48*furrows+.51*grit+.34*clods);
 soil*=1.-.44*rut;
 soil+=vec3(.048,.066,.106)*(.49*rain+.52*rut)*(.23+grit);
 soil*=1.+.5*smoothstep(45.,190.,length(vec3(at.x,at.z,-at.y)-cameraPosition));
 return mix(verge,soil,road);
}
// Gravel that was carted here: paler where it is new, brown where the earth comes through.
vec3 gravelled(vec2 p,float grit){
 float wide=noise(p*.17+4.),mid=noise(p*.71+9.);
 return mix(vec3(.054,.046,.038),vec3(.075,.07,.063),smoothstep(.25,.75,.6*wide+.4*mid))*(.72+.14*grit+.34*mid);
}
void main(){
 vec3 v=vec3(cameraPosition.x,-cameraPosition.z,cameraPosition.y)-at;
 if(at.z<tideline||consumed(at.xy))discard;
 float depth=length(v);
 vec3 n=normalize(cross(dFdx(at),dFdy(at)));
 int k=int(kind.x+.5),u=int(kind.y+.5);
 float seed=floor(kind.w+.5),grit=noise((at.xy+vec2(.352,1.12)*at.z)*4.),hw=kind.y/16.,foot=footprint(at.xy);
 vec3 col=vec3(.02);
 vec3 wood=vec3(.046,.037,.033);
 if(k==${M.plank}){
  // Planks laid across the street, worn pale and muddy where the wagons go.
  col=boards(st,.3,5.4,seed,grit,wood);
  float lane=exp(-pow((abs(st.y)-2.6)/1.5,2.)),mud=smoothstep(.45,.8,noise(at.xy*vec2(.21,.33))+.3*grit-.15);
  col=mix(col,vec3(.033,.029,.027)*(.55+.8*grit),.42*mud*(1.-.5*lane));
  col*=1.+.22*lane;
  col*=1.-.4*smoothstep(hw-.7,hw,abs(st.y));
 }else if(k==${M.deck}){
  col=boards(st,.26,4.8,seed,grit,vec3(.041,.033,.029));
 }else if(k==${M.walk}){
  col=boards(st,.19,4.,seed,grit,vec3(.057,.049,.044))*1.12;
 }else if(k==${M.cross}){
  col=boards(st.yx,.29,4.4,seed,grit,vec3(.052,.044,.039))*(1.-.3*smoothstep(.5,.9,noise(at.xy*1.3)));
 }else if(k==${M.dirt}||k==${M.gravel}){
  // No grass at the sides where there are shops, or where a photograph shows none.
  col=earth(st,kind.z>.5?hw+3.:min(hw-.3,hw>7.?5.2:3.4),grit,hw>7.?1.:.5);
  if(k==${M.gravel})col=mix(col,vec3(.046,.042,.041)*(.5+.5*grit+.4*noise(at.xy*9.)),.7);
  // A street of pale gravel, with the wheel tracks in it.
  if(kind.z>1.5){
   // Three ways across it, and the wheels keep to none of them for long.
   float y=st.y+1.6*noise(vec2(st.x*.045,3.))+.5*noise(vec2(st.x*.19,8.))-1.05,way=min(abs(abs(y+3.6)-.74),min(abs(abs(y-.2)-.74),abs(abs(y-4.1)-.74)));
   float rut=(1.-smoothstep(.07,.34+.5*fwidth(st.y),way))*smoothstep(.25,.7,noise(vec2(st.x*.11,floor(y/3.8+.45)*7.+2.)));
   col=gravelled(at.xy,grit)*(1.-.36*rut)*(1.+.16*smoothstep(.5,1.6,way));
  }
  // The grass beside the tracks has blades of its own.
  float on=1.-smoothstep(hw-2.,hw+1.,abs(st.y)+1.5*noise(at.xy*.7));
  col*=mix(vec3(1.),grains(at.xy,foot),kind.z>1.5?1.:max(.35,on));
 }else if(k==${M.path}){
  col=earth(st,max(.6,hw-.5),grit,.2);
 }else if(k==${M.brick}){
  col=bricks(st,grit);
 }else if(k==${M.fill}){
  // Near by one sees the tufts at the edge of a bare place.
  float near=close(foot),bare=smoothstep(.4,.7,noise(at.xy*.09)+.3*noise(at.xy*.7)-.1+near*.5*(noise(at.xy*5.7)-.55)),soil=mix(grit,.5,.7*near);
  // Where a yard is trodden it is fine gravel, with grass left in patches at the edge.
  float feet=clamp(kind.z/255.,0.,1.),trodden=smoothstep(.12,.62,feet+.5*(noise(at.xy*.83)+.4*noise(at.xy*3.7)-.7)*(1.-.5*feet));
  // A yard with trodden ways has green ground at its rim, where it meets the open land.
  if(feet>0.)bare*=.35;
  bare*=1.-clamp(kind.y/160.,0.,1.);
  col=mix(grass(unevenness(),grit),vec3(.041,.036,.034)*(.5+.6*soil)*(.6+.5*soil)*grains(at.xy,foot),bare);
  if(feet>0.){
   col=mix(col,gravelled(at.xy,grit)*grains(at.xy,foot),trodden);
  }
 }else if(k==${M.ballast}){
  float stones=mix(noise(at.xy*21.),.5,smoothstep(20.,70.,depth));
  col=vec3(.034,.031,.031)*(.45+.6*stones+.5*grit)*(.5+.5*n.z);
 }else if(k==${M.ties}){
  if(depth<${NEAR}.)discard;
  float gauge=kind.y/200.,line=abs(abs(st.y)-gauge),f=fwidth(st.y);
  float slot=fract(st.x/.62),far=smoothstep(.2,.8,fwidth(st.x/.62));
  if(slot>.4&&far<.5&&hash(floor(gl_FragCoord.xy))>far)discard;
  col=mix(vec3(.026,.023,.022),vec3(.06,.07,.095),clamp(.07/max(f,.07),0.,1.)*(1.-smoothstep(.04,.05+f,line)))*(.7+.5*grit);
 }else if(k==${M.street}||k==${M.cable}){
  float gauge=kind.y/200.,line=abs(abs(st.y)-gauge),f=fwidth(st.y);
  int under=int(kind.z+.5);
  col=under==${M.dirt}?vec3(.036,.031,.029)*(.5+.5*grit+.4*noise(st*vec2(.5,7.))):under==${M.brick}?bricks(st,grit):boards(st.yx,.26,4.6,seed,grit,wood);
  col*=1.-.45*(1.-smoothstep(.03,.12+f,abs(line-.07)))*clamp(.1/max(f,.1),0.,1.);
  float rail=(1.-smoothstep(.026,.034+f,line))*clamp(.06/max(f,.06),0.,1.);
  if(k==${M.cable}){
   float plate=(1.-smoothstep(.09,.1+f,abs(st.y)))*clamp(.18/max(f,.18),0.,1.);
   col=mix(col,vec3(.03,.032,.04)*(.7+.6*grit),plate);
   col*=1.-.95*(1.-smoothstep(.01,.016+f,abs(st.y)))*clamp(.03/max(f,.03),0.,1.);
  }
  vec3 ray=reflect(-v/depth,vec3(0.,0.,1.));
  col=mix(col,vec3(.05,.062,.092)*(.5+1.2*pow(1.-ray.z,2.))*(.8+.4*grit),rail);
 }else if(k==${M.side}&&kind.z>1.5){
  // The edge of a street of gravel is gravel too.
  col=gravelled(at.xy,grit);
 }else if(k==${M.side}){
  col=lit(vec3(.34,.3,.28),n,grit)*(.62+.35*noise(vec2(st.x*.9,seed))+.3*noise(st*vec2(3.,40.)))*(1.-.5*smoothstep(.1,.45,st.y));
 }else if(k==${M.wall}&&u==1){
  vec2 b=vec2(st.x*1.4,st.y*2.6);b.x+=.5*mod(floor(b.y),2.);
  col=lit(vec3(.4,.4,.42),n,grit)*(.6+.5*hash(floor(b)))*(1.-.5*max(seam(b.x,.05),seam(b.y,.07)));
 }else if(k==${M.wall}&&(u==9||u==8)){
  // One board of a close fence, new and pale, darker at the foot.
  float fibre=mix(noise(vec2(st.x*46.+seed,st.y*1.7)),.5,smoothstep(.006,.04,fwidth(st.x)));
  col=lit(u==9?vec3(.9,.86,.79):vec3(.42,.39,.36),n,grit)*(.7+.2*hash(vec2(seed,7.))+.2*fibre+.1*grit)*(.8+.2*smoothstep(0.,.45,st.y));
  // The joint with the next board.
  float joint=min(st.x,.19-st.x),blur=fwidth(st.x);
  col*=1.-.6*(1.-smoothstep(.003,.006+blur*.5,joint))*clamp(.012/max(blur,.012),0.,1.);
 }else if(k==${M.wall}&&u>=2){
  // Fences of the yards: pickets, painted or not, and tall boards.
  // Of a record: white pickets on a base board (4), boards without gaps (5, 7) and rails (6).
  float high=u==2?1.02:u==3?1.55:u==4?1.4:u==6?1.35:u==7?1.65:2.3;
  float pitch=u==2||u==4?.16:.2,run=st.x/pitch,far=smoothstep(.25,.9,fwidth(run)),h=high-st.y;
  float slat=abs(fract(run)-.5),rails=u==4?min(max(0.,h-.33),abs(h-1.12)):min(abs(h-.28),abs(h-(u==2?.76:1.2)));
  float tip=u==2?1.02-.12*slat*2.:high;
  if(u==6&&min(min(abs(h-.3),abs(h-.75)),abs(h-1.2))>.075&&hash(floor(gl_FragCoord.xy))>far*.3)discard;
  if(h>tip||(u<5&&slat>(u==2||u==4?.29:.46)&&rails>.05&&hash(floor(gl_FragCoord.xy))>far*.62))discard;
  bool white=(u==2&&seed>95.)||u==4;
  col=lit(white?vec3(.82,.8,.78):u==5?vec3(.6,.57,.53):u==7?vec3(.1,.092,.085):vec3(.3,.27,.26),n,grit)*(.7+.3*mix(hash(vec2(floor(run),seed)),.5,far)+.12*noise(st*vec2(40.,3.)));
 }else{
  // A bulkhead of planks behind posts.
  float row=st.y/.3,post=abs(fract(st.x/2.4)-.5)*2.4,near=1.-smoothstep(.2,.9,fwidth(row));
  col=lit(vec3(.36,.31,.28),n,grit)*(.5+.4*hash(vec2(floor(row),floor(st.x/4.8)+seed))+.3*noise(st*vec2(2.,30.)))*(1.-.6*seam(row,.05));
  col=mix(col,lit(vec3(.4,.35,.31),n,grit)*(.7+.4*noise(st*vec2(30.,2.))),(1.-smoothstep(.12,.14+fwidth(st.x),post)));
  col*=1.-.4*(1.-smoothstep(.14,.3,post))*step(.14,post)*near;
  // Damp below.
  col*=.62+.38*smoothstep(-54.4,-53.,at.z);
 }
 gl_FragColor=seen(col,n);
}`;

// A unit box along x between two points, or a prism of six sides.
const timberVertex = `
attribute vec3 from;
attribute vec3 to;
attribute vec2 size;
attribute vec4 look;
attribute vec2 life;
varying vec3 at;
varying vec3 local;
varying vec2 paint;
${place}
void main(){
 // A pile in the bay goes down into the ground there, however low the tide.
 vec3 foot=from;
 if(abs(look.x-${P.pile}.)<.5&&foot.z<${(SEA - 0.05).toFixed(2)})foot.z=${ROOTS}.;
 vec3 run=to-foot;
 float l=max(.001,length(run));
 vec3 d=run/l,side=abs(d.z)>.9?vec3(1.,0.,0.):normalize(cross(d,vec3(0.,0.,1.))),up=cross(side,d);
 side=cross(d,up);
 vec3 mid=(foot+to)*.5;
 float away=length(vec3(mid.x,mid.z,-mid.y)-cameraPosition);
 vec2 w=max(size,vec2(min(.12,away*.00055)));
 at=mix(foot,to,position.x)+side*position.y*w.x+up*position.z*w.y;
 local=vec3(position.x*l,position.yz*w);
 paint=look.xy;
 gl_Position=place(vec3(at.x,at.z,-at.y),look.x<${P.rail}.5&&look.x>${P.rail - 1}.5?.0008:0.);
 if(!stood(dateAt(mid.xy),life)||(look.x>${P.tie - 1}.5&&look.x<${P.tie}.5&&away>${NEAR + 10}.))gl_Position=AWAY;
}`;
const timberFragment = `
varying vec3 local;
varying vec2 paint;
${light}
void main(){
 if(at.z<tideline)discard;
 vec3 n=normalize(cross(dFdx(at),dFdy(at)));
 int k=int(paint.x+.5);
 float seed=floor(paint.y+.5),grit=noise((at.xy+vec2(.352,1.12)*at.z)*4.),tint=hash(vec2(seed,3.));
 float fibre=mix(noise(vec2(local.x*1.4+seed,(local.y+local.z)*34.)),.5,smoothstep(.004,.03,fwidth(local.y+local.z)));
 vec3 col=vec3(.36,.32,.29);
 if(k==${P.pile})col=vec3(.27,.235,.215);
 if(k==${P.pole})col=vec3(.3,.262,.235);
 if(k==${P.tie})col=vec3(.31,.27,.25);
 if(k==${P.stump})col=vec3(.2,.18,.17);
 if(k==${P.bark})col=vec3(.075,.068,.064);
 if(k==${P.iron})col=vec3(.07,.075,.08);
 if(k==${P.glass})col=vec3(.2,.3,.3);
 if(k==${P.white})col=vec3(.8,.78,.75);
 if(k==${P.stone})col=vec3(.6,.58,.54);
 if(k==${P.hedge}){
  // Small leaves, each at its own angle to the light. From afar they run into one.
  vec2 q=vec2(at.x+at.y*.83,at.z+(at.x-at.y)*.31),wide=fwidth(q);
  float foot=max(wide.x,wide.y),small=mix(noise(q*23.)*.6+noise(q*51.)*.4,.5,smoothstep(.02,.09,foot)),clump=noise(q*3.1),spray=mix(noise(q*8.3),.5,smoothstep(.08,.3,foot));
  col=lit(vec3(.115,.135,.085),normalize(n+vec3(0.,0.,.35)),grit)*(.12+1.1*small*small+.3*clump+.75*spray*spray);
  bare=true;
  gl_FragColor=seen(col,n);
  return;
 }
 col=lit(col,n,grit)*(.6+.45*fibre+.3*(tint-.5));
 if(k==${P.pile}){
  // Weed and barnacles up to the tide.
  float h=at.z+54.65;
  col*=mix(vec3(.5,.62,.55),vec3(1.),smoothstep(.25,1.5,h+.5*grit));
  col+=vec3(.012,.013,.014)*smoothstep(.5,.8,noise(vec2(seed+local.y*40.,h*11.)))*(1.-smoothstep(.5,1.,h));
 }
 if(k==${P.rail}){
  vec3 v=normalize(vec3(cameraPosition.x,-cameraPosition.z,cameraPosition.y)-at);
  col=n.z>.7?vec3(.047,.058,.086)*(.6+1.1*pow(1.-abs(v.z),3.))*(.8+.4*grit):vec3(.017,.012,.011)*(.6+.8*grit);
 }
 if(k==${P.lamp})shines=true,col=vec3(1.25,.72,.27)*(.75+.5*n.z*n.z);
 if(k==${P.bulb})shines=true,col=vec3(.012)+vec3(2.4,1.95,1.35)*thread();
 gl_FragColor=seen(col,n);
}`;
const wireVertex = `
attribute vec2 life;
varying vec3 at;
varying float burns;
${place}
void main(){
 at=position;
 gl_Position=place(vec3(position.x,position.z,-position.y),0.);
 bool before=stood(today,life),after=burning.x<0.?before:stood(burning.y,life);
 burns=before==after?0.:before?1.:-1.;
 if(!before&&!after)gl_Position=AWAY;
}`;
const wireFragment = `
${consumed}${light}
void main(){
 float d=length(vec3(at.x,at.z,-at.y)-cameraPosition);
 if(consumed(at.xy)||hash(floor(gl_FragCoord.xy))<smoothstep(35.,170.,d))discard;
 bare=true;
 gl_FragColor=seen(vec3(.02,.022,.029),vec3(0.,0.,1.));
}`;
// Fruit trees and shrubs, a card each that turns to the eye, from the atlas of the town.
const leafVertex = `
float herbWide(int k){return ${HERBS.map(([, wide], i) => `k==${i + 1}?${wide.toFixed(2)}:`).join("")}1.;}
attribute vec4 root;
attribute vec2 sort;
attribute vec2 life;
varying vec3 at;
varying vec2 uv2;
varying float tint;
varying float fir;
varying float herb;
varying vec2 plant;
${place}
void main(){
 // A record says how high a plant was in its picture, and from 10 on how wide.
 bool told=sort.x>9.5;
 float kind=told?floor(sort.x)-10.:sort.x,crown=told?fract(sort.x)*40.:0.;
 // The lower boughs of a garden tree.
 bool skirt=kind>4.5&&kind<6.5,maple=kind>5.5&&kind<6.5;
 if(skirt)kind=1.;
 // A card of herbs.js, or 0. Each sort there has two plants.
 herb=kind>9.5?(kind-10.)*2.+1.+step(.5,sort.y):0.;
 fir=kind>1.5?1.:0.;
 // The calendar that it keeps in season.js: of the shrubs, or by its height of the fruit trees.
 plant=vec2(maple?0.:kind>.5&&!skirt?3.:root.w<6.5?1.:fract(root.x*.37)<.4?2.:0.,fract(abs(root.x*3.71+root.y*1.93)));
 vec2 v=normalize(vec2(cameraPosition.x,-cameraPosition.z)-root.xy+vec2(.0001));
 float grown=told?1.:mix(.45,1.,smoothstep(0.,6.,today-life.x)),h=root.w*grown;
 float wide=crown>.1?crown:h*(kind>1.5?.36+.2*sort.y:kind>.5?1.25:.82);
 if(herb>.5){
  // Beyond a stone's throw the colour of the ground stands for them.
  h*=1.-smoothstep(70.,95.,length(vec3(root.x,root.z,-root.y)-cameraPosition)+20.*fract(sort.y*17.));
  wide=crown>.1?crown:h*herbWide(int(herb+.5));
  fir=0.;
 }
 at=root.xyz+vec3(-v.y,v.x,0.)*position.x*wide;
 at.z+=position.y*h;
 uv2=vec2((floor(sort.y*8.)+position.x+.5)*.125,kind>.5&&kind<1.5?.27+position.y*.73:position.y);
 if(herb>.5)uv2=vec2((herb-1.+position.x+.5)*.125,position.y);
 tint=sort.y;
 gl_Position=place(vec3(at.x,at.z,-at.y),0.);
 if(!stood(dateAt(root.xy),life)||h<.02)gl_Position=AWAY;
}`;
const leafFragment = `
varying vec2 uv2;
varying float tint;
varying float fir;
varying float herb;
varying vec2 plant;
${light}${cardGLSL}
// Long grass follows the drought, and the others the calendar of the brush. The bracken and the
// weeds die down, which leaves them brown.
vec3 herbColour(int k,vec4 show,float grit){
 float own=fract(tint*7.),clump=noise(at.xy*.96),petal=clamp((show.r-show.b)*3.,0.,1.),high=uv2.y;
 vec3 green=k<3?mix(vec3(.034,.046,.024),vec3(.07,.07,.036),own*.6+.4*high)*sward(own)
  :k<5?mix(vec3(.022,.04,.022),vec3(.043,.053,.024),own)
  :k<7?mix(vec3(.018,.032,.024),vec3(.036,.044,.022),own)
  :mix(vec3(.03,.043,.024),vec3(.055,.056,.028),own);
 if(k>2){
  vec4 time=phase(3,plant.y);
  // Sword fern, blackberry and salal keep their leaves, a little duller in winter.
  if(k==3||k==5||k==6)green*=mix(vec3(.78,.74,.8),vec3(1.),clamp(time.x-.6*time.y,0.,1.));
  else green=leafColour(green,3,plant.y,time,clump);
  if(k==4||k>6)green=mix(vec3(.05,.034,.021),green,smoothstep(.4,.95,time.x));
 }
 vec3 col=green*(.22+1.5*pow(show.r,1.6))*(.5+.35*grit+.3*clump)*(.42+.72*high);
 return mix(col,vec3(.17,.17,.18)*(.6+.4*grit),petal);
}
void main(){
 int kind=int(plant.x+.5);
 float spray=1.;
 if(herb>.5){
  vec4 show=herbAt(uv2);
  if(show.a<.4)discard;
  bare=true;
  gl_FragColor=seen(herbColour(int(herb+.5),show,noise(at.xy*4.+at.z*3.)),vec3(0.,0.,1.));
  return;
 }
 vec4 leaves,time=vec4(1.,0.,0.,0.);
 if(fir>.5)leaves=firAt(uv2);
 else{time=phase(kind,plant.y);spray=cardLeaf(uv2,time,plant.y,leaves);}
 if(leaves.a<.38)discard;
 if(fir>.5)leaves.r=.45+.3*uv2.y;
 float grit=noise(at.xy*4.+at.z*3.),clump=noise(at.xy*.96+at.z);
 vec3 green=mix(vec3(.015,.029,.032),vec3(.046,.048,.025),fract(tint*7.));
 if(fir<.5)green=spray>1.5?BLOSSOM:leafColour(green,kind,plant.y,time,clump);
 vec3 col=vec3(.0025,.004,.0055)+green*1.28*pow(leaves.r,1.84)*(.21+.51*grit+.67*clump)*(.59+.64*uv2.y);
 if(spray<.5)col=BARK*2.*(.45+.8*leaves.r+.4*grit);
 bare=true;
 gl_FragColor=seen(col*.5,vec3(0.,0.,1.));
}`;

export function materials(world) {
  const uniforms = { ...streetLight, ...tide, ...headlamp, ...hours, ...clearing, burning, fires, visibility: world.visibility, crowns: world.crowns };
  const make = (vertexShader, fragmentShader, more) => new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader, side: T.DoubleSide, ...more });
  return {
    faces: make(facesVertex, facesFragment),
    timber: make(timberVertex, timberFragment),
    wires: make(wireVertex, wireFragment),
    leaves: make(leafVertex, leafFragment),
  };
}

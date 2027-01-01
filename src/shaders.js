import { beam } from "./headlamp.js";
import { cut, DEEP, ditch, firstGLSL } from "./clearing.js";
import { GONE, openedGLSL } from "./first/woods.js";
import { grass } from "./grass.js";
import { air, wild } from "./horizon.js";
import { afloatGLSL } from "./afloat.js";
import { lifeGLSL } from "./lives.js";
import { tideGLSL } from "./tide.js";
import { ajarGLSL } from "./studio/doorway.js";
import { developedGLSL } from "./iris.js";
import { grain } from "./noise.js";
import { cardGLSL, seasonGLSL } from "./season.js";
import { roadway } from "./roads.js";
import { streetGLSL } from "./streetLight.js";
export const vertex = `
attribute vec4 ink;
attribute float owner;
${lifeGLSL}
${afloatGLSL}
varying vec4 props;
varying vec3 at;
varying float bare; // the ground and what else has no owner
invariant gl_Position;
void main(){
 props=ink;
 bare=owner<.5?1.:0.;
 at=vec3(position.x,-position.z,position.y);
 at.z=settled(owner,at,mod(floor(ink.x+.5),64.));
 gl_Position=projectionMatrix*viewMatrix*vec4(position.x,at.z,position.z,1.);
 // What does not stand at this date shrinks to a point outside the picture.
 if(!standing(owner))gl_Position=vec4(2.,2.,2.,1.);
}`;
// What both passes over the town must know: the kind of a place on a face, and whether
// a cutaway, a later street or the tide leaves anything of it. Its neighbours use the kind
// even where nothing is left.
const presence = `
varying vec4 props;
varying vec3 at;
varying float bare;
uniform int view;
uniform bool grocery,schoolCut,lowBank;
uniform float streetCut;
${cut}
${ditch}
${firstGLSL}
${seasonGLSL}
${ajarGLSL}
${tideGLSL}
bool present(float depth,out int k){
 k=int(props.x+.5);
 // The lives in the vertex shader say what stands at a date, in a photograph as in
 // the walk. Of the marks of eras.py two still count: 64 at the corner grocery, which
 // stands around the camera of H, and 192 on the bay, for ships in the walk only.
 bool grocer=at.x> -340. && at.x< -300. && at.y> -650. && at.y< -610.;
 bool bay=at.x< -380. || at.y< -900. || at.y>420.;
 // The ships of W show in the walk and in W. All others show in the walk only.
 bool inW=at.x< -725. && at.x> -790. && at.y> -652. && at.y< -560. || at.x> -480. && at.x< -412. && at.y> -115. && at.y< -78.;
 if(k>=192){if(bay && view>(inW ? 1 : 0))return false;k-=192;}
 else if(k>=128)k-=128;
 else if(k>=64){
   if(grocer && grocery)return false;
   k-=64;
 }
 // The boards and steps immediately at the bank, before they were raised.
 if(k>=56 && k<=61){
   if((k>=59)!=lowBank)return false;
   k=(k==56||k==59)?16:(k==58?5:(k==60?2:22));
 }
 // Earlier downtown stations. Clip buildings without slicing the earth or piers.
 if(streetCut>0. && depth<streetCut && k!=41 && k!=43 && k!=45){
   bool retainingWall = k==22 && abs(at.x+325.)<.05 && at.y< -220.;
   if(!retainingWall && !(lowBank && k==46))return false;
 }
 // AD school study. Preserve the terrain so the base of the wall remains legible.
 if(schoolCut && k!=41 && k!=45 && (at.x < -100. || at.y < -177.5))return false;
 // The ground and the boardwalks of 1878 give way to the later streets. The mark 128 of a plant
 // says that a photograph shows it, see planting() in scene.js.
 if(at.y>-945.&&!(props.x>127.5&&props.x<191.5&&(k==22&&abs(props.w-18.)<.5||k>=37&&k<=40||k==52||k==53))&&dugAway(at,k==41?${DEEP}.:((k>=25&&k<=27)||k==43||k==46||k==48||k==49||k==55||k==62||k==63)?5.:((k>=37&&k<=40)||(k==22&&props.w>29.5))?1.1:(k==16&&abs(props.w-16.)<.5)?2.9:.23))return false;
 if(k==45 || at.z<tideline || ajar(at))return false;
 // Before the town was graded and filled another ground lay here, with nothing planted but
 // what a photograph shows.
 if(((bare>.5||(k>=37&&k<=40)||k==52||k==53)&&props.x<127.5)&&firstGround(at.xy))return false;
 // The leaves of the solid crowns come and fall, see season.js.
 if(k>=37&&k<=40&&!inLeaf(props.yz))return false;
 return true;
}
`;
// The depths of the town alone. Kinds with holes of their own, which are leaves, far
// fences and the shallows of the creek, stay out: this pass may leave out, but not add.
export const solid = presence + `
void main(){
 int k;
 if(!present(length(vec3(cameraPosition.x,-cameraPosition.z,cameraPosition.y)-at),k)||(k>=52&&k<=55)||(k==49&&props.w>99.5))discard;
 gl_FragColor=vec4(0.);
}`;
// Is this a blade of long grass? See blade() in seattle/trees.py.
const blade = `k>=37&&k<=40&&int(props.y+.5)%16==5`;
// What casts a shadow: walls, ground and leaves, but no water, no blade of grass and no fence
// that stands in for a nearer one.
export const cast = `
` + grain + presence + cardGLSL + `
void main(){
 int k;
 if(!present(1.e5,k)||k==54||k==55||k==49||(${blade}))discard;
 if(k==52||k==53){
  int look=int(props.w+.5);
  vec2 uv=vec2((float(look%8)+props.y/255.)*.125,props.z/255.);
  float own=float((look/32)%4)/3.;
  vec4 leaves;
  if(k==52)leaves=firAt(uv);
  else if(cardLeaf(uv,phase((look/8)%4,own),own,leaves)<.5&&look>127&&look%8>0)discard;
  if(leaves.a<.38)discard;
 }
 gl_FragColor=vec4(0.);
}`;
export const fragment = presence + `
// Asked before work whose result may count for nothing at this place. With ?off=shader
// everything is worked out, and the picture must be the same.
#ifdef THOROUGH
#define NEEDED(test) true
#else
#define NEEDED(test) (test)
#endif
uniform bool earlyMill;
uniform float seaTime;
uniform float visibility;
uniform vec3 palette[48];
${air}
uniform sampler2D streetField,outskirts;
uniform vec4 reach;
${grain}
${cardGLSL}
${roadway}
${grass}
${wild}
${beam}
${streetGLSL}
float bulb(vec3 p){return 1./(.6+dot(p,p)*2.);}
float streak(vec3 refl,vec3 light){
 vec2 v=(refl.xy-light.xy)/vec2(1.,1.7);
 return exp(-dot(v,v)*2.);
}
// What a lamp or a lit window adds, and not the sky.
#define LAMP(c) {vec3 l=c;col+=l;glow+=l;}
void main(){
 vec3 glow=vec3(0.),glass=vec3(0.);
 acrossX=dFdx(at.xy);acrossY=dFdy(at.xy);
 vec3 eye=vec3(cameraPosition.x,-cameraPosition.z,cameraPosition.y);
 vec3 v=eye-at;
 float depth=length(v);
 int k;
 if(!present(depth,k))discard;
 vec3 n=normalize(cross(dFdx(at),dFdy(at)));
 // Holes first, before any work on what is not there.
 if((k==54||k==55)&&depth<125.)discard;
 vec4 leaves=vec4(0.),time=vec4(1.,0.,0.,0.);
 float own=0.,spray=1.;
 int sort=0,look=0;
 if(k==52||k==53){
  // A plane of leaves seen from its edge is only a line.
  if(abs(dot(n,v))<.035*depth)discard;
  // The crown in the atlas, the kind of the plant and its own time, see trees.look() in Python.
  int marks=int(props.w+.5);
  look=marks%8;sort=(marks/8)%4;own=float((marks/32)%4)/3.;
  vec2 uv=vec2((float(look)+props.y/255.)*.125,props.z/255.);
  if(k==52)leaves=firAt(uv);
  else{
   time=phase(sort,own);spray=cardLeaf(uv,time,own,leaves);
   // Of a crown of a hundred cards a few are enough for the bare boughs.
   if(spray<.5&&marks>127&&look>0)discard;
  }
  // Crown cards on the grove branches omit the atlas trunk below the fork.
  if(k==52?leaves.a<.36:leaves.a<.38||(at.y< -777. && at.x> -472. && at.z> -48. && props.z<67.))discard;
 }
 // A blade of long grass has the light of the ground around it. By its own face, which
 // stands upright, it would be a dark spike.
 bool blade=${blade};
 if(blade)n=vec3(0.,0.,1.);
 float shade=props.w/31.;
 float sky=clamp(.50+.46*n.z-.08*n.x-.05*n.y,.09,1.);
 vec3 paint=palette[min(k,47)];
 vec2 seed=at.xy+vec2(.352,1.12)*at.z;
 float grit=noise(seed*4.);
 if(k==15)paint*=1.96;
 if(k==36)paint=vec3(.048,.034,.032);
 if(k>=37)paint*=.96;
 if(k>=37&&k<=40&&props.y>.5&&season.y>0.){
  int mark=int(props.y+.5),kind=mark%16;
  float mine=float(mark/16)/15.;
  // The paint is that of the day, and a leaf has its colour in the dusk.
  const vec3 DIM=vec3(.33,.36,.44);
  if(kind>5)paint*=1.9;
  else if(!blade){
   vec4 p=phase(kind-1,mine);
   float rank=props.z/255.;
   paint=(rank<p.z*.9?BLOSSOM:leafColour(paint*DIM,kind-1,mine,p,rank))/DIM;
  }
 }
 float control=.34+.66*shade;
 vec3 col=paint*vec3(.082,.096,.144)*(.25+.81*sky)*control*(.86+.23*grit);
 if(at.x < -72.&&at.x > -104.&&at.y < -10.&&at.y > -31.){
  // Under the ceiling of the Horton veranda, see seattle/builders/horton.py.
  float lamp=bulb(at-vec3(-96.4,-18.,-9.9))+.77*bulb(at-vec3(-91.1,-22.4,-9.9));
  LAMP(paint*vec3(.34,.147,.042)*lamp*step(at.z,-8.3))
  if(k>=30&&k<=34) {
   vec3 mir=at+vec3(v.xy,-v.z)*((at.z+11.4)/max(v.z,.02));
   mir.xy+=(grit-.5)*.82;
   float tint=streak(mir,vec3(-87.8,-25.,0.))+streak(mir,vec3(-81.1,-23.7,0.))+streak(mir,vec3(-93.,-21.6,0.));
   LAMP(vec3(.15,.085,.027)*tint*(.27+grit)+vec3(.005,.006,.009)*grit)
  }
 }
 if(k==0 || (k>=30&&k<=34)){
  float rain= .22+.39*grit+.25*noise(seed*21.)+.15*noise(seed*.36);
  col+=vec3(.013,.015,.024)*rain*1.35*max(.15,n.z);
 }
 // Old sash glass. Keep a cool sky reflection on the dark windows,
 // and vary transmitted light by room rather than repeating a radial dot.
 if(k==6||k==7||(k==46&&NEEDED(abs(n.z)<=.4))||k==47||(k>=8&&k<=11)){
  vec2 uv=props.yz/255.;
  float room=k>=46?props.w:floor(at.x*.26+at.y*.23);
  float phase=hash(vec2(room,4.8));
  vec3 ray=reflect(-normalize(v),n);
  float refl=smoothstep(-.04,.22,ray.z+.065*(noise(ray.xy*17.)-.5));
  float ripple=.76+.19*noise(seed*1.37)+.1*grit;
  vec3 reflection=mix(vec3(.0015,.002,.0031),vec3(.022,.034,.061),refl)*ripple;
  float fresnel=pow(1.-clamp(abs(dot(normalize(v),n)),0.,1.),3.);
  col=reflection*(.63+1.37*fresnel)+vec3(.0015,.0018,.0021);
  glow=vec3(0.);
  // Diffuse light through the west diamond panes. An ink value of
  // 255 distinguishes them from the clear sash glass (visibility 0–31).
  if(k==7 && props.w>254.5){
   float shine=.42+.58*(1.-smoothstep(.06,.64,length(uv-vec2(.43,.39))));
   col*=.7;
   LAMP(vec3(.155,.093,.046)*shine*(.75+.36*noise(seed*2.4)+.2*grit))
  }
  if(k==47||(k>=8&&k<=11)){
   float t=abs(uv.x-.5);
   float fold=.7+.3*sin(uv.x*47.+phase*5.+uv.y*.55);
   float curtain=smoothstep(.29,.43,t+.072*sin(uv.y*4.1+phase))*(.34+.54*phase);
   float shade=1.-.67*smoothstep(.79,.82,uv.y+phase*.31);
   float edgeFade=smoothstep(.0,.08,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
   vec2 off=uv-vec2(.3+phase*.42,.41+.23*phase);
   float bulbGlow=1./(1.+dot(off,off)*12.);
   vec3 amber=mix(vec3(.208,.066,.019),vec3(.95,.581,.21),bulbGlow);
   amber*=mix(1.,fold*.53,curtain)*(.59+.41*edgeFade)*shade;
   float power=k==47?.44+.86*phase:(k==8?.63:k==10?1.65:1.1);
   // Late at night most of the rooms go dark, one after another.
   float up=smoothstep(-.02,.02,awake-hash(vec2(room,31.7))*.98);
   LAMP(amber*power*(.75+.37*grit)*up)
  }
  // The windows that look at a low sun flash like fire.
  if(other>0.){
   vec3 way=vec3(ray.x,ray.z,-ray.y);
   float hit=max(0.,dot(way,beamWay)+.012*(grit-.5));
   glass=flash(hit);
  }
 }
 if(k==35)glow=col=vec3(2.,1.58,.69);
 // The ground and the decks begin anew below.
 bool ground=(k>=25&&k<=27)||k==41||k==43||(k==46&&abs(n.z)>.4);
 if(ground||k>=48)glow=vec3(0.);
 // On the original Horton block, Soil extends well past both street edges.
 // Use the same field on both sides of the mesh seam.
 // The campus and the yard west of it have no streets, only the paths in their mesh.
 bool lawn=k==25 || k==27;
 if(k==41 || k==26 || lawn){
  vec4 field=texture2D(streetField,((at.xy+vec2(400.,760.))*2.+.5)/vec2(1120.,2880.))*255.;
  vec2 d=field.xz/20.;
  vec2 widths=field.yw/32.;
  vec2 score=d-widths;
  bool ns=score.x<score.y;
  float dist=ns?d.x:d.y;
  float width=ns?widths.x:widths.y;
  vec2 local=ns?at.yx:at.xy;
  // Where this is on its street, for the strips from the photographs.
  vec2 lane=at.xy, way=vec2(0.,1.);
  float earth=3.;
  vec2 cell=at.xy+vec2(400.,760.);
  if(cell.x>0. && cell.y>0. && cell.x<560. && cell.y<1440.){
   vec2 which=texelFetch(lanes,ivec2(cell),0).rg*255.;
   int j=int((ns?which.x:which.y)+.5);
   if(j<255){
    vec4 a=texelFetch(stretches,ivec2(0,j),0),b=texelFetch(stretches,ivec2(1,j),0);
    vec2 from=at.xy-a.xy;
    way=a.zw;
    lane=vec2(from.x*way.y-from.y*way.x,dot(from,way)+b.x);
    earth=b.y;
   }
  }
  const vec2 east=vec2(.843391,-.5373),north=vec2(.5373,.843391);
  // Continue the east-west Mill trace beyond the street texture.
  // The worn cartway narrows uphill within the 66-foot right of way.
  if(at.y < -716. && at.x > -185.){
   vec2 q=at.xy+vec2(361.81,586.67);
   vec2 hill=vec2(dot(q,vec2(.843391,-.537300)),dot(q,vec2(.537300,.843391)));
   if(hill.x>234. && (abs(hill.y)<21. || at.y < -760.)){
    float blend=smoothstep(234.,282.,hill.x);
    dist=mix(dist,abs(hill.y),blend);
    width=mix(width,4.2-2.4*smoothstep(280.,562.,hill.x),blend);
    local=mix(local,hill,blend);
    if(blend>.5){lane=vec2(-hill.y,hill.x);way=east;earth=4.;}
   }
  }
  // The street texture ends at the upper Mill blocks. Carry Third
  // and Washington around the hollow in the south-of-Mill street frame.
  if(at.y < -720. && at.x > -304.){
   vec2 q=at.xy+vec2(361.81,586.67);
   vec2 p=vec2(dot(q,vec2(.843391,-.537300)),dot(q,vec2(.537300,.843391)));
   if(p.x>142. && p.x<373. && p.y< -3. && p.y> -127.){
    vec2 lanes=abs(p-vec2(295.,-89.));
    float edge=smoothstep(142.,162.,p.x)*(1.-smoothstep(353.,373.,p.x))*smoothstep(-127.,-100.,p.y);
    bool third=lanes.x<lanes.y;
    if((min(lanes.x,lanes.y)<dist || (p.x>165. && abs(p.y+89.)<11.)) && edge>0.){
      dist=min(lanes.x,lanes.y);
      local=third?p.yx:p;
      lane=third?vec2(p.x-295.,p.y):vec2(-89.-p.y,p.x);
      way=third?north:east;
      width=mix(-2.,third?2.32:1.66,edge);
    }
    float gate=abs(p.y+61.53);
    if(p.x>296. && p.x<308. && gate<dist){dist=gate; width=.89; local=p; lane=vec2(-61.53-p.y,p.x); way=east;}
   }
  }
  // The Main Street cut and its shore spur. The graded strips occupy
  // only the wagon tracks, with grass and drainage on the verges.
  if(at.y < -800. && at.x > -365.){
    vec2 q=at.xy+vec2(361.81,586.67);
    vec2 p=vec2(dot(q,vec2(.843391,-.537300)),dot(q,vec2(.537300,.843391)));
    if(p.x>=139. && p.x<584. && p.y< -75.){
      vec2 w=p-vec2(390.,-250.);
      vec2 spur=vec2(21.5,-14.);
      float bend=length(w-spur*clamp(dot(w,spur)/dot(spur,spur),0.,1.));
      float crossRoad=min(length(p-vec2(295.,clamp(p.y,-189.,-89.))),
                          length(p-vec2(390.,clamp(p.y,-250.,-89.))));
      float horizontal=min(length(p-vec2(min(p.x,563.),-189.)),
                           length(p-vec2(min(p.x,390.),-89.)));
      dist=min(bend,min(horizontal,crossRoad));
      width=dist==horizontal ? (p.y< -133.?2.83-.94*smoothstep(310.,531.,p.x):1.66) : 2.23;
      local=dist==bend?vec2(dot(w,normalize(spur)),dist):dist==horizontal?p:p.yx;
      if(dist==bend){vec2 s=normalize(spur);lane=vec2(w.x*s.y-w.y*s.x,dot(w,s));way=s.x*east+s.y*north;}
      else if(dist==horizontal){lane=vec2((p.y< -133.?-189.:-89.)-p.y,p.x);way=east;}
      else{lane=vec2(p.x-(p.x<342.5?295.:390.),p.y);way=north;}
      earth=5.;
      // Tracks through the openings in the yard fences.
      float foot=length(p-vec2(321.,clamp(p.y,-235.,-189.)));
      foot=min(foot,length(p-vec2(429.5,clamp(p.y,-189.,-174.))));
      foot=min(foot,length(p-vec2(546.8,clamp(p.y,-199.,-189.))));
      if(foot<dist-1.4){dist=foot; width=1.03; local=p.yx; lane=vec2(foot,p.y); way=north;}
    }
  }
  if(lawn){dist=50.;width=0.;local=lane=at.xy;way=vec2(0.,1.);earth=3.;}
  float patches=unevenness();
  float wheel=dist+.27*sin(local.x*.21)+.18*sin(local.x*.61)+.43*patches;
  float furrows=noise(local*vec2(.37,6.73));
  float road=1.-smoothstep(width-.76,width+1.41,dist+1.81*patches+.48*(grit-.5));
  // Outlying streets that no survey of ours covers.
  vec3 use=texture2D(outskirts,(at.xy-reach.xy)/reach.zw).rgb;
  // The quiet streets are a beaten track through grass, as wide as it is worn.
  float beaten=1.-smoothstep(2.7,3.8,width);
  vec2 path=vec2(lane.x+.3*sin(lane.y*.071)+.2*sin(lane.y*.163+1.7),lane.y);
  path.x*=1.45/clamp(.8*width,.9,1.8);
  float beside=lawn?0.:beaten*(1.-smoothstep(4.4,6.2,abs(path.x)));
  vec3 turf=vec3(0.);
  float bare=0.;
  if(beside>0.){
   turf=strip(path,way,0.);
   bare=strip(path,way,1.).r;
   road=mix(road,bare,beside);
  }
  road=lawn?(k==25?1.-smoothstep(90.,179.,props.y+22.*grit):0.):max(road,smoothstep(.45,.95,use.r+.28*patches));
  // Before the forest was cut there was no street.
  float settledBy=1.;
  if(today<${GONE}){settledBy=settling(at.xy);road*=settledBy;}
  float swale=settledBy-settledBy*smoothstep(.08,.71,abs(dist-6.86+patches*.7));
  float worn=smoothstep(1.,4.86,width);
  // Uneven paired wagon ruts fade out across patches of unbroken turf.
  float pair=abs(wheel-.77);
  float doublePair=abs(abs(wheel-1.98)-.78);
  float reach=mix(pair,doublePair,smoothstep(2.72,4.72,width)),spread=fwidth(dist);
  // Worn tracks from the Third Avenue boardwalk to the two school doors.
  vec2 yard=at.xy+vec2(98.39,171.41);
  float track=abs(abs(yard.y+.047*yard.x)-3.47);
  float yardPath=(1.-smoothstep(.45,1.17,track+.49*patches))*
             smoothstep(-11.,-9.,yard.x)*(1.-smoothstep(-1.,0.,yard.x));
  // Most places are all grass or all soil, and need only the one.
  float open=max(road,yardPath*.85),rain=0.;
  if(NEEDED(open>0.||swale>0.))rain=smoothstep(.61,.92,noise(at.xy*.66)+.27*patches+.22*furrows);
  vec3 verge=vec3(0.),soil=vec3(0.);
  if(NEEDED(open<1.)){
   verge=mix(grass(patches,grit),turf*vec3(.17,.2,.3),.8*beside);
   // Brush and burnt ground, in patches. Bare earth stays the paler of the two.
   verge*=1.-.62*smoothstep(.2,.7,use.b+.45*patches);
   if(settledBy<1.)verge=mix(vec3(.021,.019,.013)*(.45+.75*noise(at.xy*2.3)+.3*grit),verge,.35+.65*settledBy);
  }
  if(NEEDED(open>0.)){
   vec3 dust=mix(strip(lane,way,earth),turf,beside*bare);
   float rut=(1.-smoothstep(.05,.23+.45*spread,reach))*(.36+.64*furrows);
   soil=dust*vec3(.2,.235,.34)*mix(.92,1.12,max(worn,beside))*(.84+.3*grit);
   soil*=1.-.2*rut*(1.-beside);
   soil+=vec3(.048,.066,.106)*(.3*rain+.16*rut)*(1.-.75*beside)*(.23+grit);
   // The tracks across the cutover lots are paler. The grass there is that of the town.
   if(!lawn&&at.y>40.&&at.x<62.)soil+=vec3(.015,.014,.013)*smoothstep(40.,87.,at.y)*(.35+.71*furrows);
   // The eye loses the furrows of a track with distance, and it reads paler.
   soil*=1.+.5*smoothstep(45.,190.,depth);
  }
  col=mix(verge,soil,open);
  bool strand=k==41 && at.y< -875. && (at.x< -175. || at.y< -944.) && at.z< -51.5;
  float closeDetail=1.-smoothstep(8.,27.,depth),grit2=0.;
  if(NEEDED(closeDetail>0.||strand))grit2=noise(at.xy*18.7)+.56*noise(at.xy*39.8);
  col*=1.+closeDetail*(grit2-.78)*.57;
  col+=vec3(.031,.026,.023)*road*closeDetail*smoothstep(1.19,1.4,grit2);
  col+=vec3(.018,.026,.042)*swale*rain*grit;
  if(k==41)col*=1.-.69*props.z/255.;
  if(strand){
    float beach=(1.-smoothstep(-54.,-51.5,at.z+.35*patches))*smoothstep(875.,898.,-at.y);
    vec3 mud=mix(vec3(.014,.013,.016),vec3(.064,.052,.043),.53*grit2+.19*patches);
    col=mix(col,mud,beach*(1.-.84*road));
  }
 }
 if(k==62){
   float shelf=smoothstep(-54.6,-53.45,at.z);
   float sand=.33*noise(at.xy*.45)+.34*noise(at.xy*2.9)+.33*grit;
   float grit2=noise(at.xy*26.);
   vec3 wet=mix(vec3(.013,.014,.019),vec3(.075,.094,.131),smoothstep(.39,.73,sand));
   vec3 earth=mix(vec3(.018,.016,.016),vec3(.065,.048,.037),sand)*(.46+.56*sky);
   float sod=smoothstep(-52.2,-50.8,at.z+grit*.77);
   earth=mix(earth,grass(unevenness(),grit),sod);
   // Wear on the unpaved diagonal and the damp band above high water.
   if(at.y>0. && at.x< -324.9){
     float wear=smoothstep(.35,.88,props.y/255.+.42*(sand-.5)+.24*(noise(at.xy*.74)-.5));
     vec3 gravel=mix(vec3(.038,.027,.02),vec3(.16,.132,.091),grit2*.66);
     earth=mix(earth,gravel*(.42+.33*sky),wear);
     earth*=.75+.47*noise(at.xy*.95);
     earth+=vec3(.018,.021,.031)*wear*smoothstep(.60,.88,noise(at.xy*vec2(.44,1.64)));
     earth+=vec3(.034,.031,.02)*smoothstep(1.15,1.43,grit2);
   }
   col=mix(wet,earth,shelf)*(.67+.5*grit2+.18*noise(at.xy*8.));
   col+=vec3(.031,.022,.012)*smoothstep(.73,.88,grit2)*grit;
 }
 if(k==63){
   vec2 st=vec2(dot(at.xy,vec2(.843391,-.5373)),dot(at.xy,vec2(.5373,.843391)));
   // Narrow edge seams and long wet grain on the pile decks.
   // Material metadata holds the deck bearing, independent of the camera.
   float angle=props.w*.01231997;
   vec2 p=vec2(dot(st,vec2(cos(angle),sin(angle))),dot(st,vec2(-sin(angle),cos(angle))));
   float row=p.x*3.84;
   float grain=.38*noise(p*vec2(31.,1.5))+.27*hash(vec2(floor(row),2.))+.35*grit;
   float slot=(1.-smoothstep(.013,.067,fract(row)))*(1.-smoothstep(.1,.7,fwidth(row)));
   float wet=smoothstep(.41,.82,noise(p*vec2(.91,.28))+.16*grain);
   col=(vec3(.041,.031,.026)*(.38+1.15*grain)+vec3(.034,.041,.065)*wet*(.31+grain))*(1.-.66*slot);
 }
 if(k==49){
   col=grass(unevenness(),grit);
 }
 if(blade)col=stalk((props.w-19.)/12.);
 if(at.y < -755. && at.y >= -944. && at.x > -192. && at.x < -62.){
   // Pale paint, greyed fence boards and the wash on the north line.
   if(k==2 || k==4)col*=1.44;
   if(k==29)col=vec3(.054,.056,.061)*(.46+.68*sky)*control*(.86+.23*grit);
   if(k==20 || k==22 || k==23)col=mix(col,vec3(.038,.034,.031)*(.48+.66*grit)*sky,.38);
   if(k==37 || k==38 || k==40)col*=1.95;
 }
 // Gas Cove. Darken the weathered timber under the buildings.
 if(at.y < -1010. && at.y > -1150. && at.x> -206. && at.x< -94.){
   vec2 q=at.xy+vec2(361.81,586.67);
   vec2 p=vec2(dot(q,vec2(.843391,-.537300)),dot(q,vec2(.537300,.843391)));
   if(k==63){
     float d=length(p-vec2(433.,-302.))-6.85;
     d=min(d,length(max(vec2(0.),abs(p-vec2(450.,-304.))-vec2(7.5,4.05))));
     d=min(d,length(max(vec2(0.),abs(p-vec2(465.,-306.6))-vec2(5.5,6.3))));
     d=min(d,length(max(vec2(0.),abs(p-vec2(451.,-322.))-vec2(4.1,6.3))));
     col*=.33+.67*smoothstep(0.,2.3,d);
     LAMP(vec3(.061,.022,.003)*grit*exp(-.38*dot(p-vec2(461.,-300.),p-vec2(461.,-300.))))
   }
   if(k==15)col*=1.4;
   if(k==17)col*=1.-.64*smoothstep(-45.,-42.8,at.z+grit*.54);
 }
 // Site 306 uses otherwise unused high shade values on landscape faces.
 if(k==49 && props.w>99.5){
   if(props.w<100.5){
     vec2 flow=vec2(dot(at.xy,vec2(.84339,-.5373)),dot(at.xy,vec2(.5373,.84339)));
     // Positive v points upstream. Move small glints with the current,
     // fading them where the last riffle slips into still tidal water.
     float drift=seaTime*1.45;
     float wave=.58*noise(flow*vec2(3.,15.))+.42*noise(flow*vec2(9.,2.1));
     float ripple=noise(vec2(props.y/64.,(flow.y+drift)*7.1));
     wave=mix(wave,ripple,.54*smoothstep(-54.65,-53.9,at.z));
     float sky=pow(1.-abs(normalize(v).z),2.);
     col=mix(vec3(.009,.016,.019),vec3(.165,.222,.317),sky*(.32+wave));
     col+=vec3(.074,.083,.118)*smoothstep(.66,.85,wave)*grit;
     col=mix(vec3(.007,.010,.016)*(.68+.64*wave),col,smoothstep(-54.65,-53.6,at.z));
     if(at.z< -54.42 && hash(floor(gl_FragCoord.xy))>smoothstep(-54.65,-54.42,at.z))discard;
   }else if(props.w<101.5) col=vec3(.021,.014,.011)*(.47+grit);
   else col=mix(vec3(.17,.093,.018),vec3(.31,.28,.237),noise(at.xy*4.));
 }
 // Light, weathered north footway visible across Second in Peterson S.
 bool columbiaBoards=at.y> -406. && at.y< -400. && at.x> -307. && at.x< -131.5;
 if(k==48){
  vec2 uv=props.yz/255.;
  float knot=noise(vec2(uv.x*9.,uv.y*1.6)+floor(props.w));
  float split=noise(vec2(uv.x*29.,uv.y*3.25)+floor(props.w)*3.);
  float sheen=smoothstep(.47,.94,.75*noise(at.xy*.67)+.46*grit);
  col=vec3(.062,.052,.045)*(.49+.39*knot+.41*split)*shade*shade;
  col+=vec3(.038,.049,.082)*(.17+sheen)*(.63+.57*grit)*smoothstep(-.35,.8,shade);
  // Walls and roofs stay dry, without the gleam of a wet deck. The palest boards are new wood.
  float level=smoothstep(.93,.985,abs(n.z));
  col=mix(vec3(.071,.062,.053)*(.62+.34*knot+.36*split)*shade*shade*(1.+2.3*shade*shade*shade*shade)+.004,col,level);
  if(columbiaBoards)col=col*1.35+vec3(.025,.022,.019);
  col*=.62+.38*smoothstep(.0,.066,min(uv.x,1.-uv.x));
 }
 if(k==50 || k==51){
  vec2 xy=at.xy-vec2(-450.74567,-507.50019);
  vec2 mill=vec2(dot(xy,vec2(.826416,-.56306)),dot(xy,vec2(.56306,.826416)));
  if(k==51){
    float r=dot(abs(vec2(dot(n.xy,vec2(.826416,-.56306)),dot(n.xy,vec2(.56306,.826416)))),mill.yx)*3.8;
    float board=noise(vec2(floor(r),3.3));
    float seam=1.-smoothstep(.013,.095,abs(fract(r)-.5));
    col=vec3(.026,.022,.021)*(.48+.74*board+.23*noise(vec2(r*7.,at.z*.84)))*control;
    col*=1.-.68*seam*(1.-smoothstep(.2,.92,fwidth(r)));
    col*=.6+.4*smoothstep(-50.,-47.,at.z);
  }else if(n.z>.7){
    float r=mill.x*3.53;
    float joint=mill.y*.17+hash(vec2(floor(r),1.));
    float board=hash(vec2(floor(r),floor(joint)));
    float grain=noise(mill*vec2(34.,.89));
    float wet=smoothstep(.37,.83,noise(mill*vec2(.28,.57))+.26*grit);
    col=vec3(.033,.029,.028)*(.46+.44*board+.41*grain+.32*grit);
    col+=vec3(.034,.043,.071)*wet*(.38+grain);
    float seams=min(fract(r),fract(joint)*16.);
    col*=1.-.74*(1.-smoothstep(.015,.073,seams))*(1.-smoothstep(.2,1.,fwidth(r)));
    float edge=smoothstep(-1.,1.,mill.x)*smoothstep(-64.,-61.,-mill.x);
    col*=1.-.71*edge*(1.-smoothstep(12.,15.,-mill.y))*smoothstep(-8.,-6.,-mill.y);
    for(int j=0;j<3;j++){
      vec2 d=mill-vec2(j==0?11.07:j==1?37.66:55.36,-9.48);
      LAMP(vec3(.177,.08,.012)*exp(-dot(d*vec2(.68,.34),d*vec2(.68,.34)))*(.12+wet)*grain)
    }
  }else col=vec3(.012,.01,.011);
 }
 if(k==43&&n.z>.7){
  float plank=fract(at.x*3.66);
  float band=noise(vec2(floor(at.x*3.66),floor(at.y*.26+floor(at.x*3.66)*.43)));
  col=vec3(.026,.024,.026)*(.42+band+.45*grit+.26*noise(at.xy*vec2(38.,1.15)));
  col*=mix(.34,1.,smoothstep(0.,.054+fwidth(plank)*.1,plank));
  col+=vec3(.03,.039,.062)*smoothstep(.37,.9,noise(at.xy*.64))*(.56+grit);
 }
 if(k==46 && abs(n.z)>.4){
  vec2 d=at.xy-vec2(-361.81,-586.67);
  vec2 st=vec2(dot(d,vec2(.843391,-.5373)),dot(d,vec2(.5373,.843391)));
  // Jackson runs across Commercial. Turn the pair of wagon ruts toward
  // the bay and let them disappear as the ground falls toward the beach.
  bool jackson=st.y< -263. && st.y> -296. && abs(st.x)>9.;
  bool second=st.x>53. && st.y< -11. && !jackson;
  if(second)st.x-=99.27;
  if(jackson)st=vec2(st.y+279.,st.x);
  float r=abs(st.x);
  float axle=abs(st.x+.14*sin(st.y*.38)+.24*sin(st.y*.116)+.21*(grit-.5));
  float wheel=min(abs(axle-2.55),abs(axle-1.25));
  if(jackson)wheel+=.55*smoothstep(45.,60.,-st.y);
  float edge=st.x<0.?8.55:6.45;
  float block=1.-smoothstep(86.,90.,-st.y)+smoothstep(102.,105.,-st.y)*(1.-smoothstep(175.,181.,-st.y));
  if(jackson)block=0.;
  if(second){edge=9.8;block=1.;}
  // Different bearings for puddles, clods and fine grit. Filter the
  // close gravel as the footprint of a fragment grows down the street.
  vec2 mud=mat2(.8,.6,-.6,.8)*st;
  vec2 sub=mat2(.28,-.96,.96,.28)*st;
  float puddle=.54*noise(mud*.64)+.29*noise(sub*1.83)+.17*noise(mud*3.93);
  float wet=smoothstep(.41,.78,puddle);
  float footprint=length(fwidth(st));
  float pebbles=1.-smoothstep(.014,.08,footprint);
  if(NEEDED(pebbles>0.))pebbles*=noise(sub*37.)-.5;
  float grain=.35*noise(mud*8.3)+.25*noise(sub*13.5)+.4*grit+.26*pebbles;
  float rut=1.-smoothstep(.02,.19,wheel+.14*(grit-.5));
  col=strip(jackson?vec2(-st.x,st.y):st,jackson?vec2(.843391,-.5373):vec2(.5373,.843391),second?5.:4.);
  col*=vec3(.17,.19,.27)*(.62+.6*grain+.3*pebbles);
  col+=vec3(.028,.033,.053)*wet*(.39+grain);
  col+=vec3(.013,.014,.018)*rut*noise(vec2(st.x*33.,st.y*1.55));
  float light=exp(-.088*dot(st-vec2(6.45,-36.),st-vec2(6.45,-36.)));
  if(!second)LAMP(vec3(.164,.082,.022)*light*wet)
  col+=vec3(.031,.037,.047)*(.32+wet)*(1.-smoothstep(.046,.29,wheel));
  col+=vec3(.016,.019,.025)*wet*block*exp(-2.2*abs(r-edge+.54+grain*.25));
  col*=1.-.66*block*smoothstep(edge-.55,edge+.52,r+.26*grain);
  // The raised west bank by the hotel is outside the wagon tracks.
  if(!jackson && !second && st.x < -2.7 && st.y < -174.){
    float patchiness=noise(at.xy*.69)+.45*grit-.72;
    float bank=smoothstep(6.8,8.5,-st.x+patchiness)*smoothstep(174.,196.,-st.y);
    float clods=.46*grit+.29*noise(at.xy*9.3)+.25*noise(at.xy*28.);
    vec3 dirt=mix(vec3(.017,.015,.016),vec3(.044,.038,.034),clods)*(.71+.57*patchiness);
    dirt+=vec3(.01,.012,.018)*smoothstep(.5,.82,clods+patchiness*.4);
    vec2 shadow=max(abs(st-vec2(-18.,-208.63))-vec2(8.9,5.6),vec2(0.));
    col=mix(col,dirt*(.3+.7*smoothstep(0.,1.28,length(shadow))),bank);
  }
 }
 if(k==1||k==2||k==20||k==22||k==23||k==24||k==18){
  col*=.73+.29*noise(seed*vec2(.72,3.))+.12*noise(at.xy*.53+at.z*2.1);
  if(abs(n.z)<.12){
   float pitch=(k==22||k==23)?4.55:6.7;
   float run=at.z*pitch;
   float detail=1.-smoothstep(.19,.93,fwidth(run));
   float lap=1.-smoothstep(.033,.155,fract(run));
   float lip=smoothstep(.84,.98,fract(run));
   float tint=hash(vec2(floor(run),k));
   col*=1.+detail*(.145*lip-.54*lap+.134*(tint-.5));
   col*=.89+.17*noise(at.xy*1.56)+.094*noise(vec2(at.x+at.y,at.z*42.));
  }
 }
 if(at.y< -540. && at.y> -660. && at.x< -270. && at.x> -399.){
   vec2 delta=at.xy-vec2(-361.81,-586.67);
   vec2 uv=vec2(dot(delta,vec2(.843391,-.5373)),dot(delta,vec2(.5373,.843391)));
   vec2 a=at.xy-vec2(-360.82,-597.49),b=at.xy-vec2(-352.06,-587.13),c=uv-vec2(76.,-7.69);
   float glint=exp(-.18*dot(a,a))+exp(-.18*dot(b,b))+exp(-.16*dot(c,c));
   if(k==41||k==43||k==16||k==22||k==46)LAMP(vec3(.104,.048,.014)*glint*(grit+.12))
 }
 // Split cedar shakes and staggered brick courses, filtered to avoid
 // crawling lines in the full valley views.
 if(k==15 && n.z>.14){
   float grade=max(.19,length(n.xy));
   float u=dot(at.xy,vec2(-n.y,n.x))/grade;
   float v0=at.z/grade*5.45;
   vec2 tile=vec2(5.9*u+hash(vec2(floor(v0),.31)),v0);
   float seam=1.-smoothstep(.018,.117,fract(v0));
   float shake=hash(floor(tile));
   float weight=1.-smoothstep(.21,.88,fwidth(v0)+fwidth(u)*5.);
   col*=1.23+weight*(.62*shake-.59*seam);
   col+=vec3(.004,.006,.011)*(.44+.73*noise(at.xy*.76))*n.z;
 }
 // Lighter stepped shed roof and the shaded sill at the early gable.
 if(earlyMill && at.x> -311. && at.x< -292. && at.y< -637. && at.y> -665.){
   vec2 d=at.xy-vec2(-361.81,-586.67);
   vec2 st=vec2(dot(d,vec2(.843391,-.5373)),dot(d,vec2(.5373,.843391)));
   if(st.x>81.55 && st.x<88.95 && st.y< -22.1 && st.y> -29.2){
     if(k==15 && at.z< -49.55)col=col*1.7+vec3(.038,.041,.049)*(.69+.53*grit);
     if(k==13||k==16||k==12)col*=1.66;
   }
   if(k==46){
     vec2 edge=max(abs(st-vec2(85.23,-25.5))-vec2(3.44,3.2),0.);
     col*=.52+.48*smoothstep(0.,1.9,length(edge));
   }
 }
 // Weathered upright boards and damp shingles on the Lava Beds block.
 if(at.y< -660. && at.y> -786. && at.x> -362. && at.x< -270.){
   vec2 d=at.xy-vec2(-361.81,-586.67);
   vec2 st=vec2(dot(d,vec2(.843391,-.5373)),dot(d,vec2(.5373,.843391)));
   if(st.x>60. && st.x<133. && st.y< -51. && st.y> -141.){
     if(k==15)col=col*1.64+vec3(.007,.01,.017)*(.35+grit)*n.z*n.z;
     if(k==16||k==21||k==12||k==13){
       float run=st.x+st.y;
       float grain=noise(vec2(run*31.,at.z*1.07))+.38*noise(vec2(run*91.,at.z*4.3));
       float age=smoothstep(-51.4,-48.8,at.z+.72*grain);
       col*=vec3(1.37,1.5,1.75)*(.59+.52*age)*(.74+.56*grain);
       col+=vec3(.006,.007,.009)*(.39+age)*grain*shade;
     }
     if(k==1||k==2||k==4)col*=1.38;
     if(k==46){
       float sh=min(length(max(abs(st-vec2(83.6,-115.))-vec2(5.5,6.2),0.)),length(max(abs(st-vec2(113.4,-116.))-vec2(4.,10.),0.)));
       sh=min(sh,length(max(abs(st-vec2(78.,-78.8))-vec2(7.8,4.),0.)));
       col*=.38+.62*smoothstep(.0,2.71,sh);
       LAMP(vec3(.058,.024,.003)*exp(-.38*dot(st-vec2(87.,-75.6),st-vec2(87.,-75.6)))*grit)
     }
   }
 }
 // West porch shade, green blinds and warm reflections below the west windows.
 if(at.x< -373. && at.y< -827. && at.x> -438.){
   vec2 d=at.xy-vec2(-361.81,-586.67);
   vec2 g=vec2(dot(d,vec2(.843391,-.5373)),dot(d,vec2(.5373,.843391)));
   if(g.x>104. && g.x<139. && g.y> -272. && g.y< -251.){
     if(k==1||k==2||k==4)col*=1.4;
     if(k==28)col=vec3(.009,.022,.018)*(.6+.45*grit);
     if(k==15)col*=1.38;
     float h=at.z+51.37;
     if(h<3.57 && ((g.x>110.8 && g.x<112.57 && g.y> -263.24 && g.y< -255.7) ||
        (g.x>119.99 && g.x<129.74 && g.y< -266.46 && g.y> -268.28))) {
        if(k!=8)col*=.60+.39*smoothstep(.05,1.68,3.57-h);
     }
     if(k==49 || k==63) {
       float edge=length(max(abs(g-vec2(117.9,-260.1))-vec2(7.6,4.3),0.));
       col*=.34+.66*smoothstep(0.,2.1,edge);
       LAMP(vec3(.054,.022,.007)*bulb(vec3(g-vec2(111.,-261.6),.77))*(.4+.6*grit))
     }
   }
 }
 // The exposed boards beneath the Felker gallery catch the window light.
 if(at.x < -520. && at.y < -795.){
  vec2 d=at.xy-vec2(-361.81,-586.67);
  vec2 p=vec2(dot(d,vec2(.843391,-.5373)),dot(d,vec2(.5373,.843391)))+vec2(48.711,295.995);
  if(k==49){
    vec2 outside=max(abs(p-vec2(4.4,.92))-vec2(6.2,4.6),vec2(0.));
    col*=.43+.57*smoothstep(.0,1.55,length(outside));
    col+=vec3(.009,.009,.005)*grit*noise(p*19.);
  }
  if(k==22 && n.z>.83 && abs(at.z+49.05)<.06 && p.x<10.59 && p.y<5.47){
    float board=p.y>3.69?p.y:p.x;
    float stripe=hash(vec2(floor(board/.17),3.));
    col+=vec3(.021,.022,.029)*(.16+.4*stripe+.5*grit);
    LAMP(vec3(.052,.024,.007)*bulb(vec3(p-vec2(3.17,3.68),.6))*(.6+grit*.4))
  }
  if(k==1||k==2||k==4)col*=1.24;
  if((k==22||k==23)&&at.y< -838. && abs(n.z)<.4)col*=1.46;
 }
 // S437. Keep the brick bond square to the shaft faces and fade
 // individual joints into their average before they shimmer at distance.
 if(at.x> -391. && at.x< -353. && at.y> -840. && at.y< -806.) {
   vec2 d=at.xy-vec2(-361.81,-586.67);
   vec2 p=vec2(dot(d,vec2(.843391,-.5373)),dot(d,vec2(.5373,.843391)));
   if(p.x>104. && p.x<134. && p.y> -216. && p.y< -194.){
     float h=at.z+51.55;
     if(k==2||k==4||k==24)col*=1.42*(.59+.41*smoothstep(.24,1.79,h+.39*grit));
     if(k==12||k==13||k==20){
       float wood=noise(vec2((p.x+p.y)*34.,h*.7));
       col=col*1.87+vec3(.009,.008,.007)*wood;
     }
     if(k==17){
       vec2 a=p-vec2(113.08,-209.04);
       float u=(abs(a.x)>abs(a.y)?a.y:a.x)*4.6;
       float v=h*13.;
       float fog=smoothstep(.27,.88,max(fwidth(u),fwidth(v)));
       vec2 cell=vec2(u+.5*mod(floor(v),2.),v);
       float seam=max(1.-smoothstep(.0,.10,fract(cell.x)),1.-smoothstep(.02,.20,fract(v)));
       float stain=.67+.33*smoothstep(.18,2.3,h)-.45*smoothstep(10.25,12.5,h+.3*grit);
       float brick=mix(.81+.38*hash(floor(cell)),1.,fog);
       col=mix(col*brick*1.8,vec3(.034,.031,.029),mix(seam,.15,fog))*stain;
     }
     if(k==49||k==62||k==46||k==63){
       float edge=min(length(max(abs(p-vec2(121.7,-203.225))-vec2(9.9,4.575),0.)),
                      length(max(abs(p-vec2(118.,-209.45))-vec2(6.25,1.71),0.)));
       float track=length(max(abs(p-vec2(113.6,-210.))-vec2(3.6,2.9),0.));
       if(k!=63)col=mix(col,vec3(.033,.024,.016)*(.25+grit),1.-smoothstep(.35,2.3,track+grit));
       col*=.30+.70*smoothstep(.0,1.95,edge);
     }
   }
 } else if(k==17){
  float row=at.z*13.5;
  float u=(at.x+at.y)*4.48+mod(floor(row),2.)*.5;
  float mortar=max(1.-smoothstep(.05,.134,fract(row)),1.-smoothstep(.01,.067,fract(u)));
  col=mix(col,vec3(.031,.029,.031),mortar*(1.-smoothstep(.27,.91,fwidth(row))));
 }
 if(eye.y>60.){
  float slope=smoothstep(60.,240.,eye.y);
  if((k>=1&&k<=4)||k==24||k==18)col*=1.+1.02*slope;
  if(k==15)col*=1.+.53*slope;
  if(k==16 || k==12 || k==21)col*=1.34;
  if((k==16||k==22||k==19)&&at.y>60.&&n.z>.65)
   col+=vec3(.022,.027,.037)*(.2+.8*noise(seed*vec2(.79,14.)))*grit;
 }
 // At the hilltop the fine plank and picket meshes have streamed out.
 // Keep their width and bearing, with softer contrast at the transition.
 if(k==54||k==55){
   float stock=noise(seed*.69);
   if(k==54){
    // Blend unresolved slat gaps with the ground and retain the rails.
    float along=at.x+at.y;
    float period=along/.209;
    float farSlats=smoothstep(.24,1.,fwidth(period));
    float slot=smoothstep(.17,.32,abs(fract(period)-.5));
    float stockTone=.66+.18*noise(vec2(along*.48,5.2));
    float stain=props.w>10.?.33:stockTone*mix(1.-.76*slot,.79,farSlats);
    col=vec3(.126,.128,.142)*stain*(.66+.31*grit+.24*stock);
   }else{
    col=(columbiaBoards ? vec3(.148,.143,.139) : vec3(.079,.082,.099))*(.57+.59*grit+.35*stock);
   }
 }
 if(k==53){
   float clump=noise(seed*.96);
   float tint=.4+.55*hash(vec2(look,1.));
   vec3 green=mix(vec3(.015,.029,.032),vec3(.046,.048,.025),tint);
   green=spray>1.5?BLOSSOM:leafColour(green,sort,own,time,clump);
   col=vec3(.0025,.004,.0055)+green*1.28*pow(leaves.r,1.84)*(.21+.51*grit+.67*clump)*(.59+.64*props.z/255.);
   if(spray<.5)col=BARK*(.45+.8*leaves.r+.4*grit);
 }
 if(k==52){
   col=vec3(.004,.009,.015)*(.46+.49*props.z/255.+.42*grit+.29*noise(seed*.76));
 }
 vec3 unlit=max(vec3(0.),col-glow); // without the light of the hour
 if(other>0.){
  // The light of the hour, see daylight.js. Leaves have no side of their own, and count as
  // turned half to the light.
  vec3 to=vec3(n.x,n.z,-n.y);
  bool leaf=k==52||k==53;
  float sunlit=sunlitAt(vec3(at.x,at.z,-at.y),leaf?beamWay:to);
  if(leaf)to=normalize(beamWay*.8+vec3(0.,.6,0.)+to*.4);
  col=max(vec3(0.),col-glow);
  if(ground||blade||(k>=48&&k<=51)||k==62||k==63)col=dried(col);
  if(lying>0.){
   if(leaf)col=mix(col,SNOW*.6,.6*lying*smoothstep(.45,.8,grit));
   else if(k!=49&&k!=54&&k!=55)col=snowed(col,vec3(at.x,at.z,-at.y),vec3(n.x,n.z,-n.y));
  }
  unlit=col;
  col=held(col*hourOn(to,sunlit))+glow*lampLight+glass*sunlit;
 }
 if(streetLit>0)col+=min(unlit*PAINT,vec3(.7))*streetLight(vec3(at.x,at.z,-at.y),vec3(n.x,n.z,-n.y));
 // On foot the farther town stands in the mist of the relief and the bay behind it.
 float far=beyond(depth,visibility);
 vec3 distant=vec3(0.);
 // Match the west bluff and the outlying firs to the atmospheric
 // perspective of the relief beyond the walkable grid.
 if(far<1. && at.x < -220. && at.y>150. && depth>280.){
   float rim=smoothstep(220.,310.,-at.x)*smoothstep(150.,345.,at.y)*smoothstep(280.,550.,depth);
   vec3 local=1.055*pow(max(vec3(.0005),col),vec3(1./2.4))-.055;
   vec3 haze=mist(local,vec3(-v.x,-v.z,v.y),at.z+54.65);
   col=mix(col,pow((haze+.055)/1.055,vec3(2.4)),rim);
   depth*=1.-rim;
 }
#ifdef HEADLAMP
 if(headlight.w>0.)col+=min(col*PAINT,vec3(.7))*beam(vec3(at.x,at.z,-at.y),vec3(n.x,n.z,-n.y));
#endif
 if(far>0.)distant=mist(1.055*pow(max(vec3(.0005),col*clearLight()),vec3(1./2.4))-.055,vec3(-v.x,-v.z,v.y),at.z+54.65);
 depth=mix(depth,depth*.27+min(depth,500.)*.13,visibility);
 // As in mist(): clear air from high above, and more light on the roofs.
 float aloft=clearAir();
 depth*=mix(1.,.16,aloft);
 col*=clearLight();
 float fog=clamp((depth-32.)/184.,0.,1.);
 // Retain separation between the north walls and wet cedar roofs in the
 // middle ground. Ease back into the far haze beyond the commercial core.
 float focus=visibility*smoothstep(32.,137.,depth)*(1.-smoothstep(260.,418.,depth));
 fog*=1.-.48*focus;
 if((k>=1&&k<=4)||k==24)col*=1.+.34*focus;
 if(k==15)col*=1.+focus*(.59*noise(at.xy*.39)-.37);

 col=mix(col,hazeNear,.18*fog);
 col=mix(col,hazeFar,.86*smoothstep(175.,1070.,depth));
 vec3 shown=murked(1.055*pow(max(vec3(.0005),col),vec3(1./2.4))-.055,depth);
 shown=mix(shown,distant,far);
 // The bank below Front runs on into the relief north of y 304. Let its cover
 // change over sixty metres, in patches, and not along a line.
 if(k==62 && at.x< -324.9 && at.y>236.)
   shown=mix(shown,wild(vec3(at.x,at.z,-at.y)),smoothstep(240.,296.,at.y+34.*(noise(at.xy*.09)-.5)*smoothstep(304.,280.,at.y)));
 gl_FragColor=vec4(shown,1.);
}`;
export const finish = `
uniform sampler2D capture;
uniform sampler2D sceneDepth;
uniform mat4 invProjection;
uniform bool shadeContacts;
uniform vec2 pixel;
uniform float amount;
varying vec2 st;
${grain}
// The town in the light of the days that go by, see sunTrail.js. White when they stand still.
uniform vec3 daylight;
// And as the eye takes it in, see iris.js.
${developedGLSL}
vec3 tap(vec2 q){vec3 c=texture2D(capture,q).rgb*daylight;return aperture==1.?c:developed(c,aperture);}
// Short-range contact shade for recessed openings, porches and foundations.
// Use the actual camera projection, including the principal-point shift in a crop.
vec3 viewAt(vec2 uv){
 vec4 v=invProjection*vec4(uv*2.-1.,texture2D(sceneDepth,uv).r*2.-1.,1.);
 return v.xyz/v.w;
}
// Steam in front of a wall hides its shade as well. The alpha tells how clear it is.
float contact(vec2 uv){
 if(!shadeContacts)return 1.;
 vec3 p=viewAt(uv);
 vec3 n=cross(dFdx(p),dFdy(p));
 if(-p.z>105.||dot(n,n)<1.e-16)return 1.;
 n=normalize(n);
 if(dot(n,p)>0.)n=-n;
 float angle=hash(gl_FragCoord.xy)*6.283185;
 vec2 axis=vec2(cos(angle),sin(angle));
 float radius=clamp(.34/(-p.z*pixel.y*invProjection[1][1]),3.,35.);
 float sum=0.;
 for(int i=0;i<12;i++){
  float t=(float(i)+.5)/12.;
  vec3 d=viewAt(uv+pixel*axis*(1.+radius*t*t))-p;
  float len=max(.001,length(d));
  sum+=max(0.,dot(d,n)/len-.105)*(1.-smoothstep(.065,.96,len));
  axis=mat2(-.737369,.67549,-.67549,-.737369)*axis;
 }
 return 1.-min(.48,.107*sum)*(1.-smoothstep(48.,105.,-p.z))*texture2D(capture,uv).a;
}
void main(){
 vec3 base=tap(st);
 if(amount<.0001){gl_FragColor=vec4(base*contact(st),1.);return;}
 vec2 q=st-.5;
 float r=dot(q,q)*2.;
 vec2 v=st-.002*r*q;
 vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
 vec3 sharp=tap(v);
 vec3 blur=(tap(v+dx)+tap(v-dx)+tap(v+dy)+tap(v-dy))*.25;
 vec3 bleed=(tap(v+3.*dy)+tap(v-3.*dy))*.5;
 vec3 edge=(tap(v+2.*dx)+tap(v-2.*dx)+bleed*2.)*.25;
 vec3 col=mix(sharp,blur,.56)+.11*(blur-edge)+.06*(bleed-sharp);
 col.r+=tap(v+q*pixel*r).r-sharp.r;
 col.b+=tap(v-q*pixel*r).b-sharp.b;
 col+=max(edge-vec3(.59,.47,.35),vec3(0.))*.22;
 // By the depths of the very pixel. The lens would read one of them twice along an arc, and draw it.
 col*=contact(st);
 float y=dot(col,vec3(.299,.587,.114));
 col=mix(vec3(y),col,.94);
 col*=1.-.047*r-.089*r*r;
 col+=vec3(-.006,-.004,.009)-.024*(1.-smoothstep(.02,.22,y));
 vec2 p=gl_FragCoord.xy;
 float fine=hash(p)+hash(p+50.)+hash(p+91.)-1.5;
 vec3 rgb=vec3(hash(p+12.),hash(p+3.),hash(p+146.))-.5;
 vec2 block=floor(p/8.);
 float jpeg=hash(block)-.5;
 vec3 cnoise=vec3(noise(p*.32),noise(p*.27+4.),noise(p*.26+12.))-.5;
 col+=(1.-.88*y)*(fine*.039+rgb*.024+cnoise*.041+jpeg*.016);
 col=floor(col*107.+.5)/107.;
 gl_FragColor=vec4(mix(base,col,amount),1.);
}`;

import * as T from "three";
import { light } from "../daylight.js";
import { dusk } from "../horizon.js";
import { f, painted, pours } from "../machinery/lamplit.js";
import { made } from "../phonograph/surfaces.js";
import { noise } from "../smoke.js";
import { door, hall, lamps, openings, porch, room, thin } from "./studioPlan.js";
// The light in the gallery: what the sky gives through the muslin of its windows, and after
// dark two oil lamps. In all four portraits it comes from the left of the photographer, where
// the east windows of the house are.
const part = f(room.x[0] - thin / 2); // the partition between the hall and the studio

export const studio = painted({
  lanterns: lamps, outside: "0.", carry: 60, bounce: 1.4, dust: 0.1, made, tint: [1, 0.61, 0.29],
  shade: {
    from: [hall.x[0] - 0.2, room.y[0] - 0.2, -0.2], cell: [0.1, 0.1, 0.1], count: [68, 78, 34], reach: 70, lamps: lamps.map(([x, y, z, p]) => [x, y, z, p]),
    room: (x) => (x > room.x[0] - thin / 2 ? 1 : 0),
  },
  inside: ` float x=p.x,y=-p.z,z=p.y;
 return z>-.2&&z<${f(room.high + 0.15)}&&x>${f(hall.x[0] - 0.1)}&&x<${f(room.x[1] + 0.1)}&&y<${f(room.y[1] + 0.12)}&&(y>${f(hall.y[0] - 0.05)}||x>${part}&&y>${f(room.y[0] - 0.12)})?1.:0.;`,
  evening: ` float sum=0.;
 if(p.x>${part}){
 ${pours(openings)}
 }else{
 ${pours(porch)}
 sum+=.012;
 }
 return vec3(.215,.225,.255)*skyShare()*sum;`,
  // The lamps burn from dusk on, and each lights its own room, and a little through the door.
  lights: "lampLight*through(l.xyz,p)",
  more: `float through(vec3 l,vec3 p){
 if((l.x>${part})==(p.x>${part}))return 1.;
 vec3 a=mix(l,p,clamp((${part}-l.x)/(p.x-l.x),0.,1.));
 float s=.03+.05*abs(p.x-(${part}));
 return smoothstep(-s,s,-a.z-(${f(door.y[0])}))*smoothstep(-s,s,${f(door.y[1])}+a.z)*smoothstep(-s,s,${f(door.high)}-a.y);
}`,
  swept: " float round_=1.;",
});

// White muslin before a window: it shines with the light of the sky, and the bars of the sash
// show through it. st runs over the opening.
export const muslinMaterial = () => new T.ShaderMaterial({
  side: T.DoubleSide, uniforms: { ...light },
  vertexShader: "varying vec3 at;varying vec2 st;void main(){st=uv;vec4 p=modelMatrix*vec4(position,1.);at=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
  fragmentShader: `varying vec3 at;varying vec2 st;
${noise}
${dusk}
float bar(float x,float n,float wide){x=abs(fract(x*n+.5)-.5)/n;return smoothstep(wide*2.2,wide*.6,x);}
void main(){
 vec2 in_=step(vec2(0.),st)*step(st,vec2(1.));
 float open=in_.x*in_.y,shadow=max(bar(st.x,3.,.02),max(bar(st.y,4.,.009),bar(st.y,2.,.02)));
 float folds=.86+.16*sin(st.x*31.+2.*sin(st.y*2.7))+.1*noise(vec2(st.x*9.,st.y*3.));
 vec3 col=vec3(.31,.32,.33)*skyShare()*mix(.3,1.-.42*shadow,open)*folds;
 col+=vec3(.05,.03,.013)*lampLight;
 gl_FragColor=vec4(shown(col),1.);
}`,
});

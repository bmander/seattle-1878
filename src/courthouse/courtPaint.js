import * as T from "three";
import { light } from "../daylight.js";
import { dusk } from "../horizon.js";
import { f, painted, pours } from "../machinery/lamplit.js";
import { drawing } from "../machinery/workshop.js";
import { made } from "../phonograph/surfaces.js";
import { clockTime, dome, drum, entry, front, holes, lamps, levels, openings, rotunda, stairHouse, tower, wells, wing, wings } from "./courtPlan.js";
// The light in the court house: the sky in its windows, in the glass over the two wells, in the
// round windows of the tower and through the dials of the clocks, and gas. The halls lie deep in
// the house, so a little gas burns there by day too. The halls and the tower each have their own.
const [tx, ty] = tower, { offices, courts, gallery, clock, lookout } = levels, split = courts - 0.15;
const share = (day, same) => ({ lights: `mix(${f(day)},1.,lampLight)*through(l.xyz,p)`, more: `float through(vec3 l,vec3 p){\n${same}\n}` });
const common = { outside: "0.", made, dust: 0.12, bounce: 1.3, carry: 260, tint: [1, 0.66, 0.36], swept: " float round_=1.;" };
const [open] = holes.courts;

export const halls = painted({
  ...common, lanterns: lamps.halls,
  shade: { from: [wings[0][0] - 0.4, front.face - 0.1, -0.2], cell: [0.3, 0.3, 0.25], count: [189, 54, 60], reach: 80, lamps: lamps.halls, room: (x, y, z) => (z > split ? 1 : 0) },
  inside: ` float x=p.x,y=-p.z,z=p.y;
 if(z<-.2||z>${f(levels.tower + 0.05)}||y>${f(wing.y[1] + 0.12)})return 0.;
 if(y<${f(rotunda.y[0] + 0.05)}&&z<${f(entry.high + 0.1)})return x>${f(entry.x[0] - 0.12)}&&x<${f(entry.x[1] + 0.12)}&&y>${f(front.back - 0.42)}||z>${f(offices - 0.1)}&&x>${f(rotunda.x[0] - 0.15)}&&x<${f(rotunda.x[1] + 0.15)}&&y>${f(rotunda.y[0] - 0.15)}?1.:0.;
 if(z<${f(offices - 0.15)})return 0.;
 if(x>${f(rotunda.x[0] - 0.15)}&&x<${f(rotunda.x[1] + 0.15)})return y>${f(rotunda.y[0] - 0.15)}?1.:0.;
 return y>${f(wing.y[0] - 0.12)}&&(z<${f(split)}?x>${f(wings[0][0] - 0.45)}&&x<${f(wings[1][1] + 0.45)}:x>${f(wells[0][0] - 0.35)}&&x<${f(wells[1][1] + 0.35)})?1.:0.;`,
  evening: ` float sum=0.;
 ${pours(openings.halls)}
 return vec3(.24,.25,.275)*skyShare()*(sum+.006);`,
  ...share(0.4, ` if((l.y>${f(split)})==(p.y>${f(split)}))return 1.;
 return .45*smoothstep(${f(open[0][0] - 0.6)},${f(open[0][0] + 0.6)},p.x)*smoothstep(${f(open[1][0] + 0.6)},${f(open[1][0] - 0.6)},p.x)*smoothstep(-6.2,-5.,-p.z);`),
});

const zone = (z) => (z > clock - 0.2 ? 2 : z > gallery - 0.2 ? 1 : 0);
export const above = painted({
  ...common, lanterns: lamps.tower,
  shade: { from: [tx - 5.6, ty - 5.6, levels.tower - 0.4], cell: [0.2, 0.2, 0.2], count: [56, 56, 136], reach: 60, lamps: lamps.tower, room: (x, y, z) => zone(z) },
  inside: ` vec2 a=abs(vec2(p.x-(${f(tx)}),-p.z-(${f(ty)})));
 float z=p.y,o=max(max(a.x,a.y),(a.x+a.y)*.7071);
 if(z<${f(levels.tower - 0.4)}||z>${f(lookout + 0.1)})return 0.;
 return o<(z<${f(gallery - 0.12)}?${f(drum.out - 0.03)}:z<${f(clock - 0.4)}?${f(stairHouse.out - 0.03)}:z<${f(dome.at(-1)[1])}?5.5:2.2)?1.:0.;`,
  evening: ` float sum=0.;
 if(p.y<${f(gallery - 0.2)}){
 ${pours(openings.tower)}
 }else if(p.y<${f(clock - 0.2)}){
 ${pours(openings.house)}
 }else{
 ${pours(openings.dome)}
 }
 return vec3(.24,.25,.275)*skyShare()*(sum+.006);`,
  ...share(0.15, ` float s=step(${f(gallery - 0.2)},p.y)+step(${f(clock - 0.2)},p.y),t=step(${f(gallery - 0.2)},l.y)+step(${f(clock - 0.2)},l.y);
 return s==t?1.:0.;`),
});

// The twelve figures of a dial, each with its foot to the middle, in black on white.
function figures(c, w) {
  c.fillStyle = "#fff", c.fillRect(0, 0, w, w), c.fillStyle = "#000", c.textAlign = "center", c.textBaseline = "middle", c.font = "700 56px Georgia, 'Times New Roman', serif";
  ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"].forEach((name, i) => { c.save(), c.translate(w / 2, w / 2), c.rotate((i * Math.PI) / 6), c.fillText(name, 0, -0.745 * (w / 2), 86), c.restore(); });
}
// Glass that one cannot see through: it shines with the light of the sky. As a dial, uv runs
// over the face as the street sees it, so that from within its hands go backward.
export const paneMaterial = (dial = false) => new T.ShaderMaterial({
  side: T.DoubleSide, uniforms: { ...light, ...(dial && { figures: { value: drawing(512, 512, figures) } }) },
  vertexShader: "varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: `varying vec2 st;
${dial ? "uniform sampler2D figures;" : ""}
${dusk}
float hand(vec2 p,float turn,float long_,float wide){
 vec2 w=vec2(sin(turn),cos(turn));
 float s=dot(p,w),c=abs(p.x*w.y-p.y*w.x),e=fwidth(c);
 return smoothstep(wide+e,wide-e,c)*step(-.14,s)*step(s,long_);
}
void main(){
 vec3 col=vec3(.2,.21,.222)*skyShare()+vec3(.075,.045,.018)*lampLight;
 ${dial ? `vec2 p=st*2.-1.;float r=length(p),e=fwidth(r),a=atan(p.x,p.y)/6.28318;
 if(r>1.)discard;
 float minute=abs(fract(a*60.+.5)-.5)/60.*6.28318*r;
 float ink=1.-texture2D(figures,st).r+smoothstep(.009,.005,minute)*step(.89,r)*step(r,.95);
 ink=max(ink,max(smoothstep(.012+e,.012,abs(r-.88)),smoothstep(.012+e,.012,abs(r-.96))));
 ink=max(ink,max(hand(p,${f(clockTime[0])},.5,.05),hand(p,${f(clockTime[1])},.8,.032)));
 ink=max(ink,smoothstep(.09,.08,r));
 col*=(1.-.93*min(1.,ink))*(1.-.12*r*r);` : `col*=.9+.1*smoothstep(0.,.05,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));`}
 gl_FragColor=vec4(shown(col),1.);
}`,
});

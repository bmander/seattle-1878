import * as T from "three";
import { light } from "../daylight.js";
import { dusk } from "../horizon.js";
import { f, painted, pours } from "../machinery/lamplit.js";
import { made } from "../phonograph/surfaces.js";
import { ceilings, hall, hatch, lamps, levels, north, openings, south, spire, tower, V } from "./schoolPlan.js";
// The light in the school: the sky in the windows of both towers, at the two ends of each hall, and in
// the open doors, and gas. In the clock tower it is the low windows under the dials and the hatch.
const [tx, ty] = tower, { second, third, clock, loft } = levels, under = (z) => z - 0.16;
const common = { outside: "0.", made, dust: 0.1, bounce: 1.3, carry: 260, tint: [1, 0.66, 0.36], swept: " float round_=1.;" };
// The lamps of another floor give nothing here, and by day all burn low.
const share = (day, same) => ({ lights: `mix(${f(day)},1.,lampLight)*through(l.xyz,p)`, more: `float through(vec3 l,vec3 p){\n${same}\n}` });
const storey = (z) => (z > under(third) ? 2 : z > under(second) ? 1 : 0), [a, b, c] = openings.halls;

export const halls = painted({
  ...common, lanterns: lamps.halls,
  shade: { from: [-23.5, -3.8, -0.3], cell: [0.3, 0.3, 0.3], count: [157, 26, 54], reach: 80, lamps: lamps.halls, room: (x, y, z) => storey(z) },
  inside: ` float x=p.x,y=-p.z,z=p.y;
 if(z<-.2||z>${f(ceilings.tower + 0.05)}||x<${f(north.face + 0.03)}||x>${f(south.face - 0.03)})return 0.;
 if(x>${f(hall.x[0] - 0.1)}&&x<${f(hall.x[1] + 0.1)})return y>${f(V[0] - 0.24)}&&y<${f(V[1] + 0.24)}?1.:0.;
 return y>${f(north.sides[0] - 0.05)}&&y<${f(north.sides[1] + 0.05)}?1.:0.;`,
  evening: ` float sum=0.;
 if(p.y<${f(under(second))}){
 ${pours(a)}
 }else if(p.y<${f(under(third))}){
 ${pours(b)}
 }else{
 ${pours(c)}
 }
 return vec3(.24,.25,.275)*skyShare()*(sum+.011);`,
  ...share(0.3, ` float s=step(${f(under(second))},p.y)+step(${f(under(third))},p.y),t=step(${f(under(second))},l.y)+step(${f(under(third))},l.y);
 return s==t?1.:0.;`),
});

export const above = painted({
  ...common, lanterns: lamps.tower,
  shade: { from: [tx - 3.8, ty - 3.8, ceilings.tower - 0.1], cell: [0.2, 0.2, 0.2], count: [38, 38, 84], reach: 60, lamps: lamps.tower, room: (x, y, z) => (z > loft - 0.1 ? 1 : 0) },
  inside: ` vec2 a=abs(vec2(p.x-(${f(tx)}),-p.z-(${f(ty)})));
 float z=p.y;
 if(z<${f(clock - 0.34)}||z>${f(hatch.z)})return 0.;
 return z<22.?a.x<3.66&&a.y<3.66?1.:0.:a.x<${f(spire.x(22))}-(z-22.)*.3706+.14&&a.y<${f(spire.y(22))}-(z-22.)*.3106+.14?1.:0.;`,
  evening: ` float sum=0.;
 if(p.y<${f(loft - 0.05)}){
 ${pours(openings.tower)}
 }
 ${pours(openings.spire)}
 return vec3(.24,.25,.275)*skyShare()*(sum+.022);`,
  ...share(0.7, ` return step(${f(loft - 0.05)},p.y)==step(${f(loft - 0.05)},l.y)?1.:0.;`),
});

// Ground glass over the doors of the rooms: it shines with the light of the sky.
export const paneMaterial = () => new T.ShaderMaterial({
  side: T.DoubleSide, uniforms: { ...light },
  vertexShader: "varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: `varying vec2 st;
${dusk}
void main(){
 vec3 col=(vec3(.17,.178,.188)*skyShare()+vec3(.075,.045,.018)*lampLight)*(.88+.12*smoothstep(0.,.08,min(min(st.x,1.-st.x),min(st.y,1.-st.y))));
 gl_FragColor=vec4(shown(col),1.);
}`,
});

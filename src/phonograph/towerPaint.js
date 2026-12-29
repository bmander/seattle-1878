import { centre, track } from "./slidingDoors.js";
import { rear, wing } from "./residencePlan.js";
import { f, painted, pours } from "../machinery/lamplit.js";
import { made } from "./surfaces.js";
import { attic, bay, front, hall, lamps, levels, openings, parlour, rows, tower } from "./towerPlan.js";
// The light in the house with the tower: the sky in its windows, and an oil lamp or two on
// every storey. Each lights its own storey, and through the wells of the stairs a little of the next.
const { p: P, q: Q, mid: [cx, cy] } = tower, T = 0.12;
const wall = (hall.x[1] + parlour.x[0]) / 2; // between the hall and the parlour, in x
const by = (storey) => pours(openings.filter((o) => o.storey === storey));

export const house = painted({
  lanterns: lamps, outside: "0.", carry: 70, bounce: 1.5, dust: 0.16, made, tint: [1, 0.61, 0.29],
  shade: {
    from: [-3.6, -6.6, -0.3], cell: [0.15, 0.15, 0.15], count: [48, 145, 104], reach: 40, lamps: lamps.map(([x, y, z, p]) => [x, y, z, p]),
    room: (x, y, z) => (z < 3.9 ? (x > wall && y < rear ? 5 : 0) : z < levels.attic - 0.05 ? 1 : z > levels.bell - 0.05 ? 4 : y > -3.45 ? 2 : 3),
  },
  inside: ` float x=p.x,y=-p.z,z=p.y,a=x-(${f(cx)}),b=y-(${f(cy)});
 if(z<-.2||z>15.)return 0.;
 if(z<${f(levels.attic - 0.1)}){
   bool main=abs(x)<3.49&&y>${f(front)}&&y<${f(rear+T)};
   bool projection=x>${f(bay.x[0]-T)}&&x<${f(bay.x[1]+T)}&&y>${f(bay.y[0]-T)}&&y<${f(front+T)};
   bool service=z<2.72&&x>${f(wing[0]-T)}&&x<${f(wing[1]+T)}&&y>${f(rear-T)}&&y<${f(wing[3]+T)};
   return main||projection||service?1.:0.;
 }
 if(z>${f(rows[0][2])})return abs(a)<${f(rows[0][0])}&&abs(b)<${f(rows[0][1])}?1.:0.;
 if(abs(a)<${f(P + 0.08)}&&abs(b)<${f(Q + 0.08)})return 1.;
 return z<${f(attic.high + T)}&&x>${f(attic.x[0] - T)}&&x<${f(attic.x[1] + T)}&&y>${f(attic.y[0] - T)}&&y<${f(attic.y[1] + T)}?1.:0.;`,
  evening: ` float sum=0.;
 if(p.y<3.9&&p.x>${f(wall)}&&-p.z<${f(rear)}){
 ${by(5)}
 }else if(p.y<3.9){
 ${by(0)}
 }else if(p.y<${f(levels.attic - 0.05)}){
 ${by(1)}
 }else if(p.y>${f(levels.bell - 0.05)}){
 ${by(4)}
 }else{
 ${by(3)}
 sum*=smoothstep(3.,3.6,p.z);
 }
 return vec3(.21,.235,.31)*skyShare()*sum;`,
  lights: "reaches(l.xyz,p)",
  swept: " float round_=1.;",
  more: `uniform float opening;
float storey(vec3 p){return p.y<3.9?(p.x>${f(wall)}&&-p.z<${f(rear)}?5.:0.):p.y<${f(levels.attic - 0.05)}?1.:p.y>${f(levels.bell - 0.05)}?4.:p.z<3.45?2.:3.;}
// What comes through the open door of the parlour, from a flame at l to the place p.
float door(vec3 l,vec3 p){
 vec3 a=mix(l,p,clamp((${f(wall)}-l.x)/(p.x-l.x),0.,1.));
 float s=.02+.05*abs(p.x-(${f(wall)}));
 return smoothstep(-s,s,-a.z-(${f(parlour.door[0])}))*smoothstep(-s,s,${f(parlour.door[1])}+a.z)*smoothstep(-s,s,${f(parlour.head)}-a.y);
}
// From one storey to the next there is only the well: nothing gets far beyond its own floor.
float reaches(vec3 l,vec3 p){
 float a=storey(l),b=storey(p);
 // A moving pair interrupts the lamplight between parlors.
 if(a==5. && b==5. && (l.z+${f(track)})*(p.z+${f(track)})<0.){
   vec3 hit=mix(l,p,(p.z+${f(track)})/(p.z-l.z));
   return (1.-smoothstep(opening-.03,opening+.03,abs(hit.x-${f(centre)})))*step(hit.y,2.64)*step(.001,opening);
 }
 if(a==b)return 1.;
 if(a>4.5||b>4.5)return min(a,b)<.5?door(l,p):0.;
 if(b<1.5&&a<1.5)return (1.-smoothstep(-2.45,-2.2,p.x))*(1.-smoothstep(.2,1.1,abs(p.y-3.9)));
 if(min(a,b)>1.5&&max(a,b)<3.5)return .8;
 return 0.;
}`,
});

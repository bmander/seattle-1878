import { f, painted, pours } from "../machinery/lamplit.js";
import { attic, front, hall, lamps, levels, openings, rows, tower } from "./towerPlan.js";
// The light in the house with the tower: the sky in its windows, and one oil lamp on every
// storey. Each lights its own storey, and through the wells of the stairs a little of the next.
const { p: P, q: Q, mid: [cx, cy] } = tower, T = 0.12;
const by = (storey) => pours(openings.filter((o) => o.storey === storey));

export const house = painted({
  lanterns: lamps, outside: "0.", carry: 70, bounce: 1.5, dust: 0.25,
  shade: {
    from: [-3.5, -6.6, -0.3], cell: [0.15, 0.15, 0.15], count: [47, 69, 104], reach: 40, lamps: lamps.map(([x, y, z, p]) => [x, y, z, p]),
    room: (x, y, z) => (z < 3.9 ? 0 : z < levels.attic - 0.05 ? 1 : z > levels.bell - 0.05 ? 4 : y > -3.45 ? 2 : 3),
  },
  inside: ` float x=p.x,y=-p.z,z=p.y,a=x-(${f(cx)}),b=y-(${f(cy)});
 if(z<-.2||z>15.)return 0.;
 if(z<${f(levels.attic - 0.1)})return x>${f(hall.x[0] - T)}&&x<${f(hall.x[1] + T)}&&y>${f(front + 0.04)}&&y<${f(hall.y[1] + T)}?1.:0.;
 if(z>${f(rows[0][2])})return abs(a)<${f(rows[0][0])}&&abs(b)<${f(rows[0][1])}?1.:0.;
 if(abs(a)<${f(P + 0.08)}&&abs(b)<${f(Q + 0.08)})return 1.;
 return z<${f(attic.high + T)}&&x>${f(attic.x[0] - T)}&&x<${f(attic.x[1] + T)}&&y>${f(attic.y[0] - T)}&&y<${f(attic.y[1] + T)}?1.:0.;`,
  evening: ` float sum=0.;
 if(p.y<3.9){
 ${by(0)}
 }else if(p.y<${f(levels.attic - 0.05)}){
 ${by(1)}
 }else if(p.y>${f(levels.bell - 0.05)}){
 ${by(4)}
 }else{
 ${by(3)}
 sum*=smoothstep(3.,3.6,p.z);
 }
 return vec3(.115,.132,.19)*skyShare()*sum;`,
  lights: "reaches(l.xyz,p)",
  swept: " float round_=1.;",
  more: `float storey(vec3 p){return p.y<3.9?0.:p.y<${f(levels.attic - 0.05)}?1.:p.y>${f(levels.bell - 0.05)}?4.:p.z<3.45?2.:3.;}
// From one storey to the next there is only the well: nothing gets far beyond its own floor.
float reaches(vec3 l,vec3 p){
 float a=storey(l),b=storey(p);
 if(a==b)return 1.;
 if(b<1.5&&a<1.5)return (1.-smoothstep(-2.45,-2.2,p.x))*(1.-smoothstep(.2,1.1,abs(p.y-3.9)));
 if(a>1.5&&b>1.5&&max(a,b)<3.5)return .8;
 return 0.;
}`,
});

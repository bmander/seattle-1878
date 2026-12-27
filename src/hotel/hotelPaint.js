import { f, painted, pours, v3 } from "../machinery/lamplit.js";
import * as hall from "./hallPlan.js";
import { back, ceiling, desk, door, ends, fire, front, lanterns, mirror, north, openings, south, splay, stairs, upstairs, west } from "./hotelPlan.js";
// The light in the empty hotel: the sky in its windows at the hour of the day, the
// lanterns of the watchman and his fire. No gas or current was ever laid on before 1903. The
// lanterns are stronger than any was, so that one sees the rooms. See machinery/lamplit.js.
// The lobby and the dining hall each have their own, since neither sees much of the other.
const flat = (p) => `vec2(${f(p[0])},${f(p[1])})`;

export const lobby = painted({
  lanterns, outside: ".25*step(p.y,4.)*step(-p.z,-5.)",
  shade: { from: [ends[0] - 0.2, door - 0.4, -0.4], cell: [0.2, 0.2, 0.18], count: [177, 84, 50], reach: 62, lamps: [...lanterns.map(([x, y, z, p]) => [x, y, z, p]), [...fire, 0.8]] },
  inside: ` float x=p.x,y=-p.z,z=p.y;
 if(z<-.2||z>${f(upstairs.ceiling + 0.2)}||x<${f(ends[0] - 0.15)}||x>${f(ends[1] + 0.15)})return 0.;
 if(z>${f(ceiling + 0.12)})return x>${f(stairs.west - 0.2)}&&x<${f(stairs.east + 0.3)}&&y>.2&&y<${f(back + 0.2)}?1.:0.;
 if(y>(${f(south - 0.1)})&&y<${f(north + 0.1)})return 1.;
 if(x<${f(west - 0.1)}||x>${f(mirror(west) + 0.1)})return 0.;
 if(y>0.)return x>${f(stairs.west - 0.15)}&&x<${f(desk.piers[2] + desk.wide + 0.15)}&&y<${f(back + 0.2)}?1.:0.;
 if(y>${f(front - 0.1)})return 1.;
 float in_=min(x-(${f(splay[0][0])}),${f(mirror(splay[0][0]))}-x);
 return y>${f(door - 0.1)}&&in_>((${f(front)})-y)*${f((splay[1][0] - splay[0][0]) / (front - door))}-.12?1.:0.;`,
  evening: ` float sum=0.;
 ${pours(openings)}
 // The corridor sees the windows only from its mouth, the stairs through the lobby.
 float far=max((${f(west)})-p.x,p.x-(${f(mirror(west))}));
 return vec3(.115,.132,.19)*skyShare()*sum*(1.-.85*smoothstep(-.3,3.,far));`,
  fire: ` vec3 a=${v3(fire)}+vec3(0.,.1,.45)-p;float q=dot(a,a);a/=sqrt(q);
 // The fire shines out of its arch.
 float hot=glow*2.6*(p.z<-6.45&&p.y<1.5?1.:smoothstep(-.1,.5,p.z+6.5))*in_*mix(1.,shadow.x,.5)*smoothstep(150.,60.,q);
 col+=vec3(1.,.36,.09)*hot/(1.1+q)*(paint.rgb*max(0.,dot(d,a)*.8+.2)+paint.a*.35*pow(max(0.,dot(normalize(a+w),d)),18.));`,
  swept: ` float round_=exp(-1.6*pow(abs(p.z+1.7+.35*sin(p.x*.7)),2.))+exp(-1.2*pow(p.x-2.5,2.))*step(-1.7,p.z);`,
});

const { annex, corners, mid } = hall, wall = f(hall.mid - hall.half), bays = [1, 3, 5, 7].map((i) => { const [a, b] = [corners[i], corners[(i + 1) % 8]], l = hall.long(i); return `dot(vec2(x,y)-${flat(a)},${flat([-(b[1] - a[1]) / l, (b[0] - a[0]) / l])})`; });
export const dining = painted({
  lanterns: hall.lanterns, outside: "0.", fire: "", bounce: 1.3, carry: 420,
  shade: { from: [annex.x[0] - 0.3, back - 0.1, -0.3], cell: [0.24, 0.24, 0.24], count: [105, 110, 58], reach: 90, lamps: hall.lanterns.map(([x, y, z, p]) => [x, y, z, p]) },
  inside: ` float x=p.x,y=-p.z,z=p.y;
 if(z<-.2||z>${f(hall.ridge + 0.2)}||y<${f(back - 0.05)}||y>${f(hall.north + 0.2)})return 0.;
 if(x<${wall})return x>${f(annex.x[0] - 0.15)}&&y>${f(annex.y[0] - 0.15)}&&y<${f(annex.y[1] + 0.15)}&&z<${f(annex.high + 0.15)}?1.:0.;
 return x<${f(mid + hall.half + 0.15)}&&min(min(${bays[0]},${bays[1]}),min(${bays[2]},${bays[3]}))>-.15?1.:0.;`,
  // The hall has its windows to itself. Those of the annex reach it through the wide opening.
  evening: ` float sum=0.;
 if(p.x>${f(mid - hall.half - 0.1)}){
 ${pours(hall.openings)}
 }
 float near_=smoothstep(${f(mid - hall.half + 2.5)},${f(mid - hall.half - 1)},p.x);
 if(near_>0.){
 float hall_=sum;sum=0.;
 ${pours(hall.side)}
 sum=hall_+sum*near_;
 }
 return vec3(.115,.132,.19)*skyShare()*sum;`,
  swept: ` float round_=exp(-.35*pow(p.x-${f(mid + 2)},2.))*smoothstep(-${f(hall.north - 2)},-${f(hall.north - 6)},p.z);`,
});

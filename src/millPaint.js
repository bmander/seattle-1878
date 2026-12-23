import * as T from "three";
import { lamps, plan } from "./millPlan.js";
import { beam, headlamp } from "./headlamp.js";
import { dusk } from "./horizon.js";
import { engineMaterial } from "./workshop.js";
// The light in the mill: oil lamps under the roof, the fire of the boiler, and what is
// left of the dusk, which comes in through the open bays. Outside the walls it is the
// evening of the town.
const { PI, sin, abs, min } = Math;
const { length: L, half, bays, peak, open, hatch } = plan, bay = L / bays;
export const openTop = 3.62; // the bays are open from the floor to the wall plate
const CELLS = [72, 16];

// Openings as [side, from, to, share of the height]: south, north, east and west.
const openings = [
  ...["south", "north"].flatMap((side, i) => open[side].map((j) => [i, j * bay + 0.16, (j + 1) * bay - 0.16])),
  [2, -1.8, 1.8], [2, ...hatch.l, 0.4],
];
// How much of the evening reaches each square of the floor, from every side. A share of
// the sky that a wall sees which looks that way, at the height of the hands.
function daylight() {
  const [n, m] = CELLS, data = new Uint8Array(n * m * 4), area = 0.5 * 0.82;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const s = ((i + 0.5) * L) / n, l = -half + ((j + 0.5) * 2 * half) / m, sum = [0, 0, 0, 0];
      for (const [side, a, b, share = 1] of openings) {
        const away = side === 2 ? L - s : side ? half - l : l + half, along = side === 2 ? l : s;
        for (let x = a + 0.25; x < b; x += 0.5)
          for (const z of [-0.8, 0, 0.8, 1.7]) {
            const q = away * away, r = q + (x - along) ** 2 + z * z + 0.12;
            // The lean-to hides most of the sky on the south side.
            sum[side] += (area * (q + 0.1)) / (PI * r * r) * (side ? share : 0.62);
          }
      }
      for (let k = 0; k < 4; k++) data[(j * n + i) * 4 + k] = 255 * min(1, sum[k]);
    }
  const texture = new T.DataTexture(data, n, m, T.RGBAFormat);
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const LAMP = 10; // how strong a lamp with its reflector is. More than any was, so that one can work by it
const inHall = ([, l]) => abs(l) < half;
// All materials of the mill share these. fire is a point of the scene.
export function millUniforms() {
  const uniforms = {
    lamps: { value: lamps.map(() => new T.Vector4()) },
    fire: { value: new T.Vector3() }, firePower: { value: 0 },
    hall: { value: new T.Matrix4() }, daylight: { value: daylight() },
  };
  lightLamps(uniforms, new T.Matrix4());
  return uniforms;
}
const spot = new T.Vector3();
// Set the lamps where the mill stands, each with a flicker of its own. The strength
// of a lamp outside the walls is negative, so that the shader knows it from the others.
export function lightLamps(uniforms, matrixWorld, time = 0) {
  uniforms.hall.value.copy(matrixWorld).invert();
  lamps.forEach(([s, l, z], i) => {
    spot.set(s, z, -l).applyMatrix4(matrixWorld);
    const flicker = 0.97 + 0.02 * sin(time * (7.1 + i * 0.37) + i * 2.1) + 0.015 * sin(time * (15.3 + i * 0.71) + i);
    uniforms.lamps.value[i].set(spot.x, spot.y, spot.z, inHall([s, l]) ? LAMP * flicker : -6 * flicker);
  });
}

// For shaders of others, src/timber.js among them. It brings the headlamp, haze() and
// shown() along and needs the uniforms of millUniforms() and of headlamp.js.
//   vec3 light(vec4 paint, vec3 at, vec3 n, float open)
// is the linear colour of a paint (rgb, and in a its polish 0..1) at a place in the
// scene. n is a unit normal on the side of the eye, open how much of the sky the piece
// itself sees, 0..1. End with gl_FragColor=vec4(shown(haze(colour,depth)),1.).
export const millLight = `
uniform vec4 lamps[${lamps.length}];
uniform vec3 fire;
uniform float firePower;
uniform mat4 hall;
uniform sampler2D daylight;
${beam}
${dusk}
// The place in the house: s east, z up, -l. x of the answer: 1 outside, 0 in the hall.
// y: what the floor above leaves of the light.
vec2 room(vec3 p){
 float side=abs(p.z),roof=${peak.toFixed(3)}+.1-side*.436;
 float beyond=max(max(smoothstep(${(half - 0.1).toFixed(3)},${(half + 0.75).toFixed(3)},side),max(smoothstep(.1,-.6,p.x),smoothstep(${(L - 0.1).toFixed(3)},${(L + 0.6).toFixed(3)},p.x))),step(roof,p.y));
 return vec2(beyond,mix(1.-.72*smoothstep(-.12,-.5,p.y),1.,beyond));
}
vec3 evening(vec3 p,vec3 d,float wrap){
 vec4 e=texture2D(daylight,vec2(p.x/${L.toFixed(4)},.5-p.z/${(2 * half).toFixed(4)}));
 vec4 to=max(vec4(0.),vec4(d.z,-d.z,d.x,-d.x))*(1.-wrap)+wrap;
 return vec3(.115,.132,.19)*dot(e,to);
}
vec3 light(vec4 paint,vec3 at,vec3 n,float open){
 vec3 v=normalize(cameraPosition-at),r=reflect(-v,n);
 float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
 vec3 p=(hall*vec4(at,1.)).xyz,d=mat3(hall)*n;
 vec2 where=room(p);
 // Under the lean-to only the south is open.
 float eaves=where.x*(p.z>0.&&p.z<13.2&&p.y<3.9-.27*(p.z-6.4)&&p.x>0.&&p.x<${L.toFixed(2)}?.55:1.);
 float sky=clamp(.50+.46*n.y-.08*n.x+.05*n.z,.09,1.);
 vec3 col=paint.rgb*(vec3(.11,.128,.19)*(.25+.81*sky)*open*open*eaves+3.2*evening(p,d,.3)*open*(1.-where.x)*where.y);
 vec3 mirror=mix(vec3(.004,.004,.006),vec3(.10,.125,.195),smoothstep(-.12,.5,r.y))*eaves+(2.4*evening(p,mat3(hall)*r,.08)*smoothstep(.75,.2,r.y)+.004)*(1.-where.x);
 col+=mirror*open*paint.a*(.16+.84*edge)*mix(vec3(1.),paint.rgb*2.2,.6);
 // A lamp on the other side of the wall shows only through the open bays.
 float open2=.35+.65*open;
 for(int i=0;i<${lamps.length};i++){
  vec3 a=lamps[i].xyz-at;float w=dot(a,a);a/=sqrt(w);
  // The reflector keeps the light from the roof.
  float power=lamps[i].w*(.1+.9*smoothstep(-.35,.2,a.y));
  power=power<0.?-power*mix(.12,1.,where.x):power*mix(1.,.3,where.x)*where.y;
  col+=vec3(1.,.58,.235)*power/(1.3+w)*(paint.rgb*max(0.,dot(n,a)*.72+.28)*open2+paint.a*.4*pow(max(0.,dot(normalize(a+v),n)),42.)*mix(vec3(1.),paint.rgb,.5));
 }
 // What the boards throw back.
 col+=paint.rgb*vec3(.075,.052,.034)*(1.-where.x)*where.y*(.75-.25*n.y);
 vec3 b=fire-at;float e=dot(b,b);b/=sqrt(e);
 col+=vec3(1.,.33,.07)*firePower/(.1+e)*(paint.rgb*max(0.,dot(n,b)*.8+.2)+paint.a*.35*pow(max(0.,dot(normalize(b+v),n)),18.));
 if(headlight.w>0.)col+=beam(at,n)*(paint.rgb+paint.a*.35*pow(max(0.,dot(normalize(normalize(headlight.xyz-at)+v),n)),24.))*mix(.2,1.,where.x);
 return col;
}
vec3 glint(vec3 at,vec3 n){
 vec3 v=normalize(cameraPosition-at),r=reflect(-v,n);
 float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
 vec3 p=(hall*vec4(at,1.)).xyz;
 vec2 where=room(p);
 vec3 shine=(mix(vec3(.004,.004,.006),vec3(.10,.125,.195),smoothstep(-.12,.5,r.y))*where.x+evening(p,mat3(hall)*r,.1)*(1.-where.x))*(.05+.5*edge);
 for(int i=0;i<${lamps.length};i++){
  vec3 a=lamps[i].xyz-at;float w=dot(a,a);
  shine+=vec3(1.,.58,.235)*abs(lamps[i].w)/(1.3+w)*.6*pow(max(0.,dot(normalize(a/sqrt(w)+v),n)),160.);
 }
 return shine;
}
`;
// The uniforms that belong to it.
export const lit = (uniforms) => ({ lamps: uniforms.lamps, fire: uniforms.fire, firePower: uniforms.firePower, hall: uniforms.hall, daylight: uniforms.daylight, ...headlamp });
// The paints and the vertices of workshop.js under these lamps.
export const millMaterial = (uniforms, map = null, inside = 1, glass = false) => engineMaterial(uniforms, map, inside, glass, millLight);

// The ground of bed.js to be seen: wet mud with its pools and creeks, the beach below the town, and
// the marsh and meadows at the river. It is drawn with the land, and once more without colour among
// the town, so that it hides the feet of piles and what else lies in it.
import * as T from "three";
import { grain } from "../noise.js";
import { SEA, tide, tideGLSL } from "../tide.js";
import { DEEP, SHORE, XS, YS } from "./bed.js";

const WIDE = XS.length, HIGH = YS.length, SQUARE = 40, LAND = Math.fround(SHORE);

// Hollows that the grid is too coarse for, in metres below it. All they do is lower the ground, so
// what the mesh hides stays hidden.
const hollow = `
varying vec3 p;
varying float beach;
float pools(vec2 q){return smoothstep(.57,.8,.62*noise(q*.019)+.38*noise(q*.063+5.));}
float hollow(vec2 q){
  if(p.y>${(SEA + 0.05).toFixed(2)})return 0.;
  float bend=noise(q*.011)*7.,rill=1.-abs(2.*noise(vec2(q.x*.041+bend,q.y*.017-bend*.3))-1.);
  float stony=noise(q*.31);
  return mix(.24*pools(q)+.17*smoothstep(.82,.98,rill)+.05*noise(q*.17),.22*stony,beach);
}
`;
const vertexShader = `
attribute float sand;
varying vec3 p;
varying float beach;
void main(){p=position;beach=sand;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;

const mudShader = (sky, air) => sky + grain + air + tideGLSL + hollow + `
void main(){
  // Most of it lies under water most of the time, and asks for no more than this.
  if(p.y<tideline)discard;
  vec2 q=vec2(p.x,-p.z);
  float deep=hollow(q),z=p.y-deep;
  if(z<tideline)discard;
  vec3 delta=p-cameraPosition,v=normalize(delta);
  float d=length(delta),h=p.y-(${SEA.toFixed(2)}),near=1.-smoothstep(25.,140.,d),close=1.-smoothstep(5.,30.,d);
  float broad=noise(q*.0067)*.6+noise(q*.031)*.4,field=.55*noise(q*.17)+.3*noise(mat2(.8,.6,-.6,.8)*q*.41)+.15*noise(q*1.03),fine=mix(.5,noise(q*2.7),near),grit=mix(.5,noise(q*17.),close);
  vec3 n=vec3(0.,1.,0.);
  vec3 col;
  // How long it has lain bare, by how far the water is below it.
  float bare=smoothstep(0.,1.3,z-tideline+.3*(field-.5)),wet=1.;
  float land=smoothstep(-.1,.2,h+.12*(field-.5));
  if(land<1.){
    // Mud: nearly black where it has just come out, paler and browner as it drains.
    float ripple=mix(.5,noise(vec2(q.x*.9+1.7*field,q.y*5.)),near);
    vec3 mud=mix(vec3(.094,.091,.097),vec3(.216,.203,.194),bare*.62+.38*(broad*.55+field*.3+fine*.25));
    mud*=.84+.2*ripple+.18*(grit-.5);
    // Sea lettuce lies in patches over the middle of the flats, eelgrass along the lowest water.
    float patchy=.5*noise(q*.021+2.*field)+.32*noise(mat2(.8,-.6,.6,.8)*q*.057+9.)+.3*field;
    float weed=smoothstep(.55,.78,patchy)*smoothstep(-.7,-1.5,h);
    mud=mix(mud,vec3(.112,.142,.072)*(.7+.6*fine),.55*weed);
    mud=mix(mud,vec3(.066,.096,.063)*(.6+.8*ripple),.75*smoothstep(-2.6,-3.3,h+.5*(patchy-.5))*smoothstep(.3,.62,patchy)*(1.-beach));
    // Shells and stones.
    mud+=vec3(.21,.2,.18)*close*smoothstep(.79,.9,noise(q*11.3))*smoothstep(.45,.7,field);
    // The beach of the town: gravel and cobbles, weedy at the foot.
    vec3 stones=mix(vec3(.12,.112,.11),vec3(.315,.29,.268),.5*fine+.3*grit+.25*field)*(.62+.4*bare);
    stones=mix(stones,vec3(.088,.096,.07)*(.7+.6*fine),smoothstep(-1.5,-2.8,h+.8*(field-.5))*.7);
    col=mix(mud,stones,beach);
    // Water stays behind in the hollows, and a film of it on all that is flat.
    float pool=smoothstep(.35,.6,pools(q))*(1.-beach);
    wet=max(pool,(1.-.62*bare)*(1.-.55*beach));
    vec2 slope=near*.05*vec2(ripple-.5,fine-.5)*(1.-pool);
    n=normalize(vec3(slope.x,1.,-slope.y));
  }
  if(land>0.){
    // Salt grass and rushes at the edge, then wet meadows with brush, willows and alders along the river.
    float tuft=noise(q*.9)*.5+field*.5,brush=smoothstep(.5,.72,noise(q*.0083+3.)*.55+noise(q*.047)*.5);
    vec3 rush=mix(vec3(.155,.158,.098),vec3(.262,.244,.158),tuft*.7+.4*fine-.1);
    vec3 meadow=mix(vec3(.112,.142,.082),vec3(.19,.2,.12),tuft*.6+broad*.4);
    vec3 grass=mix(rush,meadow,smoothstep(.35,.75,h+.4*(broad-.5)));
    grass=mix(grass,vec3(.071,.092,.078)*(.55+.9*noise(q*.13)),brush*smoothstep(.4,.7,h));
    if(season.y>0.)grass=mix(grass,vec3(dot(grass,vec3(.34,.56,.1)))*vec3(1.12,1.02,.82),.45*season.y);
    col=mix(col,grass*(.8+.25*fine),land);
    if(lying>0.)col=mix(col,FARSNOW*(.75+.3*field),whiteAt(p,n)*smoothstep(.2,.5,h)*.85);
    wet*=1.-land;
  }
  if(other>0.){
    // In the evening the mud shines with the sky. Under a bright one it is dark and brown all through.
    float sun=d<900.?sunlitAt(p,n):1.,more=hourOn(n,sun).g;
    col=hourScreen(col*mix(1.,mix(.5,.6,land),smoothstep(1.2,9.,more)),n,sun);
  }
  // The sky in what is wet, the brighter the flatter one looks over it.
  vec3 r=reflect(v,n);
  r.y=abs(r.y);
  float gloss=pow(1.-max(0.,-dot(v,n)),4.);
  col=mix(col,skyAt(normalize(r))*.8,wet*(.05+.66*gloss));
  gl_FragColor=vec4(mist(col,delta,h),1.);
}`;

// The corners of the grid, which both meshes share.
function corners({ heights, beach }) {
  const position = new Float32Array(3 * WIDE * HIGH);
  for (let j = 0, k = 0; j < HIGH; j++) for (let i = 0; i < WIDE; i++, k++) {
    position[3 * k] = XS[i];
    position[3 * k + 1] = SEA + heights[k];
    position[3 * k + 2] = -YS[j];
  }
  return { heights, places: new T.BufferAttribute(position, 3), sand: new T.BufferAttribute(beach, 1, true) };
}
// The mesh in squares, so that what is out of sight costs nothing. pick(x, y) says which squares.
function squares({ heights, places, sand }, material, name, pick) {
  const group = new T.Group(), { min, max } = Math;
  // Under the land there is none but at its edge, and none where no tide goes.
  const flat = (k) => heights[k] === LAND, inner = (i, j) => {
    for (let b = max(0, j - 1); b <= min(HIGH - 1, j + 2); b++) for (let a = max(0, i - 1); a <= min(WIDE - 1, i + 2); a++) if (!flat(b * WIDE + a)) return false;
    return true;
  };
  for (let J = 0; J < HIGH - 1; J += SQUARE) for (let I = 0; I < WIDE - 1; I += SQUARE) {
    const index = [];
    let west = Infinity, east = -Infinity, south = Infinity, north = -Infinity;
    for (let j = J; j < min(HIGH - 1, J + SQUARE); j++) for (let i = I; i < min(WIDE - 1, I + SQUARE); i++) {
      const k = j * WIDE + i, z = max(heights[k], heights[k + 1], heights[k + WIDE], heights[k + WIDE + 1]);
      if (z < DEEP || (z === LAND && inner(i, j)) || !pick(XS[i], YS[j])) continue;
      index.push(k, k + 1, k + WIDE + 1, k, k + WIDE + 1, k + WIDE);
      west = min(west, XS[i]), east = max(east, XS[i + 1]), south = min(south, YS[j]), north = max(north, YS[j + 1]);
    }
    if (!index.length) continue;
    const shape = new T.BufferGeometry();
    shape.setAttribute("position", places);
    shape.setAttribute("sand", sand);
    shape.setIndex(index);
    shape.boundingBox = new T.Box3(new T.Vector3(west, SEA - 7, -north), new T.Vector3(east, SEA + 3, -south));
    shape.boundingSphere = shape.boundingBox.getBoundingSphere(new T.Sphere());
    const mesh = new T.Mesh(shape, material);
    mesh.name = name;
    group.add(mesh);
  }
  group.name = name;
  return group;
}

// sky and air are the shaders of horizon.js, uniforms what they ask for.
export function* mudflats(bed, { sky, air, uniforms }) {
  const grid = corners(bed), seen = squares(grid, new T.ShaderMaterial({
    name: "Flats", side: T.DoubleSide, uniforms: { ...uniforms, ...tide }, vertexShader, fragmentShader: mudShader(sky, air),
  }), "Tide flats", () => true);
  yield;
  const depths = squares(grid, new T.ShaderMaterial({
    name: "Depths of the flats", side: T.DoubleSide, colorWrite: false, uniforms: { ...tide }, vertexShader,
    fragmentShader: grain + tideGLSL + hollow + "void main(){if(p.y<tideline||p.y-hollow(vec2(p.x,-p.z))<tideline)discard;gl_FragColor=vec4(0.);}",
  }), "Hidden by flats", (x, y) => x > -2900 && y > -3200 && y < 2400);
  depths.traverse((mesh) => (mesh.renderOrder = -10));
  return { seen, depths };
}

// The bottom before the town as a picture, for the shaders of what floats there: metres above high tide.
const PATCH = [-1000, -1240, 720, 1640], TEXEL = 8;
export const bedMap = { bed: { value: null } };
export function drawBed(bedAt) {
  const [x, y, w, h] = PATCH, m = w / TEXEL, n = h / TEXEL, data = new Float32Array(m * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) data[j * m + i] = bedAt(x + (i + 0.5) * TEXEL, y + (j + 0.5) * TEXEL) - SEA;
  const map = new T.DataTexture(data, m, n, T.RedFormat, T.FloatType);
  map.needsUpdate = true;
  bedMap.bed.value?.dispose();
  bedMap.bed.value = map;
}
// Float textures are not everywhere smooth, so four of its places are mixed by hand.
export const bedGLSL = `
uniform sampler2D bed;
float bottom(vec2 at){
 vec2 q=(at-vec2(${PATCH[0]}.,${PATCH[1]}.))/${TEXEL}.-.5;
 ivec2 most=ivec2(${PATCH[2] / TEXEL - 1},${PATCH[3] / TEXEL - 1}),i=ivec2(floor(q));
 if(i.x<0||i.y<0||i.x>=most.x||i.y>=most.y)return -99.;
 vec2 f=q-floor(q);
 return mix(mix(texelFetch(bed,i,0).r,texelFetch(bed,i+ivec2(1,0),0).r,f.x),mix(texelFetch(bed,i+ivec2(0,1),0).r,texelFetch(bed,i+ivec2(1,1),0).r,f.x),f.y);
}`;

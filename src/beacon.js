import * as T from "three";
import { ditch, levelled } from "./clearing.js";
import { light } from "./daylight.js";
import { beam, headlamp } from "./headlamp.js";
import { lifeGLSL, lives } from "./lives.js";
import { unpackHill } from "./repack.js";

// The ground is shared. The walk has the first trestle, the forest of 1878 and
// the eight houses that the print of that year draws there. The 1880s bring the
// line on the shore, and then the logged slope with the rest.
// The material channel is negative in clearings and positive on built surfaces.
// The date decides, on foot and in a photograph. The trestle came in 1877, the line on the shore late in 1879.
// AT has the forest in October 1880, AU the logged slope in 1882.
export const slopeState = (year = 1878.33) => year < 1870 ? "empty" : year < 1877 ? "early" : year < 1879.9 ? "1878" : year < 1882 ? "shore" : "logged";

export function beacon(data, scene, skyShader, ground, houses = []) {
  const nl = data.indexOf(10);
  const head = JSON.parse(new TextDecoder().decode(data.subarray(0, nl))), { bounds, origin, scale, verts, faces, trees, forest, marks, woven } = head;
  let offset = nl + 1;
  function planes(Type, n, stride) {
    const a = new Type(n * stride);
    const b = new Uint8Array(a.buffer);
    const bytes = stride * Type.BYTES_PER_ELEMENT;
    for (let k=0; k<bytes; k++)
      for (let j=k; j<b.length; j+=bytes) b[j] = data[offset++];
    return a;
  }
  // The build packs the file of the bake, see repack.js.
  const own = woven && unpackHill(data, offset, head), packed = own ? own.corners : planes(Int16Array, verts, 4), index = own ? own.index : planes(Uint32Array, faces, 3);
  if (own) offset = own.end;
  if (data.length !== offset + trees * 16) throw Error("Truncated Beacon Hill");
  const pos = new Float32Array(verts * 3), kind = new Float32Array(verts);
  for (let i=0; i<verts; i++) {
    for (let j=0; j<3; j++) pos[3*i+j] = packed[4*i+j]*scale[j]+origin[j];
    kind[i] = packed[4*i+3]*scale[3];
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(pos, 3));
  geo.setAttribute("kind", new T.BufferAttribute(kind, 1));
  // What stands on a lot of the register is its house, and stands as long.
  const owner = new Uint16Array(verts);
  for (const site of houses)
    for (const [x, y, w, d, turn] of site.parts) {
      const cos = Math.cos(turn), sin = Math.sin(turn);
      for (let i = 0; i < verts; i++) {
        if (kind[i] < 0.5) continue;
        const a = pos[3*i] - x, b = -pos[3*i+2] - y;
        if (Math.abs(a*cos + b*sin) < w/2 + 1.2 && Math.abs(b*cos - a*sin) < d/2 + 1.2) owner[i] = lives.number(site.id);
      }
    }
  geo.setAttribute("owner", new T.BufferAttribute(owner, 1));
  geo.setIndex(new T.BufferAttribute(index, 1));
  const shader = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { logged: { value: 0 }, ...ground, ...headlamp, ...light, ...lives.uniforms },
    vertexShader: `attribute float kind;
    attribute float owner;
    ${lifeGLSL}
    varying vec3 p;varying float k;
    void main(){p=position;k=kind;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      if(!standing(owner))gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: skyShader + beam + ditch + levelled + `
    uniform float logged;
    varying vec3 p;varying float k;
    void main(){
      if(k<.5&&levelled(p))discard;
      vec3 delta=p-cameraPosition;
      float h=p.y+54.65;
      vec3 n=normalize(cross(dFdx(p),dFdy(p)));
      // The ground is lit from above. Walls and soffits keep the side that one sees.
      if(k<.5&&n.y<-.005)n=-n;
      vec3 sun=normalize(vec3(-.36,.49,.92));
      float lit=max(0.,dot(n,sun));
      float close=1.-smoothstep(240.,880.,length(delta));
      vec2 q=p.xz+vec2(1.27,.63)*h;
      float field=noise(q*.058)*.41+noise(q*.21)*.32+noise(q*1.1)*.27;
      float speck=noise(p.xz*3.81+vec2(h*2.));
      float band=abs(fract(h*4.87)-.5);
      float slat=1.-.26*(1.-smoothstep(.01,.11,band))*(1.-smoothstep(.22,.95,fwidth(h)*4.87));
      vec3 c;
      if(k<.5){
        // Take the light of the surrounding hills toward the northern edge.
        float far=dot(n,normalize(vec3(-.8,.72,-.54)));
        vec3 forest=vec3(.075,.102,.142)*(.5+1.05*field+.4*mix(far,lit,smoothstep(944.,1150.,p.z)));
        vec3 cut=mix(vec3(.097,.099,.117),vec3(.375,.342,.287),field);
        cut*=.54+.38*lit+.34*field+.63*(speck-.5)*close;
        c=mix(forest,cut,min(1.,-k)*logged)*(1.-.49*clamp(-k-1.,0.,1.)*logged);
        c=mix(tame(c,p,h,dot(n,normalize(vec3(-.8,.72,-.54))),noise(p.xz*.17)),c,min(1.,max(0.,-k))*logged);
        c=mix(vec3(.255,.236,.231)*(.48+.73*field),c,smoothstep(.22,4.2,h));
      }else{
        int id=int(k+.5);
        c=vec3(.14,.123,.117);
        if(id==1)c=vec3(.56,.525,.476)*slat;
        if(id==2)c=vec3(.243,.203,.181);
        if(id==3)c=vec3(.208,.19,.189)*(.78+.36*speck);
        if(id==4)c=vec3(.66,.63,.57);
        if(id==5)c=vec3(.047,.039,.045);
        if(id==6)c=vec3(.123,.152,.192);
        if(id==8)c=vec3(.32,.213,.18);
        if(id==9)c=vec3(.33,.289,.25);
        if(id==10)c=vec3(.45,.393,.337);
        if(id==11)c=vec3(.161,.142,.136)*slat;
        c*=vec3(.34,.39,.5)+vec3(.75,.69,.58)*lit;
        c*=.89+.18*speck;
        if(id==7)c=vec3(.96,.646,.308);
      }
      if(lying>0.)c=mix(c,FARSNOW*(.75+.3*field),whiteAt(p,n)*smoothstep(1.5,4.,h)*(k<.5?mix(.42,.85,min(1.,-k)*logged):.9));
      if(other>0.&&int(k+.5)!=7)c=hourScreen(c,k<.5?normalize(n+beamWay*.35):n,1.);
      vec3 col=mist(c,delta,h);
      if(headlight.w>0.)col=relit(col,p,n);
      gl_FragColor=vec4(col,1.);
    }`,
  });
  // The land itself comes first, then the buildings and the lines.
  const land = { position: pos, index: geo.index.array, count: marks.ground, bounds };
  // Ground that can hide the foot of a house, like the hills of horizon.js, as
  // far as one can walk. Then the houses, which hide the town behind them.
  const near = [];
  for (let i = 0; i < 3 * marks.ground; i += 3) {
    const corners = [0, 1, 2].map((j) => geo.index.array[i + j]);
    if (corners.every((k) => pos[3*k] > -400 && pos[3*k] < 460 && pos[3*k+2] < 2100 && pos[3*k+1] > -54.7)) near.push(...corners);
  }
  const bare = near.length;
  near.push(...geo.index.array.subarray(3 * marks.first, 3 * marks.early));
  const housed = near.length;
  for (let i = 3 * marks.shore; i < 3 * faces; i++) near.push(geo.index.array[i]);
  const hill = new T.BufferGeometry();
  hill.setAttribute("position", geo.getAttribute("position"));
  hill.setAttribute("kind", geo.getAttribute("kind"));
  hill.setAttribute("owner", geo.getAttribute("owner"));
  hill.setIndex(near);
  const mesh = new T.Mesh(geo, [shader]);
  mesh.name = "Beacon Hill and south flats";
  scene.add(mesh);
  const plants = new Float32Array(data.slice(offset).buffer);
  let state;
  function show(next) {
    if (state === next) return;
    state = next;
    shader.uniforms.logged.value = +(state === "logged");
    const [from, to] = { empty: [marks.ground, marks.ground], early: [marks.first, marks.early], 1878: [marks.ground, marks.early], shore: [marks.first, marks.shore],
      logged: [marks.first, faces] }[state];
    hill.setDrawRange(0, state === "logged" ? near.length : state === "empty" ? bare : housed);
    geo.clearGroups();
    geo.addGroup(0, 3 * marks.ground, 0);
    geo.addGroup(3 * from, 3 * (to - from), 0);
  }
  show("1878");
  return { bounds, ground: land, forest: plants.subarray(0, 4 * forest), grove: plants.subarray(4 * forest), show, hill };
}

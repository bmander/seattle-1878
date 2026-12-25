// The town of the opening, drawn with nothing but WebGL 2 from the file of bake.mjs, so that
// it stands long before the walk does. Dates are ticks, see grids.js.
import { FIRE as BURNT } from "../years.js";
import { FAR, FELLED, LOW, NEAR, TICKS, tick } from "./grids.js";
import { clamp, matrix, unit } from "./views.js";

const FIRE = Math.round(tick(BURNT));
const NOISE = `float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}`;
const HEAD = `#version 300 es
precision highp float;precision highp int;
uniform mat4 P;uniform vec3 eye,right;uniform float now,rest;
${NOISE}
const vec3 haze=vec3(.50,.55,.65),sun=normalize(vec3(-.55,-.5,.62));
vec3 air(vec3 c,float d){return mix(c,haze,1.-exp(-max(0.,d-1200.)/9000.));}
`;
const SHADERS = {
  sky: [`out vec2 at;void main(){at=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(at,.99999,1);}`,
    `in vec2 at;out vec4 c;uniform vec4 edge;uniform mat3 axes;uniform sampler2D ridge;
void main(){vec2 q=mix(edge.xz,edge.yw,at*.5+.5);vec3 d=normalize(axes*vec3(q,1.));
 float e=d.z;vec3 s=mix(vec3(.72,.765,.86),vec3(.585,.64,.775),smoothstep(0.,.42,e));
 s+=.012*(noise(d.xy*vec2(6.,9.)+vec2(0.,e*60.))-.5);
 // The Cascades, with Baker and Glacier Peak.
 float a=(tan(.6556-atan(d.y,d.x))/.985+.3215)/.795,top=texture(ridge,vec2(a,.5)).r*.0323-.0071;
 vec3 hill=mix(vec3(.40,.44,.52),vec3(.50,.545,.64),smoothstep(-.012,.02,e));
 float snow=smoothstep(.055,.0,abs(a-.325))*smoothstep(.006,.0085,e)+smoothstep(.05,.0,abs(a-.795))*smoothstep(.0185,.0195,e);
 hill=mix(hill,vec3(.80,.84,.92),clamp(snow,0.,1.)*.85);
 c=vec4(mix(s,hill,smoothstep(top+.0005,top-.0005,e)),1);}`],
  sea: [`out vec3 at;void main(){at=vec3((vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*60000.,-54.65);gl_Position=P*vec4(at,1);}`,
    `in vec3 at;out vec4 c;void main(){float d=length(at-eye),g=smoothstep(600.,4200.,d);
 vec2 w=at.xy*mat2(.61,-.79,.79,.61);float n=noise(w*vec2(.004,.02))*.6+noise(w*vec2(.013,.07))*.4;
 vec3 s=mix(vec3(.345,.385,.475),vec3(.50,.54,.625),g)+(n-.5)*.07*(1.-g*.7);
 // Beyond the last height lie the woods.
 vec3 wood=mix(vec3(.27,.31,.385),vec3(.42,.46,.545),smoothstep(6000.,14000.,d));
 c=vec4(mix(air(s,d*.5),wood,smoothstep(5200.,5900.,at.x+300.*n)),1);}`],
  land: [`layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in float cleared;out vec3 at,nn;out float cl;
void main(){at=p;nn=n;cl=cleared;gl_Position=P*vec4(p,1);}`,
    `in vec3 at,nn;in float cl;out vec4 c;void main(){if(at.z<-57.)discard;
 float d=length(at-eye),l=.62+.5*max(0.,dot(normalize(nn),sun)),open=smoothstep(cl-1.,cl+3.,now)*step(cl,254.),m=noise(at.xy*.03)*.6+noise(at.xy*.11)*.4;
 vec3 wood=vec3(.17,.205,.25)*(.85+.3*m),grass=mix(vec3(.31,.34,.30),vec3(.42,.43,.36),m),fresh=vec3(.40,.35,.29);
 float newly=open*exp(-max(0.,now-cl)*.06)*step(1.5,cl);
 vec3 g=mix(wood,mix(grass,fresh,newly),open);g=mix(vec3(.46,.42,.37),g,smoothstep(-55.,-49.,at.z));
 c=vec4(air(g*l*1.12,d),1);}`],
  way: [`layout(location=0) in vec3 p;layout(location=1) in vec3 q;out vec3 v,at;void main(){v=q;at=p;gl_Position=P*vec4(p,1);gl_Position.z-=.00035*gl_Position.w;}`,
    `in vec3 v,at;out vec4 c;void main(){// first, last, kind: 0 street, 1 rail, 2 deck
 if(now<v.x||now>=v.y)discard;
 vec3 s=v.z<.5?vec3(.545,.51,.42):v.z<1.5?vec3(.24,.23,.24):vec3(.40,.355,.32);
 c=vec4(air(s*(.86+.2*noise(at.xy*.15)),length(at-eye)),1);}`],
  tree: [`layout(location=0) in vec4 t;out float s,sh,di;void main(){float up=1.-smoothstep(t.w-1.,t.w+2.5,now)*step(t.w,254.);
 float r=hash(t.xy);vec2 k=vec2(gl_VertexID==1?1.:gl_VertexID==0?-1.:0.,gl_VertexID==2?1.:0.);float H=(24.+22.*r)*up;
 s=k.y;sh=r+.5*k.x;vec3 p=vec3(t.xyz)+right*k.x*(6.5+4.*r)*up+vec3(0,0,k.y*H-1.);di=length(p-eye);gl_Position=P*vec4(p,1);}`,
    `in float s,sh,di;out vec4 c;void main(){vec3 g=mix(vec3(.125,.155,.20),vec3(.21,.255,.295),s*.7+sh*.25);c=vec4(air(g,di),1);}`],
  // x y half-width half-depth, then turn eaves rise roof, then first last ground stone.
  house: [`layout(location=0) in vec4 q;layout(location=1) in vec4 f;layout(location=2) in vec4 g;
out vec3 at;flat out vec4 h;out vec3 n;out vec2 uv;flat out vec2 si;flat out float roof;
void main(){
 // A house springs up in three ticks and sinks in less.
 float born=g.x<.5?1.:clamp((now-g.x)/3.,0.,1.),lost=g.y>254.5?0.:clamp((now-g.y)/2.6,0.,1.);
 float up=1.-pow(1.-born,3.);up*=1.+.35*sin(born*3.14159)*(1.-born);up*=1.-lost*lost;
 if(up<=.001){gl_Position=vec4(2,2,2,1);return;}
 vec2 s=q.zw*mix(.7,1.,min(1.,up));float H=f.y,R=f.z,hip=f.w>2.5?.36:1.;bool along=f.w>1.5&&f.w<2.5;
 vec3 a[6];// the eaves around, then the ridge
 a[0]=vec3(-s.x,-s.y,H);a[1]=vec3(s.x,-s.y,H);a[2]=vec3(s.x,s.y,H);a[3]=vec3(-s.x,s.y,H);
 if(along){a[4]=vec3(0,-s.y*hip,H+R);a[5]=vec3(0,s.y*hip,H+R);}else{a[4]=vec3(-s.x*hip,0,H+R);a[5]=vec3(s.x*hip,0,H+R);}
 int i=gl_VertexID;vec3 p;
 if(i<24){int e=i/6,k=i%6;vec3 A=a[e],B=a[(e+1)%4];bool r=k==1||k==2||k==4,t=k==2||k==4||k==5;p=r?B:A;if(!t)p.z=-3.;
  n=normalize(cross(B-A,vec3(0,0,1)));uv=vec2(r?1:0,t?1:0);si=vec2(length(B-A),H);roof=0.;}
 else{i-=24;ivec3 T;
  if(along){T=i<3?ivec3(0,4,5):i<6?ivec3(0,5,3):i<9?ivec3(2,5,4):i<12?ivec3(2,4,1):i<15?ivec3(0,1,4):ivec3(2,3,5);}
  else{T=i<3?ivec3(0,1,5):i<6?ivec3(0,5,4):i<9?ivec3(2,3,4):i<12?ivec3(2,4,5):i<15?ivec3(1,2,5):ivec3(3,0,4);}
  vec3 x=a[T.x],y=a[T.y],z=a[T.z];int k=i%3;p=k==0?x:k==1?y:z;n=normalize(cross(y-x,z-x));if(n.z<0.)n=-n;
  roof=i>=12&&f.w<2.5&&f.w>.5?0.:1.;uv=p.xy/max(s,vec2(.1))*.5+.5;si=2.*s;}
 p.z=p.z>-2.9?p.z*up:p.z;
 float C=cos(f.x),S=sin(f.x);mat2 M=mat2(C,S,-S,C);p.xy=M*p.xy+q.xy;n.xy=M*n.xy;p.z+=g.z;
 bool burnt=g.y==${FIRE}.||g.y==${FIRE - 1}.;
 at=p;h=vec4(hash(q.xy),max(0.,now-g.x)+rest+(g.x<.5?99.:0.),burnt?clamp((now-g.y+1.5)/1.5,0.,1.):0.,g.w);
 gl_Position=P*vec4(p,1);}`,
    `in vec3 at,n;flat in vec4 h;in vec2 uv;flat in vec2 si;flat in float roof;out vec4 c;void main(){
 float d=length(at-eye),l=.58+.62*max(0.,dot(normalize(n),sun)),r=h.x;
 vec3 wall=r<.45?vec3(.66,.65,.65):r<.7?vec3(.52,.47,.42):r<.86?vec3(.40,.31,.27):vec3(.47,.49,.47);if(h.w>.5)wall=vec3(.42,.27,.235);
 vec3 top=mix(vec3(.265,.26,.285),vec3(.37,.34,.33),fract(r*7.)),e=mix(wall,top,roof)*l;
 // A lamp in the windows of some, a glow on what has just gone up, and the fire.
 float win=step(.5,fract(uv.x*max(1.,floor(si.x/4.5))))*step(.35,fract(uv.y*max(1.,floor(si.y/3.))))*(1.-roof);
 e=mix(e,vec3(1.,.77,.42),win*step(.84,fract(r*13.))*.75);
 float fresh=exp(-h.y*.17);e=mix(e,vec3(1.,.80,.50)*(.75+.45*l),fresh*.88);
 e=mix(e,vec3(1.,.42,.12)*1.15,h.z);
 c=vec4(air(e,mix(d,600.,max(fresh,h.z))),1);}`],
};

// The file of bake.mjs. Some servers have already unpacked it.
export async function unpack(data) {
  let raw = data;
  if (new Uint8Array(data, 0, 1)[0] === 31) raw = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const n = new DataView(raw).getUint32(0, true), index = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, n)));
  const get = (name, Type = Uint8Array) => new Type(raw, 4 + n + index[name][0], index[name][1]);
  return {
    get,
    // Places, which are kept as steps of half a metre.
    run(name) {
      const b = get(name), many = b.length / 2, out = new Float32Array(many);
      let at = 0;
      for (let i = 0; i < many; i++) out[i] = (at += ((b[i] | (b[i + many] << 8)) << 16) >> 16) / 2;
      return out;
    },
    // How many buildings stand at a tick.
    count: (at) => get("n", Uint16Array)[clamp(Math.round(at), 0, TICKS)],
  };
}

export function town(canvas, { get, run }) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
  if (!gl) throw Error("No WebGL 2");
  const programs = {};
  for (const [name, bodies] of Object.entries(SHADERS)) {
    const p = gl.createProgram();
    bodies.forEach((body, i) => {
      const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
      gl.shaderSource(s, HEAD + body);
      gl.compileShader(s);
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    programs[name] = { p };
  }
  for (const [name, program] of Object.entries(programs)) {
    const { p } = program, u = (program.u = {});
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(name + ": " + gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join(" ") + gl.getProgramInfoLog(p));
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name: k } = gl.getActiveUniform(p, i);
      u[k] = gl.getUniformLocation(p, k);
    }
  }
  function mesh(...arrays) { // [data, size, one for each instance]
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    arrays.forEach(([a, size, each], i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 0, 0);
      if (each) gl.vertexAttribDivisor(i, 1);
    });
    return vao;
  }

  // ---- the ground
  const near = { ...NEAR, g: get("near") }, far = { ...FAR, g: get("far") };
  const within = (q, x, y) => x >= q.x && y >= q.y && x < q.x + (q.nx - 1) * q.d && y < q.y + (q.ny - 1) * q.d;
  function height(x, y) {
    const q = within(near, x, y) ? near : within(far, x, y) ? far : null;
    if (!q) return LOW;
    const a = (x - q.x) / q.d, b = (y - q.y) / q.d, i = a | 0, j = b | 0, u = a - i, v = b - j, z = (m, n) => q.g[(j + n) * q.nx + i + m];
    return (z(0, 0) * (1 - u) * (1 - v) + z(1, 0) * u * (1 - v) + z(0, 1) * (1 - u) * v + z(1, 1) * u * v) / 1.6 + LOW;
  }
  const dates = get("c"), felled = (x, y) => {
    const i = Math.round((x - FELLED.x) / FELLED.d), j = Math.round((y - FELLED.y) / FELLED.d);
    return i < 0 || j < 0 || i >= FELLED.nx || j >= FELLED.ny ? 255 : dates[j * FELLED.nx + i];
  };
  const soft = (x, y) => [[0, 0], [22, 0], [-22, 0], [0, 22], [0, -22]].reduce((s, [a, b]) => s + felled(x + a, y + b), 0) / 5;
  const lands = [near, far].map((q) => {
    const n = q.nx * q.ny, p = new Float32Array(3 * n), m = new Float32Array(3 * n), c = new Float32Array(n), index = [];
    const z = (a, b) => q.g[clamp(b, 0, q.ny - 1) * q.nx + clamp(a, 0, q.nx - 1)] / 1.6;
    for (let j = 0, k = 0; j < q.ny; j++) for (let i = 0; i < q.nx; i++, k++) {
      const x = q.x + i * q.d, y = q.y + j * q.d;
      p.set([x, y, z(i, j) + LOW], 3 * k);
      m.set(unit([z(i - 1, j) - z(i + 1, j), z(i, j - 1) - z(i, j + 1), 2 * q.d]), 3 * k);
      c[k] = soft(x, y);
      // The coarse squares leave out what the fine ones cover.
      if (i + 1 < q.nx && j + 1 < q.ny && !(q === far && within(near, x, y) && within(near, x + q.d, y + q.d))) index.push(k, k + 1, k + q.nx, k + 1, k + q.nx + 1, k + q.nx);
    }
    const vao = mesh([p, 3], [m, 3], [c, 1]);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(index), gl.STATIC_DRAW);
    return { vao, many: index.length };
  });

  // ---- streets and rails as ribbons, wharves as triangles
  const wp = [], wq = [], ever = (v) => (v === 255 ? 999 : v);
  {
    const [a, b, c, d] = ["sx0", "sy0", "sx1", "sy1"].map((k) => get(k, Int16Array)), [w, from, to, kind] = ["sw", "sa", "sb", "sk"].map((k) => get(k));
    for (let i = 0; i < a.length; i++) {
      const ux = c[i] - a[i], uy = d[i] - b[i], long = Math.hypot(ux, uy) || 1, nx = ((-uy / long) * w[i]) / 2, ny = ((ux / long) * w[i]) / 2;
      const v = [[a[i], b[i], 1], [a[i], b[i], -1], [c[i], d[i], 1], [c[i], d[i], -1]].map(([x, y, s]) => [x + nx * s, y + ny * s, Math.max(-50.6, height(x + nx * s, y + ny * s) + 0.5)]);
      if (!kind[i] && v.every((q) => q[2] < -50.5)) continue;
      for (const k of [0, 1, 2, 2, 1, 3]) wp.push(...v[k]), wq.push(from[i], ever(to[i]), kind[i]);
    }
    const t = get("dk", Int16Array), first = get("da"), last = get("db");
    for (let i = 0; i < first.length; i++) for (let k = 0; k < 3; k++) wp.push(t[6 * i + 2 * k] / 2, t[6 * i + 2 * k + 1] / 2, -51), wq.push(first[i], ever(last[i]), 2);
  }
  const ways = mesh([new Float32Array(wp), 3], [new Float32Array(wq), 3]);

  // ---- firs wherever the ground was not yet cleared
  const trees = [];
  let seed = 7;
  const random = () => ((seed = (Math.imul(seed ^ (seed >>> 15), 2246822519) + 3266489917) | 0) >>> 0) / 4294967296;
  for (let y = -3600; y < 4200; y += 30) for (let x = -1150; x < 4600; x += 30) {
    const a = x + 30 * random(), b = y + 30 * random(), c = felled(a, b), z = height(a, b);
    if (c > 1 && z > -48) trees.push(a, b, z, ever(c));
  }
  const wood = mesh([new Float32Array(trees), 4, true]);

  // ---- houses
  const X = run("x"), Y = run("y"), many = X.length, rows = [0, 1, 2].map(() => new Float32Array(4 * many)), [w, d, t, h, r, k, a, b, z, m] = [..."wdthrkabzm"].map((q) => get(q));
  for (let i = 0; i < many; i++) {
    rows[0].set([X[i], Y[i], w[i] / 4, d[i] / 4], 4 * i);
    rows[1].set([(t[i] / 64) * Math.PI, h[i] / 2, r[i] / 4, k[i]], 4 * i);
    rows[2].set([a[i], b[i], z[i] + LOW, m[i]], 4 * i);
  }
  const houses = mesh(...rows.map((row) => [row, 4, true])), none = gl.createVertexArray();
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, RIDGE.length, 1, 0, gl.RED, gl.UNSIGNED_BYTE, Uint8Array.from(RIDGE, (v) => clamp(v / 66) * 255));
  for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE);
  for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR);

  // The town at a tick, from a view of views.js. rest is for how long the date has stood still.
  return function draw(view, now, rest = 0) {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const P = matrix(view);
    function use(name, vao) {
      const { p, u } = programs[name];
      gl.useProgram(p);
      gl.bindVertexArray(vao);
      if (u.P) gl.uniformMatrix4fv(u.P, false, P);
      if (u.eye) gl.uniform3fv(u.eye, view.cam);
      if (u.right) gl.uniform3fv(u.right, view.axes[0]);
      if (u.now) gl.uniform1f(u.now, now);
      if (u.rest) gl.uniform1f(u.rest, rest);
      if (u.edge) gl.uniform4fv(u.edge, view.edges), gl.uniformMatrix3fv(u.axes, false, view.axes.flat());
    }
    gl.disable(gl.DEPTH_TEST);
    use("sky", none);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
    use("sea", none);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    for (const land of lands) use("land", land.vao), gl.drawElements(gl.TRIANGLES, land.many, gl.UNSIGNED_INT, 0);
    use("way", ways);
    gl.drawArrays(gl.TRIANGLES, 0, wp.length / 3);
    use("house", houses);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 42, many);
    use("tree", wood);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 3, trees.length / 4);
  };
}
// The skyline of the Cascades from the north to the east, read off a picture of the walk.
const RIDGE = [
  15, 17, 17, 8, 7, 7, 8, 7, 7, 6, 6, 5, 5, 5, 8, 10, 12, 15, 16, 16, 14, 14, 13, 12, 13, 12, 12, 15, 16, 17,
  17, 16, 16, 17, 17, 17, 18, 16, 15, 17, 18, 18, 19, 20, 19, 20, 20, 20, 19, 19, 20, 20, 19, 20, 22, 23, 24,
  20, 22, 29, 30, 25, 28, 24, 25, 43, 40, 38, 34, 31, 28, 27, 28, 28, 26, 28, 30, 29, 27, 29, 30, 30, 32, 33,
  31, 29, 30, 31, 31, 31, 31, 36, 34, 32, 35, 35, 35, 36, 35, 34, 33, 35, 35, 36, 37, 38, 35, 34, 36, 37, 37,
  37, 38, 39, 39, 40, 41, 39, 40, 40, 41, 41, 41, 41, 41, 44, 43, 43, 44, 44, 44, 43, 43, 42, 39, 39, 39, 41,
  43, 44, 45, 47, 48, 47, 46, 47, 47, 47, 47, 49, 50, 53, 53, 57, 53, 54, 55, 55, 57, 59, 55, 57, 59, 60, 58,
  56, 57, 56, 56, 55, 55, 53, 51, 49, 47, 49, 50, 47, 45, 46, 44, 44, 43, 42, 42, 43, 44, 44, 44, 43, 42, 41,
  41, 42, 41, 41, 41, 42, 41, 42,
];

import * as T from "three";
import { drawing, sheer } from "../machinery/workshop.js";
import { chance } from "../power/powerWalls.js";
// What the walls and floors of the house with the tower are made of. Boards and bricks are
// drawn in the shader, so that their joints are sharp near by and fade evenly far off. Papers,
// carpets and lace are drawings that repeat. All patterns are ours, in the taste of about 1880.
const { PI, cos, sin, max, round } = Math;

export const made = `
float dice(float x){return fract(sin(x*127.1+3.7)*43758.5453);}
// How much of a pixel that is wide metres broad, at x, a line of the breadth g covers. The
// line comes back every w metres, and what is finer than the picture turns into its mean.
float joint(float x,float w,float g,float wide){
 float c=abs(fract(x/w+.5)-.5)*w,b=max(wide,1e-5);
 float got=clamp(min(c+g*.5,b*.5)-max(c-g*.5,-b*.5),0.,b)/b;
 return mix(got,g/w,smoothstep(.35,1.1,b/w));
}
void plank(inout vec4 paint,float u,float v,float w,float long_,float wide,float deep){
 float i=floor(u/w),calm=smoothstep(.9,.25,wide/w);
 float slip=v+dice(i)*long_,k=floor(slip/long_),toss=dice(i*7.3+k*3.1);
 paint.rgb*=mix(1.,.8+.4*toss,calm);
 // Its grain, with a knot here and there.
 float fine=smoothstep(.012,.0015,wide),x=u*46.+toss*50.;
 float w0=noise(vec2(v*1.5+toss*9.,x+noise(vec2(v*2.1,u*9.+toss*31.))*2.2));
 float w1=noise(vec2(v*6.,u*230.+toss*70.));
 paint.rgb*=1.+((w0-.5)*.62+(w1-.5)*.3*fine)*mix(.35,1.,calm);
 vec2 at=vec2(fract(slip/long_)*long_-.3-1.2*dice(i*3.9+k),(fract(u/w)-.3-.4*dice(i*5.1+k))*w);
 float knot=length(at*vec2(.75,1.));
 paint.rgb*=mix(1.,.45+.3*sin(knot*900.),step(.55,toss)*smoothstep(.011,.007,knot)*calm);
 float gap=max(joint(u,w,.0034,wide),joint(slip,long_,.002,wide)*calm);
 paint.rgb*=1.-deep*gap;
 paint.a*=1.-gap;
}
void made(inout vec4 paint,inout vec3 n,vec3 p,vec3 d,vec3 q,float kind){
 vec3 fp=fwidth(p);
 if(kind<6.5)return;
 vec3 e=abs(d);
 bool flat_=e.y>.75,side=e.x>e.z;
 float along=side?p.z:p.x,step_=side?fp.z:fp.x;
 if(kind<7.5){
  // Matched boards on edge, with a bead beside every joint.
  float w=.0825,x=fract(along/w)*w,calm=smoothstep(.5,.12,step_/w);
  plank(paint,along,p.y,w,9.,step_,.8);
  float bead=x-.0085,on=step(abs(bead),.0065)*calm;
  vec3 way=side?vec3(0.,0.,1.):vec3(1.,0.,0.);
  n=normalize(n+transpose(mat3(hall))*way*on*bead/.0065*.75);
  paint.rgb*=1.-.55*joint(along-.0165,w,.0024,step_);
 }else if(kind<9.5){
  float u=flat_?(kind<8.5?p.x:p.z):p.y,v=flat_?(kind<8.5?p.z:p.x):along,b=flat_?(kind<8.5?fp.x:fp.z):fp.y;
  plank(paint,u,v,flat_?.108:.128,2.6,b,flat_?.62:.75);
 }else if(kind<10.5){
  // Plaster and cloth: even, a little clouded.
  float cloud=noise(q.xy*1.9+q.z*2.3)*.6+noise(q.yz*4.7+q.x*3.1)*.4;
  paint.rgb*=.93+.14*cloud;
 }else{
  // Bricks in courses, every other one set by a half.
  float h=.0725,l=.215,row=floor(p.y/h),x=along+.5*l*mod(row,2.),k=floor(x/l),calm=smoothstep(.9,.25,fp.y/h);
  float gap=max(joint(p.y,h,.011,fp.y),joint(x,l,.01,step_));
  float toss=dice(row*17.3+k*3.7),grit=noise(vec2(along*90.,p.y*90.))*.5+noise(vec2(along*23.,p.y*31.))*.5;
  paint.rgb*=mix(1.,.62+.7*toss,calm)*(.75+.5*grit);
  paint.rgb=mix(paint.rgb,vec3(.27,.235,.185)*(.8+.35*grit),gap);
 }
}`;

// --- Drawings that repeat. A motif is drawn nine times, so that it goes on over the edge. ---
const over = (c, w, h, draw) => { for (const x of [-w, 0, w]) for (const y of [-h, 0, h]) { c.save(); c.translate(x, y); draw(c); c.restore(); } };
export function tile(wide, high, draw, repeat = true) {
  const texture = drawing(wide, high, (c, w, h) => draw(c, w, h));
  if (repeat) texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}
// One pointed leaf from x, y in the direction turn, bent to a side, with its vein.
function leaf(c, x, y, long, broad, turn, fill, vein, bend = 0.25) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(long * 0.2, -broad, long * 0.65, -broad * (0.9 - bend), long, broad * bend * 2);
  c.bezierCurveTo(long * 0.7, broad * (0.75 + bend), long * 0.25, broad, 0, 0);
  c.fill();
  if (vein) {
    c.strokeStyle = vein;
    c.lineWidth = max(1.5, broad * 0.09);
    c.beginPath();
    c.moveTo(long * 0.04, 0);
    c.quadraticCurveTo(long * 0.5, -broad * bend * 0.5, long * 0.95, broad * bend * 1.8);
    for (const k of [0.25, 0.42, 0.59, 0.75]) for (const s of [-1, 1]) { c.moveTo(long * k, broad * bend * k * 0.4); c.lineTo(long * (k + 0.13), broad * (s * 0.5 * (1.1 - k) + bend * k)); }
    c.stroke();
  }
  c.restore();
}
function flower(c, x, y, r, petals, fills) {
  for (const [k, fill] of fills.entries()) {
    const q = r * (1 - k * 0.27), turn = k * 0.5;
    c.fillStyle = fill;
    for (let i = 0; i < petals; i++) {
      const w = turn + (i * 2 * PI) / petals;
      c.beginPath();
      c.ellipse(x + cos(w) * q * 0.56, y + sin(w) * q * 0.56, q * 0.46, q * 0.31, w, 0, 2 * PI);
      c.fill();
    }
  }
}
function stem(c, points, color, wide) {
  c.strokeStyle = color;
  c.lineWidth = wide;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(...points[0]);
  for (let i = 1; i < points.length; i += 3) c.bezierCurveTo(...points[i], ...points[i + 1], ...points[i + 2]);
  c.stroke();
}
// A paper of winding stems with leaves and flowers, one roll wide.
const ROLL = 0.53;
function garden({ ground, dark, mid, light, bloom, heart, seed }) {
  return tile(1024, 1024, (c, w, h) => {
    c.fillStyle = ground;
    c.fillRect(0, 0, w, h);
    // Small sprigs behind, then the stems over them. The second half is set lower by a half.
    c.fillStyle = dark;
    for (let i = 0; i < 260; i++) { const x = w * chance(i, seed), y = h * chance(seed, i); c.beginPath(); c.ellipse(x, y, 7, 3, PI * chance(i, 3), 0, 2 * PI); c.fill(); }
    for (const [dx, dy, way] of [[0, 0, 1], [w / 2, h / 2, -1]]) over(c, w, h, (c) => {
      c.translate(dx + w / 4, dy);
      c.scale(way, 1);
      stem(c, [[0, 0], [150, 130], [150, 330], [0, 512], [-150, 690], [-150, 890], [0, 1024]], mid, 11);
      stem(c, [[92, 210], [190, 150], [230, 230], [170, 270]], mid, 7);
      stem(c, [[-92, 720], [-190, 660], [-230, 740], [-170, 790]], mid, 7);
      for (const [x, y, l, b, t] of [[70, 110, 190, 46, -0.5], [104, 300, 200, 50, 2.6], [20, 480, 170, 42, 0.4], [-70, 620, 190, 46, 3.6], [-104, 810, 200, 50, 0.5], [-20, 990, 170, 42, 2.8], [96, 210, 130, 34, 3.5], [-96, 720, 130, 34, 0.3]]) leaf(c, x, y, l, b, t, x * y % 3 ? mid : dark, light);
      flower(c, 176, 268, 66, 7, [bloom, light, heart]);
      flower(c, -176, 790, 66, 7, [bloom, light, heart]);
      flower(c, 0, 512, 40, 5, [light, bloom, heart]);
    });
  });
}
// The border under a cornice: palmettes between two lines.
function border({ ground, dark, mid, light, bloom, heart }) {
  return tile(512, 512, (c, w, h) => {
    c.fillStyle = ground;
    c.fillRect(0, 0, w, h);
    for (const [y, t, color] of [[0, 26, dark], [26, 9, light], [h - 40, 40, dark], [h - 52, 9, light]]) { c.fillStyle = color; c.fillRect(0, y, w, t); }
    for (let i = 0; i < 16; i++) { c.fillStyle = light; c.beginPath(); c.arc((i + 0.5) * (w / 16), h - 19, 7, 0, 2 * PI); c.fill(); }
    over(c, w, 4 * h, (c) => {
      for (const [x, fill] of [[w / 4, bloom], [(3 * w) / 4, mid]]) {
        for (let i = -4; i <= 4; i++) leaf(c, x, h - 78, 260 - Math.abs(i) * 27, 27, -PI / 2 + i * 0.33, fill, light, 0.05);
        c.fillStyle = heart;
        c.beginPath(); c.arc(x, h - 86, 24, 0, 2 * PI); c.fill();
      }
for (const [x, r] of [[0, w / 4], [w / 2, w / 4], [w, w / 4]]) stem(c, [[x - r, 92], [x - r * 0.8, 210], [x - 26, 230], [x - 8, h - 92], [x + 26, 230], [x + r * 0.8, 210], [x + r, 92]], light, 6);
    });
  });
}
const HALL = { ground: "#8f9262", dark: "#5f6b41", mid: "#4c6440", light: "#d2c78f", bloom: "#b4532f", heart: "#e0b75a", seed: 5 };
const PARLOUR = { ground: "#3a574d", dark: "#2c473f", mid: "#5d7a60", light: "#a9a87a", bloom: "#a5654a", heart: "#c9a65a", seed: 9 };
// A carpet: a field of small figures in a border. repeat is for a strip without ends.
function carpet(wide, high, { field, line, deep, gold, rose, leafy }, { edge = 0.13, strip = false } = {}) {
  return tile(wide, high, (c, w, h) => {
    const e = w * edge, sides = strip ? [[0, 0, e, h], [w - e, 0, e, h]] : [[0, 0, w, e], [0, h - e, w, e], [0, 0, e, h], [w - e, 0, e, h]];
    c.fillStyle = field;
    c.fillRect(0, 0, w, h);
    const n = max(2, round((w - 2 * e) / (w * (strip ? 0.36 : 0.105)))), s = (w - 2 * e) / n, m = strip ? max(1, round(h / s)) : round((h - 2 * e) / s), t = strip ? h / m : (h - 2 * e) / m, y0 = strip ? 0 : e;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const x = e + (i + 0.5) * s, y = y0 + (j + 0.5) * t, odd = (i + j) % 2;
      for (let k = 0; k < 4; k++) leaf(c, x, y, s * 0.52, s * 0.1, PI / 4 + (k * PI) / 2, leafy, null, 0.1);
      flower(c, x, y, s * (odd ? 0.27 : 0.2), 6, odd ? [rose, gold, deep] : [gold, deep]);
    }
    c.fillStyle = deep;
    for (const r of sides) c.fillRect(...r);
    const u = e * 0.92, along = (x, y, turn) => { for (const k of [-1, 1]) leaf(c, x, y, u * 0.55, u * 0.15, turn + k * 0.7, leafy, null, 0.2); flower(c, x, y, u * 0.27, 5, [rose, gold]); };
    const p = max(1, round(h / u)), q = max(1, round(w / u));
    for (let j = 0; j < p; j++) for (const x of [e / 2, w - e / 2]) along(x, ((j + 0.5) * h) / p, PI / 2);
    if (!strip) for (let j = 1; j < q - 1; j++) for (const y of [e / 2, h - e / 2]) along(((j + 0.5) * w) / q, y, 0);
    c.lineWidth = e * 0.07;
    c.strokeStyle = gold;
    if (strip) for (const x of [e * 0.06, e * 0.96, w - e * 0.06, w - e * 0.96]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    else for (const k of [e * 0.08, e * 0.95]) c.strokeRect(k, k, w - 2 * k, h - 2 * k);
    c.fillStyle = line;
    // The rows of the weave.
    c.globalAlpha = 0.1;
    for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1.5);
    c.globalAlpha = 1;
  }, strip);
}
// Net curtains: a fine mesh with sprays of flowers woven in. Its alpha says how thick it is.
const lace = () => tile(1024, 1024, (c, w, h) => {
  c.clearRect(0, 0, w, h);
  c.fillStyle = "rgba(233,226,205,.3)";
  c.fillRect(0, 0, w, h);
  c.strokeStyle = "rgba(240,233,214,.4)";
  c.lineWidth = 2.5;
  const n = 96, s = w / n, thick = "rgba(243,236,218,.82)", thin = "rgba(243,236,218,.6)";
  c.beginPath();
  for (let i = 0; i < n; i++) { c.moveTo(i * s, 0); c.lineTo(i * s, h); c.moveTo(0, i * s); c.lineTo(w, i * s); }
  c.stroke();
  over(c, w, h, (c) => { for (const [x, y] of [[w / 4, h / 4], [(3 * w) / 4, (3 * h) / 4]]) {
    stem(c, [[x - 40, y + 230], [x - 30, y + 140], [x + 60, y + 110], [x, y]], thick, 7);
    flower(c, x, y, 92, 7, [thick, thin]);
    for (const [u, v, l, t] of [[-25, 170, 130, -2.6], [8, 130, 130, -0.3], [-32, 215, 110, 0.4], [30, -40, 120, -0.9], [-40, -50, 120, 4.1]]) leaf(c, x + u, y + v, l, 32, t, thick, null);
    flower(c, x + 256, y, 30, 5, [thin]);
  } });
});

// Each is drawn when something first asks for it.
const DRAW = {
  hall: () => garden(HALL), hallBorder: () => border(HALL), parlour: () => garden(PARLOUR), parlourBorder: () => border(PARLOUR),
  runner: () => carpet(512, 512, { field: "#7c1f22", line: "#1a0a08", deep: "#23302e", gold: "#c79a45", rose: "#c8603f", leafy: "#4f6a45" }, { edge: 0.16, strip: true }),
  carpet: () => carpet(2048, 2048, { field: "#7a2023", line: "#1a0a08", deep: "#1f3336", gold: "#c79a45", rose: "#cf7350", leafy: "#58704a" }),
  rug: () => carpet(768, 1024, { field: "#23413f", line: "#0a0a08", deep: "#6d1c1f", gold: "#caa04a", rose: "#cf7350", leafy: "#7d8a55" }, { edge: 0.17 }),
  lace,
};
// How much a drawing covers: metres across and up. A whole carpet takes the size it is given.
export const SIZE = { hall: [ROLL, ROLL], hallBorder: [0.36, 0.36], parlour: [ROLL, ROLL], parlourBorder: [0.4, 0.4], runner: [0.62, 0.62], carpet: [1, 1], rug: [1, 1], lace: [0.42, 0.42] };

// The faces that bear one drawing, gathered until the part of the house is done.
export function sheets(kit) {
  const all = new Map(), of = (name) => all.get(name) ?? all.set(name, { pos: [], normal: [], uv: [] }).get(name);
  const tri = (name, pts, st) => {
    const { pos, normal, uv } = of(name), [a, b, c] = pts, u = b.map((v, i) => v - a[i]), v = c.map((w, i) => w - a[i]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
    pts.forEach((p, i) => { pos.push(p[0], p[2], -p[1]); normal.push(n[0] / l, n[2] / l, -n[1] / l); uv.push(...st[i]); });
  };
  const my = {
    // A flat piece around its points, with the metres of the drawing at each.
    face(name, pts, st) {
      const [w, h] = SIZE[name], q = st.map(([x, y]) => [x / w, y / h]);
      for (let i = 1; i < pts.length - 1; i++) tri(name, [pts[0], pts[i], pts[i + 1]], [q[0], q[i], q[i + 1]]);
      return my;
    },
    wall(name, put, [x0, x1], [z0, z1], { y = 0, up = 0 } = {}) {
      return my.face(name, [put(x0, y, z0), put(x1, y, z0), put(x1, y, z1), put(x0, y, z1)], [[x0, z0 - up], [x1, z0 - up], [x1, z1 - up], [x0, z1 - up]]);
    },
    // A skin through rows of points. st gives the metres of the drawing for a row and a column.
    skin(name, rows, st) {
      for (let i = 1; i < rows.length; i++) for (let j = 1; j < rows[0].length; j++) my.face(name, [rows[i - 1][j - 1], rows[i][j - 1], rows[i][j], rows[i - 1][j]], [st(i - 1, j - 1), st(i, j - 1), st(i, j), st(i - 1, j)]);
      return my;
    },
    done(title) {
      for (const [name, { pos, normal, uv }] of all) {
        const g = new T.BufferGeometry();
        g.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
        g.setAttribute("normal", new T.BufferAttribute(new Float32Array(normal), 3));
        g.setAttribute("uv", new T.BufferAttribute(new Float32Array(uv), 2));
        g.computeBoundingSphere();
        const mesh = new T.Mesh(g, (kit.drawn[name] ??= name === "lace" ? sheer(kit.paper(DRAW[name]())) : kit.paper(DRAW[name]())));
        mesh.name = `${title}, ${name}`;
        kit.hang(mesh);
      }
      all.clear();
    },
  };
  return my;
}
// A photograph for a frame. It is dark until it has come.
export function photograph(name, wake = () => {}) {
  const texture = new T.Texture();
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  if (typeof Image === "undefined") return texture;
  const image = new Image();
  image.onload = () => { texture.image = image; texture.needsUpdate = true; wake(); };
  image.src = `tower/${name}.jpg`;
  return texture;
}

// Smaller repeat tiles for the four other houses. Keep the paper and the
// border on a common ground. The tower retains its original furnishings.
export function householdDrawing(name, scheme) {
  const { field, trim, carpet: ground, flower: bloom, leaf: mid, motif } = scheme;
  const gold = "#dbb56c",
    light = "#e5cc9e",
    deep = "#29232b";
  if (["carpet", "runner", "rug"].includes(name)) {
    const runner = name === "runner",
      swap = name === "rug";
    return carpet(
      runner ? 256 : 768,
      runner ? 256 : swap ? 896 : 768,
      { field: swap ? trim : ground, line: deep, deep: swap ? ground : trim, gold, rose: bloom, leafy: mid },
      { edge: runner ? 0.17 : 0.09 + motif * 0.018, strip: runner },
    );
  }
  const paper = { ground: name.startsWith("hall") ? scheme.hall : field, mid, dark: trim, light, bloom, heart: gold };
  if (name.endsWith("Border")) return border(paper);
  if (!["hall", "parlour"].includes(name)) return null;
  return tile(512, 512, (c, w, h) => {
    c.fillStyle = paper.ground;
    c.fillRect(0, 0, w, h);
    const half = 256;
    over(c, w, h, () => {
      for (const [x, y] of [
        [0, 0],
        [half, half],
      ]) {
        c.save();
        c.translate(x, y);
        if (motif === 0) {
          // Interlocking diamonds, with rosettes in the lattice.
          for (const s of [-1, 1])
            stem(
              c,
              [
                [0, -half],
                [s * 128, -166],
                [s * 128, -90],
                [s * half, 0],
              ],
              mid,
              6,
            );
          for (const s of [-1, 1]) for (const t of [-1, 1]) leaf(c, s * 18, t * 20, 118, 25, Math.atan2(t, s), mid, light);
          flower(c, 0, 0, 45, 8, [bloom, light, gold]);
        } else if (motif === 1) {
          // Vertical stripes and a small fleur-de-lis.
          for (const dx of [-128, -116, 116, 128]) {
            c.fillStyle = mid;
            c.fillRect(dx, -128, dx % 128 ? 3 : 6, 256);
          }
          for (const s of [-1, 1]) leaf(c, 0, 24, 65, 23, s * 1.03 - Math.PI / 2, mid, gold);
          leaf(c, 0, 28, 105, 29, -Math.PI / 2, mid, light);
          flower(c, 0, 18, 22, 5, [bloom, gold]);
        } else if (motif === 2) {
          // Sprays of daisies on light wallpaper.
          stem(
            c,
            [
              [-88, 150],
              [-18, 76],
              [4, -28],
              [62, -132],
            ],
            mid,
            5,
          );
          for (const s of [-1, 1]) {
            leaf(c, -18, 42, 103, 32, -Math.PI / 2 + s * 0.97, mid, light);
            flower(c, s * 47, -63, 41, 10, [s < 0 ? bloom : light, gold]);
          }
        } else {
          // A fan with paired scrolling stems.
          for (const s of [-1, 1])
            stem(
              c,
              [
                [0, 0],
                [s * 142, -64],
                [s * 100, -200],
                [s * half, -half],
              ],
              mid,
              9,
            );
          for (let j = -3; j <= 3; j++) leaf(c, 0, 60, 138, 23, -Math.PI / 2 + j * 0.32, j % 2 ? mid : bloom, gold);
          flower(c, 0, 60, 24, 6, [gold, trim]);
        }
        c.restore();
      }
    });
  });
}

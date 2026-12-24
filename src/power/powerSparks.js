import * as T from "three";
// Sparks at the brushes and the arc of a breaker: little crooked stars that shine by themselves.
export function sparkMaterial(color) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    uniforms: { color: { value: new T.Vector3(...color) }, power: { value: 0 }, beat: { value: 0 } },
    // Each star faces the eye. aim holds its corner, its number and its size.
    vertexShader: `attribute vec4 aim;uniform float beat;varying vec2 st;varying float lit;
float roll(float n){return fract(sin(n*91.17)*47453.5);}
void main(){
 float n=aim.z+floor(beat)*7.;
 float w=roll(n)*6.283,c=cos(w),s=sin(w);
 st=aim.xy;lit=step(.35,roll(n+3.1))*(.4+roll(n+5.7));
 vec4 p=modelViewMatrix*vec4(position,1.);
 p.xy+=mat2(c,s,-s,c)*aim.xy*aim.w*(.5+roll(n+9.2));
 p.z+=.012;
 gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec2 st;varying float lit;uniform vec3 color;uniform float power;
void main(){
 vec2 a=abs(st);
 float d=length(st),star=.012/(.012+a.x*a.y*3.+d*d*.12)*smoothstep(1.,.15,d)+smoothstep(.22,0.,d)*2.;
 gl_FragColor=vec4(pow(color*star*lit*power,vec3(1./2.2)),0.);}`,
  });
}
// points: [x, y, z in the axes of three, size]
export function sparks(points, material, name) {
  const pos = [], aim = [];
  points.forEach(([x, y, z, size], i) => { for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { pos.push(x, y, z); aim.push(a, c, i * 1.7, size); } });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("aim", new T.BufferAttribute(new Float32Array(aim), 4));
  g.computeBoundingSphere();
  g.boundingSphere.radius += 0.2;
  const mesh = new T.Mesh(g, material);
  mesh.name = name;
  mesh.visible = false;
  mesh.renderOrder = 2;
  return mesh;
}

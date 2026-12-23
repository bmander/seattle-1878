import * as T from "three";
export const noise = `float hash(vec2 p){
 vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
`;
// Soft, wind-sheared plume. Align to the camera about the vertical only.
export function plume(scene) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    uniforms: { drift: { value: 0 } },
    vertexShader: `
 varying vec2 coord;
 varying float dist;
 void main(){
  coord=uv;
  vec4 center=modelViewMatrix*vec4(0.,position.y,0.,1.);
  center.x+=position.x;
  dist=-center.z;
  gl_Position=projectionMatrix*center;
 }`,
    fragmentShader: `
 varying vec2 coord;
 varying float dist;
 uniform float drift;
 ${noise} void main(){
  float t=coord.y;
  vec2 p=coord*5.-vec2(0.,drift*.21);
  float n=noise(p)+.5*noise(p*2.1)+.25*noise(p*4.7)+.13*noise(p*9.8);
  float x=(coord.x-.5+.28*t*t+.075*t*(n-.75))/(.014+t*.23);
  float opacity=exp(-x*x*1.6)*(.34+.4*n)*(1.-smoothstep(.02,.91,t))*(1.-smoothstep(45.,225.,dist));
  gl_FragColor=vec4(.116,.124,.157,opacity*.78);
 }`,
  });
  const g = new T.PlaneGeometry(29, 21);
  g.translate(0, 10.5, 0);
  const m = new T.Mesh(g, mat);
  m.position.set(-420.774, -35.68, 540.189);
  scene.add(m);
  const works=m.clone();
  works.position.set(-585.536,-38.714,906.685);
  works.scale.setScalar(.75);
  scene.add(works);
  return (dt, burning = true) => {
    m.visible = works.visible = burning;
    mat.uniforms.drift.value += dt;
  };
}

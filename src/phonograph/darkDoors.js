import { offsets } from "./residencePlan.js";
// What there is of the way up the tower of the Stetson and Post Block from far off. The rest is
// in listening.js, which only comes when somebody walks up to the house, see later/doors.js.
import * as T from "three";
import { light } from "../daylight.js";
import { dusk } from "../horizon.js";
import { noise } from "../smoke.js";
import { angle, bay, FLOOR, front, gate, oculus, outside, tower, windows } from "./towerPlan.js";
export { stands } from "./towerFloors.js";

// The names of the place before the machine for ?station=. The second is what older links say.
export const leads = ["phonograph", "victrola"];
// That of the telescope two floors below.
export const eyepiece = "telescope";

// What shows in a window from far off: the dark by day, and in the evening the lamp behind it.
const pane = () => new T.ShaderMaterial({
  side: T.DoubleSide, uniforms: { ...light },
  vertexShader: "varying vec3 at;varying vec2 st;void main(){st=uv;vec4 p=modelMatrix*vec4(position,1.);at=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
  fragmentShader: `varying vec3 at;varying vec2 st;
${noise}
${dusk}
void main(){
 vec3 col=mix(vec3(.012,.013,.016)*(1.+3.*skyShare()),vec3(.42,.2,.07)*(.6+.5*st.y),lampLight*step(.3,awake));
 gl_FragColor=vec4(shown(haze(col,length(cameraPosition-at))),1.);
}`,
});
// What closes the open door, the windows and the round lights, while nothing is drawn within.
export function covers(scene) {
  const group = new T.Group(), dark = new T.MeshBasicMaterial({ color: 0x0d0a07, side: T.DoubleSide }), glass = pane(), [x, y] = outside(0, 0);
  const add = (geometry, u, v, z, turned, material = dark) => {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(u, z, -v);
    if (turned) mesh.rotation.y = Math.PI / 2;
    group.add(mesh);
  };
  const [a, b] = gate.x, eye = new T.CircleGeometry(oculus.r + 0.03, 16);
  for (const offset of offsets) add(new T.PlaneGeometry(b - a + 0.1, gate.head + 0.1), (a + b) / 2 + offset, front + 0.06, gate.head / 2, false, glass);
  for (const s of [-1, 1]) { add(eye, tower.mid[0], tower.mid[1] + s * 1.06, oculus.z); add(eye, tower.mid[0] + s * 1.11, tower.mid[1], oculus.z, true); }
  const window = (q, v) => add(new T.PlaneGeometry(2 * q.half, q.z[1] - q.z[0]), q.x, v + 0.02, (q.z[0] + q.z[1]) / 2, false, glass);
  for (const q of [...windows.parlour, ...windows.tower]) window(q, bay.y[0] - 0.1);
  for (const offset of offsets) {
    window({ ...windows.landing, x: windows.landing.x + offset }, front);
    if (offset) add(new T.PlaneGeometry(2.78, 6.85), offset + 1.19, front+0.01,3.45,false,glass);
    else for (const q of windows.parlour) window({ ...q, z:[4.52,6.26] }, bay.y[0] - 0.1);
  }
  add(new T.CircleGeometry(windows.eye.r, 16), windows.eye.x, bay.y[0] - 0.08, windows.eye.z, false, glass);
  group.name = "Dark lights of the tower";
  group.position.set(x, FLOOR, -y);
  group.rotation.y = angle;
  group.visible = false;
  scene.add(group);
  return group;
}

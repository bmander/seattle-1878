import * as T from "three";
import { light } from "../daylight.js";
import { dusk } from "../horizon.js";
import { interior, standing } from "../machinery/interior.js";
import { light as burn } from "../machinery/lamplit.js";
import { noise } from "../smoke.js";
import { angle, FLOOR, outside } from "./towerPlan.js";
import { house } from "./towerPaint.js";
import { buildAttic, buildBell, buildHouse, buildTower } from "./towerRooms.js";
import { buildThings, buildVictrola } from "./victrola.js";
// The house with the tower from within, put together part by part when somebody comes near.
export const builders = [["house", buildHouse], ["attic", buildAttic], ["tower", buildTower], ["bell", buildBell], ["things", buildThings], ["victrola", buildVictrola]];

// The sky behind the blinds. The shell of the house has windows that are only painted on it.
const skyMaterial = () => new T.ShaderMaterial({
  side: T.DoubleSide, uniforms: { ...light },
  vertexShader: "varying vec3 at;void main(){vec4 p=modelMatrix*vec4(position,1.);at=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
  fragmentShader: `varying vec3 at;
${noise}
${dusk}
void main(){
 vec3 d=normalize(at-cameraPosition);
 d.y=.12+abs(d.y)*.7;
 gl_FragColor=vec4(shown(mirrored(normalize(d))*(.8+.2*noise(at.xy*3.+at.z))),1.);
}`,
});

export function towerModel(scene) {
  const uniforms = house.uniforms(), group = standing(scene, "Stetson and Post Block", outside(0, 0), FLOOR, angle), none = new T.MeshBasicMaterial({ visible: false });
  const material = (own, map = null) => house.material(own, false, map);
  const { kit, model } = interior(group, { builders, uniforms, material, castShade: house.castShade, show: (machine, time) => burn(uniforms, group.matrixWorld, time) });
  Object.assign(kit, {
    glass: house.material(uniforms, true), sky: skyMaterial(), paper: (map) => material(uniforms, map),
    // Where a hand can take hold, as in exchange/exchangeModel.js.
    grab(name, [x, y, z], [dx, dy, dz], parent) {
      const mesh = new T.Mesh(new T.BoxGeometry(dx, dz, dy), none);
      mesh.name = name;
      mesh.position.set(x, z, -y);
      model.grabs.push(mesh);
      return kit.hang(mesh, parent);
    },
  });
  return model;
}

import * as T from "three";
import { light } from "../daylight.js";
import { dusk } from "../horizon.js";
import { interior, standing } from "../machinery/interior.js";
import { light as burn } from "../machinery/lamplit.js";
import { noise } from "../smoke.js";
import { angle, FLOOR, outside } from "./towerPlan.js";
import { house } from "./towerPaint.js";
import { buildParlour } from "./parlour.js";
import { buildAttic, buildBell, buildHouse, buildTower } from "./towerRooms.js";
import { buildPhonographs, buildThings } from "./phonographs.js";
// The house with the tower from within, put together part by part when somebody comes near.
export const builders = [["house", buildHouse], ["parlour", buildParlour], ["attic", buildAttic], ["tower", buildTower], ["bell", buildBell], ["things", buildThings], ["phonographs", buildPhonographs]];

// The sky in the light over the front door, which is only painted on the shell of the house.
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

// wake: called when a picture on the walls has come over the wire.
export function towerModel(scene, wake = () => {}) {
  const uniforms = house.uniforms(), group = standing(scene, "Stetson and Post Block", outside(0, 0), FLOOR, angle), none = new T.MeshBasicMaterial({ visible: false });
  const material = (own, map = null) => house.material(own, false, map);
  const { kit, model } = interior(group, { builders, uniforms, material, castShade: house.castShade, show: (machine, time) => burn(uniforms, group.matrixWorld, time) });
  Object.assign(kit, {
    glass: house.material(uniforms, true), sky: skyMaterial(), paper: (map) => material(uniforms, map), drawn: {}, wake,
    // What is of glass throws no shadow, so it does not count for shade.js.
    clear(shop, name) {
      const mesh = shop.mesh(kit.glass, name);
      mesh.geometry.deleteAttribute("look");
      return kit.hang(mesh);
    },
    // A group for what moves, which throws none either.
    moving() {
      const node = new T.Group();
      node.name = "moves";
      group.add(node);
      return node;
    },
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

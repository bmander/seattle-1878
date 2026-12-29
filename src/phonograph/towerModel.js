import * as T from "three";
import { light } from "../daylight.js";
import { dusk } from "../horizon.js";
import { interior, standing } from "../machinery/interior.js";
import { light as burn } from "../machinery/lamplit.js";
import { noise } from "../smoke.js";
import { angle, arch, FLOOR, levels, outside } from "./towerPlan.js";
import { house } from "./towerPaint.js";
import { buildParlour } from "./parlour.js";
import { buildAttic, buildBell, buildHouse, buildTower } from "./towerRooms.js";
import { buildPhonographs, buildThings } from "./phonographs.js";
import { lining } from "../hotel/hotelWood.js";
import { offsets, offsetAt } from "./residencePlan.js";
import { buildBack, buildBays, buildChambers, buildWing } from "./residences.js";

// Build the shared house once. Only the middle house has a square bay,
// the last flights of stairs and the playable machine.
export const builders = [
  ["house", buildHouse],
  ["parlour", buildParlour],
  ["back", buildBack],
  ["wing", buildWing],
  ["chambers", buildChambers],
  ["attic", buildAttic],
  ["neighbours", neighbours],
  ["bays", (kit) => buildBays(kit, true)],
  ["tower", buildTower],
  ["bell", buildBell],
  ["things", buildThings],
  ["phonographs", buildPhonographs],
];

function neighbours(kit) {
  const common = kit.group.children.slice(),
    blocks = [],
    hands = [];
  // Build the ordinary bays and the end of the attic just once.
  buildBays(kit, false);
  const b = lining();
  b.box("planks", arch.x, [arch.y[1] - 0.08, arch.y[1] - 0.01], [levels.attic, arch.head]);
  kit.add(b, "Boarded recess under the dormer");
  const ordinary = kit.group.children.slice(common.length);
  kit.group.remove(...ordinary);
  for (const x of offsets.filter(Boolean)) {
    const block = new T.Group(),
      paints = new Map();
    block.name = "Neighbour";
    block.position.x = x;
    block.userData.offset = x;
    blocks.push(block);
    kit.group.add(block);
    block.updateMatrixWorld(true);
    const hall = { value: block.matrixWorld.clone().invert() };
    // Share geometry, drawings, lamps and the shadow volume. Each house
    // needs its own inverse transform for the lighting calculation.
    function copy(node) {
      const other = node.clone(false),
        m = node.material;
      if (m?.uniforms?.hall) {
        if (!paints.has(m)) {
          const local = new T.ShaderMaterial();
          for (const key of [
            "vertexShader",
            "fragmentShader",
            "defines",
            "side",
            "transparent",
            "depthWrite",
            "blending",
            "blendSrc",
            "blendDst",
            "blendSrcAlpha",
            "blendDstAlpha",
          ])
            local[key] = m[key];
          local.uniforms = { ...m.uniforms, hall };
          paints.set(m, local);
        }
        other.material = paints.get(m);
      }
      if (node.name === "Hand") hands.push([node.parent, other]);
      for (const child of node.children) other.add(copy(child));
      return other;
    }
    for (const part of [...common, ...ordinary]) block.add(copy(part));
  }
  return {
    show() {
      for (const [source, hand] of hands) hand.parent.quaternion.copy(source.quaternion);
    },
    // Once inside, opaque party walls conceal the adjacent houses.
    focus(x) {
      const offset = x === null ? null : offsetAt(x);
      for (const block of blocks) block.visible = offset === null || block.userData.offset === offset;
    },
  };
}

// The sky in the light over the front door, which is only painted on the shell of the house.
const skyMaterial = () =>
  new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...light },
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
  const uniforms = house.uniforms(),
    group = standing(scene, "Stetson and Post Block", outside(0, 0), FLOOR, angle),
    none = new T.MeshBasicMaterial({ visible: false });
  const material = (own, map = null) => house.material(own, false, map);
  const { kit, model } = interior(group, {
    builders,
    uniforms,
    material,
    moves: ["moves", "Neighbour"],
    castShade: house.castShade,
    show: (machine, time) => burn(uniforms, group.matrixWorld, time),
  });
  Object.assign(kit, {
    glass: house.material(uniforms, true),
    sky: skyMaterial(),
    paper: (map) => material(uniforms, map),
    drawn: {},
    wake,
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

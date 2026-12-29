import { finishes } from "../machinery/workshop.js";
import { households, furnish } from "./families.js";
import { householdDrawing } from "./surfaces.js";
import { slidingDoors } from "./slidingDoors.js";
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
  ...households.map(({ name }, i) => [name, (kit) => kit.parts.neighbours.decorate(i)]),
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
  const views = ["mill-1882", "arch-1868", "town-1882", "snow-1880", "harbor-1869"];
  const pictures = new Map(common.filter((o) => views.includes(o.name)).map((o) => [o.name, o.material.uniforms.drawn]));

  // Each leaf has a direction. Bind a copy to its own house, including
  // the initial displacement, regardless of its source position.
  function attach(node, index) {
    if (node.userData.slide) kit.doors.bind(node, index);
  }
  const papers = new Map(Object.entries(kit.drawn).map(([key, m]) => [m, key]));
  function neighbour(index) {
    const x = offsets[index];
    const family = households[index],
      palette = { value: finishes(family.colours) };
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
    function dress(other) {
      attach(other, index);
      const m = other.material;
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
          local.uniforms = { ...m.uniforms, hall, palette, opening: kit.doors.pairs[index].gap };
          // Rotate the same collection of period prints between rooms.
          if (pictures.has(other.name)) {
            const n = views.indexOf(other.name);
            const name = views[(n + index + 3) % 5];
            local.uniforms.drawn = pictures.get(name);
            other.name = name;
          }
          const paper = papers.get(m);
          if (paper) {
            const texture = householdDrawing(paper, family);
            if (texture) local.uniforms.drawn = { value: texture };
          }
          paints.set(m, local);
        }
        other.material = paints.get(m);
      }
    }
    function copy(node) {
      const other = node.clone(false);
      dress(other);
      if (node.name === "Hand") hands.push([node.parent, other]);
      for (const child of node.children) other.add(copy(child));
      return other;
    }
    for (const part of [...common, ...ordinary]) block.add(copy(part));
    return { block, dress };
  }
  for (const part of common) part.traverse((node) => attach(node, 2));
  return {
    decorate(index) {
      // Build at the origin in the same frame as the common furniture.
      // Personal effects must not cast their shadows in the other houses.
      // Draw a single household's papers and carpets per build step.
      const home = index === 2 ? null : neighbour(index);
      const start = kit.group.children.length;
      furnish(kit, index);
      const pieces = kit.group.children.slice(start);
      const group = new T.Group();
      group.name = "Effects";
      group.userData.family = households[index].name;
      group.userData.note = households[index].note;
      for (const piece of pieces) {
        if (home) piece.traverse(home.dress);
        group.add(piece);
      }
      (home?.block ?? kit.group).add(group);
    },
    show() {
      for (const [source, hand] of hands) hand.parent.quaternion.copy(source.quaternion);
    },
    // Once inside, opaque party walls conceal the adjacent houses.
    focus(x) {
      const offset = x === null ? null : offsetAt(x);
      for (const block of blocks) block.visible = offset === null || block.userData.offset === offset;
      // The shadow baker visits the original meshes once. After that the
      // common part of the middle house can also sleep behind a party wall.
      if (kit.uniforms.shaded.value === 1) for (const node of common) node.visible = !offset;
    },
  };
}

// The sky in the light over the front door, which is only painted on the shell of the house.
const skyMaterial = () =>
  new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...light },
    vertexShader:
      "varying vec3 at;void main(){vec4 p=modelMatrix*vec4(position,1.);at=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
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
export function towerModel(scene, wake = () => {}, doors = slidingDoors()) {
  const uniforms = house.uniforms(),
    group = standing(scene, "Stetson and Post Block", outside(0, 0), FLOOR, angle),
    none = new T.MeshBasicMaterial({ visible: false });
  uniforms.opening = doors.pairs[2].gap;
  const material = (own, map = null) => house.material(own, false, map);
  const { kit, model } = interior(group, {
    builders,
    uniforms,
    material,
    moves: ["moves", "Neighbour", "Effects"],
    castShade: house.castShade,
    show: (machine, time) => burn(uniforms, group.matrixWorld, time),
  });
  Object.assign(kit, {
    glass: house.material(uniforms, true),
    sky: skyMaterial(),
    paper: (map) => material(uniforms, map),
    drawn: {},
    doors,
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
  model.doors = doors;
  return model;
}

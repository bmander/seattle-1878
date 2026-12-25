import * as T from "three";
import { buildRoof } from "./hallRoof.js";
import { buildHall, buildMantels } from "./hallRooms.js";
import { angle, FLOOR, outside } from "./hotelPlan.js";
import { dining, light, lobby } from "./hotelPaint.js";
import { buildDesk, buildRooms } from "./hotelRooms.js";
import { buildStairs } from "./hotelStairs.js";
import { buildThings } from "./hotelThings.js";
import { glowMaterial } from "../machinery/workshop.js";
import { advance } from "../spare.js";
// The lobby of the Hotel Denny and the dining hall behind it, put together part by part when
// somebody comes near. The way of power/powerModel.js.
export const builders = [
  ["rooms", buildRooms, lobby], ["desk", buildDesk, lobby], ["stairs", buildStairs, lobby], ["things", buildThings, lobby],
  ["hall", buildHall, dining], ["mantels", buildMantels, dining], ["roof", buildRoof, dining],
];

export function hotelModel(scene) {
  const group = new T.Group(), [x, y] = outside(0, 0), parts = {};
  group.name = "Hotel Denny";
  group.position.set(x, FLOOR, -y);
  group.rotation.y = angle;
  group.updateMatrixWorld(true);
  scene.add(group);
  const flame = glowMaterial([1, 0.36, 0.07], 2.4);
  flame.transparent = true;
  flame.depthWrite = false;
  flame.blending = T.AdditiveBlending;
  // Tongues instead of a sheet.
  flame.fragmentShader = flame.fragmentShader.replace("gl_FragColor=", "float edge=(1.-pow(abs(st.x*2.-1.),2.))*(1.-st.y)*1.7*w;\n gl_FragColor=smoothstep(.12,.6,edge)*");
  // Either has its own light and shadows.
  const kits = [lobby, dining].map((paint) => {
    const uniforms = paint.uniforms(), metal = paint.material(uniforms), own = new T.Group();
    group.add(own);
    return { paint, metal, flame, uniforms, group: own, glass: paint.material(uniforms, true), shading: null, add(shop, name) { const mesh = shop.mesh(metal, name); own.add(mesh); return mesh; } };
  });
  let built = 0;
  return {
    group, parts,
    get ready() { return built === builders.length; },
    get shaded() { return kits.every((kit) => kit.uniforms.shaded.value === 1); },
    grow() {
      if (built === builders.length) return false;
      const [name, build, paint] = builders[built++];
      parts[name] = build(kits.find((kit) => kit.paint === paint));
      group.updateMatrixWorld(true);
      return true;
    },
    // The shadows are worked out bit by bit, then they fall into place.
    shade(ms, dt) {
      if (built < builders.length) return false;
      const kit = kits.find((kit) => kit.uniforms.shaded.value < 1);
      if (!kit) return false;
      const { shaded, shades } = kit.uniforms;
      if (kit.shading === true) {
        shaded.value = Math.min(1, shaded.value + dt * 1.2);
        return true;
      }
      kit.shading ??= kit.paint.castShade(kit.group, shades.value, new Set());
      if (advance(kit.shading, performance.now() + ms).done) kit.shading = true;
      return false;
    },
    show(time) {
      for (const { uniforms } of kits) light(uniforms, group.matrixWorld, time);
      parts.things?.show(time);
    },
  };
}

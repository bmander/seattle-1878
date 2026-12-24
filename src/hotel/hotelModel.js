import * as T from "three";
import { angle, FLOOR, outside } from "./hotelPlan.js";
import { castShade, hotelMaterial, hotelUniforms, light } from "./hotelPaint.js";
import { buildDesk, buildRooms } from "./hotelRooms.js";
import { buildStairs } from "./hotelStairs.js";
import { buildThings } from "./hotelThings.js";
import { glowMaterial } from "../machinery/workshop.js";
import { advance } from "../spare.js";
// The lobby of the Hotel Denny, put together part by part when somebody comes near. The way
// of power/powerModel.js.
export const builders = [["rooms", buildRooms], ["desk", buildDesk], ["stairs", buildStairs], ["things", buildThings]];

export function hotelModel(scene) {
  const uniforms = hotelUniforms(), metal = hotelMaterial(uniforms), group = new T.Group(), [x, y] = outside(0, 0), parts = {};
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
  const kit = { metal, flame, uniforms, group, glass: hotelMaterial(uniforms, true), add(shop, name) { const mesh = shop.mesh(metal, name); group.add(mesh); return mesh; } };
  let built = 0, shading = null;
  return {
    group, parts, uniforms,
    get ready() { return built === builders.length; },
    get shaded() { return shading === true && uniforms.shaded.value === 1; },
    grow() {
      if (built === builders.length) return false;
      const [name, build] = builders[built++];
      parts[name] = build(kit);
      group.updateMatrixWorld(true);
      return true;
    },
    // The shadows are worked out bit by bit, then they fall into place.
    shade(ms, dt) {
      if (shading === true) {
        if (uniforms.shaded.value === 1) return false;
        uniforms.shaded.value = Math.min(1, uniforms.shaded.value + dt * 1.2);
        return true;
      }
      if (built < builders.length) return false;
      shading ??= castShade(group, uniforms.shades.value, new Set());
      if (advance(shading, performance.now() + ms).done) shading = true;
      return false;
    },
    show(time) {
      light(uniforms, group.matrixWorld, time);
      parts.things?.show(time);
    },
  };
}

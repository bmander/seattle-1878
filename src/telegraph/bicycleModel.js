import * as T from "three";
import { carMaterial } from "../engines/carModel.js";
import { clamp } from "../maths.js";
import { both } from "./bicycleParts.js";
import { bicycleOf } from "./bicycles.js";
import { others } from "./otherBicycles.js";
import { rudge } from "./rudge.js";
// One of the machines of bicycles.js in the scene, put together from its drawing, with all that
// moves on it. s runs forward from the hub of the rear wheel, l to the left, z up from the street.
const { atan2 } = Math;
const drawings = { ...others, safety: rudge };
let metal = null;

export function bicycleModel(scene, kind = bicycleOf("safety")) {
  const { base, head, up, crank: long, wheels: [{ r: rearRadius }, { r: frontRadius }] } = kind, drawn = drawings[kind.id]();
  const group = new T.Group(), steer = new T.Group(), axis = new T.Vector3(up[0] - head[0], up[1] - head[1], 0).normalize();
  metal ??= carMaterial();
  group.name = "Bicycle";
  group.rotation.order = "YZX";
  scene.add(group);
  const put = (b, to = group) => { const mesh = b.mesh(metal, "bicycle"); to.add(mesh); return mesh; };
  put(drawn.frame);
  if (drawn.seat) put(drawn.seat).position.y += drawn.sits;
  steer.position.set(head[0], head[1], 0);
  group.add(steer);
  const inFork = (b) => { const mesh = put(b, steer); mesh.position.sub(steer.position); return mesh; };
  inFork(drawn.fork);
  const brake = drawn.brake && inFork(drawn.brake);
  const wheels = [[put(drawn.wheels[0]), rearRadius], [inFork(drawn.wheels[1]), frontRadius]];
  const crank = drawn.cranks && (kind.drives === "front" ? inFork : put)(drawn.cranks);
  const pedals = crank ? both.map((e) => { const mesh = put(drawn.pedal(e), crank); mesh.position.set(e * long, 0, 0); return mesh; }) : [];
  let rolled = 0;
  return {
    group, kind,
    // x and y are where the rear wheel stands, rear and front the ground under the wheels,
    // and lean is to the left. gone are the metres since the last time, and crank is the turn of
    // the pedals.
    put({ x, y, yaw, rear, front, lean = 0, turn = 0, gone = 0, spoon = 0, crank: at = 0 }) {
      rolled += gone;
      group.position.set(x, rear, -y);
      group.rotation.set(-lean, yaw, atan2(front - rear, base));
      steer.quaternion.setFromAxisAngle(axis, turn);
      for (const [w, r] of wheels) w.rotation.z = -rolled / r;
      if (crank) crank.rotation.z = -at;
      for (const p of pedals) p.rotation.z = at;
      const down = 0.011 * clamp(spoon);
      brake?.position.set(axis.x * -down, axis.y * -down, 0);
      group.updateMatrixWorld(true);
    },
    dispose() {
      scene.remove(group);
      group.traverse((q) => q.geometry?.dispose());
    },
  };
}

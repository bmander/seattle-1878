import * as T from "three";
import { engineMaterial, shop } from "../machinery/workshop.js";
// The electric car as one can board it. This is the plainest form that keeps the
// interface of docs/briefs/streetcars.md.
export function buildElectric(spec) {
  const o = spec.cars[0], h = o.long / 2, half = o.body / 2, F = o.floor, top = F + o.wall;
  const uniforms = { lamp: { value: new T.Vector3() }, fire: { value: new T.Vector3() }, lampPower: { value: 0.12 }, firePower: { value: 0 }, flicker: { value: 1 } };
  const metal = engineMaterial(uniforms), hot = engineMaterial({ ...uniforms, lift: { value: 1 } });
  const group = new T.Group(), body = new T.Group(), grabs = [], moving = {};
  body.rotation.order = "YZX";
  group.add(body);
  const drawn = shop();
  o.draw(drawn, o, true, () => {});
  body.add(drawn.mesh(metal, "body"));
  const part = (name, at, size, tall) => {
    const b = shop(at);
    b.box("brass", [at[0] - 0.03, at[0] + 0.15], [at[1] - 0.03, at[1] + 0.03], [at[2] - tall, at[2]]);
    const mesh = (moving[name] = b.mesh(metal, name)), grab = new T.Mesh(new T.BoxGeometry(size, size, size), metal);
    body.add(mesh);
    grab.name = name;
    grab.visible = false;
    mesh.add(grab);
    grabs.push(grab);
  };
  const s = h - 0.4;
  part("handle", [s, 0.3, F + 1.05], 0.24, 0.05);
  part("reverse", [s, 0.55, F + 1.0], 0.2, 0.05);
  part("brake", [s, -0.4, F + 1.05], 0.26, 0.05);
  part("gong", [s - 0.2, 0.1, F + 0.08], 0.16, 0.06);
  part("sand", [s, -0.1, F + 0.6], 0.2, 0.3);
  part("breaker", [s - 0.2, 0.2, top - 0.05], 0.2, 0.1);
  part("lamps", [half + 0.05, 0.5, F + 1.5], 0.16, 0.08);
  part("pole", [-h + 0.25, 0.3, F + 1.2], 0.25, 0.3);
  part("manual", [half + 0.05, -0.5, F + 1.2], 0.24, 0.2);
  const v3 = (a, l, z) => new T.Vector3(a, z, -l);
  return {
    group, bodies: [body], hot, grabs, moving,
    cab: { floor: F - 0.06, back: -h + 0.1, front: h, half: o.wide / 2, eye: [h - 0.85, 0], step: half + 0.35, lean: [half + 0.1, h - 0.3] },
    places: { wire: v3(-3.4, 0, o.pole), gear: v3(0, 0, 0.4), cab: v3(s, 0, F + 1), gong: v3(s, 0, F - 0.1), headlamp: v3(h + 0.25, 0, F + 1.1) },
    detail: () => false,
    show({ ctl }) {
      moving.handle.rotation.y = ctl.handle * 0.3;
      moving.reverse.rotation.y = ctl.reverse * 0.7;
      moving.brake.rotation.y = -ctl.brake * 9;
    },
    dispose() { group.traverse((m) => m.geometry?.dispose()); metal.dispose(); hot.dispose(); },
  };
}

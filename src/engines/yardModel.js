import * as T from "three";
import { shop } from "../machinery/workshop.js";
// What moves in the yards of the lake railway: the turntables, the switches with
// their stands, the falling coal and the rope. bay.py bakes the tracks, the landing
// with its bin, and the hoist. All of it is a guess, in the manner of the time.
const LUMPS = 50; // in one stream of coal
const { PI, cos, sin, sqrt, min, max, floor, abs } = Math;
const both = [-1, 1], GAUGE = 0.457, STAND = 2; // metres from the line to the foot of a switch stand

// The pieces of a yard, for the tables and switches of any railway: see src/rails/railModel.js. half is half
// the gauge, and out how far from the line a stand is. A group that stands on the track and looks along it.
export function onTrack(line, u, name) {
  const group = new T.Group(), [x, y, z] = line.at(u);
  group.name = name;
  group.position.set(x, z, -y);
  group.rotation.y = line.heading(u, 1);
  return group;
}

// A round deck of planks on a pivot, turned by hand with two long poles.
export function deck(r, half = GAUGE) {
  const b = shop(), step = 0.24;
  b.along = "s";
  for (let i = 0; i * step < 2 * r - 0.02; i++) {
    const l0 = -r + i * step, l1 = min(r, l0 + step - 0.012), far = max(abs(l0), abs(l1)), long = sqrt(max(0, r * r - far * far));
    if (long < 0.15) continue;
    b.shade = 0.8 + 0.4 * ((i * 7) % 5) / 5;
    b.box("board", [-long, long], [l0, l1], [-0.17, -0.09]);
  }
  b.shade = 1;
  b.along = null;
  for (const side of both) {
    const l = side * half, long = sqrt(r * r - half * half - 0.06);
    b.box("iron", [-long, long], [l - 0.04, l + 0.04], [-0.09, 0], "worn");
    // The pole, in two iron straps, and a post to lean against.
    const from = [side * 1.9, side * 1.75, -0.02], to = [side * (r + 1.7), side * 2.5, 0.92];
    b.rod("oak", from, to, 0.075, 0.05, 8);
    b.rod("oak", [side * 2.9, side * 1.95, -0.09], [side * 2.9, side * 1.95, 0.3], 0.07, 0.07, 6);
  }
  // Iron bands round the edge.
  const n = 48;
  for (let i = 0; i < n; i++) {
    const [a, c] = [i, i + 1].map((k) => (k * 2 * PI) / n), p = (w, z) => [r * cos(w), r * sin(w), z];
    b.face("iron", p(a, -0.24), p(c, -0.24), p(c, -0.088), p(a, -0.088));
  }
  return b;
}
// The kerb of squared timber that the deck turns in.
export function kerb(r) {
  const b = shop(), n = 24;
  for (let i = 0; i < n; i++) {
    const [a, c] = [i, i + 0.96].map((k) => (k * 2 * PI) / n);
    const p = (w, out, z) => [(r + out) * cos(w), (r + out) * sin(w), z];
    b.shade = 0.8 + 0.3 * ((i * 5) % 7) / 7;
    b.face("oak", p(a, 0.04, -0.1), p(c, 0.04, -0.1), p(c, 0.3, -0.1), p(a, 0.3, -0.1));
    b.face("oak", p(a, 0.3, -0.1), p(c, 0.3, -0.1), p(c, 0.3, -0.7), p(a, 0.3, -0.7));
  }
  return b;
}

// The stand beside a switch: a frame, a lever, and a target on a rod with a lamp.
export function stand(side, out = STAND) {
  const b = shop(), l = side * out;
  b.box("oak", [-0.75, 0.75], [l - 0.13, l + 0.13], [-0.24, -0.06]);
  for (const k of both) b.rod("iron", [k * 0.24, l, -0.08], [k * 0.07, l, 0.82], 0.022, 0.018, 6);
  b.box("iron", [-0.1, 0.1], [l - 0.035, l + 0.035], [0.8, 0.84]);
  return b;
}
export function lever() {
  const b = shop();
  b.rod("worn", [0, 0, 0], [0, 0, 1.02], 0.018, 0.014, 7).ball("worn", [0, 0, 1.05], 0.035, 7);
  return b;
}
export function target() {
  const b = shop();
  b.rod("iron", [0, 0, -0.1], [0, 0, 1.95], 0.016, 0.016, 7);
  // A red disc across the rod for the siding, a white bar at right angles to it for the line.
  b.turned("red", [-0.012, 0, 1.55], [0.012, 0, 1.55], [[0, 0.2], [1, 0.2]], 20, 1);
  b.box("white", [-0.28, 0.28], [-0.012, 0.012], [1.16, 1.3]);
  b.turned("iron", [0, 0, 1.93], [0, 0, 2.18], [[0, 0.07], [0.7, 0.07], [1, 0.03]], 10, 1);
  for (const k of both) b.box("lit", [-0.03, 0.03], k > 0 ? [0.066, 0.074] : [-0.074, -0.066], [1.98, 2.08]);
  return b;
}
// The two points, tapered toward the tips, and the rod to the stand.
export function blades(way, side, half = GAUGE, out = STAND) {
  const b = shop();
  for (const k of both) {
    const l = k * (half - 0.075), near = l - k * 0.01, far = l + k * 0.03, end = way * 3.6;
    b.face("worn", [0, near, -0.005], [0, far, -0.005], [end, far, -0.005], [end, near - k * 0.03, -0.005]);
    b.face("iron", [0, near, -0.1], [0, near, -0.005], [end, near - k * 0.03, -0.005], [end, near - k * 0.03, -0.1]);
  }
  b.rod("iron", [way * 0.3, -side * half, -0.12], [way * 0.3, side * (out - 0.05), -0.12], 0.016, 0.016, 6);
  return b;
}

export function yardModel(yard, material) {
  const group = new T.Group(), main = yard.tracks[0];
  group.name = "Yards";
  const put = (parent, shape, name) => { const mesh = shape.mesh(material, name); parent.add(mesh); return mesh; };
  const tables = yard.tables.map((table) => {
    const at = onTrack(main, table.at, table.name);
    put(at, kerb(table.r), "Kerb");
    group.add(at);
    return { table, mesh: put(at, deck(table.r), "Table") };
  });
  const stands = yard.switches.map((sw) => {
    // On the side away from the siding, which lies on the left of the line.
    const at = onTrack(main, sw.at, sw.name), side = -1;
    put(at, stand(side), "Stand");
    const arm = put(at, lever(), "Lever"), sign = put(at, target(), "Target"), points = put(at, blades(sw.way, side), "Points");
    arm.position.set(0, 0.02, STAND);
    sign.position.set(0, 0, STAND + 0.16);
    group.add(at);
    return { sw, arm, sign, points, now: 0, at: [at.position.x + sin(at.rotation.y) * STAND, -at.position.z - cos(at.rotation.y) * STAND, at.position.y] };
  });
  // Lumps of coal in the air, from the gate of the bin or out of the doors of a car.
  const lumps = new T.InstancedMesh(new T.OctahedronGeometry(0.07), new T.MeshBasicMaterial({ color: 0x0b0b0d }), 7 * LUMPS), at = new T.Object3D();
  lumps.frustumCulled = lumps.visible = false;
  group.add(lumps);
  const rope = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0x1c1712 }));
  rope.geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(3 * 160), 3));
  rope.frustumCulled = rope.visible = false;
  group.add(rope);

  function pour(k, line, u, from, to, time) {
    const [x, y, z] = line.at(u), a = line.heading(u, 1);
    for (let i = 0; i < LUMPS; i++) {
      const t = (time * 1.7 + i * 0.618) % 1, s = 0.7 * sin(i * 12.9), side = 0.25 * sin(i * 7.7);
      const l = from[0] + (to[0] - from[0]) * t + side * t, h = from[1] + (to[1] - from[1]) * t * t;
      at.position.set(x + s * cos(a) - l * sin(a), z + h, -(y + s * sin(a) + l * cos(a)));
      at.rotation.set(i, time * 5 + i, 0);
      at.scale.setScalar(0.6 + 0.9 * (((i * 37) % 11) / 11));
      at.updateMatrix();
      lumps.setMatrixAt(k * LUMPS + i, at.matrix);
    }
    lumps.instanceMatrix.needsUpdate = true;
  }
  return {
    group, stands, tables,
    // Returns true while a lever or a target is still on its way.
    show(time, dt) {
      let moving = false;
      for (const { table, mesh } of tables) mesh.rotation.y = table.angle;
      for (const s of stands) {
        const gap = s.sw.set - s.now;
        if (gap) s.now = abs(gap) < 0.01 ? s.sw.set : s.now + gap * min(1, dt * 6);
        moving ||= !!gap;
        s.arm.rotation.z = (0.5 - s.now) * 1.7;
        s.sign.rotation.y = (1 - s.now) * (PI / 2);
        s.points.position.z = -(s.now - 0.5) * 0.07;
      }
      const { pours, rope: run, wharf } = yard, dumping = run?.open.find((q) => q.car.load > 0 && q.car.load < 1);
      // The bin stands on the right of the line, and the bunker below the track.
      pours.forEach((q, k) => pour(k, main, q.u, [-2.2, 3], q.car ? [-0.3, 1.5] : [-1, 0], time));
      if (dumping) pour(pours.length, wharf, dumping.w + run.d, [0, 0.5], [0, -5], time);
      lumps.count = LUMPS * (pours.length + +!!dumping);
      lumps.visible = lumps.count > 0;
      rope.visible = !!run;
      if (run) {
        // Out along the rollers between the rails, up to the first car.
        const { array } = rope.geometry.attributes.position, far = min(...run.cars.map((c) => c.w)) + run.d - yard.spec.cars.length / 2;
        const n = min(159, floor(far / 2.5) + 1);
        for (let i = 0; i <= n; i++) {
          const [x, y, z] = wharf.at((far * i) / n);
          array.set([x, z + (i === n ? 0.5 : 0.02), -y], 3 * i);
        }
        rope.geometry.attributes.position.needsUpdate = true;
        rope.geometry.setDrawRange(0, n + 1);
      }
      return moving;
    },
    // The switch whose stand is within reach of someone on foot.
    within: (x, y, reach) => stands.find((s) => Math.hypot(s.at[0] - x, s.at[1] - y) < reach)?.sw ?? null,
  };
}

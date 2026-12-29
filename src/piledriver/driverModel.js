import * as T from "three";
import { carMaterial } from "../engines/carModel.js";
import { dial, needle } from "../machinery/drawings.js";
import { engineMaterial, glowMaterial, plate, rect, shop } from "../machinery/workshop.js";
import { chance } from "../maths.js";
import { three } from "../mill/millParts.js";
import { DAMPER, FEED, fittings, GAUGE, GLASS, piping, shell, stack, VALVE as LIFTS, WHISTLE } from "./driverBoiler.js";
import { A, B, BIN, both, CR, CY, DR, HEAD, LIFT, PULL, S, UP, VALVE_AT } from "./driverDeck.js";
import { VALVE } from "./driverEngine.js";
import { coal, hut, tools, water as casks } from "./driverGear.js";
import { crankShaft, crosshead, cylinders, drum as loose, frame, lever, levers, mainShaft, ROD, rod, SLIDE, valveRod, valveStem } from "./driverHoist.js";
import { deck, hull, lines, skiff } from "./driverHull.js";
import { falls, leads, monkey, SLING, sling, trunk } from "./driverLeads.js";
import { APART, boom, CAP, each, hammer, pile, scow, stakes } from "./driverPlan.js";
import { bending } from "./pitching.js";
// The scow with all that stands on it, the piles that lie in the boom, hang alongside, stand in
// the leads and are driven, and the caps on the rows that are full. The parts are drawn in
// driverHull.js, driverLeads.js, driverBoiler.js, driverHoist.js and driverGear.js. Here they are
// put together, one with each call of grow(), and moved. The scow has its own frame, see
// driverPlan.js. The piles stand in the axes of the town.
const { atan2, cos, max, min, PI, sin } = Math;
const FINE = 70; // metres from which nails, bolts and small tools show
const spots = { stack: [UP.s, 0, 5.3], valve: LIFTS, whistle: WHISTLE, drum: [DR.s, 0, DR.z], head: HEAD, plug: [UP.s, -0.6, 0.5] };

// A rope of one metre, down from its upper end, that is made as long as it has to be.
const strand = (r = 0.019) => { const b = shop(); b.open = 8; b.rod("rope", [0, 0, 0], [0, 0, -1], r, r, 6, 0); return b; };
const drawn = (draw, open = 8, at) => { const b = shop(at); b.open = open; draw(b); return b; };

export function driverModel(scene) {
  const metal = carMaterial(), hot = engineMaterial({ ...metal.uniforms, lift: { value: 1 } });
  const group = new T.Group(), scowGroup = new T.Group(), fine = new T.Group(), ware = new T.Group(), grabs = [], parts = {};
  group.name = "Pile driver";
  group.visible = false;
  scowGroup.add(fine);
  group.add(scowGroup, ware);
  scene.add(group);
  const put = (b, to = scowGroup) => { const mesh = b.mesh(metal, "piledriver"); to.add(mesh); return mesh; };
  // A part whose drawing has two halves: what one sees from afar, and what only shows from nearby.
  function part(draw, open = 7) {
    const b = shop(), f = shop();
    b.open = f.open = open;
    draw(b, f);
    if (f.count) put(f, fine);
    return put(b);
  }
  // The box by which a hand finds a control. It belongs to the thing it moves with.
  function grab(name, node, at, size) {
    const box = new T.Mesh(new T.BoxGeometry(size[0], size[2], size[1]), metal);
    box.position.copy(three(at)).sub(node.position);
    box.visible = false;
    box.name = name;
    node.add(box);
    grabs.push(box);
  }
  // A group that turns about an axle, and what turns with it.
  const axle = ({ s, z }, to, ...shops) => { const node = new T.Group(); node.position.copy(three([s, 0, z])); if (to) node.position.sub(to.position); for (const b of shops) put(b, node).position.set(0, 0, 0); (to ?? scowGroup).add(node); return node; };
  const many = (geometry, count) => { const mesh = new T.InstancedMesh(geometry, metal, count); mesh.name = "piledriver"; mesh.frustumCulled = false; ware.add(mesh); return mesh; };

  let crank, shaft, drum, rods, slides, ram, line, lift, dogs, friction, throttle, swing, hand, water, fire;
  let standing, float, inLeads, slung, hook, band, slings, frameLogs, flag, caps;
  const jobs = [
    () => part(hull), () => part(deck), () => part(lines), () => part(leads, 8), () => part(falls, 8), () => part(shell), () => { part(stack, 8); part(skiff, 8); },
    () => part(fittings), () => part(piping), () => part(frame), () => part(cylinders), () => part(levers), () => { part(coal); part(casks); }, () => part(hut, 6), () => part(tools),
    // Shafts. The drum turns with the hammer line, the rest with the engine.
    () => { crank = axle(CR, null, crankShaft()); shaft = axle(DR, null, mainShaft()); },
    () => {
      drum = axle(DR, shaft, loose());
      const turn = (l, z, arm, ahead, long, a, c) => ({ l, z, arm, ahead: ahead + (l > 0 ? 0 : PI / 2), long, mesh: put(a), head: put(c) });
      rods = both.map((l) => turn(l * CY.l, CR.z, CR.arm, 0, ROD, rod(), crosshead()));
      slides = both.map((l) => turn(l * SLIDE.l, CR.z, SLIDE.arm, SLIDE.phase, SLIDE.long, valveRod(), valveStem()));
    },
    // The hammer, its line, the line of the piles, the pins of the dogs, and the levers.
    () => {
      ram = put(monkey());
      line = put(strand());
      lift = put(strand(0.016));
      dogs = both.map((l) => ({ l, mesh: put(drawn((b) => { const z = hammer.dogs - 0.05; b.turned("worn", [S, l * 0.62, z], [S, l * 0.2, z], [[0, 0.028], [0.85, 0.028], [1, 0.016]], 10, 1).block("worn", [S - 0.05, S + 0.05], [l * 0.6, l * 0.64], [z - 0.07, z + 0.07], 0.006).ring("rust", [S, l * 0.66, z], [0, 0, 1], 0.03, 0.007, 12, 5); }, 8, [S, l * 0.4, hammer.dogs - 0.05])) }));
      friction = put(lever(PULL, 1.05));
      throttle = put(lever(VALVE_AT, 0.35, "worn", true));
      swing = put(drawn((b) => { const { s, z, pull: [ps, pl, pz] } = DAMPER; b.rod("iron", [s, -0.12, z], [s, -0.3, z], 0.012, 0.012, 7).rod("iron", [s, -0.3, z], [ps + 0.01, -0.3, z], 0.012, 0.012, 7).rod("iron", [ps, -0.3, z], [ps, pl, pz], 0.005, 0.005, 5).ring("iron", [ps, pl, pz - 0.05], [0, 1, 0], 0.045, 0.007, 16, 6); }, 8, [DAMPER.s, -0.2, DAMPER.z]));
      // The gauge with its needle, the water in the glass, and the glow of the fire.
      const [ds, dl, dz] = GAUGE;
      hand = put(drawn((b) => b.cut("black", "l", [dl - 0.004, dl - 0.006], rect(ds - 0.004, ds + 0.004, dz - 0.03, dz + 0.088)), 7, [ds, dl - 0.004, dz]));
      water = put(drawn((b) => b.rod("water", GLASS, [GLASS[0], GLASS[1], GLASS[2] + 0.36], 0.0125, 0.0125, 8), 8, GLASS));
      fire = new T.Mesh(new T.PlaneGeometry(0.34, 0.12), glowMaterial([1, 0.32, 0.07], 1.4));
      fire.position.copy(three([UP.s, -UP.r - 0.105, 0.28]));
      scowGroup.add(plate(engineMaterial(metal.uniforms, dial(VALVE)), GAUGE, [1, 0, 0], [0, 0, 1], 0.24, 0.24), fire);
      const middle = ([a, c]) => (a + c) / 2, wide = ([a, c]) => c - a, still = scowGroup;
      for (const g of [["coal", still, [middle(BIN.s), middle(BIN.l), 0.5], [wide(BIN.s) - 0.09, wide(BIN.l) - 0.07, 1]], ["damper", swing, DAMPER.pull, [0.14, 0.12, 0.4]], ["feed", still, [...FEED, 0.55], [0.3, 0.34, 1]],
        ["whistle", still, [WHISTLE[0], WHISTLE[1], UP.top + 0.35], [0.2, 0.2, 0.5]], ["gauge", still, [ds, -UP.r - 0.03, dz], [0.28, 0.1, 0.28]], ["glass", still, [GLASS[0], GLASS[1], GLASS[2] + 0.18], [0.1, 0.12, 0.46]],
        ["throttle", throttle, [VALVE_AT[0], VALVE_AT[1], VALVE_AT[2] + 0.3], [0.2, 0.16, 0.7]], ["friction", friction, [PULL[0], PULL[1], PULL[2] + 0.6], [0.2, 0.16, 1.2]]]) grab(...g);
    },
    // Piles. Those one stands beside are drawn with more care than those that lie far off.
    () => {
      const plain = trunk().mesh(metal, "piledriver").geometry, near = trunk(true).mesh(metal, "piledriver").geometry;
      const one = (to) => { const mesh = new T.Mesh(near, metal); mesh.name = "piledriver"; to.add(mesh); return mesh; };
      standing = parts.standing = many(plain, stakes.length);
      float = many(plain, 14);
      inLeads = one(ware);
      hook = put(sling(), ware);
      slung = [0, 1, 2, 3].map((i) => {
        const mesh = one(scowGroup);
        // Butt to the bow, half under water.
        mesh.position.copy(three([A + 0.25 - 0.3 * chance(i, 2), -B - 0.24 - 0.37 * i, -scow.high - 0.02]));
        mesh.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), new T.Vector3(-1, -0.004, 0));
        return mesh;
      });
    },
    () => {
      band = put(drawn((b) => b.turned("worn", [0, 0, -0.1], [0, 0, 0.025], [[0, pile.butt + 0.006], [0, pile.butt + 0.026], [1, pile.butt + 0.026], [1, pile.butt + 0.004]], 28)), ware);
      // Slings that hold the piles alongside.
      slings = put(drawn((b) => { for (const s of [-4.4, 4.2]) b.pipe("rope", [[s, -B + 0.2, 0.16], [s, -B - 0.12, 0.1], [s, -B - 0.25, -0.55], [s, -B - 1.2, -0.98], [s, -B - 1.55, -0.6]], 0.016, { bend: 0.1 }); }, 7));
      // The boom: four logs, chained at the corners.
      frameLogs = put(drawn((b) => {
        const [x0, x1] = boom.x, [y0, y1] = boom.y;
        b.rod("bark", [x0 - 0.6, y0, 0], [x1 + 0.4, y0, 0], 0.24, 0.17, 12).rod("bark", [x0 - 0.3, y1, 0], [x1 + 0.7, y1, 0], 0.18, 0.23, 12);
        b.rod("bark", [x0, y0 - 0.5, 0.02], [x0, y1 + 0.6, 0.02], 0.2, 0.16, 12).rod("bark", [x1, y0 - 0.6, 0.02], [x1, y1 + 0.4, 0.02], 0.17, 0.2, 12);
        for (const x of [x0, x1]) for (const y of [y0, y1]) for (const k of both) b.ring("rust", [x + 0.12 * k, y + 0.1, 0.06], [1, k * 0.8, 0], 0.27, 0.018, 20, 5);
      }), ware);
      // The stake with its flag, for the next pile.
      flag = put((() => { const b = shop(); b.open = 8; b.rod("fir", [0, 0, -8], [0, 0, 1.9], 0.035, 0.025, 7); b.shade = 1.5; b.face("red", [0, 0.02, 1.86], [-0.52, 0.06, 1.8], [-0.5, 0.02, 1.5], [0, 0.02, 1.46]); return b; })(), ware);
      // A twelve inch cap on every row that is full, notched to the piles and bolted.
      caps = many((() => {
        const b = shop(), wide = APART * (each - 1) + 1.2;
        b.open = 8;
        b.block("fir", [-wide + 0.6, 0.6], [-0.155, 0.155], [0, 0.31], 0.01);
        for (let i = 0; i < each; i++) b.rod("rust", [-APART * i, 0, 0.3], [-APART * i, 0, 0.33], 0.035, 0.03, 8);
        return b.mesh(metal).geometry;
      })(), stakes.length / each);
    },
  ];

  const down = new T.Vector3(0, -1, 0), to = new T.Vector3(), turn = new T.Quaternion(), one = new T.Vector3(1, 1, 1), matrix = new T.Matrix4(), way = new T.Vector3();
  // A strand from one point to another, both in the frame of the scow.
  function rope(mesh, a, c) {
    way.copy(c).sub(a);
    const long = way.length();
    mesh.position.copy(a);
    mesh.quaternion.setFromUnitVectors(down, way.divideScalar(long || 1));
    mesh.scale.set(1, long, 1);
  }
  const headOf = three(HEAD), liftFrom = three(LIFT), caught = three(SLING), hung = three([S - 0.1, -0.86, 2.2]), eye = new T.Vector3(), foot = new T.Vector3();
  let told = "";
  return {
    group, scow: scowGroup, grabs, hot,
    parts,
    // Draws the next part. When there is none left the model is whole.
    grow: () => { jobs.shift()?.(); return jobs.length > 0; },
    get ready() { return !jobs.length; },
    spot: (name, out) => out.copy(three(spots[name])).applyMatrix4(scowGroup.matrixWorld),
    // The heads of the driven piles, so many of them, where the sea stands, and the stake with the flag.
    stand(count, heads, sea, next) {
      const key = `${count} ${heads.slice(0, count).map((z) => z.toFixed(2)).join()}`;
      if (key !== told) {
        told = key;
        for (let i = 0; i < count; i++) {
          const { x, y, bent } = stakes[i], full = count >= (bent + 1) * each;
          standing.setMatrixAt(i, matrix.compose(to.set(x + 0.07 * (chance(i, 4) - 0.5), full ? CAP : heads[i], -y + 0.07 * (chance(i, 6) - 0.5)), turn.setFromAxisAngle(way.set(0, 1, 0), 6.28 * chance(i, 8)), one));
        }
        standing.count = count;
        standing.instanceMatrix.needsUpdate = true;
        const rows = Math.floor(count / each);
        for (let k = 0; k < rows; k++) caps.setMatrixAt(k, matrix.makeTranslation(stakes[k * each].x, CAP, -stakes[k * each].y));
        caps.count = rows;
        caps.instanceMatrix.needsUpdate = true;
      }
      frameLogs.position.y = sea;
      flag.visible = !!next;
      if (next) flag.position.set(next.x, sea, -next.y);
    },
    // What still lies in the boom. Every one rides a little for itself.
    raft(count, sea, clock) {
      float.count = min(count, 14);
      for (let i = 0; i < float.count; i++) {
        const y = boom.y[1] - 0.55 - 0.6 * i, x = boom.x[1] - 0.8 - chance(i, 12), flip = i % 2;
        to.set(flip ? x - pile.long - 0.2 : x, sea - 0.03 + 0.02 * sin(clock * 0.9 + i * 1.7), -y);
        way.set(flip ? 1 : -1, 0.004, 0.012 * (chance(i, 5) - 0.5)).normalize();
        float.setMatrixAt(i, matrix.compose(to, turn.setFromUnitVectors(down, way), one));
      }
      float.instanceMatrix.needsUpdate = true;
    },
    // Everything on the scow as the works have it.
    show(d, clock, far = 0) {
      fine.visible = far < FINE;
      const { hammer: h, engine: e, boiler, ctl, pile: q } = d, calm = 0.004;
      scowGroup.position.set(d.x, d.deck + 0.012 * sin(clock * 0.8), -d.y);
      scowGroup.rotation.set(calm * sin(clock * 0.61 + 1), calm * 0.5 * sin(clock * 0.23), calm * 0.6 * sin(clock * 0.47));
      scowGroup.updateMatrixWorld(true);
      ram.position.y = h.z;
      rope(line, headOf, foot.set(S, h.z + hammer.long + 0.15, 0));
      // The drum follows the hammer, the wheels follow the engine.
      crank.rotation.z = -e.theta;
      shaft.rotation.z = e.theta / 5;
      drum.rotation.z = -h.z / DR.r - shaft.rotation.z;
      for (const { mesh, head, l, z, arm, ahead, long } of [...rods, ...slides]) {
        const w = e.theta - ahead, cs = arm * cos(w), cz = -arm * sin(w), s = cs - Math.sqrt(long * long - cz * cz);
        mesh.position.copy(three([CR.s + cs, l, z + cz]));
        mesh.rotation.z = atan2(cz, cs - s);
        head.position.copy(three([CR.s + s, l, z]));
      }
      friction.rotation.z = ctl.friction ? 0.42 : -0.12;
      throttle.rotation.z = 0.5 - ctl.throttle;
      swing.rotation.z = ctl.damper ? 0 : 0.5;
      hand.rotation.z = -needle(boiler.pressure);
      water.scale.y = max(0.01, min(1, boiler.water));
      fire.material.uniforms.power.value = 0.2 + 1.7 * boiler.fire.glow * min(1, boiler.fire.fuel * 2);
      fire.material.uniforms.time.value = clock;
      for (const { mesh, l } of dogs) mesh.position.z = -(l * 0.4 + (ctl.dogs ? 0 : l * 0.22));
      slung.forEach((mesh, i) => { mesh.visible = i < d.slung; });
      slings.visible = d.slung > 0;

      // The pile that goes up, or stands.
      inLeads.visible = !!q;
      band.visible = !!q?.ring;
      if (q?.stands) {
        inLeads.position.set(q.x, d.ground + pile.long - q.d, -q.y);
        inLeads.quaternion.identity();
      } else if (q) {
        const { head, along } = bending(q.up, d.water - scowGroup.position.y);
        inLeads.position.copy(three(head)).applyMatrix4(scowGroup.matrixWorld);
        inLeads.quaternion.setFromUnitVectors(down, three(along).normalize());
      }
      band.position.copy(inLeads.position);
      // The line ends in a chain about its butt. Without a pile that hangs beside the leads.
      hook.visible = lift.visible = !q?.stands || !q.blows && !q.passed;
      hook.quaternion.copy(q ? inLeads.quaternion : scowGroup.quaternion);
      if (q) hook.position.copy(inLeads.position); else hook.position.copy(hung).applyMatrix4(scowGroup.matrixWorld);
      rope(lift, liftFrom, scowGroup.worldToLocal(foot.copy(caught).applyQuaternion(hook.quaternion).add(hook.position)));
      group.updateMatrixWorld(true);
    },
    eye: ([s, l], tall) => eye.set(s, tall, -l).applyMatrix4(scowGroup.matrixWorld),
  };
}

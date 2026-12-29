import * as T from "three";
import { carMaterial } from "../engines/carModel.js";
import { dial, needle } from "../machinery/drawings.js";
import { engineMaterial, glowMaterial, plate, rect, shop } from "../machinery/workshop.js";
import { chance, clamp } from "../maths.js";
import { three } from "../mill/millParts.js";
import { COCK, DAMPER, DOOR, FEED, fireDoor, fittings, GAUGE, GLASS, laid, MATCHES, matches, piping, PULL as CORD_END, pumpWheel, shell, stack, valveWheel, VALVE as LIFTS, WHISTLE, whistlePull } from "./driverBoiler.js";
import { A, B, BELL, BENCH, BIN, bitts, bittsOf, both, CAN, CLOCK, COCKS, CORD, CR, CY, DR, HEAD, HEAPS, HORN, HUT, LIFT, MAIN, PULL, RINGS, S, standBy, UP, VALVE_AT, WOOD } from "./driverDeck.js";
import { VALVE } from "./driverEngine.js";
import { bell, bellPost, bookOn, canOnShelf, carried, clockCase, clockDial, clockHand, cockRods, FLAME, lineEnd, ringPile, shovelIn, tally, tallyBoard, toggle, woodPile } from "./driverFixtures.js";
import { coal, hut, tools, water as barrels } from "./driverGear.js";
import { crankShaft, crosshead, cylinders, drum as loose, frame, lever, levers, mainShaft, ROD, rod, SLIDE, valveRod, valveStem } from "./driverHoist.js";
import { bittShape, buoy, deck, hull, lines, skiff, tail, turns } from "./driverHull.js";
import { falls, leads, monkey, SLING, sling, trunk } from "./driverLeads.js";
import { tug } from "./driverControls.js";
import { leading, LINES } from "./mooring.js";
import { boom, CAP, each, hammer, pile, scow, SPAN, stakes } from "./driverPlan.js";
import { bending } from "./pitching.js";
// The scow with all that stands on it, the piles that lie in the boom, hang alongside, stand in
// the leads and are driven, and the caps on the bents that are full.
// The four lines go from the corners to their casks. The parts are drawn in
// driverHull.js, driverLeads.js, driverBoiler.js, driverHoist.js and driverGear.js. Here they are
// put together, one with each call of grow(), and moved. The scow has its own frame, see
// driverPlan.js. The piles stand in the axes of the town.
const { atan2, cos, max, min, PI, sin } = Math;
const FINE = 70; // metres from which nails, bolts and small tools show
const SKIFF = [-9.1, 1.3, -0.25]; // where one gets into it
const spots = { stack: [UP.s, 0, 5.3], valve: LIFTS, whistle: WHISTLE, drum: [DR.s, 0, DR.z], head: HEAD, plug: [UP.s, -0.6, 0.5],
  cock0: [CY.s[0] + 0.03, CY.l, 0.36], cock1: [CY.s[1] - 0.03, CY.l, 0.36], cock2: [CY.s[0] + 0.03, -CY.l, 0.36], cock3: [CY.s[1] - 0.03, -CY.l, 0.36] };

// A rope of one metre, down from its upper end, that is made as long as it has to be.
const strand = (r = 0.019) => { const b = shop(); b.open = 8; b.rod("rope", [0, 0, 0], [0, 0, -1], r, r, 6, 0); return b; };
const drawn = (draw, open = 8, at) => { const b = shop(at); b.open = open; draw(b); return b; };

const BITS = 14, HEAVY = 4; // pieces of a line that hangs, and newtons that a metre of it weighs
const SEEN = 0.05; // how much thicker a line is drawn for every metre, so that one sees it from afar

export function driverModel(scene) {
  const metal = carMaterial(), hot = engineMaterial({ ...metal.uniforms, lift: { value: 1 } });
  const group = new T.Group(), scowGroup = new T.Group(), fine = new T.Group(), ware = new T.Group(), hold = new T.Group(), grabs = [], blocks = [], parts = {};
  group.name = "Pile driver";
  group.visible = false;
  scowGroup.add(fine);
  group.add(scowGroup, ware, hold);
  hold.rotation.order = "YZX";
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
  // The box by which a hand finds a thing. It belongs to what it moves with. skin is what lights up
  // under the hand, and nothing where the thing is only read. shape is what the guide draws its line
  // round, if that is something else.
  function grab(name, node, at, size, skin = node.isMesh ? node : null, shape = skin) {
    const own = skin?.material;
    const box = new T.Mesh(new T.BoxGeometry(size[0], size[2], size[1]), metal);
    box.position.copy(three(at)).sub(node.position);
    box.visible = false;
    box.name = name;
    // Metal lights up by another material, and a drawing by itself.
    box.userData = { shape: shape ?? box, light: skin && (own === metal ? (on) => { skin.material = on ? hot : own; } : (on) => { own.uniforms.lift.value = on ? 1.5 : 0; }) };
    node.add(box);
    grabs.push(box);
  }
  // A shape that is never drawn itself.
  const ghost = (geometry, at, to = scowGroup) => { const mesh = new T.Mesh(geometry, metal); mesh.visible = false; mesh.position.copy(three(at)); to.add(mesh); return mesh; };
  // What hides the things behind it from the hand.
  const block = (at, size) => blocks.push(ghost(new T.BoxGeometry(size[0], size[2], size[1]), at));
  // A group that turns about an axle, and what turns with it.
  const axle = ({ s, z }, to, ...shops) => { const node = new T.Group(); node.position.copy(three([s, 0, z])); if (to) node.position.sub(to.position); for (const b of shops) put(b, node).position.set(0, 0, 0); (to ?? scowGroup).add(node); return node; };
  const many = (geometry, count) => { const mesh = new T.InstancedMesh(geometry, metal, count); mesh.name = "piledriver"; mesh.frustumCulled = false; ware.add(mesh); return mesh; };

  let crank, shaft, drum, rods, slides, ram, line, lift, dogs, friction, throttle, swing, hand, water, fire;
  let standing, float, first, inLeads, slung, hook, band, banded, butt, slings, frameLogs, flag, caps;
  let clock = [], door, wood, hearth, wheel, cock, main, cocks, cord, lit = null, ringer, own, warps, casks, loops, board, flame;
  const homes = {}, hands = {}; // what is gone from its place while one has it, and how things look in a hand
  const ease = (node, axis, to) => { node.rotation[axis] += (to - node.rotation[axis]) * 0.3; };
  const jobs = [
    () => part(hull), () => part(deck), () => part(lines), () => part(leads, 8), () => part(falls, 8), () => part(shell), () => { part(stack, 8); const boat = put(drawn((b) => skiff(b, b), 8)); grab("skiff", boat, SKIFF, [2, 1.3, 0.8]); },
    () => part(fittings), () => part(piping), () => part(frame), () => part(cylinders), () => part((b, f) => { levers(b, f); cockRods(b); bellPost(b); }), () => { part(coal); part(barrels); }, () => part(hut, 6), () => part(tools),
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
      homes.coal = put(shovelIn());
      const face = ghost(new T.CylinderGeometry(0.135, 0.135, 0.09, 32).rotateX(PI / 2), [ds, dl + 0.04, dz]);
      for (const g of [["coal", homes.coal, [middle(BIN.s), middle(BIN.l), 0.5], [wide(BIN.s) - 0.09, wide(BIN.l) - 0.07, 1]], ["damper", swing, DAMPER.pull, [0.16, 0.14, 0.4]], ["gauge", still, [ds, -UP.r - 0.03, dz], [0.28, 0.1, 0.28], null, face], ["glass", still, [GLASS[0], GLASS[1], GLASS[2] + 0.18], [0.1, 0.12, 0.46]],
        ["throttle", throttle, [VALVE_AT[0], VALVE_AT[1], VALVE_AT[2] + 0.3], [0.2, 0.16, 0.7]], ["friction", friction, [PULL[0], PULL[1], PULL[2] + 0.6], [0.2, 0.16, 1.2]]]) grab(...g);
    },
    // What else a hand finds at the boiler.
    () => {
      door = put(fireDoor());
      hearth = new T.Mesh(new T.PlaneGeometry(0.38, 0.31), glowMaterial([1, 0.32, 0.07], 0));
      hearth.position.copy(three([UP.s, -UP.r - 0.0925, 0.8]));
      scowGroup.add(hearth);
      wood = put(laid());
      wheel = put(pumpWheel());
      cock = put(valveWheel(COCK, [0, 0, 1], 0.06));
      main = put(valveWheel(MAIN, [0, -1, 0], 0.115));
      const pull = put(whistlePull(), fine);
      const { s: [w0, w1], l: [k0, k1] } = WOOD;
      grab("door", scowGroup, [UP.s, DOOR[1] - 0.02, 0.8], [0.52, 0.16, 0.44], door);
      grab("wheel", wheel, [FEED[0], FEED[1] - 0.2, 0.56], [0.42, 0.24, 0.42]);
      grab("feed", cock, COCK, [0.2, 0.2, 0.16]);
      grab("main", main, MAIN, [0.28, 0.14, 0.28]);
      grab("whistle", pull, [CORD_END[0], CORD_END[1], 1.46], [0.12, 0.12, 0.24]);
      grab("wood", put(woodPile()), [(w0 + w1) / 2, (k0 + k1) / 2, 0.22], [w1 - w0, k1 - k0, 0.5]);
      grab("match", put(matches(), fine), [MATCHES[0], MATCHES[1], MATCHES[2] + 0.04], [0.17, 0.13, 0.15]);
      block([UP.s, 0, 1.5], [0.72, 0.8, 2.6]);
    },
    // At the engine.
    () => {
      cocks = put(lever(COCKS, 0.42));
      cord = put(toggle());
      homes.oil = put(canOnShelf(), fine);
      const l = put(lineEnd());
      grab("cocks", cocks, [COCKS[0], COCKS[1], COCKS[2] + 0.42], [0.16, 0.14, 0.5]);
      grab("dogs", cord, [CORD[0], CORD[1], CORD[2] + 0.05], [0.18, 0.2, 0.36]);
      grab("oil", homes.oil, [CAN[0], CAN[1], CAN[2] + 0.12], [0.3, 0.26, 0.32]);
      grab("pitch", l, [DR.s - 0.08, -0.92, 0.62], [0.5, 0.5, 0.5]);
      // Where oil goes: into the cylinder, on the slide of the crosshead, and into the bearing of the shaft.
      const cups = [[(CY.s[0] + CY.s[1]) / 2, CY.l, CR.z + 0.2], [CR.s - 0.6, CY.l, CR.z + 0.12], [DR.s, 0.42, DR.z + 0.14]];
      cups.forEach((at, i) => grab(`cup${i}`, put(drawn((b) => b.turned("brass", at, [at[0], at[1], at[2] + 0.06], [[0, 0.02], [0.3, 0.036], [0.9, 0.038], [1, 0.026]], 14, 1), 7, at), fine), [at[0], at[1], at[2] + 0.03], [0.14, 0.14, 0.18]));
      block([-0.6, 0, 0.35], [3.3, 0.7, 0.7]);
    },
    // For the lines, the piles, and in the shelter.
    () => {
      loops = {};
      for (const id of LINES) {
        const one = bittsOf(id), [x, l] = one.at, [u, v] = HEAPS[id];
        loops[id] = put(turns(one));
        // With what one points at the line lights up, and one sees which it is.
        const grabbed = (name, ...where) => { grab(name, scowGroup, ...where); const { userData } = grabs.at(-1), { light } = userData; userData.light = (on) => { light(on); lit = on ? id : null; }; };
        grabbed(id, [x, l, 0.4], [1.05, 0.5, 0.85], loops[id], ghost(bittShape(one).mesh(metal).geometry, [0, 0, 0]));
        const heap = put(tail(one, HEAPS[id]));
        grabbed(tug(id), [u, v, 0.14], [0.62, 0.62, 0.34], heap);
      }
      grab("fast", ringer = put(bell(), fine), [BELL[0] - 0.2, BELL[1], BELL[2] - 0.2], [0.36, 0.36, 0.62]);
      own = put(strand(0.017));
      grab("ring", put(ringPile(), fine), [...RINGS, 0.2], [0.5, 0.45, 0.45]);
      grab("ladder", scowGroup, [S - 0.62, 0, 1.6], [0.2, 0.9, 1.9]);
      grab("book", put(bookOn("green", 1.35), fine), [BENCH[0], 1.35, BENCH[1] + 0.05], [0.28, 0.34, 0.2]);
      grab("account", put(bookOn("claret", 0.86), fine), [BENCH[0], 0.86, BENCH[1] + 0.05], [0.28, 0.34, 0.2]);
      put(tallyBoard(), fine);
      grab("clock", put(clockCase(), fine), CLOCK, [0.36, 0.18, 0.36]);
      fine.add(clockDial(metal));
      clock = [[0.075, 0.006, 0.066], [0.115, 0.004, 0.069]].map((one) => put(clockHand(...one), fine));
      board = tally(metal);
      fine.add(board.head);
      for (const [id, { on, off, at }] of Object.entries(board.tags)) { fine.add(on, off); grab("tag-" + id, scowGroup, at, [board.wide, 0.08, 0.36], on); }
      for (const l of HUT.l) block([(HUT.s[0] + HUT.s[1]) / 2, l, 1], [HUT.s[1] - HUT.s[0], 0.04, 2]);
    },
    // The lines from the corners on, and the casks where they end.
    () => {
      const one = strand(0.016).mesh(metal, "piledriver").geometry;
      warps = Object.fromEntries(LINES.map((id) => [id, many(one, BITS + 6)]));
      casks = Object.fromEntries(LINES.map((id) => [id, put(buoy(id[0] === "p" ? "red" : "green", id[1] === "q"), ware)]));
    },
    // In a hand.
    () => {
      for (const [id, draw] of Object.entries(carried)) { hands[id] = put(draw(), hold); hands[id].visible = false; }
      flame = new T.Mesh(new T.LatheGeometry([[0.001, -0.014], [0.006, -0.009], [0.0075, 0], [0.004, 0.014], [0.0005, 0.03]].map(([x, y]) => new T.Vector2(x, y)), 10), glowMaterial([1, 0.62, 0.2], 1.7));
      flame.position.copy(three(FLAME));
      hands.match.add(flame);
    },
    // Piles. Those one stands beside are drawn with more care than those that lie far off.
    () => {
      const plain = trunk().mesh(metal, "piledriver").geometry, near = trunk(true).mesh(metal, "piledriver").geometry;
      const one = (to) => { const mesh = new T.Mesh(near, metal); mesh.name = "piledriver"; to.add(mesh); return mesh; };
      standing = parts.standing = many(plain, stakes.length);
      float = many(plain, 14);
      // The one nearest to the scow is a thing by itself, for whoever hooks it.
      first = one(ware);
      grab("take", first, [0, 0, -pile.long / 2], [0.5, 0.5, pile.long - 1]);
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
      const iron = () => drawn((b) => b.turned("worn", [0, 0, -0.1], [0, 0, 0.025], [[0, pile.butt + 0.006], [0, pile.butt + 0.026], [1, pile.butt + 0.026], [1, pile.butt + 0.004]], 28));
      band = put(iron(), ware);
      // The butt of the pile that comes up next, and the ring on it.
      butt = new T.Group();
      scowGroup.add(butt);
      banded = put(iron(), butt);
      grab("butt", butt, [0, 0, -0.35], [0.5, 0.5, 0.9], null, banded);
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
      // A twelve inch cap on every bent that is full, notched to the piles and bolted.
      caps = many((() => {
        const b = shop(), wide = SPAN * (each - 1) + 1.2;
        b.open = 8;
        b.block("fir", [-0.155, 0.155], [-wide + 0.6, 0.6], [0, 0.31], 0.01);
        for (let i = 0; i < each; i++) b.rod("rust", [0, -SPAN * i, 0.3], [0, -SPAN * i, 0.33], 0.035, 0.03, 8);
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
  // A line in the town: from its horns round the hull, if it has to, and on to its cask. What hangs in it
  // comes from how hard it is pulled, or from how much of it is out for nothing.
  const looks = new T.Vector3(), from = new T.Vector3(), next = new T.Vector3(), sags = {};
  function warp(id, d, clock) {
    const mesh = warps[id], cask = casks[id], q = d.moor.lines[id], { path } = leading(id, d, q.to), [e, n] = q.to, last = path.length - 2;
    const far = Math.hypot(path[last + 1][0] - path[last][0], path[last + 1][1] - path[last][1]), sag = min(5, max((HEAVY * far * far) / (8 * max(300, q.pull)), Math.sqrt(0.375 * far * max(0, q.out - q.long))));
    sags[id] = sags[id] === undefined ? sag : sags[id] + (sag - sags[id]) * 0.12;
    cask.position.set(e, d.water + 0.03 * sin(clock * 1.1 + e), -n);
    // It leans to where it is pulled.
    const lean = min(0.5, q.pull / 24000), w = Math.hypot(d.x - e, d.y - n) || 1;
    cask.quaternion.setFromUnitVectors(down, way.set((-lean * (d.x - e)) / w, -1, (lean * (d.y - n)) / w).normalize());
    cask.updateMatrixWorld(true);
    const end = to.set(0, 0.5, 0).applyMatrix4(cask.matrixWorld).clone();
    let count = 0;
    const bit = (a, c) => {
      way.copy(c).sub(a);
      const long = way.length(), thick = clamp(c.distanceTo(looks) * SEEN, 1, 5);
      mesh.setMatrixAt(count++, matrix.compose(a, turn.setFromUnitVectors(down, way.divideScalar(long || 1)), one.set(thick, long, thick)));
    };
    from.set(path[0][0], HORN, -path[0][1]).applyMatrix4(scowGroup.matrixWorld);
    for (let i = 1; i <= last; i++) { bit(from, next.set(path[i][0], 0.1, -path[i][1]).applyMatrix4(scowGroup.matrixWorld)); from.copy(next); }
    const start = from.clone();
    for (let i = 1; i <= BITS; i++) {
      const u = i / BITS;
      next.copy(start).lerp(end, u);
      next.y = max(d.water - 1.5, next.y - 4 * sags[id] * u * (1 - u));
      bit(from, next);
      from.copy(next);
    }
    one.set(1, 1, 1);
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.material = lit === id ? hot : metal;
  }
  const headOf = three(HEAD), liftFrom = three(LIFT), caught = three(SLING), hung = three([S - 0.1, -0.86, 2.2]), eye = new T.Vector3(), foot = new T.Vector3();
  let told = "", belled = null, struck = -9; // whether she was fast when one last saw her, and when the bell was struck
  return {
    group, scow: scowGroup, grabs, blocks,
    parts,
    // The nearest point of a thing from an eye in the town, in there by a share, or null. Some are long.
    nearest(name, eye, share = 1) {
      let best = null, least = Infinity;
      for (const g of grabs) if (g.name === name) {
        const { width: w, height: h, depth: d } = g.geometry.parameters, p = g.worldToLocal(eye.clone()), half = way.set(w, h, d).multiplyScalar(share / 2);
        p.clamp(half.clone().negate(), half);
        const at = g.localToWorld(p), far = at.distanceTo(eye);
        if (far < least) { least = far; best = at; }
      }
      return best;
    },
    // What the guide draws its line round.
    shape(name, from) {
      let best = null, least = Infinity;
      for (const g of grabs) if (g.name === name) {
        const p = scowGroup.worldToLocal(g.getWorldPosition(new T.Vector3())), d = Math.hypot(p.x - from[0], -p.z - from[1]);
        if (d < least) { least = d; best = g.userData.shape; }
      }
      return best;
    },
    // What somebody has in the hands, before an eye that looks this way.
    carry(what, eye, yaw, pitch) {
      for (const id in homes) homes[id].visible = id !== what;
      for (const id in hands) hands[id].visible = id === what;
      if (!what) return;
      hold.position.copy(eye);
      hold.rotation.set(0, yaw, pitch);
      hold.updateMatrixWorld(true);
    },
    // Draws the next part. When there is none left the model is whole.
    grow: () => { jobs.shift()?.(); return jobs.length > 0; },
    get ready() { return !jobs.length; },
    spot: (name, out) => out.copy(three(spots[name])).applyMatrix4(scowGroup.matrixWorld),
    // The heads of the driven piles, so many of them, and where they stand, the sea, and the stake with the flag.
    stand(count, heads, sea, next, stood) {
      const key = `${count} ${heads.slice(0, count).map((z) => z.toFixed(2)).join()}`;
      if (key !== told) {
        told = key;
        for (let i = 0; i < count; i++) {
          const { bent } = stakes[i], [x, y] = stood[i], full = count >= (bent + 1) * each;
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
      const n = min(count, 14);
      float.count = max(0, n - 1);
      first.visible = n > 0;
      for (let i = 0; i < n; i++) {
        const y = boom.y[1] - 0.55 - 0.6 * i, x = boom.x[1] - 0.8 - chance(i, 12), flip = i % 2;
        to.set(flip ? x - pile.long - 0.2 : x, sea - 0.03 + 0.02 * sin(clock * 0.9 + i * 1.7), -y);
        way.set(flip ? 1 : -1, 0.004, 0.012 * (chance(i, 5) - 0.5)).normalize();
        turn.setFromUnitVectors(down, way);
        if (i) float.setMatrixAt(i - 1, matrix.compose(to, turn, one));
        else { first.position.copy(to); first.quaternion.copy(turn); }
      }
      float.instanceMatrix.needsUpdate = true;
    },
    // The hands of the clock, at an hour of the day.
    hour(h) { clock.forEach((hand, i) => { hand.rotation.z = -2 * PI * (i ? h % 1 : (h % 12) / 12); }); },
    // Everything on the scow as the works have it. eyes is from where somebody looks.
    show(d, clock, far = 0, eyes = null) {
      if (eyes) looks.copy(eyes);
      fine.visible = far < FINE;
      const { hammer: h, engine: e, boiler, ctl, pile: q } = d, calm = 0.004;
      scowGroup.position.set(d.x, d.deck + 0.012 * sin(clock * 0.8), -d.y);
      scowGroup.rotation.set(calm * sin(clock * 0.61 + 1), d.a, calm * 0.6 * sin(clock * 0.47));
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
      ease(door, "y", ctl.door ? 1.9 : 0);
      wood.visible = !boiler.fire.lit && boiler.fire.wood > 0;
      const glow = boiler.fire.lit ? 0.25 + 1.9 * boiler.fire.glow : 0;
      hearth.material.uniforms.power.value = glow;
      hearth.material.uniforms.time.value = flame.material.uniforms.time.value = clock;
      wheel.rotation.z = -boiler.pumpTheta;
      ease(cock, "y", ctl.feed ? 2.4 : 0);
      ease(main, "z", ctl.main ? 7 : 0);
      ease(cocks, "z", ctl.cocks ? -0.45 : 0.3);
      cord.position.y += (CORD[2] - (ctl.dogs ? 0 : 0.16) - cord.position.y) * 0.3;
      // The turns are on the bitts of every line that holds. One's own hands lift a line off the deck.
      own.visible = false;
      for (const id of LINES) {
        loops[id].visible = !!ctl.fast || !ctl[id] && !ctl[tug(id)];
        if (ctl[tug(id)]) { const [s, l] = bittsOf(id).at, [u, v] = standBy(id); own.visible = true; rope(own, foot.copy(three([s, l, 0.4])), to.copy(three([u, v, 1.02]))); }
        warp(id, d, clock);
      }
      if (belled !== ctl.fast) { if (belled !== null) struck = clock; belled = ctl.fast; }
      const since = clock - struck;
      ringer.rotation.z = since < 3 ? 0.4 * sin(since * 11) * Math.exp(-1.6 * since) : 0;
      for (const [id, { on, off }] of Object.entries(board.tags)) { on.visible = d.crew[id]; off.visible = !d.crew[id]; }
      friction.rotation.z = ctl.friction ? 0.42 : -0.12;
      throttle.rotation.z = 0.5 - ctl.throttle;
      swing.rotation.z = ctl.damper ? 0 : 0.5;
      hand.rotation.z = -needle(boiler.pressure);
      water.scale.y = max(0.01, min(1, boiler.water));
      fire.material.uniforms.power.value = boiler.fire.lit ? 0.1 + 1.6 * boiler.fire.glow * min(1, boiler.fire.fuel * 2 + boiler.fire.wood) : 0;
      fire.material.uniforms.time.value = clock;
      for (const { mesh, l } of dogs) mesh.position.z = -(l * 0.4 + (ctl.dogs ? 0 : l * 0.22));
      slung.forEach((mesh, i) => { mesh.visible = i < d.slung; });
      slings.visible = d.slung > 0;
      const next = slung[max(0, d.slung - 1)];
      butt.position.copy(next.position);
      butt.quaternion.copy(next.quaternion);
      banded.visible = d.banded;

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

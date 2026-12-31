import { setOnLine } from "../engines/trains.js";
import { withTender } from "../engines/engines.js";
import { Line } from "../engines/rails.js";
import { Locomotive } from "../engines/locomotive.js";
import { spare, whole } from "../spare.js";
import { railModel } from "./railModel.js";
import { Road } from "./road.js";
import { refusals, thrown } from "./words.js";
// The engines on one network and the cars that they move: where each of them is, what they run into, and what
// somebody on foot can do beside them. Each engine is drawn bolt by bolt from near by. Until then, and from
// afar, whoever has asked for the train draws her, see later.js. For src/engines/driving.js this is the
// same as the trains of src/engines/trains.js.
const { abs, cos, hypot, min, sin, sign } = Math;
const FINE = 130, SOON = 260; // metres within which an engine is drawn bolt by bolt, and made ready for it
const PIN = 2.7, STAND = 2.4, RIM = 1.6; // metres from which one can reach a coupling, a stand and the poles of a table
const AGAIN = 0.4; // seconds after which an engine looks out anew for what else moves

// engines: [{ spec, home, model }]. One that comes with a model has no other form, and always shows it. The
// others are drawn by assembled() of engineModel.js, which whoever has such engines brings along. spec.length is without the tender, and home the place of the middle of both.
export function shunting({ scene, trains = scene, material, height, network, engines, assembled = null }) {
  const works = railModel(network, material);
  scene.add(works.group);
  let shown = true;
  const list = engines.map(({ spec: own, home, model = null }) => {
    const spec = { ...withTender(own), cars: undefined };
    const loco = new Locomotive(spec, new Line([[0, 0, 0], [spec.length, 0, 0]])), yard = new Road(network, loco, home);
    const train = { spec, own, loco, yard, network, model: null, making: null, aboard: false, far: Infinity, yaw: 0, trestle: 0, alone: !!model, fine: !!model,
      get blocked() { const [behind, ahead] = yard.halt; return { ahead: ahead.kind, behind: behind.kind }; } };
    if (model) take(train, model);
    return train;
  });
  function take(train, model) {
    train.model = model;
    train.making = null;
    model.group.visible = train.fine;
    model.group.userData.train = train;
    trains.add(model.group);
    put(train, 0, 1);
  }
  const wants = (t) => !t.model && t.far < SOON;
  const quit = spare.add({
    waiting: () => list.some(wants), soon: () => true, far: () => 0,
    work(until) {
      const train = list.filter(wants).sort((a, b) => a.far - b.far)[0];
      if (!train) return;
      train.making ??= assembled(train.own);
      do {
        const step = train.making.next();
        if (step.done) return take(train, step.value);
      } while (performance.now() < until);
    },
  });
  // The engine of a train, drawn at once if nobody has done so yet.
  function ready(train) {
    if (!train.model) take(train, whole(train.making ?? assembled(train.own)));
    train.fine = train.model.group.visible = true;
  }

  function put(train, time = 0, dt = 0) {
    const { spec, loco, model } = train, { line } = loco;
    if (!model) return;
    train.yaw = setOnLine(model.group, line, loco.s - spec.body, model.pivots);
    model.follow(line, loco.s - spec.body);
    if (loco.wrecked === "track") model.group.rotation.x = 0.13 * (sign(line.curve(loco.s)) || 1);
    model.group.updateMatrixWorld(true);
    if (train.fine) model.show(loco, time, dt);
  }
  // Where the engine without her tender, and the tender behind her, stand: { x, y, z, yaw, pitch }.
  function bodies({ spec, loco }) {
    const { tender } = spec, front = loco.s - spec.body / 2;
    return [network.lie(loco.line, front, { length: spec.body, base: spec.wheelbase }), tender && network.lie(loco.line, loco.s - spec.length + tender.length / 2, tender)];
  }
  const bounds = (train) => train.yard.meet();
  // As she came from the shops, on the spot where she stands.
  function restart(train, time) {
    train.loco.mend();
    train.yard.relay();
    put(train, time, 1);
  }
  function nearest(x, y) {
    let best = null, far = Infinity;
    for (const t of list) {
      const { pose, length } = t.yard.poses().get(t.loco), c = cos(pose.yaw), d = sin(pose.yaw), along = (x - pose.x) * c + (y - pose.y) * d;
      t.far = hypot(Math.max(0, abs(along) - length / 2), (y - pose.y) * c - (x - pose.x) * d);
      if (t.far < far) [best, far] = [t, t.far];
    }
    return { train: best, far };
  }
  // Whether a walker at this place would stand in a train.
  function fills(x, y, z) {
    for (const { pose: p, length, wide } of network.vehicles()) {
      if (abs(p.x - x) > 14 || abs(p.y - y) > 14) continue;
      const c = cos(p.yaw), d = sin(p.yaw), a = x - p.x, b = y - p.y;
      if (abs(a * c + b * d) < length / 2 + 0.1 && abs(b * c - a * d) < wide / 2 && abs(p.z - (z ?? p.z)) < 3) return true;
    }
    return false;
  }
  // What a hand can reach from here: { text, act }, where act() tells why not, or what has come of it.
  function reach(x, y) {
    const pin = network.pin(x, y, PIN), stand = works.within(x, y, STAND), rim = works.beside(x, y, RIM), found = [];
    if (pin && !(pin.road && abs(pin.road.loco.v) > 0.3)) {
      const link = !!pin.one;
      found.push({ far: pin.far, text: link ? "Couple the cars" : "Pull the pin", act() {
        if (link) network.merge(pin.one, pin.two);
        else if (pin.cut) network.split(pin.cut, pin.i);
        else pin.road.loco.setOut(pin.i, pin.back);
        return link ? "The pin is in. They go together now." : "The pin is out. The cars are parted, with their brakes tied down.";
      } });
    }
    if (stand) {
      const { sw, far } = stand;
      found.push({ far, text: `Throw the switch for ${sw.names[1 - sw.set]}`, act: () => thrown(network.throw(sw), sw.names[sw.set]) });
    }
    if (rim && !rim.table.turning) found.push({ far: 1.5, text: "Turn the table", act: () => refusals[network.turn(rim.table)] ?? "You lean on the pole, and the table swings." });
    return found.sort((a, b) => a.far - b.far)[0] ?? null;
  }
  let clock = 0;
  return {
    list, network, works, ready, put, bounds, restart, nearest, fills, reach, bodies,
    find: (key) => list.find((t) => t.spec.key === key),
    take: () => network.take(),
    show(on, rails = on) {
      const changed = works.group.visible !== rails || on !== shown;
      shown = on;
      works.group.visible = rails;
      for (const t of list) if (t.model) t.model.group.visible = on && t.fine;
      return changed;
    },
    detail(x, y, zoom) {
      let changed = works.detail(x, y, zoom);
      for (const t of list) {
        const fine = !!t.model && (t.alone || t.aboard || t.far < FINE * zoom);
        if (fine !== t.fine) {
          t.fine = fine;
          if (t.model) t.model.group.visible = fine;
          if (fine) put(t, 0, 1);
          changed = true;
        }
        if (t.model) changed = t.model.detail(t.far < 100 * zoom) || changed;
        else if (wants(t)) spare.wake();
      }
      return changed;
    },
    step(dt, time) {
      let moved = network.step(dt);
      if (moved) for (const t of list) put(t, time, dt);
      if (works.show(dt)) moved = true;
      clock -= dt;
      const run = list.filter((t) => t.aboard || t.loco.busy);
      for (const t of run) {
        if (clock <= 0) {
          bounds(t);
          const [x, y, z] = t.loco.line.at(t.loco.s - t.spec.length / 2), ground = height(x, y);
          t.trestle = !Number.isFinite(ground) || ground < z - 1.3 || t.alone && ground > z - 0.05 ? 1 : 0;
        }
        t.loco.step(dt);
        put(t, time, dt);
        moved = true;
      }
      if (clock <= 0) clock = AGAIN;
      return moved;
    },
    dispose() {
      quit();
      works.dispose();
      for (const { model } of list) if (model) {
        model.group.removeFromParent();
        model.group.traverse(({ geometry, material: own }) => {
          geometry?.dispose();
          for (const m of [own].flat()) if (m && m !== material) { m.uniforms?.drawn?.value?.dispose(); m.dispose(); } // the lettering is her own
        });
      }
    },
  };
}

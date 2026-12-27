import * as T from "three";
import { gaugeRow, hands, make, panelRows } from "../machinery/hands.js";
import { closeManual, openBook } from "../machinery/manual.js";
import { atLevers, byKey, clearPanel, clearWreck, crew, folding, keyboard, offers, push, showPanel, tool, wreckNote } from "../machinery/post.js";
import { floorAt, lookRound, shift, stepDown } from "../machinery/seat.js";
import { clamp, wrap } from "../maths.js";
import { when } from "../time.js";
import { builds } from "./builds.js";
import { machines } from "./machines.js";
import { town as cars } from "./town.js";
// Riding and driving the street cars: the way up onto the platform and down again, and the
// steps in the car. The levers are a place to work at like any in a house. Whoever goes in among
// the benches has left them, and the car goes on as they stand. src/engines/driving.js does the
// same for the three locomotives of 1878. What a car is and how it goes, machines.js and
// builds.js bring, and nothing here knows a horse car from an electric one.
const { abs, min, max, sin, round } = Math;
const $ = (id) => document.getElementById(id);
const REACH = 4; // metres from which one can climb aboard
const YARD = 0.9144;
const DOWN = [-2.3, -2.7, -3.3, 2.3, 2.7, 3.3, -1.9, 1.9]; // the right side first, away from the other track

export function riding({ viewer, terrain, pose, canvas, reducedMotion, sound, api, records, height, fleet }) {
  const town = cars({ scene: viewer.scene, records, height, fleet }), { traffic } = town;
  const voices = Object.fromEntries(Object.entries(builds).map(([kind, { sounds }]) => [kind, sounds(sound)]));
  let aboard = null, controls = [], inputs = new Map(), held = new Set(), look = 0, looks = 1, seat = [0, 0];
  let at = false; // whether the levers are within reach
  const me = { tram: true };
  const calls = offers(() => clock, true), fold = folding();
  let clock = 0, tick = 0, fresh = 0, near = { car: null, far: Infinity };
  const parts = () => machines[aboard.spec.kind];
  // The engines of 1878 have asked first who stands in the way of somebody on foot.
  const { vehicles } = viewer.terrain;
  viewer.terrain.vehicles = (x, y) => !!vehicles?.(x, y) || town.fills(x, y) && town.fills(x, y, terrain().height(x, y)) && !town.fills(pose.x, pose.y);

  // --- The way aboard and down again. ---
  function board(car) {
    if (pose.photo || !car.machine) return;
    if (aboard) leave(true);
    api.still();
    // Every line, since others may cross this one.
    town.date(when.now, pose.x, pose.y, 1, true);
    if (!car.machine) return;
    aboard = car;
    Object.assign(car, { aboard: true, crewed: false, granted: null });
    traffic.bound(car);
    traffic.wake(car.state);
    town.build(car, clock);
    while (car.model.detail(true));
    town.put(car, clock, 1);
    seat = [...car.model.cab.eye];
    look = car.at[0].yaw;
    looks = car.machine.way;
    api.fly();
    ride(0);
    Object.assign(pose, { yaw: look - 0.04, pitch: car.model.cab.pitch ?? -0.3 });
    api.zoom(0.78);
    calls.ride(true);
    attend();
    fresh = clock + 1;
    if (car.machine.wrecked) mourn();
    else say("The levers are yours. The rule book hangs beside you. (U)", 6);
    api.changed();
  }
  // Whether the levers are within reach of where one stands in the car.
  function attend() {
    const now = !!aboard && atLevers(seat, aboard.model.cab.eye, at);
    if (now === at) return;
    if (at) release();
    at = now;
    if (at) panel();
    else { clearPanel(me); hush(); }
  }
  function release() {
    held.clear();
    grips.let();
    if (aboard?.machine) for (const c of controls) if (c.kind === "hold") work(c.id, false);
  }
  function walk(f, r, dt) {
    seat = shift(seat, [f, r], pose.yaw - aboard.at[0].yaw, dt, aboard.model.cab);
    ride(0);
    attend();
    stir();
  }
  function leave(quiet = false) {
    if (!aboard) return;
    release();
    const car = aboard, { machine: m, model, state, spec, at: [body] } = car;
    aboard = null;
    attend();
    car.aboard = false;
    if (m) {
      m.secure();
      town.traffic.bound(car);
    }
    traffic.calm(state);
    closeManual();
    clearWreck();
    viewer.headlight(null);
    calls.ride(false);
    hush();
    api.zoom(1);
    api.forget("car");
    api.changed();
    if (quiet) return;
    // Beside the step, or along the track. A car that is gone leaves one where it was.
    const c = Math.cos(body.yaw), d = Math.sin(body.yaw), step = model?.cab.step ?? 0, { route } = state;
    const x0 = body.x + c * step, y0 = body.y + d * step, from = route?.nearest(x0, y0), way = m?.way ?? 1;
    const best = stepDown({
      at: (far) => (route && from.off < 6 && far ? [...route.rail(from.s + far, way), body.yaw] : [x0 + c * far, y0 + d * far, body.z, body.yaw]),
      terrain: terrain(), fills: town.fills, outs: DOWN,
    });
    api.fly();
    if (!best) return api.stand(null);
    // From the front of the car one looks back along it.
    api.stand(best.at, best.far > 8 ? best.to : best.to + wrap(body.yaw + Math.PI - best.to) * 0.35);
    if (best.far > 8) say(`There was no ground beside the ${spec.cars.length > 1 ? "train" : "car"}, so you walked along the track to this.`, 6);
  }
  const climbDown = () => {
    if (!aboard) return;
    if (abs(aboard.machine.v) > 0.3) return say("Not while the car is moving. Bring it to a stand first.");
    leave();
  };

  // --- The panel. ---
  function panel() {
    const { spec, machine: m } = aboard;
    controls = parts().controls(spec);
    const rows = panelRows(controls, { set, work, text: (c, v) => parts().words(m, c, v) });
    inputs = rows.inputs;
    const key = (id) => controls.find((c) => c.id === id)?.keys[0] ?? "";
    showPanel(me,
      make("div", { className: "cabHead" }, make("strong", { textContent: spec.name }),
        make("div", { className: "gauges" }, ...m.gauges().map(([id, name]) => gaugeRow(inputs, id, name))),
        make("div", { className: "cabTools" },
          tool("Manual", key("manual"), () => book()), fold.button($("cab")))),
      make("div", { className: "cabBody" }, rows.slides, rows.switches));
    refresh();
  }
  function refresh() {
    const { machine: m } = aboard;
    for (const c of controls) if (c.id in m.ctl) inputs.get(c.id)?.(+m.ctl[c.id]);
    for (const [id, name, words] of m.gauges()) inputs.get("read-" + id)?.(words, name);
  }
  function book() {
    const { spec, machine } = aboard, { pages } = builds[spec.kind];
    api.still();
    held.clear();
    openBook({ key: `${spec.kind} ${spec.id}`, cloth: spec.cloth, title: `Rule book of the ${spec.name}`, pages: () => pages(spec, machine.route) }, api.invalidate);
  }

  // --- Hands on the controls. ---
  const control = (id) => controls.find((c) => c.id === id);
  function stir() {
    fresh = clock + 0.8;
    api.invalidate();
  }
  function set(id, v) {
    aboard.machine.ctl[id] = clamp(v, ...control(id).range);
    stir();
  }
  function work(id, down) {
    const { machine: m, state: { route } } = aboard, c = control(id);
    stir();
    if (down && id === "manual") return book();
    // Between two tracks a car can change over only where they come together, and at the
    // ends of the line, where the crew sees to it.
    if (down && (id === "ends" || id === "turn")) {
      const [low, high] = traffic.extent(aboard);
      if (low > 20 && high < route.length - 20 && [low, (low + high) / 2, high].some((s) => route.gap(s) > 0.3)) return say("There is no crossover here. Run on to the end of the double track.");
    }
    // A machine may do a press itself, and say what came of it.
    if (down && c.kind === "press" && m.work) {
      const answer = m.work(id);
      if (answer) say(answer);
      return;
    }
    if (c.kind === "hold") m.ctl[id] = typeof m.ctl[id] === "boolean" ? !!down : +!!down;
    else if (!down) return;
    else if (c.kind === "switch") m.ctl[id] = typeof m.ctl[id] === "number" ? +!m.ctl[id] : !m.ctl[id];
    else if (c.kind === "press") m.ctl[id] = typeof m.ctl[id] === "number" ? 1 : true;
  }
  const keys = keyboard({ pose, held, work, stir, find: (k) => (at ? byKey(controls, k) : null), free: ["escape", "f", "0", "e"] });
  const key = (e, down) => !!aboard && keys(e, down);
  const grips = hands({
    viewer, canvas, control, work,
    model: () => (at && aboard.model && !pose.photo ? aboard.model : null),
    // To the right and up is more, unless a control says otherwise.
    pull: ({ id, range: [a, b], drag: [x, y] = [1, -1] }, dx, dy) => set(id, aboard.machine.ctl[id] + ((dx * x + dy * y) / 190) * (b - a)),
    invalidate: stir,
  });

  // --- What the crew says. ---
  const { say, word, hush } = crew({ clock: () => clock, advice: () => at && (warning() || aboard.machine.advice()) });
  // What the crew sees on the road that the machine knows nothing of.
  function warning() {
    const { machine: m } = aboard, met = !m.wrecked && traffic.warn(aboard);
    if (!met) return "";
    const yards = round(met.far / YARD / 5) * 5, there = yards > 5 ? `in ${yards} yards` : "just ahead";
    return met.zone.kind === "meet" ? `A car stands on the crossing ${there}. Wait for it.` : `One track ${there}, and a car is coming the other way. Wait for it at the switch.`;
  }
  function hear() {
    for (const car of town.list) {
      const { machine: m, spec } = car;
      if (!m) continue;
      for (const [type, detail] of m.take()) {
        voices[spec.kind].hear?.(car, type, detail);
        if (car !== aboard) continue;
        if (type === "say") say(detail);
        if (type === "wreck") mourn();
      }
    }
  }
  function mourn() {
    const car = aboard;
    const again = () => {
      traffic.restart(car);
      for (const other of town.list) if (other.model && other.machine) town.put(other, clock, 1);
      looks = car.machine.way;
      clearWreck();
      stir();
      api.changed();
    };
    wreckNote(parts().wrecks[car.machine.wrecked], ["Begin again", again], ["Step down", () => { car.machine.v = 0; leave(); }]);
  }

  // --- The seat. The eye rides with the car, and turns with it. ---
  const eye = new T.Vector3(), forward = new T.Vector3(), lampAt = new T.Vector3();
  function ride(dt) {
    const { model: { cab, bodies: [body] }, machine: m, at: [{ yaw }] } = aboard;
    if (looks !== m.way) {
      // One walks through to the other platform.
      looks = m.way;
      seat = [...cab.eye];
      api.fly();
    }
    pose.yaw += wrap(yaw - look);
    look = yaw;
    lookRound({ pose, held, rotate: api.rotate }, dt);
    // A car on a short base nods over its rail joints.
    const rough = reducedMotion.matches ? 0 : min(1, abs(m.v) / 6), t = m.s;
    eye.set(seat[0], floorAt(cab, seat[0]) + 1.67 + rough * (0.005 * sin(t * 1.03) + 0.003 * sin(t * 2.7)), -seat[1] + rough * 0.009 * sin(t * 0.61));
    eye.applyMatrix4(body.matrixWorld);
    Object.assign(pose, { x: eye.x, y: -eye.z, z: eye.y - 1.67 });
  }
  function shine() {
    const { model: { places, bodies: [body] }, machine: { ctl } } = aboard;
    lampAt.copy(places.headlamp).applyMatrix4(body.matrixWorld);
    forward.set(1, -0.06, 0).transformDirection(body.matrixWorld);
    viewer.headlight(lampAt, forward, ctl.lamp ?? ctl.headlamp ? 1 : 0);
  }
  function sounds(dt) {
    for (const kind in voices) voices[kind].update(town.list.filter((c) => c.machine && c.model && c.spec.kind === kind), dt, clock);
  }

  function offer(car, passing = false) {
    calls.make(!car || aboard ? "" : `Board the ${car.spec.name}`, () => board(car), passing);
  }
  // Before a new date is drawn. Whoever rides a car that is no longer there steps down.
  function redate(year) {
    if (town.date(year, pose.x, pose.y, pose.zoom, !!aboard)) near.car = null;
    if (traffic.left.splice(0).includes(aboard)) leave();
    else if (aboard) { town.put(aboard, clock, 0); ride(0); }
  }
  return {
    town, board, leave, key, redate, walk, release,
    get aboard() { return aboard; },
    get atLevers() { return at; },
    // From a link. The date goes to the car if the car is not there on the date.
    show(id) {
      const car = town.find(id), year = car && town.dateOf(car, when.now);
      if (!Number.isFinite(year)) return;
      when.set(year);
      town.date(year, pose.x, pose.y, 1, true);
      board(car);
    },
    // A click on a car from the ground.
    pick(hit) {
      for (let o = hit?.object; o; o = o.parent) {
        const car = o.userData.car ?? (o.userData.fleet && town.find(o.userData.fleet.id));
        if (car?.machine) { offer(car); return true; }
      }
      return false;
    },
    // Called every frame. Tells whether the picture has changed.
    step(dt, now) {
      clock += dt;
      let moved = town.date(when.now, pose.x, pose.y, pose.zoom);
      if (pose.photo || document.querySelector("dialog[open]")) { sounds(dt); return moved; }
      if (aboard) push(controls, { held, set, value: (id) => aboard.machine.ctl[id] }, dt);
      traffic.walker = aboard ? null : [pose.x, pose.y, pose.z];
      if (town.step(dt, clock, pose.zoom)) moved = true;
      near = town.nearest(pose.x, pose.y);
      if (town.detail(pose.zoom * (viewer.software ? 0.5 : 1), clock)) moved = true;
      hear();
      if (aboard) {
        ride(dt);
        shine();
        // At a stand nothing moves but what a hand has just touched.
        if (aboard.machine.busy || held.size || grips.busy || clock < fresh) {
          town.put(aboard, clock, dt);
          moved = true;
        }
      }
      if (now >= tick) {
        tick = now + (viewer.software ? 300 : 70);
        word();
        attend();
        if (at) refresh();
        if (aboard) calls.make("Step down", climbDown, true);
        else offer(near.far < REACH ? near.car : null, true);
        sounds(dt);
      } else if (moved) sounds(dt);
      return moved;
    },
  };
}

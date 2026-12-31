import * as T from "three";
import { gaugeRow, hands, make, notches, panelRows, partOf } from "../machinery/hands.js";
import { openBook } from "../machinery/manual.js";
import { byKey, clearPanel, clearWreck, crew, folding, keyboard, offers, placeRow, push, reach, showPanel, tool, wreckNote } from "../machinery/post.js";
import { lookRound } from "../machinery/seat.js";
import { engineSteam } from "../machinery/steam.js";
import { MEETS, THROWN, wielder } from "../machinery/wield.js";
import { landing } from "../hop.js";
import { clamp } from "../maths.js";
import { spare } from "../spare.js";
import { when } from "../time.js";
import { workplaces } from "../workplaces.js";
import { covers, stands as open } from "./darkDoors.js";
import { powerBook } from "./powerBook.js";
import { choosers, controlsAt, keyOf, named, powerControls } from "./powerControls.js";
import { CARLONG } from "./powerElectric.js";
import { distance, inside, outside, powerFloors } from "./powerFloors.js";
import { powerModel } from "./powerModel.js";
import { FLOOR, FULL, leaves, SITE, stations, tracks } from "./powerPlan.js";
import { powerSounds } from "./powerSound.js";
import { powerSteam } from "./powerSteam.js";
import { advice, alarm, events, looks, readings, refusals, wrecks } from "./powerWords.js";
import { Power } from "./powerWorks.js";
// Tending the power house of the electric cars: the eight places where a hand can stand,
// the levers there, the panel below, and the crew, who do everything that the visitor
// leaves alone. The way of mill/working.js. What is different: a place may see to several
// machines of a kind, and then the one before which one stands is meant, and the house has two
// floors.
const { abs, min, hypot, round } = Math, eye = new T.Vector3();
const $ = (id) => document.getElementById(id);
// How the page offers the way to a machine that somebody has clicked, and what the crew says there.
const greetings = {
  boilers: ["Fire the boilers", "Five boilers, and you see to all of them. The arrows take you from one to the next. (→)"],
  pumps: ["Take the pumps", "The feed pumps, the heater and the fire pump. Without them the boilers go dry."],
  north: ["Take the north engine", "The north engine. A Corliss, with a valve gear that one can start by hand."],
  south: ["Take the south engine", "The south engine. The twin of the other one."],
  shaft: ["Take the line shaft", "The shaft between the engines and the dynamos. Mind your sleeves."],
  dynamos: ["Tend the dynamos", "Six dynamos. Keep one hand in your pocket."],
  board: ["Take the switchboard", "The switchboard. Every car in the north of the town hangs on it."],
  barn: ["Send out the cars", "The starter’s place. The slate tells which cars are out."],
};
const RUN = 88, SEEN = 45, BUILD = 60, CLOSE = 3, AHEAD = 300, GONE = 4; // metres from the walls: at work, seen from inside, built, drawn in every frame, built ahead, and out of the house for good
const stands = (year = when.now) => open(year);

// dark: the sheets in the doors, if they are there already.
export function tending({ viewer, terrain, pose, canvas, reducedMotion, sound, api, dark = covers(viewer.scene) }) {
  const power = new Power(), voices = powerSounds(sound), steam = engineSteam(viewer.scene), breathe = powerSteam();
  let model = null, at = null, controls = [], inputs = new Map(), held = new Set(), caught = new Set();
  const calls = offers(() => clock), fold = folding();
  let clock = 0, tick = 0, shown = 0, near = false, turned = 0, row = null, whole = false;
  let mine = false; // whether the visitor has had a hand in it since they came
  let before = 0; // the machine before which one stands, of several of a kind
  const me = {};
  // The shovel goes with the cursor. This has to be here before the hands are. from is the boiler that it belongs to,
  // threw the seconds after which the coal is heard that one has thrown, and waits the boiler whose door still
  // opens for a full shovel.
  const tools = wielder({ viewer, canvas, material: () => model.metal, near: () => at && model ? within : null, still: () => reducedMotion.matches });
  let from = 0, threw = 0, waits = 0;
  const engaged = () => at || mine;
  let restless = 0; // seconds that the crew may still take to put everything right after a visitor
  const walk = powerFloors(pose, {
    stands,
    shut: (side) => power.barn[side] < 0.6,
    more: () => [...power.barn.cars.map(({ track, s }) => cars[track](s)), ...leaves.flatMap((pair, i) => (power.barn[i ? "south" : "north"] > 0.3 ? pair : []))],
  });
  const LONG = CARLONG / 2 + 0.05, WIDE = 1.1, cars = tracks.l.map((l) => (s) => [s - LONG, s + LONG, l - WIDE, l + WIDE]);
  const get = (id) => power.ctl[keyOf(id, power.ctl)];
  // After a visitor has gone, the crew brings everything back to work, however far off that
  // visitor is by then. Only then may the house rest while nobody looks.
  const regular = () => !power.wrecked && power.board.volts > 460 && power.board.feeders.every((f) => !f.open);
  function settle(dt) {
    if (restless > 0) restless = !mine && regular() ? 0 : restless - dt;
  }

  // The machines are made ahead while the eye rests not far away, with their shaders. Who
  // comes sooner finds them growing part by part.
  spare.add({
    waiting: () => !model?.ready && stands() && distance(pose.x, pose.y, pose.z) < AHEAD,
    soon: () => false,
    work() {
      model ??= powerModel(viewer.scene, SITE);
      model.grow();
      if (!model.ready) return;
      model.show(power, clock, 0, viewer.camera.position);
      viewer.prepare();
    },
  });

  // --- Coming to a place, and going away from it. ---
  function put([s, l, z], look) {
    const [x, y] = outside(s, l);
    Object.assign(pose, { x, y, z: FLOOR + z });
    if (look) Object.assign(pose, { yaw: SITE.angle + look[0], pitch: look[1] });
    api.spot(x, y);
    api.changed();
  }
  // Where one stands for the machine that the dial of the place has chosen.
  const chooser = (station) => powerControls[station.id].find((c) => choosers.includes(c.id)).id;
  const spotOf = (station) => station.spots?.[power.ctl[chooser(station)] - 1] ?? station.at;
  const nearest = ({ spots }, [s, l]) => spots.reduce((a, p, i) => (hypot(p[0] - s, p[1] - l) < hypot(spots[a][0] - s, spots[a][1] - l) ? i : a), 0) + 1;
  // By a link, a figure or a click one is there at once.
  function go(station) {
    if (pose.photo || !stands()) return;
    model ??= powerModel(viewer.scene, SITE);
    while (model.grow());
    api.still();
    api.fly();
    put(spotOf(station), station.look);
    calls.wait(0);
    calls.end();
    come(station);
  }
  function come(station) {
    if (at !== station) {
      letGo();
      at = station;
      before = 0;
      panel();
      say(greetings[station.id][1], 5);
    }
    // The dial goes with whoever walks from one machine to the next.
    if (!at.spots) return;
    const n = nearest(at, inside(pose.x, pose.y));
    if (n === before) return;
    before = n;
    if (power.ctl[chooser(at)] === n) return;
    letGo();
    power.ctl[chooser(at)] = n;
  }
  // Nothing stays pressed that a hand held.
  function letGo() {
    held.clear();
    caught.clear();
    grips.let();
    if (at) for (const c of controls) if (c.kind === "hold") hold(c.id, 0);
  }
  function hold(id, v) {
    const key = keyOf(id, power.ctl);
    if (!v) for (const k of Object.keys(power.ctl)) if (k === id || named(k).id === id) power.ctl[k] = 0;
    if (v) power.ctl[key] = 1;
  }
  // The place is out of reach. What one has taken there waits for one.
  function part() {
    if (!at) return;
    letGo();
    tools.back();
    const { id, name } = at, alone = stations.every((s) => !power.crew[s.id]);
    at = null;
    clearPanel(me);
    hush();
    api.forget("station");
    api.invalidate();
    if (!power.crew[id] && !alone) say(`You still have the ${name.toLowerCase()}. Walk out of the house, and the crew takes over.`, 5);
  }
  // Out of the house. The crew has all of it again.
  function leave() {
    part();
    if (!mine) return;
    mine = false;
    if (power.wrecked) power.mend();
    power.secure();
    restless = 1500;
    clearWreck();
    hush();
    api.invalidate();
  }

  // --- The panel. ---
  function words(c, v) {
    if (c.kind === "dial") return c.unit(v);
    if (c.range[0] < 0) return abs(v) < 0.02 ? "middle" : c.of ? `${v > 0 ? "forward" : "back"} ${round(abs(v) * 100)}%` : v > 0 ? "to the boilers" : "to the crank";
    return v < 0.01 ? (c.id === "field" ? "least" : c.id === "clutch" ? "out" : "shut") : round(v * 100) + "%";
  }
  function panel() {
    controls = controlsAt(at.id);
    const rows = panelRows(controls, { set, work, text: words });
    inputs = rows.inputs;
    const gauges = make("div", { className: "gauges" });
    readings(power, at.id).forEach((_, i) => gauges.append(gaugeRow(inputs, i, "")));
    row = placeRow({ stations, at, inputs, go, workAlone });
    const cold = tool("Start from cold", "N", () => { coldStart(); cold.blur(); }, { className: "plain", title: "Fires banked, nothing turns, no light. Start the whole house by yourself." });
    showPanel(me,
      make("div", { className: "cabHead" }, make("strong", { textContent: at.name }), gauges,
        make("div", { className: "cabTools" }, cold, row.alone,
          tool("Power book", "U", book), fold.button($("cab")))),
      make("div", { className: "cabBody" }, rows.slides, rows.switches, row.places));
    refresh();
  }
  function refresh() {
    for (const c of controls) inputs.get(c.id)?.(c.id === "crew" ? power.crew[at.id] : get(c.id) ?? 0);
    readings(power, at.id).forEach(([name, text], i) => inputs.get("read-" + i)?.(String(text), name));
    row.show(power.crew);
  }
  const book = () => {
    api.still();
    letGo();
    openBook(powerBook, api.invalidate);
  };

  // --- Hands on the controls. ---
  // A part of a machine has its number in its name. For the hands it is a control of its own.
  const parts = new Map();
  function control(name) {
    const { id, n } = named(name), c = controls.find((q) => q.id === id);
    if (!c || !n) return c;
    if (!parts.has(name)) parts.set(name, { ...c, id: name });
    return parts.get(name);
  }
  // Whoever touches a lever has that place. The gong anybody may strike.
  function touch(id) {
    mine = true;
    if (!power.crew[at.id] || id === "gong" || !powerControls[at.id].some((c) => c.id === id)) return;
    power.crew[at.id] = false;
    say(`You have the ${at.name.toLowerCase()} now. Y gives them back to the ${at.crew}.`.replace(/(shaft|engine|switchboard|starter) now\. Y gives them/, "$1 now. Y gives it"), 5);
  }
  // A click on another boiler or dynamo turns the dial to it.
  function plainly(name) {
    const { id, of, n } = named(name);
    if (n && power.ctl[of] !== n) {
      touch(id);
      power.ctl[of] = n;
    }
    return id;
  }
  function set(name, v) {
    const id = plainly(name), c = controls.find((q) => q.id === id), [a, b] = c.range, key = keyOf(id, power.ctl), was = power.ctl[key];
    touch(id);
    v = clamp(v, a, b);
    if (a < 0 && abs(v) < 0.02) v = 0;
    power.ctl[key] = v;
    if (round(v * 8) !== round(was * 8)) voices.strike(id, 0.4, 0, at.id);
    api.invalidate();
  }
  function work(name, way) {
    const { id: plain } = named(name);
    if (!way && controls.find((q) => q.id === plain)?.kind !== "hold") return;
    const id = way ? plainly(name) : plain, c = controls.find((q) => q.id === id), { ctl } = power;
    if (!c) return;
    api.invalidate();
    if (c.kind === "hold") {
      if (way) touch(id);
      return hold(id, way ? 1 : 0);
    }
    if (id === "manual") return book();
    if (id === "crew") {
      mine = true;
      const crew = (power.crew[at.id] = !power.crew[at.id]);
      return say(crew ? `The ${at.crew} takes over again.` : `The ${at.crew} steps back. The place is yours.`);
    }
    if (c.kind === "read") {
      if (id === "tryCocks") voices.strike("valve", 0.9, 0, at.id);
      return say(looks(power, id));
    }
    touch(id);
    if (tools.full && id === "crew") tools.back();
    if (c.kind === "dial") {
      const i = c.steps.indexOf(ctl[id]), next = c.steps[clamp(i + way, 0, c.steps.length - 1)];
      if (next === ctl[id]) return;
      letGo();
      ctl[id] = next;
      if (at.spots && choosers.includes(id)) {
        const [x, y] = [pose.x, pose.y];
        put(at.spots[next - 1]);
        before = next;
        if (hypot(pose.x - x, pose.y - y) > 0.3) api.fly();
      }
      return voices.strike("latch", 0.3, 0, at.id);
    }
    if (c.kind === "switch") {
      const key = keyOf(id, ctl);
      ctl[key] = ctl[key] ? 0 : 1;
      return voices.strike(id, 0.8, 0, at.id);
    }
    const answer = power.act(id);
    if (answer !== true) say(refusals[answer] ?? "");
    else if (id === "coal" && viewer.camera) {
      const n = ctl.boiler, own = tools.shown ? from : n;
      from = own;
      threw = tools.stoke(() => stokers().coal(own), () => stokers().hearth(n));
      stokers().lend(own);
    } else voices.strike(id, 0.8, 0, at.id);
  }
  // A hand on the boilers themselves. It takes a shovel of coal, and throws that in at a fire door.
  const stokers = () => model.parts.boilers;
  function handle(name, way) {
    const { id, n } = named(name);
    if (way !== true || at.id !== "boilers" || !["coal", "door"].includes(id) || id === "door" && !tools.full) {
      if (way && tools.full) tools.back();
      return work(name, way);
    }
    api.invalidate();
    plainly(name);
    touch(id);
    if (id === "coal") {
      if (tools.full) return tools.back();
      if (!tools.shown) stokers().lend(from = n);
      const own = from;
      tools.take("coal", () => stokers().coal(own));
      return voices.strike("dig", 0.8, MEETS, "stoker", n);
    }
    if (!power.ctl["door" + n]) work(name, true);
    waits = n;
    cast();
  }
  // The shovelful goes in as soon as the leaves are out of the way.
  function cast() {
    const n = waits;
    if (!tools.full || power.ctl.boiler !== n || !power.ctl["door" + n]) return void (waits = 0);
    if (power.steam.boilers[n - 1].door < 0.5) return;
    waits = 0;
    const answer = power.act("coal");
    if (answer !== true) return say(refusals[answer] ?? "");
    threw = THROWN;
    tools.give(() => stokers().hearth(n));
  }
  function workAlone() {
    const alone = stations.every(({ id }) => !power.crew[id]);
    mine = true;
    for (const { id } of stations) power.crew[id] = alone;
    say(alone ? "The crew is back at every place." : "The whole house is yours. The crew sits down by the stove.", 6);
  }
  function coldStart() {
    letGo();
    mine = true;
    power.cold();
    for (const { id } of stations) power.crew[id] = false;
    clearWreck();
    say("The fires are banked and nothing turns. Begin at the boilers. (1) The power book tells the whole way. (U)", 10);
    api.changed();
  }

  const keys = keyboard({
    pose, held, caught, work, stir: api.invalidate,
    find: (k) => (at ? byKey(controls, k) : null),
    // Held down, an arrow runs along the dial. From machine to machine one goes step by step.
    dial(c, way, again) { if (!again || (!at.spots && (turned = !turned))) work(c.id, way); },
    press(k) {
      const station = stations[+k - 1];
      if (!station && k !== "x" && k !== "n") return;
      if (station) go(station);
      else if (k === "x") workAlone();
      else coldStart();
      return true;
    },
  });
  // On the way between two places the figures still lead to each of them.
  const key = (e, down) => !!engaged() && keys(e, down);

  // --- Hands on the machines themselves. ---
  const turn = notches(work);
  const grips = hands({
    viewer, canvas, control, work: handle,
    model: () => at && model && !pose.photo ? within : null,
    pull(c, dx, dy) {
      tools.back();
      const { id } = named(c.id);
      if (c.kind === "slide") return set(c.id, power.ctl[named(c.id).n ? c.id : keyOf(id, power.ctl)] - dy / (c.range[0] < 0 ? 130 : 190));
      turn(c, dx, dy);
    },
    invalidate: api.invalidate, far: 3.4,
  });
  // Only what belongs to the place where one stands.
  const within = { get grabs() { return model.grabs.filter((g) => control(g.name)); }, get hot() { return model.hot; } };

  // --- What the crew says. ---
  const { say, word, hush } = crew({ clock: () => clock, mute: () => power.wrecked && engaged(), advice: () => engaged() && (alarm(power, at?.id) || at && advice(power, at.id)) });
  function hear() {
    for (const [type, detail] of power.take()) {
      if (type === "stoke" && threw) {
        if (threw > THROWN) voices.strike("dig", 0.8, MEETS, "stoker", detail);
        voices.strike("cast", 0.9, threw, "stoker", detail);
        threw = 0;
      } else voices.hear(type, detail);
      if (!engaged()) continue;
      if (type === "wreck") mourn();
      else {
        const text = events(power, type, detail);
        if (text) say(text, 6);
      }
    }
  }
  function mourn() {
    const mend = () => { power.mend(); clearWreck(); api.changed(); };
    wreckNote(wrecks[power.wrecked.what], ["Mend it and go on", mend], ["Leave it to the crew", () => { mend(); power.secure(); restless = 1500; mine = false; }]);
  }

  // The way to a machine that one has clicked, at [s, l].
  function offer(station, to, passing = false) {
    calls.make(station && station !== at ? greetings[station.id][0] : "", () => {
      // Whoever comes to one of several machines wants that one.
      if (station.spots) power.ctl[chooser(station)] = nearest(station, to);
      go(station);
    }, passing);
  }
  // Whether another place is within reach now, or none.
  function attend(far) {
    const next = far < 1 && !workplaces.riding ? reach(stations, [...inside(pose.x, pose.y), pose.z - FLOOR], pose.yaw - SITE.angle, at) : null;
    if (!next) part();
    else come(next);
    if (mine && far > GONE) leave();
  }

  const sounds = (dt, far) => model?.ready && voices.update(power, model.places, model.group.matrixWorld, dt, clock, { far, at: at?.id ?? null });
  return {
    power, go, leave, key, stands,
    extend: walk.extend,
    get model() { return model; },
    get aboard() { return at; },
    get lively() { return near; },
    // Whether one is under its roof, where the floors count and not the streets.
    get within() { return stands() && distance(pose.x, pose.y, pose.z) === 0; },
    release() {
      letGo();
    },
    has: (id) => stations.some((s) => s.id === id),
    show(id) {
      const station = stations.find((s) => s.id === id);
      if (!station) return;
      if (!stands()) when.set(FULL);
      go(station);
    },
    // A click on a machine from the floor.
    pick(hit) {
      if (!partOf(hit, model?.group) || landing(hit, terrain())) return false;
      const [s, l] = inside(hit.point.x, -hit.point.z), z = hit.point.y - FLOOR;
      let best = null, least = 4;
      for (const station of stations) for (const [a, b, c] of station.spots ?? [station.at]) {
        const far = hypot(a - s, b - l) + (z < c - 0.2 || z > c + 3.3 ? 9 : 0);
        if (far < least) { least = far; best = station; }
      }
      if (best) offer(best, [s, l]);
      return true;
    },
    // Called every frame. Tells whether the picture has changed.
    step(dt, now) {
      const its = stands(), far = distance(pose.x, pose.y, pose.z), here = its && !pose.photo && far < 170;
      near = false;
      if (model) model.group.visible = here && far < SEEN && model.ready;
      dark.visible = its && !model?.group.visible;
      if (!here) {
        // A photograph takes nothing out of one's hands but the levers.
        if (pose.photo) part();
        else leave();
        sounds(dt, Infinity);
        calls.end();
        while (steam.busy) steam.update([], 0.5, viewer.camera);
        if (restless > 0) {
          power.step(dt);
          power.take();
          settle(dt);
        }
        return false;
      }
      if (!model && far < BUILD) model = powerModel(viewer.scene, SITE);
      if (model && far < BUILD && model.grow()) {
        if (model.ready) model.show(power, clock, 0, viewer.camera.position);
        return true;
      }
      if (document.querySelector("dialog[open]")) { sounds(0, far); return false; }
      clock += dt;
      const lively = engaged() || far < RUN && !reducedMotion.matches;
      let moved = false;
      shown += dt;
      if (at) push(controls, { held, caught, set, value: get }, dt);
      lookRound({ pose, held, rotate: api.rotate }, dt);
      if (model?.ready) {
        const { x, y, z } = pose;
        if (tools.step(dt, eye.set(x, z + 1.67, -y), pose.yaw, pose.pitch)) moved = true;
        if (from && !tools.shown) stokers().lend(from = 0);
      }
      if (lively || restless > 0) {
        power.step(dt);
        if (waits) cast();
        hear();
        settle(dt);
      }
      if (lively) near = far < CLOSE;
      const due = now >= tick, seen = model?.ready && far < SEEN;
      if (lively && seen && (near && !viewer.software || due)) {
        model.show(power, clock, min(0.2, shown), viewer.camera.position);
        steam.update([], min(0.2, shown), viewer.camera, (tools, passed) => breathe(power, model, tools, passed));
        shown = 0;
        // Without a graphics card, only those who work here pay for the pictures.
        moved = !!at || !viewer.software;
      } else if (steam.busy && due) {
        steam.update([], min(0.5, shown), viewer.camera);
        shown = 0;
        moved = true;
      }
      if (due) {
        tick = now + (viewer.software ? 400 : near ? 70 : far < 25 ? 70 : 140);
        // As many of the small things as fit into eight milliseconds.
        let more = false;
        for (const from = performance.now(); seen && (more = model.detail(far < 12)) && performance.now() - from < 8; );
        whole = seen && far < 12 && !more;
        if (more) moved = true;
        attend(far);
        word();
        if (at) refresh();
        offer(null, null, true);
      }
      if (whole && model.shade(viewer.software ? 40 : 5, dt)) moved = true;
      sounds(dt, far);
      return moved;
    },
  };
}

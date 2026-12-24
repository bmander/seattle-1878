import * as T from "three";
import { beckon, code, crewWord, gaugeRow, hands, make, panelRows } from "../machinery/hands.js";
import { closeManual, openBook } from "../machinery/manual.js";
import { engineSteam } from "../machinery/steam.js";
import { landing } from "../hop.js";
import { clamp, wrap } from "../maths.js";
import { spare } from "../spare.js";
import { when } from "../time.js";
import { powerBook } from "./powerBook.js";
import { choosers, controlsAt, keyOf, named, powerControls } from "./powerControls.js";
import { CARLONG } from "./powerElectric.js";
import { distance, inside, outside, powerFloors } from "./powerFloors.js";
import { powerModel } from "./powerModel.js";
import { doors, FLOOR, FULL, house, leaves, SITE, START, stations, tracks, UP } from "./powerPlan.js";
import { powerSounds } from "./powerSound.js";
import { powerSteam } from "./powerSteam.js";
import { advice, alarm, events, looks, readings, refusals, wrecks } from "./powerWords.js";
import { Power } from "./powerWorks.js";
// Tending the power house of the electric cars: the eight places where a hand can stand,
// the levers there, the panel below, and the crew, who do everything that the visitor
// leaves alone. The way of mill/working.js. What is different: a place may see to several
// machines of a kind, and the house has two floors.
const { abs, max, min, sin, cos, hypot, round } = Math;
const $ = (id) => document.getElementById(id);
// How the page offers a place to somebody who walks up to it, and what the crew says.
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
const GONE = 1896; // the house burned, says Paul Dorpat
const RUN = 88, SEEN = 45, BUILD = 60, CLOSE = 3, AHEAD = 300; // metres from the walls: at work, seen from inside, built, drawn in every frame, built ahead
const STRAY = 1.2; // how far one can step from a place without leaving it
const stands = (year = when.now) => year >= START && year < GONE;

// What one sees through the open doors from far off, while nothing is drawn within.
function covers(scene) {
  const group = new T.Group(), dark = new T.MeshBasicMaterial({ color: 0x120c06, side: T.DoubleSide }), out = [];
  const add = (s, l, z, wide, high, along) => {
    const mesh = new T.Mesh(new T.PlaneGeometry(wide, high), dark);
    mesh.position.set(s, z + high / 2, -l);
    if (along) mesh.rotation.y = Math.PI / 2;
    group.add(mesh);
    out.push(mesh);
  };
  for (const { l, wide, high } of [...doors.cars, doors.office]) add(0.35, l, UP, wide + 0.4, high + 0.2, true);
  const [a, b] = doors.drive.s, [c, d] = doors.stoke.l;
  add((a + b) / 2, house.half - 0.35, UP, b - a + 0.4, doors.drive.high + 0.2, false);
  add(house.long - 0.35, (c + d) / 2, 0, d - c + 0.4, doors.stoke.high + 0.2, true);
  group.name = "Dark doors";
  group.position.set(SITE.origin[0], FLOOR, -SITE.origin[1]);
  group.rotation.y = SITE.angle;
  scene.add(group);
  return group;
}

export function tending({ viewer, terrain, pose, canvas, reducedMotion, sound, api }) {
  const power = new Power(), voices = powerSounds(sound), steam = engineSteam(viewer.scene), breathe = powerSteam(), dark = covers(viewer.scene);
  let model = null, at = null, controls = [], inputs = new Map(), held = new Set(), caught = new Set(), home = [0, 0];
  let notice = null, clock = 0, tick = 0, called = 0, shown = 0, near = false, open = true, turned = 0, whole = false;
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
    if (restless > 0) restless = !at && regular() ? 0 : restless - dt;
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

  // --- Taking a place and leaving it. ---
  function put([s, l, z], look) {
    home = outside(s, l);
    const [x, y] = home;
    Object.assign(pose, { x, y, z: FLOOR + z });
    if (look) Object.assign(pose, { yaw: SITE.angle + look[0], pitch: look[1] });
    api.spot(x, y);
    api.changed();
  }
  // Where one stands for the machine that the dial of the place has chosen.
  const spotOf = (station) => station.spots?.[power.ctl[powerControls[station.id].find((c) => choosers.includes(c.id)).id] - 1] ?? station.at;
  function take(station) {
    if (pose.photo || !stands() || at === station) return;
    model ??= powerModel(viewer.scene, SITE);
    while (model.grow());
    held.clear();
    caught.clear();
    grips.let();
    api.still();
    if (!at) api.zoom(0.86);
    letGo();
    at = station;
    api.fly();
    put(spotOf(station), station.look);
    panel();
    document.querySelector("main").classList.add("aboard");
    beckon(offer, "");
    say(greetings[station.id][1], 5);
    if (power.wrecked) mourn();
  }
  // Nothing stays pressed that a hand held.
  function letGo() {
    if (at) for (const c of controls) if (c.kind === "hold") hold(c.id, 0);
  }
  function hold(id, v) {
    const key = keyOf(id, power.ctl);
    if (!v) for (const k of Object.keys(power.ctl)) if (k === id || named(k).id === id) power.ctl[k] = 0;
    if (v) power.ctl[key] = 1;
  }
  function leave(quiet = false) {
    if (!at) return;
    letGo();
    if (power.wrecked) power.mend();
    power.secure();
    restless = 1500;
    at = null;
    held.clear();
    grips.let();
    closeManual();
    document.querySelector("main").classList.remove("aboard");
    $("cab").hidden = $("cabWreck").hidden = true;
    notice = null;
    crewWord(say, "");
    api.zoom(1);
    api.forget("station");
    api.changed();
    if (!quiet) called = clock + 1.5; // give them time to walk off before the place is offered again
  }

  // --- The panel. ---
  function words(c, v) {
    if (c.kind === "dial") return c.unit(v);
    if (c.range[0] < 0) return abs(v) < 0.02 ? "middle" : c.of ? `${v > 0 ? "forward" : "back"} ${round(abs(v) * 100)}%` : v > 0 ? "to the boilers" : "to the crank";
    return v < 0.01 ? (c.id === "field" ? "least" : c.id === "clutch" ? "out" : "shut") : round(v * 100) + "%";
  }
  function panel() {
    controls = controlsAt(at.id);
    const box = $("cab");
    box.hidden = false;
    box.classList.toggle("folded", !open);
    const rows = panelRows(controls, { set, work, text: words });
    inputs = rows.inputs;
    const gauges = make("div", { className: "gauges" });
    readings(power, at.id).forEach((_, i) => gauges.append(gaugeRow(inputs, i, "")));
    const places = make("div", { className: "places" });
    stations.forEach((s, i) => {
      const button = make("button", { onclick: () => { take(s); button.blur(); } }, make("span", { textContent: s.name }), make("kbd", { textContent: i + 1 }));
      if (s === at) button.setAttribute("aria-current", "true");
      inputs.set("place-" + s.id, (crew) => {
        button.classList.toggle("yours", !crew);
        button.title = crew ? `The ${s.crew} works here` : "You have this place";
      });
      places.append(button);
    });
    const alone = make("button", { className: "plain", title: "Take every place yourself, or give them all back", onclick: () => { workAlone(); alone.blur(); } }, make("span"), make("kbd", { textContent: "X" }));
    inputs.set("alone", (v) => { const text = v ? "Call the crew" : "Work alone"; if (alone.firstChild.textContent !== text) alone.firstChild.textContent = text; });
    const cold = make("button", { className: "plain", title: "Fires banked, nothing turns, no light. Start the whole house by yourself.", onclick: () => { coldStart(); cold.blur(); } }, make("span", { textContent: "Start from cold" }), make("kbd", { textContent: "N" }));
    const fold = make("button", { className: "plain", textContent: open ? "Hide panel" : "Show panel", onclick: () => { open = !open; box.classList.toggle("folded", !open); fold.textContent = open ? "Hide panel" : "Show panel"; fold.setAttribute("aria-expanded", open); fold.blur(); } });
    fold.setAttribute("aria-expanded", open);
    box.replaceChildren(
      make("div", { className: "cabHead" }, make("strong", { textContent: at.name }), gauges,
        make("div", { className: "cabTools" }, cold, alone,
          make("button", { onclick: book }, make("span", { textContent: "Power book" }), make("kbd", { textContent: "U" })), fold,
          make("button", { onclick: () => leave() }, make("span", { textContent: "Step away" }), make("kbd", { textContent: "E" })))),
      make("div", { className: "cabBody" }, rows.slides, rows.switches, places));
    refresh();
  }
  function refresh() {
    for (const c of controls) inputs.get(c.id)?.(c.id === "crew" ? power.crew[at.id] : get(c.id) ?? 0);
    readings(power, at.id).forEach(([name, text], i) => inputs.get("read-" + i)?.(String(text), name));
    for (const { id } of stations) inputs.get("place-" + id)(power.crew[id]);
    inputs.get("alone")(stations.every(({ id }) => !power.crew[id]));
  }
  const book = () => {
    api.still();
    held.clear();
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
  function mine(id) {
    if (!power.crew[at.id] || id === "gong" || !powerControls[at.id].some((c) => c.id === id)) return;
    power.crew[at.id] = false;
    say(`You have the ${at.name.toLowerCase()} now. Y gives them back to the ${at.crew}.`.replace(/(shaft|engine|switchboard|starter) now\. Y gives them/, "$1 now. Y gives it"), 5);
  }
  // A click on another boiler or dynamo turns the dial to it.
  function plainly(name) {
    const { id, of, n } = named(name);
    if (n && power.ctl[of] !== n) {
      mine(id);
      power.ctl[of] = n;
    }
    return id;
  }
  function set(name, v) {
    const id = plainly(name), c = controls.find((q) => q.id === id), [a, b] = c.range, key = keyOf(id, power.ctl), was = power.ctl[key];
    mine(id);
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
      if (way) mine(id);
      return hold(id, way ? 1 : 0);
    }
    if (id === "manual") return book();
    if (id === "leave") return leave();
    if (id === "crew") {
      const crew = (power.crew[at.id] = !power.crew[at.id]);
      return say(crew ? `The ${at.crew} takes over again.` : `The ${at.crew} steps back. The place is yours.`);
    }
    if (c.kind === "read") {
      if (id === "tryCocks") voices.strike("valve", 0.9, 0, at.id);
      return say(looks(power, id));
    }
    mine(id);
    if (c.kind === "dial") {
      const i = c.steps.indexOf(ctl[id]), next = c.steps[clamp(i + way, 0, c.steps.length - 1)];
      if (next === ctl[id]) return;
      letGo();
      ctl[id] = next;
      if (at.spots && choosers.includes(id)) {
        const [x, y] = [pose.x, pose.y];
        put(at.spots[next - 1]);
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
    else voices.strike(id, 0.8, 0, at.id);
  }
  function workAlone() {
    const alone = stations.every(({ id }) => !power.crew[id]);
    for (const { id } of stations) power.crew[id] = alone;
    say(alone ? "The crew is back at every place." : "The whole house is yours. The crew sits down by the stove.", 6);
  }
  function coldStart() {
    letGo();
    power.cold();
    for (const { id } of stations) power.crew[id] = false;
    $("cabWreck").hidden = true;
    say("The fires are banked and nothing turns. Begin at the boilers. (1) The power book tells the whole way. (U)", 10);
    api.changed();
  }

  function key(e, down) {
    if (!at) return false;
    const k = e.key.toLowerCase(), c = controls.find((q) => q.keys.some((x) => code(x) === k));
    // A key let go counts in any case, or what it held would run on.
    if (!down) {
      held.delete(k);
      held.delete("look" + k);
      caught.delete(k);
      if (c?.kind === "hold") { work(c.id, false); e.preventDefault(); }
      return true;
    }
    if (pose.photo || e.metaKey || e.altKey || e.ctrlKey || document.querySelector("dialog[open]")) return false;
    if (e.target.closest?.("#settings")) return false;
    if (e.shiftKey && k.startsWith("arrow")) { held.add("look" + k); e.preventDefault(); return true; }
    if (c || ["w", "a", "s", "d"].includes(k) || k.startsWith("arrow")) {
      e.preventDefault();
      if (e.target instanceof HTMLElement && e.target.closest("#cab")) e.target.blur();
    }
    if (["w", "a", "s", "d"].includes(k) || c?.kind === "slide") { held.add(k); api.invalidate(); return true; }
    // Held down, an arrow runs along the dial. From machine to machine one goes step by step.
    if (c?.kind === "dial") { if (!e.repeat || (!at.spots && (turned = !turned))) work(c.id, code(c.keys[0]) === k ? 1 : -1); return true; }
    if (e.repeat) return true;
    if (c) work(c.id, true);
    else if (stations[+k - 1]) take(stations[+k - 1]);
    else if (k === "x") workAlone();
    else if (k === "n") coldStart();
    else if (k === "h") $("cab").hidden = !$("cab").hidden;
    else if (["escape", "0"].includes(k)) return false;
    return true;
  }

  // --- Hands on the machines themselves. ---
  let slack = 0;
  const grips = hands({
    viewer, canvas, control, work,
    model: () => at && model && !pose.photo ? reach : null,
    pull(c, dx, dy) {
      const { id } = named(c.id);
      if (c.kind === "slide") return set(c.id, power.ctl[named(c.id).n ? c.id : keyOf(id, power.ctl)] - dy / (c.range[0] < 0 ? 130 : 190));
      slack += dx - dy;
      const n = Math.trunc(slack / 24);
      if (n) work(c.id, Math.sign(n));
      slack -= n * 24;
    },
    invalidate: api.invalidate, far: 3.4,
  });
  // Only what belongs to the place where one stands.
  const reach = { get grabs() { return model.grabs.filter((g) => control(g.name)); }, get hot() { return model.hot; } };

  // --- What the crew says. ---
  function say(text, hold = 4.5) {
    notice = text ? { text, until: clock + hold } : null;
    word();
  }
  function word() {
    crewWord(say, power.wrecked && at ? "" : notice && notice.until > clock ? notice.text : at ? alarm(power, at.id) || advice(power, at.id) || "" : "");
  }
  function hear() {
    for (const [type, detail] of power.take()) {
      voices.hear(type, detail);
      if (!at) continue;
      if (type === "wreck") mourn();
      else {
        const text = events(power, type, detail);
        if (text) say(text, 6);
      }
    }
  }
  function mourn() {
    const [title, text] = wrecks[power.wrecked.what];
    const mend = () => { power.mend(); $("cabWreck").hidden = true; api.changed(); };
    $("cabWreck").replaceChildren(make("h3", { textContent: title }), make("p", { textContent: text }),
      make("div", { className: "choices" }, make("button", { textContent: "Mend it and go on", onclick: mend }), make("button", { className: "plain", textContent: "Step away", onclick: () => { mend(); leave(); } })));
    $("cabWreck").hidden = false;
  }

  // Standing at a place: a step to either side, and looking round with the keys.
  function ride(dt) {
    const k = (x) => +held.has(x), f = k("w") - k("s"), r = k("d") - k("a");
    if (f || r) {
      const d = (dt * 1.5) / max(1, hypot(f, r)), c = cos(pose.yaw), s = sin(pose.yaw), dx = d * (c * f + s * r), dy = d * (s * f - c * r);
      for (const [x, y] of [[pose.x + dx, pose.y + dy], [pose.x + dx, pose.y], [pose.x, pose.y + dy]])
        if (hypot(x - home[0], y - home[1]) < STRAY && terrain().clear(pose.x, pose.y, x, y)) {
          Object.assign(pose, { x, y, z: terrain().height(x, y) });
          break;
        }
      api.invalidate();
    }
    const turn = k("lookarrowleft") - k("lookarrowright"), nod = k("lookarrowup") - k("lookarrowdown");
    if (turn || nod) api.rotate(pose.yaw + turn * dt * 1.5, clamp(pose.pitch + nod * dt, -1.3, 1.32));
  }

  function offer(station, passing = false) {
    if (!passing) called = clock + 8;
    else if (clock < called) return;
    beckon(offer, station && !at ? greetings[station.id][0] : "", () => {
      // Whoever comes to one of several machines wants that one.
      if (station.spots) {
        const [s, l] = inside(pose.x, pose.y), far = (p) => hypot(p[0] - s, p[1] - l);
        const n = station.spots.reduce((a, p, i) => (far(p) < far(station.spots[a]) ? i : a), 0);
        power.ctl[powerControls[station.id][0].id] = n + 1;
      }
      take(station);
    });
  }
  // The place one has walked up to: close by, and more or less in front.
  function closest() {
    let best = null, least = 1.9;
    const [s, l] = inside(pose.x, pose.y);
    for (const station of stations)
      for (const [a, b, z] of station.spots ?? [station.at]) {
        if (abs(pose.z - FLOOR - z) > 0.6) continue;
        const far = hypot(s - a, l - b) + 0.25 * abs(wrap(pose.yaw - SITE.angle - station.look[0]));
        if (far < least) { least = far; best = station; }
      }
    return best;
  }

  const sounds = (dt, far) => model?.ready && voices.update(power, model.places, model.group.matrixWorld, dt, clock, { far, at: at?.id ?? null });
  return {
    power, take, leave, key, stands,
    extend: walk.extend,
    get model() { return model; },
    get aboard() { return at; },
    get lively() { return near; },
    // Whether one is under its roof, where the floors count and not the streets.
    get within() { return stands() && distance(pose.x, pose.y, pose.z) === 0; },
    release() {
      held.clear();
      caught.clear();
      letGo();
    },
    has: (id) => stations.some((s) => s.id === id),
    show(id) {
      const station = stations.find((s) => s.id === id);
      if (!station) return;
      if (!stands()) when.set(FULL);
      take(station);
    },
    // A click on a machine from the floor.
    pick(hit) {
      let o = hit?.object;
      while (o && o !== model?.group) o = o.parent;
      if (!o || landing(hit, terrain())) return false;
      const [s, l] = inside(hit.point.x, -hit.point.z), z = hit.point.y - FLOOR;
      let best = null, least = 4;
      for (const station of stations) for (const [a, b, c] of station.spots ?? [station.at]) {
        const far = hypot(a - s, b - l) + (z < c - 0.2 || z > c + 3.3 ? 9 : 0);
        if (far < least) { least = far; best = station; }
      }
      if (best) offer(best);
      return true;
    },
    // Called every frame. Tells whether the picture has changed.
    step(dt, now) {
      const its = stands(), far = distance(pose.x, pose.y, pose.z), here = its && !pose.photo && far < 170;
      if (!its && at) leave();
      near = false;
      if (model) model.group.visible = here && far < SEEN && model.ready;
      dark.visible = its && !model?.group.visible;
      if (!here) {
        sounds(dt, Infinity);
        beckon(offer, "");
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
      const lively = at || far < RUN && !reducedMotion.matches;
      let moved = false;
      shown += dt;
      if (at) {
        for (const c of controls) {
          if (c.kind !== "slide") continue;
          const [up, down] = c.keys.map((k) => +(held.has(code(k)) && !caught.has(code(k)))), way = up - down;
          if (!way) continue;
          const was = get(c.id), v = was + way * c.rate * dt;
          // The lever stays in the middle until the key is pressed afresh.
          if (c.detent && was * v < 0) { set(c.id, 0); caught.add(code(c.keys[way > 0 ? 0 : 1])); }
          else set(c.id, v);
        }
        ride(dt);
      }
      if (lively || restless > 0) {
        power.step(dt);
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
        word();
        if (at) refresh();
        else offer(far < 1 && !document.querySelector("dialog[open]") ? closest() : null, true);
      }
      if (whole && model.shade(viewer.software ? 40 : 5, dt)) moved = true;
      sounds(dt, far);
      return moved;
    },
  };
}

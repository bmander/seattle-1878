import * as T from "three";
import { gaugeRow, hands, make, panelRows, partOf } from "../machinery/hands.js";
import { byKey, clearPanel, crew, folding, keyboard, offers, tool } from "../machinery/post.js";
import { lookRound, stray } from "../machinery/seat.js";
import { landing } from "../hop.js";
import { when } from "../time.js";
import { covers, station } from "./darkDoors.js";
import { Machine } from "./machine.js";
import { music } from "./music.js";
import { file, records } from "./records.js";
import { distance, stands as open, storey, towerFloors, within } from "./towerFloors.js";
import { towerModel } from "./towerModel.js";
import { angle, FLOOR, inside, outside, stand } from "./towerPlan.js";
import { horn } from "./victrola.js";
// Going up the tower of the Stetson and Post Block, and playing the records in the little room
// under its bell. The house is drawn from within only while somebody is near. The way of
// hotel/visiting.js, and at the machine that of exchange/operating.js.
const { floor, hypot, max, min } = Math, $ = (id) => document.getElementById(id);
const BUILD = 45, SEEN = 40, CLOSE = 4, HEARD = 90; // metres from the house: built, drawn, its lamps flicker, the music heard
const OPEN = 1885; // the date of ?station=, if the slider has none with the house
const stands = (year = when.now) => open(year);
// What the floors leave of the music on every storey, and its top in Hz.
const THROUGH = [[0.1, 900], [0.18, 1400], [0.34, 2600], [0.62, 5000], [1, 12000], [0.07, 700]];

export const controls = [
  { id: "turn", name: "Turntable", keys: ["Space"], kind: "switch", does: "Lets go of the brake, or sets it. The platter turns 78 times a minute." },
  { id: "needle", name: "Needle", keys: ["N"], kind: "switch", does: "Lowers the needle into the groove, or lifts it out." },
  { id: "crank", name: "Wind", keys: ["C"], kind: "hold", does: "Hold it, and the crank winds the spring. A full one plays about three sides. As it runs down the music sinks." },
  { id: "doors", name: "Doors", keys: ["O"], kind: "switch", does: "The two doors before the horn are all that it has for loud and soft." },
  { id: "leave", name: "Step away", keys: ["E"], kind: "press", head: true, does: "Go on through the room. The record plays on." },
];
const plain = Object.fromEntries(controls.map((c) => [c.id, c]));
const sides = records.map((r, i) => ({ id: `record-${i + 1}`, name: r.title, keys: [String(i + 1)], kind: "press", does: `${r.by}. ${r.of[0].toUpperCase()}${r.of.slice(1)}. Recorded ${r.day === String(r.year) ? "in " : ""}${r.day}${r.n ? `, Victor ${r.n}` : ""}.` }));
const clockwork = (s) => `${floor(s / 60)}:${String(floor(s % 60)).padStart(2, "0")}`;

// dark: what closes the openings while nothing is drawn within, if it is there already.
export function listening({ viewer, terrain, pose, canvas, reducedMotion, sound, api, dark = covers(viewer.scene) }) {
  const machine = new Machine(), voice = music(sound, file), floors = towerFloors(pose, () => when.now), held = new Set();
  const calls = offers(() => clock, true), fold = folding(), home = outside(...stand.at), place = new T.Vector3();
  let model = null, at = null, inputs = new Map(), clock = 0, tick = 0, shown = 0, near = false, crank = 0, moving = false;
  { const [x, y] = outside(horn[0], horn[1]); place.set(x, FLOOR + horn[2], -y); }

  // --- Standing before the machine, and going away from it. ---
  function take() {
    if (pose.photo || !stands() || at) return;
    model ??= towerModel(viewer.scene, api.invalidate);
    while (model.grow());
    held.clear();
    grips.let();
    api.still();
    api.zoom(0.8);
    at = stand;
    api.fly();
    Object.assign(pose, { x: home[0], y: home[1], z: FLOOR + stand.at[2], yaw: angle + Math.PI / 2 + stand.turn, pitch: stand.pitch });
    api.spot(...home);
    api.changed();
    panel();
    document.querySelector("main").classList.add("aboard");
    calls.end();
    say(machine.record ? "The Victrola. The figures 1 to 8 put on another record." : "A Victrola, which has no business here before 1906. The figures 1 to 8 put on a record. They stand in the rack to your right.", 9);
  }
  function leave(quiet = false) {
    if (!at) return;
    crank = 0;
    at = null;
    held.clear();
    grips.let();
    clearPanel();
    hush();
    api.zoom(1);
    api.forget("station");
    api.changed();
    if (!quiet) calls.wait(2);
  }

  // --- The panel. ---
  function panel() {
    const box = $("cab"), rows = panelRows(controls, { set() {}, work, text: () => "" }), gauges = make("div", { className: "gauges" });
    inputs = rows.inputs;
    box.hidden = false;
    for (const [id, name] of [["spring", "Spring"], ["speed", "Turns a minute"], ["side", "Side"]]) gauges.append(gaugeRow(inputs, id, name));
    const list = make("div", { className: "switches" });
    records.forEach((r, i) => {
      const button = tool(`${r.title}, ${r.year}`, i + 1, () => { work(sides[i].id, true); button.blur(); }, { title: sides[i].does });
      inputs.set(sides[i].id, (v) => button.setAttribute("aria-pressed", v));
      list.append(button);
    });
    box.replaceChildren(
      make("div", { className: "cabHead" }, make("strong", { textContent: "The Victrola" }), gauges, make("div", { className: "cabTools" }, fold.button(box), tool(plain.leave.name, "E", () => leave(), { title: plain.leave.does }))),
      make("div", { className: "cabBody" }, list, rows.switches));
    refresh();
  }
  function refresh() {
    const { record } = machine, value = { turn: !machine.brake, needle: machine.down, crank, doors: machine.doors };
    for (const [id, v] of Object.entries(value)) inputs.get(id)?.(v);
    records.forEach((r, i) => inputs.get(sides[i].id)?.(r === record));
    inputs.get("read-spring")?.(`${Math.round(machine.spring * 100)} %`);
    inputs.get("read-speed")?.(String(Math.round(machine.rpm)));
    inputs.get("read-side")?.(record ? `${clockwork(machine.at)} of ${clockwork(machine.long)}` : "none");
  }

  // --- Hands. ---
  function work(id, down) {
    if (!at) return;
    api.invalidate();
    if (id === "crank") return void (crank = down ? 1 : 0);
    if (!down) return;
    if (id === "leave") return leave();
    if (id === "doors") return void (machine.doors = !machine.doors);
    if (id === "turn") return machine.brake ? spin() : machine.stop();
    if (id === "needle") {
      if (machine.down) return machine.up();
      if (!machine.record) return say("There is no record on it yet. The figures 1 to 8 put one on.");
      if (machine.brake) spin();
      return void machine.lower();
    }
    if (id.startsWith("record-")) {
      const record = records[id.slice(7) - 1];
      machine.play(record, voice.long(record) || undefined);
      if (!sound()) return say("The sound of the walk is off. Turn it on with the speaker below, and you hear the record.", 7);
      return say(`${record.title}, ${record.by}, ${record.year}.`, 6);
    }
  }
  function spin() {
    if (machine.spring < 0.01) return say("The spring has run down. Hold C and wind it.");
    machine.start();
  }
  const control = (name) => plain[name] ?? sides.find((s) => s.id === name), all = [...controls, ...sides];
  const keys = keyboard({ pose, held, work, stir: api.invalidate, free: ["escape"], find: (k) => byKey(all, k), dial() {} });
  const key = (e, down) => (at ? keys(e, down) : false);
  const grips = hands({
    viewer, canvas, control, work, pull() {}, invalidate: api.invalidate, far: 2.2,
    model: () => (at && model && !pose.photo ? model : null),
  });

  // --- What is said. ---
  const { say, word, hush } = crew({ clock: () => clock, advice: () => at && advice() });
  function advice() {
    const { record } = machine;
    if (!record) return "Choose a record, 1 to 8.";
    if (machine.waiting) return "The record is coming.";
    if (machine.spring < 0.01) return "The spring has run down. Hold C to wind it.";
    if (machine.spring < 0.08 && machine.down) return "The spring is nearly down. Hold C to wind it.";
    return "";
  }
  function tell(news) {
    if (!at) return;
    if (news.includes("wound")) say("You wind the spring, and put it on.", 3);
    if (news.includes("full")) say("The spring is wound.", 3);
    if (news.includes("end")) say("The end of the side. Another? 1 to 8.", 7);
  }

  const beside = () => storey(pose.x, pose.y, pose.z) === 4 && hypot(pose.x - home[0], pose.y - home[1]) < 1.7;
  function offer(there, passing = false) { calls.make(there && !at ? "Play the Victrola" : "", take, passing); }
  // How the music comes to where one is.
  function hearing() {
    const far = hypot(pose.x - place.x, pose.y + place.z, pose.z + 1.67 - place.y);
    if (!stands() || pose.photo || far > HEARD) return { place, far, loud: 0, top: 1000 };
    if (within(pose.x, pose.y, pose.z)) { const [share, top] = THROUGH[storey(pose.x, pose.y, pose.z)]; return { place, far, loud: 1.1 * share * min(1, 1.2 / max(0.4, far)) ** 0.6, top }; }
    // Outside it comes through the round lights alone.
    return { place, far, loud: 0.34 * min(1, 9 / far) ** 1.3 * (1 - far / HEARD), top: 2400 };
  }

  return {
    machine, take, leave, key, stands, extend: floors.extend,
    get model() { return model; },
    get aboard() { return at; },
    get lively() { return near && !viewer.software; },
    get within() { return stands() && within(pose.x, pose.y, pose.z); },
    release() { held.clear(); crank = 0; },
    has: (id) => id === station,
    show() {
      if (!stands()) when.set(OPEN);
      take();
    },
    // A click on the machine or its records from the floor.
    pick(hit) {
      if (!partOf(hit, model?.group) || landing(hit, terrain())) return false;
      const [x, y] = inside(hit.point.x, -hit.point.z);
      if (hit.point.y > FLOOR + 12.2 && hypot(x - stand.at[0], y - stand.at[1]) < 1.5) offer(true);
      return true;
    },
    // Called every frame. Tells whether the picture has changed.
    step(dt, now) {
      const its = stands(), far = distance(pose.x, pose.y, pose.z), here = its && !pose.photo, still = !!document.querySelector("dialog[open]");
      if (!its && at) leave();
      if (model) model.group.visible = here && far < SEEN && model.ready;
      dark.visible = its && !model?.group.visible;
      near = here && far < CLOSE;
      let turning = false;
      if (!still) {
        turning = machine.step(dt, crank);
        if (!its && machine.record) machine.put(null);
      }
      const news = machine.take();
      if (machine.record || crank || news.length || voice.playing) {
        voice.update(machine, { ...hearing(), cranking: crank && machine.spring < 1, still }, dt, news);
        if (machine.down && voice.state(machine.record) === "missing") {
          machine.up(), machine.stop(), machine.waiting = false;
          if (at) say("The record did not come over the wire. Try it once more.", 6);
        }
      }
      tell(news);
      if (!here || far > BUILD) { calls.end(); return false; }
      model ??= towerModel(viewer.scene, api.invalidate);
      if (model.grow()) {
        if (model.ready) model.show(machine, clock, 1);
        return true;
      }
      if (still) return false;
      clock += dt;
      shown += dt;
      let moved = far < SEEN && model.shade(viewer.software ? 40 : 5, dt);
      if (at) {
        if (stray({ pose, held, home, terrain: terrain() }, dt)) { api.spot(pose.x, pose.y); moved = true; }
        lookRound({ pose, held, rotate: api.rotate }, dt);
      }
      const due = now >= tick, calm = reducedMotion.matches, stir = turning || model.parts.victrola.swinging, inRoom = at || storey(pose.x, pose.y, pose.z) === 4 && near;
      if (far < SEEN && (stir && inRoom && !viewer.software || due && (stir || moving || near && !calm))) {
        model.show(machine, calm ? 0 : clock, min(0.2, shown));
        shown = 0;
        moved ||= !viewer.software || !!at || moving !== stir;
        moving = stir;
      }
      if (due) {
        tick = now + (viewer.software ? 250 : 60);
        word();
        if (at) refresh();
        else offer(!still && beside(), true);
      }
      return moved;
    },
  };
}

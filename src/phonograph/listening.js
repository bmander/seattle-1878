import * as T from "three";
import { gaugeRow, hands, make, panelRows, partOf } from "../machinery/hands.js";
import { byKey, clearPanel, crew, folding, keyboard, offers, reach, showPanel, tool } from "../machinery/post.js";
import { lookRound } from "../machinery/seat.js";
import { landing } from "../hop.js";
import { when } from "../time.js";
import { workplaces } from "../workplaces.js";
import { covers, leads } from "./darkDoors.js";
import { Machine } from "./machine.js";
import { music } from "./music.js";
import { cylinders, file, foils, kindAt, stock } from "./records.js";
import { distance, stands as open, storey, towerFloors, within } from "./towerFloors.js";
import { towerModel } from "./towerModel.js";
import { angle, FLOOR, inside, outside, stand } from "./towerPlan.js";
import { horn } from "./phonographs.js";
// Going up the tower of the Stetson and Post Block, and playing what there is to hear in the
// little room under its bell. The house is drawn from within only while somebody is near. The way of
// hotel/visiting.js, and at the machine that of exchange/operating.js.
const { floor, hypot, max, min } = Math, $ = (id) => document.getElementById(id);
const BUILD = 45, SEEN = 40, CLOSE = 4, HEARD = 90; // metres from the house: built, drawn, its lamps flicker, the music heard
const OPEN = 1903.2; // the date of ?station=, if the rule has none with the house: all the cylinders are out
const stands = (year = when.now) => open(year);
// What the floors leave of the music on every storey, and its top in Hz.
const THROUGH = [[0.1, 900], [0.18, 1400], [0.34, 2600], [0.62, 5000], [1, 12000], [0.07, 700]];

// The two machines: what they are called, and what one can do with them.
export const machines = {
  foil: {
    name: "The tinfoil phonograph", gauges: [["speed", "Turns a minute"], ["side", "Foil"]],
    greeting: "A tinfoil phonograph. 1 puts on the only sheet of foil that is left, and turns the crank.",
    choose: "Put on the foil with 1.", end: "That is all there is on the foil. 1 plays it again.",
    controls: [
      { id: "turn", name: "Crank", keys: ["Space"], kind: "switch", does: "Turns the crank with a steady hand, or lets it be. There is no spring. The voice goes up and down with the hand." },
      { id: "needle", name: "Mouthpiece", keys: ["N"], kind: "switch", does: "Leans the mouthpiece with its point against the foil, or takes it away." },
    ],
  },
  wax: {
    name: "The Home Phonograph", gauges: [["spring", "Spring"], ["speed", "Turns a minute"], ["side", "Cylinder"]],
    greeting: "An Edison Home Phonograph. The figures put on a cylinder. They stand in their boxes to your right.",
    choose: "Choose a cylinder by its figure.", end: "The end of the cylinder. Another?",
    controls: [
      { id: "turn", name: "Motor", keys: ["Space"], kind: "switch", does: "Lets go of the brake, or sets it. A cylinder of brown wax turns about 130 times a minute, a black one 160 times." },
      { id: "needle", name: "Reproducer", keys: ["N"], kind: "switch", does: "Lowers the reproducer onto the cylinder, or lifts it off." },
      { id: "crank", name: "Wind", keys: ["C"], kind: "hold", does: "Hold it, and the crank winds the spring. As it runs down the music sinks." },
    ],
  },
};
// The records, by the key that puts them on.
const entry = (r, i) => ({ id: `record-${i + 1}`, record: r, name: r.title, keys: [String(i + 1)], kind: "press", does: `${r.by}. ${r.of}. Recorded ${r.when}${r.n ? `, ${r.maker} ${r.n}` : ""}.` });
const shelves = { foil: foils.map(entry), wax: cylinders.map(entry) };
const visible = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
// As a place for machinery/post.js. Its room is small, and one stands close.
const machinePlace = { at: stand.at, look: [Math.PI / 2 + stand.turn, stand.pitch], near: 1.2 };
const clockwork = (s) => `${floor(s / 60)}:${String(floor(s % 60)).padStart(2, "0")}`;

// dark: what closes the openings while nothing is drawn within, if it is there already.
export function listening({ viewer, terrain, pose, canvas, reducedMotion, sound, api, dark = covers(viewer.scene) }) {
  const machine = new Machine(kindAt(when.now)), voice = music(sound, file), floors = towerFloors(pose, () => when.now), held = new Set();
  const calls = offers(() => clock, true), fold = folding(), home = outside(...stand.at), place = new T.Vector3(), me = {};
  let model = null, at = null, inputs = new Map(), clock = 0, tick = 0, shown = 0, near = false, crank = 0, moving = false, there = stock(when.now), kept = "";
  { const [x, y] = outside(horn[0], horn[1]); place.set(x, FLOOR + horn[2], -y); }
  const its = () => machines[machine.kind];
  // What stands in the rack in this year. The keys of the records are the same in every year.
  const shelf = () => shelves[machine.kind].filter((s) => there.includes(s.record));
  const figures = () => { const n = shelf().length; return n > 1 ? `The figures 1 to ${n}` : "The figure 1"; };
  // The rule of years changes what is there, even while somebody stands before it.
  function restock() {
    const year = when.now, now = stock(year), name = `${kindAt(year)} ${now.length}`;
    if (name === kept) return false;
    const other = machine.become(kindAt(year));
    kept = name;
    there = now;
    if (machine.record && !there.includes(machine.record)) machine.put(null);
    grips.let();
    if (at) {
      crank = 0;
      panel();
      if (other) say(its().greeting, 9);
    }
    return true;
  }

  // The whole house at once, for whoever comes by a link.
  function raise() {
    model ??= towerModel(viewer.scene, api.invalidate, floors.doors);
    while (model.grow());
    restock();
    model.show(machine, clock, 1, there);
  }
  // --- Coming to the machine, and going away from it. The record plays on. ---
  // By a link or a click one is there at once.
  function go() {
    if (pose.photo || !stands()) return;
    raise();
    api.still();
    api.fly();
    Object.assign(pose, { x: home[0], y: home[1], z: FLOOR + stand.at[2], yaw: angle + Math.PI / 2 + stand.turn, pitch: stand.pitch });
    api.spot(...home);
    api.changed();
    calls.wait(0);
    calls.end();
    come();
  }
  function come() {
    if (at) return;
    at = machinePlace;
    panel();
    say(machine.record ? `${its().name}. ${figures()} ${there.length > 1 ? "put" : "puts"} on another record.` : its().greeting, 9);
  }
  function leave() {
    if (!at) return;
    crank = 0;
    at = null;
    held.clear();
    grips.let();
    clearPanel(me);
    hush();
    api.forget("station");
    api.invalidate();
  }

  // --- The panel. ---
  function panel() {
    const rows = panelRows(its().controls, { set() {}, work, text: () => "" }), gauges = make("div", { className: "gauges" });
    inputs = rows.inputs;
    for (const [id, name] of its().gauges) gauges.append(gaugeRow(inputs, id, name));
    const list = make("div", { className: "switches" });
    for (const { id, record: r, keys: [figure], does } of shelf()) {
      const button = tool(`${r.title}, ${r.year}`, figure, () => { work(id, true); button.blur(); }, { title: does });
      inputs.set(id, (v) => button.setAttribute("aria-pressed", v));
      list.append(button);
    }
    showPanel(me,
      make("div", { className: "cabHead" }, make("strong", { textContent: its().name }), gauges, make("div", { className: "cabTools" }, fold.button($("cab")))),
      make("div", { className: "cabBody" }, list, rows.switches));
    refresh();
  }
  function refresh() {
    const { record } = machine, value = { turn: !machine.brake, needle: machine.down, crank };
    for (const [id, v] of Object.entries(value)) inputs.get(id)?.(v);
    for (const s of shelf()) inputs.get(s.id)?.(s.record === record);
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
    if (id === "turn") return machine.brake ? spin() : machine.stop();
    if (id === "needle") {
      if (machine.down) return machine.up();
      if (!machine.record) return say(its().choose);
      if (machine.brake) spin();
      return void machine.lower();
    }
    if (id.startsWith("record-")) {
      const record = shelf().find((s) => s.id === id)?.record;
      if (!record) return;
      machine.play(record, voice.long(record) || undefined);
      if (!sound()) return say("The sound of the site is off. Turn it on with the speaker below, and you hear the record.", 7);
      return say(`${record.title}, ${record.by}, ${record.when}.`, 6);
    }
  }
  function spin() {
    if (!machine.byHand && machine.spring < 0.01) return say("The spring has run down. Hold C and wind it.");
    machine.start();
  }
  const all = () => [...its().controls, ...shelf()], control = (name) => all().find((c) => c.id === name);
  const keys = keyboard({ pose, held, work, stir: api.invalidate, find: (k) => byKey(all(), k), dial() {} });
  const key = (e, down) => (at ? keys(e, down) : false);
  const grips = hands({
    viewer, canvas, control, work, pull() {}, invalidate: api.invalidate, far: 2.2,
    // A hand finds only what is there in this year.
    model: () => (at && model && !pose.photo ? { hot: model.hot, grabs: model.grabs.filter(visible) } : null),
  });

  // --- What is said. ---
  const { say, word, hush } = crew({ clock: () => clock, advice: () => at && advice() });
  function advice() {
    const { record } = machine;
    if (!record) return its().choose;
    if (machine.waiting) return "The record is coming.";
    if (machine.byHand) return "";
    if (machine.spring < 0.01) return "The spring has run down. Hold C to wind it.";
    if (machine.spring < 0.08 && machine.down) return "The spring is nearly down. Hold C to wind it.";
    return "";
  }
  function tell(news) {
    if (!at) return;
    if (news.includes("wound")) say("You wind the spring, and put it on.", 3);
    if (news.includes("full")) say("The spring is wound.", 3);
    if (news.includes("end")) say(its().end, 7);
  }

  function offer(there, passing = false) { calls.make(there && !at ? "Play the phonograph" : "", go, passing); }
  // Whether it is within reach now.
  function attend() {
    if (!workplaces.riding && reach([machinePlace], [...inside(pose.x, pose.y), pose.z - FLOOR], pose.yaw - angle, at)) come();
    else leave();
  }
  // How the music comes to where one is.
  function hearing() {
    const far = hypot(pose.x - place.x, pose.y + place.z, pose.z + 1.67 - place.y);
    if (!stands() || pose.photo || far > HEARD) return { place, far, loud: 0, top: 1000 };
    if (within(pose.x, pose.y, pose.z)) { const [share, top] = THROUGH[storey(pose.x, pose.y, pose.z)]; return { place, far, loud: 1.1 * share * min(1, 1.2 / max(0.4, far)) ** 0.6, top }; }
    // Outside it comes through the round lights alone.
    return { place, far, loud: 0.34 * min(1, 9 / far) ** 1.3 * (1 - far / HEARD), top: 2400 };
  }

  return {
    machine, go, raise, leave, key, stands, extend: floors.extend,
    get model() { return model; },
    get aboard() { return at; },
    get lively() { return near && !viewer.software; },
    get within() { return stands() && within(pose.x, pose.y, pose.z); },
    release() { held.clear(); crank = 0; },
    has: (id) => leads.includes(id),
    show() {
      if (!stands()) when.set(OPEN);
      go();
    },
    // A click on the machine or its records from the floor.
    pick(hit) {
      if (!partOf(hit, model?.group)) return false;
      if (floors.doors.toggle(hit.object)) {
        api.invalidate();
        return true;
      }
      const note = hit.object.parent.userData.note;
      if (note) {
        say(note, 8);
        api.invalidate();
        return true;
      }
      if (landing(hit, terrain())) return false;
      const [x, y] = inside(hit.point.x, -hit.point.z);
      if (hit.point.y > FLOOR + 12.2 && hypot(x - stand.at[0], y - stand.at[1]) < 1.5) offer(true);
      return true;
    },
    // Called every frame. Tells whether the picture has changed.
    step(dt, now) {
      const built = stands(), far = distance(pose.x, pose.y, pose.z), here = built && !pose.photo, still = !!document.querySelector("dialog[open]");
      if (!here || far > BUILD) leave();
      const changed = built && restock();
      if (model) model.group.visible = here && far < SEEN && model.ready;
      model?.parts.neighbours?.focus(within(pose.x, pose.y, pose.z) ? inside(pose.x, pose.y)[0] : null);
      dark.visible = built && !model?.group.visible;
      near = here && far < CLOSE;
      let turning = false;
      if (!still) {
        turning = machine.step(dt, crank);
        if (!built && machine.record) machine.put(null);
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
      if (!here || far > BUILD) { calls.end(); hush(); return false; }
      model ??= towerModel(viewer.scene, api.invalidate, floors.doors);
      if (model.grow()) {
        if (model.ready) model.show(machine, clock, 1, there);
        return true;
      }
      if (still) return false;
      clock += dt;
      shown += dt;
      let moved = far < SEEN && model.shade(viewer.software ? 40 : 5, dt);
      if (floors.doors.step(dt, ...inside(pose.x, pose.y), pose.z - FLOOR, reducedMotion.matches)) moved = true;
      if (changed) model.show(machine, clock, 0, there), moved = true;
      if (at) lookRound({ pose, held, rotate: api.rotate }, dt);
      const due = now >= tick, calm = reducedMotion.matches, stir = turning, inRoom = at || storey(pose.x, pose.y, pose.z) === 4 && near;
      if (far < SEEN && (stir && inRoom && !viewer.software || due && (stir || moving || near && !calm))) {
        model.show(machine, calm ? 0 : clock, min(0.2, shown), there);
        shown = 0;
        moved ||= !viewer.software || !!at || moving !== stir;
        moving = stir;
      }
      if (due) {
        tick = now + (viewer.software ? 250 : 60);
        attend();
        word();
        if (at) refresh();
        offer(false, true);
      }
      return moved;
    },
  };
}

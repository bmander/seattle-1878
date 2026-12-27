import { distance, outside } from "../exchange/exchangeFloors.js";
import { MPH } from "../engines/engines.js";
import { inventory, money } from "../inventory.js";
import { gaugeRow, make, panelRows, partOf } from "../machinery/hands.js";
import { byKey, clearPanel, crew, folding, keyboard, offers, push as slide, showPanel } from "../machinery/post.js";
import { lookRound } from "../machinery/seat.js";
import { shop } from "../machinery/workshop.js";
import { holds } from "../machinery/floors.js";
import { clamp, mix, smooth, wrap } from "../maths.js";
import { stands as roomStands } from "../exchange/exchangePlan.js";
import { sea } from "../tide.js";
import { dayOf, when } from "../time.js";
import { workplaces } from "../workplaces.js";
import { barGrip } from "./barGrip.js";
import { Bicycle, edge, WALLED } from "./bicycle.js";
import { bicycleModel } from "./bicycleModel.js";
import { bicycleAt } from "./bicycles.js";
import { bicycleSounds } from "./bicycleSound.js";
import { Guide, needed, USUAL } from "./guide.js";
import { inRuin, leansOn, rack, ruinModel } from "./leaning.js";
import { Round } from "./round.js";
import { COUNTER, early, floor, LETTER, OPENED, stands } from "./telegraphPlan.js";
// The bicycle at Second and Cherry, and carrying telegrams for the Western Union.
//
// In every year a bicycle leans at the southwest corner, one of its time: bicycles.js has them all,
// and leaning.js what each leans against. It is there for anybody who walks by. Nobody takes it
// to another day. Whoever has it in hand stays on this one, and whoever goes without it finds
// another at the corner, wherever they left the first.
//
// From 1887 on there are telegrams as well: the counter, the houses of the town, and the
// counter again. round.js knows what one carries, bicycle.js what the
// machine can do, barGrip.js has the hand that rides it, and guide.js knows where that hand
// should be. One can also push it up the hills, leave it leaning, or jump off and run after it.
const { abs, atan2, ceil, cos, hypot, max, min, round, sign, sin } = Math;
const $ = (id) => document.getElementById(id);
const DOOR = 4.5, GRASP = 2, SEEN = 160; // metres: from which one hands over, takes the bicycle, sees it
const BESIDE = [-0.42, 0.52]; // the rear wheel from the feet of whoever pushes it: ahead, and to the left
const LIES = 2; // seconds on the ground after a fall
const SWIMS = 3.5, SINKS = [0.6, 1.3], CHIN = 0.35, WADES = 0.25; // seconds in the bay, m/s and metres down for the bicycle, the eye over the water, and how deep one can still ride through it
const STEPS = 1.2; // metres a second up to which one steps off. Beyond that one jumps
const RUNS = 4.5, STUMBLES = 3.5; // m/s² with which one comes to a stand after a jump, and m/s from which one goes down
const falls = { wall: "A collision", step: "A high step", slid: "A skid", tipped: "A tumble", header: "Over the bar", bay: "Into the bay" };
const controlsOf = (kind) => [
  { id: "brake", name: "Brake", kind: "hold", keys: ["Space"], does: kind.brake },
  { id: "left", name: "Bend left", kind: "hold", keys: ["A"], does: "The dot leads into a bend to the left for as long as this is held" },
  { id: "right", name: "Bend right", kind: "hold", keys: ["D"], does: "The dot leads into a bend to the right for as long as this is held" },
  { id: "help", name: "Balance help", kind: "slide", keys: ["↑", "↓"], range: [0, 1], rate: 0.4, does: `None: the hand has the bar and the ${kind.afoot ? "feet" : "pedals"}. Full: the hand only says left or right, faster or slower` },
];
const STORE = "sea1878.balance.v1";

export function messenger({ viewer, canvas, terrain, pose, reducedMotion, sound, api, stock = inventory }) {
  let kind = bicycleAt(when.goal), machine = new Bicycle(kind), guide = new Guide(machine), controls = controlsOf(kind);
  const work = new Round(stock), sounds = bicycleSounds(sound), calls = offers(() => clock), fold = folding(), me = {};
  // Where it stands: the rear wheel on the ground, and the way it faces. hold tells who has it.
  const bike = {};
  // hold is none, led, riding, or loose while it rolls without anybody. lies is 1 when it lies on
  // its left side, -1 on its right.
  let hold = "none", fresh = false, model = null, letter = null, clock = 0, tick = 0, inputs = new Map(), z = 0, level = 0, moving = false, down = null, told = "", was = null, jolt = 0, gone = 0, last = null, jump = null, dry = null; // dry is where both wheels last stood on level ground
  let ruin = null, day = dayOf(when.goal), travels = when.travels, waits = true, up = 1; // waits while nobody has taken it from the corner, and up is 1 with the feet on it
  const held = new Set(), on = new Set();
  let help = USUAL;
  try { const kept = parseFloat(globalThis.localStorage?.getItem(STORE)); if (kept >= 0 && kept <= 1) help = kept; } catch { /* Private windows refuse storage. */ }
  function assist(v) {
    help = clamp(v);
    try { globalThis.localStorage?.setItem(STORE, help.toFixed(2)); } catch { /* It holds until the page closes. */ }
    if (hold === "riding") refresh();
  }
  const bend = () => +on.has("left") - +on.has("right");
  const grip = barGrip({ canvas, stir: api.invalidate, go: begin });

  // Nobody walks in the bay, but one can ride into it: over what the tide has laid bare, and
  // through the shallows, until the water is deep enough to have him. No deeper than that does it count as ground.
  const inBay = (x, y) => !!terrain().bay?.(x, y), bottom = (x, y) => terrain().outland?.bed?.(x, y) ?? -Infinity;
  const deepAt = (x, y) => (inBay(x, y) ? sea.level - bottom(x, y) : 0), wet = (x, y) => deepAt(x, y) > WADES;
  const ground = (x, y, other = z) => { const h = !inBay(x, y) ? terrain().height(x, y) : wet(x, y) ? sea.level - WADES : bottom(x, y); return Number.isFinite(h) ? h : other; };
  const nose = (b = bike, d = kind.base) => [b.x + d * cos(b.yaw), b.y + d * sin(b.yaw)];
  const off = (x, y) => hypot(pose.x - x, pose.y - y);
  const toBike = () => min(off(bike.x, bike.y), off(...nose()));
  const inRoom = (x, y, z) => roomStands(when.now) && distance(x, y, z) === 0, indoors = () => inRoom(pose.x, pose.y, pose.z);
  const atCounter = () => { const [x, y] = outside(...COUNTER.at); return indoors() && off(x, y) < COUNTER.reach; };
  const atDoor = () => work.due(pose.x, pose.y, when.now, DOOR);

  // The height of both wheels: where the ride has them, or on the ground.
  function show(way = 0) {
    const [u, v] = nose(), rides = hold === "loose" || hold === "riding" && !down, deep = down?.deep ?? 0, rear = rides ? machine.rear.z : ground(bike.x, bike.y) - deep, front = rides ? machine.front.z : ground(u, v, rear + deep) - deep;
    model.put({ ...bike, rear, front, gone: way, spoon: machine.spoon, crank: machine.crank });
    return [rear, front];
  }
  // Another one at the corner, right for the date.
  function home() {
    const next = bicycleAt(when.goal), { at: [x, y], yaw, tilt } = rack(when.goal, next);
    if (next !== kind) {
      const { late } = guide;
      kind = next;
      machine = new Bicycle(kind);
      guide = Object.assign(new Guide(machine), { late });
      controls = controlsOf(kind);
      model?.dispose();
      model = null;
    }
    Object.assign(bike, { x, y, yaw, lean: tilt, turn: 0.12, lies: 0 });
    machine.reset();
    hold = "none";
    jump = last = was = null;
    waits = true;
    if (model) show();
  }
  home();
  // Whoever has it, and is not in a photograph, stays on its day.
  when.guard((to) => {
    if (pose.photo || to === day || hold !== "led" && hold !== "riding") return false;
    say(`The ${kind.name} cannot come along to another day. ${hold === "led" ? "Lean it somewhere first, with B" : "Get off first, with E, and lean it somewhere, with B"}. On every other day one waits at Second and Cherry.`, 9);
    api.invalidate();
    return true;
  });
  // What the date does to it. The nights that pass leave it where it is, unless it still waits at the
  // corner: then it is the one of that day.
  function follow() {
    const to = dayOf(when.goal);
    if (to !== day && (when.travels !== travels || waits)) home();
    day = to;
    travels = when.travels;
  }

  // --- On, off, and by hand. ---
  function mount() {
    if (hold === "riding" || pose.photo) return;
    const [u, v] = nose();
    if (!terrain().valid(bike.x, bike.y) || !terrain().valid(u, v)) return say("There is no room to get on here. Take it out into the street.");
    api.still();
    machine.reset();
    held.clear();
    on.clear();
    hold = "riding";
    Object.assign(bike, { lean: 0, turn: 0 });
    z = ground(bike.x, bike.y);
    level = 0;
    machine.stand(z, ground(u, v));
    dry = { x: bike.x, y: bike.y, yaw: bike.yaw };
    api.fly();
    seat(0, true);
    Object.assign(pose, { yaw: bike.yaw, pitch: -0.3 });
    api.zoom(0.76);
    calls.ride(true);
    panel();
    say("W, A, S and D scoot it about. To ride, hold the button, drag it up, and let go. " + (needed(help) ? "Then keep the dot in the ring. A and D ask for a bend, and Space brakes." : "Then point to the left or the right, up for faster and down for slower."), 12);
    grip.offer();
    api.changed();
  }
  // The feet are on the pedals, and the eye looks ahead.
  function begin() {
    machine.begin(grip.push(), level);
    guide.reset();
    Object.assign(pose, { yaw: bike.yaw, pitch: -0.3 });
  }
  function cease() {
    held.clear();
    on.clear();
    grip.let();
    pose.roll = 0;
    down = null;
    clearPanel(me);
    calls.ride(false);
    hush();
    api.zoom(1);
    calls.wait(0.8);
  }
  // Where there is room for somebody beside it, first to the right, so many metres off.
  function beside(l) {
    const a = bike.yaw, spots = [[-BESIDE[0], -l], [-BESIDE[0], l], [0, 0], [0.5, 0], [-0.5, 0]].map(([s, l]) => [bike.x + s * cos(a) - l * sin(a), bike.y + s * sin(a) + l * cos(a), sign(l)]);
    return spots.find(([x, y]) => terrain().valid(x, y) && Number.isFinite(terrain().height(x, y))) ?? spots[2];
  }
  // Off it at speed. The rider runs on for some steps, and the bicycle for as long as it stays up.
  function leap() {
    const [x, y, side] = beside(0.8), v = machine.v, a = bike.yaw;
    cease();
    hold = "loose";
    machine.abandon(side || -1);
    api.fly();
    Object.assign(pose, { x, y, z: ground(x, y), yaw: a, pitch: -0.12 });
    jump = { v, x: cos(a), y: sin(a), time: 0, dip: 0.9 * clamp((v - STUMBLES) / 3) };
    if (jump.dip) sounds.bump(0.6);
    api.spot(x, y);
    api.changed();
  }
  function run(dt) {
    const { x, y } = pose, go = jump.v * dt, u = x + jump.x * go, v = y + jump.y * go;
    jump.time += dt;
    jump.v = max(0, jump.v - RUNS * dt);
    if (terrain().clear(x, y, u, v)) Object.assign(pose, { x: u, y: v });
    else jump.v = 0;
    const low = jump.dip * sin(Math.PI * min(1, jump.time / 1.4));
    pose.z = ground(pose.x, pose.y) - low;
    if (jump.v || low > 0.001 && jump.time < 1.4) return;
    pose.z = ground(pose.x, pose.y);
    jump = null;
    api.spot(pose.x, pose.y);
    api.changed();
  }
  function leave(quiet = false) {
    if (quiet) jump = null;
    if (hold !== "riding") return;
    if (inBay(bike.x, bike.y)) ashore(); // nobody walks on the mud either
    hold = quiet ? "none" : "led";
    machine.reset();
    cease();
    Object.assign(bike, { lean: quiet ? 0.15 : 0, turn: quiet ? 0.3 : 0 });
    if (!quiet) {
      // One gets off to the right of it if there is room, as somebody who pushes it goes.
      const [x, y] = beside(BESIDE[1]);
      Object.assign(pose, { x, y, z: ground(x, y), yaw: bike.yaw, pitch: -0.05 });
      api.fly();
      api.spot(x, y);
      last = [x, y];
    }
    if (model) show();
    api.changed();
  }
  function lead() {
    hold = "led";
    waits = false;
    machine.reset();
    bike.lies = 0;
    last = [pose.x, pose.y];
    calls.wait(0.6);
    api.invalidate();
  }
  function park(text) {
    hold = "none";
    Object.assign(bike, { lean: 0.15, turn: 0.3 });
    show();
    hush();
    if (text) say(text, 5);
    api.invalidate();
  }
  // Pushed by the bar it goes beside whoever walks, on the side where there is room.
  function push() {
    const a = pose.yaw, town = terrain(), at = (side) => [pose.x + BESIDE[0] * cos(a) - side * BESIDE[1] * sin(a), pose.y + BESIDE[0] * sin(a) + side * BESIDE[1] * cos(a)];
    if (workplaces.riding || indoors()) {
      if (indoors() && last) Object.assign(bike, { x: last[2] ?? bike.x, y: last[3] ?? bike.y });
      return park(indoors() ? `The ${kind.name} waits outside.` : "");
    }
    const free = (side) => { const [x, y] = at(side); return town.valid(x, y) && town.valid(...nose({ x, y, yaw: a })); };
    const side = free(1) || !free(-1) ? 1 : -1, [x, y] = at(side), way = (x - bike.x) * cos(a) + (y - bike.y) * sin(a);
    if (hypot(x - bike.x, y - bike.y) < 1e-4 && abs(wrap(a - bike.yaw)) < 1e-4) return false;
    Object.assign(bike, { x, y, yaw: a, lean: -0.06 * side, turn: clamp(wrap(a - bike.yaw) * 4, -0.5, 0.5) });
    last = [pose.x, pose.y, x, y];
    if (abs(way) < 3) machine.crank += (way * 2 * Math.PI) / kind.turn;
    show(abs(way) < 3 ? way : 0);
    return true;
  }

  // --- The counter and the doors. ---
  function ask() {
    const to = work.ask(when.now);
    if (!to) return;
    fresh = true;
    sounds.paper();
    say(`A telegram for ${to.to}, ${to.street}. The ${kind.name} is ${waits ? "outside the door" : "where you left it"}.`, 8);
    chip();
  }
  function give() {
    const done = work.deliver(when.hour);
    if (!done) return;
    sounds.knock();
    say(`${done.to.signs} Take the sheet back to the counter at Second and Cherry.`, 9);
    chip();
  }
  function collect() {
    const paid = work.collect();
    if (!paid) return;
    sounds.coins(paid);
    say(`The clerk files the sheet and counts out ${money(paid)}. You have ${money(stock.cents)}.`, 8);
    chip();
  }
  function back() {
    if (!work.back()) return;
    sounds.paper();
    say("The telegram goes back over the counter, and there is no pay for it.", 6);
    chip();
  }
  // What can be done from here, the nearest business first.
  function chance() {
    if (hold === "riding" || when.now !== when.goal) return null;
    if (atCounter() && early(when.now)) return ["Carry telegrams, in the spring of 1887", () => { when.set(OPENED, { animate: true }); }];
    if (atCounter() && stands(when.now)) {
      return work.receipt ? ["Hand in the signed sheet", collect] : work.telegram ? !fresh && ["Give the telegram back", back] : ["Ask for a telegram", ask];
    }
    fresh = false;
    if (atDoor()) return [`Deliver the telegram for ${work.goal.to}`, give];
    if (hold === "led") return [`Get on the ${kind.name}`, mount];
    const near = toBike() < GRASP && abs(pose.z - ground(bike.x, bike.y)) < 1.2 && !indoors() && !jump;
    return near && machine.v < 2.5 ? take() : null;
  }
  const take = () => [`${bike.lies ? "Pick up" : "Take"} the ${kind.name}`, lead];
  const offer = (what, passing) => calls.make(what?.[0] ?? "", () => { what[1](); api.invalidate(); }, passing);

  // --- The address, in a corner of the page for as long as something is to be done. ---
  const bar = $("errand");
  function chip() {
    const to = work.goal, [name, at] = to ? [to.to, to.at] : work.receipt ? ["Signed delivery sheet", outside(...COUNTER.at)] : [];
    const text = !name || pose.photo ? "" : [name, to ? to.street : "Western Union, Second and Cherry", stands(when.now) ? `${round(off(...at) / 5) * 5} m` : "in 1887"].join("|");
    // An arrow by the way one looks, in steps that the eye can tell apart.
    const turn = text ? round((-wrap(atan2(at[1] - pose.y, at[0] - pose.x) - pose.yaw) * 180) / Math.PI / 5) * 5 : 0, key = text + turn;
    if (key === told) return;
    told = key;
    bar.hidden = !text;
    if (!text) return;
    const [who, where, far] = text.split("|"), [arrow, title, small] = bar.children;
    title.textContent = who;
    small.textContent = `${where} · ${far}`;
    arrow.style.transform = `rotate(${turn}deg)`;
    arrow.style.visibility = stands(when.now) ? "" : "hidden";
  }
  bar.onclick = () => { bar.blur(); $("inventoryButton").click(); };

  // --- The panel. ---
  function panel() {
    const rows = panelRows(controls, { set: (id, v) => assist(v), work: hand, text: (c, v) => (v > 0.995 ? "full" : v < 0.005 ? "none" : `${round(v * 100)}%`) });
    inputs = rows.inputs;
    showPanel(me,
      make("div", { className: "cabHead" }, make("strong", { textContent: kind.title }),
        make("div", { className: "gauges" }, ...[["speed", "Pace"], ["hill", "Hill"], ["breath", "Breath"], ["feet", kind.feet], ["lean", "Lean"]].map(([id, name]) => gaugeRow(inputs, id, name))),
        make("div", { className: "cabTools" }, fold.button($("cab")))),
      make("div", { className: "cabBody" }, rows.slides, rows.switches));
    refresh();
  }
  const hill = () => clamp(level, -0.4, 0.4);
  function refresh() {
    const read = (id, v) => inputs.get("read-" + id)?.(v), s = level;
    for (const { id } of controls) inputs.get(id)?.(id === "help" ? help : on.has(id));
    read("speed", abs(machine.v) < 0.05 ? "standing" : `${(abs(machine.v) * MPH).toFixed(0)} mph`);
    read("hill", abs(s) < 0.01 ? "level" : `${round(abs(s) * 100)}% ${s > 0 ? "up" : "down"}`);
    read("breath", machine.short ? "out of breath" : `${round(machine.wind * 100)}%`);
    read("feet", machine.rests ? "feet off" : `${round(kind.afoot ? (machine.tread * 2 * Math.PI) / kind.turn : machine.tread)} N${kind.afoot ? "" : " m"}`.replace("-", "−"));
    const tilt = round((abs(bike.lean) * 180) / Math.PI);
    read("lean", tilt ? `${tilt}° ${bike.lean > 0 ? "left" : "right"}` : "upright");
  }
  function hand(id, press) {
    if (press) on.add(id);
    else on.delete(id);
    if (press && id !== "brake") plant();
    api.invalidate();
  }
  // Whoever has come to a stand on the ride puts both feet down for it, and has the button again.
  function plant() { if (!down && grip.live && machine.foot && !machine.kick && abs(machine.v) < 0.3) grip.offer(); }
  const dismount = () => {
    const over = inBay(bike.x, bike.y), fast = !down && (machine.flying || machine.v > STEPS);
    if (over && fast) return; // nobody jumps off over the bay
    if (fast) leap();
    else leave();
  };
  const keys = keyboard({
    pose, held, work: hand, find: (k) => byKey(controls, k), free: ["escape", "f", "0", "i", "e"], stir: api.invalidate, steps: true,
  });
  function key(e, press) {
    if (hold === "riding") {
      const done = keys(e, press);
      if (press && !e.repeat && (held.has("w") || held.has("s"))) plant();
      return done;
    }
    if (!press || hold !== "led" || e.repeat || e.key.toLowerCase() !== "b" || e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open]")) return false;
    park();
    return true;
  }

  // --- What there is to say. ---
  const { say, word, hush } = crew({ clock: () => clock, advice });
  // The keys and the house, and nothing of how to ride: that is found out on the hills.
  function advice() {
    if (pose.photo) return "";
    if (hold === "led") return `E gets on, B leans the ${kind.name} at the side.`;
    if (hold !== "riding") return "";
    if (atDoor() && machine.v < 4) return `${work.goal.to}, ${work.goal.of === "At home" ? work.goal.street : work.goal.of}.`;
    if (work.receipt && off(...outside(8, 4.25)) < 14 && machine.v < 4) return "The Western Union.";
    return "";
  }
  // Out of the bay, to the last dry ground, with the back to the water.
  function ashore() {
    const [x, y] = nose(dry), yaw = wrap(dry.yaw + Math.PI);
    Object.assign(bike, { x, y, yaw, lean: 0, turn: 0 });
    Object.assign(pose, { yaw, pitch: -0.15 });
  }
  // Down on the side to which it leaned. After a while he gets up and stands over it.
  function fall(how) {
    const left = machine.lean < 0 ? -1 : 1, bay = how === "bay";
    machine.reset();
    // The eye goes by the wheels until he lies there.
    machine.stand(ground(bike.x, bike.y), ground(...nose()));
    if (hold === "loose") {
      // Nobody picks it up before somebody comes.
      hold = "none";
      bike.lies = left;
      if (inBay(bike.x, bike.y)) {
        if (bay) sounds.splash(toBike());
        else sounds.fall(toBike());
        [bike.x, bike.y] = nose(dry);
        bike.yaw = wrap(dry.yaw + Math.PI);
        say(`The ${kind.name} goes into the bay, and somebody pulls it out again.`, 6);
      } else sounds.fall(toBike());
      return;
    }
    grip.let();
    on.clear();
    held.clear();
    down = { until: clock + (bay ? SWIMS : LIES), side: left, bay, deep: 0 };
    if (bay) sounds.splash();
    else sounds.fall();
    bike.turn = 0.6 * down.side;
    say(`${falls[how]}.${work.telegram ? " The envelope is safe." : ""}`, down.until - clock + 1.5);
  }
  function lie(dt) {
    const k = 1 - Math.exp(-dt * 8);
    bike.lean += (1.35 * down.side - bike.lean) * k;
    if (down.bay) down.deep = min(SINKS[1], deepAt(bike.x, bike.y) - WADES, down.deep + SINKS[0] * dt);
    show();
    z += (ground(bike.x, bike.y) + (down.bay ? WADES + CHIN : 0.91) - kind.eye[1] - z) * (1 - Math.exp(-dt * 7));
    Object.assign(pose, { z: z + kind.eye[1] - 1.67, roll: pose.roll * (1 - k) });
    if (clock < down.until) return;
    if (down.bay) { ashore(); say("Ashore again, and wet through.", 5); }
    down = null;
    Object.assign(bike, { lean: 0, turn: 0 });
    machine.stand(ground(bike.x, bike.y), ground(...nose()));
    show();
    seat(0, true);
    grip.offer();
    api.changed();
  }
  // What hands and feet do. The keys walk it about until a hand is at the button.
  function hands() {
    if (hold === "loose") return {};
    const bar = grip.bar(), brake = +on.has("brake");
    if (grip.live) return { bar: guide.bar(bar, help), ...guide.feet(grip.push(), brake, help, hill()) };
    return { stands: true, brake, bar, ...(bar === null && { go: +held.has("w") - +held.has("s"), turn: bend() }) };
  }

  // --- The ride. ---
  // Round on the spot, about the rear wheel, if nothing is in the way of the front one.
  function swing(yaw) {
    const town = terrain(), [u, v] = nose(), [c, d] = nose({ ...bike, yaw });
    if (!town.clear(u, v, c, d)) return;
    bike.yaw = wrap(yaw);
    machine.stand(ground(bike.x, bike.y), ground(c, d));
  }
  function drive(dt) {
    const town = terrain(), [u, v] = nose(), rear = ground(bike.x, bike.y), front = ground(u, v, rear);
    // The hill is taken over a few metres, or every plank would count as one.
    const [a, b] = [nose(bike, -1.2), nose(bike, 2.4)], rise = (ground(...b, front) - ground(...a, rear)) / 3.6;
    level += (rise - level) * (1 - Math.exp(-dt * 5));
    const way = machine.step(dt, { slope: hill(), ...hands() });
    if (machine.over) return fall(machine.pitched ? "header" : machine.slides ? "slid" : "tipped");
    bike.turn = machine.steer;
    bike.lean = machine.lean;
    if (!way) {
      if (machine.pivot) swing(bike.yaw + machine.pivot * dt);
      return 0;
    }
    const next = { yaw: wrap(bike.yaw + machine.rate * dt) };
    next.x = bike.x + way * cos(next.yaw);
    next.y = bike.y + way * sin(next.yaw);
    // With a foot on the street one stops at the edge of the bay. Whoever rides goes on.
    const swims = !machine.foot || inBay(u, v), open = (x, y) => town.valid(x, y) || swims && inBay(x, y);
    const [p, q] = nose(next), lost = !open(bike.x, bike.y) || !open(u, v), pace = abs(machine.v);
    const ahead = ground(p, q, NaN), under = ground(next.x, next.y, NaN), fits = Number.isFinite(ahead) && Number.isFinite(under) && !inRoom(p, q, ahead);
    // A new date or a wagon can come over it. Then it may go out again.
    const free = fits && (lost || open(p, q) && open(next.x, next.y));
    // Whoever is high enough in the air clears the edge.
    const left = free ? [[ahead, machine.front], [under, machine.rear]].map(([h, w]) => edge(h - w.z, pace, way)) : [pace > WALLED ? null : 0], after = left.includes(null) ? null : min(...left);
    if (after === null) return fall(free ? "step" : "wall");
    if (after < pace - 0.15 && pace > 1) thud((pace - after) / 1.5);
    machine.v = after * sign(machine.v);
    if (!after) {
      // It turns on the spot where one has a foot down, so nobody is caught at a wall.
      if (!free && hold === "riding") swing(next.yaw + clamp(machine.steer * 3, -1, 1) * sign(way) * dt * 0.9);
      return 0;
    }
    Object.assign(bike, next);
    const back = machine.roll(machine.rear, dt, under, way), fore = machine.roll(machine.front, dt, ahead, way), hit = max(back, wet(p, q) ? 0 : fore);
    // The front wheel may stand in the water at the beach. With the rear one the bay has it all.
    if (wet(next.x, next.y) && !machine.rear.air) return fall("bay");
    if (!machine.rear.air && !machine.front.air && abs(ahead - under) < 0.25 && town.valid(next.x, next.y) && town.valid(p, q)) dry = next;
    if (hit > 0.35) thud(hit / 2);
    return way;
  }
  function thud(k) {
    if (hold === "loose") return;
    sounds.bump(clamp(k, 0.2, 1));
    jolt = min(0.05, jolt + 0.02 * k);
  }
  // The eye of the rider goes with the machine, and keeps what it has turned aside to look at.
  let looked = 0;
  function seat(dt, first = false) {
    if (first) looked = bike.yaw;
    pose.yaw += wrap(bike.yaw - looked);
    looked = bike.yaw;
    lookRound({ pose, held, rotate: api.rotate }, dt);
    // On a high wheel the saddle is out of reach of whoever has a foot on the street.
    const rises = kind.stood && !machine.foot ? 1 : 0;
    up = first ? rises : up + clamp(rises - up, -2 * dt, 2 * dt);
    const EYE = mix(kind.stood ?? kind.eye, kind.eye, smooth(0, 1, up));
    const { rear, front } = machine, under = rear.z + ((front.z - rear.z) * EYE[0]) / kind.base;
    // In the air it falls with the wheels, and after that he goes down in his knees.
    if (machine.flying) z += ((rear.vz + front.vz) / 2) * dt;
    z = first || abs(under - z) > 1 ? under : z + (under - z) * (1 - Math.exp(-dt * 16));
    jolt *= Math.exp(-dt * 9);
    const lean = bike.lean, side = EYE[1] * sin(lean), quiet = reducedMotion.matches, shake = quiet ? 0 : jolt * sin(clock * 47) + 0.0016 * min(4, abs(machine.v)) * sin(gone * 9.1) * sin(gone * 2.3);
    Object.assign(pose, { x: bike.x + EYE[0] * cos(bike.yaw) - side * sin(bike.yaw), y: bike.y + EYE[0] * sin(bike.yaw) + side * cos(bike.yaw), z: z + EYE[1] * cos(min(0.9, abs(lean))) - 1.67 - (quiet ? 0 : machine.dip) + shake, roll: quiet ? 0 : lean });
  }

  // Whoever walks does not walk through it.
  const { vehicles } = viewer.terrain;
  const fills = (x, y, room = 0.2) => { const s = (x - bike.x) * cos(bike.yaw) + (y - bike.y) * sin(bike.yaw), l = (y - bike.y) * cos(bike.yaw) - (x - bike.x) * sin(bike.yaw); const [rear, front] = kind.wheels; return holds([-rear.r, kind.base + front.r, -0.1, 0.1], s, l, room); };
  viewer.terrain.vehicles = (x, y) => vehicles?.(x, y) || inRuin(when.now, x, y) && !inRuin(when.now, pose.x, pose.y) || hold === "none" && !bike.lies && !!model?.group.visible && fills(x, y) && !fills(pose.x, pose.y);

  // The next envelope on the counter, in the light of the room.
  function envelope(room) {
    const b = shop(), [s, l, z] = LETTER;
    b.block("cream", [s - 0.055, s + 0.055], [l - 0.115, l + 0.115], [z, z + 0.003], 0.0008);
    for (const e of [-1, 1]) b.face("rope", [s - 0.052, l + e * 0.112, z + 0.0032], [s + 0.006, l, z + 0.0032], [s - 0.049, l + e * 0.112, z + 0.0032]);
    b.turned("claret", [s + 0.004, l, z + 0.003], [s + 0.004, l, z + 0.0055], [[0, 0.011], [1, 0.009]], 14, 3);
    return room.lay(b, "telegram");
  }

  return {
    bike, work, mount, lead, park, leave, key,
    get kind() { return kind; },
    get machine() { return machine; },
    get guide() { return guide; },
    get aboard() { return hold === "riding"; },
    get hold() { return hold; },
    get lies() { return down?.side || bike.lies; },
    get grip() { return grip; },
    get help() { return help; },
    set help(v) { assist(v); },
    get model() { return model; },
    get lively() { return moving; },
    release() { held.clear(); on.clear(); },
    redate() { chip(); },
    has: (id) => id === "telegraph",
    // From a link: before the counter, on a day on which there are telegrams.
    show() {
      if (!stands(when.now)) when.set(OPENED);
      const [x, y] = outside(...COUNTER.at);
      Object.assign(pose, { x, y, z: floor, yaw: COUNTER.look[0], pitch: COUNTER.look[1] });
      api.spot(x, y);
      api.changed();
    },
    pick(hit) {
      if (!partOf(hit, model?.group)) return false;
      if (hold === "led") park();
      else if (toBike() < 5 && machine.v < 2.5) offer(take());
      return true;
    },
    step(dt, now) {
      if (!pose.photo) follow();
      const near = hold !== "none" || toBike() < SEEN;
      moving = false;
      // Nothing of it is in a photograph, and nothing between the years.
      if (pose.photo || when.now !== when.goal) {
        const shown = !!model?.group.visible || !!ruin?.mesh.visible;
        leave(true);
        if (hold !== "none") park();
        if (model) model.group.visible = false;
        if (ruin) ruin.mesh.visible = false;
        if (letter) letter.visible = false;
        sounds.update(0, 0, 99, 0);
        clock += dt;
        if (now >= tick) { tick = now + 200; word(); chip(); if (pose.photo) calls.end(); else offer(chance(), true); }
        return shown;
      }
      if (document.querySelector("dialog[open]")) { sounds.update(0, 0, 99, 0); return false; }
      clock += dt;
      let moved = false;
      if (near && !model) { model = bicycleModel(viewer.scene, kind); show(); moved = true; }
      if (model && model.group.visible !== near) { model.group.visible = near; moved = true; }
      const wall = leansOn(when.now), wreck = wall.id === "ruin" && off(wall.x, wall.y) < SEEN;
      if (wreck) ruin ??= ruinModel(viewer.scene);
      const comes = wreck && !ruin.mesh.visible;
      if (ruin && ruin.mesh.visible !== wreck) { ruin.mesh.visible = wreck; moved = true; }
      if (wreck && (comes || now >= tick) && ruin.put(wall, ground(wall.x + 0.6, wall.y))) moved = true;
      const lies = stands(when.now) && !work.telegram && !work.receipt && distance(pose.x, pose.y, pose.z) < 25;
      const room = workplaces.get("exchange")?.model;
      if (lies && room?.ready) letter ??= envelope(room);
      if (letter && letter.visible !== lies) { letter.visible = lies; moved = true; }
      let way = 0;
      if (hold === "riding") slide(controls, { held, value: () => help, set: (id, v) => assist(v) }, dt);
      if (!down && grip.live) grip.mark(guide.look(dt, { hand: grip.bar(), help, bend: bend(), push: grip.push(), slope: hill() }), needed(help));
      if (jump) { run(dt); moved = true; }
      if (hold === "loose" || hold === "riding" && !down) {
        const alone = hold === "loose", n = max(1, ceil(max(dt / 0.02, (abs(machine.v) * dt) / 0.12)));
        for (let i = 0; i < n && !down && !bike.lies; i++) way += drive(dt / n) || 0;
        gone += way;
        const state = [bike.x, bike.y, bike.yaw, bike.lean, bike.turn, machine.spoon, machine.rear.z, machine.front.z, jolt > 1e-4, machine.dip.toFixed(3), level.toFixed(3), up % 1 ? clock : 0, kind.stood && machine.foot].join();
        moving = !!way || !!machine.pivot || alone;
        if (alone) { show(way); moved = true; } else if (state !== was || jolt > 1e-4 || held.size) { was = state; show(way); seat(dt); moved = true; }
      } else if (hold === "riding") {
        lie(dt);
        moved = true;
      } else if (hold === "led") moved = push() || moved;
      else if (bike.lies && model && abs(bike.lean - 1.35 * bike.lies) > 0.005) {
        bike.lean += (1.35 * bike.lies - bike.lean) * (1 - Math.exp(-dt * 8));
        show();
        moved = true;
      }
      // The street may have been graded under it.
      else if (model && now >= tick && hypot(ground(bike.x, bike.y) - model.group.position.y) > 0.01) { show(); moved = true; }
      sounds.update(machine.flying ? 0 : abs(machine.v), kind.afoot || kind.drives === "front" ? 0 : abs(way) / kind.turn, hold === "loose" ? toBike() : 0, machine.spoon);
      if (now >= tick) {
        tick = now + (viewer.software ? 250 : 90);
        word();
        chip();
        if (hold === "riding") refresh(), calls.make("Get off", dismount, true);
        else offer(workplaces.riding ? null : chance(), true);
      }
      return moved;
    },
  };
}

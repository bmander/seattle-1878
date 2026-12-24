import * as T from "three";
import { beckon, code, crewWord, gaugeRow, make, panelRows } from "../machinery/hands.js";
import { stepDown } from "../machinery/seat.js";
import { clamp, wrap } from "../maths.js";
import { evening, when } from "../time.js";
import { DAY } from "./job.js";
import { clatter } from "./houseSound.js";
import { guide, streets, Way } from "./streets.js";
import { Team, teamster } from "./team.js";
import { BASE, TEAM, teamModel } from "./teamModel.js";
// The wagon between the wharf and the lot, for a visitor who takes the lines. team.js knows
// what the horses can do, streets.js where the wagon can go, job.js what a load is made of.
// Without a visitor the wagon stands at one end or the other, and building.js brings the loads.
const { abs, hypot, max, min, round } = Math;
const $ = (id) => document.getElementById(id);
const MPH = 2.23694, POUND = 2.20462, MOST = 3; // loads that go on at once
const PILE = 3.5, LOT = 11; // metres to either side within which one can load and unload
const FAR = 60; // metres from the wagon at which the crew takes it back
const EPS = DAY * 0.3;
const wrecks = {
  ran: ["She ran back", "The wagon rolled back down the hill faster than two horses can hold. It swung across the street, and the lumber lies in the mud. Set the brake whenever they stand on a hill."],
  away: ["She ran away with them", "The wagon pushed the horses down the hill faster than they could hold it, and nobody set the brake. Go down at a walk, with the brake on."],
  over: ["The load is off", "They took the corner too fast, and the wagon went over. Walk them round the corners."],
};
const controls = [
  { id: "up", name: "Get up", kind: "press", keys: ["↑"], does: "From a stand to a walk, and from a walk to a trot" },
  { id: "whoa", name: "Whoa", kind: "press", keys: ["↓"], does: "From a trot to a walk, and from a walk to a stand" },
  { id: "left", name: "Turn left", kind: "press", keys: ["←"], does: "At the next corner. After a right turn was chosen it means straight on" },
  { id: "right", name: "Turn right", kind: "press", keys: ["→"], does: "At the next corner. After a left turn was chosen it means straight on" },
  { id: "brake", name: "Brake", kind: "switch", keys: ["B"], does: "Shoes on the rear wheels. They hold the wagon on a hill while the horses rest" },
  { id: "backing", name: "Back", kind: "hold", keys: ["J"], does: "They push the wagon back, the way it came" },
  { id: "load", name: "Load, unload", kind: "press", keys: ["O"], does: "At the pile one more load goes on, at the lot everything comes off" },
  { id: "lighten", name: "Throw off", kind: "press", keys: ["L"], does: "Leaves one load beside the street. The crew takes it back to the pile" },
  { id: "again", name: "Next load", kind: "press", keys: ["N"], does: "Lets the empty wagon go back to the wharf without you having to drive it" },
  { id: "crew", name: "Teamster drives", kind: "switch", keys: ["Y"], does: "The teamster takes the lines, and you ride along" },
  { id: "quick", name: "Pass the time", kind: "switch", keys: ["T"], does: "Time goes by three times as fast" },
];

export function hauling({ viewer, city, terrain, pose, reducedMotion, api }, mill, sounds) {
  const { bill } = mill, { job } = bill, town = streets(city.waterfront), team = new Team(), way = new Way(town);
  const height = (x, y) => { const z = terrain().height(x, y); return Number.isFinite(z) ? z : way.floor ?? 0; };
  const lot = bill.data.site.at, gate = [lot[0] + 8, lot[1] - 2];
  const doors = town.legs.filter((q) => q.street === "Fourth" && /Marion|Madison/.test(q.from) && /Marion|Madison/.test(q.to)).map((leg) => ({ leg, at: town.along(leg, ...gate)[1] }));
  let model = null, aboard = false, mine = false, crewed = false, quick = false, open = true, inputs = new Map(), look = 0, notice = null, clock = 0, tick = 0, called = 0, stands = "", moving = false, told = null;
  const held = new Set();

  // --- Where the wagon is. ---
  const place = () => way.point(way.at - BASE / 2);
  const from = ([x, y]) => hypot(pose.x - x, pose.y - y);
  const within = ({ leg, at }, far) => { const q = way.on(way.at); return q.part === leg && abs(way.at - q.from - at) < far; };
  const atPile = () => within(town.pile, PILE);
  const atLot = () => doors.some((q) => within(q, LOT));
  const slope = (d, long) => (height(...way.point(way.at + d + long / 2)) - height(...way.point(way.at + d - long / 2))) / long;
  // How steep a street climbs, over twelve metres.
  const climbs = new Map();
  function climb(leg) {
    if (!climbs.has(leg)) {
      const n = Math.floor(leg.long / 6), z = Array.from({ length: n + 1 }, (_, i) => { const [x, y] = leg.line.find((p) => p[2] >= min(i * 6, leg.long - 0.01)); return height(x, y); });
      const steps = z.slice(2).map((q, i) => (q - z[i]) / 12);
      climbs.set(leg, { up: max(0, ...steps), down: max(0, ...steps.map((q) => -q)) });
    }
    return climbs.get(leg);
  }
  const cost = (leg) => { const { up, down } = climb(leg), hard = team.feet ? up / 0.16 : up / 0.25; return leg.long * (1 + 2 * hard + 40 * max(0, hard - 1) + (down > 0.2 ? 6 : 0)); };
  function put(what) {
    if (what === "pile") way.put(town.pile.leg, town.pile.at);
    else way.put(doors[0].leg, doors[0].at);
    way.floor = height(...way.point(way.at));
    const was = team.feet;
    team.reset();
    team.feet = was;
    model?.put(way, height);
  }

  // Loads on the wagon, as so many pieces of each line.
  const onto = () => (job.carried ? job.count(job.loads[job.hauled - 1]?.to ?? 0, job.loads[job.hauled + job.carried - 1].to) : null);
  function weigh() {
    team.feet = Array.from({ length: job.carried }, (_, i) => job.loads[job.hauled + i].feet).reduce((a, b) => a + b, 0);
    model?.carry(bill.lines, onto());
  }
  const open_ = () => bill.stacked.length > 0 && !pose.photo && evening(when.now) && when.now < job.dates.until;
  // The day on which a load goes.
  function toDay(k) {
    const on = job.loadDays[k];
    if (when.now < on - EPS || when.now >= job.dates.until) when.set(on);
  }

  // The crew has it: it stands at the end that is nearer to whoever looks.
  function stand() {
    const here = !job.own || hypot(pose.x - gate[0], pose.y - gate[1]) < from(lane) ? "lot" : "pile";
    const key = here + (here === "pile" && job.loading ? job.hauled : "");
    if (key === stands) return false;
    const other = !stands.startsWith(here);
    stands = key;
    // Before the lot it leaves the view of the house free.
    if (other) { put(here); if (here === "lot") way.put(doors[0].leg, doors[0].at + 10); }
    model.carry(bill.lines, here === "pile" && job.loading ? job.count(job.loads[job.hauled - 1]?.to ?? 0, job.loads[job.hauled].to) : null);
    model.put(way, height);
    return true;
  }
  const lane = way.put(town.pile.leg, town.pile.at).point(way.at);
  const works = () => job.sent && job.hauled < job.loads.length && when.now >= job.dates.haul - 1.5 * DAY && when.now < job.loadDays.at(-1) + 2 * DAY && job.shown(when.now).hauled === job.hauled;

  // For somebody who has nothing to do with it the wagon stands before the lot while the
  // loads go up.
  const passing = () => !job.own && !pose.photo && hypot(pose.x - gate[0], pose.y - gate[1]) < 150 && when.now >= job.dates.haul - EPS && job.shown(when.now).hauled < job.loads.length;

  // --- Taking the lines and giving them back. ---
  function own() {
    if (mine) return;
    mine = job.driven = true;
    job.sent = true;
    crewed = false;
    if (!stands) put("pile");
    stands = "";
    job.carried = 0;
    // What the crew had put on stays on.
    if (atPile() && job.ready(0)) { job.carried = 1; toDay(job.hauled); }
    weigh();
    mill.keep();
  }
  function give() {
    if (aboard) leave(true);
    if (!mine) return;
    mine = job.driven = crewed = false;
    job.carried = team.feet = 0;
    team.reset();
    stands = "";
    $("cabWreck").hidden = true;
  }
  function board() {
    if (!open_()) return;
    model ??= teamModel(viewer.scene);
    own();
    api.still();
    aboard = true;
    api.fly();
    look = model.put(way, height);
    model.group.visible = true;
    ride(0);
    Object.assign(pose, { yaw: look, pitch: -0.2 });
    api.zoom(0.78);
    panel();
    document.querySelector("main").classList.add("aboard");
    beckon(offer, "");
    say(job.carried ? "The lines are in your hands, and a load is on." : "The lines are in your hands.", 5);
    api.changed();
  }
  function leave(quiet = false) {
    if (!aboard) return;
    team.pace = 0;
    team.backing = false;
    team.brake = true;
    const best = quiet ? null : stepDown({
      at: (d) => { const [x, y] = way.point(way.at + 0.6 + d); return [x, y, height(x, y), way.heading(way.at + 0.6 + d)]; },
      terrain: terrain(), fills: (x, y) => fills(x, y, 0.3), outs: [1.9, -1.9, 2.6, -2.6, 3.4, -3.4], most: 40,
    });
    aboard = quick = false;
    held.clear();
    document.querySelector("main").classList.remove("aboard");
    $("cab").hidden = $("cabWreck").hidden = true;
    notice = null;
    crewWord(say, "");
    api.zoom(1);
    called = clock + 1.5;
    api.changed();
    if (best) { api.fly(); api.stand(best.at, best.to); }
  }
  const down = () => (abs(team.v) > 0.2 ? say("Bring them to a stand first. (↓)") : leave());

  // --- Loads. ---
  // Boards that are thrown on or off.
  function drop(n) {
    const { x, y, z } = model.wagon.position;
    sounds?.put("lumber", x, y + 0.8, z);
    sounds?.strike(clatter(n));
  }
  const summary = (from, n) => Array.from({ length: n }, (_, i) => job.cargo(from + i)).join(", ");
  function handle() {
    if (abs(team.v) > 0.05) return say("Only at a stand. (↓)");
    if (atLot()) {
      if (!job.carried) return say(job.hauled < job.loads.length ? "The wagon is empty. Drive back, or let it go back without you. (N)" : "The wagon is empty, and that was the last load.");
      const n = job.carried, from = job.hauled, text = summary(from, n);
      job.carried = 0;
      for (let i = 0; i < n; i++) job.haul();
      toDay(job.hauled - 1);
      drop(5 + 2 * n);
      weigh();
      mill.keep();
      api.changed();
      return say(`Unloaded: ${text}. ${job.hauled} of ${job.loads.length} loads are there.${job.hauled < job.loads.length ? " N fetches the next." : ""}`, 9);
    }
    if (!atPile()) return say(job.carried ? "Lumber comes off at the lot on Fourth Street, between Marion and Madison." : "Lumber goes on at the pile, in the lane between the stacks.");
    if (job.carried === MOST) return say("There is no room for more between the stakes.");
    if (job.hauled + job.carried >= job.loads.length) return say("There is no more to take.");
    if (!job.ready(job.carried)) return say("The mill has not sawn everything that belongs on the next load. (P)", 6);
    job.carried++;
    drop(6);
    toDay(job.hauled + job.carried - 1);
    weigh();
    say(`On the wagon: ${summary(job.hauled + job.carried - 1, 1)}. ${round((team.load * POUND) / 100) * 100} pounds in all.${job.carried > 1 ? " That is a great deal for a hill." : ""}`, 8);
  }
  function lighten() {
    if (abs(team.v) > 0.05) return say("Only at a stand. (↓)");
    if (!job.carried) return say("There is nothing on the wagon.");
    job.carried--;
    drop(7);
    weigh();
    say(atPile() ? "One load goes back on the pile." : `One load lies beside the street. The crew takes it back to the pile.${job.carried ? "" : " The wagon is empty."}`, 7);
  }
  function again() {
    if (abs(team.v) > 0.05) return say("Only at a stand. (↓)");
    if (job.carried) return say("There is still lumber on the wagon.");
    if (job.hauled >= job.loads.length) return say("That was the last load.");
    put("pile");
    if (job.ready(0)) { job.carried = 1; toDay(job.hauled); }
    weigh();
    api.fly();
    ride(0);
    say(job.carried ? `Back in the lane. On the wagon: ${summary(job.hauled, 1)}.` : "Back in the lane. The mill has not sawn everything for the next load yet. (P)", 8);
    api.changed();
  }

  // --- The panel. ---
  const text = { left: "left,", right: "right,", on: "ahead," };
  function panel() {
    const box = $("cab"), rows = panelRows(controls, { set() {}, work, text: String });
    inputs = rows.inputs;
    box.hidden = false;
    box.classList.toggle("folded", !open);
    const fold = make("button", { className: "plain", textContent: open ? "Hide panel" : "Show panel", onclick: () => { open = !open; box.classList.toggle("folded", !open); fold.textContent = open ? "Hide panel" : "Show panel"; fold.setAttribute("aria-expanded", open); fold.blur(); } });
    fold.setAttribute("aria-expanded", open);
    box.replaceChildren(
      make("div", { className: "cabHead" }, make("strong", { textContent: "Lumber wagon" }),
        make("div", { className: "gauges" }, ...[["load", "Load, lb"], ["breath", "Breath"], ["speed", "Pace"], ["hill", "The hill"], ["corner", "Next corner"]].map(([id, name]) => gaugeRow(inputs, id, name))),
        make("div", { className: "cabTools" },
          make("button", { onclick: mill.paper }, make("span", { textContent: "House order" }), make("kbd", { textContent: "P" })), fold,
          make("button", { onclick: down }, make("span", { textContent: "Step down" }), make("kbd", { textContent: "E" })))),
      make("div", { className: "cabBody" }, rows.switches));
    refresh();
  }
  function refresh() {
    const { leg, turn } = way.choice, s = slope(-BASE / 2, BASE), read = (id, v) => inputs.get("read-" + id)(v);
    for (const [id, v] of [["brake", team.brake], ["crew", crewed], ["quick", quick], ["backing", team.backing]]) inputs.get(id)?.(v);
    read("load", team.feet ? (round((team.load * POUND) / 10) * 10).toLocaleString("en-US") : "none");
    read("breath", team.blown ? "blown" : `${round(team.wind * 100)}%`);
    read("speed", abs(team.v) < 0.05 ? "standing" : team.v < 0 ? "backward" : `${(team.v * MPH).toFixed(1)} mph`);
    read("hill", abs(s) < 0.01 ? "level" : `${round(abs(s) * 100)}% ${s > 0 ? "up" : "down"}`);
    read("corner", `${turn > 0.5 ? text.left : turn < -0.5 ? text.right : text.on} ${leg.street}`);
  }

  // --- Hands on the lines. ---
  function mineNow() {
    if (!crewed) return;
    crewed = false;
    say("The lines are yours again.", 3);
  }
  function work(id, press) {
    api.invalidate();
    if (id === "backing") {
      if (press) mineNow();
      if (press && team.v > 0.1) return say("Bring them to a stand first. (↓)");
      if (press) team.brake = false;
      return void (team.backing = !!press && !team.blown);
    }
    if (!press || team.wrecked) return;
    if (id === "crew") {
      crewed = !crewed;
      team.resting = false;
      return say(crewed ? `The teamster takes the lines${job.carried ? " and makes for the lot" : " and turns back to the wharf"}.` : "The lines are yours.");
    }
    if (id === "quick") return void (quick = !quick);
    if (id === "load") return handle();
    if (id === "lighten") return lighten();
    if (id === "again") return again();
    mineNow();
    if (id === "up") {
      if (team.blown) return say("They are blown. Let them stand until they have their breath again.");
      team.pace = min(2, team.pace + 1);
      sounds?.strike([["jingle", 0.8, 0], ["jingle", 0.5, 0.12]]);
      if (team.pace === 2 && team.feet) say("They will not trot far with a load.");
    } else if (id === "whoa") team.pace = max(0, team.pace - 1);
    else if (id === "brake") team.brake = !team.brake;
    else if (id === "left") way.wish = min(1, way.wish + 1);
    else if (id === "right") way.wish = max(-1, way.wish - 1);
    refresh();
  }
  function key(e, press) {
    if (!aboard) return false;
    const k = e.key.toLowerCase(), c = controls.find((q) => q.keys.some((x) => code(x) === k));
    if (!press) {
      held.delete(k);
      if (c?.kind === "hold") work(c.id, false);
      return true;
    }
    if (pose.photo || e.metaKey || e.altKey || e.ctrlKey || document.querySelector("dialog[open]")) return false;
    if (e.target.closest?.("#settings")) return false;
    if (e.shiftKey && k.startsWith("arrow")) { held.add(k); e.preventDefault(); return true; }
    if (c || ["w", "a", "s", "d"].includes(k)) {
      e.preventDefault();
      if (e.target instanceof HTMLElement && e.target.closest("#cab")) e.target.blur();
    }
    if (e.repeat) return !["f", "0", "escape"].includes(k);
    if (c) work(c.id, true);
    else if (k === "p") mill.paper();
    else if (k === "e") down();
    else if (k === "h") $("cab").hidden = !$("cab").hidden;
    else if (["escape", "f", "0"].includes(k)) return false;
    return true;
  }

  // --- What there is to say. ---
  function say(words, hold = 4.5) {
    notice = words ? { text: words, until: clock + hold } : null;
    word();
  }
  const word = () => crewWord(say, team.wrecked && aboard ? "" : notice && notice.until > clock ? notice.text : aboard ? advice() : "");
  function advice() {
    const s = slope(-BASE / 2, BASE), still = abs(team.v) < 0.05, hill = abs(s) > 0.03;
    if (crewed) return team.resting ? "The teamster lets them blow." : "";
    if (team.v < -0.1 && !team.backing) return "She is running back! Set the brake. (B)";
    if (team.blown) return team.brake ? "They are blown. Let them stand and breathe." : "They are blown. Set the brake, so that they need not hold her. (B)";
    if (still && atLot() && job.carried) return "This is the lot. Take the lumber off. (O)";
    if (still && atPile() && !job.carried) return job.hauled >= job.loads.length ? "All the lumber has gone up the hill." : job.ready(0) ? "Put a load on. (O)" : "The mill has not sawn everything for the next load yet. (P)";
    if (still && atLot() && job.hauled < job.loads.length) return "Drive back for the next load, or let the wagon go back without you. (N)";
    if (still && hill && !team.brake) return "They are holding the wagon by themselves. Set the brake while they rest. (B)";
    if (still && team.brake) return team.wind < 0.8 ? "They are getting their breath back." : team.pace ? "The brake is on. Let it off. (B)" : hill ? "Tell them to get up, and let the brake off as they lean in. (↑, B)" : "Let the brake off and tell them to get up. (B, ↑)";
    if (team.brake && team.v > 0.05 && s > -0.03) return "The brake is dragging. Let it off. (B)";
    if (team.v > 0.05 && s > 0.03 && team.wind < 0.35) return "They are tiring. Whoa, and set the brake before they are blown. (↓, B)";
    if (s < -0.05 && team.v > 1.9) return "Downhill at a walk, and with the brake on. (↓, B)";
    if (atLot() && job.carried) return "There is the lot, on the left hand. Bring them to a stand. (↓)".replace("left", way.heading(way.at) > 0 ? "left" : "right");
    const { leg, turn } = way.choice, { up, down: falls } = climb(leg);
    if (team.v > 0.05 && way.left < 45 && way.last.leg.ways.length > 1) {
      const where = turn > 0.5 ? "left into" : turn < -0.5 ? "right into" : "straight on along";
      return `At the corner: ${where} ${leg.street}, ${up > 0.03 ? `which climbs ${round(up * 100)}%` : falls > 0.03 ? `which falls ${round(falls * 100)}%` : "which is level"}. (← →)`;
    }
    return "";
  }
  function hear() {
    for (const what of team.take()) {
      if (what === "wreck") { drop(job.carried ? 9 : 2); sounds?.strike([["crash", 1, 0], ["snort", 1, 0.7], ["snort", 0.7, 1.6]]); if (aboard) mourn(); continue; }
      if (what === "blown") sounds?.strike([["snort", 0.9, 0.2]]);
      if (!aboard || crewed && what !== "stuck") continue;
      if (what === "blown") say("They are blown, and stop by themselves.", 5);
      if (what === "stuck") {
        crewed = false;
        const s = slope(-BASE / 2, BASE);
        say(job.carried > 1 ? `They pull with all they have, and she does not stir. It is too much for ${round(s * 100)}%. Throw off a load (L), or back down to an easier street. (J)` : team.can(s) ? "They cannot start her here while they are tired. Set the brake and wait. (B)" : `No team starts this wagon on ${round(s * 100)}%. Back down to an easier street (J), or throw off the load. (L)`, 10);
      }
    }
  }
  function mourn() {
    const [title, words] = wrecks[team.wrecked];
    const begin = () => { $("cabWreck").hidden = true; const n = job.carried; put("pile"); job.carried = n; weigh(); api.changed(); };
    $("cabWreck").replaceChildren(make("h3", { textContent: title }), make("p", { textContent: words }),
      make("div", { className: "choices" }, make("button", { textContent: "Begin again at the wharf", onclick: begin }), make("button", { className: "plain", textContent: "Leave it to the crew", onclick: () => { leave(); give(); } })));
    $("cabWreck").hidden = false;
  }

  // --- The seat. ---
  const eye = new T.Vector3();
  function ride(dt) {
    const yaw = way.heading(way.at - BASE / 2, BASE / 2), k = (x) => +held.has(x);
    pose.yaw += wrap(yaw - look);
    look = yaw;
    const turn = k("arrowleft") - k("arrowright"), nod = k("arrowup") - k("arrowdown");
    if (turn || nod) api.rotate(pose.yaw + turn * dt * 1.5, clamp(pose.pitch + nod * dt, -1.3, 1.32));
    eye.copy(model.eye());
    if (!reducedMotion.matches) eye.y += min(1, abs(team.v)) * (0.008 * Math.sin(team.steps * 2.1) + 0.006 * Math.sin(team.steps * 5.3));
    Object.assign(pose, { x: eye.x, y: -eye.z, z: eye.y - 1.67 });
  }

  // Whoever walks does not walk through the wagon or the horses.
  function fills(x, y, room = 0.28) {
    const box = (d, back, front, half) => { const [u, v] = way.point(way.at + d), a = way.heading(way.at + d), s = (x - u) * Math.cos(a) + (y - v) * Math.sin(a), l = (y - v) * Math.cos(a) - (x - u) * Math.sin(a); return s > back - room && s < front + room && abs(l) < half + room; };
    return box(-BASE / 2, -2.4 - (team.feet ? 2 : 0), 3, 0.85) || box(TEAM, -1.3, 1.7, 0.9);
  }
  const { vehicles } = viewer.terrain;
  viewer.terrain.vehicles = (x, y) => vehicles?.(x, y) || !!model?.group.visible && !aboard && fills(x, y) && !fills(pose.x, pose.y);

  function offer(near, walking = false) {
    if (walking && clock < called) return;
    beckon(offer, near && !aboard ? "Take the lines of the lumber wagon" : "", board);
  }
  // What there is to hear of it: hooves as they come down, wheels, and horses out of breath.
  let bored = 9;
  function voice(dt) {
    const there = !!model?.group.visible, held = !there || !!document.querySelector("dialog[open]");
    if (sounds) {
      const { state } = sounds, falls = model?.falls ?? [], roll = held || !moving ? 0 : abs(team.v) * (quick ? 1.6 : 1);
      if (there) {
        const f = way.point(way.at), h = way.point(way.at + TEAM), { x, y, z } = model.wagon.position, [s] = town.inside(f[0], f[1]);
        sounds.put("wagon", (x + f[0]) / 2, y + 0.6, (z - f[1]) / 2);
        sounds.put("horses", h[0], height(...h) + 0.5, -h[1]);
        state.planks = way.leg.street === "Mill" && s < 81 ? 1 : 0;
      }
      Object.assign(state, { speed: roll, load: min(1, job.carried / 2), brake: team.shoe, breath: held || !mine ? 0 : clamp(1.25 * (1 - team.wind) - 0.15) });
      // At three times the speed one hears every other hoof.
      if (!held) sounds.strike(falls.filter((_, i) => !quick || i % 2).map(([level]) => ["hoof", level * (team.v > 1.9 ? 1 : 0.75), 0]));
      if (!held && (bored -= dt) < 0) { bored = 9 + 14 * Math.random(); sounds.strike(Math.random() < 0.4 ? [["snort", 0.5, 0]] : [["jingle", 0.6, 0], ["jingle", 0.4, 0.14], ["hoof", 0.4, 0.3]]); }
      sounds.update(dt);
    }
  }
  // One step of the way, and what the teamster does with the lines.
  function drive(dt) {
    const s = slope(-BASE / 2, BASE), ahead = slope(TEAM, 1.4);
    if (crewed && !team.wrecked) {
      const goals = job.carried ? doors : [town.pile], leg = way.last.leg, here = goals.some((q) => within(q, job.carried ? 3 : 1));
      if (way.last.part === leg && way.left < 30 && !(goals.some((q) => q.leg === leg && way.at - way.on(way.at).from < q.at))) {
        const { turn } = guide(town, leg, goals.map((q) => q.leg), cost) ?? { turn: 0 };
        way.wish = turn > 0.5 ? 1 : turn < -0.5 ? -1 : 0;
      }
      teamster(team, { slope: s, steep: climb(way.leg).up > 0.1 || climb(way.leg).down > 0.08 || goals.some((q) => within(q, 14)), stop: here });
      if (here && team.v === 0) {
        crewed = false;
        if (job.carried) handle();
        else say(job.ready(0) ? "Back in the lane. Put the next load on. (O)" : "Back in the lane.", 6);
      }
    }
    const bend = wrap(way.heading(way.at + 1) - way.heading(way.at - 1)) / 2;
    const gone = way.move(team.step(dt, { slope: s, ahead, bend }));
    // At the very beginning of its way it can back no farther.
    if (team.v < 0 && gone > -1e-6) team.v = 0;
    return gone;
  }

  return {
    board, leave, key, give,
    get aboard() { return aboard; },
    get mine() { return mine; },
    get model() { return model; },
    get way() { return way; },
    get team() { return team; },
    get lively() { return moving; },
    // From the paper: to the pile, on a day on which there is something to haul, and up on the seat.
    begin() {
      if (job.hauled >= job.loads.length) return;
      toDay(job.hauled);
      if (!mine) { stands = "pile"; put("pile"); }
      board();
    },
    release() { held.clear(); team.backing = false; },
    pick(hit) {
      let o = hit?.object;
      while (o && o !== model?.group) o = o.parent;
      if (!o) return false;
      called = 0;
      offer(true);
      called = clock + 8;
      return true;
    },
    step(dt) {
      const moved = this.go(dt);
      voice(dt);
      return moved;
    },
    go(dt) {
      const here = open_() && (mine || works()) || passing();
      moving = false;
      if (!here) {
        const was = !!model?.group.visible;
        if (aboard) leave(true);
        if (was) model.group.visible = false;
        stands = mine ? stands : "";
        beckon(offer, "");
        return was;
      }
      clock += dt;
      if (document.querySelector("dialog[open]")) return false;
      model ??= teamModel(viewer.scene);
      // It does not appear on top of somebody.
      if (!mine && !model.group.visible) { stand(); if (fills(pose.x, pose.y, 0.8)) return false; }
      let moved = !model.group.visible;
      model.group.visible = true;
      if (mine && !aboard && from(place()) > FAR) {
        give();
        if (!works()) return true;
      }
      if (!mine) moved = stand() || moved;
      else if (aboard || abs(team.v) > 0) {
        const long = dt * (quick ? 3 : 1), n = max(1, Math.ceil(long / 0.034)), at = way.at;
        for (let i = 0; i < n; i++) drive(long / n);
        hear();
        const gone = way.at - at;
        moving = abs(team.v) > 0;
        if (moving || told !== team.v) { model.put(way, height, { gone, v: team.v, pull: team.pull, dt: long }); moved = true; }
        told = team.v;
        if (aboard) ride(dt);
      } else if (moved) model.put(way, height);
      if (clock >= tick) {
        tick = clock + 0.1;
        word();
        if (aboard) refresh();
        else offer(open_() && (from(place()) < 3.6 || from(way.point(way.at + TEAM)) < 2.6), true);
      }
      return moved;
    },
  };
}

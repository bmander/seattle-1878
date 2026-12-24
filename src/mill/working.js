import * as T from "three";
import { beckon, code, crewWord, gaugeRow, hands, make, panelRows } from "../machinery/hands.js";
import { landing } from "../hop.js";
import { closeManual, openBook } from "../machinery/manual.js";
import { clamp, wrap } from "../maths.js";
import { Bill, bills } from "./bill.js";
import { billBook } from "./billBook.js";
import { footprints, LANE, lay } from "./lumberPile.js";
import { millBook } from "./millBook.js";
import { controlsAt, millControls } from "./millControls.js";
import { millModel } from "./millModel.js";
import { DECK, FLOOR, stations } from "./millPlan.js";
import { millSounds } from "./millSound.js";
import { millSteam } from "./millSteam.js";
import { advice, readings, refusals, wrecks } from "./millWords.js";
import { Mill } from "./millWorks.js";
import { engineSteam } from "../machinery/steam.js";
import { spare } from "../spare.js";
import { day, decimal, evening, when } from "../time.js";
// Working in Yesler's mill: the seven places where a hand can stand, the levers there,
// the panel below, and the crew, who do everything that the visitor leaves alone.
const { abs, max, min, sin, cos, hypot, round, PI } = Math;
const $ = (id) => document.getElementById(id);
// How the page offers a place to somebody who walks up to it, and what the crew says.
const greetings = {
  fire: ["Tend the boiler", "This is the boiler. The mill book hangs by every place. (U)"],
  engine: ["Take the main engine", "The big engine. It turns the saws, the carriage and the log chains."],
  logs: ["Bring up the logs", "The log slip. The boom lies in front of you."],
  saw: ["Take the head saw", "The sawyer’s place. Mind the blade."],
  finish: ["Take the finishing engine", "The small engine turns the edger, the rolls, the swing saw and the planer."],
  edger: ["Work the edger", "The edger takes the bark off both sides of a board."],
  trim: ["Work the swing saw", "Here the boards get their length and go to the pile."],
};
const RUN = 88, SEEN = 50, CLOSE = 9; // metres from the hall: at work, seen to move, drawn in every frame
const DAYS = 0.012; // of a year, near enough to the days of an order
const STORE = "sea1878.orders.v1";
const STRAY = 1.2; // how far one can step from a place without leaving it

export function working({ viewer, city, terrain, pose, canvas, reducedMotion, sound, api }) {
  const { origin: [ox, oy], angle } = city.waterfront, ca = cos(angle), sa = sin(angle), { long, half } = { long: 62, half: 7 };
  const mill = new Mill(), voices = millSounds(sound), steam = engineSteam(viewer.scene), breathe = millSteam();
  let model = null, at = null, controls = [], inputs = new Map(), held = new Set(), caught = new Set(), home = [0, 0];
  const house = new Bill(bills.miller); // kept when it is laid aside, and from one visit to the next
  try { house.restore(JSON.parse(localStorage.getItem(STORE))?.[house.id]); } catch { /* It begins anew. */ }
  let kept = JSON.stringify(house.kept), stood = [], lots = "", old = true;
  function keep() {
    if (kept === (kept = JSON.stringify(house.kept))) return;
    try { localStorage.setItem(STORE, JSON.stringify({ [house.id]: house.kept })); } catch { /* It holds until the page closes. */ }
  }
  let notice = null, clock = 0, tick = 0, called = 0, shown = 0, near = false, open = true, turned = 0, restless = false, whole = false;
  // Between the town and the mill: s east along the hall, l north of its ridge.
  const inside = (x, y) => [ca * (x - ox) + sa * (y - oy), ca * (y - oy) - sa * (x - ox)];
  const outside = (s, l) => [ox + s * ca - l * sa, oy + s * sa + l * ca];
  const distance = () => {
    const [s, l] = inside(pose.x, pose.y);
    return hypot(max(0, -s, s - long), max(0, abs(l) - half), max(0, pose.z - FLOOR - 6));
  };

  // --- The lumber on the wharf. ---
  const ordered = decimal(house.data.ordered), sawn = decimal(house.data.sawn);
  let site = null; // where the house is built, see house/building.js
  function pile(dt, atOnce) {
    const heap = model.parts.pile;
    if (!heap) return false;
    // What was stacked on an earlier visit lies there already.
    const { taken } = house.job.shown(when.now), gone = house.job.gone(taken);
    const changed = heap.stand(house, when.now > ordered - DAYS, dt, atOnce || old, gone);
    old = false;
    if (!changed) return false;
    const here = heap.here, now = [taken, ...here].join();
    if (lots !== (lots = now)) stood = footprints(lay(house.lines, house.stacked, { count: (i) => house.lines[i].lot - gone[i] }), (line) => here.has(line));
    return true;
  }
  const beside = (s, l, [s0, s1, l0, l1]) => hypot(max(0, s0 - s, s - s1), max(0, l0 - l, l - l1));
  // Whoever stands where a stack comes to lie may walk off.
  const { vehicles } = viewer.terrain ?? {};
  if (viewer.terrain) viewer.terrain.vehicles = (x, y) => {
    if (vehicles?.(x, y)) return true;
    if (!stood.length || !model?.group.visible || when.now <= ordered - DAYS) return false;
    const [s, l] = inside(x, y), [u, v] = inside(pose.x, pose.y);
    return stood.some((box) => beside(s, l, box) < 0.29 && beside(u, v, box) >= 0.29);
  };
  // To the pile, in the lane between the stacks, on a day on which it lies there.
  function toPile() {
    leave(true);
    if (!evening(when.now) || when.now < ordered) when.set(house.next ? ordered : sawn);
    const [x, y] = outside((LANE[0] + LANE[1]) / 2, 1.6);
    api.stand([x, y], angle + PI / 2);
    api.changed();
  }

  // The machines are made ahead while the eye rests, with their shaders. Who comes sooner
  // finds them growing part by part.
  spare.add({
    waiting: () => !model?.ready && evening(when.now),
    soon: () => false,
    work() {
      model ??= millModel(viewer.scene, city.waterfront);
      model.grow();
      if (!model.ready) return;
      model.show(mill, clock, 0);
      viewer.prepare();
    },
  });

  // After a visitor has gone, the crew brings everything back to work, however far off
  // that visitor is by then. Only then may the mill rest while nobody looks.
  function settled() {
    if (!at && mill.main.turns * 60 > 48 && mill.small.turns * 60 > 76 && mill.saws.turns * 60 > 370) restless = false;
  }

  // --- Taking a place and leaving it. ---
  function take(station) {
    if (pose.photo || !evening(when.now)) return;
    if (at === station) return;
    while (model?.grow());
    held.clear();
    caught.clear();
    grips.let();
    api.still();
    if (!at) api.zoom(0.86);
    letGo();
    at = station;
    home = outside(station.at[0], station.at[1]);
    api.fly();
    const [x, y] = home, ground = terrain().height(x, y);
    Object.assign(pose, { x, y, z: Number.isFinite(ground) ? ground : FLOOR + station.at[2], yaw: angle + station.look[0], pitch: station.look[1] });
    api.spot(x, y);
    panel();
    document.querySelector("main").classList.add("aboard");
    beckon(offer, "");
    say(greetings[station.id][1], 5);
    if (mill.wrecked) mourn();
    api.changed();
  }
  // Nothing stays pressed that a hand held.
  function letGo() {
    if (at) for (const c of controls) if (c.kind === "hold") mill.ctl[c.id] = 0;
  }
  function leave(quiet = false) {
    if (!at) return;
    letGo();
    if (mill.wrecked) mill.mend();
    mill.secure();
    restless = true;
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
  function panel() {
    controls = controlsAt(at.id);
    const box = $("cab");
    box.hidden = false;
    box.classList.toggle("folded", !open);
    const rows = panelRows(controls, {
      set, work,
      text: (c, v) => c.kind === "dial" ? c.unit(v) : c.id === "carriage" ? (abs(v) < 0.02 ? "stands" : `${v > 0 ? "feed" : "back"} ${round(abs(v) * 100)}%`) : v < 0.01 ? "shut" : round(v * 100) + "%",
    });
    inputs = rows.inputs;
    const gauges = make("div", { className: "gauges" });
    readings(mill, at.id).forEach((_, i) => gauges.append(gaugeRow(inputs, i, "")));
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
    const fold = make("button", { className: "plain", textContent: open ? "Hide panel" : "Show panel", onclick: () => { open = !open; box.classList.toggle("folded", !open); fold.textContent = open ? "Hide panel" : "Show panel"; fold.setAttribute("aria-expanded", open); fold.blur(); } });
    fold.setAttribute("aria-expanded", open);
    box.replaceChildren(
      make("div", { className: "cabHead" }, make("strong", { textContent: at.name }), gauges,
        make("div", { className: "cabTools" }, alone,
          make("button", { onclick: paper }, make("span", { textContent: "House order" }), make("kbd", { textContent: "P" })),
          make("button", { onclick: book }, make("span", { textContent: "Mill book" }), make("kbd", { textContent: "U" })), fold,
          make("button", { onclick: () => leave() }, make("span", { textContent: "Step away" }), make("kbd", { textContent: "E" })))),
      make("div", { className: "cabBody" }, rows.slides, rows.switches, places));
    refresh();
  }
  function refresh() {
    for (const c of controls) inputs.get(c.id)?.(c.id === "crew" ? mill.crew[at.id] : mill.ctl[c.id] ?? 0);
    readings(mill, at.id).forEach(([name, text], i) => inputs.get("read-" + i)?.(String(text), name));
    for (const { id } of stations) inputs.get("place-" + id)(mill.crew[id]);
    inputs.get("alone")(stations.every(({ id }) => !mill.crew[id]));
  }
  const book = () => {
    api.still();
    held.clear();
    letGo();
    openBook(millBook, api.invalidate);
  };
  // The bill of lumber for the house, and what one can do with it.
  function paper() {
    api.still();
    held.clear();
    letGo();
    openBook(billBook(house, mill.bill === house, deal, when.now, site, sure), api.invalidate);
  }
  const piece = (q) => `${q.thick} × ${q.wide}, ${q.long} feet`;
  let sure = false; // whether one has been asked if all of it may go
  function deal(what) {
    if (what === "anew" && !sure) { sure = true; return paper(); }
    sure = false;
    if (what === "anew") { mill.layAside(); house.clear(); say("The order is back with the crew, as if nobody had taken it.", 7); }
    if (what === "take" && mill.accept(house)) {
      if (abs(when.now - ordered) > DAYS) when.set(ordered);
      say(`The order for ${house.data.name} is in hand. First: ${piece(mill.order)}.`, 9);
    } else if (what === "aside" && mill.layAside()) say(`The bill waits. The mill saws for the yard again: ${piece(mill.order)}.`, 7);
    else if (what === "rest") mill.leaveRest();
    else if (what === "works") {
      house.asked = true;
      const { name, ready } = house.data.works, by = decimal(ready);
      say(`A boy runs to ${name} with the list. ${when.now < by ? `The doors and windows will be ready by ${day(by)}.` : "The doors and windows are ready there."}`, 8);
    }
    closeManual();
    keep();
    if (what === "pile") return toPile();
    if (["send", "drive", "house", "finish", "crew", "rise", "anew"].includes(what) || what.startsWith("day-")) {
      if (["house", "rise"].includes(what) || what.startsWith("day-") || what === "finish" || what === "drive") leave(true);
      site?.act(what);
    }
    api.changed();
  }
  // The rest of the lot takes the crew some days, and the date moves on with them. Not for
  // somebody who has gone to another year in the meantime.
  function filled({ data, pieces, feet }) {
    if (when.now > ordered - DAYS && when.now < sawn) when.set(sawn, { animate: !reducedMotion.matches });
    if (at) say(`The bill is filled. It is ${day(sawn)}, and all ${pieces.toLocaleString("en-US")} pieces for ${data.name} are sawn, ${round(feet).toLocaleString("en-US")} feet. They go to the pile at the east end of the wharf.`, 12);
  }

  // --- Hands on the controls. ---
  const control = (id) => controls.find((c) => c.id === id);
  // Whoever touches a lever has that place. The whistle anybody may blow.
  function mine(id) {
    if (!mill.crew[at.id] || id === "whistle" || !millControls[at.id].some((c) => c.id === id)) return;
    mill.crew[at.id] = false;
    say(`You have the ${at.name.toLowerCase()} now. Y gives it back to the ${at.crew}.`, 5);
  }
  function set(id, v) {
    const [a, b] = control(id).range, was = mill.ctl[id];
    mine(id);
    v = clamp(v, a, b);
    if (a < 0 && abs(v) < 0.02) v = 0;
    mill.ctl[id] = v;
    if (round(v * 8) !== round(was * 8)) voices.strike(id === "carriage" ? "latch" : "valve", 0.4, 0, at.id);
    api.invalidate();
  }
  function work(id, way) {
    const c = control(id), { ctl } = mill;
    api.invalidate();
    if (c.kind === "hold") {
      if (way) mine(id);
      ctl[id] = way ? 1 : 0;
      return;
    }
    if (!way) return;
    if (id === "manual") return book();
    if (id === "bill") return paper();
    if (id === "leave") return leave();
    if (id === "crew") {
      const crew = (mill.crew[at.id] = !mill.crew[at.id]);
      return say(crew ? `The ${at.crew} takes the ${at.name.toLowerCase()} again.` : `The ${at.crew} steps back. The ${at.name.toLowerCase()} is yours.`);
    }
    if (c.kind === "read") return look(id);
    mine(id);
    if (c.kind === "dial") {
      const i = c.steps.indexOf(ctl[id]);
      ctl[id] = c.steps[clamp(i + way, 0, c.steps.length - 1)];
      return voices.strike("latch", 0.5, 0, at.id);
    }
    if (c.kind === "switch") {
      ctl[id] = ctl[id] ? 0 : 1;
      return voices.strike(id === "door" ? "door" : ["feed", "cocks", "cocks2"].includes(id) ? "valve" : "latch", 0.8, 0, at.id);
    }
    const answer = mill.act(id);
    if (answer !== true) say(refusals[answer] ?? "");
  }
  function look(id) {
    const { pressure, water: w } = mill.boiler;
    if (id === "gauge") return say(`${round(pressure / 6.895)} pounds. The valve lifts at ${round(mill.boiler.lifts / 6.895)}.`);
    if (id === "tryCocks") voices.strike("valve", 0.9, 0, at.id);
    say(id === "glass" ? (w <= 0 ? "No water in sight. Start the pump now, and let the fire die." : `The glass stands ${w > 0.75 ? "high" : w > 0.4 ? "about half full" : w > 0.18 ? "low" : "very low"}.`)
      : `Top cock ${w > 0.85 ? "water" : "steam"}, middle ${w > 0.5 ? "water" : "steam"}, bottom ${w > 0.15 ? "water" : "steam"}.`);
  }
  function workAlone() {
    const alone = stations.every(({ id }) => !mill.crew[id]);
    for (const { id } of stations) mill.crew[id] = alone;
    say(alone ? "The crew is back at every place." : "The whole mill is yours. The crew sits down on the lumber to watch.", 6);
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
    // Held down, an arrow runs along the dial.
    if (c?.kind === "dial") { if (!e.repeat || (turned = !turned)) work(c.id, code(c.keys[0]) === k ? -1 : 1); return true; }
    if (e.repeat) return true;
    if (c) work(c.id, true);
    else if (stations[+k - 1]) take(stations[+k - 1]);
    else if (k === "x") workAlone();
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
      if (c.kind === "slide") return set(c.id, mill.ctl[c.id] - dy / (c.range[0] < 0 ? 130 : 190));
      slack += dx - dy;
      const n = Math.trunc(slack / 24);
      if (n) work(c.id, Math.sign(n));
      slack -= n * 24;
    },
    invalidate: api.invalidate, far: 3.2,
  });
  // Only what belongs to the place where one stands.
  const reach = { get grabs() { return model.grabs.filter((g) => control(g.name)); }, get hot() { return model.hot; } };

  // --- What the crew says. ---
  function say(text, hold = 4.5) {
    notice = text ? { text, until: clock + hold } : null;
    word();
  }
  function word() {
    crewWord(say, mill.wrecked && at ? "" : notice && notice.until > clock ? notice.text : at ? alarm() || advice(mill, at.id) || "" : "");
  }
  // What cannot wait, at another place that nobody but the visitor looks after.
  function alarm() {
    const { crew, boiler, main } = mill;
    if (at.id !== "fire" && !crew.fire && boiler.water < 0.2) return "The water is low in the boiler, and nobody is there. (1)";
    if (at.id !== "engine" && !crew.engine) {
      if (main.turns * 60 > 72) return "The big engine is running away! (2)";
      if (main.knocking) return "The big engine is knocking. There is water in the cylinder. (2)";
    }
    return "";
  }
  function hear() {
    for (const [type, detail] of mill.take()) {
      voices.hear(type, detail);
      if (type === "wreck" && at) mourn();
      if (type === "bill") filled(detail);
      if (!at) continue;
      if (type === "order") say(`The order is filled. Next: ${mill.order.text.replace(/^./, (a) => a.toLowerCase())}, ${mill.order.want} pieces of ${mill.order.thick} × ${mill.order.wide}, ${mill.order.long} feet.`, 9);
      if (type === "lot") say(`That is enough of ${piece(detail)}${detail.lot > detail.want ? `. The crew sees to the other ${detail.lot - detail.want} and stacks them on the wharf` : ". It goes out to the wharf"}.${mill.bill ? ` Next: ${piece(mill.order)}.` : ""}`, 8);
      if (type === "noFuel" && !mill.crew.fire) say("There are no slabs left. The saws make the fuel.");
      if (type === "stall" && !mill.crew.saw) say("The saw has stalled in the cut. Run the carriage back to free it. (↓)", 6);
      if (type === "loose" && !mill.crew.saw) say("The log rolls on the blocks. Nothing holds it but the dogs.", 6);
    }
  }
  function mourn() {
    const [title, text] = wrecks[mill.wrecked.what];
    const mend = () => { mill.mend(); $("cabWreck").hidden = true; api.changed(); };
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
    beckon(offer, station && !at ? (station === stack ? `Look over ${house.data.name.replace(" house", " lumber")}` : greetings[station.id][0]) : "", () => (station === stack ? paper() : take(station)));
  }
  const stack = { id: "pile" };
  // Close beside a stack, or a step farther off and turned to it.
  function byPile() {
    if (!stood.length || when.now <= ordered - DAYS || abs(pose.z - FLOOR - DECK) > 0.6) return null;
    const [s, l] = inside(pose.x, pose.y), way = pose.yaw - angle;
    return stood.some((box) => {
      const far = beside(s, l, box);
      return far < 1.6 || (far < 2.6 && beside(s + 1.2 * cos(way), l + 1.2 * sin(way), box) < far - 0.5);
    }) ? stack : null;
  }
  // The place one has walked up to: close by, and more or less in front.
  function closest() {
    let best = null, least = 1.9;
    const [s, l] = inside(pose.x, pose.y);
    for (const station of stations) {
      if (abs(pose.z - FLOOR - station.at[2]) > 0.6) continue;
      const far = hypot(s - station.at[0], l - station.at[1]) + 0.25 * abs(wrap(pose.yaw - angle - station.look[0]));
      if (far < least) { least = far; best = station; }
    }
    return best;
  }

  const sounds = (dt, far) => model?.ready && voices.update(mill, model.places, model.group.matrixWorld, dt, clock, { far, at: at?.id ?? null });
  return {
    mill, take, leave, key, paper, keep, bill: house,
    set site(value) { site = value; },
    get model() { return model; },
    get aboard() { return at; },
    // Whether something moves in every frame, so that the walk need not hurry on its account.
    get lively() { return near; },
    release() {
      held.clear();
      caught.clear();
      letGo();
    },
    show(id) {
      const station = stations.find((s) => s.id === id);
      if (!station || !evening(when.now)) return;
      model ??= millModel(viewer.scene, city.waterfront);
      take(station);
    },
    // A click on a machine from the floor.
    pick(hit) {
      let o = hit?.object;
      while (o && o !== model?.group) o = o.parent;
      if (!o || landing(hit, terrain())) return false;
      if (hit.object.name === "pile") { offer(stack); return true; }
      const [s, l] = inside(hit.point.x, -hit.point.z), far = ({ at: [a, b] }) => hypot(a - s, b - l);
      const station = stations.reduce((a, b) => (far(b) < far(a) ? b : a));
      if (far(station) < 5) offer(station);
      return true;
    },
    // Called every frame. Tells whether the picture has changed.
    step(dt, now) {
      // The machines and the crew go with their year, like the trains.
      const its = evening(when.now), far = distance(), here = its && !pose.photo && far < 170;
      if (!its && at) leave();
      near = false;
      if (model) model.group.visible = here;
      if (!here) {
        sounds(dt, Infinity);
        beckon(offer, "");
        while (steam.busy) steam.update([], 0.5, viewer.camera);
        if (restless) {
          mill.step(dt);
          mill.take();
          settled();
        }
        return false;
      }
      model ??= millModel(viewer.scene, city.waterfront);
      if (model.grow()) {
        if (model.ready) model.show(mill, clock, 0);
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
          const was = mill.ctl[c.id], v = was + way * c.rate * dt;
          // The lever drops into its notch in the middle and stays until the key is pressed afresh.
          if (c.detent && was * v < 0) { set(c.id, 0); caught.add(code(c.keys[way > 0 ? 0 : 1])); }
          else set(c.id, v);
        }
        ride(dt);
      }
      if (lively) {
        mill.step(dt);
        hear();
        settled();
        near = far < CLOSE;
      } else if (restless) {
        mill.step(dt);
        hear();
        settled();
        if (!restless) {
          model.show(mill, clock, 0);
          moved = true;
        }
      }
      const due = now >= tick;
      if (lively && far < SEEN && (near && !viewer.software || due)) {
        model.show(mill, clock, min(0.2, shown));
        steam.update([], min(0.2, shown), viewer.camera, (tools, passed) => breathe(mill, model, tools, passed));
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
        const more = model.detail(far < 25);
        whole = far < 25 && !more;
        if (more) moved = true;
        word();
        if (at) refresh();
        else offer(document.querySelector("dialog[open]") ? null : (far < 8 ? closest() : null) ?? byPile(), true);
        keep();
      }
      if (pile(dt, far > RUN || reducedMotion.matches)) moved = true;
      if (whole && model.shade(viewer.software ? 40 : 5, dt)) moved = true;
      sounds(dt, far);
      return moved;
    },
  };
}

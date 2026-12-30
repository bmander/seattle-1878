import * as T from "three";
import { gaugeRow, hands, make, notches, panelRows, partOf } from "../machinery/hands.js";
import { landing } from "../hop.js";
import { closeManual, openBook } from "../machinery/manual.js";
import { byKey, clearPanel, clearWreck, crew, folding, keyboard, offers, placeRow, push, reach, showPanel, tool, wreckNote } from "../machinery/post.js";
import { lookRound } from "../machinery/seat.js";
import { clamp } from "../maths.js";
import { Bill, bills } from "./bill.js";
import { billBook } from "./billBook.js";
import { beside, blocks, footprints, LANE, lay } from "./lumberPile.js";
import { millBook } from "./millBook.js";
import { controlsAt, millControls } from "./millControls.js";
import { DRAWN, MADE, stored, toMill } from "./millDates.js";
import { DECK, FLOOR, stations } from "./millPlan.js";
import { millSounds } from "./millSound.js";
import { millSteam } from "./millSteam.js";
import { advice, readings, refusals, wrecks } from "./millWords.js";
import { Mill } from "./millWorks.js";
import { engineSteam } from "../machinery/steam.js";
import { spare, until } from "../spare.js";
import { day, evening, when } from "../time.js";
import { workplaces } from "../workplaces.js";
// Working in Yesler's mill: the seven places where a hand can stand, the levers there,
// the panel below, and the crew, who do everything that the visitor leaves alone. A place shows
// when one walks up to it, see machinery/post.js. What one has taken stays one's own from place
// to place, until one walks out of the mill.
const { abs, max, min, sin, cos, hypot, round, PI } = Math;
const $ = (id) => document.getElementById(id);
// How the page offers the way to a machine that somebody has clicked, and what the crew says there.
const greetings = {
  fire: ["Tend the boiler", "This is the boiler. The mill book hangs by every place. (U)"],
  engine: ["Take the main engine", "The big engine. It turns the saws, the carriage and the log chains."],
  logs: ["Bring up the logs", "The log slip. The boom lies in front of you."],
  saw: ["Take the head saw", "The sawyer’s place. Mind the blade."],
  finish: ["Take the finishing engine", "The small engine turns the edger, the rolls, the swing saw and the planer."],
  edger: ["Work the edger", "The edger takes the bark off a board, and rips a wide one. What is left over waits for your word."],
  trim: ["Work the swing saw", "Here the boards get their length and go to the pile."],
};
const RUN = 88, SEEN = 50, CLOSE = 9, GONE = 14; // metres from the hall: at work, seen to move, drawn in every frame, and out of the mill for good
const SHADERS = 20000; // milliseconds that the machines wait for their shaders at most
const SLICE = 8; // milliseconds of each frame for a drawing that somebody waits for
const DAYS = 0.012; // of a year, near enough to the days of an order
const AGAIN = 30000; // milliseconds after which a drawing that did not come is fetched anew

export function working({ viewer, city, terrain, pose, canvas, reducedMotion, sound, api }) {
  const { origin: [ox, oy], angle } = city.waterfront, ca = cos(angle), sa = sin(angle);
  const mill = new Mill(), voices = millSounds(sound), steam = engineSteam(viewer.scene), breathe = millSteam();
  let model = null, at = null, controls = [], inputs = new Map(), held = new Set(), caught = new Set();
  const bill = new Bill(bills.miller); // kept when it is laid aside, and from one visit to the next
  bill.restore(stored.get(bill.id));
  let kept = JSON.stringify(bill.kept), stood = [], lots = "", old = true;
  function keep() {
    if (kept === (kept = JSON.stringify(bill.kept))) return;
    stored.set(bill.id, bill.kept);
  }
  const calls = offers(() => clock), fold = folding();
  let clock = 0, tick = 0, shown = 0, near = false, turned = 0, row = null, restless = false, whole = false;
  let mine = false; // whether the visitor has had a hand in it since they came
  const me = {};
  const engaged = () => at || mine;
  // Between the town and the mill: s east along the hall, l north of its ridge.
  const inside = (x, y) => [ca * (x - ox) + sa * (y - oy), ca * (y - oy) - sa * (x - ox)];
  const outside = (s, l) => [ox + s * ca - l * sa, oy + s * sa + l * ca];
  const distance = () => hypot(toMill(city.waterfront, pose.x, pose.y), max(0, pose.z - FLOOR - 6));

  // --- The lumber on the wharf. ---
  const { ordered, sawn } = bill.job.dates;
  let site = null; // where the house is built, see house/building.js
  function pile(dt, atOnce) {
    const heap = model.parts.pile;
    if (!heap) return false;
    // What was stacked on an earlier visit lies there already.
    const { taken } = bill.job.shown(when.now), gone = bill.job.gone(taken);
    const changed = heap.stand(bill, when.now > ordered - DAYS, dt, atOnce || old, gone);
    old = false;
    if (!changed) return false;
    const here = heap.here, now = [taken, ...here].join();
    if (lots !== (lots = now)) stood = footprints(lay(bill.lines, bill.stacked, { count: (i) => bill.lines[i].lot - gone[i] }).filter(({ line }) => here.has(line)));
    return true;
  }
  const { vehicles } = viewer.terrain ?? {};
  if (viewer.terrain) viewer.terrain.vehicles = (x, y) => {
    if (vehicles?.(x, y)) return true;
    if (!stood.length || !model?.group.visible || when.now <= ordered - DAYS) return false;
    return blocks(stood, inside(x, y), inside(pose.x, pose.y));
  };
  // To the pile, in the lane between the stacks, on a day on which it lies there.
  function toPile() {
    if ((!evening(when.now) || when.now < ordered) && when.set(bill.next ? ordered : sawn) === false) return;
    const [x, y] = outside((LANE[0] + LANE[1]) / 2, 1.6);
    api.stand([x, y], angle + PI / 2);
    api.changed();
  }

  // The machines go on as they would, whether they are drawn or not. Their drawing is fetched when
  // somebody comes near, and made ahead a slice at a time. It shows once its shaders are there, so
  // that no picture waits for them. Once made it stays.
  let coming = null, dressing = null, dressed = false;
  const drawing = () => coming ??= import("./millModel.js").then(({ millModel }) => {
    model = millModel(viewer.scene, city.waterfront);
    model.group.visible = false;
    spare.wake();
  }, (error) => {
    console.warn("The machines of the mill did not come:", error);
    setTimeout(() => (coming = null), AGAIN);
  });
  function dress() {
    return dressing ??= (async () => {
      model.show(mill, clock, 0);
      viewer.prepare();
      await until(viewer.ready, SHADERS);
      dressed = true;
      api.invalidate();
    })();
  }
  spare.add({
    waiting: () => !!model && !model.ready && evening(when.now),
    soon: () => distance() < MADE,
    far: distance,
    work(until) {
      model.grow(until);
      if (model.ready) dress();
    },
  });

  // After a visitor has gone, the crew brings everything back to work, however far off
  // that visitor is by then. Only then may the mill rest while nobody looks.
  function settled() {
    if (!mine && mill.main.turns * 60 > 48 && mill.small.turns * 60 > 76 && mill.saws.turns * 60 > 370) restless = false;
  }

  // --- Coming to a place, and going away from it. ---
  // By a link, a figure or a click one is there at once, or as soon as there is something to see.
  function go(station) {
    if (pose.photo || !evening(when.now)) return;
    if (!dressed) {
      return drawing().then(() => {
        if (!model) return;
        model.grow(Infinity);
        return dress().then(() => go(station));
      });
    }
    api.still();
    api.fly();
    const [x, y] = outside(station.at[0], station.at[1]), ground = terrain().height(x, y);
    Object.assign(pose, { x, y, z: Number.isFinite(ground) ? ground : FLOOR + station.at[2], yaw: angle + station.look[0], pitch: station.look[1] });
    api.spot(x, y);
    calls.wait(0);
    calls.end();
    come(station);
    api.changed();
  }
  function come(station) {
    if (at === station) return;
    letGo();
    at = station;
    panel();
    say(greetings[station.id][1], 5);
  }
  // Nothing stays pressed that a hand held.
  function letGo() {
    held.clear();
    caught.clear();
    grips.let();
    if (at) for (const c of controls) if (c.kind === "hold") mill.ctl[c.id] = 0;
  }
  // The place is out of reach. What one has taken there waits for one.
  function part() {
    if (!at) return;
    letGo();
    const { id, name } = at, alone = stations.every((s) => !mill.crew[s.id]);
    at = null;
    clearPanel(me);
    hush();
    api.forget("station");
    api.invalidate();
    if (!mill.crew[id] && !alone) say(`You still have the ${name.toLowerCase()}. Walk out of the mill, and the crew takes over.`, 5);
  }
  // Out of the mill. The crew has all of it again.
  function leave() {
    part();
    if (!mine) return;
    mine = false;
    if (mill.wrecked) mill.mend();
    mill.secure();
    restless = true;
    clearWreck();
    hush();
    api.invalidate();
  }

  // --- The panel. ---
  function panel() {
    controls = controlsAt(at.id);
    const rows = panelRows(controls, {
      set, work,
      text: (c, v) => c.kind === "dial" ? c.unit(v) : c.id === "carriage" ? (abs(v) < 0.02 ? "stands" : `${v > 0 ? "feed" : "back"} ${round(abs(v) * 100)}%`) : v < 0.01 ? "shut" : round(v * 100) + "%",
    });
    inputs = rows.inputs;
    const gauges = make("div", { className: "gauges" });
    readings(mill, at.id).forEach((_, i) => gauges.append(gaugeRow(inputs, i, "")));
    row = placeRow({ stations, at, inputs, go, workAlone });
    showPanel(me,
      make("div", { className: "cabHead" }, make("strong", { textContent: at.name }), gauges,
        make("div", { className: "cabTools" }, row.alone,
          tool("House order", "P", paper),
          tool("Mill book", "U", book), fold.button($("cab")))),
      make("div", { className: "cabBody" }, rows.slides, rows.switches, row.places));
    refresh();
  }
  function refresh() {
    for (const c of controls) inputs.get(c.id)?.(c.id === "crew" ? mill.crew[at.id] : mill.ctl[c.id] ?? 0);
    readings(mill, at.id).forEach(([name, text], i) => inputs.get("read-" + i)?.(String(text), name));
    row.show(mill.crew);
  }
  const book = () => {
    api.still();
    letGo();
    openBook(millBook, api.invalidate);
  };
  // The bill of lumber for the house, and what one can do with it.
  function paper() {
    api.still();
    letGo();
    openBook(billBook(bill, mill.bill === bill, deal, when.now, site, sure), api.invalidate);
  }
  const piece = (q) => `${q.thick} × ${q.wide}, ${q.long} feet`, low = (text) => text.replace(/^./, (a) => a.toLowerCase());
  let sure = false; // whether one has been asked if all of it may go
  // What the paper can ask of the mill. All else is for the lot.
  const deeds = {
    anew() {
      mill.layAside();
      bill.clear();
      say("The order is back with the crew, as if nobody had taken it.", 7);
      site?.act("anew");
    },
    take() {
      if (abs(when.now - ordered) > DAYS && when.barred(ordered) || !mill.accept(bill)) return;
      if (abs(when.now - ordered) > DAYS) when.set(ordered);
      say(`The order for ${bill.data.name} is in hand. ${bill.open.length} sizes are open, and any board that fits one of them counts.`, 9);
    },
    aside() { if (mill.layAside()) say(`The bill waits. The mill saws for the ${mill.open.length} orders of the yard again.`, 7); },
    rest() { mill.leaveRest(); },
    works() {
      bill.asked = true;
      const { ready } = bill.job.dates;
      say(`A boy runs to ${bill.data.works.name} with the list. ${when.now < ready ? `The doors and windows will be ready by ${day(ready)}.` : "The doors and windows are ready there."}`, 8);
    },
    pile: toPile,
    drive() { site?.act("drive"); },
  };
  function deal(what) {
    if (what === "anew" && !sure) { sure = true; return paper(); }
    sure = false;
    closeManual();
    if (deeds[what]) deeds[what]();
    else site?.act(what);
    keep();
    api.changed();
  }
  // The rest of the lot takes the crew some days, and the date moves on with them. Not for
  // somebody who has gone to another year in the meantime.
  function filled({ data, pieces, feet }) {
    if (when.now > ordered - DAYS && when.now < sawn) when.set(sawn, { animate: !reducedMotion.matches, passes: true });
    if (engaged()) say(`The bill is filled. It is ${day(sawn)}, and all ${pieces.toLocaleString("en-US")} pieces for ${data.name} are sawn, ${round(feet).toLocaleString("en-US")} feet. They go to the pile at the east end of the wharf.`, 12);
  }

  // --- Hands on the controls. ---
  const control = (id) => controls.find((c) => c.id === id);
  // Whoever touches a lever has that place. The whistle anybody may blow.
  function touch(id) {
    mine = true;
    if (!mill.crew[at.id] || id === "whistle" || !millControls[at.id].some((c) => c.id === id)) return;
    mill.crew[at.id] = false;
    say(`You have the ${at.name.toLowerCase()} now. Y gives it back to the ${at.crew}.`, 5);
  }
  function set(id, v) {
    const [a, b] = control(id).range, was = mill.ctl[id];
    touch(id);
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
      if (way) touch(id);
      ctl[id] = way ? 1 : 0;
      return;
    }
    if (!way) return;
    if (id === "manual") return book();
    if (id === "bill") return paper();
    if (id === "crew") {
      mine = true;
      const crew = (mill.crew[at.id] = !mill.crew[at.id]);
      return say(crew ? `The ${at.crew} takes the ${at.name.toLowerCase()} again.` : `The ${at.crew} steps back. The ${at.name.toLowerCase()} is yours.`);
    }
    if (c.kind === "read") return look(id);
    touch(id);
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
    mine = true;
    for (const { id } of stations) mill.crew[id] = alone;
    say(alone ? "The crew is back at every place." : "The whole mill is yours. The crew sits down on the lumber to watch.", 6);
  }

  const keys = keyboard({
    pose, held, caught, work, stir: api.invalidate,
    find: (k) => (at ? byKey(controls, k) : null),
    // Held down, an arrow runs along the dial.
    dial(c, way, again) { if (!again || (turned = !turned)) work(c.id, -way); },
    press(k) {
      const station = stations[+k - 1];
      if (!station && k !== "x") return;
      if (station) go(station);
      else workAlone();
      return true;
    },
  });
  // On the way between two places the figures still lead to each of them.
  const key = (e, down) => !!engaged() && keys(e, down);

  // --- Hands on the machines themselves. ---
  const turn = notches(work);
  const grips = hands({
    viewer, canvas, control, work,
    model: () => at && model && !pose.photo ? within : null,
    pull(c, dx, dy) {
      if (c.kind === "slide") return set(c.id, mill.ctl[c.id] - dy / (c.range[0] < 0 ? 130 : 190));
      turn(c, dx, dy);
    },
    invalidate: api.invalidate, far: 3.2,
  });
  // Only what belongs to the place where one stands.
  const within = { get grabs() { return model.grabs.filter((g) => control(g.name)); }, get hot() { return model.hot; } };

  // --- What the crew says. ---
  const { say, word, hush } = crew({ clock: () => clock, mute: () => mill.wrecked && engaged(), advice: () => engaged() && (alarm() || at && advice(mill, at.id)) });
  // What cannot wait, at another place that nobody but the visitor looks after.
  function alarm() {
    const { crew, boiler, main } = mill;
    if (at?.id !== "fire" && !crew.fire && boiler.water < 0.2) return "The water is low in the boiler, and nobody is there. (1)";
    if (at?.id !== "engine" && !crew.engine) {
      if (main.turns * 60 > 72) return "The big engine is running away! (2)";
      if (main.knocking) return "The big engine is knocking. There is water in the cylinder. (2)";
    }
    return "";
  }
  function hear() {
    for (const [type, detail] of mill.take()) {
      voices.hear(type, detail);
      if (type === "wreck" && engaged()) mourn();
      if (type === "bill") filled(detail);
      if (!at) continue;
      if (type === "order") { const next = mill.open.at(-1); say(`An order is filled: ${low(detail.text)}. New on the board: ${low(next.text)}, ${next.want} pieces of ${piece(next)}.`, 9); }
      if (type === "lot") say(`That is enough of ${piece(detail)}${detail.lot > detail.want ? `. The crew sees to the other ${detail.lot - detail.want} and stacks them on the wharf` : ". It goes out to the wharf"}.${mill.bill ? ` ${mill.open.length} ${mill.open.length > 1 ? "sizes are" : "size is"} still open.` : ""}`, 8);
      if (type === "noFuel" && !mill.crew.fire) say("There are no slabs left. The saws make the fuel.");
      if (type === "stall" && !mill.crew.saw) say("The saw has stalled in the cut. Run the carriage back to free it. (↓)", 6);
      if (type === "loose" && !mill.crew.saw) say("The log rolls on the blocks. Nothing holds it but the dogs.", 6);
    }
  }
  function mourn() {
    const mend = () => { mill.mend(); clearWreck(); api.changed(); };
    wreckNote(wrecks[mill.wrecked.what], ["Mend it and go on", mend], ["Leave it to the crew", () => { mend(); mill.secure(); restless = true; mine = false; }]);
  }

  function offer(station, passing = false) {
    calls.make(station && station !== at ? station.hail ?? greetings[station.id][0] : "", station?.act ?? (() => go(station)), passing);
  }
  const stack = { id: "pile", hail: `Look over ${bill.data.name.replace(" house", " lumber")}`, act: paper };
  // Close beside a stack, or a step farther off and turned to it.
  function byPile() {
    if (!stood.length || when.now <= ordered - DAYS || abs(pose.z - FLOOR - DECK) > 0.6) return null;
    const [s, l] = inside(pose.x, pose.y), way = pose.yaw - angle;
    return stood.some((box) => {
      const far = beside(s, l, box);
      return far < 1.6 || (far < 2.6 && beside(s + 1.2 * cos(way), l + 1.2 * sin(way), box) < far - 0.5);
    }) ? stack : null;
  }
  // Whether another place is within reach now, or none.
  function attend(far) {
    const next = far < 8 && !workplaces.riding ? reach(stations, [...inside(pose.x, pose.y), pose.z - FLOOR], pose.yaw - angle, at) : null;
    if (!next) part();
    else come(next);
    if (mine && far > GONE) leave();
  }

  const sounds = (dt, far) => model?.ready && voices.update(mill, model.places, model.group.matrixWorld, dt, clock, { far, at: at?.id ?? null });
  return {
    mill, go, leave, key, paper, keep, bill,
    stands: evening,
    set site(value) { site = value; },
    get model() { return model; },
    get aboard() { return at; },
    // Whether something moves in every frame, so that the walk need not hurry on its account.
    get lively() { return near; },
    release() {
      letGo();
    },
    show(id) {
      const station = stations.find((s) => s.id === id);
      return station && go(station);
    },
    // A click on a machine from the floor.
    pick(hit) {
      if (!partOf(hit, model?.group) || landing(hit, terrain())) return false;
      if (hit.object.name === "pile") { offer(stack); return true; }
      const [s, l] = inside(hit.point.x, -hit.point.z), far = ({ at: [a, b] }) => hypot(a - s, b - l);
      const station = stations.reduce((a, b) => (far(b) < far(a) ? b : a));
      if (far(station) < 5) offer(station);
      return true;
    },
    // Called every frame. Tells whether the picture has changed.
    step(dt, now) {
      // The machines and the crew go with their year, like the trains.
      const its = evening(when.now), far = distance(), here = its && !pose.photo && far < DRAWN;
      near = false;
      if (!model && its && !pose.photo && far < MADE) drawing();
      if (model) model.group.visible = here && dressed;
      if (!here) {
        // A photograph takes nothing out of one's hands but the levers.
        if (pose.photo) part();
        else leave();
        sounds(dt, Infinity);
        calls.end();
        while (steam.busy) steam.update([], 0.5, viewer.camera);
        if (restless) {
          mill.step(dt);
          mill.take();
          settled();
        }
        return false;
      }
      if (!dressed) {
        // Who is here before the machines finds them where they would be by then.
        if (far < RUN && !reducedMotion.matches) mill.step(dt), mill.take();
        if (!model) return false;
        model.grow(performance.now() + SLICE);
        if (model.ready) dress();
        return !model.ready;
      }
      if (document.querySelector("dialog[open]")) { sounds(0, far); return false; }
      clock += dt;
      const lively = engaged() || far < RUN && !reducedMotion.matches;
      let moved = false;
      shown += dt;
      if (at) push(controls, { held, caught, set, value: (id) => mill.ctl[id] }, dt);
      lookRound({ pose, held, rotate: api.rotate }, dt);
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
        attend(far);
        word();
        if (at) refresh();
        offer(byPile(), true);
        keep();
      }
      if (pile(dt, far > RUN || reducedMotion.matches)) moved = true;
      if (whole && model.shade(viewer.software ? 40 : 5, dt)) moved = true;
      sounds(dt, far);
      return moved;
    },
  };
}

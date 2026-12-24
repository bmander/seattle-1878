import { beckon, crewWord } from "../machinery/hands.js";
import { landing } from "../hop.js";
import { decimal, evening, when } from "../time.js";
import { calendar } from "./calendar.js";
import { clatter, houseSounds } from "./houseSound.js";
import { DAY, reason } from "./job.js";
import { houseModel } from "./houseModel.js";
// The lot on Fourth Street: the wagons that come and the carpenters at work, who go on while
// somebody is near, and a visitor who takes the hammer. job.js keeps the account. The date
// moves on with the work, day by day, and at any other date the house stands as it did then.
// Without lumber from the visitor the crew builds all of it, each piece on its day.
const { min, max, hypot, cos, sin } = Math;
const SEEN = 350; // metres from which a house is made that the crew builds alone
const NEAR = 60; // metres from which one follows the work
const RATE = 4, HURRY = 170, LOAD = 3; // pieces a second, the same in a hurry, and seconds for a load
const SOON = 3.6 * DAY; // the work moves the date by so much and no more
const EPS = DAY * 0.3;

const count = (n) => n.toLocaleString("en-US");
export function building({ viewer, terrain, pose, reducedMotion, sound, api }, mill) {
  const { bill } = mill, { job } = bill, { site } = bill.data, days = calendar({ api }, job), sounds = houseSounds(sound);
  let risen = null, brought = null; // what one has seen so far, for the ear
  let wagon = null; // for whoever wants to drive it, see hauling.js
  let model = null, mine = false, hurry = false, credit = 0, wait = 0, clock = 0, tick = 0, asked = 0, notice = null, told = null, busy = false;

  const beside = (s, l, [s0, s1, l0, l1]) => hypot(max(0, s0 - s, s - s1), max(0, l0 - l, l - l1));
  const far = () => hypot(pose.x - site.at[0], pose.y - site.at[1]);
  const there = () => (job.own || far() < SEEN) && when.now >= job.dates.ordered - 4 * DAY && when.now < job.dates.until && !pose.photo;
  const { vehicles } = viewer.terrain;
  viewer.terrain.vehicles = (x, y) => {
    if (vehicles?.(x, y)) return true;
    if (!model?.group.visible) return false;
    const [s, l] = model.inside(x, y);
    if (hypot(s - 5, l) > 25) return false;
    const [u, v] = model.inside(pose.x, pose.y);
    return [...model.walls, ...model.stacks].some((box) => beside(s, l, box) < 0.29 && beside(u, v, box) >= 0.29);
  };

  function say(text, hold = 6) {
    // On the seat of the wagon one listens to the horses.
    notice = text && !wagon?.aboard ? { text, until: clock + hold } : null;
    word();
  }
  const word = () => crewWord(say, notice && notice.until > clock ? notice.text : "");

  // --- The work. ---
  function put() {
    const k = job.up;
    if (!job.build()) return false;
    if (model?.group.visible && !hurry && far() < NEAR && !reducedMotion.matches) model.launch(k);
    const stage = job.stageAt(k), next = job.stageAt();
    if (job.done) say(`The house is finished: ${count(job.total)} pieces of work, one after the other. Somebody has lit the lamps.`, 12);
    else if (stage !== next && !hurry) say(`The ${stage.name} are done. Next come the ${next.name}.`.replace("chimney are", "chimney is").replace("come the chimney", "comes the chimney"));
    return true;
  }
  function work(dt) {
    // Whoever moves the slider goes where they want to, and the work waits for them.
    if (Math.abs(when.goal - when.now) > 1e-6) return;
    const year = when.now, seen = job.shown(year), close = far() < NEAR;
    busy = false;
    if (!job.own) return;
    // Somebody looks at an earlier day. Nothing new can happen there.
    if (seen.up < job.up || seen.hauled < job.hauled) { hurry = false; return; }
    const load = wagon?.mine ? null : job.nextLoad, item = mine ? null : job.nextItem;
    if (load !== null && load <= year + EPS) {
      if ((wait += dt) >= LOAD || hurry) {
        wait = 0;
        job.haul();
        if (close && !hurry) say(`A load has come: ${job.cargo(job.hauled - 1)}.`);
      }
      busy = close;
    }
    if (!close && !hurry) return;
    if (item !== null && item <= year + EPS) {
      credit = min(credit + dt * (hurry ? HURRY : RATE), hurry ? 60 : 3);
      while (credit >= 1 && job.nextItem !== null && job.nextItem <= year + EPS) { credit--; put(); }
      busy = true;
    } else if (!(load !== null && load <= year + EPS)) {
      // The day is over.
      const next = min(load ?? Infinity, item ?? Infinity);
      if (next - year < (hurry ? 1 : SOON)) when.set(next);
      else if (hurry) hurry = false;
    }
    if (hurry && job.waits && job.nextLoad === null) {
      hurry = false;
      if (!job.done) say(reason(job), 9);
    }
    // Once for every reason, for those who stand and wonder.
    const why = job.nextLoad === null && !job.done ? reason(job) : "";
    if (why !== told && close) { told = why; if (why && job.sent) say(`The carpenters have to wait. ${why}`, 9); }
  }
  // The visitor's own hand.
  function strike() {
    const day = job.nextItem;
    if (day === null) return mill.paper();
    if (!mine) say("The hammer is yours. The carpenters go on when you walk away.", 5);
    mine = true;
    hurry = false;
    if (day > when.now + EPS) when.set(day);
    put();
    api.invalidate();
  }

  // Hammers and saws for what goes up, wherever it does, and boards for a load that comes.
  function listen({ up, hauled }) {
    const close = far() < 150 && !hurry;
    if (risen !== null && up > risen && close) for (let k = max(risen, up - 3); k < up; k++) {
      const { x, y, z } = model.spot(k);
      sounds.put("work", x, y, z);
      sounds.piece(job.items[k].name);
    }
    if (brought !== null && hauled > brought && close && !wagon?.aboard) {
      const [x, y] = model.outside(2, -7);
      sounds.put("lumber", x, model.base + 0.5, -y);
      sounds.strike(clatter(6));
    }
    [risen, brought] = [up, hauled];
  }

  // --- What the paper offers. ---
  function go() {
    if (!(when.now >= job.dates.ordered && when.now < job.dates.until)) when.set(job.latest);
    const a = site.turn, [s, l] = [-9.5, -0.6];
    api.stand([site.at[0] + s * cos(a) - l * sin(a), site.at[1] + s * sin(a) + l * cos(a)], a);
    api.changed();
  }
  function act(what) {
    if (what === "drive") {
      wagon.begin();
      return mill.keep();
    }
    if (what === "send" || what === "finish") {
      wagon?.give();
      job.sent = true;
      if (when.now < job.dates.haul || when.now >= job.dates.until || !job.hauled) when.set(job.latest);
    }
    if (what === "finish") {
      bill.asked = hurry = true;
      mine = false;
      if (job.shown(when.now).up < job.up) when.set(job.latest);
    }
    if (what === "crew") mine = false;
    if (what === "anew") { wagon?.give(); mine = hurry = false; model?.clear(); }
    if (what === "house" || what === "finish") go();
    // To the lot on a day of the order book, or for all of the days one after the other.
    if (what === "rise" || what.startsWith("day-")) {
      wagon?.give();
      go();
      when.set(what === "rise" ? job.dates.frame - DAY : decimal(what.slice(4)));
      if (what === "rise") days.play();
    }
    if (what === "send") say(`${bill.data.name}: the wagons are loading at the wharf.`, 6);
    mill.keep();
    api.changed();
  }

  function offer() {
    if (document.querySelector("dialog[open]")) return beckon(offer, "");
    const [s, l] = model.inside(pose.x, pose.y);
    const house = min(...model.walls.map((q) => beside(s, l, q))), heap = min(Infinity, ...model.stacks.map((q) => beside(s, l, q)));
    if (house > 3.4 && heap > 1.6) return beckon(offer, "");
    const free = job.nextItem !== null && house <= 3.4 && job.shown(when.now).up === job.up;
    beckon(offer, free ? job.deed : "Look at the house order", free ? strike : mill.paper);
  }

  return {
    act,
    get mine() { return mine; },
    get wagon() { return wagon; },
    set wagon(value) { wagon = value; },
    get model() { return model; },
    get sounds() { return sounds; },
    get days() { return days; },
    get lively() { return busy || days.running || !!model?.aloft; },
    // Held down, E goes on nailing.
    key(e, down) {
      if (!down || !e.repeat || !mine || e.key.toLowerCase() !== "e" || document.querySelector("dialog[open]") || clock < tick) return false;
      const [s, l] = model.inside(pose.x, pose.y);
      if (job.nextItem === null || min(...model.walls.map((q) => beside(s, l, q))) > 3.4) return false;
      tick = clock + 0.12;
      strike();
      return true;
    },
    pick(hit) {
      let o = hit?.object;
      while (o && o !== model?.group) o = o.parent;
      if (!o || landing(hit, terrain())) return false;
      mill.paper();
      return true;
    },
    // Called every frame. Tells whether the picture has changed.
    step(dt) {
      const here = there();
      if (!here) {
        const was = !!model?.group.visible;
        if (was) { model.group.visible = false; model.clear(); beckon(offer, ""); say(""); }
        hurry = busy = false;
        risen = brought = null;
        days.step(dt, far() < NEAR && !pose.photo && evening(when.now), !job.own || job.done, 0);
        return was;
      }
      clock += dt;
      model ??= houseModel(viewer, bill, (x, y) => terrain().height(x, y));
      let moved = !model.group.visible;
      model.group.visible = true;
      if (mine && far() > 32) mine = false;
      if (dt && !document.querySelector("dialog[open]")) work(dt);
      days.step(dt, far() < NEAR && evening(when.now), !job.own || job.done, job.shown(when.now).up);
      const seen = job.shown(when.now);
      listen(seen);
      if (seen.up < job.up || hurry) model.clear();
      if (model.aloft) { model.fly(dt); moved = true; }
      if (model.show(seen.up - model.aloft)) moved = true;
      if (model.stock(job.stock(seen))) moved = true;
      if (clock >= asked) {
        asked = clock + 0.15;
        offer();
        word();
        mill.keep();
      }
      return moved;
    },
  };
}

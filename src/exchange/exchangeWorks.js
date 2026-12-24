// The telephone exchange as it works, without a screen: a board for a hundred lines, ten
// pairs of cords, the people who ring, and an operator who answers when nobody else does.
//
// The board follows the "Standard" switch-board that J. Poole describes (The Practical
// Telephone Handbook, 1891). A subscriber turns the crank of his bell and the shutter of his
// line drops. A plug in the jack cuts that drop off and leads the line to a cord. The cam
// lever puts the operator's telephone on the pair. A key sends the current of the generator
// out over one cord of the pair, and the bell at that end rings. With the cam upright the
// ring-off drop of the pair lies across both lines, for when they are done. What the people do,
// how long they wait and how often they forget to ring off is guessed.
import { LINES, PAIRS } from "./exchangePlan.js";
import { subscribers, who } from "./subscribers.js";
const { max, min } = Math;

export const TRAFFIC = [1, 2, 3, 5, 8]; // calls in a minute. The first is still more than the town had
export const RING = 0.7; // seconds of current that make a bell heard
export const GRACE = 14; // seconds that one waits for somebody to come to the telephone
const PATIENCE = 34; // seconds until one rings again, or asks whether anybody is there
const OPEN = 7; // seconds that a cam may stay down before the talkers notice
const LINGER = 12; // seconds after which the operator listens in on a quiet pair

const other = (end) => (end === "a" ? "b" : "a");
export const dice = (seed = 18830307) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export class Exchange {
  constructor({ random = Math.random } = {}) {
    this.random = random;
    this.time = 0;
    this.crew = true;
    this.ctl = { pair: 1, ringA: 0, ringB: 0, traffic: 2, asks: 1, night: 0 };
    // drop is 1 when the shutter is down, plug the place of the plug in the jack, [pair, end].
    this.lines = Array.from({ length: LINES + 1 }, (_, n) => ({ n, drop: 0, plug: null, rung: 0, call: null }));
    // a is the line of the answering plug, b that of the calling plug, 0 for none. cam 1 is down.
    this.pairs = Array.from({ length: PAIRS + 1 }, (_, i) => ({ i, a: 0, b: 0, cam: 0, off: 0, quiet: 0, call: null }));
    this.calls = new Set();
    this.events = [];
    this.next = 5;
    this.tally = { calls: 0, through: 0, lost: 0, cut: 0, wrong: 0, engaged: 0, away: 0, met: 0, waited: 0, answered: 0 };
    this.hand = { wait: 1, ring: 0 };
  }
  tell(type, detail = {}) { this.events.push([type, detail]); }
  take() { return this.events.splice(0); }
  get pair() { return this.pairs[this.ctl.pair]; }
  // Lines that wait for the operator, the oldest first.
  get waiting() { return [...this.calls].filter((c) => c.state === "calling").sort((x, y) => x.born - y.born); }
  get talking() { return [...this.calls].filter((c) => c.state === "talk").length; }
  busy(n) { const line = this.lines[n]; return !!(line.plug || line.call); }
  free() { return this.pairs.find((p) => p.i && !p.a && !p.b)?.i ?? 0; }
  // Somebody calls. to is a line, also one that is engaged.
  call(from, to, more = {}) {
    const { random } = this;
    if (this.busy(from) || from === to) return null;
    const call = { from, to, state: "calling", t: 0, born: this.time, tries: 1, rings: 0, open: 0, spoke: 0, said: 0, cross: false,
      number: random() < [0, 0.4, 1][this.ctl.asks], away: random() < 0.1, delay: 2 + 6 * random(), long: 14 + 26 * random() ** 2, forgets: random() < 0.3, k: Math.floor(random() * 1000), ...more };
    this.calls.add(call);
    this.lines[from].call = call;
    this.tally.calls++;
    this.crank(from);
    return call;
  }
  // A subscriber turns the crank. The current goes to the drop of the line, or, with a plug in
  // the jack, to the ring-off drop of the pair.
  crank(n) {
    const line = this.lines[n];
    if (!line.plug) {
      if (!line.drop) this.tell("drop", { n });
      line.drop = 1;
      return;
    }
    const pair = this.pairs[line.plug[0]];
    if (pair.cam) this.tell("rattle", { n, pair: pair.i });
    else if (!pair.off) { pair.off = 1; this.tell("off", { pair: pair.i }); }
  }
  end(call, why) {
    this.calls.delete(call);
    for (const n of [call.from, call.to]) if (this.lines[n].call === call) this.lines[n].call = null;
    for (const p of this.pairs) if (p.call === call) { p.call = null; p.quiet = 0; }
    call.state = "over";
    call.why = why;
  }

  // --- What a hand can do. Each gives true, or the name of what is against it. ---
  plug(i, end, n) {
    const pair = this.pairs[i], line = this.lines[n];
    if (!pair || !line || !n) return "nothing";
    if (line.plug) return line.plug[0] === i && line.plug[1] === end ? true : "taken";
    if (pair[end]) this.pull(i, end);
    pair[end] = n;
    line.plug = [i, end];
    pair.quiet = 0;
    this.ctl.pair = i;
    this.tell("plug", { n, pair: i, end });
    const { call } = line;
    if (!pair.call && call?.from === n && call.state === "calling") Object.assign(call, { state: "waiting", t: 0 }), (pair.call = call);
    return true;
  }
  pull(i, end) {
    const pair = this.pairs[i], n = pair?.[end];
    if (!n) return "home";
    const { call } = pair;
    pair[end] = 0;
    this.lines[n].plug = null;
    this.tell("pull", { n, pair: i, end });
    if (!call) return true;
    if (call.state === "talk" || n === call.from) {
      // Cut off. Whoever began rings again, and is not pleased.
      this.tell("cut", { n: call.from, talk: call.state === "talk" });
      this.tally.cut++;
      this.end(call, "cut");
      if (call.state === "over" && call.tries < 4) this.later = { at: this.time + 3, from: call.from, to: call.to, tries: call.tries + 1 };
    } else if (n === call.to) Object.assign(call, { state: "asked", t: 0, rings: 0 }), (this.lines[n].call = null);
    return true;
  }
  clear(i) {
    const pair = this.pairs[i];
    if (!pair.a && !pair.b) return "home";
    for (const end of ["b", "a"]) if (pair[end]) this.pull(i, end);
    return true;
  }
  cam(i, down = !this.pairs[i].cam) {
    const pair = this.pairs[i];
    if (!!pair.cam === !!down) return true;
    pair.cam = down ? 1 : 0;
    this.ctl.pair = i;
    this.tell("cam", { pair: i, down: !!down });
    return true;
  }
  raise(n) {
    if (!this.lines[n].drop) return "up";
    this.lines[n].drop = 0;
    this.tell("raise", { n });
    return true;
  }
  raiseOff(i) {
    if (!this.pairs[i].off) return "up";
    this.pairs[i].off = 0;
    this.tell("raise", { pair: i });
    return true;
  }
  // What the operator says to the chosen pair: "please", which means what belongs there, or
  // "engaged", or "away".
  say(what = "please") {
    const { pair } = this, { call } = pair;
    if (!pair.a && !pair.b) return "nobody";
    if (!pair.cam) return "cam";
    if (what === "engaged") {
      if (call?.state !== "asked") return "order";
      const line = this.lines[call.to];
      if (!line.plug && !line.call) return "free";
      this.tell("say", { text: "engaged", pair: pair.i });
      this.tell("word", { text: "later", call });
      this.tally.engaged++;
      this.end(call, "engaged");
      return true;
    }
    if (what === "away") {
      if (call?.state !== "ringing") return "order";
      if (call.t < GRACE - 2) return "soon";
      this.tell("say", { text: "away", pair: pair.i });
      this.tell("word", { text: "thanks", call });
      this.tally.away++;
      this.end(call, "away");
      return true;
    }
    if (call?.state === "waiting") {
      this.tell("say", { text: "number", pair: pair.i });
      Object.assign(call, { state: "asked", t: 0 });
      this.tally.answered++;
      this.tally.waited += this.time - call.born;
      this.tell("ask", { call });
    } else if (call?.state === "asked") {
      this.tell("say", { text: "again", pair: pair.i });
      this.tell("ask", { call });
    } else if (call?.state === "ringing") this.tell("say", { text: "ringing", pair: pair.i });
    else {
      this.tell("say", { text: "through", pair: pair.i });
      this.tell(call ? "word" : "silence", call ? { text: "no", call } : { pair: pair.i });
      if (!call) pair.quiet = -99;
    }
    return true;
  }

  // --- Time goes by. ---
  step(dt) {
    for (let left = min(dt, 2); left > 1e-9; left -= 0.1) this.tick(min(0.1, left));
  }
  tick(dt) {
    this.time += dt;
    this.next -= dt;
    if (this.next <= 0) {
      this.next = (60 / TRAFFIC[this.ctl.traffic]) * (0.35 + 1.3 * this.random());
      this.someone();
    }
    if (this.later && this.time > this.later.at) {
      const { from, to, tries } = this.later;
      this.later = null;
      this.call(from, to, { tries, cross: true });
    }
    if (this.crew) this.work(dt);
    // The generator turns while a key is down.
    for (const [end, on] of [["a", this.ctl.ringA], ["b", this.ctl.ringB]]) this.current(end, on, dt);
    for (const call of [...this.calls]) this.follow(call, dt);
    for (const p of this.pairs) if ((p.a || p.b) && !p.call) p.quiet += dt;
  }
  someone() {
    if (this.calls.size > 8) return;
    // The saloons, the bank and the hotels are wanted most. One in eight asks for a line that talks.
    const pick = (from) => {
      const list = subscribers.filter((s) => s.n !== from && (from ? true : !this.busy(s.n)));
      let x = this.random() * list.reduce((sum, s) => sum + (from ? s.busy : 1), 0);
      return list.find((s) => (x -= from ? s.busy : 1) <= 0) ?? list[0];
    };
    const from = pick(0), engaged = [...this.calls].filter((c) => c.state === "talk");
    const to = engaged.length && this.random() < 0.12 ? engaged[0].to : pick(from.n).n;
    this.call(from.n, to);
  }
  current(end, on, dt) {
    const { pair } = this, n = pair[end], line = this.lines[n];
    if (!on || !n) { for (const l of this.lines) if (l.key === end) l.rung = 0, (l.key = null); return; }
    if (line.key !== end) line.key = end, (line.rung = 0);
    const was = line.rung;
    line.rung += dt;
    if (was >= RING || line.rung < RING) return;
    this.tell("bell", { n, pair: pair.i });
    const { call } = pair;
    if (!call) return;
    if (call.state === "talk") return void this.tell("word", { text: "ears", call });
    if (end === "a" && n === call.from) return;
    if (!who(n)) return;
    if (n !== call.to && ["asked", "waiting"].includes(call.state)) {
      this.tally.wrong++;
      return void this.tell("wrong", { n, call });
    }
    if (n !== call.to || !["asked", "ringing"].includes(call.state)) return;
    call.rings++;
    if (call.state === "asked") {
      // Somebody who stands at the telephone to call answers at once.
      const own = this.lines[n].call;
      if (own && own !== call) { this.tally.met++; this.end(own, "met"); call.away = false; call.delay = 1; }
      this.lines[n].call = call;
      Object.assign(call, { state: "ringing", t: 0 });
    }
  }
  follow(call, dt) {
    call.t += dt;
    const pair = this.pairs.find((p) => p.call === call), heard = !!pair?.cam;
    if (call.state === "calling") {
      if (call.t < PATIENCE) return;
      call.t = 0;
      if (++call.tries > 3) { this.tally.lost++; this.tell("lost", { n: call.from }); return this.end(call, "lost"); }
      call.cross = true;
      this.crank(call.from);
      this.tell("again", { n: call.from });
    } else if (call.state === "waiting" || call.state === "asked") {
      if (call.t < (call.state === "waiting" ? 7 : 24)) return;
      call.t = 0;
      if (heard) this.tell("word", { text: "hello", call });
      if (++call.spoke > 4) { this.tally.lost++; this.tell("lost", { n: call.from }); this.crank(call.from); this.end(call, "lost"); }
    } else if (call.state === "ringing") {
      if (!call.away && call.t >= call.delay) {
        Object.assign(call, { state: "talk", t: 0 });
        this.tally.through++;
        this.tell("through", { call, heard });
      } else if (call.t > 70) { this.tally.lost++; this.crank(call.from); this.end(call, "lost"); }
    } else if (call.state === "talk") {
      // A telephone more on the line takes some of the voice away.
      if (heard) {
        call.open += dt;
        if (call.open > OPEN) { call.open = -14; this.tell("word", { text: "listening", call }); }
        if (call.t > 1 + 3.4 * call.said) this.tell("talk", { call, k: call.said++ });
      }
      if (call.t < call.long) return;
      this.end(call, "done");
      this.tell("done", { call, heard });
      if (!call.forgets) this.crank(call.from);
    }
  }

  // --- The operator, when no visitor sits there. She does one thing at a time. ---
  work(dt) {
    const { hand, ctl } = this;
    if (hand.ring > 0) {
      hand.ring -= dt;
      ctl.ringB = hand.ring > 0 ? 1 : 0;
      return;
    }
    if ((hand.wait -= dt) > 0) return;
    hand.wait = 0.75 + 0.5 * this.random();
    this.act();
  }
  act() {
    const { pairs, ctl, hand } = this;
    // Whoever has the ear of the operator comes first.
    for (const p of pairs) {
      const { call } = p;
      if (!p.i || !p.cam) continue;
      ctl.pair = p.i;
      if (!call) return p.quiet < -1 || !p.b ? (this.clear(p.i), this.cam(p.i, false)) : this.say();
      if (p.a && this.lines[p.a].drop) return this.raise(p.a);
      if (call.state === "waiting" || (call.state === "asked" && call.t > 20)) return this.say();
      if (call.state === "asked") {
        if (p.b === call.to) return void (hand.ring = 1.3);
        if (this.lines[call.to].plug) return this.say("engaged");
        return this.plug(p.i, "b", call.to);
      }
      if (call.state === "ringing") {
        if (call.t > GRACE) return this.say("away");
        if (this.waiting.length && call.t > 3) return this.cam(p.i, false);
        return;
      }
      if (call.state === "talk" && call.t > 1.2) return this.cam(p.i, false);
      return;
    }
    const over = pairs.find((p) => p.i && p.off);
    if (over) { if (!over.call) this.clear(over.i); return this.raiseOff(over.i); }
    const loose = pairs.find((p) => !!p.a !== !!p.b && !p.call);
    if (loose) return this.clear(loose.i);
    const [first] = this.waiting, i = this.free();
    if (first && i) { this.plug(i, "a", first.from); return this.cam(i, true); }
    const away = pairs.find((p) => p.call?.state === "ringing" && p.call.t > GRACE);
    if (away) return this.cam(away.i, true);
    const quiet = pairs.find((p) => p.i && p.a && !p.call && p.quiet > LINGER);
    if (quiet) return this.cam(quiet.i, true);
    const stray = this.lines.find((l) => l.drop && !l.call);
    if (stray) return this.raise(stray.n);
  }
}

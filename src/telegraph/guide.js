import { clamp } from "../maths.js";
import { BASE, FAR, keeps } from "./bicycle.js";
// Somebody who knows how to ride, and tells it to whoever has the bar. The mark on the screen
// shows where the hand has to be so that the bicycle stays up, and the same knowledge can help
// the hand along. It turns the bar into the side to which the machine leans, by more than that lean
// needs, and more again while it is still falling. Nobody sees or moves at once. So the mark is
// for the moment at which the hand will be there: the machine is ridden on until then in
// thought, by a hand that follows the marks which it has been shown. How late the hand is depends
// on the person and on the page, so that is measured on the way.
//
// With no help the hand has the bar and the pedals. With all of it the hand only says where to go:
// the bend that belongs to that angle of the bar, and faster or slower. Between them both are
// mixed. A bar turned to the left tips the machine to the right, so a mixture could go the wrong
// way. It does not if the bend that is wanted is the one in which the bar would come to rest at
// the angle of the hand. Then bar and wish agree as soon as the machine lies in the bend. That has
// to be so from the help on with which it stays up by itself, a little under a half.
const { exp, max, min, round, sqrt } = Math;
const LEANS = 0.2; // radians into a bend that somebody asks for, from a trot on
const EASE = 0.35; // seconds in which one goes over into it, so that a hand can follow
const FIRM = 1.9, CALM = 0.9; // the bar for a lean, as a share of what holds it, and for a second of falling
const MORE = 1.6, USUAL = 0.35; // and how much firmer it gets with more help than usual
const GONE = 0.6; // the help with which the mark is no longer needed
const PACE = 3, TOP = 7, GAINS = 1.2, LOSES = 2, AHEAD = 0.8; // m/s after the start and at most, m/s² up and down, and how far the pace that is wanted may be from the true one
const STEP = 0.004;
const LATE = 0.4, SOONEST = 0.15, LATEST = 0.8; // seconds: at first, and between what it may be
const BEAT = 0.05, KEEPS = 90, ALIKE = 0.6; // it is measured on so many beats, if the hand goes enough like the mark

// How clearly the mark has to be seen, from 1 to 0.
export const needed = (help) => clamp((GONE - help) / (GONE - USUAL));
const holding = (v) => (9.81 * BASE) / max(v, 1.5) ** 2; // the angle of the bar in a bend, for a radian of lean
// The more help, the less far one can lean. Without any there is no limit but the street.
const limit = (help) => LEANS / max(help, 0.05) ** 2;
const within = (hand, help, v) => clamp(hand, -holding(v) * limit(help), holding(v) * limit(help));
// The lean that is wanted: from the keys, and by the hand as far as it has a say in it. That is all
// from where the machine stays up by itself, and little below, where the hand has to balance it.
function wish(hand, help, bend, v) {
  const most = max(LEANS, limit(help));
  return clamp(bend * LEANS * clamp(v / 3) + (clamp((2.1 * help) ** 8) * within(hand, help, v)) / holding(v), -most, most);
}
const ease = (want, to, dt) => want + (to - want) * (1 - exp(-dt / EASE));
// The angle of the bar that brings the machine to a lean and keeps it there.
export function balancing({ lean, tips, v, foot }, want = 0, help = 0) {
  if (foot) return clamp(want, -0.3, 0.3);
  return clamp(holding(v) * (want + (FIRM + MORE * max(0, help - USUAL)) * (lean - want) + CALM * tips), -FAR, FAR);
}

// How many beats the hand is behind the marks, or null if it does not follow them.
export function behind(marks, hands) {
  const n = hands.length, first = round(LATEST / BEAT);
  let best = ALIKE, at = null;
  if (n < KEEPS / 2) return null;
  for (let lag = round(SOONEST / BEAT); lag <= first; lag++) {
    let a = 0, b = 0, aa = 0, bb = 0, ab = 0;
    for (let i = first; i < n; i++) { const p = marks[i - lag], q = hands[i]; a += p; b += q; aa += p * p; bb += q * q; ab += p * q; }
    const m = n - first, alike = (ab - (a * b) / m) / sqrt(max(1e-9, (aa - (a * a) / m) * (bb - (b * b) / m)));
    if (alike > best) { best = alike; at = lag; }
  }
  return at;
}

export class Guide {
  // late is the time in seconds from the mark to the eye and by the hand back again.
  constructor(machine) { this.machine = machine; this.late = LATE; this.reset(); }
  reset() {
    this.want = this.time = this.mark = 0; // the lean that is wanted, to the left, and the mark, as an angle of the bar
    this.shown = []; // the marks of the last moments, with their times
    this.marks = []; // and both on every beat, to see how late the hand is
    this.hands = [];
    this.beat = 0;
    this.pace = PACE; // m/s
  }
  // The bar, for a hand that holds it somewhere. help is from 0, the hand alone, to 1, the guide alone.
  bar(hand, help) {
    const { machine, want } = this, own = within(hand, help, machine.v);
    return own + help * (balancing(machine, want, help) - own);
  }
  // The same for the feet and the brake. push is what the hand asks for, from -1 to 1.
  feet(push, brake, help, slope) {
    const { v } = this.machine, over = v - this.pace;
    if (!help) return { push, brake };
    const treads = clamp(keeps(v, slope) - over * 0.8, -1, 1), stops = this.pace < 0.2 ? 1 : clamp((over - 0.3) * 0.8);
    // Whoever has the pedals to himself can still push it back from a stand.
    return { push: push + help * (treads - push), brake: max(brake, v > 0.05 || help > 0.5 ? help * stops : 0) };
  }
  watch(hand) {
    while (this.beat <= this.time) {
      this.beat += BEAT;
      for (const [list, x] of [[this.marks, this.mark], [this.hands, hand]]) if (list.push(x) > KEEPS) list.shift();
      const lag = round(this.beat / BEAT) % 5 ? null : behind(this.marks, this.hands);
      if (lag !== null) this.late += (lag * BEAT - this.late) * 0.3;
    }
  }
  // The next mark. hand is the angle at which the bar is held, and bend 1 for a bend to the left,
  // -1 to the right. push is what the hand asks of the feet. Null if there is help enough without a mark.
  look(dt, { hand, help = 0, bend = 0, push = 0, slope = 0 }) {
    this.watch(hand);
    const { shown, late } = this, { v } = this.machine;
    this.want = ease(this.want, wish(hand, help, bend, v), dt);
    this.pace = clamp(this.pace + push * (push > 0 ? GAINS : LOSES) * dt, max(0, v - AHEAD), max(PACE, min(TOP, v + AHEAD)));
    this.time += dt;
    while (shown.length > 1 && shown[1][0] <= this.time - late) shown.shift();
    if (help >= GONE) return null;
    const then = Object.assign(Object.create(Object.getPrototypeOf(this.machine)), this.machine);
    let { want } = this;
    for (let t = 0, i = 0; t < late; t += STEP) {
      while (i < shown.length - 1 && shown[i + 1][0] <= this.time - late + t) i++;
      const follows = shown[i]?.[1] ?? 0;
      want = ease(want, wish(follows, help, bend, v), STEP);
      const own = within(follows, help, v);
      then.sway(STEP, { bar: own + help * (balancing(then, want, help) - own), long: 0, slope, rock: 0 });
    }
    this.mark = balancing(then, want, help);
    shown.push([this.time, this.mark]);
    return this.mark;
  }
}

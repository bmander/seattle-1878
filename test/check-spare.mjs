// Work between the pictures stays short, and what does not show waits until the eye rests.
import assert from "node:assert/strict";
import { spareTime, whole } from "../src/spare.js";

let now = 1000, timers = [];
const wait = (fn, ms) => (timers.push({ fn, at: now + ms }), timers.at(-1)), stop = (t) => (timers = timers.filter((o) => o !== t));
const spare = spareTime({ clock: () => now, wait, stop });
// Lets the clock run. Work itself moves it on.
function pass(ms) {
  const end = now + ms;
  for (;;) {
    timers.sort((a, b) => a.at - b.at);
    if (!timers.length || timers[0].at > end) break;
    const { fn, at } = timers.shift();
    now = Math.max(now, at);
    fn();
  }
  now = Math.max(now, end);
}
const job = (left, soon) => ({
  left, spent: [],
  waiting() { return this.left > 0; }, soon: () => soon,
  work(until) {
    const from = now;
    while (this.left > 0 && now < until) now += 1, this.left--;
    this.spent.push(now - from);
  },
});
{
  // In motion, with pictures that take 60 ms each: one short slice for what shows, none for the rest.
  spare.drew();
  const seen = job(1000, true), ahead = job(50, false);
  spare.add(ahead), spare.add(seen);
  for (let i = 0; i < 20; i++) spare.drew(), pass(60);
  assert.equal(ahead.left, 50, "Nothing is built ahead in motion");
  assert(seen.spent.length >= 19 && seen.spent.length <= 21 && Math.max(...seen.spent) <= 4, `Slices in motion: ${seen.spent}`);
  // At rest all gets done, in slices that a key press can wait for.
  pass(3000);
  assert(!ahead.left && !seen.left);
  assert(Math.max(...seen.spent, ...ahead.spent) <= 10);
  assert(!timers.length, "Nothing left to do, no timer");
}
{
  // A picture that only shows new work is no motion.
  spare.drew(), pass(500);
  const more = job(300, false), quit = spare.add(more);
  pass(30);
  spare.show(() => {}), spare.drew();
  const { left } = more;
  pass(60);
  assert(more.left < left, "The work goes on after its own picture");
  quit(), pass(100);
  const rest = more.left;
  pass(100);
  assert.equal(more.left, rest, "A job that left does no more");
}
{
  // Where a picture takes long, new work asks for one less often.
  let asked = 0;
  const draw = (ms) => { spare.drew(), now += ms, pass(1); };
  pass(5000);
  spare.show(() => asked++), draw(600), pass(1000);
  spare.show(() => asked++);
  assert.equal(asked, 1, "Too soon after a slow picture");
  spare.show(() => asked++, true), draw(20), pass(300);
  assert.equal(asked, 2, "The last piece always shows");
  spare.show(() => asked++), draw(20);
  assert.equal(asked, 3, "Quick pictures come often again");
  pass(1000), spare.show(() => asked++), draw(9000), pass(4000);
  spare.show(() => asked++), draw(20);
  assert.equal(asked, 5, "One very slow picture does not hold up the others for long");
  pass(1000);
}
{
  // Two jobs share the time by how far off their next piece is, and what shows comes first.
  const done = [], piece = (name, ways, soon) => ({ waiting: () => ways.length > 0, soon: () => soon, far: () => ways[0], work: () => { now += 10; done.push(name + ways.shift()); } });
  const quit = [piece("street", [0, 300, 900], true), piece("house", [100, 200, 400], true), piece("ahead", [0], false)].map(spare.add);
  pass(1000);
  assert.deepEqual(done, ["street0", "house100", "house200", "street300", "house400", "street900", "ahead0"]);
  quit.forEach((q) => q());
}
{
  // Generators, in order, also in motion, and with their faults.
  const order = [];
  function* count(name, n) {
    for (let i = 0; i < n; i++) now += 1, yield;
    order.push(name);
    return n;
  }
  const all = Promise.all([spare.through(count("a", 30)), spare.through(count("b", 5))]);
  for (let i = 0; i < 40; i++) spare.drew(), pass(20);
  assert.deepEqual(await all, [30, 5]);
  assert.deepEqual(order, ["a", "b"]);
  // What shows around the eye does not wait for a long plan that came before it.
  const plan = spare.through(count("plan", 50)), tile = spare.through(count("tile", 5), { urgent: true });
  pass(500);
  assert.deepEqual(await Promise.all([plan, tile]), [50, 5]);
  assert.deepEqual(order.slice(2), ["tile", "plan"]);
  const bad = spare.through((function* () { yield; throw Error("No"); })());
  pass(300);
  await assert.rejects(bad, /No/);
  assert.equal(whole(count("c", 3)), 3);
}
{
  // On a page where each picture is ready before the slice after the last one could run, the slices
  // still come. A timer that is due runs only after two pictures here.
  let time = 0, due = null, ran = 0;
  const slow = spareTime({ clock: () => time, wait: (fn) => (due = { fn, from: time }), stop: () => (due = null) });
  slow.add({ waiting: () => true, soon: () => true, work: (until) => (ran++, (time = until)) });
  for (let i = 0; i < 40; i++) {
    time += 300;
    slow.drew();
    if (due && time - due.from >= 500) {
      const { fn } = due;
      due = null;
      fn();
    }
  }
  assert(ran >= 10, `Slices between forty late pictures: ${ran}`);
}
console.log("Verified the work between the pictures.");

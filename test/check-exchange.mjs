// Tests of the telephone exchange as it works, without a screen: src/exchange/exchangeWorks.js.
import assert from "node:assert/strict";
import { dice, Exchange, GRACE, RING } from "../src/exchange/exchangeWorks.js";
import { COUNT, subscribers, who } from "../src/exchange/subscribers.js";
import { LINES } from "../src/exchange/exchangePlan.js";

const quiet = (seed = 7) => { const x = new Exchange({ random: dice(seed) }); x.crew = false; x.next = Infinity; return x; };
const run = (x, seconds) => { for (let t = 0; t < seconds; t += 0.1) x.step(0.1); };
const types = (x) => x.take().map(([type]) => type);
const ring = (x, end = "ringB") => { x.ctl[end] = 1; run(x, RING + 0.3); x.ctl[end] = 0; run(x, 0.1); };
{
  assert.equal(COUNT, 89);
  assert.equal(subscribers.filter((s) => s.home).length, 19);
  assert(COUNT <= LINES && new Set(subscribers.map((s) => s.say)).size === COUNT);
  assert.equal(who(100), null);
}
{
  // One call from the crank to the last plug, as Poole tells it.
  const x = quiet(), call = x.call(14, 2, { away: false, delay: 3, long: 20, forgets: false });
  assert.equal(x.lines[14].drop, 1);
  assert.deepEqual(types(x), ["drop"]);
  assert.equal(x.say(), "nobody");
  assert.equal(x.plug(3, "a", 14), true);
  assert.equal(x.ctl.pair, 3);
  assert.equal(x.say(), "cam", "Nobody hears an operator whose cam is up");
  x.cam(3, true);
  assert.equal(x.say(), true);
  assert.equal(call.state, "asked");
  assert.equal(x.raise(14), true);
  assert.equal(x.say("engaged"), "free");
  assert.equal(x.say("away"), "order");
  assert.equal(x.plug(3, "b", 2), true);
  assert.equal(x.plug(4, "b", 2), "taken");
  x.ctl.ringB = 1; run(x, 0.3); x.ctl.ringB = 0; run(x, 0.2);
  assert.equal(call.state, "asked", "A touch of the key rings no bell");
  ring(x);
  assert.equal(call.state, "ringing");
  assert.equal(x.say("away"), "soon");
  run(x, 4);
  assert.equal(call.state, "talk");
  x.cam(3, false);
  x.take();
  run(x, 25);
  assert.equal(call.state, "over");
  assert(x.pairs[3].off, "The ring-off drop falls when they are done");
  assert.equal(x.lines[14].drop, 0, "The plug has cut off the drop of the line");
  assert.equal(x.clear(3), true);
  x.raiseOff(3);
  assert(!x.busy(14) && !x.busy(2) && x.free() === 1);
  assert.deepEqual([x.tally.through, x.tally.cut, x.tally.lost], [1, 0, 0]);
}
{
  // What can go wrong. A plug pulled too soon, a wrong line, a line that talks, an empty house.
  const x = quiet(), a = x.call(5, 6, { away: false, delay: 1, long: 60 });
  x.plug(1, "a", 5); x.cam(1, true); x.say();
  x.plug(1, "b", 7); x.take(); ring(x);
  assert(types(x).includes("wrong") && a.state === "asked");
  x.plug(1, "b", 6);
  assert(!x.busy(7), "A plug that moves on leaves its line");
  ring(x); run(x, 1.5);
  assert.equal(a.state, "talk");
  run(x, 9);
  assert(types(x).includes("word"), "They notice who listens");
  const b = x.call(8, 6);
  x.plug(2, "a", 8); x.cam(2, true); x.say();
  assert.equal(x.plug(2, "b", 6), "taken");
  assert.equal(x.say("engaged"), true);
  assert.equal(b.why, "engaged");
  x.clear(2);
  x.pull(1, "a");
  assert.equal(x.tally.cut, 1);
  run(x, 4);
  assert(x.lines[5].drop && x.lines[5].call.cross, "Who is cut off rings again");
  const y = quiet(9), c = y.call(20, 21, { away: true });
  y.plug(1, "a", 20); y.cam(1, true); y.say(); y.plug(1, "b", 21); ring(y); run(y, GRACE + 1);
  assert.equal(c.state, "ringing");
  assert.equal(y.say("away"), true);
  const z = quiet(3), d = z.call(30, 31);
  run(z, 120);
  assert.equal(d.why, "lost");
}
{
  // The operator alone, for an hour on each kind of day.
  for (const traffic of [0, 2, 4]) for (const seed of [1, 2, 3]) {
    const x = new Exchange({ random: dice(seed) });
    x.ctl.traffic = traffic;
    let worst = 0;
    for (let t = 0; t < 3600; t += 0.1) {
      x.step(0.1);
      x.take();
      worst = Math.max(worst, x.time - (x.waiting[0]?.born ?? x.time));
      for (const p of x.pairs) for (const end of ["a", "b"]) if (p[end]) assert.deepEqual(x.lines[p[end]].plug, [p.i, end]);
      for (const l of x.lines) if (l.plug) assert.equal(x.pairs[l.plug[0]][l.plug[1]], l.n);
    }
    const { calls, through, lost, cut, wrong, engaged, away, met } = x.tally;
    assert(calls > 40, `Only ${calls} calls`);
    assert.equal(cut + wrong, 0, `Cut off ${cut}, wrong ${wrong}`);
    assert(lost <= calls * (traffic === 4 ? 0.12 : 0.01), `Lost ${lost} of ${calls}`);
    assert(through + engaged + away + met + lost >= calls - 10 && through > (traffic === 4 ? 0.55 : 0.7) * calls, `${through} of ${calls}`);
    // When nobody rings any more she clears the board to the last cord.
    x.next = Infinity;
    run(x, 240);
    assert.equal(x.calls.size + x.pairs.filter((p) => p.a || p.b || p.cam || p.off).length + x.lines.filter((l) => l.drop).length, 0);
    if (seed === 1) console.log(`Verified an hour of ${calls} calls: ${through} put through, ${engaged} engaged, ${away} not at home, ${lost} lost, the longest wait ${worst.toFixed(0)} s`);
  }
}

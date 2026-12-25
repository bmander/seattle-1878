// The size of the picture in motion, with made-up frame times, and the clock of ?debug=1.
import assert from "node:assert/strict";
import { pacer, SHARES } from "../src/pace.js";
import { stopwatch } from "../src/stopwatch.js";
import { onward } from "../src/survey/photoGeometry.js";

// A hop shows the whole of its way, however long the click and the first picture took.
{
  const fly = (gaps, most) => {
    const flight = { t: null, duration: 324 }, way = [];
    for (let i = 0, end = false; !end; i++) end = onward(flight, gaps[i] ?? 1000 / 60, most), way.push(flight.t);
    return way;
  };
  assert.equal(fly([]).length, 21, "A fast machine takes the time of the hop");
  const late = fly([500, 180, 60]);
  assert.equal(late[0], 0, "It begins where one stands");
  assert(late.every((t, i) => !i || t - late[i - 1] < 0.11), "No late frame leaps ahead");
  assert.equal(late.at(-1), 1);
  assert.equal(fly([500, 500], Infinity).length, 2, "Without a graphics card it goes by the clock");
}

const LAST = SHARES.length - 1;
// A machine takes some milliseconds for the picture and some for all else, and its screen
// shows a frame on the next beat.
const beat = (ms, screen = 1000 / 60) => Math.ceil(ms / screen - 1e-9) * screen;
function run(pace, seconds, { picture, rest = 2, screen, odd }) {
  const steps = [], before = pace.step;
  let was = before, changes = 0;
  for (let t = 0, i = 0; t < seconds * 1000; i++) {
    const ms = odd?.(i) ?? beat(Math.max(picture * SHARES[pace.step], rest), screen);
    pace.frame(ms);
    t += ms;
    if (pace.step !== was) changes++;
    assert(Math.abs(pace.step - was) <= 1 || pace.step === 0, "The size goes by single steps");
    was = pace.step;
    steps.push([t, was]);
  }
  const share = (step) => steps.filter(([, s]) => s === step).length / steps.length;
  return { changes, share, end: pace.step, steps };
}

{
  const pace = pacer(LAST);
  assert.equal(run(pace, 120, { picture: 9 }).changes, 0, "A fast machine keeps the full size");
  assert.equal(run(pace, 60, { picture: 19, screen: 20 }).changes, 0, "So does one with a screen of 50 beats");
  // One tile in twenty frames, or a stop of a second, says nothing about the size.
  assert.equal(run(pace, 60, { odd: (i) => (i % 20 === 7 ? 180 : i % 200 === 9 ? 900 : 16.7) }).changes, 0, "Hitches do not count");
  assert.equal(run(pace, 60, { odd: (i) => (i % 5 ? 16.7 : 60000) }).changes, 0, "Nor does a hidden tab");
  for (let i = 0; i < 1000; i++) pace.frame(0);
  assert.equal(pace.step, 0, "Nor a clock that stands still");
}
{
  // 26 ms at the full size, so that 16.7 needs the share of 0.55.
  const pace = pacer(LAST), first = run(pace, 4, { picture: 26 });
  assert.equal(first.end, 2);
  const long = run(pace, 600, { picture: 26 });
  assert(long.share(2) > 0.9, `The right size stays, ${long.share(2)}`);
  assert(long.changes <= 28, `and does not flicker, ${long.changes} changes in ten minutes`);
  const late = long.steps.filter(([t]) => t > 300000);
  assert(late.filter(([, s], i) => i && s !== late[i - 1][1]).length <= 12, "The longer it lasts the rarer the trials");
  const back = run(pace, 200, { picture: 9 });
  assert.equal(back.end, 0, "The full size comes back when there is room");
  assert(back.changes <= 3);
}
{
  const pace = pacer(LAST), heavy = run(pace, 60, { picture: 70 });
  assert(heavy.share(LAST) > 0.9 && heavy.end === LAST, "A slow chip stays at the smallest size, though late, since that helps");
}
for (const how of [{ picture: 5, rest: 40 }, { picture: 9, screen: 1000 / 30 }]) {
  const { share, changes } = run(pacer(LAST), 300, how);
  assert(share(0) > 0.95 && changes <= 16, `Without gain the picture stays large, ${share(0)}, ${changes}`);
}
{
  // Very slow machines get their verdict in seconds, not after twenty frames.
  assert(run(pacer(LAST), 4, { picture: 400 }).end > 0);
  // Pauses between short moves lose nothing.
  const pace = pacer(LAST);
  run(pace, 4, { picture: 26 });
  pace.rest();
  assert.equal(pace.step, 2);
}

// The stopwatch, with a graphics card that answers three frames later.
{
  let asked = 0, disjoint = false, drawn = 0;
  const gl = {
    QUERY_RESULT_AVAILABLE: 1, QUERY_RESULT: 2,
    getExtension: () => ({}), getParameter: () => disjoint,
    createQuery: () => ({ at: asked++ }), beginQuery() {}, endQuery() {}, deleteQuery() {},
    getQueryParameter: (query, what) => (what === 1 ? asked - query.at > 3 : 12e6),
  };
  const viewer = { renderer: { getContext: () => gl }, draw: () => drawn++ }, watch = stopwatch(viewer);
  for (let i = 0; i < 400; i++) {
    viewer.draw();
    watch.every(i % 10 ? 16 : 33);
  }
  const { every, processor, graphics } = watch.times();
  assert.equal(drawn, 400);
  assert.deepEqual([every.middle, every.slow, every.frames], [16, 33, 300]);
  assert.deepEqual([graphics.middle, graphics.frames, processor.frames], [12, 300, 300]);
  disjoint = true;
  watch.clear();
  viewer.draw();
  assert.equal(watch.times().graphics, null, "An interrupted clock gives no time");
  // Browsers without the extension give the other two.
  const plain = stopwatch({ renderer: { getContext: () => ({ getExtension: () => null }) }, draw() {} });
  assert.equal(plain.times().graphics, null);
}
console.log("The picture keeps its pace.");

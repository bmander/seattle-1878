// How large a picture in motion may be, judged by how long the frames took. It knows only
// the time from one frame to the next, and gives a step: 0 is the full size, and each
// further one is smaller. The caller leaves out gaps in which nothing had to be drawn.
// All waits are counted in the time of the frames, so a clock that stands still does no harm.
const LATE = 22; // Milliseconds. Between a screen's 16.7 or 20 and the 33 of a missed beat.
const FRAMES = 20, FEW = 6, ENOUGH = 500; // Frames for a verdict, or fewer that took long.
const WAIT = 2000, LONGEST = 64000, HOPELESS = 30000, GAP = 1000;

// The mean without the quarter at either end, since a hitch says nothing about the size.
function usual(list) {
  const sorted = [...list].sort((a, b) => a - b), cut = Math.max(1, list.length >> 2), middle = sorted.slice(cut, -cut);
  return middle.reduce((sum, ms) => sum + ms, 0) / middle.length;
}

// Shares of the size in motion for each step.
export const SHARES = [1, 0.74, 0.55, 0.4];

export function pacer(last) {
  // trial: a larger size is being tried. before: what a frame took when the steps began.
  let step = 0, list = [], skip = 0, good = 0, wait = WAIT, trial = false, before = 0, pause = 0, hopeless = HOPELESS;
  function go(to) {
    step = to;
    list = [];
    good = 0;
    // The first frames of a new size pay for its memory.
    skip = 2;
  }
  return {
    get step() { return step; },
    // Something else than drawing came between. What is known of the sizes stays.
    rest() { list = []; },
    frame(ms) {
      if (!(ms > 1)) return;
      if (ms > GAP) return void (list = []);
      if (skip) return void skip--;
      pause = Math.max(0, pause - ms);
      list.push(ms);
      const sum = list.reduce((a, b) => a + b, 0);
      if (list.length < FRAMES && (list.length < FEW || sum < ENOUGH)) return;
      const took = usual(list);
      list = [];
      if (took > LATE) {
        good = 0;
        if (trial) {
          // There was no room. Ask again later, and later each time, so that the size stays put.
          trial = false;
          wait = Math.min(LONGEST, 2 * wait);
          go(step + 1);
        } else if (pause) return;
        else if (step < last) {
          if (!step) before = took;
          go(step + 1);
        } else if (before && took > 0.85 * before) {
          // Not one step down the whole way helped: the processor is late, or the screen is slow.
          pause = hopeless;
          hopeless = Math.min(16 * HOPELESS, 2 * hopeless);
          before = 0;
          go(0);
        }
        return;
      }
      good += sum;
      before = 0;
      if (good < (trial ? WAIT : wait)) return;
      if (trial) wait = Math.max(WAIT, wait / 2);
      trial = step > 0;
      if (step) go(step - 1);
      else good = 0;
    },
  };
}

// Work that no picture may wait for: unpacking tiles, and building the town of later years.
// It is done in small slices between the pictures. While they follow each other, only what
// shows at the date gets one short slice after each. All else waits until the eye rests.
// A slice never grows with the time that a picture takes. Slow pictures would get slower.
const STILL = 160, SLICE = 10, SHARE = 4, OFTEN = 300, SELDOM = 4000; // Milliseconds.

export function spareTime({ clock = () => performance.now(), wait = setTimeout, stop = clearTimeout } = {}) {
  const jobs = [], calls = new Set();
  let drawn = -Infinity, shown = -Infinity, took = 0, own = false, timing = false, timer = null, delay = 0, share = SHARE;
  const after = (ms) => {
    // One that is due stays. Where the page is late the next picture would put it off for ever.
    if (timer !== null && !delay) return;
    if (timer !== null) stop(timer);
    delay = ms;
    timer = wait(tick, ms);
  };
  function tick() {
    timer = null;
    // Without a graphics card a picture takes its time only after the page has asked for it.
    if (timing) (timing = false), (took = clock() - shown);
    const { moving } = spare, until = clock() + (moving ? share : Math.max(share, SLICE));
    // What shows comes first, and of that the nearest.
    const rank = (job) => (job.far?.() ?? 0) + (job.soon() ? 0 : 1e9);
    do {
      let next = null, least = Infinity;
      for (const job of jobs) {
        if (!job.waiting() || (moving && !job.soon())) continue;
        const far = rank(job);
        if (far < least) (least = far), (next = job);
      }
      if (!next) break;
      next.work(until);
    } while (clock() < until);
    // After a picture drew() comes first. Without one the eye rests.
    if (timer === null && jobs.some((job) => job.waiting())) after(moving ? STILL : 0);
  }
  const wake = () => {
    if (timer === null) after(0);
  };
  const spare = {
    // How long a slice between two pictures may take.
    set share(ms = SHARE) { share = ms; },
    // Called after every picture in motion.
    drew() {
      if (own) {
        own = false;
        timing = true;
        return after(0);
      }
      drawn = clock();
      after(0);
    },
    // Something new shows, and the eye still rests. The next picture is no motion.
    // Only the last piece is sure to be drawn at once, the others now and then. Where such a
    // picture takes long, most of the time still goes to the work.
    show(invalidate, last) {
      if (!last && clock() - shown < Math.min(Math.max(OFTEN, 5 * took), SELDOM)) return;
      shown = clock();
      if (shown - drawn >= STILL) own = true;
      invalidate();
    },
    wake,
    // Whether pictures follow each other, so that only what shows at the date may take time.
    get moving() { return clock() - drawn < STILL; },
    // Calls once the eye rests, however often it is asked until then.
    later(call) {
      if (calls.has(call)) return;
      calls.add(call);
      const quit = spare.add({ waiting: () => true, soon: () => false, work: () => (quit(), calls.delete(call), call()) });
    },
    // A job has waiting(), soon() for what shows at the date, and work(until), which returns
    // after each finished piece. far() tells how far off the next one is, to choose between jobs.
    add(job) {
      jobs.push(job);
      wake();
      return () => void (jobs.includes(job) && jobs.splice(jobs.indexOf(job), 1));
    },
    // Runs a generator in slices, before all jobs and after the generators that came
    // before it, and gives what it returns. An urgent one goes ahead of those that are not. One
    // with far() takes its place among the jobs. From 1e9 on it is for what does not show.
    through(work, { urgent = false, far = () => (urgent ? -2 : -1) } = {}) {
      return new Promise((done, fail) => {
        const quit = spare.add({
          waiting: () => true, soon: () => far() < 1e9, far: () => far() % 1e9,
          work(until) {
            try {
              const step = advance(work, until, clock);
              if (!step.done) return;
              done(step.value);
            } catch (error) {
              fail(error);
            }
            quit();
          },
        });
      });
    },
  };
  return spare;
}
export const spare = spareTime();
// Runs a generator until the time is up, and gives its last step.
export function advance(work, until = Infinity, clock = () => performance.now()) {
  let step;
  do step = work.next();
  while (!step.done && clock() < until);
  return step;
}
// The same at once, for the tests and for a picture that must be whole.
export const whole = (work) => advance(work).value;
// Until something is so, but no longer than some milliseconds.
export async function until(so, most) {
  for (const end = performance.now() + most; !so() && performance.now() < end;) await new Promise((done) => setTimeout(done, 20));
}
// Has the graphics card make the programs of new materials, and waits until it has them. Without
// that the first picture with one of them would hold up the page.
export const SHADERS = 20000; // milliseconds that anything waits for them at most
export async function drawable(viewer, looks, most = SHADERS) {
  viewer.prepare?.(looks);
  await until(() => viewer.ready?.() !== false, most);
}
// For a piece of the code that did not come. Some time later free() lets it be fetched anew.
const AGAIN = 30000; // milliseconds
export const missed = (name, free) => (error) => {
  console.warn(`${name} did not come:`, error);
  setTimeout(free, AGAIN);
};

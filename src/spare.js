// Work that no picture may wait for: unpacking tiles, and building the town of later years.
// It is done in small slices between the pictures. While they follow each other, only what
// shows at the date gets one short slice after each. All else waits until the eye rests.
// A slice never grows with the time that a picture takes. Slow pictures would get slower.
const STILL = 160, SLICE = 10, SHARE = 4; // Milliseconds.

export function spareTime({ clock = () => performance.now(), wait = setTimeout, stop = clearTimeout } = {}) {
  const jobs = [];
  let drawn = -Infinity, own = false, timer = null, share = SHARE;
  const after = (ms) => {
    if (timer !== null) stop(timer);
    timer = wait(tick, ms);
  };
  function tick() {
    timer = null;
    const moving = clock() - drawn < STILL, until = clock() + (moving ? share : SLICE);
    // What shows comes first, and of that the nearest.
    const rank = (job) => (job.first ? -1 : (job.far?.() ?? 0) + (job.soon() ? 0 : 1e9));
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
    set share(ms) { share = ms; },
    // Called after every picture in motion.
    drew() {
      if (own) return void (own = false);
      drawn = clock();
      after(0);
    },
    // Something new shows, and the eye still rests. The next picture is no motion.
    show(invalidate) {
      if (clock() - drawn >= STILL) own = true;
      invalidate();
    },
    wake,
    // A job has waiting(), soon() for what shows at the date, and work(until), which returns
    // after each finished piece. far() tells how far off the next one is, to choose between jobs.
    add(job) {
      jobs.push(job);
      wake();
      return () => void (jobs.includes(job) && jobs.splice(jobs.indexOf(job), 1));
    },
    // Runs a generator in slices, before all else, and gives what it returns.
    through(work) {
      return new Promise((done, fail) => {
        let over = false;
        const job = {
          waiting: () => !over, soon: () => true,
          work(until) {
            try {
              let step;
              do step = work.next();
              while (!step.done && clock() < until);
              if (step.done) (over = true), done(step.value);
            } catch (error) {
              (over = true), fail(error);
            }
            if (over) jobs.splice(jobs.indexOf(job), 1);
          },
        };
        const at = jobs.findIndex((other) => !other.first);
        job.first = true;
        jobs.splice(at < 0 ? jobs.length : at, 0, job);
        wake();
      });
    },
  };
  return spare;
}
export const spare = spareTime();
// The same generator at once, for the tests and for a picture that must be whole.
export function whole(work) {
  for (;;) {
    const { done, value } = work.next();
    if (done) return value;
  }
}

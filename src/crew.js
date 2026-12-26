// The crew: work that needs neither the page nor the graphics card, done in workers beside the
// page, so that no picture and no step waits for it. The jobs are in src/crew/, see jobs.js there.
//
//   const order = crew.call("probe.squares", { count: 9 });
//   const list = await order;       what the job returned, or rejects with what it threw
//   crew.call(name, data, { rank: 40, transfer: [array.buffer] })
//   order.ahead(3);                 the lowest rank goes first, then the first called. It is 0 if none is given
//   order.cancel();                 rejects with an AbortError. A job that has begun is finished and forgotten
//   crew.share("records", records); what many orders need goes to each worker once
//   crew.lend("town", town);        what the page has already, for the jobs that it does itself
//
// Data is copied on its way, but for the buffers in `transfer`, which are gone from the page then.
// Where no worker can start, the same jobs run here in slices of spare time.
import { find, jobs } from "./crew/jobs.js";
import { spare } from "./spare.js";

// Half the processors: the page, the graphics and the opening want theirs. More than three
// would mostly hold the same town several times.
export const handsFor = (processors = 2) => Math.max(1, Math.min(3, Math.floor(processors / 2)));
// The next order waits at the worker already, so that it need not wait for a page that is busy.
const AHEAD = 2;

export function createCrew({ hands = 1, start, list = jobs, through = spare.through }) {
  const shared = new Map(), lent = new Map(), workers = [], waiting = [];
  let serial = 0, alone = !start;

  // ---- on the page
  const there = { get: (name) => lent.get(name) ?? shared.get(name) };
  async function here(order) {
    const job = await find(order.name, list);
    if (order.gone) return;
    const done = await job(order.data, there);
    return typeof done?.next === "function" ? through(done, { far: () => order.rank }) : done;
  }
  let busy = false;
  async function serve() {
    if (busy) return;
    busy = true;
    for (let order; (order = take()); ) await here(order).then(order.done, order.fail);
    busy = false;
  }

  // ---- in the workers
  function take() {
    let best = -1;
    waiting.forEach((order, i) => {
      if (best < 0 || order.rank < waiting[best].rank || (order.rank === waiting[best].rank && order.id < waiting[best].id)) best = i;
    });
    return best < 0 ? null : waiting.splice(best, 1)[0];
  }
  function hire() {
    let port;
    try {
      port = start();
    } catch (error) {
      return void refuse(error);
    }
    const worker = { port, ready: false, orders: new Map() };
    workers.push(worker);
    port.onmessage = ({ data: { ready, id, value, error } }) => {
      worker.ready = true;
      if (!ready) {
        const order = worker.orders.get(id);
        worker.orders.delete(id);
        if (error !== undefined) order.fail(error);
        else order.done(value);
      }
      pass();
    };
    port.onerror = (event) => {
      event.preventDefault?.();
      lose(worker, event);
    };
    for (const [name, value] of shared) port.postMessage({ share: name, value });
  }
  // A worker that never came, or that has died. Its orders go to the others or are done here.
  // The data of one may have been handed over with it, and then only its caller can start it again.
  function lose(worker, event) {
    if (!workers.includes(worker)) return;
    workers.splice(workers.indexOf(worker), 1);
    worker.port.terminate();
    for (const order of worker.orders.values()) {
      if (order.sent) order.fail(Error("A worker has died: " + (event.message ?? "no reason given")));
      else waiting.push(order);
    }
    if (!workers.length) refuse(event);
    else pass();
  }
  function refuse(event) {
    console.warn("The page does the work of the crew itself:", event?.message ?? event);
    alone = true;
    pass();
  }
  function send(worker, order) {
    try {
      worker.port.postMessage({ id: order.id, name: order.name, data: order.data }, order.transfer);
    } catch (error) {
      return order.fail(error);
    }
    order.sent = order.transfer.length > 0;
    worker.orders.set(order.id, order);
  }
  // Gives an order to each worker that has no more than so many. One that has not come yet
  // may never do so, and gets none.
  function fill(most) {
    for (const worker of workers) if (worker.ready && worker.orders.size <= most && waiting.length) send(worker, take());
  }
  function pass() {
    if (alone) return void serve();
    fill(0);
    // One more is hired only when all have their hands full.
    if (waiting.length && workers.length < hands && workers.every(({ orders }) => orders.size)) hire();
    if (alone || !workers.every(({ ready }) => ready)) return;
    for (let most = 1; most < AHEAD; most++) fill(most);
  }

  return {
    call(name, data, { rank = 0, transfer = [] } = {}) {
      const order = { id: serial++, name, data, rank, transfer, gone: false };
      const promise = new Promise((done, fail) => Object.assign(order, { done, fail }));
      waiting.push(order);
      // All orders of this moment are there before the first of them is chosen.
      queueMicrotask(pass);
      return Object.assign(promise, {
        ahead(next) {
          order.rank = next;
          return promise;
        },
        cancel() {
          order.gone = true;
          if (waiting.includes(order)) waiting.splice(waiting.indexOf(order), 1);
          // Who no longer waits for it need not catch this.
          promise.catch(() => {});
          order.fail(Object.assign(Error("Cancelled: " + name), { name: "AbortError" }));
        },
      });
    },
    // Goes to those that are there, and to each that comes later. undefined takes it away again.
    share(name, value) {
      if (value === undefined) shared.delete(name);
      else shared.set(name, value);
      for (const { port } of workers) port.postMessage({ share: name, value });
    },
    lend: (name, value) => void (value === undefined ? lent.delete(name) : lent.set(name, value)),
    // Whether the page does the work, as far as one knows.
    get alone() { return alone; },
    hands,
    // For tests and for the console.
    get stats() { return { alone, workers: workers.length, waiting: waiting.length, busy: workers.reduce((sum, w) => sum + w.orders.size, 0) }; },
    dispose() {
      for (const { port } of workers.splice(0)) port.terminate();
    },
  };
}

// The page says in the tag of the viewer where the worker is, see build.mjs. ?crew=0 does without.
const address = () => (new URLSearchParams(location.search).get("crew") === "0" ? null : document.getElementById("viewer")?.dataset.crew);
const file = globalThis.Worker && globalThis.document && globalThis.location ? address() : null;
export const crew = createCrew({
  hands: handsFor(globalThis.navigator?.hardwareConcurrency),
  start: file ? () => new Worker(file, { type: "module", name: "crew" }) : null,
});

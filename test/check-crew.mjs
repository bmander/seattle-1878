// The crew does each job as the page would, in the order that is asked for.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { Worker } from "node:worker_threads";
import { createCrew, handsFor } from "../src/crew.js";
import { buffers, hand } from "../src/crew/worker.js";
import { whole } from "../src/spare.js";

const through = async (work) => whole(work), turn = () => new Promise((done) => setTimeout(done));
console.warn = () => {};

// A worker in this thread. Messages are copied and buffers handed over, as between two threads.
const heard = [];
function port() {
  const one = {
    dead: false, terminate: () => (one.dead = true),
    postMessage(message, transfer = []) {
      const copy = structuredClone(message, { transfer });
      if (copy.id !== undefined) heard.push(copy.data?.name ?? copy.name);
      setTimeout(() => one.dead || hear(copy));
    },
  };
  const hear = hand((message, transfer) => {
    const data = structuredClone(message, { transfer });
    setTimeout(() => one.dead || one.onmessage({ data }));
  });
  setTimeout(() => one.dead || one.onmessage({ data: { ready: true } }));
  return one;
}
// A worker of the build in a thread of its own.
function thread() {
  const file = pathToFileURL("dist/crew.js").href, worker = new Worker(new URL("data:text/javascript," + encodeURIComponent(`
    import { parentPort } from "node:worker_threads";
    globalThis.WorkerGlobalScope = class { static [Symbol.hasInstance]() { return true; } };
    globalThis.postMessage = (message, { transfer } = {}) => parentPort.postMessage(message, transfer);
    globalThis.onmessage = null;
    await import(${JSON.stringify(file)});
    parentPort.on("message", (data) => globalThis.onmessage({ data }));`)));
  const one = { postMessage: (message, transfer) => worker.postMessage(message, transfer), terminate: () => worker.terminate() };
  worker.on("message", (data) => one.onmessage({ data }));
  worker.on("error", (error) => one.onerror(error));
  return one;
}

for (const [what, start, hands] of [["the page", null, 1], ["one worker", port, 1], ["three workers", port, 3], ["the workers of the build", thread, 2]]) {
  const crew = createCrew({ start, hands, through });
  const [list, sum] = await Promise.all([crew.call("probe.squares", { count: 5 }), crew.call("probe.sum", { list: [1, 2, 3] })]);
  assert.deepEqual([...list], [0, 1, 4, 9, 16], what);
  assert(list instanceof Float32Array);
  assert.equal(sum, 6, "A job in small steps, by " + what);
  // What is shared is there for every order after it, in a new worker as well.
  crew.share("numbers", Uint8Array.of(4, 5, 6));
  assert.deepEqual(await Promise.all(Array.from({ length: 9 }, () => crew.call("probe.sum", { name: "numbers" }))), Array(9).fill(15), what);
  crew.share("numbers", undefined);
  await assert.rejects(crew.call("probe.sum", { name: "numbers" }), TypeError);
  await assert.rejects(crew.call("probe.fail", { why: "too far" }), (error) => error instanceof RangeError && error.message === "too far");
  for (const name of ["probe.nothing", "nobody.squares", "toString.call"]) await assert.rejects(crew.call(name), /no job/);
  assert.equal(await crew.call("probe.echo", 7), 7, "It goes on after errors");
  assert(crew.stats.workers <= hands && crew.stats.alone === !start);
  crew.dispose();
}
{
  // Buffers are handed over there and back.
  const crew = createCrew({ start: port, through }), list = new Float64Array(1000), { buffer } = list;
  const [back] = [await crew.call("probe.echo", { list }, { transfer: [buffer] })];
  assert.equal(buffer.byteLength, 0);
  assert.equal(back.list.length, 1000);
  const a = new Uint8Array(3), b = new Float32Array(2);
  assert.deepEqual([...buffers({ a, more: [{ b, c: b.subarray(1) }], words: ["x"], none: null, map: new Map([["a", a]]) })], [a.buffer, b.buffer]);
}
{
  // The lowest rank goes first. Two orders are at the worker already and stay there.
  const crew = createCrew({ start: port, through });
  await crew.call("probe.echo");
  heard.length = 0;
  const order = (name, rank) => crew.call("probe.wait", { ms: 1, name }, { rank });
  const a = order("a", 5), b = order("b", 9), c = order("c", 7), d = order("d", 7), e = order("e", 8), f = order("f", 6);
  e.ahead(1);
  c.cancel();
  await assert.rejects(c, { name: "AbortError" });
  assert.deepEqual(await Promise.all([a, b, d, e, f]), ["a", "b", "d", "e", "f"]);
  assert.deepEqual(heard, ["e", "a", "f", "d", "b"]);
  // One that nobody waits for makes no noise, also when it is under way.
  const g = order("g", 0);
  await turn();
  g.cancel();
  assert.equal(await order("h", 0), "h");
}
{
  // A worker that does not come, or dies, leaves its work to the page.
  for (const start of [() => { throw Error("not here"); }, () => { const one = { postMessage() {}, terminate() {} }; setTimeout(() => one.onerror({ message: "missing" })); return one; }]) {
    const crew = createCrew({ start, hands: 2, through });
    crew.share("numbers", [1, 2]);
    assert.equal(await crew.call("probe.sum", { name: "numbers" }), 3);
    assert(crew.stats.alone);
  }
  let last;
  const crew = createCrew({ start: () => (last = port()), through });
  await crew.call("probe.echo");
  const kept = crew.call("probe.echo", 1), gone = crew.call("probe.echo", new Uint8Array(2), { transfer: [new ArrayBuffer(2)] });
  await Promise.resolve();
  await Promise.resolve();
  last.onerror({ message: "out of memory" });
  assert.equal(await kept, 1);
  await assert.rejects(gone, /has died: out of memory/);
}
assert.deepEqual([undefined, 1, 2, 4, 8, 64].map(handsFor), [1, 1, 1, 2, 3, 3]);
assert.match(readFileSync("dist/index.html", "utf8"), /<script id="viewer"[^>]* data-crew="crew\.js\?v=\w{10}"/, "The page says where the crew is");
console.log("Verified the crew: orders, ranks, buffers and errors, with workers and without.");

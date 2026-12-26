// One of the crew: does the orders that crew.js sends it, one after another.
import { whole } from "../spare.js";
import { find, jobs } from "./jobs.js";

// Every buffer in an answer, to hand it over without a copy. What lies in a list or in an object
// is found as well.
export function buffers(value, found = new Set()) {
  if (ArrayBuffer.isView(value)) found.add(value.buffer);
  else if (value instanceof ArrayBuffer) found.add(value);
  // A list of numbers or words has none.
  else if (Array.isArray(value) && typeof value[0] !== "object") return found;
  else if (value && typeof value === "object") for (const part of value instanceof Map ? value.values() : Object.values(value)) buffers(part, found);
  return found;
}
// In: { share, value } and { id, name, data }. Out: { ready }, { id, value } and { id, error }.
export function hand(send, list = jobs) {
  const shared = new Map();
  let queue = Promise.resolve();
  async function serve({ id, name, data }) {
    try {
      const done = await (await find(name, list))(data, shared), value = (typeof done?.next === "function" ? whole(done) : done);
      send({ id, value }, [...buffers(value)]);
    } catch (error) {
      send({ id, error: error instanceof Error ? error : Error(String(error)) });
    }
  }
  return (message) => {
    if (message.share) queue = queue.then(() => void (message.value === undefined ? shared.delete(message.share) : shared.set(message.share, message.value)));
    else queue = queue.then(() => serve(message));
    return queue;
  };
}
if (typeof WorkerGlobalScope !== "undefined" && globalThis instanceof WorkerGlobalScope) {
  const hear = hand((message, transfer) => postMessage(message, { transfer }));
  onmessage = ({ data }) => hear(data);
  postMessage({ ready: true });
}

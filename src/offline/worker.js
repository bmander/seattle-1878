// The service worker of the walk. It keeps the files that a visit has fetched, for the next one.
import { keeper } from "./keeper.js";
import { ours, storeOf } from "./settings.js";

const { scope } = self.registration;
const { answer, told } = keeper({ caches: self.caches, clients: self.clients, fetch: (...what) => fetch(...what), scope, ...MOST });

self.addEventListener("install", () => self.skipWaiting());
// A store of an earlier format goes.
self.addEventListener("activate", (event) => event.waitUntil(caches.keys()
  .then((names) => Promise.all(names.filter((name) => ours(name, scope) && name !== storeOf(scope)).map((name) => caches.delete(name)))).catch(() => {})));
self.addEventListener("message", (event) => event.data?.release && event.source && event.waitUntil(told(event.source, event.data).catch(() => {})));
self.addEventListener("fetch", (event) => {
  const reply = answer(event);
  if (reply) event.respondWith(reply);
});

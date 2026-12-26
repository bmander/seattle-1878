// Stands in for the service worker once KEEP in settings.js is false: it clears up and goes.
import { ours } from "./settings.js";

const { scope } = self.registration;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil((async () => {
  for (const name of await caches.keys().catch(() => [])) if (ours(name, scope)) await caches.delete(name);
  await self.registration.unregister();
})()));

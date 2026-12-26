// The way out: with false the next release takes the service worker and all that it has kept out
// of every browser that comes by. See "A second visit" in docs/development.md.
export const KEEP = true;

export const WORKER = "offline.js";
export const listOf = (release) => `offline/${release}.json`;
// Other sites may share the origin, and their stores, so ours has the folder of the site in its name.
export const STORE = "seattle-walk ";
export const storeOf = (scope, format = 1) => `${STORE}${format} ${new URL(scope).pathname}`;
// Whether a store is ours, of whatever format.
export const ours = (name, scope) => name.startsWith(STORE) && name.replace(/^\S+ \d+ /, "") === new URL(scope).pathname;

export const MOST = {
  wait: 400, // milliseconds that a visit waits for the network to tell the newest release
  longer: 5000, // and more of them for somebody who has had an old page once already
  space: 60e6, // bytes of all files kept. The whole walk has 39 million.
  away: 3600e3, // milliseconds for which a page that is gone may still come back with the back button
};
export const releaseIn = (html) => html.match(/<meta name="release" content="(\w+)">/)?.[1] ?? null;

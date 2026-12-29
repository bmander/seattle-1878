// The inventory of the visitor: things and money. The walk has one of these, and every place can
// put something into it or take it out. This browser keeps it from one visit to the next.
//
// A thing is plain data: {id, kind, title, lines}, with whatever else its place wants to know.
// kind chooses the picture in inventoryPanel.js.
const STORE = "sea1878.inventory.v1";
const cent = (n) => Number.isSafeInteger(n) && n > 0 ? n : 0;

export function pockets(storage) {
  let things = [], cents = 0, tally = {};
  const listeners = new Set();
  try {
    const kept = JSON.parse(storage()?.getItem(STORE)) ?? {};
    if (Array.isArray(kept.things)) things = kept.things.filter((q) => q?.id && q.kind && q.title && Array.isArray(q.lines));
    cents = cent(kept.cents);
    for (const [name, n] of Object.entries(kept.tally ?? {})) tally[name] = cent(n);
  } catch { /* Private windows refuse storage, and what is spoilt counts as empty. */ }
  function changed(news) {
    try { storage()?.setItem(STORE, JSON.stringify({ things, cents, tally })); } catch { /* It still holds until the page closes. */ }
    for (const tell of listeners) tell(news);
  }
  return {
    get things() { return things; },
    get cents() { return cents; },
    get empty() { return !things.length && !cents; },
    find: (kind) => things.find((q) => q.kind === kind) ?? null,
    // How often something has been done, such as messages delivered.
    count: (name) => tally[name] ?? 0,
    // Several changes that belong together, so that nobody sees one without the others.
    // take is the id of what goes, put what comes, pay in cents, and did what to count.
    trade({ take, put, pay = 0, did }) {
      if (take && !things.some((q) => q.id === take) || cents + pay < 0) return false;
      things = things.filter((q) => q.id !== take && q.id !== put?.id);
      if (put) things.push(put);
      cents += pay;
      if (did) tally[did] = (tally[did] ?? 0) + 1;
      changed({ put, pay });
      return true;
    },
    on(tell) { listeners.add(tell); return () => listeners.delete(tell); },
  };
}
export const inventory = pockets(() => globalThis.localStorage);

// A sum in the coins of the Pacific coast, the large ones first: half eagles of gold, silver
// dollars, dimes and cents. Paper money was hardly taken here.
export const coins = (cents) => [["gold", 500], ["silver", 100], ["dime", 10], ["cent", 1]].map(([kind, worth]) => {
  const count = Math.floor(cents / worth);
  cents -= count * worth;
  return { kind, count };
}).filter(({ count }) => count);
export const money = (cents) => cents < 100 ? `${cents} ${cents === 1 ? "cent" : "cents"}` : `$${(cents / 100).toFixed(2)}`;

// What the page went without at first, and fetches once it is needed: the part of the town of
// 1878 that is gone in later years, see halves.js.
const AGAIN = 6000; // milliseconds until it is asked for again

export function rest({ needed, fetch, show, later = setTimeout }) {
  let coming = null, there = false, failed = false;
  const parts = {
    get whole() { return there; },
    // Whether nobody has to wait: all is there, or not needed, or did not come.
    get settled() { return there || failed || !needed(); },
    // Fetches it. This never fails, for the walk goes on without.
    ask() {
      return coming ??= (async () => {
        try {
          await show(await fetch());
          there = true;
        } catch (error) {
          console.warn("Part of the town did not come", error);
          failed = true;
          later(() => (coming = null), AGAIN);
        }
      })();
    },
    // Looks once for every picture.
    step() {
      if (!coming && needed()) parts.ask();
    },
    // It was there from the beginning.
    done() {
      there = true;
      coming = Promise.resolve();
    },
  };
  return parts;
}

// How long the last frames took, for ?debug=1. The processor's share is the time in
// draw(). That of the graphics card comes a few frames later, and only where the browser
// tells it. Every is from one frame to the next while the picture keeps changing.
const KEEP = 300, ELAPSED = 0x88bf, DISJOINT = 0x8fbb;
export function stopwatch(viewer) {
  const { draw, renderer } = viewer, gl = renderer.getContext(), timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  const lists = { every: [], processor: [], graphics: [] }, waiting = [];
  const put = (list, ms) => list.push(ms) > KEEP && list.shift();
  function collect() {
    // After a change of the clock none of the open questions has a true answer.
    if (timer && gl.getParameter(DISJOINT)) while (waiting.length) gl.deleteQuery(waiting.shift());
    while (waiting.length && gl.getQueryParameter(waiting[0], gl.QUERY_RESULT_AVAILABLE)) {
      const query = waiting.shift();
      put(lists.graphics, gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6);
      gl.deleteQuery(query);
    }
  }
  viewer.draw = (...how) => {
    collect();
    const query = timer && waiting.length < 8 ? gl.createQuery() : null, from = performance.now();
    if (query) gl.beginQuery(ELAPSED, query);
    draw(...how);
    if (query) {
      gl.endQuery(ELAPSED);
      waiting.push(query);
    }
    put(lists.processor, performance.now() - from);
  };
  const line = (list) => {
    if (!list.length) return null;
    const sorted = [...list].sort((a, b) => a - b), at = (share) => +sorted[Math.floor(share * (sorted.length - 1))].toFixed(2);
    return { middle: at(0.5), slow: at(0.95), frames: list.length };
  };
  return {
    every: (ms) => put(lists.every, ms),
    clear() {
      for (const list of Object.values(lists)) list.length = 0;
      while (waiting.length) gl.deleteQuery(waiting.shift());
    },
    times() {
      collect();
      return Object.fromEntries(Object.entries(lists).map(([name, list]) => [name, line(list)]));
    },
  };
}

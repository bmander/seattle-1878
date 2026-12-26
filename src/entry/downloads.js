// The files of the walk with their sizes, which build.mjs puts here. They start before the viewer
// has come, so that they need not wait for it. First come those that the first picture needs, and
// the others after them. tell() hears how many bytes are there, how many there will be, and
// whether the first ones are all there. Gives take(url), a file that is on its way already.
export function downloads({ linked, year: until }, tell) {
  const wanted = (rows) => rows.filter(([, , from, street, to]) => until >= from && !(until >= to) && !(street && linked));
  const first = wanted(FILES.first), rest = wanted(FILES.rest), whole = [...first, ...rest].reduce((sum, [, size]) => sum + size, 0), held = new Map(), got = new Map();
  const note = (url, bytes) => {
    got.set(url, bytes);
    tell([...got.values()].reduce((sum, v) => sum + v, 0), whole, first.every(([url, size]) => got.get(url) >= size));
  };
  async function fetched(url, size) {
    const reply = await fetch(url, { priority: "low" }); // after the town and the viewer
    if (!reply.ok || !reply.body) throw Error(url + " missing");
    const reader = reply.body.getReader(), parts = [];
    let have = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      have += value.length;
      // A server may send a file unpacked, and so longer than it is.
      note(url, Math.min(size, have));
    }
    const all = new Uint8Array(have);
    let at = 0;
    for (const part of parts) all.set(part, at), (at += part.length);
    note(url, size);
    return all;
  }
  function ahead(url, size, how) {
    const link = Object.assign(document.createElement("link"), { href: url, ...how });
    link.onload = () => note(url, size);
    document.head.append(link);
  }
  function start([url, size]) {
    if (url.startsWith("viewer.js")) document.addEventListener("load", (e) => e.target.id === "viewer" && note(url, size), true); // Its element comes later.
    else if (url.endsWith(".jpg")) ahead(url, size, { rel: "preload", as: "image", crossOrigin: "anonymous" });
    else if (url.endsWith(".js")) {
      // The rest of the viewer. An older browser keeps the file until the walk asks for it.
      if (document.createElement("link").relList.supports("modulepreload")) ahead(url, size, { rel: "modulepreload" });
      else fetched(url, size).catch(() => {});
    } else return fetched(url, size);
  }
  function hold(url, file) {
    // The walk asks for it again and finds out for itself.
    file.catch(() => held.delete(url));
    held.set(url, file);
  }
  for (const row of first) {
    const file = start(row);
    if (file) hold(row[0], file);
  }
  const then = Promise.allSettled(held.values());
  for (const row of rest) {
    const file = then.then(() => start(row));
    if (!/\.(js|jpg)$/.test(row[0])) hold(row[0], file);
  }
  return (url) => {
    const file = held.get(url);
    held.delete(url);
    return file;
  };
}

// What the three views of the photographs share.
import { loose } from "./years.js";

export function h(tag, more = {}, ...inside) {
  const node = document.createElement(tag);
  node.append(...inside.flat().filter((x) => x || x === 0));
  for (const [k, v] of Object.entries(more)) {
    if (k.startsWith("aria-") || k.startsWith("data-") || k === "role") { if (v !== undefined) node.setAttribute(k, v); }
    else if (k === "style") node.style.cssText = v;
    else node[k] = v;
  }
  return node;
}
export function svg(tag, more = {}, ...inside) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(more)) node.setAttribute(k, v);
  node.append(...inside);
  return node;
}
// The walk keeps its view in the fragment. Every link carries it, so that one comes back to the same place.
export const walk = (query) => "./?" + new URLSearchParams(query) + location.hash;
const plain = (text) => text.toLowerCase().replaceAll("&", "and").replaceAll("’", "'");
export const prints = (n) => n + (n === 1 ? " photograph" : " photographs");
export const metres = (far) => (far < 1000 ? 5 * Math.max(1, Math.round(far / 5)) + " m" : (far / 1000).toFixed(1) + " km");

// The address of a photograph in the walk. A building gets its outline there.
export const opens = (photo, building) => walk({ photo: photo.letter, ...(building && { outline: building.id }) });
// Coming back with the browser one finds the photograph that one left by.
export function leaving(photo) {
  try {
    history.replaceState({ ...history.state, print: photo.letter }, "");
  } catch (error) {
    if (error.name !== "SecurityError") throw error;
  }
}

export const small = (photo) => `survey/sheet/${photo.letter}.webp`;
export function shot(photo, building) {
  return h("a", { className: "shot", href: opens(photo, building), title: photo.title, "data-print": photo.letter, onclick: () => leaving(photo) },
    h("span", { className: "im" }, h("img", { src: small(photo), alt: "", loading: "lazy", decoding: "async" })),
    h("b", {}, photo.title), h("small", { className: loose(photo) ? "loose" : "" }, photo.date));
}

// The box to find a building in, with what it finds. `choose(null)` hears that it was emptied.
export function finder(data, words, choose) {
  const box = h("input", { type: "search", id: "find", placeholder: words, autocomplete: "off", "aria-label": words }), hits = h("div", { className: "hits", hidden: true });
  const keys = data.buildings.map((b) => ({ b, name: plain(b.name), code: plain(b.id) }));
  const row = (b) => h("button", { type: "button", onclick() { hits.hidden = true; box.value = b.name; choose(b); } }, b.name, h("small", {}, prints(b.seen.length)));
  function list() {
    const q = plain(box.value.trim());
    if (!q) choose(null);
    hits.hidden = q.length < 2;
    if (hits.hidden) return;
    const found = keys.filter((k) => k.name.includes(q) || k.code === q)
      .sort((a, b) => b.name.startsWith(q) - a.name.startsWith(q) || b.b.seen.length - a.b.seen.length || a.name.localeCompare(b.name));
    hits.replaceChildren(...(found.length ? found.slice(0, 24).map((k) => row(k.b)) : [h("p", {}, "No building of that name is in clear view.")]));
    hits.scrollTop = 0;
  }
  box.oninput = list;
  const node = h("div", { className: "find" }, box, hits);
  node.onkeydown = (e) => {
    const all = [...hits.querySelectorAll("button")], at = all.indexOf(document.activeElement);
    if (e.key === "Escape" && !hits.hidden) (hits.hidden = true), box.focus();
    else if (hits.hidden) return;
    else if (e.key === "Enter" && at < 0) all[0]?.click();
    else if (e.key === "ArrowDown") (all[at + 1] ?? all.at(-1))?.focus();
    else if (e.key === "ArrowUp") (all[at - 1] ?? box).focus();
    else return;
    e.preventDefault();
  };
  node.onfocusout = (e) => {
    if (!node.contains(e.relatedTarget)) hits.hidden = true;
  };
  return { node, set(b) { box.value = b?.name ?? ""; hits.hidden = true; } };
}

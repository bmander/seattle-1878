// What the three views of the photographs share.
import { h } from "../dom.js";
import { colorOf } from "../precision/scale.js";
import { keyOf, plain, ranked } from "../search.js";
import { loose } from "./years.js";

// The walk keeps its view in the fragment. Every link carries it, so that one comes back to the same place.
export const walk = (query) => "./?" + new URLSearchParams(query) + location.hash;
export const prints = (n) => n + (n === 1 ? " photograph" : " photographs");

// A link to a photograph in the walk, where a building gets its outline. Coming back with the
// browser one finds the photograph that one left by.
export const leads = (photo, building, className, ...inside) => h("a", {
  className, title: photo.title, "data-print": photo.letter, href: walk({ photo: photo.letter, ...(building && { outline: building.id }) }),
  onclick: () => history.replaceState({ ...history.state, print: photo.letter }, ""),
}, ...inside);
export const small = (photo) => `survey/sheet/${photo.letter}.webp`;
export const shot = (photo, building) => leads(photo, building, "shot",
  h("span", { className: "im" }, h("img", { loading: "lazy", decoding: "async", alt: "", src: small(photo) })),
  h("b", {}, photo.title), h("small", { className: loose(photo) ? "loose" : "" }, photo.date),
  h("small", { className: "rating", title: photo.rating.long }, h("i", photo.error === null ? {} : { style: "background:" + colorOf(photo.error) }), photo.rating.short),
  photo.rating.look && h("small", { title: photo.rating.long }, photo.rating.look));

// The box to find a building in, with what it finds. `choose(null)` hears that it was emptied.
export function finder(data, words, choose) {
  const box = h("input", { type: "search", placeholder: words, autocomplete: "off", "aria-label": words }), hits = h("div", { className: "hits", hidden: true });
  const keys = data.buildings.map(keyOf), byId = new Map(data.buildings.map((b) => [b.id, b]));
  const row = (b) => h("button", { type: "button", onclick() { hits.hidden = true; box.value = b.name; choose(b); } }, b.name, h("small", {}, prints(b.seen.length)));
  function list() {
    const q = plain(box.value.trim());
    if (!q) choose(null);
    hits.hidden = q.length < 2;
    if (hits.hidden) return;
    const found = ranked(keys, q, (id) => byId.get(id).seen.length);
    hits.replaceChildren(...(found.length ? found.slice(0, 24).map((k) => row(byId.get(k.id))) : [h("p", {}, "No building of that name is in clear view.")]));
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

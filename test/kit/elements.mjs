// A page with elements but no screen, for whoever works a machine there: every element that somebody
// asks for by its id is made at once, and stays in nodes.
import "./page.mjs";

export const nodes = {}, listeners = {};
const node = (tag) => {
  const names = new Set(), q = {
    tag, hidden: true, textContent: "", title: "", children: [], append(...a) { q.children.push(...a); }, replaceChildren(...a) { q.children = a; q.textContent = a.map((x) => x.textContent ?? "").join(""); }, setAttribute() {}, removeAttribute() {}, toggleAttribute() {}, blur() {}, closest: () => null, addEventListener() {},
    classList: { toggle(name, on = !names.has(name)) { names[on ? "add" : "delete"](name); }, add: (name) => names.add(name), remove: (name) => names.delete(name), contains: (name) => names.has(name) },
    style: { setProperty() {} }, dataset: {}, getContext: painter,
  };
  Object.defineProperty(q, "firstChild", { get: () => q.children[0] });
  return q;
};
const { createElement } = document, painter = () => createElement().getContext();
export const main = node();
globalThis.HTMLElement = class {};
Object.assign(document, { querySelector: (q) => (q === "main" ? main : null), getElementById: (id) => (nodes[id] ??= node()), createElement: node, body: node() });
export const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
Object.assign(globalThis, { innerWidth: 1280, innerHeight: 800 });
export const canvas = { style: {}, addEventListener(type, f) { (listeners[type] ??= []).push(f); } };

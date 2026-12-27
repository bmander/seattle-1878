// New elements for the pages, with what they hold. This and search.js import nothing, so that
// a page without the town stays small.
export function h(tag, more = {}, ...inside) {
  const node = document.createElement(tag);
  node.append(...inside.flat().filter(Boolean));
  for (const [k, v] of Object.entries(more)) {
    if (/^(aria-|data-|role$)/.test(k)) node.setAttribute(k, v);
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

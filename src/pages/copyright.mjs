// copyright.html, from docs/copyright.md. Every heading has an address of its own, such as
// copyright.html#sounds, and the photographs are listed from their records.
import { marked } from "marked";
import { views } from "../survey/controls.js";
import { taken } from "../time.js";

const REPOSITORY = "https://github.com/bmander/seattle-1878/blob/main/";
const escape = (text) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt()};`);
export const anchor = (heading) => heading.toLowerCase().replace(/[^a-z0-9]+/g, "-");
export const station = (q) => (q.localFit ? q.source : `https://viewfinder.bmander.com/world?sta=${q.station}&focus=${q.photo}`);
// AP is the one print fitted here whose record has no name for the panel.
const holder = (q) => q.credit || q.library || (q.localFit ? "Seattle Public Library" : "Viewfinder");

function list(cameras) {
  const rows = views.map((q) => `<tr><td><a href="./?photo=${q.letter}">${q.letter}</a></td><td>${escape(q.title)}</td><td>${escape(taken(cameras[q.letter]))}</td><td><a href="${escape(station(q))}">${escape(holder(q))}</a></td></tr>`);
  return `<details id="every-photograph"><summary>All ${views.length} photographs and where each comes from</summary><table><thead><tr><th>View</th><th>Title</th><th>Taken</th><th>Source</th></tr></thead><tbody>${rows.join("")}</tbody></table></details>`;
}

export function copyright(markdown, page, cameras) {
  const text = markdown.replaceAll("](../public/", "](./").replaceAll("](https://seattletimemachine.com/", "](./")
    .replaceAll("](../", "](" + REPOSITORY).replaceAll("](research/", "](" + REPOSITORY + "docs/research/");
  const headings = [];
  const html = marked.parse(text)
    .replace(/<h2>(.*?)<\/h2>/g, (_, name) => (headings.push(name), `<h2 id="${anchor(name)}"><a href="#${anchor(name)}">${name}</a></h2>`))
    .replace("<!-- photographs -->", () => list(cameras));
  const contents = `<nav aria-label="On this page">${headings.map((name) => `<a href="#${anchor(name)}">${name}</a>`).join("")}</nav>`;
  return page.replace("<!--TEXT-->", () => html.replace("<h2", () => contents + "<h2"));
}

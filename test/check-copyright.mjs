// The page of copyright: its links and addresses, and that it lists every photograph.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { views } from "../src/survey/controls.js";

const page = readFileSync("dist/copyright.html", "utf8");
const ids = new Set([...page.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id)), links = [...page.matchAll(/<a href="([^"]+)"/g)].map(([, url]) => url);
for (const id of ["software", "data-and-writing", "photographs", "maps-and-prints", "sounds", "streets-of-today"]) assert(ids.has(id), `No #${id}, which others may link to`);
for (const url of links) {
  if (url.startsWith("#")) assert(ids.has(url.slice(1)), url);
  else if (url.startsWith("https://github.com/bmander/seattle-1878/blob/main/")) assert(existsSync(url.split("/main/")[1]), url);
  else if (!url.startsWith("https://")) assert(existsSync("dist/" + url.replace("./", "").split("?")[0]), url);
}
for (const { letter } of views) assert(links.includes("./?photo=" + letter), `Photograph ${letter} is not listed`);
assert(!page.includes("<!--") && !page.includes("undefined"));
assert(readFileSync("dist/index.html", "utf8").includes('href="copyright.html"'), "The panel leads to the page");
assert(readFileSync("dist/licenses.txt", "utf8").includes("Brandon Martin-Anderson"));
console.log(views.length, "photographs and", links.length, "links on the page of copyright");

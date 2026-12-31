// The last step of the build: the service worker, the list of the files of this release with
// their hashes, and what the page needs to know of both.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { posix } from "node:path";
import { build } from "esbuild";
import { FIRST_FILES } from "../files.js";
import { hashOf } from "./hash.js";
import { KEEP, listOf, MOST, releaseIn, WORKER } from "./settings.js";

// Scans and studies are copied as they are. They are large, and seldom looked at twice. The worker
// lets them pass, like the pages and whatever else is not in the list.
const scan = (file) => existsSync("public/research/" + file) || /^(books|survey)\//.test(file) && existsSync("public/" + file);

// The script of another page belongs to that page. The walk never asks for it.
const scripts = (file) => [...readFileSync(file, "utf8").matchAll(/<script\b[^>]* src="([\w./-]+\.js)/g)].map(([, path]) => path);

export async function list(dir) {
  const files = readdirSync(dir, { recursive: true }).map((f) => f.replaceAll("\\", "/")).sort(), hashes = {};
  const walk = scripts(dir + "index.html"), others = new Set(files.filter((f) => /^[^/]+\.html$/.test(f) && f !== "index.html").flatMap((f) => scripts(dir + f)).filter((path) => !walk.includes(path)));
  for (const file of files) {
    if (file === WORKER || file.startsWith("offline/") || file.endsWith(".html") || others.has(file) || scan(file) || !statSync(dir + file).isFile()) continue;
    hashes[file] = await hashOf(readFileSync(dir + file));
  }
  return hashes;
}
// What the walk cannot start without: the viewer with the pieces that it imports, which the page
// asks for at once, and the first files.
const needed = (html, files) => [...html.matchAll(/<link rel="modulepreload" href="([^"?]+)/g), ...html.matchAll(/<script id="viewer"[^>]* src="([^"?]+)/g)]
  .map(([, path]) => path).concat(FIRST_FILES).filter((path) => Object.hasOwn(files, path));
// What the crew may have fetched for itself: every piece that it can come to, at its start or later.
function crewed(dir, html, files) {
  const [, crew] = html.match(/ data-crew="([^"?]+)/) ?? [], all = new Set(crew ? [crew] : []);
  for (const file of all) for (const [, name] of readFileSync(dir + file, "utf8").matchAll(/["'`]\.\/([\w./-]+\.js)["'`]/g)) {
    const path = posix.join(posix.dirname(file), name);
    if (Object.hasOwn(files, path)) all.add(path);
  }
  return [...all].slice(1);
}
// The page as it was before this step.
const plain = (html) => html.replace(/<meta name="release"[^>]*>/, "").replace(/<script id="offline">[^]*?<\/script>/, "");

// dir ends with a slash. The tests ask for other limits.
export async function offline(dir, { keep = KEEP, most = {} } = {}) {
  const small = async (entry, define = {}) => {
    const { outputFiles: [{ text }] } = await build({ entryPoints: ["src/offline/" + entry], bundle: true, minify: true, write: false, format: "iife", target: "es2022", define });
    return text.trim();
  };
  const html = plain(readFileSync(dir + "index.html", "utf8"));
  rmSync(dir + "offline", { recursive: true, force: true });
  writeFileSync(dir + WORKER, await small(keep ? "worker.js" : "leave.js", { MOST: JSON.stringify({ ...MOST, ...most }) }));
  writeFileSync(dir + "index.html", html);
  if (!keep) return null;
  const files = await list(dir), all = JSON.stringify({ needs: needed(html, files), crew: crewed(dir, html, files), files }), release = await hashOf(new TextEncoder().encode(all + html));
  mkdirSync(dir + "offline");
  writeFileSync(dir + listOf(release), all);
  const script = await small("page.js", { RELEASE: JSON.stringify(release) });
  const page = html.replace("<title", () => `<meta name="release" content="${release}"><title`).replace("</body>", () => `<script id="offline">${script}</script></body>`);
  if (releaseIn(page) !== release || !page.includes('id="offline"')) throw Error("index.html has no place for the script of src/offline/.");
  writeFileSync(dir + "index.html", page);
  return release;
}

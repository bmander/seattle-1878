// Every page of the site has the icon of the cupola, and its links lead to the files.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const pages = readdirSync("dist", { recursive: true }).filter((f) => f.endsWith(".html"));
assert(pages.length > 30);
for (const name of pages) {
  const html = readFileSync("dist/" + name, "utf8");
  for (const rel of ["icon", "apple-touch-icon"]) {
    const links = [...html.matchAll(new RegExp(`<link rel="${rel}" href="([^"]+)"`, "g"))];
    assert.equal(links.length, 1, `${name} has ${links.length} links to its ${rel}`);
    assert(existsSync(join("dist", dirname(name), links[0][1].split("?")[0])), `${name} has no file for its ${rel}`);
  }
}
const ico = readFileSync("dist/favicon.ico");
assert.deepEqual([0, 1, 2].map((i) => ico[6 + 16 * i]), [16, 32, 48]);
console.log(`${pages.length} pages have the icon.`);

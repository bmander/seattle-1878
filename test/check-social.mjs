// Every page tells what a link to it shows in social media, and the picture for that is there.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { HOME, NAME, SHARE } from "../src/brand/social.mjs";

const pages = readdirSync("dist", { recursive: true }).filter((f) => f.endsWith(".html"));
const seen = new Map();
for (const name of pages) {
  const html = readFileSync("dist/" + name, "utf8"), tags = {};
  for (const [, key, value] of html.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]*)">/g)) {
    assert(!(key in tags), `${name} has two tags for ${key}`);
    tags[key] = value;
  }
  // The walk goes by the name of the site alone.
  assert.equal(tags["og:title"], name === "index.html" ? NAME : html.match(/<title>([^<]*)/)[1].trim(), `${name} has another title in its tags`);
  const text = tags["og:description"];
  assert.equal(text, tags.description, `${name} has two descriptions`);
  assert(text.length >= 50 && text.length <= 210, `the description of ${name} has ${text.length} characters`);
  assert(!seen.has(text), `${name} has the description of ${seen.get(text)}`);
  seen.set(text, name);
  assert.equal(tags["twitter:card"], "summary_large_image", name);
  assert(tags["og:image"].startsWith(HOME + SHARE.file + "?v="), `${name} has no whole address for its picture`);
  // These would take the place, the year or the photograph out of a link, see src/brand/social.mjs.
  assert(!("og:url" in tags) && !/<link rel="canonical"/.test(html), `${name} tells its own address`);
}
// The size of a JPEG stands behind the marker of its first frame.
const jpeg = readFileSync("dist/" + SHARE.file);
let at = 2;
while (![0xc0, 0xc2].includes(jpeg[at + 1])) at += 2 + jpeg.readUInt16BE(at + 2);
assert.deepEqual([jpeg.readUInt16BE(at + 7), jpeg.readUInt16BE(at + 5)], [SHARE.width, SHARE.height]);
// WhatsApp leaves out a larger one.
assert(jpeg.length < 300e3, `${SHARE.file} has ${jpeg.length} bytes`);
console.log(`${pages.length} pages tell what a link to them shows.`);

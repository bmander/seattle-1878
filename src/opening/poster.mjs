// Draws poster.webp, the first picture of the opening, which the page shows before any script or
// file has come. Run it after a change to the look of the opening, its first camera or the point
// of 1851, and build again:
//   npm run build && node src/opening/poster.mjs && npm run build
// It needs Playwright with a Chromium.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { build } from "esbuild";
import { POSTER } from "./views.js";

const { chromium } = createRequire(import.meta.url)("playwright");
const HIGH = 1200, QUALITY = 0.62, SHARP = 2; // It is drawn larger and made smaller.
const size = [(HIGH * 2 * POSTER.side) / (POSTER.up + POSTER.down), HIGH].map(Math.round);
const { outputFiles: [{ text }] } = await build({
  stdin: { contents: `export { town, unpack } from "./town.js"; export { poster } from "./views.js"; export { tick } from "./grids.js"; export { SUMMER as FIRST } from "../years.js";`, resolveDir: import.meta.dirname },
  bundle: true, write: false, format: "iife", globalName: "opening",
});
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage();
await page.addScriptTag({ content: text + ";globalThis.opening = opening;" });
const picture = await page.evaluate(async ({ file, size: [w, h], sharp, quality }) => {
  const { town, unpack, poster, tick, FIRST } = globalThis.opening;
  const large = Object.assign(document.createElement("canvas"), { width: w * sharp, height: h * sharp });
  const draw = town(large, await unpack(Uint8Array.from(atob(file), (c) => c.charCodeAt(0)).buffer));
  draw(poster(), tick(FIRST));
  const small = Object.assign(document.createElement("canvas"), { width: w, height: h }), g = small.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(large, 0, 0, w, h);
  return small.toDataURL("image/webp", quality).split(",")[1];
}, { file: readFileSync("dist/opening/town.gz", "base64"), size, sharp: SHARP, quality: QUALITY });
await browser.close();
writeFileSync("src/opening/poster.webp", picture, "base64");
console.log(`src/opening/poster.webp: ${size.join(" × ")}, ${Math.round(picture.length * 0.75)} bytes`);

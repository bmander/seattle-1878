// Draws the icons of the site from the cupola of the university: favicon.ico for the tabs of a
// browser and touch.png for a home screen. Run it after a change to one of the drawings:
//   node src/brand/bake.mjs && npm run build
// It needs Playwright with a Chromium. cupola-16.svg and cupola-32.svg lie on whole pixels, which
// a smaller cupola.svg would not. The two logos are for pages, dark and light, and nothing is
// made from them.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const svg = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
const browser = await chromium.launch();
const page = await browser.newPage();
async function picture(drawing, size) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${drawing}`);
  return page.screenshot({ omitBackground: true });
}
const icons = [];
for (const [size, name] of [[16, "cupola-16.svg"], [32, "cupola-32.svg"], [48, "cupola.svg"]]) {
  icons.push([size, await picture(svg(name), size)]);
}
// A phone rounds the corners itself, so its picture fills the square.
const touch = await picture(svg("cupola.svg").replace(/ rx="\d+"/, ""), 180);
await browser.close();

// An .ico is a header of 6 bytes, 16 bytes about each picture and then the pictures.
const head = Buffer.alloc(6 + 16 * icons.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(icons.length, 4);
let at = head.length;
icons.forEach(([size, png], i) => {
  const p = 6 + 16 * i;
  head.writeUInt8(size, p);
  head.writeUInt8(size, p + 1);
  head.writeUInt16LE(1, p + 4);
  head.writeUInt16LE(32, p + 6);
  head.writeUInt32LE(png.length, p + 8);
  head.writeUInt32LE(at, p + 12);
  at += png.length;
});
for (const [name, data] of [["favicon.ico", Buffer.concat([head, ...icons.map(([, png]) => png)])], ["touch.png", touch]]) {
  writeFileSync(new URL(name, import.meta.url), data);
  console.log(`src/brand/${name}: ${data.length} bytes`);
}

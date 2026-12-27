// Takes the picture that goes with a link to the site in social media and messages, share.jpg: the
// first view of the walk without its controls, and the logo in the sky. Run it on a built site
// after a change to that view or to the logo:
//   python3 -m http.server 3000 --bind 127.0.0.1 --directory dist &
//   node src/brand/share.mjs && npm run build
// It needs Playwright with a Chromium, and some minutes where there is no graphics card.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { SHARE } from "./social.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const logo = readFileSync(new URL("logo-on-dark.svg", import.meta.url), "base64");
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: SHARE.width, height: SHARE.height } });
await page.goto(process.argv[2] ?? "http://127.0.0.1:3000/");
// Neither the funnels of the cameras nor the grain, which a JPEG would only smear.
await page.evaluate(() => {
  for (const id of ["photos", "film"]) {
    const box = document.getElementById(id);
    box.checked = false;
    box.dispatchEvent(new Event("change", { bubbles: true }));
  }
});
// The page holds this class until the whole town around the walk is built.
await page.waitForFunction(() => !document.querySelector("main").classList.contains("building"), null, { timeout: 600e3, polling: 1000 });
await page.addStyleTag({ content: "main > :not(#world) { display: none !important }" });
await page.evaluate((src) => {
  const img = Object.assign(new Image(), { src });
  img.style.cssText = "position:fixed;left:56px;top:48px;width:400px;z-index:9";
  document.body.append(img);
  return img.decode();
}, "data:image/svg+xml;base64," + logo);
await page.waitForTimeout(5000);
const picture = await page.screenshot({ type: "jpeg", quality: 86 });
await browser.close();
writeFileSync(new URL("share.jpg", import.meta.url), picture);
console.log(`src/brand/share.jpg: ${picture.length} bytes`);

// The picture with which a visit without a link opens: it is small enough to come first, it fills
// every screen, its faces join, and it looks and turns as the walk does. Whether it still shows
// the town as it is tells node test/measure.mjs entry, which needs a browser.
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { PerspectiveCamera, Vector3 } from "three";
import { FACES, POSTER, REACH } from "../src/entry/faces.js";
import { axes, halves, onFace } from "../src/entry/view.js";
import { dragged, easedZoom, pictureSize, walkFov, wheeled, zoomed } from "../src/lens.js";
import { threshold } from "../src/places.js";
import { START, START_HOUR } from "../src/years.js";
import { streetView } from "../src/viewHash.js";

const html = readFileSync("dist/index.html", "utf8"), picture = JSON.parse(readFileSync("src/entry/picture.json", "utf8"));
// Another place or date needs another picture, or the walk would jump.
assert.deepEqual([picture.at, picture.look, picture.year, picture.hour], [threshold.at, threshold.look, START, START_HOUR], "Run node src/entry/picture.mjs for the new threshold");

// What comes first is small, and in its order.
const poster = html.match(/id="entryPoster" src="data:image\/webp;base64,([^"]+)"/);
assert(poster[1].length < 48e3, `The poster is small enough to wait for: ${poster[1].length} characters`);
const sizes = FACES.map(({ name }) => statSync(`dist/entry/${name}.webp`).size), all = sizes.reduce((a, b) => a + b, 0);
assert(sizes[0] < 250e3 && all < 1e6, `The faces come fast: ${sizes}`);
for (const { name } of FACES) assert.match(html, new RegExp(`entry/${name}\\.webp\\?v=\\w+`), name);
const at = (text) => {
  assert(html.includes(text), text);
  return html.indexOf(text);
};
assert(at("arrival.front=") < at('id="entryPoster"') && at('id="entryPoster"') < at('class="hud"') && at("overture?.dress") < at('<script id="viewer"'), "The picture comes before the walk");
assert(!/three/i.test(html.slice(at("globalThis.arrival="), at('id="entryPoster"'))));
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, text]) => text.length);
assert(scripts.reduce((a, b) => a + b, 0) < 60e3, `The scripts in the page are small: ${scripts}`);

// The poster fills every screen, and lies where the lens of the walk has it.
const css = readFileSync("src/style.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, ""), rules = [...css.matchAll(/#entryPoster \{([^}]+)\}/g)].map(([, body]) => body);
const value = (body, name) => +(body.match(new RegExp(`\\b${name}: ([\\d.]+)%`))?.[1] ?? NaN) / 100;
for (const [w, h] of [[1280, 800], [3440, 1440], [5120, 1440], [1000, 1000], [820, 1180], [390, 844], [360, 800], [320, 900]]) {
  const [wide, high] = halves(w / h), body = rules[w / h > 1.013 ? 0 : w / h > 0.4534 ? 1 : 2];
  assert(POSTER.wide >= wide && POSTER.high >= high, `${w} × ${h} is full`);
  const share = body === rules[1] ? [value(body, "width"), POSTER.wide / wide] : [value(body, "height"), POSTER.high / high];
  assert(Math.abs(share[0] / share[1] - 1) < 2e-3, `${w} × ${h}: ${share}`);
}

// Every point of the screen lies on the face that a camera of the walk would see there.
const [yaw, pitch] = threshold.look, camera = new PerspectiveCamera();
for (const [turn, up, w, h, zoom] of [[0, pitch, 1280, 720, 1], [1.3, 0.4, 390, 844, 1], [-2.8, -1.3, 1600, 700, 0.65], [3.1, 1.32, 900, 900, 5]]) {
  camera.rotation.set(up, yaw + turn - Math.PI / 2, 0, "YXZ");
  Object.assign(camera, { aspect: w / h, fov: walkFov(w / h), zoom });
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  const [wide, high] = halves(w / h, zoom), way = axes(turn, up), c = Math.cos(yaw), s = Math.sin(yaw);
  for (const u of [-1, -0.3, 0.6, 1]) for (const v of [-1, 0.2, 1]) {
    const d = [0, 1, 2].map((k) => way[0][k] * u * wide + way[1][k] * v * high + way[2][k]), length = Math.hypot(...d);
    const p = new Vector3(u, v, 0.5).unproject(camera).normalize();
    // Right of the first look is (s, -c), and ahead (c, s).
    const real = [p.x * s + p.z * c, p.y, p.x * c - p.z * s];
    d.forEach((n, k) => assert(Math.abs(n / length - real[k]) < 1e-6, `${turn} ${u} ${v}: ${d.map((n) => n / length)} is not ${real}`));
    assert(onFace(d).at.every((n) => Math.abs(n) <= 1 / REACH + 1e-9), "Within its face");
  }
}
assert.deepEqual(FACES.map(({ ahead }) => ahead.join()).sort(), ["-1,0,0", "0,-1,0", "0,0,-1", "0,0,1", "0,1,0", "1,0,0"]);

// The lens and the hand.
assert.equal(walkFov(16 / 9), 57);
assert.equal(walkFov(0.3), 101);
assert.deepEqual([zoomed(0.1), zoomed(9), zoomed(1 + 1e-9)], [0.65, 5, 1]);
assert(wheeled(1, { deltaMode: 0, deltaY: -100 }, 700) > 1 && wheeled(1, { deltaMode: 1, deltaY: 3 }, 700) < 1);
assert.equal(easedZoom(1, 2, 0.2), 2);
assert(easedZoom(1, 2, 0.02) > 1 && easedZoom(1, 2, 0.02) < 2);
assert.deepEqual(dragged({ yaw: 0, pitch: 0, zoom: 1 }, 0, 1e4, 700), [0, 1.32]);
assert.deepEqual(pictureSize(1280, 720, 1), [1280, 720]);

// The address of the view today is baked for the threshold.
const [lat, lng] = picture.spot, link = new URL(streetView({ x: threshold.at[0], y: threshold.at[1], yaw, pitch, zoom: 1 }, 16 / 9));
assert.equal(link.searchParams.get("viewpoint"), `${lat.toFixed(7)},${lng.toFixed(7)}`);
for (const id of ["corner", "thisYear", "weather", "clock", "date", "taken", "events"]) assert(picture.says.html[id].length, `The controls say ${id}`);
assert(existsSync("dist/entry/front.webp"));
console.log(`The picture of the entry comes in ${sizes[0]} bytes for the front and ${all} for all around, and joins the walk.`);

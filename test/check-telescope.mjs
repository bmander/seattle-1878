// The telescope at the window of the tower of the Stetson and Post Block: where it reaches, how
// much it enlarges, and what somebody finds who puts an eye to it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";

import { nodes, main } from "./kit/elements.mjs";
import { check, finish, near } from "./kit/check.mjs";
import { daylight, light } from "../src/daylight.js";
import { enlarged, walkFov, zoomed } from "../src/lens.js";
import { gridBearing } from "../src/coords.js";
import { filled, placed } from "../src/iris.js";
import { CLOSE, SIZE, moon } from "../src/moon.js";
import { ABOVE, along as onTube, BACK, HIGH, held, LEAST, LENS, LOW, MOST, out, pivot, place, REACH, REST, SIDE, toWall } from "../src/phonograph/sighting.js";
import { stargazing } from "../src/phonograph/stargazing.js";
import { towerFloors } from "../src/phonograph/towerFloors.js";
import { angle, FLOOR, inside, levels, outside, tower, windows } from "../src/phonograph/towerPlan.js";
import { dayOf, when } from "../src/time.js";
import { weather } from "../src/weather.js";

const { abs, asin, atan2, exp, hypot, PI } = Math;
weather(new Uint8Array(gunzipSync(readFileSync("public/distance/weather.gz"))));

await check("the window and the glass before it", () => {
  near(((gridBearing - (out * 180) / PI) % 360 + 360) % 360, 238.3, 0.1, "The window looks southwest over the bay");
  assert.deepEqual(held(out + 2, 2), [out + SIDE, HIGH]);
  assert.deepEqual(held(out - 2 + 2 * PI, -2), [out - SIDE, LOW]);
  const wall = tower.mid[1] - tower.q, within = ([x, y, z]) => [...inside(x, -z), y - FLOOR];
  // The glass and the eye stay in the room, whichever way they look.
  for (const side of [-SIDE, 0, SIDE]) for (const up of [LOW, 0, HIGH]) {
    const [x, y, z] = within(onTube(out + side, up, REACH)), [u, v, w] = within(onTube(out + side, up, -BACK, ABOVE));
    assert(y - LENS > wall && abs(x - tower.mid[0]) < tower.p - LENS && z > levels.attic + 0.5, "The tube goes through the wall");
    assert(v < tower.mid[1] + tower.q - 0.2 && abs(u - tower.mid[0]) < tower.p - 0.2 && w > levels.attic + 0.5 && w < levels.gallery - 0.3, "The eye is in the wall");
  }
  // Where the middle of the view goes through the wall, and which window it finds there.
  const through = (yaw, pitch) => within(onTube(yaw, pitch, toWall(yaw, pitch)));
  const window = (yaw, pitch) => { const [x, y, z] = through(yaw, pitch); near(y, wall, 1e-9); return windows.tower.findIndex((q) => abs(x - q.x) < q.half && z > q.z[0] && z < q.z[1]); };
  assert.equal(window(REST.yaw, REST.pitch), 1);
  assert.deepEqual([-0.95, -0.6, 0, 0.6].map((a) => window(out + a, 0)), [0, -1, 1, -1], "Wall between the windows and beside them");
  // Until somebody turns it no bar is before the middle of the glass, and none before the eye above the tube.
  const middle = (windows.tower[1].z[0] + windows.tower[1].z[1]) / 2;
  for (const above of [0, ABOVE]) {
    const [x, , z] = within(onTube(REST.yaw, REST.pitch, toWall(REST.yaw, REST.pitch, 0.05), above));
    assert(x - windows.tower[1].x > 0.012 && z < middle - 0.02, `A bar at ${x}, ${z}`);
  }
});

await check("one can stand behind it", () => {
  const [x, y] = outside(...place.at), pose = { x, y, z: FLOOR + place.at[2] };
  const world = towerFloors(pose, () => 1885).extend({ height: () => FLOOR - 5, valid: () => false, clear: () => false });
  near(world.height(x, y), pose.z, 0.01, "The floor of the tower");
  assert(world.valid(x, y));
});

await check("what it enlarges", () => {
  assert(LEAST >= 15 && MOST <= 45 && MOST > LEAST, "The power of a day telescope of two and a quarter inches");
  // The least of a 9:16 view that the round of the eyepiece shows, in degrees.
  const [wide, narrow] = [LEAST, MOST].map((p) => (2 * atan2(Math.tan((walkFov(16 / 9) * PI) / 360), p) * 180) / PI);
  assert(wide > 2 && wide < 3.5 && narrow > 1 && narrow < wide, `A field of ${wide} to ${narrow} degrees`);
  // The eye behind it sees a round of no more than what an eyepiece of the time gave it, by far and large.
  assert(wide * LEAST < 65);
});

await check("the bead lies in the middle of what the bare eye sees", () => {
  const camera = new T.PerspectiveCamera(60, 1, 0.075, 1800), house = new T.Group(), tube = new T.Group();
  const [x, y] = outside(0, 0);
  house.position.set(x, FLOOR, -y), house.rotation.y = angle, house.add(tube);
  for (const [yaw, pitch] of [[out, 0], [out + SIDE, HIGH], [out - SIDE, LOW], [REST.yaw, REST.pitch]]) {
    tube.position.set(pivot[0], pivot[2], -pivot[1]), tube.rotation.set(-pitch, yaw - out, 0, "YXZ");
    camera.position.set(...onTube(yaw, pitch, -BACK, ABOVE)), camera.rotation.set(pitch, yaw - PI / 2, 0, "YXZ");
    house.updateMatrixWorld(true), camera.updateMatrixWorld(true);
    // The tube of the room looks along z.
    const at = (up, z) => tube.localToWorld(new T.Vector3(0, up, z)).project(camera), bead = at(ABOVE, 0.405), end = at(0, -0.44);
    assert(hypot(bead.x, bead.y) < 1e-6 && bead.z < 1, `The bead at ${bead.toArray()} for ${yaw}, ${pitch}`);
    assert(abs(end.x) < 1e-6 && end.y < 0 && end.z > -1, "The eyepiece below the eye, and before it");
  }
});

await check("the large face of the moon", () => {
  const file = readFileSync("public/distance/moon-close.jpg");
  let i = 2;
  while (!(file[i] === 0xff && file[i + 1] >= 0xc0 && file[i + 1] <= 0xc2)) i += 2 + file.readUInt16BE(i + 2);
  assert.deepEqual([file.readUInt16BE(i + 7), file.readUInt16BE(i + 5)], [2 * SIZE * CLOSE, SIZE * CLOSE]);
  assert(readFileSync("seattle/tools/moon.py", "utf8").includes(`\nCLOSE = ${CLOSE} `));
  // The small one, should it come late, does not take its place.
  moon.show({}, CLOSE);
  const { value } = moon.uniforms.moonMap;
  moon.show({});
  assert(moon.uniforms.moonMap.value === value && moon.uniforms.moonFine.value === CLOSE);
});

await check("somebody looks through it", () => {
  moon.near = async () => {};
  const tube = new T.Group(), house = { model: { ready: true, parts: { tower: { telescope: tube } } }, raise() {} }, pose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, zoom: 1 };
  // As main.js does it.
  const api = {
    still() {}, lean() {}, invalidate() {}, changed() {}, forget() {}, spot() {},
    zoom: (v, pinch) => { const to = pose.glass ? pose.glass.draw(v, pinch) : zoomed(v); pose.zoom = to; },
    rotate(yaw, pitch) { if (pose.glass) [yaw, pitch] = pose.glass.turn(yaw, pitch); Object.assign(pose, { yaw, pitch }); },
  };
  const it = stargazing({ viewer: { software: false }, pose, api }, house);
  let now = 0;
  const run = (seconds) => { for (let t = 0; t < seconds; t += 1 / 30) when.step(1 / 30), daylight.step(1 / 30), it.step(1 / 30, (now += 1000 / 30)); };
  const key = (k) => it.key({ key: k, target: {}, preventDefault() {} }, true), offered = () => (nodes.aboard?.hidden === false ? nodes.aboard.children[0].textContent : "");
  // The first quarter of 24 May 1882.
  when.to(dayOf(1882 + 143.5 / 365) + 21 / 24);
  run(0.5);
  assert.equal(offered(), "", "Nobody is near");
  const [x, y] = outside(...place.at);
  Object.assign(pose, { x: x + 0.2, y, z: FLOOR + place.at[2], yaw: out });
  run(0.3);
  assert.equal(offered(), "Look through the telescope");
  const patience = daylight.patience;
  nodes.aboard.onclick();
  run(3);
  assert(it.aboard && main.classList.contains("aboard") && !nodes.eyepiece.hidden && nodes.cab?.hidden !== false, "The glass and no panel");
  assert.match(nodes.cabWord.textContent, /^Drag to turn/);
  assert.deepEqual([pose.x, pose.y, enlarged(pose)], [x, y, LEAST]);
  assert.deepEqual([pose.yaw, pose.pitch], [REST.yaw, REST.pitch], "It points at the bay until somebody turns it");
  assert.equal(offered(), "", "No button either");
  assert(daylight.patience < patience);
  // The keys of the walk turn it and go on to the page, the others stay here.
  assert.equal(key("w"), false);
  assert.equal(key("ArrowLeft"), false);
  assert.equal(key("1"), true);
  it.walk(1, 0, 0.1);
  assert(pose.pitch > REST.pitch && pose.pitch < REST.pitch + 0.01);
  api.rotate(out + 3, 3);
  assert.deepEqual([pose.yaw, pose.pitch], [out + SIDE, HIGH]);
  // The eyepiece goes from the least power to the most.
  key("x"), run(3);
  near(enlarged(pose), MOST, 1e-9, "Drawn out"), it.release();
  // A notch of the wheel, and a rest of the hand.
  const wheel = (way, n = 1) => { for (; n; n--) api.zoom(pose.zoom * exp(0.16 * way)); }, rest = () => { const until = performance.now() + 260; while (performance.now() < until); };
  const along = () => !!nodes.eyepiece.classList.contains("along");
  rest(), wheel(1, 3);
  near(enlarged(pose), MOST, 1e-9, "It has a stop"), rest();
  wheel(-1, 20);
  assert(enlarged(pose) === LEAST && !along(), "One long pull ends at the stop");
  rest(), wheel(1, 4), rest(), wheel(-9);
  assert(enlarged(pose) === LEAST && !along(), "Also in one leap");
  // The next takes the eye to the tube, and only the one after that into the room.
  rest(), wheel(-1, 20);
  assert(it.aboard && enlarged(pose) === 1 && along(), "Along the tube with the bare eye");
  api.rotate(out + 0.2, 0.1);
  near(tube.rotation.y, 0.2, 1e-9, "The tube turns with the eye"), near(tube.rotation.x, -0.1, 1e-9);
  assert.deepEqual(pose.glass.at, onTube(out + 0.2, 0.1, -BACK, ABOVE));
  assert(!pose.glass.near && !pose.glass.veil, "The bare eye sees the room as it is");
  rest(), wheel(1, 20);
  assert(it.aboard && enlarged(pose) === LEAST && !along(), "Through the glass again");
  assert.deepEqual(pose.glass.at, onTube(out + 0.2, 0.1, REACH));
  assert(pose.glass.near > toWall(out + 0.2, 0.1) - REACH && pose.glass.veil, "The view begins beyond the window, and the room comes over it");
  // Little by little, as a pad does it.
  rest(), wheel(-0.1, 6);
  assert(!along());
  wheel(-0.1, 3);
  assert(along());
  rest(), wheel(-1);
  assert(!it.aboard && !along() && pose.zoom === 1, "Back in the room");
  run(3), nodes.aboard.onclick(), run(1);
  // Two fingers tell the whole of their way each time.
  const pinch = (...all) => { const fingers = {}; for (const v of all) api.zoom(v, fingers); };
  pinch(0.99, 0.96, 0.93, 0.9);
  assert(it.aboard && !along());
  pinch(1.3, 1.6);
  near(enlarged(pose), 1.6 * LEAST, 1e-9);
  // However slow they are, one pull of theirs ends at the stop.
  const slow = {};
  api.zoom(1.2, slow), rest(), api.zoom(0.9, slow), rest(), api.zoom(0.5, slow);
  assert(enlarged(pose) === LEAST && !along());
  pinch(0.95, 0.86, 0.5);
  assert(it.aboard && along());
  pinch(1.05, 1.2, 1.9);
  assert(!along() && enlarged(pose) === LEAST);
  // The same by keys. A click says how it goes.
  key("v");
  assert(along());
  key("v");
  assert(!along());
  run(8);
  assert.equal(nodes.cabWord.hidden, true);
  assert.equal(it.spot(), null);
  assert.equal(nodes.cabWord.hidden, false);
  rest(), api.zoom(1.5);
  const hour = when.at;
  key("."), run(3);
  near(when.at, hour + 1 / 24, 1e-3, "An hour later");
  key(","), run(3);
  // The moon stands before the window, and whoever points the glass at it has it in the round.
  const [mx, my, mz] = light.moonWay.value.toArray();
  api.rotate(atan2(-mz, mx), asin(my));
  assert(light.moonFace.value.x > 0.5, "The moon shows");
  const camera = new T.PerspectiveCamera(walkFov(16 / 9), 16 / 9, 0.075, 1800);
  camera.zoom = enlarged(pose);
  camera.rotation.set(pose.pitch, pose.yaw - PI / 2, 0, "YXZ");
  camera.updateProjectionMatrix(), camera.updateMatrixWorld();
  const seen = placed(camera, light.moonWay.value);
  assert(hypot(seen.across, seen.up) < 0.01 && seen.high > 0.3 && seen.high < 0.8 && filled(seen) > 0.9, `The moon at ${JSON.stringify(seen)}`);
  const { yaw, pitch } = pose;
  assert.equal(key("e"), true);
  run(0.1);
  assert(!it.aboard && !pose.glass && pose.zoom === 1 && nodes.eyepiece.hidden && nodes.cabWord.hidden && !main.classList.contains("aboard"));
  near(tube.rotation.x, -pitch, 1e-9, "The tube stays as one has left it"), near(tube.rotation.y, yaw - out, 1e-9, "The tube stays");
  assert.equal(daylight.patience, patience);
  assert.equal(key("v"), false);
  // Quietly, when one is elsewhere already.
  run(3), nodes.aboard.onclick(), it.leave(true);
  assert(!pose.glass && !it.aboard);
  // The link, also from a year without the house.
  when.set(1878.33);
  assert(it.has("telescope") && !it.has("phonograph"));
  it.show();
  assert(it.aboard && when.now > 1882);
  near(pose.pitch, pitch, 1e-9, "It points where it was left");
  it.leave();
});
finish("The telescope");

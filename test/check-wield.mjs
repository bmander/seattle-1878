// The shovel and the oil can in the hand, as they are used by the machines, and the water in a boiler.
import assert from "node:assert/strict";
import * as T from "three";
import { MEETS, THROWN, wielder } from "../src/machinery/wield.js";
import { waters } from "../src/machinery/placedVoice.js";
import { Boil } from "../src/machinery/voiceParts.js";
import { check, finish } from "./kit/check.mjs";

globalThis.window ??= globalThis;
globalThis.document ??= { documentElement: { dataset: {}, classList: { contains: () => false } }, body: { classList: { contains: () => false } }, querySelector: () => null };
const EYE = new T.Vector3(10, 5, -20), HEAP = new T.Vector3(10.9, 4.1, -20.6), FIRE = new T.Vector3(11.5, 4.2, -19.8);
// Somebody at a place in the town, who looks east, with a cursor in the middle of the picture.
function person(still = false) {
  const heard = {}, canvas = { addEventListener: (type, act) => (heard[type] ??= []).push(act), getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) };
  const camera = new T.PerspectiveCamera(60, 4 / 3, 0.05, 100), scene = new T.Scene(), metal = new T.MeshBasicMaterial();
  camera.updateProjectionMatrix();
  const hand = wielder({ viewer: { camera, scene }, canvas, material: () => metal, still: () => still });
  const point = (x, y) => heard.pointermove.forEach((act) => act({ clientX: x, clientY: y }));
  const go = (seconds, pitch = 0, yaw = 0, each) => { for (let t = 0; t < seconds - 1e-9; t += 1 / 60) { hand.step(1 / 60, EYE, yaw, pitch); each?.(t); } };
  point(400, 300);
  hand.step(0, EYE, 0, 0);
  return { hand, point, go, scene };
}
const heap = () => HEAP, fire = () => FIRE, off = (hand, at) => hand.tip.distanceTo(at);

await check("the shovel goes into the coal, comes up full and lies under the cursor", () => {
  const { hand, point, go } = person();
  assert.equal(hand.shown, null);
  hand.take("coal", heap);
  let least = 9;
  go(0.42, 0, 0, () => { least = Math.min(least, off(hand, HEAP)); });
  assert(least < 0.12, `the blade came as near as ${least.toFixed(2)} m to the heap`);
  go(1.2);
  assert(hand.shown === "coal" && hand.full, "full");
  const ahead = hand.tip.clone().sub(EYE);
  assert(ahead.x > 0.5 && Math.hypot(ahead.y, ahead.z) < 0.03, `the tip is in the middle: ${ahead.toArray().map((x) => x.toFixed(2))}`);
  point(600, 400);
  go(0.8);
  const moved = hand.tip.clone().sub(EYE), wide = Math.tan(Math.PI / 6);
  assert(Math.abs(moved.z / moved.x - 0.5 * wide * (4 / 3)) < 0.03 && Math.abs(-moved.y / moved.x - wide / 3) < 0.03, "and went where the cursor went");
});
await check("a throw empties it at the fire, and it goes home by itself", () => {
  const { hand, go } = person();
  hand.take("coal", heap);
  go(1.2);
  hand.give(fire);
  let least = 9;
  go(THROWN - 0.03, 0, 0, () => { least = Math.min(least, off(hand, FIRE)); });
  assert(hand.full && least < 0.35, `full till it is there, ${least.toFixed(2)} m from the fire`);
  go(0.1);
  assert(!hand.full && hand.shown, "then empty, and still in the hand");
  go(9);
  assert.equal(hand.shown, null);
  assert.equal(hand.step(1 / 60, EYE, 0, 0), false, "nothing is left to see");
});
await check("back goes the coal, however often one asks", () => {
  const { hand, go } = person();
  hand.take("coal", heap);
  go(1.2);
  go(1.4, 0, 0, () => hand.back());
  assert.equal(hand.shown, null, "a pull at a lever asks at every step");
});
await check("a shovelful at a word throws once, whether the shovel is in the hand or not", () => {
  const { hand, go } = person(), wait = hand.stoke(heap, fire);
  assert(wait > THROWN + MEETS);
  go(wait - 0.05);
  assert(hand.full);
  go(0.12);
  assert(!hand.full);
  hand.take("coal", heap);
  go(1.2);
  assert.equal(hand.stoke(heap, fire), THROWN);
  go(9);
  assert.equal(hand.shown, null);
});
await check("the can pours at each cup, and goes home after the last", () => {
  const { hand, go } = person(), cup = new T.Vector3(10.7, 4.4, -20.2);
  hand.take("oil", heap);
  go(0.6);
  assert.equal(hand.shown, "oil");
  hand.give(() => cup);
  go(0.6);
  assert(off(hand, cup) < 0.12, `the spout is ${off(hand, cup).toFixed(2)} m from the cup`);
  go(1);
  assert.equal(hand.shown, "oil");
  hand.give(() => cup, true);
  go(2);
  assert.equal(hand.shown, null);
});
await check("without motion the tools work all the same", () => {
  const { hand, go } = person(true);
  hand.take("coal", heap);
  go(0.05);
  assert(hand.full);
  hand.give(fire);
  go(0.05);
  assert(!hand.full);
});
await check("a boiler sings before it boils, and is still without a fire", () => {
  const at = (t, glow = 0.8, drawn = 0) => waters({}, t, glow, drawn);
  assert.deepEqual(at(20), { sing: 0, boil: 0 });
  assert(at(88).sing > 0.9 && at(88).boil < 0.05 && at(150).sing === 0);
  assert(at(150, 0.8, 1).boil > 2 * at(150).boil && at(150).boil > 0.2, "it swells as steam is drawn");
  assert.deepEqual(at(150, 0, 1), { sing: 0, boil: 0 });
  assert.deepEqual(waters({}, undefined, undefined, undefined), { sing: 0, boil: 0 });
});
await check("the rumble is heard, is no hiss, and ends in nothing", () => {
  const rate = 24000, boil = new Boil(rate, 7), loud = (sing, boils) => {
    const out = new Float32Array(rate * 3);
    for (let i = 0; i + 128 <= out.length; i += 128) boil.add(out.subarray(i, i + 128), 128, sing, boils);
    let all = 0, high = 0;
    for (let i = 1; i < out.length; i++) { all += out[i] ** 2; high += (out[i] - out[i - 1]) ** 2; }
    return [Math.sqrt(all / out.length), Math.sqrt(high / all) * rate / (2 * Math.PI)]; // and the middle of its notes, in Hz
  };
  const [sings, note] = loud(1, 0), [rolls, deep] = loud(0, 1);
  assert(sings > 0.05 && rolls > 0.05 && sings < 0.4 && rolls < 0.4, `${sings} and ${rolls}`);
  assert(note < 700 && deep < 0.8 * note, `it sings at ${note.toFixed(0)} Hz and boils at ${deep.toFixed(0)}`);
  assert.equal(loud(0, 0)[0], 0);
});
finish("The shovel, the can and the kettle");

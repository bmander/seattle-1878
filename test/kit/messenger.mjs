// The page around the messenger and the bicycle, without a screen, and somebody who walks there.
import * as T from "three";

// Every part of the page that somebody has asked for, by its id, and who listens to the window.
export const nodes = {}, page = {};
export const make = () => {
  const q = { hidden: true, textContent: "", style: {}, children: [], dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, append(...c) { q.children.push(...c); }, replaceChildren(...c) { q.children = c; }, setAttribute() {}, setPointerCapture() {}, blur() {}, click() {}, closest: () => null };
  return q;
};
const main = make();
Object.assign(globalThis, { innerWidth: 1000, innerHeight: 1000, addEventListener(type, f) { (page[type] ??= []).push(f); } });
Object.assign(document, { getElementById: (id) => (nodes[id] ??= make()), querySelector: (s) => (s === "main" ? main : null) });
for (const id of ["errand", "barGrip"]) nodes[id] = Object.assign(make(), { children: [make(), make(), make()] });

// The place itself with what one does there: run() lets the seconds pass, offered() is the text of
// the button, press() pushes it, and key() is one of the keyboard. From here on the page makes
// parts and no canvas, so the town has to be there before.
export async function visit({ pose, world, stock, canvas = { style: {}, addEventListener() {} } }) {
  document.createElement = make;
  globalThis.HTMLElement = class {};
  const { messenger } = await import("../../src/telegraph/messenger.js"), viewer = { scene: new T.Scene(), terrain: {} };
  const place = messenger({ viewer, canvas, terrain: () => world, pose, reducedMotion: { matches: false }, stock, api: { invalidate() {}, changed() {}, still() {}, fly() {}, zoom() {}, spot() {}, rotate(yaw, pitch) { Object.assign(pose, { yaw, pitch }); } } });
  let now = 0;
  const run = (seconds = 1, dt = 1 / 30) => { for (let t = 0; t < seconds; t += dt) place.step(dt, (now += dt * 1000)); };
  return {
    place, viewer, run,
    offered: () => (nodes.aboard?.hidden === false ? nodes.aboard.children[0].textContent : ""),
    press() { nodes.aboard.onclick(); run(); },
    key: (k, down = true) => place.key({ key: k, target: {}, preventDefault() {} }, down),
  };
}

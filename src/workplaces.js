// Everything that one can work at or ride, and what moves by itself beside it. main.js asks
// here, and a new place needs one line in this list and an open() where it is made.
//
// A place has step(dt, now), called every frame, which tells whether the picture has changed.
// All else is up to it: aboard while its controls are within reach or it carries somebody,
// key(event, down) and pick(hit), which tell whether they have dealt with it, release() when the
// page loses the keyboard, leave(quiet), stands(year), redate(year), extend(terrain), within,
// lively, and has(id) with show(id) for the links. What carries one can have walk(f, r, dt), for
// steps forward and to the right in it.
import { missed } from "./spare.js";

const order = [
  { name: "lakeline" }, // before the railway, since its keys come first on foot
  { name: "railway", ride: true },
  { name: "rails", ride: true },
  { name: "tramway", ride: true },
  { name: "sawmill" },
  { name: "house", rests: true },
  { name: "wagon", ride: true, rests: true },
  { name: "piledriver", ride: true, rests: true },
  { name: "express", ride: true, rests: true },
  { name: "powerhouse", title: "The Power House" },
  { name: "lightworks", title: "The Electric Light Station" },
  { name: "firstmill", title: "Yesler’s First Mill" },
  { name: "exchange", title: "The Telephone Exchange" },
  { name: "telegraph", ride: true, rests: true },
  { name: "hotel", title: "The Hotel Denny", rests: true },
  { name: "telescope", ride: true, title: "The Stetson and Post Block", rests: true },
  { name: "phonograph", title: "The Stetson and Post Block" },
  { name: "studio", title: "Sammis’s Gallery", rests: true },
  { name: "courthouse", title: "The County Court House", rests: true },
  { name: "centralschool", title: "The Central School", rests: true },
];
// ride: one climbs up and goes along with it, and it moves the eye. The others see by themselves
// how near one is. rests: it stands still under the map and the list of spots, where the others
// go on without any time. title: the headline within.

const open = {}; // by name, as they are made. Some come only with the later town, or never
let all = [];
const coming = new Set();
function fetched(place) {
  return place.under ??= place.load().then((code) => {
    coming.delete(place);
    for (const [name, made] of Object.entries(place.make(code))) workplaces.open(name, made);
    workplaces.opened?.();
  }, missed(`The ${place.name}`, () => (place.under = null)));
}
export const workplaces = {
  names: order.map(({ name }) => name),
  open(name, place) {
    open[name] = place;
    all = order.filter((q) => open[q.name]).map((q) => ({ ...q, place: open[q.name] }));
    return place;
  },
  get: (name) => open[name],
  // A place that is fetched when somebody needs it. It has a name for the console, needed(),
  // load(), which fetches its code, and make(code), which gives what it opens, by name. It can
  // have has(id) for the links, and meanwhile(), called every frame until it is there,
  // which tells whether the picture has changed.
  expect(place) { coming.add(place); },
  // Fetches what is needed from here, and what a link names. They are open once this is done.
  due: (id) => Promise.all([...coming].filter((place) => place.needed() || id && place.has?.(id)).map(fetched)),
  opened: null, // called when such a place has opened
  // What one rides, if anything, and whether any controls are within reach.
  get vehicle() { return all.find(({ ride, place }) => ride && place.aboard)?.place ?? null; },
  get riding() { return !!this.vehicle; },
  get busy() { return all.some(({ place }) => place.aboard); },
  get lively() { return this.riding || all.some(({ place }) => place.lively); },
  get title() { return all.find(({ title, place }) => title && place.within)?.title; },
  // Every one of them has its step, whatever the others answer.
  step(dt, now) {
    let moved = false;
    for (const place of coming) {
      if (place.meanwhile?.() === true) moved = true;
      if (!place.under && place.needed()) fetched(place);
    }
    for (const { place } of all) if (place.step(dt, now)) moved = true;
    return moved;
  },
  hold(now) {
    for (const { place, rests } of all) if (!rests) place.step(0, now);
  },
  // The first that answers has it. Keys belong to the controls within reach first, and only then
  // to the house, whose hammer needs no place, and to the walk.
  press(e) {
    const held = all.filter(({ place }) => place.aboard);
    return [...held, ...all.filter((q) => !held.includes(q))].some(({ place }) => place.key?.(e, true));
  },
  pick: (hit) => all.some(({ place }) => place.pick?.(hit)),
  // A key let go counts for all of them.
  lift(e) {
    for (const { place } of all) place.key?.(e, false);
  },
  release() {
    for (const { place } of all) place.release?.();
  },
  // Quietly off whatever one rides, since one is somewhere else already.
  leave() {
    for (const { ride, place } of all) if (ride) place.leave?.(true);
  },
  // Whoever works in a house lets go before it is gone.
  close(year) {
    for (const { place } of all) if (place.stands && !place.stands(year)) place.leave?.();
  },
  redate(year) {
    for (const { place } of all) place.redate?.(year);
  },
  extend: (terrain) => all.reduce((ground, { place }) => place.extend?.(ground) ?? ground, terrain),
  // Those with a place of this name, for a link.
  having: (id) => all.map(({ place }) => place).filter((place) => place.has?.(id)),
};

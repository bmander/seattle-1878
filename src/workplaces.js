// Everything that one can work at or ride, and what moves by itself beside it. main.js asks
// here, and a new place needs one line in this list and an open() where it is made.
//
// A place has step(dt, now), called every frame, which tells whether the picture has changed.
// All else is up to it: aboard while somebody is at its controls, key(event, down) and
// pick(hit), which tell whether they have dealt with it, release() when the page loses the
// keyboard, leave(quiet), stands(year), redate(year), extend(terrain), within, lively, and
// has(id) with show(id) for the links.
const order = [
  { name: "railway", ride: true },
  { name: "tramway", ride: true },
  { name: "sawmill" },
  { name: "house", rests: true },
  { name: "wagon", ride: true, rests: true },
  { name: "powerhouse", title: "The Power House" },
  { name: "exchange", title: "The Telephone Exchange" },
  { name: "hotel", title: "The Hotel Denny", rests: true },
];
// ride: one goes along with it, and it moves the eye. rests: it stands still under the map and
// the list of spots, where the others go on without any time. title: the headline within.

const open = {}; // by name, as they are made. Some come only with the later town, or never
let all = [];
export const workplaces = {
  names: order.map(({ name }) => name),
  open(name, place) {
    open[name] = place;
    all = order.filter((q) => open[q.name]).map((q) => ({ ...q, place: open[q.name] }));
    return place;
  },
  get: (name) => open[name],
  // Whether one rides something, and whether one is at any controls at all.
  get riding() { return all.some(({ ride, place }) => ride && place.aboard); },
  get busy() { return all.some(({ place }) => place.aboard); },
  get lively() { return this.riding || all.some(({ place }) => place.lively); },
  get title() { return all.find(({ title, place }) => title && place.within)?.title; },
  // Every one of them has its step, whatever the others answer.
  step(dt, now) {
    let moved = false;
    for (const { place } of all) if (place.step(dt, now)) moved = true;
    return moved;
  },
  hold(now) {
    for (const { place, rests } of all) if (!rests) place.step(0, now);
  },
  // The first that answers has it. Keys belong to whoever is at some controls, and only then
  // to the house, whose hammer needs no place.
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
  // Quietly, since one is somewhere else already.
  leave() {
    for (const { place } of all) place.leave?.(true);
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

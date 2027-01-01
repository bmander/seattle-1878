// Buildings that deserve a model of their own. See the head of ../build.js for the kit.
//
// A file in this folder calls register(name, build) for each of its models. build.mjs
// takes in every file of the folder, there is no list to keep. A record asks for a model
// with "model": name. In the walk each file is a piece of its own, which comes with the first
// order for one of its houses, see fetched() below. So houses that stand together belong in one
// file, and what several files share in one that registers nothing. Give the name as plain text
// in the call, for the build reads it there.
//
//     import { register } from "./index.js";
//     register("pioneer-building", (kit, record, plan) => {
//       const brick = kit.facade({ on: "brick", paint: "brick", trim: "sandstone", … });
//       kit.block({ size: [34, 32], high: 22, facade: brick, roof: "flat", parapet: 1 });
//       kit.fine(() => { … what is only seen from near … });
//     });
//
// The frame is that of the record: u along the front, v into the building, z up from the
// ground floor, all from the middle of the main block. plan.q.w and plan.q.d are the size
// of the record, plan.shop, plan.party … what else it says. Everything is in metres.
// Build with the sizes of the record where one can, so that the footprint, which decides
// where one can walk, is that of the model.
//
// pioneer-building.js and queen-anne-school.js are worked examples, one of masonry and
// one of wood. Say at the head of a file what is measured and what is a guess.
//
// kit.solid(u0, v0, u1, v1) closes a place outside the footprint to the walker, as under
// a porch. veranda(), turret() and stack() do it by themselves. kit.ground(u, v) tells how
// far the ground lies below the floor; walls that start at 0 reach down to it.
//
// Budget: up to 6,000 triangles for the shell and 40,000 for the detail inside kit.fine.
// Look at it alone at later.html?model=pioneer-building&view=front (or corner, back,
// left, right, above, street, far; or &az=30&el=10&dist=60, degrees from the front and
// above the ground). The page takes the record from data/later/samples/gallery.json or from
// data/later/records, or stands the model on flat ground with ?size=30,20.
export function register(name, build) {
  const all = (register.all ??= new Map());
  // The page goes on with the first one. check-later.mjs refuses it.
  if (all.has(name)) return void ((register.twice ??= []).push(name), console.warn("Two landmarks are called " + name));
  all.set(name, build);
}
export const landmark = (name) => register.all?.get(name);
export const landmarksTwice = () => register.twice ?? [];
export const landmarkNames = () => [...(register.all?.keys() ?? [])];

// Where the files are pieces of their own, build.mjs adds a line with apart() for each to this file:
// the names of its models, and how to fetch it. Elsewhere it imports them all, and nothing is apart.
export function apart(names, load) {
  for (const name of names) (apart.all ??= new Map()).set(name, load);
}
// Fetches the models of these names, and those only. Gives the names of the ones that did not come, or
// not within so many milliseconds: other work of the crew waits behind this. A late one still comes,
// and is there when it is asked for again.
export async function fetched(names = [], patience = 30000) {
  const wanted = names.filter((name) => !landmark(name) && apart.all?.has(name)), loads = new Set(wanted.map((name) => apart.all.get(name)));
  let timer;
  await Promise.race([
    Promise.all([...loads].map((load) => load().catch((error) => console.warn("A model did not come:", error.message)))),
    new Promise((done) => (timer = setTimeout(done, patience))),
  ]);
  clearTimeout(timer);
  return new Set(wanted.filter((name) => !landmark(name)));
}

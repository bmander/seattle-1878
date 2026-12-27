// What the crew can do, by the name of the file. An order names the file and the function in it:
// "earth.square" is square() in earth.js. A file comes when its first order does, into the
// worker or, where there is none, onto the page.
//
// A job is a function (data, shared), or a generator that yields every few milliseconds, so that
// the page can do it in slices too. One that waits for a file is async, and may return such a
// generator. It knows no DOM and no WebGL. shared.get(name)
// is what the page gave to crew.share(). Whatever typed arrays a job returns are handed over and not copied.
// So it returns new ones, and none that it or another job looks at again.
export const jobs = {
  fleet: () => import("./fleet.js"),
  later: () => import("./later.js"),
  probe: () => import("./probe.js"),
  town: () => import("./town.js"),
};

// The function for an order.
export async function find(name, list = jobs) {
  const [file, job] = name.split("."), made = Object.hasOwn(list, file) ? await list[file]() : null;
  if (typeof made?.[job] !== "function") throw Error("The crew has no job " + name);
  return made[job];
}

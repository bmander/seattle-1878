// Arrays that the graphics card needs but nobody else. The page makes such a list, hands it to
// the card and lets it go. A card that has lost all it knew asks again, and gets it anew.

// make() gives the list as it should be now, always of the same kind and length. `keeper` is an
// attribute of three.js, or the buffer that several attributes share. It has its first list, or an
// empty one for none yet.
export function passing(keeper, make) {
  const kind = keeper.array.constructor;
  let list = keeper.array.length ? keeper.array : null;
  Object.defineProperty(keeper, "array", { configurable: true, enumerable: true, get: () => (list ??= make()), set: (next) => (list = next) });
  keeper.onUpload(() => (list = null));
  // What the page holds now, without making it, and what kind of list it is.
  Object.defineProperties(keeper, { held: { get: () => list }, kind: { value: kind } });
  return keeper;
}

// For an attribute that nobody can make again by itself. The page lets its list go as well. After
// a loss of the card whoever has made it has to make all of it anew, as ground.js does.
export function spent(attribute) {
  const kind = attribute.array.constructor;
  attribute.onUpload(() => (attribute.array = new kind(0)));
  return attribute;
}

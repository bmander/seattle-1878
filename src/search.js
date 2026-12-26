// How a name is found, for the map and for the page of all photographs.
export const plain = (text) => text.toLowerCase().replaceAll("&", "and").replaceAll("’", "'");
export const keyOf = ({ id, name, named = true }) => ({ id, name, plain: plain(name), code: plain(id), named });
// The buildings that a text fits. Names that begin with it come first, then those that more
// photographs show, by seen(id).
export const ranked = (keys, q, seen) => keys.filter((r) => (r.named && r.plain.includes(q)) || r.code === q)
  .map((r) => ({ ...r, first: r.plain.startsWith(q), seen: seen(r.id) }))
  .sort((a, b) => b.first - a.first || b.seen - a.seen || a.name.localeCompare(b.name));

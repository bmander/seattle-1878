// The room that the parts of a square take up, in the axes of the scene, as [least x, y, z, most
// x, y, z]. No drawing here, so that the crew can do it.
const { max, min } = Math;

// lists: the corners as `spot`, or the two ends of timbers as `from` and `to` with their `size`,
// or the foot and the height of plants as `root`. All are in the axes of the map.
export function room({ spot, from, to, size, root }) {
  const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  const take = (x, y, z) => {
    box[0] = min(box[0], x), box[1] = min(box[1], z), box[2] = min(box[2], -y);
    box[3] = max(box[3], x), box[4] = max(box[4], z), box[5] = max(box[5], -y);
  };
  if (root) {
    for (let i = 0; i < root.length; i += 4) {
      const x = root[i], y = root[i + 1], z = root[i + 2], h = root[i + 3];
      take(x - h, y + h, z), take(x + h, y - h, z + h);
    }
    return box;
  }
  for (const list of from ? [from, to] : [spot]) for (let i = 0; i < list.length; i += 3) take(list[i], list[i + 1], list[i + 2]);
  if (size) {
    let wide = 0.12;
    for (const v of size) wide = max(wide, v);
    for (let k = 0; k < 3; k++) box[k] -= wide, box[k + 3] += wide;
  }
  return box;
}
// What steps() in mesh.js gives, with the room of each part as its `box`.
export function rooms(made) {
  const timber = (part) => part.count && (part.box = room({ from: part.lists[0], to: part.lists[1], size: part.lists[2] }));
  for (const kind of [made.beams, made.posts]) timber(kind.near), timber(kind.mid);
  if (made.faces.count) made.faces.box = room({ spot: made.faces.lists[0] });
  if (made.wires.count) made.wires.box = room({ spot: made.wires.lists[0] });
  if (made.leaves.count) made.leaves.box = room({ root: made.leaves.lists[0] });
  return made;
}

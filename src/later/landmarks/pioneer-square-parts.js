// Small parts that the models of pioneer-square-*.js share.
import { rear } from "./street-front.js";

export const BRICK = "brick/brick", DARK = "brick/darkbrick", SAND = "plain/sandstone", ROCK = "rustic/sandstone";
// A bare wall to a neighbor.
export const side = (kit, a, b, high, paint = "brick") => kit.wall(a, b, high, kit.facade({ on: "brick", paint, foot: "stone" }), { relief: false });
// Steps up to a door, where the ground lies lower than the floor.
export const steps = (kit, f, x, wide) => {
  const q = f.at(x, 0.05), r = f.at(x, 1.05), low = Math.max(0, -kit.ground(...f.at(x, 1)));
  if (low > 0.25) kit.steps(q, [r[0] - q[0], r[1] - q[1]], { wide, top: 0, skin: "sandstone", solid: true });
};
// A square post with a cap on the parapet.
export const pier = (kit, f, x, z0, z1, w, skin, cap) => {
  const [u, v] = f.at(x, 0.1 - w / 2), turn = (Math.atan2(f.b[1] - f.a[1], f.b[0] - f.a[0]) * 180) / Math.PI;
  kit.at({ at: [u, v], z: 0, turn }, () => {
    kit.box([-w / 2, -w / 2, z0], [w / 2, w / 2, z1], skin);
    kit.fine(() => kit.box([-w / 2 - 0.1, -w / 2 - 0.1, z1 - 0.3], [w / 2 + 0.1, w / 2 + 0.1, z1], cap));
  });
};
// The two sides and the back of a building in a row. The ring begins with the front.
export const shell = (kit, ring, high, paint) => {
  const [, b, c, d] = ring, a = ring[0];
  side(kit, b, c, high, paint);
  side(kit, d, a, high, paint);
  rear(kit, c, d, high - 0.4, { paint, storeys: 3, first: 4.9, cap: 0 });
};

// The angle of a wall in the frame of the record, in degrees.
export const angle = (a, b) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
// One floor of a front with openings at any place: [the middle, a cell].
export function strip(f, y0, y1, list) {
  let x = 0;
  for (const [at, c] of list) {
    const l = at - c.w / 2 - 0.07;
    f.rect(x, l, y0, y1, f.wallSkin);
    f.cell(l, (x = l + c.w + 0.14), y0, y1, c);
  }
  f.rect(x, f.l, y0, y1, f.wallSkin);
}

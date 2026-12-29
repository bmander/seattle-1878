// cps-pool: the open water between the wharf at King Street and the City Dock, from BW, spring of 1888.
//
// Logs that lie there as a boom, the bents that carry the outer track along its edge, and heaps of
// pale gravel below them. Every log and pile is measured in BW on the plane of the water, so its place
// moves by a metre or two with the tide of that day.
import { register } from "./index.js";
import { wading } from "./ocean-dock-1882.js";

const LOGS = [
  [-618.1, -793.8, -605.0, -804.8, 0.42], [-617.1, -793.6, -602.8, -793.1, 0.42], [-604.9, -805.0, -601.5, -788.9, 0.62],
  [-619.7, -759.3, -612.5, -773.5, 0.4], [-612.5, -773.5, -602.8, -792.4, 0.4], [-611.2, -776.8, -602.3, -787.8, 0.5],
  [-611.5, -779.3, -606.8, -788.6, 0.32], [-619.8, -792.9, -617.8, -797.0, 0.3], [-604.5, -805.6, -603.1, -804.2, 0.25],
];
// Feet of the outer piles from the west to the east, and the top of each.
const PILES = [
  [-621.4, -757.3, -52.3], [-618.6, -756.0, -52.4], [-615.7, -758.6, -52.4], [-612.9, -763.3, -52.2], [-611.0, -768.5, -52.1], [-608.1, -770.5, -52.1],
  [-605.7, -780.3, -51.9], [-603.7, -784.0, -51.9], [-602.2, -786.9, -51.9], [-599.8, -788.0, -52], [-598.2, -792.7, -51.9], [-596.9, -795.2, -51.9], [-595.8, -799.7, -51.9],
];
const HEAPS = [[-613.2, -761.6, 2.9, -53.1], [-609.0, -765.6, 2.8, -52.9], [-604.9, -774.2, 2.7, -53.0], [-602.0, -781.4, 2.3, -53.4]];

// Heads of the posts of sawn timber along the edge of the wharf at King Street, 7.1 m apart.
const POSTS = [[-667.2, -796.0], [-662.7, -801.4], [-658.1, -806.8], [-653.5, -812.3], [-648.9, -817.9], [-644.5, -823.2]];

register("cps-pool", (kit, record) => {
  const at = (x, y) => [x - record.at[0], y - record.at[1]], up = (z) => z - kit.oz, water = up(-54.65);
  kit.afloat(() => {
    for (const [x0, y0, x1, y1, r] of LOGS) kit.beam([...at(x0, y0), water + 0.1], [...at(x1, y1), water + 0.12], r, r, "timber/canvas");
  });
  // A stick that leans on the bank with one end in the water.
  kit.beam([...at(-609.3, -762.5), up(-53)], [...at(-603.8, -784.0), water + 0.1], 0.3, 0.3, "timber/canvas");
  wading(kit, () => { for (const [x, y, r, top] of HEAPS) kit.lathe(at(x, y), [[r, water - 0.02], [r * 0.86, water + (up(top) - water) * 0.3], [r * 0.5, water + (up(top) - water) * 0.82], [r * 0.2, up(top)], [0, up(top)]], { sides: 9, skin: "plain/canvas" }); });
  kit.fine(() => wading(kit, () => {
    // The track runs north-east of the piles. Each bent is a pair of piles with a cap that sticks out.
    for (const [i, [x, y, top]] of PILES.entries()) {
      const p = PILES[Math.max(0, i - 1)], q = PILES[Math.min(PILES.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
      const inner = [x + n[0] * 2.1, y + n[1] * 2.1], out = [x - n[0] * 0.7, y - n[1] * 0.7], far = [x + n[0] * 3, y + n[1] * 3];
      for (const c of [[x, y], inner]) kit.cylinder(at(...c), water - 0.02, up(top) - 0.3, 0.2, 0.18, { sides: 7, skin: "timber/pile" });
      kit.beam([...at(...out), up(top) - 0.15], [...at(...far), up(top) - 0.15], 0.32, 0.32, "timber/canvas");
    }
    // The trestle of the wharf: posts, a cap on each, crossed braces between them and beams that run in.
    const low = up(-56.2), head = up(-52.1), e = [0.633, -0.773], n = [-0.773, -0.633];
    for (const [i, [x, y]] of POSTS.entries()) {
      const c = at(x, y), next = POSTS[i + 1] && at(...POSTS[i + 1]);
      kit.beam([...c, low], [...c, head], 0.38, 0.38, "timber/canvas");
      kit.beam([c[0] - n[0] * 0.8, c[1] - n[1] * 0.8, head + 0.1], [c[0] + n[0] * 2.4, c[1] + n[1] * 2.4, head + 0.1], 0.36, 0.36, "timber/weathered");
      kit.beam([...c, up(-54.4)], [c[0] + n[0] * 5, c[1] + n[1] * 5, up(-54.4)], 0.32, 0.32, "timber/canvas");
      if (next) for (const [z0, z1, k] of [[head, up(-54.7), 0.24], [up(-54.7), head, 0.3]]) kit.beam([c[0] + n[0] * k + e[0] * 0.2, c[1] + n[1] * k + e[1] * 0.2, z0], [next[0] + n[0] * k, next[1] + n[1] * k, z1], 0.1, 0.28, "timber/weathered");
    }
  }));
});

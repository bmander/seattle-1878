// Lake View Cemetery, the burying ground of the Masons on the hill north of City Park, from 1872.
//
// Photograph ww-swps/439 of September 8, 1899 shows its south side: open ground, one monument against the sky and
// a few firs. No plan of the graves was found, so how many there are, where they lie and how they look are guesses.
// They begin at the top of the hill, stand in family lots along the drives, and grow in number as the town did. The
// markers bear no names.
// The record's u axis runs along the south side and its v axis to the north.
import { register } from "./index.js";

const LOT = 9, ALL = 620;
const people = (t) => 0.05 + 0.95 * t ** 2.2; // the share of the graves at a share of the time

// Every grave as { u, v, year, kind }, the oldest first.
export function graves({ rand, life: [from, to], w, d }) {
  const lots = [];
  for (let u = -w / 2; u < w / 2; u += LOT) for (let v = -d / 2; v < d / 2; v += LOT) {
    // Drives, one lot wide, part the ground into blocks.
    const i = Math.round((u + w / 2) / LOT), j = Math.round((v + d / 2) / LOT);
    if (i % 7 && j % 6) lots.push({ u: u + rand(), v: v + rand(), far: Math.hypot(u / 1.2, v - 10) * (0.55 + 0.9 * rand()) });
  }
  lots.sort((a, b) => a.far - b.far);
  const out = [];
  for (let k = 0; out.length < ALL && k < lots.length; k++) {
    const n = 1 + Math.floor(4 * rand()), { u, v } = lots[k];
    for (let i = 0; i < n && out.length < ALL; i++) out.push({ u, v: v + (i - (n - 1) / 2) * 1.5, head: !i, late: rand() ** 2 * 0.3 });
  }
  out.forEach((g, i) => (g.share = i / out.length));
  return out.map((g) => {
    let t = 0;
    while (t < 1 && people(t) < g.share) t += 0.01;
    return { ...g, year: from + (to - from) * Math.min(0.99, t + g.late * (1 - t)) };
  });
}

register("lake-view-cemetery", (kit, record, plan) => {
  const list = graves({ rand: () => kit.rand(), life: [record.start, 1903.9], w: plan.q.w, d: plan.q.d });
  for (const { u, v, year, head } of list) {
    const luck = kit.rand(), tall = kit.between(0.6, 1.1), half = kit.between(0.24, 0.36), white = kit.chance(0.65), lean = kit.between(-0.03, 0.05);
    kit.during(year, 3000, () => {
      const z = kit.ground(u, v), skin = white ? "plain/white" : "plain/granite";
      if (head && luck < 0.16) {
        // A family monument: a shaft on a stepped foot.
        const high = 2 + 14 * luck;
        kit.box([u - 0.55, v - 0.55, z - 0.4], [u + 0.55, v + 0.55, z + 0.3], "plain/granite");
        kit.box([u - 0.38, v - 0.38, z + 0.3], [u + 0.38, v + 0.38, z + 1], skin);
        kit.lathe([u, v], [[0.32, z + 1], [0.2, z + high], [0, z + high + 0.3]], { sides: 4, skin });
      } else kit.fine(() => {
        const at = (y, up, x) => [u + x + lean * up, v + y, z + up], face = [[-half, -0.25], [half, -0.25], [half, tall * 0.8], [half * 0.6, tall * 0.96], [0, tall], [-half * 0.6, tall * 0.96], [-half, tall * 0.8]];
        kit.plane(face.map(([y, up]) => at(y, up, 0.05)), skin);
        kit.plane(face.map(([y, up]) => at(y, up, -0.05)).reverse(), skin);
        for (let i = 1; i < face.length; i++) {
          const [a, b] = face[i], [c, d] = face[(i + 1) % face.length];
          kit.quad(at(a, b, 0.05), at(a, b, -0.05), at(c, d, -0.05), at(c, d, 0.05), skin);
        }
      });
    });
  }
});

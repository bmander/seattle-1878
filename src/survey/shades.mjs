// The town for seattle/tools/sun.py, which throws its shadows for any sun: the triangles of all
// years in one file, and for every photograph which of them are not there on its day.
// shadesBake.mjs bundles this and runs it. As in sightings.mjs the trees are left out.
import { mkdirSync, writeFileSync } from "node:fs";
import { trenched } from "../clearing.js";
import { views } from "./controls.js";
import { centre } from "./photoGeometry.js";
import { town } from "./sightings.mjs";
import prints from "../../data/prints.json" with { type: "json" };

export async function shades(records, packedGround, folder) {
  mkdirSync(folder, { recursive: true });
  const world = await town(records, packedGround), numbers = new Map(), corners = [], owners = [], sheets = [];
  const write = (name, data) => writeFileSync(`${folder}/${name}`, new Uint8Array(data.buffer, data.byteOffset, data.byteLength));
  // The sheets of all days. The slopes of Beacon Hill have several.
  function take(sheet) {
    if (numbers.has(sheet)) return;
    const from = owners.length, { position: p } = sheet, soil = [];
    for (const [n, a, b] of sheet.runs) for (let i = 3 * a; i < 3 * b; i += 3) {
      const at = [0, 1, 2].map((k) => 3 * sheet.corners[i + k]);
      if (sheet.soil?.(at[0] / 3)) soil.push([owners.length, ...[0, 2, 1].map((k) => (k === 2 ? -1 : 1) * (p[at[0] + k] + p[at[1] + k] + p[at[2] + k]) / 3)]);
      // In the axes of the town: x, y and the height.
      for (const c of at) corners.push(p[c], -p[c + 2], p[c + 1]);
      owners.push(n);
    }
    numbers.set(sheet, sheets.push({ from, to: owners.length, soil }) - 1);
  }
  const photos = views.map((q) => ({ q, year: world.city.cameras[q.letter].best }));
  for (const { year } of photos) world.sheets(year).forEach(take);
  const all = [...new Set(owners)], list = [];
  for (const { q, year } of photos) {
    // The cuts of the streets matter near by only, and to ask for all of them takes long.
    const shown = world.sheets(year).map((s) => numbers.get(s)), out = [];
    for (const k of shown) for (const [i, x, y, z] of sheets[k].soil) if (Math.hypot(x - q.cam[0], y - q.cam[1]) < 250 && trenched(x, y, z, 5, year)) out.push(i);
    list.push({
      letter: q.letter, j: q.j, year, cam: q.cam, axes: q.axes, fov: q.fov, aspect: q.aspect, centre: centre(q), near: q.near ?? 0.15, print: prints[q.letter] ?? [0, 0, 1, 1],
      sheets: shown.map((k) => [sheets[k].from, sheets[k].to]), away: all.filter((n) => !world.stands(n, year)), trenched: out,
    });
  }
  write("corners.f32", new Float32Array(corners));
  write("owners.u32", new Uint32Array(owners));
  writeFileSync(folder + "/photographs.json", JSON.stringify({ photographs: list, names: Object.fromEntries(all.map((n) => [n, world.name(n)]).filter(([, id]) => id)) }));
  return owners.length;
}

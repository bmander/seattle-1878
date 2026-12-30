// Which photographs show a building: the drawing behind the list, and the list that build.mjs made.
import assert from "node:assert/strict";
import { evidence } from "../src/survey/buildings.js";
import { sightedBy } from "../src/survey/sightedBy.js";
import { views } from "../src/survey/controls.js";
import { loadSightings, sightingsOf } from "../src/survey/sightings.js";
import { clear, draw, sight } from "../src/survey/sightings.mjs";
import { gather, modelNames } from "../src/later/bundle.mjs";
import { alive, span } from "../src/time.js";
import { json } from "./kit/files.mjs";

{
  // A camera at the origin looks north at walls 10 m wide and high, each across the view.
  const wall = (n, away, from = -5, to = 5) => ({
    position: new Float32Array([from, -5, -away, to, -5, -away, to, 5, -away, from, 5, -away]),
    corners: new Uint32Array([0, 1, 2, 0, 2, 3]), runs: [[n, 0, 2, (from + to) / 2, 0, -away, 60]],
  });
  const photo = { letter: "?", cam: [0, 0, 0], axes: [[1, 0, 0], [0, 0, 1], [0, 1, 0]], fov: 90, aspect: 1, when: { best: 1880 } };
  const world = { name: (n) => n ? "H" + n : null, stands: (n, year) => n !== 9 || year > 1885, inside: () => false };
  const look = (...walls) => sight(photo, world, draw(photo, world, walls));
  const [pixels, whole, box] = look(wall(1, 20)).H1;
  assert(pixels === whole && Math.abs(pixels - 300 ** 2) < 1500, "A wall fills a quarter of the width at 20 m");
  assert.deepEqual(box.map((v) => Math.round(v * 40) / 40), [0.375, 0.375, 0.625, 0.625]);
  // Whatever comes first, the nearer one hides the farther.
  for (const order of [[wall(2, 10, -5, 0), wall(1, 20)], [wall(1, 20), wall(2, 10, -5, 0)]]) {
    const { H1 } = look(...order);
    assert(Math.abs(H1[0] / H1[1] - 0.5) < 0.01 && H1[2][0] > 0.49, "Half of it is hidden");
  }
  assert(!look(wall(0, 10), wall(1, 20)).H1, "Ground hides a building and is none");
  assert(look(wall(9, 10), wall(1, 20)).H1 && !look(wall(9, 10)).H9, "What does not stand yet hides nothing");
  assert.deepEqual(look(wall(1, -20)), {}, "Nothing behind the camera shows");
  // A wall that runs past the camera is cut off before the lens.
  const beside = { position: new Float32Array([5, -5, 50, 5, -5, -50, 5, 5, -50, 5, 5, 50]), corners: new Uint32Array([0, 1, 2, 0, 2, 3]), runs: [[1, 0, 2, 5, 0, 0, 60]] };
  const [, , [l, , r]] = look(beside).H1;
  assert(l > 0.54 && l < 0.56 && r === 1);
  assert(clear(photo, [9000, 9000, [0.4, 0.4, 0.5, 0.5]]) && !clear(photo, [100, 100, [0.4, 0.4, 0.5, 0.5]]) && !clear(photo, [500, 90000, [0.4, 0.4, 0.5, 0.5]]));
  assert(!clear(photo, [900, 900, [0.97, 0.4, 1, 0.5]]) && clear(photo, [9000, 9000, [0.8, 0.4, 1, 0.5]]), "A strip at the edge is not sure");
}
{
  const city = json("public/coast/index.gz"), found = json("dist/survey/sightings.gz");
  loadSightings(found);
  const lives = new Map([...city.inventory, ...city.place.millPhases.early].filter((s) => s.parts).map((s) => [s.id, s.life]));
  const later = gather("data/later/records/", modelNames()).records;
  for (const r of later) lives.set(r.id, r);
  assert.deepEqual(found.photos, views.map((q) => q.letter));
  let links = 0;
  for (const id of Object.keys(found.sites)) {
    assert(lives.has(id), id + " is no building");
    const list = sightingsOf(id);
    links += list.length;
    assert.equal(new Set(list.map((v) => v.i)).size, list.length, id + " is listed twice in one photograph");
    for (const { photo, box: [l, t, r, b] } of list) {
      assert(l >= 0 && t >= 0 && r <= 1 && b <= 1 && l < r && t < b, `${id} in ${photo.letter}`);
      const life = lives.get(id), day = city.cameras[photo.letter].best;
      if (life) assert(alive(life, day), `${id} did not stand when ${photo.letter} was taken`);
    }
  }
  // The list knows most of what people found in the photographs by eye.
  let known = 0, hits = 0;
  for (const site of city.inventory.filter((s) => s.parts)) {
    const letters = new Set(sightingsOf(site.id).map((v) => v.photo.letter)), { points, references } = evidence(site);
    for (const q of new Set([...points.flatMap((p) => p.views), ...references].map((v) => v.photo))) known++, hits += letters.has(q.letter);
  }
  assert(hits > 0.75 * known, `Only ${hits} of ${known} known views are found`);
  // The Central School of 1883 was measured in the first six. BY was taken from its tower.
  const school = sightingsOf("LH0007"), letters = school.map((v) => v.photo.letter);
  for (const letter of ["U", "CC", "CE", "CF", "CL", "CM"]) assert(letters.includes(letter), "LH0007 is missing in " + letter);
  assert(school.at(-1).photo.letter === "BY" && school.at(-1).on);

  // Under a building stand all photographs that face it, each once, by its own years first.
  for (const q of views) q.when = city.cameras[q.letter];
  const everywhere = () => ({ lines: [], box: [0.4, 0.4, 0.5, 0.5] }), nowhere = () => null;
  const record = later.find((r) => r.id === "LH0007"), place = { id: "LH0007", controls: [], views: [], later: record };
  const all = sightedBy(place, views, everywhere), day = (v) => v.photo.when.best;
  assert.equal(new Set(Object.values(all).flat().map((v) => v.i)).size, views.length);
  assert.equal(Object.values(all).flat().length, views.length);
  assert.deepEqual(all.clear.map((v) => v.i), school.map((v) => v.i), "The best view first, and last the one from its tower");
  assert(all.hidden.length && all.hidden.every((v) => alive(record, day(v))));
  assert(all.before.length && all.before.every((v) => day(v) < span(record)[0]));
  assert(all.after.every((v) => day(v) >= span(record)[1]));
  // What does not face it is only listed where it is known to show it.
  const few = sightedBy(place, views, nowhere);
  assert(few.clear.length === school.length && !few.hidden.length && !few.before.length && !few.after.length);
  // Whoever found a building in a photograph is believed, but only for the years in which it stood.
  let others = 0;
  for (const site of city.inventory.filter((s) => s.parts)) {
    const { points, references } = evidence(site), groups = sightedBy(site, views, nowhere);
    const [clear, before, after] = ["clear", "before", "after"].map((name) => new Set(groups[name].map((v) => v.i)));
    for (const { i, photo } of [...points.flatMap((p) => p.views), ...references]) {
      const day = photo.when.best, stood = !site.life || alive(site.life, day);
      assert((stood ? clear : day < span(site.life)[0] ? before : after).has(i), `${site.id} in ${photo.letter}`);
      if (!stood) others++;
    }
    assert(!site.life || [...groups.clear, ...groups.hidden].every((v) => alive(site.life, day(v))), site.id);
  }
  assert(others > 0, "Some photographs are listed for buildings of other years");
  console.log(`Verified ${links} views of ${Object.keys(found.sites).length} buildings, and ${hits} of ${known} that were known.`);
}

import { brickMaterial, filmMaterial, glazing, sashes, walls } from "./powerWalls.js";
import { carPit, decks, frame, frameIron, oilRoom, paving, plates } from "./powerDecks.js";
import { flashings, lanterns, roofing, topLights, trussIron, trussWork } from "./powerRoof.js";
import { rooms } from "./powerRooms.js";
import { carDoors, fireDoors, standing } from "./powerDoors.js";
import { ladder, overShaft, stairs } from "./powerStairs.js";
import { clocks, notices } from "./powerNotices.js";
import { trim, webMesh } from "./powerTrim.js";
// The power house and car house from the inside: walls, floors, roof, rooms, doors, stairs,
// and the small things on the walls. The outside is later/landmarks/consolidated-power.js,
// the numbers are in powerPlan.js. The Sanborn sheet of 1893 gives the plan. How it looked
// within is ours, after the common way to build of those years.
export function buildHouse(kit) {
  const { add, group, uniforms } = kit, film = filmMaterial(uniforms), fine = [];
  const masonry = walls();
  paving(masonry);
  group.add(masonry.mesh(brickMaterial(uniforms), "masonry"));
  add(decks(), "decks");
  add(frame(), "frame");
  add(roofing(), "roof");
  add(trussWork(), "trusses");
  const cars = carDoors(kit);
  // Windows and what light falls through them: all panes of a job are one mesh, and so is
  // the dirt on them.
  const glaze = (panes) => { const dirt = glazing(panes, film, "dirt"); dirt.renderOrder = 1; group.add(glazing(panes, kit.glass, "panes"), dirt); };
  let hands = null, on = true;
  const keep = (mesh) => { fine.push(mesh); mesh.visible = on; return mesh; };
  const jobs = [
    () => { const { b, panes } = sashes(); add(b, "sashes"); add(topLights(panes), "topLights"); glaze(panes); },
    () => { const panes = []; add(rooms(panes), "rooms"); add(standing(panes), "doors"); glaze(panes); },
    () => { add(lanterns(), "lanterns"); add(stairs(), "stairs"); },
    () => keep(add(overShaft(), "stile")), () => keep(add(ladder(), "ladder")), () => keep(add(fireDoors(), "fireDoors")), () => keep(add(carPit(), "carPit")),
    () => keep(add(plates(), "plates")), () => keep(add(frameIron(), "frameIron")), () => keep(add(trussIron(), "trussIron")), () => keep(add(flashings(), "flashings")),
    () => keep(add(oilRoom(), "oilRoom")), () => keep(notices(kit)), () => { hands = clocks(kit); }, () => keep(add(trim(), "trim")), () => { const m = keep(webMesh(film)); group.add(m); },
  ];
  const small = jobs.length - 3;
  return {
    places: cars.places, grabs: cars.grabs,
    show(power) { cars.show(power.barn); hands?.(power.clock); },
    // One of the later parts for each call while someone is near. From afar the small ones are not drawn.
    detail(near) {
      if (near !== on) { on = near; for (const mesh of fine) mesh.visible = near; }
      if (!jobs.length || !near && jobs.length <= small) return false; // windows, rooms and stairs come in any case
      jobs.shift()();
      return jobs.length > 0;
    },
  };
}

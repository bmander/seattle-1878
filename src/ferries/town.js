// The ferries to West Seattle in the walk. route.js says where each is, and the fleet draws them.
import { model } from "../later/fleet/models.js";
import { radians } from "../later/fleet/place.js";
import { alive } from "../time.js";
import { sea, SEA } from "../tide.js";
import { aground } from "../afloat.js";
import { ferry, stern } from "./route.js";
import { createTrail, REACH } from "./trail.js";

const { asin, atan2, cos, hypot, max, min, sin } = Math;
const FAR = 5200, NEAR = 90; // metres from which one sees a boat, and its painted name and windows
const SEEN = 0.0009; // how far a boat has to move for a new picture, as a share of its distance. About a point of the screen
const LAG = 0.12; // seconds between two pictures of smoke that rises from a boat at rest
const DECK = -51.6, BOARD = 1.95; // level of the landing, and of the deck of the big ferry above the water

export async function ferries() {
  const response = await fetch("later/ferries.json");
  if (!response.ok) throw Error("later/ferries.json " + response.status);
  return { records: (await response.json()).ferries };
}

// The funnel of a model, from the middle of the boat.
function funnelOf({ long, funnel, stack }) {
  const [at, top, r] = funnel ? [funnel.at, funnel.top, funnel.r] : stack;
  return { s: (at - 0.5) * long, top, r };
}

export function createFerries({ viewer, when, fleet, records }) {
  const boats = records.map((record) => {
    const { spec } = model(record.model);
    return { record, spec, sail: ferry(record), hull: null, wheel: null, trail: null };
  });
  const level = (x, y, draft) => max(sea.level, min(SEA, aground(viewer?.terrain?.outland?.bed, x, y, draft)));
  // Asked for before each picture. The place is a new thing only if the hour, the date or the tide has changed.
  function locate(boat) {
    const { now, hour } = when;
    if (boat.now === now && boat.hour === hour && boat.tide === sea.level) return boat;
    const { sail, spec } = boat, was = boat.hull, at = sail.at(now, hour);
    Object.assign(boat, { now, hour, tide: sea.level, live: false });
    if (!at) { boat.trail?.hide(); return Object.assign(boat, { hull: null, wheel: null }); }
    const [x, y] = stern(at, spec.long), z = level(at.x, at.y, spec.draft), yaw = at.yaw;
    const eye = viewer?.camera?.position, zoom = max(1, (viewer?.camera?.projectionMatrix.elements[5] ?? 1.6) / 1.6);
    if (viewer?.scene) {
      if (hypot(x - eye.x, y + eye.z) < REACH * zoom) boat.live = (boat.trail ??= createTrail({ scene: viewer.scene, back: (age) => sail.at(when.now, when.hour - age / 3600), funnel: funnelOf(spec), beam: spec.beam + 2 * (spec.guard ?? 0) })).lay(z, hour * 3600);
      else boat.trail?.hide();
    }
    if (was && x === was.x && y === was.y && z === was.z && yaw === was.yaw) return boat;
    boat.hull = { x, y, z, yaw, pitch: 0 };
    const w = spec.wheel;
    // Its top goes forward with the boat, and the floats slip in the water.
    if (w?.apart) { const s = -w.r - 0.9; boat.wheel = { x: x + s * cos(yaw), y: y + s * sin(yaw), z: z + w.z, yaw, pitch: (-1.2 * at.run) / w.r }; }
    return boat;
  }
  const thing = (record, name, own, reach = {}) => {
    const { spec, key } = model(name);
    return { record, name, more: null, key, spec: { ...spec, far: FAR, near: NEAR, ...reach }, own };
  };
  const list = boats.flatMap((boat) => [
    thing(boat.record, boat.record.model, () => locate(boat).hull),
    ...(boat.spec.wheel?.apart ? [thing({ ...boat.record, id: boat.record.id + "-wheel" }, boat.record.model + "-wheel", () => locate(boat).wheel, { far: 1500 })] : []),
  ]);
  // The bridge at the head of the slip goes up and down with the tide.
  for (const { record } of boats) for (const { model: name, at: [x, y], turn, ...life } of record.landing ?? []) {
    const { spec } = model(name), rest = { x, y, z: DECK, yaw: radians(turn), pitch: 0 };
    let spot = rest, tide = null;
    const own = name !== "ferry-apron" ? () => rest : () => {
      if (tide !== sea.level) {
        tide = sea.level;
        spot = { ...rest, pitch: asin(max(-0.6, min(0.6, (tide + BOARD + 0.05 - DECK) / spec.long))) };
      }
      return spot;
    };
    list.push(thing({ ...life, id: name }, name, () => (alive(life, when.now) ? own() : null), { far: 1500 }));
  }
  fleet.join(list);

  return {
    boats, locate,
    // Whether a boat has moved so far since the last picture that one can tell from here.
    step({ x, y, yaw, zoom = 1 }) {
      let seen = false;
      for (const boat of boats) {
        const was = boat.drawn, { hull } = locate(boat);
        if (hull === was) {
          // The smoke and the wake of one that has just come in.
          if (boat.live && (performance.now() - (boat.shown ?? 0)) / 1000 > LAG) seen = !!(boat.shown = performance.now());
          continue;
        }
        const far = hull ? hypot(hull.x - x, hull.y - y) : 0;
        if (hull && was) {
          if (far > FAR * zoom) continue;
          // One behind the back can wait. Its smoke is long, so near by all counts.
          if (far > 300 && cos(yaw) * (hull.x - x) + sin(yaw) * (hull.y - y) < 0) continue;
          const by = hypot(hull.x - was.x, hull.y - was.y, hull.z - was.z) + Math.abs(atan2(sin(hull.yaw - was.yaw), cos(hull.yaw - was.yaw))) * boat.spec.long;
          if ((by * zoom) / max(far, 5) < SEEN) continue;
        }
        boat.drawn = hull;
        seen = true;
      }
      return seen;
    },
  };
}

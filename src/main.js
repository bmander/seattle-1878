import { Group, MathUtils, Vector3 } from "three";
import { views as photos } from "./survey/controls.js";
import { approach, during } from "./approach.js";
import { townMap } from "./atlas/index.js";
import { footprints, sites1878 } from "./footprints.js";
import { STOP, again } from "./entry/again.js";
import { buildingAt } from "./survey/buildings.js";
import { asked } from "./asked.js";
import { bytes, unpack, stream, extend, townOf } from "./city.js";
import { picture } from "./bytes.js";
import { culled, split, splitLarge } from "./chunks.js";
import { rest } from "./rest.js";
import { compass } from "./compass.js";
import { mill, millLevel } from "./evening.js";
import { prepareFits } from "./survey/fitWalk.js";
import { funnels } from "./survey/funnels.js";
import { SHADERS, advance, spare, until, whole } from "./spare.js";
import { hiding } from "./hidden.js";
import { WALKING, aim, walkHit, landing } from "./hop.js";
import { MOVES, TURN, dragged, easedZoom, enlarged, wheeled, zoomed } from "./lens.js";
import { metres, smooth } from "./maths.js";
import { buildingInspector } from "./survey/inspector.js";
import { BEFORE, FRONTAGE, LOWER, millPhase, millSettings } from "./mill.js";
import { monitor } from "./monitor.js";
import { pacer, SHARES } from "./pace.js";
import { createFirst } from "./first/index.js";
import { heading, onward } from "./survey/photoGeometry.js";
import { millworks } from "./mill/millDates.js";
import { driving } from "./engines/driving.js";
import { engines } from "./engines/trains.js";
import { nearestCorner, region } from "./placeName.js";
import { findPlace, landmarks, threshold } from "./places.js";
import { turned } from "./easel.js";
import { createViewer, paint } from "./scene.js";
import { inventoryPanel } from "./inventoryPanel.js";
import { settingsMenu } from "./settings.js";
import { sightedBy } from "./survey/sightedBy.js";
import { loadSightings } from "./survey/sightings.js";
import { outlines } from "./survey/silhouette.js";
import { plume } from "./smoke.js";
import { iris } from "./iris.js";
import { moon } from "./moon.js";
import { starMesh } from "./stars.js";
import { soundControls } from "./sound.js";
import { stopwatch } from "./stopwatch.js";
import { stride } from "./stride.js";
import { spotList } from "./survey/spotList.js";
import { pointAt } from "./survey/pointing.js";
import { surveyUI } from "./survey/survey.js";
import { daylight, light } from "./daylight.js";
import { season } from "./season.js";
import { sunTrail } from "./sunTrail.js";
import { unpacking } from "./tables.js";
import { weather } from "./weather.js";
import { weatherGlass } from "./weatherGlass.js";
import { weatherPanel } from "./weatherPanel.js";
import { ribbon } from "./ribbon.js";
import { dateline } from "./dateline.js";
import { off } from "./switches.js";
import { WALK, evening, span, when } from "./time.js";
import { REBUILT, START, START_HOUR } from "./years.js";
import { FIRST_FILES, GONE_FILE, LAND_FILE, MOON, PICTURES, SIGHTINGS, STARS, TOWN_FILES, WEATHER, gablesOf } from "./files.js";
import { crosshair, gameMode } from "./gameMode.js";
import { begin, clear, prepare } from "./later/begin.js";
import { FROM } from "./later/ground/plan.js";
import { crew } from "./crew.js";
import { SEA } from "./later/ground/base.js";
import { timeline } from "./timeline.js";
import { parseView, streetView, viewHash, viewZoom } from "./viewHash.js";
import { walkInput } from "./walkInput.js";
import { sea } from "./tide.js";
import { SEEN, SITE, afloat } from "./piledriver/driverDates.js";
import { workplaces } from "./workplaces.js";

const { clamp } = MathUtils;
const $ = (id) => document.getElementById(id),
  canvas = $("world"),
  reducedMotion = matchMedia("(prefers-reduced-motion: reduce)"),
  params = new URLSearchParams(location.search);
// What stands on the page until the walk draws, see src/entry/. Only a few links leave it out.
const entry = globalThis.overture, waiting = () => !!entry && !shown;
let shown = false, comparison, behind, cameras, flight, inspector, wind, sounds, settings, game, face, years, hours, glass, diary, telling;
let viewer,
  driver,
  later,
  ferries = null, // see src/ferries/town.js
  footing,
  city,
  streamer,
  block, // the town of 1878, see townOf() in city.js
  burnt, // what of it is gone in later years, see rest.js
  terrain,
  begun = null, // what the crew works out of the later ground, see src/later/begin.js
  pose = { zoom: 1 },
  zoomTarget = 1,
  keys = new Set(),
  input,
  dirty = true,
  settle = 0,
  changed = true,
  last = 0,
  drew = false,
  running = false,
  grown = false,
  raised = false, // whether the town of 1878 stands
  furnished = false, // whether the engines and all else are there that follow the first picture
  reload = null, // brings the ring of the entry back while much is loaded, once the entry is done
  looks = 0, // how often the walk has gone over what it needs around the eye
  watch;
// The steps of the size in motion, see pace.js. A ride begins at the full size of
// a picture at rest, and has one step more.
const walking = pacer(SHARES.length - 1), riding = pacer(SHARES.length);
let pace = null;
function invalidate() {
  dirty = true;
}
// The controls stand back during a flight, but not for a hop.
function setFlight(next) {
  flight = next;
  const { classList } = document.querySelector("main");
  classList.toggle("inFlight", !!next && !next.hop);
}
function flyTo(target, animate) {
  const from = viewer.camera;
  const distance = from.position.distanceTo(target);
  setFlight(animate && !reducedMotion.matches
    ? { from: from.clone(), t: null, duration: 540 + Math.min(650, distance * 5) }
    : null);
}
function setZoom(value, pinch) {
  // A telescope has its own ways to come closer and go back.
  zoomTarget = pose.glass && !pose.photo ? pose.glass.draw(value, pinch) : zoomed(value);
}
// The height at which one stands. Until the streets and wharves of later years are there, one
// waits for them above the water and not on the bed of the bay.
function level(x, y) {
  const z = terrain.height(x, y);
  return later || Math.max(when.now, when.goal) < FROM || terrain.valid(x, y) ? z : Math.max(z, SEA + 3);
}
// The spot that was chosen. A date may move one off it, and another date back to it.
let spotted = [0, 0];
function position(x, y) {
  workplaces.leave();
  inspector?.close();
  spotted = [x, y];
  Object.assign(pose, { x, y, z: level(x, y) });
  dirty = changed = true;
}
function rotate(yaw, pitch) {
  // A telescope turns only as far as its window lets it.
  if (pose.glass && !pose.photo) [yaw, pitch] = pose.glass.turn(yaw, pitch);
  Object.assign(pose, { yaw, pitch });
  dirty = true;
}
// Whether one can look around: not on a flight, but on the way over an edge.
const looking = () => !flight || !!flight.climb;
// Whether one is up on an engine, a street car, the wagon or the bicycle. It has the date and the
// place then. All else is the same as on foot.
const aboard = () => workplaces.riding;
// Stand at one of the landmarks or named views, framed as it was meant.
function stand({ at, look, lens, photo }) {
  if (flight?.hop) flight = null;
  position(...at);
  rotate(...look);
  setZoom(1);
  if (lens) {
    const { least, tangent } = lens;
    const field = (2 * Math.atan(aspect() * tangent) * 180) / Math.PI;
    setZoom(viewZoom(aspect(), Math.max(least, field)));
  }
  pose.zoom = zoomTarget;
  if (photo) comparison?.preferred(photo);
  updateUI();
}
function visit(key) {
  const place = findPlace(key, city);
  if (place) stand(place);
}
function updateUI() {
  const { way, name } = nearestCorner(pose, when.now, later?.crossings), corner = document.createElement("b");
  corner.textContent = name;
  document.querySelector("header h1").textContent = workplaces.title ?? region(pose, terrain, when.now);
  $("corner").replaceChildren(`${way} `, corner);
}
// The words for a place, such as "Near Mill and Commercial".
function whereabouts([x, y], year) {
  const { way, name } = nearestCorner({ x, y }, year, later?.crossings);
  return `${way} ${name.replace("&", "and")}`;
}

// ---- Buildings by name, for the photographs and the map
let prints, models, map;
// Every footprint. grow() makes them again in spare time once the later town is there.
const allTown = () => (prints ??= whole(footprints(city, later?.records)));
function siteOf(id) {
  models ??= new Map(sites1878(city).map((s) => [s.id, s]));
  return models.get(id) ?? later?.site(id) ?? null;
}
// Back in the walk, wherever one was, in another year if the map has chosen one.
function walkAgain(year) {
  if ($("spotList").open) $("spotList").close();
  if ($("atlas").open) $("atlas").close();
  if (pose.photo) {
    if (year) behind.year = year;
    comparison.close();
  }
  setFlight(null);
  keys.clear();
  input.reset();
  hours.stop();
}
// Stand before a building, in the year asked for or the nearest one in which it stood.
function goBefore(site, asked = when.clock) {
  const all = allTown(), row = all.byId(site.id);
  if (!row) return;
  const year = during(row, asked);
  walkAgain();
  if ((year !== when.clock || when.now !== when.goal) && when.set(year, { exact: true }) === false) return;
  const roads = [...city.roads.map(([a, b]) => [a, b]), ...(later?.ground.plan.ways ?? [])
    .filter((w) => w.record.kind === "street" && w.start <= year && year < w.end).map((w) => w.record.line)];
  const good = (x, y) => terrain.valid(x, y) && Number.isFinite(terrain.height(x, y));
  let place = approach(row, { town: all, roads, year, good });
  if (!place) {
    const at = footing?.(terrain, ...row.at) ?? landmarks[0].at;
    place = { at, look: [Math.atan2(row.at[1] - at[1], row.at[0] - at[0]), 0.13] };
  }
  stand(place);
  // On a narrow screen the panel would hide what one came to see.
  if (innerWidth > 760) inspector.show(site, 0);
}
function step(at, yaw, year) {
  walkAgain();
  if (when.set(year) === false) return;
  const [x, y] = terrain.valid(...at) ? at : footing?.(terrain, ...at) ?? at;
  if (!Number.isFinite(terrain.height(x, y))) return;
  stand({ at: [x, y], look: [yaw ?? pose.yaw, 0] });
}
// The place under the camera of a photograph, or the nearest one on foot.
function under({ cam: [x, y] }) {
  return terrain.valid(x, y) ? [x, y] : footing?.(terrain, x, y) ?? [x, y];
}
// Out into the day of a photograph: to its camera or to a spot in the picture, with its view. Without
// an hour the light stays as it is.
function enter(q, hour, spot = null) {
  const year = q.when?.best ?? WALK;
  walkAgain(year);
  if (when.set(year, { exact: true }) === false) return;
  if (hour !== null) atHour(hour);
  const at = spot ?? under(q);
  if (!Number.isFinite(terrain.height(...at))) return;
  stand({ at, look: [heading(q), q.tilt ?? 0], lens: { least: Math.max(48, q.fov), tangent: 0 } });
  flyTo(new Vector3(pose.x, pose.z + 1.67, -pose.y), true);
}
// The light and the leaves of the hour. A photograph has the hour of the scene and the leaves of May, or its own sun and leaves.
function relight(beat) {
  const hour = pose.photo ? comparison.hour : null;
  return daylight.step(beat, pose.photo, hour === null ? null : Math.floor(when.at) + hour / 24);
}
let aboutPrecision = null;
function openMap(more = {}) {
  keys.clear();
  input.reset();
  map ??= townMap({
    city, photos, town: allTown, plan: () => later?.ground.plan ?? null, site: siteOf, corner: whereabouts,
    photo: (i, id, site) => comparison.open(i, id, false, null, site),
    stand(place, year) { walkAgain(year); stand(place); },
    visit(key, year) { walkAgain(year); visit(key); },
    go: goBefore,
    step,
    // A photograph keeps its own date.
    date(year) {
      if (pose.photo) return;
      hours.stop();
      when.set(year);
    },
  });
  map.open({ here: pose.photo ? behind.pose : pose, year: when.now === when.goal ? when.clock : when.goal, ...more });
}
// A short glide from where the camera is now to wherever the pose is next, or over an edge there.
function glide(distance, edge) {
  if (!reducedMotion.matches) {
    flight = {
      hop: true,
      from: viewer.camera.clone(),
      t: null,
      duration: Math.min(480, 200 + 12 * distance),
      rise: Math.min(0.8, distance * 0.08),
      ...edge,
    };
  }
}
// What of the town of 1878 is at a point of the canvas, and what of the later one stands before it.
function seen(x, y) {
  const hit = walkHit(viewer, canvas, x, y), newer = (later ?? viewer.streets)?.pick?.(aim(viewer, canvas, x, y));
  return { hit, front: newer && !(hit?.distance < newer.distance) ? newer : null };
}
const ground = ({ hit, front }) => landing(front ? front.face && front : hit, terrain);
function hop(x, y) {
  const distance = Math.hypot(x - pose.x, y - pose.y);
  glide(distance);
  // The town has had the time that the way would have taken on foot.
  when.pass(distance / WALKING);
  cameras.hover();
  position(x, y);
}
function move(dx, dy) {
  const { at, climb } = stride(terrain, pose.x, pose.y, dx, dy);
  // The eye goes up before it goes on, or it would look into the bank.
  if (climb) glide(0, { climb, duration: 240 + 60 * Math.abs(climb) });
  if (at[0] !== pose.x || at[1] !== pose.y) position(...at);
}
// While comparing a photo, keep the walk as the return position. The
// existing ?photo and ?mark parameters select the calibrated photo camera.
const aspect = () => (canvas.clientWidth || 1) / (canvas.clientHeight || 1);
let pendingHash, hashTimer, lastWrite = -Infinity;
function writeView() {
  clearTimeout(hashTimer);
  hashTimer = null;
  if (!pendingHash || pendingHash === location.hash) return;
  lastWrite = performance.now();
  try {
    // From here on the fragment keeps the date.
    const url = new URL(location.href);
    url.searchParams.delete("year");
    url.searchParams.delete("hour");
    url.hash = pendingHash;
    history.replaceState(history.state, "", url);
  } catch (error) {
    // Embedded and background documents can lose access to History.
    if (error.name !== "SecurityError") throw error;
  }
}
// The hour of a link, on the date that is set.
function atHour(hour) {
  if (hour >= 0 && hour < 24) when.to(Math.floor(when.at) + hour / 24);
}
function queueView() {
  if (waiting()) return;
  const hash = viewHash(pose.photo ? behind.pose : pose, aspect(), pose.photo ? behind.year : when.goal, when.evening ? null : pose.photo ? behind.hour : when.hour);
  if (hash === pendingHash) return;
  pendingHash = hash;
  // Limit history writes during continuous movement, including the last
  // update even when the renderer has already gone idle.
  if (!hashTimer) {
    const delay = lastWrite + 400 - performance.now();
    if (delay <= 0) writeView();
    else hashTimer = setTimeout(writeView, delay);
  }
}

function restoreView(first) {
  clearTimeout(hashTimer);
  hashTimer = pendingHash = null;
  const view = parseView(location.hash);
  if (!view) return;
  const year = view.year ?? (first && params.has("year") ? +params.get("year") : first && pose.earlyMill ? BEFORE : WALK);
  // A link with a date may lead into a house that was not there when it began.
  if (!Number.isFinite(terrain.height(view.x, view.y)) || (year === WALK && !terrain.valid(view.x, view.y))) return;
  // Then the address says again where one is.
  if (when.barred(year)) return queueView();
  walkAgain();
  if (Math.hypot(pose.x-view.x, pose.y-view.y) > .001) position(view.x, view.y);
  rotate(view.yaw, view.pitch);
  setZoom(viewZoom(aspect(), view.fov));
  pose.zoom = zoomTarget;
  when.set(year);
  if (Number.isFinite(view.hour)) atHour(view.hour);
  else if (!first || !params.has("hour")) when.rest();
  changed = true;
}

// The ground and the walls as one meets them on foot, with what came later.
const terrains = new Map(), grounds1878 = new Map();
function survey() {
  const phase = millPhase({ ...pose, photo: null });
  if (!terrains.has(phase)) {
    if (!grounds1878.has(phase)) grounds1878.set(phase, extend(viewer.terrain, city, phase));
    const bare = grounds1878.get(phase), town = viewer.first?.extend(bare) ?? bare;
    terrains.set(phase, (viewer.later ?? viewer.streets)?.extend?.(town) ?? town);
  }
  terrain = workplaces.extend(terrains.get(phase));
}
// What a new date changes on foot. The rest follows on the graphics card.
function redate(year) {
  workplaces.close(year);
  const early = year < FRONTAGE, chosen = spotted;
  if (early !== pose.earlyMill) {
    pose.earlyMill = early;
    $("millPhase").value = early ? "early" : "later";
    survey();
    spotted = chosen;
  }
  workplaces.redate(year);
  if (!pose.photo && !aboard()) {
    // Streets rise under one's feet and wharves go. Once the years stand still one lands.
    const at = !flight && footing && year === when.goal ? footing(terrain, ...spotted) : null, [x, y] = at ?? [pose.x, pose.y], z = level(x, y);
    if (Number.isFinite(z)) Object.assign(pose, { x, y, z });
  }
  dirty = changed = true;
}

// The streets of the date have come under one's feet, and the walls around. Where the ground is
// higher or lower now, the eye follows within half a second, and one can walk meanwhile. Who stands
// where a house does gets to the nearest place on foot.
let lag = null; // how far the eye was off its height at first, and the seconds since then
const SETTLE = 0.5;
function eased(pose) {
  if (!lag) return pose;
  const left = lag.by * (1 - smooth(0, SETTLE, lag.t));
  if (lag.t >= SETTLE) lag = null;
  return { ...pose, z: pose.z + left };
}
function land() {
  const { x, y, z } = pose;
  redate(when.now);
  if (waiting() || flight || pose.photo || aboard()) return;
  const far = Math.hypot(pose.x - x, pose.y - y);
  if (far > 0.1) return glide(far);
  if (reducedMotion.matches) return;
  const by = eased({ z }).z - pose.z;
  if (Math.abs(by) > 0.02) lag = { by, t: 0 };
}

// A full turn on the spot, for ?debug=1, as with the arrow key or in the full picture.
async function turn(full = false) {
  const from = performance.now(), { yaw } = pose, next = () => new Promise(requestAnimationFrame);
  watch.clear();
  if (!full) keys.add("arrowleft");
  for (let share = 0; share < 1; share = (await next() - from) / 3700) if (full) rotate(yaw + share * 2 * Math.PI, pose.pitch);
  keys.delete("arrowleft");
  await next();
  return watch.times();
}

let nextRipple = 0, nextDrop = 0;
function frame(now) {
  // The time since the last frame is that of a picture only if it and the one before had to draw.
  if (drew && running) {
    watch?.every(now - last);
    // Frames are late for another reason while the later town is being built.
    if (grown) pace?.frame(now - last);
  } else pace?.rest();
  running = drew;
  drew = false;
  // A second of the town for every second, on the map as well. A photograph keeps its own
  // hour, and what goes by meanwhile is made up for on the way back.
  const gone = Math.max(0, now - last) / 1000;
  game.step();
  if (pose.photo) behind.passed += gone;
  else when.pass(gone);
  if ($("atlas").open || $("spotList").open) {last=now; workplaces.hold(now); requestAnimationFrame(frame); return;}
  // Without a graphics card every picture is late, which says nothing of what is loaded.
  reload?.step(now, viewer.software ? 0 : now - last);
  const dt = clamp((now - last) * 0.001, 0, 0.35);
  last = now;
  // The date and the sky go by the same clock. A frame that hangs must not count as a slow one.
  const beat = clamp(dt, 0.001, 0.1), from = when.days;
  burnt.step();
  // Days that a hand pulls past draw the sun over the sky as well.
  const pulled = hours.drive(beat);
  when.step(beat);
  if (sunTrail.step(beat, ...(pulled ?? [from]))) invalidate();
  const turning = relight(beat);
  // By itself the light moves on in small steps, which leave the rest of a still picture alone.
  if (turning && daylight.hurried) invalidate();
  if (season.step(!!pose.photo && comparison.hour === null)) invalidate();
  // The mill hauls its logs from high water as long as somebody works there.
  if (sea.step(beat, !!pose.photo || !!workplaces.get("sawmill")?.aboard)) invalidate();
  const relit = turning && !dirty;
  if (!pose.photo) glass(when.at), diary.show(when.at);
  viewer.calm = false;
  viewer.hurried = !!light.other.value && (turning && daylight.hurried || when.now !== when.goal);
  hours.run(dt);
  telling(dt, hours.busy, hours.fine);
  let k = (x) => +keys.has(x);
  const turn = k("arrowleft") - k("arrowright"),
    f = k("w") + k("arrowup") - k("s") - k("arrowdown"),
    r = k("d") - k("a");
  // Render the landing frame before walking on.
  const travelling = !!flight, free = looking();
  if(flight) {
    // Without a graphics card every frame is late, and a flight goes by the clock.
    if(onward(flight, gone * 1000, viewer.software ? Infinity : undefined)) setFlight(null);
    invalidate();
  }
  if (!flight && !pose.photo && pose.zoom !== zoomTarget) {
    pose.zoom = easedZoom(pose.zoom, zoomTarget, dt);
    invalidate();
  }
  // The iris follows the light in the view, see iris.js. Without a graphics card it goes there at once.
  const adapting = iris.step(viewer.software ? Infinity : beat, viewer.camera, !!pose.photo);
  if (adapting) invalidate();
  // What one rides moves the eye.
  if (workplaces.step(dt, now)) invalidate();
  if (!pose.photo && !reducedMotion.matches && ferries?.step(pose)) invalidate();
  if (free && turn) {
    rotate(pose.yaw + (turn * dt * TURN) / enlarged(pose), pose.pitch);
  }
  if (!travelling && (f || r)) {
    const c = Math.cos(pose.yaw),
      sn = Math.sin(pose.yaw),
      d = (dt * (k("shift") ? 5.6 : 2.5)) / Math.max(1, Math.hypot(f, r)),
      { vehicle } = workplaces;
    // In a cab the same steps lead about the cab.
    if (vehicle) vehicle.walk?.(f, r, dt);
    else move(d * (c * f + sn * r), d * (sn * f - c * r));
  }
  if (r || f || turn || input.active) turned();
  // Where pictures are late it takes longer, but does not jump.
  if (lag && (flight || pose.photo || aboard())) lag = null;
  if (lag) (lag.t += Math.min(gone, 0.1)), invalidate();
  if (dirty || relit) {
    viewer.calm = !dirty;
    if (!aboard()) queueView();
    streamer.update(pose);
    if (pose.photo) comparison.retrace();
    if (changed || aboard() && now > nextRipple) updateUI();
    if (!pose.photo) years.draw();
    if (!pose.photo) face(pose.yaw);

    if (!$("cache").hidden) monitor(streamer, pose, invalidate);
    wind?.(dt, !!pose.photo || evening(when.now), when.now);
    const live = viewer.live = workplaces.lively;
    const fast =
      !!flight || streamer.stats.waiting > 0 && (!live || viewer.software) ||
      (!pose.photo && pose.zoom !== zoomTarget) || adapting ||
      !!((r || f || turn) && !aboard() || input.active && !live) ||
      viewer.software && !!live;
    // Without a graphics card the picture in motion is as small as it may be.
    const next = off("size") || viewer.software || pose.photo && !flight ? null : fast ? walking : live ? riding : null;
    if (next !== pace) pace?.rest();
    pace = next;
    // A ride goes on without a rest. Between the few frames of an engine that stands, the picture is sharp.
    const step = pace === riding && !running ? 0 : pace?.step ?? 0;
    const share = fast ? SHARES[step] : step ? SHARES[step - 1] : false;
    viewer.draw(eased(pose), +$("film").checked, share, flight, cameras);
    sounds.move();
    if (!pose.photo && !flight) inspector.draw();
    if (workplaces.busy) game.look();
    dirty = changed = false;
    looks++;
    drew = true;
    spare.drew();
    settle = share || viewer.hurried ? now + 180 : 0;
    nextRipple = now + 100;
  } else if ((settle && now >= settle) ||
      (!settle && !pose.photo && !flight && !viewer.software &&
       now >= nextRipple && !reducedMotion.matches && terrain.nearCreek(pose.x,pose.y,11))) {
    // Animate just the view on the banks, leaving tile streaming idle.
    viewer.draw(pose, +$("film").checked, false, null, cameras);
    settle = 0;
    nextRipple = now + 100;
  } else if (viewer.falling && now >= nextDrop && !viewer.software && !reducedMotion.matches) {
    // Only the rain moves. Thirty times a second are enough for it.
    viewer.fall();
    nextDrop = now + 30;
  }
  requestAnimationFrame(frame);
}
function wire() {
  // A map launch link should stop reopening the map once it has been closed.
  if (params.has("map")) $("atlas").addEventListener("close", () => {
    const url = new URL(location.href);
    url.searchParams.delete("map");
    history.replaceState(history.state, "", url);
  }, { once: true });
  $("map").onclick = () => openMap();
  // The address has to be right before the browser follows, copies or shows it.
  const leadsTo = (node, address) => {
    for (const event of ["pointerenter", "pointerdown", "focus", "click"]) node.addEventListener(event, () => (node.href = address()));
  };
  leadsTo($("streetView"), () => streetView(pose, aspect()));
  // The page of all photographs takes the view along and brings it back.
  for (const node of document.querySelectorAll(".allPhotos")) leadsTo(node, () => {
    writeView();
    return "photographs.html" + location.hash;
  });
  $("live").onchange = () => {
    $("cache").hidden = !$("live").checked;
    invalidate();
  };
  $("cache").onclick = () => $("live").click();
  if (params.get("tiles") === "1") $("live").click();
  // How good the model is, for those who unfold it. Its maps load only then.
  function showQuality() {
    const open = () => $("notes").open && $("quality").open;
    if (!open()) return;
    aboutPrecision ??= import("./precision/panel.js").then(({ precisionPanel }) => precisionPanel($("precision"), {
      go(at, year) { $("notes").close(); step(at, null, year); },
      // Before the later town has come, one stands beside the place.
      before({ id, at: [x, y], deep }, year) {
        const site = siteOf(id);
        $("notes").close();
        if (site && allTown().byId(id)) goBefore(site, year);
        else step([x, y - deep / 2 - 12], Math.PI / 2, year);
      },
      photo(letter) { $("notes").close(); comparison.open(photos.findIndex((q) => q.letter === letter)); },
    })).catch((error) => {
      console.error(error);
      $("precision").replaceChildren("The precision map did not load. Close this and open it again to try once more.");
      aboutPrecision = null;
    });
    aboutPrecision.then((panel) => open() && panel?.show(when.now));
  }
  $("quality").ontoggle = showQuality;
  $("about").onclick = () => {
    input.reset();
    const ear = viewer.camera.position;
    const meters = Math.round(ear.distanceTo(mill[2].at));
    const cut = Math.round(millLevel(ear)), idle = Math.round(millLevel(ear, false));
    // The estimate is for the evening of 1878, and that sounds only in the years around it.
    $("millEstimate").hidden = !evening(when.now);
    $("millEstimate").textContent = `From where you stand, ${meters} m from Yesler’s saw, the mill alone would reach about ${cut} dBA during a cut and ${idle} dBA between cuts.`;
    $("notes").showModal();
    showQuality();
  };
  for (let b of document.querySelectorAll(".close")) b.onclick = () => b.parentElement.close();
  $("film").onchange = invalidate;
  const ui = () => {
    const h = document.querySelector(".hud");
    inspector.close();
    diary.close();
    h.hidden = !h.hidden;
    $("fade").hidden = h.hidden;
    $("show").hidden = !h.hidden;
    invalidate();
  };
  $("hide").onclick = () => {
    settings.close();
    ui();
  };
  $("show").onclick = ui;
  $("expand").onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen()?.catch(() => {});
  };
  if (!document.fullscreenEnabled) $("expand").hidden = true;
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (pose.photo || e.ctrlKey || e.metaKey || document.querySelector("dialog[open]")) return;
      if (!e.deltaY) return;
      // A wheel that still runs on from before belongs to the pull that has brought the eye here.
      if (flight) return pose.glass?.rest();
      e.preventDefault();
      setZoom(wheeled(zoomTarget, e, canvas.clientHeight));
    },
    { passive: false },
  );
  input = walkInput(canvas, {
    enabled: () => looking() && !pose.photo,
    hover: cameras.hover,
    crosshair,
    aim: cameras.aim,
    zoom: () => pose.zoom,
    setZoom(value, pinch) {
      // Track finger spacing directly. Wheel and reset still ease in.
      setZoom(value, pinch);
      pose.zoom = zoomTarget;
      invalidate();
    },
    pan(dx, dy) {
      rotate(...dragged(pose, dx, dy, canvas.clientHeight));
    },
    pick(x, y, touch) {
      inspector.close();
      if (aboard()) return workplaces.vehicle.spot?.(aim(viewer, canvas, x, y).ray) ?? null;
      if (cameras.enter(x, y, touch)) return null;
      const there = seen(x, y), { hit, front } = there;
      if (workplaces.pick(hit)) return null;
      const dest = ground(there);
      if (!dest) {
        const site = front ? front.site : buildingAt(hit, city, pose.earlyMill);
        if (site) inspector.show(site, x);
      }
      return dest;
    },
    travel(dest) {
      // On the deck of the pile driver one walks there.
      if (aboard()) return workplaces.vehicle.travel?.(dest);
      if (Math.hypot(dest[0]-pose.x, dest[1]-pose.y) < 0.1) return;
      hop(...dest);
    },
  });
  game = gameMode({
    canvas,
    busy: () => waiting() || !!pose.photo || !!document.querySelector("dialog[open], #cabWreck:not([hidden]), #barGrip:not([hidden])"),
    open: () => !!document.querySelector("#settings:not([hidden]), #weatherPanel:not([hidden]), #building:not([hidden])"),
    close() {
      settings.close();
      diary.close();
      inspector.close();
    },
    changed() {
      input.reset();
      cameras.hover(...(crosshair() ?? []));
      invalidate();
    },
  });
  window.onkeydown = (e) => {
    if (waiting() && !MOVES.has(e.key.toLowerCase())) return;
    if(flight && !flight.hop)return;
    // Whoever comes to some controls with a key down goes on walking by it.
    if (e.repeat && keys.has(e.key.toLowerCase())) return e.preventDefault();
    if (workplaces.press(e)) return;
    if (!e.repeat && e.key.toLowerCase() === "p" && !document.querySelector("dialog[open]")) {
      if(e.shiftKey)comparison.related();
      else $("photos").click();
      return;
    }
    if (e.metaKey || e.altKey || e.ctrlKey || document.querySelector("dialog[open]")) return;
    const k = e.key.toLowerCase();
    if (!pose.photo && e.target.closest?.("#building, #buildingPins, #settings, #weatherPanel") &&
        ["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) return;
    if (
      MOVES.has(k)
    ) {
      e.preventDefault();
      keys.add(k);
      return;
    }
    if (!pose.photo && (!aboard() && years.key(e) || hours.key(e))) return;
    if (e.repeat) return;
    if (k === "e" && !$("aboard").hidden) $("aboard").click();
    if (k === "i") $("inventoryButton").click();
    if (k === "m") $("map").click();
    if (k === "t") $("live").click();
    if (k === "r") stand(landmarks[0]);
    if (k === "0") setZoom(1);
    if (k === "c") $("film").click();
    if (k === "f" && !$("expand").hidden) $("expand").click();
    if (k === "h") ui();
    if (k === "escape") settings.close() || diary.close() || inspector.close();
    if (+k >= 1 && +k <= 8) stand(landmarks[+k - 1]);
  };
  window.onkeyup = (e) => {
    workplaces.lift(e);
    keys.delete(e.key.toLowerCase());
  };
  window.onblur = () => {
    workplaces.release();
    keys.clear();
    input.reset();
  };
  if (params.get("ui") === "0") ui();
}
// Long work. Once the walk shows it goes on between the pictures. Before that it leaves the page a moment now and then, for the words of the entry.
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
async function made(work) {
  if (shown) return spare.through(work, { urgent: true });
  for (;; await pause()) {
    const step = advance(work, performance.now() + 60);
    if (step.done) return step.value;
  }
}
// The walk shows with its first picture, of the hills, the water and what of the town is there.
function reveal() {
  shown = true;
  entry?.shows(canvas, keys);
  queueView();
}
const PATIENCE = 5000, CALM = 5; // Milliseconds, and looks at the clock.
// Until the page has answered for half a second without a stop. Where each picture takes long, as
// without a graphics card, it never does, and nobody waits for that for ever.
async function quiet() {
  const end = performance.now() + PATIENCE;
  for (let calm = 0, last = performance.now(); calm < CALM && last < end;) {
    await pause(100);
    const now = performance.now();
    calm = now - last < STOP ? calm + 1 : 0;
    last = now;
  }
}
// The rest comes before one's eyes, the nearest first, in short slices between the pictures.
// The entry hears what goes on, and in the end that the walk answers at once: all stands, the
// engines are there, the card has its shaders and the page stands still for nothing any more.
async function arrive() {
  const end = performance.now() + 180000;
  // Without a graphics card pictures are few, and each leaves more time.
  spare.share = viewer.software ? 160 : 8;
  let looked = looks;
  for (let calm = 0; calm < 2 && performance.now() < end; await pause(100)) {
    const town = when.goal < FROM ? null : later, left = streamer.stats.waiting + (town?.left(Infinity) ?? 0), there = grown && raised && burnt.settled && !left && (town?.settled(Infinity) ?? true);
    const ready = there && viewer.ready();
    entry?.town({ raised, grown, furnished, ready, left });
    // Ships and cars are made with the next picture, so there has to be one.
    if (grown && !there && !left) invalidate();
    // It counts that nothing is missing after another look.
    if (!furnished || !ready) calm = 0;
    else if (!dirty || looks > looked) calm++;
    looked = looks;
  }
  spare.share = viewer.software ? 40 : undefined;
  entry?.doing("rest");
  // Some hundredths of a second at once, which no picture has while the town is being built.
  await Promise.race([sounds.start(), pause(PATIENCE)]);
  await quiet();
  document.querySelector("main").classList.remove("building");
  if (!entry) return;
  entry.done();
  reload = again({ show: entry.again, hide: entry.done, missing });
}
// What the walk still has to load of what shows at the date.
function missing() {
  const town = when.goal < FROM ? null : later, left = streamer.stats.waiting + (town?.left(Infinity) ?? 0), small = !!town && !town.settled(Infinity);
  // As in arrive(): ships and cars need a next picture.
  if (small && !left && reload.shown) invalidate();
  return { pieces: left, small, card: viewer.left(), barred: !burnt.settled };
}
// The town with all its parts, ready for the scene.
function* wholeTown(base, gone) {
  const town = yield* townOf(base, gone, city, viewer.material);
  for (const mesh of town.group.children.filter((m) => m.geometry.attributes.owner)) {
    yield;
    split(mesh);
  }
  return town;
}
// The large files of 1878 are unpacked by the crew, while the page does what only it can do.
// What a worker loses the page does itself.
const read = async (job, url) => {
  const file = await bytes(url);
  return crew.call("town." + job, file, { rank: -10, transfer: [file.buffer] }).catch(async (error) => {
    console.warn("The page unpacks a file itself:", url, error);
    return (await import("./crew/town.js"))[job](await bytes(url));
  });
};
const readers = { "grounds.bin": "meshes", "coast/base.bin": "meshes", "distance/beacon.gz": "hill" };
async function init() {
  settings = settingsMenu();
  inventoryPanel();
  face = compass($("compass"));
  if (params.get("ccd") === "0") $("film").checked = false;
  $("loading").hidden = waiting();
  // Without the entry and without a link the walk begins in 1878.
  const first = asked(location);
  let back = (first.linked || entry ? first.year : WALK) < REBUILT;
  // The crew lays out the later town meanwhile, as the build has it. See grow().
  const crewed = LATER && first.year >= FROM && { ready: true, phase: LOWER };
  if (crewed) (begun = begin(crew, crewed)).then(clear).catch(() => {});
  // The card gets its first work while the files are on their way.
  const painting = pause().then(() => made(paint(canvas)));
  const files = new Map(FIRST_FILES.map((u) => [u, readers[u] ? read(readers[u], u) : bytes(u)]));
  // The crew takes what is unpacked already as it is, and need not wait for the rest.
  if (begun) Promise.all([...TOWN_FILES, LAND_FILE].map(async (name) => [name, await files.get(name)])).then((had) => prepare(crew, crewed, Object.fromEntries(had))).catch(() => {});
  // The ground from before 1878 shows in those years only, and the later town asks for it. For
  // all others it comes after the first picture.
  const old = first.year < FROM || !entry;
  let early = files.get(LAND_FILE);
  early.catch(() => {});
  let [painted, base, grounds, info, shore, ranges, slope, flats, point, probe, roads, hourly] = await Promise.all([
    painting,
    ...["coast/base.bin", "grounds.bin", "coast/index.gz", "distance/shore.gz", "distance/ranges.gz", "distance/beacon.gz", "distance/flats.gz", "distance/alki.gz"].map((name) => files.get(name)),
    ...PICTURES.map(picture),
    bytes(WEATHER).catch((e) => console.error(e)),
  ]);
  // What lives as long as the page would hold them, with many megabytes that nobody asks for again.
  // For the same reason early and base go once they have been used.
  files.clear();
  weather(hourly);
  // Whoever comes for a building or a photograph waits for what the photographs show. For all
  // others that comes after the walk.
  let sighted = null;
  const sight = () => sighted ??= bytes(SIGHTINGS).then((seen) => loadSightings(JSON.parse(new TextDecoder().decode(seen)))).catch((e) => console.error(e));
  if (["photo", "map", "site", "spot"].some((k) => params.has(k))) await sight();
  city = await made(unpacking(info));

  prepareFits(city,params);
  // Only now one knows the date of a photograph.
  // A photograph from before REBUILT and a list of photographs look at the town of earlier
  // years, and a fit of one's own goes by the corners of all of it.
  if (city.fitGeometry || params.get("spot") === "1" || params.has("photo") && !(city.cameras?.[params.get("photo").toUpperCase()]?.best >= REBUILT)) back = true;
  entry?.doing("ground");
  viewer = await made(createViewer(canvas, painted, grounds, shore, ranges, probe, roads, slope, city, flats, point));
  const district=city.place.millPhases;
  Object.assign(pose,millSettings(params,district));
  $("millPhase").value=pose.earlyMill?"early":"later";
  $("millGrade").value=pose.lowGrade?"low":"high";
  // The walk begins with the ground of the town and what is on it for good. Of the houses most
  // follow, see furnish() below.
  entry?.doing("houses");
  block = await made(wholeTown(base, null));
  viewer.scene.add(block.group);
  const dawn = async () => {
    viewer.first = await made(createFirst(await early, viewer));
    early = null;
  };
  if (old) await dawn();
  await pause();
  const gables = new Group();
  streamer = stream(viewer, city, invalidate, block, gables);
  const walls = hiding(block.mesh("base"));
  burnt = rest({
    needed: () => Math.min(when.now, when.goal) < REBUILT,
    fetch: () => read("meshes", GONE_FILE).catch((error) => {
      // The date does not wait for what may never come.
      when.hold(-Infinity);
      throw error;
    }),
    async show(more) {
      const town = await made(wholeTown(base, more));
      streamer.renew(block = town);
      walls.over(block.mesh("base"));
      sounds.renew();
      base = null;
      when.hold(-Infinity);
    },
  });
  // Who starts in an earlier year is there already. Others stop at the door until all is there.
  if (!back) when.hold(REBUILT);
  for (const scene of [viewer.scene, viewer.far]) {
    await made(splitLarge(scene));
    culled(scene, {
      // The sun, which looks along parallel lines, sees over all walls.
      walls, afoot: (eye) => !off("walls") && eye.isPerspectiveCamera && !pose.photo && !flight,
      mirror: () => viewer.material.uniforms.seaPass.value < 0,
    });
  }
  await pause();
  survey();
  await pause();
  $("millPhase").onchange=$("millGrade").onchange=()=>{
    if (pose.photo) comparison.close();
    const early=$("millPhase").value==="early";
    const frontageChanged=early!==pose.earlyMill;
    if (frontageChanged && when.barred(early ? BEFORE : WALK)) return void ($("millPhase").value=pose.earlyMill?"early":"later");
    pose.lowGrade=$("millGrade").value==="low";
    survey();
    // The shops are a matter of the date. The grade is not known either way.
    if(frontageChanged) when.set(early ? BEFORE : WALK);
    const url=new URL(location.href);
    url.searchParams.delete("mill");
    if(pose.lowGrade) url.searchParams.delete("millGrade");
    else url.searchParams.set("millGrade","high");
    if(frontageChanged) url.searchParams.delete("site");
    history.replaceState(history.state,"",url);
    if(!frontageChanged) return position(pose.x,pose.y);
    // Switching while standing inside a newly occupied lot needs a
    // safe landing. Otherwise preserve the view and current zoom.
    if (!terrain.valid(pose.x,pose.y)) visit("millgable");
    else position(pose.x,pose.y);
  };
  when.on(redate);
  viewer.resize();
  cameras=funnels(viewer,photos,i=>comparison.open(i,null,true),invalidate,()=>workplaces.busy);
  inspector = buildingInspector(viewer.camera, (i, id, site) => comparison.open(i, id, false, null, site),
    (year, site) => pose.photo ? goBefore(site, year) : when.set(year, { animate: true }),
    async (site) => {
      await sight();
      if (!site.later?.id && site.life && span(site.life)[1] <= REBUILT) await burnt.ask();
      return sightedBy(site, photos, (site, photo) => outline.trace(site, photo, 120));
    }, {
      go: (site) => goBefore(site),
      map: (site) => openMap({ site: site.id, from: pose.photo }),
      print: (site) => allTown().byId(site.id),
      model: (on) => comparison.model(on),
      dismiss: () => comparison.drop(),
    });
  sounds=soundControls(viewer,city,terrain,()=>block.mesh("base"));
  driver = {
    viewer, city, pose, canvas, reducedMotion,
    terrain: () => terrain,
    sound: sounds.field,
    api: {
      invalidate, rotate,
      still() {
        keys.clear();
        input.reset();
        inspector.close();
      },
      // A link that led to the controls should not lead back there once one has left them.
      forget(name) {
        const url = new URL(location.href);
        if (!url.searchParams.has(name)) return;
        url.searchParams.delete(name);
        history.replaceState(history.state, "", url);
      },
      changed() {
        dirty = changed = true;
      },
      // Where one stands without having walked there.
      spot: (x, y) => (spotted = [x, y]),
      fly: () => glide(20),
      // The same without the leap: the eye goes to a glass and back.
      lean: () => glide(20, { rise: 0 }),
      zoom(value) {
        setZoom(value);
        pose.zoom = zoomTarget;
      },
      stand(at, yaw) {
        if (!at) return visit("wharf");
        position(...at);
        rotate(yaw, -0.05);
      },
    },
  };
  workplaces.expect(millworks(driver));
  // The scow off the end of the lumber wharf, with all that can be done on it.
  workplaces.expect({
    name: "piledriver", has: (id) => id === "piledriver",
    needed: () => (afloat(when.now) || afloat(when.goal)) && Math.hypot(pose.x - SITE[0], pose.y - SITE[1]) < SEEN,
    load: () => import("./piledriver/driving.js"), make: ({ pileDriving }) => ({ piledriver: pileDriving(driver) }),
  });
  // Another floor may have come under one's feet.
  workplaces.opened = () => (survey(), invalidate());
  for (const q of photos) q.when = city.cameras?.[q.letter];
  glass = weatherGlass();
  diary = weatherPanel();
  telling = dateline();
  // What stands above the footer asks for its height. The panel of some controls takes its place.
  const footer = document.querySelector("footer"), feet = new ResizeObserver(() => {
    const foot = [$("cab"), $("guide"), footer].find((q) => q.offsetHeight);
    if (foot) document.querySelector("main").style.setProperty("--foot", innerHeight - foot.getBoundingClientRect().top + "px");
  });
  for (const foot of [footer, $("cab"), $("guide")]) feet.observe(foot);
  years = timeline({ photos, cameras: city.cameras, position: () => pose });
  hours = ribbon(years);
  wire();
  // Everything that holds a whole building: the town, the campus and Beacon Hill.
  const others = viewer.scene.children.filter(({ name, geometry }) => ["house", "college"].includes(name) || geometry?.attributes.kind);
  const towns = () => ["base", "outer"].map(block.mesh), shells = () => towns().concat(others);
  const outline = outlines(
    () => gables.visible ? shells().concat(gables.children.filter(m => m.geometry.attributes.ink)) : shells(),
    () => pose.earlyMill
      ? city.inventory.filter(s => !district.laterIds.includes(s.id)).concat(district.early)
      : city.inventory,
    (x, y) => terrain.height(x, y),
    (id) => later?.faces(id) ?? null,
    (id) => later?.shape(id),
  );
  comparison = surveyUI(
    (q,fly) => {
      keys.clear();
      input.reset();
      if (!pose.photo) behind = { pose: { ...pose }, year: when.goal, hour: when.hour, site: inspector.site, passed: 0 };
      hours.stop();
      const [x, y, z] = q.cam;
      Object.assign(pose, { x, y, z, yaw: heading(q), photo: q });
      // The town as it stood when the photograph was taken.
      when.set(city.cameras?.[q.letter]?.best ?? WALK, { exact: true });
      flyTo(new Vector3(x,z,-y),fly);
      invalidate();
    },
    (fly) => {
      Object.assign(pose, behind.pose, { photo: null, earlyMill: pose.earlyMill });
      when.set(behind.year);
      when.pass(behind.passed);
      // The panel goes on with the building that one had chosen before the photograph.
      inspector.follow(behind.site, null);
      flyTo(new Vector3(pose.x,pose.z+1.67,-pose.y),fly);
      changed = true;
      invalidate();
    },
    invalidate,
    () => Math.hypot(pose.x + 103, pose.y + 171) < 29,
    city.fitParams,
    city.inventory,
    outline,
    {
      find: siteOf,
      enter,
      // Where one can stand at a point of the picture, as the model has it there.
      ground: (q, x, y) => flight || pose.photo !== q ? null : ground(seen(x, y)),
      // How high the camera stood over the ground of the date, 0 where that is not known.
      above(q) {
        const high = q.cam[2] - terrain.height(...under(q));
        return Number.isFinite(high) ? high : 0;
      },
      where(q, u, v, far) {
        if (!far) return "Sky";
        const at = pointAt(q, u, v, far);
        return `${whereabouts(at, when.now)}, ${metres(far)} away`;
      },
      ask: (site, view) => inspector.show(site, 0, view),
      close: () => inspector.close(),
      follow: (site, view) => inspector.follow(site, view),
    },
  );
  const surfaces = ["house","college","land"].map(name=>viewer.scene.getObjectByName(name));
  const spot = spotList(photos, () => towns().concat(surfaces).map(mesh=>mesh.geometry), () => burnt.ask(), () => {
    if (flight || pose.photo) return null;
    keys.clear();
    input.reset();
    updateUI();
    queueView();
    writeView();
    return pose;
  }, match => comparison.open(match.index, null, true, match));
  $("spotReturn").onclick = () => spot.show(pose.photo);
  stand(landmarks[+params.get("stop") - 1] ?? landmarks[0]);
  if (entry?.street) {
    when.set(START);
    atHour(START_HOUR);
    stand(threshold);
  }
  visit(params.get("place"));
  if (params.has("year")) when.set(+params.get("year"));
  else if (pose.earlyMill) when.set(BEFORE);
  if (params.has("hour")) atHour(+params.get("hour"));
  years.show();
  restoreView(true);
  updateUI();
  queueView();
  window.addEventListener("hashchange", () => restoreView());
  // A copy from the address bar can precede the next animation frame.
  window.addEventListener("blur", () => {
    queueView();
    writeView();
  });
  window.addEventListener("pagehide", writeView);
  const resize = () => {
    viewer.resize();
    invalidate();
  };
  new ResizeObserver(resize).observe(canvas);
  canvas.addEventListener("webglcontextrestored", resize);
  $("loading").hidden = true;
  if (params.has("debug")) {
    watch = stopwatch(viewer);
    window.study = {
      times: watch.times,
      steps: () => ({ walking: walking.step, riding: riding.step }),
      turn,
      viewer,
      cameras,
      when,
      daylight,
      city,
      streamer,
      get terrain(){return terrain},
      pose,
      stand,
      landmarks,
      go: (id, year) => goBefore(siteOf(id), year),
      get map(){return map},
      get later(){return later},
      get burnt(){return burnt},
    };
    for (const name of workplaces.names) Object.defineProperty(window.study, name, { enumerable: true, get: () => workplaces.get(name) });
  }
  // Without a graphics card each picture takes long.
  if (viewer.software) daylight.patience = 60;
  // Whether there are shadows is a matter of the hour.
  relight(0);
  viewer.aim(pose);
  viewer.prepare([], true);
  // The tiles about the eye come while the card makes its programs.
  streamer.update(pose);
  // The town waits while nobody can see it.
  document.addEventListener("visibilitychange", () => { if (!document.hidden) last = performance.now(); });
  // The town of 1878, in the order in which one misses it, and then the engines. Each part joins
  // the scene when the card has its programs, or the next picture would wait for them.
  async function furnish() {
    entry?.says("Finishing the houses of 1878");
    if (!viewer.first) {
      await dawn();
      terrains.clear();
      survey();
    }
    const small = bytes(gablesOf(city)), stars = bytes(STARS).catch((e) => console.error(e));
    // Nothing waits for the face of the moon.
    picture(MOON).then((face) => { moon.show(face); invalidate(); }).catch((e) => console.error(e));
    if (back) await burnt.ask();
    gables.add(...unpack(await small, viewer.material).children);
    wind = plume(viewer.scene);
    const sky = await stars;
    if (sky) viewer.far.add(starMesh(sky));
    viewer.prepare();
    raised = true;
    invalidate();
  }
  async function ride() {
    entry?.says("Readying the engines");
    await made(engines());
    const railway = workplaces.open("railway", driving(driver)), bode = railway.town.find("bode");
    // The lake railway as a business, for whoever comes near her or either end of the line.
    workplaces.expect({
      name: "lakeline", has: (id) => id === "lakeline",
      needed: () => evening(when.now) && (railway.aboard === bode || bode.far < 300 || bode.yard.ends.some(({ table }) => { const [x, y] = bode.yard.tracks[0].at(table); return Math.hypot(pose.x - x, pose.y - y) < 500; })),
      load: () => import("./lakeline/lineWork.js"), make: ({ lineWorking }) => ({ lakeline: lineWorking(driver, railway) }),
    });
    workplaces.opened();
    viewer.prepare();
    const linked = !params.has("photo");
    if (linked) await railway.show(params.get("engine"));
    await workplaces.due(linked ? params.get("station") : null);
    if (linked && !railway.aboard) await workplaces.get("sawmill")?.show(params.get("station"));
  }
  // What a link has asked for.
  function lead() {
    if (params.has("photo")) {
      const i = photos.findIndex(q => q.letter === params.get("photo").toUpperCase());
      const match = params.get("spot")==="1" && !params.has("mark")
        ? spot.find(pose).find(m=>m.index===i) : null;
      const site = city.inventory.concat(district.early).find(s => s.id === params.get("outline") && s.parts);
      comparison.open(Math.max(0,i), params.get("mark"), false, match, site);
    }
    // ?map=S141 has the map open at a building.
    else if (params.has("map")) openMap({ site: params.get("map") });
    else if (params.has("site") && params.get("ui") !== "0" && !workplaces.busy) {
      const site = city.inventory.concat(pose.earlyMill ? district.early : [])
        .find(s => s.id === params.get("site") && s.parts);
      if (site) inspector.show(site);
    }
  }
  // The town after 1878 comes last. A street car, or a place in one of its houses, is nowhere
  // before that, so a link to one waits for it.
  const more = () => grow().catch((e) => {
    console.error(e);
    // Without its houses 1893 would be bare ground.
    if (!entry?.street) return;
    when.set(WALK);
    stand(landmarks[0]);
  }).finally(() => (grown = true));
  // Whoever comes for something of the town waits until it stands.
  if (LEADS.some((k) => params.has(k))) {
    await sight();
    await furnish();
    await ride();
    lead();
    if (entry && leadsLater()) await more();
  }
  await until(() => (entry?.card(viewer.left()), viewer.ready()), SHADERS);
  last = performance.now();
  // Here the first live picture is possible, of the sky, the ground, the water and the hills.
  frame(last);
  reveal();
  viewer.rest();
  arrive();
  try {
    if (!raised) {
      await pause();
      await furnish();
      // Of a later year one sees the streets and houses, and hardly the engines.
      if (when.goal < FROM) await ride().then(more);
      else await more().then(ride);
    } else if (!grown) await more();
    entry?.says("Matching the photographs");
    await sight();
  } finally {
    entry?.says("card");
    furnished = true; // Nobody waits for what did not come.
  }
}
// Links to something that stands, hangs or runs in the town.
const LEADS = ["photo", "spot", "map", "site", "engine", "station", "car", "outline", "mark"];
const leadsLater = () => !params.has("photo") && (params.has("car") || params.has("station") && !workplaces.busy);
// Ground, houses and all that floats and rolls after 1878. build.mjs sees whether they are there.
async function grow() {
  if (!LATER) return;
  entry?.says(when.goal < FROM ? "Planning the town after 1878" : `Planning the town of ${Math.floor(when.goal)}`);
  const earth = await import("./later/all.js"), old = terrain.raw;
  // These come while the town is being made.
  const ships = earth.records(), boats = earth.ferries().catch((error) => console.warn("No ferries", error)), cars = earth.streetcars().catch((error) => console.warn("No street cars", error));
  ships.catch(() => {});
  // The build has made the streets on the low grade of Mill Street, and for no fitted building.
  const phase = millPhase({ ...pose, photo: null }), fitted = Object.keys(city.fitParams).length > 0, ready = phase === LOWER && !fitted;
  const ground = await earth.createGround({ viewer, city, terrain: old, when, invalidate, phase, fitted, ready, begun: ready ? begun : null, opens: (streets) => (viewer.streets = streets).update(), risen: ([w, s, e, n]) => {
    // One stands on the new ground as soon as it lies there.
    if (pose.x > w && pose.x < e && pose.y > s && pose.y < n) land();
  } });
  // One can walk on the streets before the houses are ready.
  viewer.streets = ground;
  footing = earth.footing;
  terrains.clear();
  survey();
  ground.update();
  const town = await earth.createLater({ viewer, city, terrain: old, when, invalidate, laid: ground.laid, under: (x, y, year) => ground.top(x, y, year)?.z ?? (year ? viewer.first.height(x, y, year) : null) });
  const fleet = await earth.createFleet({ viewer, when, invalidate, list: await ships, height: (x, y) => ground.top(x, y)?.z ?? terrain.height(x, y) });
  const crossings = await boats;
  if (crossings) ferries = earth.createFerries({ viewer, when, fleet, ...crossings });
  const lines = await cars;
  const tramway = lines && workplaces.open("tramway", earth.riding({ ...driver, records: lines, fleet, height: earth.bedOf(ground.plan, (x, y) => old.height(x, y)) }));
  // The engines and cars of the later years, on whatever tracks lie at the date.
  workplaces.open("rails", driving(driver, earth.laterTrains({ ...driver, fleet, records: ground.records, bed: earth.bedOf(ground.plan, (x, y) => old.height(x, y)) })));
  earth.doors({ ...driver, rails: () => workplaces.get("rails")?.town, fleet, tracks: ground.plan.tracks }).forEach(workplaces.expect);
  // The rails take a tenth of a second, which no single picture has.
  const rails = tramway && spare.through(tramway.town.ahead(when.now, pose.x, pose.y, pose.zoom));
  await workplaces.due(params.has("photo") ? null : params.get("station"));
  await rails;
  fleet.settle();
  // Its shaders have to be there before it shows. The next picture would wait for them.
  viewer.prepare();
  entry?.says("card");
  await until(viewer.ready, SHADERS);
  later = viewer.later = earth.join(ground, town, fleet);
  terrains.clear();
  survey();
  land();
  prints = null;
  spare.through(footprints(city, later.records)).then((all) => (prints ??= all));
  map?.grown();
  // A link to a car waits for its rails.
  if (tramway && params.has("car") && !params.has("photo") && !workplaces.busy) tramway.show(params.get("car"));
  // So does a link to a place in the power house, the switchboard or the hotel, which came after the walk.
  for (const house of workplaces.having(params.get("station"))) if (!params.has("photo") && !aboard()) house.show(params.get("station"));
  invalidate();
  // A link to a photograph can name a later building, whose outline has to wait for its walls.
  const site = params.has("photo") && town.site(params.get("outline"));
  if (site) town.ready.then(() => comparison.follow(site));
}
init().catch((e) => {
  console.error(e);
  document.querySelector("main").classList.remove("waiting", "building");
  entry?.fail();
  $("loading").hidden = false;
  $("loading").textContent = "Unable to start the scene. Check WebGL 2 and reload this page.";
});

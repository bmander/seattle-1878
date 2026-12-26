import { MathUtils, Vector3 } from "three";
import { views as photos } from "./survey/controls.js";
import { approach, during } from "./approach.js";
import { townMap } from "./atlas/index.js";
import { footprints, sites1878 } from "./footprints.js";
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
import { spare, whole } from "./spare.js";
import { hiding } from "./hidden.js";
import { WALKING, aim, walkHit, landing, pixelOf } from "./hop.js";
import { TURN, dragged, easedZoom, wheeled, zoomed } from "./lens.js";
import { metres } from "./maths.js";
import { buildingInspector } from "./survey/inspector.js";
import { BEFORE, FRONTAGE, LOWER, millPhase, millSettings } from "./mill.js";
import { monitor } from "./monitor.js";
import { pacer, SHARES } from "./pace.js";
import { createFirst } from "./first/index.js";
import { heading, onward } from "./survey/photoGeometry.js";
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
import { starMesh } from "./stars.js";
import { soundControls } from "./sound.js";
import { stopwatch } from "./stopwatch.js";
import { spotList } from "./survey/spotList.js";
import { pointAt } from "./survey/pointing.js";
import { surveyUI } from "./survey/survey.js";
import { daylight, light } from "./daylight.js";
import { season } from "./season.js";
import { sunTrail } from "./sunTrail.js";
import { unpacking } from "./tables.js";
import { weather } from "./weather.js";
import { weatherGlass } from "./weatherGlass.js";
import { ribbon } from "./ribbon.js";
import { off } from "./switches.js";
import { WALK, evening, span, when } from "./time.js";
import { MILLED, REBUILT, START, START_HOUR } from "./years.js";
import { EXTRAS, FIRST_FILES, GONE_FILE, PICTURES, SIGHTINGS, gablesOf } from "./files.js";
import { begin, clear, prepare } from "./later/begin.js";
import { FROM } from "./later/ground/plan.js";
import { crew } from "./crew.js";
import { timeline } from "./timeline.js";
import { parseView, streetView, viewHash, viewZoom } from "./viewHash.js";
import { walkInput } from "./walkInput.js";
import { workplaces } from "./workplaces.js";

const { clamp } = MathUtils;
const $ = (id) => document.getElementById(id),
  canvas = $("world"),
  reducedMotion = matchMedia("(prefers-reduced-motion: reduce)"),
  params = new URLSearchParams(location.search);
let opening = globalThis.overture, comparison, behind, cameras, flight, inspector, wind, sounds, settings, face, years, hours, glass;
let viewer,
  driver,
  later,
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
  hands, // what a click and a drag do, see walkInput.js
  dirty = true,
  settle = 0,
  changed = true,
  last = 0,
  drew = false,
  running = false,
  grown = false,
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
function setZoom(value) {
  zoomTarget = zoomed(value);
  const button = $("walkZoom");
  button.hidden = zoomTarget === 1;
  button.textContent = zoomTarget.toFixed(2) + "×  ↺";
}
// The spot that was chosen. A date may move one off it, and another date back to it.
let spotted = [0, 0];
function position(x, y) {
  workplaces.leave();
  inspector?.close();
  spotted = [x, y];
  Object.assign(pose, { x, y, z: terrain.height(x, y) });
  dirty = changed = true;
}
function rotate(yaw, pitch) {
  Object.assign(pose, { yaw, pitch });
  dirty = true;
}
// Whether one drives an engine, a street car or the wagon.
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
  if (opening?.street) return; // The page says it already, with the corners of the later streets.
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
function goBefore(site, asked = when.now) {
  const all = allTown(), row = all.byId(site.id);
  if (!row) return;
  walkAgain();
  const year = during(row, asked);
  when.set(year);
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
function openMap(more = {}) {
  keys.clear();
  input.reset();
  map ??= townMap({
    city, photos, town: allTown, plan: () => later?.ground.plan ?? null, site: siteOf, corner: whereabouts,
    photo: (i, id, site) => comparison.open(i, id, false, null, site),
    stand(place, year) { walkAgain(year); stand(place); },
    visit(key, year) { walkAgain(year); visit(key); },
    go: goBefore,
    step(at, yaw, year) {
      walkAgain();
      when.set(year);
      const [x, y] = terrain.valid(...at) ? at : footing?.(terrain, ...at) ?? at;
      if (!Number.isFinite(terrain.height(x, y))) return;
      stand({ at: [x, y], look: [yaw ?? pose.yaw, 0] });
    },
    // A photograph keeps its own date.
    date(year) {
      if (pose.photo) return;
      hours.stop();
      when.set(year);
    },
  });
  map.open({ here: pose.photo ? behind.pose : pose, year: when.goal, ...more });
}
// A short glide from where the camera is now to wherever the pose is next.
function glide(distance) {
  if (!reducedMotion.matches) {
    flight = {
      hop: true,
      from: viewer.camera.clone(),
      t: null,
      duration: Math.min(480, 200 + 12 * distance),
      rise: Math.min(0.8, distance * 0.08),
    };
  }
}
function hop(x, y) {
  const distance = Math.hypot(x - pose.x, y - pose.y);
  glide(distance);
  // The town has had the time that the way would have taken on foot.
  when.pass(distance / WALKING);
  cameras.hover();
  position(x, y);
}
function move(dx, dy) {
  const n = Math.ceil(Math.hypot(dx, dy) / 0.14);
  for (let i = 0; i < n; i++) {
    const { x, y } = pose,
      u = x + dx / n,
      v = y + dy / n;
    // A new date can raise a house around the walker, who may then walk out of it.
    const inside = !terrain.valid(x, y);
    let target = [
      [u, v],
      [u, y],
      [x, v],
    ].find(([a, b]) => (x !== a || y !== b) &&
      (terrain.clear(x, y, a, b) || (inside && Number.isFinite(terrain.height(a, b)))));
    if (!target) break;
    position(...target);
  }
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
  if (opening) return;
  const hash = viewHash(pose.photo ? behind.pose : pose, aspect(), pose.photo ? behind.year : when.goal, when.evening ? null : when.hour);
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
    if (!grounds1878.has(phase)) grounds1878.set(phase, viewer.first.extend(extend(viewer.terrain, city, phase)));
    const town = grounds1878.get(phase);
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
  if (!pose.photo && !workplaces.busy) {
    // Streets rise under one's feet and wharves go. Once the years stand still one lands.
    const at = !flight && footing && year === when.goal ? footing(terrain, ...spotted) : null, [x, y] = at ?? [pose.x, pose.y], z = terrain.height(x, y);
    if (Number.isFinite(z)) Object.assign(pose, { x, y, z });
  }
  dirty = changed = true;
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

// What the walk does under the opening: its "first" picture, which readies the shaders, then it
// "builds" the town without a picture, then it draws the "whole" of it.
let under = null, nextBuild = 0;
function cover(step) {
  under = step;
  // Nobody sees or touches anything yet, so the building may take its time.
  spare.covered = step === "first" || step === "builds";
  dirty = changed = true;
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
  if (pose.photo) behind.passed += gone;
  else if (!opening) when.pass(gone);
  if ($("atlas").open || $("spotList").open) {last=now; workplaces.hold(now); requestAnimationFrame(frame); return;}
  const dt = clamp((now - last) * 0.001, 0, 0.35);
  last = now;
  // The date and the sky go by the same clock. A frame that hangs must not count as a slow one.
  const beat = clamp(dt, 0.001, 0.1), from = when.days;
  burnt.step();
  when.step(beat);
  if (sunTrail.step(beat, from)) invalidate();
  const turning = daylight.step(beat, !!pose.photo);
  // By itself the light moves on in small steps, which leave the rest of a still picture alone.
  if (turning && daylight.hurried) invalidate();
  if (season.step(!!pose.photo)) invalidate();
  const relit = turning && !dirty;
  if (!pose.photo) glass(when.at);
  viewer.calm = false;
  viewer.hurried = !!light.other.value && (turning && daylight.hurried || when.now !== when.goal);
  hours.run(dt);
  let k = (x) => +keys.has(x);
  const turn = k("arrowleft") - k("arrowright"),
    f = k("w") + k("arrowup") - k("s") - k("arrowdown"),
    r = k("d") - k("a");
  // Render the landing frame before walking on.
  const travelling = !!flight;
  if(flight) {
    // Without a graphics card every frame is late, and a flight goes by the clock.
    if(onward(flight, gone * 1000, viewer.software ? Infinity : undefined)) setFlight(null);
    invalidate();
  }
  if (!flight && !pose.photo && pose.zoom !== zoomTarget) {
    pose.zoom = easedZoom(pose.zoom, zoomTarget, dt);
    invalidate();
  }
  // Aboard an engine the levers have the keys, and the engine moves the eye.
  if (workplaces.step(dt, now)) invalidate();
  if (!travelling && turn) {
    rotate(pose.yaw + (turn * dt * TURN) / pose.zoom, pose.pitch);
  }
  if (!travelling && (f || r)) {
    const c = Math.cos(pose.yaw),
      sn = Math.sin(pose.yaw),
      d = (dt * (k("shift") ? 5.6 : 2.5)) / Math.max(1, Math.hypot(f, r));
    move(d * (c * f + sn * r), d * (sn * f - c * r));
  }
  if (under === "builds") {
    if (dirty && now >= nextBuild) {
      dirty = false;
      streamer.update(pose);
      viewer.aim(pose, flight, cameras);
      // What has come into the picture meets the card before the first one is drawn.
      viewer.prepare([], true);
      looks++;
      nextBuild = performance.now() + 100;
    }
  } else if (dirty || relit) {
    viewer.calm = !dirty;
    if (!aboard()) queueView();
    streamer.update(pose);
    if (pose.photo) comparison.retrace();
    if (changed || aboard() && now > nextRipple) updateUI();
    if (!pose.photo) years.draw();
    if (!pose.photo) face(pose.yaw);

    if (!$("cache").hidden) monitor(streamer, pose, invalidate);
    wind(dt, !!pose.photo || evening(when.now), when.now);
    const live = viewer.live = workplaces.lively;
    const fast =
      !!flight || streamer.stats.waiting > 0 && (!live || viewer.software) ||
      (!pose.photo && pose.zoom !== zoomTarget) ||
      !!(r || f || turn || input.active && !live) ||
      viewer.software && !!live;
    // Without a graphics card the picture in motion is as small as it may be.
    const next = off("size") || viewer.software || pose.photo && !flight ? null : fast ? walking : live ? riding : null;
    if (next !== pace) pace?.rest();
    pace = next;
    // A ride goes on without a rest. Between the few frames of an engine that stands, the picture is sharp.
    const step = pace === riding && !running ? 0 : pace?.step ?? 0;
    const share = fast ? SHARES[step] : step ? SHARES[step - 1] : false;
    viewer.draw(pose, +$("film").checked, share, flight, cameras);
    sounds.move();
    if (!pose.photo && !flight) inspector.draw();
    dirty = changed = false;
    looks++;
    drew = true;
    spare.drew();
    settle = share || viewer.hurried ? now + 180 : 0;
    nextRipple = now + 100;
    if (under === "first") cover("builds");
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
  $("walkZoom").onclick = () => setZoom(1);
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
  $("about").onclick = () => {
    input.reset();
    const ear = viewer.camera.position;
    const meters = Math.round(ear.distanceTo(mill[2].at));
    const cut = Math.round(millLevel(ear)), idle = Math.round(millLevel(ear, false));
    $("millEstimate").textContent = `From here, ${meters} m from Yesler’s saw, the mill alone would reach about ${cut} dBA during a cut and ${idle} dBA between cuts. We’ve modeled two engines at 55 and 86 rpm. Each releases steam twice per turn. Your playback volume is independent.`;
    $("notes").showModal();
  };
  for (let b of document.querySelectorAll(".close")) b.onclick = () => b.parentElement.close();
  $("film").onchange = invalidate;
  const ui = () => {
    const h = document.querySelector(".hud");
    inspector.close();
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
      if (flight || pose.photo || e.ctrlKey || e.metaKey || document.querySelector("dialog[open]")) return;
      if (!e.deltaY) return;
      e.preventDefault();
      setZoom(wheeled(zoomTarget, e, canvas.clientHeight));
    },
    { passive: false },
  );
  input = walkInput(canvas, (hands = {
    enabled: () => !flight && !pose.photo,
    hover: cameras.hover,
    zoom: () => pose.zoom,
    setZoom(value) {
      // Track finger spacing directly. Wheel and reset still ease in.
      setZoom(value);
      pose.zoom = zoomTarget;
      invalidate();
    },
    pan(dx, dy) {
      rotate(...dragged(pose, dx, dy, canvas.clientHeight));
    },
    pick(x, y, touch) {
      inspector.close();
      if (workplaces.busy) return null;
      // The picture of the threshold shows no frames of photographers. It gives no touch.
      if (touch !== null && cameras.enter(x, y, touch)) return null;
      const hit = walkHit(viewer, canvas, x, y);
      if (workplaces.pick(hit)) return null;
      // A later building or deck may stand before the town of 1878.
      const newer = later?.pick?.(aim(viewer, canvas, x, y));
      const front = newer && !(hit?.distance < newer.distance) ? newer : null;
      const dest = landing(front ? front.face && front : hit, terrain);
      if (!dest) {
        const site = front ? front.site : buildingAt(hit, city, pose.earlyMill);
        if (site) inspector.show(site, x);
      }
      return dest;
    },
    travel(dest) {
      if (Math.hypot(dest[0]-pose.x, dest[1]-pose.y) < 0.1) return;
      hop(...dest);
    },
  }));
  window.onkeydown = (e) => {
    if (opening && e.key.toLowerCase() !== "f") return;
    if(flight && !flight.hop)return;
    if (workplaces.press(e)) return;
    if (!e.repeat && e.key.toLowerCase() === "p" && !document.querySelector("dialog[open]")) {
      if(e.shiftKey)comparison.related();
      else $("photos").click();
      return;
    }
    if (e.metaKey || e.altKey || e.ctrlKey || document.querySelector("dialog[open]")) return;
    const k = e.key.toLowerCase();
    if (!pose.photo && e.target.closest?.("#building, #buildingPins, #settings") &&
        ["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) return;
    if (
      ["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "s", "a", "d", "shift"].includes(k)
    ) {
      e.preventDefault();
      keys.add(k);
      return;
    }
    if (!pose.photo && !aboard() && (years.key(e) || hours.key(e))) return;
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
    if (k === "escape") settings.close() || inspector.close();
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
// The walk takes the place of the opening. The picture of the threshold gives over what is under
// way there: a hand that turns, keys that are held, and what has been pressed.
function reveal() {
  if (!opening) return;
  const before = opening;
  opening = null;
  if (!viewer?.software) spare.share = undefined;
  cover(null);
  before.close({
    pose, keys, turn: rotate,
    zoom(value) {
      setZoom(value);
      pose.zoom = zoomTarget;
      invalidate();
    },
    press(way, twice) {
      const at = pixelOf(viewer, canvas, way), dest = at && hands.pick(...at, null);
      if (twice && dest) hands.travel(dest);
    },
  });
  queueView();
}
// While one looks about in that picture the walk turns along, and its building leaves the page
// the time for it.
function along({ yaw, pitch, zoom }) {
  rotate(yaw, pitch);
  setZoom(zoom);
  pose.zoom = zoomTarget;
  // Its pictures cost next to nothing, so more is left between them than in the walk.
  if (!viewer?.software) spare.share = 8;
  turned();
  spare.covered = false;
  spare.drew();
  clearTimeout(resting);
  resting = setTimeout(() => (spare.covered = under === "first" || under === "builds"), 250);
}
let resting = null;
// While the opening is on the screen the walk is made in slices, so that the town goes on
// growing. Without it nobody waits for a picture.
const made = (work) => opening ? spare.through(work) : whole(work);
const pause = async () => opening && new Promise((done) => setTimeout(done));
// Until something is so, but no longer than some milliseconds.
async function until(so, most) {
  for (const end = performance.now() + most; !so() && performance.now() < end;) await new Promise((done) => setTimeout(done, 20));
}
const SHADERS = 20000; // Milliseconds that the first pictures wait for the shaders at most.
// What one sees from where one stands has to be there before the walk shows: so many metres
// around, less for somebody who cannot wait. Whoever looks about in the picture of the threshold
// sees the whole town already, and none of it may be missing in the walk.
const ROUND = 400, CLOSE = 150;
const BUILDS = 0.45, DRAWS = 0.95; // the shares of the building from which these two stages go
// more() starts the town after 1878, for which only a view that needs it waits here.
async function arrive(more, linked) {
  const reach = () => !opening.street ? ROUND : opening.hurried ? CLOSE : Infinity;
  const next = () => new Promise((done) => setTimeout(done, 60));
  let end = Infinity, most = 0;
  const awaited = () => linked || when.goal >= FROM;
  const built = () => when.goal < FROM ? !linked || grown : grown && (!later || later.settled(reach()));
  const there = () => !streamer.stats.waiting && burnt.settled && built();
  // Far streets go on asking for a new picture while they are built. They do not hold up the
  // walk: it counts that nothing near is missing after another look.
  let looked = looks;
  for (let calm = 0; calm < 2 && !$("atlas").open && performance.now() < end; await next()) {
    // The address can change to a later year meanwhile.
    if (awaited()) more();
    if (!there()) calm = 0;
    else if (!dirty || looks > looked) calm++;
    looked = looks;
    // Whatever goes wrong, one has to get in.
    if (awaited() && !grown) continue;
    end = Math.min(end, performance.now() + 45000);
    if (!awaited()) continue;
    const left = later?.left(ROUND) ?? 0, share = (n) => BUILDS + (DRAWS - BUILDS) * (1 - n / most);
    most = Math.max(most, left, 1);
    opening.built(share(left), share(Math.max(0, left - 1)));
  }
  opening.built(DRAWS, 1, "Drawing the first view");
  await until(viewer.ready, SHADERS);
  // The page stands still for the next picture, so the words have to be there before.
  await next();
  // What is new for the graphics card holds up nothing later if it is drawn once now.
  cover("whole");
  for (const before = looks; dirty && looks === before;) await next();
  // Somebody who has turned meanwhile gets another one, but need not stop for it.
  if (opening.street) await until(() => !dirty, 600);
  reveal();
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
const readGone = () => read("meshes", GONE_FILE);
const readers = { "grounds.bin": "meshes", "coast/base.bin": "meshes", "distance/beacon.gz": "hill" };
async function init() {
  settings = settingsMenu();
  inventoryPanel();
  face = opening?.dial ?? compass($("compass"));
  if (params.get("ccd") === "0") $("film").checked = false;
  // The opening is on the screen already, unless the link leaves it out.
  $("loading").hidden = !!opening;
  if (opening) cover("builds");
  if (opening?.street) opening.follow(along);
  // Without the opening and without a link the walk begins in 1878.
  const first = asked(location), back = (first.linked || opening ? first.year : WALK) < REBUILT;
  // The crew lays out the later town meanwhile, as the build has it. See grow().
  const crewed = LATER && first.year >= FROM && { ready: true, phase: LOWER };
  if (crewed) (begun = begin(crew, crewed)).then(clear).catch(() => {});
  // The card gets its first work while the files are on their way.
  const painting = pause().then(() => made(paint(canvas)));
  const files = FIRST_FILES.map((u) => (readers[u] ? read(readers[u], u) : bytes(u)));
  // The crew takes what is unpacked already as it is, and need not wait for the rest.
  const wanted = FIRST_FILES.flatMap((name, i) => (/base|ranges/.test(name) ? [] : [files[i].then((data) => [name, data])]));
  if (begun) Promise.all(wanted).then((had) => prepare(crew, crewed, Object.fromEntries(had))).catch(() => {});
  let [painted, gone, grounds, base, info, shore, ranges, slope, early, probe, roads, hourly, stars] = await Promise.all([
    painting,
    back ? readGone() : null,
    ...files,
    ...PICTURES.map(picture),
    ...EXTRAS.map((u) => bytes(u).catch((e) => console.error(e))),
  ]);
  opening?.built(0, 0.15, "Raising the hills and the woods");
  weather(hourly);
  // Whoever comes for a building or a photograph waits for what the photographs show. For all
  // others that comes after the walk.
  let sighted = null;
  const sight = () => sighted ??= bytes(SIGHTINGS).then((seen) => loadSightings(JSON.parse(new TextDecoder().decode(seen)))).catch((e) => console.error(e));
  if (["photo", "map", "site", "spot"].some((k) => params.has(k))) await sight();
  city = await made(unpacking(info));

  prepareFits(city,params);
  // Only now one knows the date of a photograph. A list of photographs looks at the town of
  // many years, and a fit of one's own goes by the corners of all of it.
  if (!gone && (city.fitGeometry || params.get("spot") === "1" || params.has("photo") && !(city.cameras?.[params.get("photo").toUpperCase()]?.best >= REBUILT))) gone = await readGone();
  await opening?.shown;
  viewer = await made(createViewer(canvas, painted, grounds, shore, ranges, probe, roads, slope, city));
  viewer.prepare();
  opening?.built(0.15, 0.3);
  if (stars) viewer.far.add(starMesh(stars));
  const district=city.place.millPhases;
  Object.assign(pose,millSettings(params,district));
  $("millPhase").value=pose.earlyMill?"early":"later";
  $("millGrade").value=pose.lowGrade?"low":"high";
  block = await made(townOf(base, gone, city, viewer.material));
  viewer.scene.add(block.group);
  await pause();
  viewer.first = await made(createFirst(early, viewer));
  await pause();
  const gables=unpack(await bytes(gablesOf(city)),viewer.material);
  wind = plume(viewer.scene);
  streamer = stream(viewer, city, invalidate, block, gables);
  await pause();
  const walls = hiding(block.mesh("base"));
  burnt = rest({
    needed: () => Math.min(when.now, when.goal) < REBUILT,
    fetch: () => readGone().catch((error) => {
      // The date does not wait for what may never come.
      when.hold(-Infinity);
      throw error;
    }),
    async show(more) {
      block = await spare.through(wholeTown(base, more), { urgent: true });
      base = null;
      streamer.renew(block);
      walls.over(block.mesh("base"));
      sounds.renew();
      when.hold(-Infinity);
    },
  });
  if (gone) burnt.done(), (base = gone = null);
  else when.hold(REBUILT);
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
      if (!site.later && site.life && span(site.life)[1] <= REBUILT) await burnt.ask();
      return sightedBy(site, photos, (site, photo) => outline.trace(site, photo, 120));
    }, {
      go: (site) => goBefore(site),
      map: (site) => openMap({ site: site.id, from: pose.photo }),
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
      zoom(value) {
        setZoom(value);
        pose.zoom = zoomTarget;
        $("walkZoom").hidden = true;
      },
      stand(at, yaw) {
        if (!at) return visit("wharf");
        position(...at);
        rotate(yaw, -0.05);
      },
    },
  };
  await made(engines());
  const railway = workplaces.open("railway", driving(driver)), milled = (year) => year >= MILLED[0] && year < MILLED[1];
  workplaces.expect({
    name: "mill", needed: () => milled(when.now) || milled(when.goal),
    load: () => import("./mill/order.js"), make: ({ order }) => order(driver),
  });
  // Another floor may have come under one's feet.
  workplaces.opened = () => (survey(), invalidate());
  for (const q of photos) q.when = city.cameras?.[q.letter];
  hours = ribbon();
  glass = weatherGlass();
  // What stands above the footer asks for its height. It has none while it is hidden.
  const footer = document.querySelector("footer");
  new ResizeObserver(() => {
    if (footer.offsetHeight) document.querySelector("main").style.setProperty("--foot", innerHeight - footer.getBoundingClientRect().top + "px");
  }).observe(footer);
  years = timeline({ photos, cameras: city.cameras, position: () => pose });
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
  );
  comparison = surveyUI(
    (q,fly) => {
      keys.clear();
      input.reset();
      if (!pose.photo) behind = { pose: { ...pose }, year: when.goal, site: inspector.site, passed: 0 };
      hours.stop();
      const [x, y, z] = q.cam;
      Object.assign(pose, { x, y, z, yaw: heading(q), photo: q });
      // The town as it stood when the photograph was taken.
      when.set(city.cameras?.[q.letter]?.best ?? WALK);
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
  if (opening?.street) {
    when.set(START);
    atHour(START_HOUR);
    stand(threshold);
    along(opening.pose);
  }
  visit(params.get("place"));
  if (params.has("year")) when.set(+params.get("year"));
  else if (pose.earlyMill) when.set(BEFORE);
  if (params.has("hour")) atHour(+params.get("hour"));
  years.show();
  restoreView(true);
  if (!params.has("photo")) railway.show(params.get("engine"));
  await workplaces.due();
  if (!params.has("photo") && !railway.aboard) workplaces.get("sawmill")?.show(params.get("station"));
  updateUI();
  queueView();
  window.addEventListener("hashchange", () => restoreView());
  // A copy from the address bar can precede the next animation frame.
  window.addEventListener("blur", () => {
    queueView();
    writeView();
  });
  window.addEventListener("pagehide", writeView);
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
  const resize = () => {
    viewer.resize();
    invalidate();
  };
  new ResizeObserver(resize).observe(canvas);
  canvas.addEventListener("webglcontextrestored", resize);
  sounds.start();
  $("loading").hidden = true;
  opening?.built(0.3, 0.4, "Laying out the streets");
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
  // Without a graphics card pictures are few, and each leaves more time.
  if (viewer.software) {
    spare.share = 40;
    daylight.patience = 60;
  }
  // Whether there are shadows is a matter of the hour.
  daylight.step(0, !!pose.photo);
  viewer.aim(pose);
  viewer.prepare([], true);
  // The tiles about the eye come while the card makes its programs.
  streamer.update(pose);
  // The town waits while nobody can see it.
  document.addEventListener("visibilitychange", () => { if (!document.hidden) last = performance.now(); });
  // The town after 1878 comes once the first picture is there. Under the opening nobody sees
  // that one, and the shaders for it may take their time. A view of an earlier year does not
  // wait for it: then it comes when the walk shows.
  let growing = null;
  const more = () => growing ??= grow().catch((e) => {
    console.error(e);
    // Without its houses 1893 would be bare ground.
    if (!opening?.street) return;
    when.set(WALK);
    stand(landmarks[0]);
  }).finally(() => {
    grown = true;
    opening?.built(BUILDS, BUILDS + 0.05, "Building the streets and houses");
  });
  const linked = leadsLater();
  if (opening) {
    if (linked || when.goal >= FROM) more();
    await until(viewer.ready, SHADERS);
  }
  last = performance.now();
  frame(last);
  const walks = () => (viewer.rest(), sight(), setTimeout(more, 60));
  if (opening) arrive(more, linked).finally(walks);
  else walks();
}
// Whether the link goes to something of the town after 1878 whatever its date: a street car, a
// place in one of the later houses, or the outline of a later building. See the end of grow().
// The map has all years, and the walk does not show until it is closed.
function leadsLater() {
  if (params.has("photo")) return params.has("outline") && !siteOf(params.get("outline"));
  return params.has("map") || params.has("car") || params.has("station") && !workplaces.busy;
}
// Ground, houses and all that floats and rolls after 1878. build.mjs sees whether they are there.
async function grow() {
  if (!LATER) return;
  const earth = await import("./later/all.js"), old = terrain.raw;
  // The build has made the streets on the low grade of Mill Street, and for no fitted building.
  const phase = millPhase({ ...pose, photo: null }), fitted = Object.keys(city.fitParams).length > 0, ready = phase === LOWER && !fitted;
  const ground = await earth.createGround({ viewer, city, terrain: old, when, invalidate, phase, fitted, ready, begun: ready ? begun : null, opens: (streets) => (viewer.streets = streets).update(), risen: ([w, s, e, n]) => {
    // One stands on the new ground as soon as it lies there.
    if (pose.x > w && pose.x < e && pose.y > s && pose.y < n) redate(when.now);
  } });
  // One can walk on the streets before the houses are ready.
  viewer.streets = ground;
  footing = earth.footing;
  terrains.clear();
  survey();
  ground.update();
  opening?.built(0.4, BUILDS);
  const town = await earth.createLater({ viewer, city, terrain: old, when, invalidate, laid: ground.laid, under: (x, y, year) => ground.top(x, y, year)?.z ?? (year ? viewer.first.height(x, y, year) : null) });
  const fleet = await earth.createFleet({ viewer, when, invalidate, height: (x, y) => ground.top(x, y)?.z ?? terrain.height(x, y) });
  const lines = await earth.streetcars().catch((error) => console.warn("No street cars", error));
  const tramway = lines && workplaces.open("tramway", earth.riding({ ...driver, records: lines, fleet, height: earth.bedOf(ground.plan, (x, y) => old.height(x, y)) }));
  earth.doors(driver).forEach(workplaces.expect);
  await workplaces.due(params.has("photo") ? null : params.get("station"));
  later = viewer.later = earth.join(ground, town, fleet);
  terrains.clear();
  survey();
  fleet.settle();
  viewer.prepare([...ground.looks, ...town.looks]);
  redate(when.now);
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
  if (opening?.street) opening.fail();
  else reveal();
  $("loading").hidden = false;
  $("loading").textContent = "Unable to start the walk. Check WebGL 2 and reload this page.";
});

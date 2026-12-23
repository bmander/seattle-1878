import { Vector3, TextureLoader } from "three";
import { photos } from "./controls.js";
import { showMap } from "./atlas.js";
import { buildingAt } from "./buildings.js";
import { bytes, unpack, stream, extend } from "./city.js";
import { mill, millLevel } from "./evening.js";
import { prepareFits } from "./fitWalk.js";
import { funnels } from "./funnels.js";
import { walkHit, landing } from "./hop.js";
import { buildingInspector } from "./inspector.js";
import { point as routePoint, stops, delta, clamp } from "./itinerary.js";
import { millPhase, millSettings } from "./mill.js";
import { monitor } from "./monitor.js";
import { placeName } from "./placeName.js";
import { findPlace } from "./places.js";
import { createViewer } from "./scene.js";
import { outlines } from "./silhouette.js";
import { plume } from "./smoke.js";
import { soundControls } from "./sound.js";
import { spotList } from "./spotList.js";
import { surveyUI } from "./survey.js";
import { parseView, viewHash, viewZoom } from "./viewHash.js";
import { walkInput } from "./walkInput.js";
import { walks } from "./walks.js";

const $ = (id) => document.getElementById(id),
  canvas = $("world"),
  touchScreen = matchMedia("(pointer: coarse)"),
  reducedMotion = matchMedia("(prefers-reduced-motion: reduce)"),
  params = new URLSearchParams(location.search);
let comparison, oldPose, cameras, flight, inspector, wind, moveListener;
let viewer,
  city,
  streamer,
  terrain,
  s = 0,
  playing = false,
  rate = 1,
  effect = +(params.get("ccd") !== "0"),
  pose = { walk: true, zoom: 1 },
  zoomTarget = 1,
  keys = new Set(),
  crumbs = [],
  input,
  dirty = true,
  settle = 0,
  following = true,
  changed = true,
  last = 0;
function invalidate() {
  dirty = true;
}
function flyTo(target, animate) {
  const from = viewer.camera;
  const distance = from.position.distanceTo(target);
  flight = animate && !reducedMotion.matches
    ? { from: from.clone(), start: null, duration: 540 + Math.min(650, distance * 5), t: 0 }
    : null;
  document.querySelector("main").classList.toggle("inFlight", !!flight);
}
function setZoom(value) {
  zoomTarget = Math.abs(value - 1) < 1e-6 ? 1 : clamp(value, 0.65, 5);
  const button = $("walkZoom");
  button.hidden = zoomTarget === 1;
  button.textContent = zoomTarget.toFixed(2) + "×  ↺";
}
function restart() {
  setZoom(1);
  pose.zoom = 1;
  jump(0);
}
function position(x, y) {
  inspector?.close();
  Object.assign(pose, { x, y, z: terrain.height(x, y) });
  dirty = changed = true;
}
function rotate(yaw, pitch) {
  Object.assign(pose, { yaw, pitch });
  dirty = true;
}
// The guided walk in hand, its line of points and its length in metres.
let trip = "",
  walk = walks.get(trip),
  route = walk.route(),
  total = route.at(-1)[2];
const along = (m) => (walk.back ? total - m : m);
const point = (m) => routePoint(along(m), route);
const focus = (m) => walk.focus(route, m);
function chooseWalk(name, m = 0) {
  const { group } = walk;
  pose.gardens = false;
  trip = name;
  walk = walks.get(name);
  route = walk.route(city);
  total = route.at(-1)[2];
  // Suggest a photograph from the new district on entering it.
  if (walk.photo) comparison?.preferred(walk.photo);
  else if (walk.group === "hill" && group !== "hill") comparison?.preferred("U");
  else if (walk.group === "main" && !["main", "cherry"].includes(group)) comparison?.preferred("A");
  $("seek").max = total;
  const [from, to] = walk.ends;
  document.querySelector("#caption span:first-child").textContent = from;
  document.querySelector("#caption span:last-child").textContent = to;
  const marks = walk.marks?.() ?? route.map((p) => along(p[2]));
  $("dots").replaceChildren(
    ...marks.map((m) => {
      const dot = document.createElement("i");
      dot.style.left = (100 * m) / total + "%";
      return dot;
    }),
  );
  seek(m);
}
function jump(m) {
  chooseWalk("", m);
}
function seek(m) {
  if (flight?.hop) flight = null;
  crumbs = [];
  s = clamp(m, 0, total);
  play(false);
  position(...point(s));
  rotate(...focus(s));
  updateUI();
}
// Start a guided walk partway along, or stand at one of the named views.
function visit(key, m = 0) {
  const place = findPlace(key, city.place);
  if (!place) return;
  chooseWalk(place.walk ?? "", place.join ?? m);
  if (place.gardens) pose.gardens = true;
  if (place.at) {
    crumbs = [point(s), ...(place.via ?? [])];
    position(...place.at);
  }
  if (place.look) rotate(...place.look);
  if (place.lens) {
    const { least, tangent } = place.lens;
    const field = (2 * Math.atan(aspect() * tangent) * 180) / Math.PI;
    setZoom(viewZoom(pose, aspect(), Math.max(least, field)));
    pose.zoom = zoomTarget;
  }
  if (place.photo) comparison?.preferred(place.photo);
  updateUI();
}
function play(on) {
  playing = on;
  following = true;
  $("go").querySelector("span").textContent = on
    ? "Pause"
    : crumbs.length
      ? "Resume"
      : s >= total
        ? walk.finish
        : s === 0
          ? walk.begin
          : "Resume";
  $("go")
    .querySelector("path")
    .setAttribute("d", on ? "M7 5H10V19H7Z M14 5H17V19H14Z" : "M7 4L19 12 7 20Z");
}
function toggle() {
  if (!playing && s >= total && !crumbs.length) chooseWalk(walk.next);
  play(!playing);
}
function updateUI() {
  $("seek").value = s;
  $("fill").style.width = (100 * s) / total + "%";
  let remaining = total - s;
  for (let i = 0; i < crumbs.length; i++) {
    const [x, y] = crumbs[i],
      [a, b] = crumbs[i + 1] || [pose.x, pose.y];
    remaining += Math.hypot(x - a, y - b);
  }
  $("remaining").textContent = remaining <= 0 ? "Arrived" : Math.ceil(remaining) + " m left";
  document.querySelector("h1").textContent = placeName(pose, terrain, walk.group === "boards" && !crumbs.length);
  if (touchScreen.matches && !crumbs.length && s < total) {
    $("note").textContent = "Drag to look   ·   Pinch to zoom   ·   Double-tap ground to hop";
    return;
  }
  $("note").textContent = playing
    ? crumbs.length
      ? "Retracing steps to the route"
      : following
        ? "Drag to look   ·   Scroll to zoom   ·   Space to pause"
        : "Looking around   ·   Home to follow the route"
    : crumbs.length
      ? "Exploring freely   ·   Resume to return to the route"
      : s >= total
        ? walk.arrived
        : "Click a building for research   ·   Double-click ground to hop   ·   WASD to move   ·   Drag to look   ·   Scroll to zoom";
}
function hop(x, y) {
  const from = viewer.camera;
  const distance = Math.hypot(x - pose.x, y - pose.y);
  if (!reducedMotion.matches) {
    flight = {
      hop: true,
      from: from.clone(),
      start: null,
      t: 0,
      duration: Math.min(480, 200 + 12 * distance),
      rise: Math.min(0.8, distance * 0.08),
    };
  }
  cameras.hover();
  position(x, y);
}
function move(dx, dy) {
  const n = Math.ceil(Math.hypot(dx, dy) / 0.14);
  for (let i = 0; i < n; i++) {
    const { x, y } = pose,
      u = x + dx / n,
      v = y + dy / n;
    let target = [
      [u, v],
      [u, y],
      [x, v],
    ].find(([a, b]) => (x !== a || y !== b) && terrain.clear(x, y, a, b));
    if (!target) break;
    if (
      crumbs.length < 2 ||
      crumbs.at(-1).hop ||
      !terrain.clear(...crumbs.at(-2), ...target) ||
      Math.hypot(x - crumbs.at(-2)[0], y - crumbs.at(-2)[1]) > 3
    )
      crumbs.push([x, y]);
    else crumbs[crumbs.length - 1] = [x, y];
    position(...target);
  }
  if (playing || crumbs.length) play(false);
}
function guide(dt) {
  let step = dt * 1.65 * rate;
  while (step > 0 && crumbs.length) {
    // The hop may have crossed a fence or switched boardwalk levels.
    // Reverse that leg as a hop so the guide avoids solid geometry.
    if (crumbs.at(-1).hop) {
      hop(...crumbs.pop());
      return;
    }
    let [x, y] = crumbs.at(-1),
      u = x - pose.x,
      v = y - pose.y,
      r = Math.hypot(u, v);
    if (r <= step) {
      position(x, y);
      crumbs.pop();
      step -= r;
    } else {
      position(pose.x + (u * step) / r, pose.y + (v * step) / r);
      step = 0;
    }
  }
  if (step > 0) {
    s = Math.min(total, s + step);
    position(...point(s));
  }
  if (following) {
    let [az, el] = crumbs.length
      ? [Math.atan2(crumbs.at(-1)[1] - pose.y, crumbs.at(-1)[0] - pose.x), 0]
      : focus(s);
    let k = 1 - Math.exp(-dt * (4 + rate * 0.7));
    rotate(pose.yaw + k * delta(az - pose.yaw), pose.pitch + k * (el - pose.pitch));
  }
  if (s >= total && !crumbs.length) {
    if (following) rotate(...focus(total));
    play(false);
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
    history.replaceState(history.state, "", pendingHash);
  } catch (error) {
    // Embedded and background documents can lose access to History.
    if (error.name !== "SecurityError") throw error;
  }
}
function queueView() {
  const hash = viewHash(pose.photo ? oldPose : pose, aspect(), trip, s);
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

function restoreView() {
  clearTimeout(hashTimer);
  hashTimer = pendingHash = null;
  const view = parseView(location.hash);
  if (!view || !terrain.valid(view.x, view.y) || !Number.isFinite(terrain.height(view.x, view.y))) return;
  if ($("spotList").open) $("spotList").close();
  if (pose.photo) comparison.close();
  if ($("atlas").open) $("atlas").close();
  flight = null;
  document.querySelector("main").classList.remove("inFlight");
  keys.clear();
  input.reset();
  if (view.trip !== undefined) {
    if (trip !== view.trip || Math.abs(s - view.distance) > .00051)
      chooseWalk(view.trip, view.distance);
    pose.gardens = view.gardens;
  }
  // Preserve a named side trip's waypoints. A link off the guided route
  // can skip an obstacle, so Resume may need a hop back to the route.
  const { x, y } = view;
  if (Math.hypot(pose.x-x, pose.y-y) > .001) {
    const start = point(s);
    crumbs = Math.hypot(start[0]-x, start[1]-y) < .001 ? [] :
      [Object.assign(start, {hop: !terrain.clear(...start, x, y)})];
    position(x, y);
  }
  play(false);
  rotate(view.yaw, view.pitch);
  setZoom(viewZoom(pose, aspect(), view.fov));
  pose.zoom = zoomTarget;
  changed = true;
}

let nextRipple = 0;
function frame(now) {
  if ($("atlas").open || $("spotList").open) {last=now; requestAnimationFrame(frame); return;}
  const dt = clamp((now - last) * 0.001, 0, 0.35);
  last = now;
  let k = (x) => +keys.has(x);
  const turn = k("arrowleft") - k("arrowright"),
    f = k("w") + k("arrowup") - k("s") - k("arrowdown"),
    r = k("d") - k("a");
  // Render the landing frame before retracing another hop.
  const travelling = !!flight;
  if(flight) {
    flight.start ??= now;
    flight.t = Math.min(1,(now-flight.start)/flight.duration);
    if(flight.t>=1) {
      flight=null;
      document.querySelector('main').classList.remove('inFlight');
    }
    invalidate();
  }
  // Ease in log focal length so a wheel notch has the same relative
  // effect at any magnification. Keep the guide moving independently.
  if (!flight && !pose.photo && pose.zoom !== zoomTarget) {
    const gap = Math.log(zoomTarget / pose.zoom);
    pose.zoom =
      Math.abs(gap) < 0.001 || dt > 0.12
        ? zoomTarget
        : pose.zoom * Math.exp(gap * (1 - Math.exp(-dt * 21)));
    invalidate();
  }
  if (!travelling && turn) {
    rotate(pose.yaw + (turn * dt * 1.7) / pose.zoom, pose.pitch);
    following = false;
  }
  if (!travelling && (f || r)) {
    const c = Math.cos(pose.yaw),
      sn = Math.sin(pose.yaw),
      d = (dt * (k("shift") ? 5.6 : 2.5)) / Math.max(1, Math.hypot(f, r));
    move(d * (c * f + sn * r), d * (sn * f - c * r));
  } else if (!travelling && playing) guide(dt);
  if (dirty) {
    queueView();
    streamer.update(pose);
    if (pose.photo) comparison.retrace();
    if (changed) updateUI();

    if (!$("cache").hidden) monitor(streamer, pose, invalidate, city);
    wind(dt);
    const fast =
      !!flight || streamer.stats.waiting > 0 ||
      playing ||
      (!pose.photo && pose.zoom !== zoomTarget) ||
      !!(r || f || turn || input.active || seekActive);
    viewer.draw(pose, effect, fast, flight, cameras);
    moveListener?.();
    if (!pose.photo && !flight) inspector.draw();
    dirty = changed = false;
    settle = fast ? now + 180 : 0;
    nextRipple = now + 100;
  } else if ((settle && now >= settle) ||
      (!settle && !pose.photo && !flight && !playing && !viewer.software &&
       now >= nextRipple && !reducedMotion.matches && terrain.nearCreek(pose.x,pose.y,11))) {
    // Animate just the view on the banks, leaving tile streaming idle.
    viewer.draw(pose, effect, false, null, cameras);
    settle = 0;
    nextRipple = now + 100;
  }
  requestAnimationFrame(frame);
}
let seekActive = false;
function wire() {
  $("go").disabled = false;
  $("go").onclick = toggle;
  $("reset").onclick = restart;
  $("walkZoom").onclick = () => setZoom(1);
  $("speed").onclick = () => {
    rate = rate === 1 ? 3 : rate === 3 ? 8 : rate === 8 ? 16 : 1;
    $("speed").textContent = rate + "×";
  };
  $("seek").max = total;
  $("seek").oninput = (e) => {
    seek(+e.target.value >= total - 0.06 ? total : +e.target.value);
  };
  $("seek").onpointerdown = () => (seekActive = true);
  $("seek").onlostpointercapture = () => {
    seekActive = false;
    invalidate();
  };
  stops.forEach(([d, title], i) => {
    const b = document.createElement("button");
    b.innerHTML = "<b>0" + (i + 1) + "</b>" + title;
    b.onclick = () => {
      $("atlas").close();
      jump(d);
    };
    $("stops").appendChild(b);
  });
  document.querySelectorAll("[data-place]").forEach(
    (b) =>
      (b.onclick = () => {
        $("atlas").close();
        visit(b.dataset.place);
      }),
  );
  // A map launch link should stop reopening the map once we resume walking.
  if (params.has("map")) $("atlas").addEventListener("close", () => {
    const url = new URL(location.href);
    url.searchParams.delete("map");
    if (params.get("map") === "register") url.searchParams.delete("site");
    history.replaceState(history.state, "", url);
  }, { once: true });
  $("map").onclick = () => {
    play(false);
    keys.clear();
    input.reset();
    showMap(pose, city, jump, (i, id, site) => comparison.open(i, id, false, null, site), visit);
  };
  const overlay = () => {
    const el = $("cache");
    el.hidden = !el.hidden;
    $("live").textContent = el.hidden ? "Show live tile map" : "Hide live tile map";
    invalidate();
  };
  $("cache").onclick = overlay;
  $("live").onclick = () => {
    overlay();
    $("atlas").close();
  };
  if (params.get("tiles") === "1") overlay();
  $("about").onclick = () => {
    play(false);
    input.reset();
    const ear = viewer.camera.position;
    const meters = Math.round(ear.distanceTo(mill[2].at));
    const cut = Math.round(millLevel(ear)), idle = Math.round(millLevel(ear, false));
    $("millEstimate").textContent = `From here, ${meters} m from Yesler’s saw, the mill alone would reach about ${cut} dBA during a cut and ${idle} dBA between cuts. We’ve modeled two engines at 55 and 86 rpm. Each releases steam twice per turn. Your playback volume is independent.`;
    $("notes").showModal();
  };
  for (let b of document.querySelectorAll(".close")) b.onclick = () => b.parentElement.close();
  $("film").onclick = () => {
    effect = 1 - effect;
    $("film").textContent = "Camera effect " + (effect ? "on" : "off");
    invalidate();
  };
  const ui = () => {
    const h = document.querySelector(".hud");
    inspector.close();
    h.hidden = !h.hidden;
    $("fade").hidden = h.hidden;
    $("show").hidden = !h.hidden;
    invalidate();
  };
  $("hide").onclick = () => {
    $("notes").close();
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
      // Browsers report mouse wheels and trackpads in lines, pages or pixels.
      const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? canvas.clientHeight : 1;
      if (!e.deltaY) return;
      e.preventDefault();
      setZoom(zoomTarget * Math.exp(-0.0016 * e.deltaY * unit));
    },
    { passive: false },
  );
  input = walkInput(canvas, {
    enabled: () => !flight && !pose.photo && pose.walk,
    hover: cameras.hover,
    zoom: () => pose.zoom,
    setZoom(value) {
      // Track finger spacing directly. Wheel and reset still ease in.
      setZoom(value);
      pose.zoom = zoomTarget;
      invalidate();
    },
    pan(dx, dy) {
      const k = 1.68 / (Math.max(385, canvas.clientHeight) * pose.zoom);
      rotate(pose.yaw + dx*k, clamp(pose.pitch + dy*k, -1.3, 1.32));
      following = false;
      if (playing) updateUI();
    },
    pick(x, y, touch) {
      inspector.close();
      if (cameras.enter(x, y, touch)) return null;
      const hit = walkHit(viewer, canvas, x, y);
      const dest = landing(hit, terrain);
      if (!dest) {
        const site = buildingAt(hit, city, pose.earlyMill);
        if (site) {
          if (playing) play(false);
          inspector.show(site, x);
        }
      }
      return dest;
    },
    travel(dest) {
      if (Math.hypot(dest[0]-pose.x, dest[1]-pose.y) < 0.1) return;
      crumbs.push(Object.assign([pose.x, pose.y], {hop:true}));
      play(false);
      hop(...dest);
    },
  });
  window.onkeydown = (e) => {
    if(flight && !flight.hop)return;
    if (!e.repeat && e.key.toLowerCase() === "p" && !document.querySelector("dialog[open]")) {
      if(e.shiftKey)comparison.related();
      else $("photos").click();
      return;
    }
    if (e.metaKey || e.altKey || e.ctrlKey || document.querySelector("dialog[open]")) return;
    const k = e.key.toLowerCase();
    if (!pose.photo && e.target.closest?.("#building, #buildingPins") &&
        [" ", "arrowup", "arrowdown", "arrowleft", "arrowright", "home", "end"].includes(k)) return;
    if (
      ["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "s", "a", "d", "shift"].includes(k)
    ) {
      e.preventDefault();
      keys.add(k);
      return;
    }
    if (e.repeat) return;
    if (k === " " && (e.target === $("spotPhotos") || e.target === $("sound"))) return;
    if (k === " ") {
      e.preventDefault();
      toggle();
    }
    if (k === "home" && !pose.photo) {
      e.preventDefault();
      following = true;
      if (!playing && !crumbs.length) rotate(...focus(s));
      updateUI();
    }
    if (k === "m") $("map").click();
    if (k === "t") overlay();
    if (k === "r") restart();
    if (k === "0") setZoom(1);
    if (k === "c") $("film").click();
    if (k === "f" && !$("expand").hidden) $("expand").click();
    if (k === "h") ui();
    if (k === "escape") { inspector.close(); play(false); }
    if (+k >= 1 && +k <= 8) jump(stops[+k - 1][0]);
  };
  window.onkeyup = (e) => keys.delete(e.key.toLowerCase());
  window.onblur = () => {
    keys.clear();
    input.reset();
  };
  document.onvisibilitychange = () => {
    if (document.hidden) play(false);
  };
  if (params.get("ui") === "0") ui();
}
async function init() {
  const [grounds, base, info, shore, ranges, slope, probe] = await Promise.all([
    ...[
      "grounds.bin",
      "coast/base.bin",
      "coast/index.gz",
      "distance/shore.gz",
      "distance/ranges.gz",
      "distance/beacon.gz",
    ].map((u) => bytes(u)),
    new TextureLoader().loadAsync("distance/clouds.jpg"),
  ]);
  city = JSON.parse(new TextDecoder().decode(info));

  prepareFits(city,params);
  viewer = createViewer(canvas, grounds, shore, ranges, probe, slope, city);
  const district=city.place.millPhases;
  Object.assign(pose,millSettings(params,district));
  $("millPhase").value=pose.earlyMill?"early":"later";
  $("millGrade").value=pose.lowGrade?"low":"high";
  const block=unpack(base,viewer.material);
  city.fitGeometry?.(block);
  viewer.scene.add(block);
  const gables=unpack(await bytes("coast/"+city.tiles.find(id=>id.endsWith("_3"))+".bin"),viewer.material);
  wind = plume(viewer.scene);
  streamer = stream(viewer, city, invalidate, block, gables);
  terrain = extend(viewer.terrain, city,millPhase(pose));
  $("millPhase").onchange=$("millGrade").onchange=()=>{
    if (pose.photo) comparison.close();
    const early=$("millPhase").value==="early";
    const frontageChanged=early!==pose.earlyMill;
    pose.earlyMill=early;
    pose.lowGrade=$("millGrade").value==="low";
    terrain=extend(viewer.terrain,city,millPhase(pose));
    const url=new URL(location.href);
    if(early) url.searchParams.set("mill","early");
    else url.searchParams.delete("mill");
    if(pose.lowGrade) url.searchParams.delete("millGrade");
    else url.searchParams.set("millGrade","high");
    if(frontageChanged) url.searchParams.delete("site");
    history.replaceState(history.state,"",url);
    if(!frontageChanged) return position(pose.x,pose.y);
    // Switching while standing inside a newly occupied lot needs a
    // safe landing. Otherwise preserve the view and current zoom.
    const blocked = crumbs.some((a, i) => a.hop
      ? !terrain.valid(...a)
      : !terrain.clear(...a, ...(crumbs[i+1] || [pose.x,pose.y])));
    if (!terrain.valid(pose.x,pose.y) || blocked) visit("millgable");
    else position(pose.x,pose.y);
    $("millPhase").dispatchEvent(new Event("millchange"));
  };
  viewer.resize();
  cameras=funnels(viewer,photos,i=>comparison.open(i,null,true),invalidate);
  inspector = buildingInspector(viewer.camera, (i, id, site) => comparison.open(i, id, false, null, site));
  wire();
  // Everything that holds a whole building: the town, the campus and Beacon Hill.
  const shells = [...block.children, ...viewer.scene.children].filter(({ name, geometry }) =>
    ["base", "outer", "house", "college"].includes(name) || geometry?.attributes.kind);
  const outline = outlines(
    () => gables.visible ? shells.concat(gables.children.filter(m => m.geometry.attributes.ink)) : shells,
    () => pose.earlyMill
      ? city.inventory.filter(s => !district.laterIds.includes(s.id)).concat(district.early)
      : city.inventory,
    (x, y) => terrain.height(x, y),
  );
  comparison = surveyUI(
    (q,fly) => {
      keys.clear();
      input.reset();
      play(false);
      if (!pose.photo) oldPose = { ...pose };
      const [x, y, z] = q.cam;
      Object.assign(pose, { x, y, z, yaw: Math.atan2(q.axes[2][1], q.axes[2][0]), photo: q });
      flyTo(new Vector3(x,z,-y),fly);
      invalidate();
    },
    (fly) => {
      Object.assign(pose, oldPose, { photo: null });
      flyTo(new Vector3(pose.x,pose.z+1.67,-pose.y),fly);
      changed = true;
      invalidate();
    },
    invalidate,
    () => Math.hypot(pose.x + 103, pose.y + 171) < 29,
    city.fitParams,
    city.inventory,
    outline,
  );
  const surfaces = [block.getObjectByName("base"), block.getObjectByName("outer"), ...["house","college","land"].map(name=>viewer.scene.getObjectByName(name))];
  moveListener=soundControls(viewer,city,terrain,surfaces[0]);
  const spot = spotList(photos, surfaces.map(mesh=>mesh.geometry), () => {
    if (flight || pose.photo) return null;
    play(false);
    keys.clear();
    input.reset();
    updateUI();
    queueView();
    writeView();
    return pose;
  }, match => comparison.open(match.index, null, true, match));
  $("spotReturn").onclick = () => spot.show(pose.photo);
  jump(stops[(+params.get("stop") || 1) - 1]?.[0] || 0);
  visit(params.get("place"));
  if (walk.group === "wharf" && params.has("metres")) seek(Number(params.get("metres")) || 0);
  restoreView();
  updateUI();
  queueView();
  window.addEventListener("hashchange", restoreView);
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
  else if (params.has("map")) $("map").click();
  else if (params.has("site") && params.get("ui") !== "0") {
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
  $("loading").hidden = true;
  if (params.has("debug"))
    window.study = {
      viewer,
      cameras,
      city,
      streamer,
      get terrain(){return terrain},
      pose,
      jump,
      play,
      stops,
      point,
      get total() {
        return total;
      },
      guide,
      get distance() {
        return s;
      },
      get active() {
        return playing;
      },
    };
  frame(performance.now());
}
init().catch((e) => {
  console.error(e);
  $("loading").textContent = "Unable to start the walk. Check WebGL 2 and reload this page.";
});

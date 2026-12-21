import { parseView, viewHash, viewZoom } from "./viewHash.js";
import { prepareFits } from "./fitWalk.js";
import { buildingAt } from "./buildings.js";
import { buildingInspector } from "./inspector.js";
import { funnels } from "./funnels.js";
import {pointTrips,onPoint} from "./peninsula.js";
import {streetFits} from "./fitSolver.js";
import {camera as fitCamera} from "./fitGeometry.js";
import { Vector3, TextureLoader } from "three";
import { soundControls } from "./sound.js";
import { mill, millLevel } from "./evening.js";
import { walkInput } from "./walkInput.js";
import { walkHit, landing } from "./hop.js";
import controls from "../public/survey/controls.json" with { type: "json" };
const { photos } = controls;
import { showMap } from "./atlas.js";
import { spotList } from "./spotList.js";
import { surveyUI } from "./survey.js";
let comparison, oldPose, cameras, flight, inspector;
function flyTo(target,animate) {
  const from=viewer.camera;
  const distance=from.position.distanceTo(target);
  flight=animate && !matchMedia('(prefers-reduced-motion: reduce)').matches
    ? {from:from.clone(),start:null,duration:540+Math.min(650,distance*5),t:0}
    : null;
  document.querySelector('main').classList.toggle('inFlight',!!flight);
}
import { monitor } from "./monitor.js";
import { plume } from "./smoke.js";
let wind, moveListener;
import { createViewer } from "./scene.js";
import { millPhase, millSettings } from "./mill.js";
import { bytes, unpack, stream, extend } from "./city.js";
import {
  cherry,
  cherryFocus,
  boardwalkPath,
  wharfPath,
  wharfFocus,
  boardwalkFocus,
  denny,
  dennyFocus,
  residences,
  point as routePoint,
  focus as mainFocus,
  stops,
  path,
  total as mainTotal,
  delta,
  clamp,
} from "./itinerary.js";
const $ = (id) => document.getElementById(id),
  canvas = $("world"),
  touchScreen = matchMedia("(pointer: coarse)"),
  params = new URLSearchParams(location.search);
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
let trip = "",
  total = mainTotal;
let boards;
const wharf = () => trip === "wharf" || trip === "inbound";
const outbound = () => trip === "boards" || trip === "wharf";
const onBoards = () => wharf() || trip === "boards" || trip === "backboards";
const northern = () => trip === "denny" || trip === "summit";
const point = (m) =>
  onBoards()
    ? routePoint(outbound() ? m : total - m, boards)
    : northern()
      ? routePoint(trip === "summit" ? total - m : m, denny)
      : trip
        ? routePoint(trip === "downhill" ? total - m : m, cherry)
        : routePoint(m);
const focus = (m) =>
  onBoards()
    ? wharf()
      ? wharfFocus(boards, m, trip === "inbound")
      : boardwalkFocus(boards, m, trip === "backboards")
    : northern()
      ? dennyFocus(m, trip === "summit")
      : trip
        ? cherryFocus(m, trip === "downhill")
        : mainFocus(m);
function chooseWalk(name, m = 0) {
  pose.gardens = false;
  if ((name === "denny" || name === "summit") && !northern()) comparison?.preferred("U");
  if (!name && (northern() || onBoards())) comparison?.preferred("A");
  if (name === "boards" || name === "backboards") comparison?.preferred("X");
  trip = name;
  if (onBoards()) boards = wharf() ? wharfPath(city) : boardwalkPath(city);
  if (wharf()) comparison?.preferred("D");
  const down = name === "downhill";
  total = onBoards()
    ? boards.at(-1)[2]
    : northern()
      ? denny.at(-1)[2]
      : name
        ? cherry.at(-1)[2]
        : mainTotal;
  $("seek").max = total;
  document.querySelector("#caption span:first-child").textContent = onBoards()
    ? wharf()
      ? outbound()
        ? "Mill"
        : "Wharf end"
      : trip === "boards"
        ? "Pike"
        : "Union"
    : northern()
      ? trip === "denny"
        ? "Denny Hill"
        : "University"
      : name
        ? down
          ? "Fourth"
          : "Front"
        : "University";
  document.querySelector("#caption span:last-child").textContent = onBoards()
    ? wharf()
      ? outbound()
        ? "Wharf end"
        : "Mill"
      : trip === "boards"
        ? "Union"
        : "Pike"
    : northern()
      ? trip === "denny"
        ? "University"
        : "Denny Hill"
      : name
        ? down
          ? "Front"
          : "Fourth"
        : "Yesler’s Mill";
  const markers = onBoards()
    ? boards.map((p) => (outbound() ? p[2] : total - p[2]))
    : northern()
      ? denny.map((p) => (trip === "summit" ? total - p[2] : p[2]))
      : name
        ? cherry.map((p) => (down ? total - p[2] : p[2]))
        : stops.map((p) => p[0]);
  $("dots").replaceChildren(
    ...markers.map((m) => {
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
// Side trips rejoin the main walk at Mill and Commercial.
const sideTrips = new Map([
  ["occidental", [81, 0.2, 0.88, 0.18]],
  ["pioneer", [53, 0.2, 0.44, 0.068]],
  ["commercial", [-1.85, -220.55, Math.PI / 2+.0367, .062]],
  ["newengland", [2,-187, Math.atan2(17,-14),.20]],
  ["store", [0,-135,Math.atan2(8,-13),.24]],
  ["jennings", [0,-138,Math.atan2(5,-14),.22]],
  ["bank", [2,-95, Math.atan2(12,-13),.12]],
  ["arcade", [7.7,-84, Math.PI/2,.02]],
  ["arlington", [-1,-185,Math.atan2(-20,18),.20]],
  ...Object.entries(pointTrips).map(([key,[start]])=>[key,start]),
  ["brunswick", [-5,-179,Math.atan2(29,14),.23]],
  ["millrow", [58.5, 5.6, Math.atan2(-16.2, 10.5), .145]],
  ["westmill", [39, 3.9, Math.atan2(-14.8,-5.2), .115]],
  ["millcorner", [28, 8, Math.atan2(-19,-9), .218]],
  ["millwest", [50, 2.8, Math.atan2(-13.4, -5.35), .10]],
  ["sfhotel", [5.5, -219, Math.atan2(10.4, -16.2), 0.235]],
  ["corner", [-9, -0.35, -0.43, 0.17]],
]);
const southColumbia = new Map([
  ["southColumbia", [-217.4,-416.2,-.69,.205,65]],
  ["methodist", [-226,-427,-.65,.306,66]],
  ["whiteChurch", [-225,-445.4,0,.359,70]],
  ["churchRow", [-225.8,-442,.18,.18,86]],
  ["columbiaHill", [-176,-417.4,-.82,.285,72]],
]);
// Start on a public right of way and retrace the street or alley to Cherry.
const block28 = new Map([
  ["masonic", [-320,-553,.61,.213,78,0,"AM"]],
  ["dispatch", [-274,-600,.95,.196,72,48.22,"H",[[-270.7,-595]]]],
  ["butler", [-253,-596,.94,.116,62,48.22,"AF",[[-270.7,-594]]]],
  ["block28", [-220,-538,-2.44,.102,75,97.06,"R"]],
  ["jamesAlley", [-270.7,-591,1.56,.112,69,48.22,"AM"]],
]);
function visit(key, m = 0) {
  if (block28.has(key)) {
    const [x,y,yaw,pitch,field,join,letter,via=[]]=block28.get(key);
    chooseWalk("cherry",join);
    crumbs=[point(s),...via];
    position(x,y);
    rotate(yaw,pitch);
    setZoom(viewZoom(pose,aspect(),Math.max(48,2*Math.atan(aspect()*Math.tan(field*Math.PI/360)/1.5)*180/Math.PI)));
    pose.zoom=zoomTarget;
    comparison?.preferred(letter);
    updateUI();
    return;
  }
  const block31=southColumbia.get(key);
  if (block31 || key==="columbia" || key==="columbiaUpper" || key==="stacy" || key==="columbiaWalk") {
    jump(609);
    const upper=key==="columbiaUpper";
    const walk=key==="columbiaWalk";
    const [x,y]=block31 ?? (walk ? [-235,-406] : key==="stacy" ? [-217.7,-415.1] : upper ? [-224,-404] : [-314,-405]);
    crumbs=[point(s),[-315,-405],[x,y]];
    position(x,y);
    if(block31){
      rotate(block31[2],block31[3]);
      setZoom(viewZoom(pose,aspect(),Math.max(55,2*Math.atan(aspect()*Math.tan(block31[4]*Math.PI/360)/1.5)*180/Math.PI)));
      pose.zoom=zoomTarget;
    } else if(key==="stacy" || walk) {
      if(walk) rotate(.23,.178);
      else rotate(.94,.25);
      setZoom(viewZoom(pose,aspect(),Math.max(46,2*Math.atan(.35*aspect())*180/Math.PI)));
      pose.zoom=zoomTarget;
    } else rotate(upper ? 2.81 : .31, upper ? -.07 : .15);
    comparison?.preferred("S");
    updateUI();
    return;
  }
  const marionViews = {
    marion4: [-291,-282,.48,.20], marion6: [-287,-316,.89,.24],
    marion7: [-253,-316,.76,.35], marion68: [-315,-323,-.5,.18],
  };
  if (marionViews[key]) {
    const [x,y,yaw,pitch] = marionViews[key];
    jump(609);
    crumbs=[point(s),[-315,-316],[x,-316],[x,y]];
    position(x,y);
    rotate(yaw,pitch);
    comparison?.preferred(key==="marion4"?"AZ":key==="marion7"?"BA":"F");
    updateUI();
    return;
  }
  if (key === "dennyhome") {
    jump(609);
    crumbs = [point(s), [-315,-303], [-314,-295]];
    position(-312.8,-292);
    rotate(.54,-.10);
    comparison?.preferred("AZ");
    updateUI();
    return;
  }
  if (key === "brotherhood") {
    jump(609);
    crumbs = [point(s), [-315,-303]];
    position(-310,-303);
    rotate(2.61,.17);
    comparison?.preferred("A");
    updateUI();
    return;
  }
  if (key === "baxter") {
    jump(609);
    crumbs = [point(s), [-315.4,-251]];
    position(-308.4,-248.5);
    rotate(2.49,.17);
    comparison?.preferred("F");
    updateUI();
    return;
  }
  if (key === "madison") {
    jump(294);
    crumbs = [point(s), [-131, -202], [-131, -214], [-171, -214]];
    position(-194, -214);
    rotate(.64, .26);
    comparison?.preferred("F");
    updateUI();
    return;
  }
  if (key === "house5shed") {
    jump(294);
    crumbs = [point(s), [-131, -202], [-131, -214], [-151, -214]];
    position(-154, -202);
    rotate(-.39, .397);
    comparison?.preferred("AB");
    updateUI();
    return;
  }
  if (key === "house5porch") {
    jump(294);
    crumbs = [point(s), [-131, -202], [-131, -214]];
    position(-152, -220);
    rotate(.89, .302);
    comparison?.preferred("F");
    updateUI();
    return;
  }
  if (key === "house5") {
    jump(294);
    crumbs = [point(s), [-131, -202]];
    position(-131.2, -195.5);
    rotate(-2.07, .168);
    comparison?.preferred("AB");
    updateUI();
    return;
  }
  if (key === "plymouth") {
    jump(414);
    crumbs = [point(s), [-217, -115]];
    position(-211.2, -110);
    rotate(.625, .49);
    comparison?.preferred("V");
    updateUI();
    return;
  }
  if (key === "church") {
    jump(414);
    comparison?.preferred("F");
    return;
  }
  if (key === "school") {
    jump(242);
    comparison?.preferred("AB");
    return;
  }
  if (key === "gardens") {
    chooseWalk("denny", 0);
    pose.gardens = true;
    rotate(-1.54, -0.073);
    comparison?.preferred("V");
    updateUI();
    return;
  }
  if (key === "rainier" || key === "sound") {
    const south = key === "rainier";
    chooseWalk(south ? "denny" : "inbound", 0);
    rotate(...(south ? [-1.675, -0.068] : [1.97, 0.035]));
    comparison?.preferred(south ? "W" : "B");
    updateUI();
    return;
  }
  if (
    key === "wharf" ||
    key === "inbound" ||
    key === "boards" ||
    key === "backboards" ||
    key === "denny" ||
    key === "summit" ||
    key === "cherry" ||
    key === "downhill"
  )
    return chooseWalk(key, m);
  if (residences.has(key)) {
    const [x, y, yaw, pitch, join, letter, , via = []] = residences.get(key);
    chooseWalk("denny", join);
    crumbs = [point(s), ...via];
    position(x, y);
    rotate(yaw, pitch);
    comparison?.preferred(letter);
    play(false);
    updateUI();
    return;
  }
  const entry = sideTrips.get(key);
  if (!entry) return;
  const [u, v, az, elev] = entry,
    { origin, angle } = city.place;
  const [, , distance] = path.find(([x, y]) => Math.hypot(x - origin[0], y - origin[1]) < 0.1);
  jump(distance);
  crumbs = [[...origin]];
  if(pointTrips[key]) crumbs.push(...pointTrips[key][2].map(p=>onPoint(city.place,p)));
  // Return to the road via the open stairs before following the route.
  if (key === "arcade") {
    for (const east of [0,7.7])
      crumbs.push([origin[0]+east*Math.cos(angle)+83.5*Math.sin(angle),
                   origin[1]+east*Math.sin(angle)-83.5*Math.cos(angle)]);
  }
  position(
    origin[0] + u * Math.cos(angle) - v * Math.sin(angle),
    origin[1] + u * Math.sin(angle) + v * Math.cos(angle),
  );
  rotate(angle + az, elev);
  const plate = pointTrips[key]?.[1] ?? {occidental:"J",commercial:"N",newengland:"N",bank:"AO",store:"AN",jennings:"AN",arcade:"M",arlington:"AL",brunswick:"N"}[key];
  if (plate) comparison?.preferred(plate);
  if (key === "millrow") comparison?.preferred("I");
  if (key === "westmill" || key === "millcorner") comparison?.preferred("K");
  if (key === "millwest") comparison?.preferred("E");
  if (key === "sfhotel") comparison?.preferred("AH");
  updateUI();
}
function play(on) {
  playing = on;
  following = true;
  $("go").querySelector("span").textContent = on
    ? "Pause"
    : s >= total && !crumbs.length
      ? trip
        ? "Walk back"
        : "Walk the wharf"
      : s === 0 && !crumbs.length
        ? onBoards()
          ? wharf()
            ? outbound()
              ? "Walk the wharf"
              : "Walk to town"
            : "Walk the boards"
          : trip === "summit" || trip === "cherry"
            ? "Walk uphill"
            : trip
              ? "Walk down"
              : "Start walk"
        : "Resume";
  $("go")
    .querySelector("path")
    .setAttribute("d", on ? "M7 5H10V19H7Z M14 5H17V19H14Z" : "M7 4L19 12 7 20Z");
}
function toggle() {
  if (!playing && s >= total && !crumbs.length)
    chooseWalk(
      !trip
        ? "wharf"
        : onBoards()
          ? wharf()
            ? outbound()
              ? "inbound"
              : "wharf"
            : trip === "boards"
              ? "backboards"
              : "boards"
          : northern()
            ? trip === "denny"
              ? "summit"
              : "denny"
            : trip
              ? trip === "cherry"
                ? "downhill"
                : "cherry"
              : "",
    );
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
  const { x, y } = pose;
  let title =
    y > -48
      ? x > -72
        ? "Territorial University"
        : "Dexter Horton Home"
      : y > -124
        ? "University Hill"
        : y > -217
          ? "Public School"
          : y > -270
            ? x > -193
              ? "Below the schoolhouse"
              : "Brown Church"
            : y > -312
              ? "The Hillside"
              : x > -308
                ? "Descent to Front Street"
                : y > -401
                  ? "Front Street"
                  : y > -556
                    ? "Front Street shops"
                    : x > -394
                      ? "Mill Street"
                      : "Yesler’s Mill";
  if (y < -550) {
    const [u, v] = terrain.local(x, y);
    if(u< -42 && v< -334 || u< -145 && v< -285) title="Coal trestle";
    else if(v< -383 && u<10) title="Sash & Door Factory";
    else if(v< -350 && u>46) title="Railway yard";
    else if(v< -350) title="King Street";
    else if(u< -58 && v< -284) title="Tidal beach";
    else if(u< -56 && v< -264) title="Jackson Street landing";
    else if(v < -290 && v> -330 && u < -31) title = "Felker House";
    else if(u>=91 && u<135 && v> -196 && v< -177.25) title="Main and South Second";
    else if(u>=91 && u<135 && v>= -184 && v< -156) title="Main · probable Plummer stable";
    else if(u>=92 && u<135 && v< -184 && v>= -222) title="Main · probable soap factory";
    else if(u>42 && u<=108 && v<=-147 && v > -205) title="Main and South Second";
    else if(u>404 && v< -262 && v> -345) title="Seattle Gas Light works";
    else if(u>518 && u<574 && v< -179 && v> -228) title="Main · South School";
    else if(u>108 && Math.abs(v+189)<10.1) title="Main Street";
    else if(u>283 && u<305 && v< -96 && v>=-179) title="Third · below the church";
    else if(u>=380 && u<=401 && v< -99 && v> -250) title="Road to the gas works";
    else if(u>358 && u<518 && v< -99 && v> -179) title="Above Main Street";
    else if(u>303 && v< -188 && v> -288) title="Gas Cove";
    else if(u>86 && v < -254 && v> -277) title="Plummer home · Jackson";
    else if (u>235 && v<=-102 && terrain.nearCreek(x,y,25))
      title = v < -185 ? "Gas Cove" : "Creek below the church";
    else if(u>86 && v <= -215 && v>= -254) title="Occidental grove";
    else if(v < -268 && v > -290) title = "Jackson Street";
    else if (u > -28 && u < -6 && v > -222 && v < -199) title = "San Francisco Hotel";
    else if (Math.abs(u) < 42 && v < -15) title = "Commercial Street";
    else if (Math.abs(u) < 16 && Math.abs(v) < 16) title = "Mill & Commercial";
    else if (u >= 42 && u < 112 && v >= -12 && v < 44) title = "Pioneer Place";
    else if (u >= 42 && u <= 139 && v < -12) title = "Lava Beds · South Second";
    else if (u>270 && v< -22 && u<366 && v> -105)
      title = v < -82 ? "Washington Street" : u>328 ? "The parish garden" : "Our Lady of Good Help";
    else if (u>520 && Math.abs(v)<36) title="Mill & South Seventh";
    else if (u>220 && Math.abs(v)<20) title="Mill Street hill";
    else if (u > 15 && Math.abs(v) < 15) title = "Mill Street";
  }
  if (Math.hypot(x+137.63, y+207.36) < 17) title = "House 5 · Third near Madison";
  if (x > -308 && x < 56 && y < -425 && y > -584) title = "First Hill";
  if (y < -493 && y > -519 && x >= -325 && x < 65) {
    title =
      x < -310
        ? "Front & Cherry"
        : Math.abs(x + 222) < 10
          ? "Second & Cherry"
          : Math.abs(x + 122) < 10
            ? "Third & Cherry"
            : Math.abs(x + 25) < 10
              ? "Fourth & Cherry"
              : "Cherry Street";
  }
  if (y > 59)
    title =
      y > 480
        ? "Denny Hill"
        : y > 417
          ? "Pine Street"
          : y > 352
            ? "Foot of Denny Hill"
            : y > 322 && x < -206
              ? "Savery residence"
              : y > 302
                ? "Pike Street"
                : y > 199
                  ? "Pike valley"
                  : y > 171
                    ? "Union Street"
                    : "University Hill";
  if (x < -324 && y >= -119 && y <= 4)
    title = y < -67 ? "North wharf" : "Foot of Seneca Street";
  if (x < -319 && y > 12 && y < 290)
    title = pose.z < -51 ? "Beach below Front Street" : "Front Street bluff";
  for (const [u, v, , , , , label] of residences.values())
    if (Math.hypot(u - x, v - y) < 4) title = label;
  if (onBoards() && !wharf() && !crumbs.length)
    title =
      y > 303
        ? "Pike boardwalk"
        : y > 290
          ? "Pike & Third"
          : y > 206
            ? "Third Avenue"
            : "Union Street";
  if (x > -339 && x < -306 && y > -254 && y < -221) title = "Front & Madison";
  if (x > -341 && x < -304 && y > -314 && y < -279) title = "Front near Marion";
  if (x > -218 && x < -171 && y > -116 && y < -84) title = "Plymouth Church";
  if (terrain.onPier(x, y))
    title = x < -564 ? "Wharf end" : x < -479 ? "Yesler’s Wharf" : "Yesler’s Mill";
  document.querySelector("h1").textContent = title;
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
        ? trip
          ? onBoards()
            ? wharf()
              ? outbound()
                ? "Walk back to the mill"
                : "Walk back to the wharf end"
              : "Walk back along the boardwalk"
            : northern()
              ? "Walk back   ·   M for the route map"
              : "Walk back along Cherry   ·   M for the route map"
          : "You’ve reached the mill   ·   Continue onto the wharf"
        : "Click a building for research   ·   Double-click ground to hop   ·   WASD to move   ·   Drag to look   ·   Scroll to zoom";
}
function hop(x, y) {
  const from = viewer.camera;
  const distance = Math.hypot(x - pose.x, y - pose.y);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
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
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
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
    showMap(pose, city, jump, (i, id) => comparison.open(i, id), visit);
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

  prepareFits(city,params,params.get("street")==="1"?streetFits(photos.map(fitCamera)):{});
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
  inspector = buildingInspector(viewer.camera, (i, id) => comparison.open(i, id));
  wire();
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
  );
  const surfaces = [block.getObjectByName("base"), ...["house","college","land"].map(name=>viewer.scene.getObjectByName(name))];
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
  if (wharf() && params.has("metres")) seek(Number(params.get("metres")) || 0);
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
    comparison.open(Math.max(0,i), params.get("mark"), false, match);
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

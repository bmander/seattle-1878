// The first thing on the page of a visit without a link: the picture around the threshold, in
// which one can look about at once while the walk loads behind it. It turns and zooms as the
// walk does, under the controls of the walk. When that is ready it takes over in the direction in
// which one looks by then. What has been pressed too early is kept for it.
import { gridBearing } from "../bearing.js";
import { compass } from "../compass.js";
import { TURN, dragged, easedZoom, walkFov, wheeled, zoomed } from "../lens.js";
import { walkInput } from "../walkInput.js";
import { FACES } from "./faces.js";
import { axes, halves, view } from "./view.js";

const $ = (id) => document.getElementById(id);
const FADE = 450; // milliseconds, as in style.css
const COME = 250; // milliseconds in which a face comes in over what the page brought along
const FIRST_LOOK = 3000, ALL = 10000; // milliseconds that the walk waits at most for the front, and its files for all faces
const TURNS = ["arrowleft", "arrowright"], STEPS = ["w", "a", "s", "d", "arrowup", "arrowdown"];
// The other keys of the walk, for which it has to be there.
const OTHERS = /^([mtrchpe1-8[\]{},.<>]|escape)$/;

function entry() {
  const { asks, downloads, front } = globalThis.arrival, { look: [yaw, pitch], says } = PICTURE;
  const main = document.querySelector("main"), layer = $("entry"), query = new URLSearchParams(location.search);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pose = { yaw, pitch, zoom: 1 }, held = new Set(), wishes = [];
  let zoom = 1, picture = null, dial = null, dirty = true, asked = 0, last = 0, hurried = false, fresh = true, follow = null, walk = null, over = 0, said = 0, seen = "";

  // ---- the picture
  const canvas = document.createElement("canvas"), came = new Map();
  canvas.setAttribute("aria-hidden", "true");
  let saw, sent;
  const shown = new Promise((done) => (saw = done)), files = new Promise((done) => (sent = done));
  setTimeout(saw, FIRST_LOOK);
  setTimeout(sent, ALL);
  // The files of the walk come after the picture, unless somebody cannot wait.
  const take = files.then(() => downloads(asks));
  const decoded = (blob) => createImageBitmap(blob, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  const fetched = (reply) => reply.ok ? reply.blob() : Promise.reject(Error(reply.url + " missing"));
  // What a page brings along itself fills in for the faces until they come.
  const own = [["poster", $("entryPoster").src], ["small", SMALL_FACES]].map(([name, url]) => fetch(url).then(fetched).then(decoded).then((image) => [name, image]));
  const drawn = Promise.all([view(canvas, [yaw, pitch]), ...own]).then(([made, ...own]) => {
    if (walk) return made.quit();
    picture = made;
    own.forEach(([name, image]) => picture.put(name, image));
    $("entryPoster").after(canvas);
    dirty = true;
    step(performance.now());
    layer.classList.add("drawn");
  }).catch((error) => {
    // The poster stands still then.
    picture = null;
    console.warn("One cannot look around yet:", error.message);
  });
  const bring = (name, reply) => Promise.all([reply.then(fetched).then(decoded), drawn]).then(([image]) => {
    if (!picture) return;
    picture.put(name, image);
    image.close();
    came.set(name, performance.now());
    wake();
  }).catch((error) => console.warn(error.message));
  const [first, ...rest] = FACES;
  bring(first.name, front).then(() => Promise.all(rest.map(({ name }) => bring(name, fetch(FACE_FILES[name]))))).then(sent);
  canvas.addEventListener("webglcontextlost", () => {
    picture = null;
    layer.classList.remove("drawn");
  });

  // The film of the walk, unless its switch in the settings is off.
  function grainy() {
    if (settings) return $("film").checked;
    if (query.get("ccd") === "0") return false;
    try {
      return JSON.parse(localStorage.getItem("sea1878.settings.v1"))?.film ?? true;
    } catch {
      return true;
    }
  }
  let settings = false, film = grainy();

  // ---- the look
  function wake() {
    dirty = true;
    if (asked) return;
    fresh = true; // The time since the last picture was a rest, and no part of a turn.
    asked = requestAnimationFrame(step);
  }
  function step(now) {
    asked = 0;
    const dt = fresh ? 0 : Math.min(0.35, Math.max(0, now - last) / 1000);
    last = now;
    fresh = false;
    if (walk) Object.assign(pose, { yaw: walk.pose.yaw, pitch: walk.pose.pitch, zoom: walk.pose.zoom });
    else {
      const turn = +held.has("arrowleft") - held.has("arrowright");
      pose.yaw += (turn * dt * TURN) / pose.zoom;
      if (pose.zoom !== zoom) pose.zoom = easedZoom(pose.zoom, zoom, dt);
    }
    // A hand turns it between two pictures, a key only here.
    const way = [pose.yaw, pose.pitch, pose.zoom].join(), moved = seen !== way;
    seen = way;
    if (moved && !walk) follow?.(pose);
    let coming = false;
    if (picture) {
      FACES.forEach(({ name }, i) => {
        const share = came.has(name) ? still ? 1 : Math.min(1, Math.max(0, now - came.get(name)) / COME) : 0;
        if (picture.shown[i] !== share) (picture.shown[i] = share), (dirty = true);
        if (share > 0 && share < 1) coming = true;
      });
      if (dirty || moved) picture.draw(pose, film);
      if (came.has(first.name)) requestAnimationFrame(saw);
    }
    if (dial && !walk) dial(pose.yaw);
    dirty = false;
    if (coming || walk || pose.zoom !== zoom || TURNS.some((k) => held.has(k))) asked = requestAnimationFrame(step);
  }
  function turnTo([yaw, pitch]) {
    if (walk) walk.turn(yaw, pitch);
    else Object.assign(pose, { yaw, pitch }), wake();
  }
  function zoomTo(value) {
    zoom = zoomed(value);
    const button = $("walkZoom");
    if (button) button.hidden = zoom === 1, button.textContent = zoom.toFixed(2) + "×  ↺";
    wake();
  }
  // The way that a point of the screen looks, as [x, y, z] of the map.
  function wayOf(clientX, clientY) {
    const { left, top, width, height } = layer.getBoundingClientRect(), [wide, high] = halves(width / height, pose.zoom);
    const u = ((2 * (clientX - left)) / width - 1) * wide, v = (1 - (2 * (clientY - top)) / height) * high;
    // The axes are those of a first look along x.
    const [r, up, f] = axes(pose.yaw, pose.pitch).reduce((sum, axis, i) => sum.map((s, k) => s + axis[k] * [u, v, 1][i]), [0, 0, 0]);
    return [f, -r, up];
  }

  // ---- what is pressed too early
  function hurry() {
    if (hurried) return;
    hurried = true;
    sent();
    say("One moment, the walk is almost there.");
  }
  function say(words) {
    const sign = $("coming");
    if (!sign) return;
    clearTimeout(said);
    sign.classList.add("told");
    sign.lastChild.textContent = words;
    said = setTimeout(() => sign.classList.remove("told"), 1500);
  }
  // Each comes once, in the order of the last time. Only keys count every time.
  function wish(name, run, waits = null) {
    const i = wishes.findIndex((w) => w.name === name);
    if (i >= 0) wishes.splice(i, 1);
    wishes.push({ name, run, waits });
    waits?.classList.add("waits");
    hurry();
  }
  const input = walkInput(layer, {
    enabled: () => true, hover() {},
    zoom: () => walk ? walk.pose.zoom : pose.zoom,
    setZoom(value) {
      if (walk) return walk.zoom(value);
      zoomTo(value);
      pose.zoom = zoom;
    },
    pan: (dx, dy) => turnTo(dragged(walk?.pose ?? pose, dx, dy, layer.clientHeight)),
    // Whether there is ground or a house only the walk can tell.
    pick(x, y) {
      if (walk) return null;
      const way = wayOf(x, y);
      const i = wishes.findIndex((w) => w.name === "click");
      if (i >= 0) wishes.splice(i, 1);
      wishes.push({ name: "click", run: () => walk.press(way, false) });
      say("The walk is on its way. This will open when it is there.");
      return way;
    },
    travel(way) {
      if (!walk) wish("click", () => walk.press(way, true));
    },
  });
  const wheel = (e) => {
    if (e.ctrlKey || e.metaKey || !e.deltaY) return;
    e.preventDefault();
    zoomTo(wheeled(zoom, e, layer.clientHeight));
  };
  layer.addEventListener("wheel", wheel, { passive: false });

  const listening = new AbortController(), listen = (event, fn) => addEventListener(event, fn, { capture: true, signal: listening.signal });
  const stop = (e) => (e.preventDefault(), e.stopImmediatePropagation());
  // The settings and the full screen need nothing of the walk. They answer as soon as they can.
  const ready = (node) => ["settingsButton", "expand"].includes(node.id) && node.onclick;
  listen("click", (e) => {
    const node = e.target.closest?.(".hud button, .hud #strip, #show");
    if (!node || ready(node)) return;
    // The links of the settings and its switches work by themselves.
    stop(e);
    if (node.id === "strip") return;
    if (node.id === "walkZoom") return zoomTo(1);
    if (node.id === "expand") return void document.documentElement.requestFullscreen?.()?.catch(() => {});
    const mark = node.dataset.event, find = () => mark ? document.querySelector(`#events [data-event="${mark}"]`) : node;
    if (node.id === "settingsButton") return void (early = () => node.click());
    wish(mark ?? node.id, () => find()?.click(), node);
  });
  let early = null;
  // The strip of the hours cannot be drawn yet for another hour than this.
  listen("pointerdown", (e) => {
    if (e.target.id !== "strip") return;
    stop(e);
    hurry();
    say("The hours will move in a moment.");
  });
  // The slider moves by itself, and the date goes there with the walk.
  for (const event of ["input", "change"]) listen(event, (e) => {
    if (e.target.id === "film") film = e.target.checked, wake();
    // These change the town.
    if (["millPhase", "millGrade", "live"].includes(e.target.id)) {
      e.stopImmediatePropagation();
      const { target } = e;
      if (event === "change") wish(target.id, () => target.dispatchEvent(new Event("change", { bubbles: true })));
    }
    if (e.target.id !== "year") return;
    e.stopImmediatePropagation();
    const { value } = e.target;
    wish("year", () => {
      $("year").value = value;
      $("year").dispatchEvent(new Event("input", { bubbles: true }));
    }, e.target);
  });
  listen("keydown", (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey) return;
    const key = e.key.toLowerCase(), field = e.target.closest?.("input, select, #settings");
    if (field) return;
    if (TURNS.includes(key) || STEPS.includes(key) || key === "shift") {
      stop(e);
      held.add(key);
      if (STEPS.includes(key)) hurry();
      return wake();
    }
    if (key === "0") return stop(e), zoomTo(1);
    if (key === "f") return $("expand")?.onclick ? undefined : (stop(e), $("expand")?.click());
    if (!OTHERS.test(key)) return;
    stop(e);
    if (e.repeat) return;
    if (key === "escape") return void $("settingsButton")?.getAttribute("aria-expanded") === "true" ? $("settingsButton").click() : undefined;
    const { key: name, code, shiftKey } = e, press = (type) => dispatchEvent(new KeyboardEvent(type, { key: name, code, shiftKey }));
    wishes.push({ name: "key", run: () => (press("keydown"), press("keyup")) });
    hurry();
  });
  listen("keyup", (e) => held.delete(e.key.toLowerCase()));
  listen("blur", (e) => {
    if (e.target !== window) return;
    held.clear();
    if (!walk) input.reset();
  });
  // Another view in the address is another visit.
  listen("hashchange", (e) => {
    if (!location.hash.includes("lat=")) return;
    e.stopImmediatePropagation();
    location.reload();
  });
  listen("resize", wake);

  // This view today, as streetView() in viewHash.js has it.
  function today() {
    const w = layer.clientWidth, h = layer.clientHeight, degrees = 180 / Math.PI;
    const wide = 2 * degrees * Math.atan((w / h) * Math.tan((walkFov(w / h) * Math.PI) / 360) / pose.zoom), [lat, lng] = PICTURE.spot;
    return "https://www.google.com/maps/@?" + new URLSearchParams({
      api: 1, map_action: "pano", viewpoint: `${lat.toFixed(7)},${lng.toFixed(7)}`,
      heading: +((((gridBearing - pose.yaw * degrees) % 360) + 360) % 360).toFixed(2), pitch: +(pose.pitch * degrees).toFixed(2), fov: +Math.min(100, Math.max(10, wide)).toFixed(2),
    });
  }

  return {
    // Whether the walk begins at the threshold, and not at the view of a link.
    street: true,
    // Once the front of the view is there. The shaders of the walk would hold it up.
    shown,
    // A file that is on its way already.
    take: (url) => take.then((take) => take(url)),
    // How the building of the walk goes on shows nowhere here.
    built() {},
    // The controls below this script get what they say in the walk. It writes the same later.
    dress() {
      document.querySelector("header h1").textContent = says.title;
      for (const [id, html] of Object.entries(says.html)) $(id).innerHTML = html;
      Object.assign($("weather"), { hidden: false, title: says.weather });
      $("rest").hidden = !says.rest;
      $("year").value = says.year;
      $("year").style.setProperty("--at", says.at);
      $("strip").style.backgroundImage = `url(${says.strip})`;
      if (!document.fullscreenEnabled) $("expand").hidden = true;
      for (const event of ["pointerenter", "pointerdown", "focus", "click"]) $("streetView").addEventListener(event, () => { if (!walk) $("streetView").href = today(); });
      $("spotPhotos").disabled = false;
      dial = compass($("compass"));
      dial(pose.yaw);
    },
    // The compass, which turns in both.
    get dial() { return dial; },
    // Where one looks now, and whether somebody wants to go on already.
    get pose() { return pose; },
    get hurried() { return hurried; },
    // Tells the walk of every turn from now on. It has its settings by now.
    follow(fn) {
      follow = fn;
      seen = "";
      settings = true;
      film = grainy();
      early?.();
      wake();
    },
    // The walk stands behind the picture: its pose, turn(yaw, pitch), zoom(value), the keys that
    // are held, and press(way, twice) for a click into the picture. From now on it leads, and the
    // picture goes along while it fades. A hand that is still turning goes on doing so.
    close(next) {
      walk = next;
      // A hand may have turned it since the last picture.
      walk.turn(pose.yaw, pose.pitch);
      listening.abort();
      layer.removeEventListener("wheel", wheel);
      held.forEach((key) => walk.keys.add(key));
      main.classList.remove("entry");
      layer.classList.add("over");
      over = performance.now();
      wake();
      const end = () => {
        if (performance.now() - over < (still ? 0 : FADE) || input.active) return setTimeout(end, 50);
        picture?.quit();
        picture = null;
        cancelAnimationFrame(asked);
        canvas.remove();
        layer.remove();
        globalThis.overture = null;
      };
      end();
      for (const { waits } of wishes) waits?.classList.remove("waits");
      // The walk has to have closed this before it hears of them.
      setTimeout(() => wishes.forEach(({ run }) => run()));
    },
    // The walk cannot start. The picture stays.
    fail() {
      listening.abort();
      main.classList.remove("entry");
      layer.classList.add("over");
      layer.style.opacity = 1;
    },
  };
}

if (globalThis.arrival.kind === "entry") globalThis.overture = entry();

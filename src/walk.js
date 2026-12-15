import { Vector3 } from "three";
import { starts, buildings, fences } from "./terrain.js";
const $ = (q) => document.querySelector(q);
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function walking(viewer, redraw, jump) {
  const t = viewer.terrain;
  const p = { walk: true, x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  let keys = new Set(),
    path = [],
    frame = 0,
    last = 0,
    stickX = 0,
    stickY = 0,
    follow = false,
    joystick = null;
  const nav = $("#guide"),
    stick = $("#stick"),
    map = $("#map"),
    chart = $("#chart");
  const movingKeys = ["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"];
  let label = "";
  function location() {
    const { x, y } = p;
    if (x < -70 && y > -46 && y < 7) return "Dexter Horton Home";
    if (y < -51 && x < 12) return "Professor’s Row";
    if (x > 41 && y < -12 && y > -40) return "University Stables";
    if (Math.hypot(x, y) < 42) return "Territorial University";
    return "University Grounds";
  }
  const rect = ([a, b, c, d]) =>
    '<rect x="' + a + '" y="' + -d + '" width="' + (c - a) + '" height="' + (d - b) + '" rx=".5"/>';
  const plan =
    '<g fill="#45534c" opacity=".86">' +
    t.woods
      .filter((q) => q[0] !== "Brush")
      .map(
        ([, x, y, s]) => '<circle cx="' + x + '" cy="' + -y + '" r="' + Math.max(1.2, s * 3.4) + '"/>',
      )
      .join("") +
    "</g>" +
    '<g fill="none" stroke="#7b786e" opacity=".75"><path d="M-107 -60V80M-107 41H-71L-48 49H120" stroke-width="6"/><path d="M-71 -14Q-38 0 -15 0L-15 80M-8 -15H10L12 13L-8 16L-15 0L-8 -15L-29 -42L-46 -60 M8 -15L38 -48L64 -64 M12 3L54 4M-107 15H-96 M-100 28H-74" stroke-width="2"/></g>' +
    '<g stroke="#b89f77" stroke-width=".4" fill="none">' +
    fences.map(([x, y, a, b]) => '<path d="M' + x + " " + -y + " L" + a + " " + -b + '"/>').join("") +
    "</g>" +
    '<g fill="#a59c89" stroke="#d2c4a9" stroke-width=".58">' +
    buildings.map(rect).join("") +
    rect([-11, -5, -7, 5]) +
    "</g>" +
    '<path d="M-67 -14 Q-52 -13 -33 -4L-15 0" fill="none" stroke="#aaa393" stroke-width="1.7"/>';
  const marker =
    '<polyline class="trail" fill="none" stroke="#ffcf86" stroke-width="1.4" stroke-dasharray="2 1"/><g class="here"><path d="M0 0L19 -10Q24 0 19 10Z" fill="#f3b862" opacity=".22"/><circle r="4.7" stroke="#fcdead" stroke-width=".7" fill="#191e26"/><path d="M3.8 0L-2.6 -2.8L-1.5 0L-2.6 2.8Z" fill="#ffcd80"/></g>';
  const mini = $("#mini");
  for (const m of [chart, mini]) {
    m.innerHTML =
      plan +
      '<g fill="#fff6e3" font-size="5.2" text-anchor="middle" stroke="#182028" stroke-width="1.8" paint-order="stroke" font-family="Manrope, sans-serif"><text x="-86" y="5">Horton Home</text><text x="1" y="-18">University</text>' +
      (m === chart
        ? '<text x="47" y="39">Stables</text><text x="-39" y="59">Professor’s Row</text>'
        : "") +
      "</g>" +
      marker;
  }
  function refresh() {
    const desc = location();
    if (label !== desc) {
      $("h1").textContent = label = desc;
    }
    const x = clamp(p.x, -83, 17),
      y = clamp(p.y + 7, -41, 31);
    mini.setAttribute("viewBox", [x - 68, -y - 41, 136, 82].join(" "));
    for (const m of [mini, chart]) {
      m.querySelector(".here").setAttribute(
        "transform",
        "translate(" + p.x + " " + -p.y + ") rotate(" + (-p.yaw * 180) / Math.PI + ")",
      );
      m.querySelector(".trail").setAttribute(
        "points",
        [[p.x, p.y], ...path].map(([x, y]) => x + "," + -y).join(" "),
      );
    }
    nav.hidden = !path.length;
    if (path.length) {
      let x = p.x,
        y = p.y,
        d = 0;
      for (const [a, b] of path) {
        d += Math.hypot(x - a, y - b);
        x = a;
        y = b;
      }
      $("#left").textContent = Math.ceil(d) + " m";
    }
  }
  function move(dx, dy, manual) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.12));
    dx /= n;
    dy /= n;
    const step = (x, y) => {
      if (!t.clear(p.x, p.y, x, y)) return false;
      p.x = x;
      p.y = y;
      return true;
    };
    for (let i = 0; i < n; i++) {
      if (!step(p.x + dx, p.y + dy)) {
        if (!manual) {
          path = [];
          break;
        }
        step(p.x + dx, p.y);
        step(p.x, p.y + dy);
      }
    }
    p.z = t.height(p.x, p.y);
  }
  function tick(now) {
    frame = 0;
    const dt = clamp((now - last) * 0.001, 0, 0.33);
    last = now;
    const key = (k) => +keys.has(k);
    const turn = key("arrowleft") - key("arrowright");
    if (turn) {
      p.yaw += turn * dt * 1.58;
      follow = false;
    }
    const f = key("w") + key("arrowup") - key("s") - key("arrowdown") - stickY;
    const r = key("d") - key("a") + stickX;
    const sprint = key("shift") || Math.hypot(stickX, stickY) > 0.94;
    const dist = dt * (sprint ? 5.2 : 2.55);
    if (f || r) {
      path = [];
      const k = dist / Math.max(1, Math.hypot(f, r)),
        c = Math.cos(p.yaw),
        s = Math.sin(p.yaw);
      move(k * (c * f + s * r), k * (s * f - c * r), true);
    } else if (path.length) {
      const [x, y] = path[0],
        dx = x - p.x,
        dy = y - p.y,
        d = Math.hypot(dx, dy);
      const diff = wrap(Math.atan2(dy, dx) - p.yaw);
      if (follow) {
        p.yaw += diff * Math.min(1, dt * 6);
        p.pitch += (0.04 - p.pitch) * Math.min(1, dt * 3);
      }
      const delta = Math.min(d, dt * (sprint ? 5.2 : 3.15));
      if (d > 0.001) move((delta * dx) / d, (delta * dy) / d, false);
      if (d <= delta + 0.001) path.shift();
    }
    refresh();
    redraw();
    if (path.length || f || r || turn) frame = requestAnimationFrame(tick);
  }
  function start() {
    if (!frame) {
      last = performance.now() - 16;
      frame = requestAnimationFrame(tick);
    }
  }
  function release() {
    joystick = null;
    stickX = stickY = 0;
    $("#nub").style.transform = "none";
  }
  function halt() {
    keys.clear();
    path = [];
    release();
    cancelAnimationFrame(frame);
    frame = 0;
    nav.hidden = true;
    for (const m of [mini, chart]) m.querySelector(".trail").setAttribute("points", "");
  }
  function spawn(i) {
    halt();
    label = "";
    [p.x, p.y, p.yaw, p.pitch] = starts[i];
    p.z = t.height(p.x, p.y);
    refresh();
    return p;
  }
  function look(dx, dy) {
    follow = false;
    const k = 1.65 / Math.max(366, $("canvas").clientHeight);
    p.yaw -= dx * k;
    p.pitch = clamp(p.pitch - dy * k, -1.36, 1.36);
    refresh();
    redraw();
  }
  function go(x, y) {
    halt();
    path = t.route(p.x, p.y, x, y);
    if (!path.length) return false;
    follow = true;
    refresh();
    start();
    return true;
  }
  function aim(e) {
    const b = $("canvas").getBoundingClientRect();
    const v = new Vector3(
      (2 * (e.clientX - b.left)) / b.width - 1,
      1 - (2 * (e.clientY - b.top)) / b.height,
      0.5,
    )
      .unproject(viewer.camera)
      .sub(viewer.camera.position)
      .normalize();
    for (let d = 0.16; d < 110; d += 0.14) {
      const x = p.x + v.x * d,
        y = p.y - v.z * d;
      if (x < -133 || x > 70 || y < -73 || y > 63) break;
      if (!t.valid(x, y) && p.z + 1.67 + v.y * d < t.height(x, y) + 5) {
        if (d > 1.2) return go(x - 0.6 * v.x, y + 0.6 * v.z);
        return false;
      }
      if (p.z + 1.67 + v.y * d <= t.height(x, y)) return go(x, y);
    }
    return false;
  }
  function keyDown(k) {
    if (!movingKeys.includes(k)) return false;
    keys.add(k);
    if (!frame && k !== "shift") {
      const now = performance.now();
      last = now - 32;
      tick(now);
    } else start();
    return true;
  }
  function push(e) {
    if (e.pointerId !== joystick) return;
    const r = stick.getBoundingClientRect(),
      dx = e.clientX - r.x - r.width / 2,
      dy = e.clientY - r.y - r.height / 2;
    const l = Math.max(r.width * 0.32, Math.hypot(dx, dy));
    stickX = dx / l;
    stickY = dy / l;
    $("#nub").style.transform = "translate(" + stickX * 30 + "px," + stickY * 30 + "px)";
    start();
  }
  stick.onpointerdown = (e) => {
    halt();
    joystick = e.pointerId;
    stick.setPointerCapture(e.pointerId);
    push(e);
  };
  stick.onpointermove = push;
  stick.onlostpointercapture = (e) => {
    if (e.pointerId === joystick) release();
  };
  $("#guide").onclick = halt;
  $("#finder").onclick = () => {
    halt();
    refresh();
    $("#mapHelp").textContent = "Choose a point to walk there, or jump to a landmark.";
    map.showModal();
  };
  $("#dismiss").onclick = () => map.close();
  chart.onclick = (e) => {
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(chart.getScreenCTM().inverse());
    let x = pt.x,
      y = -pt.y;
    if (Math.abs(x) < 9 && Math.abs(y) < 12) {
      x = -13.7;
      y = 0;
    }
    if (x > -97 && x < -76 && y > -26 && y < -12) {
      x = -104;
      y = -15;
    }
    if (go(x, y)) map.close();
    else $("#mapHelp").textContent = "That spot is blocked. Try the nearest path.";
  };
  document.querySelectorAll("#destinations button").forEach(
    (b, i) =>
      (b.onclick = () => {
        map.close();
        jump(i);
      }),
  );
  window.addEventListener("blur", halt);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) halt();
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  return { halt, look, keyDown, spawn, aim };
}

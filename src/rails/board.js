import { make } from "../machinery/hands.js";
import { svg } from "../dom.js";
import { refusals, thrown } from "./words.js";
// The tracks about an engine as a small plan beside the panel, with the way that she looks at the top. What
// stands on them is drawn as it moves. A click on a switch throws it, one on a table turns it on, and one
// on a mark at its rim brings it to that track.
const { cos, max, min, PI, sin } = Math;
const LEG = 16; // metres of the way that a switch is set to
const SIZES = [70, 120, 200, 340, 600]; // metres from the engine to the edge
const line = (points) => "M" + points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L");
let size = 1, folded = false; // from one engine to the next

// say(text) tells what has come of a click, and stir() asks for a new picture.
export function trackBoard({ say, stir }) {
  const box = document.getElementById("tracks");
  let shown = null, places = [], route = null, was = null, rolling = [], drawn = []; // what stands there, and how each was drawn last
  const world = svg("g"), paper = svg("svg", { viewBox: "-100 -100 200 200", role: "img", "aria-label": "The tracks near the engine" }, world);
  const lay = { tracks: svg("g"), route: svg("path", { class: "route" }), marks: svg("g"), stock: svg("g") };
  world.append(lay.tracks, lay.route, lay.stock, lay.marks);
  const button = (text, title, act) => make("button", { type: "button", textContent: text, title, onclick: (e) => { act(); e.currentTarget.blur(); stir(); } });
  const zoom = (by) => { size = max(0, min(SIZES.length - 1, size + by)); was = null; show(); };
  const fold = button("", "", () => { folded = !folded; label(); });
  const head = make("div", {}, make("strong", { textContent: "Tracks" }), button("−", "More of the tracks", () => zoom(1)), button("+", "Less of the tracks", () => zoom(-1)), fold);
  const label = () => { box.classList.toggle("folded", folded); fold.textContent = folded ? "Show" : "Hide"; fold.title = folded ? "Show the plan of the tracks" : "Hide the plan of the tracks"; };
  paper.addEventListener("wheel", (e) => { e.preventDefault(); zoom(Math.sign(e.deltaY)); }, { passive: false });

  // Something that a click works, with a wide target round it.
  function mark(kind, [x, y], title, act) {
    const node = svg("g", { class: kind, transform: `translate(${x} ${y})`, tabindex: 0, role: "button" }, svg("title", {}, title()), svg("circle", { class: "target" }), svg("circle", { class: "dot" }));
    const go = (e) => { e.preventDefault(); e.stopPropagation(); say(act()); node.firstChild.textContent = title(); was = null; show(); stir(); };
    node.addEventListener("click", go);
    node.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") go(e); });
    lay.marks.append(node);
    return node;
  }
  function open(train) {
    close();
    const { network } = train.yard;
    if (!network) return;
    shown = train;
    for (const track of network.tracks) if (!track.table) lay.tracks.append(svg("path", { class: track.gauge, d: line(track.points) }, svg("title", {}, track.name)));
    for (const sw of network.switches) {
      const main = network.tracks[sw.track], side = network.tracks[sw.branch], leg = svg("path", { class: "leg" });
      lay.marks.append(leg);
      const node = mark("switch", main.at(sw.at), () => `Set for ${sw.names[sw.set]}. Throw it for ${sw.names[1 - sw.set]}`, () => thrown(network.throw(sw), sw.names[sw.set]));
      let lies = null;
      places.push({ node, set() {
        if (lies === sw.set) return;
        lies = sw.set;
        const from = main.at(sw.at);
        leg.setAttribute("d", line([0, 0.25, 0.5, 0.75, 1].map((k) => (k ? sw.set ? side.at(sw.end ? side.length - k * LEG : k * LEG) : main.at(sw.at + sw.way * k * LEG) : from).slice(0, 2))));
      } });
    }
    for (const table of network.tables) {
      const [x, y] = table.at, r = table.radius, deck = svg("path", { class: "deck" });
      lay.marks.append(svg("circle", { class: "pit", cx: x, cy: y, r }), deck);
      const answer = (why) => refusals[why] ?? "The crew leans on the poles, and the table swings.";
      const node = mark("table", [x, y], () => "Turn the table on to the next track", () => answer(network.turn(table)));
      let lies = null;
      places.push({ node, set() { if (lies === table.angle) return; lies = table.angle; const c = r * cos(table.angle), d = r * sin(table.angle); deck.setAttribute("d", line([[x - c, y - d], [x + c, y + d]])); } });
      for (const s of table.spokes) places.push({ node: mark("spoke", [x + (r + 2.5) * cos(s.angle), y + (r + 2.5) * sin(s.angle)], () => `Bring the table to ${network.tracks[s.track].name}`, () => answer(network.bring(table, s.track))), set() {} });
    }
    box.replaceChildren(head, paper);
    box.hidden = false;
    label();
    show();
  }
  function close() {
    if (!shown) return;
    shown = route = was = null;
    places = [];
    rolling = [];
    drawn = [];
    for (const g of [lay.tracks, lay.marks, lay.stock]) g.replaceChildren();
    box.hidden = true;
  }
  // Called some times a second, and after every click.
  function show() {
    if (!shown || folded) return;
    const { yard, loco } = shown, { network, path } = yard, poses = yard.poses(), { x, y, yaw } = poses.get(loco).pose;
    const key = [x, y, yaw].map((v) => v.toFixed(2)).join() + size + network.switches.map((s) => s.set).join("") + network.tables.map((t) => t.angle.toFixed(3)) + network.cuts.length;
    if (key === was) return;
    was = key;
    const far = SIZES[size], k = 100 / far, c = cos(yaw), s = sin(yaw), px = 1 / k / 1.35; // px is one point on the page in metres
    world.setAttribute("transform", `matrix(${k * s} ${-k * c} ${-k * c} ${-k * s} ${-k * (s * x - c * y)} ${k * (c * x + s * y)})`);
    for (const place of places) {
      const { node, set } = place, [, target, dot] = node.children;
      if (place.size !== size) { place.size = size; target.setAttribute("r", 11 * px); dot.setAttribute("r", (size > 2 ? 2.2 : 3.6) * px); }
      set();
    }
    if (route !== path) lay.route.setAttribute("d", line((route = path).points));
    const all = [...network.vehicles()];
    while (rolling.length < all.length) { const one = svg("rect", { rx: 0.4 }); rolling.push(one); lay.stock.append(one); }
    while (rolling.length > all.length) { rolling.pop().remove(); drawn.length = rolling.length; }
    all.forEach(({ pose, length, wide, road, engine, guest }, i) => {
      // A thing that has not moved keeps its pose, and needs no new drawing.
      const last = drawn[i];
      if (!guest && last?.pose === pose && last.size === size && last.road === road) return;
      drawn[i] = { pose, size, road };
      const w = max(wide, 4 * px), one = rolling[i];
      for (const [name, v] of [["x", -length / 2], ["y", -w / 2], ["width", length], ["height", w], ["transform", `translate(${pose.x} ${pose.y}) rotate(${(pose.yaw * 180) / PI})`], ["class", (road === yard ? "mine" : "other") + (engine ? " engine" : "")]]) one.setAttribute(name, v);
    });
  }
  return { open, close, show };
}

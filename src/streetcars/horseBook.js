import { bind, kbd, link, roadDrawing, steps, table } from "../machinery/manual.js";
import { BREATH, HorseCar, MPH, PACES, REST, build, controls } from "./horse.js";
import { stands } from "./horseModel.js";
import { Route } from "./route.js";
// The rule book of a horse car: plain strings, so that the tests can read them without a
// browser. Distances are measured on the machine itself when the book is first opened.
const { abs, max, min, round } = Math;
const YARD = 0.9144;
const yards = (m) => `${round(m / YARD)} yards <small>(${round(m)} m)</small>`;

// --- Measured on the machine. ---
const car = (spec, grade, s = 300) => { const c = new HorseCar(spec, new Route(Array.from({ length: 201 }, (_, i) => [i * 4, 0, i * 4 * grade]), { id: "slope" })); c.place(s, 1); c.ctl.brake = 0; return c; };
// Metres in which she stands, from a speed in metres a second, with the lines drawn in and
// the brake wound on as fast as a hand can.
export function pullUp(spec, speed, grade = 0) {
  const c = car(spec, grade), from = c.s;
  c.v = c.gait = speed;
  for (let t = 0; t < 60 && !c.wrecked && (t < 0.5 || c.v); t += 0.05) { c.ctl.brake = min(0.8, t * 0.9); c.step(0.05); }
  return c.s - from;
}
// How far they take her up a hill at a walk before they are blown, and how fast.
export function climb(spec, grade) {
  const c = car(spec, grade, 20);
  c.pace = 1;
  while (c.clock < 400 && !c.blown && c.room > 5) c.step(0.05);
  return { far: c.blown ? c.travelled : Infinity, mph: (c.travelled / c.clock) * MPH };
}

// The front platform, as the driver sees it: left is left, and up is up.
const f1 = (v) => v.toFixed(1);
function platformDrawing(spec, numbers) {
  const at = stands(spec.cars[0]), wide = 500, high = 470, k = 190, { F } = at, W = at.w - 0.1;
  const X = (l) => wide / 2 - l * k, Y = (z) => high - 30 - (z - F) * k, out = [], add = (...some) => out.push(...some);
  const box = (kind, l0, l1, z0, z1) => `<path class="${kind}" d="M${f1(X(l0))} ${f1(Y(z0))}H${f1(X(l1))}V${f1(Y(z1))}H${f1(X(l0))}Z"/>`;
  const path = (points, kind = "line") => `<path class="${kind}" d="M${points.map(([l, z]) => `${f1(X(l))} ${f1(Y(z))}`).join("L")}"/>`;
  const eye = F + 1.67;
  for (const side of [-1, 1]) add(path([[side * 0.04, eye], [side * 0.5, at.rail]], "fine"));
  add(path([[-W, eye], [W, eye]], "fine"));
  // The backs, necks and ears of the two horses beyond the dash.
  for (const side of [-1, 1]) {
    const l = side * 0.24, p = (pts) => path([...pts, ...pts.map(([x, z]) => [-x, z]).reverse()].map(([x, z]) => [l + x, F + z]), "wood");
    add(p([[0.17, 0.95], [0.16, 1.12], [0.08, 1.2]]), p([[0.07, 1.2], [0.06, 1.42], [0.055, 1.54], [0.03, 1.47]]));
  }
  add(box("iron", -W, W, F, at.rail - 0.02), box("wood", -W, W, at.rail - 0.02, at.rail + 0.02), box("wood", -W, W, F - 0.06, F));
  for (const l of [-W, W]) add(box("wood", l - 0.02, l + 0.02, F, F + 2));
  const [, bl, bz] = at.brake, [, gl] = at.gong;
  add(box("steel", bl - 0.017, bl + 0.017, F, bz), box("brass", bl - 0.02, bl + 0.24, bz, bz + 0.035), box("wood", bl + 0.21, bl + 0.255, bz + 0.03, bz + 0.17), box("brass", gl - 0.03, gl + 0.03, F, F + 0.05));
  for (const [, l, z] of [at.up, at.whoa]) for (const e of [-1, 1]) add(path([[l + e * 0.02, z + 0.03], [l + e * 0.03, z - 0.36]]));
  const spots = { up: [at.up[1], at.up[2] - 0.2, 38, 8], whoa: [at.whoa[1], at.whoa[2] - 0.2, -38, 8], brake: [bl + 0.1, bz + 0.03, 0, -42], gong: [gl, F + 0.04, 0, -40] };
  const tags = numbers.map(({ id, n }) => {
    if (!spots[id]) return "";
    const [l, z, dx, dy] = spots[id], x = X(l), y = Y(z), m = 1 - 12.5 / Math.hypot(dx, dy);
    return `<g><path class="lead" d="M${f1(x)} ${f1(y)}l${f1(dx * m)} ${f1(dy * m)}"/><circle class="tag" cx="${f1(x + dx)}" cy="${f1(y + dy)}" r="12.5"/><text x="${f1(x + dx)}" y="${f1(y + dy + 5.6)}">${n}</text></g>`;
  });
  const behind = numbers.filter(({ id }) => !spots[id]).map(({ n }, i) => `<circle class="tag" cx="${46 + i * 32}" cy="496" r="12.5"/><text x="${46 + i * 32}" y="501.6">${n}</text>`);
  return `<svg class="cab" viewBox="0 0 ${wide} 515" role="img" aria-label="Line drawing of the front platform, looking ahead over the horses. The numbers are explained in the list below.">
<g>${out.join("")}</g><rect class="frame" x="3" y="3" width="${wide - 6}" height="${high - 6}" rx="3"/>${tags.join("")}<g>${behind.join("")}<text class="aside" x="${40 + behind.length * 32}" y="501.6">behind you</text></g></svg>`;
}

export function pages(spec, route) {
  const m = build(spec), o = spec.cars[0], list = controls(spec), [first, last] = spec.line?.ends ?? ["one end", "the other"], key = (c) => kbd(...c.keys);
  let n = 0;
  const numbers = list.filter((c) => !c.apart).map((c) => ({ ...c, n: ++n }));
  let steep = 0;
  for (let s = 8; s < route.length - 8; s += 2) if (abs(route.grade(s, 6)) > abs(steep)) steep = route.grade(s, 6);
  const worst = max(0.02, abs(steep)), hill = climb(spec, worst), one = round(1 / worst), start = spec.record?.at ? route.nearest(...spec.record.at).s : route.length / 2;
  const row = (words, grade) => [words, yards(pullUp(spec, PACES[1], -grade)), yards(pullUp(spec, PACES[2], -grade))];
  const pounds = (kg) => (round(kg / 0.45359 / 100) * 100).toLocaleString("en-US");
  return bind([
    ["title", "Title page", `<div class="titlepage"><p class="company">${spec.company}</p><hr><p class="rules">Rules</p><p>for drivers and conductors of the</p><p class="engine">${spec.name}</p><p class="kind">${o.body ? "closed" : "open"} car with two horses</p><hr>
      <p class="maker">${first}<br>to ${last}</p></div>
      <p>The horses pull the car by their traces. They cannot push it back, and they cannot hold it. For that you have the brake.</p>
      <dl class="figures"><div><dt>Horses</dt><dd>${m.horses}</dd></div><div><dt>A walk</dt><dd>${(PACES[1] * MPH).toFixed(1)} mph</dd></div><div><dt>A trot</dt><dd>${(PACES[2] * MPH).toFixed(1)} mph</dd></div><div><dt>Car, empty</dt><dd>${pounds(m.tare)} lb.</dd></div></dl>
      <!--contents-->`],
    ["platform", "The front platform", `<p>You stand on the front platform and look ahead over the backs of the horses. The lines hang over the dash, and the brake is at your left.</p>
      ${platformDrawing(spec, numbers)}
      <ol class="legend" style="columns:2">${numbers.map((c) => `<li value="${c.n}"><span class="n">${c.n}</span> ${c.name} ${key(c)}</li>`).join("")}</ol>`],
    ["controls", "The controls", `<p>Press the key, or take hold of the thing itself. While this book is open the car waits for you.</p>
      ${table(["Name", "Key", "What it does"], list.map((c) => [c.name, key(c), c.does]), "controls")}`],
    ["start", "Getting under way", steps([
      `Look that nobody stands on the track. Ring the gong, ${kbd("Space")}.`,
      `Shake the lines, ${kbd("↑")}. The horses lean into their collars.`,
      `Wind the brake off, ${kbd("V")}. She begins to roll, and they walk.`,
      `On an easy road shake the lines once more, ${kbd("↑")}. They trot.`,
    ]) + `<p><strong>Uphill</strong> tell them to get up <em>first</em>, and then let the brake off. Otherwise she rolls back and drags them with her.</p>
      <p><strong>Downhill</strong> let the brake off only a little. The car rolls by itself, and the horses only have to keep out of its way.</p>`],
    ["stopping", "Stopping", `<p>Do two things. Draw in the lines, ${kbd("↓")}: from a trot they walk, and from a walk they stand. And wind on the brake, ${kbd("B")}. The horses stop at once. The car does not.</p>
      <p><strong>The traces</strong> tell you how you do. Tight is well. Slack is well enough for a moment. When the car is <em>at their heels</em>, brake, or let them go on.</p>
      <p>From a walk and from a trot she comes to a stand in:</p>
      ${table(["", "A walk", "A trot"], [row("On the level", 0), row("Down 1 in 20", 0.05), ...(worst > 0.065 ? [row(`Down 1 in ${one}`, worst)] : [])], "stops")}
      <p><strong>Sliding.</strong> Wound on hard, the wheels lock and slide on the dirty rail. Ease the brake, ${kbd("V")}, until they turn again.</p>
      <p><strong>Corners.</strong> Take a corner at a walk.</p>`],
    ["horses", "The horses", `<p>On the level two horses take the car along at a trot all day. A hill takes their breath. ${hill.far < Infinity ? `Up 1 in ${one} they walk about ${round(hill.far / YARD / 10) * 10} yards and are blown.` : `Up 1 in ${one} they go at a walk of ${hill.mph.toFixed(1)} miles an hour.`}</p>
      <p>Look at <em>their wind</em>. When it says that they blow hard, bring her to a stand and wind the brake on. Horses that have to hold the car on a hill get no rest. After ${round(BREATH / REST / 10) * 10} seconds they are fresh again.</p>
      <p>Never trot them uphill. Never ask them to pull against the brake.</p>`],
    ["road", "The road ahead", `${roadDrawing({ limits: [0, route.length], front: start, ends: [first, last] }, route)}
      <p>The steepest place is 1 in ${one}.</p>
      <p><strong>One track.</strong> Cars pass each other only where the track is double. The conductor tells you if a car comes the other way. Wait for it at the turnout.</p>
      <p><strong>At the end of the line</strong> bring her to a stand and press ${kbd("Q")}. The horses are unhitched and led round to the other end, and you carry the lines after them. The car itself does not turn.</p>`],
    ["trouble", "If something goes wrong", table(["What you see", "Why", "What to do"], [
      ["They pull, and she does not stir", "The brake is on, or the hill is too steep for tired horses.", `Brake off, ${kbd("V")}. On a hill brake on, ${kbd("B")}, and let them breathe first.`],
      ["The car is at their heels", "She runs faster than they do.", `Brake, ${kbd("B")}.`],
      ["She rolls back on a hill", "The brake came off before they pulled.", `Brake, ${kbd("B")}. Then ${kbd("↑")}, and only then ${kbd("V")}.`],
      ["They stand and will not go", "They are blown.", "Brake on, and wait."],
      ["The brake does not hold her", "The wheels are locked, and she slides.", `Ease it, ${kbd("V")}, and wind on again.`],
    ], "trouble")],
    ["sources", "What we know, and what we supposed", `
      <p class="modern">This page is written today. The book itself was made for this site. We found no rule book of the Seattle Street Railway.</p>
      <h4>From sources</h4>
      <p>The line opened on 23 September 1884 on Second Street, from the foot of the hill to Pike Street, says ${link("https://www.historylink.org/File/2691", "HistoryLink")}. Frank Osgood built it. Electric cars took its place in the spring of 1889. We read this in extracts.</p>
      <p>A photograph of the autumn of 1884 shows car No. 4 with two light horses side by side, and the driver on the front platform with the lines in hand. Another shows the open car No. 5 and the closed car No. 4, each with two horses, before the stable. No pole can be seen between the horses.</p>
      <p>The books say that the hills called for an extra horse on each car in 1885. We found no picture of it, so there are two here.</p>
      <h4>Supposed</h4>
      <p>The places of the turnouts are guesses. One photograph shows a car beside the rails that run on, below Pike Street, and four cars on one track had to pass somewhere. We do not know how the cars turned at the ends of the line. Here the horses are led round.</p>
      <p>The weight of the car and of the horses, their pace and their pull, the crank of the brake, the gong, the lamp and the rule book are common practice of the time, or our estimate. The horses get their breath back sooner here than in life.</p>
      <h4>Worked out</h4>
      <p>Speeds and distances in this book hold for the car of this site. They come from running it, not from history.</p>`],
  ]);
}

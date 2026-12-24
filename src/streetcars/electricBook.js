import { lines, roofAt } from "../later/fleet/electricCar.js";
import { bind, kbd, link, roadDrawing, steps, table } from "../machinery/manual.js";
import { build, controls, ElectricCar, MPH, POINTS } from "./electric.js";
import { Route } from "./route.js";
import { stands } from "./electricModel.js";
// The rule book of an electric car: plain strings, so that the tests can read them
// without a browser. Speeds and distances are measured on the machine itself when the
// book is first opened.
const { abs, max, min, round } = Math;
const FOOT = 0.3048, YARD = 0.9144;
const yards = (m) => { const n = m / YARD, k = n > 40 ? 5 : 1; return `${round(n / k) * k} yards <small>(${round(m)} m)</small>`; };

// --- Measured on the machine. ---
const slopes = new Map();
const slope = (grade) => {
  if (!slopes.has(grade)) slopes.set(grade, new Route(Array.from({ length: 301 }, (_, i) => [i * 4, 0, i * 4 * grade]), { id: "slope" }));
  return slopes.get(grade);
};
const car = (spec, grade, s = 300) => { const c = new ElectricCar(spec, slope(grade)); c.place(s, 1); return c; };
// Metres that she needs to stand from a speed, with sand, and the most that a slide needs.
export function pullUp(spec, mph, grade = 0) {
  const stop = (s, sand) => {
    const c = car(spec, grade, s), from = c.s;
    c.v = c.rim = mph / MPH;
    c.ctl.brake = 0;
    c.ctl.sand = sand;
    for (let t = 0; t < 90 && (t < 1 || c.v); t += 0.05) { c.ctl.brake = min(1, t * 0.8); c.step(0.05); }
    return c.s - from;
  };
  return { sand: stop(300, true), slide: max(...[160, 220, 280, 340, 400].map((s) => stop(s, false))) };
}
// Miles an hour that she reaches at a point of the handle, and the amperes it takes.
export function climb(spec, grade, point = POINTS - 1) {
  const c = car(spec, grade, 60);
  c.ctl.sand = true;
  for (let t = 0; t < 70; t += 0.05) {
    c.ctl.handle = min(point, 1 + t * 0.8);
    c.ctl.brake = max(0, 1 - t * 0.6);
    c.step(0.05);
    if (c.s > 1100) c.s = 300;
  }
  return { mph: c.v * MPH, amps: c.draw };
}

// The front platform, as the motorman sees it: left is left, and up is up.
const f1 = (v) => v.toFixed(1);
function platformDrawing(spec, numbers) {
  const o = spec.cars[0], q = lines(o), at = stands(o), wide = 500, high = 500, k = 190;
  const X = (l) => wide / 2 - l * k, Y = (z) => high - 34 - (z - at.F) * k, out = [], add = (...some) => out.push(...some);
  const box = (kind, l0, l1, z0, z1) => `<path class="${kind}" d="M${f1(X(l0))} ${f1(Y(z0))}H${f1(X(l1))}V${f1(Y(z1))}H${f1(X(l0))}Z"/>`;
  const round1 = (kind, l, z, r) => `<circle class="${kind}" cx="${f1(X(l))}" cy="${f1(Y(z))}" r="${f1(r * k)}"/>`;
  const line = (l0, z0, l1, z1, kind = "line") => `<path class="${kind}" d="M${f1(X(l0))} ${f1(Y(z0))}L${f1(X(l1))} ${f1(Y(z1))}"/>`;
  const W = q.w - 0.08, dash = q.z + 0.76 - at.F;
  // The road ahead, the dash, the floor, the posts and the edge of the hood.
  const F = at.F, eye = F + 1.67;
  for (const side of [-1, 1]) add(line(side * 0.04, eye, side * 0.42, F + dash, "fine"));
  add(line(-W, eye, W, eye, "fine"));
  add(box("iron", -W, W, F, F + dash), line(-W, F + dash + 0.08, W, F + dash + 0.08));
  add(box("wood", -W, W, F - 0.06, F));
  for (const l of o.vestibule ? [-W, -0.4, 0.4, W] : [-W, W]) add(box("wood", l - 0.025, l + 0.025, o.vestibule ? F + dash : F, F + 2.2));
  const hood = Array.from({ length: 13 }, (_, i) => { const l = W * (1 - i / 6); return `${f1(X(l))} ${f1(Y(min(F + 2.42, roofAt(o, q.h - 0.3, l))))}`; });
  add(`<path class="line" d="M${hood.join("L")}"/>`);
  // Headlamp, seen from behind.
  add(box("iron", -0.11, 0.11, F + dash + 0.02, F + dash + 0.28));
  const [, hl, hz] = at.handle, [, rl, rz] = at.reverse, [, bl, bz] = at.brake, [, sl] = at.sand, [, kl, kz] = at.breaker, [, gl] = at.gong;
  add(box("steel", hl - 0.035, hl + 0.035, F, hz - 0.06), box("steel", hl - 0.125, hl + 0.125, hz - 0.07, hz - 0.02), box("brass", hl - 0.2, hl + 0.02, hz, hz + 0.03), box("wood", hl - 0.22, hl - 0.18, hz + 0.02, hz + 0.14));
  add(box("steel", rl - 0.025, rl + 0.025, F, rz - 0.06), box("steel", rl - 0.07, rl + 0.07, rz - 0.07, rz - 0.02), box("brass", rl - 0.12, rl + 0.02, rz, rz + 0.026), box("wood", rl - 0.14, rl - 0.1, rz + 0.02, rz + 0.08));
  add(box("steel", bl - 0.017, bl + 0.017, F, bz), box("brass", bl - 0.02, bl + 0.24, bz, bz + 0.035), box("wood", bl + 0.21, bl + 0.255, bz + 0.03, bz + 0.17));
  add(line(sl, F, sl, F + 0.82), round1("brass", sl, F + 0.84, 0.024));
  add(box("iron", kl - 0.1, kl + 0.1, kz - 0.05, kz), box("wood", kl - 0.07, kl - 0.03, kz - 0.17, kz - 0.05));
  add(box("brass", gl - 0.03, gl + 0.03, F, F + 0.05));
  const spots = {
    handle: [hl - 0.12, hz + 0.02, 34, -34], reverse: [rl - 0.02, rz, -30, -34], brake: [bl + 0.1, bz + 0.03, 0, -44], sand: [sl, F + 0.84, 30, -26],
    breaker: [kl - 0.05, kz - 0.15, 36, 22], gong: [gl, F + 0.04, 0, -40],
  };
  const tags = numbers.map(({ id, n }) => {
    const spot = spots[id];
    if (!spot) return "";
    const [l, z, dx, dy] = spot, x = X(l), y = Y(z), m = 1 - 12.5 / Math.hypot(dx, dy);
    return `<g><path class="lead" d="M${f1(x)} ${f1(y)}l${f1(dx * m)} ${f1(dy * m)}"/><circle class="tag" cx="${f1(x + dx)}" cy="${f1(y + dy)}" r="12.5"/><text x="${f1(x + dx)}" y="${f1(y + dy + 5.6)}">${n}</text></g>`;
  });
  const behind = numbers.filter(({ id }) => !spots[id]).map(({ n }, i) => `<circle class="tag" cx="${46 + i * 32}" cy="526" r="12.5"/><text x="${46 + i * 32}" y="531.6">${n}</text>`);
  return `<svg class="cab" viewBox="0 0 ${wide} 545" role="img" aria-label="Line drawing of the front platform, looking ahead. The numbers are explained in the list below.">
<defs><clipPath id="platform-frame"><rect x="3" y="3" width="${wide - 6}" height="${high - 6}" rx="3"/></clipPath></defs>
<g clip-path="url(#platform-frame)">${out.join("")}</g><rect class="frame" x="3" y="3" width="${wide - 6}" height="${high - 6}" rx="3"/>${tags.join("")}<g>${behind.join("")}<text class="aside" x="${40 + behind.length * 32}" y="531.6">behind you</text></g></svg>`;
}

const cap = (words) => { const w = words.replace(/^the /, ""); return w[0].toUpperCase() + w.slice(1); };
// What each build of car can say of itself.
const known = {
  electric: `<p>The car is drawn after a photograph of No. 8 of about 1890. ${link("https://digitalcollections.lib.washington.edu/digital/collection/imlsmohai/id/2866", "MOHAI, SHS7701")}. It shows the six arched windows, the gilt corners, the round hood, the single truck, and a switch with a cord under the hood. Its colours are guessed from the greys.</p>`,
  "electric-green-lake": `<p>The car is drawn after a photograph of No. 1 of the Green Lake road. ${link("https://digitalcollections.lib.washington.edu/digital/collection/laroche/id/47", "University of Washington, La Roche 47")}. The roof board reads Lake Union, Fremont and Edgewater. Its colours are guessed from the greys.</p>`,
  "electric-consolidated": `<p>The car is drawn after two photographs of about 1894. ${link("https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/64", "University of Washington, Seattle 64")} and ${link("https://digitalcollections.lib.washington.edu/digital/collection/seattle/id/882", "882")}. They show the glazed ends, the open seats beside them and the long steps. Its colours are guessed from the greys.</p>`,
};

export function pages(spec, route) {
  const m = build(spec), o = spec.cars[0], list = controls(spec), [first, last] = spec.line?.ends ?? ["one end", "the other"];
  const key = (c) => kbd(...c.keys), look = Object.keys(known).includes(o.name) ? o.name : o.vestibule ? "electric-consolidated" : "electric";
  let n = 0;
  const numbers = list.filter((c) => !c.apart).map((c) => ({ ...c, n: ++n }));
  // The steepest place of this road, and what she does there.
  let steep = [0, 0], tight = 0;
  for (let s = 8; s < route.length - 8; s += 2) {
    const g = route.grade(s, 6);
    if (abs(g) > abs(steep[0])) steep = [g, s];
    tight = max(tight, abs(route.curve(s)));
  }
  const worst = max(0.02, abs(steep[0])), hill = climb(spec, worst), flat = climb(spec, 0), bend = tight > 0.02 ? Math.sqrt(1.05 / tight) * MPH : 0;
  const start = spec.record?.at ? route.nearest(...spec.record.at).s : route.length / 2;
  const far = round(m.ohms * (max(m.power ? route.nearest(...m.power).s : route.length, m.power ? route.length - route.nearest(...m.power).s : 0) / 1000) * hill.amps);
  const row = (g, words) => [words, ...[4, 8, 12].map((v) => { const { sand, slide } = pullUp(spec, v, -g); return `${yards(sand)}${slide > sand * 1.3 ? `<br><small>sliding ${round(slide / YARD)} yards</small>` : ""}`; })];
  return bind([
    ["title", "Title page", `<div class="titlepage"><p class="company">${spec.company}</p><hr><p class="rules">Rules</p><p>for motormen and conductors of the</p><p class="engine">${spec.name}</p><p class="kind">electric street car on a single truck</p><hr>
      <p class="maker">${cap(first)}<br>to ${last}</p></div>
      <p>There is no fire in her and no steam. The current comes down the pole from the wire, goes through the rheostat and the motors, and home through the rails.</p>
      <dl class="figures"><div><dt>Motors</dt><dd>${m.motors} of ${m.horsepower} h.p.</dd></div><div><dt>Pressure</dt><dd>${m.volts} volts</dd></div><div><dt>Wheels</dt><dd>${round((m.wheel * 2) / 0.0254)} in.</dd></div><div><dt>Car, empty</dt><dd>${(round(m.tare / 0.45359 / 100) * 100).toLocaleString("en-US")} lb.</dd></div></dl>
      <!--contents-->`],
    ["platform", "The front platform", `<p>You stand on the front platform and look ahead. The current is in your left hand, the brake in your right.</p>
      ${platformDrawing(spec, numbers)}
      <ol class="legend" style="columns:2">${numbers.map((c) => `<li value="${c.n}"><span class="n">${c.n}</span> ${c.name} ${key(c)}</li>`).join("")}</ol>
      <p class="small">The trolley rope hangs at the rear platform. It is the conductor’s, who comes when you press ${kbd("T")}.</p>`],
    ["controls", "The controls", `<p>Press the key, or take hold of the thing itself. While this book is open the car waits for you.</p>
      ${table(["Name", "Key", "What it does"], list.map((c) => [c.name, key(c), c.does]), "controls")}`],
    ["start", "Getting under way", steps([
      `See that the lamps burn. ${kbd("L")} They tell you that the wire is alive. See that the hood switch is closed, ${kbd("K")}, and the reversing handle ahead, ${kbd("→")}.`,
      `Ring the gong twice, ${kbd("Space")}. People stand on the track and talk.`,
      `Take the first point of the rheostat, ${kbd("↑")}. Wind the brake off, ${kbd("V")}. On the level she begins to creep.`,
      `Take the next point when the pull slackens, about one in a second. All the resistance is in at the first point, and none at the ${POINTS - 1}th.`,
      `Do not stay on the points between. They are for starting. What the rheostat holds back turns to heat under the floor.`,
      `The last point, the loop, weakens the magnets. She runs faster on it on a level road, and pulls less.`,
    ]) + `<p><strong>On a hill</strong> she runs back as soon as the brake is off. Take the third point <em>first</em>, so that she leans into the brake. Then let it off, ${kbd("V")}, and go on up the points. If a wheel spins, go back a point and give her sand, ${kbd("G")}.</p>`],
    ["running", "Running and stopping", `
      <p><strong>Off means off.</strong> To slow down, throw the handle right off, ${kbd("↓")}, and let her roll. You cannot hold back a car with the rheostat.</p>
      <p><strong>The brake</strong> is a chain that you wind on a staff, ${kbd("B")}. It takes more than a second to wind on. Shut off early, wind it on, and let it off a little as she comes to a stand. Nobody falls over then.</p>
      <p><strong>Sliding.</strong> Wound on hard on a dirty rail, the wheels lock. Then she slides, and slides further than she would have rolled. Ease the brake, ${kbd("V")}, give her sand, ${kbd("G")}, and wind on again.</p>
      <p>From these speeds she comes to a stand in, with the brake wound hard on and sand on the rail:</p>
      ${table(["", "4 mph", "8 mph", "12 mph"], [row(0, "On the level"), row(0.05, "Down 1 in 20"), ...(worst > 0.07 ? [row(worst, `Down 1 in ${round(1 / worst)}`)] : [])], "stops")}
      <p><strong>Corners.</strong> ${bend ? `Round the sharpest curve of this road go no faster than ${bend < 4 ? "a walk, about " : ""}${max(2, Math.floor(bend))} miles an hour. Faster, and the trolley leaves the wire. Much faster, and she leaves the rails.` : "This road has no sharp corner. On one that has, go round at a walk, or the trolley leaves the wire."}</p>
      <p><strong>Backing.</strong> Pull the reversing handle back, ${kbd("←")}, only at a stand. Go at a walk, since the pole is now ahead of you and digs into the wire.</p>`],
    ["road", "The road ahead", `${roadDrawing({ limits: [0, route.length], front: start, ends: [first, last] }, route)}
      <p>The steepest place is 1 in ${round(1 / worst)}. With all the resistance out she climbs it at about ${round(hill.mph)} miles an hour and takes ${round(hill.amps / 5) * 5} amperes. On the level the same point gives ${round(flat.mph)} miles an hour with ${round(flat.amps / 5) * 5}. The hill sets its own speed, and you cannot hurry her.</p>
      <p><strong>Weak wire.</strong> The current for every car comes through one thin wire. ${far > 12 ? `At the far end from the power house you lose some ${round(far / 5) * 5} volts on a hill, and more while other cars start.` : "While other cars start, there is less left for you."} The lamps burn yellow then. That is no fault of yours.</p>
      <p><strong>At the end of the line</strong> bring her to a stand and press ${kbd("Q")}. You carry the handles to the other platform, and the conductor walks the pole round. She is dark and dead for those seconds.</p>`],
    ["trolley", "The trolley", `
      <p>The wheel on the pole runs under the wire, ${round((o.pole ?? 5.8) / FOOT)} feet above the rail. Springs press it up. It <em>trails</em>: the pole always slopes back from the way you go.</p>
      <p><strong>When it leaves the wire</strong> the lamps go out and she rolls on. She has no current then, but she has her brake. Handle off, ${kbd("↓")}. Bring her to a stand, ${kbd("B")}. Then have the wheel set on the wire, ${kbd("T")}. It takes the conductor a few seconds to find it in the dark.</p>
      <p>If you leave the handle on, the current strikes with a blue flash when the wheel touches the wire.</p>
      <p><strong>The hood switch</strong>, ${kbd("K")}, cuts off the motors and leaves the lamps. Open it before anyone goes under the car.</p>
      <p><strong>The fuse</strong> is a strip of soft metal in a box on the frame. It carries ${round(m.fuse)} amperes, and melts with a bang if you take the points too fast or pull against the brake. Bring her to a stand, open the hood switch, ${kbd("K")}, and put in a new one, ${kbd("R")}. Close the switch again.</p>
      <p><strong>The headlamp</strong>, ${kbd("X")}, burns oil. It shines when everything else is dark.</p>`],
    ["trouble", "If something goes wrong", table(["What you see", "Why", "What to do"], [
      ["The lamps are out", "The trolley is off, or tied down.", `Handle off, brake, and then ${kbd("T")}.`],
      ["Lamps burn, but she does not move", "The fuse has gone, the hood switch is open, or the reversing handle stands off.", `${kbd("K")}, ${kbd("→")}. For a fuse ${kbd("K")} and ${kbd("R")}.`],
      ["The wheels spin", "Too much current for a greasy rail.", `Back a point or two, ${kbd("↓")}. Sand, ${kbd("G")}.`],
      ["She runs back on a hill", "The brake came off before the current was on.", `Brake, ${kbd("B")}. Begin again with the third point.`],
      ["The brake does not hold her", "The wheels are locked, and she slides.", `Ease it, ${kbd("V")}, sand, ${kbd("G")}, and wind on again.`],
      ["You must stop, and the brake is not enough", "A wagon on the track, or a child.", `Handle off, reversing handle back, ${kbd("←")}, and one point. If the wire is dead, do the same: the motors then drive each other as dynamos, and hold her to a creep. It is hard on the gears.`],
      ["A smell of varnish", "The motors are too hot. You held her on a hill with the current, or pulled against the brake.", "Shut off and let her cool. Hold a car on the brake, never on the current."],
      ["Smoke from under the floor", "You ran too long on the points of resistance.", "All the resistance out, or the handle off."],
    ], "trouble")],
    ["sources", "What we know, and what we supposed", `
      <p class="modern">This page is written today. The book itself was made for this walk. We found no rule book of a Seattle electric line.</p>
      <h4>From sources</h4>
      ${known[look]}
      <p>The first electric cars ran on 31 March 1889, says HistoryLink. We read that account only in extracts. Elihu Thomson wrote in 1888 that the Thomson-Houston company had the contract for Seattle, that a rheostat in the armature circuit starts and stops the motor, and that all the resistance is in at the start. We read this too in extracts.</p>
      <p>A second photograph of a car on Second Street shows the motorman with a hand on each of two cranks. ${link("https://digitalcollections.lib.washington.edu/digital/collection/boydBraas/id/96", "University of Washington, Boyd and Braas 96")}.</p>
      <p>The reversing switch at each end, and the loop that cuts out part of the field, are in a patent of the company filed in July 1889, US 452,422. A car that the company sent to Melbourne in 1888 had a fuse on the frame, switches over the platforms, and gears in two pairs. Controllers that set two motors first in series came in 1892, so there is none here.</p>
      ${m.engines ? `<p>The power house had ${m.engines}.</p>` : ""}
      <h4>Supposed</h4>
      <p>We found neither the maker nor the number and power of the motors of the Seattle cars in a source that we could open. The ${m.motors} motors of ${m.horsepower} horse power, the ${POINTS} points of the handle, their gears, the ${m.volts} volts, the size of the fuse, the weight of the car, the resistance of the wire and the cable that feeds it on long lines, the sand, the form of the handles, the inside of the car and the note of the gong are common practice of the time, or our estimate.</p>
      <h4>Worked out</h4>
      <p>Speeds, currents and distances in this book hold for the car of this walk. They come from running it on this road, not from history.</p>`],
  ]);
}

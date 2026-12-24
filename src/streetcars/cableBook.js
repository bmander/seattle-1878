import { bind, kbd, link, steps, table } from "../machinery/manual.js";
import { Line } from "../engines/rails.js";
import { BITE, CableCar, controls, MPH, turns, YARD } from "./cable.js";
// The rules for gripmen that lie on the car. The pages are plain strings, so the tests
// can read them. The figures come from runs of src/streetcars/cable.js on made-up hills.
const { abs, cos, max, min, round, sin } = Math;
const f1 = (x) => x.toFixed(1);
const yards = (m) => `${m < 9 ? round(m / YARD) : round(m / YARD / 5) * 5} yards`;
const oneIn = (grade) => (abs(grade) < 0.005 ? "level" : `1 in ${round(1 / abs(grade))}`);

// --- Measured on the machine itself. ---
const slope = (grade) => Object.assign(new Line([[0, 0, 0], [4000, 0, 4000 * grade]]), { loop: false });
// Metres that she runs on after the rope is let go at full speed. A minus is downhill.
export function pullUp(spec, grade, hands) {
  const car = new CableCar({ ...spec, cable: { ...spec.cable, let_go: [], speeds: undefined } }, slope(grade)).place(2000, 1);
  car.chocks = false;
  car.v = car.speed;
  Object.assign(car.ctl, { grip: 0, wheel: 0, track: 0, rear: false });
  car.rear = 0;
  for (let t = 0; t < 60 && car.v > 0.01; t += 1 / 60) {
    // A hand takes about a second for each lever.
    for (const id of ["wheel", "track"]) if (hands[id]) car.ctl[id] = min(1, max(0, t - 0.6));
    car.ctl.rear = !!hands.rear;
    car.step(1 / 60);
    if (car.wrecked) return Infinity;
  }
  return car.v > 0.01 ? Infinity : car.s - 2000;
}
// The steepest places of the road, up and down as one goes out, over a car's length.
export function steepest(route) {
  let up = [0, 0], down = [0, 0];
  for (let s = 10; s < route.length - 10; s += 4) {
    const k = route.grade(s, 8);
    if (k > up[0]) up = [k, s];
    if (k < down[0]) down = [k, s];
  }
  return { up, down };
}

// The levers from the left side. The numbers are those of the list below it.
function leverDrawing(spec, numbers) {
  const X = 236, Y = 292, K = 175, out = [], at = (r, a) => `${f1(X + K * r * sin(a))} ${f1(Y - K * r * cos(a))}`;
  // Forward is to the right. A lever that is off leans forward.
  const swing = (v) => 0.42 - v * 0.86;
  out.push(`<path class="wall" d="M30 292H450V304H30Z"/><path class="fine" d="M30 328H450M30 336H450"/><path class="rope" d="M30 332H450"/>`);
  const arc = (r, a, b) => `M${at(r, a)}A${f1(K * r)} ${f1(K * r)} 0 0 0 ${at(r, b)}`;
  out.push(`<path class="line" d="${arc(0.66, 0.52, -0.54)}${arc(0.62, 0.52, -0.54)}M${at(0.62, 0.52)}L${X + 58} 292M${at(0.62, -0.54)}L${X - 58} 292"/>`);
  const teeth = [];
  for (let i = 0; i <= 26; i++) { const a = 0.5 - i * 0.04; teeth.push(`M${at(0.66, a)}L${at(0.69, a)}`); }
  out.push(`<path class="fine" d="${teeth.join("")}"/>`);
  for (const [v, word] of [[0, "open"], [BITE, "loose"], [1, "home"]]) {
    const [x, y] = at(0.74, swing(v)).split(" ");
    out.push(`<path class="red" d="M${at(0.6, swing(v))}L${at(0.72, swing(v))}"/><text x="${f1(+x - (v === BITE ? 7 : v ? 0 : -5))}" y="${f1(+y - 5)}">${word}</text>`);
  }
  const lever = (a, long, wide) => `<path class="steel" d="M${at(0, 0)}L${at(long * 0.8, a)}" style="stroke-width:${wide}"/><path class="line" d="M${at(long * 0.78, a)}L${at(long, a)}" style="stroke-width:${wide + 4};stroke-linecap:round"/>`;
  out.push(lever(0.72, 1.0, 4), lever(swing(0.65), 1.36, 6));
  // The shank goes down through the slot, and the jaws hold the rope.
  out.push(`<path class="line" d="M${X - 6} 304V326H${X + 6}V304"/><path class="iron" d="M${X - 22} 325H${X + 22}V339H${X - 22}Z"/>`);
  out.push(`<circle class="line" cx="${X + 74}" cy="288" r="5"/><path class="line" d="M${X + 56} 306a18 12 0 0 0 36 0"/>`);
  out.push(`<path class="rope" d="M30 40H450M${X - 60} 40V92"/><path class="wood" d="M${X - 64} 92h8l3 22h-14z"/>`);
  out.push(`<path class="wood" d="M60 292V210H140V292M56 210H144V203H56Z"/><path class="book" d="M80 196H122V203H80Z"/>`);
  const spots = { grip: [...at(1.3, swing(0.65)).split(" "), 34, -16], wheel: [...at(0.96, 0.72).split(" "), 32, -12], gong: [X + 78, 285, 26, -18], rear: [X - 60, 104, -32, 8], manual: [100, 198, -26, -26], slot: [...at(0.4, 0.72).split(" "), 40, 10] };
  const tags = numbers.filter((c) => spots[c.id]).map(({ id, n }) => {
    const [x, y, dx, dy] = spots[id].map(Number), label = id === "wheel" ? `${n}, ${numbers.find((c) => c.id === "track").n}` : n, r = id === "wheel" ? 17 : 12.5, k = 1 - r / Math.hypot(dx, dy);
    return `<g><path class="lead" d="M${f1(x)} ${f1(y)}l${f1(dx * k)} ${f1(dy * k)}"/><circle class="tag" cx="${f1(x + dx)}" cy="${f1(y + dy)}" r="${r}"/><text x="${f1(x + dx)}" y="${f1(y + dy + 5.6)}">${label}</text></g>`;
  });
  return `<svg class="cab" viewBox="26 24 428 322" role="img" aria-label="Drawing of the levers from the left. Forward is to the right.">${out.join("")}${tags.join("")}</svg>`;
}

// Rise and fall of the line, with the places where the rope is let go.
function profile(route, line, gaps) {
  const wide = 480, left = 18, x = (s) => left + (s / route.length) * (wide - 2 * left), at = [];
  for (let s = 0; s < route.length; s += 8) at.push([s, route.at(s)[2]]);
  at.push([route.length, route.at(route.length - 0.01)[2]]);
  const zs = at.map((p) => p[1]), z0 = min(...zs), z1 = max(z0 + 5, ...zs), y = (z) => 118 - ((z - z0) / (z1 - z0)) * 76;
  const path = at.map(([s, z]) => `${f1(x(s))} ${f1(y(z))}`).join("L"), { up, down } = steepest(route), z = (s) => y(route.at(s)[2]);
  const label = ([k, s]) => (abs(k) > 0.02 ? `<circle class="here" cx="${f1(x(s))}" cy="${f1(z(s))}" r="3"/><text x="${f1(min(wide - 34, max(34, x(s))))}" y="${f1(max(14, z(s) - 10))}">${oneIn(k)}</text>` : "");
  const ends = line.ends ?? ["one end", "the other"];
  return `<figure class="road"><svg viewBox="0 0 ${wide} 176" role="img" aria-label="Profile of the line from ${ends[0]} to ${ends[1]}. The steepest places are ${oneIn(up[0])} up and ${oneIn(down[0])} down."><path class="earth" d="M${f1(x(0))} 132L${path}L${f1(x(route.length))} 132Z"/><path class="rail" d="M${path}"/>${label(up)}${label(down)}
${gaps.map(({ from, to }) => `<path class="steep" d="M${f1(x((from + to) / 2))} 134v12"/>`).join("")}<text class="start" x="4" y="164">${ends[0]}</text><text class="end" x="${wide - 4}" y="164">${ends[1]}</text></svg>
<figcaption>Rise and fall, much exaggerated.${gaps.length ? " The red marks below it are the places where the rope has to be let go." : ""}</figcaption></figure>`;
}

const about = {
  front: "The Front Street line opened in March 1889. It runs from Pioneer Place to the power house at Depot Street.",
  yesler: "The first cable line of the city, open since 1888. It climbs from Pioneer Place over the hill and goes down to Lake Washington.",
  madison: "The line runs up Madison Street from the water front, over the ridge and down to Lake Washington.",
  james: "The short line up James Street, from Pioneer Place to the power house at Broadway.",
  "queen-anne": "The line up Queen Anne Hill, opened in 1891. It goes from the power house at Depot Street to Highland Drive. That a car went to and fro on the hill, and not through to Pioneer Place, is a guess.",
  "west-seattle": "The line of West Seattle, from the ferry landing round the town. Its way round is a guess.",
};

export function pages(spec, route) {
  const line = spec.line ?? {}, list = controls(spec), car = new CableCar(spec, route), ends = line.ends ?? ["one end", "the other"];
  let n = 0;
  const numbers = list.filter((c) => !c.apart).map((c) => ({ ...c, n: ++n }));
  const table_ = turns(spec) === "table", train = spec.cars.length > 1, [head] = spec.cars, { up, down } = steepest(route), worst = max(up[0], -down[0]);
  const speeds = [...new Set(car.ropes.map((r) => round(r.speed * MPH)))], mph = speeds.join(" and "), pace = route.length / car.ropes.reduce((sum, r, i) => sum + (min(r.to, route.length) - (i ? car.ropes[i - 1].to : 0)) / r.speed, 0), gaps = car.gaps, minutes = round(route.length / pace / 60);
  const dist = (m) => (Number.isFinite(m) ? yards(m) : "She does not stop");
  const rows = [0, -0.05, -0.1, ...(worst > 0.115 ? [-worst] : [])].map((k) => [k ? `${oneIn(k)} down` : "Level", dist(pullUp(spec, k, { wheel: true, rear: true })), dist(pullUp(spec, k, { wheel: true, rear: true, track: true }))]);
  const slot = list.find((c) => c.id === "slot");
  const guessed = (what) => !spec.cable?.[what] || (spec.cable.guessed ?? []).some((g) => g.startsWith(what) || what === "speed" && /rope ran as fast/.test(g));
  return bind([
    ["title", "Title page", `<div class="titlepage"><p class="company">${line.company ?? spec.company ?? ""}</p><hr><p class="rules">Rules</p><p>for gripmen and conductors</p><p class="engine">${spec.name}</p><hr></div>
      <p>${about[line.id] ?? ""} ${train ? "An open grip car goes ahead with the gripman, and a closed trailer comes behind it." : head.open ? "The car is open in front, where the gripman stands, and closed behind." : "The car is open on both sides and alike at both ends."}</p>
      <dl class="figures"><div><dt>Rope</dt><dd>${mph} mph</dd></div><div><dt>Line</dt><dd>${(route.length / 1609.34).toFixed(1)} miles</dd></div><div><dt>Without a stop</dt><dd>${minutes} min.</dd></div><div><dt>Steepest</dt><dd>${oneIn(worst)}</dd></div></dl>
      <!--contents-->`],
    ["levers", "The levers", `<p>You stand in the middle of the car and look forward. The rope runs under you in the slot, day and night, and always at the same speed. <strong>The car has no engine. It has a hand that holds the rope.</strong></p>
      ${leverDrawing(spec, numbers)}
      <ol class="legend" style="columns: 2">${numbers.map((c) => `<li value="${c.n}"><span class="n">${c.n}</span> ${c.name} ${kbd(...c.keys)}</li>`).join("")}</ol>`],
    ["controls", "The controls", `<p>Press the key, or take hold of the thing itself. While this book is open the car waits for you.</p>
      ${table(["Name", "Key", "What it does"], list.map((c) => [c.name, kbd(...c.keys), c.does]), "controls")}`],
    ["start", "Getting under way", steps([
      `She stands with all brakes on, and the grip lever is right forward. <strong>First you need the rope in the jaws.</strong> Near the ends of the line it runs high enough: bring the lever a little back, ${kbd("↑")}, until it says <em>loose</em>. Anywhere else have the conductor lift it, ${kbd("T")}, wait until it is up, and then bring the lever back to <em>loose</em>.`,
      `Two strokes on the gong, ${kbd("Space")} ${kbd("Space")}. Look along the track.`,
      `Two pulls on the cord for the conductor to let the brake off, ${kbd("1")}.`,
      `On the level take off your own brakes, ${kbd("V")} and ${kbd("←")}. <strong>On a hill leave them on</strong> until the rope begins to pull.`,
      `Now bring the lever back little by little, ${kbd("↑")}. The grip bites, the rope slips through, and she begins to go. On a hill ease the brakes at the same time.`,
      `Let the rope slip until she runs as fast as it does. Six or eight seconds are good. If you are quicker than that, somebody falls off a seat.`,
      `<strong>As soon as she has the speed of the rope, take a full hold.</strong> Lever well back. Then nothing slips and nothing gets hot, uphill or down.`,
    ])],
    ["running", "Holding on, and stopping", `
      <p><strong>All or nothing.</strong> A grip that holds stays cool. A grip that slips gets hot, and hot dies cut the rope. The slate shows how the dies are: warm is well, hot is a warning, and when they smoke you have about fifteen seconds. Let go or hold hard.</p>
      <p><strong>Your speed is the speed of the rope</strong>, ${mph} miles an hour${speeds.length > 1 ? ", for this line has two ropes" : ""}. You cannot go faster. For a slow walk let the rope slip a little, but not for long.</p>
      <p><strong>To stop</strong>, bring the lever forward to <em>loose</em>, ${kbd("↓")}, and put on the wheel brake, ${kbd("B")}. The rope stays in the jaws and runs through them, and you can start again without the hook. If the lever goes all the way forward, the rope falls out.</p>
      <p>From the full speed of the rope, with the grip let go, she runs on so far:</p>
      ${table(["Grade", `Wheels and conductor ${kbd("B")} ${kbd("1")}`, `With the track brake ${kbd("→")}`], rows, "stops")}
      <p><strong>The track brake</strong> is for hills. It stands on the rail with the weight of the car. Dragged for long, the pine chars and loses half its hold.</p>
      ${slot ? `<p><strong>The slot brake</strong>, ${kbd("K")}, drives a wedge into the slot. She stops where she is, and that is the end of the trip. Use it when everything else has failed.</p>` : ""}`],
    ["hills", "Hills", `
      <p><strong>Up.</strong> Keep a full hold. If you have to stop, let the lever go to <em>loose</em>, and have the wheel brake and the track brake on before she stands. She rolls back at once if nothing holds her.</p>
      <p><strong>Down.</strong> The rope holds her back just as it draws her up. Take the full hold <em>before</em> the edge of the hill, and touch no brake. The rope is the best brake that she has.</p>
      <p><strong>If you lose the rope on a hill</strong>, put on all brakes at once, ${kbd("B")} ${kbd("→")} ${kbd("1")}. Every second that you wait costs yards. You cannot catch the rope again while she runs.</p>
      <p>The steepest place of this line as you go out is ${up[0] >= -down[0] ? "a climb" : "a fall"} of ${oneIn(worst)}, about ${yards(up[0] >= -down[0] ? up[1] : down[1])} from ${ends[0]}.</p>`],
    ["rope", "Letting go, and taking the rope again", `
      <p>In some places the rope leaves the slot: where another rope crosses it, where one rope ends and the next begins${route.loop ? "" : ", and at the ends of the line"}. <strong>There the lever has to be right forward, or the grip is torn out of the car.</strong></p>
      ${steps([
        `The slate shows how far it is to the next let-go. Ten yards before it, push the lever right forward, ${kbd("↓")}. On the level keep the brakes off, and she coasts over. On a fall hold her back with the wheel brake, ${kbd("B")}, and on a steep one with the track brake, ${kbd("→")}, until you have the rope again.`,
        `On the other side the rope comes up again. Bring the lever back to <em>loose</em>, ${kbd("↑")}, and you have it. Then take hold as you do in starting. She has lost little speed, so it goes quickly. Take off the brake as the rope begins to hold her.`,
        `If the jaws close on nothing, open them again and try once more. After some thirty yards the rope lies too low. Stop, and have it lifted, ${kbd("T")}.`,
        `If she stands where there is no rope, brakes off, and have her pushed, ${kbd("P")}.`,
      ])}
      <p>${gaps.length === 0 ? `On this line we know of no such place on the way${route.loop ? "" : ", only the two ends"}.` : gaps.length === 1 ? `On this line there is one on the way, about ${yards(gaps[0].from)} from ${ends[0]}.` : `On this line there are ${gaps.length} on the way.`}</p>`],
    ["signals", "Gong and cord", `
      <p>The gong is under your foot, ${kbd("Space")}. Two strokes before you start, one at every crossing, and as many as you like for a wagon on the track.</p>
      <p>The cord runs under the roof to the conductor’s bell. One key does it, ${kbd("1")}:</p>
      ${table(["Sound", "Meaning"], [["One stroke", `<strong>Brake on.</strong> The conductor winds on the brake ${train ? "of the trailer" : "of the car"}. It takes about two seconds.`], ["Two strokes", "<strong>Brake off.</strong>"]], "signals")}
      <p>The conductor can also signal the power house to <strong>stop the rope</strong>, ${kbd("2")}. It takes a quarter of a minute, and every car on this rope stands. The same key has it started again.</p>`],
    ["road", "The road ahead", `${profile(route, line, gaps)}
      ${route.loop ? `<p>The line runs round, from ${ends[0]} by way of ${ends[1]} and back again on other streets, ${(route.length / 1609.34).toFixed(1)} miles in all. There is no end where she has to be turned.</p>` : `<p>From ${ends[0]} to ${ends[1]} it is ${(route.length / 1609.34).toFixed(1)} miles.</p>
      <p><strong>At the end of the line</strong> let go of the rope some fifteen yards out, and bring her to a stand with the brakes. ${table_ ? `Then have the crew walk her round on the turntable, ${kbd("R")}.` : `Then go to the levers at the other end of the car, ${kbd("R")}.`} She stands ready to go back, with the rope in reach.</p>`}
      <p>The headlamp, ${kbd("X")}, burns from dusk.</p>`],
    ["trouble", "If something goes wrong", table(["What you see", "Why", "What to do"], [
      ["The lever comes back and nothing happens", "The jaws have closed on nothing. The rope lies under them.", `Lever right forward, ${kbd("↓")}. Have the rope lifted, ${kbd("T")}, then try again.`],
      ["The dies smoke", "The rope has slipped through them for too long.", `Hold hard, ${kbd("↑")}, or let go, ${kbd("↓")}, and give them a minute.`],
      ["The lever does not let go", "Hot dies have cut a strand, and it has wound itself round the grip. The rope drags you on.", `Have the rope stopped at once, ${kbd("2")}. When it stands, they cut the strand away. Then have it started again, ${kbd("2")}.`],
      ["She rolls back", "Too little hold, and no brake.", `All brakes, ${kbd("B")} ${kbd("→")}, then begin again.`],
      ["She runs faster than the rope", "You have lost the rope on a down grade.", `All brakes, ${kbd("B")} ${kbd("→")} ${kbd("1")}.${slot ? ` If they do not hold, the slot brake, ${kbd("K")}.` : ""} In a curve she leaves the rails.`],
      ["She jerks", "You took hold too fast.", "Bring the lever back more slowly. A hard jerk throws people off the car, and that is the end of the trip."],
      ["She stands and there is no rope", "She has stopped over a let-go point.", `Brakes off, and have her pushed, ${kbd("P")}.`],
    ], "trouble")],
    ["sources", "What we know, and what we supposed", `
      <p class="modern">This page is written today. The book itself was made for this walk. We do not know the rules of any Seattle cable company.</p>
      <h4>From sources</h4>
      <p>The cars are drawn after photographs in the collections of the ${link("https://digitalcollections.lib.washington.edu/", "University of Washington Libraries and the Museum of History &amp; Industry")}, and one shown by ${link("https://pauldorpat.com/2020/05/28/seattle-now-then-post-fire-front-street-cable-railway-1889/", "Paul Dorpat")}. The upright grip lever with its quadrant, and a second lever beside it, are in pictures of Seattle gripmen from 1939 and 1940.</p>
      <p>On 12 May 1889 a Front Street car ran away when its grip came off the rope, and people were thrown off in a curve. One of them, a young mother, was killed. ${link("https://www.historylink.org/File/3283", "HistoryLink")}. Accounts differ about the cause.</p>
      <p>The bell signals, one for brake on and two for off, and the blocks of pine on the rail are the practice of San Francisco, as the Cable Car Museum there describes it.</p>
      ${guessed("speed") ? "" : `<p>The speed of ${mph} miles an hour is in the sources of this line, which its record in this walk names.</p>`}
      <h4>Supposed</h4>
      <p>${guessed("speed") ? `We found no source for the speed of this rope. ${mph} miles an hour is an estimate. ` : ""}${guessed("let_go") ? "Where the rope has to be let go is an estimate too. " : ""}Estimates are also the weights of the cars, the force of the grip and of the brakes, which brakes these cars had and where the levers stood, the foot gong and its strokes, and how high the rope ran where it could be taken. ${slot ? "" : "We found no sign of a slot brake here, so this car has none. "}${line.id === "james" ? "The car follows one photograph of its side, taken from some way off. Its size, its ends and its colours are estimates. " : ""}</p>
      <h4>Worked out</h4>
      <p>Speeds and distances in this book come from running the car of this walk, not from history. The crew that lifts the rope and pushes the car is quicker than any that ever lived.</p>`],
  ]);
}

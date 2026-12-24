import { arched } from "./workshop.js";
import { cabControls } from "../engines/cabControls.js";
import { MPH, psi, YARD } from "../engines/engines.js";
import { Locomotive } from "../engines/locomotive.js";
import { Line } from "../engines/rails.js";
// The rule book on the table in each cab. The pages are plain strings, so the
// tests can read them without a browser. The words of each engine come from runs
// of src/engines/locomotive.js. The stopping distances are measured when a book is first opened.
const { abs, sin, cos, sqrt, min, max, round, PI } = Math;
const FOOT = 0.3048;

export const kbd = (...keys) => keys.map((k) => `<kbd>${k}</kbd>`).join(" ");
const to = (n, step) => (round(n / step) * step).toLocaleString("en-US");
const yards = (m) => `${to(m / YARD, m > 90 ? 10 : 5)} yards (${to(m, m > 90 ? 10 : 1)} m)`;
const feet = (m) => `${to(m / FOOT, 5)} ft <small>(${round(m)} m)</small>`;
export const steps = (list) => `<ol>${list.map((s) => `<li>${s}</li>`).join("")}</ol>`;
export const link = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;
export const table = (head, rows, kind = "") =>
  `<table${kind && ` class="${kind}"`}><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows
    .map(([first, ...rest]) => `<tr><th scope="row">${first}</th>${rest.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;

// --- Measured on the machine itself. ---
const long = new Map();
const slope = (grade) => {
  if (!long.has(grade)) long.set(grade, new Line([[-9000, 0, -9000 * grade], [9000, 0, 9000 * grade]]));
  return long.get(grade);
};
// Metres that the whole train runs on from the moment the whistle opens, with
// steam shut off. own: the engineer winds on the brake of the engine as well.
function pullUp(spec, mph, { own = false, grade = 0 } = {}) {
  const loco = new Locomotive({ ...spec, limits: [-9000, 9000] }, slope(grade));
  loco.rake.s = (loco.s = 0) - spec.length;
  loco.v = loco.rim = mph / MPH;
  loco.brakes = loco.brakesTo = loco.ctl.brake = 0;
  for (let t = 0; t < 240 && loco.v > 0.01; t += 1 / 30) {
    loco.ctl.whistle = t < 0.5 ? 1 : 0;
    if (own) loco.ctl.brake = min(1, t / 2);
    loco.step(1 / 30);
  }
  return loco.v > 0.01 ? Infinity : loco.s;
}
// The fastest that she can take the sharpest curve of her road, in miles an hour.
function curveLimit(spec, line) {
  let k = 1e-4;
  for (let s = spec.limits[0]; s <= spec.limits[1]; s++) k = max(k, abs(line.curve(s)));
  const radius = 1 / k; // metres
  return { radius, mph: sqrt(spec.tip * radius) * MPH };
}

// --- What differs from engine to engine. ---
const roster = "http://www.pacificng.com/template.php?page=roads%2Fwa%2Fsct%2Froster.htm";
const books = {
  bode: {
    company: "Seattle Coal &amp; Transportation Company",
    about: `<p>A small six-wheeled engine for hills. All her weight, about ten tons, stands on the driving wheels. Her water rides in a <em>saddle tank</em> over the boiler, and she burns cordwood. The balloon stack is there to catch the sparks.</p>`,
    start: ({ ahead }) => [
      `Look at the gauge and the glass. You want 115 pounds or better and half a glass of water.`,
      `Set the bell ringing, ${kbd("N")}. Look along the track.`,
      `Johnson bar full forward, ${kbd("→")}. Open the cylinder cocks, ${kbd("C")}.`,
      `Whistle two short, ${kbd("Space")} ${kbd("Space")}, or ${kbd("2")} does it for you. That is <em>off brakes</em>. The brakemen need some six seconds to let go.`,
      `Ease off your own brake lever, ${kbd("V")}. She stands on a slight fall, and will not stir until you give her steam.`,
      `Open the throttle a little, ${kbd("↑")}. Water spits from the cocks, then the steam blows white and dry.`,
      `When she has gone ten or twelve yards, shut the cocks, ${kbd("C")}. If you hear knocking, open them again at once.`,
      `Now give her half throttle. A steep little hump lies ${yards(ahead(1301))} ahead of where she stands.`,
      `On easy track bring the bar back toward the middle, ${kbd("←")}, as she gathers speed. But put it well forward again before the climb. Read <em>The road ahead</em>.`,
    ],
    slip: `<p><strong>Slipping.</strong> All her weight is on the drivers, and on dry rail she holds. But the climb to Fifth lies under the firs, and the dew makes it slippery. If she comes down to a crawl there with the throttle wide, she spins. <strong>Sand the climb</strong>, ${kbd("G")}, from its foot to the top. If she slips all the same, ease the throttle until the wheels bite. The sand lasts about seven minutes of running, so shut it off on the other side.</p>`,
    cutoff: `On the level, ten minutes of full throttle with the bar in the corner brings her down to about 75 pounds. With the bar a third of the way forward she runs a little faster and keeps better than 120.`,
    stopping: ({ hill }) => `<p><strong>On the falls toward the lake the brakemen cannot stop her alone.</strong> Where the road drops 1 in 20 she gains speed against all their brakes, and the faster with empty cars, which hold less. Use your own lever as well, ${kbd("B")}. The two together stop her from 10 miles an hour there in about ${hill(-0.05)}.</p>`,
    ends: ({ ahead, yard }) => `<p><strong>The first switch on Pike Street</strong> is ${yards(ahead(yard.pike.loop[0]))} ahead of where she starts, and the head of the incline a hundred yards beyond it. Come down Pike at a trot, shut off early, and call for brakes with a hundred yards in hand. Touch the block above 6 miles an hour and you break her.</p>`,
    fire: `<p>Open the door, ${kbd("O")}, put on an armful, ${kbd("F")}, and shut it. Running easy she wants <strong>one armful about every two and a half minutes</strong>. Wood catches in seconds and is gone as fast. Four armfuls at once will choke her, and the gauge drops. Leave the door open for three minutes at work and you lose 30 pounds.</p>`,
    water: `<p><strong>Pumps.</strong> Both feeds are pumps, driven from the crossheads: right ${kbd("I")}, left ${kbd("J")}. <strong>They give nothing while she stands.</strong> So fill the boiler on the run, before you stop. On the level one pump gives about three times what she uses. With both on, watch that you do not overfill.</p>`,
    glass: `Climbing at 1 in 16 it shows a fifth of a glass <em>more</em> than she has, and going down as much less.`,
    empty: "With no feed at an easy run, half a glass lasts about twenty minutes, and the plug goes about ten minutes after that.",
    road: ({ ahead, limit, yard }) => `
      <p>The hardest road of the three. You take six cars of coal up to Fifth and down Pike Street to the head of the incline, and bring the empty cars back to Lake Union. The whole round takes some twenty minutes. What to do in the yards is on the next page.</p>
      <ul><li><strong>The hump</strong>, ${yards(ahead(1301))} ahead. Short and steep. Half throttle.</li>
      <li><strong>The dip</strong> behind it. Let her run. Bar well forward, throttle wide open.</li>
      <li><strong>The climb to Fifth</strong> begins ${yards(ahead(1476))} ahead, a hundred yards of about 1 in 14 with a curve at the top. She cannot pull six loaded cars up it from a stand. <strong>She has to run at it.</strong> Be doing 20 miles an hour at the foot, with the throttle wide open and sand on the rail, ${kbd("G")}, and keep it so. At 17 she stalls near the top, and at half throttle too. Done right, she comes over at a walk.</li>
      <li><strong>Pike Street.</strong> Shut off, and drift down to the first switch.</li></ul>
      <p>If she stalls, throttle shut and brakes on, both yours and theirs. Then let her back down gently until you stand just past the hump, about ${yards(ahead(1339))} ahead of where you began, and take the run again from there.</p>
      <p><strong>To Lake Union</strong> it is ${yards(yard.pike.loop[0] - yard.lake.loop[1])} from switch to switch, and from Fifth nearly all downhill. The last two hundred yards fall 1 in 20 to the landing. Left to herself she runs away.</p>
      <p><strong>From Lake Union</strong> that same hill meets her cold. It begins at the shore, right where the loaded cars start. Bar in the corner, throttle wide open, sand, and do not touch either of them until the grade eases, some ${yards(170)} on. If she stalls, back down to the landing and try again.</p>
      <p>The sharpest curve is at Fifth. She would leave the rails there at about ${round(limit.mph)} miles an hour.</p>`,
    stalls: ["She stalls on the climb to Fifth", "Too little speed at the foot, or the throttle not wide open.", "Brakes on. Back down to the hump and take the run again, wide open from the start."],
    slipRow: ["The wheels spin and the stack roars", "The drivers have slipped, most likely on the wet climb to Fifth.", `Ease the throttle and sand, ${kbd("G")}.`],
    knock: "Ten or twelve seconds",
    wet: "The dew on the climb to Fifth is our invention. ",
    yards: ({ yard }) => `
      <p>Both ends of the road are laid out alike: a switch, a siding beside the line, a second switch, and the turntable. The slate under the gauges always has the next step on it.</p>
      <ol><li><strong>Come in on the line</strong> and stop when the last car is past the first switch. Pull the pin, ${kbd("Q")}. The cars stay.</li>
      <li><strong>Run on to the table.</strong> All of her has to stand on it. Turn it, ${kbd("R")}.</li>
      <li><strong>Go round the cars.</strong> Throw the second switch for the siding, ${kbd("T")}, run down the siding, throw the first one, and run out past it. Throw it back for the line.</li>
      <li><strong>Back up to the cars</strong> at a walk. They couple by themselves.</li></ol>
      <p><strong>The switch key</strong>, ${kbd("T")}, works the next switch on the side the Johnson bar points to. The gauge shows how it is set and how far off it is. No switch moves under a train. A red disc on the stand means siding, a white bar the line. You can also climb down and throw one by hand.</p>
      <p><strong>On Pike Street</strong> push the loaded cars back over the table to the head of the incline, pull the pin and draw off. The gang ties the rope to them and lets them down to the bunker on the wharf. In two and a half minutes the empty cars are back up. Couple on and go.</p>
      <p><strong>At Lake Union</strong> the bin stands over the line between the switches. Any car that stands still under its chutes is filled, ${feet(yard.lake.stage[1] - yard.lake.stage[0])} of track in all, enough for six. They fill while you turn the engine.</p>
      <p><strong>One car at a time.</strong> ${kbd("Z")} drops only the last car. If a hill is too much for six, take three and come back for the rest.</p>`,
    known: `<p>The <em>Geo. C. Bode</em> was Baldwin’s No. 3603 of May 1874, an 0-6-0 tank engine with cylinders of 8 by 12 inches and 30 inch drivers. ${link(roster, "Roster of the Seattle Coal &amp; Transportation Co.")} The Pacific Northwest Railroad Archive has ${link("https://atom.pnrarchive.org/index.php/seattle-and-walla-walla-railroad-steam-locomotive-number-3-geo-c-bode-at-seattle-washington-in-1874", "a photograph of her")}.</p>`,
    guess: "That her tank was a saddle tank, her weight, the wood fire, the 400 gallon tank, her two pumps and the hand lever brake are our estimates. No source we found shows a yard at either end, or tells how the engine was turned, how the cars were filled at the lake, or what let them down the incline. The switches, both turntables, the bin and the rope are our guess at how the work could have been done. The company gave up this road in 1878, and we do not know the month. A photograph of Pike Street taken between 1877 and July 1879 shows no rails.",
  },
  denny: {
    company: "Seattle &amp; Walla Walla Railroad Company",
    about: `<p>A <em>Mason bogie</em>. Boiler and cab ride on two trucks that swivel under her: six driving wheels ahead, four small ones behind under the coal and water. She came to us second-hand, she is strong, and she is <strong>top-heavy</strong>. Mind the curves.</p>`,
    start: ({ ahead }) => [
      `Look at the gauge and the glass. You want 115 pounds or better and half a glass of water. <strong>You stand on a down grade of 1 in 26</strong>, and only the brakes hold you.`,
      `Set the bell ringing, ${kbd("N")}. Look along the track.`,
      `Johnson bar full forward, ${kbd("→")}. Open the cylinder cocks, ${kbd("C")}. Leave the throttle shut.`,
      `Keep your own brake wheel hard on, and whistle two short, ${kbd("Space")} ${kbd("Space")}, or ${kbd("2")} does it for you. That is <em>off brakes</em>. The brakemen need some six seconds to let go. Your brake alone will hold her.`,
      `Now ease the wheel, ${kbd("V")}. She rolls without steam. About half on lets her down at 6 miles an hour. Do not let her have more.`,
      `At the foot of the grade, ${yards(ahead(330))} on, take the brake off and open the throttle a little, ${kbd("↑")}. The cylinders are cold, so the cocks must still be open.`,
      `After twenty-five or thirty yards under steam, shut the cocks, ${kbd("C")}. If you hear knocking, open them again at once.`,
      `Creep through the yard at 8 miles an hour. When she is round the sharp curves and the road is clear, open her out. Bring the bar back toward the middle, ${kbd("←")}, as she gathers speed.`,
    ],
    slip: `<p><strong>Slipping.</strong> A third of her weight is on the rear truck, and her cylinders are big. From a stand with the bar in the corner she will spin her wheels at less than half throttle. <strong>Start with a third of the throttle.</strong> If she slips, shut it until the wheels bite, sand, ${kbd("G")}, and open again gently. On sand she does not slip at all. There is enough for about seven minutes of running, so shut it off when she is moving.</p>`,
    cutoff: `On the level, ten minutes of full throttle with the bar in the corner brings her down to about 80 pounds. With the bar a third of the way forward she runs a little faster and keeps better than 120.`,
    stopping: ({ hill }) => `<p>Your own wheel brakes the rear truck only. <strong>On the grade by the wharf it will hold her at a stand, but not stop her once she runs.</strong> Down there you need the brakemen as well. Yours and theirs together stop her from 10 miles an hour on that grade in about ${hill(-0.038)}.</p>`,
    ends: ({ yardsTo }) => `<p><strong>The end of the line</strong> is at the foot of Beacon Hill, ${yards(yardsTo(1))} from where she starts. There is nothing on the level trestle to slow you. Shut off with a quarter of a mile in hand and call for brakes with two hundred yards. Touch the block above 6 miles an hour and you break her.</p>`,
    fire: `<p>Open the door, ${kbd("O")}, put on a shovelful, ${kbd("F")}, and shut it. Running easy she wants <strong>a shovelful about every minute</strong>, a little oftener at speed. Coal lies half a minute before it burns well, so fire before the gauge asks for it. A dozen shovelfuls at once will choke her. Leave the door open for three minutes at work and you lose 20 pounds.</p>`,
    water: `<p><strong>Feeds.</strong> On the right an <em>injector</em>, ${kbd("I")}. It works moving or standing, but it wants steam: under 25 pounds it does nothing, and it gives its best from about 90. On the left a <em>pump</em>, ${kbd("J")}, driven from the crosshead, which gives nothing while she stands. Running hard, the injector does not keep up with her. The pump gives twice what she uses on the level.</p>`,
    glass: `Going down the grade by the wharf it shows an eighth of a glass <em>less</em> than she has. On the level it tells the truth.`,
    empty: "With no feed at an easy run, half a glass lasts about eleven minutes, and the plug goes about seven minutes after that.",
    road: ({ ahead, yardsTo, limit }) => `
      <p>Down from the high coal wharf, through the yard, and out on the trestle to Beacon Hill. Rather more than a mile, and ${yards(yardsTo(1))} to the last yard of it.</p>
      <ul><li><strong>The grade.</strong> The first few yards fall 1 in 26. It is over ${yards(ahead(320))} from where you stand, and dead level after that all the way.</li>
      <li><strong>The sharp curves</strong> lie ${yards(ahead(440))} to ${yards(ahead(515))} ahead, where the yard bends out to the trestle. They are only ${round(limit.radius / FOOT)} feet in radius. Above ${round(limit.mph)} miles an hour she goes over. <strong>Take them at 8.</strong></li>
      <li><strong>The passenger train.</strong> It stands on the first trestle, ${yards(ahead(612))} ahead, not far past the curves. Until it has come into the siding you cannot get by, and it will not move by itself. Climb down, take the engine <em>Seattle</em>, and bring it in.</li>
      <li><strong>The trestle.</strong> The other curves are wide, and she will take them as fast as she can go, which is a little over 20.</li></ul>
      <p><strong>Backing home</strong> she pushes the empties up the grade to the wharf without trouble if you give her sand and a good fire. The wharf end is ${yards(ahead(76, true))} behind your starting place, so mind the tail of the train.</p>`,
    stalls: ["She goes faster down the grade, brake hard on", "The wheel holds the rear truck only.", `One short whistle, ${kbd("Space")}, for the brakemen. In need, bar full back, ${kbd("←")}, and some steam.`],
    slipRow: ["The wheels spin and the stack roars", "The drivers have slipped: too much steam with the bar in the corner.", `Shut the throttle, sand ${kbd("G")}, open gently.`],
    knock: "Seven or eight seconds",
    known: `<p>The <em>A. A. Denny</em> was a Mason bogie, built in 1875 as the <em>Stockton</em> for the Stockton &amp; Ione, and bought in October 1876. She weighed about 21 tons and was called “top-heavy and troublesome”. In 1878 she was rebuilt as an 0-6-4 tank engine. ${link("https://pacificng.com/print.php?page=roads%2Fca%2Fsi%2Findex.htm", "Pacific Coast Narrow Gauge, Stockton &amp; Ione")}. The Pacific Northwest Railroad Archive has ${link("https://atom.pnrarchive.org/index.php/seattle-and-walla-walla-railroad-steam-locomotive-number-1-a-a-denny-at-seattle-washington-circa-1878", "a photograph of her")}. Her stack, domes, lamp, cab, name and number, and the gear outside her wheels are drawn here after ${link("https://commons.wikimedia.org/wiki/File:AA_Denny_locomotive,_belonging_to_the_Columbia_and_Puget_Sound_Railway,_probably_1880_(SEATTLE_235).jpg", "a broadside view of about 1880")}.</p>`,
    guess: "That the rebuilding was done by the first of May is a guess, and so are her colors. The photograph shows her about two years later. Her measures were scaled from it by the size of her wheels, which is itself an estimate. Her cylinders of 12 by 16 inches, 36 inch drivers, the share of weight on each truck, the coal fire, the 700 gallon tank, and one injector with one pump are our estimates. So is the speed at which she tips. The sharp curves in the yard are ours too. No photograph shows that track.",
  },
  seattle: {
    company: "Seattle &amp; Walla Walla Railroad Company",
    about: `<p>A four-wheeled switching engine, not a year old, and quick on her feet. Her water rides in two <em>side tanks</em>, and she burns coal. Tonight she has four coaches behind her, <strong>with people in them</strong>. They weigh more than twice what she does.</p>`,
    start: () => [
      `Look at the gauge and the glass. You want 115 pounds or better and half a glass of water.`,
      `Set the bell ringing, ${kbd("N")}. Look along the track.`,
      `Johnson bar full forward, ${kbd("→")}. Open the cylinder cocks, ${kbd("C")}.`,
      `Whistle two short, ${kbd("Space")} ${kbd("Space")}, or ${kbd("2")} does it for you. That is <em>off brakes</em>. The brakemen need some six seconds to let go.`,
      `Ease off your own brake wheel, ${kbd("V")}. The track is level, and she will stand.`,
      `Open the throttle a little, ${kbd("↑")}. A quarter is plenty with passengers aboard. Water spits from the cocks, then the steam blows white and dry.`,
      `When she has gone ten or twelve yards, shut the cocks, ${kbd("C")}. If you hear knocking, open them again at once.`,
      `Bring the bar back toward the middle, ${kbd("←")}, as she gathers speed. At 8 miles an hour shut the throttle. She rolls a long way on the level.`,
    ],
    slip: `<p><strong>Slipping.</strong> All her weight is on the drivers, and in the dry yard she holds. But the rail on the trestle is wet with spray. Starting there with the bar in the corner she spins her wheels if you open the throttle much past a third. Close it until they bite, sand, ${kbd("G")}, and open again gently. On sand she does not slip. There is enough for about seven minutes of running.</p>`,
    cutoff: `On the level, ten minutes of full throttle with the bar in the corner brings her down to about 100 pounds. With the bar half forward she runs a little faster and keeps better than 120.`,
    stopping: ({ hill }) => `<p>For your passengers the gentle way is best. Shut off early, let her drift, and call for brakes while there is room. Leave your own wheel alone until she is nearly at a stand. Then a touch of it, ${kbd("B")}, holds her.</p>`,
    ends: ({ yardsTo }) => `<p><strong>The end of the line</strong> is the stop block of the yard siding, ${yards(yardsTo(1))} ahead of where she starts. Shut off in the curve. Coming out of it at 6 miles an hour, whistle for brakes when the block is some forty yards off. Touch it above 6 miles an hour and you break her.</p>`,
    fire: `<p>Open the door, ${kbd("O")}, put on a shovelful, ${kbd("F")}, and shut it. Running easy she wants <strong>a shovelful about every minute and a half</strong>. Coal lies half a minute before it burns well, so fire before the gauge asks for it. A dozen shovelfuls at once will choke her. Leave the door open for three minutes at work and you lose 20 pounds.</p>`,
    water: `<p><strong>Injectors.</strong> Both feeds are injectors: right ${kbd("I")}, left ${kbd("J")}. They have no moving parts and work moving or standing. But they want steam: under 25 pounds they do nothing, and they give their best from about 90. One of them just keeps up with her at 10 miles an hour. Running faster she needs both.</p>`,
    glass: `Your road is level, so for you it tells the truth.`,
    empty: "With no feed at an easy run, half a glass lasts about ten minutes, and the plug goes about six minutes after that.",
    road: ({ ahead, yardsTo, limit }) => `
      <p>All of it is level. Ahead it is only ${yards(yardsTo(1))}: off the trestle, round into the yard, and up the siding to the block.</p>
      <ul><li><strong>The sharp curve</strong> lies ${yards(ahead(1515))} to ${yards(ahead(1580))} ahead. It is only ${round(limit.radius / FOOT)} feet in radius. At ${round(limit.mph)} miles an hour she leaves the rails. <strong>Take it at 8.</strong> At that speed nobody spills a cup.</li>
      <li><strong>The siding.</strong> Go well up toward the block. Stop within about a hundred feet of it (30 m), and your last coach stands clear of the main track. Then the coal train can go by. That is the <em>A. A. Denny</em>, waiting on the high wharf for you.</li>
      <li><strong>Backing out</strong> to Beacon Hill you have ${yards(ahead(90, true))} of level trestle behind you and nothing in the way, if the coal train is not out there. You push the coaches ahead of you and see little, so ring and go slowly.</li></ul>
      <p>She has no hill to climb anywhere. What needs care on this road is the stopping.</p>`,
    stalls: ["She will not start", "Brakes still on, bar in the middle, or the throttle barely open.", `Two short whistles, ${kbd("Space")} ${kbd("Space")}. Wheel off, ${kbd("V")}. Bar full forward, ${kbd("→")}.`],
    slipRow: ["The wheels spin and the stack roars", "The drivers have slipped. The trestle is wet with spray.", `Shut the throttle, sand ${kbd("G")}, open gently.`],
    knock: "Ten to fifteen seconds",
    wet: "The spray on the trestle is our invention. ",
    known: `<p>The <em>Seattle</em> was Baldwin’s No. 4108 of May 1877, an 0-4-0 tank engine. ${link(roster, "Roster at PacificNG")}. That she drew the passenger train is our guess. The birds-eye print of 1878 shows such a train on the first trestle, but not which engine it had.</p>`,
    guess: "Her cylinders of 9 by 14 inches, 33 inch drivers, side tanks, weight, coal fire, 480 gallon tank and two injectors are our estimates. The coaches and the sharp curve into the siding are ours too. No photograph shows that track.",
  },
};

// --- The cab, drawn in perspective from the measures of engineModel.js. ---
// Metres: s ahead of the backhead, l to the left of the middle, z above the floor.
const EYE = [-2.5, 0, 1.36], ZOOM = 480, MID = [330, 214];
const px = (s, l, z) => {
  const d = s - EYE[0];
  return [MID[0] - ((l - EYE[1]) * ZOOM) / d, MID[1] - ((z - EYE[2]) * ZOOM) / d];
};
const f1 = (n) => +n.toFixed(1);
const path = (points, close = false) => "M" + points.map((p) => px(...p).map(f1).join(" ")).join("L") + (close ? "Z" : "");
const shape = (kind, points, close = true) => `<path class="${kind}" d="${path(points, close)}"/>`;
const ring = (centre, r, axis = "s", n = 28, squash = 1) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * PI) / n, [s, l, z] = centre;
    return axis === "s" ? [s, l + r * cos(a), z + r * squash * sin(a)] : axis === "z" ? [s + r * cos(a), l + r * sin(a), z] : [s + r * cos(a), l, z + r * sin(a)];
  });
const box = (kind, [s0, s1], [l0, l1], [z0, z1]) =>
  shape(kind, [[s0, l0, z1], [s0, l1, z1], [s1, l1, z1], [s1, l0, z1]]) +
  (l0 > 0 ? shape(kind, [[s0, l0, z0], [s1, l0, z0], [s1, l0, z1], [s0, l0, z1]]) : l1 < 0 ? shape(kind, [[s0, l1, z0], [s1, l1, z0], [s1, l1, z1], [s0, l1, z1]]) : "") +
  shape(kind, [[s0, l0, z0], [s0, l1, z0], [s0, l1, z1], [s0, l0, z1]]);

function cabDrawing(spec, numbers) {
  const { floor, half: W, boiler: [axis, R] } = spec.look, C = axis - floor, Rb = R + 0.05, front = 0.42, eaves = 2.02, ridge = 2.26;
  const out = [], spots = {};
  const add = (...parts) => out.push(...parts);
  // Where a callout points, and where its number stands, in units of the drawing.
  const spot = (id, at, dx, dy) => (spots[id] = [px(...at), dx, dy]);
  const roof = (s, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const u = -1 + (2 * i) / n; return [s, u * W, eaves + (ridge - eaves) * (1 - u * u)]; });

  // Walls, floor, roof and the front windows.
  add(shape("wall", [...roof(front), [front, W, 0], [front, -W, 0]]));
  for (const s of [-0.2, -0.85, -1.4]) add(shape("fine", roof(s), false));
  for (const side of [-1, 1]) {
    add(shape("line", [[front, side * W, 0], [-1.9, side * W, 0]], false), shape("line", [[front, side * W, eaves], [-1.9, side * W, eaves]], false));
    for (const [a, b] of spec.look.windows.filter(([, b]) => b > spec.look.door[1])) add(shape("glass", arched(a - spec.look.back, b - spec.look.back, 1.0, 1.9, 0.07).map(([s, z]) => [s, side * W, z])));
    add(shape("glass", arched(...[side * 0.17, side * (W - 0.14)].sort((x, y) => x - y), 1.26, 1.86, 0.06).map(([l, z]) => [front, l, z])));
  }
  for (let i = -4; i <= 4; i++) add(shape("fine", [[0, i * 0.23, 0], [-1.9, i * 0.23, 0]], false));

  // The feeds: a pipe and its valve on each side of the boiler.
  const feedL = (i) => (i ? 1 : -1) * (Rb + 0.09), feedZ = C - 0.1;
  spec.feeds.forEach((f, i) => {
    const l = feedL(i);
    for (const x of [-0.021, 0.021]) add(shape("line", [[0, l + x, 0], [0, l + x, feedZ + 0.2], [front, l + x, feedZ + 0.2]], false));
    if (f.kind === "injector") add(shape("brass", [[0, l - 0.025, feedZ - 0.34], [0, l + 0.025, feedZ - 0.34], [0, l + 0.05, feedZ - 0.26], [0, l + 0.034, feedZ - 0.17], [0, l + 0.05, feedZ - 0.09], [0, l - 0.05, feedZ - 0.09], [0, l - 0.034, feedZ - 0.17], [0, l - 0.05, feedZ - 0.26]]));
    else add(shape("brass", ring([0, l, feedZ - 0.14], 0.05)));
    add(shape("wheel", ring([-0.1, l, feedZ], 0.06)), shape("wheel", ring([-0.1, l, feedZ], 0.013)));
    spot("feed" + i, [-0.1, l + (i ? 0.05 : -0.05), feedZ + 0.02], i ? -30 : 30, -26);
  });

  // The backhead and its rivets.
  const edge = Array.from({ length: 25 }, (_, i) => { const a = -0.08 * PI + (i * 1.16 * PI) / 24; return [0, Rb * cos(a), C + Rb * sin(a)]; });
  add(shape("iron", [...edge, [0, -Rb * 0.92, 0], [0, Rb * 0.92, 0]]));
  for (let i = 1; i < 24; i++) { const [, l, z] = edge[i], [x, y] = px(0, l * 0.93, C + (z - C) * 0.93); add(`<circle class="rivet" cx="${f1(x)}" cy="${f1(y)}" r="1.5"/>`); }
  // Fire door, its hinge straps, and the shelf with the oil can.
  const doorZ = C - 0.24;
  add(shape("brass", ring([0, 0, doorZ], 0.215, "s", 32, 0.78)), shape("door", ring([-0.03, 0, doorZ], 0.19, "s", 32, 0.76)));
  for (const z of [-0.06, 0.06]) add(shape("brass", [[-0.04, -0.1, doorZ + z - 0.012], [-0.04, 0.23, doorZ + z - 0.012], [-0.04, 0.23, doorZ + z + 0.012], [-0.04, -0.1, doorZ + z + 0.012]]));
  add(shape("wheel", ring([-0.1, -0.142, doorZ], 0.014, "s", 10)));
  add(shape("brass", [[0, -0.24, doorZ - 0.19], [0, 0.24, doorZ - 0.19], [-0.2, 0.24, doorZ - 0.19], [-0.2, -0.24, doorZ - 0.19]]));
  spot("door", [-0.04, 0.1, doorZ], 0, 0);

  // Water glass on the right, gauge cocks on the left.
  const glassZ = [C - 0.06, C + 0.2];
  add(shape("glass tube", [[-0.07, -0.282, glassZ[0]], [-0.07, -0.318, glassZ[0]], [-0.07, -0.318, glassZ[1]], [-0.07, -0.282, glassZ[1]]]));
  add(shape("water", [[-0.07, -0.285, glassZ[0]], [-0.07, -0.315, glassZ[0]], [-0.07, -0.315, C + 0.07], [-0.07, -0.285, C + 0.07]]));
  for (const z of glassZ) add(shape("brass", ring([-0.07, -0.3, z], 0.027, "s", 12)));
  spot("glass", [-0.07, -0.3, glassZ[0] - 0.02], 0, 24);
  for (const j of [0, 1, 2]) {
    const l = 0.3 - 0.03 * j, z = C - 0.02 + j * 0.09;
    add(shape("line", [[-0.08, l, z], [-0.08, l, z - 0.045]], false), shape("brass", ring([-0.1, l, z], 0.019, "s", 12)));
  }
  spot("tryCocks", [-0.1, 0.25, C + 0.16], R > 0.5 ? -40 : -62, R > 0.5 ? -26 : -42);
  // Blower.
  const blow = [-0.075, 0.13, C + 0.17];
  add(shape("wheel", ring(blow, 0.038)));
  for (let i = 0; i < 3; i++) add(shape("line", [blow, [blow[0], blow[1] + 0.038 * cos(i * 2.094), blow[2] + 0.038 * sin(i * 2.094)]], false));
  spot("blower", [blow[0], blow[1] - 0.03, blow[2] - 0.02], 38, 14);

  // Throttle: a lever hinged at the left, its handle to the right.
  const T = C + Rb * 0.62;
  add(shape("brass", ring([-0.05, 0, T], 0.045)), shape("wheel", ring([-0.1, 0.24, T], 0.02, "s", 12)));
  add(shape("steel", [[-0.1, 0.25, T - 0.012], [-0.1, -0.32, T - 0.012], [-0.1, -0.32, T + 0.012], [-0.1, 0.25, T + 0.012]]));
  add(shape("wood", [[-0.1, -0.31, T - 0.018], [-0.1, -0.46, T - 0.023], [-0.1, -0.46, T + 0.023], [-0.1, -0.31, T + 0.018]]));
  spot("throttle", [-0.1, -0.45, T + 0.02], 34, -20);

  // Steam gauge on its bracket, and its lamp.
  const G = [-0.05, 0, 1.44], [gx, gy] = px(...G), gr = (0.115 * ZOOM) / (G[0] - EYE[0]) + 4;
  add(shape("brass", [[0, -0.012, C + Rb], [0, 0.012, C + Rb], [0, 0.012, 1.34], [0, -0.012, 1.34]]));
  add(`<circle class="brass" cx="${f1(gx)}" cy="${f1(gy)}" r="${f1(gr + 3)}"/><circle class="dial" cx="${f1(gx)}" cy="${f1(gy)}" r="${f1(gr)}"/>`);
  const tick = (lbs, a, b) => { const w = 0.75 * PI + (lbs / 200) * 1.5 * PI; return `M${f1(gx + cos(w) * gr * a)} ${f1(gy + sin(w) * gr * a)}L${f1(gx + cos(w) * gr * b)} ${f1(gy + sin(w) * gr * b)}`; };
  add(`<path class="fine" d="${[0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200].map((p) => tick(p, 0.8, 0.95)).join("")}"/><path class="needle" d="${tick(117, 0, 0.78)}"/>`);
  const arc = (lbs) => { const w = 0.75 * PI + (lbs / 200) * 1.5 * PI; return `${f1(gx + cos(w) * gr * 0.9)} ${f1(gy + sin(w) * gr * 0.9)}`; };
  add(`<path class="red" d="M${arc(spec.pressure / psi)}A${f1(gr * 0.9)} ${f1(gr * 0.9)} 0 0 1 ${arc(200)}"/>`);
  spot("gauge", [G[0], -0.09, G[2] + 0.09], 26, -28);
  add(shape("brass", [[-0.12, 0.185, 1.27], [-0.12, 0.285, 1.27], [-0.12, 0.275, 1.34], [-0.12, 0.195, 1.34]]), shape("flame", [[-0.12, 0.222, 1.35], [-0.12, 0.235, 1.42], [-0.12, 0.248, 1.35], [-0.12, 0.235, 1.335]]));

  // Sand lever on the front wall.
  add(shape("steel", [[0.37, -0.35, 1.09], [0.37, -0.37, 1.09], [0.17, -0.37, 1.16], [0.17, -0.35, 1.16]]), shape("wood", ring([0.17, -0.36, 1.165], 0.026, "s", 12)));
  spot("sand", [0.17, -0.38, 1.17], 30, -22);

  // Low levers beside the boiler: cylinder cocks right, damper left.
  const low = Rb + 0.13;
  add(shape("steel", [[-0.2, -low - 0.011, 0], [-0.2, -low + 0.011, 0], [-0.2, -low + 0.011, 0.42], [-0.2, -low - 0.011, 0.42]]), shape("brass", ring([-0.2, -low, 0.44], 0.028, "s", 14)));
  spot("cocks", [-0.2, -low - 0.01, 0.4], R > 0.5 ? 25 : 34, -21);
  add(shape("steel", [[-0.2, low - 0.009, 0], [-0.2, low + 0.009, 0], [-0.2, low + 0.009, 0.4], [-0.2, low - 0.009, 0.4]]), shape("hoop", ring([-0.2, low, 0.44], 0.04)));
  spot("damper", [-0.2, low - 0.01, 0.2], 30, 20);

  // Johnson bar in its notched quadrant.
  const bar = -(W - 0.17), foot = 0.02, turn = (a, q, l = bar) => [-0.16 + q * sin(a), l, foot + q * cos(a)];
  for (const x of [-0.028, 0.028]) add(shape("line", Array.from({ length: 13 }, (_, i) => turn(-0.41 + (i * 0.82) / 12, 0.6, bar + x)), false));
  add(`<path class="line" d="${Array.from({ length: 15 }, (_, i) => path([turn(-0.4 + (i * 0.8) / 14, 0.6), turn(-0.4 + (i * 0.8) / 14, 0.635)])).join("")}"/>`);
  for (const a of [-0.41, 0.41]) add(shape("line", [turn(a, 0.6), [-0.16 + a * 0.5, bar, 0]], false));
  const lean = 0.2, strap = (q0, q1, w) => [turn(lean, q0, bar - w), turn(lean, q1, bar - w), turn(lean, q1, bar + w), turn(lean, q0, bar + w)];
  add(shape("steel", strap(0, 0.92, 0.012)), shape("wood", strap(0.92, 1.1, 0.019)), shape("steel", strap(0.84, 1.0, 0.006).map(([s, l, z]) => [s - 0.05, l + 0.028, z])));
  spot("reverse", [...turn(lean, 1.02)], 28, -26);

  // Brake at the far left.
  const hand = [-0.16, W - 0.17];
  if (spec.lever) {
    add(shape("steel", [[...hand, 0.02], [hand[0], hand[1] - 0.022, 0.02], [hand[0], hand[1] - 0.022, 0.9], [...hand, 0.9]]), shape("wood", [[hand[0], hand[1] + 0.012, 0.9], [hand[0], hand[1] - 0.034, 0.9], [hand[0], hand[1] - 0.032, 1.12], [hand[0], hand[1] + 0.01, 1.12]]));
    spot("brake", [hand[0], hand[1], 1.08], -30, -24);
  } else {
    add(shape("steel", [[hand[0], hand[1] - 0.014, 0], [hand[0], hand[1] + 0.014, 0], [hand[0], hand[1] + 0.014, 0.98], [hand[0], hand[1] - 0.014, 0.98]]), shape("hoop", ring([...hand, 0.98], 0.14, "z")));
    for (let i = 0; i < 4; i++) add(shape("line", [[...hand, 0.985], [hand[0] + 0.14 * cos(i * PI / 2 + 0.4), hand[1] + 0.14 * sin(i * PI / 2 + 0.4), 0.98]], false));
    add(shape("wood", [[-0.28, hand[1] - 0.036, 0.98], [-0.28, hand[1] - 0.064, 0.98], [-0.28, hand[1] - 0.064, 1.08], [-0.28, hand[1] - 0.036, 1.08]]));
    spot("brake", [hand[0] + 0.05, hand[1] + 0.05, 1.0], -26, -30);
  }

  // The seat of the engineer, the table and this book.
  add(box("wood", [-0.88, -0.52], [-W + 0.04, -W + 0.36], [0, 0.5]));
  const t0 = -1.02, t1 = -0.52, l0 = W - 0.52, l1 = W - 0.05, top = 0.84;
  for (const s of [t1 - 0.05, t0 + 0.05]) add(shape("wood", [[s, l0 + 0.03, 0], [s, l0 + 0.08, 0], [s, l0 + 0.08, top], [s, l0 + 0.03, top]]));
  add(box("wood", [t0, t1], [l0, l1], [top - 0.07, top]));
  const page = (x, y) => { const a = -0.22; return [-0.8 + y * cos(a) + x * sin(a), W - 0.31 - x * cos(a) + y * sin(a), top + 0.02]; };
  add(shape("book", [page(-0.09, -0.12), page(0.09, -0.12), page(0.09, 0.12), page(-0.09, 0.12)]), shape("gilt", [page(-0.07, -0.1), page(0.07, -0.1), page(0.07, 0.1), page(-0.07, 0.1)]));
  spot("manual", [-0.92, W - 0.33, top], 30, 34);

  // Cords along the ceiling.
  for (const [id, l] of [["whistle", -0.4], ["bell", 0.4]]) {
    add(shape("rope", [[front, l, 2.01], [-0.42, l, 1.99], [-1.5, l, 2.02]], false), shape("rope", [[-0.42, l, 1.99], [-0.42, l, 1.78]], false));
    add(shape("wood", [[-0.42, l - 0.012, 1.8], [-0.42, l + 0.012, 1.8], [-0.42, l + 0.02, 1.7], [-0.42, l - 0.02, 1.7]]));
    spot(id, [-0.42, l - Math.sign(l) * -0.02, 1.74], l < 0 ? 34 : -34, 6);
  }
  const callouts = numbers.filter(({ id }) => spots[id]).map(({ id, n }) => {
    const [[x, y], dx, dy] = spots[id], far = Math.hypot(dx, dy) || 1, k = max(0, 1 - 12.5 / far);
    return `<g><path class="lead" d="M${f1(x)} ${f1(y)}l${f1(dx * k)} ${f1(dy * k)}"/><circle class="tag" cx="${f1(x + dx)}" cy="${f1(y + dy)}" r="12.5"/><text x="${f1(x + dx)}" y="${f1(y + dy + 5.6)}">${n}</text></g>`;
  });
  const fuel = numbers.find((c) => c.id === "fuel");
  if (fuel) callouts.push(`<g><circle class="tag" cx="290" cy="525" r="12.5"/><text x="290" y="530.6">${fuel.n}</text><text class="aside" x="309" y="530.6">behind you</text></g>`);
  return `<svg class="cab" viewBox="30 26 600 514" role="img" aria-label="Line drawing of the cab, looking forward. The numbers are explained in the list below.">
<defs><clipPath id="cab-frame"><rect x="33" y="28" width="594" height="480" rx="3"/></clipPath></defs>
<g clip-path="url(#cab-frame)">${out.join("")}</g><rect class="frame" x="33" y="28" width="594" height="480" rx="3"/>${callouts.join("")}</svg>`;
}

// --- The road: rise and fall above, sharp curves below. ---
function runs(from, till, step, test) {
  const found = [];
  let run = null;
  for (let s = from; s <= till + step; s += step) {
    const value = s <= till ? test(s) : 0;
    if (value && run && Math.sign(value) === run.way) Object.assign(run, { to: s, peak: abs(value) > abs(run.peak) ? value : run.peak });
    else {
      if (run) found.push(run);
      run = value ? { from: s, to: s, way: Math.sign(value), peak: value } : null;
    }
  }
  return found;
}
export function roadDrawing(spec, line) {
  const [low, high] = spec.limits, wide = 480, left = 18, x = (s) => left + ((s - low) / (high - low)) * (wide - 2 * left);
  const at = [];
  for (let s = low; s < high; s += 6) at.push([s, line.at(s)[2]]);
  at.push([high, line.at(high)[2]]);
  const zs = at.map((p) => p[1]), z0 = min(...zs), z1 = max(...zs), flat = z1 - z0 < 1, high0 = flat ? 14 : 52;
  const y = (z) => (flat ? high0 : high0 + 74 - ((z - z0) / (z1 - z0)) * 74), base = high0 + (flat ? 18 : 90), strip = base + 24;
  const track = (some) => some.map(([s, z]) => `${f1(x(s))} ${f1(y(z))}`).join("L"), one = (n) => `1 in ${round(1 / abs(n))}`;
  // Steep places, over the length of a few cars. The heaviest of them get a figure.
  const steep = runs(low + 15, high - 15, 5, (s) => { const k = line.grade(s, 15); return abs(k) > 0.03 ? k : 0; })
    .filter((r) => r.to - r.from > 14).sort((a, b) => (b.to - b.from) * abs(b.peak) - (a.to - a.from) * abs(a.peak)).slice(0, 5);
  // Figures that would touch go one row higher.
  const labels = [];
  for (const r of steep) {
    const X = min(wide - 26, max(26, x((r.from + r.to) / 2)));
    let Y = y(max(...at.filter(([s]) => abs(x(s) - X) < 26).map((p) => p[1]))) - 7;
    while (labels.some(([u, v]) => abs(u - X) < 50 && abs(v - Y) < 15)) Y -= 3;
    labels.push([X, Y, one(r.peak)]);
  }
  const bends = runs(low, high, 2, (s) => { const k = line.curve(s); return abs(k) > 1 / 100 ? k : 0; });
  const tight = max(0, ...bends.map((b) => abs(b.peak))), px0 = x(spec.front), row = strip + 31;
  const far = (s) => `${to(abs(s - spec.front) / YARD, 10)} yds`;
  return `<figure class="road"><svg viewBox="0 0 ${wide} ${row + 24}" role="img" aria-label="Profile of the line from ${spec.ends[0]} to ${spec.ends[1]}.${steep.length ? ` The steepest place is ${one(max(...steep.map((r) => abs(r.peak))))}.` : " It is level."} ${bends.length ? `The sharpest curve has a radius of ${round(1 / tight / FOOT)} feet.` : ""}">
<path class="earth" d="M${f1(x(low))} ${base}L${track(at)}L${f1(x(high))} ${base}Z"/><path class="rail" d="M${track(at)}"/>
${steep.map((r) => `<path class="steep" d="M${track(at.filter(([s]) => s >= r.from - 6 && s <= r.to + 6))}"/>`).join("")}${labels.map(([X, Y, words]) => `<text x="${f1(X)}" y="${f1(Y)}">${words}</text>`).join("")}
<path class="strip" d="M${left} ${strip}H${wide - left}M${left} ${strip - 5}v10M${wide - left} ${strip - 5}v10"/>${bends.map((b) => `<path class="bend" d="M${f1(x(b.from) - 1)} ${strip}q${f1((x(b.to) - x(b.from) + 2) / 2)} ${f1(-b.way * min(17, 380 * abs(b.peak)))} ${f1(x(b.to) - x(b.from) + 2)} 0"/>`).join("")}
<path class="lead" d="M${f1(px0)} ${f1(y(line.at(spec.front)[2]) + 3)}V${row - 13}"/><path class="here" d="M${f1(px0)} ${row - 12}l6.500 12h-13z"/>
<text class="end" x="${f1(px0 - 11)}" y="${row}">← ${far(low)}</text><text class="start" x="${f1(px0 + 11)}" y="${row}">${far(high)} →</text>
<text class="start" x="4" y="${row + 19}">${end(spec, 0)}</text><text class="end" x="${wide - 4}" y="${row + 19}">${end(spec, 1)}</text></svg>
<figcaption>${flat ? "The line is level." : "Rise and fall, much exaggerated, with the steep places in red."} Below it the sharp curves: bowed up is to the left, bowed down to the right. The black mark is where you start.</figcaption></figure>`;
}
const end = (spec, i) => { const words = spec.ends[i].replace(/^the /, ""); return words[0].toUpperCase() + words.slice(1); };

// --- The pages. ---
// yard: the plan of the yards of her line, from railways.py, if it has any.
export function manualPages(spec, line, yard) {
  const book = books[spec.key], { fuel } = spec, controls = cabControls(spec);
  const inch = (m) => { const n = m / 0.0254, whole = Math.floor(n + 0.01); return whole + (n - whole > 0.4 ? "½" : ""); };
  const key = (c) => (c.keys.length ? kbd(...c.keys) : `<span class="look">look</span>`);
  // What the pages may ask: how far ahead of the start a place lies, and the ends.
  const facts = {
    ahead: (s) => abs(s - spec.front), yardsTo: (i) => abs(spec.limits[i] - spec.front), limit: curveLimit(spec, line), yard,
    hill: (grade) => feet(pullUp(spec, 10, { own: true, grade })), // from 10 miles an hour, both brakes on
  };
  let n = 0;
  const numbers = controls.filter((c) => !c.apart).map((c) => ({ ...c, n: ++n }));
  const wheel = spec.lever ? "lever" : "wheel";
  const wood = fuel.name !== "coal";

  const pages = [
    ["title", "Title page", `<div class="titlepage"><p class="company">${book.company}</p><hr><p class="rules">Rules</p><p>for the running of the locomotive</p><p class="engine">${spec.name}</p><p class="kind">${spec.type}</p><hr>
      <p class="maker">${spec.maker}<br>${spec.works}</p></div>
      ${book.about}
      <dl class="figures"><div><dt>Driving wheels</dt><dd>${inch(spec.drivers * 2)} in.</dd></div><div><dt>Cylinders</dt><dd>${inch(spec.bore)} × ${inch(spec.stroke)} in.</dd></div><div><dt>Steam</dt><dd>${round(spec.pressure / psi)} lb.</dd></div><div><dt>Water</dt><dd>${round(spec.tank / 3.785)} gal.</dd></div></dl>
      <!--contents-->`],
    ["cab", "The cab at a glance", `<p>You stand behind the boiler and look forward. The engineer has the right side, the fireman the left.</p>
      ${cabDrawing(spec, numbers)}
      <ol class="legend">${numbers.map((c) => `<li value="${c.n}"><span class="n">${c.n}</span> ${c.name} ${c.keys.length ? kbd(...c.keys) : ""}</li>`).join("")}</ol>`],
    ["controls", "The controls", `<p>Press the key, or take hold of the thing itself. While this book is open the engine waits for you.</p>
      ${table(["Name", "Key", "What it does"], controls.map((c) => [c.name, key(c), c.does]), "controls")}
      <p class="small">The door, the fuel, the damper, the blower and the feeds are the fireman’s. Put your own hand to one of them and the fireman leaves you the fire <em>and</em> the water. ${kbd("Y")} calls the fireman back.</p>`],
    ["start", "Getting under way", steps(book.start(facts))],
    ["running", "Running and stopping", `
      <p><strong>Two handles.</strong> The throttle says how much steam she gets, the Johnson bar for how much of the stroke. In the corner she pulls hardest and wastes most. Once she runs, bring the bar toward the middle and leave the throttle well open. ${book.cutoff} In the very middle she gets no steam at all.</p>
      ${book.slip}
      <p><strong>Drifting.</strong> Shut the throttle and she rolls. From 10 miles an hour on the level the whole train runs on about ${to(159 / YARD, 25)} yards before it stands.</p>
      <p><strong>Stopping.</strong> Shut the throttle. One short whistle, ${kbd("Space")}, and the brakemen wind down the brakes on the cars. It takes them about five seconds from the whistle, and that is already in these figures, taken on the level:</p>
      ${table(["Speed", "Brakemen alone", `With your own brake ${kbd("B")}`], [5, 10, 15, 20].map((v) => [`${v} mph`, feet(pullUp(spec, v)), feet(pullUp(spec, v, { own: true }))]), "stops")}
      ${book.stopping(facts)}
      ${book.ends(facts)}`],
    ["fire", "Fire and water", `
      <p><strong>The fireman does all this for you.</strong> If you want the work yourself, press ${kbd("Y")}. Then watch the glass. Press it again and the fireman takes over.</p>
      ${book.fire}
      <p><strong>Air.</strong> At work keep the damper open, ${kbd("K")}. The beat of the exhaust draws the fire. Standing, shut it and she keeps quiet for an hour. If you need steam while she stands, open the damper and the blower, ${kbd("L")}. But the blower eats steam and water, so do not forget it.</p>
      <p><strong>Safety valve.</strong> It lifts a little over ${round(spec.pressure / psi)} pounds and shuts near 125. It is no danger, only waste. ${wood ? "Wood" : "Coal"} up the stack.</p>
      ${book.water}
      <p><strong>The glass.</strong> Half full is right. ${book.glass} Above nine tenths she throws water over into the cylinders when you open the throttle, and they knock. A little higher and the boiler takes no more.</p>
      <p><strong>Low water.</strong> ${book.empty} Then the soft metal melts out of the crown sheet, steam puts out the fire, and she is done for the day. <strong>If you ever have to choose between water and steam, choose water.</strong></p>
      <p><strong>Taking on more.</strong> Stand still near either end of the line, or near where you started, and the crew brings water, fuel and sand aboard.</p>`],
    ["signals", "Whistle signals", `
      <p>The brakemen cannot see your hand. They go by the whistle, ${kbd("Space")}. If your touch on the cord is not sure, ${kbd("1")} and ${kbd("2")} blow these two for you.</p>
      ${table(["Sound", "Meaning"], [
        [`<span class="toot">•</span> One short`, "<strong>Down brakes.</strong> They wind the brakes on. Four seconds."],
        [`<span class="toot">• •</span> Two short`, "<strong>Off brakes.</strong> They let go. Seven seconds."],
      ], "signals")}
      <p>A <em>short</em> is less than one second. When it has been quiet for nearly a second, they act. Hold the cord longer and it is no order. The whistle needs steam too: under 10 pounds nobody hears it.</p>
      <p><strong>For good form only.</strong> Many roads use these. Nobody on this train acts on them:</p>
      ${table(["Sound", "Meaning"], [
        [`<span class="toot">• • •</span> Three short`, "I am going to back up."],
        [`<span class="toot">— — • •</span> Two long, two short`, "I am coming to a road crossing."],
        [`<span class="toot">—</span> One long`, "I am coming to a station."],
      ], "signals")}
      <p>The bell, ${kbd("N")}, is for people and horses. Ring it before you move, and as long as there are houses beside the track.</p>`],
    ["road", "The road ahead", `${roadDrawing(spec, line)}${book.road(facts)}`],
    ...(book.yards ? [["yards", "Working the yards", book.yards(facts)]] : []),
    ["trouble", "If something goes wrong", `
      ${table(["What you see", "Why", "What to do"], [
        book.slipRow,
        ["Knocking in the cylinders", `Water in them. Cold iron turns steam to water, and water does not squeeze. ${book.knock} of it on a cold start, and a cylinder head goes.`, `Cocks open at once, ${kbd("C")}, or shut the throttle.`],
        book.stalls,
        ["The glass is empty", "Too little feed. The crown sheet is nearly bare.", `${spec.feeds.map((f) => kbd(f.key)).join(" and ")} on now${spec.feeds.some((f) => f.kind === "injector") ? "" : ", and keep her moving, or they give nothing"}. Shut the damper, ${kbd("K")}.`],
        ["She leans in a curve", `Too fast. On her sharpest curve she goes over at about ${round(facts.limit.mph)} miles an hour.`, "Brake before the curve, not in it. Off the rails the run is over, and you begin again."],
        ["The stop block comes at you", "You called for brakes too late.", `One short whistle, your own ${wheel}, ${kbd("B")}, bar full back and steam. Under 6 miles an hour it is only a bump.`],
        ["The gauge sinks", `${wood ? "The fire is thin, or choked with green wood." : "The fire is thin, or choked with fresh coal."} Or the door stands open.`, `Door shut, damper open. A dead fire takes again if you put on ${wood ? "five armfuls" : "eight shovelfuls"}, open damper and blower, and wait. From 50 pounds back to 100 takes ${wood ? "about nine minutes" : "about six minutes"}.`],
        ["The cars are left behind", `You pulled the pin, ${kbd("Q")}. The couplings do not break by themselves.`, `The brakemen hold the cars. Back up to them at a walk. Above 6 miles an hour you throw her off the rails. Their brakes are still on, so whistle two short.`],
      ], "trouble")}`],
    ["sources", "What we know, and what we supposed", `
      <p class="modern">This page is written today. The book itself was made for this walk. We do not know the rule books of either company.</p>
      <h4>From sources</h4>
      ${book.known}
      <p>One short whistle for <em>down brakes</em> and two for <em>off brakes</em> come from the standard code of the 1870s. ${link("https://mysite.du.edu/~jcalvert/railway/us1875.htm", "J. B. Calvert, American railways in 1875")}. Other signals differed from road to road.</p>
      <p>How such engines were built and handled is told in M. N. Forney’s <em>Catechism of the Locomotive</em> of 1875. ${link("https://www.gutenberg.org/ebooks/76379", "Read it at Project Gutenberg")}.</p>
      <h4>Supposed</h4>
      <p>${book.guess} The steam pressure of ${round(spec.pressure / psi)} pounds, the layout of the cab, and the pitch of whistle and bell are estimates for all three engines.</p>
      <h4>Worked out</h4>
      <p>Speeds, distances and minutes in this book hold for the engine of this walk. They come from running it, not from history. The walk reckons the steam, the fire, the water, the grip of the wheels and the weight of each car. ${book.wet ?? ""}The brakemen here are quicker and more obedient than any that ever lived.</p>`],
  ];
  return bind(pages);
}
// Each page as [id, title, html], with the list of contents set where the first one asks for it.
export function bind(pages) {
  const contents = `<ol class="contents">${pages.slice(1).map(([id, title], i) => `<li><button type="button" data-page="${id}"><span>${title}</span><i>${i + 2}</i></button></li>`).join("")}</ol>`;
  // A full stop stays on the line of its key.
  const set = (html) => html.replace("<!--contents-->", contents).replace(/<kbd>[^<]*<\/kbd>[.,]/g, '<span class="key">$&</span>');
  return pages.map(([id, title, html]) => ({ id, title, html: set(html) }));
}

// --- The book itself. ---
const lastRead = new Map(); // key of the book -> id of the page
const bound = new Map(); // key of the book -> its pages
let dialog = null, pages = [], open = 0, shown = null, after = null, wideScreen = null;
const find = (query) => dialog.querySelector(query);

function build() {
  dialog = document.createElement("dialog");
  dialog.id = "manual";
  dialog.setAttribute("aria-labelledby", "manualName");
  dialog.innerHTML = `<h2 id="manualName" class="unseen"></h2>
<div class="cloth"><div class="block"><article class="leaf left" tabindex="0"></article><article class="leaf right" tabindex="0"></article></div>
<div class="thumbs" role="group" aria-label="Pages"></div></div>
<div class="foot"><button type="button" class="back" aria-label="Previous page">‹<span>Back</span></button>
<button type="button" class="contents-key">Contents</button><p class="folio" role="status"></p>
<button type="button" class="on" aria-label="Next page"><span>Turn</span>›</button></div>
<button type="button" class="shut" aria-label="Close the book">×</button>`;
  document.body.append(dialog);
  wideScreen = matchMedia("(min-width: 900px) and (min-height: 520px)");
  wideScreen.addEventListener("change", () => dialog.open && show(open));
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog || e.target.closest(".shut")) return closeManual();
    if (e.target.closest(".back")) return turn(-1);
    if (e.target.closest(".on")) return turn(1);
    if (e.target.closest(".contents-key")) return show(0);
    // What a paper offers to do. The book itself says what that means.
    const deed = e.target.closest("[data-act]");
    if (deed) return shown.act?.(deed.dataset.act);
    const page = e.target.closest("[data-page]");
    if (page) show(pages.findIndex((p) => p.id === page.dataset.page));
  });
  // The keys of the cab rest while the book is open. Released keys still pass, so
  // that nothing stays pressed that was held when the book was taken up.
  dialog.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const act = { ArrowLeft: () => turn(-1), ArrowRight: () => turn(1), Home: () => show(0), End: () => show(pages.length - 1) }[e.key]
      ?? (e.key.toLowerCase() === "u" && !e.repeat ? closeManual : null);
    if (!act) return;
    e.preventDefault();
    act();
  });
  dialog.addEventListener("close", () => {
    const done = after;
    after = null;
    done?.();
  });
}
const spread = () => (wideScreen.matches ? 2 : 1);
function turn(way) {
  const next = open - (open % spread()) + way * spread();
  if (next >= 0 && next < pages.length) show(next);
}
function show(index) {
  const size = spread(), before = open;
  open = max(0, min(pages.length - 1, index));
  const first = open - (open % size), leaves = [...dialog.querySelectorAll(".leaf")];
  lastRead.set(shown.key, pages[open].id);
  leaves.forEach((leaf, i) => {
    const page = i < size ? pages[first + i] : null;
    leaf.hidden = !page && size === 1;
    if (leaf.dataset.id !== (page?.id ?? "")) {
      leaf.dataset.id = page?.id ?? "";
      leaf.innerHTML = page ? `<h3>${page.title}</h3>${page.html}<p class="number">${first + i + 1}</p>` : "";
      leaf.scrollTop = 0;
    }
    if (page) leaf.setAttribute("aria-label", page.title);
  });
  dialog.dataset.turn = open === before ? "" : open > before ? "on" : "back";
  if (open !== before) leaves.forEach((leaf) => { leaf.style.animation = "none"; void leaf.offsetWidth; leaf.style.animation = ""; });
  find(".back").disabled = first === 0;
  find(".on").disabled = first + size >= pages.length;
  find(".contents-key").disabled = first === 0;
  const last = min(pages.length, first + size);
  find(".folio").innerHTML = `<span class="unseen">${pages.slice(first, last).map((p) => p.title).join(". ")}. Page </span>${first + 1}${last > first + 1 ? "–" + last : ""} of ${pages.length}`;
  dialog.querySelectorAll(".thumbs button").forEach((b, i) => b.toggleAttribute("aria-current", i >= first && i < last));
  // A key that has just gone dead must not keep the focus.
  if (document.activeElement?.disabled) leaves[0].focus();
}
export function openManual(spec, { line, yard, onClose }) {
  openBook({ key: spec.key, cloth: spec.cloth, title: `Rule book of the locomotive ${spec.name}`, pages: () => manualPages(spec, line, yard) }, onClose);
}
export function openBook(book, onClose) {
  if (!dialog) build();
  // A fresh one is written anew whenever it is opened.
  if (shown?.key !== book.key || book.fresh) {
    shown = book;
    if (book.fresh || !bound.has(book.key)) bound.set(book.key, book.pages());
    pages = bound.get(book.key);
    dialog.style.setProperty("--cloth", book.cloth);
    find("#manualName").textContent = book.title;
    find(".thumbs").innerHTML = pages.map((p, i) => `<button type="button" data-page="${p.id}" title="${p.title}" aria-label="Page ${i + 1}, ${p.title}">${i + 1}</button>`).join("");
    dialog.querySelectorAll(".leaf").forEach((leaf) => delete leaf.dataset.id);
  }
  after = onClose ?? null;
  open = max(0, pages.findIndex((p) => p.id === lastRead.get(book.key)));
  show(open);
  if (!dialog.open) dialog.showModal();
  find(".leaf").focus({ preventScroll: true });
}
export function closeManual() {
  if (dialog?.open) dialog.close();
}

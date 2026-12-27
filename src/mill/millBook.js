import { bind, kbd, link, steps, table } from "../machinery/manual.js";
import { everywhere, millControls } from "./millControls.js";
import { boiler, carriage, edger, main, pile, plan, planer, rolls, saw, slip, small, stations, swing } from "./millPlan.js";
// The book that hangs by every place in the mill. As with the rule books of the
// engines, the pages are plain strings. The figures come from runs of src/mill/millWorks.js.
const { round } = Math;
const f1 = (x) => x.toFixed(1);

// The floor from above, east to the right as one reads. The numbers are the keys.
function floorPlan() {
  const K = 11.2, x = (s) => 14 + K * s, y = (l) => 214 - K * l, wide = round(x(62) + 14), high = 376;
  const box = (kind, [s0, s1], [l0, l1]) => `<rect class="${kind}" x="${f1(x(s0))}" y="${f1(y(l1))}" width="${f1(K * (s1 - s0))}" height="${f1(K * (l1 - l0))}"/>`;
  const line = (kind, ...p) => `<path class="${kind}" d="M${p.map(([s, l]) => `${f1(x(s))} ${f1(y(l))}`).join("L")}"/>`;
  const word = (s, l, text, kind = "") => `<text class="${kind}" x="${f1(x(s))}" y="${f1(y(l))}">${text}</text>`;
  const out = [box("wall", [0, plan.length], [-plan.half, plan.half]), line("fine", [0, -9.7], [plan.length, -9.7])];
  // The way of the wood, from the bay to the pile.
  out.push(line("way", [slip.s, 15.6], [slip.s, saw.l], [saw.s + 1, saw.l], [saw.s + 1, 1.5], [59.5, 1.5]), line("way", [59.5, 1.5], [59.5, 4.4]));
  for (const s of slip.skids) out.push(line("line", [s, 15], [s, 1.6]));
  for (const l of carriage.rails) out.push(line("line", [carriage.track[0], l], [carriage.track[1], l]));
  out.push(box("thing", [carriage.home - carriage.long / 2, carriage.home + carriage.long / 2], [-1.35, 0.55]));
  for (const span of [rolls.green, rolls.edged, rolls.dry]) for (let s = span[0]; s <= span[1]; s += 0.9) out.push(line("fine", [s, rolls.l[0]], [s, rolls.l[1]]));
  out.push(box("thing", [edger.s - 0.6, edger.s + 0.6], edger.l), box("thing", [planer.s - 0.6, planer.s + 0.6], planer.l), box("thing", [pile.s - 2.6, pile.s + 2.6], pile.l));
  out.push(line("blade", [saw.s - 0.76, saw.l], [saw.s + 0.76, saw.l]), line("blade", [swing.s, 1], [swing.s, 2.05]));
  out.push(box("thing", [main.cylinder[0], main.cylinder[1]], [main.axis - 0.25, main.axis + 0.25]), box("thing", [main.crank - main.wheel.r, main.crank + main.wheel.r], [main.wheel.l - 0.36, main.wheel.l + 0.36]));
  out.push(box("thing", [small.axis - 0.18, small.axis + 0.18], small.cylinder), box("thing", [small.wheel.s - 0.13, small.wheel.s + 0.13], [small.crank - 0.9, small.crank + 0.9]));
  out.push(box("brick", boiler.setting.s, boiler.setting.l), box("brick", [boiler.chimney.s - 0.7, boiler.chimney.s + 0.7], [boiler.chimney.l - 0.7, boiler.chimney.l + 0.7]));
  out.push(word(2, 13.4, "The bay", "place"), word(2, -12.6, "The wharf", "place"));
  stations.forEach(({ at: [s, l] }, i) => out.push(`<circle class="dot" cx="${f1(x(s))}" cy="${f1(y(l))}" r="9.5"/>`, `<text class="number" x="${f1(x(s))}" y="${f1(y(l) + 4)}">${i + 1}</text>`));
  return `<figure class="mill"><svg viewBox="0 0 ${wide} ${high}" role="img" aria-label="Plan of the mill floor. The logs come in from the bay on the north side, run east past the saws, and end on the lumber pile.">${out.join("")}</svg>
<figcaption>The floor from above, with north at the top. The red line is the way of the wood. The numbers are the places, and the keys that take you there.</figcaption></figure>`;
}

const sheet = (id) => {
  const { name } = stations.find((s) => s.id === id);
  return `<h4>${stations.findIndex((s) => s.id === id) + 1}. ${name}</h4>${table(["Name", "Key", "What it does"], millControls[id].map((c) => [c.name, c.keys.length ? kbd(...c.keys) : '<span class="look">look</span>', c.does]), "controls")}`;
};

function pages() {
  return bind([
    ["title", "Title page", `<div class="titlepage"><p class="company">Yesler’s Mill</p><hr><p class="rules">The mill hand’s book</p><p>how to raise steam, start the engines</p><p>and bring a log from the bay to the lumber pile</p><hr></div>
      <p>The mill is at work when you come in, and it will go on working without you. <strong>Take a place, touch a lever, and it is yours.</strong> The hand who had it steps back. ${kbd("Y")} gives it back again.</p>
      <!--contents-->`],
    ["floor", "The mill floor", `${floorPlan()}
      <ol class="legend places">${stations.map((s, i) => `<li value="${i + 1}"><span class="n">${i + 1}</span> ${s.name}</li>`).join("")}</ol>
      <p>What you have taken stays yours when you go to another place, and nobody looks after it but you. ${kbd("X")} sends the whole crew to sit down, and calls them back. When you walk out of the mill, they take over everything.</p>`],
    ["log", "One log, from the bay to the pile", steps([
      `<strong>At the slip, ${kbd("3")}.</strong> Bring a log to the foot of the skids, ${kbd("N")}, hook it, ${kbd("F")}, and throw in the haul lever, ${kbd("L")}. The chains draw it up sideways. The big engine has to be turning.`,
      `<strong>At the head saw, ${kbd("4")}.</strong> Carriage home, ${kbd("↓")}. Draw the knees back, ${kbd("B")}, and let a log over, ${kbd("F")}. Drive the dogs, ${kbd("G")}.`,
      `Set the log toward the saw, ${kbd("V")}, until it stands a few inches over the line, and push the lever forward, ${kbd("↑")}. The first slab falls. Pull it back, ${kbd("↓")}, and the carriage runs home.`,
      `Take the dogs out, ${kbd("G")}, turn the log so that the flat side goes down or to the knees, ${kbd("T")}, dog it again, and slab the next side.`,
      `Set the gauge to the thickness you want, ${kbd("←", "→")}. From now on it is one set, ${kbd("V")}, and one cut for every board.`,
      `<strong>At the edger, ${kbd("6")}.</strong> The boards still have bark on both edges. Choose the width, ${kbd("←", "→")}, and feed, ${kbd("F")}. What is left of a wide board lies down behind the saws. Send it back for another pass, ${kbd("R")}, or scrap it, ${kbd("C")}.`,
      `<strong>At the swing saw, ${kbd("7")}.</strong> Run the board on, ${kbd("F")}, square its end, ${kbd("C")}, run it to the stop, ${kbd("F")}, and cut, ${kbd("C")}. If the planer is on, ${kbd("J")}, it goes through that as well. Then it lies on the pile, and the board on the wall counts it.`,
    ])],
    ["fire", "The boiler", `
      <p><strong>You want eighty pounds</strong> on the gauge and half a glass of water. The valve lifts at eighty and blows the rest away.</p>
      <p><strong>Firing.</strong> Open the door, ${kbd("O")}, put on an armful, ${kbd("F")}, and shut it. The fuel is what the saws leave over, slabs and edgings, green and full of sap. It smokes for a minute before it burns well, so fire little and often, and before the gauge asks for it. An open door cools the flues.</p>
      <p><strong>Draught.</strong> Keep the damper open, ${kbd("K")}, as long as the saws run. Shut it when they stand, or the valve will lift.</p>
      <p><strong>Water.</strong> The little pump, ${kbd("I")}, runs on steam of its own, whether the engines turn or not. Cold water brings the gauge down, so feed when you have steam to spare. With the pump off and the saws at work, half a glass lasts about six minutes. Three minutes after that the soft plug melts, the steam puts out the fire, and the mill stands.</p>
      <p><strong>When the saw takes a big log</strong> the gauge falls. That is no fault of yours. Have a bright fire ready before the sawyer needs it.</p>`],
    ["engine", "Starting the big engine", `${steps([
      `See that the belt is on the loose pulley, ${kbd("L")}, and that the governor is on, ${kbd("G")}.`,
      `Open the cylinder cocks, ${kbd("C")}. The iron is cold and turns steam to water, and water does not squeeze.`,
      `If the crank points straight at the cylinder or straight away from it, she stands on her <em>centre</em>. Bar the wheel round a little, ${kbd("B")}.`,
      `Open the stop valve a little, ${kbd("↑")}. She turns over slowly. Let her warm until dry steam blows at the cocks, then shut them, ${kbd("C")}.`,
      `Open the valve the rest of the way. The governor holds her at about ${main.rpm} turns a minute.`,
      `Now throw the belt over, ${kbd("L")}. It slips and squeals until the saw has come up to its speed, about ${round((main.rpm * saw.gear) / 10) * 10} turns a minute.`,
    ])}
      <p><strong>The governor.</strong> Two iron balls fly out as she gathers speed and close the valve. Take it off, and there is nothing between the boiler and the wheel. With the saw out of the cut she will run away, and a wheel that turns too fast flies in pieces.</p>
      <p><strong>Oil.</strong> Go round with the can, ${kbd("J")}, every ten minutes or so. A dry bearing runs hot and eats power.</p>
      <p><strong>Stopping.</strong> Belt off, valve shut, cocks open. The wheel is heavy and takes its time.</p>
      <p><strong>The finishing engine</strong>, ${kbd("5")}, starts the same way. It runs at about ${round(small.rpm)} turns and drives the edger, the rolls, the swing saw and the planer.</p>`],
    ["saw", "Sawing", `
      <p><strong>Listen to the saw.</strong> The lever says how fast you would like to go, the wood says how fast you can. When the note falls, ease the lever. Force it and it stalls in the cut, and you have to back out, ${kbd("↓")}.</p>
      <p><strong>Deep and shallow.</strong> A slab or a narrow cant takes the lever right forward. Through the middle of a big log a third of the way is plenty.</p>
      <p><strong>Tall logs.</strong> The lower saw reaches ${round((saw.lower.z + saw.lower.r - carriage.bed) / 0.0254)} inches over the blocks. For anything deeper tighten the belt of the upper one, ${kbd("J")}.</p>
      <p><strong>A hot saw wobbles</strong> and cuts crooked. Let it run free for a while.</p>
      <p><strong>Dogs.</strong> Never cut without them, ${kbd("G")}. Less than two inches left on the knees is iron, and iron costs teeth.</p>
      <p><strong>Getting the most from a log.</strong> Slab one side, turn, slab the next, and you have a corner to measure from. Slab all four, and the edger has nothing left to do. Or saw planks right through and let the edger rip them: one of twenty inches makes four of 2 × 4.</p>
      <p><strong>The kerf</strong> is five sixteenths of an inch. Thin boards waste the most. This crew gets about three fifths of a log as lumber. The rest is sawdust, and slabs for the boiler.</p>
      <h4>Orders</h4>
      <p>The board by the pile says what is wanted: thickness, width, length and how many. Several orders are open at once, and no log is sawn for one of them alone. Cut for whatever it yields best. The tally man counts every piece to the order that it fits, and what fits none goes into the stock of the yard. The panel shows what the piece before you is good for. Lumber is counted in board feet. One is a foot square and an inch thick, so a piece of 2 × 12, 16 feet long, makes 32.</p>
      <p><strong>A whole house.</strong> ${kbd("P")} shows the bill of lumber for a house on Fourth Street, in all its sizes. Take it, and all its sizes are open. The board shows the first few, the paper all of them.</p>`],
    ["hands", "Everything you can take hold of", `<p>Press the key, or take hold of the thing itself. Drag what slides. While this book is open the mill waits for you.</p>${sheet("fire")}${sheet("engine")}${sheet("finish")}`],
    ["hands2", "The same, along the line of the logs", `${sheet("logs")}${sheet("saw")}${sheet("edger")}${sheet("trim")}
      <h4>Everywhere</h4>${table(["Name", "Key", "What it does"], [...everywhere.map((c) => [c.name, kbd(...c.keys), c.does]), ["Work alone", kbd("X"), "Every place is yours, or the crew’s again."], ["The places", kbd("1") + " – " + kbd("7"), "Goes there."]], "controls")}`],
    ["trouble", "If something goes wrong", table(["What you see", "Why", "What to do"], [
      ["The engine will not start", "She stands on her centre, or the valve is shut.", `Bar the wheel round, ${kbd("B")}, with the valve a little open.`],
      ["Knocking in the cylinder", "Water. A cold start with the cocks shut.", `Cocks open at once, ${kbd("C")}, or shut the valve.`],
      ["The engine runs away", "The governor is off.", `Governor on, ${kbd("G")}, or shut the valve.`],
      ["The saw stalls in the log", "Too much lever, too little steam, or a hot saw.", `Back out, ${kbd("↓")}. Let the engine gather speed. Go in again with less.`],
      ["The log rolls on the blocks", "The dogs are out.", `Back out, turn it straight if you must, ${kbd("T")}, and dog it, ${kbd("G")}.`],
      ["A bang, and the saw has lost its teeth", "It met iron, a knee or a dog.", "Mend it and begin again. Set by the gauge and count what is left on the blocks."],
      ["The chains do not run", "The big engine stands, or its belt is off.", `See to the engine, ${kbd("2")}.`],
      ["The rolls are full", "Nobody edges and trims, or the finishing engine stands.", `Edger, ${kbd("6")}, swing saw, ${kbd("7")}, engine, ${kbd("5")}.`],
      ["The edger will not take a board", "Four pieces lie behind it, left over.", `Send them back, ${kbd("R")}, or scrap them, ${kbd("C")}.`],
      ["The gauge falls", "A thin fire, too much green wood at once, or the pump is on.", `Pump off for a while, ${kbd("I")}. Damper open, ${kbd("K")}, one armful at a time.`],
      ["The glass is empty", "Nobody fed the boiler.", `Pump on, ${kbd("I")}, damper shut, ${kbd("K")}, and no more wood.`],
    ], "trouble")],
    ["sources", "What we know, and what we supposed", `
      <p class="modern">This page is written today. The book itself was made for this walk. We know of no book of rules from Yesler’s mill.</p>
      <h4>From sources</h4>
      <p>Clarence Bagley describes <em>two engines</em> at the mill of 1869. One turned the upper and lower circular saws, the other the planer, the edger and the cutoff saws. ${link("https://archive.org/details/historyofseattle01bagl/page/230/mode/1up", "History of Seattle, vol. I, p. 230")}.</p>
      <p>In June 1875 a newspaper wrote that Colman’s refit had left only the building. ${link("https://www.loc.gov/resource/sn84022793/1875-06-17/ed-1/?sp=3", "Puget Sound Dispatch, June 17, 1875")}. What stood inside in 1878 we do not know. We let the old division of work stand.</p>
      <p>The length of the mill, its roof and its chimney are measured from photographs. Pictures of 1878 show saw logs in the cove beside it. The mill burned on July 26, 1879.</p>
      <h4>Supposed</h4>
      <p>Everything on this floor: which openings the walls had, where the machines stood, that the logs came in on the north side, one boiler, eighty pounds of steam, the sizes of both engines, ${main.rpm} and ${round(small.rpm)} turns a minute, the gearing, the slip, the carriage and every lever on it. They follow the common practice of American mills of the 1870s. The orders are made up, and so is how many of them are open at once. That the sawyer cut each log for what it would yield, and that a tally man sorted it out, was common practice. The house on Fourth Street was built, but its bill of lumber is ours.</p>
      <h4>Worked out</h4>
      <p>The walk reckons the fire, the steam, the water, the engines and their wheels, the slip of the belt, the power that each cut takes, and the shape of every log and board. This crew is quicker than any that ever lived, and nobody here can lose a finger. In a mill of that time many did.</p>`],
  ]);
}
export const millBook = { key: "mill", cloth: "#3d3320", title: "The mill hand’s book", pages };

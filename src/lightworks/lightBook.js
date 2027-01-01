import { bind, kbd, link, steps, table } from "../machinery/manual.js";
import { things, trades } from "./lightControls.js";
import { RATED, VOLTS } from "./lightElectric.js";
import { board, boiler, dynamos, engine, foot, house, inch, lookout } from "./lightPlan.js";
// The book that hangs in the first station: how to run it, and what of all this is known. The pages
// are plain strings, as in power/powerBook.js.
const { round } = Math, f = (x) => x.toFixed(1);

// The shed from above, with the door on the left.
const places = [["the boiler", [1.35, -2.4]], ["the engine", [2.2, 0.3]], ["the dynamos", [-3.6, 0.6]], ["the switchboard", [board.s, -2.5]], ["the ladder to the roof", [lookout.s[1] - 0.4, -1.6]], ["the tags of the crew", [-6.2, 2.6]], ["the oil can", [5.9, 2.3]]];
function plan() {
  const K = 25, x = (s) => 14 + K * (s + house.long), y = (l) => 100 - K * l, box = (kind, [s0, s1], [l0, l1]) => `<rect class="${kind}" x="${f(x(s0))}" y="${f(y(l1))}" width="${f(K * (s1 - s0))}" height="${f(K * (l1 - l0))}"/>`;
  const out = [box("wall", [-7, 7], [-3.5, 3.5]), box("brick", boiler.s, boiler.l), box("thing", [engine.crank - 0.3, 3.9], [engine.l - 0.3, engine.l + 0.3])];
  for (const l of engine.wheels) out.push(box("thing", [engine.crank - engine.r, engine.crank + engine.r], [l - 0.14, l + 0.14]), box("fine", [-2.55, engine.crank], [l - 0.12, l + 0.12]));
  for (const d of dynamos) { const a = [d.l + d.way * 0.4, d.l + d.way * 0.95].sort((p, q) => p - q); out.push(box("thing", [d.s - 0.36, d.s + 0.36], a), `<text x="${f(x(d.s))}" y="${f(y((a[0] + a[1]) / 2) + 4)}">${d.n}</text>`); }
  out.push(box("thing", [board.s - board.half, board.s + board.half], [-3.43, -3.3]));
  places.forEach(([, [s, l]], i) => out.push(`<circle class="dot" cx="${f(x(s))}" cy="${f(y(l))}" r="9"/><text class="number" x="${f(x(s))}" y="${f(y(l) + 4)}">${i + 1}</text>`));
  return `<figure class="mill"><svg viewBox="0 0 378 202" role="img" aria-label="Plan of the shed. The door is on the left, the switchboard below, the boiler at the lower right and the engine above it.">${out.join("")}</svg><figcaption>The shed from above, with the door on Jackson Street at the left: ${places.map(([name], i) => `${i + 1} ${name}`).join(", ")}.</figcaption></figure>`;
}
const cap = (text) => text[0].toUpperCase() + text.slice(1);
const how = { hold: "hold", slide: "pull, or click", read: "look", carry: "take", put: "bring" };
const row = (q) => [q.name, how[q.kind] ?? "click", q.does], list = (title, some) => `<h4>${title}</h4>${table(["Name", "Your hand", "What it does"], some.map(row), "controls")}`;
const everything = [...Object.entries(trades).map(([id, { name }]) => list(cap(name), things.filter((q) => q.trade === id && !(q.n > 1)))), list("For everybody", things.filter((q) => !q.trade && !q.roof && !(q.n > 1))), list("On the roof", things.filter((q) => q.roof))];
const pages = () => bind([
  ["title", "Title", `<div class="titlepage"><p class="over">How to run</p><h3>THE STATION</h3><p>of the Seattle Electric Lighting Company, Jackson Street, 1886</p><!--contents--></div>`],
  ["quick", "The lights of the neighborhood", `<p>The crew has the station at work when you come in. To put the neighborhood into the dark, and light it again:</p>${steps([
    "Go to the switchboard, on the wall to your right. The three small switches at the bottom are the wires to the stores, to the hotels and to the street lamps. Click one, and it opens or shuts.",
    "Climb the ladder to the platform on the roof, and look out over Jackson and Commercial Street.",
    "There the three pulls on the rail work the same wires, and the speaking tube calls down for all lights at once, off and on.",
  ])}<p>When the current stays away, people wait a little. Then they light their oil lamps again.</p>${plan()}`],
  ["hands", "Your hands", `<p>There is no panel. Look at a thing, and a word beside the cursor tells what it is. Then click it, or hold it, or pull it up and down. ${kbd("Space")} does the same as a click. If a thing is too far off, a click takes you there.</p>
    <p>Coal, wood, matches, the slice bar and the oil can go along in your hand, until you use them or put them back. Whatever you touch is your business from then on, and the hand who had it steps back. The tags by the door call all three to work again.</p>
    <p>The guide shows one thing after another with a gold line round it. ${kbd("G")} sends it away and calls it back, ${kbd("T")} takes you to what it means, and ${kbd("N")} begins with a cold boiler.</p>`],
  ["start", "From cold", steps([
    "Look at the glass: the water has to stand over the tubes. Open the damper, by its ring.",
    "Lay an armful of split wood on the grate, and light it with a match. Throw coal on it, a few shovels, until the grate is covered. Shut the fire door.",
    "At 30 pounds open the red valve on top of the boiler. Keep the water near the middle of the glass with the injector.",
    "Take the oil can from the bench, and fill the cups of the engine.",
    "At 60 pounds open the cylinder cocks. If the crank stands on its dead centre, take hold of the fly wheel and turn it.",
    `Crack the stop valve, one notch. Let her turn slowly until the cocks blow dry. Shut them, and open the valve all the way. The governor in the wheel holds ${engine.rpm} turns.`,
    `At the switchboard pull up regulator No. 1, until the indicator shows ${VOLTS} volts. Close main switch No. 1.`,
    "Close the wires one after another. After each the volts sink, and you bring them back.",
    "Before the last wires bring No. 2 to the same volts, and close its switch. Then turn it up a little and No. 1 down, until both carry alike.",
  ])],
  ["volts", "Why 110 volts", `<p>A lamp of 1886 has a thread of carbonized bamboo. It is good for sixteen candles at ${VOLTS} volts, for some six hundred hours.</p>${table(["Volts", "Light", "What you see"], [["80", "about a seventh", "a red thread"], ["99", "about half", "yellow and dull"], ["110", "sixteen candles", "what they call white"], ["121", "nearly twice as much", "brilliant, and dead in a few evenings"]])}<p>So one hand stays at the regulators. The red lamp on the board tells that there is too much, the blue one that there is too little. Whenever a wire goes on or off, the volts jump.</p>
    <h4>Two machines on one pair of bars</h4><p>The one that comes has to have the same volts as those that are there. If it has less, current runs into it backward, and it turns as a motor. If it has far more, it takes the whole load at one blow. The piece of lead in the safety catch melts before the copper does.</p>`],
  ["trouble", "If something goes wrong", table(["What you see", "Why", "What to do"], [
    ["The lamps sink and turn red", "Too few volts, or the engine slows down.", `Turn the regulators up. If she runs under ${round(engine.rpm * 0.95)} turns, she wants steam.`],
    ["The lamps are too bright", "A wire went off, and the regulator still stands high.", "Turn it back at once."],
    ["The engine knocks", "Water in the cylinder.", `Open the cocks, quickly.`],
    ["Blue fire at the brushes", "The load has changed, and they stand in the wrong place.", `Move the rocker. If the copper is black, hold sandpaper to it.`],
    ["The bars are dead, and the machine turns", "The lead has melted.", "The boy has put in a new one. Bring the volts right, and close the switch."],
    ["The injector stops", "Less than 25 pounds of steam.", "Fire first."],
    ["No light in some windows", "Their lamps have burnt out.", `Send the boy round with new ones, from the shelf by the door.`],
  ], "trouble")],
  ["all1", "Everything you can take hold of", everything.slice(0, 2).join("")],
  ["all2", "Everything, second page", everything.slice(2).join("")],
  ["known", "What is known", `<p class="modern">This page is written today.</p>
    <p>The company was formed on 19 October 1885. J. W. Frink was its superintendent, S. Z. Mitchell and F. H. Sparling its electricians. The order for the machines went to New York on 27 November, and on 7 February 1886 the foundations “for the boiler and engine” were begun. On 22 March eleven lamps of sixteen candles burned in the room and one of thirty over the street. In April a man was charged with having destroyed the dynamo, and Mitchell hoped to mend it until a new one came. The council had the streets lit from 1 September 1886. All this is in Clarence Bagley’s ${link("https://archive.org/details/historyofseattle01bagl", "History of Seattle")}. The station is remembered as having ${link("https://content.lib.washington.edu/ww-spwsweb/essay.html", "two steam dynamos and a capacity of 600 lamps")}.</p>`],
  ["guessed", "What is guessed", `<p>Who made the engine and the boiler, how strong they were, and what they burned, nobody has told that we could find. Ours is a high-speed engine by Armington and Sims, ${round(engine.bore / inch * 10) / 10} by ${round(engine.stroke / inch)} inches, because Edison’s company ${link("https://archive.org/details/EdisonCoCCA20310", "sold it with its dynamos")}. At 275 turns and 80 pounds it gave 48 horsepower. One engine for all follows from the words “the boiler and engine”.</p>
    <p>The dynamos are drawn after Edison’s upright pattern of 1885. There were sizes for 250 and for 300 lamps. The shed, ${round((2 * house.half) / foot)} by ${round((2 * house.long) / foot)} feet, the board and the wires are ours. So is it that the street lamps hang on the same bars. A letter of December 1885 speaks of a machine of its own for them.</p>
    <h4>Made easier</h4><p>Steam comes in three or four minutes and not in an hour or two, new lamps are there in a quarter of a minute, and lamps that get too many volts burn out in minutes and not in evenings. ${RATED} amperes are our figure for the plate.</p>`],
]);
export const lightBook = { key: "lightworks", cloth: "#5a2a16", title: "How to run the station", pages };

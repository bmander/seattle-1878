import { bind, kbd, link, steps, table } from "../machinery/manual.js";
import { things, trades } from "./firstControls.js";
import { RATIO, barrel, boiler, carriage, deck, engine, foot, house, inch, pile, saw, slabs, table as rolls } from "./firstPlan.js";
// The book that hangs in the first mill: how to run it, and what of all this is known. The pages
// are plain strings, as in lightworks/lightBook.js. docs/first-mill.md has the same with every source.
const { round } = Math, f = (x) => x.toFixed(1);
const BAGLEY = "https://archive.org/details/historyofseattle01bagl", STORY = "https://www.historylink.org/file/22715";

// The mill from above, with the door toward the town on the left.
const places = [["the boiler", [-4.2, -3.25]], ["the slabs for the fire", [-8.75, -3.2]], ["the engine", [-2.3, -1.15]], ["the saw", [saw.s, 0]], ["the carriage", [4, 1.35]], ["the logs", [4.5, 3.1]], ["the lumber", [-6, 3.25]], ["the oil can", [0.45, -3.55]], ["the tags of the crew", [-9.1, 2.2]]];
function plan() {
  const K = 18.5, x = (s) => 12 + K * (s + house.long), y = (l) => 86 - K * l, box = (kind, [s0, s1], [l0, l1]) => `<rect class="${kind}" x="${f(x(s0))}" y="${f(y(l1))}" width="${f(K * (s1 - s0))}" height="${f(K * (l1 - l0))}"/>`;
  const { wheel } = engine, out = [
    box("wall", [-house.long, house.long], [-house.half, house.half]), box("brick", boiler.s, boiler.l), box("fine", slabs.s, slabs.l), box("thing", [-3.4, -0.7], [-1.4, -0.85]), box("thing", [engine.crank - wheel.r, engine.crank + wheel.r], [wheel.l - 0.12, wheel.l + 0.12]),
    box("fine", [engine.crank, saw.s], [wheel.l - 0.1, wheel.l + 0.1]), box("thing", [saw.s - saw.r, saw.s + saw.r], [saw.l - 0.04, saw.l + 0.04]), box("fine", carriage.run, carriage.track), box("thing", [carriage.home - carriage.half, carriage.home + carriage.half], [0.85, 1.8]),
    box("fine", rolls.s, rolls.l), box("fine", deck.s, deck.l), box("fine", pile.s, pile.l), box("fine", [barrel.at[0] - 0.3, barrel.at[0] + 0.3], [barrel.at[1] - 0.3, barrel.at[1] + 0.3]),
  ];
  places.forEach(([, [s, l]], i) => out.push(`<circle class="dot" cx="${f(x(s))}" cy="${f(y(l))}" r="8.5"/><text class="number" x="${f(x(s))}" y="${f(y(l) + 4)}">${i + 1}</text>`));
  return `<figure class="mill"><svg viewBox="0 0 384 172" role="img" aria-label="Plan of the mill. The door toward the town is on the left and the bay on the right. The boiler is below, the saw in the middle, the logs above.">${out.join("")}</svg><figcaption>The mill from above, with the town at the left and the bay at the right: ${places.map(([name], i) => `${i + 1} ${name}`).join(", ")}.</figcaption></figure>`;
}
const cap = (text) => text[0].toUpperCase() + text.slice(1);
const how = { hold: "hold", slide: "pull, or click", read: "look", carry: "take", put: "bring" };
const list = (title, some) => `<h4>${title}</h4>${table(["Name", "Your hand", "What it does"], some.map((q) => [q.name, how[q.kind] ?? "click", q.does]), "controls")}`;
const everything = [...Object.entries(trades).map(([id, { name }]) => list(cap(name), things.filter((q) => q.trade === id))), list("For everybody", things.filter((q) => !q.trade))];
const pages = () => bind([
  ["title", "Title", `<div class="titlepage"><p class="over">How to run</p><h3>THE STEAM MILL</h3><p>of Henry Yesler, at the foot of Mill Street, 1853</p><!--contents--></div>`],
  ["quick", "Saw a board", `<p>The crew has the mill at work when you come in. To take the saw over:</p>${steps([
    "Stand at the lever beside the saw. Push it forward, and the carriage takes the log to the saw.",
    "Listen. If she slows down in the wood, ease the lever.",
    "When the board is off, pull the lever all the way back, and the carriage runs home.",
    "The two at the screws push the log out for the next board. Take the screws yourself, and that is your work too.",
  ])}${plan()}`],
  ["hands", "Your hands", `<p>There is no panel. Look at a thing, and a word beside the cursor tells what it is. Then click it, or hold it, or pull it up and down. ${kbd("Space")} does the same as a click. If a thing is too far off, a click takes you there.</p>
    <p>Wood, slabs, matches and the oil can go along in your hand, until you use them or put them back. Whatever you touch is your business from then on, and the hand who had it steps back. The tags by the door call all of them to work again.</p>
    <p>The guide shows one thing after another with a gold line round it. ${kbd("G")} sends it away and calls it back, ${kbd("T")} takes you to what it means, and ${kbd("N")} begins with a cold boiler.</p>`],
  ["start", "From cold", steps([
    "Try the gauge cocks: two of the three should give water. Open the damper.",
    "Lay an armful of split wood on the grate, and light it with a match. Then slabs on it, until the grate is covered. Shut the fire door.",
    "Keep the grate covered for an hour and a quarter. If you move the clock on, or read this book, the fireman does it for you.",
    "Take the oil can from the bench, and fill the cups.",
    "There is no gauge for the steam. Feel it at the lever of the safety valve. At fifty pounds open the cylinder cocks. If the crank stands on its dead centre, take hold of the fly wheel and turn it.",
    `Crack the throttle. Let her turn slowly until the cocks blow dry. Shut them, and open the throttle all the way. The two balls hold her at ${engine.rpm} turns, and the saw at ${round((engine.rpm * RATIO) / 10) * 10}.`,
    "Open the cock of the feed pump. She has to run, or no water comes.",
    "Roll a log on to the carriage, and drive in the dogs. Turn the screws once for the slab.",
    "Push the lever forward.",
  ])],
  ["trouble", "If something goes wrong", table(["What you see", "Why", "What to do"], [
    ["The saw slows down and groans", "The log comes too fast for her.", "Ease the lever."],
    ["The engine slows down", "The steam is low.", "Look at the fire. It wants slabs, and the damper open."],
    ["The engine knocks", "Water in the cylinder.", "Open the cocks, quickly."],
    ["Steam from all three gauge cocks", "The water is under them.", "If she runs, open the pump. If she stands, shut the damper."],
    ["The safety valve blows", "More steam than she uses.", "Shut the damper for a while."],
    ["The screws do not turn", "The log is at the saw, or loose.", "Run the carriage home, and drive in the dogs."],
  ], "trouble")],
  ["all1", "Everything you can take hold of", everything.slice(0, 2).join("")],
  ["all2", "Everything, second page", everything.slice(2).join("")],
  ["known", "What is known", `<p class="modern">This page is written today.</p>
    <p>“The engine and machinery of the old mill were made by Hart &amp; Brown of Massillon, Ohio, in 1852; the boiler in Pittsburgh, Pa., the same year, and the equipment came to Seattle by way of New York and San Francisco.” So says Clarence Bagley’s ${link(BAGLEY, "History of Seattle")}, page 230. It was an engine of twelve horsepower, and it turned one circular saw of 48 inches (${link(STORY, "HistoryLink")}).</p>
    <p>No wharf could take such weights. Yesler told that “we had to throw it all into the water &amp; let it float ashore. The boiler was floated in this way, but the engine was placed on a raft.” The saw ran by the end of March 1853, before there was a roof over it.</p>
    <p>The logs came in from the bay and the carriage ran toward the town. George Frye was the head sawyer. T. D. Hinckley was the first engineer. Arthur Denny and Dexter Horton turned the screws, and Native people worked in nearly every place of the mill. There was no whistle: an old saw hung at the cookhouse, and was struck. When the new mill was ready in 1869 the old engine went to Yesler’s grist mill, until 1875. Then its boiler, still sound, went on to the mill of Stetson and Post.</p>`],
  ["guessed", "What is guessed", `<p>No drawing, photograph or list of the machinery was found, and no catalogue of Hart &amp; Brown. Its bore and stroke, its form and its speed are ours. We chose what small American shops sold for a sawmill about 1850: one cylinder that lies, ${round(engine.bore / inch)} by ${round(engine.stroke / inch)} inches, a slide valve, a governor with two balls, and a heavy fly wheel whose belt turns the saw. The boiler with two flues in brick, ${round((2 * boiler.r) / inch)} inches wide and 14 feet long, was the common kind from Pittsburgh.</p>
    <p>A book of 1870, ${link("https://archive.org/details/cu31924017529748", "Craik’s Practical American Millwright")}, gives a saw of 48 inches fifteen horsepower, and 4,000 feet of lumber in twelve hours. Yesler’s mill is said to have sawn 10,000 feet a day and more, in two shifts. So its “twelve horsepower” may have been the size in the maker’s list, and it was driven harder. Ours gives about thirteen in the wood.</p>
    <p>The place of each machine, the floor and the shed are ours too. The survey of 1854 gives the shed ${round((2 * house.half) / foot)} by ${round((2 * house.long) / foot)} feet.</p>
    <h4>Made easier</h4><p>Logs and boards are handled quicker than men could, so this mill saws more in a day than Yesler’s did. The crew is not drawn.</p><p>Steam takes its time. From cold water to fifty pounds is an hour and a quarter, worked out from a ton of water, the iron, the brick and the fire. Nobody wrote down how long it took at Yesler’s.</p>`],
]);
export const firstBook = { key: "firstmill", cloth: "#4a3320", title: "How to run the first mill", pages };

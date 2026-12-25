import { bind, kbd, link, steps, table } from "../machinery/manual.js";
import { controls, plain } from "./exchangeControls.js";
import { board, dropAt, generator, hook, jackAt, LINES, night, pairAt, PAIRS, spareAt } from "./exchangePlan.js";
import { GRACE, TRAFFIC } from "./exchangeWorks.js";
import { COUNT, subscribers } from "./subscribers.js";
// The book of the exchange: how to work the board, the list, and what of all this is known.
// The pages are plain strings, as in power/powerBook.js.
const key = (id, i) => (i === undefined ? kbd(...plain[id].keys) : kbd(plain[id].keys[i]));
const f = (x) => x.toFixed(1);

// The board from the front, to scale, with the things that a hand works.
function front() {
  const K = 330, X = (x) => 180 + K * x, Y = (z) => 12 + K * (board.cornice - z), out = [];
  const box = (kind, x0, x1, z0, z1) => out.push(`<rect class="${kind}" x="${f(X(x0))}" y="${f(Y(z1))}" width="${f(K * (x1 - x0))}" height="${f(K * (z1 - z0))}"/>`);
  const dot = (kind, x, z, r) => out.push(`<circle class="${kind}" cx="${f(X(x))}" cy="${f(Y(z))}" r="${f(K * r)}"/>`);
  const word = (x, z, text, kind = "") => out.push(`<text class="${kind}" x="${f(X(x))}" y="${f(Y(z))}">${text}</text>`);
  box("wood", -board.half, board.half, 0.55, board.top); box("wood", -board.half - 0.02, board.half + 0.02, board.top, board.cornice); box("line", -board.half - 0.02, board.half + 0.02, 0.74, 0.76);
  for (let n = 1; n <= LINES; n++) { const [x, z] = dropAt(n); box("brass", x - 0.018, x + 0.018, z - 0.014, z + 0.014); }
  for (let n = 1; n <= LINES; n++) { const [x, z] = jackAt(n); dot("line", x, z, 0.008); }
  for (let i = 0; i < 20; i++) dot("line", spareAt(i), board.spare, 0.008);
  for (let i = 1; i <= PAIRS; i++) { const x = pairAt(i); box("brass", x - 0.018, x + 0.018, board.off - 0.014, board.off + 0.014); for (const [s, z] of [[-0.012, 0.7], [0.012, 0.66]]) dot("red", x + s, z, 0.008); box("line", x - 0.004, x + 0.004, 0.61, 0.64); }
  box("line", ...generator.x, 0.76, 0.76 + generator.high); dot("line", night.x, night.z, 0.02); box("line", hook.x - 0.02, hook.x + 0.02, hook.z - 0.16, hook.z);
  const tags = [["1", 0.4, 1.42], ["2", -0.425, 1.0], ["3", -0.425, 0.85], ["4", -0.425, 0.795], ["5", -0.425, 0.665], ["6", 0.4, 0.93], ["7", 0.4, 1.25], ["8", hook.x, 1.36]];
  word(0, 1.655, "SUNSET TELEPHONE COMPANY");
  for (const [t, x, z] of tags) out.push(`<text class="tag" x="${f(X(x))}" y="${f(Y(z))}">${t}</text>`);
  return `<svg class="cab" style="width:62%;margin:0 auto;display:block" viewBox="0 0 360 ${f(Y(0.55) + 8)}" role="img" aria-label="The switchboard from the front">${out.join("")}</svg>`;
}
// The way of the current through one pair, after Fig. 115 of Poole.
const circuit = `<svg class="cab" viewBox="0 0 360 150" role="img" aria-label="The wires of one pair of cords">
  <path class="line" d="M20 30H92M340 30H268"/><circle class="brass" cx="100" cy="30" r="8"/><circle class="brass" cx="260" cy="30" r="8"/>
  <path class="line" d="M100 38V80H150M260 38V80H210M150 80H210M180 80V104"/>
  <rect class="brass" x="118" y="73" width="22" height="14"/><rect class="brass" x="220" y="73" width="22" height="14"/><rect class="wood" x="162" y="104" width="36" height="18"/><rect class="wood" x="166" y="70" width="28" height="20"/>
  <text x="48" y="52">caller</text><text x="312" y="52">called</text><text x="100" y="15">rear plug</text><text x="258" y="15">front plug</text><text x="129" y="102">key</text><text x="231" y="102">key</text><text x="180" y="62">cam lever</text><text x="180" y="140">you, or the ring-off drop</text></svg>`;

const names = (list) => table(["No.", "Subscriber"], list.map((s) => [String(s.n), s.name]), "stops");
const third = Math.ceil(COUNT / 3);
const pages = () => bind([
  ["title", "Title", `<div class="titlepage"><p class="over">How to work</p><h3>THE SWITCHBOARD</h3><p>of the telephone exchange at Second and Cherry</p><!--contents--></div>`],
  ["call", "One call, from the crank to the last plug", `${steps([
    `A subscriber turns the crank. On the board the shutter of the line falls, and shows its number.`,
    `<strong>Answer.</strong> Rear plug of a free pair into the jack with that number, cam lever down. ${key("answer")} does both.`,
    `<strong>Speak.</strong> ${key("speak")} says “Number, please?”, and the caller tells who is wanted.`,
    `<strong>Find the line.</strong> The list has the numbers, ${key("list")}. A plug in the jack means that the line is engaged. Say so, ${key("engaged")}.`,
    `<strong>Plug.</strong> Front plug into that jack. Click on it, or press ${key("number")}, type the number, and ${kbd("Enter")}.`,
    `<strong>Ring.</strong> Hold ${key("ringB")} for a second. Then give them time to rise from the chair. If nobody comes in a quarter of a minute, tell the caller, ${key("away")}.`,
    `<strong>Leave them alone.</strong> As soon as they talk, raise the cam lever, ${key("listen")}. A telephone that listens takes away much of their voice.`,
    `When they have done, one of them turns his crank, and the <strong>ring-off drop</strong> of the pair falls. Pull both plugs, ${key("pull")}.`,
    `Raise the shutters, ${key("raise")}.`,
  ])}<p>Many forget to ring off. If a pair stays quiet, lower the cam and ask, ${key("listen")} ${key("speak")}. “All through?”</p>`],
  ["board", "What is where", `${front()}<p>1 the drops of the hundred lines, ten to a row. 2 their jacks, twenty to a row. 3 a row for a second table, which this office does not have. 4 the ring-off drops. 5 on the shelf ten pairs of plugs, the cam levers and the keys. 6 the generator. 7 the switch of the night bell. 8 the hand telephone.</p><h4>One pair of cords</h4>${circuit}<p>A plug in a jack cuts off the drop of that line. So the shutter of a line in use cannot fall.</p>`],
  ["many", "Many calls at once", `
    <p>There are ten pairs. ${key("pair")} goes from one to the next, and the figures ${kbd("1")} to ${kbd("9")} and ${kbd("0")} choose one at once. A pair is best kept for one call until it is over.</p>
    <p>While a bell rings for one, answer another. Raise the cam of the first, or both will hear you.</p>
    <p>Look for fallen shutters first, then for ring-off drops, and last for pairs that are quiet. Somebody who waits more than half a minute rings again, and is not polite. After three times that caller gives up.</p>
    <p>${key("traffic")} sets how often somebody rings, from ${TRAFFIC[0]} to ${TRAFFIC.at(-1)} times in a minute. With eight you need both hands.</p>
    <p>${key("crew")} gives the board to the operator. She does everything with the same plugs and drops as you, and you may watch.</p>
    <h4>With the mouse</h4><p>Click on a jack, and the next plug of your pair goes in: first the rear one, then the front one. Click on any plug to take it into your hand, and then on a jack. A click on a plug that sits in a jack draws it out. Hold the ringing keys. Click on a shutter to raise it.</p>`],
  ["list1", "The list of subscribers", `<p class="small">The first list, March 1883, in its own order. The numbers are ours.</p>${names(subscribers.slice(0, third))}`],
  ["list2", "The list, second page", names(subscribers.slice(third, 2 * third))],
  ["list3", "The list, third page", `${names(subscribers.slice(2 * third))}<p class="small">Lines ${COUNT + 1} to ${LINES} are not let. From ${subscribers.find((s) => s.home).n} on these are residences.</p>`],
  ["hands", "Everything you can take hold of", `${table(["Name", "Key", "What it does"], controls.map((c) => [c.name, kbd(...c.keys), c.does]), "controls")}`],
  ["trouble", "If something goes wrong", table(["What you see", "Why", "What to do"], [
    ["Nobody hears you", "The cam lever of the pair is upright.", `Lower it, ${key("listen")}.`],
    ["The jack is taken", "The line is engaged, or a plug was forgotten there.", `Tell the caller, ${key("engaged")}. Then look at the pair that holds it.`],
    ["Nobody comes to the telephone", "You rang too short, or nobody is there.", `Hold ${key("ringB")} for a second, wait ${GRACE} seconds, and then ${key("away")}.`],
    ["A voice you did not want", "The plug is in the wrong jack.", "Put it into the right one, and ring again."],
    ["It rattles in your ear", "They ring off while you listen in.", `Pull the plugs, ${key("pull")}.`],
    ["“You sound far off”", "Your telephone is still in the line.", `Raise the cam lever, ${key("listen")}.`],
    ["Somebody was cut off", "You pulled a plug while they talked.", "They ring again. Answer them first."],
    ["A shutter is down, and nobody is there", "It was not raised after the call, or the caller gave up.", `${key("raise")}`],
  ], "trouble")],
  ["known", "What is known, and what is guessed", `<p class="modern">This page is written today.</p>
    <h4>The place</h4><p>Polk’s ${link("https://archive.org/details/cihm_15967", "Puget Sound Directory of 1887")} has the Sunset Telephone Company, Harry Morton manager, at the southwest corner of Second and Cherry, and the Western Union Telegraph Company at the same corner. The fire insurance map of August 1884 letters the corner room of that wooden house “W.U. Tel. Off.” HistoryLink puts the exchange on the ${link("https://www.historylink.org/File/875", "southeast corner")}, where both maps of the 1880s show only a dwelling. We follow the directory. In April 1888 a barber was in the room, and where the board went we do not know. The corner burned on June 6, 1889.</p>
    <h4>The exchange</h4><p>It opened on March 7, 1883 with ninety subscribers, says HistoryLink, and prints ${COUNT} names. The directory of 1887 counts a hundred and forty, an operator by day, Miss Alma B. Estabrook, one by night, H. Seymour Wilcoxen, and a repairer, William Armstrong. The first operator is remembered as Miss Harriett Hanson.</p>`],
  ["guessed", "What is guessed", `<h4>Guessed</h4><p>The room: its walls, its lamps, where the board stood, and every piece of furniture. The kind of board. Ours is the “Standard” one of the Western Electric Company as Poole describes and draws it, which Brooklyn had from 1882. The size of its parts is ours too. A second board must have come when the lines were more than a hundred. We do not show it. The numbers of the lines are ours.</p>
    <p>All talk on the wires is made up. None of it is known of the people on the list, nor is it known whom they called, except that three saloons and the brewery were wanted most.</p>
    <h4>Made easier</h4><p>The town was quieter than this. Ninety lines may have made a hundred calls in a day, and here that many come within the hour. Lamps burn stronger, so that one can read the numbers. And one hand here does what took two.</p>
    <p>The printed rules lie on the small table, ${key("handbook")}. The books they come from stand on the shelf by the wall, ${key("shelf")}, as they were scanned.</p>`],
]);
const half = Math.ceil(COUNT / 2);
export const listBook = { key: "exchangeList", cloth: "#3a3a2c", title: "The subscribers", pages: () => bind([["one", "Nos. 1 to " + half, names(subscribers.slice(0, half))], ["two", `Nos. ${half + 1} to ${COUNT}`, names(subscribers.slice(half))]]) };
export const exchangeBook = { key: "exchange", cloth: "#4b1d14", title: "How to work the switchboard", pages };

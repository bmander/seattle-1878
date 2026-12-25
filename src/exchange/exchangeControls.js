import { TRAFFIC } from "./exchangeWorks.js";
import { who } from "./subscribers.js";
import { PAIRS } from "./exchangePlan.js";
import { scans } from "./scans.js";
// What a hand can work at the board. kind as in mill/millControls.js: dial (one of the steps),
// switch (0 or 1), hold (1 as long as it is pressed), press (does its work at once) and read.
export const controls = [
  { id: "pair", name: "Pair of cords", keys: ["→", "←"], kind: "dial", steps: Array.from({ length: PAIRS }, (_, i) => i + 1), unit: (v) => String(v), does: "Which of the ten pairs you have in hand. The figures 1 to 9 and 0 choose one at once." },
  { id: "traffic", name: "Calls in a minute", keys: [".", ","], kind: "dial", steps: TRAFFIC.map((_, i) => i), unit: (v) => `about ${TRAFFIC[v]}`, does: "How often somebody rings. The town of 1883 was quieter than all of these." },
  { id: "asks", name: "They ask by", keys: ["]", "["], kind: "dial", steps: [0, 1, 2], unit: (v) => ["name", "name or number", "number"][v], does: "Whether people give a name, as they liked to, or the number that the company wanted from them." },
  { id: "answer", name: "Answer", keys: ["Q"], kind: "press", does: "Takes the next free pair, puts its rear plug in the line that has waited longest, and lowers the cam." },
  { id: "speak", name: "Speak", keys: ["Space"], kind: "press", does: "Says what belongs there: “Number, please?” to a new caller, “All through?” to a pair that has gone quiet. The cam has to be down." },
  { id: "number", name: "Plug by number", keys: ["J"], kind: "press", does: "Type the number of a line and press Enter. The front plug of the pair goes into that jack." },
  { id: "ringB", name: "Ring", keys: ["R"], kind: "hold", does: "The front key of the pair, and a hand on the crank. The bell of the called line rings while you hold it." },
  { id: "listen", name: "Cam lever", keys: ["V"], kind: "switch", does: "Down, you hear the pair and they hear you. Upright, they are alone, and the ring-off drop is in the line." },
  { id: "engaged", name: "“They are engaged”", keys: ["B"], kind: "press", does: "For a caller whose party has a plug in the jack already." },
  { id: "away", name: "“No answer”", keys: ["N"], kind: "press", does: "For a caller whose party has not come to the telephone." },
  { id: "pull", name: "Pull the plugs", keys: ["X"], kind: "press", does: "Takes both plugs of the pair out of their jacks. The weights draw the cords home." },
  { id: "raise", name: "Raise the drops", keys: ["Z"], kind: "press", does: "Lifts the fallen shutters of lines that have been answered, and the ring-off drops." },
  { id: "ringA", name: "Ring back", keys: ["T"], kind: "hold", does: "The rear key of the pair. It rings the one who called." },
  { id: "night", name: "Night bell", keys: ["M"], kind: "switch", does: "On, a bell rings as long as a shutter is down. For the night operator, who may lie down." },
  { id: "crew", name: "Operator", keys: ["Y"], kind: "switch", does: "Pressed, the operator works the board and you look over her shoulder. Released, the board is yours." },
  { id: "list", name: "List of subscribers", keys: ["L"], kind: "press", does: "Who has a telephone, and the number of the line." },
  { id: "handbook", name: "Printed rules", keys: ["K"], kind: "press", does: "What books and companies of the time printed about the work at a switchboard." },
  { id: "shelf", name: "Bookshelf", keys: ["O"], kind: "press", does: "The shelf on the wall, with four books of the time. They are the scans of the real ones, and you can leaf through all of them." },
  { id: "manual", name: "How to work it", keys: ["U"], kind: "press", head: true, does: "The whole way of a call, step by step." },
  { id: "leave", name: "Step away", keys: ["E"], kind: "press", head: true, does: "Get up from the chair." },
];
export const plain = Object.fromEntries(controls.map((c) => [c.id, c]));

// A thing on the board has its kind and its number in its name: jack14, drop14, plug3a, cam3,
// key3b, off3. For the hands each is a control of its own.
export function named(name) {
  const m = /^(jack|drop|plug|cam|key|off)(\d+)([ab]?)$/.exec(name);
  return m ? { what: m[1], n: +m[2], end: m[3] } : { what: name, n: 0, end: "" };
}
const things = new Map();
const line = (n) => `${n}. ${who(n)?.name ?? "Not let"}`;
export function thing(name) {
  if (things.has(name)) return things.get(name);
  const book = scans.find((b) => "scan-" + b.id === name);
  const { what, n, end } = named(name), make = {
    jack: () => [line(n), "press", "The jack of this line. With a plug in your hand, a click puts it in. Without one, the next plug of your pair goes in. A click on a plug that sits here draws it out."],
    drop: () => [line(n), "press", "The drop of this line. It falls when the subscriber turns the crank. A click raises it."],
    plug: () => [`Plug ${n}, ${end === "a" ? "rear" : "front"}`, "press", end === "a" ? "The answering plug. It goes to the one who called." : "The calling plug. It goes to the one who is wanted."],
    cam: () => [`Cam lever ${n}`, "press", plain.listen.does],
    key: () => [`Ringing key ${n}, ${end === "a" ? "rear" : "front"}`, "hold", end === "a" ? plain.ringA.does : plain.ringB.does],
    off: () => [`Ring-off drop ${n}`, "press", "It falls when the two on this pair have done and one of them turns his crank. A click raises it."],
    crank: () => ["Generator", "hold", "The crank of the magneto. Without a key pressed it sends its current nowhere."],
    transmitter: () => ["Transmitter", "press", "A Blake transmitter on two copper ropes. " + plain.speak.does, plain.speak.keys],
    receiver: () => ["Hand telephone", "read", "The operator's receiver. It hangs on its hook while no cam is down.", []],
    bell: () => ["Night bell", "press", plain.night.does, plain.night.keys],
    list: () => [plain.list.name, "press", plain.list.does, plain.list.keys],
    books: () => [plain.handbook.name, "press", plain.handbook.does, plain.handbook.keys],
    ledger: () => [plain.manual.name, "press", plain.manual.does, plain.manual.keys],
  }[what];
  const [title, kind, does, keys = []] = (book && [book.title, "press", `${book.by}. ${book.year}. ${book.n - book.blank.length} pages, as they were scanned.`]) ?? make?.() ?? [what, "read", ""];
  const c = { id: name, name: title, kind, does, keys };
  things.set(name, c);
  return c;
}

import { GRACE } from "./exchangeWorks.js";
import { answers, cap, who } from "./subscribers.js";
// What is said over the lines, and what the visitor is told. All talk is made up, and none of it
// is known of the people on the list. "Number, please?" and "All through?" are the words that the
// New England company asked of its operators, as was told in Minneapolis in 1889.
const q = (text) => `“${text}”`;
const at = (n, text) => `Line ${n}: ${q(text)}`;
export const mine = {
  number: "Number, please?", again: "What number did you say, please?", engaged: "They are engaged. I will be glad to try again later.",
  away: "They do not answer, I am sorry.", ringing: "I am ringing them.", through: "All through?",
};
// How somebody asks for a line. k is a number of the call.
export function wants(call) {
  const { say } = who(call.to), { k } = call;
  if (call.number) return [`Number ${call.to}, please.`, `${call.to}, please, Central.`, `Give me ${call.to}.`][k % 3];
  return [`Give me ${say}, please.`, `${cap(say)}, please.`, `I want to speak with ${say}.`, `Central, get me ${say}.`, `Would you connect me with ${say}?`][k % 5];
}
const spoken = {
  later: ["Then I will ring again.", "Engaged? They always are.", "Well, I can wait."], thanks: ["Thank you. I will try after supper.", "Then I shall have to walk.", "Never mind, Central."],
  no: ["No, Central, we are still talking!", "Not yet, please."], hello: ["Hello? Hello, Central?", "Are you there, Central?", "Hello! Is anybody there?"],
  ears: ["Do not ring in our ears!", "Central! We are talking!"], listening: ["I can hardly hear you. Is Central on the line?", "You sound far off. Somebody is listening."],
};
// What one overhears, a line for each of the two in turn, by the trade of the one who was called.
const talk = {
  home: [["Is supper kept for me?", "It is on the stove, and it was at six too.", "I am coming up the hill now.", "Then mind the walk. A plank is out."], ["Did the piano come?", "It came. It is on the porch, and it rains.", "I will send two men.", "Send four."], ["Is that you?", "Of course it is. How odd you sound.", "I only wished to try the thing.", "Well, it works. Now come home."]],
  bar: [["Is my partner with you?", "He says that he is not.", "Tell him that the boat leaves at eight.", "He says that he will be along."], ["Send two cases down to the wharf.", "Of the good or of the other?", "The good. It is for the captain.", "They will be there in ten minutes."], ["Who won it?", "The gray, by a neck.", "Then I owe you five dollars.", "Six. I wrote it down."]],
  hotel: [["Have you a room for tonight?", "One, over the kitchen.", "Is it warm?", "It is over the kitchen, sir."], ["Did a trunk come with the name of Hall?", "Two trunks and a parrot.", "Keep the parrot in the office, please.", "He is in the office. You may hear him."]],
  store: [["Two sacks of flour, and ten pounds of sugar.", "Is that to be charged?", "Charged, and before dark, if you can.", "The boy goes out with it now."], ["Have you any lamp chimneys?", "Number two, or number one?", "I have a broken one in my hand. I cannot tell.", "Then bring it down and we shall see."], ["The stove you sent smokes.", "Is the damper open?", "Which one is the damper?", "I will send somebody up."]],
  drugs: [["Something for a cough, please.", "For a child or for a man?", "For a horse.", "Then you want the livery stable."], ["Is the prescription ready?", "In a quarter of an hour.", "Make it large letters on the label.", "Large letters. Very well."]],
  doctor: [["Can the doctor come out?", "He is at the hospital until four.", "It is my boy’s arm. He fell from the fence.", "Keep it still. He will come to you first."], ["The fever is down this morning.", "Good. Broth, and nothing else.", "He asks for pie.", "Then he is better. Broth."]],
  dentist: [["It aches worse than yesterday.", "Can you come at three?", "Must it come out?", "Come at three, and we shall see."]],
  law: [["Is my deed signed?", "It wants a witness still.", "I will bring my brother.", "Not your brother. Bring anybody else."], ["When does the court sit?", "Monday at ten.", "And if I am late?", "Do not be late."]],
  bank: [["Has the draft from San Francisco come?", "It came with the steamer this morning.", "For the whole sum?", "For the whole, less our charge."]],
  land: [["Is that corner lot still to be had?", "It is, but not at last week’s price.", "What is this week’s?", "That is better said in the office."]],
  dock: [["Is the steamer in?", "She is off the point. Half an hour.", "Has she freight for us?", "Forty barrels, if the list is right."], ["How is the tide?", "Low, and the plank is steep.", "Then I will send the light wagon.", "And a man with strong arms."]],
  mill: [["We are short of two-inch plank.", "How much do you want?", "Six thousand feet, by Thursday.", "By Friday, if the saws hold."], ["The shaft you cast has a flaw in it.", "Where?", "By the collar. One can put a nail in.", "Send it back. We will pour another."]],
  stable: [["A buggy and a quiet horse, please.", "For how long?", "Until it is dark.", "Then you want a horse that knows the way."]],
  paper: [["You have my name wrong again.", "How do you spell it?", "With two of everything.", "It will be right on Thursday."], ["Is there a dispatch about the railroad?", "One, and it says nothing.", "Print it, I shall buy a copy.", "You and everybody."]],
  sheriff: [["Somebody has taken my rowboat.", "Was it tied?", "It was tied to the dock.", "Is the dock still there?"]],
  undertaker: [["May I come by this afternoon?", "At any hour. The door is open.", "Thank you.", "Take your time, please."]],
  theater: [["Are there seats for tonight?", "Plenty in the middle.", "And what is given?", "The same as yesterday, only louder."]],
  office: [["Are the papers ready?", "They want a stamp and a name.", "I have the name.", "Then bring the stamp too."], ["How late are you open?", "Until five.", "It is ten minutes to five.", "Then you had better run."]],
};
export function overheard(call, k) {
  const pool = talk[who(call.to).kind] ?? talk.office, script = pool[call.k % pool.length];
  if (k >= script.length) return "";
  return at(k % 2 ? call.to : call.from, script[k]);
}
// What the crew's line on the page shows for an event of the works, or "".
export function events(type, d) {
  const heard = (n, text) => at(n, text), pick = (list, k = 0) => list[k % list.length];
  if (type === "say") return `You: ${q(mine[d.text])}`;
  if (type === "ask") return heard(d.call.from, `${d.call.cross ? "I was cut off, or forgotten. " : ""}${wants(d.call)}`);
  if (type === "word") return heard(d.call.from, pick(spoken[d.text], d.call.k + d.call.spoke));
  if (type === "through" && d.heard) return heard(d.call.to, answers(d.call.to));
  if (type === "wrong") return `${heard(d.n, `${answers(d.n)} Who wants me?`)} That was not the line that was asked for.`;
  if (type === "talk") return overheard(d.call, d.k);
  if (type === "silence") return "Nobody speaks. They are done, and forgot to ring off.";
  if (type === "rattle") return `Line ${d.n} rings off, and it rattles in your ear. With the cam upright the drop would have fallen.`;
  if (type === "done" && d.heard) return "They say good-bye.";
  if (type === "cut") return d.talk ? `You have cut off line ${d.n}. They will ring again, and say so.` : `You have left line ${d.n} before the call was made. They will ring again.`;
  if (type === "lost") return `Line ${d.n} has given up.`;
  if (type === "again") return `Line ${d.n} rings again.`;
  return "";
}
export const refusals = {
  taken: "A plug sits in that jack. The line is engaged.", nobody: "No plug of this pair is in a jack.", cam: "They cannot hear you. Lower the cam lever of the pair first. (V)",
  order: "Nobody on this pair waits for that word.", free: "That line is free. No plug is in its jack, and its shutter is up.",
  soon: "Give them time. One ring, then a while to walk to the telephone.", home: "Both plugs of the pair rest on the shelf.", up: "The shutter is up.",
  none: "Nobody has rung. All shutters are up.", full: "All ten pairs are in use. Clear one first.", nothing: "There is no such line. The board has a hundred.",
};
// What one should do now, for a visitor who has the board.
export function advice(x) {
  const { pair } = x, { call } = pair, first = x.waiting[0];
  if (call && pair.cam) {
    const to = who(call.to);
    if (call.state === "waiting") return "They have the telephone at the ear. Speak. (Space)";
    if (call.state === "asked") {
      if (pair.b === call.to) return "The right line. Hold the ringing key for a second. (R)";
      if (x.lines[call.to].plug) return `A plug is in jack ${call.to}. Say that they are engaged. (B)`;
      return call.t > 9 ? `${cap(to.say)} ${to.say.endsWith("s") && / and |Doctors/.test(to.say) ? "are" : "is"} number ${call.to}. Put the front plug in that jack.` : `${q(wants(call))} Find the jack. The list tells the numbers. (L)`;
    }
    if (call.state === "ringing") return call.t < GRACE ? "The bell has rung. Give them time to come." : "Nobody comes. Tell the caller. (N)";
    if (call.state === "talk" && call.t > 3) return "They are talking. Raise the cam lever and leave them alone. (V)";
    return "";
  }
  if (call && ["waiting", "asked"].includes(call.state)) return "Somebody is on this pair and cannot hear you. Lower the cam lever. (V)";
  const over = x.pairs.find((p) => p.off && !p.call), alone = x.pairs.find((p) => p.call?.state === "ringing" && p.call.t > GRACE);
  if (alone) return `Nobody comes on pair ${alone.i}. Lower its cam and tell the caller. (${alone.i % 10}, V, N)`;
  if (over) return `Ring-off drop ${over.i} has fallen. They are done. Pull both plugs of pair ${over.i}. (${over.i % 10}, X)`;
  if (first) return `The shutter of line ${first.from} is down. Answer it. (Q)`;
  const done = x.pairs.find((p) => (p.a || p.b) && !p.call && !p.off);
  if (done) return done.a && !done.b || !done.a ? `Nobody is on pair ${done.i}. Pull its plugs. (${done.i % 10}, X)` : done.quiet > 10 ? `Pair ${done.i} has been quiet for a while. Listen in and ask. (${done.i % 10}, V, Space)` : "";
  if (x.pairs.some((p) => p.off) || x.lines.some((l) => l.drop && !l.call)) return "Raise the fallen shutters, or you will not see the next call. (Z)";
  return "";
}
export function readings(x) {
  const [first] = x.waiting, { a, b, call } = x.pair;
  return [
    ["Waiting", x.waiting.length ? `${x.waiting.length}, ${Math.round(x.time - first.born)} s` : "nobody"],
    ["Talking", x.talking],
    [`Pair ${x.ctl.pair}`, a || b ? `${a || "–"} to ${b || "–"}${call ? "" : ", quiet"}` : "home"],
    ["Put through", x.tally.through],
    ["Lost, cut off", `${x.tally.lost}, ${x.tally.cut}`],
  ];
}

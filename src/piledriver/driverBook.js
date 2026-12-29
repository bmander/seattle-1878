import { bind, kbd, steps, table } from "../machinery/manual.js";
import { money } from "../inventory.js";
import { foot, inch } from "../mill/millPlan.js";
import { HOURS, kinds, PACE, rates, wage, wearing } from "./account.js";
import { sources } from "./driverSources.js";
import { controls } from "./driverControls.js";
import { hammer, pile, stakes, stations } from "./driverPlan.js";
import { bears, rule } from "./driverWorks.js";
// The two books aboard the pile driver. One tells how to work it and never changes. The other is
// the account, written anew whenever it is opened.
const levers = (id) => table(["Lever", "Key", "What it does"], controls[id].map((c) => [c.name, c.keys.length ? kbd(...c.keys) : "", c.does]));

const pages = () => bind([
  ["title", "Title page", `<div class="titlepage"><p class="company">The Pile Driver</p><hr><p class="rules">The foreman’s book</p><p>how to take on piles, find the stake,</p><p>keep steam, and drive until the ground holds</p><hr></div>
    <p>The crew is at work when you come aboard. <strong>Take a place, touch a lever, and it is yours.</strong> The man who had it steps back, and his wages stay with you. ${kbd("Y")} gives the place back. ${kbd("X")} takes all three.</p>
    <p>Walk about on the deck with ${kbd("W", "A", "S", "D")}, or double-click a spot on it. The levers come to hand when you are near, and you let go of them when you walk on. ${kbd("1", "2", "3")} take you straight to a place.</p>
    <!--contents-->`],
  ["pile", "To drive a pile", steps([
    `<strong>Take on piles.</strong> Cast off ${kbd("B")} and haul to the boom, off the starboard side. Come to a stop, make fast ${kbd("B")}, and hook a pile ${kbd("L")}. Four hang alongside at the most.`,
    `<strong>Find the stake.</strong> Cast off, and bring the leads over the red flag with ${kbd("←", "→", "↑", "↓")}. She is heavy. Let go early. Then make fast.`,
    `<strong>Pitch it.</strong> Hold the pile line ${kbd("O")} until the pile hangs upright in the leads. It goes down to the ground by itself.`,
    `<strong>Put on the ring</strong> ${kbd("R")}, or the head splits.`,
    `<strong>Drive.</strong> At the engine ${kbd("2")}, draw the dogs ${kbd("G")}. Hold the friction ${kbd("Space")} until the hammer is ten feet over the head, and let go.`,
    `<strong>Stop in time.</strong> When it will do, the pile is paid for. Set the dogs, hoist the hammer into them, cast off, and haul astern out of the leads.`])],
  ["places", "The three places", `<ol class="legend places">${stations.map((s, i) => `<li value="${i + 1}"><span class="n">${i + 1}</span> ${s.name}</li>`).join("")}</ol>
    <p>One boiler gives the steam for everything. One engine turns both the drum of the hammer and the winch heads for the lines. Without steam you haul by hand, and that is slow.</p>
    <h4>Lines and leads</h4>${levers("lines")}`],
  ["scow", "About the deck", `<p>From the stern to the bow:</p>${table(["Look for", "What it is for"], [
    ["The shelter", "A bench out of the rain, coats, oil and tallow. The long saw for split heads hangs outside."],
    ["The coal bin", "Half a ton, enough for a day."],
    ["Two casks", "Fresh water for the boiler. A pipe runs from the open one to the feed pump."],
    ["The grindstone", "For axes and adzes. The butts of the piles are cut square."],
    ["The winch heads", "The two spools on the ends of the drum shaft. The pile line takes three turns round the one to starboard."],
    ["Pike poles", "To steer the logs in the boom. The third pole has a mark at every foot, for the depth."],
    ["The bilge pump", "A bored log. Every scow leaks a little."],
    ["Rings and a maul", "The rings go on the heads of the piles."],
    ["The rungs", "The way up to the head block, for whoever has to grease it. That is not you."]])}`],
  ["fire", "The boiler", `<p>An upright boiler, with its fire below and tubes over it. The valve lifts at ninety pounds.</p>${levers("fire")}
    <ul><li>A little coal often is better than a heap.</li><li>Pump while the hammer rests, because cold water takes steam.</li><li>Never let the water out of the glass. When it falls below the tubes, the soft plug melts and puts out the fire. That costs ${money(rates.plug)}.</li></ul>`],
  ["engine", "The hoisting engine", `${levers("engine")}
    <p>The engine never stops between blows. The friction lever presses the turning drum against its wheel, and the hammer goes up. When you let go, the drum runs free, and the hammer pulls the line down after it.</p>
    <p>Let go well below the head block. If the hammer meets it, the line parts. A new one costs ${money(rates.line)}.</p>`],
  ["test", "When a pile will do", `<p>The hammer weighs ${hammer.pounds.toLocaleString("en-US")} pounds. The owner of the wharf wants every pile to bear ${rule.tons} tons. The rule of Major Sanders tells it from the last blow:</p>
    <p><em>Multiply the weight of the hammer by its fall in inches. Divide by eight times the inches that the pile went down.</em></p>
    ${table(["Fall", "Goes down", "It bears"], [[10, 3], [10, 1.5], [10, 0.75], [12, 0.75], [10, 0.5]].map(([f, i]) => [`${f} ft`, `${{ 0.75: "¾", 0.5: "½", 1.5: "1½" }[i] ?? i} in`, `${Math.round(bears(f * foot, i * inch))} tons`]))}
    <p>Two such blows in a row are wanted, each from ${Math.round(rule.fall / foot)} feet or more, with ${Math.round(rule.deep / foot)} feet of the pile in the ground. Falls of more than fourteen feet broom the head and win little.</p>`],
  ["money", "The money", `<p>You have this job from the owner of the wharf, and you hire the machine and its crew. He pays <strong>${money(rates.price)}</strong> for each pile that will do. Out of it you pay for everything, and the rest is yours at once.</p>
    ${table(["", "Price"], [["A pile, " + Math.round(pile.long / foot) + " feet long", money(rates.pile)], ["A ton of coal", money(rates.coal)], ["Fireman, a day", money(rates.day.fire)], ["Engineer, a day", money(rates.day.engine)], ["Foreman, a day", money(rates.day.lines)], ["Two men on the lines, a day", money(rates.day.hands)], ["Wear of the machine, a day", money(Math.round(wearing))], ["Line, oil and tallow, a day", money(rates.upkeep)]])}
    <p>A day has ${HOURS} hours. The work between two piles goes ${PACE} times as fast here as it did, and so every minute aboard is paid as ${PACE}. A full crew costs ${money(Math.round((wage({ fire: 1, engine: 1, lines: 1 }) * PACE) / HOURS / 60))} a minute. The clock stops when nobody does anything.</p>
    <p>${kbd("P")} opens the account.</p>`],
  ["sources", "What we know, and what we supposed", sources],
]);
export const driverBook = { key: "piles", cloth: "#2f3b33", title: "The pile driver’s book", pages };

const button = (act, text) => `<button type="button" class="act" data-act="${act}">${text}</button>`;
const sum = (cents) => (cents < 0 ? "−" : "") + (cents ? money(Math.abs(cents)) : "—");
export function accountBook({ account, crew, done, over }, act) {
  const { last, open, spent, count, earned, owed } = account;
  const rows = Object.entries(kinds).map(([k, name]) => [name, sum(Math.round(open[k])), sum(last?.costs[k] ?? 0), sum(spent[k])]);
  const all = Object.values(spent).reduce((a, b) => a + b, 0), brought = count * rates.price;
  const pages = () => bind([["account", "Account of the piles", `
    <p>${done} of ${stakes.length} piles are driven. ${owed ? `You owe ${money(owed)}, and the next piles pay it off.` : earned ? `${money(earned)} have gone into your purse.` : "The first money comes with the first pile."}</p>
    ${table(["", "This pile", "The last", "All"], [["Paid by the owner", "—", sum(last ? last.price : 0), sum(brought)], ...rows, ["<strong>Left</strong>", "—", `<strong>${sum(last ? last.left : 0)}</strong>`, `<strong>${sum(brought - all)}</strong>`]])}
    <p>The crew costs ${money(wage(crew))} a day as it stands now. Whoever takes a place saves its wages.</p>
    ${over ? `<p class="acts">${button("again", "Drive them all again")}</p>` : ""}`]]);
  return { key: "piles-account", cloth: "#4a3d2c", title: "Account of the piles", fresh: true, act, pages };
}

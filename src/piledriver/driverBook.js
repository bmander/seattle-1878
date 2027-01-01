import { bind, kbd, steps, table } from "../machinery/manual.js";
import { money } from "../inventory.js";
import { foot, inch } from "../mill/millPlan.js";
import { HOURS, kinds, PACE, rates, wage, wearing } from "./account.js";
import { sources } from "./driverSources.js";
import { things } from "./driverControls.js";
import { hammer, pile, stakes } from "./driverPlan.js";
import { bears, rule } from "./driverWorks.js";
// The two books aboard the pile driver. One tells how to work it and never changes. The other is
// the account, written anew whenever it is opened.
const list = (trade) => table(["Look for", "What it does"], things.filter((q) => q.trade === trade).map((q) => [q.name, q.does]));

const pages = () => bind([
  ["title", "Title page", `<div class="titlepage"><p class="company">The Pile Driver</p><hr><p class="rules">The foreman’s book</p><p>how to raise steam, start the engine,</p><p>take on piles, find the stake,</p><p>and drive until the ground holds</p><hr></div>
    <p>The scow lies at her mooring with a cold boiler. <strong>You work everything with your own hands:</strong> look at a thing, and click it, hold it or pull it. What you carry goes along to where it is wanted.</p>
    <p>Walk with ${kbd("W", "A", "S", "D")}, or double-click a spot on the deck. Click a thing that is too far off, and you walk there. ${kbd("Space")} works what you look at.</p>
    <p>${kbd("G")} turns the guide on and off. It draws a gold line round what comes next, and ${kbd("T")} takes you there. Without it this book has all you need.</p>
    <!--contents-->`],
  ["steam", "To raise steam", steps([
    `<strong>Look at the water glass</strong> on the boiler. In the morning it is nearly empty. Hold the wheel of the feed pump and turn it until the glass is half full.`,
    `<strong>Open the damper</strong> with the ring under the stack.`,
    `<strong>Lay the fire.</strong> Take split wood from the stack along the starboard wall and put it in at the fire door. Then take a match from the tin on the boiler, and light it.`,
    `<strong>Put on coal</strong> while the wood burns, three or four shovelfuls from the bin. Wood alone burns out in a quarter of an hour.`,
    `<strong>Shut the fire door.</strong> Open, it lets cold air in over the fire.`,
    `<strong>Wait for the gauge.</strong> Nothing moves for more than an hour. At twenty-five pounds the engine can be started, and sixty are enough to work with.`]) +
    `<p>From cold water to sixty pounds it takes about two hours. Feed the fire every half hour, or <strong>let the hours go by</strong> once the coal has caught: drag the glass with the hours, at the foot of the page, to the left. Hold ${kbd("Shift")}, and every minute takes a pixel. ${kbd(".")} goes on by an hour. The hands mind the fire meanwhile.</p>`],
  ["start", "To start the engine", steps([
    `<strong>Oil it</strong> while the steam comes up. The can stands on the shelf on the port wall, and there are three brass cups: on the cylinder, on the slide of the crosshead, and over the drum shaft.`,
    `<strong>Open the drain cocks</strong> with the small lever low down beside the cylinder. Overnight the steam in there has turned to water.`,
    `<strong>Open the stop valve</strong>, the hand wheel on the pipe to starboard, once there are twenty-five pounds.`,
    `<strong>Open the throttle a quarter.</strong> She turns over, and spits water at the cocks.`,
    `<strong>Shut the cocks when they blow dry</strong>, and not before. Water does not give way. A piston that runs against it takes the cylinder head off, and a new one costs ${money(rates.head)}.`])],
  ["move", "To move the scow", `<p>Nothing pushes her. <strong>She hangs on four lines</strong>, one from every corner, and each goes out to a cask that rides over an anchor. A line can only pull, and it is you who pulls it. That wants no steam. You can shift her while the boiler gets warm.</p>
    <p>At every corner the line comes in round two posts, the bitts. Red bands are to port and green ones to starboard, and those of the quarters have white in them. The casks have the same colours.</p>
    ${table(["What you do", "What the line does"], [["Click the bitts", "The turns come off, and the line runs out as far as something pulls at it."], ["Click them again", "The turns go on, and the line holds."], ["Take hold of the line and pull", "It comes in by as much as you draw it toward you, and that corner goes toward its cask. Move your hand forward, and take the next stroke. The turns keep what you have won."], ["Only hold on to it", "You haul hand over hand, a little slower."]])}
    ${steps([
    `<strong>Hang up the hammer</strong> in the dogs before you cast off.`,
    `<strong>Let two lines run:</strong> those that lie on the side from which she goes away. Click their bitts.`,
    `<strong>Haul in the other two.</strong> Both bow lines bring her ahead, both quarter lines astern, the two red ones to port, and the two green ones to starboard. Take one and then the other. She weighs ninety tons, and starts slowly.`,
    `<strong>Keep her straight.</strong> A single line turns her. When one end runs ahead, haul at the other.`,
    `<strong>Make fast early.</strong> She stops slowly, too. Put the turns on again until all four lines are fast. Within two yards of the stake she then comes in over it.`])}
    <p>Watch the lines. One that pulls comes up out of the water and stands straight, and one that is slack hangs down in it.</p>`],
  ["pile", "To drive a pile", steps([
    `<strong>Take on piles.</strong> Go to the boom, off the starboard side and inshore. Make fast, and click the nearest pile. The winch hangs it alongside. Two are a good number, and four hang there at the most.`,
    `<strong>Ring the butt.</strong> Take an iron ring from the starboard bow and put it on the thick end of the pile, which hangs beside the bow. If you forget it, take one to the ladder of the leads once the pile stands. Without a ring the head splits.`,
    `<strong>Find the stake.</strong> Cast off, bring the leads over the red flag, and make fast.`,
    `<strong>Pitch it.</strong> Hold the end of the pile line at the starboard winch head until the pile hangs upright in the leads. It goes down to the ground by itself.`,
    `<strong>Drop the hammer on it.</strong> Pull the cord to the dogs, beside the friction lever.`,
    `<strong>Drive.</strong> Hold the friction lever until the hammer is ten feet over the head, and let go. Do it again.`,
    `<strong>Stop in time.</strong> When it will do, the pile is paid for.`])],
  ["next", "On to the next one", steps([
    `<strong>Set the dogs</strong> with the cord.`,
    `<strong>Hang up the hammer.</strong> Hold the friction until it is past the dogs, and let go. They catch it. Do not go on to the block, or the line parts.`,
    `<strong>Cast off</strong>, which lets go of the pile as well.`,
    `<strong>Go astern</strong> until the leads are clear of it: let both bow lines run, and haul in both quarter lines. Then go to the next flag, or to the boom.`]) +
    `<p>The bents stand across the wharf, six piles in each, and the next one always farther out. So all that you have driven lies ahead of you, and the lines stay clear of it. When a bent is full, the carpenters cap it, and the skiff shifts the anchors of the two bow lines.</p>`],
  ["crew", "Who works here", `<p>You are alone aboard, but for two hands who go aloft and hook the piles. On the port wall of the house hangs a board with three tags. <strong>Turn a tag</strong>, and that man comes aboard and does his work without being told.</p>
    ${table(["Tag", "What he does", "A day"], [["Fireman", "Raises steam and keeps it", money(rates.day.fire)], ["Engineer", "Oils and starts the engine, and drives", money(rates.day.engine)], ["Foreman", "Moves the scow, and takes and pitches the piles", money(rates.day.lines)]])}
    <p>Touch what he works, and it is yours again. Then you save his wages.</p>`],
  ["scow", "About the deck", `<p>From the stern to the bow:</p>${table(["Look for", "What it is for"], [
    ["The skiff", "It lies at the stern and takes you ashore."],
    ["The house", "It keeps the rain off the boiler, the engine and the crew. The two books lie on the bench by the stern door. The clock, the board with the tags and the shelf with the oil can are on the port wall."],
    ["The stove", "For the coffee and the dinner of the crew. The thin pipe through the roof is its own."],
    ["The coal bin", "Half a ton, enough for a day. The shovel stands in it."],
    ["The split wood", "Along the starboard wall, across from the fire door."],
    ["Two casks", "Fresh water for the boiler. A pipe runs from the open one to the feed pump."],
    ["The grindstone", "For axes and adzes. The butts of the piles are cut square."],
    ["The winch", "It stands in the open at the mouth of the house, so that the engineer sees the leads. The hammer line goes straight up from its drum."],
    ["The winch heads", "The two spools on the ends of the drum shaft. The pile line takes three turns round the one to starboard."],
    ["The bilge pump", "A bored log. Every scow leaks a little."],
    ["The bitts", "Two posts at every corner. Turns of the line round them hold her."],
    ["Rings and a maul", "At the starboard bow. The rings go on the heads of the piles."],
    ["The ladder", "The back legs of the leads, with boards nailed across. It goes up by five stages to the head block, for whoever has to guide a pile or grease the block. That is not you."]])}`],
  ["fire", "The boiler", `<p>An upright boiler, with its fire below and tubes over it. The valve lifts at ninety pounds.</p>${list("fire")}
    <ul><li>A little coal often is better than a heap.</li><li>With steam up the feed pump goes by itself. Open its valve when the glass is low, and shut it when that is full.</li><li>Pump while the hammer rests, because cold water takes steam.</li><li>Never let the water out of the glass. When it falls below the tubes, the soft plug melts and puts out the fire. That costs ${money(rates.plug)}.</li></ul>`],
  ["engine", "The hoisting engine", `${list("engine")}
    <p>The engine never stops between blows. The friction lever presses the turning drum against its wheel, and the hammer goes up. When you let go, the drum runs free, and the hammer pulls the line down after it.</p>
    <p>Let go well below the head block. If the hammer meets it, the line parts. A new one costs ${money(rates.line)}.</p>`],
  ["lines", "Lines and piles", list("lines")],
  ["test", "When a pile will do", `<p>The hammer weighs ${hammer.pounds.toLocaleString("en-US")} pounds. The owner of the wharf wants every pile to bear ${rule.tons} tons. The rule of Major Sanders tells it from the last blow:</p>
    <p><em>Multiply the weight of the hammer by its fall in inches. Divide by eight times the inches that the pile went down.</em></p>
    ${table(["Fall", "Goes down", "It bears"], [[10, 3], [10, 1.5], [10, 0.75], [12, 0.75], [10, 0.5]].map(([f, i]) => [`${f} ft`, `${{ 0.75: "¾", 0.5: "½", 1.5: "1½" }[i] ?? i} in`, `${Math.round(bears(f * foot, i * inch))} tons`]))}
    <p>Two such blows in a row are wanted, each from ${Math.round(rule.fall / foot)} feet or more, with ${Math.round(rule.deep / foot)} feet of the pile in the ground. Falls of more than fourteen feet broom the head and win little.</p>`],
  ["money", "The money", `<p>You have this job from the owner of the wharf, and you hire the machine and its crew. He pays <strong>${money(rates.price)}</strong> for each pile that will do. Out of it you pay for everything, and the rest is yours at once.</p>
    ${table(["", "Price"], [["A pile, " + Math.round(pile.long / foot) + " feet long", money(rates.pile)], ["A ton of coal", money(rates.coal)], ["Fireman, a day", money(rates.day.fire)], ["Engineer, a day", money(rates.day.engine)], ["Foreman, a day", money(rates.day.lines)], ["Two men on the lines, a day", money(rates.day.hands)], ["Wear of the machine, a day", money(Math.round(wearing))], ["Line, oil and tallow, a day", money(rates.upkeep)]])}
    <p>A day has ${HOURS} hours. The work between two piles goes ${PACE} times as fast here as it did, and so every minute aboard is paid as ${PACE}. A full crew costs ${money(Math.round((wage({ fire: 1, engine: 1, lines: 1 }) * PACE) / HOURS / 60))} a minute. The clock does not run before there is steam, nor when nobody does anything.</p>
    <p>The account lies beside this book. ${kbd("P")} opens it.</p>`],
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
    <p>The crew costs ${money(wage(crew))} a day as it stands now. Whoever does the work of a man saves his wages.</p>
    ${over ? `<p class="acts">${button("again", "Drive them all again")}</p>` : ""}`]]);
  return { key: "piles-account", cloth: "#4a3d2c", title: "Account of the piles", fresh: true, act, pages };
}

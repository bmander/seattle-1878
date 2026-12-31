import { money } from "../inventory.js";
import { bind, kbd, steps, table } from "../machinery/manual.js";
import { DAYS, daily, HOURS, kinds, plant, rates, wage, wearing, worth } from "./lineAccount.js";
import { sources } from "./lineSources.js";
// The two books of the lake railway. One tells the owner how a round goes and never changes. The other is the
// account, written anew whenever it is opened, and there one hires people. How to drive the engine is in her own
// rule book, on the table in the cab.
const pages = () => bind([
  ["title", "Title page", `<div class="titlepage"><p class="company">The Lake Railway</p><hr><p class="rules">The owner’s book</p><p>how to raise steam, fill the cars,</p><p>bring the coal over the hill,</p><p>and let it down to the bay</p><hr></div>
    <p>The line is yours, with one engine and six cars. In the morning she stands cold on Pike Street, at the foot of Denny Hill. <strong>You can do everything with your own hands</strong>, or hire people for it.</p>
    <p>Look at a thing and click it, hold it or pull it, on the ground and in the cab. There is no panel. Drag a lever the way it goes, or click it for one notch, and with Shift for one back. ${kbd("Space")} works what you look at, or else what the guide shows.</p>
    <p>The guide names one thing after another, draws a gold line round it, and ${kbd("T")} takes you there. ${kbd("G")} turns the guide on and off. In the cab ${kbd("U")} opens the rule book of the engine.</p>
    <!--contents-->`],
  ["steam", "To raise steam", steps([
    `<strong>Climb aboard</strong> with ${kbd("E")} beside the cab.`,
    `<strong>Open the damper.</strong> That is the rod with the ring, low down on the left.`,
    `<strong>Open the fire door</strong> and lay the fire. The wood is behind you. Take an armful, and put it in at the door, five times.`,
    `<strong>Light it.</strong> The matches are in the tin under the door. Then shut the door.`,
    `<strong>Let the time go by.</strong> Drag the glass with the hours to the left. The fire wants more wood before the hour is out. At eighty pounds she can go to work.`]) +
    `<p>From a cold boiler that takes about two hours. A fireman does it as well, and you can hire one in the account book, ${kbd("P")}. While steam comes up nobody is paid but for the wood.</p>`],
  ["round", "One round", steps([
    `<strong>To the lake.</strong> Have the car brakes let off, and take the empty cars over the hill. It is a mile.`,
    `<strong>Run round them.</strong> Draw in along the line, climb down and pull the pin, turn the engine on the table, and come back by the siding to their other end. The switches you throw at their stands.`,
    `<strong>Fill them</strong> under the bin.`,
    `<strong>Over the hill</strong> to Pike Street, with full steam and sand.`,
    `<strong>Run round them</strong> again, and push them over the table on to the kip. That is the level place at the head of the incline.`,
    `<strong>Let them down</strong> on the rope, ring for the hands at the bunker, and wind them up empty.`]) +
    `<p>A round takes about twenty-five minutes, and longer the first time. Eight tons go down the incline, and three and a half of them are coal.</p>`],
  ["bin", "At the bin", `<p>Six chutes hang over the track, each with a rope. <strong>Pull the rope and the coal runs.</strong> It stops by itself when a car is full. Pull again before the train moves, or the coal falls on the track, and a ton costs ${money(rates.coal)}.</p>
    <p>The bin holds forty tons. The derrick fills it out of the scow, half a ton at a time:</p>` + steps([
    `<strong>Hold the crank</strong> until the tub is at the top.`,
    `<strong>Push the tail of the boom</strong>, and it swings over the bin.`,
    `<strong>Pull the trip line.</strong> The tub tips.`,
    `<strong>Swing it back</strong>, and let the tub down with the crank. The men in the scow hook on a full one.`])],
  ["rope", "At the drum", `<p>From the kip the track falls down to the wharf, at the steepest forty feet in a hundred. The loaded cars go down by their weight. <strong>Your brake is all that holds them.</strong></p>` + steps([
    `<strong>Hook on the rope</strong> when the engine has drawn clear.`,
    `<strong>Ease the brake</strong> a little at a time. Ten miles an hour is a good pace.`,
    `<strong>Bring them in slowly</strong> on the chock at the bunker, and pull the brake on.`,
    `<strong>Ring the bell.</strong> The hands down there open the doors, and you are paid.`,
    `<strong>Give the drum steam</strong>, let go the brake, and shut the steam when the cars come up on the kip.`]) +
    `<p>Above twenty miles an hour the rope parts. That costs ${money(rates.rope)}. Cars that run hard against the end cost ${money(rates.cars)}.</p>`],
  ["couple", "Cars and pins", `<p>Climb down when she stands, walk to the coupling, and pull the pin. It can be the one at the engine or <strong>any between two cars</strong>, and you can put it in again where two stand close together. Cars that are cut off have their brakes tied down.</p>
    <p>Run up to cars at a walk, and they couple by themselves.</p>
    <p>The stand beside a switch throws it, and the pole beside a turntable turns it, with the engine on it or empty. The car brakes belong to the brakemen: one short pull at the whistle cord puts them on, and two take them off.</p>`],
  ["money", "The money", `<p>The mine pays you <strong>${money(rates.ton)} for every ton</strong> that falls into the bunker. The next page tells why. Out of that you pay for all the rest, and what is left goes into your purse at once.</p>
    ${table(["", "A day"], [["Two brakemen, two hands at the bunker, a trackman", money(rates.always)], ["Oil, and repairs to engine, cars, track and wharf", money(rates.upkeep)], ["Wear of the line", money(Math.round(wearing))], ["Engineer, if you hire one", money(rates.day.engineer)], ["Fireman", money(rates.day.fireman)], ["Landing gang, four men", money(rates.day.landing)], ["Hoistman", money(rates.day.hoist)]])}
    <p>A cord of wood is ${money(rates.cord)}. A day has ${HOURS} hours, and a minute here is a minute there. The clock stands before there is steam, and when nothing moves and nobody does anything.</p>`],
  ["worth", "What the line is worth", `<p>${money(rates.ton)} is no freight rate. The mine and this railway belong together, and nobody else sends anything over it. So the mine allows its railway what the coal leaves when all the rest is paid:</p>
    ${table(["", "A ton"], [["The coal, sold at the bunker", money(worth.price)], ["To dig it", "−" + money(worth.mining)], [`The rest of its road, eight handlings of the eleven`, "−" + money(worth.others)], ["<strong>What the line is worth</strong>", `<strong>${money(worth.line)}</strong>`]])}
    <p><strong>There is no other way to the bay.</strong> Without the line the coal lies in the hill and nobody has a cent for it. That makes the line worth so much, and not what it costs to run. At first the whole road took five dollars a ton. Today that would be more than the coal brings.</p>
    <p><strong>It will not last.</strong> A railroad is on its way from Seattle to the mines, round the south end of Lake Washington, and it is only months off. It should bring a ton the whole way for about ${money(worth.rail)}. The rest of our road alone takes ${money(worth.others)}. On the day it opens, the line is worth nothing.</p>`],
  ["wear", "The wear", `<p>The line has cost you ${money(plant.reduce((a, q) => a + q.cost, 0)).replace(/\.00$/, "")}, and none of it lasts. Each part gives up a share of its price on every one of ${DAYS} days in the year.</p>
    ${table(["", "Cost", "Years", "A day"], plant.map(({ name, cost, years }) => [name, money(cost).replace(/\.00$/, ""), years, money(Math.round(cost / years / DAYS))]))}
    <p>Shipworms eat the piles of the wharf, and it wears out before all else.</p>`],
  ["sources", "What we know, and what we supposed", sources],
]);
export const lineBook = { key: "lake", cloth: "#33413f", title: "The owner’s book of the lake railway", pages };

const button = (act, text) => `<button type="button" class="act" data-act="${act}">${text}</button>`;
const amount = (cents) => (cents < 0 ? "−" : "") + (cents ? money(Math.abs(cents)) : "—");
export const people = {
  engineer: { name: "Engineer", does: "Drives, couples, throws the switches and turns the table" },
  fireman: { name: "Fireman", does: "Raises steam, and keeps the fire and the water" },
  landing: { name: "Landing gang", does: "Fills the bin and the cars" },
  hoist: { name: "Hoistman", does: "Lets the cars down and winds them up" },
};
export function accountBook({ account, crew }, act) {
  const { last, open, spent, trains, tons, brought, earned, owed, seconds } = account;
  const rows = Object.entries(kinds).map(([k, name]) => [name, amount(Math.round(open[k])), amount(last?.costs[k] ?? 0), amount(spent[k])]);
  const all = Object.values(spent).reduce((a, b) => a + b, 0), minutes = Math.round(seconds / 60);
  const pages = () => bind([
    ["account", "Account of the line", `
    <p>${trains ? `${tons.toFixed(1)} tons in ${trains === 1 ? "one train" : `${trains} trains`} have gone down to the bunker, in ${minutes} minutes of work. ` : ""}${owed ? `You owe ${money(owed)}, and the next coal pays it off.` : earned ? `${money(earned)} have gone into your purse.` : "The first money comes with the first coal in the bunker."}</p>
    ${table(["", "This train", "The last", "All"], [["Paid by the mine", "—", amount(last ? last.price : 0), amount(brought)], ...rows, ["<strong>Left</strong>", "—", `<strong>${amount(last ? last.left : 0)}</strong>`, `<strong>${amount(brought - all)}</strong>`]])}
    <p>As things are now, a day costs you ${money(Math.round(daily(crew)))}, or ${money(Math.round(daily(crew) / HOURS / 60))} a minute.</p>
    <p class="acts">${button("again", "Close the books and begin a new day")}</p>
    <p class="small">She stands cold on Pike Street again, and the account begins anew. What is in your purse stays there.</p>`],
    ["people", "Who works here", `
    <p>Whoever does the work of a man saves his wages. Wages are ${money(wage(crew))} a day as they stand now.</p>
    ${table(["", "What they do", "A day", ""], Object.entries(people).map(([who, { name, does }]) => [name, does, money(rates.day[who]), button(who, crew[who] ? "Send home" : "Hire")]))}
    <p>Touch what one of them works, and it is yours again.</p>`],
  ]);
  return { key: "lake-account", cloth: "#4a3d2c", title: "Account of the lake railway", fresh: true, act, pages };
}

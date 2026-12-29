import { psi } from "../engines/engines.js";
import { bind, kbd, roadDrawing, steps, table } from "../machinery/manual.js";
import { things } from "./expressControls.js";
import { sources } from "./expressSources.js";
// The book in the cab of the Northern Pacific: how to bring her from a cold boiler to Smith Cove and home.
const list = (...groups) => table(["Look for", "What it does"], things.filter((q) => groups.includes(q.group)).map((q) => [q.name, q.does]));
const button = (act, text) => `<button type="button" class="act" data-act="${act}">${text}</button>`;

const pages = (d) => () => bind([
  ["title", "Title page", `<div class="titlepage"><p class="company">Northern Pacific</p><hr><p class="rules">The engineer’s book</p><p>how to raise steam, oil round,</p><p>try the air, and take the train</p><p>to Smith Cove and home again</p><hr></div>
    <p>She stands beside the depot with a cold boiler. <strong>You work everything with your own hands:</strong> look at a thing, and click it, hold it or pull it. What you carry goes along to where it is wanted.</p>
    <p>Walk with ${kbd("W", "A", "S", "D")}, or double-click a spot. Click a thing that is too far off, and you walk there. The steps on either side of the cab lead down to the ground. ${kbd("Space")} works what you look at.</p>
    <p>${kbd("G")} turns the guide on and off. It draws a gold line round what comes next, and ${kbd("T")} takes you there. Without it this book has all you need.</p>
    <!--contents-->`],
  ["day", "The day", `<p>${d.leg === "done" ? "She is home, and the run is done." : d.raising ? "She has no steam yet." : `She has ${Math.round(d.pressure / psi)} pounds of steam, and the next stop is ${d.leg === "back" ? "the depot" : "Smith Cove"}.`}</p>
    <p class="acts">${d.leg === "done" ? button("again", "Take her out once more") + " " : ""}${button("anew", "Begin another morning, with a cold boiler")}</p>`],
  ["steam", "To raise steam", steps([
    `<strong>Prove the water.</strong> Open the three gauge cocks beside the fire door. If water comes, the glass tells the truth.`,
    `<strong>Open the damper</strong> with the ring to the left of the fire door.`,
    `<strong>Lay the fire.</strong> Take an armful of split fir from the back of the cab and put it in. Then take a match from the tin on the shelf, and light it.`,
    `<strong>Put on coal</strong> while the wood burns, four shovelfuls from the tender. Wood alone burns out in a few minutes.`,
    `<strong>Shut the fire door.</strong> Open, it lets cold air in over the fire.`,
    `<strong>Oil round</strong> while the water warms. The can stands on the shelf beside the matches. There are two cups on either side: one on the big end of the main rod, by the first red wheel, and one on the guides behind the cylinder.`,
    `<strong>Wait for a hundred pounds.</strong> Once there are twenty, the blower draws the fire.`]) +
    `<p>From cold water to a hundred pounds it takes about three hours. Feed the fire now and then, or <strong>let the hours go by</strong> once the coal has caught: drag the glass with the hours, at the foot of the page, to the left. Hold ${kbd("Shift")}, and every minute takes a pixel. ${kbd(".")} goes on by an hour. The watchman minds the fire meanwhile.</p>`],
  ["ready", "To make her ready", steps([
    `<strong>Start the air pump</strong> with the small wheel to the right of the blower. It fills the reservoir, the pipe along the train, and a store under every car.`,
    `<strong>Open the cylinder cocks.</strong> Overnight the steam in there has turned to water, and water does not give way. A piston that runs against it knocks the cylinder head out.`,
    `<strong>Put the Johnson bar all the way forward.</strong>`,
    `<strong>Try the brakes.</strong> At seventy pounds in the pipe move the brass handle two notches, and see the air fall. Leave it on, and wind the hand brake off.`])],
  ["pull", "To pull out", steps([
    `<strong>Ring the bell</strong>, and blow the whistle.`,
    `<strong>Let the brakes off:</strong> the brass handle back to nothing. Wait until there is air in the pipe again.`,
    `<strong>One notch of the throttle.</strong> With more the drivers slip. If they do, ease off and give her sand.`,
    `<strong>Shut the cocks when they blow dry</strong>, and not before.`,
    `<strong>Notch her up.</strong> Above fifteen miles an hour bring the Johnson bar halfway back to the middle. The steam works by its own push then, and she takes less coal and water.`])],
  ["road", "The road", `${roadDrawing(d.spec, d.line)}
    <p>It goes along the waterfront on Railroad Avenue, then on a trestle along the shore below Belltown and Queen Anne Hill to Smith Cove, about two miles. It is level but for a dip of five feet on the way.</p>
    <ul><li>The bends beside the depot are sharp. Take them at fifteen miles an hour, and none of the others above twenty-five.</li><li>Whistle for the streets that go down to the wharves: two long, two short.</li><li>Shut off steam three hundred yards before a stop. She rolls a long way.</li><li>There is no table at the cove to turn her on. She pushes her train home, and a brakeman stands on the last platform and watches the road.</li></ul>`],
  ["stop", "To stop", `<p>Air in the pipe holds the brakes off. <strong>The brass handle lets some of it out</strong>, and they go on along the whole train: the farther the handle, the harder. Back at nothing the pipe fills again, and they come off.</p>
    <p>Every use takes air from the stores under the cars, and it takes time to fill them again. Whoever pumps the handle has no brakes in the end. Put the air on once and well, ease it as she slows, and hold it for the last yard.</p>
    <p>When you leave her, wind the hand brake tight. Air leaks away, and a chain does not.</p>`],
  ["fire", "Fire and water", `${list("fire")}
    <ul><li>A little coal often is better than a heap.</li><li>Open an injector when the glass falls below a third, and shut it at two thirds. Cold water takes steam.</li><li>Never let the water out of the glass. When it falls below the crown of the firebox, the soft plug melts and puts out the fire.</li><li><strong>Too much at once?</strong> The fireman’s cap hangs on a hook at the back of the cab. Take it off, and a fireman climbs up and does all this.</li></ul>`],
  ["cab", "Air and levers", list("air", "go")],
  ["oil", "Oil", `${list("oil")}<p>A full cup lasts ten miles. A dry one lets the bearing run hot, and she drags.</p>`],
  ["sources", "What we know, and what we supposed", sources],
]);
export const expressBook = (d, act) => ({ key: "express", cloth: d.spec.cloth, title: "The engineer’s book", fresh: true, act, pages: pages(d) });

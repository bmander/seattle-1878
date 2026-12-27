import { bind, kbd, steps, table } from "../machinery/manual.js";
import { everywhere, powerControls } from "./powerControls.js";
import { FLEET, RATED, ROUND, VOLTS } from "./powerElectric.js";
import { LIFTS, psi, SEATS, SHOVEL } from "./powerBoilerSim.js";
import { board, boiler, boilers, chimneys, clutches, coal, cross, doors, dynamo, dynamos, engine, heater, house, inch, main, posts, pumps, ratios, shaft, stair, stations, stile, ways, well } from "./powerPlan.js";
import { Corliss } from "./powerSteamEngine.js";
// The book that hangs by every place in the power house, as mill/millBook.js. The pages are
// plain strings. The figures come from runs of powerWorks.js.
const { max, min, round } = Math;
const f1 = (x) => x.toFixed(1);
const key = (station, id, i) => { const { keys } = powerControls[station].find((c) => c.id === id); return i === undefined ? kbd(...keys) : kbd(keys[i]); };
const place = (id) => kbd(String(stations.findIndex((s) => s.id === id) + 1));
const lineRpm = round(engine.rpm * ratios.line), fastRpm = round((engine.rpm * ratios.line * ratios.dynamo) / 10) * 10;

// The lower floor from above, east to the right. The car house lies over the western half.
function floorPlan() {
  const K = 13.4, from = 30.5, x = (s) => 14 + K * (s - from), y = (l) => 150 - K * l, wide = round(x(house.long) + 14), high = 300;
  const box = (kind, [s0, s1], [l0, l1]) => `<rect class="${kind}" x="${f1(x(s0))}" y="${f1(y(l1))}" width="${f1(K * (s1 - s0))}" height="${f1(K * (l1 - l0))}"/>`;
  const line = (kind, ...p) => `<path class="${kind}" d="M${p.map(([s, l]) => `${f1(x(s))} ${f1(y(l))}`).join("L")}"/>`;
  const word = (s, l, text, kind = "") => `<text class="${kind}" x="${f1(x(s))}" y="${f1(y(l))}">${text}</text>`;
  const out = [box("wall", [from + 0.2, house.long], [-house.half, house.half])];
  const wall = (s, [a, b]) => out.push(line("line", [s, -house.half], [s, a]), line("line", [s, b], [s, house.half]));
  wall(cross.smithy, doors.smithy.l);
  wall((cross.fire[0] + cross.fire[1]) / 2, doors.fire.l);
  for (const s of posts.s) if (s > from + 1) for (const l of posts.l) out.push(box("thing", [s - 0.15, s + 0.15], [l - 0.15, l + 0.15]));
  for (const { s, l } of boiler.settings) out.push(box("brick", s, l));
  for (const b of boilers) out.push(box("fine", boiler.long, [b.l - boiler.r, b.l + boiler.r]));
  for (const c of chimneys) out.push(box("brick", [c.at[0] - c.r, c.at[0] + c.r], [c.at[1] - c.r, c.at[1] + c.r]));
  out.push(box("thing", coal.s, coal.l));
  // The way of the power: steam from the boilers to the engines, belts to the dynamos, wires to the board.
  out.push(line("way", [boiler.header.s, 6], [boiler.header.s, 0], [main.s, 0], [main.s, engine.axis - 0.4], [engine.cylinder[1], engine.axis - 0.4]), line("way", [main.s, 0], [main.s, 0.4 - engine.axis], [engine.cylinder[1], 0.4 - engine.axis]));
  for (const way of Object.values(ways)) {
    const at = way * engine.axis, wheel = way * engine.wheel.l;
    out.push(box("thing", engine.cylinder, [at - 0.4, at + 0.4]), line("line", [engine.crank, at], [engine.cylinder[0], at]), box("thing", [engine.crank - engine.wheel.r, engine.crank + engine.wheel.r], [wheel - 0.33, wheel + 0.33]));
    out.push(line("fine", [engine.crank, wheel + 0.3], [shaft.s, wheel + 0.3]), line("fine", [engine.crank, wheel - 0.3], [shaft.s, wheel - 0.3]), line("blade", [shaft.s, way * shaft.l[0]], [shaft.s, way * shaft.l[1]]));
  }
  for (const d of dynamos) out.push(line("fine", [shaft.s, d.pulley], [d.s, d.pulley]), box("thing", [d.s - 0.65, d.s + 0.65], [d.body - 0.7, d.body + 0.7]), word(d.s, d.body - 0.3, d.n));
  out.push(box("fine", stile.s, stile.l), box("thing", [board.s, board.back], board.l), box("thing", [heater.at[0] - heater.r, heater.at[0] + heater.r], [heater.at[1] - heater.r, heater.at[1] + heater.r]));
  for (const { at: [s, l] } of [...pumps.feed, pumps.fire]) out.push(box("thing", [s - 0.7, s + 0.7], [l - 0.3, l + 0.3]));
  out.push(box("fine", stair.s, stair.l), `<circle class="fine" cx="${f1(x(well.at[0]))}" cy="${f1(y(well.at[1]))}" r="6"/>`);
  out.push(word(from + 0.7, 7.6, "The smithy", "place"), word(from + 0.7, -8.6, "Cars overhead", "place"));
  const spot = ({ id, at: [s, l] }) => (id === "barn" ? [from + 2.2, 2.4] : id === "dynamos" ? [38.85, 0.2] : [s, l]);
  stations.forEach((s, i) => { const [a, b] = spot(s); out.push(`<circle class="dot" cx="${f1(x(a))}" cy="${f1(y(b))}" r="9.5"/>`, `<text class="number" x="${f1(x(a))}" y="${f1(y(b) + 4)}">${i + 1}</text>`); });
  return `<figure class="mill"><svg viewBox="0 0 ${wide} ${high}" role="img" aria-label="Plan of the lower floor. Five boilers stand at the east end behind a fire wall. West of it two engines lie on either side, then the line shaft and six dynamos.">${out.join("")}</svg>
<figcaption>The lower floor from above, with north at the top. The red line is the steam. The numbers are the places, and the keys that take you there. Number 8 stands one floor higher, at the doors on Fifth Street.</figcaption></figure>`;
}

// An indicator card, drawn by the same engine that runs out there.
function cards() {
  const X = 340, x = (u, k) => 26 + 250 * u + k * X, y = (p) => 176 - 0.21 * p;
  const card = (load) => {
    const e = new Corliss("north"), dt = 1 / 240, hands = { throttle: 1, wrist: 0, hook: 1, cocks: 0, governor: 1, heater: 1 };
    for (let t = 0; t < 14 && !e.card; t += dt) {
      if (t > 12 && !e.pencil) e.indicate();
      const push = e.admit(dt, hands, 95 * psi, 0, t);
      e.run(dt, max(1, e.omega + (dt * (push - e.drag - load / e.omega)) / 14000), push);
    }
    return e.card;
  };
  const drawn = [[45e3, "A light load"], [150e3, "A full load"]].map(([load, name], k) => {
    const c = card(load), path = (points) => `<path class="blade" style="fill:none;stroke-width:1.8" d="M${points.map(([u, p]) => `${f1(x(u, k))} ${f1(y(p))}`).join("L")}Z"/>`;
    return `<path class="fine" d="M${x(0, k)} ${y(0)}H${x(1, k)}M${x(0, k)} ${y(0)}V${y(700)}"/>${path(c.points)}${path(c.crank)}<text x="${x(0.5, k)}" y="205">${name}, ${round(c.hp)} horse power</text>`;
  });
  return `<figure class="mill"><svg viewBox="0 0 640 214" role="img" aria-label="Two indicator cards. With a light load the steam is cut off at once, with a full load after a quarter of the stroke.">${drawn.join("")}</svg><figcaption>Two cards from the north engine. Height is pressure, width is the way of the piston. Each card has a line for either end of the cylinder.</figcaption></figure>`;
}

// How it hangs together, from the coal to the wheel of the car.
function chain() {
  const names = ["Coal", "Boiler", "Engine", "Shaft", "Dynamo", "Bars", "Car"], notes = ["fire", "steam", "belt", "clutch", "current", "feeder", ""];
  const w = 72, gap = 26, x = (i) => 8 + i * (w + gap);
  return `<figure class="mill"><svg viewBox="0 0 ${x(names.length) - gap + 8} 76" role="img" aria-label="From coal to boiler, engine, shaft, dynamo, bus bars and car.">${names.map((n, i) => `<rect class="${i < 2 ? "brick" : "thing"}" x="${x(i)}" y="14" width="${w}" height="32"/><text x="${x(i) + w / 2}" y="35">${n}</text>${i < names.length - 1 ? `<path class="line" d="M${x(i) + w} 30H${x(i + 1)}"/><text x="${x(i) + w + gap / 2}" y="66" style="font-size:11px">${notes[i]}</text>` : ""}`).join("")}</svg><figcaption>Everything hangs on the thing before it. When a car stands still, look to the left.</figcaption></figure>`;
}

const sheet = (id) => {
  const { name } = stations.find((s) => s.id === id);
  return `<h4>${stations.findIndex((s) => s.id === id) + 1}. ${name}</h4>${table(["Name", "Key", "What it does"], powerControls[id].map((c) => [c.name, c.keys.length ? kbd(...c.keys) : '<span class="look">look</span>', c.does]), "controls")}`;
};

function pages() {
  return bind([
    ["title", "Title page", `<div class="titlepage"><p class="company">The Electric Railway</p><hr><p class="rules">The power book</p><p>how to raise steam, turn the dynamos</p><p>and send the cars out into the evening</p><hr></div>
      <p>The house is at work when you come in, and it will go on working without you. <strong>Take a place, touch a lever, and it is yours.</strong> The hand who had it steps back. ${kbd("Y")} gives it back again.</p>
      <!--contents-->`],
    ["floor", "The house", `${floorPlan()}
      <ol class="legend places">${stations.map((s, i) => `<li value="${i + 1}"><span class="n">${i + 1}</span> ${s.name}</li>`).join("")}</ol>
      <p>What you have taken stays yours when you go to another place, and nobody looks after it but you. ${kbd("X")} sends the whole crew to sit down, and calls them back. When you walk out of the house, they take over everything.</p>`],
    ["chain", "What drives a car", `${chain()}
      <p><strong>The boilers</strong> make steam of ${boiler.psi} pounds. Four are enough for a common evening. No. 1 waits with a banked fire.</p>
      <p><strong>The engines</strong> turn ${engine.rpm} times a minute, and each gives 225 horse power when it works as it should. Each drives one half of the line shaft by a belt, at ${lineRpm} turns.</p>
      <p><strong>The dynamos</strong> hang on the shaft by belts too, three on each half. At ${fastRpm} turns each makes ${VOLTS} volts and up to ${RATED} amperes, which is ${dynamo.kW} kilowatts.</p>
      <p><strong>The board</strong> joins all of them on two copper bars. From there one wire goes to the west and south, the other to the north and east. The current comes back through the rails.</p>
      <p><strong>A car</strong> takes a hundred amperes when it starts, forty when it runs on the level, and nothing when it coasts. Nobody tells you beforehand when it will do which. That is why the needles never stand still. Nine cars take some 350 amperes, now 200 and now 600.</p>`],
    ["cold", "From cold iron to the first car", `<p>So it is on a morning when all fires are banked. ${kbd("N")} brings the house into that state, and the crew stands aside. One person can do it all, in four or five minutes.</p>${steps([
      `<strong>At the boilers, ${place("boilers")}.</strong> Open the damper, ${key("boilers", "damper")}. Door open, ${key("boilers", "door")}, three shovels of coal, ${key("boilers", "coal")}, door shut. Then the steam valve, ${key("boilers", "steam")}. Go to the next boiler, ${key("boilers", "boiler", 0)}, and do the same. Forty pounds are enough to begin with. The rest comes while you work.`,
      `<strong>At the pumps, ${place("pumps")}.</strong> Give the first pump steam, ${key("pumps", "pump1", 0)}, until the feed main stands ten or twenty pounds over the boilers.`,
      `<strong>At the north engine, ${place("north")}.</strong> Open the cocks, ${key("north", "cocksN")}. Turn the wheel off its dead centre, ${key("north", "barN")}. Crack the stop valve, ${key("north", "throttleN", 0)}. Now work the starting bar, ${key("north", "wristN")}, to one side and to the other, always with the crank. After half a minute the cylinder is warm. Drop the hook, ${key("north", "hookN")}, let the water out, shut the cocks, and open the valve all the way.`,
      `<strong>At the line shaft, ${place("shaft")}.</strong> Bring in the clutch of No. 1, ${key("shaft", "clutch", 0)}, slowly. Then No. 2.`,
      `<strong>At the board, ${place("board")}.</strong> More field for No. 1, ${key("board", "field", 0)}. For some seconds the needle hardly moves, then it climbs by itself. Stop it at ${VOLTS}. Equalizer, ${key("board", "equalizer")}, main switch, ${key("board", "main")}. The same with No. 2. Then the lamps, ${key("board", "light")}, and the feeders, ${key("board", "feeder1")} and ${key("board", "feeder2")}.`,
      `<strong>At the doors, ${place("barn")}.</strong> Open them, ${key("barn", "doorA")}, and send a car, ${key("barn", "send")}. It needs the current from everything that you have done.`,
      `Now go round again. The fires want coal, the glasses want water, the heater wants the exhaust, ${key("pumps", "heater")}, and the brushes want to be moved.`,
    ])}<p>Two dynamos carry four cars. For more of them bring in the third, then start the south engine.</p>`],
    ["boilers", "The boilers", `
      <p><strong>You want ${boiler.psi} pounds</strong> and half a glass of water. The valves lift at ${round(LIFTS / psi)} and shut at ${round(SEATS / psi)}, and what goes through them was good coal.</p>
      <p><strong>Firing.</strong> Little and often. A shovel holds ${round(SHOVEL * 2.2)} pounds. Fresh coal smokes and cools the fire before it helps. Three or four shovels to a boiler, then shut the door, ${key("boilers", "door")}, and go to the next. All five together burn some fifteen hundredweight in an hour of a busy evening.</p>
      <p><strong>Clinker.</strong> The ash melts and cakes on the bars, and the fire goes dull however much coal lies on it. Open the door and take the slice bar, ${key("boilers", "rake")}.</p>
      <p><strong>Draught.</strong> The damper, ${key("boilers", "damper")}, answers late. Shut it before the needle is at the mark, and open it before it has fallen far.</p>
      <p><strong>Water.</strong> With the feed valves shut, half a glass is gone in five and a half minutes on a busy evening. Two and a half minutes later the iron is red. The glass can lie when its cocks are choked with mud. The three taps do not.</p>
      <p><strong>Mud.</strong> The blow-off, ${key("boilers", "blow")}, clears the bottom. Fill the glass well first, and count to five, not to fifty.</p>
      <p><strong>Joining a boiler to the main.</strong> Wait until its gauge shows what the others show, within a few pounds. Else the steam rushes across, picks up the water in the pipe, and strikes the elbows like a hammer. That water goes on into the engines. The first boiler on an empty main may be opened at any time.</p>`],
    ["pumps", "Pumps and heater", `
      <p><strong>Water goes only downhill.</strong> The feed main has to stand higher than the steam. Twenty pounds more are right. The pump has a steam piston twice as large as its water piston, so it can press nearly twice as hard as the boilers do.</p>
      <p><strong>Two pumps.</strong> One at half steam, ${key("pumps", "pump1")}, feeds four boilers. The second, ${key("pumps", "pump2")}, is there for bad days.</p>
      <p><strong>The heater.</strong> The spent steam of the engines has nothing more to do. Send it through the heater, ${key("pumps", "heater")}, and the water comes out nearly boiling. That saves one shovel in ten. It holds the engines back a little, and it is worth it.</p>
      <p><strong>City or well.</strong> The city main presses by itself. From the well, ${key("pumps", "source")}, the water has to be lifted through a long pipe of five inches. Let the pump go slowly until it has its water, and never at full steam afterward, or the pipe draws air and the pump races.</p>
      <p><strong>The fire pump</strong>, ${key("pumps", "fire")}, is started before one takes the hose, ${key("pumps", "hose")}. Keep the water off the dynamos.</p>`],
    ["engine", "Starting an engine", `${steps([
      `Governor belt on, ${key("north", "governorN")}. Hook off, ${key("north", "hookN")}.`,
      `Cylinder cocks open, ${key("north", "cocksN")}. Cold iron turns steam to water, and water does not squeeze.`,
      `If the crank points straight at the cylinder or straight away from it, no steam in the world will turn it. Move the wheel with the lever, ${key("north", "barN")}.`,
      `Open the stop valve a fifth, ${key("north", "throttleN", 0)}.`,
      `Take the starting bar. Push it toward the boilers, ${key("north", "wristN", 0)}, and the steam drives the piston toward the crank. Pull it toward the crank, ${key("north", "wristN", 1)}, and the piston comes back. Change over at the end of each stroke, when the piston stands still.`,
      `When the iron is hot, drop the hook, ${key("north", "hookN")}. Now the shaft works the valves.`,
      `Shut the cocks when dry steam comes. Open the stop valve all the way.`,
    ])}
      <p><strong>How a Corliss saves steam.</strong> A common engine is governed by choking its steam. This one gets the full pressure at every stroke, and the governor only says when the valve falls shut. Hear the dash pots drop. The rest of the stroke is done by the steam as it spreads.</p>
      <p><strong>The governor</strong> lets the engine fall back by three or four turns between no load and full load. If the belt comes off, the balls sink, the valves are never tripped, and the engine runs away. With no load on it the wheel bursts in some ten seconds. The cars may hold it for a while, until several of them coast at once.</p>
      <p><strong>Oil</strong>, ${key("north", "oilN")}, every quarter of an hour. After that it takes three or four minutes until a bearing is hot.</p>
      <p><strong>Stopping.</strong> Take its dynamos off the bars. Valve shut, hook off, cocks open. The wheel runs on for minutes.</p>`],
    ["card", "Reading a card", `${cards()}
      <p>The indicator, ${key("north", "cardN")}, holds a pencil to a paper drum for one turn of the wheel. The pencil goes up with the pressure, the drum goes with the piston.</p>
      <p>At the left the valve opens and the line runs level. That is live steam. Where it bends the valve has dropped. From there it falls, as the steam spreads. At the right the exhaust opens, and the line runs home along the bottom. Just before the end the exhaust shuts, and the little that is left is pressed together and cushions the piston.</p>
      <p>The area between the lines is the work of a stroke. A line that slopes where it should be level tells of a choked pipe. A bottom line that stands high tells of a choked exhaust.</p>
      <p>These engines need about twenty-seven pounds of steam for one horse power through one hour. They let it go into the air. An engine with a condenser would do with twenty, but it wants a river.</p>`],
    ["shaft", "The line shaft", `
      <p><strong>A clutch is not a switch.</strong> Move the lever, ${key("shaft", "clutch")}, so that the dynamo comes up in four or five seconds. All the way in it grips more than twice the full load. Half in it slips. Beside others the dynamo then only shirks its work. But if it has to pull, the clutch smokes within a few minutes.</p>
      <p><strong>Out.</strong> First the main switch at the board, then the clutch. A dynamo that is let go with its switch closed runs on as a motor, and draws its current from the others.</p>
      <p><strong>The middle coupling</strong>, ${key("shaft", "coupling")}, has iron jaws and no patience. Close it when both halves stand, or when the two run alike within a turn or two. Two governed engines with the same load do. Else the jaws strike and fly back. Three or four such blows break the shaft.</p>
      <p><strong>One engine for both halves.</strong> With the coupling in, one engine turns all six pulleys. It does not get stronger by that. Three dynamos at full load are as much as it can pull. The pulley of the engine that stands has a pawl, so that the shaft runs on without it.</p>
      <p><strong>Belts</strong> squeal before they slip, and slip before they burn. Dressing, ${key("shaft", "dress")}, helps for half an hour. Less load helps at once.</p>
      <p><strong>Oil</strong>, ${key("shaft", "oilShaft")}. A bearing that seizes throws every belt off the shaft.</p>`],
    ["dynamos", "The dynamos", `
      <p><strong>How it begins.</strong> The iron keeps a trace of magnetism from the last time. It makes a few volts, these send a little current through the field coils, the field grows, and with it the volts. So a dynamo lifts itself, slowly and then fast, until the iron is full.</p>
      <p><strong>When it will not.</strong> The trace may be lost, after a long rest or when the others have driven it hard. Then flash the field, ${key("dynamos", "flash")}, with the main switch open.</p>
      <p><strong>Brushes.</strong> There is one place on the commutator where they do not spark, and it moves on as the load grows. Follow it with the rocker, ${key("dynamos", "brushes")}. With no load it is in the middle. At full load it is more than halfway forward.</p>
      <p><strong>Black.</strong> Sparks burn the copper, and burnt copper sparks. Take it off with sandpaper, ${key("dynamos", "sand")}. Never use emery, which carries the current. Leave it too long, and fire runs round from brush to brush.</p>
      <p><strong>Heat.</strong> ${RATED} amperes may flow the whole night. Half as much again is borne for a few minutes. Smell for hot varnish. After that comes the smoke, and then a new armature.</p>
      <p><strong>Oil</strong> both cups, ${key("dynamos", "oilDynamo")}, every half hour. Lay the back of your hand on the bearing. The back, because a burnt palm holds no lever.</p>
      <p><strong>Five hundred volts</strong> kill. One hand on the machine, the other in your pocket.</p>`],
    ["board", "The switchboard", `<p><strong>To put one more dynamo on the bars:</strong></p>${steps([
      `See that it has its speed. Bring up the field, ${key("board", "field", 0)}, until its voltmeter shows what the bars have, or two or three volts more. The iron follows late, so turn slowly.`,
      `Close the equalizer, ${key("board", "equalizer")}. Look at the volts once more.`,
      `Close the main switch, ${key("board", "main")}.`,
      `Give it field until it carries its share, and take a little from the others.`,
    ])}
      <p><strong>Why the equalizer.</strong> Each dynamo has a second coil that its own current flows through. It lifts the volts as the load grows. Without the equalizer the one with a little more load gets a little more field, so it takes still more, until it carries all and drives the others. The equalizer lets all these coils carry the same.</p>
      <p><strong>Wrong volts.</strong> Ten volts too many or too few are forty-five amperes in a moment. Fifty are a bang.</p>
      <p><strong>Taking one off.</strong> Turn its field down until the ammeter shows nothing. Main switch, then equalizer.</p>
      <p><strong>Breakers.</strong> When a wire falls on the rails a thousand amperes flow and more, and the breaker of that feeder flies open. Count to ten and close it, ${key("board", "feeder1")} or ${key("board", "feeder2")}. If the wire still lies there it flies open again. Wait then, and listen for the telephone. A dynamo has a switch of its own that opens on a heavy load.</p>
      <p><strong>After a dead stop</strong> open both feeders and all main switches before you begin again. No dynamo can lift itself with the whole line hanging on it.</p>
      <p><strong>The lamps</strong> burn on the same bars, five in a row. When they turn brown the cars crawl too. Another dynamo, more field, or fewer cars.</p>`],
    ["barn", "Sending out the cars", `
      <p><strong>The headway.</strong> A car needs about ${ROUND} minutes to come round. Divide that by the minutes between the cars, and you have the cars that must be out.</p>${table(["Headway", "Cars out", "Dynamos"], [4, 6, 8, 12, 15].map((m) => { const cars = min(FLEET, round(ROUND / m)); return [`${m} minutes`, String(cars), cars > 10 ? "five or six" : cars > 6 ? "four" : "three"]; }))}
      <p>Ask the board before you shorten it, ${key("barn", "interval")}. ${FLEET} cars belong to this house.</p>
      <p><strong>Out.</strong> Doors open, ${key("barn", "doorA")} or ${key("barn", "doorB")}, gong, ${key("barn", "gong")}, and send, ${key("barn", "send")}. If the gong has called the motorman he starts at once. The last car in is the first one out.</p>
      <p><strong>In.</strong> Call one, ${key("barn", "recall")}. It comes with the next round, and needs an open door and a free track. Four cars stand on each.</p>
      <p><strong>The telephone</strong>, ${key("barn", "telephone")}, rings when a line has been dark for half a minute. Take it off. They tell you whether a wire is down, and when it is up again.</p>
      <p><strong>The slate</strong> shows the numbers of the cars. Evenings swell and sink. When people go home from work every seat is taken and the needles stand high, later the cars run half empty.</p>`],
    ["hands", "Everything you can take hold of", `<p>Press the key, or take hold of the thing itself. Drag what slides. Where there are several of a kind, the arrows go from one to the next. While this book is open the house waits for you.</p>${sheet("boilers")}${sheet("pumps")}`],
    ["hands2", "The same, at the engines and the shaft", `${sheet("north")}<p>The south engine, ${place("south")}, has the same levers and the same keys.</p>${sheet("shaft")}`],
    ["hands3", "The same, for the current and the cars", `${sheet("dynamos")}${sheet("board")}${sheet("barn")}
      <h4>Everywhere</h4>${table(["Name", "Key", "What it does"], [...everywhere.map((c) => [c.name, kbd(...c.keys), c.does]), ["Work alone", kbd("X"), "Every place is yours, or the crew’s again."], ["Start from cold", kbd("N"), "Banked fires, cold iron and no light. Begin at the boilers."], ["The places", `${kbd("1")} to ${kbd(String(stations.length))}`, "Goes there."]], "controls")}`],
    ["trouble", "If something goes wrong", table(["What you see", "Why", "What to do"], [
      ["The engine will not start", "It stands on its dead centre, or the bar lies on the wrong side.", `Lever, ${key("north", "barN")}, then the starting bar with the crank, ${key("north", "wristN")}.`],
      ["Knocking in the cylinder", "Water. A cold start with the cocks shut, a boiler too full, or one joined at the wrong pressure.", `Cocks open at once, ${key("north", "cocksN")}, or shut the valve.`],
      ["The engine runs away", "The governor belt is off.", `Shut the valve, ${key("north", "throttleN", 1)}, or put the belt on, ${key("north", "governorN")}.`],
      ["No water goes into a boiler", "The feed main is weaker than the steam, or the pump sucks air.", `More steam to the pump, ${key("pumps", "pump1", 0)}, or go back to the city main, ${key("pumps", "source")}.`],
      ["The steam falls", "Thin fires, clinker, cold feed water, or a boiler too few.", `Coal, slice bar, heater, ${key("pumps", "heater")}, and bring up No. 1.`],
      ["A dynamo turns and makes no volts", "Too little field, or its iron has lost the magnetism.", `More field, ${key("board", "field", 0)}. If that does nothing, flash it, ${key("dynamos", "flash")}.`],
      ["One dynamo has all the load", "Its equalizer is open, or it has too much field.", `Equalizer, ${key("board", "equalizer")}. Less field, ${key("board", "field", 1)}.`],
      ["An ammeter goes below nothing", "The others drive that dynamo as a motor.", "More field, or open its main switch."],
      ["Sparks at the brushes", "The load has changed, or the copper is black.", `Rocker, ${key("dynamos", "brushes")}, then sandpaper, ${key("dynamos", "sand")}.`],
      ["Brown lamps, slow cars", "Low volts. Too little field, too few dynamos, or a tired engine.", "Look at the ammeters. If all stand high, bring in one more."],
      ["A feeder flies open", "A wire is down, or all cars started at once.", "Count to ten and close it. If it opens again, wait longer."],
      ["All is dark", "The bars are dead.", "Feeders and main switches open. Then one dynamo after the other, as from cold."],
    ], "trouble")],
    ["breaks", "What breaks, and why", `
      <p><strong>The fly wheel.</strong> Its rim weighs four or five tons and runs at fifty feet in a second. At twice that speed it is pulled apart four times as hard, and cast iron is weak in that. The pieces go through a brick wall.</p>
      <p><strong>The cylinder head.</strong> Between piston and head there is room for a cup or two of water. When more has gathered, something has to give, and it is the cover or its bolts. It knocks for some seconds before.</p>
      <p><strong>The sheet over the fire.</strong> Water keeps it at a third of the heat at which iron softens. Without water it is red in two minutes. Do not pour cold water on red iron. Shut the damper first.</p>
      <p><strong>An armature.</strong> The copper stands more than its clothing. Cotton and shellac char, two wires touch, and the machine burns itself with its own current.</p>
      <p><strong>The line shaft.</strong> White metal melts at the heat of a slow oven. Dry bearings get there in three or four minutes. Then it runs out, the iron bites, and the belts jump off.</p>
      <p>While one thing is broken the rest carries on, if it can. With one engine the house still has three dynamos. Call the cars in until they are enough. <em>Mend it and go on</em> brings the smith and a day’s work in one moment.</p>`],
    ["sources", "What is known, and what is guessed", `
      <p class="modern">This page is written today. The book itself was made for this walk. We know of no book of rules from this house.</p>
      <h4>From the fire insurance map</h4>
      <p>The sheet of the Sanborn company of 1893 shows the power house and car house at Fifth and Pine. It gives a brick building of one storey and a basement with a truss roof, <em>two engines of 225 horse power</em>, and six dynamos marked T.H. in the basement. The letters stand for Thomson-Houston. It shows two rows of wooden posts, five boilers, four in one setting and one apart, and two iron chimneys that rise sixty feet over the roof.</p>
      <p>It also names a heater, a steam fire pump, a Hooker steam pump, a well with a suction pipe of five inches, and a hydrant with fifty feet of hose of an inch and a half. There was an oil room under the sidewalk, lined with iron, a blacksmith in the basement under the cars, offices in the southwest corner upstairs, a partition with windows, and a place for repairs.</p>
      <h4>Guessed</h4>
      <p>Which way the machines faced and what they looked like. That the engines were of the Corliss kind, with cylinders of ${round(engine.bore / inch)} by ${round(engine.stroke / inch)} inches, ${engine.rpm} turns and ${boiler.psi} pounds of steam. The line shaft with its clutches and its coupling. The size of the dynamos, ${dynamo.kW} kilowatts at ${VOLTS} volts. The switchboard and every lever on it. The number of the cars, their numbers, the headway, and where the two wires went. The names of the crew’s posts, and which boiler was kept in reserve. They follow the practice of about 1890 and are not a portrait.</p>
      <h4>Worked out</h4>
      <p>The walk reckons fire, water and steam, the pressure in both ends of each cylinder, the wheels, belts and clutches, the field of each dynamo, the current of every car, and the drop along the wire. Some things are made easier. A boiler here holds a third of its water, so that steam rises in minutes. A car that is called in comes at once. A valve that is opened with one motion here took a careful man a quarter of an hour. And nobody in this house can be scalded, caught in a belt, or struck by the current. In a real one all of that happened.</p>`],
  ]);
}
export const powerBook = { key: "power", cloth: "#20333a", title: "The power book", pages };

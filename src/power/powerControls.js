// What can be worked in the power house, by the place where one stands for it. As in
// mill/millControls.js, the machines, the panel, the book and the tests all read this list.
// id is also the name of the part that can be clicked (its grab), unless it is apart.
// kind: slide (a value in range, rate is how fast a key moves it), dial (one of the
// steps), switch (on or off), hold (as long as it is held), press (done once, through
// Power.act), read (looked at). Values live in Power.ctl under the id.
// A control with an `of` is there once for each boiler, dynamo or pulley. of names the dial
// that chooses among them, and the value lives under the id and the number: door3. The grab
// of the machine has that name too, and a click on it turns the dial there.
const plain = (v) => String(v);
export const intervals = [4, 5, 6, 8, 10, 12, 15]; // minutes between the cars

const engine = (n, name) => [
  { id: "throttle" + n, name: "Stop valve", keys: ["↑", "↓"], kind: "slide", range: [0, 1], rate: 0.4, does: "Lets steam from the main to the valves of the cylinder." },
  { id: "wrist" + n, name: "Starting bar", keys: ["→", "←"], kind: "slide", range: [-1, 1], rate: 1.8, detent: true, does: "Rocks the wrist plate and its four valves by hand, while the hook is off. Toward the boilers sends the piston to the crank, toward the crank brings it back." },
  { id: "hook" + n, name: "Hook rod", keys: ["L"], kind: "switch", does: "Drops the hook on the pin of the wrist plate. From then on the shaft works the valves." },
  { id: "cocks" + n, name: "Cylinder cocks", keys: ["C"], kind: "switch", does: "Let water out of the cylinder. Open them before every start from cold." },
  { id: "governor" + n, name: "Governor belt", keys: ["G"], kind: "switch", does: "Turns the flying balls that trip the valves. If it comes off, the engine runs away." },
  { id: "bar" + n, name: "Barring lever", keys: ["B"], kind: "hold", does: "Turns the fly wheel by hand, off the dead centre." },
  { id: "oil" + n, name: "Oil can", keys: ["J"], kind: "press", does: `Goes round the bearings, the guides and the crank pin of the ${name} engine.` },
  { id: "card" + n, name: "Indicator", keys: ["I"], kind: "press", does: "Takes a card: a pencil draws the pressure in the cylinder through one turn." },
];

export const powerControls = {
  boilers: [
    { id: "boiler", name: "Boiler", keys: ["→", "←"], kind: "dial", steps: [1, 2, 3, 4, 5], unit: plain, apart: true, does: "Which of the five you stand before. No. 1 is the one by itself on the north side." },
    { id: "feed", of: "boiler", name: "Feed valve", keys: ["↑", "↓"], kind: "slide", range: [0, 1], rate: 0.5, does: "Lets water in from the feed main. A pump has to press it." },
    { id: "door", of: "boiler", name: "Fire door", keys: ["O"], kind: "switch", does: "Open it to fire, and shut it again. Cold air over the fire loses steam." },
    { id: "coal", of: "boiler", name: "Shovel", keys: ["F"], kind: "press", does: "Throws a shovel of coal on the grate. The door has to be open." },
    { id: "rake", of: "boiler", name: "Slice bar", keys: ["G"], kind: "press", does: "Breaks up the clinker and lets the air through the fire. The door has to be open." },
    { id: "damper", of: "boiler", name: "Damper", keys: ["K"], kind: "switch", does: "Opens the flue to the chimney. Shut it to hold the fire quiet." },
    { id: "steam", of: "boiler", name: "Steam valve", keys: ["V"], kind: "switch", does: "Joins the boiler to the steam main. First bring it to the same pressure as the others." },
    { id: "blow", of: "boiler", name: "Blow-off", keys: ["B"], kind: "hold", does: "Blows mud and water from the bottom of the boiler. Watch the glass." },
    { id: "gauge", of: "boiler", name: "Steam gauge", keys: [], kind: "read", does: "Pounds of steam in this boiler. The red mark is where the safety valve lifts." },
    { id: "glass", of: "boiler", name: "Water glass", keys: [], kind: "read", does: "Shows the water over the tubes. Never let it out of sight." },
    { id: "tryCocks", of: "boiler", name: "Gauge cocks", keys: [], kind: "read", does: "Three taps to prove the glass: steam at the top, water at the bottom." },
  ],
  pumps: [
    { id: "pump1", name: "Feed pump No. 1", keys: ["↑", "↓"], kind: "slide", range: [0, 1], rate: 0.5, does: "Steam to the first feed pump. The farther open, the faster its strokes." },
    { id: "pump2", name: "Feed pump No. 2", keys: ["→", "←"], kind: "slide", range: [0, 1], rate: 0.5, does: "Steam to the second pump. One of them is enough for a common evening." },
    { id: "source", name: "Suction", keys: ["C"], kind: "switch", does: "Where the water comes from: the city main, or the well by its long pipe." },
    { id: "heater", name: "Exhaust to heater", keys: ["K"], kind: "switch", does: "Sends the spent steam of the engines through the feed water heater before it goes to the roof. Warm water saves coal." },
    { id: "fire", name: "Fire pump", keys: ["F"], kind: "switch", does: "Steam to the fire pump, that keeps the hydrants of the house ready." },
    { id: "hose", name: "Hydrant hose", keys: ["J"], kind: "hold", does: "Fifty feet of hose. The fire pump has to run." },
    { id: "feedGauge", name: "Feed gauge", keys: [], kind: "read", does: "Pounds in the feed main. It has to stand higher than the steam, or no water goes in." },
    { id: "warmth", name: "Thermometer", keys: [], kind: "read", does: "How warm the feed water leaves the heater." },
  ],
  north: engine("N", "north"),
  south: engine("S", "south"),
  shaft: [
    { id: "pulley", name: "Pulley", keys: ["→", "←"], kind: "dial", steps: [1, 2, 3, 4, 5, 6], unit: plain, apart: true, does: "Which dynamo's pulley you have your hand on, counted from the north." },
    { id: "clutch", of: "pulley", name: "Friction clutch", keys: ["↑", "↓"], kind: "slide", range: [0, 1], rate: 0.45, does: "Presses the pulley to the turning shaft. Bring it in slowly, so that the belt and the engine can take the load." },
    { id: "coupling", name: "Middle coupling", keys: ["L"], kind: "switch", does: "Joins the two halves of the shaft, so that one engine can drive all six dynamos. Both halves have to stand, or turn alike." },
    { id: "dress", name: "Belt dressing", keys: ["B"], kind: "press", does: "A stick of dressing held to the belts, for more grip when they squeal." },
    { id: "oilShaft", name: "Oil can", keys: ["J"], kind: "press", does: "Goes round the bearings of the shaft." },
  ],
  dynamos: [
    { id: "dynamo", name: "Dynamo", keys: ["→", "←"], kind: "dial", steps: [1, 2, 3, 4, 5, 6], unit: plain, apart: true, does: "Which of the six you stand by, counted from the north." },
    { id: "brushes", of: "dynamo", name: "Brush rocker", keys: ["↑", "↓"], kind: "slide", range: [-1, 1], rate: 0.6, does: "Turns the brushes round the commutator. The place without sparks moves on as the load grows." },
    { id: "sand", of: "dynamo", name: "Sandpaper", keys: ["F"], kind: "press", does: "Held to the turning commutator on a block of wood. It takes off the black that the sparks have burnt." },
    { id: "flash", of: "dynamo", name: "Flash the field", keys: ["G"], kind: "press", does: "Sends current from the board or a battery through the field coils, when the iron has lost its magnetism and the machine will not build up." },
    { id: "oilDynamo", of: "dynamo", name: "Oil can", keys: ["J"], kind: "press", does: "Fills the cups of both bearings." },
    { id: "bearing", of: "dynamo", name: "Bearing", keys: [], kind: "read", does: "Lay the back of your hand on it." },
  ],
  board: [
    { id: "panel", name: "Panel", keys: ["→", "←"], kind: "dial", steps: [1, 2, 3, 4, 5, 6], unit: plain, apart: true, does: "Whose panel you stand before, counted from the north." },
    { id: "field", of: "panel", name: "Field rheostat", keys: ["↑", "↓"], kind: "slide", range: [0, 1], rate: 0.25, does: "Takes resistance out of the field circuit. More field, more volts." },
    { id: "equalizer", of: "panel", name: "Equalizer switch", keys: ["G"], kind: "switch", does: "Joins the series coils of the machines, so that they share the load. Close it before the main switch." },
    { id: "main", of: "panel", name: "Main switch", keys: ["L"], kind: "switch", does: "Puts the dynamo on the bus bars. Its volts have to match theirs." },
    { id: "feeder1", name: "Feeder No. 1", keys: ["F"], kind: "switch", does: "The breaker of the wire to the west and south. It flies open on a short." },
    { id: "feeder2", name: "Feeder No. 2", keys: ["C"], kind: "switch", does: "The breaker of the wire to the north and east. It flies open on a short." },
    { id: "light", name: "House lights", keys: ["I"], kind: "switch", does: "The lamps of the house, five in a row on the same five hundred volts." },
    { id: "volts", of: "panel", name: "Voltmeter", keys: [], kind: "read", does: "The volts of this dynamo." },
    { id: "bus", name: "Bus voltmeter", keys: [], kind: "read", does: "The volts that the cars get." },
    { id: "ammeter", of: "panel", name: "Ammeter", keys: [], kind: "read", does: "The current of this dynamo. 124 amperes is its full load." },
  ],
  barn: [
    { id: "interval", name: "Headway", keys: ["→", "←"], kind: "dial", steps: intervals, unit: (v) => `${v} min`, does: "How many minutes lie between the cars. Shorter means more of them on the line, and more load." },
    { id: "send", name: "Send a car", keys: ["F"], kind: "press", does: "Sends the next car out of the house onto Fifth Street." },
    { id: "recall", name: "Call a car in", keys: ["B"], kind: "press", does: "Tells the next car that comes by to run into the house." },
    { id: "doorA", name: "North doors", keys: ["O"], kind: "switch", does: "The doors of the north track, with the pit." },
    { id: "doorB", name: "South doors", keys: ["K"], kind: "switch", does: "The doors of the south track." },
    { id: "gong", name: "Gong", keys: ["Space"], kind: "hold", does: "The gong that calls the crews to their cars." },
    { id: "telephone", name: "Telephone", keys: ["T"], kind: "press", does: "When it rings, somebody on the line wants to know what has become of the current." },
    { id: "slate", name: "Slate", keys: [], kind: "read", does: "Which cars are out, and which stand here." },
  ],
};
// At every place.
export const everywhere = [
  { id: "manual", name: "Power book", keys: ["U"], kind: "press", head: true, apart: true, does: "What a hand in this house has to know." },
  { id: "crew", name: "Crew", keys: ["Y"], kind: "switch", apart: true, does: "The hand who has this place works it until you touch something. Give it back whenever you like." },
  { id: "leave", name: "Step away", keys: ["E"], kind: "press", apart: true, head: true, does: "Back to walking. The crew takes over." },
];
export const controlsAt = (station) => [...powerControls[station], ...everywhere];
// The dial of a control that is there several times, the number in the name of a grab, and
// the name under which a value lives.
export const choosers = Object.values(powerControls).flat().filter((c) => c.kind === "dial" && c.apart).map((c) => c.id);
export const manifold = Object.fromEntries(Object.values(powerControls).flat().filter((c) => c.of).map((c) => [c.id, c.of]));
export const keyOf = (id, ctl) => (manifold[id] ? id + ctl[manifold[id]] : id);
export const named = (grab) => {
  const [, id, n] = /^(.*?)(\d)$/.exec(grab) ?? [];
  return id && manifold[id] ? { id, of: manifold[id], n: +n } : { id: grab, of: null, n: 0 };
};
